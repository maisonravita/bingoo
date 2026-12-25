// Lancer le robot de vérification (testeur + directeur artistique) tout de suite, sans attendre le passage planifié
// (1er déc. 2026). Clé GITHUB_ACTIONS_TOKEN ajoutée par Jean (droit « Actions » sur le dépôt bingoo seulement).
// Jamais deux robots de test en même temps : s'il en tourne déjà un, il reprendra le site au passage suivant.
export async function lancerRobotVerif(max = 15): Promise<{ lance: boolean; raison?: string }> {
  // Même clé de secours que les autres tâches : sans elle, le robot n'est jamais parti après la construction de Kelvo (22 déc. 2026)
  const { admin } = await import("./core.ts");
  const jeton = (await admin.from("app_secrets").select("value").eq("name", "github_dispatch_token").maybeSingle()).data?.value || Deno.env.get("GITHUB_ACTIONS_TOKEN"); // le jeton tenu à jour d'abord : l'autre, périmé, empêchait le départ immédiat
  if (!jeton) return { lance: false, raison: "clé GitHub absente" };
  const h = { authorization: `Bearer ${jeton}`, accept: "application/vnd.github+json", "user-agent": "bingoo" };
  const base = "https://api.github.com/repos/maisonravita/bingoo/actions";
  const test = (l: any) => (l?.workflow_runs ?? []).filter((x: any) => /captures|verif-apps/.test(String(x.path ?? ""))).length;
  const [enCours, enAttente] = await Promise.all(["in_progress", "queued"].map((st) => fetch(`${base}/runs?status=${st}&per_page=30`, { headers: h }).then((x) => x.json()).catch(() => null)));
  if (test(enCours) + test(enAttente) > 0) return { lance: false, raison: "un robot de test tourne déjà" };
  const r = await fetch(`${base}/workflows/verif-apps.yml/dispatches`, { method: "POST", headers: h, body: JSON.stringify({ ref: "main", inputs: { max: String(max) } }) });
  return { lance: r.status === 204, raison: r.status === 204 ? undefined : `GitHub ${r.status}` };
}

async function declencher(admin: any, fichier: string) {
  const jeton = (await admin.from("app_secrets").select("value").eq("name", "github_dispatch_token").maybeSingle()).data?.value || Deno.env.get("GITHUB_ACTIONS_TOKEN"); // le jeton tenu à jour d'abord : l'autre, périmé, empêchait le départ immédiat
  return jeton ? await fetch(`https://api.github.com/repos/maisonravita/bingoo/actions/workflows/${fichier}/dispatches`, { method: "POST", headers: { authorization: `Bearer ${jeton}`, accept: "application/vnd.github+json", "user-agent": "bingoo" }, body: JSON.stringify({ ref: "main" }) }).catch(() => null) : null;
}
/** Une tâche GitHub attendue par un membre part tout de suite, au plus une fois toutes les `minutes`. */
export async function lancerTache(admin: any, fichier: string, minutes: number) {
  const name = `tache_${fichier.replace(/\W/g, "_")}_at`;
  const { data } = await admin.from("app_secrets").select("value").eq("name", name).maybeSingle();
  if (data?.value && Date.now() - Date.parse(data.value) < minutes * 60e3) return false;
  await admin.from("app_secrets").upsert({ name, value: new Date().toISOString() });
  return (await declencher(admin, fichier))?.status === 204;
}

/** Lecteur de pages (Chrome, tâche explorer-decortiquer) : lancé dès qu'un membre attend. Le passage planifié toutes les 10 minutes
 *  n'est qu'un secours : GitHub ne l'exécute en réalité que toutes les 5 à 7 heures (constaté le 22 déc. 2026, projet bloqué 20 min).
 *  Rend false quand il n'y a plus rien à attendre : la conception part alors de la description. */
export async function attendreLecteurPages(admin: any, demandeAt: string): Promise<boolean> {
  const { decisionLecteur } = await import("./lecteur-pages.mjs");
  const { data } = await admin.from("app_secrets").select("value").eq("name", "lecteur_pages_at").maybeSingle();
  const d = decisionLecteur({ demande: demandeAt, dernier: data?.value ?? null, maintenant: Date.now() });
  if (d === "abandonner") return false;
  if (d === "lancer") {
    // Noté avant l'appel : deux membres au même moment ne lancent pas deux lecteurs (une seule tâche lit toute la file)
    await admin.from("app_secrets").upsert({ name: "lecteur_pages_at", value: new Date().toISOString() });
    const r = await declencher(admin, "explorer-decortiquer.yml");
    if (r?.status !== 204) {
      console.warn("lecteur de pages non lancé", r?.status ?? "sans clé");
      await admin.from("admin_alertes").insert({ texte: `Lecteur de pages non lancé (GitHub ${r?.status ?? "sans clé"}) : la conception part de la description du SaaS.` }).then(() => null, () => null);
      return false;
    }
  }
  return true;
}
