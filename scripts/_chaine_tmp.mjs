import { build } from "esbuild";
const r = await build({ entryPoints: ["src/main.jsx"], bundle: true, write: false, metafile: true, packages: "external", jsx: "automatic",
  loader: { ".js": "jsx", ".png": "empty", ".jpg": "empty", ".webp": "empty", ".svg": "empty", ".css": "empty", ".mp4": "empty", ".woff2": "empty", ".gif": "empty" }, logLevel: "silent", define: { "import.meta.env": "{}" } });
const ins = r.metafile.inputs; const parent = {};
const q = ["src/main.jsx"]; const seen = new Set(q);
while (q.length) { const f = q.shift(); for (const i of ins[f]?.imports ?? []) if (ins[i.path] && !seen.has(i.path)) { seen.add(i.path); parent[i.path] = f; q.push(i.path); } }
for (const cible of process.argv.slice(2)) { const c = []; let x = cible; while (x) { c.push(x.replace("src/", "")); x = parent[x]; } console.log(c.reverse().join(" → ")); }
