// Fonction « v » : missions Mingoo v2 (travail pendant l'absence du membre).
//   POST /v/tick        passage programmé toutes les 10 min (clé cron)
//   POST /v/commande    commande de mission depuis l'application { workspace_id, text } (session du membre)
//   POST /v/compteur    consommation IA du mois et plafonds des missions { workspace_id } (session du membre)
//   POST /v/demande     modifier, valider ou refuser une demande de devis préparée (session du membre ; aucun envoi ici)
//   POST /v/simulation  mission de test en IA simulée, menée de bout en bout tout de suite (clé cron, jamais pour un membre)
import { HttpError, json, readJson, wrap } from "../_shared/http.ts";
import { admin, aiBalance, aiBudget, aiSpent, requireMember, setAi } from "../_shared/core.ts";
import { plafondsMission } from "../_shared/plafonds-ia.ts";
import { avancer, missionReply, passage } from "../_shared/mingoo-missions-v2-run.ts";
import { briefing, deciderDemande, limitsFor, type Kind, type Mission } from "../_shared/mingoo-missions-v2.ts";

async function cleCron(req: Request) {
  const { data } = await admin.from("app_secrets").select("value").eq("name", "cron_key").single();
  const attendu = String(data?.value ?? "") || `absent-${crypto.randomUUID()}`;
  if ((req.headers.get("x-cron-key") ?? "") !== attendu) throw new HttpError(401, "Clé invalide");
}

Deno.serve(wrap(async (req) => {
  if (req.method !== "POST") throw new HttpError(405, "POST attendu");
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  const name = parts[parts.indexOf("v") + 1] ?? "";
  // deno-lint-ignore no-explicit-any
  const b = await readJson<any>(req);
  if (name === "tick") { await cleCron(req); return json(await passage(5)); }
  if (name === "commande") {
    const { ws, userId } = await requireMember(req, b.workspace_id);
    setAi({ ws: ws.id, feature: "mission/commande", live: true });
    const reply = await missionReply(ws, userId, String(b.text ?? ""), !!b.regenerate);
    return json({ reply, steps: [], links: [], creations: [] });
  }
  if (name === "compteur") {
    const { ws } = await requireMember(req, b.workspace_id);
    const debut = new Date(); debut.setUTCDate(1); debut.setUTCHours(0, 0, 0, 0);
    const [depense, enveloppe, recharges, { data: ms }, { data: couts }] = await Promise.all([
      aiSpent(ws.id), aiBudget(ws.id), aiBalance(ws.id),
      admin.from("mingoo_missions_v2").select("state, updated_at").eq("workspace_id", ws.id).in("state", ["active", "pause", "terminee", "arretee"]),
      admin.from("ai_usage").select("cost_eur").eq("workspace_id", ws.id).not("mission_id", "is", null).gte("at", debut.toISOString()),
    ]);
    const liste = (ms ?? []) as { state: string; updated_at: string }[];
    const repart = new Date(Date.UTC(debut.getUTCFullYear(), debut.getUTCMonth() + 1, 1));
    const p = plafondsMission(ws.plan, enveloppe);
    return json({
      offre: ws.plan, enveloppe_eur: enveloppe, depense_eur: Math.round(depense * 100) / 100, recharges_eur: recharges,
      utilise_pct: enveloppe > 0 ? Math.min(100, Math.round(depense / enveloppe * 100)) : 100, repart_le: repart.toISOString().slice(0, 10),
      missions: {
        comprises: !!p, plafond_par_mission_eur: p?.eur ?? 0, duree_max_heures: p?.heures ?? 0, actives_max: p?.actives ?? 0,
        actives: liste.filter((m) => m.state === "active").length, en_pause: liste.filter((m) => m.state === "pause").length,
        terminees_ce_mois: liste.filter((m) => ["terminee", "arretee"].includes(m.state) && m.updated_at >= debut.toISOString()).length,
        cout_ce_mois_eur: Math.round(((couts ?? []) as { cost_eur: number }[]).reduce((a, r) => a + Number(r.cost_eur ?? 0), 0) * 100) / 100,
      },
    });
  }
  if (name === "demande") {
    const { ws } = await requireMember(req, b.workspace_id);
    const { data: m } = await admin.from("mingoo_missions_v2").select("id, results").eq("id", String(b.mission_id ?? "")).eq("workspace_id", ws.id).maybeSingle();
    if (!m) throw new HttpError(404, "Mission introuvable");
    let demandes;
    try { demandes = deciderDemande(((m.results as any)?.demandes ?? []), Number(b.index), String(b.action ?? ""), { objet: b.objet, message: b.message }); }
    catch (e) { throw new HttpError(400, (e as Error).message); }
    await admin.from("mingoo_missions_v2").update({ results: { ...(m.results as object), demandes }, updated_at: new Date().toISOString() }).eq("id", m.id);
    return json({ demandes });
  }
  if (name === "simulation") {
    await cleCron(req);
    const kind = (["fournisseurs", "opportunites", "publicites"].includes(b.kind) ? b.kind : "fournisseurs") as Kind;
    const { data: mb } = await admin.from("members").select("user_id, workspaces(plan)").eq("workspace_id", b.workspace_id).limit(1).single();
    if (!mb) throw new HttpError(404, "Espace inconnu");
    const lim = limitsFor("max", 29, 2, new Date())!; // simulation : barème le plus large, coût nul (IA simulée)
    const { data: code, error } = await admin.rpc("mingoo_missions_v2_proposer", { w: b.workspace_id, u: mb.user_id, k: kind,
      obj: String(b.objective ?? "Simulation : 200 t-shirts brodés, budget 2000 €"), p: { budget: 2000, heures: 2 }, eur: lim.max_eur, etapes: lim.max_steps, fin: lim.ends_at, actives: 99, simule: true });
    if (error) throw new HttpError(400, error.message);
    await admin.rpc("mingoo_missions_v2_confirmer", { w: b.workspace_id, u: mb.user_id, code });
    const { data: row } = await admin.from("mingoo_missions_v2").select("*").eq("workspace_id", b.workspace_id).eq("simulated", true).order("created_at", { ascending: false }).limit(1).single();
    let m = row as Mission; const passages = [];
    for (let i = 0; i < 8 && m.state === "active"; i++) {
      passages.push(await avancer(m));
      m = (await admin.from("mingoo_missions_v2").select("*").eq("id", m.id).single()).data as Mission;
    }
    return json({ id: m.id, state: m.state, passages, briefing: briefing(m) });
  }
  throw new HttpError(404, "Action inconnue");
}));
