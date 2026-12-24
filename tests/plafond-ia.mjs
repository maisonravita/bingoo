import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compteBloque, decisionPlafond, dejaAlerte, estPauseIA, MSG_PLAFOND_IA } from "../supabase/functions/_shared/plafond-ia.mjs";

// Le jour réel du 21 décembre : 5,23 € dépensés pour un plafond de 5 €. Un membre aussi est arrêté.
assert.deepEqual(decisionPlafond({ depense: 5.23, plafond: 5, live: true }), { bloque: true, alerte: "stop" });
assert.deepEqual(decisionPlafond({ depense: 5, plafond: 5, live: true }), { bloque: true, alerte: "stop" });
assert.deepEqual(decisionPlafond({ depense: 4.2, plafond: 5, live: true }), { bloque: false, alerte: "80" });
assert.deepEqual(decisionPlafond({ depense: 3.6, plafond: 5, live: true }), { bloque: false, alerte: null });
assert.equal(decisionPlafond({ depense: 3.6, plafond: 5, live: false }).bloque, true, "tâche de fond arrêtée à 70 %");
assert.equal(decisionPlafond({ depense: 0, plafond: 0, live: true }).bloque, true, "0 = tout en pause");
assert.equal(decisionPlafond({ depense: NaN, plafond: 5, live: true }).bloque, true);

assert.equal(decisionPlafond({ depense: 8, plafond: 200, base: 10, live: false }).bloque, true, "les tâches de fond ne touchent jamais à l'argent des clients"); assert.equal(decisionPlafond({ depense: 8, plafond: 200, base: 10, live: true }).bloque, false);
assert.equal(dejaAlerte("2026-12-21T23:59:00Z", "2026-12-22T00:01:00Z"), false);
assert.equal(dejaAlerte("2026-12-22T00:01:00Z", "2026-12-22T18:00:00Z"), true);
assert.ok(estPauseIA(MSG_PLAFOND_IA)); assert.ok(estPauseIA("IA : Your credit balance is too low")); assert.ok(!estPauseIA("Conception pas assez fidèle"));

// Limite de dépenses fixée dans la Console Anthropic : une pause et des ventes fermées, pas un échec du projet
for (const m of ["Your credit balance is too low to access the API", "You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC.", "You have reached your specified workspace API usage limits.", "You have reached your API usage limits: your organization has crossed its monthly API usage threshold"]) assert.ok(compteBloque(m) && estPauseIA("IA : " + m), m);
for (const m of ["This request would exceed your organization's rate limit", "Overloaded", "messages: text content blocks must be non-empty", null]) assert.ok(!compteBloque(m), String(m));

// Rien ne passe à côté : la garde globale est la première chose que fait aiGuard, avant toute sortie anticipée (Build, UGC…),
// et chaque appel payant hors Anthropic la passe aussi
const lire = (f) => readFileSync(new URL("../supabase/functions/" + f, import.meta.url), "utf8");
const core = lire("_shared/core.ts"), g = core.slice(core.indexOf("export async function aiGuard()"));
assert.ok(g.indexOf("await gardeDepense(") > 0 && g.indexOf("await gardeDepense(") < g.indexOf("return"), "gardeDepense avant toute sortie de aiGuard");
assert.ok(lire("_shared/gen-images.ts").includes("gardeDepense"), "images");
assert.ok(lire("_shared/studio-ugc.ts").includes("gardeDepense"), "avatar HeyGen");
assert.ok(lire("r/index.ts").includes("gardeDepense"), "voix off");
console.log("plafond-ia : ok");
