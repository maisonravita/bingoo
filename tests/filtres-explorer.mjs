import test from "node:test";
import assert from "node:assert/strict";
import { REVENUS, paramsRevenu } from "../src/lib/filtresExplorer.js";

test("tranches d'encaissements : min inclus, max exclu, la dernière sans plafond", () => {
  assert.deepEqual(paramsRevenu("1000-10000"), { revenu_min: "1000", revenu_max: "10000" });
  assert.deepEqual(paramsRevenu("50000-"), { revenu_min: "50000" });
  assert.deepEqual(paramsRevenu("", true), { revenu_min: "1" });
  assert.deepEqual(paramsRevenu("", false), {});
  assert.equal(REVENUS.length, 5);
});
