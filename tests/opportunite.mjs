import test from "node:test"; import assert from "node:assert/strict";
import { scoreOpportunite } from "../supabase/functions/_shared/opportunite.mjs";
const base = { revenu_30j: 3000, g: 18.9, abonnements: 49, audience: "B2B", canaux: ["SEO", "Blog"], pays: "US" };
test("chaque axe a une note bornée et sa justification", () => {
  const s = scoreOpportunite({ fiche: base, famille: "reservation", mieux: ["Rappels SMS"], concurrents: 4 });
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
test("plus de revenu vérifié = plus de demande ; revenu douteux signalé", () => {
  const n = (rev) => scoreOpportunite({ fiche: { ...base, revenu_30j: rev, g: 0 }, famille: "crm" }).axes[0].note;
  assert.ok(n(50000) > n(3000) && n(3000) > n(100));
  assert.match(scoreOpportunite({ fiche: { ...base, suspect: true }, famille: "crm" }).alerte, /douteux/);
});
test("marché encombré : la concurrence pèse", () => {
  const c = (k) => scoreOpportunite({ fiche: base, famille: "crm", concurrents: k }).axes.find((a) => a.id === "concurrence").note;
  assert.ok(c(2) > c(20));
});
