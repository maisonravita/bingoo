import assert from "node:assert/strict";
import { parClient } from "../supabase/functions/_shared/marges.mjs";
import { quotaIa, enveloppeApps } from "../supabase/functions/_shared/quota-ia.mjs";
const m = parClient([
  { currency: "eur", type: "charge", amount: 2999, fee: 70, source: { customer: "c1" } },
  { currency: "eur", type: "refund", amount: -1000, fee: 0, source: { charge: { customer: "c1" } } },
  { currency: "usd", type: "charge", amount: 999, fee: 1, source: { customer: "c1" } },
  { currency: "eur", type: "payout", amount: -500, fee: 0, source: {} }]);
assert.deepEqual(m, { c1: { encaisse: 19.99, frais: 0.7 } });
let q = quotaIa("bingoo_premium", { mois: 239, eur: 0.5, budget: 2 }); assert.equal(q.alerte, false);
q = quotaIa("bingoo_premium", { mois: 240, eur: 0.5, budget: 2 }); assert.ok(q.alerte && !q.fini && q.part === 80);
q = quotaIa("bingoo_premium", { mois: 300, eur: 0, budget: 2 }); assert.ok(q.fini);
q = quotaIa("bingoo_premium", { mois: 10, eur: 2, budget: 2 }); assert.ok(q.fini, "le plafond en euros arrête aussi");
q = quotaIa("bingoo_premium", { mois: 10, eur: 1.6, budget: 2 }); assert.ok(q.alerte && !q.fini);
assert.equal(enveloppeApps(0, 2, 0.5), 0.5); assert.equal(enveloppeApps(10, 2, 0.5), 2); assert.equal(enveloppeApps(1000, 2, 0.5), 200);
console.log("marges-quota-ia OK");
