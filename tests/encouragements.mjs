import assert from "node:assert/strict"; import { encouragement } from "../src/lib/encouragements.js"; import { QUESTIONS_PROFIL, parcoursPour } from "../src/lib/onboardingV1.js";
const mots = [], suite = QUESTIONS_PROFIL.map((q) => q.id).concat("ambition"), dit = (...a) => { const m = encouragement(...a); assert.ok(m && m.length <= 125, a[0] + " : " + m); mots.push(m); return m; };
QUESTIONS_PROFIL.forEach((q, i) => { for (const c of q.choix) dit(suite[i + 1], { profilEntrepreneur: { [q.id]: c.id } }); }); assert.equal(new Set(mots).size, mots.length, "une réponse différente à chaque choix");
for (const goal of [500, 3000, 8000, 20000]) assert.equal(dit("ambition", { goal }, true), dit("marche", { goal })); assert.match(dit("marche", { goal: 500, category: "Immobilier" }, true), /^Immobilier/);
for (const p of parcoursPour("idee").concat("compte")) if (!["motivation", "disponibilite", "technique", "ambition"].includes(p)) dit(p, { goal: 3000 });
assert.ok(mots.every((m) => !/garanti|tu vas gagner|tu gagneras|millions|\d+ ?%/i.test(m)), "encourager, jamais promettre"); console.log("encouragements : ok");
