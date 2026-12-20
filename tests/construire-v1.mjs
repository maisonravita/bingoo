import test from "node:test";
import assert from "node:assert/strict";
import { constructionOuverte, miseEnLigneOuverte, dossierLancement, instructionsConstruction, dossierPourConnecteur, demandeConnecteur } from "../src/lib/construireV1.js";

const brouillon = { intent: "idee", goal: 10000, price: 39, category: "Immobilier", selectedPlan: "bingoo_pro", projectName: "Velunieo",
  inspiration: { domaine: "balivillahub.com", nom: "Bali Villa Hub", revenu_30j: 10844, verifie_at: "2026-12-19T00:00:00Z", categorie: "Immobilier", fait: "Tired of searching through Facebook groups?", pour_qui: "Personnes cherchant une villa longue durée à Bali" } };

test("construire est gratuit (V1) ; la mise en ligne demande Pro ou Build ; les anciens comptes gardent leur parcours", () => {
  assert.equal(constructionOuverte(brouillon, "free"), true);
  assert.equal(constructionOuverte({ ...brouillon, selectedPlan: null }, "free"), true);
  assert.equal(constructionOuverte({}, "pro"), true);
  assert.equal(constructionOuverte({}, "build"), true);
  assert.equal(constructionOuverte(brouillon, "legacy"), false);
  assert.equal(miseEnLigneOuverte("free"), false);
  assert.equal(miseEnLigneOuverte("pro"), true);
  assert.equal(miseEnLigneOuverte("build"), true);
});
test("dossier : concept en français, fonctions du métier, objectif chiffré", () => {
  const d = dossierLancement(brouillon);
  assert.equal(d.nom, "Velunieo");
  assert.match(d.concept, /alternative originale à Bali Villa Hub/);
  assert.ok(d.fonctionnalites.some((f) => /Catalogue de biens/.test(f)));
  assert.equal(d.objectif.clients, 257);
});
test("instructions : sans copier la marque, technique imposée, jamais le mot prompt", () => {
  const t = instructionsConstruction(brouillon);
  assert.match(t, /ne reprends ni sa marque/);
  assert.match(t, /Next\.js/);
  assert.doesNotMatch(t, /prompt/i);
  assert.ok(t.length < 6000);
});
test("dossier du connecteur : respecte les contraintes de la table dossiers_projet", () => {
  const d = dossierPourConnecteur(brouillon);
  assert.equal(d.origine, "explorer");
  assert.equal(d.reference, "balivillahub.com");
  assert.ok(d.concept.length >= 10 && d.concept.length <= 8000);
  for (const k of ["clientele", "fonctionnalites", "tarifs", "differenciation"]) assert.ok(d[k].length <= 4000, k);
  const q = demandeConnecteur("11111111-2222-3333-4444-555555555555", brouillon);
  assert.match(q, /ouvrir_dossier/); assert.match(q, /creer_saas/); assert.match(q, /déjà validée/); assert.match(q, /Ne code jamais ce que Bingoo! fournit/);
  assert.doesNotMatch(q, /prompt/i);
});
