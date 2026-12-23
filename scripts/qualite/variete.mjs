// Juge le moteur de design sur des produits neufs : vraies pages, vrai serveur en mémoire, vraies captures. Usage : node scripts/qualite/variete.mjs dossier [nom,nom]
import { mkdirSync, writeFileSync } from "node:fs"; import { build } from "esbuild";
import * as D from "../../supabase/functions/_shared/direction-artistique.mjs"; import { distance } from "../../supabase/functions/_shared/composition.mjs";
import { chargerCoque, horsLigne, navigateurLocal } from "./rejouer.mjs"; import { serveurMemoire } from "./serveur-memoire.mjs"; import { codeAccueil, planAccueil } from "../../supabase/functions/_shared/accueil-metier.mjs"; import { monter, PRODUITS } from "./produits-essai.mjs";
const dir = process.argv[2] ?? "variete", seuls = process.argv[3]?.split(","), O = "https://saas.test/", API = "https://api.saas.test/app"; mkdirSync(dir, { recursive: true });
const charger = async (f) => { const r = await build({ entryPoints: [f], bundle: true, write: false, format: "esm", platform: "node", logLevel: "error", external: ["npm:*"] }); return import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64")); };
const { SPEC } = await charger("supabase/functions/_shared/modeles.ts"), appHtml = await chargerCoque(), nav = await navigateurLocal(), recents = [], bilan = [];
const accueil = (s) => { const plan = planAccueil(s), i = s.ecrans.findIndex((e) => !e.public); return !plan ? s : { ...s, composants: "pro", ecrans: s.ecrans.map((e, k) => k === i ? { ...e, titre: "Accueil", code: codeAccueil(plan), modele: undefined, plan } : e) }; };
for (const p of PRODUITS) {
  const spec = accueil(monter(p, SPEC, D, recents)), d = recents.length ? Math.min(...recents.map((r) => distance(r.compo, spec.compo))) : null; recents.unshift({ id: spec.direction.id, couleur: spec.couleur, compo: spec.compo });
  if (seuls && !seuls.includes(p.nom)) continue;
  const S = await serveurMemoire(spec), erreurs = [], cle = p.modele, defauts = [];
  const ouvrir = async (vue, boot = {}, mobile = false) => {
    const ctx = await nav.newContext({ viewport: vue, locale: "fr-FR", isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 }), g = await ctx.newPage(); g.on("pageerror", (e) => erreurs.push(String(e.message).slice(0, 200)));
    await ctx.route("**/*", async (r) => { const u = r.request().url(); if (u.startsWith(O)) return r.fulfill({ contentType: "text/html; charset=utf-8", body: appHtml({ spec, slug: S.app.slug, api: API, ...boot }) });
      if (u.startsWith(API)) { const h = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }; if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: h }); const x = await S.appeler(u.split("/").pop(), JSON.parse(r.request().postData() || "{}"), r.request().headers()["x-app-token"] ?? null); return r.fulfill({ status: x.status, headers: { ...h, "content-type": "application/json" }, body: JSON.stringify(x.body) }); }
      if (horsLigne && (await horsLigne(r, u))) return; return /^https:\/\/(esm\.sh|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) ? r.continue() : r.abort(); });
    await g.goto(O, { waitUntil: "domcontentloaded" }); await g.waitForFunction(() => document.querySelector("#root")?.children.length && document.body.innerText.length > 80, null, { timeout: 15000 }); await g.waitForTimeout(1100); return g;
  };
  const photo = (g, n, o = {}) => g.screenshot({ path: `${dir}/${cle}-${n}.jpg`, type: "jpeg", quality: 82, ...o });
  const deborde = async (g, ou) => { const x = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 1) defauts.push(`${ou} dépasse de ${x} px`); };
  // Téléphone d'abord : la vraie capture sert ensuite à la page de vente
  let g = await ouvrir({ width: 390, height: 844 }, {}, true), jeton = (await S.appeler("demo", {}, null)).body.token; await deborde(g, "vente, téléphone"); await photo(g, "tel-vente"); await g.context().close();
  const vues = {}; g = await ouvrir({ width: 390, height: 844 }, { token: jeton }, true); const prives = spec.ecrans.filter((e) => !e.public).slice(0, 2);
  for (const [i, e] of prives.entries()) { await g.locator("nav.fixed button").nth(i).click().catch(() => {}); await g.waitForTimeout(700); await deborde(g, e.titre + ", téléphone"); await photo(g, "tel-" + e.id); vues[e.id] = "data:image/jpeg;base64," + (await g.screenshot({ type: "jpeg", quality: 60 })).toString("base64"); }
  await g.context().close(); spec.vues = vues;
  g = await ouvrir({ width: 1440, height: 900 }); await deborde(g, "vente"); await photo(g, "vente"); await g.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); await photo(g, "vente-entiere", { fullPage: true });
  await g.getByRole("button", { name: "Se connecter" }).first().click(); await g.waitForTimeout(700); await photo(g, "connexion");
  // Un vrai inscrit passe par cette page : compte créé, application ouverte
  await g.getByRole("button", { name: "Créer un compte" }).click(); await g.getByLabel("Votre nom").fill("Camille Essai"); await g.locator("form input[type=email]").fill("camille@essai-bingoo.fr"); await g.locator("form input[type=password]").fill("Robot-Essai-9"); await g.getByRole("button", { name: "Créer mon compte" }).click(); await g.waitForTimeout(1500);
  if (S.journal.filter((x) => x.action === "signup").at(-1)?.status !== 200 || !(await g.getByText("Plus", { exact: true }).count() || await g.locator("aside nav").count())) defauts.push("inscription impossible : " + ((await g.locator("[role=alert]").first().textContent().catch(() => "")) || JSON.stringify(S.journal.filter((x) => x.action === "signup").at(-1) ?? "aucune demande envoyée"))); await g.context().close();
  g = await ouvrir({ width: 1440, height: 900 }, { token: jeton }); for (const [i, e] of prives.entries()) { if (i) await g.locator(["bandeau", "console", "couverture"].includes(spec.cadre) ? "header nav button" : "aside nav button").nth(i).evaluate((b) => b.click()); await g.waitForTimeout(700); await deborde(g, e.titre); await photo(g, "app" + (i + 1)); } await g.context().close();
  bilan.push({ nom: p.nom, univers: spec.direction.id, compo: spec.compo, distance: d, accueil: spec.ecrans.find((e) => !e.public).plan?.forme ?? null, erreurs: [...new Set(erreurs)], defauts }); console.log(`${p.nom} : ${spec.direction.nom}, ${spec.compo.ouverture}/${spec.compo.page}/${spec.compo.fonctions}/${spec.cadre}/${spec.compo.matiere}/${spec.compo.teinte}, accueil ${spec.ecrans.find((e) => !e.public).plan?.forme ?? "écrit"}, distance ${d ?? "-"} ; ${[...new Set(erreurs), ...defauts].join(" | ") || "aucun défaut"}`); writeFileSync(`${dir}/${cle}.json`, JSON.stringify(spec));
}
writeFileSync(`${dir}/bilan.json`, JSON.stringify(bilan, null, 1)); await nav.close();
