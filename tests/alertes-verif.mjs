import test from "node:test";
import assert from "node:assert/strict";
import { demandeCorrection } from "../src/lib/presse.js";
import { etatVerif } from "../src/lib/verifRobot.js";

const app = { id: "a1", version: 3, spec: { ecrans: [{ id: "accueil", titre: "Accueil" }, { id: "cours", titre: "Cours" }] } };
test("robot : attente tant que la version vérifiée n'est pas celle en ligne", () => {
  assert.equal(etatVerif({ ...app, verif: null }).etat, "attente");
  assert.equal(etatVerif({ ...app, verif: { version: 2, ok: true, resultats: [] } }).etat, "attente");
  assert.equal(etatVerif({ ...app, verif: { version: 3, phase: "en_cours", resultats: [{ id: "cours", ok: false }] } }).etat, "attente");
});
test("robot : écrans à corriger avec leur titre, ou tout est vérifié", () => {
  const r = etatVerif({ ...app, verif: { version: 3, ok: false, resultats: [{ id: "accueil", ok: true }, { id: "cours", ok: false, erreur: "x is not defined" }] } });
  assert.equal(r.etat, "a_corriger"); assert.deepEqual(r.a_corriger, [{ id: "cours", titre: "Cours", probleme: "x is not defined" }]);
  assert.equal(etatVerif({ ...app, verif: { version: 3, ok: true, resultats: [{ id: "accueil", ok: true }] } }).etat, "attente");
  assert.equal(etatVerif({ ...app, verif: { version: 3, ok: true, resultats: [{ id: "accueil", ok: true }, { id: "cours", ok: true }] } }).etat, "ok");
});
test("demande de correction : nom, app_id et outils du connecteur", () => {
  const d = demandeCorrection("Testolia", "3c64e374");
  for (const m of [/Testolia/, /3c64e374/, /voir_saas/, /ecrire_ecran/]) assert.match(d, m);
});
