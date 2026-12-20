import test from "node:test";
import assert from "node:assert/strict";
import { liensBibliotheques } from "../src/lib/bibliothequesPubs.js";

test("liens des bibliothèques publiques : Meta et TikTok par nom, Google par domaine", () => {
  const l = liensBibliotheques({ nom: "Bali Villa Hub", domaine: "https://www.balivillahub.com/fr" });
  assert.deepEqual(l.map((x) => x.id), ["meta", "tiktok", "google"]);
  assert.match(l[0].url, /facebook\.com\/ads\/library\/.*q=Bali%20Villa%20Hub/);
  assert.match(l[1].url, /library\.tiktok\.com\/ads\?.*adv_name=Bali%20Villa%20Hub/);
  assert.match(l[2].url, /adstransparency\.google\.com\/\?region=anywhere&domain=balivillahub\.com$/);
});
test("sans nom ni domaine : aucun lien ; domaine seul : les trois", () => {
  assert.equal(liensBibliotheques({}).length, 0);
  assert.equal(liensBibliotheques({ domaine: "postiz.com" }).length, 3);
});
