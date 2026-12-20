import test from "node:test";
import assert from "node:assert/strict";
import { liensBibliotheques } from "../src/lib/bibliothequesPubs.js";

test("liens des bibliothèques publiques : Google par domaine d'abord, Meta par domaine, TikTok par nom", () => {
  const l = liensBibliotheques({ nom: "Bali Villa Hub", domaine: "https://www.balivillahub.com/fr" });
  assert.deepEqual(l.map((x) => x.id), ["google", "meta", "tiktok"]);
  assert.match(l[0].url, /adstransparency\.google\.com\/\?region=anywhere&domain=balivillahub\.com$/);
  assert.match(l[1].url, /facebook\.com\/ads\/library\/.*q=balivillahub\.com/);
  assert.match(l[2].url, /library\.tiktok\.com\/ads\?.*adv_name=Bali%20Villa%20Hub/);
});
test("sans nom ni domaine : aucun lien ; domaine seul : les trois", () => {
  assert.equal(liensBibliotheques({}).length, 0);
  assert.equal(liensBibliotheques({ domaine: "postiz.com" }).length, 3);
});
