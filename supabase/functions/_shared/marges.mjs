// Argent réellement encaissé ce mois-ci, par client Stripe : paiements, remboursements et frais, en euros.
// Lignes = « balance_transactions » de Stripe avec leur source. Une facture à 0 € (code 100 %) n'apparaît pas : rien n'est encaissé.
export function parClient(lignes) {
  const m = {};
  for (const l of lignes ?? []) {
    if (l?.currency !== "eur") continue;
    const s = l.source ?? {}, c = String(s.customer?.id ?? s.customer ?? s.charge?.customer ?? "");
    if (!c || !["charge", "payment", "refund", "payment_refund"].includes(l.type)) continue;
    const x = m[c] ??= { encaisse: 0, frais: 0 };
    x.encaisse += Number(l.amount) || 0; x.frais += Number(l.fee) || 0;
  }
  for (const x of Object.values(m)) { x.encaisse = Math.round(x.encaisse) / 100; x.frais = Math.round(x.frais) / 100; }
  return m;
}
