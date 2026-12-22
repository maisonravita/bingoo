// La preuve d'un revenu (22 déc. 2026) : comptes déposés de l'éditeur, ou chiffre publié par le fondateur. Toujours avec sa date et son lien.
// Un montant sans preuve (anciens projets, anciens favoris) ne s'affiche pas.
const HTTPS = /^https:\/\/[^\s"'<>]{4,500}$/;
export function lirePreuve(c) {
  const montant = typeof c?.montant_affiche === "string" ? c.montant_affiche.trim().slice(0, 60) : "";
  if (!montant || !["comptes", "fondateur"].includes(c?.preuve)) return null;
  const date = typeof c.date_chiffre === "string" ? c.date_chiffre.trim().slice(0, 30) : "";
  return { montant, date, titre: c.preuve === "comptes" ? "Chiffre d'affaires de l'entreprise" : "Revenus publiés par le fondateur",
    court: c.preuve === "comptes" ? montant.replace(/ de chiffre d['’]affaires/, " de CA") : montant,
    origine: c.preuve === "comptes" ? "Comptes déposés" : "Publié par le fondateur", source: HTTPS.test(c.source ?? c.source_url ?? "") ? (c.source ?? c.source_url) : null };
}
