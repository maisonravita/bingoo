// Les montants des abonnements sont déjà mensualisés par appStripeSync.
// Ne jamais reconstituer un montant à partir du tarif actuel de la formule.
type Ligne = {
  stripe_customer: string | null;
  verifie_at: string | null;
  abonnement: { statut: string; montant: number | null; unique?: boolean; fin_periode?: string | null } | null;
};

export function bilanStripe(lignes: Ligne[], connexion: string, synchro: string | null, unique: boolean, maintenant = Date.now()) {
  const debut = Date.parse(connexion);
  const date = Date.parse(synchro ?? "");
  if (!Number.isFinite(debut) || !(date >= debut)) return { etat: "attente" };
  let centimes = 0;
  const clients = new Set<string>();
  for (const l of lignes) {
    const a = l.abonnement;
    if (a?.statut !== "active") continue;
    if (!l.stripe_customer || !(Date.parse(l.verifie_at ?? "") >= debut) || clients.has(l.stripe_customer))
      return { etat: "incomplet" };
    if (!a.unique && a.fin_periode && !(Date.parse(a.fin_periode) > maintenant)) return { etat: "attente" };
    clients.add(l.stripe_customer);
    if (!!a.unique !== unique || a.montant == null || !Number.isFinite(a.montant) || a.montant < 0)
      centimes = NaN;
    else centimes += Math.round(a.montant * 100);
  }
  return { etat: "ok", date: synchro, clients: clients.size, unique,
    euros: Number.isSafeInteger(centimes) ? centimes / 100 : null };
}
