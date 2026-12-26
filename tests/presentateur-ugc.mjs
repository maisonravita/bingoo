import assert from "node:assert/strict"; import fs from "node:fs";
import { lirePresentateur, normaliserBrouillon, preparerProjet, parcoursPour } from "../src/lib/onboardingV1.js";
import { presentateurProjet } from "../supabase/functions/_shared/presentateur.mjs";
import { sansReflexion } from "../supabase/functions/_shared/reflexion-ia.mjs";
const a = { id: "groupe:abc123def", nom: "Léa", genre: "femme", image: "https://files.heygen.ai/x.jpg", video: null };
assert.deepEqual(lirePresentateur(a), a); assert.equal(lirePresentateur({ ...a, id: "x; drop" }), null); assert.equal(lirePresentateur({ ...a, image: "javascript:1" }).image, null);
for (const i of ["idee", "tendances", "idee_personnelle"]) { const p = parcoursPour(i); assert.equal(p.indexOf("presentateur"), p.length - 2, "juste avant le paiement"); }
assert.ok(!parcoursPour("publicites").includes("presentateur"));
const d = normaliserBrouillon(normaliserBrouillon({ avatarUgc: a })); assert.deepEqual(d.avatarUgc, a, "le choix survit au paiement et aux relectures");
const carte = (domaine) => ({ domaine, nom: domaine, revenu_30j: 100, verifie_at: "2026-12-22T00:00:00Z" });
const p1 = normaliserBrouillon({ avatarUgc: a, inspiration: carte("un.fr") });
assert.equal(preparerProjet(p1, carte("deux.fr")).avatarUgc, undefined, "un nouveau projet ne reprend pas le présentateur du précédent"); assert.deepEqual(preparerProjet(p1, carte("un.fr")).avatarUgc, a);
const b2 = { ...a, id: "groupe:zzz999zzz", nom: "Hugo" }, profil = { onboarding_v1: normaliserBrouillon({ avatarUgc: b2, inspiration: carte("deux.fr") }) };
assert.equal(presentateurProjet(profil, { reference: "un.fr", brouillon: p1 }).id, a.id, "le projet 1 garde Léa même quand le projet 2 est ouvert"); assert.equal(presentateurProjet(profil, { reference: "deux.fr", brouillon: {} }).id, b2.id);
assert.equal(presentateurProjet({ onboarding_v1: normaliserBrouillon({ inspiration: carte("un.fr") }) }, { reference: "un.fr", brouillon: p1 }), null, "« Laisser Bingoo choisir » est respecté");
// Réglages IA refusés par le modèle : ils faisaient échouer ou payer deux fois
assert.deepEqual(sansReflexion("claude-sonnet-5-5"), { type: "between_tools" }); assert.equal(sansReflexion("claude-sonnet-5-6"), undefined);
for (const f of ["build-v2.ts", "build-v1.ts", "core.ts"]) assert.ok(!/tool_choice/.test(fs.readFileSync("supabase/functions/_shared/" + f, "utf8")), f + " : aucun outil imposé");
const { autoriseRouteV1 } = await import("../supabase/functions/_shared/bingoo-v1-access.mjs");
for (const r of ["free", "build"]) assert.ok(autoriseRouteV1(r, "/v/presentateurs"), "la liste des présentateurs s'ouvre avant le paiement (" + r + ")");
console.log("presentateur-ugc : ok");

// Trois vidéos : même personne, trois tenues, même moteur ; et le lot est vérifié ensemble (26 déc. 2026)
{ const { tenuePour, moteurDe } = await import("../supabase/functions/_shared/presentateur.mjs"), { verifierLot } = await import("../supabase/functions/_shared/script-ugc.mjs");
  const l = (id, o = "portrait", m = "heygen-avatar-6-turbo") => ({ id, preferred_orientation: o, supported_api_engines: ["avatar_iv", m] }), L = [l("p", "landscape"), l("a"), l("cher", "portrait", "heygen-avatar-6"), l("b"), l("c")];
  assert.deepEqual([0, 1, 2, 3].map((r) => tenuePour(L, r).id), ["a", "b", "c", "a"]); assert.equal(moteurDe(L[2]), "heygen-avatar-6"); assert.equal(tenuePour([l("x", "landscape")], 2).id, "x"); assert.equal(tenuePour([], 1), null);
  const v = (accroche, geste, id = "groupe:elio") => ({ script: { accroche, presentateur: { id }, plans: [{ demo: null }, ...(geste ? [{ demo: { ecran: "devis", geste } }] : [])] } });
  assert.deepEqual(verifierLot([v("Un", "A"), v("Deux", "B"), v("Trois", "C")]), []); assert.equal(verifierLot([v("Un", "A"), v("un !", "A"), v("Trois", null, "groupe:autre")]).length, 4); }
