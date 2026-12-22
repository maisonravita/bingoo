import { createRequire } from "node:module";
// Contrôles avant mise en ligne : `npm run check`
// 1. chaque fonction serveur se construit ; 2. le site se construit ; 3. les pages publiques s'affichent sans erreur JavaScript.
import { build } from "esbuild";
import { execSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { BRAND, esbuildBrand } from "./brand.mjs";
import { servirDist } from "./serve-dist.mjs";
const SITE_LOCAL = await servirDist();
process.on("exit", () => SITE_LOCAL.fermer());

let failed = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const ko = (m) => { failed++; console.log(`  ✗ ${m}`); };

console.log("Fonctions serveur");
for (const fn of readdirSync("supabase/functions").filter((d) => !d.startsWith("_") && statSync(`supabase/functions/${d}`).isDirectory())) {
  try {
    const r = await build({ entryPoints: [`supabase/functions/${fn}/index.ts`], bundle: true, format: "esm", platform: "neutral", target: "es2022", external: ["npm:*", "node:*"], minify: true, write: false, logLevel: "silent", plugins: [esbuildBrand] });
    const kb = Math.round(r.outputFiles[0].contents.length / 1024);
    ok(`${fn} (${kb} Ko)`);
  } catch (e) { ko(`${fn} : ${e.errors?.[0]?.text ?? e.message}`); }
}

console.log("Site");
try { execSync("VITE_HASH_ROUTER=1 npx vite build -c vite.single.config.js --logLevel error", { stdio: "pipe" }); ok("construction"); }
catch (e) { ko(`construction : ${String(e.stderr ?? e.message).slice(0, 300)}`); }

console.log("Pages publiques (affichage mobile)");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
for (const [path, expect] of [["/opposition", "Ne plus être contacté"], ["/", "Créer mon compte"]]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${SITE_LOCAL.url}/index.html#${path}`);
  await page.waitForTimeout(1200);
  const text = await page.textContent("body");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (errors.length) ko(`${path} : ${errors[0]}`);
  else if (!text.includes(expect)) ko(`${path} : texte « ${expect} » absent`);
  else if (overflow) ko(`${path} : déborde en largeur sur mobile`);
  else ok(path);
  await page.close();
}
await browser.close();

console.log("Parcours connectés (Supabase simulé)");
try { execSync("node scripts/check-app.mjs", { stdio: "inherit" }); } catch { failed++; }

console.log("Bingoo Design Engine (composants et contrôle du rendu)");
for (const test of ["methode-v2", "design-engine", "design-engine-qa", "design-engine-browser"]) {
  try { execSync("node tests/" + test + ".mjs", { stdio: "inherit" }); } catch { failed++; }
}

console.log("Studio (contrats édition manuelle)");

console.log("Studio (sélection réelle dans Chrome)");
try { execSync("node scripts/banc/selection.mjs", { stdio: "inherit" }); } catch { failed++; }

console.log("Studio ↔ Mingoo (parité du moteur)");
try { execSync("node scripts/banc/parite.mjs", { stdio: "inherit" }); } catch { failed++; }

console.log("QA brouillon → publication (contrats de sécurité)");
try {
  const src = await import("node:fs").then((m) => m.readFileSync("supabase/functions/r/index.ts", "utf8"));
  const contrats = [
    ["publication bloquée pendant QA", /brouillon\?\._test\?\.phase === "en_cours" \|\| verif\?\.atelier/],
    ["publication refusée après annulation QA", /dernier_atelier\?\.annule/],
    ["abandon bloqué pendant QA", /Attends la fin du contrôle avant d'abandonner les changements/],
    ["abandon nettoie le brouillon temporaire", /spec: a\.publie, brouillon: null/],
    ["désactivation brouillon bloquée pendant QA", /avant de désactiver le mode brouillon/],
  ];
  for (const [nom, re] of contrats) re.test(src) ? ok(nom) : ko(nom);
} catch (e) { ko(`contrats QA brouillon : ${e.message}`); }

console.log("Mingoo (stress-test conversationnel)");
console.log(failed ? `\n${failed} problème(s) : ne pas mettre en ligne.` : "\nTout est bon : prêt à mettre en ligne.");
process.exit(failed ? 1 : 0);
