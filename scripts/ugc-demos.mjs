// Ce qu'une vidéo UGC peut montrer : le vrai logiciel, sur téléphone, avec ses données d'exemple. Le robot touche chaque bouton et note ce qui change à l'écran.
// Le script choisit dans cette liste (vérif du SaaS → verif.demos), le montage refait le même geste : la voix et l'image ne peuvent pas se contredire (Suie, 25 déc. 2026).
import { serveurMemoire } from "./qualite/serveur-memoire.mjs";
const ORIGINE = "https://saas.test/", API = "https://serveur.test/api", attendre = (ms) => new Promise((r) => setTimeout(r, ms));
export const VUE = { width: 390, height: 508 };
const plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const NON = /supprim|effac|deconnex|quitter|annuler|fermer|retour|recommencer|vider|imprim|telecharg|export|pdf|csv|stripe|abonn|import|lien|copier|menu|reglage|parametre|^plus tard$|^masquer$|^(tout|toutes|tous)\b|^avant$|^apres$|^aujourd|^semaine|^mois$|^jour$|precedent|suivant|^[←→✕×⋯….\d\s]*$/;
const VALIDER = /^(envoyer|confirmer|accepter|oui)/, RATE = /undefined|NaN|\[object|erreur|impossible|il manque|remplissez|choisissez|^rien |rien ici|aucun r[ée]sultat/i;

// Dans la page : ce qu'on voit et ce qu'on peut toucher
function outils() {
  const vu = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 24 && r.height > 14 && s.visibility !== "hidden" && s.display !== "none" && s.opacity !== "0"; };
  const zone = () => [...document.querySelectorAll("[role=dialog],[aria-modal=true]")].filter(vu).pop() ?? document.querySelector("main") ?? document.getElementById("root");
  const nom = (b) => String(b.innerText || b.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
  // Le bandeau « données d'exemple » et la note de simulation n'existent pas dans un vrai compte
  const cacher = () => document.querySelectorAll("div,p,aside,section").forEach((x) => { const t = x.innerText ?? ""; if (t.length < 190 && /^(Vous voyez des donn[ée]es d.exemple|D[ée]mo\s?:)/i.test(t.trim())) x.style.setProperty("display", "none", "important"); });
  window.__D = { zone, cacher, dialogue: () => !!([...document.querySelectorAll("[role=dialog],[aria-modal=true]")].find(vu)),
    boutons: () => { document.querySelectorAll("[data-d]").forEach((x) => x.removeAttribute("data-d")); return [...zone().querySelectorAll("button,[role=button],[role=tab]")].filter((b) => vu(b) && !b.disabled && nom(b)).map((b, i) => { b.setAttribute("data-d", i); const c = b.closest("li,tr,article,[class*=carte],[class*=ligne]"); return { i, nom: nom(b).slice(0, 60), onglet: b.getAttribute("role") === "tab" || b.hasAttribute("aria-pressed"), actif: b.getAttribute("aria-selected") === "true" || b.getAttribute("aria-pressed") === "true", pres: String((c ?? b.parentElement)?.innerText ?? "").replace(/\s+/g, " ").slice(0, 120) }; }); },
    lignes: () => { window.__D.cacher(); return String((document.querySelector("main") ?? document.body).innerText).split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => x.length > 1).concat([...document.querySelectorAll("[role=dialog],[role=status],[role=alert],[class*=toast]")].filter(vu).flatMap((x) => x.innerText.split("\n").map((y) => y.replace(/\s+/g, " ").trim()).filter(Boolean))); },
    vides: () => [...zone().querySelectorAll("input,select,textarea")].some((x) => vu(x) && x.required && !x.value) };
}

/** Le vrai logiciel ouvert sur téléphone, en mémoire (aucun e-mail, aucune donnée réelle). `page.voir(id)` ouvre un écran avec les données d'exemple d'origine. */
export async function ouvrirSaas({ spec, navigateur, appHtml, servir = null, vue = VUE, densite = 3 }) {
  spec = { ...spec, demo: JSON.parse(JSON.stringify(spec.demo ?? {}).replace(/@(exemple|example)\.(fr|com|org|net)/g, "@essai-bingoo.fr")) };
  const S = await serveurMemoire(spec), token = (await S.appeler("demo", {})).body?.token, moi = (await S.appeler("me", {}, token)).body, depart = JSON.stringify(S.base.tables.saas_app_rows ?? []), prives = (spec.ecrans ?? []).filter((e) => !e.public && e.code);
  if (!token) throw new Error("le SaaS ne s'ouvre pas avec ses données d'exemple");
  const ctx = await navigateur.newContext({ viewport: vue, deviceScaleFactor: densite, isMobile: true, hasTouch: true, locale: "fr-FR", timezoneId: "Europe/Paris" }), p = await ctx.newPage(); p.setDefaultTimeout(4000); await p.addInitScript(outils); let etat = { token }; const clefs = {};
  await ctx.route("**/*", async (r) => {
    const u = r.request().url();
    if (u.startsWith(ORIGINE)) return r.fulfill({ contentType: "text/html; charset=utf-8", body: appHtml({ spec, slug: S.app.slug, api: API, ...etat }) });
    if (u.startsWith(API)) { const h = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }; if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: h }); const x = await S.appeler(u.split("/").pop(), JSON.parse(r.request().postData() || "{}"), r.request().headers()["x-app-token"] ?? null); return r.fulfill({ status: x.status, headers: { ...h, "content-type": "application/json" }, body: JSON.stringify(x.body) }); }
    if (servir && (await servir(r, u))) return;
    return /^https:\/\/(esm\.sh|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) ? r.continue() : r.abort();
  });
  const charger = async () => { await p.goto(ORIGINE, { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => { const z = document.querySelector("main") ?? document.querySelector("#root"); return window.__D && z && z.innerText.trim().length > 40 && !/^Chargement/.test(z.innerText.trim()); }, null, { timeout: 15000 }); await p.evaluate(() => document.fonts.ready); await attendre(450); await p.evaluate(() => window.__D.cacher()); };
  p.voir = async (id) => {
    S.base.tables.saas_app_rows = JSON.parse(depart); const e = (spec.ecrans ?? []).find((x) => x.id === id); if (!e) throw new Error(`écran « ${id} » introuvable`);
    if (e.public) {
      // La page que le client ouvre par son lien : une fiche d'exemple qui attend sa réponse, sinon la première qui a un lien
      const lus = e.lecture ?? [], L = (S.base.tables.saas_app_rows ?? []).filter((l) => l.data?.jeton && (!lus.length || lus.includes(l.col))); if (!L.length) throw new Error("aucune fiche d'exemple avec un lien");
      for (const l of clefs[id] ? [clefs[id]] : [...L.slice(0, 12), L[0]]) { etat = { token: null, page: { id, espace: moi.espace, jeton: l.data.jeton } }; await charger(); clefs[id] = l; if (await p.evaluate(() => window.__D.boutons().some((b) => /^accepter/i.test(b.nom)))) break; }
      return;
    }
    etat = { token }; await charger(); const i = prives.findIndex((x) => x.id === id);
    const n = (spec.cadre ? ["bandeau", "console", "couverture"].includes(spec.cadre) : ["haut", "onglets"].includes(spec.disposition)) ? "header nav button" : "aside nav button";
    await p.locator(n).nth(Math.max(0, i)).evaluate((b) => b.click()).catch(() => null); await attendre(500); await p.evaluate(() => window.__D.cacher());
  };
  p.fermer = () => ctx.close(); return p;
}
const apparus = (a, b) => { const reste = [...a]; return b.filter((x) => { const i = reste.indexOf(x); if (i >= 0) reste.splice(i, 1); return i < 0; }); };
/** Toucher un bouton, puis confirmer si une fenêtre s'ouvre déjà remplie. `avantToucher(etape, locator)` et `apres(etape)` servent au montage. */
export async function toucher(p, i, { avantToucher = null, apres = null } = {}) {
  const gestes = []; let ici = p.locator(`[data-d="${i}"]`).first();
  for (let k = 0; k < 2; k++) {
    gestes.push(await ici.innerText().then((t) => t.replace(/\s+/g, " ").trim()).catch(() => "")); await avantToucher?.(k, ici);
    await ici.click({ timeout: 2000 }).catch(() => ici.evaluate((b) => b.click())); await attendre(650); await apres?.(k);
    if (k || !(await p.evaluate(() => window.__D.dialogue() && !window.__D.vides()))) break;
    const b = (await p.evaluate(() => window.__D.boutons())).filter((x) => VALIDER.test(plat(x.nom))).pop(); if (!b) break; ici = p.locator(`[data-d="${b.i}"]`).first();
  }
  return gestes;
}
/** Toutes les démonstrations possibles d'un SaaS : [{ n, ecran, titre, geste, confirme, sur, avant, apres }]. */
export async function releverDemos(o) {
  const p = await ouvrirSaas({ ...o, densite: 1 }), out = [], ecrans = (o.spec.ecrans ?? []).filter((e) => e.code && (!e.public || /EspacePrive/.test(e.code)));
  try {
    for (const e of ecrans) {
      try { await p.voir(e.id); } catch { continue; }
      const vus = new Set(), effets = new Set(), B = (await p.evaluate(() => window.__D.boutons())).filter((b) => { const n = plat(b.nom); if (b.actif || n.length < 3 || n.length > 42 || NON.test(n) || vus.has(n)) return false; vus.add(n); return true; }).slice(0, 9);
      for (const b of B) {
        try {
          await p.voir(e.id); const L = await p.evaluate(() => window.__D.boutons()), x = L.find((y) => y.nom === b.nom && y.pres === b.pres) ?? L.find((y) => y.nom === b.nom); if (!x) continue;
          const a = await p.evaluate(() => window.__D.lignes()), gestes = await toucher(p, x.i), z = await p.evaluate(() => window.__D.lignes()), plus = apparus(a, z), moins = apparus(z, a); if (!plus.length || plus.some((t) => RATE.test(t))) continue;
          const eff = plus.slice(0, 3).join("|"); if (effets.has(eff)) continue; effets.add(eff);
          out.push({ n: out.length + 1, ecran: e.id, titre: e.titre, geste: b.nom, ...(gestes[1] ? { confirme: gestes[1] } : {}), ...(b.onglet ? { onglet: true } : {}), ...(e.public ? { client: true } : {}), sur: b.pres === b.nom ? "" : b.pres, avant: moins.slice(0, 5).join(" · ").slice(0, 200), apres: plus.slice(0, 7).join(" · ").slice(0, 280) });
        } catch { /* un bouton qui résiste n'est pas une démonstration */ }
      }
    }
  } finally { await p.fermer(); }
  return out;
}
/** Rejoue une démonstration et la photographie : avant le geste, après, où le doigt se pose, ce qui a changé. */
export async function capturerDemo(p, demo) {
  await p.voir(demo.ecran); const L = await p.evaluate(() => window.__D.boutons()), x = L.find((y) => y.nom === demo.geste && y.pres === demo.sur) ?? L.find((y) => y.nom === demo.geste); if (!x) throw new Error(`bouton « ${demo.geste} » introuvable`);
  const photo = async () => "data:image/jpeg;base64," + (await p.screenshot({ type: "jpeg", quality: 94 })).toString("base64"), rect = async (l) => { const r = await l.boundingBox().catch(() => null); return r && { x: r.x, y: r.y, w: r.width, h: r.height }; }, s = { haut: null }, lus = await p.evaluate(() => window.__D.lignes());
  await toucher(p, x.i, {
    avantToucher: async (k, l) => { if (!k) { s.haut = await photo(); await l.evaluate((b) => b.scrollIntoView({ block: "center" })); await attendre(300); s.avant = await photo(); if (s.haut === s.avant) s.haut = null; s.cible = await rect(l); } else { s.milieu = await photo(); s.cible2 = await rect(l); } },
  });
  await p.evaluate(() => window.__D.cacher()); const neuf = apparus(lus, await p.evaluate(() => window.__D.lignes()));
  // La caméra va sur la première nouveauté visible ; si rien n'a changé dans le cadre, la page défile jusqu'à elle
  s.change = await p.evaluate(async (N) => { const vus = []; for (const e of document.querySelectorAll("main *,[role=dialog] *,[role=status],[role=status] *,#root *")) { if (e.childElementCount > 3) continue; const t = String(e.innerText ?? "").replace(/\s+/g, " ").trim(); if (N.includes(t)) { const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4) vus.push({ e, r }); } } const H = innerHeight - 60, bon = (r) => r.top > 8 && r.bottom < H; let v = vus.find((x) => bon(x.r)); if (!v && vus[0]) { vus[0].e.scrollIntoView({ block: "center" }); await new Promise((r) => setTimeout(r, 300)); v = { r: vus[0].e.getBoundingClientRect() }; } return v ? { x: v.r.x, y: v.r.y, w: v.r.width, h: v.r.height } : null; }, neuf);
  s.apres = await photo(); if (s.avant === s.apres) throw new Error(`« ${demo.geste} » ne change rien à l'écran`); s.neuf = neuf.slice(0, 6); return s;
}
if (process.argv[1]?.endsWith("ugc-demos.mjs")) { const { readFileSync } = await import("node:fs"), { chargerCoque, horsLigne, navigateurLocal } = await import("./qualite/rejouer.mjs"), nav = await navigateurLocal(), t = Date.now(), D = await releverDemos({ spec: JSON.parse(readFileSync(process.argv[2])), navigateur: nav, appHtml: await chargerCoque(), servir: horsLigne }); for (const d of D) console.log(`${d.n}. [${d.titre}${d.client ? ", côté client" : ""}] « ${d.geste} »${d.confirme ? ` puis « ${d.confirme} »` : ""} sur ${d.sur}\n   − ${d.avant}\n   + ${d.apres}`); console.log(D.length, "démonstrations en", Math.round((Date.now() - t) / 1000), "s"); await nav.close(); process.exit(0); }
