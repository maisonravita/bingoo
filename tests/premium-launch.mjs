import assert from "node:assert/strict";
import { OFFRES, OFFRES_PAYANTES, OFFRE_DEFAUT, estPayant, PROJETS_COMPRIS } from "../src/lib/formules.js";
import { readFileSync } from "node:fs";
assert.deepEqual(OFFRES.map(o=>o.key), ["essai","bingoo_premium"]);
assert.equal(OFFRES_PAYANTES[0].prix,"29,99 €");
assert.equal(OFFRE_DEFAUT,"bingoo_premium");
for (const plan of ["bingoo_premium","bingoo_pro","bingoo_build","student","entrepreneur","biz","max"]) { assert.equal(estPayant({plan,plan_status:"active"}),true); assert.equal(estPayant({plan,plan_status:"canceled"}),false); }
assert.equal(PROJETS_COMPRIS.bingoo_premium,3);
const core = readFileSync(new URL("../supabase/functions/_shared/core.ts",import.meta.url),"utf8");
assert.match(core,/export const VENTE = \["bingoo_premium"\];/);
const build=readFileSync(new URL("../supabase/functions/_shared/build-v1.ts",import.meta.url),"utf8");
assert.match(build,/creditBloque \? 30 \* 60_000 : 5 \* 60_000/);
console.log("Premium et reprise IA : tests réussis");
