import test from "node:test"; import assert from "node:assert/strict";
import { scoreOpportunite } from "../supabase/functions/_shared/opportunite.mjs";
const base = { revenu_30j: 3000, g: 18.9, abonnements: 49, audience: "B2B", canaux: ["SEO", "Blog"], pays: "US" };
test("chaque axe a une note bornée et sa justification", () => {
  const s = scoreOpportunite({ fiche: base, famille: "reservation", mieux: ["Rappels SMS"] });
  assert.equal(s.axes.length, 6);
  for (const a of s.axes) { assert.ok(a.note >= 5 && a.note <= 98, a.id); assert.ok(a.pourquoi.length > 10, a.id); }
  assert.ok(s.global > 0 && s.global < 100); assert.equal(s.conseils.length, 2); assert.match(s.methode, /pas des prévisions/);
});
test("un produit pour développeurs, technique, est noté plus bas en faisabilité, clientèle et vidéo", () => {
  const simple = scoreOpportunite({ fiche: { ...base, description: "Prise de rendez-vous pour coachs" }, famille: "reservation" });
  const dev = scoreOpportunite({ fiche: { ...base, description: "REST API for SEC data", persona: "Developers building trading terminals" }, famille: "analyse" });
  const n = (s, id) => s.axes.find((a) => a.id === id).note;
  assert.ok(n(dev, "faisabilite") < n(simple, "faisabilite")); assert.ok(n(dev, "clientele") < n(simple, "clientele")); assert.ok(n(dev, "video") < n(simple, "video"));
});
test("plus de revenu prouvé = plus de demande ; la preuve est écrite, jamais « encaissé en 30 jours »", () => {
  const n = (rev) => scoreOpportunite({ fiche: { ...base, revenu_30j: rev, g: 0 }, famille: "crm" }).axes[0].note;
  assert.ok(n(50000) > n(3000) && n(3000) > n(100));
  const t = (f) => scoreOpportunite({ fiche: { ...base, ...f }, famille: "crm" }).axes[0].pourquoi;
  assert.match(t({ montant_affiche: "2 M€ de chiffre d'affaires", preuve: "comptes", date_chiffre: "2024" }), /2024.*comptes déposés/);
  assert.match(t({}), /Pas de revenu prouvé/); assert.doesNotMatch(t({ montant_affiche: "5 000 $ par mois", preuve: "fondateur" }), /30 jours|vérifié/);
});
test("concurrence : non mesurée, donc neutre et dite", () => {
  const a = scoreOpportunite({ fiche: base, famille: "crm" }).axes.find((x) => x.id === "concurrence");
  assert.equal(a.note, 50); assert.match(a.pourquoi, /Non mesurée/);
});
