// Un bouton de paiement à montant fixe sur un site (« ajoute un bouton pour payer l'acompte de 30 € ») : le montant, la
// devise et le libellé sont enregistrés dans le projet (spec.site.paiements) ; le visiteur ne peut rien en changer, le
// serveur crée le paiement Stripe à partir de ces valeurs, avec la clé Stripe du site (mode test ou réel selon la clé).
export type PaiementSite = { id: string; libelle: string; montant: number; devise: string };

export const idPaiement = (libelle: string, montantCentimes: number) =>
  `${String(libelle).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "paiement"}-${montantCentimes}`;

/** Les paramètres de la session Stripe Checkout, tirés du projet seulement */
export function parametresPaiementSite(spec: any, id: string, slug: string, retour: string): Record<string, string> {
  const p: PaiementSite | undefined = ((spec?.site?.paiements ?? []) as PaiementSite[]).find((x) => x?.id === id);
  if (!p) throw new Error("Paiement introuvable");
  const montant = Math.round(Number(p.montant));
  if (!(montant >= 50 && montant <= 1_000_000)) throw new Error("Montant invalide");
  const devise = /^[a-z]{3}$/.test(String(p.devise)) ? String(p.devise) : "eur";
  const sep = retour.includes("?") ? "&" : "?";
  return {
    mode: "payment", locale: "fr",
    "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": devise,
    "line_items[0][price_data][unit_amount]": String(montant),
    "line_items[0][price_data][product_data][name]": `${String(p.libelle).slice(0, 80)} · ${String(spec?.nom ?? "").slice(0, 40)}`.slice(0, 120),
    "metadata[app]": slug, "metadata[paiement]": p.id, "payment_intent_data[metadata][app]": slug, "payment_intent_data[metadata][paiement]": p.id,
    "invoice_creation[enabled]": "true",
    success_url: `${retour}${sep}paiement=ok&session={CHECKOUT_SESSION_ID}`, cancel_url: `${retour}${sep}paiement=annule`,
  };
}
