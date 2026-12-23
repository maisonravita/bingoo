// Le code des fonctions de production, tel quel, exécuté par Node contre la préproduction. Rien n'est remplacé, sauf trois adresses :
// l'IA (toujours fausse, aucun crédit), Resend et Stripe (réels seulement si une clé de test est donnée, sinon imités et annoncés comme tels).
import { build } from "esbuild"; import { mkdirSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
export async function charger(entree) {
  const r = await build({ stdin: { contents: entree, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error", external: ["@supabase/supabase-js", "fflate"],
    plugins: [{ name: "npm", setup(b) {
      b.onResolve({ filter: /^npm:/ }, (a) => { const n = /^npm:(@[^/]+\/[^@/]+|[^@/]+)/.exec(a.path)[1]; return ["@supabase/supabase-js", "fflate"].includes(n) ? { path: n, external: true } : { path: n, namespace: "absent" }; });
      // Boîtes mail personnelles et images : pas utilisées par un SaaS livré
      b.onLoad({ filter: /.*/, namespace: "absent" }, (a) => ({ contents: `const non=()=>{throw new Error("${a.path} absent en préproduction")};export default{createTransport:non};export const ImapFlow=non,PNG=non;` }));
    } }] });
  mkdirSync("node_modules/.preprod", { recursive: true }); const f = `node_modules/.preprod/${Date.now()}-${Math.random().toString(36).slice(2)}.mjs`; writeFileSync(f, r.outputFiles[0].text); return await import(pathToFileURL(f).href);
}
