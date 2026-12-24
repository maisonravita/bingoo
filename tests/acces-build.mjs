// Bêta privée et arrêt d'urgence : qui construit, qui paie, et rien ne s'ouvre par erreur
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { decisionAcces, emailsDe, MSG_BETA, MSG_PAUSE } from "../supabase/functions/_shared/acces-build.mjs";
const liste = "Ana@ex.fr,\n paul@ex.fr ; pas-une-adresse";
assert.deepEqual(emailsDe(liste), ["ana@ex.fr", "paul@ex.fr"]);
assert.deepEqual(decisionAcces({ mode: undefined, liste: "", emails: ["x@ex.fr"] }), { ok: true, neuf: false, message: null }, "sans réglage, rien ne change");
assert.deepEqual(decisionAcces({ mode: "ouvert", liste: "", emails: [] }), { ok: true, neuf: true, message: null }, "ouvert à tous : personne ne retombe sur l'ancien moteur");
assert.deepEqual(decisionAcces({ mode: "beta", liste, emails: ["ANA@ex.fr"] }), { ok: true, neuf: true, message: null });
assert.equal(decisionAcces({ mode: "beta", liste, emails: ["xana@ex.fr"] }).message, MSG_BETA); assert.equal(decisionAcces({ mode: "beta", liste, emails: [] }).ok, false);
assert.equal(decisionAcces({ mode: "beta", liste, emails: ["x@ex.fr"], correction: true }).ok, true, "corriger un SaaS déjà livré reste permis");
for (const mode of ["pause", "n'importe quoi"]) for (const correction of [true, false]) assert.equal(decisionAcces({ mode, liste, emails: ["ana@ex.fr"], correction }).message, MSG_PAUSE);
// Chaque porte passe par la même règle, avant toute dépense
const lire = (f) => readFileSync(new URL("../supabase/functions/_shared/" + f, import.meta.url), "utf8"), avant = (t, a, b) => { assert.ok(t.indexOf(a) > 0 && t.indexOf(a) < t.indexOf(b), `${a} doit précéder ${b}`); };
{ const t = lire("build-v1.ts"), l = t.slice(t.indexOf("export async function lancerBuild")); avant(l, "accesBuild(ws.id", "conceptionV1"); const a = t.slice(t.indexOf("export async function avancerBuild")); avant(a, "accesBuild(null)", "aiCtx.run"); }
avant(lire("auto-v1.ts"), "accesBuild(ws.id)", "verifierProjet(d)"); { const t = lire("growth.ts"), c = t.slice(t.indexOf("export async function checkout")); avant(c, "accesBuild(ws.id)", 'stripe("/checkout/sessions"'); avant(c, "iaSolde()", 'stripe("/checkout/sessions"'); }
console.log("acces-build : ok");
