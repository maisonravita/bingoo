// Alerte de panne (29 nov. 2026) : quand un service dont dépendent toutes les constructions tombe (crédit fal.ai épuisé,
// moteur de pages qui plante), Jean le sait tout de suite : une alerte dans l'administration et un e-mail, au plus une fois
// toutes les 3 heures par panne (sinon une boîte pleine pendant une panne longue).
import { admin } from "./core.ts";

export async function alerterPanne(cle: string, sujet: string, texte: string) {
  try {
    const nom = `panne_${cle.replace(/[^a-z0-9-]/gi, "").slice(0, 40)}_at`;
    const { data: der } = await admin.from("app_secrets").select("value").eq("name", nom).maybeSingle();
    if (der?.value && Date.now() - new Date(der.value).getTime() < 3 * 3600e3) return;
    await admin.from("app_secrets").upsert({ name: nom, value: new Date().toISOString() });
    await admin.from("admin_alertes").insert({ texte: `${sujet} : ${texte}`.slice(0, 1500) });
    const { data: to } = await admin.from("app_secrets").select("value").eq("name", "ia_alerte_email").maybeSingle();
    if (to?.value) {
      const { sendSystem } = await import("./mail.ts");
      await sendSystem({ to: to.value, subject: `Bingoo! · ${sujet}`, text: texte, key: `${nom}-${new Date().toISOString().slice(0, 13)}` }).catch(() => null);
    }
  } catch (e) { console.error("alerte de panne", e); }
}

/** Engagement de l'ouverture (24 déc. 2026) : remboursement proposé après 72 h sans SaaS livré. Prévenu à 48 h (il reste un jour pour agir) puis à 72 h, une fois chacun. */
export async function livraisonsEnRetard() {
  const { data: payes, error } = await admin.from("saas_relances").select("workspace_id, at").like("type", "paiement-%").lt("at", new Date(Date.now() - 48 * 3600e3).toISOString()).gt("at", new Date(Date.now() - 30 * 864e5).toISOString()).limit(1000);
  if (error) throw error;
  let n = 0;
  for (const p of (payes ?? []) as any[]) {
    const [{ data: w }, { count: livres, error: lu }] = await Promise.all([admin.from("workspaces").select("name, plan_status, profile").eq("id", p.workspace_id).maybeSingle(), admin.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", p.workspace_id).eq("statut", "pret")]);
    if (lu || !w || w.plan_status !== "active" || livres) continue;
    const h = Date.now() - Date.parse(p.at) >= 72 * 3600e3 ? 72 : 48;
    const { error: deja } = await admin.from("saas_relances").insert({ workspace_id: p.workspace_id, type: `retard-${h}`, at: new Date().toISOString() });
    if (deja) continue;
    n++;
    await alerterPanne(`retard${h}-${p.workspace_id}`, h === 72 ? "72 h sans livraison : remboursement à proposer" : "48 h sans livraison", `« ${w.name} » (espace ${p.workspace_id}) a payé le ${new Date(p.at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })} et n'a pas de SaaS livré. État : ${(w.profile as any)?.onboarding_v1?.auto?.etat ?? "inconnu"}. ${h === 72 ? "Propose-lui le remboursement complet ou l'attente (docs/ouverture.md)." : "Ouvre l'administration et relance la construction."}`);
  }
  return n;
}
