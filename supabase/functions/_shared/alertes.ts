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

/** Aucun client payé ne reste bloqué sans réponse (25 déc. 2026). Livré = SaaS prêt et trois vidéos montées. Sinon, une fois par étape, le membre ET Jean sont prévenus :
 *  plafond de livraison atteint (7,50 €), 48 h, puis 72 h, où le remboursement intégral est proposé si le logiciel n'est pas livré. Le remboursement se fait dans Stripe, par Jean (docs/ouverture.md). */
export async function livraisonsEnRetard() {
  const { data: payes, error } = await admin.from("saas_relances").select("workspace_id, at").like("type", "paiement-%").gt("at", new Date(Date.now() - 30 * 864e5).toISOString()).limit(1000);
  if (error) throw error;
  const { aiSpent } = await import("./core.ts"), { sendSystem, teamAddress } = await import("./mail.ts"), { COUT_MAX_CLIENT } = await import("./capacite.mjs"); let n = 0;
  for (const p of (payes ?? []) as any[]) {
    const combien = { count: "exact" as const, head: true };
    const [{ data: w }, { count: livres, error: lu }, { count: videos, error: lv }] = await Promise.all([admin.from("workspaces").select("*").eq("id", p.workspace_id).maybeSingle(), admin.from("saas_apps").select("id", combien).eq("workspace_id", p.workspace_id).eq("statut", "pret"), admin.from("ugc_videos").select("id", combien).eq("workspace_id", p.workspace_id).not("montage_url", "is", null)]);
    const etat = (w?.profile as any)?.onboarding_v1?.auto?.etat;
    if (lu || lv || !w || w.plan_status !== "active" || (livres && (etat === "fini" || (videos ?? 0) >= 3))) continue;
    const age = Date.now() - Date.parse(p.at), etape = age >= 72 * 3600e3 ? "retard-72" : age >= 48 * 3600e3 ? "retard-48" : (await aiSpent(p.workspace_id, p.at)) >= COUT_MAX_CLIENT ? "plafond-livraison" : null; if (!etape) continue;
    const { error: deja } = await admin.from("saas_relances").insert({ workspace_id: p.workspace_id, type: etape, at: new Date().toISOString() });
    if (deja) continue;
    n++;
    const quoi = livres ? "tes vidéos de lancement" : "ton logiciel", rembourser = etape === "retard-72" && !livres;
    const texte = livres ? "Ton logiciel est prêt et utilisable dès maintenant. Tes vidéos de lancement demandent plus de temps que prévu : nous nous en occupons, tu n'as rien à faire et rien à payer de plus.\n\nSi tu préfères une autre solution, réponds simplement à cet e-mail."
      : rembourser ? "Ton logiciel n'est toujours pas livré, 72 heures après ton paiement. Ce n'est pas ce que nous t'avions promis. Tu as le choix :\n\n- le remboursement intégral de ton paiement : réponds « remboursement » à cet e-mail ;\n- continuer : réponds « j'attends », nous terminons ton projet et tu peux changer d'avis à tout moment.\n\nTon projet est gardé dans les deux cas."
      : "Ton logiciel demande plus de temps que prévu. Ton projet est gardé, nous nous en occupons, tu n'as rien à faire et rien à payer de plus.\n\nS'il n'est pas livré 72 heures après ton paiement, tu pourras demander le remboursement intégral. Une question ? Réponds à cet e-mail.";
    const prevenu = await teamAddress(w as any).then((to) => sendSystem({ to: to!, replyTo: "bingoo@maisonravita.fr", subject: rembourser ? "Ton logiciel est en retard : remboursement ou suite, tu choisis" : `Bingoo : ${quoi} ${livres ? "prennent" : "prend"} du retard`, text: `Bonjour,\n\n${texte}`, key: `${etape}-${p.workspace_id}` })).then(() => true, (e) => { console.error(etape, (e as Error)?.message); return false; });
    await alerterPanne(`${etape}-${p.workspace_id}`, rembourser ? "72 h sans livraison : remboursement proposé au membre" : `client payé en attente de ${livres ? "ses vidéos" : "son logiciel"}`, `« ${w.name} » (espace ${p.workspace_id}) a payé le ${new Date(p.at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}. ${etape === "plafond-livraison" ? `Sa livraison a déjà coûté ${COUT_MAX_CLIENT} €, le maximum prévu, sans être terminée.` : `Livraison incomplète après ${etape.slice(7)} h.`} État : ${etat ?? "inconnu"}. ${prevenu ? "Le membre vient d'être prévenu par e-mail." : "ATTENTION : l'e-mail au membre n'est pas parti, écris-lui."} ${rembourser ? "S'il répond « remboursement » : Stripe > Paiements > Rembourser (total), puis Abonnements > Annuler immédiatement." : livres ? "Vérifie le solde HeyGen, puis relance la vidéo depuis Studio UGC ou propose-lui une autre solution." : "Ouvre l'administration et relance la construction."}`);
  }
  return n;
}

/** Trafic et stockage Supabase : prévenu à 80 %, ou dès que le rythme du cycle mène au dépassement. Limites de l'offre dans app_secrets : « supabase_trafic_go » (5 en gratuit, 250 en Pro) et « stockage_max_mo ». Un rappel par jour. */
export async function alertesConsommation() {
  const { bilanTrafic } = await import("./consommation.mjs"), { data, error } = await admin.from("app_secrets").select("name, value").in("name", ["conso_trafic", "supabase_trafic_go", "stockage_max_mo", "conso_alerte_le"]); if (error) throw error;
  const v = Object.fromEntries((data ?? []).map((x: any) => [x.name, x.value])), { data: mo, error: e } = await admin.rpc("bingoo_stockage_mo"); if (e) throw e;
  const max = Number(v.stockage_max_mo) || 1000, b = bilanTrafic(JSON.parse(v.conso_trafic ?? "{}").jours, { limiteGo: Number(v.supabase_trafic_go) || 5 }), alertes = [...b.alertes, ...(Number(mo) >= max * 0.8 ? [`fichiers : ${Math.round(Number(mo))} Mo sur ${max}`] : [])], jour = new Date().toISOString().slice(0, 10);
  if (alertes.length && v.conso_alerte_le !== jour) { await admin.from("app_secrets").upsert({ name: "conso_alerte_le", value: jour }); await alerterPanne("consommation", "Supabase : limite de l'offre en vue", `${alertes.join(" ; ")}. Au-delà, Supabase peut bloquer Bingoo et les SaaS des membres. Détail : tableau de bord Supabase > Usage. Après un changement d'offre, mets « supabase_trafic_go » et « stockage_max_mo » à jour dans app_secrets.`); }
  return { ...b, alertes, stockage_mo: Number(mo) };
}

/** Prévenir avant la fermeture des ventes, au rythme de la demande : le seuil est le double des ventes et des inscrits en attente des dernières 24 heures (5 au moins). Puis inviter la liste d'attente. */
export async function alertesCapacite() {
  const { data: acces } = await admin.from("app_secrets").select("value").eq("name", "build_acces").maybeSingle(); if (acces?.value !== "ouvert") return null; // ventes fermées : rien à anticiper, personne à inviter
  const { placesOuvertes } = await import("./build-v1.ts"), { MO_CLIENT, delaiMinutes, texteDelai } = await import("./capacite.mjs"), { places, etat: e } = await placesOuvertes(), dites: string[] = [], hier = new Date(Date.now() - 864e5).toISOString();
  const compter = async (q: any) => { const { count, error } = await q; if (error) throw error; return count ?? 0; }, tete = { count: "exact" as const, head: true };
  const [ventes, attendent] = await Promise.all([compter(admin.from("saas_relances").select("workspace_id", tete).like("type", "paiement-%").gt("at", hier)), compter(admin.from("attente_premium").select("workspace_id", tete).is("invite_at", null))]), voulu = Math.max(5, 2 * (ventes + attendent)), promis = e.attente + e.videos;
  const dire = async (cle: string, sujet: string, texte: string) => { dites.push(cle); await alerterPanne(cle, sujet, texte); }, rythme = `${ventes} vente(s) en 24 h, ${attendent} personne(s) en attente.`;
  if (e.solde != null && e.solde < Math.max(Number(e.limite) * 0.3, (e.attente + voulu) * e.coutIA)) await dire("cap-anthropic", "Anthropic : bientôt à la limite", `Il reste ${e.solde.toFixed(2)} €. ${rythme} Pour tenir demain, il faut ${Math.ceil((e.attente + voulu) * e.coutIA)} € au plus : recharge ou relève la limite mensuelle, puis « ia_limite_mois_usd ».`);
  if (e.avatar != null && e.avatar !== Infinity && e.avatar < (promis + voulu) * e.avatarClient) await dire("cap-heygen", "HeyGen : solde bientôt trop bas", `Il reste ${e.avatar.toFixed(2)} $, pour ${promis} projet(s) déjà promis (${e.avatarClient} $ retenus chacun). ${rythme} Pour tenir demain : recharge ${Math.ceil((promis + voulu) * e.avatarClient - e.avatar)} $.`);
  if (e.stockage && e.stockage.pris + (promis + voulu) * MO_CLIENT > e.stockage.max) await dire("cap-stockage", "Stockage des vidéos bientôt plein", `${Math.round(e.stockage.pris)} Mo utilisés sur ${e.stockage.max}. ${rythme} Passe à l'offre Supabase supérieure, puis mets « stockage_max_mo » à jour dans app_secrets.`);
  if (places < voulu) await dire("cap-places", "Bingoo approche de sa capacité", `Encore ${places} client(s) possibles avant que les suivants passent sur la liste d'attente. ${rythme} ${e.attente} projet(s) à livrer.`);
  if (delaiMinutes(e.attente, e.max) > 12 * 60) await dire("cap-delai", "Délai de livraison long", `${e.attente} projets en attente : ${texteDelai(delaiMinutes(e.attente, e.max))}.`);
  return { places, attente: e.attente, attendent, dites, invites: await inviterAttente(places) };
}

/** Une place libre : la première personne de la liste est prévenue et la garde 24 heures. Un e-mail qui ne part pas remet la personne à sa place. */
export async function inviterAttente(places: number) {
  const { data, error } = await admin.rpc("inviter_attente", { p_places: places }); if (error) throw error;
  const { sendSystem } = await import("./mail.ts"); let n = 0;
  for (const x of (data ?? []) as any[]) {
    try { await sendSystem({ to: x.email, subject: "Ta place sur Bingoo Premium est prête", key: `attente-${x.workspace_id}-${String(x.invite_at).slice(0, 13)}`, text: "Bonjour,\n\nTu voulais lancer ton SaaS et Bingoo était complet. Une place vient de se libérer : elle t'est réservée pendant 24 heures.\n\nTon projet est gardé tel que tu l'as laissé. Reprends-le ici : https://www.bingoo.fr/#/explorer/bureau\n\nRien ne t'a été facturé. Passé ce délai, la place revient à la personne suivante et tu peux redemander la tienne quand tu veux." }); n++; }
    catch (e) { console.error("liste d'attente", (e as Error)?.message); await admin.from("attente_premium").update({ invite_at: null }).eq("workspace_id", x.workspace_id); }
  }
  return n;
}
