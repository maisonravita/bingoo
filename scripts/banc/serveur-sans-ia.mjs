// Le serveur de Bingoo! (fonctions partagées) chargé dans le banc, avec l'IA coupée : core.ts est remplacé par un module
// dont l'IA est « en panne » (le mode secours, sans IA, prend le relais) et dont toute tentative d'appel à l'IA est comptée.
// La base est remplacée par une base en mémoire vide (les modèles de sites viennent de la fabrique, comme les vrais).
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const MOD = process.env.BANC_MODULES || "/tmp/banc", RACINE = fileURLToPath(new URL("../..", import.meta.url));
export const tentativesIA = [];
globalThis.__bancIA = tentativesIA;
globalThis.Deno ??= { env: { get: () => undefined, toObject: () => ({}) } };
let numero = 0;
export async function chargerServeur(entrees) {
  const n = ++numero;
  const core = readFileSync(RACINE + "supabase/functions/_shared/core.ts", "utf8");
  const noms = [...new Set([...[...core.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]), ...[...core.matchAll(/export\s*(?:type\s*)?\{([^}]*)\}/g)].flatMap((m) => m[1].split(",").map((x) => x.trim().split(/\s+as\s+/).pop().trim()).filter((x) => /^[A-Za-z_$][\w$]*$/.test(x)))])];
  const IA = /^(ask|askJson|askVision|askStream|askOuSecours|appelerIA|image|images|genererImage)/;
  const stub = `
const chaine = () => { const p = new Proxy(function () {}, { get: (_t, k) => k === "then" ? (ok) => ok({ data: null, error: null, count: 0 }) : chaine(), apply: () => chaine() }); return p; };
export const admin = chaine();
export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
${noms.filter((n) => !["admin", "HttpError"].includes(n)).map((n) => IA.test(n)
    ? `export const ${n} = async (...a) => { globalThis.__bancIA.push(${JSON.stringify(n)}); throw new HttpError(503, "IA coupée (banc)"); };`
    : n === "iaEnPanne" || n === "iaCoupee" ? `export const ${n} = async () => true;`
    : n === "avecSecours" ? `export const ${n} = async (_ia, secours) => await secours();`
    : n === "estPanneIA" ? `export const ${n} = () => true;`
    : /^[A-Z_]+$/.test(n) ? `export const ${n} = {};`
    : `export const ${n} = (..._a) => undefined;`).join("\n")}
`;
  writeFileSync(MOD + "/core-banc.mjs", stub);
  const entree = MOD + `/serveur-banc-entree-${n}.ts`;
  writeFileSync(entree, entrees.map(([f, l]) => `export { ${l.join(", ")} } from "${RACINE}supabase/functions/_shared/${f}";`).join("\n"));
  const plugin = { name: "core", setup(b) { b.onResolve({ filter: /(^|\/)core\.ts$/ }, () => ({ path: MOD + "/core-banc.mjs" })); b.onResolve({ filter: /^npm:|^https?:|^jsr:/ }, (a) => ({ path: a.path, namespace: "vide" })); b.onResolve({ filter: /^node:/ }, (a) => ({ path: a.path, external: true }));
    // Bibliothèques distantes (npm:, https:) : un module vide (le mode sans IA ne s'en sert pas)
    b.onLoad({ filter: /.*/, namespace: "vide" }, () => ({ contents: "const f = () => p; const p = new Proxy(f, { get: (_t, k) => k === '__esModule' ? false : k === 'default' ? p : p, apply: () => p, construct: () => p }); module.exports = p;", loader: "js" })); } };
  await createRequire(MOD + "/package.json")("esbuild").build({ entryPoints: [entree], bundle: true, format: "esm", platform: "neutral", outfile: MOD + `/serveur-banc-${n}.mjs`, logLevel: "error", plugins: [plugin], loader: { ".json": "json" } });
  return import(MOD + `/serveur-banc-${n}.mjs?` + Date.now());
}
