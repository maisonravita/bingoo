// Vidéos UGC avec les VRAIS écrans du SaaS (roadmap, point 22).
// HeyGen ne filme que l'avatar. Ici, pour chaque vidéo rendue : les plans du script qui nomment un écran du SaaS sont
// recouverts par la capture de cet écran (mêmes données d'exemple que le robot de vérification), l'avatar restant visible
// en dessous et la voix intacte. Le résultat (9:16) est déposé chez Bingoo et proposé au membre dans Studio UGC.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { segmentsEcrans } from "./ugc-plans.mjs";

const TOK = process.env.SUPABASE_ACCESS_TOKEN, REF = "fbsjbnnmzazylmquzryo", BASE = `https://${REF}.supabase.co`;
const MAX = Number(process.env.MAX || 3), VIDEO = process.env.VIDEO || "";
const lit = (v) => "'" + String(v).replace(/'/g, "''") + "'";
async function q(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: sql }) });
  if (!r.ok) throw new Error(`SQL ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.json();
}
let SERVICE = null;
async function cleService() {
  if (SERVICE) return SERVICE;
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${TOK}` } });
  const k = (await r.json()).find?.((x) => x.name === "service_role")?.api_key;
  if (!k) throw new Error("clé de service introuvable");
  return (SERVICE = k);
}

const videos = await q(`select v.id, v.workspace_id, v.video_url, v.script->'plans' as plans, a.spec, a.slug
  from ugc_videos v
  join lateral (select spec, slug from saas_apps where workspace_id = v.workspace_id and id::text = v.script->>'projet_app_id' and statut = 'pret' and spec ? 'ecrans' limit 1) a on true
  where v.statut = 'pret' and v.video_url is not null and v.montage_url is null
  ${VIDEO ? `and v.id = ${lit(VIDEO)}` : "and v.montage_erreur is null"}
  order by v.maj desc limit ${MAX}`);
console.log(`${videos.length} vidéo(s) à monter`);
if (!videos.length) process.exit(0);

execFileSync("npx", ["esbuild", "src/lib/appShell.js", "--bundle", "--format=esm", "--platform=node", "--outfile=/tmp/appShell.montage.mjs", "--log-level=warning"], { stdio: "inherit" });
const { appHtml } = await import("/tmp/appShell.montage.mjs");
const { chromium } = await import("playwright");
let page = "";
const srv = http.createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(page); }).listen(0);
const port = srv.address().port;
const nav = await chromium.launch();

for (const v of videos) {
  const dossier = `/tmp/montage-${v.id}`; fs.mkdirSync(dossier, { recursive: true });
  try {
    // 1. La vidéo avatar et sa durée réelle
    const brut = `${dossier}/avatar.mp4`;
    const f = await fetch(v.video_url); if (!f.ok) throw new Error(`vidéo avatar introuvable (${f.status})`);
    fs.writeFileSync(brut, Buffer.from(await f.arrayBuffer()));
    const duree = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", brut]).toString().trim());
    const plans = typeof v.plans === "string" ? JSON.parse(v.plans) : v.plans;
    const segs = segmentsEcrans(plans, v.spec, duree);
    console.log(v.id, `${duree.toFixed(1)} s`, segs.map((s) => `${s.titre} ${s.debut}-${s.fin}s`).join(" · ") || "aucun écran nommé");
    if (!segs.length) { await q(`update ugc_videos set montage_erreur = 'Le script ne montre aucun écran du SaaS' where id = ${lit(v.id)}`); continue; }

    // 2. Les vrais écrans, avec les données d'exemple (mode capture de la coque)
    const p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
    const images = {};
    for (const id of [...new Set(segs.map((s) => s.ecran))]) {
      page = appHtml({ spec: v.spec, slug: v.slug, api: "https://exemple.invalid/api", capture: [id, id, id, id, id] });
      await p.goto(`http://localhost:${port}/?e=${encodeURIComponent(id)}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
      await p.waitForFunction(() => { const t = document.querySelector("#cap main, #cap")?.innerText ?? ""; return t.trim().length > 60 && !/Chargement/.test(t); }, null, { timeout: 15000 }).catch(() => null);
      await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" }).catch(() => null);
      await p.waitForTimeout(600);
      const cap = p.locator("#cap");
      if (!(await cap.count())) throw new Error(`écran « ${id} » non affiché`);
      images[id] = `${dossier}/${id}.png`;
      await cap.screenshot({ path: images[id] });
    }
    await p.close();

    // 3. Montage 9:16 : écran en haut, avatar (visage) en dessous pendant les plans d'écran ; avatar plein cadre sinon
    const ids = Object.keys(images);
    const entrees = ["-i", brut, ...ids.flatMap((id) => ["-loop", "1", "-t", String(Math.ceil(duree)), "-i", images[id]])];
    const quand = (s) => `between(t,${s.debut},${s.fin})`;
    let g = `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,split=2[base][av];`
      + `[av]crop=1080:980:0:170[face];color=c=0x0B1220:s=1080x1920:r=30:d=${Math.ceil(duree)}[fond];[fond][face]overlay=0:940:shortest=1[p0];`;
    segs.forEach((s, i) => {
      g += `[${ids.indexOf(s.ecran) + 1}:v]scale=1020:-2,format=rgba[s${i}];[p${i}][s${i}]overlay=30:170:enable='${quand(s)}'[p${i + 1}];`;
    });
    g += `[base][p${segs.length}]overlay=0:0:enable='${segs.map(quand).join("+")}'[v]`;
    const sortie = `${dossier}/montage.mp4`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...entrees, "-filter_complex", g, "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-t", String(duree), sortie], { stdio: "inherit" });

    // 4. Dépôt chez Bingoo (le membre la télécharge depuis Studio UGC)
    const chemin = `ugc/${v.workspace_id}/${v.id}-montage.mp4`;
    const up = await fetch(`${BASE}/storage/v1/object/apps/${chemin}`, { method: "POST", headers: { Authorization: `Bearer ${await cleService()}`, "content-type": "video/mp4", "x-upsert": "true" }, body: fs.readFileSync(sortie) });
    if (!up.ok) throw new Error(`dépôt ${up.status} ${(await up.text()).slice(0, 200)}`);
    const url = `${BASE}/storage/v1/object/public/apps/${chemin}`;
    await q(`update ugc_videos set montage_url = ${lit(url)}, montage_at = now(), montage_erreur = null where id = ${lit(v.id)}`);
    console.log("✓ monté :", url, `(${(fs.statSync(sortie).size / 1e6).toFixed(1)} Mo)`);
  } catch (e) {
    console.log("✗", v.id, e.message);
    await q(`update ugc_videos set montage_erreur = ${lit(String(e.message).slice(0, 300))} where id = ${lit(v.id)}`).catch(() => {});
  }
}
await nav.close(); srv.close();
