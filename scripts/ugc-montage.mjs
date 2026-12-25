// Vidéos UGC avec le VRAI logiciel du SaaS. HeyGen ne filme que le présentateur ; ici la vidéo est montée image par image (ugc-film.mjs) :
// voix calée au mot près, vrai logiciel touché au doigt (ugc-demos.mjs), carte de fin, puis contrôlée (ugc-controle.mjs). Un défaut réparable est réparé
// et remonté ; un défaut du script ou de la voix n'est jamais livré : la vidéo part « à refaire » (une seule fois, dans le budget).
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { horloge, parole } from "./ugc-plans.mjs";
import { capturerDemo, ouvrirSaas, releverDemos } from "./ugc-demos.mjs";
import { FACE, alignerMots, choisirDemos, lignes, momentGeste, pageFilm, rythme, tempsPlans } from "./ugc-film.mjs";
import { controler } from "./ugc-controle.mjs";
import { chargerCoque, horsLigne, navigateurLocal } from "./qualite/rejouer.mjs";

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
const videos = LOCAL ? JSON.parse(fs.readFileSync(LOCAL)) : await q(`select v.id, v.workspace_id, v.video_url, v.script, a.spec, a.slug, a.demos
  from ugc_videos v
  join lateral (select spec, slug, demos from saas_apps where workspace_id = v.workspace_id and id::text = v.script->>'projet_app_id' and statut = 'pret' and spec ? 'ecrans' limit 1) a on true
  where v.statut = 'pret' and v.video_url is not null
  ${VIDEO ? `and v.id = ${lit(VIDEO)}` : `and v.montage_url is null and v.montage_erreur is null and mod(abs(hashtext(v.id::text)), ${Math.max(1, Number(process.env.PARTS) || 1)}) = ${Number(process.env.PART) || 0}`}
  order by v.maj limit ${MAX}`);
console.log(`${videos.length} vidéo(s) à monter`);
if (!videos.length) process.exit(0);


const nav = process.env.CHROME ? await navigateurLocal() : await (await import("playwright")).chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr" } }), appHtml = await chargerCoque();
const PY = process.env.PYTHON || "python3", IPS = 30, sh = (c, a) => spawnSync(c, a, { encoding: "utf8", maxBuffer: 1 << 26 });

/** L'heure de chaque mot : transcription locale gratuite (faster-whisper) ; à défaut, estimée d'après les silences. */
function ecouter(brut, texte, duree) {
  const r = sh(PY, ["scripts/ugc-ecoute.py", brut]); let dits = null; try { dits = JSON.parse(r.stdout.trim().split("\n").pop()); } catch { console.log("  transcription indisponible :", String(r.stderr).trim().split("\n").pop()?.slice(0, 160)); }
  if (dits?.length) return { ...alignerMots(texte, dits), entendu: dits.map((d) => d.mot).join(" "), mesure: true };
  const voix = parole(sh("ffmpeg", ["-hide_banner", "-i", brut, "-af", "silencedetect=noise=-34dB:d=0.16", "-f", "null", "-"]).stderr, duree), a = horloge(voix), M = texte.trim().split(/\s+/), tot = M.reduce((n, m) => n + m.length + 1, 0); let n = 0;
  return { mots: alignerMots(texte, M.map((mot) => { const d = a(n / tot); n += mot.length + 1; return { mot, debut: d, fin: a(n / tot) }; })).mots, fidelite: null, mesure: false };
}

async function monter(v, dossier, refus = []) {
  const brut = `${dossier}/avatar.mp4`, script = typeof v.script === "string" ? JSON.parse(v.script) : v.script, plans = script.plans, texte = script.texte_complet || plans.map((p) => p.a_dire).join(" ");
  const duree = Number(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", brut]).stdout.trim());
  // 1. La voix, au mot près, silences raccourcis
  const { mots: M0, fidelite, entendu, mesure } = v.voix ??= ecouter(brut, texte, duree), R = rythme(M0, duree), mots = M0.map((m) => ({ mot: m.mot, debut: R.vers(m.debut), fin: R.vers(m.fin) })), temps = tempsPlans(plans, mots), L = lignes(mots);
  // 2. Le vrai logiciel : la démonstration que chaque phrase raconte, jouée et photographiée
  const demos = v.demos_vues ??= (v.demos?.liste?.length ? v.demos.liste : await releverDemos({ spec: v.spec, navigateur: nav, appHtml, servir: horsLigne })), choix = choisirDemos(plans, demos.filter((d) => !refus.includes(d.n)), v.spec), shots = [], P = [], rates = [];
  if (choix.some(Boolean)) { const p = await ouvrirSaas({ spec: v.spec, navigateur: nav, appHtml, servir: horsLigne }); for (const [i, d] of choix.entries()) { let shot = null; if (d && temps[i].fin - temps[i].debut >= 1.6) { try { const s = await capturerDemo(p, d); shot = shots.push({ ...s, n: d.n, geste: momentGeste(d, temps[i]) }) - 1; if (s.cible2) shots[shot].geste2 = Math.min(shots[shot].geste + 1.1, temps[i].fin - 0.5); } catch (e) { rates.push({ n: d.n, pourquoi: e.message }); } } P.push({ ...temps[i], mots: undefined, shot, demo: shot == null ? null : d }); } await p.fermer(); }
  else P.push(...temps.map((t) => ({ debut: t.debut, fin: t.fin, shot: null, demo: null })));
  P.forEach((p, i) => { if (P[i + 1]) p.fin = P[i + 1].debut; });
  // 3. Les images : présentateur (visage repéré) et logiciel composés dans une page, puis filmés
  const vis = sh(PY, ["scripts/ugc-visage.py", brut]).stdout.trim().split(" ").map(Number), face = vis.length === 3 && vis.every((x) => x > 0) ? { cx: vis[0], cy: vis[1], h: vis[2] } : FACE, cta = P.length > 1 && P.at(-1).shot == null ? Math.max(P.at(-1).debut, R.total - 4.5) : Math.max(0, R.total - 2.6); if (P.at(-1).shot != null) { P.at(-1).fin = cta; if (cta - P.at(-1).debut < 1.6) P.at(-1).shot = P.at(-1).demo = null; } // la carte de fin ne recouvre jamais une démonstration
  fs.rmSync(`${dossier}/f`, { recursive: true, force: true }); fs.mkdirSync(`${dossier}/f`); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", brut, "-vf", `fps=${IPS},scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920`, "-q:v", "2", `${dossier}/f/%05d.jpg`]);
  const nb = fs.readdirSync(`${dossier}/f`).length, total = Math.round(R.total * IPS), film = { spec: v.spec, total: R.total, lignes: L, plans: P.map(({ debut, fin, shot }) => ({ debut, fin, shot })), shots, face, cta, coupes: L.filter((l, i) => i && /[.!?…]$/.test(L[i - 1].mots.at(-1).mot)).map((l) => l.debut) };
  const image = (i) => String(Math.min(nb, Math.max(1, Math.round(R.depuis(i / IPS) * IPS) + 1))).padStart(5, "0");
  const page = await nav.newPage({ viewport: { width: 1080, height: 1920 } }), H = "https://montage.test/";
  await page.route("**/*", async (r) => { const u = r.request().url(); if (u === H) return r.fulfill({ contentType: "text/html; charset=utf-8", body: pageFilm(film) }); if (u.startsWith(H + "f/")) return r.fulfill({ contentType: "image/jpeg", body: fs.readFileSync(`${dossier}/${u.slice(H.length)}`) }); if (horsLigne && (await horsLigne(r, u))) return; return /^https:\/\/fonts\./.test(u) ? r.continue() : r.abort(); });
  await page.goto(H, { waitUntil: "load" }); await page.evaluate(() => window.pret); const sousTitres = [];
  const sortie = `${dossier}/montage.mp4`, tic = shots.flatMap((s) => [s.geste, s.geste2].filter(Boolean)), garde = R.garder.map(([a, b], i) => `[0:a]atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`).join(";");
  // Voix à -14 LUFS (niveau des réseaux) ; un léger « tic » à chaque toucher
  const son = `${garde};${R.garder.map((_, i) => `[a${i}]`).join("")}concat=n=${R.garder.length}:v=0:a=1,aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[voix];${tic.map((t, i) => `sine=f=1500:d=0.045:r=48000,afade=t=out:st=0.004:d=0.04,volume=0.5,adelay=${Math.round(t * 1000)}:all=1[c${i}];`).join("")}[voix]${tic.map((_, i) => `[c${i}]`).join("")}amix=inputs=${tic.length + 1}:normalize=0:duration=first,alimiter=limit=0.85[a]`;
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-i", brut, "-f", "image2pipe", "-framerate", String(IPS), "-c:v", "mjpeg", "-i", "-", "-filter_complex", son, "-map", "1:v", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-maxrate", "5M", "-bufsize", "10M", "-pix_fmt", "yuv420p", "-color_range", "tv", "-vf", "scale=in_range=full:out_range=tv", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-t", R.total.toFixed(3), sortie], { stdio: ["pipe", "inherit", "inherit"] }), fini = new Promise((ok, ko) => ff.on("close", (c) => c ? ko(new Error("encodage " + c)) : ok()));
  for (let i = 0; i < total; i++) { await page.evaluate(([t, u]) => window.rendre(t, u), [i / IPS, `${H}f/${image(i)}.jpg`]); if (i % 6 === 3) { const m = await page.evaluate(() => window.mesures()); if (m) sousTitres.push({ t: i / IPS, ...m }); } if (!ff.stdin.write(await page.screenshot({ type: "jpeg", quality: 93 }))) await new Promise((r) => ff.stdin.once("drain", r)); }
  ff.stdin.end(); await fini; await page.close();
  return { sortie, bilan: await controler({ sortie, script, spec: v.spec, plans: P, demos, shots: shots.map(({ haut, avant, milieu, apres, ...s }) => s), rates, lignes: L, sousTitres, fidelite, entendu, mesure, cta, total: R.total }) };
}

for (const v of videos) {
  const dossier = `/tmp/montage-${v.id}`; fs.mkdirSync(dossier, { recursive: true }); const debut = Date.now();
  try {
    if (LOCAL) fs.copyFileSync(v.video_url, `${dossier}/avatar.mp4`);
    else { const f = await fetch(v.video_url); if (!f.ok) throw new Error(`vidéo avatar introuvable (${f.status})`); fs.writeFileSync(`${dossier}/avatar.mp4`, Buffer.from(await f.arrayBuffer())); }
    // Réparation gratuite : une démonstration refusée est remplacée par la suivante, trois montages au plus
    let r, refus = []; for (let essai = 1; essai <= 3; essai++) { r = await monter(v, dossier, refus); console.log(v.id, `montage ${essai} (${Math.round((Date.now() - debut) / 1000)} s) :`, r.bilan.ok ? "conforme" : r.bilan.defauts.map((d) => d.quoi).join(" ; ")); if (r.bilan.ok || !r.bilan.remplacer.length) break; refus = [...refus, ...r.bilan.remplacer]; }
    for (const c of r.bilan.controles) console.log(`  ${c.ok ? "✓" : "✗"} ${c.nom} : ${c.mesure}`);
    if (LOCAL) { console.log("✓ monté :", r.sortie); continue; }
    const essai = !!process.env.ESSAI, chemin = `ugc/${v.workspace_id}/${v.id}-${essai ? "essai" : "montage"}.mp4`;
    const up = await fetch(`${BASE}/storage/v1/object/apps/${chemin}`, { method: "POST", headers: { Authorization: `Bearer ${await cleService()}`, "content-type": "video/mp4", "x-upsert": "true", "cache-control": "31536000" }, body: fs.readFileSync(r.sortie) }); if (!up.ok) throw new Error(`dépôt ${up.status} ${(await up.text()).slice(0, 200)}`);
    const url = `${BASE}/storage/v1/object/public/apps/${chemin}`, bilan = lit(JSON.stringify(r.bilan)); console.log(r.bilan.ok ? "✓ livrable" : "✗ retenue", url, `(${(fs.statSync(r.sortie).size / 1e6).toFixed(1)} Mo)`); if (essai) continue;
    // Le présentateur seul ne sert plus qu'à refaire un montage : gardé, mais léger (le stockage est la première limite d'un pic de ventes)
    if (!essai && r.bilan.ok && v.video_url.startsWith(`${BASE}/storage/`)) { const leger = `${dossier}/leger.mp4`, z = sh("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dossier}/avatar.mp4`, "-c:v", "libx264", "-preset", "medium", "-crf", "27", "-maxrate", "1800k", "-bufsize", "3600k", "-c:a", "copy", "-movflags", "+faststart", leger]); if (!z.status && fs.statSync(leger).size < fs.statSync(`${dossier}/avatar.mp4`).size * 0.8) await fetch(v.video_url.replace("/object/public/", "/object/").split("?")[0], { method: "POST", headers: { Authorization: `Bearer ${await cleService()}`, "content-type": "video/mp4", "x-upsert": "true" }, body: fs.readFileSync(leger) }).catch(() => null); }
    await q(r.bilan.ok ? `update ugc_videos set montage_url = ${lit(url + "?v=" + Date.now())}, montage_at = now(), montage_erreur = null, controle = ${bilan}::jsonb where id = ${lit(v.id)}` : `update ugc_videos set montage_url = null, controle = ${bilan}::jsonb, montage_erreur = ${lit(("À refaire : " + r.bilan.defauts.map((d) => d.quoi).join(" ; ")).slice(0, 300))} where id = ${lit(v.id)}`);
  } catch (e) {
    console.log("✗", v.id, e.stack); if (!LOCAL && !process.env.ESSAI) await q(`update ugc_videos set montage_erreur = ${lit(String(e.message).slice(0, 300))} where id = ${lit(v.id)}`).catch(() => {});
  }
}
await nav.close(); process.exit(0);
