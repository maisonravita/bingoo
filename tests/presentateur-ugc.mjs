import assert from "node:assert/strict"; import fs from "node:fs";
import { lirePresentateur, normaliserBrouillon, parcoursPour } from "../src/lib/onboardingV1.js";
import { presentateurDe } from "../supabase/functions/_shared/lecteur-pages.mjs";
import { sansReflexion } from "../supabase/functions/_shared/reflexion-ia.mjs";
const a = { id: "groupe:abc123def", nom: "Léa", genre: "femme", image: "https://files.heygen.ai/x.jpg", video: null };
assert.deepEqual(lirePresentateur(a), a); assert.equal(lirePresentateur({ ...a, id: "x; drop" }), null); assert.equal(lirePresentateur({ ...a, image: "javascript:1" }).image, null);
for (const i of ["idee", "tendances", "idee_personnelle"]) { const p = parcoursPour(i); assert.equal(p.indexOf("presentateur"), p.length - 2, "juste avant le paiement"); }
assert.ok(!parcoursPour("publicites").includes("presentateur"));
const d = normaliserBrouillon(normaliserBrouillon({ avatarUgc: a })); assert.deepEqual(d.avatarUgc, a, "le choix survit au paiement et aux relectures");
assert.equal(presentateurDe({ onboarding_v1: d }), a.id); assert.equal(presentateurDe({ onboarding_v1: normaliserBrouillon({}) }), null);
const auto = fs.readFileSync("supabase/functions/_shared/auto-v1.ts", "utf8");
assert.equal((auto.match(/rendreAvatar\(ws\.id,/g) ?? []).length, (auto.match(/rendreAvatar\(ws\.id, String\(\w+\.id\), presentateur\)/g) ?? []).length, "chaque rendu de lancement passe le présentateur choisi");
// Réglages IA refusés par le modèle : ils faisaient échouer ou payer deux fois
assert.deepEqual(sansReflexion("claude-sonnet-5-5"), { type: "between_tools" }); assert.equal(sansReflexion("claude-sonnet-5-6"), undefined);
for (const f of ["build-v2.ts", "build-v1.ts", "core.ts"]) assert.ok(!/tool_choice/.test(fs.readFileSync("supabase/functions/_shared/" + f, "utf8")), f + " : aucun outil imposé");
console.log("presentateur-ugc : ok");
