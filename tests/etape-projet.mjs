import assert from "node:assert/strict";
import { etatProjet } from "../supabase/functions/_shared/etape-projet.mjs";

const base = { regime: "build", projet: true, inspiration: "Rankhog", nomProjet: "Temera", analyse: { statut: "fait", pages: 20 }, conception: { source: "ia" }, job: null, app: null, plan_valide: false, videos: 0 };
const cas = (x) => etatProjet({ ...base, ...x });

assert.equal(cas({ projet: false }).etape, "decouverte");
assert.equal(cas({ conception: null, analyse: { statut: "en_cours", pages: 8 } }).action.titre, "Bingoo analyse Rankhog page par page");
assert.equal(cas({ conception: null, analyse: null }).etape, "conception");
assert.equal(cas({ regime: "free" }).action.cible.module, "offres");
assert.ok(!/Temera/.test(JSON.stringify(cas({ regime: "free", conception: null }).action)) && cas({ regime: "free", conception: null }).action.cible.module === "offres", "rien de son SaaS avant paiement");
assert.equal(cas({ regime: "pro" }).action.cible.etape, 2);
assert.equal(cas({}).action.bouton, "Lancer la construction");
assert.equal(cas({ job: { statut: "en_cours", etape: "Écriture de l'écran produits" } }).action.enCours, true);
assert.equal(cas({ job: { statut: "erreur" } }).action.bouton, "Relancer la construction");
// Le cas réel de ce matin : Temera construit, à valider
const temera = cas({ job: { statut: "fini" }, app: { statut: "pret", a_valider: true, public: false, encaisse: false, nom: "Temera" } });
assert.equal(temera.etape, "lancement");
assert.equal(temera.action.titre, "Valide Temera et mets-le en ligne");
assert.deepEqual(temera.etapes.map((e) => e.fait), [true, true, true, false, false]);
assert.equal(cas({ app: { statut: "pret", public: true, encaisse: false } }).action.cible.onglet, "encaisser");
assert.equal(cas({ app: { statut: "pret", public: true, encaisse: true } }).action.cible.etape, 5);
assert.equal(cas({ app: { statut: "pret", public: true, encaisse: true }, plan_valide: true }).action.cible.module, "studio");
assert.equal(cas({ app: { statut: "pret", public: true, encaisse: true }, plan_valide: true, videos: 2 }).action.cible.module, "analytics");
assert.match(cas({ app: { statut: "pret", a_valider: true, refus: "Mise en ligne retenue : x." } }).action.titre, /^Finalise/);
assert.equal(cas({ app: { statut: "pret", a_valider: true, verification: true } }).action.enCours, true);
// Une seule action, toujours
for (const x of [{ projet: false }, {}, { app: { statut: "pret", a_valider: true } }]) assert.equal(typeof cas(x).action.titre, "string");
assert.equal(cas({ auto: { etat: "erreur", erreur: "Plafond atteint" } }).action.texte, "Plafond atteint");
// Crédit ou plafond IA atteint (Travita, 21 déc.) : le bureau dit « en pause », jamais « Bingoo construit » ni « arrêtée »
assert.equal(cas({ job: { statut: "en_cours", etape: "Relecture du SaaS", pause: true }, app: { statut: "erreur" } }).action.titre, "Temera est en pause");
assert.equal(cas({ conception: null, auto: { etat: "pause" } }).etape, "conception");
console.log("etape-projet : ok");

const prive={statut:"pret",public:false,a_valider:true};
assert.equal(cas({app:{...prive,qualite:"a_corriger"}}).action.titre,"Corrige les défauts de Temera");
assert.doesNotMatch(cas({app:{...prive,qualite:"attente"}}).action.texte,/testé par/);
assert.equal(cas({app:{statut:"pret",public:true,encaisse:true},plan_valide:true,videos:0,auto:{etat:"rendus"}}).action.enCours,true);
assert.match(cas({regime:"free"}).action.texte,/Premium/);
