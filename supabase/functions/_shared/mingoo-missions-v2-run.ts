// Missions Mingoo v2 : accès base, vraie IA, commandes de conversation et passage programmé.
// Le moteur pur est dans mingoo-missions-v2.ts. Toute écriture passe par le rôle service ; le membre ne lit que ses missions.
import { admin, aiBudget, ask, estPanneIA } from "./core.ts";
import { HttpError } from "./http.ts";
import { coutEtape, MESSAGES } from "./plafonds-ia.ts";
import { withMissionCost, setAi } from "./ai-ctx.ts";
import { briefing, KINDS, limitsFor, missionCommand, nextStep, runStep, simulatedAi, stopReason, STOP_TEXT, type Ai, type Mission } from "./mingoo-missions-v2.ts";

const WEB = (n: number) => [{ type: "web_search_20250305", name: "web_search", max_uses: n, user_location: { type: "approximate", country: "FR", timezone: "Europe/Paris" } }];

/** La vraie IA, coûts imputés à la mission (ai_usage.mission_id). */
function realAi(m: Mission): Ai {
  return (step, prompt, opts) => withMissionCost(m.workspace_id, m.id, () => {
    setAi({ feature: `mission/${m.kind}/${step}` });
    return ask(prompt, { fast: step !== "creer", maxTokens: 3000, system: "Tu es Mingoo, associé d'entrepreneurs. Tu réponds en français, uniquement en JSON valide, sans texte autour. Tu n'inventes ni entreprise, ni prix, ni adresse.",
      ...(opts?.web ? { tools: WEB(4), sources: opts.sources } : {}) });
  });
}

async function coutMission(m: Mission): Promise<number> {
  const { data } = await admin.rpc("mingoo_mission_cost_v1", { space_id: m.workspace_id, mission_key: m.id });
  return Math.round(((data ?? []) as { recorded_eur: number }[]).reduce((a, r) => a + Number(r.recorded_eur ?? 0), 0) * 1.3 * 100) / 100;
}

/** Fait avancer UNE mission d'une étape. Retourne ce qui s'est passé (pour le journal du robot et les tests). */
export async function avancer(m: Mission, now = new Date(), ai?: Ai) {
  if (m.state !== "active") return { id: m.id, skipped: m.state };
  if (!m.simulated) m.spent_eur = await coutMission(m);
  const step = nextStep(m);
  // Coût estimé de l'étape à venir : une étape qui ferait dépasser le plafond n'est jamais commencée
  const stop = stopReason(m, now, m.simulated ? 0 : coutEtape(step));
  if (stop || !step) {
    const state = step ? "arretee" : "terminee";
    const text = step ? `Mission arrêtée : ${STOP_TEXT[stop!]}.` : "Mission terminée.";
    const journal = [...m.journal, { at: now.toISOString(), step: "fin", ok: !stop, text }].slice(-40);
    await admin.from("mingoo_missions_v2").update({ state, journal, spent_eur: m.spent_eur, next_at: null, updated_at: now.toISOString() }).eq("id", m.id);
    return { id: m.id, state, text };
  }
  let res;
  try { res = await runStep(m, step, ai ?? (m.simulated ? simulatedAi : realAi(m))); }
  catch (e) {
    // IA indisponible (crédit, panne) : la mission attend et reprend seule, sans compter l'étape
    // Enveloppe IA du mois de l'espace atteinte (aiGuard, 402) : la mission se met en pause, le membre est prévenu par le bilan
    if (e instanceof HttpError && e.status === 402) {
      const journal = [...m.journal, { at: now.toISOString(), step, ok: false, text: MESSAGES.enveloppe }].slice(-40);
      await admin.from("mingoo_missions_v2").update({ state: "pause", journal, next_at: null, updated_at: now.toISOString() }).eq("id", m.id);
      return { id: m.id, step, ok: false, state: "pause", text: MESSAGES.enveloppe };
    }
    const panne = estPanneIA(e);
    const text = panne ? "IA indisponible : reprise automatique dans 1 h." : `Erreur : ${(e as Error).message.slice(0, 200)}`;
    const journal = [...m.journal, { at: now.toISOString(), step, ok: false, text }].slice(-40);
    await admin.from("mingoo_missions_v2").update({ journal, next_at: new Date(now.getTime() + (panne ? 3600e3 : 1800e3)).toISOString(), updated_at: now.toISOString() }).eq("id", m.id);
    return { id: m.id, step, ok: false, text };
  }
  const results = { ...m.results, ...(res.results ?? {}) };
  const journal = [...m.journal, { at: now.toISOString(), step, ok: res.ok, text: res.text }].slice(-40);
  const steps_done = m.steps_done + 1;
  const spent_eur = m.simulated ? 0 : await coutMission(m);
  const fini = res.ok && !nextStep({ ...m, journal });
  await admin.from("mingoo_missions_v2").update({
    results, journal, steps_done, spent_eur, state: fini ? "terminee" : "active",
    next_at: fini ? null : new Date(now.getTime() + (res.ok ? 60e3 : 1800e3)).toISOString(), updated_at: now.toISOString(),
  }).eq("id", m.id);
  return { id: m.id, step, ok: res.ok, text: res.text, state: fini ? "terminee" : "active" };
}

/** Passage programmé : réserve les missions dues (verrou court) et les fait avancer d'une étape chacune. */
export async function passage(limit = 5) {
  const { data, error } = await admin.rpc("mingoo_missions_v2_reserver", { lim: limit });
  if (error) throw new Error(error.message);
  const out = [];
  for (const m of (data ?? []) as Mission[]) out.push(await avancer(m).catch((e) => ({ id: m.id, error: (e as Error).message })));
  return { missions: out.length, details: out };
}

const aide = "Exemples : « Mission fournisseurs : 200 t-shirts brodés, budget 2 000 € », « Mission opportunités : je veux me lancer avec 3 000 € à Lyon », « Mission publicités : ma boutique de bougies ». Puis « Mes missions », « Pause mission », « Reprendre mission », « Arrêter mission ».";

/** Réponse aux commandes de mission dans la conversation (null si le texte n'en est pas une). */
export async function missionReply(ws: { id: string; plan?: string | null }, userId: string, text: string, replay = false): Promise<string | null> {
  const cmd = missionCommand(text);
  if (!cmd) return null;
  if (replay && cmd.op !== "list") return "Commande ignorée lors de la régénération. Écris « Mes missions » pour vérifier.";
  const now = new Date();
  if (cmd.op === "propose") {
    const lim = limitsFor(ws.plan, await aiBudget(ws.id), cmd.heures, now);
    if (!lim) return MESSAGES.gratuit;
    const { data, error } = await admin.rpc("mingoo_missions_v2_proposer", { w: ws.id, u: userId, k: cmd.kind, obj: cmd.objective,
      p: { budget: cmd.budget, heures: lim.heures }, eur: lim.max_eur, etapes: lim.max_steps, fin: lim.ends_at, actives: lim.actives });
    if (error) return /limite/.test(error.message) ? MESSAGES.actives(lim.actives) : "Mission non enregistrée. Réessaie dans un instant.";
    return `${KINDS[cmd.kind].label} : « ${cmd.objective} »
Je travaille dessus pendant ton absence, au plus ${lim.heures} h, ${lim.max_steps} étapes et ${lim.max_eur.toFixed(2).replace(".", ",")} € de calcul. Je cherche, je compare et je prépare ; je n'envoie rien, je n'achète rien et je ne m'engage pour toi sur rien sans ton accord.
Pour lancer, écris dans les 15 minutes « Confirmer mission ${data} ».`;
  }
  if (cmd.op === "confirm") {
    const { data } = await admin.rpc("mingoo_missions_v2_confirmer", { w: ws.id, u: userId, code: cmd.code });
    return data ? "Mission lancée. Je reviens vers toi avec un bilan ; écris « Mes missions » quand tu veux voir où j'en suis." : "Code invalide, expiré ou déjà utilisé. " + aide;
  }
  if (cmd.op === "list") {
    const { data } = await admin.from("mingoo_missions_v2").select("*").eq("workspace_id", ws.id).neq("state", "proposee").order("created_at", { ascending: false }).limit(3);
    if (!data?.length) return "Aucune mission pour l'instant. " + aide;
    return (data as Mission[]).map(briefing).join("\n\n");
  }
  const { data } = await admin.rpc("mingoo_missions_v2_piloter", { w: ws.id, u: userId, op: cmd.op });
  if (!data) return "Aucune mission à " + (cmd.op === "pause" ? "mettre en pause." : cmd.op === "reprendre" ? "reprendre." : "arrêter.");
  return cmd.op === "pause" ? "Mission en pause. Écris « Reprendre mission » pour continuer." : cmd.op === "reprendre" ? "Mission reprise." : "Mission arrêtée. Son bilan reste visible dans « Mes missions ».";
}
