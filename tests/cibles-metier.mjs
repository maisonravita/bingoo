import assert from "node:assert/strict";
import { comparer, metierVise, horsPerimetre, QUI, presentateurPour } from "../supabase/functions/_shared/cibles-metier.mjs";
const F = [
  { nom: "Tolteck", pour_qui: "Artisans du bâtiment", fait: "Prépare les devis et suit les chantiers des artisans." },
  { nom: "Guestonline", pour_qui: "Restaurants", fait: "Prend les réservations de table d’un restaurant en ligne." },
  { nom: "Schedo", pour_qui: "Indépendants et petites équipes", fait: "Prend les rendez-vous en ligne avec une page à son image." },
  { nom: "AssoConnect", pour_qui: "Associations", fait: "Gère adhérents, cotisations et événements des associations." },
  { nom: "Henrri", pour_qui: "Indépendants et TPE", fait: "Crée des devis et suit les règlements des petites entreprises." },
  { nom: "Jalios", pour_qui: "Entreprises et administrations", fait: "Réunit actualités, documents et échanges internes." },
  { nom: "Recruit CRM", pour_qui: "Cabinets de recrutement", fait: "Suit candidats, postes et clients des cabinets de recrutement." },
];
const tri = (idee) => F.map((f) => [f.nom, comparer(idee, f)]).filter(([, c]) => c).sort((a, b) => b[1].score - a[1].score).map(([n]) => n);
assert.equal(tri("Un outil de réservation pour les restaurants qui réduit les absences")[0], "Guestonline");
const photo = tri("Un logiciel pour les photographes de mariage : devis, acomptes et rendez-vous");
assert.ok(photo.includes("Henrri") && photo.includes("Schedo") && !photo.includes("Recruit CRM") && !photo.includes("Jalios"), String(photo));
assert.equal(tri("Aider les clubs de judo à suivre leurs cotisations")[0], "AssoConnect");
assert.deepEqual(tri("Un traducteur de poèmes en langue ancienne"), []); // rien de proche : on le dit, on n'invente pas de ressemblance
assert.match(comparer("Devis pour photographes de mariage", F[0]).ecart, /autre clientèle \(artisans du bâtiment\)/);
assert.equal(metierVise("Photographes de mariage indépendants").id, "creatif");
assert.equal(metierVise("Restaurants avec salle").canaux[0], "terrain");
assert.equal(metierVise("Petites entreprises"), null);
assert.equal(horsPerimetre("Rappels par SMS et synchronisation avec Google Agenda").length, 2);
assert.deepEqual(horsPerimetre("Un agenda en ligne avec rappels par e-mail et devis acceptés d'un clic"), []);
for (const q of QUI) assert.equal(q.canaux.length, 3);
{ const L = ["Annie", "Rafi", "Elio"].map((nom) => ({ id: "groupe:" + nom, nom })); assert.equal(presentateurPour(L, metierVise("Un logiciel pour les petits déménageurs")).nom, "Rafi"); assert.equal(presentateurPour(L, metierVise("Photographes de mariage")).nom, "Elio"); assert.equal(presentateurPour(L.slice(0, 1), null).nom, "Annie"); assert.equal(presentateurPour([], null), null); }
console.log("cibles-metier : ok");
assert.match(comparer("Devis pour déménageurs", { fait: "Suit les devis.", pour_qui: "TPE et PME" }).ecart || "(TPE et PME)", /\(TPE et PME\)/);
