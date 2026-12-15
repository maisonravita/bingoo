// Missions Mingoo v2 : accès base, vraie IA, commandes de conversation et passage programmé.
// Le moteur pur est dans mingoo-missions-v2.ts. Toute écriture passe par le rôle service ; le membre ne lit que ses missions.
import { admin, aiBudget, ask, estPanneIA } from "./core.ts";
import { HttpError } from "./http.ts";
import { coutEtape, MESSAGES } from "./plafonds-ia.ts";
import { withMissionCost, setAi } from "./ai-ctx.ts";
import { bilanMatin, briefing, KINDS, type Lecteurs, limitsFor, missionCommand, nextStep, runStep, simulatedAi, stopReason, STOP_TEXT, type Ai, type Mission } from "./mingoo-missions-v2.ts";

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

/** Données déjà collectées par Radar (radar_opps) et Espion (competitors, competitor_ads), lues sans IA. */
export const lecteurs: Lecteurs = {
  pubsMeta: async (recherche) => {
    const { metaAds } = await import("./ads-history.ts");
    return (await metaAds(recherche)).map((a) => ({ marque: recherche, accroche: a.title || a.body.slice(0, 140), format: a.platform, source: a.snapshot || "https://www.facebook.com/ads/library/",
      depuis: a.started ?? null, fin: a.stopped ?? null, portee: a.reach ?? null }));
  },
  // Collecte à la demande, pour l'espace de la mission seulement (décision du 12 déc. : pas de collecte générale de nuit)
  collecter: async (ws, kind) => {
    const { data: w } = await admin.from("workspaces").select("*").eq("id", ws).single();
    if (!w) throw new Error("espace introuvable");
    if (kind === "radar") {
      const fait = (w.radar_progress as { done_at?: string } | null)?.done_at;
      if (fait && Date.now() - new Date(fait).getTime() < 20 * 3600e3) return "Radar déjà mis à jour il y a moins de 20 h.";
      const { scanRadar } = await import("./radar.ts");
      await scanRadar(w, { web: false }); // sources publiques seulement (marchés, annonces, emploi, registre) : aucune IA payante
      return "Radar mis à jour (sources publiques).";
    }
    const { siteText, sha } = await import("./pro.ts");
    const { data: cs } = await admin.from("competitors").select("id, name, url, text_hash").eq("workspace_id", ws).eq("status", "suivi").limit(5);
    let changes = 0;
    for (const c of cs ?? []) {
      try {
        const texte = await siteText(c.url);
        const change = texte.length > 200 && !!c.text_hash && (await sha(texte)) !== c.text_hash;
        await admin.from("competitors").update({ watched_at: new Date().toISOString(), ...(change ? { changed_at: new Date().toISOString(), spy_due: true } : {}) }).eq("id", c.id);
        if (change) changes++;
      } catch { /* site illisible : réessayé au prochain passage */ }
    }
    return `${(cs ?? []).length} site(s) de concurrents contrôlé(s), ${changes} changement(s).`;
  },
  catalogue: async (ws) => {
    const { data: w } = await admin.from("workspaces").select("catalog, vat_rate").eq("id", ws).single();
    const items = Array.isArray(w?.catalog) ? (w!.catalog as { label: string; price: number; unit?: string | null }[]) : [];
    return { items, tva: Number.isFinite(Number(w?.vat_rate)) ? Number(w!.vat_rate) : null };
  },
  oppositions: async (ws, emails) => {
    // Mêmes sources que le parcours commercial (mingoo-sales : blocked) : désinscriptions et prospects marqués « refus »
    const [{ data: sup, error: e1 }, { data: ref, error: e2 }] = await Promise.all([
      admin.from("suppressions").select("email").in("email", emails),
      admin.from("prospects").select("email").eq("workspace_id", ws).eq("status", "refus").not("email", "is", null).limit(5000), // comparé sans tenir compte des majuscules
    ]);
    if (e1 || e2) throw new Error("oppositions illisibles");
    return new Set([...(sup ?? []), ...(ref ?? [])].map((x: { email: string | null }) => String(x.email ?? "").trim().toLowerCase()).filter(Boolean));
  },
  radar: async (ws) => {
    const depuis = new Date(Date.now() - 30 * 864e5).toISOString();
    const { data } = await admin.from("radar_opps").select("id, title, company, why, url, score, deadline, created_at").eq("workspace_id", ws).eq("status", "nouveau")
      .neq("kind", "difficulte").or("feedback.is.null,feedback.neq.pas_pertinent").gte("created_at", depuis).order("score", { ascending: false, nullsFirst: false }).limit(50);
    return (data ?? []) as Awaited<ReturnType<Lecteurs["radar"]>>;
  },
  espion: async (ws) => {
    const depuis = new Date(Date.now() - 7 * 864e5).toISOString();
    const [{ data: cs }, { data: ads }] = await Promise.all([
      admin.from("competitors").select("id, name, url, summary, changed_at").eq("workspace_id", ws).gte("changed_at", depuis).order("changed_at", { ascending: false }).limit(20),
      admin.from("competitor_ads").select("competitor_id, platform, body, title, link, first_seen, competitors(name)").eq("workspace_id", ws).gte("first_seen", depuis).order("first_seen", { ascending: false }).limit(20),
    ]);
    return {
      changements: (cs ?? []).map((c: any) => ({ nom: c.name, url: c.url ?? null, quand: c.changed_at, resume: c.summary ? String(c.summary).slice(0, 200) : null })),
      pubs: (ads ?? []).map((a: any) => ({ marque: a.competitors?.name ?? "Concurrent", accroche: String(a.title || a.body || "").slice(0, 160), plateforme: a.platform, depuis: a.first_seen, lien: a.link ?? null })),
    };
  },
};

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
    await admin.from("mingoo_missions_v2").update({ state, journal, spent_eur: m.spent_eur, next_at: null, updated_at: now.toISOString() }).eq("id", m.id).eq("state","active");
    return { id: m.id, state, text };
  }
  let res;
  try { res = await runStep(m, step, ai ?? (m.simulated ? simulatedAi : realAi(m)), lecteurs); }
  catch (e) {
    // IA indisponible (crédit, panne) : la mission attend et reprend seule, sans compter l'étape
    // Enveloppe IA du mois de l'espace atteinte (aiGuard, 402) : la mission se met en pause, le membre est prévenu par le bilan
    if (e instanceof HttpError && e.status === 402) {
      const journal = [...m.journal, { at: now.toISOString(), step, ok: false, text: MESSAGES.enveloppe }].slice(-40);
      await admin.from("mingoo_missions_v2").update({ state: "pause", journal, next_at: null, updated_at: now.toISOString() }).eq("id", m.id).eq("state","active");
      return { id: m.id, step, ok: false, state: "pause", text: MESSAGES.enveloppe };
    }
    const panne = estPanneIA(e);
    const text = panne ? "IA indisponible : reprise automatique dans 1 h." : `Erreur : ${(e as Error).message.slice(0, 200)}`;
    const journal = [...m.journal, { at: now.toISOString(), step, ok: false, text }].slice(-40);
    await admin.from("mingoo_missions_v2").update({ journal, next_at: new Date(now.getTime() + (panne ? 3600e3 : 1800e3)).toISOString(), updated_at: now.toISOString() }).eq("id", m.id).eq("state","active");
    return { id: m.id, step, ok: false, text };
  }
  const results = { ...m.results, ...(res.results ?? {}) };
  const journal = [...m.journal, { at: now.toISOString(), step, ok: res.ok, text: res.text }].slice(-40);
  const steps_done = m.steps_done + 1;
  const spent_eur = m.simulated ? 0 : await coutMission(m);
  const fini = res.ok && !nextStep({ ...m, journal });
  const saved=await admin.from("mingoo_missions_v2").update({
    results, journal, steps_done, spent_eur, state: fini ? "terminee" : "active",
    next_at: fini ? null : new Date(now.getTime() + (res.ok ? 60e3 : 1800e3)).toISOString(), updated_at: now.toISOString(),
  }).eq("id", m.id).eq("state","active").eq("steps_done",m.steps_done).select("id").maybeSingle();
  if(saved.error) throw saved.error;
  if(!saved.data){
    // A user paused or stopped while this step was running. Keep the work without reactivating.
    const kept=await admin.from("mingoo_missions_v2").update({results,journal,steps_done,spent_eur,next_at:null,updated_at:new Date().toISOString()})
      .eq("id",m.id).eq("steps_done",m.steps_done).in("state",["pause","arretee"]).select("state").maybeSingle();
    if(kept.error) throw kept.error;
    return {id:m.id,step,state:kept.data?.state,skipped:"état modifié"};
  }
  return { id: m.id, step, ok: res.ok, text: res.text, state: fini ? "terminee" : "active" };
}

/** Passage programmé : réserve les missions dues (verrou court) et les fait avancer d'une étape chacune. */
export async function passage(limit = 5) {
  const { data, error } = await admin.rpc("mingoo_missions_v2_reserver", { lim: limit });
  if (error) throw new Error(error.message);
  const out = [];
  for (const m of (data ?? []) as Mission[]) {
    const r = await avancer(m).catch((e) => ({ id: m.id, error: (e as Error).message }));
    out.push(r);
    // Une collecte peut durer près d'une minute : les autres missions réservées reprennent au passage suivant
    if ((r as { step?: string }).step === "collecter") break;
  }
  return { missions: out.length, details: out };
}

const aide = "Exemples : « Mission fournisseurs : 200 t-shirts brodés, budget 2 000 € », « Mission opportunités : je veux me lancer avec 3 000 € à Lyon », « Mission publicités : ma boutique de bougies », « Mission radar : marchés publics de nettoyage », « Mission espion : mes concurrents ». Puis « Mes missions », « Pause mission », « Reprendre mission », « Arrêter mission ».";

/** Réponse aux commandes de mission dans la conversation (null si le texte n'en est pas une). */
/** Chaque matin : un e-mail par espace dont une mission a avancé depuis la veille (désactivable par « Bilan du matin : non »). */
export async function bilanMatinCron(envoyer: (ws: any, sujet: string, texte: string) => Promise<unknown>, now = new Date()) {
  const depuis = new Date(now.getTime() - 24 * 3600e3);
  const { data } = await admin.from("mingoo_missions_v2").select("*").gte("updated_at", depuis.toISOString()).neq("state", "proposee").eq("simulated", false).limit(2000);
  const parEspace = new Map<string, Mission[]>();
  for (const m of (data ?? []) as Mission[]) parEspace.set(m.workspace_id, [...(parEspace.get(m.workspace_id) ?? []), m]);
  const out: Record<string, unknown> = {};
  for (const [wsId, ms] of parEspace) {
    const { data: ws } = await admin.from("workspaces").select("*").eq("id", wsId).maybeSingle();
    if (!ws || (ws.profile ?? {}).bilan_missions === false) { out[wsId] = "désactivé"; continue; }
    const b = bilanMatin(ms, depuis);
    if (!b) { out[wsId] = "rien de nouveau"; continue; }
    try { await envoyer(ws, b.sujet, b.texte); out[wsId] = "envoyé"; } catch (e) { out[wsId] = { erreur: (e as Error).message }; }
  }
  return out;
}

export async function missionReply(ws: { id: string; plan?: string | null; profile?: Record<string, unknown> | null }, userId: string, text: string, replay = false, actions: {kind:string;id:string;label:string}[] = []): Promise<string | null> {
  const choix = text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.!]+$/, "").match(/^bilan du matin\s*:\s*(oui|non)$/);
  if (choix) {
    if (replay) return "Commande ignorée lors de la régénération.";
    const { data: w } = await admin.from("workspaces").select("profile").eq("id", ws.id).single();
    await admin.from("workspaces").update({ profile: { ...((w?.profile ?? {}) as object), bilan_missions: choix[1] === "oui" } }).eq("id", ws.id);
    return choix[1] === "oui" ? "Bilan du matin activé : chaque matin où une mission a avancé, tu reçois un e-mail." : "Bilan du matin désactivé. Écris « Bilan du matin : oui » pour le réactiver.";
  }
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
    if (/^[a-f0-9]{8}$/i.test(String(data))) actions.push({kind:"confirm",id:String(data),label:"Confirmer le lancement"});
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
    for (const m of data as Mission[]) {
      if (m.kind==="prospection" && !m.simulated && ["pause","terminee"].includes(m.state) &&
        Array.isArray(m.results?.prospects) && m.results.prospects.some(p=>p?.tarif))
        actions.push({kind:"demos",id:m.id,label:"Préparer les démos · "+m.objective.slice(0,65)});
    }
    return (data as Mission[]).map(briefing).join("\n\n");
  }
  const { data } = await admin.rpc("mingoo_missions_v2_piloter", { w: ws.id, u: userId, op: cmd.op });
  if (!data) return "Aucune mission à " + (cmd.op === "pause" ? "mettre en pause." : cmd.op === "reprendre" ? "reprendre." : "arrêter.");
  return cmd.op === "pause" ? "Mission en pause. Écris « Reprendre mission » pour continuer." : cmd.op === "reprendre" ? "Mission reprise." : "Mission arrêtée. Son bilan reste visible dans « Mes missions ».";
}

/** Envoie UNE demande de devis validée par le membre, depuis SA boîte (Gmail, Outlook ou SMTP). Jamais par Bingoo!. */
export async function envoyerDemande(ws: any, missionId: string, index: number, userId:string, confirmation?:{version:string;to:string;subject:string;text:string;from:string}) {
  const { boitePrete, messageDemande } = await import("./connecteurs-registre.ts");
  const { signature, messageIdFor } = await import("./mail.ts");
  const prete = boitePrete(ws);
  if (prete !== true) throw new HttpError(400, prete);
  const { data: m } = await admin.from("mingoo_missions_v2").select("id, results, updated_at, state").eq("user_id",userId).eq("simulated",false).eq("id", missionId).eq("workspace_id", ws.id).maybeSingle();
  if (!m) throw new HttpError(404, "Mission introuvable");
  const demandes = (((m.results ?? {}) as any).demandes ?? []) as any[];
  if (!Number.isInteger(index) || !demandes[index]) throw new HttpError(404, "Demande introuvable");
  let msg;
  try { msg = messageDemande(demandes[index], signature(ws)); } catch (e) { throw new HttpError(400, (e as Error).message); }
  if(/[\r\n]/.test(msg.subject)||demandes[index].objet.trim().length>200)throw new HttpError(400,"Modifie l’objet avant validation.");
  if(!confirmation||confirmation.version!==m.updated_at||confirmation.to!==msg.to||confirmation.subject!==msg.subject||
    confirmation.text!==msg.text||confirmation.from!==ws.integrations.mailbox.email||
    !["pause","arretee","terminee"].includes(m.state)||demandes.some(d=>d.statut==="envoi"))
    throw new HttpError(409,"Relis le message et confirme le destinataire avant l’envoi.");
  if(demandes[index].type==="prospection"){
    const address=msg.to.toLowerCase();
    const literal=address.replace(/[\\%_]/g,"\\  const { quota, log }");
    const checks=await Promise.all([
      admin.from("suppressions").select("email").eq("email",address).limit(1),
      admin.from("prospects").select("id").eq("workspace_id",ws.id).eq("status","refus").ilike("email",literal).limit(1),
      admin.from("replies").select("id").eq("workspace_id",ws.id).ilike("from_email",literal).in("class",["stop","pas_interesse"]).limit(1)
    ]);
    if(checks.some(x=>x.error||!x.data||x.data.length)) throw new HttpError(409,"Opposition ou vérification indisponible. Aucun envoi.");
  }
  const { quota, log } = await import("./core.ts");
  await quota(ws.id, "devis_envoi", 10);
  // Verrou : seule une demande encore « validée » passe à « envoi » (deux clics ne font jamais deux e-mails)
  const avec = (statut: string, extra = {}) => ({ ...(m.results as object), demandes: demandes.map((d, i) => (i === index ? { ...d, statut, ...extra } : d)) });
  const { data: verrou } = await admin.from("mingoo_missions_v2").update({ results: avec("envoi"),updated_at:new Date().toISOString() }).eq("id", m.id).eq("updated_at",m.updated_at).eq(`results->demandes->${index}->>statut`, "validee").select("id");
  if (!verrou?.length) throw new HttpError(409, "Cette demande est déjà en cours d'envoi.");
  const box = ws.integrations.mailbox;
  const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">${msg.text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}</div>`;
  try {
    const { gmailSend, outlookSend } = await import("./oauth.ts");
    const { smtpSend } = await import("./growth.ts");
    const viaOauth = box.via === "oauth";
    const envoi = viaOauth && box.provider === "google" ? gmailSend : viaOauth && box.provider === "microsoft" ? outlookSend : smtpSend;
    await envoi(ws, { from: `${ws.sender_name || ws.name} <${box.email}>`, to: msg.to, replyTo: box.email, subject: msg.subject, text: msg.text, html,
      messageId: messageIdFor(`devis-${m.id}-${index}`, box.email) });
  } catch (e) {
    await admin.from("mingoo_missions_v2").update({ results: avec("validee") }).eq("id", m.id);
    throw new HttpError(502, "Envoi impossible depuis ta boîte : " + String((e as Error).message ?? e).slice(0, 200));
  }
  const at = new Date().toISOString();
  const saved=await admin.from("mingoo_missions_v2").update({ results: avec("envoyee", { envoyee_at: at }), updated_at: at }).eq("id", m.id).select("id").maybeSingle();
  if(!saved.data||saved.error)throw new HttpError(502,"Envoi effectué, statut non enregistré. Ne renvoie pas le message.");
  await log(ws.id, "devis_envoi", `${demandes[index].type === "prospection" ? "Message de prospection" : "Demande de devis"} envoyé à ${demandes[index].fournisseur}`);
  return { envoyee: true, a: msg.to, at };
}
