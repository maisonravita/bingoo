import test from "node:test";
import assert from "node:assert/strict";
import { etapesMiseEnLigne } from "../src/lib/miseEnLigne.js";
import { IA_CONSTRUCTION } from "../src/lib/construireV1.js";

const app = { statut: "pret", paiement: { actif: false }, spec: { legal: {} } };
test("après la mise en ligne : Stripe d'abord, puis prix, infos légales et plan clients", () => {
  const e = etapesMiseEnLigne(app);
  assert.deepEqual(e.map((x) => x.id), ["en_ligne", "stripe", "prix", "legal", "clients"]);
  assert.equal(e.find((x) => !x.fait).id, "stripe");
});
test("chaque étape se coche avec la vraie donnée", () => {
  const e = etapesMiseEnLigne({ ...app, paiement: { actif: true }, spec: { legal: { editeur: "MVJ SAS", email: "a@b.fr" } } }, { prix: true, clients: true });
  assert.ok(e.every((x) => x.fait));
  assert.equal(etapesMiseEnLigne({ ...app, spec: { legal: { editeur: "MVJ" } } }).find((x) => x.id === "legal").fait, false);
});
test("Le Chat (gratuit) fait partie des IA de construction", () => {
  assert.ok(IA_CONSTRUCTION.some((x) => x.id === "lechat" && x.gratuit && /mistral/.test(x.url)));
});
