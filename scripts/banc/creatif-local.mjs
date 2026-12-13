// Banc créatif local (lot D10) : rend les créations du banc (« Banc C9 · … ») avec la coque de main ET avec celle de la branche,
// dans le même cadre isolé qu'en ligne, sur téléphone, et compare les mesures du robot d'audit (texte < 12 px, petites cibles,
// erreurs, bouton d'action, titre). Permet de prouver une correction de la coque AVANT sa mise en ligne. Aucune IA, aucune écriture.
// Variables : SUPABASE_ACCESS_TOKEN (lecture des specs), MAIN_SHELL (chemin de la coque de main, facultatif), CAPTURES (dossier).
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { LIRE } from "../mesures-lire.mjs";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const TOK = process.env.SUPABASE_ACCESS_TOKEN, REF = "fbsjbnnmzazylmquzryo", CAPT = process.env.CAPTURES || "banc-captures";
const q = async (sql) => { const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: sql }) }); if (!r.ok) throw new Error(`SQL ${r.status}`); return r.json(); };
const coque = (entree, sortie) => { execFileSync("npx", ["esbuild", entree, "--bundle", "--format=esm", "--platform=node", `--outfile=${sortie}`, "--log-level=warning"], { stdio: "inherit" }); return import(sortie); };

const versions = [["après", (await coque("src/lib/appShell.js", "/tmp/coque-branche.mjs")).appHtml]];
if (process.env.MAIN_SHELL && fs.existsSync(process.env.MAIN_SHELL)) versions.unshift(["avant", (await coque(process.env.MAIN_SHELL, "/tmp/coque-main.mjs")).appHtml]);

const banc = await q(`select distinct on (s.slug) a.nom, s.slug, s.spec from mingoo_audits_v1 a join saas_apps s on a.url like '%/s/' || s.slug
  where a.nom like 'Banc C9%' order by s.slug`);
console.log(banc.length, "créations,", versions.map((v) => v[0]).join(" / "));
fs.mkdirSync(CAPT, { recursive: true });

const navigateur = await chromium.launch();
const lignes = [];
for (const c of banc) {
  const res = {};
  for (const [nom, appHtml] of versions) {
    const ctx = await navigateur.newContext({ ...devices["iPhone 13"], locale: "fr-FR" });
    const page = await ctx.newPage();
    const erreurs = [];
    page.on("pageerror", (e) => erreurs.push(e.message.slice(0, 160)));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text().slice(0, 160)); });
    try {
      // Site : rendu comme pour un visiteur (page publique, formulaire), avec ses vraies données en lecture seule ;
      // tout envoi est bloqué (compteur de visites, formulaire). Logiciel : données d'exemple, aucune requête.
      const site = c.spec?.type === "site";
      if (site) await ctx.route("**/*", (r) => (r.request().method() === "POST" && !/\/site-info$/.test(r.request().url().split("?")[0])) ? r.abort() : r.continue());
      const html = appHtml({ spec: c.spec, slug: c.slug, api: site ? "https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/t/app" : "https://exemple.invalid/functions/v1/t/app", verif: !site });
      await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><iframe id="c" sandbox="allow-scripts allow-forms" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe></body></html>`);
      await page.evaluate((h) => { document.getElementById("c").srcdoc = h; }, html);
      let f = null;
      for (let t = Date.now(); Date.now() - t < 20000; await page.waitForTimeout(500)) {
        f = page.frames().find((x) => x !== page.mainFrame());
        if (f && (await f.evaluate(() => (document.body?.innerText || "").trim().length).catch(() => 0)) > 80) break;
      }
      await page.waitForTimeout(2000);
      const m = await f.evaluate(LIRE);
      // Diagnostic : d'où viennent les textes trop petits et les petites cibles (classe, taille, extrait)
      const diag = nom === "après" ? await f.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(), st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none"; };
        const petits = [...document.querySelectorAll("p, li, span, a, td, label, small")].filter((e) => vis(e) && (e.textContent || "").trim().length > 3 && e.children.length === 0 && parseFloat(getComputedStyle(e).fontSize) < 12)
          .slice(0, 4).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 60)} ${getComputedStyle(e).fontSize} « ${e.textContent.trim().slice(0, 25)} »`);
        const cibles = [...document.querySelectorAll("a[href], button")].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return (r.height < 32 || r.width < 32) && (e.textContent || "").trim(); })
          .slice(0, 3).map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 50)} ${Math.round(r.width)}x${Math.round(r.height)} « ${e.textContent.trim().slice(0, 20)} »`; });
        return { petits, cibles };
      }) : null;
      if (nom === "après") console.log("   contrôle:", JSON.stringify(await f.evaluate(() => ({ css: document.documentElement.innerHTML.includes("max-width:640px){[class*"), bouton: (() => { const b = document.querySelector(".bingoo-cta-mobile"); return b ? (b.hidden ? "caché" : "visible " + Math.round(b.getBoundingClientRect().top)) : "absent"; })(), formulaire: !!document.querySelector("[data-bingoo=contact]"), h: innerHeight, mm: matchMedia("(max-width:640px)").matches, w: innerWidth,
        premier: (() => { const e = document.querySelector('[class*="text-[11px]"]'); return e ? [getComputedStyle(e).fontSize, e.getAttribute("style")] : null; })() }))));
      if (diag) console.log("   petits:", diag.petits.join(" | "), "\n   cibles:", diag.cibles.join(" | "));
      res[nom] = { petits: m.petits_textes_pct, cibles: m.petites_cibles, cta: m.cta_visible, h1: m.h1, erreurs: erreurs.length, detail: erreurs[0] ?? "" };
      if (nom === "après") await page.screenshot({ path: `${CAPT}/${c.slug}-telephone.jpg`, type: "jpeg", quality: 70 });
      // Captures avant/après écrites dans le journal (lisibles sans télécharger l'artefact) pour les créations listées
      if ((process.env.CAPTURES_JOURNAL || "").split(",").includes(c.slug)) {
        const b64 = (await page.screenshot({ type: "jpeg", quality: 50, scale: "css" })).toString("base64");
        for (let i = 0, n = 0; i < b64.length; i += 4000, n++) console.log(`CAPTURE ${c.slug} ${nom} ${String(n).padStart(3, "0")} ${b64.slice(i, i + 4000)}`);
      }
    } catch (e) { res[nom] = { echec: String(e.message).slice(0, 120) }; }
    await ctx.close();
  }
  lignes.push({ nom: c.nom.replace("Banc C9 · ", ""), slug: c.slug, ...res });
  console.log(c.slug, JSON.stringify(res));
}
await navigateur.close();

const fl = (a, b, k) => (a?.echec || b?.echec) ? "échec" : a ? `${a[k]} → ${b[k]}` : String(b[k]);
const md = ["# Banc créatif local — coque " + versions.map((v) => v[0]).join(" → "), "", "Téléphone (iPhone 13), données d'exemple, même cadre isolé qu'en ligne.", "",
  "| Création | Texte < 12 px (%) | Petites cibles | Erreurs | Bouton d'action | Titre h1 |", "| --- | --- | --- | --- | --- | --- |",
  ...lignes.map((l) => `| ${l.nom} | ${fl(l.avant, l.après, "petits")} | ${fl(l.avant, l.après, "cibles")} | ${fl(l.avant, l.après, "erreurs")} | ${fl(l.avant, l.après, "cta")} | ${fl(l.avant, l.après, "h1")} |`),
  "", "Première erreur restante : " + ([...new Set(lignes.map((l) => l.après?.detail).filter(Boolean))].join(" · ") || "aucune")];
fs.writeFileSync("banc-local.md", md.join("\n"));
console.log(md.join("\n"));
