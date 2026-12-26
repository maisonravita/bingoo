// Vignettes des présentateurs (questionnaire et Studio) : HeyGen sert des originaux de plusieurs Mo par des liens signés qui changent chaque jour, d'où un affichage par bandes.
// À relancer si HeyGen change ses présentateurs : gh workflow run vignettes-presentateurs.yml, puis ranger l'artefact dans public/presentateurs et la liste dans src/lib/vignettesPresentateurs.js.
import { execFileSync as x } from "node:child_process"; import fs from "node:fs";
const r = await fetch("https://api.supabase.com/v1/projects/fbsjbnnmzazylmquzryo/database/query", { method: "POST", headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ query: "select value from app_secrets where name = 'heygen_api_key'" }) }), [{ value }] = await r.json();
const liste = (await (await fetch("https://api.heygen.com/v3/avatars?limit=50", { headers: { "X-Api-Key": value } })).json()).data.filter((a) => a.id && a.preview_image_url); fs.mkdirSync("vignettes", { recursive: true });
for (const a of liste) try {
  fs.writeFileSync("/tmp/a", Buffer.from(await (await fetch(a.preview_image_url)).arrayBuffer())); const L = 480, H = 600;
  const [l, h] = x("identify", ["-format", "%w %h\n", "/tmp/a[0]"]).toString().split("\n")[0].split(" ").map(Number), k = Math.max(L / l, H / h), w2 = Math.ceil(l * k), h2 = Math.ceil(h * k);
  x("convert", ["/tmp/a[0]", "-strip", "-resize", `${w2}x${h2}!`, "-crop", `${L}x${H}+${Math.round((w2 - L) / 2)}+${Math.round((h2 - H) * 0.18)}`, "+repage", "-quality", "80", `vignettes/${a.id}.webp`]); console.log(a.name, l, h, fs.statSync("/tmp/a").size >> 10, "Ko →", fs.statSync(`vignettes/${a.id}.webp`).size >> 10, "Ko");
} catch (e) { console.log("raté", a.name, String(e.message).slice(0, 120)); }
