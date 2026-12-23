// Les gestes que la vérification d'écran joue en ligne (verifGestes.js), rejoués ici sur un ou plusieurs SaaS : un faux refus coûterait une réparation payée.
// Usage : node scripts/qualite/gestes.mjs spec.json [autre.json…]
import { readFileSync } from "node:fs"; import { chargerCoque, horsLigne, navigateurLocal } from "./rejouer.mjs";
const app = await chargerCoque(), nav = await navigateurLocal(); let rates = 0;
for (const f of process.argv.slice(2)) { const spec = JSON.parse(readFileSync(f));
  for (const [vue, taille] of [["ordinateur", { width: 1280, height: 900 }], ["téléphone", { width: 390, height: 844 }]]) {
    const c = await nav.newContext({ viewport: taille, locale: "fr-FR" }), p = await c.newPage(); let r = null; await p.exposeFunction("__resultat", (x) => { r = x; }); await p.addInitScript(() => addEventListener("message", (e) => { if (e.data?.type === "bingoo-verif") window.__resultat(e.data); }));
    await c.route("**/*", async (q) => { const u = q.request().url(); if (u === "https://saas.test/") return q.fulfill({ contentType: "text/html; charset=utf-8", body: app({ spec, slug: "essai", api: "https://exemple.invalid/api", verif: true }) }); if (horsLigne && await horsLigne(q, u)) return; return horsLigne ? q.abort() : q.continue(); });
    await p.goto("https://saas.test/"); for (let i = 0; i < 400 && !r; i++) await p.waitForTimeout(500); await c.close();
    const ko = r ? r.resultats.filter((x) => !x.ok) : [{ id: "coque", erreur: "la vérification n'a pas abouti" }]; rates += ko.length; console.log(`${spec.nom}, ${vue} : ${ko.length ? ko.map((x) => `\n  ✗ ${x.id} : ${x.erreur}`).join("") : "tous les écrans passent"}`); } }
await nav.close(); process.exit(rates ? 1 : 0);
