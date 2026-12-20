import test from "node:test";
import assert from "node:assert/strict";
import { autoriseRouteV1 } from "../supabase/functions/_shared/bingoo-v1-access.mjs";

test("offre gratuite V1 : conception et projets ouverts, le reste payant", () => {
  assert.equal(autoriseRouteV1("free", "/functions/v1/v/conception-v1"), true);
  assert.equal(autoriseRouteV1("free", "/functions/v1/v/projets-v1"), true);
  for (const r of ["v/premiers-clients-v1", "r/saas-app-reglages", "v/explorer-fiche", "v/explorer-detail"]) assert.equal(autoriseRouteV1("free", r), false, r);
  for (const r of ["v/conception-v1", "v/premiers-clients-v1", "r/saas-app-reglages"]) assert.equal(autoriseRouteV1("pro", r), true, r);
});
