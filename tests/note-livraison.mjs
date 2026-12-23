// Note de livraison, corrections sans IA et direction artistique : règles pures (22 déc. 2026)
import assert from "node:assert/strict";
import fs from "node:fs";
import { noteLivraison, BAREME } from "../supabase/functions/_shared/note-livraison.mjs";
import * as P from "../supabase/functions/_shared/parcours.mjs";
import { COMPOSANTS } from "../supabase/functions/_shared/qualite-ecran.mjs";
import { epurer, emblemeDe, pageDepuis } from "../supabase/functions/_shared/direction-artistique.mjs";
import { ICONES } from "../supabase/functions/_shared/icones.ts";

assert.deepEqual(BAREME, { fonctions: 35, design: 25, experience: 15, securite: 15, commercial: 10 });
const spec = { nom: "Essai", collections: [{ nom: "demandes", label: "Demandes", champs: [{ nom: "nom", type: "texte" }, { nom: "jeton", type: "texte" }] }, { nom: "clients", champs: [{ nom: "nom", type: "texte" }] }],
  ecrans: [{ id: "a", titre: "Demandes", code: "const C = useCollection('clients');" }, { id: "p", titre: "Ma demande", public: true, ecriture: "demandes", lecture: [], code: "db.list('demandes')" }] };
// Lecture par lien protégé : accordée ; donnée sans code : jamais ouverte au public
const acces = P.accorderLectures(spec);
assert.deepEqual(acces.spec.ecrans[1].lecture, ["demandes"]); assert.equal(P.refus(acces.spec).length, 0);
const ouvert = structuredClone(spec); ouvert.ecrans[1].code = "db.list('clients')";
assert.deepEqual(P.accorderLectures(ouvert).poses, []); assert.equal(P.refus(ouvert).length, 1);
// La note : non vérifié vaut la moitié, un essentiel en échec bloque, sans revue visuelle rien n'est livrable
const contrat = P.contratParcours(acces.spec), tous = (ok) => contrat.map((p) => ({ id: p.id, ok }));
const mesures = { vues: ["ordinateur", "telephone"].map((vue) => ({ ecran: "a", vue, debord: 0, ecrase: 0, contraste: 0, sansNom: 0 })), erreursJs: [] };
const n = (ok, revue, s = acces.spec) => noteLivraison({ spec: s, contrat, resultats: tous(ok), mesures, revue });
assert.equal(n(true).parties.fonctions, 35); assert.equal(n(null).parties.fonctions, 0, "non vérifié = rien"); assert.equal(n(false).parties.fonctions, 0); assert.ok(n(null, { note: 10 }).bloquants.length, "un essentiel non vérifié bloque");
assert.equal(n(true).livrable, false, "sans revue visuelle"); assert.equal(n(true).total, null); assert.equal(n(true).statut, "a_verifier"); assert.ok(n(false, { note: 10 }).bloquants.length); assert.ok(n(true, { note: 10, bloquant: "page vide" }).bloquants.some((b) => b.includes("page vide")));
// Banal ne peut pas valoir 95 : sous 8/10, la note globale ne dépasse pas le design, et la note technique ne bouge pas
assert.equal(n(true, { note: 6 }).total, 60); assert.equal(n(true, { note: 7.9 }).total <= 79, true); assert.equal(n(true, { note: 6 }).statut, "refuse"); assert.equal(n(true, { note: 6 }).technique, n(true, { note: 9 }).technique);
// Un paiement ou un e-mail simulé ne rapporte aucun point et empêche « commercialisable » ; prouvé en réel, il compte
{ const c = [...contrat.filter((p) => !["paiement", "email"].includes(p.type)), { id: "paiement", type: "paiement", titre: "Payer", essentiel: true }], j = (reel) => noteLivraison({ spec: acces.spec, contrat: c, resultats: c.map((p) => ({ id: p.id, ok: true, ...(p.type === "paiement" && reel ? { reel } : {}) })), mesures, revue: { note: 9 } });
  assert.equal(j(false).detail.commercial["Paiement de l'abonnement"][0], 0); assert.notEqual(j(false).statut, "commercialisable"); assert.deepEqual(j(false).a_verifier.map((x) => x.etat), ["simule"]); assert.equal(j(true).detail.commercial["Paiement de l'abonnement"][0], 5); assert.equal(j(true).a_verifier.length, 0); }
assert.ok(n(true, { note: 5.5 }).bloquants.some((b) => b.startsWith("Design insuffisant"))); assert.ok(!n(true, { note: 7 }).bloquants.some((b) => b.startsWith("Design insuffisant"))); assert.equal(n(true, { note: 7 }).total <= 70, true, "la note globale reste honnête"); assert.notEqual(n(true, { note: 7 }).statut, "commercialisable"); assert.equal(n(true, { note: 7, bloquant: "illisible" }).livrable, false); assert.ok(!n(true, { note: 8 }).bloquants.some((b) => b.startsWith("Design insuffisant")));
// Le verrou : une bonne exécution avec une note trop basse reste retenue ; les SaaS d'avant (sans note) gardent leur règle
const app = (note) => ({ version: 2, spec: { parcours: contrat }, verif: { parcours: { version: 2, ok: true, echecs: [], note } } });
assert.equal(P.refusDeLivraison(app()), null); assert.equal(P.refusDeLivraison(app({ total: 93, livrable: true, revue_faite: true })), null);
assert.match(P.refusDeLivraison(app({ total: 84.5, livrable: false, revue_faite: true })), /84,5\/100/); assert.match(P.refusDeLivraison(app({ total: 85, livrable: false, revue_faite: false })), /revue visuelle/);
// Tout composant offert à l'IA doit être accepté par le contrôle avant enregistrement (sinon : réécritures payées pour rien)
const kit = [..."_pro _espace".split(" ")].filter((f) => fs.existsSync(`modeles/${f}.js`)).flatMap((f) => [...fs.readFileSync(`modeles/${f}.js`, "utf8").matchAll(/^function ([A-Z]\w+)/gm)].map((m) => m[1]));
assert.ok(kit.length > 10); assert.deepEqual(kit.filter((k) => !COMPOSANTS.includes(k)), []);
// Principes appliqués sans IA
const [s] = epurer([{ type: "hero", surtitre: "NOUVEAU", titre: "Vos devis — suivis", bouton: "Essayer →" }]);
assert.deepEqual(s, { type: "hero", titre: "Vos devis : suivis", bouton: "Essayer" });
for (const t of ["suivi de chantier", "réservation de coiffeur", "loyers d'un immeuble"]) { const e = emblemeDe(t); assert.ok(e && (Array.isArray(ICONES) ? ICONES.includes(e) : e in ICONES), t + " → " + e); }
assert.ok(pageDepuis({ nom: "Essai", pitch: "Un pitch.", ecrans: [] }).sections.some((x) => x.type === "tarifs"));
console.log("note de livraison : OK");
{ // 23 déc. 2026 (Elsa) : un geste que le robot n'a pas su faire ne donne ni ne retire de points ; un vrai échec en retire et bloque
  const c = ["creer", "creer", "creer", "creer", "compte", "isolation", "permissions"].map((type, i) => ({ id: "p" + i, titre: "P" + i, type, essentiel: true })), s = { ecrans: [], collections: [] };
  const n = (nature) => noteLivraison({ spec: s, contrat: c, resultats: c.map((p, i) => i ? { id: p.id, ok: true } : { id: p.id, ok: false, erreur: "x", ...(nature ? { nature } : {}) }) });
  const l = n("limite"), d = n("defaillance"); assert.equal(l.bloquants.length, 0); assert.ok(l.a_verifier.some((x) => x.id === "p0")); assert.notEqual(l.statut, "commercialisable"); assert.equal(d.bloquants.length, 1); assert.ok(l.technique > d.technique); }
