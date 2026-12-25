// Quand un créateur arrête Bingoo, ses clients ne paient plus pour rien (Jean, 25 déc. 2026). Chaque matin :
//  - abonnement Bingoo arrêté ou impayé depuis plus de 5 jours : les abonnements de SES clients à CE SaaS sont mis en pause chez Stripe (aucune facture, rien n'est résilié) ;
//    chaque client est prévenu, et le SaaS reste ouvert jusqu'à la fin de la dernière période payée, même un an (saas_fin_payee) ;
//  - le créateur revient : ce que Bingoo a mis en pause reprend, et seulement cela ;
//  - avant l'effacement, 90 jours après l'arrêt ou la dernière période payée : deux avis, à 60 et 83 jours. Sans le second, rien n'est effacé (purge_old_data).
// Les autres produits vendus par le créateur avec le même compte Stripe ne sont jamais touchés : seules comptent les lignes marquées au nom de ce SaaS.
// deno-lint-ignore-file no-explicit-any
import { admin } from "./core.ts";
import { sendSystem, teamAddress } from "./mail.ts";
import { mailArret } from "./app-mails.ts";
import { cleDeTest, finPeriode, ranger } from "./stripe-evenements.mjs";
import { alerterPanne } from "./alertes.ts";

async function stripeCreateur(cle: string, chemin: string, corps?: Record<string, string>) {
  const r = await fetch(`https://api.stripe.com/v1/${chemin}`, { method: corps ? "POST" : "GET", headers: { authorization: `Bearer ${cle}`, ...(corps ? { "content-type": "application/x-www-form-urlencoded" } : {}) }, body: corps ? new URLSearchParams(corps) : undefined, signal: AbortSignal.timeout(20000) }), d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Stripe : ${d?.error?.message ?? r.status}`); return d;
}
/** Abonnements vivants de ce SaaS, tous les clients. */
async function abonnements(cle: string, slug: string) {
  const out: any[] = []; let apres = "";
  for (let i = 0; i < 100; i++) { const d = await stripeCreateur(cle, `subscriptions?status=all&limit=100${apres ? `&starting_after=${apres}` : ""}`); out.push(...(d.data ?? [])); if (!d.has_more || !d.data?.length) break; apres = d.data.at(-1).id; }
  return out.filter((s) => s.metadata?.app === slug && ["active", "trialing", "past_due", "unpaid"].includes(s.status));
}
/** Met en pause chaque abonnement en gardant la fin de la période vraiment payée. Rend les clients concernés. */
export async function pauserClients(cle: string, slug: string) {
  const out: { customer: string; fin: string | null; paye: boolean }[] = [];
  for (const s of await abonnements(cle, slug)) if (!s.pause_collection) { const fin = finPeriode(s); await stripeCreateur(cle, `subscriptions/${s.id}`, { "pause_collection[behavior]": "void", "metadata[bingoo_pause]": "1", "metadata[bingoo_fin]": fin ?? "" }); out.push({ customer: String(s.customer), fin, paye: s.status === "active" }); }
  return out;
}
export async function reprendreClients(cle: string, slug: string) {
  const out: { customer: string; fin: string | null; paye: boolean }[] = [];
  for (const s of await abonnements(cle, slug)) if (s.pause_collection && s.metadata?.bingoo_pause === "1") { await stripeCreateur(cle, `subscriptions/${s.id}`, { pause_collection: "", "metadata[bingoo_pause]": "", "metadata[bingoo_fin]": "" }); out.push({ customer: String(s.customer), fin: finPeriode({ ...s, pause_collection: null }), paye: s.status === "active" }); }
  return out;
}
const jour = (d: string | number) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
/** Chaque client concerné : la date payée est rangée en base (le SaaS reste ouvert jusque-là), puis un e-mail. */
async function prevenirClients(a: any, touches: { customer: string; fin: string | null; paye: boolean }[], arrete: boolean, contact: string, test: boolean) {
  const nom = a.spec?.nom ?? "votre logiciel", mois = new Date().toISOString().slice(0, 10);
  const { data: users, error } = await admin.from("saas_app_users").select("id, email, stripe_customer, abonnement").eq("app_id", a.id).limit(10000); if (error) throw error;
  for (const u of (users ?? []) as any[]) {
    const t = touches.find((x) => x.customer === u.stripe_customer), unique = arrete && u.abonnement?.unique && u.abonnement.statut === "active"; if (!t && !unique) continue;
    if (t && arrete && t.paye) { const { error: e } = await admin.from("saas_app_users").update({ abonnement: ranger({ ...(u.abonnement ?? {}), statut: "active", fin_periode: t.fin }, test) }).eq("id", u.id); if (e) throw e; }
    const question = contact ? `\n\nUne question, ou un remboursement à demander ? Écrivez au responsable de ${nom} : ${contact}` : "";
    const texte = !arrete ? `Bonjour,\n\n${nom} reprend normalement, et votre abonnement aussi. Vos données sont intactes. Prochain prélèvement : ${t?.fin ? jour(t.fin) : "à votre prochaine échéance"}.\n\nVous ne souhaitez pas continuer ? Résiliez avant cette date dans « Mon abonnement ».${question}`
      : unique ? `Bonjour,\n\nLe responsable de ${nom} a arrêté son activité sur ce service. Vous l'avez payé en une fois : votre accès reste ouvert un an après votre achat, et 90 jours au moins à partir d'aujourd'hui.\n\nPensez à récupérer vos données d'ici là.${question}`
      : `Bonjour,\n\nLe responsable de ${nom} a arrêté son activité sur ce service. Vous ne serez plus prélevé.\n\n${t!.paye && t!.fin ? `Vous avez déjà payé jusqu'au ${jour(t!.fin)} : votre accès reste ouvert jusqu'à cette date. ` : ""}Pensez à récupérer vos données d'ici là. Si le service reprend, vous en serez prévenu par e-mail.${question}`;
    await mailArret(a, a.slug, u, arrete ? `${nom} : votre abonnement s'arrête` : `${nom} reprend`, texte, `${arrete ? "arret" : "reprise"}-${u.id}-${mois}`).catch((e) => alerterPanne(`arret-${a.slug}`, "un client d'un SaaS arrêté n'a pas été prévenu", `${a.slug} : ${String(e?.message ?? e).slice(0, 200)}`));
  }
}
const ecrireUneFois = async (w: any, type: string, sujet: string, texte: string) => {
  const { error } = await admin.from("saas_relances").insert({ workspace_id: w.id, type, at: new Date().toISOString() }); if (error) return false;
  try { const to = await teamAddress(w); if (!to) throw new Error("aucune adresse"); await sendSystem({ to, subject: sujet, text: texte, key: `${type}-${w.id}` }); return true; }
  catch (e) { await admin.from("saas_relances").delete().eq("workspace_id", w.id).eq("type", type); console.error(type, (e as Error)?.message); return false; } // pas parti : retenté demain, et rien n'est effacé d'ici là
};

export async function suivreArrets() {
  const bilan = { pauses: 0, reprises: 0, avis: 0, echecs: 0 };
  // 1. Clients des SaaS arrêtés, ou repris
  const { data: apps, error } = await admin.from("saas_apps").select("id, slug, workspace_id, paiement, spec, domaine, domaine_statut, email_dom").eq("paiement->>actif", "true").limit(5000); if (error) throw error;
  for (const a of (apps ?? []) as any[]) {
    const { data: arrete, error: e } = await admin.rpc("saas_proprio_arrete", { p_ws: a.workspace_id }); if (e || !!arrete === !!a.paiement?.pause_clients) continue;
    try {
      const { data: cle } = await admin.rpc("saas_cle_lire", { p_app: a.id, p_champ: "stripe_key" }); if (!cle) continue;
      const touches = arrete ? await pauserClients(cle, a.slug) : await reprendreClients(cle, a.slug), n = touches.length; bilan[arrete ? "pauses" : "reprises"] += n;
      const { data: w } = await admin.from("workspaces").select("*").eq("id", a.workspace_id).single(), nom = a.spec?.nom ?? "ton SaaS";
      await prevenirClients(a, touches, !!arrete, await teamAddress(w).catch(() => "") ?? "", cleDeTest(cle));
      const { pause_clients: _p, ...pay } = a.paiement; const { error: e2 } = await admin.from("saas_apps").update({ paiement: arrete ? { ...pay, pause_clients: new Date().toISOString() } : pay }).eq("id", a.id); if (e2) throw e2;
      if (n && arrete) await ecrireUneFois(w, `clients-pause-${new Date().toISOString().slice(0, 10)}-${a.slug}`, `Tes clients de ${nom} ne sont plus prélevés`, `Bonjour,\n\nTon abonnement Bingoo est arrêté. Pour que personne ne paie un service fermé, Bingoo a mis en pause ${n} abonnement${n > 1 ? "s" : ""} de tes clients sur ton compte Stripe : aucune nouvelle facture ne part, rien n'est résilié.\n\nIls ont été prévenus par e-mail. ${nom} reste ouvert jusqu'à la fin de la dernière période payée, abonnements annuels compris. Si l'un d'eux te demande un remboursement, il se fait dans ton Stripe.\n\nSi tu reprends Bingoo Premium, tout repart tout seul : https://www.bingoo.fr/#/abonnement`);
    } catch (x) { bilan.echecs++; await alerterPanne(`pause-${a.slug}`, "des clients d'un SaaS arrêté sont peut-être encore prélevés", `${a.slug} (espace ${a.workspace_id}) : ${String((x as Error)?.message ?? x).slice(0, 200)}. Nouvel essai demain ; si la clé Stripe du créateur ne marche plus, écris-lui.`); }
  }
  // 2. Avis avant effacement
  const { data: partis, error: e3 } = await admin.from("workspaces").select("*").in("plan_status", ["canceled", "incomplete_expired"]).neq("plan", "fondateur").lt("period_end", new Date(Date.now() - 60 * 864e5).toISOString()).limit(2000); if (e3) throw e3;
  for (const w of (partis ?? []) as any[]) {
    const { data: payee, error: e5 } = await admin.rpc("saas_fin_payee", { p_ws: w.id }); if (e5) throw e5;
    const fin = new Date(Math.max(Date.parse(w.period_end), payee ? Date.parse(String(payee)) : 0)).toISOString(), jours = Math.floor((Date.now() - Date.parse(fin)) / 864e5); if (jours < 60) continue; // un client a encore payé, ou vient de finir
    const dernier = jours >= 83, reste = Math.max(7, 90 - jours), le = new Date(Date.now() + reste * 864e5).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    // Avis d'un arrêt précédent (il était revenu depuis) : ils ne comptent plus
    const { error: e4 } = await admin.from("saas_relances").delete().eq("workspace_id", w.id).in("type", ["effacement-30", "effacement-7"]).lt("at", fin); if (e4) throw e4;
    if (await ecrireUneFois(w, dernier ? "effacement-7" : "effacement-30", dernier ? `Dernier rappel : tes données Bingoo seront effacées le ${le}` : `Tes données Bingoo seront effacées le ${le}`, `Bonjour,\n\nTon abonnement Bingoo est terminé. Ton SaaS, tes vidéos, les comptes et les données de tes clients sont encore gardés. Ils seront effacés définitivement à partir du ${le}.\n\nPour les garder, reprends Bingoo Premium : tu retrouveras tout en l'état.\nPour les récupérer, connecte-toi et exporte ton projet, ou réponds à cet e-mail avant cette date : https://www.bingoo.fr/#/abonnement\n\nSi tu ne fais rien, aucune action n'est nécessaire de ta part.`)) bilan.avis++;
  }
  return bilan;
}
