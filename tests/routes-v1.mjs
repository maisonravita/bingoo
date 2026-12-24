// Chaque bouton d'un écran Premium appelle une route ouverte à Premium : un oubli ici, c'est une fonction vendue qui répond « refusé ».
import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { autoriseRouteV1, REGLAGES_V1 } from "../supabase/functions/_shared/bingoo-v1-access.mjs";
const racine = new URL("..", import.meta.url).pathname, lire = (f) => fs.readFileSync(racine + f, "utf8"), file = ["src/components/BureauV1.jsx", "src/components/ExplorerPro.jsx", "src/components/ConstruireV1.jsx", "src/components/StudioUgc.jsx", "src/components/MonSaasV1.jsx", "src/components/AnalyticsV1.jsx", "src/components/PremiersClientsV1.jsx", "src/pages/Bienvenue.jsx", "src/pages/BienvenuePremium.jsx"], vus = new Set(), refus = []; let n = 0;
while (file.length) { const f = file.pop(); if (vus.has(f)) continue; vus.add(f); const s = lire(f);
  for (const m of s.matchAll(/\bfn\(\s*[`"']([a-z]\/)?([a-zA-Z0-9-]+)[`"']/g)) { n++; const r = (m[1] ?? "k/") + m[2]; if (!autoriseRouteV1("build", r)) refus.push(`${r} (${f})`); }
  for (const m of s.matchAll(/\breglage\("([a-z-]+)"/g)) { n++; if (!REGLAGES_V1.includes(m[1])) refus.push(`réglage ${m[1]} (${f})`); }
  for (const m of s.matchAll(/from\s+["'](\.[^"']+)["']/g)) for (const e of ["", ".jsx", ".js"]) { const p = path.join(path.dirname(f), m[1]) + e; if (fs.existsSync(racine + p) && fs.statSync(racine + p).isFile()) { file.push(p); break; } } }
assert.ok(n > 25, "les écrans ne sont plus lus"); assert.deepEqual(refus, []); console.log(`routes-v1 : ok (${n} appels, ${vus.size} fichiers)`);
