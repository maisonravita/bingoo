// Exécuter après business-lens-zip.mjs avec Chrome for Testing (profil temporaire).
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { unzipSync } from "fflate";
import assert from "node:assert/strict";
const out = process.argv[3] || "captures";
mkdirSync(out, { recursive: true });
const exemple = {
  nom: "Tempo Studio", domaine: "tempo.example", at: Date.now(),
  message: "Exemple de démonstration · Données fictives",
  constats: { modele: "Réservation de studios de musique à l’heure, avec forfaits mensuels.",
    prix: ["18 € / heure", "65 € / 4 heures"], canaux: ["Instagram", "YouTube"], techno: ["Stripe", "WordPress"] },
  analyse: { modele_economique: "Les musiciens réservent un créneau ou achètent un forfait. L’offre mensuelle permet de fidéliser les groupes qui répètent chaque semaine.",
    cible: "Groupes locaux et professeurs de musique", forces: ["Réservation en ligne"], faiblesses: ["Peu de créneaux le soir"],
    avantages: ["Forfaits partageables entre les membres du groupe"],
    budget: { min_eur: 600, max_eur: 1200, detail: "Exemple fictif pour un site de réservation, hors équipement du studio." },
    opportunites: ["Proposer les créneaux du matin aux écoles de musique."], faire_mieux: ["Afficher les créneaux libres avant la création du compte."] }
};
for (const version of ["1.0.0","1.1.0"]) {
  const dir = resolve("dist-extension/business-lens-" + version);
  const zip = unzipSync(readFileSync("dist-extension/Business-Lens-" + version + ".zip"));
  for (const [file, bytes] of Object.entries(zip)) assert.deepEqual(Buffer.from(bytes), readFileSync(resolve(dir,file)));
  for (const n of [16,48,128]) {
    const png = Buffer.from(zip["icon"+n+".png"]);
    assert.equal(png.readUInt32BE(16), n);
    assert.equal(png.readUInt32BE(20), n);
  }
  const ctx = await chromium.launchPersistentContext("", { executablePath: process.argv[2] || undefined,
    channel: "chromium", viewport: {width:1280,height:800}, locale:"fr-FR",
    args: ["--disable-extensions-except="+dir, "--load-extension="+dir] });
  try {
    const worker = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", {timeout:12000});
    const manifest = await worker.evaluate(() => chrome.runtime.getManifest());
    assert.equal(manifest.version,version);
    assert.equal(manifest.permissions.includes("tabs"),version === "1.1.0");
    assert.equal(await worker.evaluate(async () => (await chrome.sidePanel.getPanelBehavior()).openPanelOnActionClick),true);
    await worker.evaluate(item => chrome.storage.local.set({ analyses:[item] }),exemple);
    const page = await ctx.newPage();
    page.setDefaultTimeout(6000);
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(e.message));
    await page.goto(new URL("panel.html",worker.url()).href);
    await page.locator("[data-i='0']").click();
    await page.getByText("Comment faire mieux").waitFor();
    if (version === "1.0.0") {
      await page.screenshot({path:out+"/lens-offre.png"});
      await page.locator("#projet").evaluate(el=>el.scrollIntoView({block:"center"}));
      await page.screenshot({path:out+"/lens-projet.png"});
    }
    await page.setViewportSize({width:320,height:680});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await page.locator("#ret").click();
    await page.getByText("Mes analyses").waitFor();
    assert.deepEqual(erreurs,[]);
    console.log("Chrome",ctx.browser()?.version(),version,"OK");
  } finally { await ctx.close(); }
}
