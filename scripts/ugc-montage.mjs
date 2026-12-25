// Vidéos UGC avec les VRAIS écrans du SaaS (roadmap, point 22).
// HeyGen ne filme que l'avatar. Ici, pour chaque vidéo rendue : les plans du script qui nomment un écran du SaaS sont
// recouverts par la capture de cet écran (mêmes données d'exemple que le robot de vérification), l'avatar restant visible
// en dessous et la voix intacte. Le résultat (9:16) est déposé chez Bingoo et proposé au membre dans Studio UGC.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { calerSegments, parole, sousTitres, ongletDit } from "./ugc-plans.mjs";
import { bandeauFin, scene, sousTitre } from "./ugc-scenes.mjs";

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

// LOCAL=fichier.json ([{ id, video_url, plans, texte, spec, slug }]) : montage d'essai sur cette machine, rien n'est lu ni écrit chez Bingoo
const LOCAL = process.env.LOCAL;
const videos = LOCAL ? JSON.parse(fs.readFileSync(LOCAL)) : await q(`select v.id, v.workspace_id, v.video_url, v.script->'plans' as plans, v.script->>'texte_complet' as texte, a.spec, a.slug
  from ugc_videos v
  join lateral (select spec, slug from saas_apps where workspace_id = v.workspace_id and id::text = v.script->>'projet_app_id' and statut = 'pret' and spec ? 'ecrans' limit 1) a on true
  where v.statut = 'pret' and v.video_url is not null
  ${VIDEO ? `and v.id = ${lit(VIDEO)}` : "and v.montage_url is null and v.montage_erreur is null"}
  order by v.maj desc limit ${MAX}`);
console.log(`${videos.length} vidéo(s) à monter`);
if (!videos.length) process.exit(0);

execFileSync("npx", ["esbuild", "src/lib/appShell.js", "--bundle", "--format=esm", "--platform=node", "--outfile=/tmp/appShell.montage.mjs", "--log-level=warning"], { stdio: "inherit" });
const { appHtml } = await import("/tmp/appShell.montage.mjs");
const { chromium } = await import("playwright").catch(() => import("playwright-core"));
let page = "";
const srv = http.createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(page); }).listen(0);
const port = srv.address().port;
const nav = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

for (const v of videos) {
  const dossier = `/tmp/montage-${v.id}`; fs.mkdirSync(dossier, { recursive: true });
  try {
    // 1. La vidéo avatar et sa durée réelle
    const brut = `${dossier}/avatar.mp4`;
    if (LOCAL) fs.copyFileSync(v.video_url, brut);
    else { const f = await fetch(v.video_url); if (!f.ok) throw new Error(`vidéo avatar introuvable (${f.status})`); fs.writeFileSync(brut, Buffer.from(await f.arrayBuffer())); }
    const duree = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", brut]).toString().trim());
    const plans = typeof v.plans === "string" ? JSON.parse(v.plans) : v.plans;
    // La voix, silences exclus : les écrans et les sous-titres suivent ce qui est dit
    const ecoute = spawnSync("ffmpeg", ["-hide_banner", "-i", brut, "-af", "silencedetect=noise=-34dB:d=0.16", "-f", "null", "-"], { encoding: "utf8" }).stderr, voix = parole(ecoute, duree);
    const segs = calerSegments(plans, v.spec, duree, voix), st = sousTitres(v.texte || plans.map((p) => p.a_dire).join(" "), voix);
    console.log(v.id, `${duree.toFixed(1)} s`, segs.map((s) => `${s.titre} ${s.debut}-${s.fin}s`).join(" · ") || "aucun écran nommé", `${st.length} sous-titres`);
    if (!segs.length) { await q(`update ugc_videos set montage_erreur = 'Le script ne montre aucun écran du SaaS' where id = ${lit(v.id)}`); continue; }

    // 2. Les vrais écrans, comme sur un téléphone : lisibles dans une vidéo verticale, aux couleurs et avec le logo du SaaS
    const p = await nav.newPage({ viewport: { width: 390, height: 600 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    if (LOCAL) { const { horsLigne } = await import("./qualite/rejouer.mjs"); await p.route("**/*", async (r) => { const u = r.request().url(); if (u.startsWith("http://localhost")) return r.continue(); if (horsLigne && (await horsLigne(r, u))) return; return r.abort(); }); }
    const dessin = await nav.newPage({ viewport: { width: 1080, height: 1920 } }), images = {}, dessiner = async (nom, html) => { await dessin.setContent(html, { waitUntil: "networkidle", timeout: 20000 }).catch(() => null); await dessin.evaluate(() => document.fonts?.ready).catch(() => null); const f = `${dossier}/${nom}.png`; await dessin.screenshot({ path: f, omitBackground: true }); return f; };
    for (const id of [...new Set(segs.map((s) => s.ecran))]) {
      page = appHtml({ spec: v.spec, slug: v.slug, api: "https://exemple.invalid/api", capture: [id, id, id, id, id] });
      await p.goto(`http://localhost:${port}/?e=${encodeURIComponent(id)}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
      await p.waitForFunction(() => { const t = document.querySelector("#cap main, #cap")?.innerText ?? ""; return t.trim().length > 60 && !/Chargement/.test(t); }, null, { timeout: 15000 }).catch(() => null);
      await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}#cap{width:100%!important;height:auto!important;min-height:100vh;display:block!important}#cap:has(main)>:not(main):not(:has(main)){display:none!important}#cap main{width:100%!important;max-width:none!important;padding:22px 18px!important}" }).catch(() => null);
      // L'écran montre ce que la voix raconte : le bon onglet, puis les lignes concernées en haut de l'image
      const boutons = p.locator('#cap main :is([role="tab"], button[aria-pressed])'), choix = ongletDit(await boutons.allInnerTexts().catch(() => []), segs.filter((s) => s.ecran === id).map((s) => s.dit).join(" "));
      if (choix >= 0) { await boutons.nth(choix).click({ timeout: 3000 }).catch(() => null); }
      await p.waitForTimeout(600);
      if (!(await p.locator("#cap").count())) throw new Error(`écran « ${id} » non affiché`);
      images[id] = await dessiner(id, scene(v.spec, (await p.screenshot()).toString("base64")));
    }
    const lignes = []; for (const [i, x] of st.entries()) lignes.push({ ...x, image: await dessiner(`st${i}`, sousTitre(v.spec, x.texte)) });
    const fin = await dessiner("fin", bandeauFin(v.spec));
    await p.close(); await dessin.close();

    // Présentateur plein cadre : cadré à la poitrine, comme une vidéo filmée au téléphone. Son décor (salon, chalet) n'a rien à voir avec le métier du membre.
    // 3. Montage 9:16 : écran du SaaS en grand et présentateur en médaillon pendant les plans d'écran ; présentateur plein cadre sinon ; sous-titres du début à la fin
    const ids = Object.keys(images), calques = [...ids.map((id) => images[id]), ...lignes.map((x) => x.image), fin], quand = (a, b) => `between(t,${a},${b})`, montre = segs.map((s) => quand(s.debut, s.fin)).join("+");
    const entrees = ["-i", brut, ...calques.flatMap((f) => ["-loop", "1", "-t", String(Math.ceil(duree) + 1), "-i", f])];
    let g = `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,split=2[base][av];[av]crop=760:760:160:150,scale=300:300,format=rgba,geq=lum='p(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='if(lte(hypot(X-150,Y-150),148),255,0)'[rond];[base]crop=720:1280:180:100,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5[c0];`, n = 0;
    segs.forEach((s) => { g += `[c${n}][${ids.indexOf(s.ecran) + 1}:v]overlay=0:0:enable='${quand(s.debut, s.fin)}'[c${n + 1}];`; n++; });
    g += `[c${n}][rond]overlay=700:1195:enable='${montre}'[c${n + 1}];`; n++;
    lignes.forEach((x, i) => { g += `[c${n}][${ids.length + 1 + i}:v]overlay=0:0:enable='${quand(x.debut, x.fin)}'[c${n + 1}];`; n++; });
    g += `[c${n}][${calques.length}:v]overlay=0:0:enable='gte(t,${Math.max(0, duree - 2.6).toFixed(2)})'[v]`;
    const sortie = `${dossier}/montage.mp4`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...entrees, "-filter_complex", g, "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-t", String(duree), sortie], { stdio: "inherit" });

    if (LOCAL) { console.log("✓ monté :", sortie); continue; }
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
