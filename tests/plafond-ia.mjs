import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decisionPlafond, dejaAlerte, estPauseIA, lirePlafond, MSG_PLAFOND_IA } from "../supabase/functions/_shared/plafond-ia.mjs";

assert.equal(lirePlafond("5"), 5); assert.equal(lirePlafond("7,5"), 7.5); assert.equal(lirePlafond("0"), 0);
for (const v of [null, undefined, "", " ", "abc", "-3"]) assert.equal(lirePlafond(v), 5, String(v));

// Le jour réel du 21 décembre : 5,23 € dépensés pour un plafond de 5 €. Un membre aussi est arrêté.
assert.deepEqual(decisionPlafond({ depense: 5.23, plafond: 5, live: true }), { bloque: true, alerte: "stop" });
assert.deepEqual(decisionPlafond({ depense: 5, plafond: 5, live: true }), { bloque: true, alerte: "stop" });
assert.deepEqual(decisionPlafond({ depense: 4.2, plafond: 5, live: true }), { bloque: false, alerte: "80" });
assert.deepEqual(decisionPlafond({ depense: 3.6, plafond: 5, live: true }), { bloque: false, alerte: null });
assert.equal(decisionPlafond({ depense: 3.6, plafond: 5, live: false }).bloque, true, "tâche de fond arrêtée à 70 %");
assert.equal(decisionPlafond({ depense: 0, plafond: 0, live: true }).bloque, true, "0 = tout en pause");
assert.equal(decisionPlafond({ depense: NaN, plafond: 5, live: true }).bloque, true);

assert.equal(dejaAlerte("2026-12-21T23:59:00Z", "2026-12-22T00:01:00Z"), false);
assert.equal(dejaAlerte("2026-12-22T00:01:00Z", "2026-12-22T18:00:00Z"), true);
assert.ok(estPauseIA(MSG_PLAFOND_IA)); assert.ok(estPauseIA("IA : Your credit balance is too low")); assert.ok(!estPauseIA("Conception pas assez fidèle"));

// Rien ne passe à côté : la garde globale est la première chose que fait aiGuard, avant toute sortie anticipée (Build, UGC…),
// et chaque appel payant hors Anthropic la passe aussi
const lire = (f) => readFileSync(new URL("../supabase/functions/" + f, import.meta.url), "utf8");
const core = lire("_shared/core.ts"), g = core.slice(core.indexOf("export async function aiGuard()"));
assert.ok(g.indexOf("await gardeDepense(") > 0 && g.indexOf("await gardeDepense(") < g.indexOf("return"), "gardeDepense avant toute sortie de aiGuard");
assert.ok(lire("_shared/gen-images.ts").includes("gardeDepense"), "images");
assert.ok(lire("_shared/studio-ugc.ts").includes("gardeDepense"), "avatar HeyGen");
assert.ok(lire("r/index.ts").includes("gardeDepense"), "voix off");
console.log("plafond-ia : ok");
