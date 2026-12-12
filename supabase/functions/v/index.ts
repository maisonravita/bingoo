// Fonction « v » : missions Mingoo v2 (travail pendant l'absence du membre).
//   POST /v/tick        passage programmé toutes les 10 min (clé cron)
//   POST /v/commande    commande de mission depuis l'application { workspace_id, text } (session du membre)
//   POST /v/simulation  mission de test en IA simulée, menée de bout en bout tout de suite (clé cron, jamais pour un membre)
import { HttpError, json, readJson, wrap } from "../_shared/http.ts";
import { admin, requireMember, setAi } from "../_shared/core.ts";
import { avancer, missionReply, passage } from "../_shared/mingoo-missions-v2-run.ts";
import { briefing, limitsFor, type Kind, type Mission } from "../_shared/mingoo-missions-v2.ts";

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
  if (name === "simulation") {
    await cleCron(req);
    const kind = (["fournisseurs", "opportunites", "publicites"].includes(b.kind) ? b.kind : "fournisseurs") as Kind;
    const { data: mb } = await admin.from("members").select("user_id, workspaces(plan)").eq("workspace_id", b.workspace_id).limit(1).single();
    if (!mb) throw new HttpError(404, "Espace inconnu");
    const lim = limitsFor((mb as any).workspaces?.plan, 2, new Date());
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
