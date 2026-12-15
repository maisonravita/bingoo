// Outil Sélectionner branché sur le moteur central (9 déc. 2026), joué dans Chrome avec le vrai aperçu (messages réels
// entre l'atelier et la page) : choisir un élément, retoucher (couleur, taille, gras, masquer, cadrage), monter/descendre,
// tout annuler, retirer une ancienne retouche par chemin, re-sélectionner après rechargement. Les opérations sont construites
// comme dans l'atelier (src/lib/operationsManuelles.js) et exécutées par le moteur du serveur. Sans IA.
import { createRequire } from "node:module";
import { ouvrirBanc } from "./rendu.mjs";
import { SALON, RESTO } from "./projets.mjs";
import { opStyle } from "../../src/lib/operationsManuelles.js";

const MOD = process.env.BANC_MODULES || "/tmp/banc";
createRequire(MOD + "/package.json")("esbuild").buildSync({ entryPoints: ["supabase/functions/_shared/atelier-commandes.ts"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/sel-ac.mjs", logLevel: "error" });
const { executer } = await import(MOD + "/sel-ac.mjs?" + Date.now());
const banc = await ouvrirBanc();
let ko = 0; const ok = (c, nom, detail = "") => { console.log(`${c ? "✓" : "✗"} ${nom}${detail ? " — " + detail : ""}`); if (!c) ko++; };

/** Ouvre l'aperçu en mode Sélectionner et rend une fonction qui choisit un élément (clic réel) ou le re-sélectionne par identifiant */
async function atelier(spec) {
  const vue = await banc.afficher(spec), f = vue.cadre();
  await vue.page.evaluate(() => { window.__m = []; addEventListener("message", (e) => window.__m.push(e.data)); document.getElementById("apercu").contentWindow.postMessage({ type: "bingoo-atelier-mode", mode: "pointer" }, "*"); });
  await vue.page.waitForTimeout(300);
  const dernier = async () => { for (let k = 0; k < 30; k++) { const m = await vue.page.evaluate(() => window.__m.filter((x) => x?.type === "bingoo-atelier-element").at(-1) ?? null); if (m) return m; await vue.page.waitForTimeout(100); } return null; };
  return {
    vue, f,
    cliquer: async (sel) => { await vue.page.evaluate(() => { window.__m = []; }); await f.locator(sel).first().click({ force: true }); return dernier(); },
    choisir: async (bx) => { await vue.page.evaluate((b) => { window.__m = []; document.getElementById("apercu").contentWindow.postMessage({ type: "bingoo-atelier-choisir", bx: b }, "*"); }, bx); return dernier(); },
    style: (bx, prop) => f.evaluate(([b, p]) => { const e = document.querySelector(`[data-bx="${b}"]`); return e ? getComputedStyle(e)[p] : null; }, [bx, prop]),
    fermer: () => vue.fermer(),
  };
}
// Les opérations envoyées par l'atelier pour un état de retouche (même calcul que src/pages/Revelation.jsx)
const opsRetouche = (el, r) => [opStyle({ bx: el.bx, page: el.page, section: el.section, tag: el.tag }, { couleur: r.couleur ?? null, fond: r.fond ?? null, taille: !r.echelle || Math.abs(r.echelle - 1) < 0.01 ? null : Math.round((el.taille || 16) * r.echelle * 10) / 10, gras: r.gras === true ? true : null, cache: r.cache === true ? true : null, cadrage: r.cadre ?? null }), ...(el.retouche && Object.keys(el.retouche).length ? [{ op: "retouche-retirer", chemin: el.chemin, ecran: el.ecran || "_site" }] : [])].filter(Boolean);

// 1. Retouches de style
{
  let spec = SALON(); const a = await atelier(spec);
  const el = await a.cliquer("h1");
  ok(!!el?.bx && !!el.section && el.tag === "h1" && el.taille > 10, "l'aperçu envoie l'identité stable de l'élément choisi", el ? `bx ${el.bx}, partie ${el.section}, ${el.taille}px` : "aucun message");
  const taille0 = await a.style(el.bx, "fontSize"); await a.fermer();
  spec = executer(spec, opsRetouche(el, { couleur: "#aa0000", echelle: 1.2, gras: true })).spec;
  const b = await atelier(spec);
  ok(await b.style(el.bx, "color") === "rgb(170, 0, 0)", "couleur appliquée par le moteur");
  ok(Math.abs(parseFloat(await b.style(el.bx, "fontSize")) - Math.round(el.taille * 1.2 * 10) / 10) < 0.6, "taille appliquée", `${taille0} → ${await b.style(el.bx, "fontSize")}`);
  ok(Number(await b.style(el.bx, "fontWeight")) >= 700, "gras appliqué");
  const re = await b.choisir(el.bx);
  ok(re?.bx === el.bx, "après rechargement, l'élément est re-sélectionné par son identifiant"); await b.fermer();
  spec = executer(spec, opsRetouche(el, {})).spec;
  const c = await atelier(spec);
  ok(await c.style(el.bx, "fontSize") === taille0 && await c.style(el.bx, "color") !== "rgb(170, 0, 0)", "↺ : toutes les retouches retirées, l'élément revient comme avant");
  ok(!(spec.site.styles ?? []).some((r) => r.bx === el.bx), "aucune règle vide ne reste");
  await c.fermer();
}
// 2. Masquer, puis cadrer une photo
{
  let spec = RESTO(); const a = await atelier(spec);
  const p = await a.cliquer("main p"); await a.fermer();
  spec = executer(spec, opsRetouche(p, { cache: true })).spec;
  const b = await atelier(spec); ok(await b.style(p.bx, "display") === "none", "masquer : l'élément disparaît"); await b.fermer();
  const img = (await (await atelier(spec)).vue.cadre().evaluate(() => [...document.querySelectorAll("img[data-bx]")].map((x) => x.dataset.bx)))[0];
  if (img) { spec = executer(spec, [opStyle({ bx: img, page: "accueil", section: "", tag: "img" }, { cadrage: "50% 15%" })]).spec; const d = await atelier(spec); ok(/50% 15%/.test(await d.style(img, "objectPosition")), "cadrage d'une photo appliqué"); await d.fermer(); }
  else ok(false, "cadrage : aucune photo dans le modèle");
}
// 3. Monter / descendre : l'élément change vraiment de place
{
  let spec = SALON(); const a = await atelier(spec);
  const ids = await a.f.evaluate(() => { const e = [...document.querySelectorAll("main [data-bx]")].find((x) => x.previousElementSibling?.dataset?.bx && x.nextElementSibling?.dataset?.bx && x.tagName === "P"); return e ? e.dataset.bx : null; });
  const el = ids ? await a.choisir(ids) : null; await a.fermer();
  if (!el?.voisinApres) ok(false, "déplacement : aucun élément avec deux voisins");
  else {
    spec = executer(spec, [{ op: "element-deplacer", cible: { section: el.section, tag: el.tag, index: 0, bx: el.bx }, vers: { cible: { section: el.section, tag: "div", index: 0, bx: el.voisinApres }, ou: "apres" } }]).spec;
    const b = await atelier(spec);
    const ordre = await b.f.evaluate(([x, v]) => { const e = document.querySelector(`[data-bx="${x}"]`); return e?.previousElementSibling?.dataset?.bx === v; }, [el.bx, el.voisinApres]);
    ok(ordre, "descendre : l'élément est maintenant après son voisin, dans le HTML");
    const re = await b.choisir(el.bx); ok(re?.bx === el.bx, "et reste sélectionnable par le même identifiant"); await b.fermer();
  }
}
// 4. Ancienne retouche par chemin (sites retouchés avant le moteur central) : reprise puis retirée, une seule règle s'applique
{
  let spec = SALON(); const a = await atelier(spec); const el = await a.cliquer("h1"); await a.fermer();
  spec.retouches = [{ chemin: el.chemin, ecran: "_site", signe: el.signe, css: { couleur: "#00aa00" } }];
  const b = await atelier(spec); const el2 = await b.cliquer("h1");
  ok(el2?.retouche?.couleur === "#00aa00", "l'ancienne retouche est bien reconnue à la sélection"); await b.fermer();
  spec = executer(spec, opsRetouche(el2, { couleur: "#0000aa" })).spec;
  ok(!(spec.retouches ?? []).length, "elle est retirée dans la même opération");
  const c = await atelier(spec); ok(await c.style(el2.bx, "color") === "rgb(0, 0, 170)", "la nouvelle couleur s'applique seule"); await c.fermer();
}
await banc.fermer();
console.log(`\nSÉLECTIONNER : ${ko ? ko + " échec(s)" : "tout réussi"}`);
process.exit(ko ? 1 : 0);
