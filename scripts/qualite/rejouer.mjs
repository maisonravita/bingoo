// Rejoue gratuitement les parcours d'un SaaS (fichier spec.json). Usage : node scripts/qualite/rejouer.mjs spec.json|exemple [conception.json] [--corriger] [--exiger]
// Hors ligne : modules lus dans /tmp/banc/node_modules (voir scripts/banc/rendu.mjs) ; aucun crédit, aucun e-mail, aucune donnée réelle.
import { existsSync, readFileSync } from "node:fs"; import { createRequire } from "node:module"; import { build } from "esbuild"; import { jouerParcours } from "./robot.mjs";
const M = process.env.BANC || "/tmp/banc", lire = (p) => readFileSync(`${M}/node_modules/${p}`, "utf8");
export async function chargerCoque() { const r = await build({ entryPoints: [process.env.COQUE || "src/lib/appShell.js"], bundle: true, write: false, format: "esm", platform: "neutral", logLevel: "error" }); return (await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"))).appHtml; }
// Sans les modules locaux (intégration continue), la page prend les siens sur Internet, comme en vrai
export const horsLigne = !existsSync(M + "/node_modules/preact") ? null : (r, u) => { const js = /hooks/.test(u) ? lire("preact/hooks/dist/hooks.module.js").replace(/from\s*["']preact["']/g, 'from"https://esm.sh/preact@10.24.3"') : /preact@/.test(u) ? lire("preact/dist/preact.module.js") : /htm@/.test(u) ? lire("htm/dist/htm.module.js") : /tailwind/.test(u) ? lire("@tailwindcss/browser/dist/index.global.js") : null; return (js ? r.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: js }) : r.abort()).then(() => true); };
export const navigateurLocal = () => createRequire(existsSync(M + "/node_modules/playwright-core") ? M + "/package.json" : import.meta.url)("playwright-core").chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox", "--lang=fr-FR"] });
if (process.argv[1]?.endsWith("rejouer.mjs")) {
  const spec = process.argv[2] === "exemple" ? (await import("./exemple.mjs")).exemple() : JSON.parse(readFileSync(process.argv[2])), conception = process.argv[3] && !process.argv[3].startsWith("--") ? JSON.parse(readFileSync(process.argv[3])) : null, nav = await navigateurLocal();
  const appHtml = await chargerCoque(), dire = (p, ok, e, pr, ms) => console.log(`${ok ? "✓" : ok === null ? "?" : "✗"} ${p.titre} (${(ms / 1000).toFixed(1)} s) : ${e ?? pr ?? ""}`);
  const passer = async (sp, contrat) => { const r = await jouerParcours({ spec: sp, conception, contrat, navigateur: nav, appHtml, servir: horsLigne, voir: dire }); console.log(`\n${r.verdict.ok ? "LIVRABLE" : "LIVRAISON REFUSÉE"} : ${r.verdict.reussis}/${r.verdict.total} parcours essentiels en ${Math.round(r.ms / 1000)} s ; appels IA : ${r.ia}${r.erreursJs.length ? " ; erreurs : " + r.erreursJs.join(" | ") : ""}\n`); return r; };
  const r = await passer(spec);
  if (!r.verdict.ok && process.argv.includes("--corriger")) {
    // Correction sans IA (parcours.mjs → completer), puis tout est rejoué depuis zéro
    const { completer, retirerPromesses } = await import("../../supabase/functions/_shared/parcours.mjs"), c = completer(spec, r.resultats.filter((x) => x.ok === false).map((x) => x.id), r.contrat);
    console.log("Corrections posées sans IA : " + (c.poses.map((x) => `${x.collection} → écran « ${spec.ecrans.find((e) => e.id === x.ecran)?.titre} »`).join(" ; ") || "aucune") + "\n");
    const r2 = await passer(c.spec), p = retirerPromesses(c.spec, r2.contrat, Object.fromEntries(r2.resultats.map((x) => [x.id, x.ok]))); console.log("Promesses retirées de la page de vente :\n- " + (p.retires.join("\n- ") || "aucune"));
    if (process.env.SORTIE) (await import("node:fs")).writeFileSync(process.env.SORTIE, JSON.stringify(p.spec));
  }
  await nav.close(); if (process.argv.includes("--exiger") && !r.verdict.ok) process.exit(1);
}
