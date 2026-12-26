import assert from "node:assert/strict";
import { ADAPTATIONS, BRIQUES, creerDepuisIdee, propositions } from "../src/lib/adaptations.js";
import { comparer, horsPerimetre, metierVise } from "../supabase/functions/_shared/cibles-metier.mjs";
// Extraits réels du catalogue livrable (25/12/2026) : chaque version adaptée doit s'appuyer sur un modèle qui existe
const F = [["Schedo", "Indépendants et petites équipes", "Prend les rendez-vous en ligne avec une page à son image."], ["Guestonline", "Restaurants", "Prend les réservations de table d’un restaurant en ligne."], ["Henrri", "Indépendants et TPE", "Crée des devis et suit les règlements des petites entreprises."], ["Tolteck", "Artisans du bâtiment", "Prépare les devis et suit les chantiers des artisans."], ["Sellsy", "TPE et PME", "Suit les prospects, les devis et les ventes au même endroit."], ["AssoConnect", "Associations", "Gère adhérents, cotisations et événements des associations."], ["Rentman", "Loueurs de matériel et prestataires événementiels", "Organise le matériel, les équipes et les devis des prestataires d’événements."], ["Dendreo", "Organismes de formation", "Gère les sessions, les stagiaires et les documents des organismes de formation."], ["Didask", "Entreprises et organismes de formation", "Crée des formations en ligne et suit la progression."], ["Guest Suite", "Réseaux et commerces de proximité", "Récolte et met en avant les avis des clients."], ["PlanningPME", "PME avec des équipes sur le terrain", "Planifie les équipes, les tâches et le matériel sur un même agenda."], ["Winlassie", "Responsables sécurité au travail", "Suit risques, accidents et actions de prévention."], ["Recruit CRM", "Cabinets de recrutement", "Suit candidats, postes et clients des cabinets de recrutement."], ["Beetween", "PME et cabinets de recrutement", "Suit les candidatures, de l’annonce à l’embauche."], ["XWiki", "Entreprises et organisations", "Rassemble les connaissances d’une équipe dans un wiki."], ["Mobility Work", "Usines et services de maintenance", "Planifie l’entretien et les pannes des machines."], ["Eurécia", "PME", "Gère congés, absences et temps de travail des salariés."], ["BoondManager", "Sociétés de conseil et de services", "Suit missions, consultants et marges des sociétés de conseil."], ["Smartloc", "Propriétaires bailleurs", "Aide les propriétaires à gérer baux, loyers et quittances."]].map(([nom, pour_qui, fait]) => ({ nom, pour_qui, fait }));
const SECTEURS = ["Réseaux sociaux et contenu", "Marketing et SEO", "Gestion de projet", "IA et automatisation", "Développeurs et no-code", "Paiement et finance", "Éducation et formation", "Données et analytics", "Collaboration et documents", "E-commerce", "Santé", "CRM et ventes", "Sécurité et conformité", "Commerce et restauration", "Paie et RH", "Immobilier", "Recrutement", "Facturation et comptabilité", "Support client", "Juridique", "Prospection et emailing", "Événements", "Logistique et transport", "Agences et freelances", "BTP et artisans"];
assert.deepEqual(Object.keys(ADAPTATIONS).sort(), [...SECTEURS].sort()); // aucun secteur sans alternative
const sansModele = [], titres = new Set();
for (const [s, L] of Object.entries(ADAPTATIONS)) for (const x of L) {
  assert.ok(x.idee.length >= 15 && x.idee.length <= 600 && x.briques.length >= 2, x.titre);
  assert.ok(x.briques.every((b) => BRIQUES[b]), x.titre);
  assert.deepEqual(horsPerimetre(x.idee), [], x.titre);
  assert.ok(!titres.has(x.titre)); titres.add(x.titre);
  if (!F.some((f) => comparer(x.idee, f))) sansModele.push(`${s} : ${x.titre}`);
}
if (process.env.VOIR) for (const [s, L] of Object.entries(ADAPTATIONS)) for (const x of L) console.log(s, "|", x.titre, "|", metierVise(x.idee)?.id, "|", F.map((f) => [f.nom, comparer(x.idee, f)?.score ?? 0]).filter((y) => y[1]).sort((p, q) => q[1] - p[1]).slice(0, 2).join(" ; "));
assert.deepEqual(sansModele, []);
const p = propositions("Santé", [{ nom: "Henrri", categorie: "Facturation et comptabilité" }, { nom: "Schedo", categorie: "Commerce et restauration" }]);
assert.deepEqual([p.cartes.length, p.adaptees.length], [0, 2]); // plus de hors-sujet quand on sait adapter
assert.equal(propositions("", [{ nom: "Schedo" }]).cartes.length, 1);
console.log("adaptations : ok");

// 26 déc. 2026 : chaque secteur affiché mène à au moins un SaaS, même quand une sélection est déjà validée ailleurs (cartes vides)
import { SECTEURS_DEFAUT } from "../src/lib/onboardingV1.js";
const CATALOGUE = ["CRM et ventes", "BTP et artisans", "Commerce et restauration", "Éducation et formation", "Événements", "Gestion de projet", "Collaboration et documents", "Données et analytics", "Recrutement", "Sécurité et conformité", "Agences et freelances", "E-commerce", "Facturation et comptabilité", "IA et automatisation", "Immobilier", "Marketing et SEO", "Paie et RH", "Paiement et finance", "Santé"];
for (const c of new Set([...SECTEURS_DEFAUT, ...CATALOGUE, ...Object.keys(ADAPTATIONS)])) assert.ok(propositions(c, []).adaptees.length >= 2, "secteur sans SaaS : " + c);
// Son idée devient toujours un SaaS, avec des briques certifiées
const i = creerDepuisIdee("Un logiciel pour les associations : cotisations et réservations de salles"); assert.match(i.titre, /associations et les clubs/); assert.match(i.compris, /qui s'occupe des réservations et rendez-vous et des adhérents/); assert.ok(i.briques.includes("adherents") && i.briques.includes("reservations"));
const v = creerDepuisIdee("quelque chose de vraiment très flou"); assert.equal(v.compris, ""); for (const x of [i, v]) assert.ok(x.briques.length === 4 && x.briques.every((b) => BRIQUES[b])); console.log("secteurs et idées : ok");
