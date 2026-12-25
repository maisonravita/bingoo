// Bingoo Quality Engine : joue le contrat de parcours d'un SaaS comme de vrais utilisateurs, dans un vrai navigateur, sur le vrai serveur
// (serveur-memoire.mjs). Chaque réussite est prouvée deux fois : dans la base, puis à l'écran après rechargement complet de la page.
// Aucun crédit IA, aucun e-mail, aucune donnée réelle. Un doute compte comme un échec : ce qui n'est pas prouvé n'est pas livré.
import { jouerEngagement } from "./engagements.mjs";
import { serveurMemoire } from "./serveur-memoire.mjs";
import { champJeton, fichierDePersonnes, usages } from "../../supabase/functions/_shared/couverture.mjs";
import { contratParcours, natureEchec, relations, verdict } from "../../supabase/functions/_shared/parcours.mjs";
import { noteLivraison } from "../../supabase/functions/_shared/note-livraison.mjs";
import { readFileSync } from "node:fs"; import { createRequire } from "node:module";
import { cheminPrive } from "../../supabase/functions/_shared/metier-familles.mjs";
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const liste = (x) => Array.isArray(x) ? x : [], attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const ORIGINE = "https://saas.test/", API = "https://serveur.test/api";

// Outils injectés dans la page (le robot voit et fait ce qu'une personne voit et fait : libellés, champs, clics)
function outils() {
  const R = (window.__R = {}); window.__copies = []; window.__ouverts = [];
  try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => { window.__copies.push(String(t)); }, write: async () => {} } }); } catch (e) {}
  window.open = (u) => { window.__ouverts.push(String(u)); return null; };
  addEventListener("click", (e) => { const a = e.target.closest?.("a[href]"); if (a && (a.target === "_blank" || !a.getAttribute("href").startsWith("#"))) { e.preventDefault(); window.__ouverts.push(a.href); } }, true);
  const plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const vu = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
  const menu = (el) => { const m = el.closest("nav,aside"); return !!m && !m.closest("main"); }; // le menu du logiciel, pas une colonne de la page
  const nom = (el) => String(el.innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "").replace(/\s+/g, " ").trim();
  const NON = /supprim|effac|deconnex|quitter|annuler|fermer|recommencer|vider|imprim|telecharg|export|pdf|csv|stripe|abonn|importer|^plus tard$|^masquer$|^(?:✓|\d) |^←|^✕$|^×$|^x$/;
  const CREER = /^\+|ajout|\bsaisir|nouveau|nouvel|creer|enregistrer un|inviter|activer|planifier|programmer|presenter|proposer|inscrire|deposer|noter/;
  const VALIDER = /enregistr|ajout|creer|valider|envoyer|confirmer|reserver|sauvegard|publier|terminer|activer|continuer|suivant|postuler|inscrire|demander|deposer|presenter|programmer|planifier|^ok$/;
  R.dialogue = () => [...document.querySelectorAll("[role=dialog],[role=alertdialog],[aria-modal=true]")].filter(vu).pop() ?? null;
  const main = () => document.querySelector("main") ?? document.getElementById("root");
  const zone = () => R.dialogue() ?? main();
  R.texte = () => { const z = main(); return (z?.innerText ?? "") + "|" + [...(z?.querySelectorAll("input,textarea,select") ?? [])].map((x) => x.tagName === "SELECT" ? x.selectedOptions[0]?.text ?? "" : x.value).join("|"); };
  R.marquer = (genre, mots = []) => {
    document.querySelectorAll("[data-r]").forEach((x) => x.removeAttribute("data-r"));
    const z = zone(); let l = [...z.querySelectorAll("button,[role=button],[role=tab],[role=menuitem],a[href],summary")].filter((b) => vu(b) && !b.disabled && !menu(b) && !b.closest("thead"));
    const note = (b) => { const t = plat(nom(b)); return mots.filter((m) => t.includes(m)).length; };
    if (genre === "creer") l = l.filter((b) => CREER.test(plat(nom(b))) && !NON.test(plat(nom(b)))).sort((a, b) => note(b) - note(a));
    // Case vide d'un planning : on clique à l'endroit voulu pour ajouter
    if (genre === "creer") l.push(...[...z.querySelectorAll("button,div,td")].filter((x) => vu(x) && !nom(x) && !x.querySelector("svg,img,input") && /^(pointer|cell)$/.test(getComputedStyle(x).cursor) && x.getBoundingClientRect().height > 20 && !menu(x)).slice(0, 1));
    if (genre === "onglets") l = l.filter((b) => b.getAttribute("role") === "tab" || b.hasAttribute("aria-pressed")).filter((b) => b.getAttribute("aria-selected") !== "true").sort((a, b) => note(b) - note(a));
    if (genre === "valider") l = l.filter((b) => VALIDER.test(plat(nom(b))) && !NON.test(plat(nom(b)))).reverse().sort((a, b) => (b.type === "submit") - (a.type === "submit"));
    if (genre === "visiteur") { l = l.filter((b) => (!NON.test(plat(nom(b))) || /^(annuler|supprimer) .{4,}/.test(plat(nom(b))) || (!R.dialogue() && /^annuler$/.test(plat(nom(b))))) && !(b.tagName === "A" && !b.getAttribute("href").startsWith("#"))); l.push(...[...z.querySelectorAll("*")].filter((x) => vu(x) && !x.matches("button,a,input,select,textarea,label,option") && getComputedStyle(x).cursor === "pointer" && !x.closest("button,a,label") && getComputedStyle(x.parentElement).cursor !== "pointer" && nom(x)).slice(0, 12)); }
    if (genre === "choix") l = l.filter((b) => (!NON.test(plat(nom(b))) || /^(annuler|supprimer) .{4,}/.test(plat(nom(b))) || (!R.dialogue() && /^annuler$/.test(plat(nom(b))))) && !VALIDER.test(plat(nom(b))) && b.tagName !== "A");
    if (genre === "email") l = l.filter((b) => /ecrire|e-mail|email|mail|relanc|proposer un|envoyer|prevenir|convoquer/.test(plat(nom(b))) && !NON.test(plat(nom(b))) && !/\bliens?\b|copier/.test(plat(nom(b))));
    if (genre === "lien") l = l.filter((b) => /\blien|partag|copier/.test(plat(nom(b))) && nom(b).length < 50 && !/\bcv\b|agenda|profil\b/.test(plat(nom(b)))).sort((a, b) => note(b) - note(a));
    if (genre === "menus") l = l.filter((b) => /^(actions?|⋯|…|\.\.\.|plus)$/i.test(nom(b)) || /^actions$/i.test(b.getAttribute("aria-label") ?? ""));
    if (genre === "boutons") l = l.filter((b, i, t) => b.tagName === "BUTTON" && nom(b).length > 2 && nom(b).length < 30 && !NON.test(plat(nom(b))) && !CREER.test(plat(nom(b))) && !b.getAttribute("role") && !b.hasAttribute("aria-pressed") && t.findIndex((x) => nom(x) === nom(b)) === i);
    const rang = (x) => { const t = plat(nom(x)), i = mots.findIndex((m) => t.includes(m)); return i < 0 ? 0 : 100 - i * 5; }, riche = (x) => rang(x) + (nom(x).length > 22 ? 3 : 0) + (x.childElementCount > 1 ? 2 : 0); // une ligne ou une carte, plutôt qu'un petit bouton de réglage
    if (genre === "ouvrir") {
      const tout = [...z.querySelectorAll("*")].filter((x) => vu(x) && !menu(x) && !x.matches("input,select,textarea,option,label,th") && !x.closest("thead") && (getComputedStyle(x).cursor === "pointer" || getComputedStyle(x).cursor === "grab" || (x.tagName === "BUTTON" && !x.disabled)));
      l = tout.filter((x) => !tout.includes(x.parentElement) || /^(BUTTON|TR|LI)$/.test(x.tagName)).filter((x) => { const t = plat(nom(x)); return t.length > 1 && !NON.test(t) && !CREER.test(t) && !x.getAttribute("role") && !x.hasAttribute("aria-pressed") && !/^(←|→|avant|apres|cette semaine|aujourd|precedent|suivant|semaine|mois|jour)/.test(t); }).sort((a, b) => riche(b) - riche(a));
    }
    l.forEach((b, i) => b.setAttribute("data-r", i)); return l.map((b) => nom(b).slice(0, 60));
  };
  const poser = (el, v) => { const p = el.tagName === "TEXTAREA" ? HTMLTextAreaElement : el.tagName === "SELECT" ? HTMLSelectElement : HTMLInputElement; Object.getOwnPropertyDescriptor(p.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
  const libelle = (el) => { const l = el.closest("label") ?? (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')); return String((l?.innerText ?? "").split("\n")[0] || el.getAttribute("aria-label") || el.placeholder || el.previousElementSibling?.innerText || "").trim(); };
  // liens : [{ mots: ["client"], valeur: "Essai clients 42" }] : ce que le robot a créé avant, à rattacher ici si l'écran le permet
  R.remplir = async (marque, liens, tout) => {
    // Un champ à la fois, comme une personne : l'écran se redessine entre deux saisies (sinon seule la dernière est gardée)
    const souffler = () => new Promise((r) => setTimeout(r, 12));
    const z = zone(); let n = 0, premier = true; const faits = [];
    const j = new Date(Date.now() + 864e5), iso = new Date(j - j.getTimezoneOffset() * 6e4).toISOString();
    for (const el of z.querySelectorAll("input,textarea,select")) {
      const t = (el.type || "").toLowerCase(), lb = libelle(el), pl = plat(lb);
      if (!vu(el) || el.disabled || el.readOnly || menu(el) || ["hidden", "file", "submit", "button", "range", "color", "search", "password"].includes(t) || /recherch|filtr/.test(pl)) continue;
      const attache = liens.find((x) => x.mots.some((m) => pl.includes(m)));
      if (t === "checkbox" || t === "radio") { if (tout && !el.checked) { el.click(); n++; await souffler(); } continue; }
      if (el.tagName === "SELECT") {
        const o = [...el.options], mien = o.find((x) => liens.some((k) => x.text.includes(k.valeur) || x.value === k.valeur)), v = mien ?? (el.value ? null : o.find((x) => x.value && !x.disabled));
        if (v) { poser(el, v.value); n++; faits.push([lb, v.text]); await souffler(); } continue;
      }
      // Liste avec recherche : une personne tape puis choisit dans la liste ; taper seulement ne choisit rien (faux « personne ne peut créer » sur Pensio)
      if (el.getAttribute("role") === "combobox") {
        if (el.value) continue; const l0 = attache?.valeur ?? ""; el.click(); await souffler(); const options = () => [...(document.getElementById(el.getAttribute("aria-controls"))?.querySelectorAll("[role=option]") ?? [])]; for (let k = 0; k < 20 && !options().length; k++) await souffler();
        const o = options().find((x) => l0 && x.innerText.includes(l0)) ?? options()[0]; if (o) { o.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); n++; faits.push([lb, o.innerText]); await souffler(); continue; }
      }
      const code = liens.find((x) => x.code);
      if (code && /\bcode\b|reference|numero de (?:dossier|reservation|commande)/.test(pl)) { poser(el, code.valeur); n++; faits.push([lb, code.valeur]); await souffler(); continue; }
      let v = t === "email" ? "robot@essai-bingoo.fr" : t === "number" ? String(Math.max(Number(el.min) || 0, 12)) : t === "date" ? (/depart|\bfin\b|retour|sortie/.test(pl) ? new Date(j.getTime() + 2 * 864e5).toISOString() : iso).slice(0, 10) : t === "datetime-local" ? iso.slice(0, 11) + "10:00" : t === "time" ? "10:00" : t === "month" ? iso.slice(0, 7) : t === "tel" ? "0612345678" : t === "url" ? "https://essai-bingoo.fr/doc" : null;
      if (v === null) {
        if (/e-?mail|courriel/.test(pl)) v = "robot@essai-bingoo.fr"; else if (/telephone|portable/.test(pl)) v = "0612345678"; else if (/\blien|\bsite\b|adresse web|\burl\b|\bcv\b/.test(pl)) v = "https://essai-bingoo.fr/doc"; else if (/montant|prix|taux|salaire|honorair|duree|nombre|quantite|capacite/.test(pl) && el.tagName !== "TEXTAREA") v = "42";
        else if (attache && !premier) v = attache.valeur; else { v = premier || el.tagName === "TEXTAREA" || /nom|titre|objet|intitule|message|entreprise/.test(pl) ? marque : "Essai"; premier = false; }
      }
      if (el.value && !["text", "", "textarea"].includes(t) && el.tagName !== "TEXTAREA") continue;
      if (el.value && el.tagName === "TEXTAREA" && el.value.length > 30) continue;
      poser(el, v); n++; faits.push([lb, v]); await souffler();
    }
    return { n, faits };
  };
  R.chercher = (t) => { const el = [...(main()?.querySelectorAll("input") ?? [])].find((x) => vu(x) && (x.type === "search" || /recherch|nom|filtr/.test(plat(x.placeholder + " " + (x.getAttribute("aria-label") ?? ""))))); if (el) poser(el, t); return !!el; };
  // Changer un statut : liste déroulante d'une fiche ouverte dont les choix sont ceux du champ
  R.changerStatut = (valeurs) => { const z = zone(); for (const el of z.querySelectorAll("select")) { if (!vu(el) || el.disabled) continue; const o = [...el.options].filter((x) => valeurs.includes(x.text.trim()) || valeurs.includes(x.value)); if (o.length < 2) continue; const v = o.find((x) => x.value !== el.value); if (v) { poser(el, v.value); return v.value; } } return null; };
  R.boutonStatut = (valeurs) => { const z = zone(); document.querySelectorAll("[data-r]").forEach((x) => x.removeAttribute("data-r")); const l = [...z.querySelectorAll("button,[role=menuitem]")].filter((b) => vu(b) && !b.disabled && !b.hasAttribute("aria-pressed") && b.getAttribute("aria-checked") !== "true" && b.getAttribute("role") !== "tab" && (valeurs.some((v) => plat(nom(b)) === plat(v) || plat(nom(b)).endsWith("→ " + plat(v)) || (v.length > 5 && plat(nom(b)).startsWith(plat(v).slice(0, 5)))) || /^(repondre|traiter|marquer|passer|valider|confirmer|accepter|refuser|terminer|cloturer|avancer|fait|mettre)/.test(plat(nom(b))))); l.sort((a, b) => (b.getAttribute("role") === "menuitem") - (a.getAttribute("role") === "menuitem")); l.forEach((b, i) => b.setAttribute("data-r", i)); return l.map(nom); };
  R.glisser = (valeurs) => { // tableau par étapes : une carte est vraiment prise et déposée dans la colonne suivante
    const carte = [...document.querySelectorAll('main [draggable="true"]')].find(vu); if (!carte) return false;
    let col = carte.parentElement; while (col && !(col.parentElement && [...col.parentElement.children].filter((c) => valeurs.some((v) => (c.innerText ?? "").includes(v))).length > 1)) col = col.parentElement;
    if (!col) return false; const autres = [...col.parentElement.children], cible = autres[(autres.indexOf(col) + 1) % autres.length], dt = new DataTransfer();
    for (const [el, t] of [[carte, "dragstart"], [cible, "dragenter"], [cible, "dragover"], [cible, "drop"], [carte, "dragend"]]) el.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt }));
    return true;
  };
}

/** Joue tout le contrat. → { verdict, resultats, contrat, ms, journal }. navigateur : instance Playwright ; servir(route) : fichiers locaux (hors ligne). */
export async function jouerParcours({ spec, navigateur, appHtml, contrat = null, conception = null, servir = null, version = 0, voir = null, captures = null, revue = null, direct = null }) {
  // Adresses d'exemple : le vrai serveur refuse de leur écrire (exemple.fr existe). Le robot utilise les siennes, qui ne reçoivent rien non plus.
  spec = { ...spec, demo: JSON.parse(JSON.stringify(spec.demo ?? {}).replace(/@(exemple|example)\.(fr|com|org|net)/g, "@essai-bingoo.fr")) };
  const t0 = Date.now(), C = contrat ?? (spec.parcours?.length ? spec.parcours : contratParcours(spec, { fonctions: conception?.fonctions_cles }));
  const S = await serveurMemoire(spec), res = [], crees = {}, erreursJs = [], mesures = { vues: [], erreursJs };
  const cols = liste(spec.collections), def = (n) => cols.find((c) => c.nom === n), plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const motsDe = (n) => [...new Set((n.replace(/_/g, " ") + " " + (def(n)?.label ?? "")).split(/\s+/).map((m) => plat(m).replace(/(aux|x|s)$/, "")).filter((m) => m.length > 3))];
  const prives = liste(spec.ecrans).filter((e) => !e.public && e.code);
  const noter = (p, ok, erreur = null, preuve = null, ms = 0, reel = false, nature = null) => { res.push({ id: p.id, ok, ...(nature ? { nature } : {}), ...(reel ? { reel } : {}), ...(erreur ? { erreur } : {}), ...(preuve ? { preuve } : {}), ms }); voir?.(p, ok, erreur, preuve, ms); };

  const ouvrirPage = async (boot, vue = { width: 1366, height: 900 }) => {
    const ctx = await navigateur.newContext({ viewport: vue, locale: "fr-FR" }), p = await ctx.newPage(); p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => erreursJs.push(String(e?.message ?? e).slice(0, 160)));
    let etat = boot;
    await p.addInitScript(outils);
    ctx.on("page", (x) => { if (x !== p) x.close().catch(() => {}); });
    await ctx.route("**/*", async (r) => {
      const u = r.request().url();
      if (u.startsWith(ORIGINE)) return r.fulfill({ contentType: "text/html; charset=utf-8", body: appHtml({ spec, slug: S.app.slug, api: API, ...etat }) });
      if (u.startsWith(API)) {
        const action = u.split("/").pop(), h = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: h });
        const x = await S.appeler(action, JSON.parse(r.request().postData() || "{}"), r.request().headers()["x-app-token"] ?? null);
        return r.fulfill({ status: x.status, headers: { ...h, "content-type": "application/json" }, body: JSON.stringify(x.body) });
      }
      if (/^https:\/\/([\w-]+\.)*stripe\.(com|network)\//.test(u)) return r.continue();
      if (u.startsWith("https://checkout.stripe.test/")) return r.fulfill({ contentType: "text/html", body: "<h1>Paiement d'essai</h1>" });
      if (servir && (await servir(r, u))) return;
      return /^https:\/\/(esm\.sh|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) ? r.continue() : r.abort(); // aucun autre site n'est jamais contacté
    });
    p.R = (f, ...a) => p.evaluate(([f, a]) => { const r = window.__R[f](...a); return r instanceof Element ? true : r; }, [f, a]);
    p.recharger = async (b = etat) => { etat = b; await p.goto(ORIGINE, { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.__R && document.querySelector("#root") && !/^Chargement…$/.test(document.querySelector("#root").innerText.trim()) && document.querySelector("#root").children.length, null, { timeout: 15000 }); await attendre(350); };
    p.fermer = () => ctx.close();
    await p.recharger(); return p;
  };
  // En direct : ce que le robot voit après son geste, et où il a cliqué. Le membre regarde son SaaS se faire essayer (25 déc. 2026). Une image ratée ne gêne jamais l'essai.
  const filmer = async (p, ou = null) => { if (!direct?.libre()) return; const v = p.viewportSize(), img = await p.screenshot({ type: "jpeg", quality: 55, timeout: 2500 }).catch(() => null); if (img) direct.image(img, { l: v?.width, h: v?.height, ...(ou && v ? { x: Math.round((ou.x + ou.width / 2) / v.width * 1000) / 10, y: Math.round((ou.y + ou.height / 2) / v.height * 1000) / 10 } : {}) }); };
  const cliquer = async (p, i) => {  if (process.env.TRACE) console.log("   clic", await p.locator(`[data-r="${i}"]`).first().innerText().then((t) => t.replace(/\s+/g, " ").slice(0, 60)).catch(() => "?")); const el = p.locator(`[data-r="${i}"]`).first(), ou = direct ? await el.scrollIntoViewIfNeeded({ timeout: 400 }).then(() => el.boundingBox({ timeout: 300 })).catch(() => null) : null; if (direct) await filmer(p, ou); try { await el.click({ timeout: 1500 }); } catch { await el.evaluate((x) => x.click()).catch(() => {}); } await attendre(230); if (direct) await filmer(p); };
  const aller = async (p, id) => { const i = prives.findIndex((e) => e.id === id), n = (spec.cadre ? ["bandeau", "console", "couverture"].includes(spec.cadre) : ["haut", "onglets"].includes(spec.disposition)) ? "header nav button" : "aside nav button"; for (let k = 0; k < 3 && await p.R("dialogue").catch(() => null); k++) { await p.keyboard.press("Escape"); await attendre(120); } await p.locator(n).nth(Math.max(0, i)).evaluate((b) => b.click()); await attendre(420); /* comme en ouvrant l'écran : premier onglet, pas le dernier visité */ if (await p.evaluate(() => { const t = document.querySelector("main .u-vues [role=tab]"); if (!t || t.getAttribute("aria-selected") === "true") return false; t.click(); return true; }).catch(() => false)) await attendre(200); if (spec.complements?.[id]) await onglet(prives[i].titre); };
  // Onglet par son nom exact : l'écran lui-même, ou une donnée ajoutée par le contrôle qualité
  const onglet = async (t) => { await page.locator('main [role=tab]').filter({ hasText: new RegExp('^\\s*' + String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i') }).first().evaluate((b) => b.click()).catch(() => {}); await attendre(200); };
  const repere = () => S.journal.length, depuis = (k, ...actions) => S.journal.slice(k).filter((x) => actions.includes(x.action));

  // 1. Inscription depuis la page de vente
  let token = null; const pCompte = C.find((p) => p.type === "compte");
  { const t = Date.now(); let err = null; if (pCompte) direct?.etape(pCompte.titre);
    try {
      const p = await ouvrirPage({}); await filmer(p); const b = p.locator('button:visible, a:visible').filter({ hasText: /essayer|commencer|cr[ée]er (?:un|mon|votre) compte|d[ée]marrer|s'inscrire/i });
      if (!(await b.count())) err = "Aucun bouton d'inscription sur la page de vente."; else {
        await b.first().click(); await attendre(400);
        if (!(await p.locator('input[type=password]').count())) err = "Le bouton de la page de vente n'ouvre pas l'inscription."; else {
          await p.getByLabel("Votre nom").fill("Camille Robot"); await p.locator("input[type=email]").fill("camille@essai-bingoo.fr"); await p.locator("input[type=password]").fill("Robot-Essai-9"); await p.locator("button[type=submit]").click(); await attendre(900);
          token = depuis(0, "signup").at(-1)?.body?.token ?? null; if (!token) err = "La création de compte échoue."; else if (await p.locator("input[type=password]").count()) err = "Le compte est créé mais l'application ne s'ouvre pas."; } }
      await p.fermer();
    } catch (e) { err = "Parcours interrompu : " + String(e?.message ?? e).split("\n")[0].slice(0, 140); }
    if (!token) token = (await S.appeler("signup", { email: "secours@essai-bingoo.fr", password: "Robot-Essai-9", nom: "Camille Robot" })).body.token;
    if (pCompte) noter(pCompte, !err, err, err ? null : "Compte créé par l'écran, application ouverte", Date.now() - t); }
  const moi = (await S.appeler("me", {}, token)).body, espace = moi.espace, page = await ouvrirPage({ token });
  const liensPour = (n) => relations(def(n), cols).filter((r) => crees[r.vers]).map((r) => ({ mots: [plat(r.champ).replace(/_(id|nom|ref)$/, "")], valeur: crees[r.vers].marque, id: crees[r.vers].id })).concat(Object.entries(crees).map(([k, x]) => ({ mots: ["\u0000" + k], valeur: x.marque })));

  // L'écran fait comme si c'était enregistré (formulaire refermé, « Merci ») alors que rien n'est parti : jamais une limite du robot
  let muet = false; const champs = (p) => p.evaluate(() => [...(window.__R.dialogue() ?? document.querySelector("main") ?? document.body).querySelectorAll("input,textarea,select")].filter((x) => x.offsetParent).length + (window.__R.dialogue() ? 1000 : 0));
  const MERCI = /\bmerci\b|bien (été )?(envoyé|reçu|enregistré)|(demande|inscription|réservation|commande|réponse)s? (envoyée|reçue|enregistrée)/gi, mercis = async (p) => ((await p.R("texte")).match(MERCI) ?? []).length;
  /** Remplit et valide ce qui est ouvert. → vrai si « n » a reçu une ligne. */
  const soumettre = async (n, marque) => {
    const f = await page.R("remplir", marque, liensPour(n), false); let k = repere();
    for (const x of await page.locator("main input[type=file], [role=dialog] input[type=file]").all()) { await x.setInputFiles({ name: "essai.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 essai") }).catch(() => {}); f.n++; await attendre(250); }
    for (const tout of [false, true]) {
      if (tout) await page.R("remplir", marque, liensPour(n), true);
      const v = await page.R("marquer", "valider"); if (!v.length) return false;
      for (let i = 0; i < Math.min(2, v.length); i++) { const c0 = await champs(page), k1 = S.journal.length; await cliquer(page, i); await attendre(150); if (f.n && c0 >= 1000 && await champs(page) < 1000 && S.journal.length === k1) muet = true; const a = depuis(k, "add"); for (const x of a.filter((x) => x.status === 200)) retenir(x, marque); if (a.some((x) => x.corps.col === n && x.status === 200)) return true; if (a.length) return false; if (!(await page.R("marquer", "valider")).length) return false; }
      if (!f.n) return false;
    }
    return false;
  };
  const retenir = (x, marque) => { const n = x.corps.col; if (crees[n]) return; const v = Object.values(x.corps.data ?? {}).filter((y) => typeof y === "string"); crees[n] = { id: x.body.id, marque: v.find((y) => y.startsWith("Essai ") && y.length > 7) ?? marque, data: x.corps.data }; };
  /** Cherche, comme un utilisateur, le moyen d'ajouter une ligne dans « n » sur l'écran ouvert. */
  // Dans une fiche ouverte, les onglets posés autour de l'écran par le contrôle qualité en feraient sortir
  const autour = new Set(Object.entries(spec.complements ?? {}).flatMap(([id, l]) => [prives.find((e) => e.id === id)?.titre, ...liste(l).map((x) => def(x.col)?.label ?? x.col)]).map(plat));
  const creerIci = async (n, marque, fin, profondeur = 0, dansFiche = false) => {
    const mots = motsDe(n), essayer = async () => {
      const noms = await page.R("marquer", "creer", mots), clics = noms.map((t, i) => ({ t, i })).sort((a, b) => mots.filter((m) => plat(b.t).includes(m)).length - mots.filter((m) => plat(a.t).includes(m)).length).slice(0, 5);
      for (const { t } of clics) {
        if (Date.now() > fin) return false;
        const i = (await page.R("marquer", "creer", mots)).indexOf(t); if (i < 0) continue;
        const k = repere(), avant = !!(await page.evaluate(() => !!window.__R.dialogue())); await cliquer(page, i);
        const direct = depuis(k, "add").filter((x) => x.status === 200); direct.forEach((x) => retenir(x, marque)); if (direct.some((x) => x.corps.col === n)) return true;
        if (await soumettre(n, marque)) return true;
        if (!avant) for (let z = 0; z < 2 && await page.evaluate(() => !!window.__R.dialogue()); z++) { await page.keyboard.press("Escape"); await attendre(150); }
      }
      return false;
    };
    if (await essayer()) return true;
    if (profondeur) return false;
    for (const t of (await page.R("marquer", "onglets", mots)).filter((t) => !dansFiche || !autour.has(plat(t))).slice(0, 5)) { if (Date.now() > fin) return false; const i = (await page.R("marquer", "onglets", mots)).indexOf(t); if (i < 0) continue; await cliquer(page, i); if (await essayer()) return true; }
    return false;
  };
  const creerDepuisFiche = async (n, marque, fin, id) => {
    for (let r = 0; r < 3 && Date.now() < fin; r++) {
      await page.recharger(); await aller(page, id); const o = await page.R("marquer", "ouvrir", motsDe(n)); if (r >= o.length) return false;
      // Les fiches d'exemple d'abord : elles ont déjà leurs éléments liés (inscrits, lignes). Celles que le robot vient de créer sont vides, et ne doivent pas épuiser le temps.
      const rang = o.map((t, k) => k).sort((a, b) => /\bEssai \S/.test(o[a]) - /\bEssai \S/.test(o[b]))[r], part = Date.now() + (fin - Date.now()) / (3 - r);
      await cliquer(page, rang); if (await creerIci(n, marque, part, 0, true)) return true;
      await aller(page, id); const m = await page.R("marquer", "menus"); if (r < m.length) { await cliquer(page, r); if (await creerIci(n, marque, fin, 1)) return true; }
    }
    return false;
  };
  /** Certaines données naissent en utilisant l'écran (finir un quiz, générer un brouillon) : le robot s'en sert alors comme une personne, geste après geste. */
  const creerEnUtilisant = async (n, marque, fin, id) => {
    for (let r = -1; r < 9 && Date.now() < fin; r++) {
      await page.recharger(); await aller(page, id); if (r >= 0) { const o = await page.R("marquer", "ouvrir", motsDe(n)); if (r >= o.length) return false; await cliquer(page, r); }
      const k = repere(), fois = new Map(); let avant = [];
      for (let g = 0; g < 24 && Date.now() < fin && (g < 6 || [...fois.keys()].some((t) => /suivant|continuer|commencer/.test(plat(t)))); g++) {
        const c = await page.R("marquer", "visiteur"), note = (t) => { const x = plat(t); return (/\bgenerer|j.ai termine|commencer|demarrer|suivant|continuer|terminer|valider|voir mon|calculer|activer|preparer/.test(x) ? 30 : /abandon|retour|ignorer|tous|modifier|marquer|regenerer|recontroler|copier/.test(x) ? -20 : 6) + (avant.includes(t) ? 0 : 9) - (fois.get(t) ?? 0) * (/suivant|continuer/.test(x) ? 2 : 14); };
        const m = c.map((t, i) => [note(t), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0]; if (!m || m[0] < -6) break;
        fois.set(c[m[1]], (fois.get(c[m[1]]) ?? 0) + 1); avant = c; await cliquer(page, m[1]); await attendre(120);
        const x = depuis(k, "add").find((y) => y.status === 200 && y.corps.col === n); if (x) { retenir(x, marque); return true; }
      }
    }
    return false;
  };
  const visibleApresRechargement = async (ecrans, marque) => {
    await page.recharger();
    for (const id of ecrans) {
      await aller(page, id); if ((await page.R("texte")).includes(marque)) return id;
      for (const t of await page.R("marquer", "onglets")) { const i = (await page.R("marquer", "onglets")).indexOf(t); if (i < 0) continue; await cliquer(page, i); if ((await page.R("texte")).includes(marque)) return id; }
      await aller(page, id); if (await page.R("chercher", marque)) { await attendre(250); if ((await page.R("texte")).split(marque).length > 2) return id; }
      // Dans une fiche : on ouvre d'abord ce que le robot a créé, puis les premières lignes
      for (let r = 0; r < 4; r++) { await aller(page, id); const o = await page.R("marquer", "ouvrir", Object.values(crees).map((x) => plat(x.marque))); if (r >= o.length) break; await cliquer(page, r); if ((await page.evaluate(() => window.__R.texte() + (window.__R.dialogue()?.innerText ?? "") + [...document.querySelectorAll("[role=dialog] input,[role=dialog] textarea")].map((x) => x.value).join("|"))).includes(marque)) return id; }
    }
    return null;
  };
  const liseurs = (n, d) => [d, ...prives.map((e) => e.id)].filter((id, i, l) => id && l.indexOf(id) === i && (id === d || usages(prives.find((e) => e.id === id)?.code).lit.has(n) || liste(spec.complements?.[id]).some((x) => x.col === n)));
  const createurs = (n, d) => [d, ...prives.filter((e) => usages(e.code).cree.has(n) || liste(spec.complements?.[e.id]).some((x) => x.col === n)).map((e) => e.id), ...prives.map((e) => e.id)].filter((id, i, l) => id && l.indexOf(id) === i);
  const nomEcran = (id) => prives.find((e) => e.id === id)?.titre ?? id;

  const quand = (l) => String(Object.values(l.data).find((x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}/.test(x)) ?? ""); // un rendez-vous à venir se modifie, un passé non
  const jouer = {
    async creer(p) {
      const n = p.collection, marque = `Essai ${motsDe(n)[0] ?? n} ${Math.floor(1000 + Math.random() * 9000)}`, fin = Date.now() + 40000; let ou = null;
      const possible = prives.some((e) => usages(e.code).cree.has(n) || liste(spec.complements?.[e.id]).some((x) => x.col === n)); // aucun code ne l'ajoute : inutile de chercher 40 s
      // La progression d'un cours ne se saisit pas : elle naît en terminant une leçon
      if (!crees[n] && spec.metier?.familles?.lecons?.progression?.col === n) for (const id of createurs(n, p.ecran)) if (await creerEnUtilisant(n, marque, Date.now() + 20000, id)) { ou = id; break; }
      if (!crees[n] && possible) for (const id of createurs(n, p.ecran)) { if (Date.now() > fin) break; await aller(page, id); if (liste(spec.complements?.[id]).some((x) => x.col === n)) await onglet(def(n)?.label ?? n); if (await creerIci(n, marque, fin) || (usages(prives.find((e) => e.id === id).code).cree.has(n) && await creerDepuisFiche(n, marque, fin, id))) { ou = id; break; } }
      if (!crees[n] && possible) { const f2 = Date.now() + 45000; for (const id of createurs(n, p.ecran)) if (usages(prives.find((e) => e.id === id).code).cree.has(n) && await creerEnUtilisant(n, marque, f2, id)) { ou = id; break; } }
      if (!crees[n]) return [false, `Personne ne peut créer « ${def(n)?.label ?? n} » : aucun bouton ni formulaire ne l'enregistre, sur aucun écran.`];
      const l = S.lignes(n, espace).find((x) => x.id === crees[n].id); if (!l) return [false, "L'écran annonce un ajout, mais rien n'est enregistré."];
      // Une donnée sans texte (horaire, montant) se reconnaît à ses valeurs, écrites comme l'écran les écrit
      const signe = JSON.stringify(l.data).includes(crees[n].marque) ? crees[n].marque : Object.entries(l.data).filter(([c, x]) => typeof x === "string" && x.length > 3 && !/^\d{4}-/.test(x) && !/_id$|^id$|jeton|token/.test(c)).map(([, x]) => x).sort((a, b) => b.length - a.length)[0];
      const vu = signe ? await visibleApresRechargement(liseurs(n, p.ecran), signe) : p.ecran;
      if (!vu) return [false, `« ${def(n)?.label ?? n} » est enregistré, mais introuvable à l'écran après rechargement de la page.`];
      const r = relations(def(n), cols).filter((x) => crees[x.vers]).filter((x) => [crees[x.vers].marque, crees[x.vers].id].includes(l.data[x.champ])).map((x) => x.vers);
      return [true, `Créé${ou ? ` dans « ${nomEcran(ou)} »` : " au passage"}, enregistré, retrouvé dans « ${nomEcran(vu)} » après rechargement${r.length ? `, relié à ${r.join(" et ")}` : ""}`];
    },
    async regler(p) {
      const n = p.collection, marque = `Essai ${motsDe(n)[0] ?? n} ${Math.floor(1000 + Math.random() * 9000)}`, tenu = () => S.lignes(n, espace).find((l) => Object.values(l.data).some((x) => typeof x === "string" && x.includes(marque)));
      for (const id of createurs(n, p.ecran).filter((id) => { const u = usages(prives.find((e) => e.id === id).code); return u.cree.has(n) || u.modifie.has(n); })) for (const vue of [null, ...(await (async () => { await aller(page, id); return page.R("marquer", "onglets"); })())].slice(0, 5)) {
        await aller(page, id); if (vue) await onglet(vue); await page.R("remplir", marque, [], false);
        // Réglages présentés en fiche : « Modifier » ouvre le formulaire
        if (await page.evaluate(() => { document.querySelectorAll("[data-r]").forEach((x) => x.removeAttribute("data-r")); const b = [...document.querySelectorAll("main button")].find((x) => /^(modifier|[ée]diter|mettre [àa] jour)/i.test(x.innerText.trim()) && x.offsetParent); b?.setAttribute("data-r", 0); return !!b; })) { await cliquer(page, 0); await page.R("remplir", marque, [], true); }
        for (let i = 0; i < 4; i++) { const v = await page.R("marquer", "valider"); if (i >= v.length) break; await cliquer(page, i); await attendre(200); if (tenu()) return [true, `Réglé dans « ${nomEcran(id)} », enregistré et relu par le serveur`]; }
      }
      return [false, `« ${def(n)?.label ?? n} » ne peut pas être modifié : ${/ne s'affiche pas/.test(await page.R("texte")) ? "l'écran plante à l'ouverture." : "le réglage n'est jamais enregistré."}`];
    },
    async changer(p) {
      S.base.tables.saas_app_rows = JSON.parse(depart); await page.recharger({ token }); // chaque essai part des mêmes données : le précédent a pu tout faire avancer
      const n = p.collection, champ = p.champ ?? "statut", valeurs = liste(def(n)?.champs.find((c) => c.nom === champ)?.valeurs), fin = Date.now() + 55000;
      const avant = new Map(S.lignes(n, espace).map((l) => [l.id, String(l.data[champ] ?? "")])), k = repere();
      if (!prives.some((e) => usages(e.code).modifie.has(n) || liste(spec.complements?.[e.id]).some((x) => x.col === n))) return [false, `Le champ « ${champ} » de « ${def(n)?.label ?? n} » ne peut être changé nulle part : ces éléments restent bloqués dans leur premier état.`];
      const change = () => S.lignes(n, espace).find((l) => avant.has(l.id) && String(l.data[champ] ?? "") !== avant.get(l.id)); let ok = null;
      const essayer = async () => {
        if (await page.R("changerStatut", valeurs)) { await attendre(200); if (change()) return true; for (let i = 0; i < 2; i++) { const v = await page.R("marquer", "valider"); if (i >= v.length) break; await cliquer(page, i); await attendre(200); if (change()) return true; } }
        for (const t of (await page.R("boutonStatut", valeurs)).slice(0, 4)) { const i = (await page.R("boutonStatut", valeurs)).indexOf(t); if (i < 0) continue; await cliquer(page, i); await attendre(200); if (change()) return true; if (await page.evaluate(() => !!window.__R.dialogue())) { await page.R("remplir", `Essai ${n}`, [], false); const v = await page.R("marquer", "valider"); if (v.length) { await cliquer(page, 0); await attendre(250); if (change()) return true; } } }
        // Bouton au nom libre (« Commencer la préparation », « Prête ») : on l'essaie, et on regarde si l'étape a changé
        for (const t of (await page.R("marquer", "visiteur")).filter((t) => t.length < 40).slice(0, large ? 9 : 0)) { const i = (await page.R("marquer", "visiteur")).indexOf(t); if (i < 0) continue; await cliquer(page, i); if (change()) return true; if (await page.evaluate(() => !!window.__R.dialogue())) { const v = await page.R("marquer", "valider"); if (v.length) { await cliquer(page, 0); if (change()) return true; } } }
        return false;
      };
      let large = false;
      // Ce qui porte le nom d'une fiche de cette donnée est ouvert en premier
      const cherche = [...new Set(S.lignes(n, espace).sort((a, b) => valeurs.indexOf(a.data[champ]) - valeurs.indexOf(b.data[champ])).slice(0, 8).flatMap((l) => Object.entries(l.data).filter(([c]) => liste(def(n)?.champs).find((f) => f.nom === c)?.type !== "choix").sort(([a], [b]) => /^(nom|titre|objet|sujet)/.test(b) - /^(nom|titre|objet|sujet)/.test(a)).map(([, x]) => x).filter((x) => typeof x === "string" && x.length > 4 && x.length < 60 && !/^\d|@/.test(x) && !valeurs.includes(x)).slice(0, 2)).map(plat))].slice(0, 12).concat( Object.values(crees).map((x) => plat(x.marque)));
      for (const id of createurs(n, p.ecran)) {
        if (Date.now() > fin || ok) break; const code = prives.find((e) => e.id === id).code, compl = liste(spec.complements?.[id]).some((x) => x.col === n);
        if (id !== p.ecran && !compl && !usages(code).lit.has(n)) continue;
        await aller(page, id); if (compl) await onglet(def(n)?.label ?? n);
        if (/draggable|ui\.Kanban|onDrop/.test(code) && await page.R("glisser", valeurs)) { await attendre(500); if (change()) { ok = "carte déplacée d'une étape à l'autre"; break; } await page.R("marquer", "valider"); await page.keyboard.press("Escape"); }
        if (await essayer()) { ok = "fiche modifiée"; break; }
        if (!compl) for (const t of (await page.R("marquer", "onglets", motsDe(n))).slice(0, 4)) { await aller(page, id); const i = (await page.R("marquer", "onglets", motsDe(n))).indexOf(t); if (i < 0) continue; await cliquer(page, i); if (await essayer()) { ok = "fiche modifiée"; break; } for (let r = 0; r < 4 && !ok; r++) { if (r) { await aller(page, id); const x = (await page.R("marquer", "onglets", motsDe(n))).indexOf(t); if (x < 0) break; await cliquer(page, x); } if ((await page.R("marquer", "ouvrir", cherche)).length <= r) break; await cliquer(page, r); if (await essayer()) ok = "fiche modifiée"; } if (ok) break; }
        for (let r = 0; r < 6 && Date.now() < fin && !ok; r++) for (const genre of ["ouvrir", "menus"]) {
          await aller(page, id); if (compl) await onglet(def(n)?.label ?? n);
          const o = await page.R("marquer", genre, [plat(crees[n]?.marque ?? "\u0000"), ...cherche]); if (r >= o.length) continue; await cliquer(page, r);
          if (await essayer()) { ok = "fiche modifiée"; break; }
          if (genre === "ouvrir" && await page.evaluate(() => { document.querySelectorAll("[data-r]").forEach((x) => x.removeAttribute("data-r")); const b = [...document.querySelectorAll("[role=dialog] button, main button")].find((x) => /^(modifier|[ée]diter|mettre [àa] jour)/i.test(x.innerText.trim()) && x.offsetParent); b?.setAttribute("data-r", 0); return !!b; })) { await cliquer(page, 0); if (await essayer()) { ok = "fiche modifiée"; break; } }
          if (genre === "menus") { const m = await page.evaluate(() => { document.querySelectorAll("[data-r]").forEach((x) => x.removeAttribute("data-r")); const l = [...document.querySelectorAll("[role=menuitem]")].filter((b) => /modif|ouvrir|voir|d[ée]tail/i.test(b.innerText)); l[0]?.setAttribute("data-r", 0); return l.length; }); if (m) { await cliquer(page, 0); if (await essayer()) { ok = "fiche modifiée"; break; } } }
        }
      }
      if (!change()) { large = true; for (const id of createurs(n, p.ecran).filter((id) => usages(prives.find((e) => e.id === id).code).modifie.has(n)).slice(0, 2)) { await aller(page, id); if (await essayer()) { ok = "bouton de l'écran"; break; } } }
      const l = change(); if (!l) return [false, `Le champ « ${champ} » de « ${def(n)?.label ?? n} » ne peut être changé nulle part : ces éléments restent bloqués dans leur premier état.`];
      const refuse = depuis(k, "update").find((x) => x.status !== 200); if (refuse && !ok) return [false, "La modification est refusée par le serveur : " + (refuse.body?.error ?? refuse.status)];
      const relu = (await S.appeler("get", { col: n, id: l.id }, token)).body; if (String(relu[champ]) !== String(l.data[champ])) return [false, "Le changement ne tient pas après relecture."];
      return [true, `${avant.get(l.id) || "vide"} → ${l.data[champ]} (${ok}), conservé après relecture`];
    },
    async recevoir(p) {
      const n = p.collection, pages = [spec.ecrans.find((e) => e.id === p.page)]; let pub = pages[0]; const marque = `Essai ${motsDe(n)[0] ?? n} ${Math.floor(1000 + Math.random() * 9000)}`;
      // La page telle que le visiteur la reçoit : le lien général, puis (page réservée) le lien d'un client qui existe
      const k = repere(); let ok = null;
      for (pub of pages) { if (ok) break; const colJ = liste(pub.lecture).map(def).find((c) => c && champJeton(c)), chJ = colJ && champJeton(colJ), miens = colJ ? S.lignes(colJ.nom, espace).filter((l) => l.data[chJ]).sort((x, y) => (y.id === crees[colJ.nom]?.id) - (x.id === crees[colJ.nom]?.id) || quand(y).localeCompare(quand(x))) : [];
      for (const jeton of [null, ...new Set(miens.map((l) => l.data[chJ]))].slice(0, 9)) {
        const v = await ouvrirPage({ page: { id: pub.id, espace, ...(jeton ? { jeton } : {}) } }, { width: 390, height: 844 }), deja = new Set(), codes = jeton || miens[0] ? [{ code: true, mots: ["\u0000"], valeur: jeton ?? miens[0].data[chJ] }] : []; let avant = [];
        try {
          // Un geste à la fois, comme un visiteur : remplir ce qui est visible, puis le bouton le plus prometteur (envoyer > continuer > un choix nouveau)
          let m0 = await mercis(v); const fois = new Map(), note = (t) => { const x = plat(t), n = fois.get(t) ?? 0; return (/envoy|confirm|command|reserv|postul|valid|demand|recevoir|contact|termin|inscri|payer|retrouver|obtenir|calcul/.test(x) ? 30 : /continu|suivant|panier|etape/.test(x) ? 24 : /ajout|choisir|voir|\+/.test(x) ? 14 : /^\d{1,2} ?[h:] ?\d{0,2}$/.test(x) ? 19 : 8) + (avant.includes(t) ? 0 : 9) - n * (/continu|suivant/.test(x) ? 3 : 13); };
          for (let tour = 0; tour < 26 && !ok; tour++) {
            await v.R("remplir", marque, codes, tour % 3 === 2);
            const c = await v.R("marquer", "visiteur"); if (!c.length) break;
            const i = c.map((t, i) => [note(t), i]).sort((x, y) => y[0] - x[0] || x[1] - y[1])[0]; if (i[0] < -8) break;
            fois.set(c[i[1]], (fois.get(c[i[1]]) ?? 0) + 1); avant = c;
            if (!/envoy|confirm|valid|demand|retrouver/.test(plat(c[i[1]]))) for (const t of fois.keys()) if (/envoy|confirm|valid|demand/.test(plat(t))) fois.delete(t); // un nouveau choix (créneau, option) : le bouton d'envoi mérite un nouvel essai
            await cliquer(v, i[1]); await attendre(80); ok = depuis(k, "public-add").find((x) => x.status === 200 && (x.corps?.col ?? n) === n); if (!ok && await mercis(v) > m0) { if (!depuis(k, "public-add").some((x) => x.status === 200)) { muet = true; break; } m0 = await mercis(v); } /* une page à deux envois : l'autre est parti, on continue vers celui qu'on teste */
          }
        } finally { await v.fermer(); }
        if (ok) break;
      } if (ok) break; }
      if (!ok) { pub = pages[0]; const refus = depuis(k, "public-add").at(-1); return [false, refus ? `L'envoi du visiteur est refusé : ${refus.body?.error ?? refus.status}` : `Sur « ${pub.titre} », un visiteur ne peut rien envoyer : le formulaire n'aboutit jamais.`, "envoi:" + p.id]; }
      const l = S.lignes(n, espace).find((x) => x.id === ok.body.id); if (!l) return [false, "Le visiteur voit une confirmation, mais rien n'est enregistré."];
      crees[n] ??= { id: l.id, marque: Object.values(l.data).find((x) => typeof x === "string" && x.startsWith("Essai ")) ?? "", data: l.data };
      const siennes = [...new Set(Object.entries(l.data).filter(([c, x]) => !/^_/.test(c) && typeof x === "string" && x.startsWith("Essai ")).map(([, x]) => x))].slice(0, 3), m = siennes[0] || Object.entries(l.data).find(([c, x]) => typeof x === "string" && x.length > 3 && !/^_|jeton|date|_id$/.test(c))?.[1]; if (!m) return [false, "L'envoi du visiteur arrive vide : l'équipe ne saurait pas quoi en faire."];
      const lisent = liseurs(n, p.ecran).filter((id) => usages(prives.find((e) => e.id === id)?.code).lit.has(n) || liste(spec.complements?.[id]).some((x) => x.col === n)); // sinon un mot courant (« annuler ») vu ailleurs passerait pour l'envoi
      let vu = null; for (const x of siennes.length ? siennes : [m]) if (lisent.length && !vu) vu = await visibleApresRechargement(lisent, x); if (!vu) return [false, `L'envoi du visiteur est enregistré, mais l'équipe ne le voit sur aucun écran.`];
      return [true, `Envoyé depuis « ${pub.titre} », retrouvé par l'équipe dans « ${nomEcran(vu)} »`];
    },
    async lien(p) {
      const n = p.collection, ch = champJeton(def(n)), pub = spec.ecrans.find((e) => e.id === p.page), fin = Date.now() + 30000; let url = null, ou = null; await page.evaluate(() => { window.__copies = []; window.__ouverts = []; });
      const mots = motsDe(n), prendre = async () => { for (const t of (await page.R("marquer", "lien", mots)).slice(0, 3)) { const i = (await page.R("marquer", "lien", mots)).indexOf(t); if (i < 0) continue; await cliquer(page, i); const u = (await page.evaluate(() => [...window.__copies, ...window.__ouverts])).find((x) => x.includes("page=" + p.page) && /jeton=[^&]{6,}/.test(x)); if (u) return u; } return null; };
      for (const id of createurs(n, p.ecran)) { if (url || Date.now() > fin) break; const c = prives.find((e) => e.id === id).code, compl = liste(spec.complements?.[id]).some((x) => x.col === n); if (!compl && !/lienPublic\(|\?page=|clipboard|\b(?:Dossiers|Travaux)\b/.test(c)) continue;
        for (let r = 0; r < 4 && !url && Date.now() < fin; r++) for (const genre of [null, "ouvrir", "menus"]) { await aller(page, id); if (compl || await page.locator("main [role=tab]").filter({ hasText: def(n)?.label ?? n }).count()) await onglet(def(n)?.label ?? n); if (genre) { const o = await page.R("marquer", genre, [plat(crees[n]?.marque ?? "\u0000")]); if (r >= o.length) continue; await cliquer(page, r); } else if (r) continue; url = await prendre(); if (url) { ou = id; break; } } }
      if (!url) return [false, `Aucun bouton ne donne le lien privé vers « ${pub.titre} » : la page existe, mais personne ne peut l'envoyer au bon client.`];
      const j = new URL(url).searchParams.get("jeton"), miennes = S.lignes(n, espace).filter((l) => l.data[ch] === j); if (!miennes.length) return [false, "Le lien copié ne correspond à aucune fiche."];
      const autre = (await S.appeler("public-list", { page: p.page, espace, col: n, jeton: "jeton-inconnu-000" })).body, sans = (await S.appeler("public-list", { page: p.page, espace, col: n })).body, bon = (await S.appeler("public-list", { page: p.page, espace, col: n, jeton: j })).body, drapeau = liste(def(n).champs).some((c) => c.type === "booleen" && /publi|en_ligne|visible/.test(c.nom));
      if (!Array.isArray(bon) || !bon.length) return [false, "Le client ouvre son lien et ne voit rien."]; if (bon.some((x) => !miennes.some((l) => l.id === x.id))) return [false, "Le lien d'un client montre les fiches d'un autre."]; if (liste(autre).length || (!drapeau && liste(sans).length)) return [false, "Un lien faux ou absent montre des fiches privées."];
      for (const col of liste(pub.lecture).filter((x) => x !== n && cheminPrive(spec, pub, x))) if (liste((await S.appeler("public-list", { page: p.page, espace, col, jeton: "jeton-inconnu-000" })).body).length) return [false, `Un lien faux montre « ${def(col)?.label ?? col} » d'un client.`];
      const v = await ouvrirPage({ page: { id: p.page, espace, jeton: j } }, { width: 390, height: 844 }), t = await v.R("texte"); await v.fermer();
      const signe = miennes.flatMap((l) => Object.entries(l.data).filter(([c, x]) => typeof x === "string" && x.length > 5 && !/^_|jeton|date|statut|client|email|note/.test(c)).map(([, x]) => x)); if (signe.length && !signe.some((x) => t.includes(x.slice(0, 40)))) return [false, `Avec son lien, le client n'affiche pas ses propres informations dans « ${pub.titre} ».`];
      return [true, `Lien copié dans « ${nomEcran(ou)} », ouvert comme le client : ${bon.length} fiche(s) à lui, 0 avec un faux lien`];
    },
    async email(p) {
      const k = repere(), fin = Date.now() + 25000, lus = new Set(), envois = () => depuis(k, "mail"), vide = (m) => { const t = String(m.corps.texte ?? "").trim(); return t.replace(/^bonjour[^\n,!:.]*[,!:.]?/i, "").replace(/cordialement[\s\S]*$/i, "").trim().length < 20; };
      for (let r = 0; r < 6 && Date.now() < fin && !envois().length; r++) for (const genre of [null, "ouvrir", "boutons", "menus"]) {
        if (!genre && r) continue; await aller(page, p.ecran); if (genre) { const o = await page.R("marquer", genre); if (r >= o.length) continue; await cliquer(page, r); }
        if (genre === "menus" && await page.evaluate(() => { document.querySelectorAll("[data-r]").forEach((x) => x.removeAttribute("data-r")); const b = [...document.querySelectorAll("[role=menuitem]")].find((x) => /modif|ouvrir|voir|d[ée]tail/i.test(x.innerText)); b?.setAttribute("data-r", 0); return !!b; })) await cliquer(page, 0);
        for (const t of (await page.R("marquer", "email")).slice(0, 3)) { const i = (await page.R("marquer", "email")).indexOf(t); if (i < 0) continue; await cliquer(page, i); lus.add(t); if (!envois().length && await page.evaluate(() => !!window.__R.dialogue())) { for (let z = 0; z < 2 && !envois().length; z++) { await page.R("remplir", "Ceci est le message d'essai du robot Bingoo.", [], false); const l = await page.evaluate(() => { const d = window.__R.dialogue(); if (!d) return 0; document.querySelectorAll("[data-r]").forEach((x) => x.removeAttribute("data-r")); const b = [...d.querySelectorAll("button")].filter((x) => /envoyer|confirmer|relancer/i.test(x.innerText)).pop(); b?.setAttribute("data-r", 0); return b ? 1 : 0; }); if (l) await cliquer(page, 0); } } if (envois().length) break; }
        if (envois().length) break;
      }
      const m = envois(); if (!m.length) return [null, "Aucun envoi d'e-mail déclenché : contenu non vérifié."];
      const v = m.find(vide); if (v) return [false, `« ${[...lus].pop()} » envoie un e-mail vide à ${v.corps.a || "personne"} : « ${String(v.corps.texte ?? "").replace(/\s+/g, " ").trim().slice(0, 60)} ». L'utilisateur doit pouvoir écrire son message avant.`];
      return [true, `E-mail préparé avec un vrai contenu (${String(m[0].corps.texte).length} caractères), envoi simulé`];
    },
    // Compte neuf, vrai serveur, sans navigateur : le comportement promis est joué puis relu
    engagement: (p) => jouerEngagement(p.id.slice(11), { S, spec }),
    async isolation() {
      const b = (await S.appeler("signup", { email: "autre@essai-bingoo.fr", password: "Robot-Essai-9", nom: "Autre Client" })).body.token; let n = 0;
      for (const c of cols) {
        if (c.partage) continue; const a = S.lignes(c.nom, espace), ids = new Set(a.map((l) => l.id)); if (!a.length) continue;
        const l = (await S.appeler("list", { col: c.nom }, b)).body; if (!Array.isArray(l) || l.some((x) => ids.has(x.id))) return [false, `Un autre client voit « ${c.label ?? c.nom} ».`];
        const x = a[0], avant = JSON.stringify(x.data); if ((await S.appeler("get", { col: c.nom, id: x.id }, b)).status === 200) return [false, `Un autre client ouvre une fiche de « ${c.label ?? c.nom} ».`];
        await S.appeler("update", { col: c.nom, id: x.id, data: { notes: "PIRATE" } }, b); await S.appeler("remove", { col: c.nom, id: x.id }, b); const y = S.lignes(c.nom, espace).find((l) => l.id === x.id); if (!y || JSON.stringify(y.data) !== avant) return [false, `Un autre client modifie ou supprime « ${c.label ?? c.nom} ».`]; n++;
      }
      return [n > 0, n ? `${n} type(s) de données : lecture, modification et suppression refusées à un deuxième client` : "Aucune donnée à protéger : essai impossible"];
    },
    async permissions() {
      const c = cols.find((x) => !x.partage && S.lignes(x.nom, espace).length); if (!c) return [false, "Aucune donnée pour vérifier les droits."]; const id = S.lignes(c.nom, espace)[0].id;
      if ((await S.appeler("list", { col: c.nom })).status !== 401) return [false, "Un visiteur sans compte lit les données."];
      const code = (await S.appeler("inviter", { role: "lecture" }, token)).body.code, L = (await S.appeler("signup", { email: "lecture@essai-bingoo.fr", password: "Robot-Essai-9", nom: "Lecture", invite: code })).body.token;
      if ((await S.appeler("list", { col: c.nom }, L)).body?.length !== S.lignes(c.nom, espace).length) return [false, "Un membre invité ne retrouve pas les données de son équipe."];
      for (const [a, b] of [["add", { col: c.nom, data: { nom: "x" } }], ["update", { col: c.nom, id, data: { nom: "x" } }], ["remove", { col: c.nom, id }]]) if ((await S.appeler(a, b, L)).status !== 403) return [false, "Un membre en lecture seule peut modifier les données."];
      if ((await S.appeler("inviter", { role: "admin" }, L)).status !== 403) return [false, "Un membre en lecture seule peut inviter."];
      for (const pub of liste(spec.ecrans).filter((e) => e.public)) for (const x of cols.filter((x) => !liste(pub.lecture).includes(x.nom))) if ((await S.appeler("public-list", { page: pub.id, espace, col: x.nom })).status === 200) return [false, `La page publique « ${pub.titre} » donne accès à « ${x.label ?? x.nom} ».`];
      // Aucune page ouverte à tous ne montre le nom ou les coordonnées d'une personne du fichier, quel que soit le champ qui les porte
      const equipe = new Set(cols.filter((x) => !fichierDePersonnes(x)).flatMap((x) => S.lignes(x.nom, espace).map((l) => l.data.nom))); // un praticien présenté au public n'est pas un client
      const gens = cols.filter(fichierDePersonnes).flatMap((x) => S.lignes(x.nom, espace).map((l) => l.data)).flatMap((d) => [[d.prenom, d.nom].filter(Boolean).join(" "), d.email, d.telephone]).filter((v) => String(v ?? "").length >= 7 && !equipe.has(v));
      for (const pub of liste(spec.ecrans).filter((e) => e.public)) for (const n of liste(pub.lecture)) { const x = await S.appeler("public-list", { page: pub.id, espace, col: n }), t = JSON.stringify(x.body ?? ""), fuite = gens.find((v) => t.includes(String(v))); if (fuite) return [false, `La page publique « ${pub.titre} » montre à tous des personnes de votre fichier (« ${n} »).`]; }
      return [true, "Lecture seule respectée, visiteur sans compte refusé, pages publiques limitées à leurs données"];
    },
    // Revenir le lendemain : déconnexion, mot de passe, et tout est là
    async reconnexion() {
      const avant = S.lignes(null, espace).length; await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /d[ée]connect/i.test(x.innerText + (x.title ?? "") + (x.getAttribute("aria-label") ?? ""))); b?.click(); }); await attendre(400);
      if (!depuis(0, "logout").length) return [false, "Aucun bouton de déconnexion ne fonctionne."];
      if ((await S.appeler("list", { col: cols[0]?.nom }, token)).status !== 401) return [false, "Après la déconnexion, l'ancienne session reste valable."];
      const p = await ouvrirPage({}); try {
        await p.locator("button:visible, a:visible").filter({ hasText: /se connecter|connexion/i }).first().click(); await attendre(300);
        await p.locator("input[type=email]").fill(moi.user.email); await p.locator("input[type=password]").fill("Robot-Essai-9"); await p.locator("button[type=submit]").click(); await attendre(900);
        const neuf = depuis(0, "login").at(-1)?.body?.token; if (!neuf) return [false, "La reconnexion avec le bon mot de passe échoue."];
        token = neuf; await page.recharger({ token }); if (S.lignes(null, espace).length !== avant) return [false, "Des données ont disparu entre deux connexions."];
        const c = cols.find((x) => crees[x.nom]); if (c && !(await S.appeler("list", { col: c.nom }, token)).body?.some?.((x) => x.id === crees[c.nom].id)) return [false, `« ${c.label ?? c.nom} » créé avant la déconnexion n'est plus là.`];
        return [true, `Déconnecté, reconnecté par mot de passe, ${avant} données retrouvées ; l'ancienne session est refusée`];
      } finally { await p.fermer(); }
    },
    // Abonnement de bout en bout, avec le code de paiement de production : Stripe imité en mémoire (« simulé » dans la note), ou le vrai Stripe en mode test avec STRIPE_TEST_KEY
    async paiement() {
      const K = S.stripe(), mail = `payeur${Math.random().toString(36).slice(2, 7)}@essai-bingoo.fr`, compte = async (email) => { const r = (await S.appeler("signup", { email, password: "Robot-Essai-9", nom: "Payeur Essai" })).body; S.base.tables.saas_app_users.find((u) => u.email === email).at = new Date(Date.now() - 20 * 864e5).toISOString(); return r.token; };
      const c = cols.find((x) => !x.partage), ecrire = async (t) => (await S.appeler("add", { col: c.nom, data: Object.fromEntries(liste(c.champs).filter((f) => f.type === "texte").slice(0, 1).map((f) => [f.nom, "Essai abonnement"])) }, t)).status, relire = (t) => S.appeler("me", { verifier: true }, t);
      let p = null; try {
        const t = await compte(mail), autre = await compte("autre-" + mail); if ((await ecrire(t)) !== 402) return [false, "Essai terminé, sans abonnement : l'accès reste ouvert."];
        p = await ouvrirPage({ token: t, paiement: S.app.paiement }); if (!/essai est termin/i.test(await p.locator("body").innerText())) return [false, "À la fin de l'essai, aucune page ne propose de s'abonner."];
        const i = Math.max(0, liste(spec.formules).findLastIndex((f) => Number(f.prix) > 0)), f = spec.formules[i], b = p.locator("button").filter({ hasText: /choisir|abonner|passer|souscrire/i }); if ((await b.count()) < spec.formules.length) return [false, "Une formule n'a pas de bouton pour la choisir."];
        await b.nth(i).click(); await p.waitForURL(/checkout\.stripe\./, { timeout: K.reel ? 15000 : 5000 }).catch(() => {}); const s = K.sessions.at(-1); if (!s) return [false, "Choisir une formule n'ouvre pas le paiement."];
        if (Number(s.params["line_items[0][price_data][unit_amount]"]) !== Math.round(f.prix * 100) || s.params["line_items[0][price_data][currency]"] !== "eur") return [false, `Le montant demandé n'est pas celui affiché (${f.prix} €).`];
        if (K.reel) { const x = await K.session(s); if (x.amount_total !== Math.round(f.prix * 100) && x.amount_subtotal !== Math.round(f.prix * 100)) return [false, `Stripe affiche ${x.amount_total / 100} €, pas ${f.prix} €.`]; }
        await relire(t); if ((await ecrire(t)) !== 402) return [false, "Le paiement abandonné ouvre quand même l'accès."];
        if (K.reel) { await K.refuser(s); await relire(t); if ((await ecrire(t)) !== 402) return [false, "Une carte refusée ouvre quand même l'accès."]; }
        const a = await K.payer(s); await p.recharger({ token: t, paiement: S.app.paiement, retourPaiement: true }); await attendre(500);
        const e = (await relire(t)).body; if (!e.acces || e.abonnement?.formule !== f.nom || (await ecrire(t)) !== 200) return [false, "Le paiement est passé, mais l'accès ne s'ouvre pas."]; if (!e.abonnement.fin_periode) return [false, "La date du prochain paiement manque sur la page d'abonnement."];
        if (/essai est termin/i.test(await p.locator("body").innerText())) return [false, "Le paiement est passé, mais l'écran le réclame encore."];
        if ((await ecrire(autre)) !== 402) return [false, "Le paiement d'un client ouvre l'accès à un autre."];
        await K.resilier(a); await relire(t); if ((await ecrire(t)) !== 402) return [false, "Après résiliation, l'accès reste ouvert."];
        const moiP = S.base.tables.saas_app_users.find((u) => u.email === mail); if (!S.lignes(c.nom, moiP.id).length) return [false, "La résiliation efface les données du client."];
        return [true, `« ${f.nom} » à ${f.prix} € par mois : essai fini, paiement abandonné puis réussi, accès rouvert, résiliation, données gardées (${K.reel ? "vrai Stripe en mode test, carte refusée comprise" : "Stripe imité, à prouver en réel"})`, null, K.reel];
      } finally { await p?.fermer(); await K.debrancher(); }
    },
    ordinateur: () => regarder("ordinateur", { width: 1366, height: 900 }),
    telephone: () => regarder("telephone", { width: 390, height: 844 }),
  };
  /** Page de vente, pages publiques et chaque écran à une taille : débordement, texte écrasé, contrastes et noms accessibles (axe-core), capture. Kelvo passait 25 parcours sur 25 avec un bandeau écrasé qui remplissait le téléphone. */
  async function regarder(vue, taille) {
    const defauts = [], voirIci = async (q, id, titre) => {
      await attendre(500); await filmer(q); const d = await q.evaluate(() => {
        const W = innerWidth, vu = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden"; }, l = document.documentElement.scrollWidth;
        const e = [...document.querySelectorAll("p,span,h1,h2,h3,li,td")].find((x) => { if (!vu(x) || x.childElementCount || x.textContent.trim().length < 25 || x.closest("[inert]")) return false; const r = x.getBoundingClientRect(); return r.width < 70 && r.height > 160; });
        return { debord: l > W + 4 ? l : 0, ecrase: e ? e.textContent.replace(/\s+/g, " ").trim().slice(0, 40) : null, brut: /(?<![=/\w-])[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-|\[object Object\]|\bundefined\b|\bNaN\b|Invalid Date/.exec(document.body.innerText)?.[0] ?? null }; });
      if (!(await q.evaluate(() => !!window.axe))) await q.evaluate(AXE);
      const a = await q.evaluate(async () => (await axe.run({ exclude: [["[inert]"]] }, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, ex: v.nodes[0].html.replace(/\s+/g, " ").slice(0, 140) })));
      const noms = a.filter((x) => /name|label|alt/.test(x.id)), autres = a.filter((x) => !noms.includes(x) && x.id !== "color-contrast");
      mesures.vues.push({ ecran: id, vue, ...d, contraste: a.find((x) => x.id === "color-contrast")?.n ?? 0, sansNom: noms.reduce((t, x) => t + x.n, 0), detail: a });
      if (d.debord) defauts.push([titre, `la page s'élargit à ${d.debord} px au lieu de ${taille.width}`]); if (d.ecrase) defauts.push([titre, `texte écrasé en colonne : « ${d.ecrase} »`]);
      if (d.brut) defauts.push([titre, `une valeur technique affichée telle quelle (« ${d.brut} »)`]);
      if (noms.length) defauts.push([titre, `un élément sans nom (${noms[0].id}), illisible par un lecteur d'écran`]);
      await captures?.(`${vue}-${id}`, await q.screenshot({ type: "jpeg", quality: 80 })); };
    const v = await ouvrirPage({}, taille); await voirIci(v, "_vente", "Page de vente"); await captures?.(`${vue}-_vente-entiere`, await v.screenshot({ type: "jpeg", quality: 70, fullPage: true })); await v.fermer();
    for (const e of liste(spec.ecrans).filter((x) => x.public && x.code)) { const col = liste(e.lecture).map(def).find((c) => c && champJeton(c)), jeton = col && S.lignes(col.nom, espace).find((l) => l.data[champJeton(col)])?.data[champJeton(col)]; const q = await ouvrirPage({ page: { id: e.id, espace, ...(jeton ? { jeton } : {}) } }, taille); await voirIci(q, e.id, e.titre); await q.fermer(); }
    // Les écrans connectés se jugent sur les données d'exemple d'origine, pas sur celles que le robot vient d'ajouter
    S.base.tables.saas_app_rows = JSON.parse(depart); await page.setViewportSize(taille);
    try { await page.recharger({ token }); for (const e of prives) { await aller(page, e.id); await voirIci(page, e.id, e.titre); } } finally { await page.setViewportSize({ width: 1366, height: 900 }); }
    const lieu = vue === "telephone" ? "Au téléphone" : "Sur ordinateur", nb = mesures.vues.filter((x) => x.vue === vue).length;
    if (!defauts.length) return [true, `${nb} écrans ouverts à ${taille.width} px : rien ne dépasse, rien n'est écrasé, chaque bouton et champ a un nom`];
    const par = new Map(); for (const [t, x] of defauts) par.set(x, [...(par.get(x) ?? []), t]);
    return [false, lieu + ", " + [...par].slice(0, 5).map(([x, t]) => `${x} (${t.length > 2 ? t.length + " écrans" : t.join(", ")})`).join(" ; ")];
  }
  const depart = JSON.stringify(S.base.tables.saas_app_rows ?? []);
  // Raté : vraie panne, ou geste que le robot n'a pas su faire ? Le même enregistrement est demandé directement au serveur.
  const nature = async (p, erreur, j0, e0) => {
    const n = p.collection, u = (e) => usages(e.code), pub = spec.ecrans.find((e) => e.id === p.page), journal = S.journal.slice(j0);
    const dansLeCode = p.type === "recevoir" ? !!pub && u(pub).cree.has(n) : p.type === "lien" ? prives.some((e) => /lienPublic\(/.test(e.code) && u(e).lit.has(n)) : prives.some((e) => p.type === "creer" ? u(e).cree.has(n) : u(e).modifie.has(n));
    let serveurAccepte = false; const l = S.lignes(n, espace)[0];
    if (l) { const x = p.type === "creer" ? await S.appeler("add", { col: n, data: l.data }, token) : p.type === "recevoir" ? await S.appeler("public-add", { page: p.page, espace, col: n, data: l.data }) : await S.appeler("update", { col: n, id: l.id, data: l.data }, token); serveurAccepte = x.status === 200; }
    return natureEchec({ type: p.type, erreur, dansLeCode, serveurAccepte, refus: muet || journal.some((x) => x.status >= 400), erreurPage: erreursJs.length > e0 });
  };
  const ordre = ["engagement", "regler", "changer", "creer", "recevoir", "lien", "email", "isolation", "permissions", "paiement", "reconnexion", "ordinateur", "telephone"];
  for (const type of ordre) for (const p of C.filter((x) => x.type === type)) {
    const t = Date.now(), e0 = erreursJs.length, j0 = repere(); muet = false; direct?.etape(p.titre); let r; await page.recharger({ token }).catch(() => {}); try { r = await jouer[type](p); } catch (e) { r = [false, "Parcours interrompu : " + String(e?.message ?? e).split("\n")[0].slice(0, 140)]; await page.recharger({ token }).catch(() => {}); }
    if (r[0] && erreursJs.length > e0) r = [false, "Une erreur survient pendant ce parcours : " + erreursJs[e0]];
    // null : le robot n'a pas pu conclure. Sur un parcours essentiel, un doute bloque ; l'e-mail non déclenché est signalé sans bloquer.
    if (r[0] === null) { if (p.type === "email") p.essentiel = false; noter(p, null, r[1], null, Date.now() - t); } else noter(p, r[0], r[0] ? null : r[1], r[0] ? r[1] : null, Date.now() - t, !!r[3], r[0] ? null : await nature(p, r[1], j0, e0));
    if (r[2]) res.push({ id: r[2], ok: false, nature: res.at(-1).nature });
  }
  for (const p of C.filter((x) => x.type === "metier")) { const rates = p.suite.filter((id) => res.find((r) => r.id === id)?.ok !== true); noter(p, !rates.length, rates.length ? "Étape(s) en échec : " + rates.map((id) => C.find((x) => x.id === id)?.titre ?? id).join(", ") : null, rates.length ? null : `${p.suite.length} étape(s) enchaînées avec succès`, 0, false, rates.length ? (rates.every((id) => res.find((r) => r.id === id)?.nature === "limite") ? "limite" : "defaillance") : null); }
  await page.fermer();
  mesures.erreursJs = [...new Set(erreursJs)];
  return { contrat: C, resultats: res, verdict: verdict(C, res, version), mesures, note: noteLivraison({ spec, contrat: C, resultats: res, mesures, revue }), ms: Date.now() - t0, erreursJs: [...new Set(erreursJs)], ia: (globalThis.__DEHORS ?? []).filter((x) => /core/.test(x)).length };
}
