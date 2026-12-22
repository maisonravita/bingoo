// Coût complet d'un projet et plafond par construction (22 déc. 2026)
import assert from "node:assert/strict";
import { coutProjet, peutLancer, PLAFOND_PROJET } from "../supabase/functions/_shared/cout-projet.mjs";
const job = { id: "j1", app_id: "a1", cree: "2026-12-22T10:00:00Z", maj: "2026-12-22T10:10:00Z" };
const u = (min, cost_eur, feature, contexte) => ({ at: new Date(Date.parse(job.cree) + min * 6e4).toISOString(), cost_eur, feature, contexte });
const e = (min, eur, phase, cible, plus = {}) => u(min, eur, "build/v1", { projet: "j1", phase, cible, ...plus });
const c = coutProjet({ job, domaine: "x.fr", usage: [u(-20, 0.3, "decortiquer", { projet: "domaine:x.fr", phase: "analyse", cible: "x.fr" }), u(-10, 0.1, "build/conception", { projet: "domaine:x.fr", phase: "conception", cible: "x.fr" }), u(-9, 0.1, "build/conception", { projet: "domaine:x.fr", phase: "conception", cible: "x.fr" }),
  e(1, 0.1, "ecran", "a"), e(2, 0.1, "ecran", "b", { coupe: true }), e(3, 0.1, "reprise", "b"), e(4, 0.02, "retouche", "a"), u(600, 0.05, "construire/reparer/a1", { projet: "j1", phase: "reparation", cible: "a" }), u(601, 0.01, "saas/revue", { projet: "j1", phase: "revue", cible: "saas" }),
  u(5, 9, "build/v1", { projet: "autre", phase: "ecran", cible: "a" }), u(5, 9, "mingoo")] });
assert.deepEqual([c.analyse, c.conception, c.generation, c.corrections, c.controle, c.total], [0.3, 0.2, 0.2, 0.17, 0.01, 0.88]);
assert.deepEqual(c.dont_coupes, { appels: 1, eur: 0.1 }); assert.deepEqual(c.dont_refaits, { appels: 2, eur: 0.2 }); assert.equal(c.minutes, 10); assert.equal(c.precis, true);
// Avant cette version : même calcul par période, signalé comme approché
const vieux = coutProjet({ job, usage: [u(-5, 0.3, "decortiquer"), u(3, 1, "build/v1"), u(99, 1, "build/v1"), u(50, 0.06, "construire/reparer/a1")] });
assert.equal(vieux.total, 1.36); assert.equal(vieux.precis, false);
// Le plafond compte aussi les appels déjà partis ; un compteur illisible arrête tout
assert.equal(PLAFOND_PROJET, 1.5); assert.equal(peutLancer({ depense: 1, enVol: 1 }), true); assert.equal(peutLancer({ depense: 1.2, enVol: 1 }), false); assert.equal(peutLancer({ depense: NaN }), false);
console.log("coût par projet : OK");
