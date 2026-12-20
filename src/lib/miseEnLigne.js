// Ce qu'il reste à faire après la mise en ligne (abonné Pro ou Build) : l'ordre qui mène au premier encaissement.
// « prix » est coché quand le membre a ouvert l'onglet Prix (gardé dans son navigateur, par SaaS).
export function etapesMiseEnLigne(app, vu = {}) {
  const s = app?.spec ?? app?.brouillon ?? {}, legal = s.legal ?? {};
  return [
    { id: "en_ligne", titre: "Ton SaaS est en ligne", texte: "Partage son adresse : c'est celle de ta page publique.", fait: app?.statut === "pret" },
    { id: "stripe", titre: "Connecte ton Stripe", texte: "Sans Stripe, tes abonnés ne peuvent pas payer : c'est l'étape qui compte.", fait: !!app?.paiement?.actif, onglet: "encaisser" },
    { id: "prix", titre: "Vérifie tes prix", texte: "Tes formules et leur prix, tels que tes clients les verront.", fait: !!vu.prix, onglet: "prix" },
    { id: "legal", titre: "Complète tes infos légales", texte: "Nom, SIRET, adresse : tes mentions légales et CGV se remplissent seules.", fait: !!(String(legal.editeur ?? "").trim() && String(legal.email ?? "").trim()), onglet: "legal" },
    { id: "clients", titre: "Lance ton plan pour tes 10 premiers clients", texte: "Juste en dessous, à l'étape 5.", fait: !!vu.clients },
  ];
}
