// Lancer le robot de vérification (testeur + directeur artistique) tout de suite, sans attendre le passage planifié
// (1er déc. 2026). Clé GITHUB_ACTIONS_TOKEN ajoutée par Jean (droit « Actions » sur le dépôt bingoo seulement).
// Jamais deux robots de test en même temps : s'il en tourne déjà un, il reprendra le site au passage suivant.
export async function lancerRobotVerif(max = 15): Promise<{ lance: boolean; raison?: string }> {
  const jeton = Deno.env.get("GITHUB_ACTIONS_TOKEN");
  if (!jeton) return { lance: false, raison: "clé GitHub absente" };
  const h = { authorization: `Bearer ${jeton}`, accept: "application/vnd.github+json", "user-agent": "bingoo" };
  const base = "https://api.github.com/repos/maisonravita/bingoo/actions";
  const test = (l: any) => (l?.workflow_runs ?? []).filter((x: any) => /captures|verif-apps/.test(String(x.path ?? ""))).length;
  const [enCours, enAttente] = await Promise.all(["in_progress", "queued"].map((st) => fetch(`${base}/runs?status=${st}&per_page=30`, { headers: h }).then((x) => x.json()).catch(() => null)));
  if (test(enCours) + test(enAttente) > 0) return { lance: false, raison: "un robot de test tourne déjà" };
  const r = await fetch(`${base}/workflows/verif-apps.yml/dispatches`, { method: "POST", headers: h, body: JSON.stringify({ ref: "main", inputs: { max: String(max) } }) });
  return { lance: r.status === 204, raison: r.status === 204 ? undefined : `GitHub ${r.status}` };
}
