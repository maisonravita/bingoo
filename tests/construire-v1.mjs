import test from "node:test";
import assert from "node:assert/strict";
import { constructionOuverte, dossierLancement, instructionsConstruction } from "../src/lib/construireV1.js";

const brouillon = { intent: "idee", goal: 10000, price: 39, category: "Immobilier", selectedPlan: "bingoo_pro", projectName: "Velunieo",
  inspiration: { domaine: "balivillahub.com", nom: "Bali Villa Hub", revenu_30j: 10844, verifie_at: "2026-12-19T00:00:00Z", categorie: "Immobilier", fait: "Tired of searching through Facebook groups?", pour_qui: "Personnes cherchant une villa longue durée à Bali" } };

test("la construction s'ouvre seulement avec une offre choisie en mode test, ou un abonnement actif", () => {
  assert.equal(constructionOuverte(brouillon, "free", true), true);
  assert.equal(constructionOuverte(brouillon, "free", false), false, "sans mode test, un simple choix ne suffit pas");
  assert.equal(constructionOuverte({ ...brouillon, selectedPlan: null }, "free", true), false);
  assert.equal(constructionOuverte({}, "pro", false), true);
  assert.equal(constructionOuverte({}, "build", false), true);
});
test("dossier : concept en français, fonctions du métier, objectif chiffré", () => {
  const d = dossierLancement(brouillon);
  assert.equal(d.nom, "Velunieo");
  assert.match(d.concept, /alternative originale à Bali Villa Hub/);
  assert.ok(d.fonctionnalites.some((f) => /Catalogue de biens/.test(f)));
  assert.equal(d.objectif.clients, 257);
});
test("instructions : sans copier la marque, technique imposée, ZIP final, jamais le mot prompt", () => {
  const t = instructionsConstruction(brouillon);
  assert.match(t, /ne reprends ni sa marque/);
  assert.match(t, /Next\.js/);
  assert.match(t, /archive ZIP/);
  assert.doesNotMatch(t, /prompt/i);
  assert.ok(t.length < 6000);
});
