// Robot « audit-sites » : ouvre les sites demandés dans Mingoo (« Audit visuel de … ») dans un vrai navigateur,
// sur ordinateur (1366 px) puis sur téléphone (iPhone, 390 px), mesure, photographie et range le résultat.
// Règles : aucune adresse interne, aucun formulaire envoyé, aucun clic sur un bouton, aucune vérification anti-robot contournée,
// seuls des liens internes sont relus (simple lecture). Le contenu des pages n'est jamais exécuté côté Bingoo! ni journalisé.
import { chromium, devices } from "playwright";
import { mesuresParcours } from "./mesures-parcours.mjs";
import dns from "node:dns/promises";
import net from "node:net";

const TOK = process.env.SUPABASE_ACCESS_TOKEN, REF = "fbsjbnnmzazylmquzryo", BASE = `https://${REF}.supabase.co`;
const MAX = Number(process.env.MAX || 6);
async function q(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: sql }) });
  if (!r.ok) throw new Error(`SQL ${r.status}`);
  return r.json();
}
const lit = (v) => v == null ? "null" : "'" + String(v).replace(/'/g, "''") + "'";

// Adresses privées ou locales : jamais visitées (même après une redirection)
const prive = (ip) => net.isIP(ip) && (/^(10\.|127\.|0\.|169\.254\.|192\.168\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) || /^(::1|::|f[cd]|fe80:)/i.test(ip));
const cacheDns = new Map();
// Essai local du robot (jamais en production) : AUDIT_ESSAI=http://localhost:… audite une page de test et affiche le résultat
const ESSAI = process.env.AUDIT_ESSAI || "";
const LECTURES_BINGOO = [`${BASE}/rest/v1/rpc/saas_app_public`];
async function autorise(u) {
  let url; try { url = new URL(u); } catch { return false; }
  if (ESSAI && url.origin === new URL(ESSAI).origin) return true;
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) return false;
  const h = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(h)) return !prive(h);
  if (h === "localhost" || !h.includes(".")) return false;
  if (!cacheDns.has(h)) cacheDns.set(h, dns.lookup(h, { all: true }).then((l) => l.every((x) => !prive(x.address))).catch(() => false));
  return cacheDns.get(h);
}

// Clé de service lue à l'exécution (jamais affichée) pour déposer les captures dans le seau privé
let SERVICE = null;
async function cleService() {
  if (SERVICE) return SERVICE;
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${TOK}` } });
  const k = (await r.json()).find?.((x) => x.name === "service_role")?.api_key;
  if (!k) throw new Error("clé de service introuvable");
  return (SERVICE = k);
}
async function deposer(path, octets) {
  if (ESSAI) return "essai/" + path.split("/").pop();
  const r = await fetch(`${BASE}/storage/v1/object/mingoo-audits/${path}`, { method: "POST", headers: { Authorization: `Bearer ${await cleService()}`, "content-type": "image/jpeg", "x-upsert": "true" }, body: octets });
  if (!r.ok) throw new Error(`dépôt ${r.status}`);
  return path;
}

// Mesures prises dans la page (aucune action, simple lecture du DOM et des compteurs du navigateur)
const LIRE = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0; };
  const meta = (n) => document.querySelector(`meta[name="${n}" i]`)?.getAttribute("content")?.trim() || "";
  const liens = [...document.querySelectorAll("a[href]")];
  const href = (a) => a.getAttribute("href") || "";
  const ACTION = /appel|contact|réserv|reserv|devis|command|rendez|rdv|book|order|call|whatsapp|écrire|ecrire/i;
  const hauteur = innerHeight;
  const cta = [...liens, ...document.querySelectorAll("button")].some((e) => vis(e) && e.getBoundingClientRect().top < hauteur && (ACTION.test(e.textContent || "") || /^(tel:|mailto:)/i.test(href(e)) || /wa\.me|whatsapp/i.test(href(e))));
  const textes = [...document.querySelectorAll("p, li, span, a, td, label, small")].filter((e) => vis(e) && (e.textContent || "").trim().length > 3 && e.children.length === 0);
  const petits = textes.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).length;
  const cibles = [...liens, ...document.querySelectorAll("button")].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return (r.height < 32 || r.width < 32) && (e.textContent || "").trim().length > 0; }).length;
  const imgs = [...document.images].filter(vis);
  const lcp = (performance.getEntriesByType("largest-contentful-paint").at(-1)?.startTime) || (performance.getEntriesByName("first-contentful-paint")[0]?.startTime) || 0;
  const nav = performance.getEntriesByType("navigation")[0];
  const res = performance.getEntriesByType("resource");
  const poids = (nav?.transferSize || 0) + res.reduce((n, r) => n + (r.transferSize || 0), 0);
  const lourdes = res.filter((r) => r.initiatorType === "img" && r.transferSize > 400000).sort((a, b) => b.transferSize - a.transferSize).slice(0, 3).map((r) => ({ nom: r.name.split("/").pop().slice(0, 80), ko: Math.round(r.transferSize / 1024) }));
  const pied = (document.querySelector("footer")?.textContent || document.body?.innerText?.slice(-3000) || "");
  const an = (pied.match(/(?:©|copyright)\s*(?:\d{4}\s*[-–]\s*)?(20\d\d)/i) || [])[1];
  return {
    titre: document.title.trim().slice(0, 160), description: meta("description").slice(0, 300), h1: document.querySelectorAll("h1").length, lang: document.documentElement.lang || "",
    viewport: !!meta("viewport"), largeur_contenu: document.documentElement.scrollWidth, largeur_ecran: document.documentElement.clientWidth,
    cta_visible: cta, petits_textes_pct: textes.length ? Math.round(petits / textes.length * 100) : 0, petites_cibles: cibles,
    images_sans_alt: imgs.filter((i) => !i.hasAttribute("alt")).length, images_lourdes: lourdes,
    contacts: { tel: liens.some((a) => /^tel:/i.test(href(a))), mail: liens.some((a) => /^mailto:/i.test(href(a))), formulaire: !!document.querySelector("form input, form textarea"), whatsapp: liens.some((a) => /wa\.me|whatsapp/i.test(href(a))) },
    annee_copyright: an ? Number(an) : null, lcp_ms: Math.round(lcp), load_ms: Math.round(nav ? nav.loadEventEnd - nav.startTime : 0), poids_ko: Math.round(poids / 1024), requetes: res.length + 1,
    internes: [...new Set(liens.map((a) => { try { const u = new URL(href(a), location.href); return u.origin === location.origin && !/\.(pdf|jpe?g|png|zip|docx?)$/i.test(u.pathname) ? u.origin + u.pathname : null; } catch { return null; } }).filter(Boolean))].slice(0, 25),
    bloque: /just a moment|verify you are human|vérifiez que vous êtes humain|captcha|access denied/i.test((document.title + " " + (document.body?.innerText || "").slice(0, 600))),
  };
};
const LCP_INIT = () => { try { new PerformanceObserver(() => {}).observe({ type: "largest-contentful-paint", buffered: true }); } catch { /* ancien navigateur */ } };

async function passage(navigateur, url, options) {
  const ctx = await navigateur.newContext({ ...options, locale: "fr-FR", userAgent: (options.userAgent || "") + " BingooAudit/1.0 (+https://bingoo.fr)", serviceWorkers: "block", acceptDownloads: false });
  const page = await ctx.newPage();
  let erreurs = 0; const details = [];
  // Le message des 3 premières erreurs est gardé (sans lui, impossible de savoir quoi corriger) ; l'adresse d'origine dit si l'erreur vient de la création ou de la page Bingoo! autour
  const noter = (texte, ou) => { erreurs++; if (details.length < 3) details.push(`${String(texte).slice(0, 200)}${ou ? ` @ ${String(ou).slice(0, 120)}` : ""}`); };
  page.on("pageerror", (e) => noter(e.message, ""));
  page.on("console", (m) => { if (m.type() === "error") noter(m.text(), m.location()?.url); });
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  await page.addInitScript(LCP_INIT);
  // Chaque requête de la page est vérifiée : rien vers le réseau interne
  // GET et HEAD seulement (le robot ne soumet rien chez personne), sauf la lecture publique d'une création Bingoo! :
  // elle passe par un POST en lecture seule vers la base de Bingoo! (sans elle, la création reste vide — 12 déc., #137)
  const lectureBingoo = (r) => r.method() === "POST" && LECTURES_BINGOO.includes(r.url().split("?")[0]);
  await ctx.route("**/*", async (route) => ((["GET","HEAD"].includes(route.request().method()) || lectureBingoo(route.request())) && await autorise(route.request().url())) ? route.continue() : route.abort("blockedbyclient"));
  try {
    const rep = await page.goto(url, { waitUntil: "load", timeout: 35000 });
    await page.waitForTimeout(2500);
    // Création Bingoo! (cadre chargé après le gabarit, parfois plus de 2,5 s) : on attend que son contenu soit là, 15 s au plus,
    // sinon on mesurerait la page vide qui l'entoure (12 déc. : h1 0 et contacts absents notés à tort)
    if (/bingoo\.fr\/(s|app|#\/app)\/|#\/app\//.test(page.url())) {
      // Le cadre est isolé (sandbox) : la page ne peut pas lire dedans, Playwright si
      for (let t = Date.now(); Date.now() - t < 15000; await page.waitForTimeout(500)) {
        const longueurs = await Promise.all(page.frames().filter((f) => f !== page.mainFrame()).map((f) => f.evaluate(() => (document.body?.innerText || "").trim().length).catch(() => 0)));
        if (longueurs.some((n) => n > 80)) break;
      }
      await page.waitForTimeout(1500); // formulaires et widgets ajoutés juste après le premier affichage
    }
    const mesures = await page.evaluate(LIRE);
    mesures.parcours = await page.evaluate(mesuresParcours);
    // Site affiché dans un cadre qui occupe l'écran (c'est le cas des sites construits par Bingoo!, rendus en iframe srcdoc) :
    // le contenu se mesure DANS le cadre, sinon on note la page vide qui l'entoure. Vitesse et poids restent ceux de la page.
    const ecran = page.viewportSize() ?? { width: 1366, height: 900 };
    for (const f of page.frames()) {
      if (f === page.mainFrame()) continue;
      const boite = await (await f.frameElement().catch(() => null))?.boundingBox().catch(() => null);
      if (!boite || boite.width * boite.height < ecran.width * ecran.height * 0.6) continue;
      const dedans = await f.evaluate(LIRE).catch(() => null);
      if (!dedans) continue;
      for (const k of ["h1", "cta_visible", "contacts", "petits_textes_pct", "petites_cibles", "images_sans_alt", "images_lourdes", "annee_copyright"]) mesures[k] = dedans[k];
      if (!mesures.description && dedans.description) mesures.description = dedans.description;
      mesures.largeur_contenu = Math.max(mesures.largeur_contenu, Math.round(boite.x) + dedans.largeur_contenu);
      // Parcours (boutons, liens, formulaires) : mesuré lui aussi dans la création, pas dans la page qui l'entoure
      const parcoursDedans = await f.evaluate(mesuresParcours).catch(() => null);
      if (parcoursDedans) mesures.parcours = parcoursDedans;
      mesures.cadre = true;
      break;
    }
    const capture = await page.screenshot({ type: "jpeg", quality: 62, fullPage: false });
    return { statut: rep?.status() ?? 0, url_finale: page.url(), mesures: { ...mesures, erreurs_console: erreurs, erreurs_detail: details }, capture };
  } finally { await ctx.close(); }
}

async function liensCasses(liste) {
  const casses = [];
  let testes=0;
  for (const u of liste.slice(0, 15)) {
    if (!(await autorise(u)) || /\/(logout|deconnexion|unsubscribe|delete|remove|signout)(?:\/|$)/i.test(new URL(u).pathname)) continue;
    testes++;
    const r = await fetch(u, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(12000), headers: { "user-agent": "BingooAudit/1.0 (+https://bingoo.fr)" } }).catch(() => null);
    if (r && r.status >= 300 && r.status < 400) testes--;
    if (!r || r.status >= 400) casses.push({ url: u.slice(0, 160), statut: r?.status ?? "injoignable" });
    try { await r?.body?.cancel(); } catch { /* rien */ }
  }
  return { testes, casses };
}

async function auditer(navigateur, a) {
  if (!(await autorise(a.url))) throw new Error("adresse non autorisée");
  const ordi = await passage(navigateur, a.url, { viewport: { width: 1366, height: 900 } });
  if (ordi.mesures.bloque || ordi.statut === 403 || ordi.statut === 429) throw new Error("le site bloque les visites automatiques (vérification anti-robot) : audit impossible sans contournement, ce que Bingoo! ne fait pas");
  if (ordi.statut >= 400 || !ordi.statut) throw new Error(`le site répond ${ordi.statut || "sans réponse"}`);
  const mob = await passage(navigateur, ordi.url_finale, { ...devices["iPhone 13"] });
  if (mob.mesures.bloque || !mob.statut || mob.statut >= 400) throw new Error("Page mobile indisponible. Aucune note attribuée.");
  const liens = await liensCasses(ordi.mesures.internes);
  const dossier = `${a.workspace_id}/${a.user_id}/${a.id}`;
  const captures = { ordinateur: await deposer(`${dossier}/ordinateur.jpg`, ordi.capture), mobile: await deposer(`${dossier}/mobile.jpg`, mob.capture) };
  const o = ordi.mesures, m = mob.mesures;
  return {
    url_finale: ordi.url_finale, https: ordi.url_finale.startsWith("https://"), statut_http: ordi.statut, fait_at: new Date().toISOString(),
    ordinateur: { parcours: o.parcours, lcp_ms: o.lcp_ms, load_ms: o.load_ms, poids_ko: o.poids_ko, requetes: o.requetes, erreurs_console: o.erreurs_console, erreurs_detail: o.erreurs_detail, cadre: !!o.cadre },
    mobile: { parcours: m.parcours, lcp_ms: m.lcp_ms, load_ms: m.load_ms, debordement: m.largeur_contenu > m.largeur_ecran + 2, largeur_contenu: m.largeur_contenu, largeur_ecran: m.largeur_ecran, viewport: m.viewport, petits_textes_pct: m.petits_textes_pct, erreurs_detail: m.erreurs_detail, petites_cibles: m.petites_cibles, cta_visible: m.cta_visible },
    contenu: { titre: o.titre, description: o.description, h1: o.h1, lang: o.lang, images_sans_alt: o.images_sans_alt, images_lourdes: o.images_lourdes, contacts: o.contacts, cta_visible: o.cta_visible || m.cta_visible, annee_copyright: o.annee_copyright },
    liens, captures,
  };
}

if (ESSAI) {
  const navigateur = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try { console.log(JSON.stringify(await auditer(navigateur, { id: "essai", workspace_id: "w", user_id: "u", url: ESSAI }), null, 1)); }
  catch (e) { console.log("ERREUR", e.message); }
  await navigateur.close();
  process.exit(0);
}
// Demandes bloquées (robot interrompu) : relancées deux fois, puis abandonnées
await q(`update mingoo_audits_v1 set statut = case when essais >= 2 then 'erreur' else 'attente' end, erreur = case when essais >= 2 then 'audit interrompu deux fois' else erreur end
  where statut = 'en_cours' and debut_at < now() - interval '15 minutes'`);
const lot = await q(`update mingoo_audits_v1 set statut = 'en_cours', debut_at = now(), essais = essais + 1
  where id in (select id from mingoo_audits_v1 where statut = 'attente' order by demande_at limit ${MAX} for update skip locked)
  returning id, workspace_id, user_id, url`);
console.log(lot.length, "audit(s) à faire");
if (lot.length) {
  const navigateur = await chromium.launch();
  for (const a of lot) {
    try {
      const r = await auditer(navigateur, a);
      await q(`update mingoo_audits_v1 set statut = 'fait', fait_at = now(), resultat = ${lit(JSON.stringify(r))}::jsonb, erreur = null where id = ${lit(a.id)}`);
      console.log("audit fait");
    } catch (e) {
      const brut = String(e?.message || e);
      const lisible = /Timeout/i.test(brut) ? "le site n'a pas fini de charger en 35 secondes" : /ERR_NAME_NOT_RESOLVED|ENOTFOUND/i.test(brut) ? "adresse introuvable" : /ERR_CONNECTION|ECONNREFUSED|ERR_SSL|ERR_CERT/i.test(brut) ? "connexion au site impossible (serveur ou certificat)" : brut.split("\n")[0];
      await q(`update mingoo_audits_v1 set statut = 'erreur', fait_at = now(), erreur = ${lit(lisible.slice(0, 300))} where id = ${lit(a.id)}`);
      console.log("audit en erreur");
    }
  }
  await navigateur.close();
}
