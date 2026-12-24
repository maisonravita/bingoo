// Bêta privée et arrêt d'urgence : qui construit, qui paie, et rien ne s'ouvre par erreur
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { decisionAcces, emailsDe, filePrete, placesPremium, VIDEOS_CLIENT_USD, MSG_BETA, MSG_PAUSE } from "../supabase/functions/_shared/acces-build.mjs";
const liste = "Ana@ex.fr,\n paul@ex.fr ; pas-une-adresse";
assert.deepEqual(emailsDe(liste), ["ana@ex.fr", "paul@ex.fr"]);
assert.deepEqual(decisionAcces({ mode: undefined, liste: "", emails: ["x@ex.fr"] }), { ok: true, neuf: false, achat: true, message: null }, "sans réglage, rien ne change");
assert.deepEqual(decisionAcces({ mode: "ouvert", liste: "", emails: [] }), { ok: true, neuf: true, achat: true, message: null }, "ouvert à tous : personne ne retombe sur l'ancien moteur");
assert.deepEqual(decisionAcces({ mode: "beta", liste, emails: ["ANA@ex.fr"] }), { ok: true, neuf: true, achat: true, message: null });
assert.equal(decisionAcces({ mode: "beta", liste, emails: ["xana@ex.fr"] }).message, MSG_BETA); assert.equal(decisionAcces({ mode: "beta", liste, emails: [] }).ok, false);
assert.equal(decisionAcces({ mode: "beta", liste, emails: ["x@ex.fr"], correction: true }).ok, true, "corriger un SaaS déjà livré reste permis");
assert.deepEqual(decisionAcces({ mode: "beta", liste: "", emails: ["ancien@ex.fr"], abonne: true }), { ok: true, neuf: false, achat: false, message: null }, "un abonné d'avant la bêta garde ses constructions, sans le nouveau moteur ni nouvel achat");
assert.equal(decisionAcces({ mode: "pause", abonne: true }).ok, false);
for (const mode of ["pause", "n'importe quoi"]) for (const correction of [true, false]) assert.equal(decisionAcces({ mode, liste, emails: ["ana@ex.fr"], correction }).message, MSG_PAUSE);
// Chaque porte passe par la même règle, avant toute dépense
const lire = (f) => readFileSync(new URL("../supabase/functions/_shared/" + f, import.meta.url), "utf8"), avant = (t, a, b) => { assert.ok(t.indexOf(a) > 0 && t.indexOf(a) < t.indexOf(b), `${a} doit précéder ${b}`); };
{ const t = lire("build-v1.ts"), l = t.slice(t.indexOf("export async function lancerBuild")); avant(l, "accesBuild(ws.id", "conceptionV1"); const a = t.slice(t.indexOf("export async function avancerBuild")); avant(a, "accesBuild(null)", "aiCtx.run"); }
avant(lire("auto-v1.ts"), "accesBuild(ws.id)", "verifierProjet(d)"); { const t = lire("growth.ts"), c = t.slice(t.indexOf("export async function checkout")); avant(c, "accesBuild(ws.id)", 'stripe("/checkout/sessions"'); avant(c, "resteUnePlace(ws.id)", 'stripe("/checkout/sessions"'); }
// File d'attente et ventes limitées à ce que Bingoo peut construire
{ const T = Date.parse("2026-12-24T10:00:00Z"), J = (id, min, x = {}) => ({ id, cree: new Date(T + min * 60e3).toISOString(), tours: 0, ...x }), ids = (l) => l.map((x) => x.id).join();
  const f = filePrete([J("c", 3), J("a", 1), J("b", 2), J("d", 4, { app_id: "x" })], 2, T + 9e5); assert.equal(ids(f.actives), "d,a", "une construction commencée garde sa place"); assert.deepEqual(f.attente.map((x) => [x.id, x.avant]), [["b", 2], ["c", 3]]);
  assert.equal(ids(filePrete([J("a", 1, { app_id: "x", verrou: new Date(T + 30 * 60e3).toISOString() }), J("b", 2), J("c", 3)], 2, T).actives), "b,c", "une construction en pause longue ne bloque personne");
  assert.equal(filePrete([], 2).actives.length, 0); }
// Vidéos comprises : au vrai prix HeyGen, 5 € par jour ne suffisent plus à un nouveau client, 20 € en servent trois
assert.equal(placesPremium({ solde: Infinity, jour: 5, besoin: 1.5 + VIDEOS_CLIENT_USD * 0.94, attente: 0 }), 0); assert.equal(placesPremium({ solde: Infinity, jour: 20, besoin: 1.5 + VIDEOS_CLIENT_USD * 0.94, attente: 0 }), 3); assert.equal(placesPremium({ solde: 0.8, jour: Infinity, besoin: VIDEOS_CLIENT_USD, attente: 0 }), 0, "solde HeyGen vide : pas de vente");
assert.equal(placesPremium({ solde: 10, jour: 5, besoin: 1.5, attente: 0 }), 3); assert.equal(placesPremium({ solde: 10, jour: 5, besoin: 1.5, attente: 3 }), 0); assert.equal(placesPremium({ solde: 1.49, jour: 5, besoin: 1.5, attente: 0 }), 0); assert.equal(placesPremium({ solde: null, jour: 5, besoin: 1.5, attente: 0 }), 0);
console.log("acces-build : ok");
