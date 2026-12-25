// Alerte de trafic avant le dépassement, et plus aucune tâche de fond qui relit le contenu complet de tous les SaaS.
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { bilanTrafic, debutCycle } from "../supabase/functions/_shared/consommation.mjs";
const jours = (n, direct, cache = 0) => Object.fromEntries(Array.from({ length: n }, (_, i) => [new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10), { direct, cache }])), le = (n) => Date.UTC(2026, 11, 27 + n, 12);
assert.equal(new Date(debutCycle(Date.UTC(2027, 0, 5))).toISOString().slice(0, 10), "2026-12-28"); assert.equal(new Date(debutCycle(Date.UTC(2026, 11, 28))).toISOString().slice(0, 10), "2026-12-28");
// Le rythme de décembre (350 Mo par jour) aurait prévenu dès le 3e jour, pas à 207 %
assert.match(bilanTrafic(jours(3, 350), { maintenant: le(3) }).alertes[0], /au rythme actuel/); assert.deepEqual(bilanTrafic(jours(3, 60, 60), { maintenant: le(3) }).alertes, []); assert.match(bilanTrafic(jours(12, 350), { maintenant: le(12) }).alertes[0], /82 %/); assert.deepEqual(bilanTrafic(jours(12, 350), { limiteGo: 250, maintenant: le(12) }).alertes, []);
assert.match(bilanTrafic(jours(3, 60), { maintenant: le(9) }).alertes[0], /aucune mesure/); assert.equal(bilanTrafic({}).alertes.length, 1);
assert.deepEqual(bilanTrafic({ "2026-12-27": { direct: 9e5 }, ...jours(3, 10) }, { maintenant: le(3) }).alertes, [], "l'ancien cycle ne compte plus");
// Cause de décembre : « spec » entier lu pour tous les SaaS, à chaque passage
const lire = (f) => readFileSync(new URL("../supabase/functions/" + f, import.meta.url), "utf8"), entier = /from\("saas_apps"\)\.select\("[^"]*(?<![\w>-])spec(?![\w-])[^"]*"\)\.not\("spec/; assert.doesNotMatch(lire("_shared/app-mails.ts"), entier); assert.doesNotMatch(lire("r/index.ts"), entier); console.log("consommation : ok");
