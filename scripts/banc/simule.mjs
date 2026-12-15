// Banc simulé (lot C9 sans crédit IA, 13 déc. 2026) : contrôle sans aucun appel à l'IA ce que Bingoo! sait déjà produire seul.
//  A. Logiciels (SaaS) : les modèles testés par le robot (saas_apps « test-saas-* », un par famille) rendus avec la vraie coque
//     (src/lib/appShell.js), données d'exemple, même cadre isolé qu'en ligne, sur téléphone ET ordinateur ; mêmes mesures que le
//     robot d'audit (texte < 12 px, petites cibles, erreurs, titre).
//  B. Vidéos : le vrai moteur sans IA (videoSansIA, supabase/functions/_shared/motion-recettes.ts) sur des demandes de métiers variés,
//     script vérifié (scènes, durée, nom, textes trop longs), puis 3 images dessinées par le vrai moteur du navigateur
//     (src/lib/motion.js, dessinerScenes) ; une image vide ou figée est un défaut.
// Aucune écriture en base, aucun envoi. Variables : SUPABASE_ACCESS_TOKEN (lecture des modèles), CAPTURES (dossier), JOURNAL=1
// (planches imprimées dans le journal). Sortie : banc-simule.md et banc-simule.json.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { LIRE } from "../mesures-lire.mjs";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const TOK = process.env.SUPABASE_ACCESS_TOKEN, REF = "fbsjbnnmzazylmquzryo", CAPT = process.env.CAPTURES || "banc-simule";
const q = async (sql) => { const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json", "User-Agent": "bingoo-banc" }, body: JSON.stringify({ query: sql }) }); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json(); };
const paquet = (entree, sortie, plateforme = "node") => { execFileSync("npx", ["esbuild", entree, "--bundle", "--format=esm", `--platform=${plateforme}`, `--outfile=${sortie}`, "--log-level=warning"], { stdio: "inherit" }); return sortie; };
const journal = (nom, buf) => { if (!process.env.JOURNAL) return; const b = buf.toString("base64"); for (let i = 0, n = 0; i < b.length; i += 4000, n++) console.log(`CAPTURE ${nom} ${String(n).padStart(3, "0")} ${b.slice(i, i + 4000)}`); };
fs.mkdirSync(CAPT, { recursive: true });
const navigateur = await chromium.launch();
const defauts = [];

// ---------------------------------------------------------------- A. Logiciels
const { appHtml } = await import(paquet("src/lib/appShell.js", "/tmp/coque-simule.mjs"));
const modeles = TOK ? await q(`select slug, spec from public.saas_apps where slug like 'test-saas-%' and statut in ('pret','ouvert') order by slug`) : [];
console.log(`A. ${modeles.length} logiciels`);
const saas = [];
const VUES = [["telephone", { ...devices["iPhone 13"], locale: "fr-FR" }], ["ordinateur", { viewport: { width: 1440, height: 900 }, locale: "fr-FR" }]];
for (const m of modeles) {
  const ligne = { slug: m.slug, famille: m.spec?.famille ?? m.slug.replace("test-saas-", ""), ecrans: (m.spec?.ecrans ?? []).length };
  for (const [vue, opts] of VUES) {
    const ctx = await navigateur.newContext(opts), page = await ctx.newPage(), erreurs = [];
    page.on("pageerror", (e) => erreurs.push(e.message.slice(0, 160)));
    page.on("console", (x) => { if (x.type() === "error" && !/Failed to load resource|ERR_NAME_NOT_RESOLVED/.test(x.text())) erreurs.push(x.text().slice(0, 160)); });
    try {
      const html = appHtml({ spec: m.spec, slug: m.slug, api: "https://exemple.invalid/functions/v1/t/app", verif: true });
      await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><iframe id="c" sandbox="allow-scripts allow-forms" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe></body></html>`);
      await page.evaluate((h) => { document.getElementById("c").srcdoc = h; }, html);
      let f = null;
      for (let t = Date.now(); Date.now() - t < 20000; await page.waitForTimeout(500)) {
        f = page.frames().find((x) => x !== page.mainFrame());
        if (f && (await f.evaluate(() => (document.body?.innerText || "").trim().length).catch(() => 0)) > 80) break;
      }
      await page.waitForTimeout(1500);
      const mes = await f.evaluate(LIRE);
      ligne[vue] = { petits: mes.petits_textes_pct, cibles: mes.petites_cibles, titre: !!mes.h1, erreurs: erreurs.length, detail: erreurs[0] ?? "" };
      const img = await page.screenshot({ type: "jpeg", quality: 60 });
      fs.writeFileSync(`${CAPT}/${m.slug}-${vue}.jpg`, img);
      if (ligne[vue].erreurs) defauts.push(`${m.slug} (${vue}) : erreur « ${ligne[vue].detail} »`);
      if (ligne[vue].petits > 10) defauts.push(`${m.slug} (${vue}) : ${ligne[vue].petits} % de textes sous 12 px`);
      if (vue === "telephone" && ligne[vue].cibles > 5) defauts.push(`${m.slug} (téléphone) : ${ligne[vue].cibles} cibles trop petites pour le doigt`);
    } catch (e) { ligne[vue] = { echec: String(e.message).slice(0, 120) }; defauts.push(`${m.slug} (${vue}) : rendu impossible (${ligne[vue].echec})`); }
    await ctx.close();
  }
  saas.push(ligne);
  console.log(m.slug, JSON.stringify(ligne));
}

// ---------------------------------------------------------------- B. Vidéos
const { videoSansIA } = await import(paquet("supabase/functions/_shared/motion-recettes.ts", "/tmp/recettes-simule.mjs"));
paquet("src/lib/motion.js", "/tmp/motion-simule.js", "browser");
const DEMANDES = [
  ["Boulangerie Le Fournil", "Une pub pour ma boulangerie à Lyon : pain au levain, viennoiseries du matin, ouvert 7 jours sur 7"],
  ["Coiffure Lina", "Vidéo pour mon salon de coiffure, coupes et colorations, prise de rendez-vous en ligne"],
  ["Plomberie Rapide", "Pub pour mon entreprise de plomberie, dépannage en 1 heure à Paris, devis gratuit"],
  ["Minuta", "Présente mon logiciel de réservation : vos clients réservent seuls, rappels automatiques, 19 € par mois"],
  ["Coach Max", "Vidéo pour mon activité de coach sportif à domicile, première séance offerte"],
  ["Trattoria Saône", "Pub pour mon restaurant italien, pâtes fraîches, terrasse au bord de la Saône"],
  ["Cabinet Morel", "Présentation de mon cabinet d'avocat en droit du travail, premier rendez-vous en visio"],
  ["Éclat Bijoux", "Pub pour ma boutique en ligne de bijoux faits main, livraison offerte dès 50 €"],
  ["Festival Lumière", "Annonce d'un concert le 20 juin, billets en vente, places limitées"],
  ["Studio Souffle", "Vidéo pour mon studio de yoga et de méditation, cours débutants le samedi"],
  ["Agence Clé d'Or", "Pub pour mon agence immobilière à Bordeaux, estimation gratuite de votre bien"],
  ["Pousse", "Présente mon application mobile qui rappelle d'arroser ses plantes, gratuite"],
];
const TYPES_CONNUS = new Set(JSON.parse(fs.readFileSync("supabase/functions/_shared/video-sans-ia.ts", "utf8").match(/const TYPES = new Set\((\[[^\]]*\])/)[1]));
const longs = (sc) => (sc.scenes ?? []).flatMap((s) => Object.entries(s).filter(([k, v]) => typeof v === "string" && !["type", "icone", "image", "fond", "couleur", "look"].includes(k) && v.length > 90).map(([k]) => `${s.type}.${k}`));
console.log(`B. ${DEMANDES.length} vidéos`);
const videos = [];
const pageV = await (await navigateur.newContext({ viewport: { width: 1700, height: 1000 } })).newPage();
const erreursV = [];
pageV.on("pageerror", (e) => erreursV.push(e.message.slice(0, 160)));
await pageV.route("http://banc.local/motion.js", (r) => r.fulfill({ body: fs.readFileSync("/tmp/motion-simule.js"), contentType: "text/javascript" }));
await pageV.route("http://banc.local/", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><html><body style="margin:0;background:#fff"><canvas id="p" width="1620" height="960"></canvas>
<script type="module">import { dessinerScenes } from "http://banc.local/motion.js"; window.dessinerScenes = dessinerScenes; window.pret = true;</script></body></html>` }));
await pageV.goto("http://banc.local/");
await pageV.waitForFunction(() => window.pret === true, null, { timeout: 20000 });
for (const [nom, demande] of DEMANDES) {
  const l = { nom, demande: demande.slice(0, 60) };
  try {
    const sc = videoSansIA(demande, undefined, nom);
    const duree = (sc.scenes ?? []).reduce((a, s) => a + Math.max(0.8, Math.min(5, Number(s.duree) || 2.6)), 0);
    Object.assign(l, { allure: sc.look, scenes: (sc.scenes ?? []).length, duree: Math.round(duree * 10) / 10, sans_ia: sc.sans_ia === true, nom_ok: sc.nom === nom,
      inconnus: (sc.scenes ?? []).map((s) => s.type).filter((t) => !TYPES_CONNUS.has(t)), longs: longs(sc) });
    if (l.inconnus.length) defauts.push(`Vidéo « ${nom} » : types de scène inconnus du serveur (${l.inconnus.join(", ")})`);
    if (l.scenes < 3 || l.scenes > 14) defauts.push(`Vidéo « ${nom} » : ${l.scenes} scènes`);
    if (l.duree < 8 || l.duree > 45) defauts.push(`Vidéo « ${nom} » : durée ${l.duree} s`);
    if (!l.nom_ok) defauts.push(`Vidéo « ${nom} » : le nom imposé n'est pas repris (« ${sc.nom} »)`);
    if (l.longs.length) defauts.push(`Vidéo « ${nom} » : textes de plus de 90 caractères (${l.longs.join(", ")}), risque de débordement`);
    // 3 images (début, milieu, fin) dessinées par le vrai moteur, en 9:16, côte à côte ; on mesure si chacune est vide ou identique
    const res = await pageV.evaluate(({ script, duree }) => {
      const c = document.getElementById("p"), ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      const W = 540, H = 960, temps = [0.6, duree / 2, Math.max(0.6, duree - 0.4)], empreintes = [], vides = [];
      for (const [i, t] of temps.entries()) {
        const o = new OffscreenCanvas(W, H), x = o.getContext("2d");
        window.dessinerScenes(x, W, H, t, script, {});
        const d = x.getImageData(0, 0, W, H).data; let s = 0, s2 = 0, h = 0;
        for (let k = 0; k < d.length; k += 64) { const v = (d[k] + d[k + 1] + d[k + 2]) / 3; s += v; s2 += v * v; h = (h * 31 + (v | 0)) >>> 0; }
        const n = d.length / 64, ecart = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
        if (ecart < 6) vides.push(i); empreintes.push(h);
        ctx.drawImage(o, i * W, 0);
      }
      return { vides, figee: new Set(empreintes).size === 1 };
    }, { script: sc, duree });
    l.vides = res.vides.length; l.figee = res.figee;
    if (res.vides.length) defauts.push(`Vidéo « ${nom} » : ${res.vides.length} image(s) vide(s)`);
    if (res.figee) defauts.push(`Vidéo « ${nom} » : début, milieu et fin identiques (pas d'animation)`);
    const img = await pageV.locator("#p").screenshot({ type: "jpeg", quality: 55 });
    fs.writeFileSync(`${CAPT}/video-${videos.length + 1}.jpg`, img);
    journal(`video-${videos.length + 1}`, img);
  } catch (e) { l.echec = String(e.message).slice(0, 140); defauts.push(`Vidéo « ${nom} » : ${l.echec}`); }
  videos.push(l);
  console.log("vidéo", JSON.stringify(l));
}
if (erreursV.length) defauts.push(`Moteur vidéo : erreur dans la page « ${erreursV[0]} »`);
await navigateur.close();

// Planche des logiciels sur téléphone (dans le journal) : 6 premiers
if (process.env.JOURNAL && saas.length) {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const imgs = saas.slice(0, 6).map((s) => `data:image/jpeg;base64,${fs.existsSync(`${CAPT}/${s.slug}-telephone.jpg`) ? fs.readFileSync(`${CAPT}/${s.slug}-telephone.jpg`).toString("base64") : ""}`);
  await p.setContent(`<body style="margin:0;display:flex;gap:6px;background:#fff">${imgs.map((u) => `<img src="${u}" style="height:880px">`).join("")}</body>`);
  journal("saas-telephone", await p.screenshot({ type: "jpeg", quality: 55 }));
  await b.close();
}

const md = ["# Banc simulé — sans IA", "",
  `## A. Logiciels (${saas.length})`, "", "| Modèle | Écrans | Téléphone : texte < 12 px · petites cibles · erreurs | Ordinateur : texte < 12 px · erreurs |", "| --- | --- | --- | --- |",
  ...saas.map((s) => `| ${s.slug} | ${s.ecrans} | ${s.telephone?.echec ? "échec" : `${s.telephone?.petits} % · ${s.telephone?.cibles} · ${s.telephone?.erreurs}`} | ${s.ordinateur?.echec ? "échec" : `${s.ordinateur?.petits} % · ${s.ordinateur?.erreurs}`} |`),
  "", `## B. Vidéos (${videos.length})`, "", "| Demande | Allure | Scènes | Durée | Images vides | Animée |", "| --- | --- | --- | --- | --- | --- |",
  ...videos.map((v) => `| ${v.nom} | ${v.allure ?? "—"} | ${v.scenes ?? "—"} | ${v.duree ?? "—"} s | ${v.vides ?? "—"} | ${v.echec ? "échec" : v.figee ? "non" : "oui"} |`),
  "", `## Défauts (${defauts.length})`, "", ...(defauts.length ? defauts.map((d) => `- ${d}`) : ["Aucun."])];
fs.writeFileSync("banc-simule.md", md.join("\n"));
fs.writeFileSync("banc-simule.json", JSON.stringify({ saas, videos, defauts }, null, 1));
console.log(md.join("\n"));
