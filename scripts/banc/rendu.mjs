// Banc d'essai de l'atelier : la VRAIE page d'un projet (appHtml de src/lib/appShell.js) dans un vrai Chrome, sans réseau.
// Les bibliothèques chargées depuis esm.sh / jsdelivr sont servies depuis npm, les appels au serveur reçoivent une réponse
// vide, les images une image neutre. L'inventaire est demandé exactement comme le fait le chat de l'atelier.
//
// Prérequis (hors dépôt) : npm i preact@10.24.3 htm@3.1.1 @tailwindcss/browser@4.1.13 playwright-core esbuild
// dans le dossier BANC_MODULES (par défaut /tmp/banc), et Chrome (CHROME, par défaut /usr/bin/google-chrome).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const MOD = process.env.BANC_MODULES || "/tmp/banc";
const req = createRequire(MOD + "/package.json");
const { chromium } = req("playwright-core");
const esbuild = req("esbuild");
const RACINE = fileURLToPath(new URL("../..", import.meta.url));

let appHtml = null;
export async function chargerAppShell() {
  if (appHtml) return appHtml;
  esbuild.buildSync({ entryPoints: [RACINE + "src/lib/appShell.js"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/appShell.mjs", logLevel: "error", loader: { ".jsx": "jsx" } });
  ({ appHtml } = await import(MOD + "/appShell.mjs?" + Date.now()));
  return appHtml;
}

const lire = (p) => readFileSync(`${MOD}/node_modules/${p}`, "utf8");
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN89+5dPQAI6QOJkEIA2AAAAABJRU5ErkJggg==", "base64");
const LIBS = () => ({
  "https://esm.sh/preact@10.24.3": lire("preact/dist/preact.module.js"),
  "https://esm.sh/preact@10.24.3/hooks": lire("preact/hooks/dist/hooks.module.js").replace(/from\s*["']preact["']/g, 'from"https://esm.sh/preact@10.24.3"'),
  "https://esm.sh/htm@3.1.1": lire("htm/dist/htm.module.js"),
  "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.1.13/dist/index.global.js": lire("@tailwindcss/browser/dist/index.global.js"),
});

const RACINE_BANC = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
export async function ouvrirBanc() {
  const navigateur = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const libs = LIBS();
  const appels = []; // toute requête vers un service d'IA ou une fonction serveur est notée (le banc tourne « sans IA »)
  const preparer = async (ctx) => {
    await ctx.route("**/*", (route) => {
      const u = route.request().url();
      if (libs[u]) return route.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: libs[u] });
      if (/anthropic|openai|fal\.(ai|run)|generativelanguage|mistral/i.test(u)) { appels.push("IA " + u); return route.fulfill({ status: 503, body: "" }); }
      if (u.startsWith("https://www.bingoo.fr/__banc")) return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: ctx.__page ?? "" });
      if (/\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(u) || /images|storage\/v1\/object/i.test(u)) return route.fulfill({ status: 200, contentType: "image/png", body: PIXEL });
      if (/fonts\.(googleapis|gstatic)/.test(u)) return route.fulfill({ status: 200, contentType: "text/css", body: "" });
      if (u.startsWith("https://api.banc/")) { appels.push("serveur " + u.slice(17, 80)); return route.fulfill({ status: 200, contentType: "application/json", body: "{}" }); }
      if (u.startsWith("data:") || u.startsWith("about:")) return route.continue();
      return route.fulfill({ status: 204, body: "" });
    });
  };
  /** Affiche un projet ; rend la page (Playwright) et son cadre (la page du site). */
  const afficher = async (spec, { mobile = false, slug = "banc" } = {}) => {
    const ah = await chargerAppShell();
    const ctx = await navigateur.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 860 }, locale: "fr-FR" });
    await preparer(ctx);
    const doc = ah({ spec, slug, api: "https://api.banc/", apercu: true });
    ctx.__page = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><iframe id="apercu" style="border:0;width:100vw;height:100vh"></iframe><script>document.getElementById("apercu").srcdoc = ${JSON.stringify(doc).replace(/<\/script/gi, "<\\/script")};</script></body></html>`;
    const page = await ctx.newPage();
    const erreurs = []; page.on("pageerror", (e) => erreurs.push(e.message.slice(0, 160)));
    await page.goto("https://www.bingoo.fr/__banc");
    const cadre = () => page.frames().find((f) => f !== page.mainFrame());
    for (let k = 0; k < 40; k++) { const f = cadre(); if (f && (await f.evaluate(() => document.querySelectorAll("[data-bingoo-section]").length).catch(() => 0)) > 0) break; await page.waitForTimeout(250); }
    await page.waitForTimeout(400);
    return { page, ctx, cadre, erreurs, fermer: () => ctx.close() };
  };
  /** L'inventaire, demandé comme le fait le chat (message bingoo-atelier-inventaire) */
  const inventaire = async (vue, pageSlug) => vue.page.evaluate((p) => new Promise((res) => {
    const id = "banc" + Math.random(); const t = setTimeout(() => res(null), 4000);
    addEventListener("message", function ec(e) { if (e.data?.type === "bingoo-atelier-inventaire" && e.data.id === id) { clearTimeout(t); removeEventListener("message", ec); res(e.data); } });
    document.getElementById("apercu").contentWindow.postMessage({ type: "bingoo-atelier-inventaire", id, ...(p ? { page: p } : {}) }, "*");
  }), pageSlug ?? null);
  /** Exporte une vidéo comme le chat de l'atelier (src/lib/videoExport.js) dans le vrai Chrome, puis relit le fichier :
   *  durée, dimensions, piste son, et l'image du milieu de chaque scène (pour vérifier ce qui est dessiné). */
  let bundleVideo = null, exportsNonMesures = 0;
  const exporterVideo = async (video, { images = false, mesure = false, sansExport = false } = {}) => {
    if (!bundleVideo) { const { buildSync } = req("esbuild"); bundleVideo = buildSync({ entryPoints: [RACINE_BANC + "/src/lib/videoExport.js"], bundle: true, format: "iife", globalName: "BV", platform: "browser", write: false, logLevel: "error", loader: { ".js": "jsx" } }).outputFiles[0].text; }
    const ctx = await navigateur.newContext({ viewport: { width: 800, height: 600 } }); await preparer(ctx);
    ctx.__page = `<!doctype html><html><head><meta charset="utf-8"></head><body><script>${bundleVideo.replace(/<\/script/g, "<\\/script")}</script></body></html>`;
    const page = await ctx.newPage(); const erreurs = []; page.on("pageerror", (e) => erreurs.push(e.message.slice(0, 200)));
    await page.goto("https://www.bingoo.fr/__banc");
    const r = page.evaluate(async ({ video, images, mesure, sansExport }) => {
      const m = mesure ? await window.BV.mesurerVideo(video) : null;
      if (sansExport) return { mesure: m };
      const x = await window.BV.exporterScript(video, { filigrane: false });
      const buf = new Uint8Array(await x.blob.arrayBuffer()), txt = new TextDecoder("latin1").decode(buf);
      const url = URL.createObjectURL(x.blob), v = document.createElement("video"); v.muted = true; v.src = url;
      await new Promise((ok, ko) => { v.onloadedmetadata = ok; v.onerror = () => ko(new Error("fichier illisible")); });
      const out = { ext: x.ext, octets: buf.length, duree: v.duration, largeur: v.videoWidth, hauteur: v.videoHeight, son: /soun/.test(txt) || /OpusHead|A_OPUS/.test(txt), attendu: x.duree, mesure: m };
      return out;
    }, { video, images, mesure, sansExport }).catch((e) => ({ erreur: String(e.message).slice(0, 300) }));
    // Un export qui ne se termine pas (navigateur sans accélération vidéo) est arrêté : résultat « non mesuré », jamais « réussi »
    let minuteur; const r2 = await Promise.race([r, new Promise((ok) => { minuteur = setTimeout(() => ok({ erreur: "export vidéo trop long (plus de 150 s) : non mesuré" }), 150000); })]); clearTimeout(minuteur); if (/non mesuré/.test(String(r2?.erreur ?? ""))) exportsNonMesures++;
    await Promise.race([ctx.close().catch(() => null), new Promise((ok) => setTimeout(ok, 10000))]); return { ...r2, erreurs };
  };
  return { navigateur, afficher, inventaire, appels, exporterVideo, exportsNonMesures: () => exportsNonMesures, fermer: () => navigateur.close() };
}
