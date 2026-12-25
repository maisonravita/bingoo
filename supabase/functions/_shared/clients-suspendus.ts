// Quand un créateur arrête Bingoo, ses clients ne paient plus pour rien (Jean, 25 déc. 2026). Chaque matin :
//  - abonnement Bingoo arrêté ou impayé depuis plus de 5 jours : les abonnements de SES clients à CE SaaS sont mis en pause chez Stripe (aucune facture, rien n'est résilié) ;
//    le SaaS reste ouvert tant qu'un client a payé la période en cours, 35 jours au plus (saas_proprio_suspendu) ;
//  - le créateur revient : ce que Bingoo a mis en pause reprend, et seulement cela ;
//  - avant l'effacement à 90 jours : deux avis, à 60 et 83 jours. Sans le second, rien n'est effacé (purge_old_data).
// Les autres produits vendus par le créateur avec le même compte Stripe ne sont jamais touchés : seules comptent les lignes marquées au nom de ce SaaS.
// deno-lint-ignore-file no-explicit-any
import { admin } from "./core.ts";
import { sendSystem, teamAddress } from "./mail.ts";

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
export async function pauserClients(cle: string, slug: string) {
  let n = 0; for (const s of await abonnements(cle, slug)) if (!s.pause_collection) { await stripeCreateur(cle, `subscriptions/${s.id}`, { "pause_collection[behavior]": "void", "metadata[bingoo_pause]": "1" }); n++; }
  return n;
}
export async function reprendreClients(cle: string, slug: string) {
  let n = 0; for (const s of await abonnements(cle, slug)) if (s.pause_collection && s.metadata?.bingoo_pause === "1") { await stripeCreateur(cle, `subscriptions/${s.id}`, { pause_collection: "", "metadata[bingoo_pause]": "" }); n++; }
  return n;
}
const ecrireUneFois = async (w: any, type: string, sujet: string, texte: string) => {
  const { error } = await admin.from("saas_relances").insert({ workspace_id: w.id, type, at: new Date().toISOString() }); if (error) return false;
  try { const to = await teamAddress(w); if (!to) throw new Error("aucune adresse"); await sendSystem({ to, subject: sujet, text: texte, key: `${type}-${w.id}` }); return true; }
  catch (e) { await admin.from("saas_relances").delete().eq("workspace_id", w.id).eq("type", type); console.error(type, (e as Error)?.message); return false; } // pas parti : retenté demain, et rien n'est effacé d'ici là
};

export async function suivreArrets() {
  const bilan = { pauses: 0, reprises: 0, avis: 0, echecs: 0 }, { alerterPanne } = await import("./alertes.ts");
  // 1. Clients des SaaS arrêtés, ou repris
  const { data: apps, error } = await admin.from("saas_apps").select("id, slug, workspace_id, paiement, spec").eq("paiement->>actif", "true").limit(5000); if (error) throw error;
  for (const a of (apps ?? []) as any[]) {
    const { data: arrete, error: e } = await admin.rpc("saas_proprio_arrete", { p_ws: a.workspace_id }); if (e || !!arrete === !!a.paiement?.pause_clients) continue;
    try {
      const { data: cle } = await admin.rpc("saas_cle_lire", { p_app: a.id, p_champ: "stripe_key" }); if (!cle) continue;
      const n = arrete ? await pauserClients(cle, a.slug) : await reprendreClients(cle, a.slug); bilan[arrete ? "pauses" : "reprises"] += n;
      const { pause_clients: _p, ...pay } = a.paiement; const { error: e2 } = await admin.from("saas_apps").update({ paiement: arrete ? { ...pay, pause_clients: new Date().toISOString() } : pay }).eq("id", a.id); if (e2) throw e2;
      const { data: w } = await admin.from("workspaces").select("*").eq("id", a.workspace_id).single(), nom = a.spec?.nom ?? "ton SaaS";
      if (n && arrete) await ecrireUneFois(w, `clients-pause-${new Date().toISOString().slice(0, 10)}-${a.slug}`, `Tes clients de ${nom} ne sont plus prélevés`, `Bonjour,\n\nTon abonnement Bingoo est arrêté. Pour que personne ne paie un service fermé, Bingoo a mis en pause ${n} abonnement${n > 1 ? "s" : ""} de tes clients sur ton compte Stripe : aucune nouvelle facture ne part, rien n'est résilié.\n\n${nom} reste ouvert jusqu'à la fin de la période déjà payée par tes clients, 35 jours au plus. Préviens-les, et rembourse dans Stripe ceux qui ont payé plus loin (abonnement annuel).\n\nSi tu reprends Bingoo Premium, tout repart tout seul : https://www.bingoo.fr/#/abonnement`);
    } catch (x) { bilan.echecs++; await alerterPanne(`pause-${a.slug}`, "des clients d'un SaaS arrêté sont peut-être encore prélevés", `${a.slug} (espace ${a.workspace_id}) : ${String((x as Error)?.message ?? x).slice(0, 200)}. Nouvel essai demain ; si la clé Stripe du créateur ne marche plus, écris-lui.`); }
  }
  // 2. Avis avant effacement
  const { data: partis, error: e3 } = await admin.from("workspaces").select("*").in("plan_status", ["canceled", "incomplete_expired"]).neq("plan", "fondateur").lt("period_end", new Date(Date.now() - 60 * 864e5).toISOString()).limit(2000); if (e3) throw e3;
  for (const w of (partis ?? []) as any[]) {
    const jours = Math.floor((Date.now() - Date.parse(w.period_end)) / 864e5), dernier = jours >= 83, reste = Math.max(7, 90 - jours), le = new Date(Date.now() + reste * 864e5).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    // Avis d'un arrêt précédent (il était revenu depuis) : ils ne comptent plus
    const { error: e4 } = await admin.from("saas_relances").delete().eq("workspace_id", w.id).in("type", ["effacement-30", "effacement-7"]).lt("at", w.period_end); if (e4) throw e4;
    if (await ecrireUneFois(w, dernier ? "effacement-7" : "effacement-30", dernier ? `Dernier rappel : tes données Bingoo seront effacées le ${le}` : `Tes données Bingoo seront effacées le ${le}`, `Bonjour,\n\nTon abonnement Bingoo est terminé depuis ${jours} jours. Ton SaaS, tes vidéos, les comptes et les données de tes clients sont encore gardés. Ils seront effacés définitivement à partir du ${le}.\n\nPour les garder, reprends Bingoo Premium : tu retrouveras tout en l'état.\nPour les récupérer, connecte-toi et exporte ton projet, ou réponds à cet e-mail avant cette date : https://www.bingoo.fr/#/abonnement\n\nSi tu ne fais rien, aucune action n'est nécessaire de ta part.`)) bilan.avis++;
  }
  return bilan;
}
