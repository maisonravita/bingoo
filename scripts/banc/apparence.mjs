// Non-régression d'apparence des identifiants stables (9 déc. 2026). Chaque modèle du catalogue est rendu deux fois dans
// Chrome, à 1440 px et à 390 px : sans identifiants (le HTML tel qu'il est aujourd'hui en base) et avec les identifiants
// posés par le moteur central. Les deux images doivent être identiques au pixel près, et la page doit garder les mêmes
// textes, le même titre, la même description et les mêmes liens. Lancer : node scripts/banc/apparence.mjs [nombre de modèles]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { ouvrirBanc } from "./rendu.mjs";
import { projetSite } from "./projets.mjs";
import { poserIdsSpec, retirerIds } from "../../src/lib/atelierIds.js";

const MOD = process.env.BANC_MODULES || "/tmp/banc";
const { chromium } = createRequire(MOD + "/package.json")("playwright-core");
const CONFIGS = JSON.parse(readFileSync(new URL("../../supabase/functions/_shared/modeles-fabrique.json", import.meta.url), "utf8"));
const max = Number(process.argv[2] ?? 999);
const ids = process.env.SEUL ? [process.env.SEUL] : Object.keys(CONFIGS).slice(0, max);

const banc = await ouvrirBanc(); // pour chargerAppShell et les bibliothèques servies localement
const { chargerAppShell } = await import("./rendu.mjs");
const appHtml = await chargerAppShell();
const nav = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const LIB = (p) => readFileSync(`${MOD}/node_modules/${p}`, "utf8");
const libs = {
  "https://esm.sh/preact@10.24.3": LIB("preact/dist/preact.module.js"),
  "https://esm.sh/preact@10.24.3/hooks": LIB("preact/hooks/dist/hooks.module.js").replace(/from\s*["']preact["']/g, 'from"https://esm.sh/preact@10.24.3"'),
  "https://esm.sh/htm@3.1.1": LIB("htm/dist/htm.module.js"),
  "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.1.13/dist/index.global.js": LIB("@tailwindcss/browser/dist/index.global.js"),
};

async function rendre(html, largeur) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, reducedMotion: "reduce", locale: "fr-FR" });
  await ctx.route("**/*", (r) => { const u = r.request().url(); if (libs[u]) return r.fulfill({ status: 200, contentType: "text/javascript", body: libs[u] }); if (u.startsWith("https://site.banc/")) return r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }); return r.fulfill({ status: 204, body: "" }); });
  const page = await ctx.newPage();
  await page.goto("https://site.banc/");
  await page.waitForFunction(() => document.querySelectorAll("[data-bingoo-section]").length > 0, null, { timeout: 15000 }).catch(() => null);
  await page.waitForTimeout(1200);
  const infos = await page.evaluate(() => ({ mise: [...document.querySelectorAll("[data-bingoo-section], [data-bingoo-section] *")].map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height), c.color, c.backgroundColor, c.fontSize, c.fontWeight, c.display, c.opacity].join("|"); }).join("\n"), titre: document.title, description: document.querySelector('meta[name="description"]')?.content ?? "", texte: document.body.innerText, liens: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")) }));
  const image = await page.screenshot({ fullPage: true, animations: "disabled" });
  await ctx.close();
  return { infos, image };
}

let ko = 0, n = 0, instables = 0;
for (const id of ids) {
  let spec; try { spec = projetSite(id); } catch { continue; }
  if (!spec.site?.page?.sections?.length) continue;
  // « Avant » : le HTML sans identifiants, rendu par un gabarit qui n'en pose pas (on retire ceux posés au rendu)
  const sans = retirerIds(spec), avec = poserIdsSpec(spec);
  const doc = (s, poser) => { const h = appHtml({ spec: s, slug: "banc", api: "https://api.banc/" }); return poser ? h : h.replace(/\sdata-bx=\\?"[a-z0-9]+\\?"/g, ""); };
  for (const largeur of [1440, 390]) {
    const a = await rendre(doc(sans, false), largeur), b = await rendre(doc(avec, true), largeur);
    // Témoin : si les images diffèrent, la page est rendue une 2e fois sans identifiants. Si elle varie d'elle-même (animation
    // continue, hasard), on juge sur la mise en page mesurée (position, taille, couleurs, police de chaque élément).
    let memeImage = Buffer.compare(a.image, b.image) === 0, instable = false;
    if (!memeImage) { const a2 = await rendre(doc(sans, false), largeur), b2 = await rendre(doc(avec, true), largeur); instable = Buffer.compare(a.image, a2.image) !== 0 || Buffer.compare(b.image, b2.image) !== 0; if (!instable && Buffer.compare(a2.image, b2.image) === 0) memeImage = true; }
    const memesInfos = JSON.stringify(a.infos) === JSON.stringify(b.infos);
    if (!memeImage && !instable && process.env.GARDER) { const { writeFileSync } = await import("node:fs"); writeFileSync(`/tmp/app-${id}-${largeur}-a.png`, a.image); writeFileSync(`/tmp/app-${id}-${largeur}-b.png`, b.image); }
    if (instable) { n++; instables++; console.log(`~ ${id} ${largeur}px : image variable d'elle-même ; mise en page, textes, liens et métadonnées ${memesInfos ? "identiques" : "DIFFÉRENTS"}`); if (!memesInfos) ko++; continue; }
    n++;
    if (!memeImage || !memesInfos) { ko++; console.log(`✗ ${id} ${largeur}px : ${memeImage ? "" : "image différente "}${memesInfos ? "" : "textes/liens/métadonnées différents"}`); }
  }
}
await nav.close(); await banc.fermer();
console.log(`APPARENCE : ${n - ko}/${n} rendus identiques, dont ${instables} jugés sur la mise en page mesurée (image variable d'elle-même) ; ${ko} différents (${ids.length} modèles, 1440 et 390 px)`);
process.exit(ko ? 1 : 0);
