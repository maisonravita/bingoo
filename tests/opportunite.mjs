import test from "node:test"; import assert from "node:assert/strict";
import { scoreOpportunite, ranger, libelleScore, POIDS } from "../supabase/functions/_shared/opportunite.mjs"; import { typeLogiciel } from "../supabase/functions/_shared/cibles-metier.mjs";
const base = { revenu_30j: 3000, g: 18.9, abonnements: 49, audience: "B2B", canaux: ["SEO", "Blog"], pays: "US" };
test("chaque critère a une note bornée et sa justification ; le non mesuré sort du calcul", () => {
  const s = scoreOpportunite({ fiche: { ...base, preuve: "fondateur", date_chiffre: "2026" }, famille: "reservation", mieux: ["Rappels"] });
  for (const a of s.axes) { assert.ok(a.note == null || (a.note >= 5 && a.note <= 98), a.id); assert.ok(a.pourquoi.length > 10, a.id); }
  const comptes = s.axes.filter((a) => a.note != null && POIDS[a.id]), t = comptes.reduce((n, a) => n + POIDS[a.id], 0);
  assert.equal(s.global, Math.round(comptes.reduce((n, a) => n + a.note * POIDS[a.id], 0) / t)); assert.equal(Object.values(POIDS).reduce((a, b) => a + b), 100);
  assert.equal(s.conseils.length, 2); assert.match(s.methode, /ni une chance de réussir/i); assert.match(s.methode, /Non mesuré.*concurrence/);
});
test("un produit pour développeurs, technique, est noté plus bas en faisabilité, clientèle et vidéo", () => {
  const simple = scoreOpportunite({ fiche: { ...base, description: "Prise de rendez-vous pour coachs" }, famille: "reservation" });
  const dev = scoreOpportunite({ fiche: { ...base, description: "REST API for SEC data", persona: "Developers building trading terminals" }, famille: "analyse" });
  const n = (s, id) => s.axes.find((a) => a.id === id).note;
  assert.ok(n(dev, "faisabilite") < n(simple, "faisabilite")); assert.ok(n(dev, "clientele") < n(simple, "clientele")); assert.ok(n(dev, "video") < n(simple, "video"));
});
test("plus de revenu prouvé = plus de demande ; la preuve est écrite, jamais « encaissé en 30 jours »", () => {
  const n = (rev) => scoreOpportunite({ fiche: { ...base, revenu_30j: rev, g: 0 }, famille: "crm" }).axes[0].note;
  assert.ok(n(50000) > n(3000) && n(3000) > n(100));
  const t = (f) => scoreOpportunite({ fiche: { ...base, ...f }, famille: "crm" }).axes[0].pourquoi;
  assert.match(t({ montant_affiche: "2 M€ de chiffre d'affaires", preuve: "comptes", date_chiffre: "2024" }), /2024.*comptes déposés/);
  assert.match(t({}), /Pas de revenu prouvé/); assert.doesNotMatch(t({ montant_affiche: "5 000 $ par mois", preuve: "fondateur" }), /30 jours|vérifié/);
});
test("concurrence : non mesurée, donc sans note et dite", () => {
  const a = scoreOpportunite({ fiche: base, famille: "crm" }).axes.find((x) => x.id === "concurrence");
  assert.equal(a.note, null); assert.match(a.pourquoi, /Non mesurée/);
});
const fiche = { categorie: "BTP et artisans", pour_qui: "Artisans du bâtiment", fait: "Prépare les devis.", pays: "FR", revenu_30j: 150000, preuve: "comptes", date_chiffre: "2025" };
const note = (reponses, plus = {}, f = {}) => scoreOpportunite({ fiche: { ...fiche, ...f }, famille: "gestion", profil: { categorie: "BTP et artisans", objectif: 3000, reponses, ...plus } });
test("chaque réponse du questionnaire change vraiment la note", () => {
  const r = { experience: "essai", motivation: "independance", disponibilite: "1a3h", technique: "ia" }, n = note(r).global;
  assert.ok(note({ ...r, disponibilite: "30min" }).global < n); assert.ok(note({ ...r, motivation: "liberte" }).global < n); assert.ok(note(r, { categorie: "Santé" }).global < n); assert.ok(note(r, { objectif: 900000 }).global < n);
  const dev = { pour_qui: "Développeurs", fait: "API de paiement" }; assert.ok(note({ ...r, technique: "aucune" }, {}, dev).global < note({ ...r, technique: "dev" }, {}, dev).global);
  const simple = (experience) => scoreOpportunite({ fiche, famille: "gestion", niveau: "adaptable", profil: { categorie: null, objectif: 3000, reponses: { ...r, experience } } }).global; assert.ok(simple("debutant") < simple("essai"));
  assert.ok(note({ ...r, disponibilite: "30min" }).a_savoir.length && !note(r).a_savoir.length, "une réserve n'est jamais présentée comme un atout");
});
test("sélection : 80 au moins, dans le domaine, triée ; sinon la vraie note, signalée", () => {
  const x = (d, categorie, n, revenu_30j = 1000) => ({ l: { domaine: d, categorie, revenu_30j }, score: { note: n } }), L = [x("a", "A", 81), x("b", "A", 88), x("c", "A", 84), x("d", "B", 95), x("e", "C", 74), x("f", "C", 70)], d = (p) => { const r = ranger(L, p); return [r.retenues.map((y) => y.l.domaine).join(), r.sous_seuil]; };
  assert.deepEqual(d({ categorie: "A" }), ["b,c", false]); assert.deepEqual(d({ categorie: null }), ["d,b", false]); assert.deepEqual(d({ categorie: "C" }), ["e", true]); assert.deepEqual(d({ categorie: "Z" }), ["", false]);
  assert.equal(ranger([x("loin", "A", 85, 1e6), x("proche", "A", 85, 3000)], { categorie: "A", objectif: 2000 }).retenues[0].l.domaine, "proche");
  assert.deepEqual([79, 80, 89, 90, 94, 95].map(libelleScore), ["Potentiel à confirmer", "Fort potentiel", "Fort potentiel", "Très fort potentiel", "Très fort potentiel", "Correspondance exceptionnelle"]);
});
test("une donnée absente n'est pas inventée ; comptes déposés avant chiffre du fondateur ; le type de logiciel se lit", () => {
  const vide = scoreOpportunite({ fiche: {}, famille: "gestion" }), n = (s, id) => s.axes.find((a) => a.id === id).note; assert.ok(vide.global < 60); for (const id of ["profil", "clientele", "differenciation", "concurrence"]) assert.equal(n(vide, id), null, id);
  assert.ok(n(note({}), "modele") > n(note({}, {}, { preuve: "fondateur" }), "modele")); assert.ok(n(note({}, {}, { date_chiffre: "2020" }), "modele") < n(note({}), "modele"));
  assert.equal(typeLogiciel({ fait: "Crée des devis et suit les règlements.", pour_qui: "Indépendants et TPE" }), "Logiciel de devis et de factures pour indépendants et TPE"); assert.equal(typeLogiciel({ fait: "?", pour_qui: "" }), "Logiciel en ligne");
});
