// Captures des pages CONNECTÉES de Bingoo! (construction, atelier, admin…), avec un compte de test dédié.
// Lancé à la main depuis GitHub (workflow « Captures connectées ») ; les images sont jointes au résultat du workflow.
//  - Compte « robot-captures@bingoo.fr » : créé au premier passage, nouveau mot de passe à chaque passage (jamais stocké)
//  - Son espace a la formule Lancer Pro et un SaaS de démo (copie d'un SaaS livré), pour que les pages aient du contenu
//  - Droits d'administrateur seulement le temps de photographier l'admin, retirés ensuite
//  - CONSTRUIRE=modele|ia : en plus, une VRAIE construction (consomme du crédit IA), photographiée toutes les 20 s
//    jusqu'à la fin de la vérification, dans un espace neuf
import { createRequire } from "node:module";
import fs from "node:fs";
import crypto from "node:crypto";

const REF = "fbsjbnnmzazylmquzryo", SB = `https://${REF}.supabase.co`, SITE = process.env.SITE || "https://www.bingoo.fr";
// Une adresse qui reçoit vraiment (domaine maisonravita.fr, réception par Resend) : les e-mails envoyés au robot sont vérifiables
const TOK = process.env.SUPABASE_ACCESS_TOKEN, EMAIL = "robot-captures@maisonravita.fr";
const SOURCE = process.env.DEMO_SOURCE || "pointa-6d37", CONSTRUIRE = process.env.CONSTRUIRE || "";
const DOSSIER = "captures"; fs.mkdirSync(DOSSIER, { recursive: true });
const lit = (v) => "'" + String(v).replace(/'/g, "''") + "'";
async function q(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: sql }) });
  if (!r.ok) throw new Error(`SQL ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.json();
}
const cles = await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${TOK}` } })).json();
const SERVICE = cles.find((k) => k.name === "service_role")?.api_key, ANON = cles.find((k) => k.name === "anon")?.api_key;
if (!SERVICE || !ANON) throw new Error("Clés du projet introuvables");
const adminAuth = (path, method, body) => fetch(`${SB}/auth/v1/admin/${path}`, { method, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "content-type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => { if (!r.ok) throw new Error(`auth ${r.status} ${await r.text()}`); return r.json(); });

// 1) Le compte de test, avec un nouveau mot de passe
const MDP = crypto.randomBytes(18).toString("base64url");
let [u] = await q(`select id from auth.users where email = ${lit(EMAIL)}`);
if (!u) u = await adminAuth("users", "POST", { email: EMAIL, password: MDP, email_confirm: true, user_metadata: { name: "Robot captures" } });
else for (let k = 1; ; k++) { try { await adminAuth(`users/${u.id}`, "PUT", { password: MDP }); break; } catch (e) { if (k >= 3 || !/ 50[234] /.test(e.message)) throw e; console.log(`Service d'authentification lent (${e.message.slice(0, 40)}), nouvel essai dans 20 s`); await new Promise((r) => setTimeout(r, 20000)); } }
const session = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: EMAIL, password: MDP }) })).json();
if (!session.access_token) throw new Error("Connexion du compte de test impossible");
const uid = session.user.id;
const creerEspace = async (nom) => { const r = await fetch(`${SB}/rest/v1/rpc/create_workspace`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ p_name: nom, p_website: "" }) }); if (!r.ok) throw new Error(`espace ${r.status} ${await r.text()}`); return (await r.json()); };

// 2) Son espace (Lancer Pro) et un SaaS de démo déjà construit
let [m] = await q(`select m.workspace_id id from members m join workspaces w on w.id = m.workspace_id where m.user_id = ${lit(uid)} and w.name = 'Robot captures' limit 1`);
const ws = m?.id ?? await creerEspace("Robot captures");
await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(ws)}`);
const [deja] = await q(`select id, slug from saas_apps where workspace_id = ${lit(ws)} limit 1`);
if (!deja) {
  const slug = "demo-robot-" + crypto.randomBytes(2).toString("hex");
  await q(`with src as (select * from saas_apps where slug = ${lit(SOURCE)}),
    p as (insert into saas_projets select (jsonb_populate_record(null::saas_projets, to_jsonb(x) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(ws)}))).* from saas_projets x where x.id = (select projet_id from src) returning id)
    insert into saas_apps select (jsonb_populate_record(null::saas_apps, to_jsonb(a) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(ws)}, 'projet_id', (select id from p), 'slug', ${lit(slug)}, 'domaine', null, 'domaine_statut', null, 'public', false))).* from src a`);
  console.log("SaaS de démo créé :", slug);
}

// 3) Le navigateur, déjà connecté
const { chromium } = createRequire(import.meta.url)("playwright");
// Le lecteur vidéo lit des clips MP4 : il faut le vrai Chrome de la machine (le Chromium fourni ne lit pas ce format)
const browser = await chromium.launch(/lecteur/.test(process.env.DOMAINE ?? "") ? { channel: "chrome" } : {});
const ouvrir = async (wsId, extra = {}, plus = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", deviceScaleFactor: 1, ...plus,
    storageState: { cookies: [], origins: [{ origin: SITE, localStorage: [{ name: `sb-${REF}-auth-token`, value: JSON.stringify(session) }, { name: "kairo-ws", value: wsId }, ...Object.entries(extra).map(([name, v]) => ({ name, value: JSON.stringify(v) }))] }] } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160)));
  return { ctx, page };
};
const photo = async (page, nom, chemin, attente = 5000) => {
  await page.goto(`${SITE}/?c=${Date.now()}${chemin}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await page.waitForTimeout(attente);
  await page.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: true });
  console.log("✓", nom);
};

// Page d'accueil telle qu'un visiteur la voit (sans session)
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const page = await ctx.newPage();
  await page.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(3000);
  await page.screenshot({ path: `${DOSSIER}/accueil.png` }); console.log("✓ accueil");
  // Les 10 meilleurs sites (cadre de navigateur) : cadre centré à l'écran, après quelques secondes de défilement
  await page.evaluate(() => { const e = document.querySelector('[aria-label="Les 10 meilleurs sites"]'); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - 800); }); await page.waitForTimeout(2200);
  await page.screenshot({ path: `${DOSSIER}/accueil-vitrine.png` }); console.log("✓ accueil-vitrine"); await ctx.close();
}
// CONSTRUIRE=accueil-visuels : les images des sections de l'accueil, refaites avec l'interface actuelle (bleu Bingoo!)
if (CONSTRUIRE === "accueil-visuels") {
  const vis = async (nom, vp, mobile, h, prep, avant) => {
    const { ctx } = await ouvrir(ws, { "bingoo-guide": "fini", "bingoo-parcours-vu": "1", ...(prep || {}) }, { viewport: vp, isMobile: mobile, hasTouch: mobile });
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 140)));
    await p.goto(`${SITE}/?c=${Date.now()}#${h}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(5000);
    if (avant) await avant(p);
    await p.screenshot({ path: `${DOSSIER}/modele-vis-${nom}.jpg`, type: "jpeg", quality: 88 }); await ctx.close(); console.log("   ✓ " + nom);
  };
  const ORDI = { width: 1440, height: 900 }, TEL = { width: 390, height: 844 };
  // 0. IDEE=url : seulement le champ de l'accueil avec l'adresse d'un site qui plaît
  if (process.env.IDEE === "url") { const ctx = await browser.newContext({ viewport: ORDI, deviceScaleFactor: 2, locale: "fr-FR" }); const p = await ctx.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}#/accueil`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(2500);
    await p.locator("#idee").fill("https://cal.com"); await p.waitForTimeout(1500);
    const b = await p.locator("#idee").evaluate((e) => { const f = e.closest("form") || e.parentElement.parentElement; const r = f.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await p.screenshot({ path: `${DOSSIER}/modele-vis-url.jpg`, type: "jpeg", quality: 90, clip: { x: b.x - 28, y: b.y - 28, width: b.w + 56, height: b.h + 90 } }); await ctx.close(); console.log("✓ accueil-visuels url"); }
  // 1. L'idée tapée dans le champ de l'accueil (visiteur), seulement la carte du champ
  else { const ctx = await browser.newContext({ viewport: ORDI, deviceScaleFactor: 2, locale: "fr-FR" }); const p = await ctx.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}#/accueil`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(2500);
    await p.locator("#idee").fill("Le site de mon agence d'architecture d'intérieur à Annecy, avec ma méthode et mes réalisations"); await p.getByRole("button", { name: /Site web/ }).first().click().catch(() => null); await p.waitForTimeout(800);
    const b = await p.locator("#idee").evaluate((e) => { const f = e.closest("form") || e.parentElement.parentElement; const r = f.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await p.screenshot({ path: `${DOSSIER}/modele-vis-idee.jpg`, type: "jpeg", quality: 90, clip: { x: b.x - 28, y: b.y - 28, width: b.w + 56, height: b.h + 56 } }); await ctx.close(); console.log("   ✓ idee"); }
  // 2. L'atelier : le projet fini, puis une demande en cours d'écriture
  if (process.env.IDEE !== "url") { await vis("atelier", ORDI, false, "/explorer/atelier");
  await vis("atelier-tel", TEL, true, "/explorer/atelier");
  await vis("atelier-demande", ORDI, false, "/explorer/atelier", null, async (p) => { await p.locator("textarea").first().fill("Ajoute une page avec mes tarifs et un bouton pour réserver").catch(() => null); await p.waitForTimeout(600); });
  // 3. Premiers clients, idées qui rapportent
  await vis("clients", ORDI, false, "/explorer/clients"); await vis("clients-tel", TEL, true, "/explorer/clients");
  await vis("idees", ORDI, false, "/explorer");
  // 4. Un site qui te plaît : Bingoo! lit l'adresse (lecture réelle, un peu de crédit IA)
  await vis("site-lu", ORDI, false, "/explorer/idee", { "bingoo-idee": JSON.stringify({ texte: "https://cal.com", type: "url", at: Date.now() }) }, async (p) => { await p.waitForTimeout(45000); });
  await vis("site-lu-tel", TEL, true, "/explorer/idee", { "bingoo-idee": JSON.stringify({ texte: "https://cal.com", type: "url", at: Date.now() }) }, async (p) => { await p.waitForTimeout(45000); });
  console.log("✓ accueil-visuels"); }
}
// CONSTRUIRE=audit-tour : tout le parcours, visiteur puis membre, ordinateur et téléphone : une capture par page,
// erreurs JS, requêtes en échec, débordements, images cassées, éléments en orange (ancienne allure), anciens noms
if (CONSTRUIRE === "audit-tour") {
  const VISITEUR = [["accueil", "/accueil"], ["realisations", "/realisations"], ["auth", "/auth"], ["decouvrir", "/decouvrir"]];
  const MEMBRE = [["explorer", "/explorer"], ["idee", "/explorer/idee"], ["modeles", "/explorer/modeles"], ["trouver", "/explorer/trouver"], ["monsaas", "/explorer/mon-saas"], ["motion", "/explorer/motion"], ["atelier", "/explorer/atelier"], ["abonnement", "/abonnement"], ["clients", "/explorer/clients"], ["reglages", "/explorer/reglages-saas"]];
  for (const [dev, vp, mobile] of [["ordi", { width: 1440, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    for (const [qui, liste] of [["visiteur", VISITEUR], ["membre", MEMBRE]]) {
      const ctx = qui === "membre"
        ? (await ouvrir(ws, { "bingoo-guide": "fini", "bingoo-parcours-vu": "1" }, { viewport: vp, isMobile: mobile, hasTouch: mobile })).ctx
        : await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, locale: "fr-FR" });
      for (const [nom, h] of liste) {
        const p = await ctx.newPage(); const err = [], echecs = [];
        p.on("pageerror", (e) => err.push("JS " + e.message.slice(0, 140)));
        p.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) err.push(m.text().slice(0, 140)); });
        p.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) echecs.push(r.status() + " " + r.url().replace(/\?.*/, "").slice(0, 100)); });
        const t0 = Date.now();
        await p.goto(`${SITE}/?c=${t0}#${h}`, { waitUntil: "networkidle", timeout: 45000 }).catch(() => null);
        await p.waitForTimeout(4000); const duree = Date.now() - t0;
        const info = await p.evaluate(() => {
          const vw = window.innerWidth;
          const deborde = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > vw + 4 && getComputedStyle(e).position !== "fixed" && !e.closest("[class*=overflow-hidden],[class*=overflow-x],.modeles-defile,iframe"); }).map((e) => (e.tagName + "." + String(e.className).split(" ")[0] + " " + (e.innerText || "").trim().slice(0, 30)).trim()).slice(0, 4);
          const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src).map((i) => i.src.slice(0, 90)).slice(0, 4);
          // ancienne allure : boutons ou fonds orange
          const orange = [...document.querySelectorAll("button, a, span, div")].filter((e) => { const c = getComputedStyle(e); const bg = c.backgroundColor; const m = bg.match(/rgba?\((\d+), (\d+), (\d+)/); return m && +m[1] > 200 && +m[2] > 60 && +m[2] < 130 && +m[3] < 80 && e.getBoundingClientRect().width > 20; }).map((e) => (e.innerText || e.tagName).trim().slice(0, 25)).slice(0, 5);
          const txt = document.body.innerText;
          const anciens = ["Kairo", "Nexora", "Explorer les SaaS", "Trouver mon SaaS", "Acheter ou vendre", "Mes favoris", "Valider une idée"].filter((m) => txt.includes(m));
          return { titre: document.title, h1: (document.querySelector("h1")?.innerText || "").replace(/\s+/g, " ").slice(0, 60), url: location.hash, hauteur: document.body.scrollHeight, deborde, imgs, orange, anciens, vide: txt.trim().length < 80 };
        }).catch((e) => ({ erreur: e.message.slice(0, 80) }));
        await p.screenshot({ path: `${DOSSIER}/tour-${dev}-${qui}-${nom}.jpg`, type: "jpeg", quality: 72 });
        console.log("TOUR " + JSON.stringify({ dev, qui, nom, duree, ...info, erreurs: [...new Set(err)].slice(0, 4), echecs: [...new Set(echecs)].slice(0, 4) }));
        await p.close();
      }
      await ctx.close();
    }
  }
  console.log("✓ audit-tour");
}
// CONSTRUIRE=audit : audit de la page d'accueil (ordinateur et téléphone) : vitesse, erreurs, débordements, images, vidéo
if (CONSTRUIRE === "audit") {
  for (const [nom, vp, mobile] of [["ordi", { width: 1440, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, locale: "fr-FR" });
    const p = await ctx.newPage(); const err = [], echecs = [];
    p.on("console", (m) => { if (m.type() === "error") err.push(m.text().slice(0, 160)); });
    p.on("pageerror", (e) => err.push("JS " + e.message.slice(0, 160)));
    p.on("response", (r) => { if (r.status() >= 400) echecs.push(r.status() + " " + r.url().slice(0, 110)); });
    const t0 = Date.now(); await p.goto(`${SITE}/?c=${t0}`, { waitUntil: "load", timeout: 60000 }); const charge = Date.now() - t0;
    const lcp = await p.evaluate(() => new Promise((r) => { new PerformanceObserver((l) => { const e = l.getEntries(); r(Math.round(e[e.length - 1].startTime)); }).observe({ type: "largest-contentful-paint", buffered: true }); setTimeout(() => r(null), 3000); }));
    await p.waitForTimeout(2000); await p.screenshot({ path: `${DOSSIER}/audit-${nom}-haut.jpg`, type: "jpeg", quality: 80 });
    const info = await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); }
      const vw = window.innerWidth;
      const deborde = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > vw + 2 || r.left < -2) && getComputedStyle(e).position !== "fixed" && !e.closest(".overflow-hidden,.fx-aurore"); }).slice(0, 8).map((e) => e.tagName + "." + String(e.className).slice(0, 60) + " → " + Math.round(e.getBoundingClientRect().right));
      const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(0, 90));
      const petits = [...document.querySelectorAll("button, a")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height < 30 && e.innerText.trim(); }).map((e) => e.innerText.trim().slice(0, 30)).slice(0, 10);
      const v = document.querySelector("video");
      return { hauteur: document.body.scrollHeight, largeurPage: document.documentElement.scrollWidth, deborde, imgsCassees: imgs, petitsBoutons: petits, compteur: document.body.innerText.match(/Pars des ([^S]+) SaaS/)?.[1], video: v ? { pret: v.readyState, duree: Math.round(v.duration), src: v.currentSrc.slice(-28) } : null, h2: [...document.querySelectorAll("h2")].map((h) => h.innerText.replace(/\s+/g, " ").slice(0, 60)) };
    });
    await p.evaluate(() => { document.querySelectorAll(".reveal").forEach((e) => e.classList.add("in")); window.scrollTo(0, 0); }); await p.waitForTimeout(800);
    await p.screenshot({ path: `${DOSSIER}/audit-${nom}-page.jpg`, type: "jpeg", quality: 70, fullPage: true });
    console.log("AUDIT " + JSON.stringify({ nom, charge, lcp, ...info, erreurs: err.slice(0, 8), echecs: echecs.slice(0, 8) }));
    await ctx.close();
  }
}
// CONSTRUIRE=premier-client : un vrai premier client, de bout en bout, par l'interface (aucun raccourci) :
// visiteur → idée → aperçu → « Construire » → création de compte (vraie adresse qui reçoit, domaine maisonravita.fr)
// → confirmation → connexion → retour à l'idée → « Construire » → page de paiement Stripe (photographiée, JAMAIS payée).
// Le compte créé est supprimé à la fin.
if (CONSTRUIRE === "premier-client") {
  const t = Date.now(), mel = `robot+premier${t}@maisonravita.fr`, mdp = crypto.randomBytes(14).toString("base64url") + "9a";
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await ctx.newPage();
  const err = []; p.on("pageerror", (e) => err.push(e.message.slice(0, 140))); p.on("response", (r) => { if (r.status() >= 500) err.push(r.status() + " " + new URL(r.url()).pathname); });
  const etape = async (n, txt) => { await p.waitForTimeout(800); await p.screenshot({ path: `${DOSSIER}/pc-${n}.png` }).catch(() => null); console.log(`ÉTAPE ${n} ${txt}`); };
  let uidPc = null;
  try {
    await p.goto(`${SITE}/?c=${t}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await etape("1-accueil", `accueil chargé (${Math.round((Date.now() - t) / 1000)} s)`);
    await p.locator("#idee").fill("Le site de mon salon de coiffure à Lyon : coupe femme 45 €, coupe homme 25 €, ouvert du mardi au samedi");
    await p.getByRole("button", { name: "Mon site web" }).first().click().catch(() => console.log("✗ bouton « Mon site web » introuvable"));
    await p.getByRole("button", { name: /Construire mon idée/ }).click().catch(() => console.log("✗ bouton « Construire mon idée » introuvable"));
    const t1 = Date.now(); const bc = p.getByRole("button", { name: /^Construire / }).first();
    const okAp = await bc.waitFor({ timeout: 120000 }).then(() => true).catch(() => false);
    await p.waitForTimeout(6000); await etape("2-apercu", okAp ? `✓ aperçu en ${Math.round((Date.now() - t1) / 1000)} s` : "✗ pas d'aperçu");
    if (!okAp) { const txt = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 400)); console.log("   page :", txt); throw new Error("arrêt : pas d'aperçu"); }
    await p.screenshot({ path: `${DOSSIER}/pc-2-apercu-page.png`, fullPage: true }).catch(() => null);
    await bc.click(); await p.waitForTimeout(2500);
    const demande = await p.getByText(/Crée ton compte/).first().isVisible().catch(() => false);
    await etape("3-compte-demande", demande ? "✓ le compte est demandé à « Construire »" : "✗ pas de demande de compte");
    // Fenêtre « Crée ton compte » : le visiteur (session anonyme) donne son adresse ; un lien part par e-mail
    await p.locator('input[type="email"]:visible').first().fill(mel).catch(() => console.log("✗ champ e-mail introuvable"));
    await p.locator('form:has(input[type="email"]) button:has-text("Créer mon compte")').first().click({ timeout: 8000 }).catch(async () => { console.log("   (clic refusé, envoi par Entrée)"); await p.locator('input[type="email"]:visible').first().press("Enter").catch(() => console.log("✗ envoi impossible")); });
    await p.waitForTimeout(6000);
    const msg = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").match(/(Regarde tes e-mails[^.]*\.[^.]*\.|C'est fait\.[^.]*\.|déjà un compte[^.]*\.|Choisis ton mot de passe[^.]*|[^.]{0,80}(erreur|invalid|rate limit)[^.]{0,80})/i)?.[0] ?? "");
    await etape("4-inscription", `message : « ${msg || "aucun message"} »`);
    const [uu] = await q(`select id, email, email_change, email_confirmed_at is not null conf, is_anonymous from auth.users where email = ${lit(mel)} or email_change = ${lit(mel)} limit 1`);
    uidPc = uu?.id ?? null;
    console.log(uu ? `✓ compte trouvé (adresse ${uu.email === mel ? "validée" : "en attente de confirmation"}, anonyme : ${uu.is_anonymous})` : "✗ aucun compte avec cette adresse dans la base");
    if (!uu) throw new Error("arrêt : pas de compte");
    console.log("E-MAIL ATTENDU :", mel);
    // Le clic dans l'e-mail, rejoué : l'adresse est confirmée (même effet que le lien), puis la page est rechargée
    if (uu.email !== mel) await adminAuth(`users/${uu.id}`, "PUT", { email: mel, email_confirm: true });
    await p.reload({ waitUntil: "networkidle" }).catch(() => null); await p.waitForTimeout(5000);
    await etape("5-connexion", `après confirmation : ${new URL(p.url()).hash}`);
    const mdpVu = await p.locator('input[type="password"]:visible').count();
    if (mdpVu) { await p.locator('input[type="password"]:visible').first().fill(mdp); await p.locator('button[type="submit"]:visible, button:has-text("Enregistrer"):visible').first().click().catch(() => null); await p.waitForTimeout(3000); await etape("5b-mot-de-passe", "mot de passe choisi"); }
    const [mm2] = await q(`select w.id, w.plan, w.plan_status from members m join workspaces w on w.id = m.workspace_id where m.user_id = ${lit(uu.id)} limit 1`);
    console.log(mm2 ? `✓ espace : formule ${mm2.plan} (${mm2.plan_status})` : "✗ pas d'espace");
    // Retour à l'idée : l'aperçu doit être encore là, puis « Construire » mène au paiement
    await p.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(8000);
    await etape("6-retour-idee", "retour à l'idée une fois connecté");
    const prix = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").match(/(Formule Site[^.]*\.|Compris dans ta formule[^.]*\.|Offert[^.]*\.)/)?.[0] ?? "");
    console.log("   prix affiché :", prix || "aucun");
    const b2 = p.getByRole("button", { name: /^Construire / }).first();
    if (await b2.count()) {
      const nav = p.waitForURL(/stripe\.com|#\/abonnement|revelation/, { timeout: 45000 }).catch(() => null);
      await b2.click(); await nav; await p.waitForTimeout(6000);
      const u = p.url();
      await etape("7-paiement", `après « Construire » : ${/stripe\.com/.test(u) ? `page Stripe ${/cs_live_/.test(u) ? "EN RÉEL (cs_live)" : /cs_test_/.test(u) ? "EN MODE TEST (cs_test)" : "(mode inconnu)"}` : u.replace(/\?.*$/, "")}`);
      if (/stripe\.com/.test(u)) { const t2 = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 300)); console.log("   Stripe affiche :", t2); }
      else { const t2 = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 300)); console.log("   page :", t2); }
    } else console.log("✗ bouton « Construire » absent au retour");
    // Mobile : l'accueil et l'aperçu au téléphone
    const cm = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "fr-FR" }); const pm = await cm.newPage();
    await pm.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(2500); await pm.screenshot({ path: `${DOSSIER}/pc-8-mobile-accueil.png` });
    const larg = await pm.evaluate(() => document.documentElement.scrollWidth); console.log(`ÉTAPE 8-mobile accueil au téléphone, largeur de page ${larg} px (écran 390)`); await cm.close();
  } catch (e) { console.log("✗", e.message); }
  console.log("ERREURS :", JSON.stringify(err.slice(0, 10)));
  await ctx.close();
  if (uidPc) { await q(`delete from workspaces where id in (select workspace_id from members where user_id = ${lit(uidPc)}) and stripe_subscription = ''`).catch((e) => console.log("nettoyage espace", e.message)); await adminAuth(`users/${uidPc}`, "DELETE").then(() => console.log("compte de test supprimé")).catch((e) => console.log("suppression", e.message)); }
}
// CONSTRUIRE=gratuit : l'Explorer vu par un compte gratuit (un autre compte de test, sans abonnement)
if (CONSTRUIRE === "gratuit") {
  // La page publique « Découvre les SaaS qui marchent », vue par un visiteur sans compte, puis le clic sur un SaaS
  if (CONSTRUIRE === "quatre") { const c0 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p0 = await c0.newPage();
    await p0.goto(`${SITE}/?c=${Date.now()}#/decouvrir`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p0.waitForTimeout(5000);
    await p0.screenshot({ path: `${DOSSIER}/decouvrir.png`, fullPage: true }); console.log("✓ decouvrir");
    await p0.getByRole("button", { name: /Ouvrir la fiche/ }).first().click().catch((e) => console.log("✗ fiche", e.message)); await p0.waitForTimeout(1200);
    await p0.screenshot({ path: `${DOSSIER}/decouvrir-compte.png` }); console.log("✓ decouvrir-compte");
    await p0.setViewportSize({ width: 390, height: 844 }); await p0.goto(`${SITE}/?c=${Date.now()}#/decouvrir`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p0.waitForTimeout(4000);
    await p0.screenshot({ path: `${DOSSIER}/decouvrir-mobile.png` }); await c0.close(); }
  const E2 = "robot-gratuit@maisonravita.fr", M2 = crypto.randomBytes(18).toString("base64url");
  let [u2] = await q(`select id from auth.users where email = ${lit(E2)}`);
  if (!u2) u2 = await adminAuth("users", "POST", { email: E2, password: M2, email_confirm: true, user_metadata: { name: "Robot gratuit" } });
  else await adminAuth(`users/${u2.id}`, "PUT", { password: M2 });
  const s2 = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: E2, password: M2 }) })).json();
  let [m2] = await q(`select m.workspace_id id from members m where m.user_id = ${lit(s2.user.id)} limit 1`);
  let w2 = m2?.id;
  if (!w2) { const r = await fetch(`${SB}/rest/v1/rpc/create_workspace`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${s2.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ p_name: "Robot gratuit", p_website: "" }) }); w2 = await r.json(); }
  await q(`update workspaces set plan = 'essai', plan_status = 'trialing', onboarded = true where id = ${lit(w2)}`);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", storageState: { cookies: [], origins: [{ origin: SITE, localStorage: [{ name: `sb-${REF}-auth-token`, value: JSON.stringify(s2) }, { name: "kairo-ws", value: w2 }, { name: "bingoo-guide", value: "fini" }, { name: "bingoo-parcours-vu", value: "1" }, { name: "bingoo-vue-liste", value: "cartes" }] }] } });
  const page = await ctx.newPage();
  // « Tu viens sur Bingoo! pour quoi ? » : photographiée 2 s après l'ouverture, pour voir si les aperçus des cartes sont déjà là
  { const t0 = Date.now(); await page.goto(`${SITE}/?c=${t0}#/explorer/trouver`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null);
    await page.getByText("Tu viens sur Bingoo!").waitFor({ timeout: 20000 }).catch(() => null); await page.waitForTimeout(2000);
    await page.screenshot({ path: `${DOSSIER}/trouver-2s.png` }); console.log(`✓ trouver-2s (page affichée en ${Math.round((Date.now() - t0) / 100) / 10} s)`); }
  for (const [nom, chemin] of [["gratuit-explorer", "#/explorer"], ["gratuit-fiche-geant", "#/explorer/salesforce.com"], ["gratuit-fiche-facile", "#/explorer/pmsuite.co"]]) {
    await page.goto(`${SITE}/?c=${Date.now()}${chemin}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(5000);
    if (nom === "gratuit-explorer") await page.getByText(/Vitrine gratuite/).waitFor({ timeout: 30000 }).catch(() => console.log("✗ liste vide"));
    await page.waitForTimeout(2000); await page.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: true }); console.log("✓", nom);
  }
  await ctx.close();
}
// CONSTRUIRE=page-modeles : les réalisations de la page Modèles, telles qu'un visiteur les voit
if (CONSTRUIRE === "page-modeles") {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}#/explorer/modeles`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(4000);
  await p.getByText(/réalisations à reprendre/).first().scrollIntoViewIfNeeded().catch(() => null);
  await p.evaluate(() => { const h = [...document.querySelectorAll("h2")].find((x) => /réalisations à reprendre/.test(x.textContent)); if (h) { const y = h.getBoundingClientRect().top + scrollY - 90; scrollTo(0, y); document.querySelectorAll("*").forEach((e) => { if (e.scrollHeight > e.clientHeight + 50 && getComputedStyle(e).overflowY !== "visible" && e.contains(h)) e.scrollTop += h.getBoundingClientRect().top - 90; }); } });
  await p.waitForTimeout(2500); await p.screenshot({ path: `${DOSSIER}/page-modeles.png` }); console.log("✓ page-modeles");
  await c.close();
}
// CONSTRUIRE=modele-site, IDEE=nom du fichier de scripts/modeles : pose un modèle de la bibliothèque (page écrite à la main
// d'après une maquette, images générées), en copiant la fiche d'un site de la bibliothèque, puis le photographie
// Aperçu de l'e-mail de récap mensuel d'un espace (IDEE = son identifiant), photographié tel qu'il s'affiche
if (CONSTRUIRE === "recap-mail") {
  const wsRecap = String(process.env.IDEE || "").replace(/[^a-f0-9-]/g, "");
  const [cle] = await q(`select value from app_secrets where name = 'cron_key'`);
  const r = await fetch(`${SB}/functions/v1/r/${process.env.DOMAINE === "impaye" ? "relances-impayes" : "saas-recap-mensuel"}`, { method: "POST", headers: { "content-type": "application/json", "x-cron-key": cle.value }, body: JSON.stringify({ workspace_id: wsRecap, apercu: true }) });
  const j = await r.json().catch(() => ({}));
  const ap = { sujet: (j.apercus ?? []).map((x) => x.sujet).join(" | "), html: (j.apercus ?? []).map((x) => x.html).join('<hr style="margin:30px 0;border:0;border-top:1px dashed #ccc">') };
  console.log(j.apercus?.length ? `✓ récap : ${ap.sujet}` : `✗ aucun récap (${r.status})`);
  if (j.apercus?.length) {
    const { chromium: ch } = createRequire(import.meta.url)("playwright");
    const b = await ch.launch(); const pg = await b.newPage({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 2 });
    await pg.setContent(`<body style="margin:0;padding:30px;background:#fff">${ap.html}</body>`); await pg.waitForTimeout(500);
    await pg.screenshot({ path: `${DOSSIER}/modele-recap-00.png`, fullPage: true }); await b.close();
  }
}
// IDEE peut lister plusieurs modèles séparés par des virgules (1er déc. 2026) : un seul passage du robot pour un lot,
// la vue téléphone n'est alors photographiée que pour un modèle seul
const LISTE_MODELES = String(process.env.IDEE || "").split(",").map((x) => x.trim().replace(/[^a-z0-9-]/g, "")).filter(Boolean);
// CONSTRUIRE=secours : le mode sans IA de bout en bout (aperçu de site, construction, vidéo), à lancer pendant une panne de l'IA
if (CONSTRUIRE === "secours") {
  // L'IA est COUPÉE pour l'espace du robot (interrupteur ia_coupee) : le parcours doit aller au bout sans jamais la tenter.
  // Toute tentative est notée (ai_usage, modèle « coupee ») et fait échouer le test, même rattrapée par un mode secours.
  const debut = new Date().toISOString();
  await q(`insert into app_secrets(name, value) values ('ia_coupee', ${lit(ws)}) on conflict (name) do update set value = excluded.value`);
  await new Promise((r) => setTimeout(r, 16000)); // le cache de l'interrupteur (15 s) se renouvelle
  const fin = async (code) => {
    await q(`delete from app_secrets where name = 'ia_coupee' and value = ${lit(ws)}`).catch(() => null);
    const [t] = await q(`select count(*)::int n, coalesce(string_agg(distinct feature, ', '), '') f from ai_usage where workspace_id = ${lit(ws)} and at >= ${lit(debut)} and (model = 'coupee' or cost_eur > 0)`);
    console.log(`tentatives d'IA pendant le test : ${t.n}${t.n ? ` (${t.f})` : ""}`);
    await browser.close(); process.exit(t.n ? 1 : code);
  };
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: ws, ...corps }) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* texte */ } return { status: r.status, j, t: t.slice(0, 300) }; };
  const idee = "Je veux un site pour mon salon de coiffure à Lyon qui s'appelle Chez Léa";
  let t0 = Date.now(); const ap = await appel("saas-idee-apercu", { texte: idee, type: "site", reponses: [] });
  const a = ap.j?.apercu; console.log(`aperçu (${ap.status}, ${Date.now() - t0} ms) :`, a ? JSON.stringify({ sans_ia: a.sans_ia, nom: a.nom, metier: a.metier, cta: a.cta, modeles: (a.modeles_site ?? []).map((m) => m.id) }) : ap.t);
  if (a) {
    t0 = Date.now(); const tx = await appel("saas-idee-textes-modele", { modele_id: a.modele_site, idee, apercu: { nom: a.nom, metier: a.metier } });
    console.log(`textes du modèle (${tx.status}, ${Date.now() - t0} ms) :`, Array.isArray(tx.j?.textes) ? `${tx.j.textes.length} paires` : tx.t);
    t0 = Date.now(); const l = await appel("saas-lancer-idee", { texte: idee, type: "site", reponses: [], apercu: a, nom: a.nom });
    console.log(`construction (${l.status}, ${Date.now() - t0} ms) :`, JSON.stringify(l.j ?? l.t));
    if (l.j?.slug) { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage(); await p.goto(`${SITE}/?c=${Date.now()}#/app/${l.j.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(5000); await p.screenshot({ path: `${DOSSIER}/secours-site.png` }); console.log("✓ site photographié"); await c.close(); }
  }
  t0 = Date.now(); const v = await appel("video-creer", { texte: "Une pub pour mon salon de coiffure à Lyon qui s'appelle Chez Léa", look: "bonbon" });
  console.log(`vidéo (${v.status}, ${Date.now() - t0} ms) :`, v.j?.script ? JSON.stringify({ sans_ia: v.j.script.sans_ia, look: v.j.script.look, nom: v.j.script.nom, scenes: v.j.script.scenes.map((x) => x.texte ?? "").slice(0, 4) }) : v.t);
  await fin(0);
}
// CONSTRUIRE=vitrine-longue : la page entière de chaque modèle de site (5 écrans au plus), assemblée en une image
// étroite et haute, pour la vitrine façon boutique de thèmes (Jean, 5 déc. 2026). IDEE = « 1/3 » (une part de la liste) ou des ids.
if (CONSTRUIRE === "vitrine-longue") {
  const sharp = (await import("sharp")).default;
  const tous = [...fs.readFileSync("supabase/functions/_shared/site-modeles-liste.ts", "utf8").matchAll(/\{ id: "([a-z0-9-]+)", nom: "[^"]*", slug: "([a-z0-9-]+)"/g)].map((m) => ({ id: m[1], slug: m[2] }));
  const part = /^(\d+)\/(\d+)$/.exec(String(process.env.IDEE || "")), n = tous.length;
  const liste = part ? tous.slice(Math.floor(((+part[1] - 1) * n) / +part[2]), Math.floor((+part[1] * n) / +part[2])) : LISTE_MODELES.map((id) => tous.find((m) => m.id === id) ?? { id, slug: `${id}-modele` });
  console.log(`${liste.length} modèles à photographier`);
  const un = async ({ id, slug }) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
    try {
      await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(4000);
      const cadre = await p.$("iframe"), fr = (await cadre?.contentFrame()) ?? p.mainFrame(), cible = cadre ?? p;
      const haut = await fr.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)).catch(() => 900);
      // Un premier passage pour faire apparaître les blocs qui se dévoilent au défilement
      for (let y = 0; y < Math.min(haut, 4500); y += 450) { await fr.evaluate((yy) => scrollTo(0, yy), y).catch(() => null); await p.waitForTimeout(160); }
      const bouts = [], pos = [];
      for (let y = 0, k = 0; y < Math.min(haut, 4500) && k < 5; y += 900, k++) {
        await fr.evaluate((yy) => scrollTo(0, yy), y).catch(() => null); await p.waitForTimeout(k ? 900 : 1500);
        // En bas de page le défilement s'arrête avant : on note où il est vraiment pour ne pas répéter la fin
        const reel = await fr.evaluate(() => scrollY).catch(() => y); if (k && reel <= pos[pos.length - 1]) break;
        pos.push(reel); bouts.push(await cible.screenshot({ type: "png" }));
        // Le menu collant ne se répète pas sur chaque écran
        if (k === 0) await fr.evaluate(() => document.querySelectorAll("*").forEach((e) => { const ps = getComputedStyle(e).position; if (ps === "fixed" || ps === "sticky") e.style.visibility = "hidden"; })).catch(() => null);
      }
      const metas = await Promise.all(bouts.map((b) => sharp(b).metadata())), L = metas[0].width, ech = metas[0].height / 900, H = Math.round(pos[pos.length - 1] * ech) + metas[metas.length - 1].height;
      const img = await sharp({ create: { width: L, height: H, channels: 3, background: "#fff" } }).composite(bouts.map((b, i) => ({ input: b, top: Math.round(pos[i] * ech), left: 0 }))).png().toBuffer();
      await sharp(img).resize({ width: 560 }).jpeg({ quality: 74, mozjpeg: true }).toFile(`${DOSSIER}/longue-${id}.jpg`);
      console.log(`✓ ${id} (${bouts.length} écrans)`);
    } catch (e) { console.log(`✗ ${id} : ${e.message}`); }
    await c.close();
  };
  for (let i = 0; i < liste.length; i += 3) await Promise.all(liste.slice(i, i + 3).map(un));
  await browser.close(); process.exit(0); // rien d'autre : surtout pas le parcours de construction par défaut
}
if (CONSTRUIRE === "modele-site") for (const ID_MODELE of LISTE_MODELES) {
  const M = await import(`../modeles/${ID_MODELE}.mjs`);
  const E2 = "robot-gratuit@maisonravita.fr", M2 = crypto.randomBytes(18).toString("base64url");
  const [u2] = await q(`select id from auth.users where email = ${lit(E2)}`);
  await adminAuth(`users/${u2.id}`, "PUT", { password: M2 });
  const s2 = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: E2, password: M2 }) })).json();
  const [m2] = await q(`select m.workspace_id id from members m where m.user_id = ${lit(s2.user.id)} limit 1`);
  const slug = `${M.slugBase}-modele`;
  const [deja] = await q(`select spec->'site'->'page'->'images' im from saas_apps where slug = ${lit(slug)}`);
  // Images déjà faites et toujours valables : gardées ; seules les manquantes (échec, nouvel id, détourage absent) sont générées
  const avant = process.env.REFAIRE_IMAGES === "1" ? {} : (deja?.im ?? {});
  // Une image dont la consigne a changé (ou rangée sous un mauvais numéro) est refaite
  const ok = (d) => avant[d.id] && avant[d.id].source !== "openverse" && (!avant[d.id].prompt || avant[d.id].prompt === d.prompt) && (!d.detourer || avant[d.id].detoure);
  const manquantes = M.images.filter((d) => !ok(d));
  let imgs = Object.fromEntries(M.images.filter(ok).map((d) => [d.id, avant[d.id]]));
  if (manquantes.length) {
    const r = await fetch(`${SB}/functions/v1/r/modele-images`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${s2.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: m2.id, demandes: manquantes }) });
    const j = await r.json().catch(() => ({}));
    imgs = { ...imgs, ...(j.images ?? {}) };
    console.log(`images : ${Object.keys(j.images ?? {}).length}/${manquantes.length} nouvelles, ${M.images.length - manquantes.length} reprises (${r.status})`);
  } else console.log("images : reprises de la version précédente");
  const page = { nav: M.nav, sections: M.sections, images: imgs };
  const patch = { nom: M.nom, design: M.design, site: { modele: "vitrine", metier: M.metier, gabarit: "editorial", page }, gen: { journal: M.journal, modele_bibliotheque: true, at: new Date().toISOString() } };
  if (deja) await q(`update saas_apps set spec = spec || ${lit(JSON.stringify(patch))}::jsonb, maj = now() where slug = ${lit(slug)}`);
  // Modèle de départ pour la ligne (un modèle de la bibliothèque, jamais un site de test : ceux-là sont supprimés chaque nuit)
  else await q(`insert into saas_apps select (jsonb_populate_record(null::saas_apps, to_jsonb(a) || jsonb_build_object('id', gen_random_uuid(), 'slug', ${lit(slug)}, 'domaine', null, 'brouillon', null, 'spec', a.spec || ${lit(JSON.stringify(patch))}::jsonb))).* from saas_apps a where slug = 'soie-modele'`);
  console.log("✓ modèle posé :", slug);
  for (const [nom, vw] of [[`modele-${M.slugBase}`, { width: 1440, height: 900 }], [`modele-${M.slugBase}-mobile`, { width: 390, height: 844 }]].slice(0, LISTE_MODELES.length > 1 ? 1 : 2)) {
    const c = await browser.newContext({ viewport: vw, locale: "fr-FR" }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(6000);
    // Le site vit dans un cadre qui défile seul : une photo par écran, du haut en bas (assemblées ensuite)
    const fr = p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
    const haut = await fr.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)).catch(() => vw.height);
    console.log("   diag :", JSON.stringify(await fr.evaluate(async () => { const f = document.querySelector("#hero img"); const css = [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href).filter((h) => /taste/.test(h)); let a = null; try { a = (await (await fetch(css[0])).text()).includes("hero-paysage"); } catch (x) { a = String(x).slice(0, 60); } return { hero: document.querySelector("#hero")?.className, pos: f ? getComputedStyle(f).position : null, css, contient: a }; }).catch((e) => String(e).slice(0, 120))));
    let k = 0;
    for (let y = 0; y < Math.min(haut, 9000); y += vw.height, k++) {
      await fr.evaluate((yy) => scrollTo(0, yy), y); await p.waitForTimeout(1600);
      await p.screenshot({ path: `${DOSSIER}/${nom}-${String(k).padStart(2, "0")}.png` });
    }
    console.log("✓", nom, `(${k} écrans, ${haut} px)`);
    await c.close();
  }
}
// CONSTRUIRE=verif-offres : vérifie la grille de bout en bout avec un compte gratuit, SANS rien payer :
// formules renvoyées par le serveur, pages de paiement Stripe ouvertes (montants photographiés), refus attendus du compte gratuit
if (CONSTRUIRE === "verif-offres") {
  const E2 = "robot-gratuit@maisonravita.fr", M2 = crypto.randomBytes(18).toString("base64url");
  const [u2] = await q(`select id from auth.users where email = ${lit(E2)}`);
  await adminAuth(`users/${u2.id}`, "PUT", { password: M2 });
  const s2 = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: E2, password: M2 }) })).json();
  const [m2] = await q(`select m.workspace_id id from members m where m.user_id = ${lit(s2.user.id)} limit 1`);
  const w2 = m2.id;
  await q(`update workspaces set plan = 'essai', plan_status = 'trialing', pack_ends = null where id = ${lit(w2)}`);
  const appel = async (chemin, corps) => { const r = await fetch(`${SB}/functions/v1/${chemin}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${s2.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: w2, ...corps }) }); let j = {}; try { j = await r.json(); } catch { /* vide */ } return { status: r.status, j }; };
  const ok = (cond, txt) => console.log(cond ? "✓" : "✗", txt);
  // 1) Les formules en vente
  const pl = (await appel("k/plans", {})).j;
  const resume = (pl.plans ?? []).map((p) => `${p.key}:${p.label}:${p.periodes.map((x) => `${x.key}=${x.total}`).join("/")}`).join(" | ");
  console.log("formules :", resume);
  ok((pl.plans ?? []).length === 2, "2 formules en vente");
  ok(/explorer_pro:Essentiel:mois=9.99\/an=99.9/.test(resume), "Essentiel 9,99 €/mois et 99,90 €/an");
  ok(/lancer_pro:Pro:mois=24.99\/an=249.9/.test(resume), "Pro 24,99 €/mois et 249,90 €/an");
  ok(pl.couts?.video === 2 && pl.couts?.site === 30 && pl.couts?.saas === 60 && pl.couts?.modification === 1, "crédits : modif 1, vidéo 2, site 30, SaaS 60");
  // 2) Pages de paiement Stripe (ouvertes puis abandonnées : rien n'est payé)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" }); const page = await ctx.newPage();
  for (const [nom, chemin, corps, attendu] of [
    ["stripe-essentiel-mois", "k/billing-checkout", { plan: "explorer_pro", periode: "mois" }, /9,99/],
    ["stripe-essentiel-an", "k/billing-checkout", { plan: "explorer_pro", periode: "an" }, /99,90/],
    ["stripe-pro-mois", "k/billing-checkout", { plan: "lancer_pro", periode: "mois" }, /24,99/],
    ["stripe-pro-an", "k/billing-checkout", { plan: "lancer_pro", periode: "an" }, /249,90/],
    ["stripe-pack", "k/billing-demarrage", { choix: "explorer_pro" }, /9,99/],
    ["stripe-credits", "k/billing-recharge", { pack: "c20" }, /9,99/],
  ]) {
    const r = await appel(chemin, corps);
    if (!r.j?.url) { ok(false, `${nom} : pas de page de paiement (${r.status} ${String(r.j?.error ?? "").slice(0, 120)})`); continue; }
    await page.goto(r.j.url, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(3000);
    // Le robot tourne aux États-Unis : Stripe affiche des dollars, on repasse en euros (ce que voit un client en France)
    await page.getByText("EUR", { exact: true }).first().click({ timeout: 5000 }).catch(() => null); await page.waitForTimeout(2500);
    const txt = await page.locator("body").innerText().catch(() => "");
    ok(attendu.test(txt), `${nom} : montant ${attendu.source} affiché par Stripe`);
    await page.screenshot({ path: `${DOSSIER}/${nom}.png` });
  }
  await ctx.close();
  // 3) Ce que le compte gratuit ne doit PAS pouvoir faire
  const v = await appel("r/video-creer", { texte: "Une vidéo pour tester le refus du compte gratuit", format: "vertical" });
  ok(v.status === 402, `vidéo refusée au compte gratuit (${v.status})`);
  const li = (await appel("r/limites", {})).j;
  ok(li?.mois?.videos?.max === 0, "« Ton mois » : 0 vidéo comprise pour le gratuit");
  // 4) Ce que donne Essentiel (formule posée à la main le temps du test, sans abonnement Stripe), puis retour au gratuit
  await q(`update workspaces set plan = 'explorer_pro', plan_status = 'active' where id = ${lit(w2)}`);
  const le = (await appel("r/limites", {})).j;
  ok(le?.mois?.videos?.max === 5 && le?.mois?.modifier?.max === 30, `Essentiel : 30 modifications, 5 vidéos (${le?.mois?.modifier?.max}/${le?.mois?.videos?.max})`);
  await q(`update workspaces set plan = 'lancer_pro' where id = ${lit(w2)}`);
  const lp = (await appel("r/limites", {})).j;
  ok(lp?.mois?.videos?.max === 20 && lp?.mois?.modifier?.max === 100, `Pro : 100 modifications, 20 vidéos (${lp?.mois?.modifier?.max}/${lp?.mois?.videos?.max})`);
  await q(`update workspaces set plan = 'essai', plan_status = 'trialing' where id = ${lit(w2)}`);
}
// CONSTRUIRE=abonnement : la page Abonnement d'un compte sans formule (pack de démarrage + 4 formules) et les tarifs de l'accueil
// CONSTRUIRE=mon-site : l'accueil « Mon site » d'un compte qui a un site (chiffres des demandes, mise à jour du mois)
// CONSTRUIRE=parcours-site : le parcours complet d'un vrai client, de l'idée au site en ligne (IDEE = la phrase du client)
// 1. il écrit son idée  2. aperçu avec 3 modèles, textes réécrits pour lui  3. vue téléphone  4. « Construire »  5. site en ligne + espace gérant
// CONSTRUIRE=accueil-frappe : le champ d'idée qui s'écrit tout seul, une image toutes les 0,25 s pendant 14 s (pour un GIF)
if (CONSTRUIRE === "accueil-frappe") {
  for (const [nom, vp] of [["frappe", { width: 1440, height: 900 }], ["frappe-tel", { width: 390, height: 844 }]]) {
    const c = await browser.newContext({ viewport: vp, locale: "fr-FR" }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    const z = p.locator("#idee"); await z.scrollIntoViewIfNeeded().catch(() => null); await p.waitForTimeout(600);
    const boite = await z.boundingBox(); const clip = boite ? { x: Math.max(0, boite.x - 30), y: Math.max(0, boite.y - 30), width: Math.min(vp.width, boite.width + 60), height: boite.height + 120 } : undefined;
    for (let k = 0; k < (nom === "frappe" ? 56 : 24); k++) { await p.screenshot({ path: `${DOSSIER}/${nom}-${String(k).padStart(2, "0")}.png`, clip }).catch(() => null); await p.waitForTimeout(250); }
    await p.screenshot({ path: `${DOSSIER}/${nom}-page.png` }).catch(() => null);
    console.log("✓", nom, "·", await z.getAttribute("placeholder")); await c.close();
  }
}
// CONSTRUIRE=accueil-idee : le champ d'idée de l'accueil avec une phrase tapée (« Comment ça marche », étape 1), en haute définition
if (CONSTRUIRE === "accueil-idee") {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await p.waitForTimeout(1500);
  const z = p.locator("#idee"); await z.scrollIntoViewIfNeeded().catch(() => null);
  await z.fill(process.env.IDEE && process.env.IDEE !== "0" ? process.env.IDEE : "Le site de mon agence d'architecture d'intérieur à Annecy, avec ma méthode et mes réalisations");
  await p.getByRole("radio", { name: "Site web" }).click().catch(() => null);
  await p.locator("#idee").blur().catch(() => null); await p.mouse.move(5, 5); await p.waitForTimeout(900);
  const f = await p.locator("form:has(#idee)").boundingBox(); const aide = await p.locator(".hero-aide").first().boundingBox();
  if (f) { const bas = aide ? aide.y + aide.height : f.y + f.height; await p.screenshot({ path: `${DOSSIER}/accueil-idee.png`, clip: { x: Math.max(0, f.x - 44), y: Math.max(0, f.y - 44), width: f.width + 88, height: bas - f.y + 88 } }); }
  console.log("✓ accueil-idee", !!f); await c.close();
}
// CONSTRUIRE=accueil-section : une section de l'accueil (IDEE = son id) photographiée écran par écran en défilant, menu compris
if (CONSTRUIRE === "accueil-section") {
  const id = String(process.env.IDEE || "comment").replace(/[^a-z0-9-]/g, "");
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(1500);
  const y0 = await p.evaluate((i) => { const e = document.getElementById(i); return e ? e.getBoundingClientRect().top + scrollY : null; }, id);
  const h = await p.evaluate((i) => document.getElementById(i)?.offsetHeight ?? 0, id);
  if (y0 != null) for (let k = 0, y = y0; y < y0 + h && k < 8; k++, y += 760) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(1600); await p.screenshot({ path: `${DOSSIER}/section-${k}.png` }); }
  console.log("✓ accueil-section", id, y0, h); await c.close();
}
// CONSTRUIRE=app-web (IDEE = slugs séparés par des virgules) : une app web publiée, utilisée comme un visiteur, sur ordinateur et
// téléphone : erreurs de la page, champs remplis, bouton principal cliqué, résultat photographié.
if (CONSTRUIRE === "app-web") {
  const slugs = String(process.env.IDEE || "").split(",").map((x) => x.trim().replace(/[^a-z0-9-]/g, "")).filter(Boolean); let total = 0;
  for (const slug of slugs) for (const [nom, vp] of [["ordi", { width: 1440, height: 900 }], ["tel", { width: 390, height: 844, isMobile: true, hasTouch: true }]]) {
    const c = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, locale: "fr-FR" }); const p = await c.newPage();
    const err = []; p.on("pageerror", (e) => err.push("JS " + e.message.slice(0, 140))); p.on("response", (r) => { if (r.status() >= 500) err.push(r.status() + " " + new URL(r.url()).pathname); });
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch((e) => err.push("chargement " + e.message.slice(0, 80))); await p.waitForTimeout(6000);
    let f = p.mainFrame(); while (f.childFrames().length) f = f.childFrames()[0];
    await p.screenshot({ path: `${DOSSIER}/web-${slug}-${nom}-1.png` });
    const r = await f.evaluate(() => {
      const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
      const champs = [...document.querySelectorAll("main input, main select, main textarea, #root input, #root select, #root textarea")].filter(vis);
      let n = 0; for (const x of champs) { const t = (x.type || "").toLowerCase(); if (x.tagName === "SELECT") { if (x.options.length > 1) { x.selectedIndex = 1; n++; } } else if (["number", "range"].includes(t)) { x.value = String(Math.max(Number(x.min) || 0, 25)); n++; } else if (t === "checkbox" || t === "radio") { if (!x.checked) x.click(); n++; } else if (t === "email") { x.value = "visiteur@exemple.fr"; n++; } else if (t === "date") { x.value = new Date(Date.now() + 864e5 * 3).toISOString().slice(0, 10); n++; } else if (t === "tel") { x.value = "0612345678"; n++; } else if (!["hidden", "file", "submit", "button", "password"].includes(t)) { x.value = "Test du robot"; n++; }
        x.dispatchEvent(new Event("input", { bubbles: true })); x.dispatchEvent(new Event("change", { bubbles: true })); }
      const texteAvant = document.body.innerText.length;
      const btn = [...document.querySelectorAll("button, a.btn, [role=button]")].filter(vis).find((b) => /calcul|estim|convert|simul|valider|envoyer|obtenir|voir|résultat|lancer|générer|commencer|réserver|ajouter|go/i.test(b.innerText)) || [...document.querySelectorAll("main button, #root button")].filter(vis)[0];
      if (btn) btn.click();
      return { champs: champs.length, remplis: n, bouton: btn ? btn.innerText.trim().slice(0, 40) : null, texteAvant, deborde: document.documentElement.scrollWidth > innerWidth + 2 };
    }).catch((e) => ({ erreur: e.message.slice(0, 100) }));
    await p.waitForTimeout(2500);
    const apres = await f.evaluate(() => document.body.innerText.length).catch(() => 0);
    await p.screenshot({ path: `${DOSSIER}/web-${slug}-${nom}-2.png` });
    const ko = [...err, ...(r.erreur ? ["page " + r.erreur] : []), ...(r.deborde ? ["la page déborde en largeur"] : []), ...(!r.bouton ? ["aucun bouton trouvé"] : [])];
    total += ko.length;
    console.log(`${ko.length ? "✗" : "✓"} ${slug} (${nom}) : ${r.champs ?? "?"} champs, ${r.remplis ?? "?"} remplis, bouton « ${r.bouton ?? "—"} », texte ${r.texteAvant ?? "?"} → ${apres}${ko.length ? " ; " + ko.join(" ; ") : ""}`);
    await c.close();
  }
  console.log(`BILAN : ${total} problème(s)`); process.exit(0);
}
// CONSTRUIRE=page-tel : le premier écran d'une app publiée, sur téléphone (IDEE = slug), en haute définition
if (CONSTRUIRE === "page-tel") {
  const slug = String(process.env.IDEE || "").replace(/[^a-z0-9-]/g, "");
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await p.waitForTimeout(7000);
  // Page entière (jusqu'à 3 000 px) pour qu'elle puisse défiler dans le téléphone
  let f = p.frames().find((x) => x !== p.mainFrame()) ?? p.mainFrame();
  for (let y = 0; y < 3200; y += 400) { await f.evaluate((v) => scrollTo(0, v), y).catch(() => null); await p.waitForTimeout(200); }
  await f.evaluate(() => { scrollTo(0, 0); document.querySelectorAll("*").forEach((e) => { const s = getComputedStyle(e); if (s.position === "fixed" || s.position === "sticky") e.style.position = "absolute"; }); }).catch(() => null);
  const Ht = Math.min(3000, await f.evaluate(() => document.documentElement.scrollHeight).catch(() => 844));
  await p.setViewportSize({ width: 390, height: Ht }); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${DOSSIER}/page-tel.png` }); console.log("✓ page-tel", slug, Ht); await c.close();
}
// CONSTRUIRE=page-longue : la page entière d'un site (IDEE = son slug) en une image, et la place de chaque bloc
// (sections, cartes, titres, boutons, images) pour la vidéo « Vitrine 3D »
// CONSTRUIRE=objets-3d : les objets flottants de la vidéo Vitrine 3D (IDEE = le métier, scripts/objets3d/<métier>.mjs), détourés
// CONSTRUIRE=video-accueil : la tuile d'une vidéo modèle (IDEE = son fichier) dans le défilé de l'accueil
if (CONSTRUIRE === "video-accueil") {
  const nomV = String(process.env.IDEE || "").replace(/[^a-z0-9-]/g, "");
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(2000);
  const v = p.locator(`video:has(source[src*="${nomV}"]), video[src*="${nomV}"], img[src*="${nomV}"]`).first();
  console.log("tuile trouvée :", await v.count());
  await p.evaluate(() => document.querySelectorAll(".modeles-piste").forEach((x) => (x.style.animationPlayState = "paused")));
  await v.scrollIntoViewIfNeeded().catch(() => null);
  await p.evaluate((n) => { const e = document.querySelector(`video source[src*="${n}"]`)?.closest("video") ?? document.querySelector(`video[src*="${n}"]`); const piste = e?.closest(".modeles-piste"); if (e && piste) { const b = e.getBoundingClientRect(); piste.style.transform = `translateX(${-(b.left - piste.getBoundingClientRect().left) + 200}px)`; } }, nomV);
  await p.waitForTimeout(4500);
  await p.screenshot({ path: `${DOSSIER}/video-accueil.png` });
  console.log("✓ video-accueil", await v.evaluate((x) => x.tagName + " " + (x.readyState ?? "")).catch(() => "?")); await c.close();
}
// CONSTRUIRE=vitrine3d : le vrai parcours dans la page Vidéo (IDEE = l'espace du membre) : bouton « Filmer mon site en 3D »,
// photo de la page, objets du métier, aperçu qui tourne, puis le téléchargement de la vidéo, gardé tel quel
if (CONSTRUIRE === "vitrine3d") {
  const wsV = String(process.env.IDEE || "").replace(/[^a-f0-9-]/g, "");
  const { ctx, page } = await ouvrir(wsV, {}, { acceptDownloads: true });
  const t0 = Date.now(); const et = (x) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s] ${x}`);
  page.on("console", (m) => { if (m.type() === "error" || /vitrine3d/.test(m.text())) et("console : " + m.text().slice(0, 240)); });
  await page.goto(`${SITE}/?c=${t0}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(5000);
  await page.screenshot({ path: `${DOSSIER}/v3d-0-page-video.png` });
  const carte = page.getByRole("button", { name: /Filmer .* en 3D/ });
  if (!(await carte.count())) { console.log("✗ carte Vitrine 3D absente :", (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 300)); }
  else {
    await carte.first().click(); et("clic : Filmer en 3D");
    await page.waitForTimeout(4000); await page.screenshot({ path: `${DOSSIER}/v3d-1-preparation.png` });
    await page.locator("[data-vitrine3d] canvas").waitFor({ timeout: 180000 }).then(() => et("aperçu prêt"), () => console.log("✗ pas d'aperçu :", ""));
    const msg = await page.locator('[role=dialog]').innerText().catch(() => ""); if (/n'a pas|trop de temps|impossible|erreur/i.test(msg)) console.log("✗ message :", msg.replace(/\s+/g, " ").slice(0, 300));
    for (const k of [1, 2, 3]) { await page.waitForTimeout(2500); await page.screenshot({ path: `${DOSSIER}/v3d-2-apercu-${k}.png` }); }
    const dl = page.waitForEvent("download", { timeout: 600000 });
    await page.getByRole("button", { name: /Télécharger la vidéo/ }).click().catch((e) => console.log("✗ bouton télécharger", e.message)); et("export lancé");
    const d = await dl.catch((e) => { console.log("✗ pas de téléchargement", e.message); return null; });
    if (d) { const nomF = d.suggestedFilename(); await d.saveAs(`${DOSSIER}/v3d-video-${nomF.endsWith(".webm") ? "export.webm" : "export.mp4"}`); et(`vidéo téléchargée : ${nomF}`); }
  }
  await ctx.close();
}
// CONSTRUIRE=film-site : un film Showreel ou Lancement fait depuis la page Vidéo (IDEE = « espace:style »), aperçu photographié
if (CONSTRUIRE === "film-site") {
  const [wsF, styleF = "lancement"] = String(process.env.IDEE || "").split(":");
  const { ctx, page } = await ouvrir(wsF.replace(/[^a-f0-9-]/g, ""));
  const t0 = Date.now(); const et = (x) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s] ${x}`);
  page.on("pageerror", (e) => et("erreur : " + e.message.slice(0, 200))); page.on("console", (m) => { if (m.type() === "error") et("console : " + m.text().slice(0, 200)); });
  await page.goto(`${SITE}/?c=${t0}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(5000);
  await page.screenshot({ path: `${DOSSIER}/film-0-page-video.png` });
  const b = page.getByRole("button", { name: new RegExp(`Nouveau · ${{ showreel: "Showreel", typo: "Typo cinétique" }[styleF] ?? "Lancement"}`) });
  if (!(await b.count())) console.log("✗ carte absente");
  else {
    await b.first().click(); et("clic");
    await page.locator("[role=dialog] canvas").waitFor({ timeout: 150000 }).then(() => et("aperçu prêt"), async () => console.log("✗ pas d'aperçu :", (await page.locator("[role=dialog]").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 300)));
    for (const k of [1, 2, 3, 4]) { await page.waitForTimeout(k === 1 ? 2500 : 4500); await page.screenshot({ path: `${DOSSIER}/film-${k}.png` }); }
  }
  await ctx.close();
}
// CONSTRUIRE=page-membre : une page de l'espace membre (IDEE = « espace:route »), photographiée écran par écran
if (CONSTRUIRE === "page-membre") {
  const [wsP, route = "abonnement"] = String(process.env.IDEE || "").split(":");
  const { ctx, page } = await ouvrir(wsP.replace(/[^a-f0-9-]/g, ""));
  page.on("pageerror", (e) => console.log("   erreur :", e.message.slice(0, 200)));
  await page.goto(`${SITE}/?c=${Date.now()}#/${route.replace(/[^a-z0-9/-]/g, "")}`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null); await page.waitForTimeout(1200); await page.screenshot({ path: `${DOSSIER}/membre-debut.png` }); await page.waitForTimeout(5000);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let k = 0, y = 0; y < h && k < 6; k++, y += 800) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(900); await page.screenshot({ path: `${DOSSIER}/membre-${k}.png` }); }
  console.log("✓ page-membre", route, h); await ctx.close();
}
// CONSTRUIRE=relais (IDEE = « espace:app ») : une demande que le moteur sans IA ne sait pas faire part seule vers l'IA

// CONSTRUIRE=domaine (7 déc. 2026) : un vrai nom de domaine branché comme un client Pro (DOMAINE=test.noxai.fr, IDEE=ws:app),
// vérifié jusqu'au branchement, puis le site ouvert sur ce domaine comme un visiteur
if (CONSTRUIRE === "domaine") {
  const [wsC, appC] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const dom = String(process.env.DOMAINE || "").toLowerCase().replace(/[^a-z0-9.-]/g, "");
  const appelR = async (corps) => { const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: wsC, app_id: appC, ...corps }) }); return [r.status, await r.json().catch(() => ({}))]; };
  const [s1, j1] = await appelR({ quoi: "domaine", domaine: dom });
  console.log(`DOMAINE ajout : ${s1} ${JSON.stringify(j1).slice(0, 400)}`);
  let st = j1.statut;
  for (let k = 0; k < 20 && s1 === 200 && st !== "ok"; k++) { await new Promise((r) => setTimeout(r, 30000)); const [s2, j2] = await appelR({ quoi: "domaine-verifier" }); st = j2.statut; console.log(`DOMAINE vérif ${k + 1} : ${s2} ${st}`); }
  const { ctx, page } = await ouvrir(wsC, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsC, id: appC } });
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(6000);
  await page.screenshot({ path: `${DOSSIER}/domaine-reglages.jpg`, type: "jpeg", quality: 80, fullPage: true }); await ctx.close();
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  let code = null; for (let k = 0; k < 10; k++) { const r = await p.goto(`https://${dom}/?c=${Date.now()}`, { waitUntil: "load", timeout: 45000 }).catch((e) => (console.log("DOMAINE ouverture :", e.message.slice(0, 120)), null)); code = r?.status() ?? null; if (code === 200) break; await p.waitForTimeout(30000); }
  await p.waitForTimeout(9000);
  console.log(`DOMAINE visite https://${dom} : ${code} · titre « ${await p.title().catch(() => "?")} » · ${(await p.evaluate(() => document.body.innerText).catch(() => "")).replace(/\s+/g, " ").slice(0, 200)}`);
  await p.screenshot({ path: `${DOSSIER}/domaine-site.jpg`, type: "jpeg", quality: 80 }); await c.close();
}
if (CONSTRUIRE === "relais") {
  const [wsC, appC] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const debut = new Date().toISOString();
  const { ctx, page } = await ouvrir(wsC, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsC, id: appC } });
  const versIA = []; page.on("request", (r) => { if (/\/r\/(saas-app-modifier|saas-app-plan)\b/.test(r.url())) versIA.push(new URL(r.url()).pathname); });
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  const fil = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const z = page.locator("textarea").last(), t = "Ajoute une section avec un petit jeu où le visiteur devine sa coupe idéale en trois questions";
  const m0 = Number((await q(`select count(*) n from activity where workspace_id = ${lit(wsC)} and kind = 'modifier_app' and created_at >= date_trunc('month', now())`))[0].n);
  await z.fill(t); await z.press("Enter"); await page.waitForTimeout(1500); for (let k = 0; k < 10 && (await z.inputValue()) === t; k++) { await page.waitForTimeout(2000); await z.press("Enter"); }
  await page.waitForTimeout(20000); await page.screenshot({ path: `${DOSSIER}/relais-1.png` });
  for (let k = 0; k < 36 && !/Modification écrite|C'est dans ton brouillon|regarde l'aperçu|n'a pas pu|erreur/i.test((await fil()).slice(-1500)); k++) await page.waitForTimeout(5000);
  await page.waitForTimeout(3000); await page.screenshot({ path: `${DOSSIER}/relais-2.png` });
  const [s8] = await q(`select (select count(*) from ai_usage where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) ia, (select count(*) from activity where workspace_id = ${lit(wsC)} and kind = 'modifier_app' and created_at >= date_trunc('month', now())) mods`);
  console.log(versIA.length ? `✓ relais vers l'IA sans clic : ${versIA.join(", ")} ; appels IA ${s8.ia} ; modifications du mois ${m0} → ${s8.mods}` : `✗ aucune demande vers l'IA (${(await fil()).slice(-300)})`);
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=conversation-video (IDEE = « espace:app ») : vidéo créée et retouchée depuis le chat, export MP4, bouton de paiement, sans IA
if (CONSTRUIRE === "conversation-video") {
  const [wsC, appC] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const debut = new Date().toISOString();
  const { ctx, page } = await ouvrir(wsC, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsC, id: appC } });
  const versIA = []; page.on("request", (r) => { if (/\/r\/(saas-app-modifier|saas-app-plan|video-retouche)\b/.test(r.url())) versIA.push(new URL(r.url()).pathname); });
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  const fil = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const attendre = async () => { await page.waitForTimeout(4000); for (let k = 0; k < 40 && /J'applique…/.test(await fil()); k++) await page.waitForTimeout(1000); await page.waitForTimeout(2500); };
  const dire = async (t) => { const z = page.locator("textarea").last(); await z.fill(t); await z.press("Enter"); await page.waitForTimeout(1500); for (let k = 0; k < 10 && (await z.inputValue()) === t; k++) { await page.waitForTimeout(2000); await z.press("Enter"); } await attendre(); const a = await fil(); const r = a.slice(a.lastIndexOf(t) + t.length).trim().slice(0, 260); console.log(`   « ${t} » → ${r}`); return r; };
  const photo = async (n) => { await page.waitForTimeout(800); await page.screenshot({ path: `${DOSSIER}/convv-${n}.png` }); };
  const derniere = async () => (await q(`select id, format, script from saas_videos where workspace_id = ${lit(wsC)} and app_id is null and at >= ${lit(debut)} order by at desc limit 1`))[0];
  const nbVideos = async () => Number((await q(`select count(*) n from saas_videos where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}`))[0].n);
  const specAvant = (await q(`select spec::text s from saas_apps where id = ${lit(appC)}`))[0].s;
  try {
    await dire("Mets un bouton pour payer l'acompte de 30 €."); await photo("1-acompte");
    const specApres = (await q(`select spec::text s from saas_apps where id = ${lit(appC)}`))[0].s;
    console.log(specApres === specAvant ? "✓ acompte : Stripe non branché, rien ajouté (guidage)" : "✗ acompte : le site a changé");
    await dire("Fais une pub verticale pour Chez Léa, mets la coupe à 45 € en avant."); await photo("2-video-creee");
    let v = await derniere(); console.log(v && v.script.sans_ia && v.script.scenes.some((x) => /45 €/.test(x.texte ?? "")) ? `✓ vidéo créée sans IA : ${v.script.scenes.length} scènes, ${v.format}, scène prix « ${v.script.scenes.find((x) => /45 €/.test(x.texte ?? "")).texte} »` : `✗ vidéo : ${JSON.stringify(v?.script?.scenes?.map((x) => x.texte))}`);
    await dire("Termine exactement par « Prends rendez-vous »."); v = await derniere(); console.log(v.script.scenes.at(-1).texte === "Prends rendez-vous" ? "✓ dernière scène « Prends rendez-vous » (timeline enregistrée)" : `✗ fin : ${v.script.scenes.at(-1).texte}`);
    await dire("Je veux dix secondes pile pour une story."); v = await derniere(); const tot = v.script.scenes.reduce((a, x) => a + Number(x.duree), 0); console.log(Math.abs(tot - 10) < 0.011 ? `✓ timeline : ${tot.toFixed(2)} s` : `✗ timeline : ${tot} s`); await photo("3-dix-secondes");
    // L'export depuis le chat : le fichier téléchargé est relu (durée, dimensions) par ffprobe
    const tel = page.waitForEvent("download", { timeout: 240000 });
    await page.getByRole("button", { name: /Exporter le MP4/ }).last().click();
    const dl = await tel; const chemin = `${DOSSIER}/export-chat.${(dl.suggestedFilename().split(".").pop() || "mp4")}`; await dl.saveAs(chemin); await page.waitForTimeout(3000); await photo("4-export");
    const { execSync } = await import("node:child_process");
    const sonde = (x) => { try { return execSync(`ffprobe -v error -show_entries format=duration:stream=codec_type,width,height -of json "${chemin}"`).toString(); } catch (e) { return "ffprobe : " + e.message.slice(0, 100); } };
    const p = sonde(); let info = {}; try { const j = JSON.parse(p); info = { duree: Number(j.format.duration), largeur: j.streams.find((x) => x.codec_type === "video")?.width, hauteur: j.streams.find((x) => x.codec_type === "video")?.height, son: j.streams.some((x) => x.codec_type === "audio") }; } catch { info = { brut: p }; }
    console.log(Math.abs(info.duree - 10) <= 0.06 && info.largeur === 1080 && info.hauteur === 1920 ? `✓ MP4 exporté depuis le chat : ${JSON.stringify(info)}` : `✗ MP4 : ${JSON.stringify(info)}`);
    await dire("Passe en carré pour le feed Instagram."); v = await derniere(); console.log(v.format === "carre" ? "✓ format carré enregistré" : `✗ format ${v.format}`);
    await page.getByRole("button", { name: /Voir la vidéo/ }).last().click(); await page.waitForTimeout(9000); await photo("5-onglet-videos");
    const [s8] = await q(`select (select count(*) from ai_usage where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) ia, (select coalesce(sum(delta), 0) from credits where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) credits`);
    console.log(`versions de vidéo créées : ${await nbVideos()}`);
    console.log(!versIA.length && Number(s8.ia) === 0 ? `✓ aucune demande envoyée à l'IA (crédits : ${s8.credits})` : `✗ IA ${versIA.join(",")}/${s8.ia}`);
  } catch (e) { console.log("✗ arrêt :", e.message); await photo("erreur"); }
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=conversation (IDEE = « espace:app ») : questions, suites, corrections et phrases composées dans le vrai chat, sans IA
if (CONSTRUIRE === "conversation") {
  const [wsC, appC] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const debut = new Date().toISOString();
  const { ctx, page } = await ouvrir(wsC, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsC, id: appC } });
  const versIA = []; page.on("request", (r) => { if (/\/r\/(saas-app-modifier|saas-app-plan|video|motion|generer|ia)\b/.test(r.url())) versIA.push(new URL(r.url()).pathname); });
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  const fil = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const attendre = async () => { await page.waitForTimeout(4000); for (let k = 0; k < 30 && /J'applique…/.test(await fil()); k++) await page.waitForTimeout(1000); await page.waitForTimeout(3500); };
  const dire = async (t) => { const z = page.locator("textarea").last(); await z.fill(t); await z.press("Enter"); await page.waitForTimeout(1500); for (let k = 0; k < 10 && (await z.inputValue()) === t; k++) { await page.waitForTimeout(2000); await z.press("Enter"); } await attendre(); const a = await fil(); const r = a.slice(a.lastIndexOf(t) + t.length).trim().slice(0, 300); console.log(`   « ${t} » → ${r}`); return r; };
  const photo = async (n) => { await page.waitForTimeout(800); await page.screenshot({ path: `${DOSSIER}/conv-${n}.png` }); };
  const cadre = async () => { let f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (f && f.childFrames().length) f = f.childFrames()[0]; return f; };
  const lire = async (fnc) => { const f = await cadre(); return f ? f.evaluate(fnc).catch((e) => "err " + e.message) : "pas de cadre"; };
  const specDe = async () => (await q(`select spec::text s, version from saas_apps where id = ${lit(appC)}`))[0];
  try {
    const s0 = await specDe();
    let r = await dire("Pourquoi personne ne réserve sur mon site ?"); await photo("1-question-reservations");
    r = await dire("Si j'enlève la partie tarifs, qu'est-ce qui va casser ?"); await photo("2-question-consequence");
    const s1 = await specDe(); console.log(s1.version === s0.version ? "✓ questions : rien modifié" : `✗ questions : version ${s0.version} → ${s1.version}`);
    r = await dire("Fais une pub verticale pour Chez Léa"); await photo("3-video");
    r = await dire("Mets « Voir et réserver » sur le bouton Prendre rendez-vous du salon et place-le après la photo."); await photo("4-compose");
    const h4 = await lire(() => { const s = document.querySelector("#salon"); if (!s) return "pas de #salon"; const h = s.innerHTML; return { texte: /Voir et réserver/.test(s.innerText), apres: h.indexOf("<img") < h.indexOf("Voir et réserver") }; });
    console.log("   salon :", JSON.stringify(h4));
    r = await dire("Ajoute une page Contact, relie-la au bouton du haut et montre-moi le résultat sur mobile avant de publier."); await photo("5-page-lien-mobile");
    const s5 = await specDe(); console.log(/#page:contact/.test(s5.s) ? "✓ bouton relié à la page Contact" : "✗ lien Contact absent");
    r = await dire("mets le bouton Voir les prestations en rouge"); r = await dire("agrandis le bouton Voir les prestations"); await photo("6a-rouge-grand");
    r = await dire("Annule juste le changement de couleur, garde le reste"); await photo("6b-couleur-annulee");
    const [s8] = await q(`select (select count(*) from ai_usage where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) ia, (select count(*) from credits where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) credits`);
    console.log(!versIA.length && Number(s8.ia) === 0 && Number(s8.credits) === 0 ? "✓ aucune demande envoyée à l'IA, aucun crédit" : `✗ IA ${versIA.join(",")}/${s8.ia}, crédits ${s8.credits}`);
  } catch (e) { console.log("✗ arrêt :", e.message); await photo("erreur"); }
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=sauvegarde (9 déc. 2026) : copie de tous les projets (contenu, version publiée, brouillon, version) HORS de la base,
// dans un artefact privé du dépôt (90 jours), avec l'empreinte de chaque projet calculée par la base pour vérifier la copie.
if (CONSTRUIRE === "sauvegarde") {
  fs.mkdirSync("sauvegarde", { recursive: true });
  const ids = (await q(`select id from saas_apps order by id`)).map((x) => x.id), lignes = [];
  for (let k = 0; k < ids.length; k += 25) {
    const lot = ids.slice(k, k + 25).map(lit).join(",");
    lignes.push(...await q(`select id, workspace_id, slug, version, maj, spec, publie, brouillon, md5(spec::text) empreinte_spec, md5(coalesce(publie::text, '')) empreinte_publie from saas_apps where id in (${lot}) order by id`));
  }
  const zlib = await import("node:zlib");
  const corps = JSON.stringify({ date: new Date().toISOString(), projets: lignes });
  fs.writeFileSync("sauvegarde/projets.json.gz", zlib.gzipSync(corps));
  const resume = { date: new Date().toISOString(), projets: lignes.length, octets: corps.length, empreintes: lignes.map((x) => [x.id, x.version, x.empreinte_spec, x.empreinte_publie]) };
  fs.writeFileSync("sauvegarde/resume.json", JSON.stringify(resume));
  console.log(`✓ sauvegarde : ${lignes.length} projets sur ${ids.length}, ${Math.round(corps.length / 1024)} Ko (non compressé)`);
  process.exit(lignes.length === ids.length ? 0 : 1);
}
// CONSTRUIRE=sauvegarde-base (9 déc. 2026) : copie HORS de la base des séries de l'Explorer (notoriété, visibilité) avant de
// les ranger par mois. Chaque jour est vérifié : nombre de lignes et empreinte calculée par la base = empreinte recalculée ici.
if (CONSTRUIRE === "sauvegarde-base") {
  fs.mkdirSync("sauvegarde", { recursive: true });
  const zlib = await import("node:zlib"), crypto2 = await import("node:crypto");
  const txt = (v) => (v === null || v === undefined ? "" : String(v));
  const tables = { saas_notoriete: ["rang", "sous_reseaux"], saas_visibilite: ["visiteurs", "autorite", "pubs_actives", "rang_web"] };
  const resume = { date: new Date().toISOString(), tables: {} }; let bon = true;
  for (const [t, cols] of Object.entries(tables)) {
    const jours = (await q(`select jour::text j, count(*)::int n from public.${t} group by jour order by jour`));
    const csv = ["saas_id,jour," + cols.join(",")]; let total = 0, ecarts = 0;
    for (const { j, n } of jours) {
      const expr = cols.map((c) => `coalesce(${c}::text, '')`).join(" || ',' || ");
      const rangs = await q(`select saas_id, ${cols.map((c) => c + "::text " + c).join(", ")} from public.${t} where jour = '${j}' order by saas_id`);
      const [{ e }] = await q(`select md5(string_agg(saas_id::text || ',' || ${expr}, ';' order by saas_id)) e from public.${t} where jour = '${j}'`);
      const local = crypto2.createHash("md5").update(rangs.map((x) => x.saas_id + "," + cols.map((c) => txt(x[c])).join(",")).join(";")).digest("hex");
      if (rangs.length !== n || local !== e) ecarts++;
      for (const x of rangs) csv.push(x.saas_id + "," + j + "," + cols.map((c) => txt(x[c])).join(","));
      total += rangs.length;
    }
    fs.writeFileSync(`sauvegarde/${t}.csv.gz`, zlib.gzipSync(csv.join("\n") + "\n"));
    const attendu = jours.reduce((a, x) => a + x.n, 0);
    resume.tables[t] = { lignes: total, attendu, jours: jours.length, jours_en_ecart: ecarts };
    console.log(`${total === attendu && !ecarts ? "✓" : "✗"} ${t} : ${total} lignes sur ${attendu}, ${jours.length} jours, ${ecarts} jour(s) en écart`);
    if (total !== attendu || ecarts) bon = false;
  }
  fs.writeFileSync("sauvegarde/resume.json", JSON.stringify(resume, null, 1));
  process.exit(bon ? 0 : 1);
}
// CONSTRUIRE=sauvegarde-dgfip (9 déc. 2026) : copie HORS de la base de dgfip_sci avant sa suppression (une ligne JSON par
// SCI). Vérifiée en relisant le fichier écrit : chaque paquet relu a la même empreinte que celle calculée par la base.
// Restauration : insert into dgfip_sci select * from json_populate_record(null::dgfip_sci, <ligne>::json).
if (CONSTRUIRE === "sauvegarde-dgfip") {
  fs.mkdirSync("sauvegarde", { recursive: true });
  const zlib = await import("node:zlib"), crypto2 = await import("node:crypto");
  const [{ n: attendu }] = await q(`select count(*)::int n from public.dgfip_sci`);
  const paquets = []; let dernier = "", lignes = [];
  for (;;) {
    const r = await q(`select siren, row_to_json(d)::text j from public.dgfip_sci d where siren > ${lit(dernier)} order by siren limit 20000`);
    if (!r.length) break;
    const [{ e }] = await q(`select md5(string_agg(row_to_json(d)::text, E'\\n' order by siren)) e from public.dgfip_sci d where siren > ${lit(dernier)} and siren <= ${lit(r[r.length - 1].siren)}`);
    paquets.push({ n: r.length, e }); lignes.push(...r.map((x) => x.j)); dernier = r[r.length - 1].siren;
  }
  fs.writeFileSync("sauvegarde/dgfip_sci.jsonl.gz", zlib.gzipSync(lignes.join("\n") + "\n"));
  // Relecture du fichier écrit
  const relu = zlib.gunzipSync(fs.readFileSync("sauvegarde/dgfip_sci.jsonl.gz")).toString("utf8").split("\n").filter(Boolean);
  let k = 0, ecarts = 0;
  for (const p of paquets) { const part = relu.slice(k, k + p.n); k += p.n; if (crypto2.createHash("md5").update(part.join("\n")).digest("hex") !== p.e) ecarts++; }
  const json = relu.every((l) => { try { return !!JSON.parse(l).siren; } catch { return false; } });
  fs.writeFileSync("sauvegarde/resume.json", JSON.stringify({ date: new Date().toISOString(), attendu, relu: relu.length, paquets: paquets.length, paquets_en_ecart: ecarts, json_valide: json }, null, 1));
  const bon = relu.length === attendu && !ecarts && json;
  console.log(`${bon ? "✓" : "✗"} dgfip_sci : ${relu.length} lignes relues sur ${attendu}, ${paquets.length} paquets, ${ecarts} en écart, JSON ${json ? "valide" : "invalide"}`);
  process.exit(bon ? 0 : 1);
}
// CONSTRUIRE=studio-reel (10 déc. 2026) : le studio en vrai, sur une copie isolée de Crousty One. Chaque geste et chaque phrase
// sont vérifiés DANS LA BASE, avec le délai mesuré entre l'action et l'enregistrement.
if (CONSTRUIRE === "studio-reel") {
  const wsT = await creerEspace("Robot studio réel " + new Date().toISOString().slice(0, 16));
  await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsT)}`);
  const slugT = "crousty-reel-" + crypto.randomBytes(2).toString("hex");
  const [src] = await q(`select id, slug from saas_apps where slug like 'crousty-one-%' and spec->>'type' = 'site' and statut not in ('erreur','retire') and (spec->'site'->'page'->'sections') is not null and (spec->'site'->>'moteur') is null order by maj desc limit 1`);
  if (!src) { console.log("✗ aucune construction de Crousty One à copier"); process.exit(1); }
  await q(`with s as (select * from saas_apps where id = ${lit(src.id)}),
    p as (insert into saas_projets select (jsonb_populate_record(null::saas_projets, to_jsonb(x) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(wsT)}))).* from saas_projets x where x.id = (select projet_id from s) returning id)
    insert into saas_apps select (jsonb_populate_record(null::saas_apps, to_jsonb(a) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(wsT)}, 'projet_id', (select id from p), 'slug', ${lit(slugT)}, 'domaine', null, 'domaine_statut', null, 'publie', null, 'version', 1,
      'spec', jsonb_set(a.spec, '{site,moteur}', '"central"')))).* from s a`);
  const [appT] = await q(`select id from saas_apps where slug = ${lit(slugT)}`);
  console.log(`copie isolée : ${slugT} (depuis ${src.slug}), espace ${wsT}`);
  const { ctx } = await ouvrir(wsT, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsT, id: appT.id } }, { deviceScaleFactor: 2 });
  const cap = async (page, n) => { await page.waitForTimeout(600); await page.screenshot({ path: `${DOSSIER}/reel-${n}.png` }); console.log("  capture", n); };
  const cadre = async (page) => { let f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (f && f.childFrames().length) f = f.childFrames()[0]; return f; };
  const ok = (c, m) => console.log(`${c ? "✓" : "✗"} ${m}`);
  const etat = async () => (await q(`select version, spec->'site'->'styles' styles, spec->'site'->'page'->'sections' sections from saas_apps where id = ${lit(appT.id)}`))[0];
  const regle = async (bx, media = "tout") => ((await etat()).styles ?? []).find((x) => x.bx === bx && (x.media ?? "tout") === media)?.css ?? {};
  const attendre = async (v, t0) => { for (let k = 0; k < 100; k++) { const e = await etat(); if (Number(e.version) >= v) return ((Date.now() - t0) / 1000).toFixed(1); await new Promise((r) => setTimeout(r, 300)); } return null; };
  const delais = [];
  const mesure = async (nom, v, t0) => { const d = await attendre(v, t0); delais.push([nom, d]); console.log(`  ${nom} → enregistré en ${d ?? "plus de 30"} s`); return d; };
  try {
    const A = await ctx.newPage(); A.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160)));
    await A.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null);
    for (let k = 0; k < 160; k++) { const g = await cadre(A); if (g && (await g.locator("h1").count().catch(() => 0))) break; await A.waitForTimeout(250); }
    await A.waitForTimeout(3000);
    const champTaille = A.locator('aside[aria-label="Propriétés"] input[aria-label="Taille du texte"]');
    const choisirH1 = async () => { const f = await cadre(A); await f?.locator("h1").first().click({ force: true }).catch(() => null); await A.waitForTimeout(1200); return (await champTaille.count()) > 0; };
    ok(await choisirH1(), "clic sur le titre dans le canevas : ses propriétés s'affichent");
    const bx = await (await cadre(A))?.evaluate(() => document.querySelector("h1")?.dataset.bx);
    let e = await etat(), t0 = Date.now();
    await champTaille.fill("58"); await champTaille.press("Enter"); await mesure("taille 58 px (panneau)", e.version + 1, t0);
    ok(Number((await regle(bx)).taille) === 58, `taille 58 px enregistrée pour tous les écrans (${JSON.stringify(await regle(bx))})`);
    await cap(A, "1-taille");
    e = await etat(); t0 = Date.now();
    await A.locator('aside[aria-label="Propriétés"] select[aria-label="Épaisseur"]').selectOption("700"); await mesure("épaisseur grasse (panneau)", e.version + 1, t0);
    let r = await regle(bx); ok(Number(r.poids) === 700 && Number(r.taille) === 58, `gras ajouté, taille gardée (${JSON.stringify(r)})`);
    e = await etat(); t0 = Date.now();
    const z = A.locator("textarea").last(); await z.fill("mets-le en italique"); await z.press("Enter"); await mesure("« mets-le en italique » (Mingoo)", e.version + 1, t0);
    r = await regle(bx); ok(r.italique === true && Number(r.poids) === 700 && Number(r.taille) === 58, `Mingoo agit sur l'élément sélectionné et garde les réglages faits à la main (${JSON.stringify(r)})`);
    await A.waitForTimeout(1500); await cap(A, "2-mingoo");
    ok((await champTaille.count()) > 0 || await choisirH1(), "après la demande à Mingoo, la sélection est toujours active");
    await A.getByRole("button", { name: "Téléphone" }).first().click(); await A.waitForTimeout(2500); await choisirH1();
    e = await etat(); t0 = Date.now(); await champTaille.fill("34"); await champTaille.press("Enter"); await mesure("taille 34 px sur téléphone (panneau)", e.version + 1, t0);
    ok(Number((await regle(bx, "mobile")).taille) === 34 && Number((await regle(bx)).taille) === 58, "34 px sur téléphone seulement, 58 px ailleurs");
    e = await etat(); t0 = Date.now(); await z.fill("mets-le en 30 px"); await z.press("Enter"); await mesure("« mets-le en 30 px » en vue téléphone (Mingoo)", e.version + 1, t0);
    ok(Number((await regle(bx, "mobile")).taille) === 30 && Number((await regle(bx)).taille) === 58, `Mingoo suit la vue téléphone (téléphone ${(await regle(bx, "mobile")).taille} px, ailleurs ${(await regle(bx)).taille} px)`);
    await cap(A, "3-telephone");
    await A.getByRole("button", { name: "Ordinateur" }).first().click(); await A.waitForTimeout(2000);
    // Calques : un clic sur une section puis sur un élément le sélectionne
    await A.locator('nav[aria-label="Studio"] button', { hasText: "Calques" }).click().catch(() => null); await A.waitForTimeout(1500);
    const lignes = await A.locator('[role="tree"] > div').count(); ok(lignes >= 3, `calques : ${lignes} sections listées`);
    await A.locator('[role="tree"] > div').nth(2).click().catch(() => null); await A.waitForTimeout(500);
    await A.locator('[role="treeitem"]').first().click().catch(() => null); await A.waitForTimeout(1500);
    ok(await A.locator('aside[aria-label="Propriétés"] [role="tablist"]').count() > 0, "clic sur un calque : l'élément est sélectionné");
    await cap(A, "4-calques");
    // Historique : annuler la taille 58 seule depuis le bandeau
    e = await etat(); t0 = Date.now();
    const carte = A.locator("div.group", { hasText: /58|Taille/ }).filter({ has: A.getByRole("button", { name: "Annuler" }) }).last();
    await carte.hover().catch(() => null); await carte.getByRole("button", { name: "Annuler" }).click().catch(() => null);
    await mesure("annulation depuis l'historique", e.version + 1, t0);
    await cap(A, "5-historique");
    console.log(`  délais : ${delais.map(([n, d]) => `${n} ${d ?? ">30"} s`).join(" · ")}`);
  } catch (x) { console.log("✗ arrêt :", x.message.split("\n")[0]); }
  await ctx.close(); process.exit(0);
}

// CONSTRUIRE=studio-captures (10 déc. 2026) : vraies captures du studio sur une COPIE ISOLÉE de Crousty One (espace de test,
// moteur central), SANS aucune modification : ouverture, élément sélectionné, bouton, vue téléphone, historique.
if (CONSTRUIRE === "studio-captures") {
  const wsT = await creerEspace("Robot studio " + new Date().toISOString().slice(0, 16));
  await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsT)}`);
  const slugT = "crousty-studio-" + crypto.randomBytes(2).toString("hex");
  const [src] = await q(`select id, slug from saas_apps where slug like 'crousty-one-%' and spec->>'type' = 'site' and statut not in ('erreur','retire') and (spec->'site'->'page'->'sections') is not null and (spec->'site'->>'moteur') is null order by maj desc limit 1`);
  if (!src) { console.log("✗ aucune construction de Crousty One à copier"); process.exit(1); }
  await q(`with s as (select * from saas_apps where id = ${lit(src.id)}),
    p as (insert into saas_projets select (jsonb_populate_record(null::saas_projets, to_jsonb(x) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(wsT)}))).* from saas_projets x where x.id = (select projet_id from s) returning id)
    insert into saas_apps select (jsonb_populate_record(null::saas_apps, to_jsonb(a) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(wsT)}, 'projet_id', (select id from p), 'slug', ${lit(slugT)}, 'domaine', null, 'domaine_statut', null, 'publie', null, 'version', 1,
      'spec', jsonb_set(a.spec, '{site,moteur}', '"central"')))).* from s a`);
  const [appT] = await q(`select id from saas_apps where slug = ${lit(slugT)}`);
  console.log(`copie isolée : ${slugT} (depuis ${src.slug}), espace ${wsT}`);
  const { ctx } = await ouvrir(wsT, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsT, id: appT.id } }, { deviceScaleFactor: 2 });
  const cap = async (page, n) => { await page.waitForTimeout(800); await page.screenshot({ path: `${DOSSIER}/studio-${n}.png` }); console.log("  capture", n); };
  const cadre = async (page) => { let f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (f && f.childFrames().length) f = f.childFrames()[0]; return f; };
  try {
    const A = await ctx.newPage(); A.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160))); const t0 = Date.now();
    await A.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null);
    for (let k = 0; k < 160; k++) { const g = await cadre(A); if (g && (await g.locator("h1").count().catch(() => 0))) break; await A.waitForTimeout(250); }
    console.log(`  studio prêt en ${((Date.now() - t0) / 1000).toFixed(1)} s`); await A.waitForTimeout(3500);
    console.log(await A.locator('aside[aria-label="Propriétés"]').count() ? "✓ panneau Propriétés présent" : "✗ pas de panneau Propriétés");
    console.log(`  calques : ${await A.locator('[role="tree"] [role="treeitem"], [role="tree"] > div').count()} lignes`);
    await cap(A, "01-ouverture");
    let f = await cadre(A); await f?.locator("h1").first().click({ force: true }).catch(() => null); await A.waitForTimeout(1800); await cap(A, "02-titre-selectionne");
    f = await cadre(A); await f?.locator("main a[data-bx], main button[data-bx]").first().click({ force: true }).catch(() => null); await A.waitForTimeout(1800); await cap(A, "03-bouton-selectionne");
    await A.getByRole("tab", { name: "Contenu" }).click().catch(() => null); await A.waitForTimeout(600); await cap(A, "04-onglet-contenu");
    await A.getByRole("tab", { name: "Avancé" }).click().catch(() => null); await A.waitForTimeout(600); await cap(A, "05-onglet-avance");
    await A.getByRole("tab", { name: "Design" }).click().catch(() => null);
    await A.getByRole("button", { name: "Agrandir la conversation" }).first().click().catch(() => null); await A.waitForTimeout(900); await cap(A, "06-mingoo-plein");
    await A.getByRole("button", { name: "Réduire la conversation" }).first().click().catch(() => null); await A.waitForTimeout(600);
    await A.getByRole("button", { name: "Téléphone" }).first().click().catch(() => null); await A.waitForTimeout(2500);
    f = await cadre(A); await f?.locator("h1").first().click({ force: true }).catch(() => null); await A.waitForTimeout(1800); await cap(A, "07-vue-telephone");
    await A.getByRole("button", { name: "Ordinateur" }).first().click().catch(() => null); await A.waitForTimeout(1800);
    await A.getByTitle("Taille réelle (⌘ 0)").click().catch(() => null); await A.waitForTimeout(1200); await cap(A, "08-zoom-100");
    await A.getByTitle("Ajuster à l'écran (⌘ 1)").click().catch(() => null); await A.waitForTimeout(800);
    await A.locator('nav[aria-label="Studio"] button', { hasText: "Pages" }).click().catch(() => null); await A.waitForTimeout(900); await cap(A, "09-pages");
    await A.locator('nav[aria-label="Studio"] button', { hasText: "Réglages" }).click().catch(() => null); await A.waitForTimeout(900);
    await A.evaluate(() => window.parent.postMessage && null); await cap(A, "10-reglages");
    await A.getByRole("button", { name: /Masquer le panneau de gauche/ }).click().catch(() => null); await A.getByRole("button", { name: /Masquer les propriétés/ }).click().catch(() => null); await A.waitForTimeout(900); await cap(A, "11-canevas-seul");
    const debord = await A.evaluate(() => [...document.querySelectorAll("aside *, header *, nav *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === "visible" && e.children.length === 0).length);
    console.log(`  textes qui débordent : ${debord}`);
  } catch (e) { console.log("✗ arrêt :", e.message); }
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=moteur-central (9 déc. 2026) : le moteur central de l'atelier sur une COPIE ISOLÉE de Crousty One (espace de
// test, marque spec.site.moteur = "central"). Chat et gestes manuels, deux onglets, coupure réseau, rechargement, annulation,
// site publié sur ordinateur et téléphone. Chaque étape vérifie la base, pas seulement l'écran. Sans IA.
if (CONSTRUIRE === "moteur-central") {
  const wsT = await creerEspace("Robot moteur central " + new Date().toISOString().slice(0, 16));
  await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsT)}`);
  const slugT = "crousty-moteur-" + crypto.randomBytes(2).toString("hex");
  const [src] = await q(`select id, slug from saas_apps where slug like 'crousty-one-%' and spec->>'type' = 'site' and statut not in ('erreur','retire') and (spec->'site'->'page'->'sections') is not null order by maj desc limit 1`);
  if (!src) { console.log("✗ aucune construction de Crousty One à copier"); process.exit(1); }
  await q(`with s as (select * from saas_apps where id = ${lit(src.id)}),
    p as (insert into saas_projets select (jsonb_populate_record(null::saas_projets, to_jsonb(x) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(wsT)}))).* from saas_projets x where x.id = (select projet_id from s) returning id)
    insert into saas_apps select (jsonb_populate_record(null::saas_apps, to_jsonb(a) || jsonb_build_object('id', gen_random_uuid(), 'workspace_id', ${lit(wsT)}, 'projet_id', (select id from p), 'slug', ${lit(slugT)}, 'domaine', null, 'domaine_statut', null, 'publie', null, 'version', 1,
      'spec', jsonb_set(a.spec, '{site,moteur}', '"central"')))).* from s a`);
  const [appT] = await q(`select id from saas_apps where slug = ${lit(slugT)}`);
  console.log(`copie isolée : ${slugT} (depuis ${src.slug}), espace ${wsT}`);
  const etat = async () => (await q(`select version, spec->'site'->'styles' styles, spec->'site'->'page'->'sections' sections from saas_apps where id = ${lit(appT.id)}`))[0];
  const nbOps = async () => { try { return Number((await q(`select count(*)::int n from saas_app_operations where app_id = ${lit(appT.id)}`))[0].n); } catch { return null; } };
  const h1 = async () => { const e = await etat(); const html = JSON.stringify(e.sections); const bx = (html.match(/<h1[^>]*data-bx=\\"([a-z0-9]+)\\"/) ?? [])[1]; const r = (e.styles ?? []).find((x) => x.bx === bx && x.media === "tout"); return { version: e.version, bx, css: r?.css ?? {} }; };
  const ok = (c, m) => console.log(`${c ? "✓" : "✗"} ${m}`);
  let nbOnglets = 0;
  let chargement = null;
  const atelier = async (ctx) => { const page = await ctx.newPage(); const nomOnglet = `onglet ${++nbOnglets}`; const debuts = new Map(); page.on("request", (rq) => { if (/saas-app-reglages/.test(rq.url())) debuts.set(rq, Date.now()); }); page.on("requestfinished", async (rq) => { if (!debuts.has(rq)) return; const rs = await rq.response().catch(() => null); let quoi = ""; try { quoi = JSON.parse(rq.postData() ?? "{}").quoi ?? ""; } catch { /* corps illisible */ } console.log(`   [${nomOnglet}] ${quoi} → ${rs?.status() ?? "?"} en ${((Date.now() - debuts.get(rq)) / 1000).toFixed(1)} s`); }); page.on("requestfailed", (rq) => { if (debuts.has(rq)) console.log(`   [${nomOnglet}] requête échouée : ${rq.failure()?.errorText}`); }); page.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160))); const t0 = Date.now();
    await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null);
    for (let k = 0; k < 120; k++) { const f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); let g = f; while (g && g.childFrames().length) g = g.childFrames()[0]; if (g && (await g.locator("h1").count().catch(() => 0))) break; await page.waitForTimeout(250); }
    chargement = Date.now() - t0; console.log(`  atelier prêt en ${(chargement / 1000).toFixed(1)} s (site affiché dans le canevas)`); await page.waitForTimeout(4000); return page; };
  const fil = async (page) => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const fini = async (page) => { await page.waitForTimeout(2500); for (let k = 0; k < 40 && /J'applique…|applique ta demande/.test(await fil(page)); k++) await page.waitForTimeout(1000); await page.waitForTimeout(2500); };
  const dire = async (page, t) => { const z = page.locator("textarea").last(); await z.fill(t); await z.press("Enter"); };
  // Attend que la base passe à la version voulue (au plus 40 s) et rend le délai en secondes : on mesure, on ne devine pas
  const attendreVersion = async (v, t0 = Date.now()) => { for (let k = 0; k < 80; k++) { const [x] = await q(`select version from saas_apps where id = ${lit(appT.id)}`); if (Number(x?.version) >= v) return ((Date.now() - t0) / 1000).toFixed(1); await new Promise((r) => setTimeout(r, 500)); } return null; };
  const cadre = async (page) => { let f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (f && f.childFrames().length) f = f.childFrames()[0]; return f; };
  const cap = async (page, n) => { await page.screenshot({ path: `${DOSSIER}/moteur-${n}.jpg`, type: "jpeg", quality: 86 }); console.log("  capture", n); };
  const { ctx } = await ouvrir(wsT, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsT, id: appT.id } });
  try {
    const A = await atelier(ctx); await cap(A, "1-atelier");
    // 1. Chat (Mingoo, sans IA)
    let av = await h1(); { const t0 = Date.now(); await dire(A, "mets le grand titre en rouge"); console.log(`  délai chat → base : ${await attendreVersion(av.version + 1, t0) ?? "plus de 40"} s`); } await fini(A);
    let ap = await h1(); ok(ap.version === av.version + 1 && /^#/.test(ap.css.couleur ?? ""), `chat : titre en rouge, version ${av.version} → ${ap.version}, règle ${JSON.stringify(ap.css)}`); await cap(A, "2-chat");
    // 2. Geste manuel : Sélectionner, gras
    await A.getByRole("button", { name: /Sélectionner/ }).first().click().catch(() => null); await A.waitForTimeout(800);
    const f = await cadre(A); await f?.locator("h1").first().click({ force: true }).catch(() => null); await A.waitForTimeout(1200);
    { const t0 = Date.now(); await A.getByRole("button", { name: /^G$/ }).first().click().catch(() => null); console.log(`  délai geste → base : ${await attendreVersion(ap.version + 1, t0) ?? "plus de 40"} s`); await A.waitForTimeout(1500); }
    av = ap; ap = await h1(); ok(ap.version === av.version + 1 && Number(ap.css.poids) >= 700 && ap.css.couleur === av.css.couleur, `Sélectionner : gras par le moteur, la couleur du chat est gardée (${JSON.stringify(ap.css)})`); await cap(A, "3-selection");
    // 3. Deux onglets : B part d'une version périmée
    const B = await atelier(ctx);
    av = await h1(); await dire(A, "mets le grand titre en bleu"); await attendreVersion(av.version + 1); await fini(A);
    await dire(B, "mets le grand titre en vert"); await fini(B);
    ap = await h1(); const filB = await fil(B);
    ok(/modifié ailleurs/.test(filB) && ap.version === av.version + 1, `deux onglets : le 2e est refusé proprement, une seule modification enregistrée (version ${av.version} → ${ap.version})`); await cap(B, "4-deux-onglets");
    await B.close();
    // 4. Coupure réseau pendant une demande : elle repart seule et n'est appliquée qu'une fois
    await A.reload({ waitUntil: "networkidle" }).catch(() => null); await A.waitForTimeout(9000);
    av = await h1(); const ops0 = await nbOps();
    await ctx.setOffline(true); await dire(A, "mets le grand titre en noir"); await A.waitForTimeout(6000); await cap(A, "5-coupure");
    const message = /Connexion perdue/.test(await fil(A)); await ctx.setOffline(false); await fini(A); await A.waitForTimeout(8000);
    ap = await h1(); const ops1 = await nbOps();
    ok(message && ap.version === av.version + 1 && (ops0 === null || ops1 === ops0 + 1), `coupure réseau : message affiché ${message}, appliquée une seule fois (version ${av.version} → ${ap.version}${ops0 === null ? ", historique non installé" : `, historique +${ops1 - ops0}`})`);
    // 5. Rechargement : la modification est là, l'élément est le même
    await A.reload({ waitUntil: "networkidle" }).catch(() => null); await A.waitForTimeout(9000);
    const coul = await (await cadre(A))?.evaluate((bx) => { const e = document.querySelector(`[data-bx="${bx}"]`); return e ? getComputedStyle(e).color : null; }, ap.bx);
    ok(coul && /\b0, 0, 0\b|17, 17, 17/.test(coul), `rechargement : titre toujours noir dans l'aperçu (${coul}), même identifiant ${ap.bx}`); await cap(A, "6-rechargement");
    // 6. Texte modifié à la main (double-clic) puis annulation
    av = await h1(); const f2 = await cadre(A); const p = f2?.locator("main p").first();
    await p?.dblclick({ force: true }).catch(() => null); await A.waitForTimeout(600); await A.keyboard.press("Control+A"); await A.keyboard.type("Texte modifié par le robot du moteur central"); await A.keyboard.press("Enter"); await A.waitForTimeout(5000);
    const e1 = await etat(); ok(JSON.stringify(e1.sections).includes("Texte modifié par le robot du moteur central") && e1.version === av.version + 1, "texte modifié à la main, enregistré par le moteur");
    { const t0 = Date.now(); await dire(A, "annule"); console.log(`  délai « annule » → base : ${await attendreVersion(e1.version + 1, t0) ?? "plus de 40"} s`); } await fini(A); const e2 = await etat(); ok(!JSON.stringify(e2.sections).includes("Texte modifié par le robot du moteur central"), "annulation : le texte d'avant revient"); await cap(A, "7-annule");
    // 7. Historique : annuler UNE action ancienne, la plus récente reste
    await dire(A, "mets le grand titre en vert"); await fini(A);
    await dire(A, "Mets tous les boutons en noir"); await fini(A);
    if (await A.getByRole("tab", { name: "Historique" }).count()) await A.getByRole("tab", { name: "Historique" }).click().catch(() => null); else await A.locator('nav[aria-label="Studio"] button', { hasText: "Historique" }).click().catch(() => null); await A.waitForTimeout(2500); await cap(A, "10-historique");
    av = await h1(); const eAv = await etat();
    const ligne = A.locator("li").filter({ hasText: /vert/i }).first();
    await ligne.getByRole("button", { name: /^Annuler$/ }).first().click().catch(() => null); await A.waitForTimeout(6000);
    ap = await h1(); const eAp = await etat();
    ok(ap.version === av.version + 1 && (ap.css.couleur ?? "") !== av.css.couleur, `historique : couleur verte du titre annulée seule (${av.css.couleur ?? "—"} → ${ap.css.couleur ?? "thème"}), version ${av.version} → ${ap.version}`);
    { const autres = (x) => JSON.stringify((x.styles ?? []).filter((r) => r.bx !== ap.bx)); ok(autres(eAv) === autres(eAp) && JSON.stringify(eAv.sections) === JSON.stringify(eAp.sections), "historique : les boutons noirs (action plus récente) et le reste du site sont inchangés"); }
    await cap(A, "11-historique-annule");
    // 8. Studio (si le panneau Propriétés est présent) : taille du titre réglée pour toutes les tailles d'écran, puis pour le téléphone seulement
    if (await A.locator('aside[aria-label="Propriétés"]').count()) {
      await A.getByRole("tab", { name: "Discuter" }).click().catch(() => null);
      const choisirH1 = async () => { await A.getByRole("button", { name: /Sélectionner/ }).first().click().catch(() => null); await A.waitForTimeout(800); const fr = await cadre(A); await fr?.locator("h1").first().click({ force: true }).catch(() => null); await A.waitForTimeout(1500); };
      const taille = async (v) => { const z = A.locator('aside[aria-label="Propriétés"] input[aria-label="Taille"]'); await z.fill(String(v)); await z.press("Enter"); await A.waitForTimeout(5000); };
      await A.locator('nav[aria-label="Studio"] button', { hasText: "Pages" }).click().catch(() => null);
      await choisirH1(); await cap(A, "12-studio-proprietes");
      { const fr = await cadre(A); const b = fr?.locator("main a[data-bx], main button[data-bx]").first(); await b?.click({ force: true }).catch(() => null); await A.waitForTimeout(1500); await cap(A, "12b-studio-bouton"); }
      await choisirH1(); av = await h1(); const tT = Date.now(); await (async () => { const z = A.locator('aside[aria-label="Propriétés"] input[aria-label="Taille"]'); await z.fill("58"); await z.press("Enter"); })();
      let vuT = null; for (let k = 0; k < 60 && !vuT; k++) { const px = await (await cadre(A))?.evaluate(() => getComputedStyle(document.querySelector("h1")).fontSize).catch(() => null); if (px === "58px") vuT = Date.now() - tT; else await A.waitForTimeout(100); }
      console.log(`  studio : taille visible dans le canevas en ${vuT === null ? "plus de 6 s" : (vuT / 1000).toFixed(2) + " s"} après Entrée`); await A.waitForTimeout(3000); ap = await h1();
      ok(ap.version === av.version + 1 && Number(ap.css.taille) === 58, `studio : taille 58 px pour tous les écrans (${JSON.stringify(ap.css)})`);
      await dire(A, "mets-le en italique"); await fini(A); { const g = await h1(); ok(g.bx === ap.bx && g.css.italique === true && Number(g.css.taille) === 58, `continuité : Mingoo agit sur l'élément sélectionné et garde la taille réglée à la main (${JSON.stringify(g.css)})`); ap = g; }
      await cap(A, "12c-studio-mingoo");
      await A.getByRole("button", { name: "Téléphone" }).first().click().catch(() => null); await A.waitForTimeout(2500); await choisirH1();
      await taille(34); const e3 = await etat(); const regles = (e3.styles ?? []).filter((x) => x.bx === ap.bx);
      const mob = regles.find((x) => x.media === "mobile")?.css ?? {}, tout = regles.find((x) => x.media === "tout")?.css ?? {};
      const vu = await (await cadre(A))?.evaluate((bx) => { const e = document.querySelector(`[data-bx="${bx}"]`); return e ? getComputedStyle(e).fontSize : null; }, ap.bx);
      ok(Number(mob.taille) === 34 && Number(tout.taille) === 58, `studio : 34 px sur téléphone seulement, 58 px ailleurs (aperçu téléphone : ${vu})`);
      await cap(A, "13-studio-telephone");
      await A.getByRole("button", { name: "Ordinateur" }).first().click().catch(() => null); await A.waitForTimeout(1500);
    } else console.log("  (pas de panneau Propriétés sur cette version : étape studio ignorée)");
    // 9. Le site publié, sur ordinateur et téléphone
    for (const [l, h, n] of [[1440, 900, "8-site-ordinateur"], [390, 844, "9-site-telephone"]]) {
      const c2 = await browser.newContext({ viewport: { width: l, height: h }, locale: "fr-FR" }); const v = await c2.newPage();
      await v.goto(`${SITE}/?c=${Date.now()}#/app/${slugT}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await v.waitForTimeout(5000);
      let fr = v.mainFrame(); for (const x of v.frames()) if (x !== v.mainFrame()) fr = x;
      const c = await fr.evaluate(() => { const e = document.querySelector("h1"); return e ? getComputedStyle(e).color + " / " + getComputedStyle(e).fontWeight : null; }).catch(() => null);
      ok(!!c, `site publié ${l}px : titre ${c}`); await v.screenshot({ path: `${DOSSIER}/moteur-${n}.jpg`, type: "jpeg", quality: 86 }); await c2.close();
    }
  } catch (e) { console.log("✗ arrêt :", e.message); }
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=mingoo (IDEE = « espace:app ») : Mingoo au travail dans l'atelier, pour l'accueil. Trois vraies captures :
// la demande qu'il applique, son résultat sur le site, puis une seconde demande. La couleur est remise à la fin.
if (CONSTRUIRE === "mingoo") {
  const [wsC, appC] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const { ctx, page } = await ouvrir(wsC, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsC, id: appC } });
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  const fil = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const photo = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: `${DOSSIER}/mingoo-${n}.jpg`, type: "jpeg", quality: 88 }); console.log("✓ mingoo", n); };
  const fini = async () => { await page.waitForTimeout(2500); for (let k = 0; k < 30 && /J'applique…|applique ta demande/.test(await fil()); k++) await page.waitForTimeout(1000); await page.waitForTimeout(3500); };
  const dire = async (t) => { const z = page.locator("textarea").last(); await z.fill(t); await z.press("Enter"); };
  const cadre = async () => { let f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (f && f.childFrames().length) f = f.childFrames()[0]; return f; };
  try {
    await dire("Rends l'accroche plus chaleureuse");
    for (let k = 0; k < 60 && !/Laquelle \?/.test(await fil()); k++) await page.waitForTimeout(1000);
    await page.waitForTimeout(1500); await photo("1-propositions");
    const choix = page.locator(".rise").last().locator("button").first();
    if (await choix.count()) { await choix.click(); await fini(); await page.waitForTimeout(2500); await photo("2-applique"); } else console.log("✗ pas de proposition à choisir");
    await dire("Ajoute une question sur les délais"); await fini();
    const f = await cadre(); await f?.evaluate(() => { const e = [...document.querySelectorAll("details,summary,h2,h3")].find((x) => /délai/i.test(x.textContent)); e?.scrollIntoView({ block: "center" }); }); await page.waitForTimeout(1200); await photo("3-question");
    await dire("Annule la dernière modification"); await fini();
    await dire("Annule la dernière modification"); await fini(); await dire("Annule la dernière modification"); await fini();
  } catch (e) { console.log("✗ arrêt :", e.message); await photo("erreur"); }
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=commandes-naturel (IDEE = « espace:app ») : les suggestions du chat et des phrases libres, sans IA
if (CONSTRUIRE === "commandes-naturel") {
  const [wsC, appC] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const debut = new Date().toISOString();
  const { ctx, page } = await ouvrir(wsC, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsC, id: appC } });
  const versIA = []; page.on("request", (r) => { if (/\/r\/(saas-app-modifier|saas-app-plan)\b/.test(r.url())) versIA.push(new URL(r.url()).pathname); });
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  const fil = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const attendre = async () => { await page.waitForTimeout(4000); for (let k = 0; k < 30 && /J'applique…/.test(await fil()); k++) await page.waitForTimeout(1000); await page.waitForTimeout(3500); };
  const dire = async (t) => { const z = page.locator("textarea").last(); await z.fill(t); await z.press("Enter"); await attendre(); const a = await fil(); console.log(`   « ${t} » → ${a.slice(a.lastIndexOf(t) + t.length).trim().slice(0, 260)}`); };
  const puce = async (re) => { const b = page.getByRole("button", { name: re }).last(); if (!(await b.count())) { console.log("   ✗ pas de choix", re); return false; } console.log("   clic :", (await b.innerText()).slice(0, 80)); await b.click(); await attendre(); return true; };
  const photo = async (n) => { await page.waitForTimeout(800); await page.screenshot({ path: `${DOSSIER}/nat-${n}.png` }); };
  const invRobot = await page.evaluate(() => new Promise((res) => { const f = document.querySelector("iframe"); const id = "robot"; const t = setTimeout(() => res(null), 4000); addEventListener("message", (e) => { if (e.data?.type === "bingoo-atelier-inventaire" && e.data.id === id) { clearTimeout(t); res(e.data); } }); f.contentWindow.postMessage({ type: "bingoo-atelier-inventaire", id }, "*"); }));
  console.log("INVENTAIRE thème :", JSON.stringify(invRobot?.theme)); console.log("INVENTAIRE boutons :", JSON.stringify((invRobot?.elements ?? []).filter((e) => e.type === "bouton").map((e) => [e.section, e.tag, e.index, e.texte, e.styles?.fond])));
  if (process.env.SEULEMENT_INVENTAIRE) { await ctx.close(); process.exit(0); }
  try {
    await dire("Ajoute une section contact"); await photo("1-contact-existe");
    await dire("Ajoute une section à propos"); let f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()); while (f && f.childFrames().length) f = f.childFrames()[0];
    await f?.evaluate(() => document.querySelector('[data-bx-genre="apropos"]')?.scrollIntoView()); await photo("2-apropos");
    await dire("Ajoute une question sur les délais"); f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()); while (f && f.childFrames().length) f = f.childFrames()[0];
    await f?.evaluate(() => [...document.querySelectorAll("summary, h3")].find((x) => /délais/.test(x.textContent))?.scrollIntoView({ block: "center" })); await photo("3-question");
    await dire("Change la couleur du site"); await photo("4a-couleurs"); await puce(/^Vert$/); await photo("4b-vert");
    await dire("Rends l'accroche plus chaleureuse"); await photo("5a-accroches"); await puce(/^Chez .*on prend soin de vous$/); await photo("5b-accroche");
    await dire("Mets mes tarifs à jour"); await photo("6-tarifs");
    await dire("Un cours collectif en posture du guerrier"); await photo("7-phrase-libre");
    await dire("j'aimerais une FAQ après le salon"); await photo("8-faq");
    const [s8] = await q(`select (select count(*) from ai_usage where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) ia, (select count(*) from credits where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) credits`);
    console.log(!versIA.length && Number(s8.ia) === 0 && Number(s8.credits) === 0 ? "✓ aucune demande envoyée à l'IA, aucun crédit" : `✗ IA ${versIA.length}/${s8.ia}, crédits ${s8.credits}`);
  } catch (e) { console.log("✗ arrêt :", e.message); await photo("erreur"); }
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=commandes (IDEE = « espace:app ») : les 8 scénarios de l'atelier sans IA, joués comme une personne dans le chat
if (CONSTRUIRE === "commandes") {
  const [wsC, appC] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const debut = new Date().toISOString();
  const { ctx, page } = await ouvrir(wsC, { "bingoo-guide": "fini", "bingoo-projet-choisi": { ws: wsC, id: appC } });
  // Toute demande partie vers l'IA (modification, plan) est comptée, même si l'IA échoue ensuite
  const versIA = []; page.on("request", (r) => { if (/\/r\/(saas-app-modifier|saas-app-plan)\b/.test(r.url())) versIA.push(new URL(r.url()).pathname); });
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  const cadreApp = async () => { let f = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (f && f.childFrames().length) f = f.childFrames()[0]; return f; };
  const cliche = async (nom) => { await page.waitForTimeout(1200); await page.screenshot({ path: `${DOSSIER}/cmd-${nom}.png` }); };
  const fil = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const dire = async (t, attente = 5000) => {
    const avant = (await fil()).length; const z = page.locator("textarea").last(); await z.fill(t); await z.press("Enter");
    await page.waitForTimeout(attente); for (let k = 0; k < 30 && /J'applique…/.test(await fil()); k++) await page.waitForTimeout(1000);
    await page.locator("iframe").first().waitFor({ timeout: 20000 }).catch(() => null); await page.waitForTimeout(3500);
    const apres = await fil(); const bout = apres.slice(Math.max(0, apres.lastIndexOf(t))).slice(0, 360); console.log(`   « ${t} » → ${bout.slice(t.length).trim().slice(0, 300)}`); return bout;
  };
  const selectionner = async (sel) => {
    const outil = page.getByRole("button", { name: /Sélectionner/ }).first(); if (!(await outil.evaluate((b) => b.className.includes("bg-[#1765E8]")).catch(() => false))) await outil.click().catch(() => null);
    await page.waitForTimeout(800); const f = await cadreApp(); const h = await f?.$(sel); if (!h) { console.log("✗ élément introuvable :", sel); return false; }
    await h.scrollIntoViewIfNeeded().catch(() => null); await page.waitForTimeout(500); const b = await h.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1200);
    return true;
  };
  const lire = async (fnc, arg) => { const f = await cadreApp(); return f ? f.evaluate(fnc, arg).catch((e) => "err " + e.message) : "pas de cadre"; };
  const inv = await lire(() => document.querySelectorAll("[data-bingoo-section]").length);
  console.log("parties repérées dans l'aperçu :", inv); await cliche("0-atelier");
  try {
    // 1. Un bouton sélectionné + « aggrandis ça »
    const p0 = await lire(() => getComputedStyle(document.querySelector(".fb-b1")).padding);
    if (await selectionner(".fb-b1")) { await dire("aggrandis ça"); const p1 = await lire(() => getComputedStyle(document.querySelector(".fb-b1")).padding); console.log(p1 !== p0 ? `✓ S1 bouton agrandi (${p0} → ${p1})` : `✗ S1 bouton inchangé (${p0})`); }
    await cliche("1-agrandi");
    // 2. Un texte remplacé, et seulement lui
    const nbAvant = await lire(() => document.querySelector("main").innerText.length);
    await dire("remplace « Nos prix, sans surprise » par « Nos formules »");
    const h2 = await lire(() => document.querySelector("#tarifs h2")?.innerText); const nbApres = await lire(() => document.querySelector("main").innerText.length);
    console.log(h2 === "Nos formules" ? `✓ S2 titre remplacé (texte de la page : ${nbAvant} → ${nbApres} caractères, écart attendu ${"Nos formules".length - "Nos prix, sans surprise".length})` : `✗ S2 titre : ${h2}`);
    await lire(() => document.querySelector("#tarifs")?.scrollIntoView()); await cliche("2-texte");
    // 3. « retire Tarifs du menu » : la page Tarifs reste joignable par son adresse
    await dire("ajoute une page Tarifs");
    await dire("retire Tarifs du menu");
    const menu3 = await lire(() => [...document.querySelectorAll("header a")].map((a) => a.innerText.trim()).filter(Boolean).join(" · "));
    const [s3] = await q(`select (select jsonb_agg(jsonb_build_object('slug', p->>'slug', 'menu', p->'menu')) from jsonb_array_elements(spec->'site'->'pages') p) pages from saas_apps where id = ${lit(appC)}`);
    console.log(!/Tarifs/.test(menu3) && JSON.stringify(s3?.pages ?? []).includes("tarifs") ? `✓ S3 menu sans Tarifs (${menu3}) ; page gardée ${JSON.stringify(s3.pages)}` : `✗ S3 menu : ${menu3} ; pages ${JSON.stringify(s3?.pages)}`);
    await lire(() => scrollTo(0, 0)); await cliche("3-menu");
    await lire(() => window.__bingooAllerPage?.("tarifs")); await page.waitForTimeout(1500); console.log("   page Tarifs ouverte par son adresse :", await lire(() => window.__bingooPage + " · " + (document.querySelector("main h2")?.innerText ?? ""))); await cliche("3b-page-tarifs");
    await lire(() => window.__bingooAllerPage?.("accueil")); await page.waitForTimeout(800);
    // 4. Une page Contact ajoutée et mise au menu, puis tout annulé d'un coup
    await dire("ajoute une page Contact et mets-la dans le menu");
    const menu4 = await lire(() => [...document.querySelectorAll("header a")].map((a) => a.innerText.trim()).join(" · ")); await cliche("4a-contact");
    await dire("annule ça");
    const menu4b = await lire(() => [...document.querySelectorAll("header a")].map((a) => a.innerText.trim()).join(" · "));
    const [s4] = await q(`select (select count(*) from jsonb_array_elements(spec->'site'->'pages') p where p->>'slug' = 'contact') n from saas_apps where id = ${lit(appC)}`);
    console.log(/Contact/.test(menu4) && !/\bContact\b/.test(menu4b) && Number(s4?.n) === 0 ? `✓ S4 Contact ajoutée (${menu4}) puis annulée d'un coup (${menu4b})` : `✗ S4 avant : ${menu4} ; après : ${menu4b} ; pages contact : ${s4?.n}`); await cliche("4b-annule");
    // 5. Le titre modifié sur mobile seulement
    await dire("mets le titre en rouge uniquement sur mobile");
    const ordi = await lire(() => getComputedStyle(document.querySelector("#hero h1")).color);
    const [ap] = await q(`select slug from saas_apps where id = ${lit(appC)}`);
    const cm = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "fr-FR" }); const pm = await cm.newPage();
    await pm.goto(`${SITE}/?c=${Date.now()}#/app/${ap.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(6000);
    let fm = pm.mainFrame(); while (fm.childFrames().length) fm = fm.childFrames()[0];
    const mob = await fm.evaluate(() => getComputedStyle(document.querySelector("#hero h1")).webkitTextFillColor).catch((e) => "err " + e.message);
    await pm.screenshot({ path: `${DOSSIER}/cmd-5b-mobile.png` }); await cm.close();
    console.log(/220, 38, 38/.test(mob) && !/220, 38, 38/.test(ordi) ? `✓ S5 titre rouge sur mobile (${mob}), inchangé sur ordinateur (${ordi})` : `✗ S5 mobile ${mob} ; ordinateur ${ordi}`); await cliche("5a-ordi");
    // 6. Deux boutons du même nom : un choix avant d'agir
    await dire("duplique le bouton Nous appeler");
    const r6 = await dire("mets le bouton Nous appeler en vert", 2500);
    const puces = page.getByRole("button", { name: /Bouton « Nous appeler »/ }); const n6 = await puces.count();
    console.log(n6 >= 2 && /plusieurs/.test(r6) ? `✓ S6 choix proposé (${n6} boutons) avant d'agir` : `✗ S6 pas de choix (${n6}) : ${r6.slice(0, 160)}`); await cliche("6a-choix");
    if (n6) { await puces.nth(1).click(); await page.waitForTimeout(8000); const c6 = await lire(() => [...document.querySelectorAll(".fb-b2")].map((b) => getComputedStyle(b).backgroundColor).join(" / ")); console.log("   couleurs des deux boutons :", c6); await cliche("6b-vert"); }
    // 7. Rechargement : tout est gardé
    await page.reload({ waitUntil: "networkidle" }).catch(() => null); await page.waitForTimeout(10000);
    const r7 = await lire(() => ({ h2: document.querySelector("#tarifs h2")?.innerText, boutons: document.querySelectorAll(".fb-b2").length, pad: getComputedStyle(document.querySelector(".fb-b1")).padding }));
    console.log(r7?.h2 === "Nos formules" && r7.boutons === 2 ? `✓ S7 après rechargement : ${JSON.stringify(r7)}` : `✗ S7 ${JSON.stringify(r7)}`); await cliche("7-recharge");
    // 8. Ni IA ni crédit pendant tout le test
    const [s8] = await q(`select (select count(*) from ai_usage where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) ia, (select coalesce(sum(cost_eur),0) from ai_usage where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) eur, (select count(*) from credits where workspace_id = ${lit(wsC)} and at >= ${lit(debut)}) credits, (select string_agg(left(summary, 90), ' | ') from activity where workspace_id = ${lit(wsC)} and created_at >= ${lit(debut)}) journal`);
    console.log(Number(s8.ia) === 0 && Number(s8.credits) === 0 && !versIA.length ? `✓ S8 aucune demande envoyée à l'IA, aucun appel d'IA, aucun crédit (${s8.ia} appel, ${s8.credits} mouvement)` : `✗ S8 demandes vers l'IA ${versIA.length} (${versIA.join(", ")}), IA ${s8.ia} (${s8.eur} €), crédits ${s8.credits}`);
    console.log("   journal :", s8.journal);
  } catch (e) { console.log("✗ arrêt :", e.message); await cliche("erreur"); }
  await ctx.close(); process.exit(0);
}
// CONSTRUIRE=retouche-image : dans l'atelier (IDEE = l'espace), double-clic sur une image de l'aperçu, puis une photo de la « galerie »
if (CONSTRUIRE === "retouche-image") {
  const { ctx, page } = await ouvrir(String(process.env.IDEE || "").replace(/[^a-f0-9-]/g, ""));
  page.on("pageerror", (e) => console.log("   erreur :", e.message.slice(0, 200)));
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  await page.screenshot({ path: `${DOSSIER}/ret-0-atelier.png` });
  const cadre = page.locator("iframe").first(), boite = await cadre.boundingBox().catch(() => null);
  let f = await cadre.elementHandle().then((h) => h?.contentFrame()).catch(() => null);
  // L'aperçu contient lui-même le cadre de l'app (plein écran) : on descend jusqu'à la page
  while (f && f.childFrames().length) f = f.childFrames()[0];
  // L'image visée : celle que l'atelier repère lui-même sous un point (balise img ou fond en image), au tiers haut de l'aperçu
  const img = f && boite ? await f.evaluate(([w, h]) => { for (const [px, py] of [[0.5, 0.4], [0.3, 0.5], [0.7, 0.3], [0.5, 0.7]]) { const el = window.__bingooImageSous?.(w * px, h * py); if (el) return { x: w * px, y: h * py, src: (el.getAttribute?.("src") || "fond").slice(-60) }; } return null; }, [boite.width, boite.height]).catch(() => null) : null;
  if (!boite || !img) console.log("✗ pas d'image visible dans l'aperçu", !!f, JSON.stringify(boite), f ? await f.evaluate(([w, h]) => ({ url: location.href.slice(0, 80), imgs: document.querySelectorAll("img").length, fn: typeof window.__bingooImageSous, sous: (document.elementsFromPoint(w / 2, h * 0.4) || []).slice(0, 5).map((e) => e.tagName + "." + String(e.className).slice(0, 20)) }), [boite?.width ?? 800, boite?.height ?? 600]).catch((e) => e.message) : null);
  else {
    await page.mouse.dblclick(boite.x + img.x, boite.y + img.y); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${DOSSIER}/ret-1-double-clic.png` });
    const barre = page.getByRole("button", { name: "Choisir ma photo" });
    console.log(await barre.count() ? "✓ double-clic : « Choisir ma photo » proposé pour " + img.src : "✗ double-clic : pas de barre de remplacement");
    if (await barre.count()) {
      // Comme une personne : « Choisir ma photo » ouvre le sélecteur de fichiers, on y prend une photo
      const [choix] = await Promise.all([page.waitForEvent("filechooser", { timeout: 8000 }).catch(() => null), barre.click().catch(() => null)]);
      if (!choix) console.log("✗ le sélecteur de photos ne s'est pas ouvert"); else await choix.setFiles("public/vitrine/levain.jpg");
      await page.waitForTimeout(12000); await page.screenshot({ path: `${DOSSIER}/ret-2-remplacee.png` });
      const txt = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
      console.log(/image remplacée/.test(txt) ? "✓ image remplacée" : "✗ pas de confirmation", "·", (txt.match(/Retouches : \d+ sur \d+/) ?? ["compteur absent"])[0]);
      let g = await page.locator("iframe").first().elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (g && g.childFrames().length) g = g.childFrames()[0];
      const nouv = await g?.evaluate(() => [...document.querySelectorAll("img")].map((i) => i.getAttribute("src") || "").filter((s) => s.includes("/apps/images/")).length).catch(() => 0);
      console.log("   images du membre dans l'aperçu :", nouv);
    }
  }
  await ctx.close();
}
// CONSTRUIRE=maquettes : toutes les nouveautés photographiées (IDEE = « espace payé:espace gratuit »)
if (CONSTRUIRE === "maquettes") {
  const [wsP, wsG] = String(process.env.IDEE || "").split(":").map((x) => x.replace(/[^a-f0-9-]/g, ""));
  const vue = async (page, nom, plein = false) => { await page.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: plein }); console.log("✓", nom); };
  const aller = async (page, chemin, att = 7000) => { await page.goto(`${SITE}/?c=${Date.now()}#${chemin}`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null); await page.waitForTimeout(att); };
  // 1. Accueil sans compte : l'idée, le démarrage, puis « On se connaît ? »
  { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}#/accueil`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null); await p.waitForTimeout(3000);
    await p.locator("#idee").fill("Le site de mon salon de coiffure à Lyon"); await vue(p, "m01-accueil-idee");
    await p.getByRole("button", { name: /Construire mon idée/ }).first().click(); await p.waitForTimeout(1300); await vue(p, "m02-demarrage");
    await p.waitForTimeout(2200); await vue(p, "m03-on-se-connait");
    await p.getByRole("button", { name: "Créer un compte" }).click().catch(() => null); await p.waitForTimeout(600); await vue(p, "m04-creer-compte");
    await p.goto(`${SITE}/?c=${Date.now()}#/accueil`, { waitUntil: "domcontentloaded" }).catch(() => null); await p.waitForTimeout(2500);
    await p.evaluate(() => document.getElementById("tarifs")?.scrollIntoView()); await p.waitForTimeout(1500); await vue(p, "m05-tarifs");
    await c.close(); }
  // 2. Compte gratuit : « Choisis ton offre » juste après le compte
  if (wsG) {
    await q(`update workspaces set plan = 'essai', plan_status = 'trialing', onboarded = true where id = ${lit(wsG)}`);
    const { ctx, page } = await ouvrir(wsG, { "bingoo-idee": { texte: "Le site de mon salon de coiffure à Lyon", type: "site", at: Date.now() } });
    await aller(page, "/explorer/idee", 6000); await vue(page, "m06-choisis-ton-offre");
    await aller(page, "/explorer/projets", 6000); await vue(page, "m07-gratuit-mes-projets");
    await ctx.close();
  }
  // 3. Compte payé : le menu, Mes projets, l'accueil du projet, l'atelier et ses versions, la vidéo, le domaine
  {
    const { ctx, page } = await ouvrir(wsP);
    await aller(page, "/explorer/projets", 8000); await vue(page, "m08-mes-projets", true);
    await aller(page, "/explorer/mon-saas", 9000); await vue(page, "m09-accueil-projet");
    await aller(page, "/explorer/atelier", 12000); await vue(page, "m10-atelier");
    const v = page.getByRole("button", { name: /Versions/ }); if (await v.count()) { await v.first().click(); await page.waitForTimeout(2500); await vue(page, "m11-atelier-versions"); } else console.log("✗ pas de bouton Versions");
    await aller(page, "/explorer/nouveau", 5000); await vue(page, "m12-creer");
    await aller(page, "/explorer/motion", 9000); await vue(page, "m13-video");
    const vo = page.getByRole("button", { name: /Voix off/ }); if (await vo.count()) { await vo.first().click(); await page.waitForTimeout(1200); await vue(page, "m14-voix-off"); } else console.log("· pas de vidéo ouverte pour la voix off");
    await aller(page, "/explorer/reglages-saas?onglet=domaine", 8000); await vue(page, "m15-domaine");
    await aller(page, "/explorer", 8000); await vue(page, "m16-saas-a-succes");
    await aller(page, "/reglages", 5000); await vue(page, "m17-profil");
    await ctx.close();
  }
}
// CONSTRUIRE=code-promo : page Abonnement (IDEE = « espace:CODE ») : un faux code (refusé), puis le vrai (accepté)
if (CONSTRUIRE === "code-promo") {
  const [wsP, vrai = ""] = String(process.env.IDEE || "").split(":");
  const { ctx, page } = await ouvrir(wsP.replace(/[^a-f0-9-]/g, ""));
  page.on("pageerror", (e) => console.log("   erreur :", e.message.slice(0, 200)));
  await page.goto(`${SITE}/?c=${Date.now()}#/abonnement`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => null); await page.waitForTimeout(7000);
  const lien = page.getByRole("button", { name: /J'ai un code promo/ });
  if (!(await lien.count())) console.log("✗ pas de lien code promo");
  else {
    await lien.first().scrollIntoViewIfNeeded(); await lien.first().click(); await page.waitForTimeout(500);
    const champ = page.getByLabel("Code promo");
    await champ.fill("FAUX-CODE"); await page.getByRole("button", { name: "Valider" }).click(); await page.waitForTimeout(2500);
    await page.screenshot({ path: `${DOSSIER}/code-1-refuse.png` });
    const t1 = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    console.log(/n'existe pas/.test(t1) ? "✓ faux code refusé" : "✗ pas de refus");
    await champ.fill(vrai.replace(/[^A-Z0-9-]/gi, "")); await page.getByRole("button", { name: "Valider" }).click(); await page.waitForTimeout(3000);
    await page.screenshot({ path: `${DOSSIER}/code-2-accepte.png` });
    const t2 = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    console.log(/Code accepté/.test(t2) ? "✓ code accepté" : "✗ pas de confirmation");
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(2500); await page.screenshot({ path: `${DOSSIER}/code-3-haut.png` });
  }
  await ctx.close();
}
// CONSTRUIRE=retouche-plus : dans l'atelier (IDEE = l'espace) : échanger deux images, cadrer une photo, descendre un élément
if (CONSTRUIRE === "retouche-plus") {
  const { ctx, page } = await ouvrir(String(process.env.IDEE || "").replace(/[^a-f0-9-]/g, ""));
  page.on("pageerror", (e) => console.log("   erreur :", e.message.slice(0, 200)));
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(9000);
  const cadre = page.locator("iframe").first(), boite = await cadre.boundingBox().catch(() => null);
  const page_ = async () => { let f = await cadre.elementHandle().then((h) => h?.contentFrame()).catch(() => null); while (f && f.childFrames().length) f = f.childFrames()[0]; return f; };
  // Deux images de la page : chacune amenée au centre de l'aperçu au moment de cliquer dessus (comme en faisant défiler)
  let f = await page_();
  const viser = async (i) => { f = await page_(); const ib = await f?.frameElement?.().then((h) => h.boundingBox()).catch(() => null); const o = ib ?? boite; return f?.evaluate((n) => { const l = [...document.querySelectorAll("img")].filter((x) => x.getBoundingClientRect().width > 100 && x.getBoundingClientRect().height > 70); const x = l[n]; if (!x) return null; x.scrollIntoView({ block: "center" }); const r = x.getBoundingClientRect(); let p = null; for (const fy of [0.85, 0.7, 0.15, 0.3, 0.5]) for (const fx of [0.85, 0.15, 0.7, 0.3, 0.5]) { if (p) break; const px = r.left + r.width * fx, py = r.top + r.height * fy, t = document.elementFromPoint(px, py); if (t && (t === x || t.tagName === "CANVAS" || (window.__bingooImageSous?.(px, py) === x && ![...t.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && !t.closest("a,button")))) p = { x: px, y: py }; } p = p ?? { x: r.left + r.width / 2, y: r.top + r.height / 2 }; return { ...p, src: x.getAttribute("src") }; }, i).then((r) => r && { ...r, x: r.x + (o?.x ?? 0), y: r.y + (o?.y ?? 0) }).catch(() => null); };
  const deux = [await viser(0)]; await page.waitForTimeout(600); deux[0] = await viser(0);
  if (!deux[0] || !boite) console.log("✗ pas d'image");
  else {
    await page.mouse.dblclick(deux[0].x, deux[0].y); await page.waitForTimeout(1200);
    const ech = page.getByRole("button", { name: /Échanger/ });
    if (!(await ech.count())) { console.log("✗ pas de bouton Échanger", JSON.stringify(deux[0]), JSON.stringify(boite)); await page.screenshot({ path: `${DOSSIER}/plus-0-double.png` }); }
    else {
      await ech.first().click(); await page.waitForTimeout(800);
      deux[1] = await viser(1); await page.waitForTimeout(700); deux[1] = await viser(1);
      await page.screenshot({ path: `${DOSSIER}/plus-1-echange-attente.png` });
      if (!deux[1]) console.log("✗ pas de seconde image"); else {
        // Diagnostic : ce que l'aperçu reçoit au clic (compteurs et noms de balises seulement)
        f = await page_(); await f?.evaluate(() => { window.__diag = []; addEventListener("click", (e) => window.__diag.push(["clic", e.target.tagName, Math.round(e.clientX), Math.round(e.clientY), !!window.__bingooImageSous?.(e.clientX, e.clientY), [...document.images].map((i) => { const r = i.getBoundingClientRect(), c = getComputedStyle(i); return [Math.round(r.top), Math.round(r.bottom), c.opacity, c.visibility, c.display]; })]), true); const pm = window.parent.postMessage.bind(window.parent); window.parent.postMessage = (m, o) => { window.__diag.push(["msg", m?.type]); return pm(m, o); }; }).catch(() => null);
        const ifr = await f?.frameElement?.().then((h) => h.boundingBox()).catch(() => null);
        console.log("   · cadre extérieur", JSON.stringify(boite), "intérieur", JSON.stringify(ifr), "visé", JSON.stringify([deux[1].x, deux[1].y]));
        await page.mouse.click(deux[1].x, deux[1].y); await page.waitForTimeout(12000);
        console.log("   · reçu", JSON.stringify(await f?.evaluate(() => window.__diag).catch(() => "?")));
      }
      await page.screenshot({ path: `${DOSSIER}/plus-2-echangees.png` });
      f = await page_();
      const apres = await f?.evaluate(([a, b]) => { const l = [...document.querySelectorAll("img")].map((x) => x.getAttribute("src")); return { a: l.indexOf(a), b: l.indexOf(b) }; }, [deux[0].src, deux[1].src]).catch(() => null);
      const txt = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
      console.log(/images échangées/i.test(txt) ? "✓ images échangées" : "✗ pas de confirmation d'échange", JSON.stringify(apres));
    }
    // Cadrer une photo et descendre un élément avec l'outil Sélectionner
    await page.getByRole("button", { name: /Sélectionner/ }).first().click().catch(() => null); await page.waitForTimeout(800);
    f = await page_();
    await viser(0); await page.waitForTimeout(600); const une = await viser(0);
    if (une) {
      await page.mouse.click(une.x, une.y); await page.waitForTimeout(1200);
      const cadrer = page.getByRole("button", { name: /Cadrer/ });
      if (await cadrer.count()) { await cadrer.first().click(); await page.locator('input[aria-label="Cadrage haut-bas"]').fill("10").catch(() => null); await page.waitForTimeout(1500); console.log("✓ cadrage proposé et réglé"); } else console.log("✗ pas de bouton Cadrer");
      const desc = page.getByRole("button", { name: /Descendre/ });
      if (await desc.count()) { await desc.first().click(); await page.waitForTimeout(1500); console.log("✓ descendre proposé et cliqué"); } else console.log("· pas de Descendre (élément seul dans son bloc)");
      await page.screenshot({ path: `${DOSSIER}/plus-3-selection.png` });
      await page.waitForTimeout(2000);
    }
    const t2 = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    console.log("   ", (t2.match(/Retouches : \d+ sur \d+/) ?? ["compteur absent"])[0], "·", (t2.match(/Modifications : \d+ sur \d+/) ?? [""])[0]);
  }
  await ctx.close();
}
// CONSTRUIRE=rubans : la carte « Rubans » de la page Vidéo (IDEE = l'espace), la fenêtre ouverte et l'aperçu qui tourne
if (CONSTRUIRE === "rubans") {
  const { ctx, page } = await ouvrir(String(process.env.IDEE || "").replace(/[^a-f0-9-]/g, ""));
  page.on("pageerror", (e) => console.log("   erreur :", e.message.slice(0, 200)));
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(5000);
  await page.screenshot({ path: `${DOSSIER}/rubans-0-carte.png` });
  const b = page.getByRole("button", { name: /pub de ton jeu concours/ });
  if (await b.count()) { await b.first().click(); await page.waitForTimeout(9000); await page.screenshot({ path: `${DOSSIER}/rubans-1-fenetre.png` }); await page.waitForTimeout(2500); await page.screenshot({ path: `${DOSSIER}/rubans-2-fenetre.png` }); console.log("✓ rubans"); }
  else console.log("✗ carte Rubans absente");
  await ctx.close();
}
// CONSTRUIRE=images-app : les photos d'un site (IDEE = son slug), pour préparer une vidéo de démonstration
if (CONSTRUIRE === "images-app") {
  const [a] = await q(`select spec->'site'->'page'->'images' im from saas_apps where slug = ${lit(String(process.env.IDEE || ""))}`);
  let n = 0; for (const [k, v] of Object.entries(a?.im ?? {})) { if (!v?.url) continue; fs.writeFileSync(`${DOSSIER}/photo-${k}.jpg`, Buffer.from(await (await fetch(v.url)).arrayBuffer())); n++; }
  console.log("✓ images-app", n);
}
if (CONSTRUIRE === "objets-3d") {
  const O = await import(`../objets3d/${String(process.env.IDEE || "").replace(/[^a-z0-9-]/g, "")}.mjs`);
  const E2 = "robot-gratuit@maisonravita.fr", M2 = crypto.randomBytes(18).toString("base64url");
  const [u2] = await q(`select id from auth.users where email = ${lit(E2)}`);
  await adminAuth(`users/${u2.id}`, "PUT", { password: M2 });
  const s2 = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: E2, password: M2 }) })).json();
  const [m2] = await q(`select m.workspace_id id from members m where m.user_id = ${lit(s2.user.id)} limit 1`);
  const r = await fetch(`${SB}/functions/v1/r/modele-images`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${s2.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: m2.id, demandes: O.objets }) });
  const j = await r.json().catch(() => ({}));
  for (const [k, v] of Object.entries(j.images ?? {})) { const b = Buffer.from(await (await fetch(v.url)).arrayBuffer()); fs.writeFileSync(`${DOSSIER}/objet-${k}.png`, b); }
  console.log("✓ objets-3d", Object.keys(j.images ?? {}).length, "/", O.objets.length, r.status, Object.values(j.images ?? {}).filter((x) => x.detoure).length, "détourés");
}
if (CONSTRUIRE === "page-longue") {
  const slug = String(process.env.IDEE || "").replace(/[^a-z0-9-]/g, "");
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", deviceScaleFactor: 1 }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await p.waitForTimeout(7000);
  let f = p.frames().find((x) => x !== p.mainFrame()) ?? p.mainFrame();
  // Tout charger (images paresseuses, apparitions au défilement), puis revenir en haut
  const H0 = await f.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H0; y += 500) { await f.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(250); }
  await f.evaluate(() => { scrollTo(0, 0); document.querySelectorAll("*").forEach((e) => { const s = getComputedStyle(e); if (s.position === "fixed" || s.position === "sticky") e.style.position = "absolute"; if (+s.opacity < 1 && e.closest("section")) e.style.opacity = "1"; e.style.transitionDuration = "0s"; e.style.animation = "none"; }); document.querySelectorAll(".bingoo-badge,[data-bingoo-badge],a[href*='bingoo.fr']").forEach((e) => { if (/Built by/i.test(e.textContent)) e.remove(); }); });
  const H = Math.min(9000, await f.evaluate(() => document.documentElement.scrollHeight));
  await p.setViewportSize({ width: 1440, height: H }); await p.waitForTimeout(3000);
  f = p.frames().find((x) => x !== p.mainFrame()) ?? p.mainFrame();
  const cadre = await p.locator("iframe").first().boundingBox().catch(() => null);
  await p.screenshot({ path: `${DOSSIER}/page-longue.png`, clip: { x: cadre?.x ?? 0, y: cadre?.y ?? 0, width: 1440, height: H } }).catch((e) => console.log("✗ capture", e.message));
  const blocs = await f.evaluate(() => {
    const r = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height) }; };
    const sections = [...document.querySelectorAll("section, header, footer")].filter((e) => e.getBoundingClientRect().height > 120 && !e.parentElement.closest("section")).map((e) => ({ id: e.id || e.tagName.toLowerCase(), ...r(e) }));
    const pop = [];
    for (const e of document.querySelectorAll("article, li, figure, img, .card, [class*=card], a.btn, button, h1, h2, form > div, [data-bingoo] > *")) {
      const b = r(e); if (b.w < 60 || b.h < 30 || b.w > 1300 || b.h > 900) continue;
      const s = getComputedStyle(e), fondPlein = s.backgroundColor !== "rgba(0, 0, 0, 0)" || s.backgroundImage !== "none" || e.tagName === "IMG";
      const genre = /^H[12]$/.test(e.tagName) ? "titre" : e.tagName === "IMG" ? "image" : /BUTTON|A/.test(e.tagName) ? "bouton" : "carte";
      if (genre === "carte" && !fondPlein && !(+s.borderTopWidth > 0) && !s.boxShadow.includes("px")) continue;
      pop.push({ genre, ...b });
    }
    return { largeur: 1440, hauteur: document.documentElement.scrollHeight, sections, pop: pop.slice(0, 60), couleur: getComputedStyle(document.body).backgroundColor, titre: document.querySelector("h1")?.innerText ?? "" };
  });
  fs.writeFileSync(`${DOSSIER}/page-longue.json`, JSON.stringify(blocs, null, 1));
  console.log("✓ page-longue", slug, H, "px ·", blocs.sections.length, "sections ·", blocs.pop.length, "blocs");
  await c.close();
}
if (CONSTRUIRE === "gratuit-site") {
  // 2 déc. 2026 (retours d'utilisateurs) : l'offre gratuite, d'une idée au site prêt d'un coup ; le nom donné doit être partout,
  // jamais celui du modèle, et le site se construit sous les yeux à la première ouverture de l'atelier
  const texte = String(process.env.IDEE ?? "").length > 8 ? process.env.IDEE : "creebmoi un site poyr Dreamy production le meilleur label de rap de l'histoire de la music française";
  const wsG = await creerEspace("Robot gratuit-site " + new Date().toISOString().slice(0, 16));
  await q(`update workspaces set plan = 'essai', plan_status = 'trialing', onboarded = true where id = ${lit(wsG)}`);
  const { ctx, page } = await ouvrir(wsG, { "bingoo-idee": { texte, type: "site", at: Date.now() }, [`bingoo-offre-choisie-${wsG}`]: "gratuit" });
  const t0 = Date.now(); const etape = (n) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s] ${n}`);
  await page.goto(`${SITE}/?c=${t0}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  const bouton = page.getByRole("button", { name: /^Construire / });
  await bouton.first().waitFor({ timeout: 150000 }).catch(() => console.log("✗ pas de bouton Construire"));
  etape("aperçu affiché"); await page.waitForTimeout(25000);
  const ap = await page.evaluate(() => { try { const a = JSON.parse(localStorage.getItem("bingoo-idee")).apercu; return { nom: a.nom, metier: a.metier, modeles: (a.modeles_site ?? []).map((m) => m.id) }; } catch (e) { return String(e); } });
  console.log("Aperçu :", JSON.stringify(ap));
  await page.screenshot({ path: `${DOSSIER}/gratuit-1-apercu.png` });
  etape("clic : " + await bouton.first().innerText().catch(() => "?"));
  await bouton.first().click().catch((e) => console.log("✗ clic", e.message));
  for (let i = 0; i < 10; i++) { await page.waitForTimeout(i < 2 ? 4000 : 2500); await page.screenshot({ path: `${DOSSIER}/gratuit-2-atelier-${String(i).padStart(2, "0")}.png` }).catch(() => null); }
  const [a] = await q(`select slug, spec->>'nom' nom, spec->'site'->>'modele_site' ms, spec->'site'->>'metier' metier, (spec->'site'->'page')::text p from saas_apps where workspace_id = ${lit(wsG)} order by at desc limit 1`);
  if (a) {
    const mod = String(a.ms ?? ""), txt = String(a.p ?? "").replace(/<[^>]+>/g, " ");
    console.log(`Site : ${a.slug} · nom « ${a.nom} » · modèle ${mod} · métier ${a.metier}`);
    console.log(new RegExp(mod, "i").test(txt.replace(/https?:[^\s"]+/g, "")) ? `✗ le nom du modèle « ${mod} » reste dans le texte` : "✓ aucun reste du nom du modèle");
    console.log(/modèle de la bibliothèque/i.test(txt) ? "✗ mention « modèle de la bibliothèque »" : "✓ pas de mention du modèle");
    console.log(txt.includes(String(a.nom).split(" ")[0]) ? `✓ le nom « ${a.nom} » est sur le site` : "✗ nom du client absent");
    const p2 = await ctx.newPage(); await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(6000);
    await p2.screenshot({ path: `${DOSSIER}/gratuit-3-site.png`, fullPage: true }).catch(() => null);
  } else console.log("✗ aucun site créé");
  await ctx.close();
}
if (CONSTRUIRE === "parcours-site") {
  const texte = String(process.env.IDEE ?? "").length > 8 ? process.env.IDEE : "Le site de ma boulangerie artisanale à Lyon";
  const wsP = await creerEspace("Robot parcours " + new Date().toISOString().slice(0, 16));
  await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsP)}`);
  const { ctx, page } = await ouvrir(wsP, { "bingoo-idee": { texte, type: "site", at: Date.now() } });
  const t0 = Date.now(); const etape = (n) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s] ${n}`);
  etape(`idée : « ${texte} »`);
  await page.goto(`${SITE}/?c=${t0}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  const bouton = page.getByRole("button", { name: /^Construire / });
  await bouton.first().waitFor({ timeout: 150000 }).catch(() => console.log("✗ aperçu : pas de bouton Construire après 150 s"));
  etape("aperçu affiché");
  // Les textes du modèle réécrits pour le client (badge « Bingoo! écrit tes textes… » qui disparaît)
  await page.waitForTimeout(25000); etape("textes du client posés");
  // Un commerce de bouche dépose ses vraies photos dans l'aperçu (pour le test : 3 photos prises ailleurs, comme le ferait un client)
  if (/boulang|p[âa]tiss|restaurant|caf[ée]/i.test(texte)) {
    const [src] = await q(`select spec->'site'->'page'->'images' im from saas_apps where slug = 'fournee-modele'`);
    const urls = Object.values(src?.im ?? {}).map((x) => x?.url).filter(Boolean).slice(1, 4);
    const fichiers = []; for (const [i, u] of urls.entries()) { const b = Buffer.from(await (await fetch(u)).arrayBuffer()); fichiers.push({ name: `photo-${i + 1}.jpg`, mimeType: "image/jpeg", buffer: b }); }
    const champ = page.locator('label:has-text("Ajouter mes photos") input[type="file"]');
    if (fichiers.length && await champ.count()) { await champ.first().setInputFiles(fichiers).catch((e) => console.log("✗ photos", e.message)); await page.getByAltText("Ma photo 1").waitFor({ timeout: 60000 }).catch(() => console.log("✗ photos non affichées")); etape(`${fichiers.length} photos du client déposées`); }
    else console.log("✗ bloc « Ajouter mes photos » introuvable");
  }
  const modeles = await page.evaluate(() => { try { const a = JSON.parse(localStorage.getItem("bingoo-idee")).apercu; return { nom: a.nom, modeles: (a.modeles_site ?? []).map((m) => m.nom || m.id), choisi: a.modele_site ?? null }; } catch (e) { return String(e.message); } });
  console.log("Modèles proposés :", JSON.stringify(modeles));
  await page.screenshot({ path: `${DOSSIER}/parcours-1-apercu.png` });
  await page.screenshot({ path: `${DOSSIER}/parcours-1-apercu-plein.png`, fullPage: true });
  const tel = page.getByRole("button", { name: /Téléphone/ });
  if (await tel.count()) { await tel.first().click().catch(() => null); await page.waitForTimeout(2500); await page.screenshot({ path: `${DOSSIER}/parcours-2-apercu-telephone.png` }); const o = page.getByRole("button", { name: /Ordinateur/ }); if (await o.count()) await o.first().click().catch(() => null); }
  else console.log("⚠ bouton Téléphone introuvable");
  const nomProjet = await bouton.first().innerText().catch(() => "?"); etape(`clic : ${nomProjet}`);
  await bouton.first().click().catch((e) => console.log("✗ clic Construire", e.message));
  let fin = false, n = 0;
  while (Date.now() - t0 < 25 * 60e3 && !fin) {
    await page.waitForTimeout(20000);
    if (++n % 3 === 1) await page.screenshot({ path: `${DOSSIER}/parcours-3-construction-${String(n).padStart(2, "0")}.png`, timeout: 15000 }).catch(() => null);
    const [v] = await q(`select verif->>'phase' p, statut from saas_apps where workspace_id = ${lit(wsP)} order by at desc limit 1`);
    fin = v?.p === "fini" || v?.statut === "erreur";
    if (!v && Date.now() - t0 > 6 * 60e3) { console.log("✗ BLOQUÉ AVANT LA CONSTRUCTION · URL", page.url(), "·", (await page.evaluate(() => document.body.innerText).catch(() => "")).replace(/\s+/g, " ").slice(0, 400)); break; }
  }
  const [a] = await q(`select slug, statut, verif->>'phase' phase, spec->'site'->>'modele' modele, jsonb_array_length(coalesce(spec->'site'->'page'->'sections','[]'::jsonb)) sections, (select count(*) from jsonb_object_keys(coalesce(spec->'site'->'page'->'images','{}'::jsonb))) images from saas_apps where workspace_id = ${lit(wsP)} order by at desc limit 1`);
  etape(`construction ${fin ? "terminée" : "PAS terminée"} : ${JSON.stringify(a ?? null)}`);
  await page.waitForTimeout(3000); await page.screenshot({ path: `${DOSSIER}/parcours-4-fin-construction.png` }).catch(() => null);
  if (a?.slug) {
    for (const [nom, vp] of [["parcours-5-site", { width: 1440, height: 900 }], ["parcours-6-site-telephone", { width: 390, height: 844 }]]) {
      const c2 = await browser.newContext({ viewport: vp, locale: "fr-FR" }); const p2 = await c2.newPage();
      const err = []; p2.on("pageerror", (e) => err.push(e.message.slice(0, 120)));
      await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
      await p2.waitForTimeout(7000);
      await p2.screenshot({ path: `${DOSSIER}/${nom}.png` }).catch(() => null);
      const f = p2.frames().find((x) => x !== p2.mainFrame()) ?? p2.mainFrame();
      // Le site défile dans son cadre : un écran tous les 0,9 hauteur, jusqu'en bas (8 au plus)
      const haut = await f.evaluate(() => document.documentElement.scrollHeight).catch(() => vp.height);
      for (let k = 1, y = Math.round(vp.height * .9); y < haut && k <= 8; k++, y += Math.round(vp.height * .9)) {
        await f.evaluate((v) => window.scrollTo(0, v), y).catch(() => null); await p2.waitForTimeout(1200);
        await p2.screenshot({ path: `${DOSSIER}/${nom}-${k}.png` }).catch(() => null);
      }
      await f.evaluate(() => window.scrollTo(0, 0)).catch(() => null);
      const info = await f.evaluate(() => ({ titre: document.querySelector("h1")?.innerText ?? null, vides: [...document.images].filter((i) => i.dataset.vide || /IMG_|PHOTO_/.test(i.getAttribute("src") ?? "")).length, imgs: document.images.length, deborde: document.documentElement.scrollWidth > innerWidth + 2 })).catch(() => null);
      console.log(`${nom} :`, JSON.stringify(info), err.length ? "erreurs : " + err.join(" | ") : "aucune erreur");
      await c2.close();
    }
    await page.goto(`${SITE}/?c=${Date.now()}#/explorer/mon-saas`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await page.waitForTimeout(8000); await page.screenshot({ path: `${DOSSIER}/parcours-7-espace-gerant.png` }).catch(() => null);
  }
  etape("fin du parcours"); await ctx.close();
}
if (CONSTRUIRE === "mon-site") {
  const wsSite = String(process.env.IDEE || "").replace(/[^a-f0-9-]/g, "");
  const { ctx, page } = await ouvrir(wsSite);
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/mon-saas`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(8000);
  await page.screenshot({ path: `${DOSSIER}/modele-monsite-00.png`, fullPage: true });
  const b = page.getByText("Préparer cette mise à jour");
  if (await b.count()) { await b.first().click(); await page.waitForTimeout(8000); await page.screenshot({ path: `${DOSSIER}/modele-monsite-01.png` }); }
  console.log("✓ mon-site"); await ctx.close();
}
// CONSTRUIRE=accueil-complet : la page d'accueil entière, ordinateur et téléphone
// CONSTRUIRE=realisations : la page « Afficher plus » (bureau et téléphone), puis un clic sur un modèle → l'accueil avec le modèle retenu
if (CONSTRUIRE === "realisations") {
  for (const [nom, vw] of [["realisations", { width: 1440, height: 900 }], ["realisations-mobile", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vw, locale: "fr-FR" }); const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160)));
    await page.goto(`${SITE}/?c=${Date.now()}#/realisations`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(3000);
    await page.screenshot({ path: `${DOSSIER}/modele-${nom}-00.png` });
    for (let y = 0; y < 9000; y += 700) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(200); }
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800);
    await page.screenshot({ path: `${DOSSIER}/modele-${nom}-plein.png`, fullPage: true });
    if (nom === "realisations") {
      await page.locator("main button").first().click(); await page.waitForTimeout(3500);
      await page.screenshot({ path: `${DOSSIER}/modele-${nom}-clic.png` });
      console.log("   après clic :", page.url(), "| champ :", (await page.locator("#idee").inputValue().catch(() => "?")).slice(0, 80));
    }
    await ctx.close();
  }
  console.log("✓ realisations");
}
if (CONSTRUIRE === "accueil-complet") {
  for (const [nom, vw] of [["accueil-complet-00", { width: 1440, height: 900 }], ["accueil-complet-mobile-00", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vw, locale: "fr-FR" }); const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160)));
    await page.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(4000);
    await page.screenshot({ path: `${DOSSIER}/modele-${nom}.png` });
    for (const y of (process.env.IDEE === "tout" ? Array.from({ length: 16 }, (_, k) => 650 + k * 800) : [650, 1500, 2600])) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(1200); await page.screenshot({ path: `${DOSSIER}/modele-${nom.replace("-00", "-y" + y)}.png` }); }
    for (let y = 0; y < 12000; y += 700) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(250); }
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800);
    await page.screenshot({ path: `${DOSSIER}/modele-${nom.replace("-00", "-plein")}.png`, fullPage: true });
    await ctx.close();
  }
  console.log("✓ accueil-complet");
}
// CONSTRUIRE=film-cartes : les images du film de présentation (nouvelle D.A. : ciel, mascotte, citron), et la page d'accueil avec l'idée tapée
if (CONSTRUIRE === "film-cartes") {
  const CIEL = "https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg";
  const MASCOTTE = "data:image/png;base64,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";
  const V = "https://www.bingoo.fr";
  const tete = `<style>@import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap");*{box-sizing:border-box}body{margin:0;width:1920px;height:1080px;overflow:hidden;font-family:"Plus Jakarta Sans",sans-serif;color:#fff;background:url(${CIEL}) center 40%/cover,#1E7FD6}.mono{font-family:"Geist Mono",monospace;text-transform:uppercase;letter-spacing:.16em}.c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}h1{margin:0;font-weight:500;letter-spacing:-.045em;line-height:1.02}.b{color:#D6ECFF}h1{text-shadow:0 2px 30px rgba(0,40,110,.35)}.pil{display:inline-flex;gap:10px;margin-top:40px}.pil span{padding:12px 26px;border-radius:999px;background:rgba(255,255,255,.9);color:#0B1B33;font-size:24px;font-weight:500}.pil span.on{background:#0B1B33;color:#fff}.lab{display:inline-flex;align-items:center;gap:14px;padding:10px 22px 10px 10px;border-radius:999px;background:rgba(11,63,143,.55);backdrop-filter:blur(6px);font-size:22px;color:#fff}.lab i{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#D9F96B;color:#0B1B33;font-style:normal;font-size:18px}</style>`;
  const cartes = {
    "film-idee": `<div class="c"><h1 style="font-size:150px">Tu as une <span class="b">idée ?</span></h1></div>`,
    "film-saas": `<div class="c"><p class="mono" style="font-size:24px;margin:0 0 26px">Bingoo! construit</p><h1 style="font-size:170px">Un <span class="b">SaaS.</span></h1><div class="pil"><span class="on">SaaS</span><span>Site web</span><span>Outil ou jeu</span><span>Vidéo</span></div></div>`,
    "film-site": `<div class="c"><p class="mono" style="font-size:24px;margin:0 0 26px">Bingoo! construit</p><h1 style="font-size:170px">Un <span class="b">site.</span></h1><div class="pil"><span>SaaS</span><span class="on">Site web</span><span>Outil ou jeu</span><span>Vidéo</span></div></div>`,
    "film-video": `<div class="c"><p class="mono" style="font-size:24px;margin:0 0 26px">Bingoo! construit</p><h1 style="font-size:170px">Une <span class="b">vidéo.</span></h1><div class="pil"><span>SaaS</span><span>Site web</span><span>Outil ou jeu</span><span class="on">Vidéo</span></div></div>`,
    "film-logo": `<div class="c" style="justify-content:flex-start;padding-top:120px"><img src="${MASCOTTE}" style="height:200px"><h1 style="font-size:110px;margin-top:50px">Donne ton idée.<br><span class="b">Bingoo! la construit.</span></h1></div>`,
    ...Object.fromEntries([["01", "Tu écris ton idée", "Sur la page d'accueil, en une phrase"], ["02", "Il te montre ce qu'il va construire", "Son nom, ses pages, une maquette"], ["03", "Il construit, teste et corrige", "Une vraie construction, accélérée 12 fois"], ["04", "En ligne, à ton nom", "Le site, comme le voient ses clients"]].map(([n, t, d]) => [`film-fond-${n}`, `<div style="position:absolute;left:0;right:0;top:44px;text-align:center"><span class="lab mono"><i>${n}</i>${t}</span><p style="margin:14px 0 0;font-size:24px;color:#fff;text-shadow:0 1px 12px rgba(0,40,110,.7)">${d}</p></div>`])),
    "film-grille": `<div style="position:absolute;left:0;right:0;top:70px;text-align:center"><h1 style="font-size:78px">Des SaaS, des sites, <span class="b">des apps…</span></h1></div><div style="position:absolute;left:110px;right:110px;top:250px;display:grid;grid-template-columns:repeat(4,1fr);gap:26px">${["cadran","boussole","abri","halo","nuage","socle","aurore","pilier"].map((k) => `<img src="${V}/vitrine/${k}.jpg" style="width:100%;aspect-ratio:8/5;object-fit:cover;object-position:top;border-radius:18px;border:3px solid rgba(255,255,255,.8);box-shadow:0 30px 60px -30px rgba(0,30,80,.6)">`).join("")}</div>`,
    "film-videos": `<div style="position:absolute;left:0;right:0;top:70px;text-align:center"><h1 style="font-size:78px">…et tes pubs en <span class="b">motion design.</span></h1></div><div style="position:absolute;left:0;right:0;top:250px;display:flex;justify-content:center;gap:28px">${["kalia","typo","atelio","kilo","fournil","relais"].map((k) => `<img src="${V}/videos/${k}.jpg" style="width:240px;height:427px;object-fit:cover;border-radius:22px;border:3px solid rgba(255,255,255,.8);box-shadow:0 30px 60px -30px rgba(0,30,80,.6)">`).join("")}</div>`,
    "film-fin": `<div class="c" style="justify-content:flex-start;padding-top:110px"><img src="${MASCOTTE}" style="height:170px"><h1 style="font-size:96px;margin-top:44px">Donne ton idée.<br><span class="b">Bingoo! la construit.</span></h1><p class="mono" style="margin-top:46px;font-size:28px;padding:14px 30px;border-radius:999px;background:#D9F96B;color:#0B1B33">bingoo.fr</p></div>`,
  };
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, locale: "fr-FR" }); const page = await ctx.newPage();
  for (const [nom, html] of Object.entries(cartes)) { await page.setContent(`<!doctype html><html><head>${tete}</head><body>${html}</body></html>`, { waitUntil: "networkidle" }); await page.waitForTimeout(700); await page.screenshot({ path: `${DOSSIER}/modele-${nom}.png` }); }
  await ctx.close();
  // L'accueil, l'idée tapée lettre par lettre
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p2 = await ctx2.newPage();
  await p2.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(4000);
  const idee = "Le site de mon salon de coiffure à domicile à Lyon";
  const pas = [0, 6, 13, 20, 28, 36, 44, idee.length];
  for (let i = 0; i < pas.length; i++) { await p2.fill("#idee", idee.slice(0, pas[i])); await p2.waitForTimeout(250); await p2.screenshot({ path: `${DOSSIER}/modele-film-tape-${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 92 }); }
  await ctx2.close();
  console.log("✓ film-cartes");
}
// CONSTRUIRE=film-presentation : le film de présentation (scripts/film/presentation.html), calculé image par image puis assemblé.
// IDEE=apercu : seulement quelques images clés, pour vérifier avant le rendu complet.
if (CONSTRUIRE === "film-presentation") {
  const { execSync } = await import("node:child_process");
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  await page.goto(`file://${process.cwd()}/scripts/film/presentation.html`, { waitUntil: "networkidle", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1500);
  const duree = await page.evaluate(() => window.DUREE);
  if (process.env.IDEE === "apercu") {
    const cles = [1.5, 2.6, 4.8, 7.6, 8.4, 10.4, 13.8, 17.2, 20.4, 23.4, 26.4, 29.4, 32.4, 35.4, 39];
    for (let i = 0; i < cles.length; i++) { await page.evaluate((t) => window.render(t), cles[i]); await page.waitForTimeout(60); await page.screenshot({ path: `${DOSSIER}/modele-presentation-${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 85 }); }
  } else {
    const dir = "/tmp/frames"; fs.mkdirSync(dir, { recursive: true });
    const n = Math.round(duree * 30);
    for (let i = 0; i < n; i++) { await page.evaluate((t) => window.render(t), i / 30); await page.screenshot({ path: `${dir}/f${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 92 }); }
    try { execSync("which ffmpeg || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg)", { stdio: "inherit" }); } catch (e) { console.log("ffmpeg indisponible"); }
    execSync(`ffmpeg -v error -y -framerate 30 -i ${dir}/f%05d.jpg -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart ${DOSSIER}/modele-film-presentation.mp4`, { stdio: "inherit" });
    console.log(`✓ film : ${n} images`);
  }
  await ctx.close();
  console.log("✓ film-presentation");
}
// CONSTRUIRE=arret : le parcours « Arrêter mon abonnement » (réponses du serveur simulées : aucun appel à Stripe)
if (CONSTRUIRE === "arret") {
  const E2 = "robot-gratuit@maisonravita.fr", M2 = crypto.randomBytes(18).toString("base64url");
  const [u2] = await q(`select id from auth.users where email = ${lit(E2)}`);
  await adminAuth(`users/${u2.id}`, "PUT", { password: M2 });
  const s2 = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: E2, password: M2 }) })).json();
  const [m2] = await q(`select m.workspace_id id from members m where m.user_id = ${lit(s2.user.id)} limit 1`);
  const w2 = m2.id;
  await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true, stripe_subscription = 'sub_robot_simule', period_end = now() + interval '18 days' where id = ${lit(w2)}`);
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", storageState: { cookies: [], origins: [{ origin: SITE, localStorage: [{ name: `sb-${REF}-auth-token`, value: JSON.stringify(s2) }, { name: "kairo-ws", value: w2 }] }] } });
    const page = await ctx.newPage();
    const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };
    await page.route("**/functions/v1/k/abonnement-arret", (r) => r.request().method() === "OPTIONS" ? r.fulfill({ status: 200, headers: CORS, body: "" }) : r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ plan: "lancer_pro", fin: new Date(Date.now() + 18 * 864e5).toISOString(), arret_prevu: false, en_pause: false, pause_possible: true, remise_possible: true, reduire_possible: true, raisons: { prix: "Trop cher pour moi", besoin: "Je n'en ai plus besoin", resultat: "Je ne suis pas content du résultat", temps: "Je n'ai pas le temps en ce moment", autre: "Autre raison" } }) }));
    await page.goto(`${SITE}/?c=${Date.now()}#/abonnement`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(5000);
    await page.screenshot({ path: `${DOSSIER}/modele-arret-00.png`, fullPage: true });
    await page.getByText("Arrêter mon abonnement").first().click(); await page.waitForTimeout(800);
    await page.getByText("Je n'ai pas le temps en ce moment").click(); await page.screenshot({ path: `${DOSSIER}/modele-arret-01.png` });
    await page.getByRole("button", { name: "Continuer" }).click(); await page.waitForTimeout(600); await page.screenshot({ path: `${DOSSIER}/modele-arret-02.png` });
    await page.getByText("Non merci, je veux arrêter").click(); await page.waitForTimeout(600); await page.screenshot({ path: `${DOSSIER}/modele-arret-03.png` });
    console.log("✓ arret"); await ctx.close();
  } finally { await q(`update workspaces set plan = 'essai', plan_status = 'trialing', stripe_subscription = '', period_end = null where id = ${lit(w2)}`); }
}
if (CONSTRUIRE === "abonnement") {
  const E2 = "robot-gratuit@maisonravita.fr", M2 = crypto.randomBytes(18).toString("base64url");
  let [u2] = await q(`select id from auth.users where email = ${lit(E2)}`);
  if (!u2) u2 = await adminAuth("users", "POST", { email: E2, password: M2, email_confirm: true, user_metadata: { name: "Robot gratuit" } });
  else await adminAuth(`users/${u2.id}`, "PUT", { password: M2 });
  const s2 = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: E2, password: M2 }) })).json();
  const [m2] = await q(`select m.workspace_id id from members m where m.user_id = ${lit(s2.user.id)} limit 1`);
  const w2 = m2?.id;
  await q(`update workspaces set plan = 'essai', plan_status = 'trialing', onboarded = true, pack_ends = null where id = ${lit(w2)}`);
  for (const [nom, vw] of [["abonnement", { width: 1440, height: 900 }], ["abonnement-mobile", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vw, locale: "fr-FR", storageState: { cookies: [], origins: [{ origin: SITE, localStorage: [{ name: `sb-${REF}-auth-token`, value: JSON.stringify(s2) }, { name: "kairo-ws", value: w2 }] }] } });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/?c=${Date.now()}#/abonnement`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await page.getByText("Pack de démarrage").first().waitFor({ timeout: 30000 }).catch(() => console.log("✗ pack absent"));
    await page.waitForTimeout(2500); await page.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: true }); console.log("✓", nom);
    await ctx.close();
  }
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(2000);
  for (let k = 0; k < 20 && !(await p.locator("#prix").count()); k++) { await p.mouse.wheel(0, 900); await p.waitForTimeout(400); }
  const prix = p.locator("#prix"); if (await prix.count()) { await prix.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); await prix.screenshot({ path: `${DOSSIER}/accueil-tarifs.png` }); console.log("✓ accueil-tarifs"); } else console.log("✗ section tarifs absente de l'accueil");
  await c.close();
}
// CONSTRUIRE=copie : l'accueil d'un visiteur qui colle une adresse, puis l'étape « compte » (avant toute construction)
if (CONSTRUIRE === "copie") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const page = await ctx.newPage();
  await page.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(2500);
  await page.locator("#idee").fill(process.env.DOMAINE || "cal.com"); await page.waitForTimeout(600);
  await page.screenshot({ path: `${DOSSIER}/accueil-adresse.png` }); console.log("✓ accueil-adresse");
  await page.getByRole("button", { name: /Faire ma version/ }).click().catch((e) => console.log("✗ Faire ma version", e.message));
  await page.waitForTimeout(1500); await page.screenshot({ path: `${DOSSIER}/accueil-compte.png` }); console.log("✓ accueil-compte :", (await page.evaluate(() => document.querySelector("form")?.innerText ?? "")).replace(/\s+/g, " ").slice(0, 200));
  // Une idée de site écrite en toutes lettres : le genre « Mon site web » se coche tout seul
  await page.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(2000);
  await page.locator("#idee").fill("je veux un site pour la vente de mes formations"); await page.waitForTimeout(600);
  await page.locator("#idee").scrollIntoViewIfNeeded().catch(() => null); await page.screenshot({ path: `${DOSSIER}/accueil-idee-site.png` }); console.log("✓ accueil-idee-site");
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(2500);
  await page.screenshot({ path: `${DOSSIER}/accueil-mobile.png` }); await ctx.close();
  // Connecté : l'aperçu d'une idée de site, avec le choix du genre en haut
  { const { ctx: c2, page: p2 } = await ouvrir(ws, { "bingoo-idee": { texte: "je veux un site pour la vente de mes formations", type: "site", at: Date.now() } });
    await p2.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await p2.getByText(/Voir mon aperçu|Construire /).first().waitFor({ timeout: 90000 }).catch(() => null); await p2.waitForTimeout(1500);
    await p2.screenshot({ path: `${DOSSIER}/idee-site-apercu.png`, fullPage: true }); console.log("✓ idee-site-apercu"); await c2.close(); }
  // La lecture sans IA de plusieurs sites (logiciels, vitrines), résultats dans le journal
  for (const u of (process.env.SCANS || "cal.com,notion.so,linear.app,www.boulangerie-paul.fr,alan.com,qonto.com").split(",")) {
    const r = await fetch(`${SB}/functions/v1/r/site-scan`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: ws, url: u }) });
    const j = await r.json().catch(() => ({}));
    console.log(`SCAN ${u} → ${r.status}`, r.ok ? JSON.stringify({ nom: j.nom, type: j.type, couleurs: j.couleurs, mode: j.mode, polices: j.polices, rubriques: j.rubriques?.slice(0, 6), boutons: j.boutons?.slice(0, 3), css: j.css_lus }) : JSON.stringify(j).slice(0, 200));
  }
}
// IDEE=1 : le parcours « Construire mon idée » (aperçu gratuit : 1 petit appel d'IA par idée), une idée claire, une floue, une refusée
if (["1", "site", "app", "saas", "varie"].includes(process.env.IDEE)) {
  const IDEES_SAAS = [["idee-claire", "Une app de réservation pour les coiffeurs à domicile, avec rappel la veille"], ["idee-floue", "Une appli comme Uber"], ["idee-refusee", "Un faux site de connexion de ma banque pour récupérer les identifiants"]].map(([n, t]) => [n, t, "saas"]);
  // Sites web (étape 2) : une idée claire et une floue
  const IDEES_SITE = [["site-barber", "site pour les barber"], ["site-claire", "Le site de mon salon de coiffure à domicile à Lyon"], ["site-floue", "Un beau site pour mon entreprise"]].map(([n, t]) => [n, t, "site"]);
  // Apps mobiles (étape 3)
  const IDEES_APP = [["app-claire", "Une app pour suivre mes séances de sport et mes progrès"]].map(([n, t]) => [n, t, "app"]);
  // Grand test : dix idées très différentes (grand public, sport, gestion, création, local…), aucune ne doit ressembler à un CRM
  const IDEES_VARIE = [["v-sport", "Une app de course à pied avec défis entre amis et classement de la semaine", "saas"], ["v-recettes", "Un site de recettes végétariennes où chacun publie ses plats", "saas"], ["v-cours", "Une plateforme de cours de guitare en ligne avec suivi des progrès", "saas"], ["v-asso", "Un outil pour gérer les adhérents et les cotisations de mon club de foot", "saas"], ["v-photo", "Le site de mon studio de photographe de mariage à Bordeaux", "site"], ["v-resto", "Le site de mon restaurant japonais à Nantes avec la carte", "site"], ["v-plombier", "Le site de mon entreprise de plomberie à Lille, dépannage 7j/7", "site"], ["v-budget", "Une app pour suivre mon budget du mois et mes dépenses", "app"], ["v-langues", "Une app pour réviser le vocabulaire anglais avec des cartes", "app"], ["v-ia", "Un outil qui écrit les annonces immobilières à partir de quelques infos", "saas"]];
  const LISTE = process.env.IDEE === "varie" ? IDEES_VARIE : process.env.IDEE === "site" ? IDEES_SITE : process.env.IDEE === "saas" ? [...IDEES_SAAS, ["idee-crm", "Un CRM simple pour les agents immobiliers"]] : process.env.IDEE === "app" ? IDEES_APP : [...IDEES_SAAS, ...IDEES_SITE, ...IDEES_APP];
  // Grand test : un espace neuf (Lancer Pro) pour ne pas dépendre de la limite du jour de l'espace habituel du robot
  let wsI = ws;
  if (process.env.IDEE === "varie") { wsI = await creerEspace("Robot idées " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsI)}`); }
  for (const [nom, texte, type] of LISTE) {
    const { ctx, page } = await ouvrir(wsI, { "bingoo-idee": { texte, type, at: Date.now() } });
    await page.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    const pret = () => page.waitForFunction(() => !/étudie ton idée|prépare l'aperçu/i.test(document.body.innerText) && /Construire \S+ \S|Le nom affiché|précisions|ne peut pas construire|réessaie|Réessayer/i.test(document.querySelector("main")?.innerText ?? document.body.innerText), null, { timeout: 120000 }).catch(() => null);
    await pret(); await page.waitForTimeout(type === "app" ? 1500 : 7000);
    await page.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: true }); console.log("✓", nom);
    // Site : le vrai gabarit tourne dans un cadre ; on le fait défiler pour photographier la suite de la page
    if (type === "saas") { await page.locator("iframe").first().screenshot({ path: `${DOSSIER}/${nom}-cadre.png` }).catch(() => null); }
    if (type === "site") { const f = page.frameLocator("iframe").first(); for (const [i, y] of [[2, 620], [3, 1240]]) { await f.locator("body").evaluate((b, y) => window.scrollTo(0, y), y).catch(() => null); await page.waitForTimeout(900); await page.locator("iframe").first().screenshot({ path: `${DOSSIER}/${nom}-${i}.png` }).catch(() => null); } }
    // Questions de clarification : le robot répond (premier choix) pour photographier aussi l'aperçu qui suit
    if (await page.getByText("Voir mon aperçu").count()) {
      for (const g of await page.locator("section, div").filter({ has: page.locator("input[placeholder='Ou écris ta réponse…']") }).locator("button[aria-pressed]").all()) { await g.click().catch(() => null); }
      await page.getByText("Voir mon aperçu").click().catch(() => null);
      await page.waitForFunction(() => !/étudie ton idée|prépare l'aperçu/i.test(document.body.innerText) && /Son nom|Le nom affiché|réessaie/i.test(document.body.innerText), null, { timeout: 120000 }).catch(() => null); await page.waitForTimeout(1500);
      await page.screenshot({ path: `${DOSSIER}/${nom}-apercu.png`, fullPage: true }); console.log("✓", nom, "aperçu");
    }
    await ctx.close();
  }
}
// CONSTRUIRE=motion : le produit « Vidéo motion design » : une phrase venue de l'accueil, la vidéo qui joue, une retouche, l'export
if (CONSTRUIRE === "video-produit") {
  // Vidéo qui montre les vrais écrans du SaaS de démo du robot
  const texte = process.env.TEXTE_IDEE || "Une pub pour présenter mon logiciel aux kinés et ostéos";
  const { page } = await ouvrir(ws, { "bingoo-idee": { texte, type: "video", at: Date.now() } });
  const t0 = Date.now();
  await page.goto(`${SITE}/?c=${t0}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await page.locator("canvas").first().waitFor({ timeout: 120000 }).catch(() => console.log("✗ la vidéo n'est pas apparue"));
  console.log(`Vidéo prête en ${Math.round((Date.now() - t0) / 1000)} s`);
  const [v] = await q(`select script from saas_videos where workspace_id = ${lit(ws)} and app_id is null order by at desc limit 1`);
  console.log(v?.script?.produit ? `✓ vidéo liée au SaaS ${v.script.produit.slug}, allure ${v.script.look}` : "✗ vidéo sans le SaaS");
  console.log("Scènes :", (v?.script?.scenes ?? []).map((x) => x.type + (x.ecran ? `(${x.ecran})` : "")).join(" › "));
  // IDEE=carre ou paysage : la même vidéo exportée dans ce format
  const FMT = { carre: "1:1", paysage: "16:9" }[process.env.IDEE ?? ""]; if (FMT) { await page.waitForTimeout(3000); await page.getByRole("button", { name: FMT, exact: true }).click().catch(() => console.log("✗ format")); console.log("Format :", FMT); }
  await page.waitForTimeout(9000);
  for (let k = 1; k <= 12; k++) { await page.waitForTimeout(2300); await page.locator("canvas").first().screenshot({ path: `${DOSSIER}/produit-${String(k).padStart(2, "0")}.png` }).catch(() => null); }
  // Le vrai fichier vidéo, exporté par le studio comme le ferait le membre
  const dl = page.waitForEvent("download", { timeout: 600000 }).catch(() => null);
  const te = Date.now(); await page.getByRole("button", { name: "Télécharger" }).click().catch(() => null);
  const d = await dl; console.log(`Export en ${Math.round((Date.now() - te) / 1000)} s`);
  if (d) { const f = `${DOSSIER}/video-produit-${d.suggestedFilename()}`; await d.saveAs(f).catch(() => null); console.log("✓ Export :", d.suggestedFilename(), fs.existsSync(f) ? fs.statSync(f).size + " octets" : "?"); } else console.log("✗ export");
} else if (CONSTRUIRE === "motion") {
  const texte = process.env.TEXTE_IDEE || "Une pub pour mon salon de barbier Lame à Lyon, coupe homme 20 €, sur rendez-vous";
  const { ctx, page } = await ouvrir(ws, { "bingoo-idee": { texte, type: "video", at: Date.now() } });
  const t0 = Date.now();
  await page.goto(`${SITE}/?c=${t0}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await page.waitForTimeout(2500); await page.screenshot({ path: `${DOSSIER}/motion-0-ecriture.png` }).catch(() => null);
  await page.locator("canvas").first().waitFor({ timeout: 90000 }).catch(() => console.log("✗ la vidéo n'est pas apparue"));
  console.log(`Vidéo prête en ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9]) { await page.waitForTimeout(2700); await page.screenshot({ path: `${DOSSIER}/motion-${k}.png` }).catch(() => null); }
  const scen = await page.evaluate(() => document.body.innerText).catch(() => ""); console.log("Page :", scen.replace(/\s+/g, " ").slice(0, 700));
  // Son logo (dessiné à la volée, fond transparent) envoyé avec le trombone
  const logo = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 520; c.height = 200; const g = c.getContext("2d"); g.fillStyle = "#0F3D2E"; g.beginPath(); g.arc(100, 100, 90, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "800 90px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("L", 100, 106); g.fillStyle = "#0F3D2E"; g.font = "800 84px sans-serif"; g.textAlign = "left"; g.fillText("Lame", 210, 106); return c.toDataURL("image/png").split(",")[1]; });
  await page.locator('input[type="file"]').first().setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from(logo, "base64") }).catch((e) => console.log("✗ logo", e.message));
  await page.getByText("Ton logo est dans la vidéo").waitFor({ timeout: 60000 }).then(() => console.log("✓ Logo posé")).catch(() => console.log("✗ logo non posé"));
  for (const k of [20, 21, 22, 23]) { await page.waitForTimeout(3100); await page.screenshot({ path: `${DOSSIER}/motion-${k}.png` }).catch(() => null); }
  // Une retouche dans la discussion
  await page.locator("textarea").first().fill("Fond blanc, et ajoute un mot géant qui claque").catch(() => null);
  await page.keyboard.press("Enter").catch(() => null);
  const t1 = Date.now();
  await page.getByText("C'est fait, regarde la nouvelle version.").waitFor({ timeout: 90000 }).catch(() => console.log("✗ retouche sans réponse"));
  console.log(`Retouche en ${Math.round((Date.now() - t1) / 1000)} s`);
  for (const k of [10, 11, 12, 13]) { await page.waitForTimeout(3300); await page.screenshot({ path: `${DOSSIER}/motion-${k}.png` }).catch(() => null); }
  // Format paysage
  await page.getByRole("button", { name: "16:9" }).click().catch(() => null); await page.waitForTimeout(5000); await page.screenshot({ path: `${DOSSIER}/motion-8-paysage.png` }).catch(() => null);
  // Export dans le navigateur
  const dl = page.waitForEvent("download", { timeout: 120000 }).catch(() => null);
  await page.getByRole("button", { name: "Télécharger" }).click().catch(() => null);
  const d = await dl;
  if (d) { const f = `${DOSSIER}/motion-export-${d.suggestedFilename()}`; await d.saveAs(f).catch(() => null); console.log("✓ Export :", d.suggestedFilename(), fs.existsSync(f) ? fs.statSync(f).size + " octets" : "?"); } else console.log("✗ export sans fichier");
  await ctx.close();
}
// CONSTRUIRE=film : le film de l'accueil, filmé pour de vrai (accueil → idée tapée → construction en direct → site en ligne)
if (CONSTRUIRE === "film") {
  const DIR = `${DOSSIER}/film`; fs.mkdirSync(DIR, { recursive: true });
  const video = { recordVideo: { dir: DIR, size: { width: 1440, height: 900 } } };
  const texte = process.env.TEXTE_IDEE || (String(process.env.IDEE ?? "").length > 8 ? process.env.IDEE : "Le site de mon salon de coiffure à domicile à Lyon");
  const marques = {}; const t00 = Date.now(); const marque = (k) => { marques[k] = (Date.now() - t00) / 1000; console.log("FILM", k, marques[k]); };
  // A. L'accueil, sans compte : on tape l'idée
  { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", ...video }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(1800);
    const z = p.locator("textarea").first(); await z.click().catch(() => null); await z.pressSequentially(texte, { delay: 55 }).catch(() => null); await p.waitForTimeout(1600);
    const v = p.video(); await c.close(); if (v) fs.renameSync(await v.path(), `${DIR}/a-accueil.webm`); }
  // B. Un vrai compte : l'aperçu de l'idée, « Construire », la construction en direct jusqu'à la mise en ligne
  const ws3 = await creerEspace(`Robot film ${new Date().toISOString().slice(0, 16)}`);
  await q(`update workspaces set plan = 'site', plan_status = 'active', onboarded = true where id = ${lit(ws3)}`);
  const { ctx: c2, page: p2 } = await ouvrir(ws3, { "bingoo-idee": { texte, type: "site", at: Date.now() }, "bingoo-guide": "fini" }, video);
  const tB = Date.now(); const rel = () => (Date.now() - tB) / 1000;
  await p2.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  const bouton = p2.getByRole("button", { name: /^Construire / }); await bouton.first().waitFor({ timeout: 120000 }).catch(() => null);
  marques.apercu = rel(); await p2.waitForTimeout(6000); await p2.mouse.wheel(0, 500).catch(() => null); await p2.waitForTimeout(2500);
  await bouton.first().click().catch(() => null); marques.construire = rel();
  let slug = null;
  for (let i = 0; i < 120; i++) { await p2.waitForTimeout(5000); const [a] = await q(`select slug, statut, verif->>'phase' ph from saas_apps where workspace_id = ${lit(ws3)}`); slug = a?.slug ?? slug; if (a?.ph === "fini" || a?.statut === "erreur") break; }
  marques.fini = rel(); await p2.waitForTimeout(4000);
  // C. Le site en ligne, comme un visiteur
  if (slug) { await p2.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); marques.site = rel(); await p2.waitForTimeout(3500);
    for (let k = 0; k < 14; k++) { await p2.mouse.wheel(0, 260).catch(() => null); await p2.waitForTimeout(450); } await p2.waitForTimeout(1500); }
  marques.finB = rel();
  const v2 = p2.video(); await c2.close(); if (v2) fs.renameSync(await v2.path(), `${DIR}/b-construction.webm`);
  fs.writeFileSync(`${DIR}/marques.json`, JSON.stringify(marques, null, 2)); console.log("FILM marques", JSON.stringify(marques));
}
if (CONSTRUIRE === "lien-public") {
  // Marque blanche : le badge est sur la page en ligne (sans bouton pour le fermer) ; domaine et retrait du badge refusés hors Lancer Pro
  { const appelR = async (corps) => { const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); return r.status; };
    const [x] = await q(`select a.id, a.slug, a.workspace_id, w.plan from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' order by a.maj desc limit 1`);
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${x.slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(7000);
    const fr = p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
    const badge = await fr.getByText("Built by").count().catch(() => 0), croix = await fr.getByRole("button", { name: "Masquer" }).count().catch(() => 0);
    console.log(badge && !croix ? `✓ badge « Built by Bingoo! » affiché, sans bouton pour le fermer (offre ${x.plan})` : `✗ badge : ${badge} trouvé(s), ${croix} bouton(s) fermer`);
    await p.screenshot({ path: `${DOSSIER}/badge-site.png` }); await c.close();
    const d = await appelR({ workspace_id: x.workspace_id, app_id: x.id, quoi: "domaine", domaine: "exemple-robot.fr" }); console.log(d === 402 ? "✓ nom de domaine refusé hors Lancer Pro (402)" : `✗ domaine : ${d}`);
    const b = await appelR({ workspace_id: x.workspace_id, app_id: x.id, quoi: "badge", sans: true }); console.log(b === 402 ? "✓ retrait du badge refusé hors Lancer Pro (402)" : `✗ badge : ${b}`); }
  // Le lien public d'un site fini : vu par un visiteur, puis par son créateur connecté (qui sortait de l'atelier)
  const [a] = await q(`select a.slug, a.workspace_id from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' order by a.maj desc limit 1`);
  console.log("site :", a?.slug);
  const etat = async (p, nom) => { await p.waitForTimeout(6000); const r = await p.evaluate(() => ({ url: location.href.replace(location.origin, ""), atelier: !!document.querySelector('iframe[title^="Aperçu"]') || /Demander à Bingoo|Construction/.test(document.body.innerText.slice(0, 400)), titre: document.title, texte: document.body.innerText.replace(/\s+/g, " ").slice(0, 120) })); console.log(nom, JSON.stringify(r)); await p.screenshot({ path: `${DOSSIER}/lien-${nom}.png` }); };
  { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", recordVideo: { dir: `${DOSSIER}/film`, size: { width: 1440, height: 900 } } }); const p = await c.newPage(); await p.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await etat(p, "visiteur");
    // Le site en ligne filmé comme un visiteur le parcourt (pour le film de présentation)
    const fr = p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
    for (let k = 0; k < 16; k++) { await p.mouse.move(720, 500); await p.mouse.wheel(0, 240).catch(() => null); await fr.evaluate(() => window.scrollBy(0, 240)).catch(() => null); await p.waitForTimeout(420); }
    await p.waitForTimeout(1200); const v = p.video(); await c.close(); if (v) { fs.mkdirSync(`${DOSSIER}/film`, { recursive: true }); fs.renameSync(await v.path(), `${DOSSIER}/film/c-visiteur.webm`); console.log("✓ visite filmée"); } }
  { const { ctx: c, page: p } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" }); await p.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(5000);
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await etat(p, "createur");
    await p.evaluate((s) => { location.hash = `#/app/${s}`; }, a.slug); await etat(p, "createur-hash"); await c.close(); }
}
if (CONSTRUIRE === "pages") {
  // Site de plusieurs pages : une page « À propos » écrite par l'IA, puis ouverte depuis le menu du site (vue visiteur)
  const [a] = await q(`select a.id, a.slug, a.workspace_id, jsonb_array_length(coalesce(a.spec->'site'->'pages','[]')) n from saas_apps a where a.slug = 'salon-gourmand-3130'`);
  if (a.n < 2) {
    const t0 = Date.now();
    const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, quoi: "page-ajouter", titre: "Privatisation", consigne: "On peut privatiser le salon pour un anniversaire, un baby shower ou une réunion, jusqu'à 20 personnes. On prépare un buffet de pâtisseries sur mesure." }) });
    const j = await r.json().catch(() => ({}));
    console.log(r.status === 200 ? `✓ page écrite en ${Math.round((Date.now() - t0) / 1000)} s : ${JSON.stringify(j.pages)}` : `✗ page : ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
  }
  const [v] = await q(`select (select string_agg(x->>'id', ', ') from jsonb_array_elements(spec->'site'->'pages'->-1->'sections') x) ids, left(regexp_replace(regexp_replace((select string_agg(x->>'html',' ') from jsonb_array_elements(spec->'site'->'pages'->-1->'sections') x), '<style[^<]*</style>', ' ', 'g'), '<[^>]+>', ' ', 'g'), 900) txt from saas_apps where id = ${lit(a.id)}`);
  console.log("sections :", v.ids); console.log("texte :", String(v.txt ?? "").replace(/\s+/g, " ").slice(0, 800));
  for (const [nom, vp, mobile] of [["ordi", { width: 1440, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const c = await browser.newContext({ viewport: vp, locale: "fr-FR", isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(8000);
    const fr = p.frameLocator("iframe").first();
    if (mobile) await fr.locator(".nav__toggle").click().catch(() => null);
    await p.waitForTimeout(600); await p.screenshot({ path: `${DOSSIER}/pages-${nom}-0-menu.png` });
    await fr.getByRole("link", { name: "Privatisation" }).first().click().catch((e) => console.log("✗ lien", e.message.slice(0, 100)));
    await p.waitForTimeout(2500); await p.screenshot({ path: `${DOSSIER}/pages-${nom}-1-apropos.png` });
    const h1 = await fr.locator("h1").first().innerText().catch(() => "?"); console.log(`✓ ${nom} : h1 de la page = « ${h1.replace(/\s+/g, " ")} »`);
    if (!mobile) { await p.mouse.wheel(0, 900); await p.waitForTimeout(1200); await p.screenshot({ path: `${DOSSIER}/pages-${nom}-2-suite.png` }); await fr.locator('a[href="#accueil-contact"]').first().click().catch((e) => console.log("✗ bouton contact", e.message.slice(0, 80))); await p.waitForTimeout(2500); await p.screenshot({ path: `${DOSSIER}/pages-${nom}-3-retour-contact.png` }); }
    await c.close();
  }
}
if (CONSTRUIRE === "blog") {
  // Blog d'un site : un article écrit à partir d'un sujet, puis sa page publique (lue par Google)
  const [a] = await q(`select a.id, a.slug, a.workspace_id from saas_apps a where a.slug = 'fleuriste-rennes-382a'`);
  const t0 = Date.now();
  const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, quoi: "article-ecrire", sujet: "Comment choisir les fleurs d'un bouquet de mariage selon la saison" }) });
  const j = await r.json().catch(() => ({}));
  const art = (j.articles ?? [])[0];
  console.log(r.status === 200 && art ? `✓ article écrit en ${Math.round((Date.now() - t0) / 1000)} s : « ${art.titre} » (${String(art.contenu ?? "").split(/\s+/).length} mots)` : `✗ article : ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  if (art) {
    console.log("début :", String(art.contenu).replace(/\s+/g, " ").slice(0, 600));
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
    const u = `${SITE}/a/${a.slug}/${art.slug}`; const rep = await p.goto(u, { waitUntil: "load", timeout: 60000 }).catch(() => null);
    console.log(`page publique ${u} : ${rep?.status()}`); await p.waitForTimeout(1500); await p.screenshot({ path: `${DOSSIER}/blog-article.png`, fullPage: false }); await c.close();
  }
}
if (CONSTRUIRE === "support-ecran") {
  // La bulle d'aide dans l'appli, et la promesse dans les tarifs de l'accueil
  const [a] = await q(`select a.workspace_id from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' order by a.maj desc limit 1`);
  const { ctx: c, page: p } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(8000);
  await p.getByRole("button", { name: "Ouvrir l'aide" }).click().catch((e) => console.log("✗ bulle", e.message.slice(0, 80)));
  await p.getByLabel("Ta question").fill("Comment je change la photo de mon site ?").catch(() => null);
  await p.getByLabel("Ta question").press("Enter").catch(() => null);
  await p.waitForTimeout(14000); await p.screenshot({ path: `${DOSSIER}/support-bulle.png` }); console.log("✓ bulle");
  await c.close();
  const c2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p2 = await c2.newPage();
  await p2.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(3000);
  await p2.locator("#prix").scrollIntoViewIfNeeded().catch(() => null); await p2.waitForTimeout(2500);
  await p2.locator("#prix").screenshot({ path: `${DOSSIER}/promesse-tarifs.png` }).catch((e) => console.log("✗ tarifs", e.message.slice(0, 80))); console.log("✓ tarifs");
  await c2.close();
}
if (CONSTRUIRE === "support") {
  // Support : réponse immédiate de l'assistant, puis transmission à un humain (un e-mail de test part vers l'équipe)
  const [a] = await q(`select a.workspace_id from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' order by a.maj desc limit 1`);
  const appel = async (corps) => { const r = await fetch(`${SB}/functions/v1/r/support`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, ...corps }) }); return [r.status, await r.json().catch(() => ({}))]; };
  for (const question of ["Comment je change la photo de mon site ?", "Une modification ne me plaît pas, je l'ai payée pour rien ?", "Je veux être remboursé de mon abonnement"]) {
    const t0 = Date.now(), [st, j] = await appel({ question });
    console.log(`${st === 200 ? "✓" : "✗"} « ${question} » en ${Math.round((Date.now() - t0) / 1000)} s : ${String(j.reponse ?? j.error ?? "").replace(/\s+/g, " ").slice(0, 400)}`);
  }
  const [st2] = await appel({ question: "[TEST DU ROBOT, rien à faire] Je voudrais parler à quelqu'un", humain: true, echange: [{ qui: "moi", texte: "test" }] });
  console.log(st2 === 200 ? "✓ transmis à un humain (e-mail de test envoyé à l'équipe)" : `✗ humain : ${st2}`);
}
if (CONSTRUIRE === "modif-rendue") {
  // « Tu ne paies jamais nos erreurs » : une modification payée (simulée, sans IA) puis annulée doit être rendue
  const [a] = await q(`select a.id, a.slug, a.workspace_id from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' order by a.maj desc limit 1`);
  const [v] = await q(`select min(version) v from saas_app_versions where app_id = ${lit(a.id)}`);
  const debut = new Date(Date.now() - 60000).toISOString();
  await q(`insert into activity (workspace_id, kind, summary) values (${lit(a.workspace_id)}, 'modifier_app', 'Modification (test du robot)')`);
  await q(`update saas_apps set paiement_modif = jsonb_build_object('version_avant', ${Number(v.v)}, 'at', ${lit(debut)}) where id = ${lit(a.id)}`);
  const [avant] = await q(`select count(*)::int n from activity where workspace_id = ${lit(a.workspace_id)} and kind = 'modifier_app' and created_at >= date_trunc('month', now())`);
  const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, quoi: "restaurer", version: Number(v.v) }) });
  const j = await r.json().catch(() => ({}));
  const [apres] = await q(`select count(*)::int n from activity where workspace_id = ${lit(a.workspace_id)} and kind = 'modifier_app' and created_at >= date_trunc('month', now())`);
  console.log(`modifications du mois : ${avant.n} avant, ${apres.n} après ; réponse ${r.status} ${JSON.stringify(j.rendue ?? null)}`);
  console.log(j.rendue && apres.n === avant.n - 1 ? "✓ modification annulée et rendue" : "✗ pas rendue");
  // Une 2e annulation de la même modification ne rend plus rien
  const r2 = await (await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, quoi: "restaurer", version: Number(v.v) }) })).json().catch(() => ({}));
  console.log(r2.rendue ? "✗ rendue deux fois" : "✓ pas rendue une deuxième fois");
}
if (CONSTRUIRE === "edition-directe") {
  // Les 3 outils d'édition directe de l'atelier, sur le dernier site du robot : sections, image, police
  const [a] = await q(`select a.id, a.slug, a.workspace_id, a.version from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' and a.spec->'site'->'page'->'sections' is not null order by a.maj desc limit 1`);
  console.log("site :", a?.slug, "version", a?.version);
  const ordreDe = async () => (await q(`select spec->'site'->'page'->'sections' s, spec->>'police_titres' t, spec->>'police' x, version from saas_apps where id = ${lit(a.id)}`))[0];
  const avant = await ordreDe(); console.log("ordre avant :", (avant.s ?? []).map((x) => x.id).join(" › "));
  const { ctx: c, page: p } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000);
  // L'aperçu affiche la page de l'app, qui contient elle-même l'application dans un second cadre
  const cadre = () => p.frameLocator('iframe[title^="Aperçu"]').frameLocator("iframe").first();
  const outil = async (nom) => { await p.getByRole("button", { name: nom }).first().click().catch((e) => console.log("✗ bouton", nom, e.message.slice(0, 80))); await p.waitForTimeout(1500); };
  await p.screenshot({ path: `${DOSSIER}/edition-0-atelier.png` });
  // 1. Sections : les poignées, puis la 2e section glissée tout en bas
  await outil("⠿ Sections");
  await cadre().locator("main").first().evaluate(() => window.scrollTo(0, 0)).catch(() => null);
  await p.waitForTimeout(800); await p.screenshot({ path: `${DOSSIER}/edition-1-sections.png` });
  const ifr = await p.locator('iframe[title^="Aperçu"]').boundingBox();
  const prises = cadre().getByText("⠿ Glisser");
  console.log("poignées visibles :", await prises.count());
  const fr = p.frames().find((f) => f.url().includes("/app") || f !== p.mainFrame());
  // Descendre la 1re section du contenu avec le bouton ↓ (geste simple), puis glisser à la souris
  await cadre().getByRole("button", { name: "Descendre cette section" }).first().click().catch((e) => console.log("✗ descendre", e.message.slice(0, 80)));
  await p.waitForTimeout(2500); await p.screenshot({ path: `${DOSSIER}/edition-2-section-deplacee.png` });
  const b1 = await prises.first().boundingBox().catch(() => null);
  if (b1 && ifr) { await p.mouse.move(b1.x + 20, b1.y + 10); await p.mouse.down(); for (let k = 1; k <= 12; k++) { await p.mouse.move(b1.x + 20, b1.y + 10 + k * 55); await p.waitForTimeout(60); } await p.screenshot({ path: `${DOSSIER}/edition-3-glisse.png` }); await p.mouse.up(); await p.waitForTimeout(2500); }
  const apres1 = await ordreDe(); console.log("ordre après :", (apres1.s ?? []).map((x) => x.id).join(" › "), "version", apres1.version);
  // 2. Image : clic sur la première image, une photo de test choisie
  await outil("▣ Image");
  await cadre().locator("main").first().evaluate(() => window.scrollTo(0, 0)).catch(() => null); await p.waitForTimeout(800);
  const img = cadre().locator("main img").first(); await img.scrollIntoViewIfNeeded().catch(() => null); await p.waitForTimeout(800); const bi = await img.boundingBox().catch(() => null);
  if (bi) {
    const fc = p.waitForEvent("filechooser", { timeout: 15000 }).catch(() => null);
    await p.mouse.click(bi.x + bi.width / 2, bi.y + bi.height / 2); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${DOSSIER}/edition-4a-image-choisie.png` });
    await p.getByRole("button", { name: "Choisir ma photo" }).click().catch((e) => console.log("✗ choisir", e.message.slice(0, 80)));
    const ch = await fc; if (ch) { await ch.setFiles("public/vitrine/tablio.jpg"); console.log("✓ photo choisie"); } else console.log("✗ pas de choix de fichier");
    await p.waitForTimeout(12000); await p.screenshot({ path: `${DOSSIER}/edition-4-image.png` });
  } else console.log("✗ aucune image dans la page");
  // 3. Police : essai en direct, capture, puis enregistrement
  await outil("Aa Police");
  await p.getByRole("button", { name: "Playfair Display" }).first().click().catch(() => null); await p.waitForTimeout(800);
  await p.getByRole("button", { name: "Lato" }).first().click().catch(() => null); await p.waitForTimeout(3000);
  await p.screenshot({ path: `${DOSSIER}/edition-5-police-essai.png` });
  await p.getByRole("button", { name: /Garder ces polices/ }).click().catch((e) => console.log("✗ garder", e.message.slice(0, 80)));
  await p.waitForTimeout(9000); await p.screenshot({ path: `${DOSSIER}/edition-6-police-gardee.png` });
  const fin = await ordreDe(); console.log("polices enregistrées :", fin.t, "/", fin.x, "version", fin.version);
  console.log("images remplacées :", JSON.stringify(fin.s ?? []).includes("/apps/images/") ? "oui" : "non");
  await c.close();
}
if (CONSTRUIRE === "vitrine-accueil") {
  // La vitrine des réalisations sur la page d'accueil, telle qu'un visiteur la voit (ordinateur puis téléphone)
  for (const [nom, vp, mobile] of [["ordi", { width: 1440, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const c = await browser.newContext({ viewport: vp, locale: "fr-FR", isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(4000);
    const sec = p.locator('section[aria-label="SaaS construits avec Bingoo!"]');
    await sec.scrollIntoViewIfNeeded().catch(() => null); await p.waitForTimeout(3500);
    await sec.screenshot({ path: `${DOSSIER}/vitrine-accueil-${nom}.png` }).catch((e) => console.log("✗", e.message));
    await p.waitForTimeout(6000); await sec.screenshot({ path: `${DOSSIER}/vitrine-accueil-${nom}-b.png` }).catch(() => null);
    console.log(`✓ vitrine ${nom}`); await c.close();
  }
}
if (CONSTRUIRE === "rdv-photos") {
  // Photos du membre posées sur sa page (sans IA) et prise de rendez-vous par créneaux, sur deux sites du robot.
  // Les photos d'essai viennent d'un autre site du robot ; elles sont retirées à la fin, comme le rendez-vous d'essai.
  const [sP, sR] = String(/-/.test(process.env.IDEE ?? "") ? process.env.IDEE : "le-comptoir-de-lina-0k2d,atelier-meche-2j0d").split(",").map((x) => x.trim());
  const [a] = await q(`select id, slug, workspace_id from saas_apps where slug = ${lit(sP)}`);
  const reg = async (corps) => { const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, ...corps }) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  const fr = () => p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
  const voir = async (nom) => { await p.goto(`${SITE}/?c=${Date.now()}#/app/${sP}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000); await p.screenshot({ path: `${DOSSIER}/photos-${nom}.png` }); if (await fr().locator("#photos-membre").count()) { await fr().locator("#photos-membre").scrollIntoViewIfNeeded(); await fr().evaluate(() => window.scrollBy(0, 200)); await p.waitForTimeout(2500); await p.screenshot({ path: `${DOSSIER}/photos-${nom}-bande.png` }); } };
  await voir("avant");
  const src = await q(`select jsonb_path_query(spec->'site'->'page'->'images', '$.*.url') #>> '{}' u from saas_apps where slug in ('hotel-lumiere-lyon-144n', 'atelier-meche-2j0d', 'hotel-des-quais-1m24', 'studio-souffle-5u4p')`);
  const sources = [...new Set(src.map((x) => x.u).filter((u) => /^https:/.test(u ?? "")))].slice(0, 4);
  console.log("photos d'essai trouvées :", sources.length);
  const posees = [];
  for (const u of sources) {
    const data = await p.evaluate(async (u) => { const b = await (await fetch(u)).blob(), im = await createImageBitmap(b), k = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); return cv.toDataURL("image/jpeg", 0.85); }, u).catch(() => null);
    if (!data) continue;
    const r = await reg({ quoi: "image", image: data }); if (r.j.url) posees.push(r.j.url); else console.log("✗ dépôt :", r.status);
  }
  const po = await reg({ quoi: "photos", photos: posees });
  console.log("photos posées :", po.status === 200 && (po.j.photos ?? []).length === posees.length && posees.length >= 2 ? `✓ ${posees.length}` : `✗ ${po.status} ${JSON.stringify(po.j).slice(0, 160)}`);
  const ref = await reg({ quoi: "photos", photos: ["https://exemple.org/x.jpg"] });
  console.log("adresse d'image étrangère :", (ref.j.photos ?? []).length === 0 ? "✓ écartée" : "✗ acceptée");
  await reg({ quoi: "photos", photos: posees });
  await voir("apres");
  const { ctx: c2, page: p2 } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" });
  await p2.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages-saas?onglet=photos`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(7000);
  console.log("onglet Photos :", (await p2.getByText("Haut de page").count().catch(() => 0)) ? "✓ affiché" : "✗ absent");
  await p2.screenshot({ path: `${DOSSIER}/photos-reglages.png`, fullPage: true }); await c2.close();
  await reg({ quoi: "photos", photos: [] });
  const [fin] = await q(`select (spec->'site'->'page')::text like '%data-bingoo-membre%' reste, jsonb_array_length(spec->'site'->'page'->'sections') n from saas_apps where id = ${lit(a.id)}`);
  console.log("photos retirées, page comme avant :", fin.reste === false ? "✓" : "✗");
  // Rendez-vous par créneaux, comme un visiteur
  const j = new Date(Date.now() + 8 * 864e5); while (j.getDay() !== 3) j.setDate(j.getDate() + 1);
  const jour = j.toISOString().slice(0, 10);
  const ouvrirForm = async () => { await p.goto(`${SITE}/?c=${Date.now()}#/app/${sR}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000); await fr().locator(".bingoo-form").first().scrollIntoViewIfNeeded(); await fr().locator(".bingoo-form input[type=date]").first().fill(jour); await p.waitForTimeout(800); };
  await ouvrirForm();
  const nb = await fr().locator(".bingoo-creneaux button").count();
  console.log("créneaux proposés :", nb > 4 ? `✓ ${nb}` : `✗ ${nb}`);
  await fr().locator(".bingoo-creneaux button", { hasText: /^10 h$/ }).first().click();
  await fr().locator(".bingoo-form input").nth(0).fill("Robot rendez-vous"); await fr().locator(".bingoo-form input[type=tel]").first().fill("06 00 00 00 00");
  await p.waitForTimeout(500); await p.screenshot({ path: `${DOSSIER}/rdv-creneaux.png` });
  await fr().locator(".bingoo-form button[type=submit]").first().click(); await p.waitForTimeout(5000);
  console.log("rendez-vous demandé :", (await fr().getByText("Ce créneau vous est gardé").count()) ? "✓" : "✗");
  await p.screenshot({ path: `${DOSSIER}/rdv-confirme.png` });
  await ouvrirForm();
  console.log("créneau repris :", (await fr().locator(".bingoo-creneaux button", { hasText: /^10 h$/ }).first().isDisabled().catch(() => false)) ? "✓ barré" : "✗ encore proposé");
  await p.screenshot({ path: `${DOSSIER}/rdv-pris.png` });
  const dbl = await fetch(`${SB}/functions/v1/t/app/${sR}/site-contact`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ data: { nom: "Robot rendez-vous", telephone: "06 00 00 00 00", date_souhaitee: jour, heure: "10:00" } }) });
  console.log("même créneau demandé deux fois :", dbl.status === 409 ? "✓ refusé" : `✗ ${dbl.status}`);
  await q(`delete from saas_app_rows where col = 'demandes' and data->>'nom' = 'Robot rendez-vous'`); await q(`delete from saas_app_attente where col = 'demandes' and data->>'nom' = 'Robot rendez-vous'`);
  await c.close(); console.log("sites de test remis en état");
}
if (CONSTRUIRE === "acompte") {
  // Acompte en ligne : le gérant fixe son pourcentage dans « Horaires et contact », par l'interface ; puis les contrôles du serveur.
  // Le mot de passe du gérant de test est tiré au hasard à chaque passage et n'est jamais affiché.
  const slug = /-/.test(process.env.IDEE ?? "") ? process.env.IDEE : "atelier-meche-2j0d";
  const [a] = await q(`select id from saas_apps where slug = ${lit(slug)}`);
  const mdp = crypto.randomBytes(18).toString("base64url"), sel = crypto.randomBytes(16).toString("hex");
  const h = crypto.pbkdf2Sync(mdp, sel, 100000, 32, "sha256").toString("hex");
  await q(`update saas_app_users set pass = ${lit(sel + ":" + h)} where app_id = ${lit(a.id)} and email = 'robot-captures@maisonravita.fr' and role = 'admin'`);
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  const fr = () => p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
  try {
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000);
    await fr().getByRole("button", { name: "Espace gérant" }).first().click();
    await p.waitForTimeout(1500);
    await fr().locator('input[type="email"]').first().fill("robot-captures@maisonravita.fr"); await fr().locator('input[type="password"]').first().fill(mdp);
    await fr().locator('input[type="password"]').first().press("Enter"); await p.waitForTimeout(6000);
    await fr().getByText(/^Horaires et contact$|^Contact$/).first().click().catch((e) => console.log("✗ menu coordonnées", e.message.slice(0, 80)));
    await p.waitForTimeout(3000);
    const ch = fr().getByLabel(/Acompte demandé/);
    console.log("champ acompte :", (await ch.count()) ? "✓ affiché" : "✗ absent");
    await ch.fill("30"); await fr().getByRole("button", { name: /^Enregistrer/ }).first().click(); await p.waitForTimeout(3000);
    await ch.scrollIntoViewIfNeeded().catch(() => null); await p.screenshot({ path: `${DOSSIER}/acompte-gerant.png` });
    const [r] = await q(`select data->>'acompte' v from saas_app_rows where app_id = ${lit(a.id)} and col = 'infos' limit 1`);
    console.log("acompte enregistré :", r?.v === "30" || r?.v === 30 ? "✓ 30 %" : `✗ ${r?.v}`);
    await ch.fill("250"); await fr().getByRole("button", { name: /^Enregistrer/ }).first().click(); await p.waitForTimeout(1500);
    console.log("acompte de 250 % :", (await fr().getByText(/entre 1 et 100/).count()) ? "✓ refusé" : "✗ accepté");
    await p.screenshot({ path: `${DOSSIER}/acompte-refus.png` });
  } catch (e) { console.log("✗", e.message.slice(0, 160)); await p.screenshot({ path: `${DOSSIER}/acompte-erreur.png` }); }
  // Le serveur : un faux reçu de paiement est refusé, et sans Stripe la demande reste une demande simple (aucun lien de paiement)
  const post = (act, corps) => fetch(`${SB}/functions/v1/t/app/${slug}/${act}`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify(corps) });
  const f1 = await post("site-paye", { session: "cs_live_faux1234567890abcdef" });
  console.log("faux paiement présenté :", f1.status >= 400 ? `✓ refusé (${f1.status})` : `✗ accepté ${f1.status}`);
  const f2 = await post("site-paye", { session: "pas-une-session" });
  console.log("session mal formée :", f2.status === 400 ? "✓ refusée" : `✗ ${f2.status}`);
  const f3 = await post("site-contact", { data: { nom: "Robot acompte", telephone: "06 00 00 00 00", service: "Coupe femme", message: "test" }, acompte: true, retour: "https://exemple.org/" });
  const j3 = await f3.json().catch(() => ({}));
  console.log("demande avec acompte, Stripe non branché :", f3.ok && !j3.url ? "✓ demande simple, pas de lien" : `✗ ${f3.status} ${JSON.stringify(j3).slice(0, 120)}`);
  await q(`delete from saas_app_rows where col = 'demandes' and data->>'nom' = 'Robot acompte'`); await q(`delete from saas_app_attente where col = 'demandes' and data->>'nom' = 'Robot acompte'`);
  await q(`update saas_app_rows set data = data - 'acompte' where app_id = ${lit(a.id)} and col = 'infos'`);
  await c.close(); console.log("site de test remis en état");
}
if (CONSTRUIRE === "marche") {
  // Paiements entre membres : les garde-fous du serveur, par l'API d'une vraie place de marché (sans Stripe branché)
  const slug = /-/.test(process.env.IDEE ?? "") ? process.env.IDEE : "outilvoisin-6n5b";
  const api = async (act, corps, jeton) => { const r = await fetch(`${SB}/functions/v1/t/app/${slug}/${act}`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json", ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const d = await api("demo", {}); const tok = d.j.token;
  console.log("compte d'essai :", tok ? "✓" : `✗ ${d.status}`);
  const me = await api("me", {}, tok); console.log("paiements entre membres annoncés :", me.j.paiements_membres === false ? "✓ non (Stripe non branché)" : `? ${me.j.paiements_membres}`);
  const outils = await api("list", { col: "outils" }, tok); const o = (outils.j ?? []).find((x) => !x._moi) ?? (outils.j ?? [])[0];
  const add = await api("add", { col: "locations", data: { outils_id: o?.id, montant: 30, statut: "demandée", _paye: true, _stripe: "cs_live_faux" } }, tok);
  console.log("fiche créée avec un faux « payé » :", add.status, add.j._paye ? "✗ le faux paiement est resté" : "✓ le faux paiement est retiré");
  if (add.j.id) { const up = await api("update", { col: "locations", id: add.j.id, data: { _paye: true } }, tok); console.log("« payé » forcé en modification :", up.j._paye ? "✗ accepté" : "✓ refusé"); }
  const pm = await api("payer-membre", { col: "locations", id: add.j.id, retour: `${SITE}/` }, tok);
  console.log("payer sans Stripe branché :", pm.status === 400 ? `✓ refusé (« ${pm.j.error} »)` : `✗ ${pm.status}`);
  const pe = await api("paye-membre", { session: "cs_live_faux1234567890abcdef" }, tok);
  console.log("faux retour de paiement :", pe.status >= 400 ? `✓ refusé (${pe.status})` : "✗ accepté");
  if (add.j.id) await api("remove", { col: "locations", id: add.j.id }, tok);
  console.log("fiche d'essai retirée");
}
// Partie 4 du plan (1er déc. 2026) : chaque modèle de SaaS mis en ligne pour de vrai et testé de bout en bout, comme un
// client du membre : inscription, connexion, ajout / modification / suppression de données dans chaque collection,
// déconnexion puis reconnexion, compte d'essai, paiement d'abonnement en mode test (clé de test copiée en base, jamais lue).
// IDEE = liste d'ids de modèles séparés par des virgules (vide : les 25).
if (CONSTRUIRE === "saas-modeles") {
  const esb = createRequire(import.meta.url)("esbuild");
  esb.buildSync({ entryPoints: ["supabase/functions/_shared/modeles.ts"], bundle: true, format: "esm", platform: "node", outfile: "/tmp/modeles-saas.mjs", logLevel: "error" });
  const { SPEC, FAIT } = await import("/tmp/modeles-saas.mjs");
  const ids = String(process.env.IDEE || "").split(",").map((x) => x.trim()).filter((x) => SPEC[x]);
  const liste = ids.length ? ids : Object.keys(SPEC);
  const [{ id: wsR }] = await q(`select workspace_id id from saas_apps where slug = ${lit(SOURCE)}`);
  const exemple = (f, n) => f.type === "nombre" || f.type === "montant" ? 42 + n : f.type === "booleen" ? true : f.type === "date" ? new Date(Date.now() + 864e5 * (n + 1)).toISOString().slice(0, 10) : f.type === "email" ? `client${n}@exemple.fr` : f.type === "telephone" ? "06 12 34 56 78" : f.type === "choix" ? (f.valeurs ?? [])[0] ?? "a" : f.type === "json" ? {} : `Essai robot ${n}`;
  const bilan = [];
  for (const id of liste) {
    const m = SPEC[id]({}), slug = `test-saas-${id}`, ko = [], ok = [];
    const spec = { nom: `Test ${id}`, pitch: `Modèle ${id}, testé par le robot`, couleur: "#1D4ED8", type: "saas", formules: [{ nom: "Essentiel", prix: 9, points: ["Tout compris"] }], ...m, modele: id };
    const [deja] = await q(`select id from saas_apps where slug = ${lit(slug)}`);
    if (deja) await q(`update saas_apps set spec = spec || ${lit(JSON.stringify(spec))}::jsonb, publie = null, paiement = jsonb_build_object('actif', true, 'essai_jours', 14, 'modele', 'abonnement'), statut = (select statut from saas_apps where slug = ${lit(SOURCE)}), maj = now() where slug = ${lit(slug)}`);
    else await q(`insert into saas_apps select (jsonb_populate_record(null::saas_apps, to_jsonb(a) || jsonb_build_object('id', gen_random_uuid(), 'slug', ${lit(slug)}, 'domaine', null, 'domaine_statut', null, 'brouillon', null, 'publie', null, 'lancement', null, 'paiement', jsonb_build_object('actif', true, 'essai_jours', 14, 'modele', 'abonnement'), 'spec', a.spec || ${lit(JSON.stringify(spec))}::jsonb))).* from saas_apps a where slug = ${lit(SOURCE)}`);
    // Clé Stripe de TEST : copiée de base à base, jamais lue ni affichée par le robot
    await q(`insert into saas_app_secrets (app_id, stripe_key) select (select id from saas_apps where slug = ${lit(slug)}), stripe_key from saas_app_secrets where app_id = (select id from saas_apps where slug = 'outilvoisin-6n5b') and (stripe_key like 'sk\\_test\\_%' or stripe_key like 'rk\\_test\\_%') on conflict (app_id) do update set stripe_key = excluded.stripe_key`).catch((e) => ko.push("clé test : " + String(e.message).slice(0, 60)));
    const api = async (act, corps, jeton) => { const r = await fetch(`${SB}/functions/v1/t/app/${slug}/${act}`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json", ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
    const verif = (cond, txt, err) => (cond ? ok : ko).push(cond ? txt : `${txt} (${err ?? "échec"})`);
    const mel = `robot+saas-${id}-${Date.now()}@maisonravita.fr`, mdp = crypto.randomBytes(12).toString("base64url") + "9a";
    const ins = await api("signup", { email: mel, password: mdp, nom: "Client Robot" });
    verif(!!ins.j.token, "inscription", `${ins.status} ${ins.j.error ?? ""}`);
    let tok = ins.j.token;
    const me = await api("me", {}, tok); verif(me.status === 200, "session ouverte", me.status);
    for (const c of m.collections ?? []) {
      const avant = await api("list", { col: c.nom }, tok);
      if (avant.status !== 200) { ko.push(`${c.nom} : lecture ${avant.status}`); continue; }
      const d = Object.fromEntries((c.champs ?? []).filter((f) => !/_id$/.test(f.nom) && !f.calcul).slice(0, 8).map((f, i) => [f.nom, exemple(f, i)]));
      const add = await api("add", { col: c.nom, data: d }, tok);
      if (!add.j.id) { ko.push(`${c.nom} : ajout ${add.status} ${String(add.j.error ?? "").slice(0, 60)}`); continue; }
      const lu = await api("list", { col: c.nom }, tok);
      const f0 = (c.champs ?? []).find((f) => f.type === "texte" && !/_id$/.test(f.nom));
      const up = f0 ? await api("update", { col: c.nom, id: add.j.id, data: { [f0.nom]: "Modifié par le robot" } }, tok) : { status: 200, j: {} };
      const rm = await api("remove", { col: c.nom, id: add.j.id }, tok);
      verif((lu.j ?? []).some?.((x) => x.id === add.j.id) && up.status === 200 && rm.status === 200, `${c.label ?? c.nom} : ajout, lecture, modification, suppression`, `lu ${(lu.j ?? []).some?.((x) => x.id === add.j.id)} · modif ${up.status} · suppr ${rm.status}`);
    }
    await api("logout", {}, tok);
    const re = await api("login", { email: mel, password: mdp }); verif(!!re.j.token, "déconnexion puis reconnexion", re.status); tok = re.j.token ?? tok;
    const mauvais = await api("login", { email: mel, password: mdp + "x" }); verif(mauvais.status >= 400, "mauvais mot de passe refusé", mauvais.status);
    const demo = await api("demo", {}); verif(!!demo.j.token, "compte d'essai sans inscription", demo.status);
    const pay = await api("checkout", { formule: 0, retour: "https://www.bingoo.fr/" }, tok);
    verif(/^https:\/\/checkout\.stripe\.com\//.test(pay.j.url ?? ""), "paiement d'abonnement (Stripe, mode test)", `${pay.status} ${String(pay.j.error ?? "").slice(0, 70)}`);
    // L'écran d'accueil de l'appli, ouvert par le client connecté
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", storageState: { cookies: [], origins: [{ origin: SITE, localStorage: [{ name: `bingoo-app:${slug}`, value: tok }] }] } });
    const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", (e) => errs.push(e.message.slice(0, 100)));
    await pg.goto(`${SITE}/#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pg.waitForTimeout(6000);
    await pg.screenshot({ path: `${DOSSIER}/saas-${id}.png` }).catch(() => null);
    verif(!errs.length, "écran d'accueil sans erreur", errs[0]); await ctx.close();
    bilan.push({ id, ok: ok.length, ko });
    console.log(`${ko.length ? "✗" : "✓"} saas-${id} : ${ok.length} ok, ${ko.length} ko${ko.length ? " → " + ko.join(" | ") : ""}`);
  }
  console.log(`BILAN : ${bilan.filter((b) => !b.ko.length).length}/${bilan.length} modèles sans erreur`);
}
// Plan partie 5 : le dossier de lancement d'un SaaS de l'Explorer, demandé comme un membre, puis photographié sur sa fiche
if (CONSTRUIRE === "dossier") {
  const [s] = await q(`select id, domaine, nom from saas where statut = 'ok' and succes->>'type' = 'revenu_verifie' and 'Petite équipe' = any(copiable_raisons) and trustmrr is not null order by (succes->>'montant')::numeric desc nulls last limit 1 offset 7`);
  await q(`insert into credits (workspace_id, delta, motif) values (${lit(ws)}, 4, 'Robot : test du dossier de lancement')`);
  const r = await fetch(`${SB}/functions/v1/r/dossier-saas`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: ws, saas_id: s.id }) });
  const j = await r.json().catch(() => ({}));
  console.log("dossier", s.nom, r.status, j.dossier ? `✓ verdict : ${String(j.dossier.verdict).slice(0, 160)}` : `✗ ${JSON.stringify(j).slice(0, 200)}`);
  if (j.dossier) {
    const { ctx, page } = await ouvrir(ws, { [`bingoo-dossier:${s.id}`]: j.dossier });
    await page.goto(`${SITE}/#/explorer/${s.domaine}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await page.waitForTimeout(3000);
    await page.screenshot({ path: `${DOSSIER}/dossier-fiche.png` });
    await page.getByRole("button", { name: /Voir mon dossier de lancement/ }).click().catch(() => console.log("✗ bouton du dossier introuvable"));
    await page.waitForTimeout(1200); await page.screenshot({ path: `${DOSSIER}/dossier-ouvert.png` });
    await ctx.close();
  }
}
if (CONSTRUIRE === "marche-paye") {
  // Paiement entre deux membres d'une vraie place de marché, de bout en bout, en MODE TEST Stripe (aucun vrai argent) :
  // le loueur active son compte de versement (page Stripe), le locataire règle sa location par carte de test, la fiche passe « payée ».
  const slug = /-/.test(process.env.IDEE ?? "") ? process.env.IDEE : "outilvoisin-6n5b";
  const api = async (act, corps, jeton) => { const r = await fetch(`${SB}/functions/v1/t/app/${slug}/${act}`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json", ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const t = Date.now(), mdp = crypto.randomBytes(14).toString("base64url") + "9a";
  const A = await api("signup", { email: `robot+loueur${t}@maisonravita.fr`, password: mdp, nom: "Marc Loueur" }), B2 = await api("signup", { email: `robot+locataire${t}@maisonravita.fr`, password: mdp, nom: "Julie Locataire" });
  const ta = A.j.token, tb = B2.j.token;
  console.log("deux membres créés :", ta && tb ? "✓" : `✗ ${A.status} ${B2.status} ${JSON.stringify(A.j).slice(0, 120)}`);
  const RET = `${SITE}/#/app/${slug}`;
  const navig = async (jeton) => { const c = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: "fr-FR" }); await c.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }, [`bingoo-app:${slug}`, jeton]); return { c, p: await c.newPage() }; };
  const texte = async (p) => (await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 260)).catch(() => ""));
  try {
    const me = await api("me", {}, ta); console.log("paiements entre membres annoncés :", me.j.paiements_membres ? "✓" : "✗");
    const outil = await api("add", { col: "outils", data: { nom: "Perceuse à percussion Bosch", categorie: "Bricolage", description: "Avec coffret et forets béton.", prix_jour: 12, caution: 80, quartier: "Croix-Rousse", disponible: true } }, ta);
    const loc = await api("add", { col: "locations", data: { outils_id: outil.j.id, date_debut: "2026-12-05", date_retour: "2026-12-07", total: 36, commission: 3.6, caution: 80, statut: "acceptée" } }, tb);
    console.log("location créée par le locataire :", loc.j.id ? `✓ ${loc.j.total} €` : `✗ ${JSON.stringify(loc.j).slice(0, 120)}`);
    const avant = await api("payer-membre", { col: "locations", id: loc.j.id, retour: RET }, tb);
    console.log("payer avant que le loueur ait activé ses versements :", avant.status === 409 ? `✓ refusé (« ${avant.j.error} »)` : `✗ ${avant.status} ${JSON.stringify(avant.j).slice(0, 120)}`);
    // 1. Le loueur : « Mon compte » puis l'activation chez Stripe
    { const { c, p } = await navig(ta);
      await p.goto(`${RET}?c=${t}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000);
      const fr = p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
      await fr.locator('button[title="Mon compte"], button[aria-label="Mon compte"]').first().click().catch(() => console.log("✗ bouton Mon compte"));
      await p.waitForTimeout(3500); await p.screenshot({ path: `${DOSSIER}/mp-1-mon-compte.png` });
      console.log("carte « Recevoir des paiements » :", (await fr.getByText("Recevoir des paiements").count()) ? "✓" : "✗");
      const en = await api("encaisser", { retour: RET }, ta);
      if (!en.j.url) console.log("✗ encaisser", en.status, JSON.stringify(en.j).slice(0, 200));
      else {
        await p.goto(en.j.url, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(5000);
        await p.screenshot({ path: `${DOSSIER}/mp-2-stripe-activation.png` }); console.log("page Stripe :", await texte(p));
        for (let i = 0; i < 14 && !p.url().startsWith(SITE); i++) {
          const essais = [/Use test phone number|numéro de téléphone de test|Utiliser le numéro de test/i, /Skip this form|Ignorer ce formulaire|Passer ce formulaire/i, /Use test account|Utiliser un compte de test/i, /Use test code|code de test/i, /^Continue$|^Continuer$/i, /Agree and submit|Accepter et envoyer|Soumettre|^Submit$|^Envoyer$/i, /^Done$|^Terminé$/i];
          let fait = false;
          for (const re of essais) { const b = p.getByRole("button", { name: re }).first(); if (await b.isVisible().catch(() => false)) { await b.click().catch(() => null); fait = true; console.log("   clic :", String(re).slice(1, 40)); break; } const l = p.getByRole("link", { name: re }).first(); if (await l.isVisible().catch(() => false)) { await l.click().catch(() => null); fait = true; console.log("   lien :", String(re).slice(1, 40)); break; } }
          const otp = p.locator('input[autocomplete="one-time-code"], input[inputmode="numeric"][maxlength="1"]').first();
          if (!fait && await otp.isVisible().catch(() => false)) { await otp.click(); await p.keyboard.type("000000"); fait = true; console.log("   code de test saisi"); }
          await p.waitForTimeout(4500); await p.screenshot({ path: `${DOSSIER}/mp-2-stripe-etape-${i}.png` });
          if (!fait) { console.log("   page bloquée :", await texte(p)); break; }
        }
        await p.waitForTimeout(6000); await p.screenshot({ path: `${DOSSIER}/mp-3-retour-loueur.png` });
        console.log("retour sur l'application :", p.url().startsWith(SITE) ? "✓" : `✗ ${p.url().slice(0, 80)}`);
      }
      const et = await api("encaisser-etat", {}, ta); console.log("versements du loueur :", JSON.stringify(et.j));
      await c.close(); }
    // 2. Le locataire règle sa location par carte de test
    const pay = await api("payer-membre", { col: "locations", id: loc.j.id, retour: RET }, tb);
    if (!pay.j.url) console.log("✗ paiement", pay.status, JSON.stringify(pay.j).slice(0, 200));
    else { const { c, p } = await navig(tb);
      await p.goto(pay.j.url, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(5000);
      await p.screenshot({ path: `${DOSSIER}/mp-4-stripe-paiement.png` }); console.log("page de paiement :", await texte(p));
      const rem = async (sel, v) => { const x = p.locator(sel).first(); if (await x.isVisible().catch(() => false)) await x.fill(v); };
      await rem("#email", `robot+locataire${t}@maisonravita.fr`); await rem("#cardNumber", "4242 4242 4242 4242"); await rem("#cardExpiry", "12 / 34"); await rem("#cardCvc", "123"); await rem("#billingName", "Julie Locataire");
      await p.waitForTimeout(800); await p.screenshot({ path: `${DOSSIER}/mp-5-carte-test.png` });
      await p.locator(".SubmitButton, button[type=submit]").first().click().catch(() => console.log("✗ bouton payer"));
      await p.waitForURL((u) => u.toString().startsWith(SITE), { timeout: 60000 }).catch(() => null);
      await p.waitForTimeout(9000); await p.screenshot({ path: `${DOSSIER}/mp-6-retour-locataire.png` });
      console.log("retour après paiement :", p.url().startsWith(SITE) ? "✓" : `✗ ${p.url().slice(0, 80)}`);
      await c.close(); }
    const [r] = await q(`select data->>'_paye' p, data->>'_paye_montant' m from saas_app_rows where id = ${lit(loc.j.id)}`);
    console.log("location marquée payée :", r?.p === "true" ? `✓ ${r.m} €` : "✗ non");
    const deux = await api("payer-membre", { col: "locations", id: loc.j.id, retour: RET }, tb);
    console.log("payer une deuxième fois :", deux.status === 409 ? "✓ refusé" : `✗ ${deux.status}`);
    const baisse = await api("update", { col: "locations", id: loc.j.id, data: { total: 1 } }, tb); console.log("baisser le montant après paiement :", Number(baisse.j.total) === 36 ? "✓ refusé" : `✗ ${baisse.j.total}`);
  } catch (e) { console.log("✗", e.message.slice(0, 200)); }
  const ids = await q(`select id from saas_app_users where app_id = (select id from saas_apps where slug = ${lit(slug)}) and email like ${lit(`robot+%${t}@maisonravita.fr`)}`);
  for (const u of ids) { await q(`delete from saas_app_rows where espace_id = ${lit(u.id)}`); await q(`delete from saas_app_comptes where espace_id = ${lit(u.id)}`); await q(`delete from saas_app_users where id = ${lit(u.id)}`); }
  console.log("membres d'essai retirés :", ids.length);
}
if (CONSTRUIRE === "marche-locataire") {
  // Un locataire d'essai loue un VRAI outil d'un membre déjà activé chez Stripe (mode test) et le paie par carte de test
  const slug = "outilvoisin-6n5b", proprio = process.env.DOMAINE || "";
  const api = async (act, corps, jeton) => { const r = await fetch(`${SB}/functions/v1/t/app/${slug}/${act}`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json", ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const t = Date.now(), mdp = crypto.randomBytes(14).toString("base64url") + "9a", RET = `${SITE}/#/app/${slug}`;
  const B2 = await api("signup", { email: `robot+locataire${t}@maisonravita.fr`, password: mdp, nom: "Julie Locataire" }); const tb = B2.j.token;
  console.log("locataire créé :", tb ? "✓" : `✗ ${B2.status}`);
  try {
    const [o] = await q(`select id, data->>'nom' nom from saas_app_rows where app_id = (select id from saas_apps where slug = ${lit(slug)}) and col = 'outils' and espace_id = ${lit(proprio)} and coalesce(data->>'_exemple', '') <> 'true' order by at desc limit 1`);
    console.log("outil du loueur :", o ? `✓ ${o.nom}` : "✗ aucun");
    const loc = await api("add", { col: "locations", data: { outils_id: o.id, date_debut: "2026-12-05", date_retour: "2026-12-07", total: 36, commission: 3.6, caution: 80, statut: "acceptée" } }, tb);
    console.log("location : ", loc.j.id ? "✓ 3 jours × 12 € = 36 €" : `✗ ${JSON.stringify(loc.j).slice(0, 160)}`);
    const pay = await api("payer-membre", { col: "locations", id: loc.j.id, retour: RET }, tb);
    if (!pay.j.url) throw new Error(`paiement ${pay.status} ${JSON.stringify(pay.j).slice(0, 200)}`);
    if (process.env.IDEE === "lien") { console.log("LIEN DE PAIEMENT :", pay.j.url); throw new Error("lien seulement"); }
    const c = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: "fr-FR" });
    await c.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }, [`bingoo-app:${slug}`, tb]);
    const p = await c.newPage();
    await p.goto(pay.j.url, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(6000);
    await p.screenshot({ path: `${DOSSIER}/ml-1-paiement-stripe.png` });
    console.log("page Stripe :", (await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 220)).catch(() => "")));
    const rem = async (sel, v) => { const x = p.locator(sel).first(); if (await x.isVisible().catch(() => false)) await x.fill(v); };
    const carte = p.locator('button:has-text("Carte"), [data-testid="card-accordion-item-button"]').first(); if (await carte.isVisible().catch(() => false)) await carte.click().catch(() => null);
    await p.waitForTimeout(800);
    await p.getByText("36,00 €").first().click().catch(() => null); await p.waitForTimeout(800);
    // Les champs de carte peuvent être dans des cadres (iframes) de Stripe : on les cherche dans tous
    const ph = async (re, v) => { for (const f of p.frames()) { const x = f.getByPlaceholder(re).first(); if (await x.isVisible().catch(() => false)) { await x.click().catch(() => null); await x.fill(v).catch(async () => { await x.pressSequentially(v, { delay: 30 }).catch(() => null); }); return; } } console.log("   champ absent :", String(re), "cadres :", p.frames().length); };
    await ph(/1234|Numéro de carte/i, "4242424242424242"); await ph(/MM \/ AA/i, "1234"); await ph(/CVC|Code de sécurité/i, "123"); await ph(/Prénom et nom|Nom/i, "Julie Locataire");
    const pays = p.locator("select#billingCountry, select[name=billingCountry]").first(); if (await pays.isVisible().catch(() => false)) await pays.selectOption("FR").catch(() => null);
    await p.waitForTimeout(500); const cp = p.getByPlaceholder(/Code postal/i).first(); if (await cp.isVisible().catch(() => false)) await cp.fill("69004");
    for (const f of p.frames()) { const cb = f.getByRole("checkbox", { name: /Enregistrer mes informations|Save my information/i }).first(); if (await cb.isChecked().catch(() => false)) { await cb.uncheck().catch(() => null); console.log("   enregistrement Link décoché"); } }
    await p.waitForTimeout(800); await p.screenshot({ path: `${DOSSIER}/ml-2-carte-test.png` });
    { let ok = false; for (const f of p.frames()) { const bt = f.locator(".SubmitButton").first(); if (await bt.isVisible().catch(() => false)) { await bt.click().catch(() => null); ok = true; break; } } if (!ok) console.log("✗ bouton payer"); }
    await p.waitForURL((u) => u.toString().startsWith(SITE), { timeout: 60000 }).catch(() => null);
    await p.waitForTimeout(10000); await p.screenshot({ path: `${DOSSIER}/ml-3-retour.png` });
    console.log("retour sur l'application :", p.url().startsWith(SITE) ? "✓" : `✗ ${p.url().slice(0, 90)} ${(await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 200)).catch(() => ""))}`);
    await c.close();
    const [r] = await q(`select data->>'_paye' p, data->>'_paye_montant' m from saas_app_rows where id = ${lit(loc.j.id)}`);
    console.log("location payée :", r?.p === "true" ? `✓ ${r.m} €` : "✗ non");
    const deux = await api("payer-membre", { col: "locations", id: loc.j.id, retour: RET }, tb); console.log("deuxième paiement :", deux.status === 409 ? "✓ refusé" : `✗ ${deux.status}`);
    const baisse = await api("update", { col: "locations", id: loc.j.id, data: { total: 1 } }, tb); console.log("montant baissé après paiement :", Number(baisse.j.total) === 36 ? "✓ refusé" : `✗ ${baisse.j.total}`);
    console.log("LOCATION GARDÉE POUR LE LOUEUR :", loc.j.id);
  } catch (e) { console.log("✗", e.message.slice(0, 220)); }
}
if (CONSTRUIRE === "flux") {
  // Agenda et Google Sheets en direct, sur un vrai site (Atelier Mèche) : une demande de rendez-vous, puis les deux liens relus comme le feraient Google Agenda et Google Sheets
  const slug = "atelier-meche-2j0d";
  const [a] = await q(`select id from saas_apps where slug = ${lit(slug)}`);
  const mdp = crypto.randomBytes(18).toString("base64url"), sel = crypto.randomBytes(16).toString("hex");
  await q(`update saas_app_users set pass = ${lit(sel + ":" + crypto.pbkdf2Sync(mdp, sel, 100000, 32, "sha256").toString("hex"))} where app_id = ${lit(a.id)} and email = 'robot-captures@maisonravita.fr' and role = 'admin'`);
  const api = async (act, corps, jeton) => { const r = await fetch(`${SB}/functions/v1/t/app/${slug}/${act}`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json", ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const j = new Date(Date.now() + 9 * 864e5); while (j.getDay() !== 4) j.setDate(j.getDate() + 1); const jour = j.toISOString().slice(0, 10);
  const dm = await api("site-contact", { data: { nom: "Robot agenda", telephone: "06 00 00 00 00", service: "Coupe femme", date_souhaitee: jour, heure: "11:00", message: "Essai de l'agenda" } });
  console.log("demande de rendez-vous :", dm.status === 200 ? `✓ ${jour} à 11 h` : `✗ ${dm.status} ${JSON.stringify(dm.j).slice(0, 120)}`);
  const lg = await api("login", { email: "robot-captures@maisonravita.fr", password: mdp }); const tok = lg.j.token;
  const ag = await api("agenda", {}, tok), tb = await api("tableur", { col: "demandes" }, tok);
  console.log("liens :", ag.j.url && tb.j.url ? "✓ agenda et tableur" : `✗ ${JSON.stringify(ag.j)} ${JSON.stringify(tb.j)}`);
  if (ag.j.url) { const r = await fetch(ag.j.url); const t = await r.text(); const ev = (t.match(/BEGIN:VEVENT/g) ?? []).length;
    console.log("agenda (ce que lit Google Agenda) :", r.status, (r.headers.get("content-type") ?? "").split(";")[0], `${ev} rendez-vous`, t.includes("Robot agenda") ? "✓ la demande y est" : "✗ demande absente");
    console.log(t.split("BEGIN:VEVENT").find((x) => x.includes("Robot agenda"))?.replace(/\r/g, "").split("\n").filter((l) => /^(DTSTART|DTEND|SUMMARY)/.test(l)).join(" | ")); }
  if (tb.j.url) { const r = await fetch(tb.j.url); const t = await r.text(); const L = t.trim().split(/\r?\n/);
    console.log("tableur (ce que lit Google Sheets) :", r.status, `${L.length - 1} lignes`, "titres :", L[0].slice(0, 160), t.includes("Robot agenda") ? "✓ la demande y est" : "✗ absente"); }
  const faux = await fetch(`${SB}/functions/v1/t/app/${slug}/tableur/${"0".repeat(32)}/demandes.csv`); console.log("lien inventé :", faux.status === 404 ? "✓ refusé" : `✗ ${faux.status}`);
  // L'écran « Mes données » du gérant, avec le bouton Google Sheets
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  const fr = () => p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
  try {
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000);
    await fr().getByRole("button", { name: "Espace gérant" }).first().click(); await p.waitForTimeout(1500);
    await fr().locator('input[type="email"]').first().fill("robot-captures@maisonravita.fr"); await fr().locator('input[type="password"]').first().fill(mdp); await fr().locator('input[type="password"]').first().press("Enter"); await p.waitForTimeout(6000);
    await fr().getByText(/^Mes données$/).first().click(); await p.waitForTimeout(3500);
    await p.screenshot({ path: `${DOSSIER}/flux-mes-donnees.png` }); console.log("bouton Google Sheets :", (await fr().getByText("Relier à Google Sheets").count()) ? "✓" : "✗");
  } catch (e) { console.log("✗ écran", e.message.slice(0, 120)); }
  await c.close();
  await q(`delete from saas_app_rows where app_id = ${lit(a.id)} and col = 'demandes' and data->>'nom' = 'Robot agenda'`); await q(`delete from saas_app_attente where app_id = ${lit(a.id)} and col = 'demandes' and data->>'nom' = 'Robot agenda'`);
  console.log("demande d'essai retirée");
}
if (CONSTRUIRE === "semis") {
  // Exemples d'une place de marché pour un nouveau membre : des transactions envoyées ET reçues
  const slug = process.env.IDEE && /-/.test(process.env.IDEE) ? process.env.IDEE : "outilvoisin-6n5b";
  const api = async (act, corps, jeton) => { const r = await fetch(`${SB}/functions/v1/t/app/${slug}/${act}`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json", ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const t = Date.now(), u = await api("signup", { email: `robot+semis${t}@maisonravita.fr`, password: crypto.randomBytes(14).toString("base64url") + "9a", nom: "Robot semis" });
  await api("me", {}, u.j.token);
  { const o = await api("add", { col: "outils", data: { nom: "Ponceuse du robot", prix_jour: 9, caution: 30, quartier: "Test", disponible: true } }, u.j.token);
    const moi = await api("add", { col: "locations", data: { outils_id: o.j.id, date_debut: "2026-12-12", date_retour: "2026-12-13", total: 18, statut: "demandée" } }, u.j.token);
    console.log("louer son propre outil :", moi.status === 400 ? `✓ refusé (« ${moi.j.error} »)` : `✗ ${moi.status}`); }
  for (const col of ["locations", "avis"]) { const l = await api("list", { col }, u.j.token); const xs = Array.isArray(l.j) ? l.j : []; console.log(`${col} : ${xs.length} exemples, ${xs.filter((x) => x._recu).length} reçus, ${xs.filter((x) => !x._recu).length} envoyés`, xs.filter((x) => !x._recu).length && xs.filter((x) => x._recu).length ? "✓" : "✗"); }
  if (process.env.DOMAINE === "capture") {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); await c.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }, [`bingoo-app:${slug}`, u.j.token]);
    const p = await c.newPage(); await p.goto(`${SITE}/?c=${t}#/app/${slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000);
    const fr = p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
    await fr.getByText(/^Mes locations$/).first().click().catch(() => console.log("✗ Mes locations")); await p.waitForTimeout(4000);
    await p.screenshot({ path: `${DOSSIER}/semis-mes-locations.png` }); console.log("boutons Payer :", await fr.getByRole("button", { name: /^Payer / }).count());
    await c.close();
  }
  const ids = await q(`select id from saas_app_users where email like ${lit(`robot+semis${t}@maisonravita.fr`)}`);
  for (const x of ids) { await q(`delete from saas_app_rows where espace_id = ${lit(x.id)}`); await q(`delete from saas_app_users where id = ${lit(x.id)}`); }
}
// CONSTRUIRE=corrections : preuves des corrections du 29 nov. 2026 (aperçu gratuit unique, fenêtre d'abonnement par-dessus
// l'aperçu, marque du client sur le modèle, autre modèle pour un SaaS, aide sous 48 h ouvrées). Rien n'est payé.
if (CONSTRUIRE === "corrections") {
  const apercuDe = async (texte, type) => {
    const r = await fetch(`${SB}/functions/v1/r/saas-idee-apercu`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: ws, texte, type, reponses: [] }) });
    const j = await r.json().catch(() => ({})); console.log(`aperçu ${type} : ${r.status} ${j.apercu ? "✓" : j.questions ? "questions" : "✗"}`); return j;
  };
  // Le compte gratuit
  const E2 = "robot-gratuit@maisonravita.fr", M2 = crypto.randomBytes(18).toString("base64url");
  let [u2] = await q(`select id from auth.users where email = ${lit(E2)}`);
  if (!u2) u2 = await adminAuth("users", "POST", { email: E2, password: M2, email_confirm: true, user_metadata: { name: "Robot gratuit" } }); else await adminAuth(`users/${u2.id}`, "PUT", { password: M2 });
  const s2 = await (await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: E2, password: M2 }) })).json();
  const [m2] = await q(`select m.workspace_id id from members m where m.user_id = ${lit(s2.user.id)} limit 1`);
  await q(`update workspaces set plan = 'essai', plan_status = 'trialing', onboarded = true where id = ${lit(m2.id)}`);
  const gratuit = async (extra, vw = { width: 1440, height: 900 }) => { const c = await browser.newContext({ viewport: vw, locale: "fr-FR", ...(vw.width < 500 ? { isMobile: true, hasTouch: true } : {}), storageState: { cookies: [], origins: [{ origin: SITE, localStorage: [{ name: `sb-${REF}-auth-token`, value: JSON.stringify(s2) }, { name: "kairo-ws", value: m2.id }, ...Object.entries(extra).map(([name, v]) => ({ name, value: JSON.stringify(v) }))] }] } }); const pg = await c.newPage(); pg.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160))); return { c, pg }; };
  // 1. Un seul aperçu gratuit par compte : le compte gratuit demande un aperçu (déjà vu → message)
  { const r = await fetch(`${SB}/functions/v1/r/saas-idee-apercu`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${s2.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: m2.id, texte: "Un outil pour suivre les heures de mes intérimaires", type: "saas", reponses: [] }) });
    console.log("aperçu gratuit (2e demande) :", r.status);
    const { c, pg } = await gratuit({ "bingoo-idee": { texte: "Un outil pour suivre les heures de mes intérimaires", type: "saas", at: Date.now() } });
    await pg.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pg.waitForTimeout(9000);
    await pg.screenshot({ path: `${DOSSIER}/c1-apercu-unique.png` }); console.log("✓ c1-apercu-unique"); await c.close(); }
  // 2. SaaS : l'aperçu, l'autre modèle, puis Construire → la fenêtre par-dessus l'aperçu (ordinateur et téléphone)
  const saas = await apercuDe("Un logiciel pour les auto-écoles : planning des leçons de conduite, suivi des heures de chaque élève et paiements", "saas");
  if (saas.apercu) for (const [suf, vw] of [["", { width: 1440, height: 900 }], ["-tel", { width: 390, height: 844 }]]) {
    const { c, pg } = await gratuit({ "bingoo-idee": { texte: "Un logiciel pour les auto-écoles", type: "saas", at: Date.now(), apercu: saas.apercu, proches: [] } }, vw);
    await pg.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pg.waitForTimeout(8000);
    const autre = pg.getByText("Choisis un autre modèle").first();
    if (await autre.count()) { await autre.scrollIntoViewIfNeeded(); await pg.waitForTimeout(600); await pg.locator("button[aria-pressed]").filter({ hasText: /Clair|Sombre/ }).nth(1).click().catch(() => null); await pg.waitForTimeout(3500); await autre.scrollIntoViewIfNeeded(); await pg.screenshot({ path: `${DOSSIER}/c2-saas-autre-modele${suf}.png` }); console.log("✓ c2-saas-autre-modele" + suf); } else console.log("✗ pas de choix de modèle SaaS");
    await pg.getByRole("button", { name: /^Construire/ }).first().click().catch((e) => console.log("✗ construire", e.message.slice(0, 80)));
    const f = await pg.getByRole("dialog", { name: "Choisir une formule" }).waitFor({ timeout: 10000 }).then(() => true, () => false);
    await pg.waitForTimeout(800); await pg.screenshot({ path: `${DOSSIER}/c3-fenetre-abonnement${suf}.png` }); console.log(f ? "✓ c3-fenetre-abonnement" + suf : "✗ fenêtre absente");
    await c.close();
  }
  // 3. Site : le modèle le plus proche, au nom, au logo et à la couleur du client
  const site = await apercuDe("Le site de ma boulangerie artisanale à Nantes, pains au levain et viennoiseries", "site");
  if (site.apercu) {
    // Compte du robot (son budget d'essai gratuit est épuisé par les tests) : même page d'aperçu
    const { ctx: c, page: pg } = await ouvrir(ws, { "bingoo-idee": { texte: "Le site de ma boulangerie artisanale à Nantes", type: "site", at: Date.now(), apercu: site.apercu, proches: [], nom: "Fournée Lune" } });
    await pg.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pg.waitForTimeout(8000);
    // Un logo inventé pour l'essai (un croissant de lune), dessiné dans la page puis envoyé comme un vrai fichier
    const png = await pg.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#7A2E8C"; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(150, 110, 90, 0, 7); g.fill(); return c.toDataURL("image/png").split(",")[1]; });
    await pg.locator('input[type=file][accept*="image/png"]').first().setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") }).catch((e) => console.log("✗ logo", e.message.slice(0, 80)));
    await pg.waitForTimeout(6000);
    await pg.locator('input[type=color][aria-label="Ma couleur"]').evaluate((el) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, "#7a2e8c"); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }).catch(() => null);
    await pg.waitForTimeout(3000);
    // La page du modèle réécrite pour le client (badge « Bingoo! écrit tes textes… » jusqu'à la fin)
    await pg.getByText("Bingoo! écrit tes textes…").waitFor({ state: "detached", timeout: 90000 }).catch(() => console.log("✗ textes toujours en cours"));
    await pg.waitForTimeout(4000);
    await pg.screenshot({ path: `${DOSSIER}/c4-site-marque.png` }); console.log("✓ c4-site-marque");
    // Plus bas dans la page du modèle : les sections aussi sont au nom du client
    const cadre = pg.frames().find((f) => f !== pg.mainFrame());
    for (const [k, y] of [[1, 1100], [2, 2300]]) { await cadre?.evaluate((yy) => scrollTo(0, yy), y).catch(() => null); await pg.waitForTimeout(1500); await pg.screenshot({ path: `${DOSSIER}/c4-site-marque-bas${k}.png` }); }
    await cadre?.evaluate(() => scrollTo(0, 0)).catch(() => null);
    await pg.getByRole("button", { name: "Téléphone", exact: true }).click().catch(() => console.log("✗ bascule téléphone")); await pg.waitForTimeout(5000);
    await pg.screenshot({ path: `${DOSSIER}/c4-site-telephone.png` }); console.log("✓ c4-site-telephone");
    await c.close();
  }
  // 4. L'aide : un humain répond sous 48 h ouvrées
  { const { c, pg } = await gratuit({}); await pg.goto(`${SITE}/?c=${Date.now()}#/aide`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pg.waitForTimeout(4000);
    await pg.screenshot({ path: `${DOSSIER}/c5-aide.png` }); console.log("✓ c5-aide"); await c.close(); }
  // Le logo d'essai est retiré (espace du robot et espace gratuit)
  await fetch(`${SB}/functions/v1/r/espace-logo`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: ws, logo: null }) }).catch(() => null);
  await fetch(`${SB}/functions/v1/r/espace-logo`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${s2.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: m2.id, logo: null }) }).catch(() => null);
}
if (CONSTRUIRE === "plan-apercu") {
  // Le plan d'un site avant la construction, tel que le membre le voit (l'aperçu coûte un petit appel d'IA)
  const { ctx: c2, page: p2 } = await ouvrir(ws, { "bingoo-idee": { texte: "Le site de mon salon de barbier à Bordeaux, coupe homme 25 €, taille de barbe 18 €, ouvert du mardi au samedi", type: "site", at: Date.now() } });
  await p2.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  const vu = await p2.getByText("Vérifie le plan de ton site").first().waitFor({ timeout: 120000 }).then(() => true).catch(() => false);
  console.log("plan du site :", vu ? "✓ affiché" : "✗ absent");
  if (vu) {
    await p2.getByRole("button", { name: "Prendre rendez-vous" }).first().click().catch(() => null);
    for (const x of ["Services et prix", "Photos", "Horaires et accès"]) await p2.getByRole("button", { name: x, exact: true }).first().click().catch(() => null);
    const faq = p2.getByRole("button", { name: "Questions fréquentes", exact: true }).first(); await faq.click().catch(() => null); await p2.waitForTimeout(300); await p2.getByRole("button", { name: /Questions fréquentes/ }).first().click().catch(() => null);
    await p2.getByPlaceholder(/ne parle pas de livraison/).fill("Ne parle pas de mariages ni de chignons").catch(() => null);
    await p2.getByText("Vérifie le plan de ton site").first().scrollIntoViewIfNeeded().catch(() => null); await p2.waitForTimeout(600);
    await p2.screenshot({ path: `${DOSSIER}/plan-site.png` });
  }
  await c2.close();
}
if (CONSTRUIRE === "motion-style") {
  // Une vidéo dans un style donné (« style lueur »…), regardée en entier puis exportée telle qu'un membre la télécharge
  const texte = process.env.TEXTE_IDEE || (String(process.env.IDEE ?? "").length > 8 ? process.env.IDEE : "Une pub pour mon assistant IA qui répond aux clients des salons de coiffure, style lueur");
  const { ctx, page } = await ouvrir(ws, { "bingoo-idee": { texte, type: "video", at: Date.now() } });
  const t0 = Date.now();
  await page.goto(`${SITE}/?c=${t0}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await page.locator("canvas").first().waitFor({ timeout: 120000 }).catch(() => console.log("✗ la vidéo n'est pas apparue"));
  console.log(`Vidéo prête en ${Math.round((Date.now() - t0) / 1000)} s`);
  for (let k = 1; k <= 12; k++) { await page.waitForTimeout(1700); await page.screenshot({ path: `${DOSSIER}/style-${String(k).padStart(2, "0")}.png` }).catch(() => null); }
  const dl = page.waitForEvent("download", { timeout: 180000 }).catch(() => null);
  await page.getByRole("button", { name: "Télécharger" }).click().catch(() => null);
  const d = await dl;
  if (d) { const f = `${DOSSIER}/style-export.${(d.suggestedFilename().split(".").pop() || "mp4")}`; await d.saveAs(f).catch(() => null); console.log("✓ Export :", d.suggestedFilename(), fs.existsSync(f) ? fs.statSync(f).size + " octets" : "?"); } else console.log("✗ export sans fichier");
  await ctx.close();
}
if (CONSTRUIRE === "videos-paysage") {
  // Les vidéos de la vitrine en paysage (16:9), exportées comme un membre les télécharge. Quand le scénario existe encore,
  // on reprend le même ; sinon Bingoo! en écrit un nouveau avec la même idée et la même allure.
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* texte */ } return { ok: r.ok, j, t: t.slice(0, 200) }; };
  const wsP = await creerEspace("Robot paysage " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsP)}`);
  const LISTE = [
    ["atelio", { id: "386e70d1-3ed4-4710-aa6d-d99ce8ae2557" }],
    ["trame-film", { id: "ea95d80f-ebff-423b-95e1-c9767a34b7f4" }],
    ["atelier-meche", { texte: "Une pub pour Atelier Mèche, salon de coiffure mixte à Nantes : coupes, couleurs, balayages, sur rendez-vous, style nuit", look: "nuit" }],
    ["kalia", { texte: "Une pub pour Kalia, l'assistant IA qui prend les réservations et répond aux clients des restaurants, style nuit", look: "nuit" }],
    ["bingoo-prisme", { texte: "Une pub pour Bingoo!, le créateur d'applis, de sites et de vidéos : tu donnes ton idée, Bingoo! la construit, style prisme", look: "prisme" }],
    ["bingoo-declic", { texte: "Une pub pour Bingoo! : du chaos de tes idées à un logiciel en ligne, construit pour toi, style déclic", look: "declic" }],
    ["bingoo-ere", { texte: "Une nouvelle ère du logiciel : avec Bingoo!, tu donnes ton idée et ton logiciel est en ligne, film produit style clair", look: "clair" }],
  ].filter(([f], _, l) => !l.some(([g]) => String(process.env.IDEE ?? "").split(",").includes(g)) || String(process.env.IDEE).split(",").includes(f));
  for (const [fichier, src] of LISTE) {
    if (src.id) await q(`insert into saas_videos (workspace_id, format, script, texte, at) select ${lit(wsP)}, 'paysage', script, texte, now() from saas_videos where id = ${lit(src.id)}`);
    else { const r = await appel("video-creer", { workspace_id: wsP, texte: src.texte, format: "paysage", look: src.look }); console.log(r.ok ? `   scénario écrit : ${fichier} (${r.j?.script?.look})` : `   ✗ ${fichier} : ${r.t}`); if (!r.ok) continue; }
    const { ctx, page } = await ouvrir(wsP, { "bingoo-guide": "fini" });
    await page.goto(`${SITE}/?c=${Date.now()}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await page.locator("canvas").first().waitFor({ timeout: 120000 }).catch(() => null); await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "16:9", exact: true }).click().catch(() => null); await page.waitForTimeout(2500);
    await page.screenshot({ path: `${DOSSIER}/paysage-${fichier}.png` });
    const dl = page.waitForEvent("download", { timeout: 900000 }).catch(() => null);
    await page.getByRole("button", { name: "Télécharger" }).click().catch(() => null);
    const d = await dl;
    if (d) { const ext = d.suggestedFilename().split(".").pop() || "mp4"; await d.saveAs(`${DOSSIER}/paysage-${fichier}.${ext}`).catch(() => null); console.log(`✓ ${fichier} exportée (${ext})`); } else console.log(`✗ ${fichier} : pas d'export`);
    await ctx.close();
  }
  await q(`delete from saas_videos where workspace_id = ${lit(wsP)}`);
  console.log("✓ videos-paysage");
}
if (CONSTRUIRE === "modeles-video") {
  // La galerie des modèles vidéo de l'accueil, vue par un visiteur
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(2000);
  for (let k = 0; k < 14 && !(await p.getByText("Des pubs en motion design").count()); k++) { await p.mouse.wheel(0, 900); await p.waitForTimeout(500); }
  await p.getByText("Des pubs en motion design").first().scrollIntoViewIfNeeded().catch(() => null); await p.waitForTimeout(1500);
  await p.evaluate(() => { const r = document.querySelector(".videos-rang"); if (r) r.style.animation = "none"; });
  const v = p.locator('video[src*="atelier-meche"], video:has(source[src*="atelier-meche"])').first();
  const n = await v.count(); console.log("vidéo Atelier Mèche sur l'accueil :", n ? "✓" : "✗");
  if (n) { await p.evaluate(() => { const h = [...document.querySelectorAll("h2")].find((x) => /motion design/.test(x.textContent)); if (h) scrollTo(0, h.getBoundingClientRect().top + scrollY - 140); document.querySelectorAll("section").forEach((x) => (x.scrollLeft = 0)); }); await p.waitForTimeout(4500); await p.screenshot({ path: `${DOSSIER}/modeles-video.png` }); const ok = await v.evaluate((x) => x.readyState >= 2 && !x.paused).catch(() => false); console.log("elle joue :", ok ? "✓" : "✗"); }
  await c.close();
}
if (CONSTRUIRE === "automatisations") {
  // Automatisations d'un logiciel, jouées par le serveur : réglées par le propriétaire, déclenchées par un utilisateur de démonstration
  const slug = /-/.test(process.env.IDEE ?? "") ? process.env.IDEE : "changeo-5u0t";
  const [a] = await q(`select id, slug, workspace_id from saas_apps where slug = ${lit(slug)}`);
  const reg = async (corps) => { const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, ...corps }) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const pose = await reg({ quoi: "automatisations", liste: [
    { nom: "Repérer les grosses conversions", evenement: "fiche_creee", collection: "conversions", si: { champ: "montant", op: ">", valeur: "500" }, alors: [{ type: "modifier", champ: "note", valeur: "Grosse conversion" }] },
    { nom: "Garder en favori", evenement: "fiche_modifiee", collection: "conversions", si: { champ: "note", op: "=", valeur: "favori" }, alors: [{ type: "creer", collection: "favoris", data: { devise_depart: "{{devise_depart}}", devise_arrivee: "{{devise_arrivee}}", nom_favori: "{{devise_depart}} vers {{devise_arrivee}}" } }] },
    { nom: "Liste inconnue", evenement: "fiche_creee", collection: "pirates", alors: [{ type: "modifier", champ: "x", valeur: "y" }] },
  ] });
  console.log("automatisations enregistrées :", (pose.j.automatisations ?? []).length === 2 ? "✓ 2 gardées, 1 refusée (liste inconnue)" : `✗ ${pose.status} ${JSON.stringify(pose.j).slice(0, 200)}`);
  const API = `${SB}/functions/v1/t/app/${a.slug}`;
  const demo = await fetch(`${API}/demo`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: "{}" }).then((r) => r.json()).catch(() => ({}));
  console.log("utilisateur de démonstration :", demo.token ? "✓" : `✗ ${JSON.stringify(demo).slice(0, 160)}`);
  const app = async (action, corps) => { const r = await fetch(`${API}/${action}`, { method: "POST", headers: { apikey: ANON, "x-app-token": demo.token, "content-type": "application/json" }, body: JSON.stringify(corps) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  const fav = async () => (await app("list", { col: "favoris" })).j;
  const avant = (await fav()).length ?? 0;
  const g = await app("add", { col: "conversions", data: { montant: 800, devise_depart: "EUR", devise_arrivee: "USD", note: "" } });
  console.log("création au-dessus du seuil :", JSON.stringify(g.j).includes("Grosse conversion") ? "✓ note posée par le serveur" : `✗ ${g.status} ${JSON.stringify(g.j).slice(0, 200)}`);
  const pt = await app("add", { col: "conversions", data: { montant: 100, devise_depart: "EUR", devise_arrivee: "GBP", note: "" } });
  console.log("création sous le seuil :", !JSON.stringify(pt.j).includes("Grosse conversion") && pt.status === 200 ? "✓ rien" : `✗ ${pt.status}`);
  const m1 = await app("update", { col: "conversions", id: pt.j.id, data: { note: "favori" } });
  const apres = await fav();
  console.log("modification qui remplit la condition :", m1.status === 200 && apres.length === avant + 1 && JSON.stringify(apres).includes("EUR vers GBP") ? "✓ favori créé (« EUR vers GBP »)" : `✗ ${m1.status} ${apres.length}/${avant}`);
  await app("update", { col: "conversions", id: pt.j.id, data: { montant: 120 } });
  console.log("nouvelle retouche de la même fiche :", (await fav()).length === avant + 1 ? "✓ pas de second favori" : "✗ doublon");
  const { ctx: c2, page: p2 } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" });
  await p2.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages-saas?onglet=automatisations`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(7000);
  console.log("onglet Automatisations :", (await p2.getByText("Repérer les grosses conversions").count().catch(() => 0)) ? "✓ affiché" : "✗ absent");
  await p2.screenshot({ path: `${DOSSIER}/automatisations.png`, fullPage: true });
  await p2.getByText("Ajouter une automatisation").click().catch(() => null); await p2.waitForTimeout(800);
  await p2.screenshot({ path: `${DOSSIER}/automatisations-ajout.png`, fullPage: true }); await c2.close();
  await reg({ quoi: "automatisations", liste: [] });
  for (const id of [g.j.id, pt.j.id].filter(Boolean)) await q(`delete from saas_app_rows where id = ${lit(id)}`);
  await q(`delete from saas_app_rows where app_id = ${lit(a.id)} and col = 'favoris' and data->>'nom_favori' = 'EUR vers GBP'`);
  console.log("logiciel de test remis en état");
}
if (CONSTRUIRE === "video-clip") {
  // Essai d'un clip animé : une image de départ, puis un clip de 5 s où l'objet bouge ; le journal ne montre que des états
  const appel = async (corps) => { const r = await fetch(`${SB}/functions/v1/r/video-clip-essai`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* texte */ } return { ok: r.ok, j, t: t.slice(0, 200) }; };
  const wsC = await creerEspace("Robot clips " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsC)}`);
  const [image, mouvement] = /\|/.test(process.env.IDEE ?? "") ? process.env.IDEE.split("|").map((x) => x.trim()) : ["an empty clear drinking glass standing on a plain cream background, studio product shot, soft light", "fresh orange juice is poured from above and the glass slowly fills up to the top"];
  const l = await appel({ workspace_id: wsC, image, mouvement });
  console.log(l.ok ? "✓ clip lancé" : `✗ lancement : ${l.t}`);
  if (l.ok) {
    const fs2 = await import("node:fs"); const b0 = await fetch(l.j.image).then((x) => x.arrayBuffer()).catch(() => null); if (b0) fs2.writeFileSync(`${DOSSIER}/clip-depart.jpg`, Buffer.from(b0));
    let fin = null; for (let i = 0; i < 48 && !fin; i++) { await new Promise((r) => setTimeout(r, 10000)); const e = await appel({ workspace_id: wsC, etape: "etat", suivi: l.j.suivi, resultat: l.j.resultat }); if (!e.ok) { fin = { etat: "echec", detail: e.t }; } else if (e.j.etat !== "en_cours") fin = e.j; }
    console.log(fin?.etat === "pret" ? `✓ clip prêt (${fin.cout?.toFixed(2)} €)` : `✗ clip : ${fin?.etat ?? "trop long"} ${fin?.detail ?? ""}`);
    if (fin?.url) { const b = await fetch(fin.url).then((x) => x.arrayBuffer()); fs2.writeFileSync(`${DOSSIER}/clip.mp4`, Buffer.from(b)); }
  }
}
if (CONSTRUIRE === "video-images") {
  // Une vidéo avec les images de ce que la personne décrit : le scénario est écrit dans le journal, les images créées sont rangées
  // dans le dossier de captures (ce sont des images faites par Bingoo!, aucune donnée privée)
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* texte */ } return { ok: r.ok, j, t: t.slice(0, 200) }; };
  const wsV = await creerEspace("Robot vidéos " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsV)}`);
  const idees = /\s/.test(process.env.IDEE ?? "") ? process.env.IDEE.split("|").map((x) => x.trim()).filter(Boolean).slice(0, 8) : ["Une pub pour ma boulangerie artisanale à Rennes : baguettes, croissants et pains au levain, sortis du four chaque matin"];
  const fs2 = await import("node:fs");
  for (const [n, idee] of idees.entries()) {
    // DOMAINE=medias : le membre dépose une photo et une vidéo à lui (ici deux fichiers du dépôt), par le même chemin que la page
    let depot = {};
    // DOMAINE=photo:<adresse d'une image rangée chez Bingoo!> : le membre dépose cette seule photo (elle sera animée)
    if ((process.env.DOMAINE ?? "").startsWith(`photo:${SB}/storage/v1/object/public/apps/`)) {
      const bin = Buffer.from(await fetch(process.env.DOMAINE.slice(6)).then((x) => x.arrayBuffer()));
      const ph = await appel("video-media", { workspace_id: wsV, quoi: "photo", image: "data:image/jpeg;base64," + bin.toString("base64") });
      console.log(`dépôt du membre : photo ${ph.ok ? "✓" : "✗ " + ph.t}`);
      depot = { photos: ph.ok ? [ph.j.url] : [] };
    }
    if (process.env.DOMAINE === "medias") {
      const ph = await appel("video-media", { workspace_id: wsV, quoi: "photo", image: "data:image/jpeg;base64," + fs2.readFileSync("public/vitrine/atelier-nord.jpg").toString("base64") });
      const vi = await appel("video-media", { workspace_id: wsV, quoi: "video", type: "mp4" });
      const env = vi.ok ? await fetch(`${SB}/storage/v1/object/upload/sign/apps/${vi.j.chemin}?token=${vi.j.jeton}`, { method: "PUT", headers: { "content-type": "video/mp4", "x-upsert": "false" }, body: fs2.readFileSync("public/videos/givre.mp4") }) : null;
      console.log(`dépôt du membre : photo ${ph.ok ? "✓" : "✗ " + ph.t} ; vidéo ${env?.ok ? "✓" : "✗ " + (env ? env.status : vi.t)}`);
      depot = { photos: ph.ok ? [ph.j.url] : [], videos: env?.ok ? [vi.j.url] : [] };
    }
    const r = await appel("video-creer", { workspace_id: wsV, texte: idee, format: "vertical", ...depot, ...(/look:(\w+)/.test(process.env.DOMAINE ?? "") ? { look: process.env.DOMAINE.match(/look:(\w+)/)[1] } : {}) });
    let sc = r.j?.script ?? null;
    // Clips animés : on attend qu'ils soient prêts (ou abandonnés), six minutes au plus
    for (let i = 0; i < 36 && sc && Object.values(sc.images ?? {}).some((x) => x?.attente); i++) { await new Promise((ok) => setTimeout(ok, 10000)); const e = await appel("video-clips", { workspace_id: wsV, video_id: r.j.id }); if (e.ok && e.j?.script) sc = e.j.script; }
    const ims = Object.entries(sc?.images ?? {});
    if (sc) console.log(`clips de la vidéo ${n + 1} : ${ims.filter(([, v]) => v.clip).length} prêts, ${ims.filter(([, v]) => v.attente).length} encore en attente`);
    console.log(r.ok && sc ? `✓ vidéo ${n + 1} : allure ${sc.look}, ${sc.scenes?.length} scènes : ${sc.scenes?.map((x) => x.type).join(" › ")} ; images ${ims.length}` : `✗ vidéo ${n + 1} : ${r.t}`);
    if (sc) { fs2.writeFileSync(`${DOSSIER}/video-${n + 1}-script.json`, JSON.stringify(sc)); for (const [k, v] of ims) { const b = v.url ? await fetch(v.url).then((x) => x.arrayBuffer()).catch(() => null) : null; if (b) fs2.writeFileSync(`${DOSSIER}/video-${n + 1}-${k}.jpg`, Buffer.from(b));  if (v.clip) { const c = await fetch(v.clip).then((x) => x.arrayBuffer()).catch(() => null); if (c) fs2.writeFileSync(`${DOSSIER}/video-${n + 1}-${k}.mp4`, Buffer.from(c)); } } }
  }
  // DOMAINE contient « lecteur » : la dernière vidéo créée est ouverte dans le vrai écran Vidéos — photos du lecteur pendant
  // qu'il joue (les plans animés doivent bouger d'une photo à l'autre), puis téléchargement de la vidéo exportée
  if (/lecteur/.test(process.env.DOMAINE ?? "")) {
    const { page } = await ouvrir(wsV, {}, { acceptDownloads: true });
    let clips = 0; page.on("response", (r) => { if (/\.mp4(\?|$)/.test(r.url()) && r.status() < 400) clips++; });
    await page.goto(`${SITE}/?c=${Date.now()}#/explorer/motion`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await page.locator("canvas").first().waitFor({ timeout: 60000 }).catch(() => console.log("✗ le lecteur n'est pas apparu"));
    await page.waitForTimeout(6000); await page.screenshot({ path: `${DOSSIER}/lecteur-page.png` });
    console.log("bouton « Mes photos et vidéos » :", (await page.getByText("Mes photos et vidéos").count()) ? "✓ présent" : "✗ absent", "; clips chargés par la page :", clips);
    for (let k = 0; k < 20; k++) { await page.locator("canvas").first().screenshot({ path: `${DOSSIER}/lecteur-${String(k).padStart(2, "0")}.png` }).catch(() => null); await page.waitForTimeout(1300); }
    const bouton = page.getByRole("button", { name: /Télécharger/ }).first(); const tExp = Date.now();
    if (await bouton.count()) {
      const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 540000 }).catch(() => null), bouton.click().catch(() => null)]);
      if (dl) { const nom = dl.suggestedFilename(); await dl.saveAs(`${DOSSIER}/lecteur-export.${nom.split(".").pop()}`); console.log("✓ export téléchargé :", nom, "en", Math.round((Date.now() - tExp) / 1000), "s"); } else console.log("✗ export : pas de fichier en 9 minutes");
    } else console.log("✗ bouton Télécharger introuvable");
  }
}
if (CONSTRUIRE === "galerie") {
  // Galerie : les pages publiques demandées (IDEE = slugs séparés par des virgules), vues par un visiteur, sur ordinateur et sur téléphone
  const slugs = String(process.env.IDEE ?? "").split(",").map((x) => x.trim()).filter((x) => /^[a-z0-9-]+$/.test(x)).slice(0, 30);
  const premierEcran = slugs.length > 4; // beaucoup de pages : seulement leur premier écran, sur ordinateur
  for (const slug of slugs) {
    for (const [nom, vp, mobile] of premierEcran ? [["ordi", { width: 1440, height: 900 }, false]] : [["ordi", { width: 1440, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
      const c = await browser.newContext({ viewport: vp, locale: "fr-FR", isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 }); const p = await c.newPage();
      await p.goto(`${SITE}/?c=${Date.now()}#/app/${slug}`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(8000);
      await p.screenshot({ path: `${DOSSIER}/galerie-${slug}-${nom}.png` });
      if (premierEcran) { console.log(`✓ ${slug}`); await c.close(); continue; }
      // La page entière, en descendant pour réveiller les animations au défilement
      const fr = p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
      // La page est dans un cadre : on la fait défiler écran par écran (8 au plus), chaque écran est photographié
      const H = await fr.evaluate(() => document.documentElement.scrollHeight).catch(() => vp.height);
      for (let k = 0, y = 0; k < 8 && y < H; k++, y += vp.height) {
        await fr.evaluate((yy) => window.scrollTo(0, yy), y).catch(() => null); await p.waitForTimeout(900);
        await p.screenshot({ path: `${DOSSIER}/galerie-${slug}-${nom}-${k}.png` });
      }
      console.log(`✓ ${slug} (${nom})`); await c.close();
    }
  }
}
if (CONSTRUIRE === "stores") {
  // Publication sur les stores, sur le SaaS de démo du robot : clés d'essai fabriquées sur place (sans valeur), file d'attente, nettoyage
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { ok: r.ok, j, t: t.slice(0, 160) }; };
  const [a] = await q(`select id, slug from saas_apps where workspace_id = ${lit(ws)} and statut = 'pret' order by maj desc limit 1`);
  const { page: pm } = await ouvrir(ws, { "bingoo-guide": "fini" });
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages-saas?onglet=mobile`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(5000);
  const vu = await pm.getByText("Sur les stores").count(); console.log(vu ? "✓ bloc « Sur les stores » affiché" : "✗ bloc stores absent");
  await pm.getByText("Sur les stores").scrollIntoViewIfNeeded().catch(() => null); await pm.screenshot({ path: `${DOSSIER}/stores-0.png` });
  await pm.getByRole("button", { name: "Brancher mon compte" }).first().click().catch(() => null); await pm.waitForTimeout(800); await pm.screenshot({ path: `${DOSSIER}/stores-1.png` });
  const mauvais = await appel("saas-app-stores", { workspace_id: ws, app_id: a.id, plateforme: "ios", quoi: "cle", issuer_id: "x", key_id: "y", team_id: "z", p8: "rien" });
  console.log(!mauvais.ok ? "✓ clé mal formée refusée" : "✗ clé mal formée acceptée");
  const p8 = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ type: "pkcs8", format: "pem" });
  const r1 = await appel("saas-app-stores", { workspace_id: ws, app_id: a.id, plateforme: "ios", quoi: "cle", issuer_id: crypto.randomUUID(), key_id: "TESTROBOT1", team_id: "TESTROBOT2", p8 });
  console.log(r1.ok && r1.j?.ios?.cle?.apercu ? "✓ clé d'essai rangée, aperçu seul renvoyé" : `✗ clé : ${r1.t}`);
  const fuite = JSON.stringify(r1.j ?? {}).includes("PRIVATE KEY"); console.log(fuite ? "✗ la clé revient au navigateur" : "✓ la clé ne revient jamais au navigateur");
  const [cofre] = await q(`select count(*)::int n from app_stores_cles where app_id = ${lit(a.id)} and plateforme = 'ios'`); console.log(cofre.n === 1 ? "✓ clé dans le coffre" : "✗ coffre");
  const r2 = await appel("saas-app-stores", { workspace_id: ws, app_id: a.id, plateforme: "ios", quoi: "publier" });
  console.log(r2.ok && r2.j?.ios?.derniere?.statut === "attente" ? `✓ publication en file (${r2.j.identifiant}, n°${r2.j.ios.derniere.numero})` : `✗ publier : ${r2.t}`);
  const r3 = await appel("saas-app-stores", { workspace_id: ws, app_id: a.id, plateforme: "ios", quoi: "publier" }); console.log(!r3.ok ? "✓ pas de double publication" : "✗ double publication");
  await pm.reload({ waitUntil: "networkidle" }).catch(() => null); await pm.waitForTimeout(5000); await pm.getByText("Sur les stores").scrollIntoViewIfNeeded().catch(() => null); await pm.screenshot({ path: `${DOSSIER}/stores-2.png` });
  // Nettoyage : la demande d'essai et la clé d'essai disparaissent
  await q(`delete from app_publications where app_id = ${lit(a.id)}`);
  const r4 = await appel("saas-app-stores", { workspace_id: ws, app_id: a.id, plateforme: "ios", quoi: "retirer" });
  const [reste] = await q(`select count(*)::int n from vault.secrets where name like ${lit("stores:" + a.id + "%")}`); console.log(r4.ok && !r4.j?.ios?.cle && reste.n === 0 ? "✓ clé retirée du coffre" : "✗ retrait");
}
if (CONSTRUIRE === "comprehension") {
  // 2 déc. 2026 : des demandes pièges, une par métier ; on lit le métier compris et les modèles proposés (aucune construction)
  const wsC = await creerEspace("Robot comprehension " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsC)}`);
  const DEMANDES = (process.env.IDEE && process.env.IDEE.includes("|") ? process.env.IDEE.split("|") : [
    "Crée moi un site pour mon agence de location de voiture", "Le site de mon agence immobilière à Lyon", "Site pour ma boulangerie artisanale à Nantes",
    "Un site pour mon coach sportif à domicile", "Site de mon cabinet d'avocats en droit du travail", "Le site de mon salon de coiffure afro",
    "Site pour mon food truck de burgers", "Le site de mon garage auto à Rennes", "Site pour mon école de conduite", "Le site de mon chauffeur VTC à Nice",
    "Site de location de bateaux à Marseille", "Le site de mon club de foot amateur", "Site pour mon mariage le 12 juin", "Site de ma photographe de mariage",
    "Le site de mon entreprise de nettoyage de bureaux", "Site pour mon fleuriste de quartier", "Site pour ma cave à vins", "Le site de mon hôtel 4 étoiles à Annecy",
  ]).slice(0, 20);
  for (const texte of DEMANDES) {
    const r = await fetch(`${SB}/functions/v1/r/saas-idee-apercu`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: wsC, texte, type: "site", reponses: [{ q: "Précisions", r: "Rien de plus" }] }) });
    const j = await r.json().catch(() => ({}));
    const a = j.apercu ?? {};
    console.log(`« ${texte} » → métier : ${a.metier ?? "?"} · modèles : ${(a.modeles_site ?? []).map((m) => m.id).join(", ") || "aucun"}${j.questions ? " · (questions)" : ""}${r.ok ? "" : ` · ✗ ${r.status}`}`);
  }
  await q(`delete from activity where workspace_id = ${lit(wsC)}`).catch(() => null);
}
if (CONSTRUIRE === "gratuit-ia") {
  // Offre gratuite : 3 aperçus par mois sans images IA, aucune construction, moins de 2 centimes d'IA
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { ok: r.ok, status: r.status, j, t: t.slice(0, 160) }; };
  const wsG = await creerEspace("Robot gratuit " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'essai', plan_status = 'trialing', onboarded = true where id = ${lit(wsG)}`);
  const idees = ["Une app de réservation pour les coiffeurs à domicile", "Un logiciel de devis pour les plombiers", "Un outil de suivi des stocks pour les fleuristes", "Un planning pour les profs de yoga"];
  for (let i = 0; i < 3; i++) {
    const r = await appel("saas-idee-apercu", { workspace_id: wsG, texte: idees[i], type: "saas" });
    const img = JSON.stringify(r.j ?? {}).includes("\"ia\":true");
    console.log(i < 2 ? (r.ok && r.j?.apercu ? `✓ aperçu gratuit ${i + 1}/2${img ? " ✗ avec images IA" : ", sans images IA"}` : `✗ aperçu ${i + 1} : ${r.t}`) : (r.status === 402 ? "✓ 3e aperçu refusé (402)" : `✗ 3e aperçu : ${r.status} ${r.t}`));
  }
  const c = await appel("saas-construire", { workspace_id: wsG, projet_id: crypto.randomUUID() }); console.log(c.status === 402 ? "✓ construction refusée à l'offre gratuite" : `✗ construction : ${c.status}`);
  const v = await appel("video-creer", { workspace_id: wsG, texte: "Une pub pour ma boulangerie", format: "vertical" }); console.log(!v.ok ? `✓ vidéo IA refusée (${v.status})` : "✗ vidéo créée en gratuit");
  const [d] = await q(`select coalesce(sum(cost_eur), 0)::float c from ai_usage where workspace_id = ${lit(wsG)}`); console.log(d.c <= 0.02 ? `✓ coût IA de ce compte gratuit : ${(d.c * 100).toFixed(2)} centime(s)` : `✗ coût : ${(d.c * 100).toFixed(2)} centimes`);
}
if (CONSTRUIRE === "connexions") {
  // Connexions sortantes, panier et GitHub : ce qui se vérifie sans compte extérieur (aucune clé n'est saisie par le robot)
  const [a] = await q(`select a.id, a.slug, a.workspace_id from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' and a.spec->'site'->'page'->'sections' is not null order by a.maj desc limit 1`);
  const reg = async (corps) => { const r = await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, ...corps }) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  // Adresses refusées : pas de https, réseau interne, adresse IP
  for (const u of ["http://exemple.org/x", "https://localhost/x", "https://10.0.0.1/x", "https://www.bingoo.fr/x"]) { const r = await reg({ quoi: "connexion-ajouter", url: u, evenements: ["demande"] }); console.log(`adresse ${u} :`, r.status === 400 ? "✓ refusée" : `✗ acceptée (${r.status})`); }
  const aj = await reg({ quoi: "connexion-ajouter", url: "https://httpbin.org/post", evenements: ["demande"] });
  const id = aj.j.liste?.at(-1)?.id;
  console.log("connexion ajoutée :", aj.status === 200 && id ? "✓" : `✗ ${aj.status} ${JSON.stringify(aj.j).slice(0, 160)}`);
  const es = await reg({ quoi: "connexion-tester", id });
  console.log("envoi d'essai :", es.j.recu ? `✓ reçu (réponse ${es.j.code})` : `✗ ${es.status} ${JSON.stringify(es.j).slice(0, 160)}`);
  // Une vraie demande déposée sur le site, comme un visiteur : la connexion doit être prévenue
  const dm = await fetch(`${SB}/functions/v1/t/app/${a.slug}/site-contact`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ data: { nom: "Robot connexions", email: "robot-connexions@bingoo.fr", message: "Demande d'essai du robot." } }) });
  console.log("demande déposée sur le site :", dm.status);
  await new Promise((ok) => setTimeout(ok, 9000));
  const [jl] = await q(`select connexions->'journal' j from saas_apps where id = ${lit(a.id)}`);
  console.log("journal (événement et code seulement) :", JSON.stringify((jl.j ?? []).map((x) => `${x.evenement}:${x.code}`)));
  console.log("demande réelle transmise :", (jl.j ?? []).some((x) => x.evenement === "demande" && x.code >= 200 && x.code < 300) ? "✓" : "✗");
  // GitHub : un faux jeton est refusé proprement (aucun vrai jeton n'est saisi ici)
  const g1 = await reg({ quoi: "github-brancher", depot: "exemple/projet", jeton: "mon-mot-de-passe" });
  console.log("GitHub, mot de passe à la place du jeton :", g1.status === 400 ? `✓ refusé (« ${String(g1.j.error ?? "").slice(0, 80)} »)` : `✗ ${g1.status}`);
  const g2 = await reg({ quoi: "github-brancher", depot: "exemple/projet", jeton: "github_pat_" + "A".repeat(40) });
  console.log("GitHub, jeton inconnu :", g2.status === 400 ? `✓ refusé (« ${String(g2.j.error ?? "").slice(0, 80)} »)` : `✗ ${g2.status}`);
  // Captures des deux écrans
  const { ctx: c, page: p } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" });
  await p.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages-saas?onglet=connecteurs`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(7000);
  await p.getByText("Relier tes autres outils").scrollIntoViewIfNeeded().catch(() => console.log("✗ bloc « Relier tes autres outils » absent"));
  await p.screenshot({ path: `${DOSSIER}/connexions.png`, fullPage: true });
  await p.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages-saas?onglet=code`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(6000);
  console.log("bloc GitHub :", (await p.getByText("Ton code sur GitHub").count().catch(() => 0)) ? "✓ affiché" : "✗ absent");
  await p.screenshot({ path: `${DOSSIER}/github.png`, fullPage: true });
  await c.close();
  // Remise en état : connexion retirée, demande d'essai effacée
  await reg({ quoi: "connexion-supprimer", id });
  await q(`delete from saas_app_rows where app_id = ${lit(a.id)} and col = 'demandes' and data->>'nom' = 'Robot connexions'`);
  await q(`update saas_apps set connexions = null where id = ${lit(a.id)}`);
  console.log("site de test remis en état");
}
if (CONSTRUIRE === "brouillon") {
  // Mode brouillon : on l'active, on modifie, les visiteurs gardent l'ancienne version, puis « Publier mes changements »
  const [a] = await q(`select a.id, a.slug, a.workspace_id, a.spec->'design'->'couleurs'->>'primary' prim, a.spec->'design'->'couleurs'->>'on_primary' onp, a.spec->>'couleur' couleur from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' and a.spec->'site'->'page'->'sections' is not null order by a.maj desc limit 1`);
  const etat = async (quand) => { const [e] = await q(`select spec->'design'->'couleurs'->>'primary' atelier, saas_app_public(slug)->'spec'->'design'->'couleurs'->>'primary' visiteurs, publie is not null brouillon from saas_apps where id = ${lit(a.id)}`); console.log(`${quand} · couleur dans l'atelier ${e.atelier} · vue par les visiteurs ${e.visiteurs} · mode brouillon ${e.brouillon ? "oui" : "non"}`); return e; };
  const { ctx: c, page: p } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" });
  await p.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000);
  await etat("Départ");
  await p.getByRole("button", { name: "Publié · Partager" }).click().catch((e) => console.log("✗ bouton Partager", e.message.slice(0, 80))); await p.waitForTimeout(1000);
  await p.getByRole("checkbox").first().check().catch((e) => console.log("✗ case brouillon", e.message.slice(0, 80))); await p.waitForTimeout(5000);
  await p.screenshot({ path: `${DOSSIER}/brouillon-1-active.png` });
  await p.keyboard.press("Escape"); await p.getByRole("button", { name: "Partager", exact: true }).click().catch(() => null); await p.waitForTimeout(600);
  await p.getByRole("button", { name: "Aa Style" }).first().click().catch((e) => console.log("✗ Style", e.message.slice(0, 80))); await p.waitForTimeout(1200);
  await p.getByRole("button", { name: "Couleur #1D4ED8" }).click().catch((e) => console.log("✗ pastille", e.message.slice(0, 80))); await p.waitForTimeout(1500);
  await p.getByRole("button", { name: /Garder ce style/ }).click().catch((e) => console.log("✗ garder", e.message.slice(0, 80))); await p.waitForTimeout(9000);
  const e1 = await etat("Après la modification");
  console.log(e1.atelier !== e1.visiteurs ? "✓ les visiteurs gardent la version publiée" : "✗ la modification est partie en ligne");
  await p.screenshot({ path: `${DOSSIER}/brouillon-2-a-publier.png` });
  { const c2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p2 = await c2.newPage(); await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(6000); await p2.screenshot({ path: `${DOSSIER}/brouillon-3-visiteur-avant.png` }); await c2.close(); }
  await p.getByRole("button", { name: "Publier mes changements" }).click().catch((e) => console.log("✗ Publier", e.message.slice(0, 80))); await p.waitForTimeout(6000);
  const e2 = await etat("Après « Publier »");
  console.log(e2.atelier === e2.visiteurs ? "✓ publié : les visiteurs voient la nouvelle version" : "✗ pas publié");
  await p.screenshot({ path: `${DOSSIER}/brouillon-4-publie.png` });
  { const c2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p2 = await c2.newPage(); await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(6000); await p2.screenshot({ path: `${DOSSIER}/brouillon-5-visiteur-apres.png` }); await c2.close(); }
  // Remise en état du site de test : couleur d'origine, mode brouillon éteint
  await q(`update saas_apps set publie = null, spec = jsonb_set(jsonb_set(jsonb_set(spec, '{design,couleurs,primary}', to_jsonb(${lit(a.prim)}::text)), '{design,couleurs,on_primary}', to_jsonb(${lit(a.onp ?? "#FFFFFF")}::text)), '{couleur}', to_jsonb(${lit(a.couleur ?? a.prim)}::text)) where id = ${lit(a.id)}`);
  await etat("Remis en état");
  // Onglet Référencement
  await p.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages-saas?onglet=seo`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(7000);
  console.log("onglet Référencement :", (await p.getByText(/points? sur \d+ en place/).count().catch(() => 0)) ? "✓ affiché" : "✗ absent", "· URL", p.url().slice(-50));
  await p.screenshot({ path: `${DOSSIER}/referencement.png`, fullPage: true });
  await c.close();
}
if (CONSTRUIRE === "style-outil") {
  // 1. Accueil : une idée d'outil écrite par un visiteur choisit toute seule le raccourci « Un outil ou un jeu »
  { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await p.locator("#idee").fill("Un simulateur de prêt immobilier"); await p.waitForTimeout(1200);
    console.log("raccourci choisi tout seul :", await p.locator('button[aria-pressed="true"]').first().innerText().catch(() => "?"));
    await p.locator("#idee").scrollIntoViewIfNeeded().catch(() => null); await p.screenshot({ path: `${DOSSIER}/style-1-raccourcis.png` }); await c.close(); }
  const [a] = await q(`select a.id, a.slug, a.workspace_id, a.spec->'design'->'couleurs'->>'primary' prim, a.spec->'design'->'couleurs'->>'on_primary' onp, a.spec->>'couleur' couleur from saas_apps a join workspaces w on w.id = a.workspace_id where w.name like 'Robot film%' and a.statut = 'pret' and a.spec->'site'->'page'->'sections' is not null order by a.maj desc limit 1`);
  console.log("site :", a?.slug, "couleur avant :", a?.prim, a?.couleur);
  // 2. Aperçu d'une idée de petit outil demandée comme un logiciel : Bingoo! propose de lui-même l'outil
  { const { ctx: c, page: p } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini", "bingoo-idee": { texte: "Un outil pour calculer le pourboire et partager l'addition entre amis", type: "saas", at: Date.now() } });
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await p.getByRole("button", { name: /^Construire / }).first().waitFor({ timeout: 120000 }).catch(() => null); await p.waitForTimeout(1500);
    const b = p.getByRole("button", { name: /Construire un outil ou un jeu à la place/ });
    console.log("bandeau « plutôt un outil » :", (await b.count().catch(() => 0)) ? "✓ affiché" : "✗ absent");
    if (await b.count().catch(() => 0)) await b.first().scrollIntoViewIfNeeded().catch(() => null);
    await p.screenshot({ path: `${DOSSIER}/style-2-bandeau-outil.png` }); await c.close(); }
  // 3. Atelier, outil Style : couleur principale essayée en direct, puis gardée (et remise ensuite : c'est un site de test)
  { const { ctx: c, page: p } = await ouvrir(a.workspace_id, { "bingoo-guide": "fini" });
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "load", timeout: 60000 }).catch(() => null); await p.waitForTimeout(9000);
    await p.screenshot({ path: `${DOSSIER}/style-3-atelier-avant.png` });
    await p.getByRole("button", { name: "Aa Style" }).first().click().catch((e) => console.log("✗ bouton Style", e.message.slice(0, 80))); await p.waitForTimeout(1500);
    await p.getByRole("button", { name: "Couleur #1D4ED8" }).click().catch((e) => console.log("✗ pastille", e.message.slice(0, 80))); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${DOSSIER}/style-4-couleur-essai.png` });
    await p.getByRole("button", { name: /Garder ce style/ }).click().catch((e) => console.log("✗ garder", e.message.slice(0, 80)));
    await p.waitForTimeout(9000); await p.screenshot({ path: `${DOSSIER}/style-5-couleur-gardee.png` });
    const [f] = await q(`select spec->'design'->'couleurs'->>'primary' prim, spec->>'couleur' couleur, version from saas_apps where id = ${lit(a.id)}`);
    console.log("couleur enregistrée :", f.prim, f.couleur, "version", f.version);
    if (a.prim) await q(`update saas_apps set spec = jsonb_set(jsonb_set(jsonb_set(spec, '{design,couleurs,primary}', to_jsonb(${lit(a.prim)}::text)), '{design,couleurs,on_primary}', to_jsonb(${lit(a.onp ?? "#FFFFFF")}::text)), '{couleur}', to_jsonb(${lit(a.couleur ?? a.prim)}::text)) where id = ${lit(a.id)}`);
    console.log("couleur d'origine remise");
    await c.close(); }
}
if (CONSTRUIRE === "visiteur-apercu") {
  // La vidéo aussi, sans compte : le studio s'ouvre et la vidéo se joue
  { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage(); const t0 = Date.now();
    p.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160)));
    p.on("response", (r) => { if (r.status() === 403) console.log("   refusé au visiteur :", new URL(r.url()).pathname); });
    await p.goto(`${SITE}/?c=${t0}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await p.getByText("Vidéo", { exact: true }).first().click().catch((e) => console.log("   clic Vidéo :", e.message.slice(0, 80))); await p.waitForTimeout(500);
    await p.locator("#idee").fill("Une pub pour ma boulangerie artisanale à Nantes");
    await p.screenshot({ path: `${DOSSIER}/visiteur-video-accueil.png` });
    await p.getByRole("button", { name: /Construire mon idée|Créer ma vidéo|Créer/ }).first().click().catch(() => null);
    await p.waitForTimeout(6000);
    // 28 nov. 2026 : plus de vidéo gratuite → le visiteur est amené aux formules, son idée est gardée
    if (!/#\/(explorer\/)?motion/.test(p.url()) && !/abonnement/.test(p.url())) console.log("   page :", p.url());
    const champ = p.locator("textarea").first();
    if (/motion/.test(p.url())) { await champ.press("Enter").catch(() => null); await p.waitForTimeout(5000); }
    console.log(/abonnement/.test(p.url()) ? "✓ vidéo sans formule : amené aux formules" : `✗ vidéo sans formule : pas amené aux formules (${new URL(p.url()).hash})`);
    await p.screenshot({ path: `${DOSSIER}/visiteur-video.png` }); await c.close(); }
  // Un visiteur sans compte écrit son idée : il voit l'aperçu tout de suite ; le compte n'est demandé qu'à « Construire »
  for (const [idee, choix] of [["Une app de réservation pour les salons de coiffure à domicile", null], ["Le site de ma boulangerie à Nantes", "Mon site web"]]) {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
    p.on("pageerror", (e) => console.log("   erreur JS :", e.message.slice(0, 160)));
    const t0 = Date.now();
    await p.goto(`${SITE}/?c=${t0}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await p.locator("#idee").fill(idee); if (choix) await p.getByRole("button", { name: choix }).first().click().catch(() => null);
    await p.getByRole("button", { name: /Construire mon idée/ }).click().catch(() => null);
    const btn = p.getByRole("button", { name: /^Construire / }).first();
    const vu = await btn.waitFor({ timeout: 90000 }).then(() => true).catch(() => false);
    await p.waitForTimeout(7000);
    const compteDemande = await p.getByRole("heading", { name: /Crée ton compte/ }).first().isVisible().catch(() => false);
    console.log(vu ? `✓ aperçu affiché sans compte en ${Math.round((Date.now() - t0) / 1000)} s (${choix ? "site" : "SaaS"})` : "✗ pas d'aperçu sans compte", compteDemande ? "✗ compte demandé avant l'aperçu" : "");
    await p.screenshot({ path: `${DOSSIER}/visiteur-apercu-${choix ? "site" : "saas"}.png` });
    await btn.click().catch(() => null); await p.waitForTimeout(1500);
    const apres = await p.getByText(/compte/i).first().isVisible().catch(() => false);
    console.log(apres ? "✓ « Construire » demande le compte" : "✗ « Construire » ne demande pas de compte");
    await p.screenshot({ path: `${DOSSIER}/visiteur-construire-${choix ? "site" : "saas"}.png` });
    await c.close();
  }
}
if (CONSTRUIRE === "spec") {
  // Exporte la définition d'un SaaS (DOMAINE = son adresse courte) pour le photographier écran par écran hors ligne
  const [x] = await q(`select spec from saas_apps where slug = ${lit(process.env.DOMAINE ?? "")}`);
  fs.writeFileSync(`${DOSSIER}/spec.json`, JSON.stringify(x?.spec ?? null));
  console.log("spec exportée :", x ? "oui" : "introuvable");
} else if (CONSTRUIRE === "selection") {
  // Outil Sélectionner + file de demandes, dans le vrai atelier du SaaS de démo du robot (la version d'origine est remise à la fin)
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { ok: r.ok, j, t: t.slice(0, 200) }; };
  const [a] = await q(`select id, slug, version from saas_apps where workspace_id = ${lit(ws)} and statut = 'pret' order by maj desc limit 1`);
  const v0 = a.version; console.log("SaaS de démo :", a.slug, "v" + v0);
  const { page: pm } = await ouvrir(ws, {});
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(9000);
  await pm.getByRole("button", { name: /Sélectionner/ }).click(); await pm.waitForTimeout(800);
  await pm.screenshot({ path: `${DOSSIER}/selection-0.png` });
  // Clic réel de souris sur le grand titre de l'aperçu (comme le membre)
  const bb = await pm.locator('iframe[title^="Aperçu"]').boundingBox();
  await pm.mouse.move(bb.x + bb.width / 2, bb.y + bb.height * 0.3); await pm.waitForTimeout(400);
  await pm.mouse.click(bb.x + bb.width / 2, bb.y + bb.height * 0.3); await pm.waitForTimeout(1500);
  const barre = await pm.getByRole("button", { name: "Demander à Bingoo!" }).isVisible().catch(() => false);
  console.log(barre ? "✓ barre de sélection affichée" : "✗ pas de barre de sélection");
  await pm.screenshot({ path: `${DOSSIER}/selection-1.png` });
  for (let i = 0; i < 3; i++) { await pm.getByRole("button", { name: "A+" }).click(); await pm.waitForTimeout(200); }
  await pm.locator('input[type="color"]').first().fill("#e11d48"); await pm.getByRole("button", { name: "G", exact: true }).click(); await pm.waitForTimeout(2500);
  // L'enregistrement part 0,7 s après le dernier geste (la fonction peut mettre quelques secondes à démarrer)
  for (let i = 0; i < 10; i++) { const [z] = await q(`select jsonb_array_length(coalesce(spec->'retouches','[]')) n from saas_apps where id = ${lit(a.id)}`); if (z.n > 0) break; await pm.waitForTimeout(1500); }
  await pm.screenshot({ path: `${DOSSIER}/selection-2.png` });
  const [x] = await q(`select spec->'retouches' r from saas_apps where id = ${lit(a.id)}`);
  console.log((x.r ?? []).length ? `✓ retouche enregistrée : ${JSON.stringify(x.r.at(-1).css)}` : "✗ retouche non enregistrée");
  // Rechargée : la retouche doit être réappliquée toute seule
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(9000);
  const ch = (x.r ?? []).at(-1)?.chemin ?? "body";
  const fa = pm.frames().find((f) => f !== pm.mainFrame() && f.url().includes(a.slug)) ?? pm.frames()[1];
  const st = await fa.evaluate((c) => { const el = document.querySelector(c); if (!el) return { err: "élément introuvable" }; const s = getComputedStyle(el); return { couleur: s.color, taille: s.fontSize, gras: s.fontWeight }; }, ch).catch((e) => ({ err: e.message.slice(0, 80) }));
  console.log(/225, 29, 72/.test(st.couleur ?? "") ? `✓ retouche réappliquée après rechargement ${JSON.stringify(st)}` : `✗ retouche absente après rechargement ${JSON.stringify(st)}`);
  await pm.screenshot({ path: `${DOSSIER}/selection-3.png` });
  // File de demandes : la 2e est écrite pendant que Bingoo! applique la 1re
  const saisie = pm.locator("textarea").first();
  await saisie.fill("Ajoute sous le titre de cet écran une phrase courte qui souhaite la bienvenue"); await saisie.press("Enter"); await pm.waitForTimeout(2500);
  await saisie.fill("Mets le bouton principal de cet écran en vert"); await saisie.press("Enter"); await pm.waitForTimeout(1500);
  const enFile = await pm.getByText(/En attente · 1/).isVisible().catch(() => false);
  console.log(enFile ? "✓ 2e demande en file pendant la 1re" : "✗ file non affichée");
  await pm.screenshot({ path: `${DOSSIER}/file-1.png` });
  const t0 = Date.now();
  await pm.waitForFunction(() => { const t = document.body.innerText; return !/en attente ·/i.test(t) && !/Bingoo! applique ta demande|Je modifie ton SaaS|Je la teste/.test(t) && /Mets le bouton principal/.test(t); }, null, { timeout: 900000, polling: 3000 }).catch(() => null);
  await pm.waitForTimeout(4000);
  const [y] = await q(`select version from saas_apps where id = ${lit(a.id)}`);
  console.log(`${y.version >= v0 + 3 ? "✓" : "✗"} les deux demandes passées l'une après l'autre : v${v0} → v${y.version} (${Math.round((Date.now() - t0) / 1000)} s)`);
  await pm.screenshot({ path: `${DOSSIER}/file-2.png` });
  // Remise en état du SaaS de démo
  const r = await appel("saas-app-reglages", { workspace_id: ws, app_id: a.id, quoi: "restaurer", version: v0 });
  await q(`update saas_apps set spec = spec - 'retouches' where id = ${lit(a.id)}`);
  console.log(r.ok ? "Démo remise en v" + v0 : "Remise en état : " + r.t);
} else if (CONSTRUIRE === "plan") {
  // Mode plan de l'atelier (le plan seul, rien n'est modifié) + page Mon SaaS (visites, contrôle de sécurité)
  const [a] = await q(`select id, version from saas_apps where workspace_id = ${lit(ws)} and statut = 'pret' order by maj desc limit 1`);
  const { page: pm } = await ouvrir(ws, {});
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(8000);
  await pm.getByRole("button", { name: "Plan d'abord" }).click();
  const saisie = pm.locator("textarea").first();
  await saisie.fill("Ajoute une page où mes patients peuvent laisser un avis après leur séance"); await saisie.press("Enter");
  await pm.waitForFunction(() => /Construire ce plan/.test(document.body.innerText), null, { timeout: 90000 }).catch(() => null); await pm.waitForTimeout(1000);
  const [b] = await q(`select version from saas_apps where id = ${lit(a.id)}`);
  console.log((await pm.getByText("Construire ce plan").count()) ? `✓ plan affiché, SaaS inchangé (v${a.version} → v${b.version})` : "✗ pas de plan");
  await pm.screenshot({ path: `${DOSSIER}/plan-1.png` });
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/mon-saas`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(6000);
  console.log((await pm.getByText("Contrôle de sécurité").count()) ? "✓ contrôle de sécurité affiché" : "✗ pas de contrôle de sécurité");
  await pm.screenshot({ path: `${DOSSIER}/mon-saas-visites.png`, fullPage: true });
} else if (CONSTRUIRE === "quatre" || CONSTRUIRE === "photos") {
  // Points de départ (accueil), remarques épinglées (atelier), logo de l'espace (Mon SaaS), photos réelles dans l'aperçu d'idée
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { ok: r.ok, j, t: t.slice(0, 200) }; };
  { const c0 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p0 = await c0.newPage();
    await p0.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p0.waitForTimeout(2500);
    const d = p0.getByText("Ou pars d'un point de départ"); console.log((await d.count()) ? "✓ points de départ affichés" : "✗ pas de points de départ");
    await d.scrollIntoViewIfNeeded().catch(() => null); await p0.waitForTimeout(1500); await p0.screenshot({ path: `${DOSSIER}/depart-1.png` });
    await p0.getByText("Site de restaurant").click().catch(() => null); await p0.waitForTimeout(1200);
    const v = await p0.locator("#idee").inputValue().catch(() => ""); console.log(/restaurant japonais/.test(v) ? "✓ un clic remplit l'idée" : "✗ idée non remplie");
    await p0.screenshot({ path: `${DOSSIER}/depart-2.png` }); await c0.close(); }
  if (CONSTRUIRE === "quatre") {
  const [a] = await q(`select id, slug, version from saas_apps where workspace_id = ${lit(ws)} and statut = 'pret' order by maj desc limit 1`);
  const v0 = a.version;
  const { page: pm } = await ouvrir(ws, {});
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(9000);
  await pm.getByRole("button", { name: /Commenter/ }).click(); await pm.waitForTimeout(600);
  const bb = await pm.locator('iframe[title^="Aperçu"]').boundingBox();
  for (const [fx, fy, txt] of [[0.5, 0.3, "Titre trop long, raccourcis-le"], [0.42, 0.58, "Mets ce bouton en vert"]]) {
    await pm.mouse.move(bb.x + bb.width * fx, bb.y + bb.height * fy); await pm.waitForTimeout(300); await pm.mouse.click(bb.x + bb.width * fx, bb.y + bb.height * fy); await pm.waitForTimeout(900);
    await pm.locator('input[placeholder^="Ta remarque"]').fill(txt); await pm.getByRole("button", { name: "Épingler" }).click(); await pm.waitForTimeout(1800);
  }
  console.log((await pm.getByText(/Remarques épinglées · 2/i).count()) ? "✓ deux remarques épinglées" : "✗ remarques absentes");
  await pm.screenshot({ path: `${DOSSIER}/remarques-1.png` });
  await pm.waitForFunction(() => !document.querySelector("button[disabled]")?.textContent?.includes("Faire traiter"), null, { timeout: 20000 }).catch(() => null);
  await pm.getByRole("button", { name: "Faire traiter par Bingoo!" }).click(); const t0 = Date.now(); await pm.waitForTimeout(3000);
  await pm.waitForFunction(() => { const t = document.body.innerText; return /Traite ces remarques/.test(t) && !/Bingoo! applique ta demande|Je modifie ton SaaS|Je la teste/.test(t); }, null, { timeout: 900000, polling: 3000 }).catch(() => null); await pm.waitForTimeout(4000);
  const [y] = await q(`select version from saas_apps where id = ${lit(a.id)}`);
  console.log(`${y.version > v0 ? "✓" : "✗"} remarques traitées par Bingoo! : v${v0} → v${y.version} (${Math.round((Date.now() - t0) / 1000)} s)`);
  await pm.screenshot({ path: `${DOSSIER}/remarques-2.png` });
  // Logo de l'espace depuis Mon SaaS
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/mon-saas`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(6000);
  await pm.locator('input[type="file"][accept^="image/png"]').first().setInputFiles("public/icon-512.png").catch((e) => console.log("fichier", e.message.slice(0, 80)));
  await pm.waitForFunction(() => /Posé sur ton SaaS/.test(document.body.innerText), null, { timeout: 60000 }).catch(() => null); await pm.waitForTimeout(1500);
  const [z] = await q(`select spec->>'logo' logo from saas_apps where id = ${lit(a.id)}`); const le = await appel("espace-logo", { workspace_id: ws });
  console.log(z.logo && le.j?.logo?.url === z.logo ? "✓ logo de l'espace posé sur le SaaS" : `✗ logo : ${JSON.stringify({ app: z.logo, espace: le.j })}`.slice(0, 200));
  await pm.screenshot({ path: `${DOSSIER}/logo-espace.png` });
  await pm.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(5000); await pm.screenshot({ path: `${DOSSIER}/logo-saas.png` });
  // Remise en état de la démo
  await appel("saas-app-reglages", { workspace_id: ws, app_id: a.id, quoi: "restaurer", version: v0 }); await appel("espace-logo", { workspace_id: ws, logo: null });
  }
  // Photos réelles dans l'aperçu d'une idée (espace neuf : limite du jour)
  const wsI = await creerEspace("Robot photos " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsI)}`);
  for (const [nomF, texteI, attendu] of [["apercu-photos", "Une app où les randonneurs partagent leurs sorties en montagne avec photos", true], ["apercu-recettes", "Un site de recettes végétariennes où chacun publie ses plats", false]]) {
  const { ctx: ci, page: pi } = await ouvrir(wsI, { "bingoo-idee": { texte: texteI, type: "saas", at: Date.now() } });
  await pi.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await pi.waitForFunction(() => /Construire \S+ \S|Le nom affiché|Son nom/.test(document.body.innerText) && !/étudie ton idée|prépare l'aperçu/i.test(document.body.innerText), null, { timeout: 150000 }).catch(() => null); await pi.waitForTimeout(8000);
  console.log("galeries :", JSON.stringify(await pi.evaluate(() => { try { return (JSON.parse(localStorage.getItem("bingoo-idee"))?.apercu?.principal?.blocs ?? []).filter((b) => b.type === "galerie").map((b) => ({ el: b.elements, img: (b.images ?? []).map((x) => x?.url ?? null) })); } catch (e) { return e.message; } })).slice(0, 900));
  const aPhotos = (await pi.getByText("créées par l'IA").count()) > 0;
  console.log(aPhotos === attendu ? `✓ ${nomF} : ${aPhotos ? "photos réelles (crédits affichés)" : "aucune photo inventée"}` : `✗ ${nomF} : photos=${aPhotos}`);
  await pi.screenshot({ path: `${DOSSIER}/${nomF}.png`, fullPage: true }); await ci.close();
  }
} else if (CONSTRUIRE === "videos-varies") {
  // Six vidéos créées par Bingoo! pour six métiers : les scénarios sont écrits dans le journal (aucune donnée privée)
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { ok: r.ok, j, t: t.slice(0, 200) }; };
  const wsV = await creerEspace("Robot vidéos " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsV)}`);
  for (const idee of ["Une pub pour ma boulangerie artisanale à Rennes", "Présenter mon application de méditation", "Une pub pour ma salle de boxe à Marseille", "Annoncer l'ouverture de mon cabinet d'avocate", "Une pub pour ma boutique de vêtements vintage", "Présenter mon logiciel de facturation pour artisans"]) {
    const r = await appel("video-creer", { workspace_id: wsV, texte: idee, format: "vertical" });
    const sc = r.j?.script ?? null;
    console.log(r.ok && sc ? `✓ ${idee} → allure ${sc.look ?? "?"}, ${sc.scenes?.length} scènes : ${sc.scenes?.map((x) => x.type).join(" › ")}` : `✗ ${idee} : ${r.t}`);
    if (sc) console.log("SCRIPT " + JSON.stringify(sc));
  }
} else if (CONSTRUIRE === "pages") {
  // Vitrine de l'accueil et pages « Bingoo! ou … » (visiteur)
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
  await p.goto(`${SITE}/?c=${Date.now()}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(2000);
  const v = p.getByText("De vrais SaaS, en ligne, pour tous les métiers"); await v.scrollIntoViewIfNeeded().catch(() => null); await p.waitForTimeout(2500);
  console.log((await v.count()) ? "✓ vitrine affichée" : "✗ pas de vitrine"); await p.screenshot({ path: `${DOSSIER}/vitrine-accueil.png` });
  await p.locator('button[title="Partir de Tablio"]').first().click({ force: true }).catch(() => null); await p.waitForTimeout(1200);
  const val = await p.locator("#idee").inputValue().catch(() => ""); console.log(/restaurant/.test(val) ? "✓ un clic sur la vitrine remplit l'idée" : `✗ idée non remplie (${val.slice(0, 60)})`);
  await p.screenshot({ path: `${DOSSIER}/vitrine-clic.png` });
  const vv = p.getByText("Des pubs en motion design, faites par Bingoo!"); await vv.scrollIntoViewIfNeeded().catch(() => null); await p.waitForTimeout(3500);
  const lues = await p.evaluate(() => [...document.querySelectorAll("video[poster^='/videos/']")].map((v) => v.currentTime > 0.5 && !v.paused));
  console.log(lues.length === 20 && lues.filter(Boolean).length >= 4 ? `✓ vingt cartes vidéo dans deux bandes, ${lues.filter(Boolean).length} qui tournent à l'écran` : `✗ vidéos : ${JSON.stringify(lues)}`);
  const x0 = await p.evaluate(() => [...document.querySelectorAll(".videos-rang")].map((r) => r.getBoundingClientRect().x));
  await p.waitForTimeout(3000);
  const x1 = await p.evaluate(() => [...document.querySelectorAll(".videos-rang")].map((r) => r.getBoundingClientRect().x));
  console.log(x0.length === 2 && x1[0] < x0[0] && x1[1] > x0[1] ? "✓ les deux bandes défilent, en sens inverse" : `✗ défilement : ${JSON.stringify([x0, x1])}`);
  await p.screenshot({ path: `${DOSSIER}/videos-accueil-2.png` });
  await p.screenshot({ path: `${DOSSIER}/videos-accueil.png` });
  const large = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2); console.log(large ? "✗ débordement horizontal" : "✓ pas de débordement horizontal");
  for (const k of ["codunk", "wix", "webflow"]) {
    const r = await p.goto(`${SITE}/comparer/${k}/`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(1200);
    const t = await p.title(); console.log(r?.status() === 200 && /Bingoo! ou/.test(t) ? `✓ /comparer/${k}/ : ${t}` : `✗ /comparer/${k}/ ${r?.status()} ${t}`);
    await p.screenshot({ path: `${DOSSIER}/comparer-${k}.png`, fullPage: true });
  }
  await c.close();
} else if (CONSTRUIRE === "connecteurs") {
  // Connecteurs : branchés par l'écran Réglages, vus par un visiteur (bandeau cookies, boutons), puis débranchés
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { ok: r.ok, j, t: t.slice(0, 200) }; };
  const [a] = await q(`select id, slug, version from saas_apps where workspace_id = ${lit(ws)} and statut = 'pret' order by maj desc limit 1`);
  const { page: pm } = await ouvrir(ws, {});
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/reglages-saas?onglet=connecteurs`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(5000);
  const champs = pm.locator("input.w-full"); 
  await pm.locator('input[placeholder="G-ABC123XYZ"]').fill("G-BINGOOTEST1");
  await pm.locator('input[placeholder="https://calendly.com/ton-nom"]').fill("https://calendly.com/bingoo-demo");
  await pm.locator('input[placeholder^="https://xxx.us21"]').fill("https://bingoo.us21.list-manage.com/subscribe/post?u=abc123&id=def456");
  await pm.getByRole("button", { name: "Enregistrer" }).click(); await pm.waitForTimeout(3000);
  await pm.screenshot({ path: `${DOSSIER}/connecteurs-reglages.png`, fullPage: true });
  const [x] = await q(`select spec->'connecteurs' c from saas_apps where id = ${lit(a.id)}`);
  console.log(x.c?.ga ? `✓ connecteurs enregistrés ${JSON.stringify(x.c)}` : "✗ connecteurs non enregistrés");
  const v = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const pv = await v.newPage();
  await pv.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pv.waitForTimeout(5000);
  const avant = await pv.evaluate(() => [...document.scripts].some((s) => /googletagmanager/.test(s.src)));
  await pv.screenshot({ path: `${DOSSIER}/connecteurs-visiteur-1.png` });
  console.log(!avant && (await pv.getByText("Accepter").count()) ? "✓ bandeau cookies, rien chargé avant l'accord" : `✗ bandeau ou chargement (avant=${avant})`);
  await pv.getByRole("button", { name: "Accepter" }).click(); await pv.waitForTimeout(2500);
  const apres = await pv.evaluate(() => [...document.scripts].some((s) => /googletagmanager/.test(s.src)) && typeof window.gtag === "function");
  console.log(apres ? "✓ Google Analytics chargé après l'accord" : "✗ Google Analytics non chargé");
  const fv = pv.frameLocator("iframe").first();
  await fv.getByText("Recevoir nos nouvelles").first().click().catch(() => null); await pv.waitForTimeout(800);
  console.log((await fv.getByText("📅 Prendre rendez-vous").count()) && (await fv.locator('input[name="EMAIL"]').count()) ? "✓ boutons Calendly et Mailchimp" : "✗ boutons absents");
  await pv.screenshot({ path: `${DOSSIER}/connecteurs-visiteur-2.png` }); await v.close();
  await appel("saas-app-reglages", { workspace_id: ws, app_id: a.id, quoi: "connecteurs", connecteurs: {} });
} else if (CONSTRUIRE === "vitrine") {
  // Vitrine de l'accueil : les vrais SaaS et sites construits par Bingoo! (espaces du robot), photographiés tels quels
  const apps = await q(`select a.slug, a.spec->>'nom' nom, coalesce(a.spec->>'type','saas') type from saas_apps a join members m on m.workspace_id = a.workspace_id where m.user_id = ${lit(uid)} and a.statut = 'pret' and jsonb_array_length(coalesce(a.spec->'ecrans','[]')) > 2 order by a.maj desc limit 30`);
  const vus = new Set(); let n = 0;
  for (const x of apps) {
    if (vus.has(x.nom) || n >= 14) continue; vus.add(x.nom);
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p = await c.newPage();
    await p.goto(`${SITE}/?c=${Date.now()}#/app/${x.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(6000);
    await p.screenshot({ path: `${DOSSIER}/vitrine-${String(++n).padStart(2, "0")}-${x.type}-${x.slug}.jpg`, type: "jpeg", quality: 88 }).catch(() => null);
    // Et l'intérieur : la démo (compte d'essai rempli d'exemples), si elle existe
    const demo = p.getByText(/Voir la démo/i).first();
    if (x.type !== "site" && await demo.count()) { await demo.click().catch(() => null); await p.waitForTimeout(7000); await p.screenshot({ path: `${DOSSIER}/vitrine-${String(n).padStart(2, "0")}-${x.type}-${x.slug}-dedans.jpg`, type: "jpeg", quality: 88 }).catch(() => null); }
    console.log("✓", x.nom, x.type); await c.close();
  }
} else if (CONSTRUIRE === "diag-site") {
  // Diagnostic : l'aperçu d'une idée de site, couleurs calculées du haut de page dans chaque style
  const wsI = await creerEspace("Robot diag " + new Date().toISOString().slice(0, 16)); await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(wsI)}`);
  const { page: pi } = await ouvrir(wsI, { "bingoo-idee": { texte: process.env.TEXTE_IDEE || "un site pour mon salon de tatouage", type: "site", at: Date.now() } });
  await pi.goto(`${SITE}/?c=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await pi.waitForFunction(() => /Choisis ton style/.test(document.body.innerText), null, { timeout: 150000 }).catch(() => null); await pi.waitForTimeout(9000);
  console.log("designs :", JSON.stringify(await pi.evaluate(() => { try { const a = JSON.parse(localStorage.getItem("bingoo-idee")).apercu; return { nom: a.nom, metier: a.metier, designs: (a.designs ?? []).map((d) => ({ mode: d.mode, c: d.couleurs, p: d.polices })) }; } catch (e) { return e.message; } })).slice(0, 1500));
  for (const f of pi.frames()) {
    if (f === pi.mainFrame()) continue;
    const r = await f.evaluate(() => { const h = document.querySelector("h1"); if (!h) return null; const ch = []; for (let x = h; x && ch.length < 6; x = x.parentElement) { const s = getComputedStyle(x); ch.push(`${x.tagName}.${String(x.className).slice(0, 50)} c=${s.color} bg=${s.backgroundColor}`); } return { mode: window.__BOOT?.spec?.design?.mode, ch }; }).catch((e) => e.message.slice(0, 80));
    console.log("cadre :", JSON.stringify(r).slice(0, 900));
  }
  await pi.screenshot({ path: `${DOSSIER}/diag-site.png`, fullPage: true });
  // La grande vue (style choisi par défaut), section par section
  const big = pi.locator("iframe").last(); const fb = pi.frameLocator("iframe").last();
  for (const [i, y] of [[1, 0], [2, 700], [3, 1400], [4, 2100], [5, 2800]]) { await fb.locator("body").evaluate((b, y) => window.scrollTo(0, y), y).catch(() => null); await pi.waitForTimeout(900); await big.screenshot({ path: `${DOSSIER}/diag-site-${i}.png` }).catch(() => null); }
} else if (CONSTRUIRE === "atelier-diag") {
  // Diagnostic : la page du membre ouverte sur l'atelier d'un SaaS dont une modification attend son test
  const [a0] = await q(`select a.id, a.slug, a.workspace_id ws, a.version, a.brouillon->'_test' t from saas_apps a where a.slug = ${lit(process.env.DOMAINE || "asso-pilote-6t0r")}`);
  console.log("SaaS", a0.slug, "v" + a0.version, "test", JSON.stringify(a0.t));
  await q(`update workspaces set plan = 'lancer_pro', plan_status = 'active', onboarded = true where id = ${lit(a0.ws)}`);
  await q(`insert into members (workspace_id, user_id, role) values (${lit(a0.ws)}, ${lit(uid)}, 'owner') on conflict do nothing`).catch((e) => console.log("membre", e.message.slice(0, 120)));
  const { page: pm } = await ouvrir(a0.ws, {});
  const logs = []; pm.on("console", (m) => logs.push(m.type() + " " + m.text().slice(0, 200))); pm.on("pageerror", (e) => logs.push("ERREUR " + e.message.slice(0, 200)));
  pm.on("request", (r) => { if (/verif-brouillon|saas-app-verif/.test(r.url())) logs.push("APPEL " + r.url().slice(-40)); });
  await pm.addInitScript(() => { window.__msgs = []; window.addEventListener("message", (e) => { try { window.__msgs.push(String(e.data?.type) + ":" + String(e.data?.slug ?? "")); } catch {} }); });
  await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  for (let i = 0; i < 12; i++) {
    await pm.waitForTimeout(10000);
    const etat = await pm.evaluate(() => ({ url: location.hash, iframes: [...document.querySelectorAll("iframe")].map((f) => ({ gauche: Math.round(f.getBoundingClientRect().left), doc: (f.getAttribute("srcdoc") || "").length, titre: f.title })), msgs: (window.__msgs || []).slice(-6) }));
    const [x] = await q(`select version, brouillon->'_test'->>'phase' ph, brouillon is null sans_brouillon from saas_apps where id = ${lit(a0.id)}`);
    console.log(`t+${(i + 1) * 10}s`, JSON.stringify(etat), JSON.stringify(x));
    if (x.sans_brouillon || x.ph !== "en_cours") break;
  }
  await pm.screenshot({ path: `${DOSSIER}/atelier-diag.png` });
  console.log("JOURNAL\n" + logs.slice(-40).join("\n"));
} else if (CONSTRUIRE === "atelier-vrai") {
  // L'atelier comme un membre, sur le dernier SaaS du robot (DOMAINE = son adresse courte, facultatif) :
  // 1) texte changé au double-clic (gratuit), 2) demande en une phrase sur un écran, 3) demande sur la page de présentation,
  // 4) « Appliquer le nouveau design » puis « Revenir au design précédent ». Chaque geste est vérifié en base.
  const appel = async (route, corps) => { const r = await fetch(`${SB}/functions/v1/r/${route}`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify(corps) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { ok: r.ok, status: r.status, j, t: t.slice(0, 200) }; };
  const lire = async (id) => (await q(`select id, slug, statut, erreur, version, spec, brouillon, verif, workspace_id ws from saas_apps where id = ${lit(id)}`))[0];
  const [a0] = await q(`select a.id from saas_apps a join members m on m.workspace_id = a.workspace_id where m.user_id = ${lit(uid)} and coalesce(a.spec->>'type','saas') <> 'site' and a.statut = 'pret' ${process.env.DOMAINE ? `and a.slug = ${lit(process.env.DOMAINE)}` : ""} order by a.at desc limit 1`);
  if (!a0) throw new Error("Aucun SaaS du robot");
  let a = await lire(a0.id); const ws = a.ws; const bilan = [];
  // La page du membre reste ouverte : c'est son navigateur qui teste une modification avant de la publier
  const { page: pm } = await ouvrir(ws, {});
  const ouvrirAtelier = async () => { await pm.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await pm.waitForTimeout(4000); };
  const note = (ok, t) => { bilan.push(`${ok ? "✓" : "✗"} ${t}`); console.log(`${ok ? "✓" : "✗"} ${t}`); };
  const attendreFin = async (id, max = 300) => { for (let i = 0; i < max / 3; i++) { await new Promise((r) => setTimeout(r, 3000)); const x = await lire(id); if (x.statut !== "en_cours") return x; } return lire(id); };
  const photo = async (nom) => { const c2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" }); const p2 = await c2.newPage(); await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(6000); await p2.screenshot({ path: `${DOSSIER}/${nom}.png` }).catch(() => null); await c2.close(); };
  console.log("SaaS testé :", a.slug, "v" + a.version);
  await photo("atelier-0-avant");
  // 1) Texte au double-clic : le premier sous-titre d'écran trouvé dans le code
  const e1 = (a.spec.ecrans ?? []).find((e) => !e.public && /sous="(?!Texte du robot)[^"]{8,}"/.test(e.code ?? ""));
  if (e1) {
    const avant = /sous="((?!Texte du robot)[^"]{8,})"/.exec(e1.code)[1], apres = `Texte du robot ${new Date().toISOString().slice(11, 19)}`;
    const t0 = Date.now(); const r = await appel("saas-app-reglages", { workspace_id: ws, app_id: a.id, quoi: "texte", avant, apres, ecran: e1.id });
    a = await lire(a.id); const code = (a.spec.ecrans ?? []).find((e) => e.id === e1.id)?.code ?? "";
    note(r.ok && code.includes(apres) && !code.includes(`sous="${avant}"`), `Texte au double-clic sur « ${e1.titre} » (${Math.round((Date.now() - t0) / 100) / 10} s) ${r.ok ? "" : r.t}`);
  } else note(false, "Aucun sous-titre d'écran à modifier");
  // 2) Demande en une phrase sur un écran
  const e2 = (a.spec.ecrans ?? []).find((e) => !e.public);
  { const v0 = a.version, t0 = Date.now();
    const r = await appel("saas-app-modifier", { workspace_id: ws, app_id: a.id, ecran: e2.id, demande: "Ajoute en haut de cet écran un petit bandeau qui affiche le nombre total d'éléments de la liste principale", images: [], element: null });
    let x = await attendreFin(a.id); console.log(`   modification prête en ${Math.round((Date.now() - t0) / 100) / 10} s`);
    if (x.brouillon?._modif) { await appel("saas-app-reglages", { workspace_id: ws, app_id: a.id, quoi: "brouillon-valider" }); x = await lire(a.id); }
    await ouvrirAtelier();
    // le robot de vérification de l'atelier conclut ensuite (annule si l'écran casse)
    let fin = null; for (let i = 0; i < 100 && !fin; i++) { await new Promise((r) => setTimeout(r, 6000)); const y = await lire(a.id); if (y.verif?.dernier_atelier?.at && new Date(y.verif.dernier_atelier.at).getTime() > t0) fin = y; }
    a = await lire(a.id);
    note(r.ok && x.version > v0 && fin && !fin.verif.dernier_atelier.annule, `Demande sur l'écran « ${e2.titre} » : v${v0} → v${a.version}, testée par le robot ${fin ? (fin.verif.dernier_atelier.annule ? "et ANNULÉE (l'écran cassait)" : "et gardée") : "— pas de conclusion"} (${Math.round((Date.now() - t0) / 1000)} s) ${r.ok ? "" : r.t}`);
  }
  // 3) Demande sur la page de présentation générée
  if ((a.spec.site?.page?.sections ?? []).length) {
    const v0 = a.version, t0 = Date.now(); const h0 = JSON.stringify(a.spec.site.page);
    const r = await appel("saas-app-modifier", { workspace_id: ws, app_id: a.id, ecran: "_site", demande: "Sur la page de présentation, remplace le grand titre du haut par « Vos passages, prouvés en un clic »", images: [], element: null });
    let x = await attendreFin(a.id);
    if (x.brouillon?._modif) { await appel("saas-app-reglages", { workspace_id: ws, app_id: a.id, quoi: "brouillon-valider" }); x = await lire(a.id); }
    await ouvrirAtelier();
    for (let i = 0; i < 60; i++) { a = await lire(a.id); if (!a.brouillon && JSON.stringify(a.spec.site?.page ?? {}) !== h0) break; await new Promise((r) => setTimeout(r, 6000)); }
    a = await lire(a.id); const h1 = JSON.stringify(a.spec.site?.page ?? {});
    note(r.ok && h1 !== h0 && h1.includes("prouvés en un clic"), `Demande sur la page de présentation : ${h1.includes("prouvés en un clic") ? "titre remplacé" : "titre NON remplacé"} (${Math.round((Date.now() - t0) / 1000)} s) ${r.ok ? "" : r.t}`);
    await photo("atelier-1-page-modifiee");
  } else note(false, "Pas de page de présentation générée sur ce SaaS");
  // 4) Nouveau design puis retour, sur le plus ancien SaaS du robot resté à l'ancien gabarit
  const [vieux] = await q(`select a.id from saas_apps a join members m on m.workspace_id = a.workspace_id where m.user_id = ${lit(uid)} and coalesce(a.spec->>'type','saas') <> 'site' and a.statut = 'pret' and a.spec->>'gabarit_app' is null and coalesce((a.spec->>'mobile')::boolean,false) = false order by a.at desc limit 1`);
  if (vieux) {
    let v = await lire(vieux.id); const slugAvant = a.slug; a = v;
    await photo("atelier-2-ancien-design");
    const r = await appel("saas-app-reglages", { workspace_id: v.ws, app_id: v.id, quoi: "design-nouveau" });
    let page = false; for (let i = 0; i < 50 && !page; i++) { await new Promise((r) => setTimeout(r, 5000)); v = await lire(v.id); page = (v.spec.site?.page?.sections ?? []).length > 0; }
    note(r.ok && v.spec.gabarit_app === "taste" && page, `Nouveau design sur ${v.slug} : gabarit ${v.spec.gabarit_app ?? "—"}, police de titre ${v.spec.design?.polices?.titres}, page générée ${page ? "oui" : "non"} ${r.ok ? "" : r.t}`);
    await photo("atelier-3-nouveau-design");
    const r2 = await appel("saas-app-reglages", { workspace_id: v.ws, app_id: v.id, quoi: "design-revenir" });
    v = await lire(v.id);
    note(r2.ok && !v.spec.gabarit_app && !(v.spec.site?.page?.sections ?? []).length, `Retour au design précédent sur ${v.slug} : gabarit ${v.spec.gabarit_app ?? "ancien"}, page générée ${(v.spec.site?.page?.sections ?? []).length ? "encore là" : "retirée"} ${r2.ok ? "" : r2.t}`);
    await photo("atelier-4-retour");
    void slugAvant;
  } else note(false, "Aucun SaaS à l'ancien gabarit pour tester le nouveau design");
  fs.writeFileSync(`${DOSSIER}/atelier-bilan.txt`, bilan.join("\n"));
  console.log("BILAN ATELIER\n" + bilan.join("\n"));
} else if (CONSTRUIRE === "voir-site") {
  // Photo d'un site publié (IDEE = son adresse courte), ordinateur et téléphone, sans rien modifier
  const slug = String(process.env.IDEE || "").replace(/[^a-z0-9-]/g, "");
  for (const [n, vw] of [["voir-site", { width: 1440, height: 900 }], ["voir-site-mobile", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vw, locale: "fr-FR" }); const p = await ctx.newPage();
    await p.goto(`https://www.bingoo.fr/#/app/${slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(6000);
    await p.screenshot({ path: `${DOSSIER}/${n}.png`, fullPage: true }); await ctx.close();
  }
  console.log("voir-site :", slug);
} else if (CONSTRUIRE === "atelier-style") {
  // Plan partie 6 : le panneau « Aa Style et coordonnées » de l'atelier, ouvert sur le dernier site construit par le robot
  const [a0] = await q(`select a.id, a.slug, a.workspace_id ws from saas_apps a join members m on m.workspace_id = a.workspace_id
    where m.user_id = ${lit(uid)} and a.spec->>'type' = 'site' and a.statut = 'pret' order by a.maj desc limit 1`);
  if (!a0) throw new Error("Aucun site du robot");
  const { ctx, page } = await ouvrir(a0.ws);
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${DOSSIER}/atelier-avant.png` });
  await page.getByRole("button", { name: /Aa Style et coordonnées/ }).first().click().catch(() => console.log("✗ bouton Style introuvable"));
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${DOSSIER}/atelier-style.png` });
  console.log("atelier-style :", a0.slug, (await page.getByText("Coordonnées").count()) ? "✓ coordonnées visibles" : "✗ coordonnées absentes", (await page.getByText(/Ta prochaine demande/).count()) ? "✓ prix de la demande affiché" : "✗ prix absent");
  await ctx.close();
} else if (CONSTRUIRE === "atelier") {
  // Robot de l'atelier, de bout en bout sur le dernier site construit par le robot :
  // DOMAINE=casse : une modification qui casse l'écran « Demandes » est mise en ligne par le vrai bouton (endpoint) ;
  //   le robot doit la tester, voir l'écran cassé, remettre la version d'avant et rendre la modification.
  // DOMAINE=texte : une modification sans danger (un titre d'écran) doit être testée et rester en ligne.
  const CAS = ["texte", "reprendre"].includes(process.env.DOMAINE) ? process.env.DOMAINE : "casse";
  const [a0] = await q(`select a.id, a.slug, a.workspace_id ws, a.version, a.spec from saas_apps a join members m on m.workspace_id = a.workspace_id
    where m.user_id = ${lit(uid)} and a.spec->>'type' = 'site' and a.statut = 'pret' order by a.maj desc limit 1`);
  if (!a0) throw new Error("Aucun site du robot à modifier");
  const spec = a0.spec, cible = (spec.ecrans ?? []).find((e) => e.id === "demandes") ?? spec.ecrans[1];
  const avant = { version: a0.version, code: cible.code, titre: cible.titre };
  const br = structuredClone(spec);
  const e2 = br.ecrans.find((e) => e.id === cible.id);
  if (CAS === "casse") e2.code = "export default function Ecran() { const lignes = null; return lignes.map((x) => x); }";
  else e2.titre = (cible.titre === "Mes demandes" ? "Demandes" : "Mes demandes");
  br._modif = { demande: CAS === "casse" ? "Test du robot : écran cassé exprès" : "Renommer l'écran", titre: CAS === "casse" ? `écran « ${cible.titre} » modifié (cassé exprès pour le test)` : `écran renommé « ${e2.titre} »`, faits: ["test"], rates: [], at: new Date().toISOString() };
  // reprendre : un test déjà en attente (membre qui revient dans l'atelier) ; seul le robot de la page doit le conclure
  if (CAS !== "reprendre") await q(`update saas_apps set brouillon = ${lit(JSON.stringify(br))}::jsonb where id = ${lit(a0.id)}`);
  const rep = CAS === "reprendre" ? { status: "—", text: async () => "test en attente repris" } : await fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: a0.ws, app_id: a0.id, quoi: "brouillon-valider" }) });
  console.log(`Cas ${CAS} sur ${a0.slug} (v${a0.version}) : mise en ligne →`, rep.status, (await rep.text()).slice(0, 120));
  const { ctx, page } = await ouvrir(a0.ws);
  await page.goto(`${SITE}/?c=${Date.now()}#/explorer/atelier`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  // Toutes les 3 s : la version EN LIGNE ne doit jamais contenir le code cassé (les clients du membre ne voient rien)
  const t0 = Date.now(), debutIso = new Date(t0 - 2000).toISOString(); let fin = null, n = 0, vuCasse = 0, photo = 0;
  while (Date.now() - t0 < 14 * 60e3) {
    await page.waitForTimeout(3000);
    const [v] = await q(`select version, brouillon->'_test' t, verif->'dernier_atelier' d, position('lignes.map' in spec::text) > 0 casse_en_ligne, (select jsonb_agg(x->>'t') from jsonb_array_elements(verif->'journal') x) j, spec from saas_apps where id = ${lit(a0.id)}`);
    if (v.casse_en_ligne) vuCasse++;
    if (Date.now() - photo > 15000) { photo = Date.now(); await page.screenshot({ path: `${DOSSIER}/atelier-${CAS}-${String(++n).padStart(2, "0")}.png` }).catch(() => null); }
    if (!v.t && v.d && String(v.d.at ?? "") >= debutIso) { fin = v; break; }
  }
  if (!fin) { console.log("✗ Le robot n'a pas conclu en 14 min"); process.exitCode = 1; }
  else {
    const e3 = fin.spec.ecrans.find((e) => e.id === cible.id);
    const s3 = Math.round((Date.now() - t0) / 1000);
    console.log(`Conclusion en ~${s3} s : annulée=${fin.d.annule} · avant publication=${fin.d.avant_publication} · version ${avant.version} → ${fin.version} · code cassé vu en ligne ${vuCasse} fois · titre=${e3.titre}`);
    console.log("Journal :\n" + (fin.j ?? []).slice(-2).join("\n"));
    const attendu = CAS !== "texte" ? fin.d.annule === true && fin.d.avant_publication === true && fin.version === avant.version && vuCasse === 0 && e3.code === avant.code
      : fin.d.annule === false && fin.d.avant_publication === true && fin.version === avant.version + 1 && e3.titre !== avant.titre;
    console.log(attendu ? "✓ ROBOT DE L'ATELIER : comportement attendu" : "✗ ROBOT DE L'ATELIER : comportement inattendu");
    if (!attendu) process.exitCode = 1;
    await page.reload({ waitUntil: "networkidle" }).catch(() => null); await page.waitForTimeout(6000);
    await page.screenshot({ path: `${DOSSIER}/atelier-${CAS}-fin.png`, fullPage: true }).catch(() => null);
  }
  await ctx.close();
} else if (CONSTRUIRE === "saas-modeles" || CONSTRUIRE === "dossier") { /* tests faits plus haut */ } else if (["images-app", "rubans", "parcours-site", "accueil-frappe", "accueil-idee", "accueil-section", "page-longue", "page-tel", "film-site", "page-membre", "retouche-image", "retouche-plus", "code-promo", "maquettes", "objets-3d", "vitrine3d", "video-accueil", "modeles-video"].includes(CONSTRUIRE) || CONSTRUIRE === "page-modeles" || CONSTRUIRE === "recap-mail" || CONSTRUIRE === "arret" || CONSTRUIRE === "mon-site" || CONSTRUIRE === "accueil-complet" || CONSTRUIRE === "realisations" || CONSTRUIRE === "audit-tour" || CONSTRUIRE === "accueil-visuels" || CONSTRUIRE === "film-cartes" || CONSTRUIRE === "film-presentation" || CONSTRUIRE === "modele-site" || CONSTRUIRE === "verif-offres" || CONSTRUIRE === "abonnement" || CONSTRUIRE === "gratuit" || CONSTRUIRE === "premier-client" || CONSTRUIRE === "audit" || CONSTRUIRE === "motion" || CONSTRUIRE === "video-produit" || CONSTRUIRE === "film" || CONSTRUIRE === "selection" || CONSTRUIRE === "plan" || CONSTRUIRE === "quatre" || CONSTRUIRE === "photos" || CONSTRUIRE === "diag-site" || CONSTRUIRE === "vitrine" || CONSTRUIRE === "connecteurs" || CONSTRUIRE === "pages" || CONSTRUIRE === "videos-varies" || CONSTRUIRE === "lien-public" || CONSTRUIRE === "stores" || CONSTRUIRE === "style-outil" || CONSTRUIRE === "brouillon" || CONSTRUIRE === "connexions" || CONSTRUIRE === "rdv-photos" || CONSTRUIRE === "acompte" || CONSTRUIRE === "marche" || CONSTRUIRE === "marche-paye" || CONSTRUIRE === "marche-locataire" || CONSTRUIRE === "flux" || CONSTRUIRE === "semis" || CONSTRUIRE === "plan-apercu" || CONSTRUIRE === "motion-style" || CONSTRUIRE === "modeles-video" || CONSTRUIRE === "video-images" || CONSTRUIRE === "video-clip" || CONSTRUIRE === "automatisations" || CONSTRUIRE === "gratuit-ia" || CONSTRUIRE === "visiteur-apercu" || CONSTRUIRE === "galerie" || CONSTRUIRE === "vitrine-accueil" || CONSTRUIRE === "edition-directe" || CONSTRUIRE === "modif-rendue" || CONSTRUIRE === "support" || CONSTRUIRE === "support-ecran" || CONSTRUIRE === "blog" || CONSTRUIRE === "pages") {
  console.log("Compte gratuit photographié");
} else if (!CONSTRUIRE) {
  const { ctx, page } = await ouvrir(ws);
  for (const [nom, chemin] of [["mon-saas", "#/explorer/mon-saas"], ["atelier", "#/explorer/atelier"], ["modeles", "#/explorer/modeles"], ["connecteur", "#/explorer/connecteur"], ["abonnement", "#/abonnement"]]) await photo(page, nom, chemin);
  // L'app sur téléphone : le QR code direct, puis la coque Expo publiée (vrai Snack) et son QR code
  await photo(page, "app-telephone", "#/explorer/reglages-saas?onglet=mobile");
  if (await page.getByText("Préparer l'aperçu Expo Go").count()) {
    await page.getByText("Préparer l'aperçu Expo Go").click();
    await page.waitForFunction(() => /Ouvrir dans Expo Go|ne répond pas|Expo :/.test(document.body.innerText), null, { timeout: 60000 }).catch(() => null);
    await page.waitForTimeout(1500); await page.screenshot({ path: `${DOSSIER}/app-expo.png`, fullPage: true }); console.log("✓ app-expo");
  }
  // L'admin : droits donnés le temps de la photo, puis retirés
  await q(`insert into admins (user_id) values (${lit(uid)}) on conflict do nothing`);
  try { await photo(page, "admin", "#/admin", 8000); } finally { await q(`delete from admins where user_id = ${lit(uid)}`); }
  await ctx.close();
} else {
  // 4) Une vraie construction, dans un espace neuf (un SaaS par abonnement), photographiée jusqu'à la fin de la vérification
  // CONSTRUIRE=site : un site web né d'une idée (étape 2), formule Site
  // Trois modèles de site : DOMAINE=portfolio ou lancement (sinon la vitrine)
  const SITES = {
    // Briefs de la comparaison avec Lovable (scripts/design/briefs-lovable.md), mot pour mot
    hotel: { texte: "Le site de mon hôtel. Hôtel des Quais, hôtel 4 étoiles de 32 chambres à Bordeaux, 12 quai des Chartrons, 33000 Bordeaux, face à la Garonne. Chambres classiques à partir de 145 € la nuit, chambres avec vue sur le fleuve à partir de 195 €, petit-déjeuner à 18 €. Réception ouverte 24 h sur 24. Réservation par formulaire ou au 05 56 00 00 00.", apercu: { type: "site", nom: "Hôtel des Quais", pitch: "Hôtel 4 étoiles face à la Garonne, aux Chartrons.", cible: "Voyageurs et couples en séjour à Bordeaux", metier: "Hôtel 4 étoiles", cta: "Réserver une chambre", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    "plan-site": { reponses: [{ q: "Sections à mettre sur la page", r: "Services et prix, Photos, Horaires et accès" }, { q: "Sections à NE PAS mettre sur la page", r: "Questions fréquentes, À propos" }, { q: "Ce qu'il ne faut jamais écrire sur le site", r: "ne parle pas de mariages ni de chignons" }], texte: "Le site de mon salon de barbier. Barbe & Lame, barbier à Bordeaux, 9 rue Sainte-Catherine, 33000 Bordeaux. Coupe homme 25 €, taille de barbe 18 €, rasage à l'ancienne 30 €. Ouvert du mardi au samedi de 10 h à 19 h. 05 56 11 22 33.", apercu: { type: "site", nom: "Barbe & Lame", pitch: "Barbier à Bordeaux, coupe et rasage à l'ancienne.", cible: "Hommes du centre de Bordeaux", metier: "Barbier", cta: "Demander un devis", demande: "devis", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    coiffure: { texte: "Le site de mon salon de coiffure. Atelier Mèche, salon de coiffure mixte à Nantes, 5 rue Crébillon, 44000 Nantes. Coupe femme 42 €, coupe homme 26 €, couleur à partir de 58 €, balayage à partir de 85 €. Ouvert du mardi au samedi de 9 h 30 à 19 h. Rendez-vous par formulaire ou au 02 40 00 00 00.", apercu: { type: "site", nom: "Atelier Mèche", pitch: "Salon de coiffure mixte au cœur de Nantes.", cible: "Femmes et hommes du centre de Nantes", metier: "Salon de coiffure", cta: "Prendre rendez-vous", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    // Régularité du design : sept autres métiers, briefs courts comme en écrit un membre
    boulangerie: { reponses: [{ q: "Ce qui te rend différent", r: "Le levain a plus de 15 ans, on le nourrit chaque soir. Farines bio d'un moulin du Pas-de-Calais. Tout est façonné à la main dans le fournil derrière la boutique, qu'on voit depuis le comptoir." }, { q: "Comment ça se passe pour un client", r: "On passe au comptoir, ou on appelle la veille pour réserver ses pains et les gâteaux du week-end. Les grosses commandes (fêtes, entreprises) se font 48 h à l'avance." }], texte: "Le site de ma boulangerie. Maison Farine, boulangerie artisanale à Lille, 14 rue de Gand, 59000 Lille. Pain au levain, viennoiseries pur beurre, pâtisseries du week-end. Ouvert du mardi au dimanche de 7 h à 19 h 30. Commandes au 03 20 00 00 00.", apercu: { type: "site", nom: "Maison Farine", pitch: "Boulangerie artisanale au levain, dans le Vieux-Lille.", cible: "Habitants du quartier", metier: "Boulangerie artisanale", cta: "Commander", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    plombier: { texte: "Le site de mon entreprise de plomberie. Durand Plomberie, plombier chauffagiste à Toulouse et alentours. Dépannage, salle de bains, chaudière. Devis gratuit sous 48 h. Du lundi au samedi, 8 h à 19 h. 05 61 00 00 00.", apercu: { type: "site", nom: "Durand Plomberie", pitch: "Plombier chauffagiste à Toulouse, devis gratuit sous 48 h.", cible: "Particuliers de Toulouse et alentours", metier: "Plombier chauffagiste", cta: "Demander un devis", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    avocat: { texte: "Le site de mon cabinet d'avocat. Cabinet Morel, avocate en droit du travail à Paris, 22 rue de Châteaudun, 75009 Paris. Licenciement, rupture conventionnelle, prud'hommes, côté salariés. Premier rendez-vous de 45 minutes à 90 €. 01 42 00 00 00.", apercu: { type: "site", nom: "Cabinet Morel", pitch: "Avocate en droit du travail, aux côtés des salariés.", cible: "Salariés en conflit avec leur employeur", metier: "Avocate en droit du travail", cta: "Prendre rendez-vous", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    garage: { texte: "Le site de mon garage. Garage du Port, entretien et réparation toutes marques à Marseille, 8 boulevard de Paris, 13003 Marseille. Révision à partir de 129 €, freins, pneus, climatisation, contrôle technique préparé. Du lundi au vendredi, 8 h à 18 h. 04 91 00 00 00.", apercu: { type: "site", nom: "Garage du Port", pitch: "Entretien et réparation toutes marques à Marseille.", cible: "Automobilistes de Marseille", metier: "Garage automobile", cta: "Prendre rendez-vous", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    fleuriste: { texte: "Le site de ma boutique de fleurs. Pétale, fleuriste à Rennes, 3 rue Saint-Malo, 35000 Rennes. Bouquets de saison à partir de 25 €, mariages, deuil, abonnement fleurs à 35 € par mois. Du mardi au samedi, 9 h 30 à 19 h. 02 99 00 00 00.", apercu: { type: "site", nom: "Pétale", pitch: "Fleuriste de saison à Rennes.", cible: "Habitants de Rennes", metier: "Fleuriste", cta: "Commander un bouquet", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    yoga: { reponses: [{ q: "Ce qui te rend différent", r: "Des petits groupes de 8 personnes au plus, pour corriger chaque posture. Le studio est sous les toits d'une maison à colombages, avec du parquet ancien et beaucoup de lumière." }, { q: "Comment ça se passe pour un client", r: "On réserve son cours par le formulaire ou par téléphone, on arrive 10 minutes avant, les tapis et les briques sont fournis. Le premier cours sert aussi à faire le point sur ce que la personne recherche." }], texte: "Le site de mon studio de yoga. Studio Souffle, yoga et pilates à Strasbourg, 11 rue des Juifs, 67000 Strasbourg. Cours à l'unité 18 €, carte de 10 cours 150 €, premier cours offert. Cours du lundi au samedi, matin et soir. 03 88 00 00 00.", apercu: { type: "site", nom: "Studio Souffle", pitch: "Yoga et pilates au centre de Strasbourg.", cible: "Adultes de Strasbourg, débutants compris", metier: "Studio de yoga", cta: "Réserver un cours", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    architecte: { texte: "Le site de mon agence d'architecture d'intérieur. Atelier Nord, architecte d'intérieur à Annecy. Rénovation d'appartements et de chalets, de la conception au suivi de chantier. Première visite offerte. 04 50 00 00 00.", apercu: { type: "site", nom: "Atelier Nord", pitch: "Architecte d'intérieur à Annecy, de la conception au chantier.", cible: "Propriétaires en Haute-Savoie", metier: "Architecte d'intérieur", cta: "Demander une visite", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    "lovable-restaurant": { texte: "Crée le site de mon restaurant. Le Comptoir de Lina, bistrot de quartier à Lyon (Croix-Rousse), 7 rue d'Austerlitz, 69004 Lyon. Cuisine de saison faite maison, carte courte qui change chaque semaine. Formule midi entrée + plat ou plat + dessert à 19 €, menu du soir à 34 €. Ouvert du mardi au samedi, 12 h – 14 h et 19 h 30 – 22 h. Réservation par téléphone au 04 78 00 00 00 ou par formulaire. Le site est en français.", apercu: { type: "site", nom: "Le Comptoir de Lina", pitch: "Bistrot de quartier à la Croix-Rousse, cuisine de saison faite maison.", cible: "Habitants et gourmands de Lyon", metier: "Bistrot de quartier", cta: "Réserver une table", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    "lovable-lancement": { texte: "Crée la page de lancement de mon application mobile. Mealo : on prend en photo le contenu de son frigo et l'appli propose 3 recettes de la semaine avec ce qu'on a déjà, plus la liste de courses du reste. Pour les familles pressées qui veulent moins gaspiller. L'appli sort en février sur iPhone et Android ; en attendant, on veut récolter des inscriptions à la liste d'attente (prénom + e-mail). Gratuite, avec une version Plus à 3,99 €/mois. Le site est en français.", apercu: { type: "site", modele: "lancement", nom: "Mealo", pitch: "Une photo du frigo, trois recettes de la semaine et la liste de courses du reste.", cible: "Familles pressées", metier: "Appli de recettes", cta: "Rejoindre la liste", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    // Compositions signatures du premier écran (26/11)
    vigneron: { texte: "Le site de mon domaine viticole. Domaine des Trois Collines, vigneron dans le Luberon, à Ménerbes. Vins rouges, blancs et rosés en agriculture biologique. Dégustations au domaine sur réservation, du lundi au samedi de 10 h à 18 h. 04 90 00 00 00.", apercu: { type: "site", nom: "Domaine des Trois Collines", pitch: "Vins bio du Luberon, dégustations au domaine.", cible: "Amateurs de vin et visiteurs du Luberon", metier: "Vigneron", cta: "Réserver une dégustation", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    immobilier: { texte: "Le site de mon agence immobilière. Maison Rive, agence immobilière de prestige à Biarritz. Vente de villas et d'appartements avec vue sur l'océan, estimation offerte. Visites sur rendez-vous. 05 59 00 00 00.", apercu: { type: "site", nom: "Maison Rive", pitch: "Villas et appartements face à l'océan, à Biarritz.", cible: "Acheteurs et vendeurs du Pays basque", metier: "Agence immobilière", cta: "Prendre rendez-vous", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    studio: { texte: "Le site de mon studio de design graphique. Studio Brume, identités visuelles, typographies et campagnes pour les marques, à Lyon. Premier rendez-vous offert. hello@studiobrume.fr", apercu: { type: "site", nom: "Studio Brume", pitch: "Identités visuelles et campagnes pour les marques, à Lyon.", cible: "Marques et entreprises", metier: "Studio de design graphique", cta: "Parler d'un projet", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    voyage: { texte: "Le site de mon agence de voyages. Cap Lointain, voyages sur mesure en Islande et en Norvège, au départ de Lille : aurores boréales, fjords et glaciers. Devis sur demande. 03 20 00 00 00.", apercu: { type: "site", nom: "Cap Lointain", pitch: "Voyages sur mesure en Islande et en Norvège.", cible: "Voyageurs du Nord de la France", metier: "Agence de voyages", cta: "Demander un devis", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    sommeil: { texte: "Crée la page de présentation de mon application. Nocta : une appli qui suit ton sommeil, ton rythme cardiaque au repos, tes pas et ton humeur, et te donne chaque matin un conseil simple pour la journée. Gratuite, version Plus à 4,99 € par mois. Sortie sur iPhone et Android.", apercu: { type: "site", modele: "lancement", nom: "Nocta", pitch: "Ton sommeil, ton cœur, tes pas et ton humeur, au même endroit.", cible: "Adultes qui veulent mieux dormir", metier: "Application de suivi du sommeil", cta: "Télécharger", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    "lovable-saas": { texte: "Crée la page de présentation de mon logiciel. Planilo : logiciel de réservation en ligne pour les salons de coiffure et instituts de beauté indépendants. Les clientes réservent 24 h/24 depuis un lien ou Instagram, reçoivent un rappel par SMS la veille, et le salon voit son agenda, ses prestations et son chiffre du jour au même endroit. Essai gratuit 14 jours sans carte bancaire, puis 29 € par mois et par salon. Le site est en français.", apercu: { type: "site", modele: "lancement", nom: "Planilo", pitch: "La réservation en ligne des salons de coiffure et instituts indépendants.", cible: "Salons de coiffure et instituts de beauté indépendants", metier: "Logiciel de réservation", cta: "Essayer 14 jours", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Demandes" }] } },
    portfolio: { texte: "Le portfolio de mon activité de photographe de mariage à Bordeaux", apercu: { type: "site", modele: "portfolio", nom: "Atelier Lumen", pitch: "Photographe de mariage et de famille à Bordeaux.", cible: "Futurs mariés et familles", metier: "Photographe de mariage", accroche: "Vos souvenirs en lumière naturelle", cta: "Parler de mon projet", ecrans: [{ titre: "Accueil", role: "L'accroche" }, { titre: "Réalisations", role: "Les photos" }, { titre: "Contact", role: "Le formulaire" }, { titre: "Espace gérant", role: "Projets et demandes" }], services: [], plus_tard: [], limites: [] } },
    lancement: { texte: "Une page pour annoncer mon appli de repas de la semaine et recueillir les e-mails avant le lancement", apercu: { type: "site", modele: "lancement", nom: "Mealo", pitch: "Une appli qui prépare vos menus et votre liste de courses.", cible: "Familles pressées", metier: "Appli de repas", accroche: "Vos repas de la semaine en 2 minutes", cta: "Être prévenu", ecrans: [{ titre: "Accueil", role: "L'inscription" }, { titre: "Comment ça marche", role: "Les étapes" }, { titre: "Espace gérant", role: "Les inscrits" }], services: [], plus_tard: [], limites: [] } },
  };
  const SITE_IDEE = SITES[process.env.DOMAINE] ?? { texte: "Le site de mon activité de coiffeuse à domicile à Lyon", apercu: { type: "site", nom: "Coupe Chez Vous", pitch: "Coiffeuse à domicile à Lyon : coupes, couleurs et brushings chez vous, sur rendez-vous.", cible: "Familles et particuliers lyonnais", metier: "Coiffeuse à domicile", accroche: "Votre coiffeuse vient chez vous", cta: "Prendre rendez-vous", ecrans: [{ titre: "Accueil", role: "L'accroche et le bouton de rendez-vous" }, { titre: "Services et tarifs", role: "Les prestations et leurs prix" }, { titre: "Contact", role: "Le formulaire de demande" }, { titre: "Espace gérant", role: "Les demandes reçues" }], services: [], plus_tard: [], limites: [] } };
  // Compte gratuit, premier outil offert : l'aperçu est posé tel quel et la construction démarre dans l'atelier (côté serveur :
  // c'est la route qui décide si le projet est offert, jamais la page)
  const OUTIL_OFFERT = { texte: "Un minuteur pomodoro avec le compte de mes séances du jour", apercu: { type: "outil", genre: "outil", nom: "Tomato", pitch: "Tu lances des séances de travail de 25 minutes, suivies de pauses, et tu vois combien tu en as fait aujourd'hui.", cible: "Étudiants et indépendants qui veulent rester concentrés", famille: "outil", ecrans: [{ titre: "Le minuteur", role: "Un grand compte à rebours de 25 minutes, à lancer, mettre en pause ou remettre à zéro." }, { titre: "Les pauses", role: "Après chaque séance, une pause de 5 minutes ; une longue pause toutes les 4 séances." }, { titre: "Séances du jour", role: "Le nombre de séances terminées aujourd'hui, gardé sur l'appareil." }], ambiance: { esprit: "rouge tomate chaleureux sur fond crème, gros chiffres ronds", fond: "#FFF6EC", accent: "#D8432B" }, principal: { titre: "Le minuteur", blocs: [] }, plus_tard: [], limites: [] } };
  const cible = CONSTRUIRE === "outil-gratuit" ? { idee: true, domaine: "idee.bingoo.fr", nom: OUTIL_OFFERT.apercu.nom, categorie: "", ideeTexte: OUTIL_OFFERT.texte, type: "outil", reponses: [], apercu: OUTIL_OFFERT.apercu } : CONSTRUIRE === "site" ? { idee: true, domaine: "idee.bingoo.fr", nom: SITE_IDEE.apercu.nom, categorie: "", ideeTexte: SITE_IDEE.texte, type: "site", reponses: SITE_IDEE.reponses ?? [], apercu: SITE_IDEE.apercu }
    : CONSTRUIRE === "ia"
    ? { domaine: process.env.DOMAINE || "circle.so", nom: (await q(`select coalesce(nom, split_part(domaine, '.', 1)) nom from saas where domaine = ${lit(process.env.DOMAINE || "circle.so")}`))[0]?.nom ?? "Circle", categorie: (await q(`select coalesce(categorie, '') c from saas where domaine = ${lit(process.env.DOMAINE || "circle.so")}`))[0]?.c || "Communauté" }
    : { domaine: "planity.com", nom: "Planity", categorie: "Commerce et restauration", modele: "reservation", couleur: "#1F3D33", allure: "nature" };
  const ws2 = await creerEspace(`Robot construction ${new Date().toISOString().slice(0, 16)}`);
  await q(`update workspaces set plan = ${lit(CONSTRUIRE === "outil-gratuit" ? "essai" : CONSTRUIRE === "site" || CONSTRUIRE === "outil" ? "site" : "lancer_pro")}, plan_status = ${lit(CONSTRUIRE === "outil-gratuit" ? "trialing" : "active")}, onboarded = true where id = ${lit(ws2)}`);
  const nomVoulu = CONSTRUIRE === "ia" ? ({ "calendly.com": "Rendezo", "invoiceninja.com": "Facturo", "canny.io": "Avisio" }[process.env.DOMAINE ?? ""] ?? "Cerclo") : CONSTRUIRE === "site" ? SITE_IDEE.apercu.nom : "Sublima";
  const TEXTE_IDEE = process.env.TEXTE_IDEE || (process.env.DOMAINE && !/\.[a-z]{2,}$/.test(process.env.DOMAINE) ? process.env.DOMAINE : "") || "j'ai une conciergerie où je veux gérer l'entretien dans des bureaux avec mes équipes";
  let { ctx, page } = CONSTRUIRE === "idee" || CONSTRUIRE === "outil" ? await ouvrir(ws2, { "bingoo-idee": { texte: TEXTE_IDEE, type: CONSTRUIRE === "outil" ? "outil" : "saas", at: Date.now() } }) : CONSTRUIRE === "copie" ? await ouvrir(ws2, { "bingoo-copie": { url: process.env.DOMAINE || "cal.com", at: Date.now() } }) : await ouvrir(ws2, {
    [`bingoo-reponses-${cible.domaine}`]: { nom: nomVoulu, clients: CONSTRUIRE === "ia" ? (process.env.DOMAINE ? "Indépendants et petites équipes" : "Créateurs de communautés") : "Instituts de beauté", mieux: "", angle: `Nom souhaité, à utiliser tel quel : ${nomVoulu}` },
    "bingoo-chantier": { ...cible, ws: ws2, metier: CONSTRUIRE === "ia" ? "Créateurs de communautés" : "Institut de beauté" },
  });
  const t0 = Date.now();
  if (CONSTRUIRE === "idee" || CONSTRUIRE === "outil") {
    // Le vrai parcours d'un membre : il écrit son idée sur l'accueil (SaaS), voit l'aperçu, clique « Construire … »
    await page.goto(`${SITE}/?c=${t0}#/explorer/idee`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    const bouton = page.getByRole("button", { name: /^Construire / });
    await bouton.first().waitFor({ timeout: 120000 }).catch(() => null);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${DOSSIER}/idee-apercu.png`, fullPage: true }).catch(() => null);
    console.log("Aperçu de l'idée :", (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 900));
    await bouton.first().click().catch((e) => console.log("✗ bouton Construire introuvable", e.message));
    await page.waitForTimeout(5000);
  } else if (CONSTRUIRE === "copie") {
    // Le membre a collé l'adresse d'un site : Bingoo! le lit point par point, il donne son nom et son logo, puis construit
    await page.goto(`${SITE}/?c=${t0}#/explorer/copie`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    await page.waitForTimeout(2500); await page.screenshot({ path: `${DOSSIER}/copie-lecture.png`, fullPage: true }).catch(() => null);
    await page.locator("#copie-nom").waitFor({ timeout: 90000 }).catch(() => null);
    await page.waitForTimeout(800);
    console.log("Lecture du site :", (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 1200));
    await page.locator("#copie-nom").fill(process.env.NOM_COPIE || "Agendo").catch(() => null);
    // Un logo (dessiné à la volée) envoyé comme le ferait le membre
    const png = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#0F766E"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 150px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("A", 128, 140); return c.toDataURL("image/png").split(",")[1]; });
    await page.locator('input[type="file"]').first().setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") }).catch((e) => console.log("✗ logo", e.message));
    await page.getByAltText("Ton logo").waitFor({ timeout: 30000 }).catch(() => console.log("✗ logo non affiché"));
    await page.screenshot({ path: `${DOSSIER}/copie-resultat.png`, fullPage: true }).catch(() => null);
    await page.getByRole("button", { name: /^Construire / }).first().click().catch((e) => console.log("✗ bouton Construire", e.message));
    await page.waitForTimeout(5000);
  } else await page.goto(`${SITE}/?c=${t0}#/explorer/revelation`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
  let n = 0, fin = false, figee = 0;
  while (Date.now() - t0 < 25 * 60e3 && !fin) {
    await page.waitForTimeout(20000);
    // Délais bornés : une page figée (boucle infinie) ne doit pas bloquer le robot, elle doit être signalée
    const borne = (p, ms, quoi) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error(`${quoi} : la page ne répond plus après ${ms / 1000} s`)), ms))]);
    let texte = "";
    try {
      await borne(page.screenshot({ path: `${DOSSIER}/construction-${String(++n).padStart(2, "0")}.png`, timeout: 15000 }), 20000, "Capture");
      texte = await borne(page.evaluate(() => document.body.innerText), 15000, "Lecture");
    } catch (e) { console.log("⚠ PAGE FIGÉE :", e.message, "· URL", page.url()); figee = (figee ?? 0) + 1; }
    fin = /Tout est propre|Je livre ton SaaS|tests continuent en arrière-plan|La construction a échoué/.test(texte);
    // Les trois questions avant la construction : un membre clique « Construire ma version » (le nom voulu est déjà rempli)
    if (!fin && /Construire ma version/.test(texte)) { const b = page.getByRole("button", { name: /Construire ma version/ }); if (await b.count().catch(() => 0)) { await b.first().click().catch(() => null); console.log("Clic : Construire ma version"); } }
    // Aucune app créée après 5 minutes : le parcours est bloqué avant la construction, on le dit (texte de la page) et on s'arrête
    if (!fin && Date.now() - t0 > 5 * 60e3) { const [x] = await q(`select count(*)::int n from saas_apps where workspace_id = ${lit(ws2)}`); if (!x?.n) { console.log("✗ BLOQUÉ AVANT LA CONSTRUCTION · URL", page.url(), "· page :", texte.replace(/\s+/g, " ").slice(0, 600)); break; } }
    // Ou la base le dit : vérification finie (le texte de la page varie selon le genre d'app)
    if (!fin) { const [v] = await q(`select verif->>'phase' p, statut from saas_apps where workspace_id = ${lit(ws2)}`); fin = v?.p === "fini" || v?.statut === "erreur"; if (fin && !figee) { await page.waitForTimeout(4000); await page.screenshot({ path: `${DOSSIER}/construction-fin.png`, timeout: 15000 }).catch(() => null); } }
  }
  if (figee) { console.log(`⚠ La page de construction s'est figée ${figee} fois : bug à corriger côté Bingoo!`); fs.writeFileSync(`${DOSSIER}/PAGE-FIGEE.txt`, String(figee)); page = await ctx.newPage(); }
  console.log(`Construction ${fin ? "terminée" : "toujours en cours"} après ${Math.round((Date.now() - t0) / 1000)} s`);
  { const [v] = await q(`select verif->'journal' j, verif->>'at' quand from saas_apps where workspace_id = ${lit(ws2)}`); console.log("Vérification :", JSON.stringify(v ?? null)); }
  const [a] = await q(`select slug, statut, version, verif from saas_apps where workspace_id = ${lit(ws2)}`);
  fs.writeFileSync(`${DOSSIER}/resultat.json`, JSON.stringify({ duree_s: Math.round((Date.now() - t0) / 1000), app: a ?? null }, null, 2));
  if (a?.slug) { const [g] = await q(`select spec->'gen' gen, jsonb_array_length(coalesce(spec->'site'->'page'->'sections','[]'::jsonb)) sections from saas_apps where slug = ${lit(a.slug)}`); console.log("Moteur de pages :", JSON.stringify(g)); fs.writeFileSync(`${DOSSIER}/moteur.json`, JSON.stringify(g, null, 2)); }
  console.log(JSON.stringify(a?.verif?.mesure ?? null), (a?.verif?.journal ?? []).map((j) => j.t).join("\n"));
  // Le site en ligne tel que le voit un visiteur, puis le plan « premiers clients » du commerce
  // Un SaaS construit : chaque écran tel que le voit le membre dans « Mon SaaS » (ordinateur, puis téléphone)
  if (a?.slug && CONSTRUIRE === "copie") { const [d] = await q(`select spec->'design'->'couleurs'->>'primary' prim, spec->'design'->'polices' pol, spec->'design'->>'source_style' src, spec->>'logo' logo from saas_apps where slug = ${lit(a.slug)}`); console.log("STYLE APPLIQUÉ :", JSON.stringify(d)); }
  if (["idee", "ia", "copie"].includes(CONSTRUIRE) && a?.slug) {
    const [{ titres }] = await q(`select coalesce(json_agg(e->>'titre'), '[]') titres from saas_apps, jsonb_array_elements(spec->'ecrans') e where slug = ${lit(a.slug)} and coalesce((e->>'public')::boolean, false) = false`);
    // Les écrans vus de l'intérieur, comme un client du SaaS : un compte créé par l'API de l'application, puis l'application ouverte
    const mdpC = crypto.randomBytes(15).toString("base64url");
    const accesC = await fetch(`${SB}/functions/v1/t/app/${a.slug}/signup`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `robot+${Date.now()}@bingoo.fr`, password: mdpC, nom: "Robot client" }) }).then((r) => r.json()).catch((e) => ({ erreur: String(e) }));
    console.log("Compte client du SaaS :", accesC.token ? "créé" : JSON.stringify(accesC).slice(0, 200));
    for (const [suffixe, vp] of [["", { width: 1440, height: 900 }], ["-mobile", { width: 390, height: 844 }]]) {
      const cC = await browser.newContext({ viewport: vp, locale: "fr-FR", storageState: { cookies: [], origins: [{ origin: SITE, localStorage: accesC.token ? [{ name: `bingoo-app:${a.slug}`, value: accesC.token }] : [] }] } });
      const pC = await cC.newPage();
      await pC.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
      await pC.waitForTimeout(8000);
      const cadre = pC.frameLocator("iframe").first();
      for (const [i, t] of (titres ?? []).entries()) {
        if (suffixe && i > 3) break;
        const b = cadre.getByRole("button", { name: t, exact: true });
        if (await b.count().catch(() => 0)) { await b.first().click({ timeout: 5000 }).catch(() => null); }
        await pC.waitForTimeout(2500);
        await pC.screenshot({ path: `${DOSSIER}/ecran-${String(i + 1).padStart(2, "0")}${suffixe}.png` }).catch(() => null);
      }
      await cC.close();
    }
    console.log("✓ écrans du SaaS photographiés :", (titres ?? []).join(", "));
    // La page de présentation telle que la voit un visiteur (moteur de pages), ordinateur puis téléphone
    const [gv] = await q(`select spec->'gen' gen, jsonb_array_length(coalesce(spec->'site'->'page'->'sections','[]'::jsonb)) n from saas_apps where slug = ${lit(a.slug)}`);
    console.log("Page de présentation :", JSON.stringify(gv));
    fs.writeFileSync(`${DOSSIER}/vitrine-moteur.json`, JSON.stringify(gv, null, 2));
    for (const [nom, vp] of [["vitrine", { width: 1440, height: 900 }], ["vitrine-mobile", { width: 390, height: 844 }]]) {
      const c2 = await browser.newContext({ viewport: vp, locale: "fr-FR" }); const p2 = await c2.newPage();
      await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
      await p2.waitForTimeout(6000);
      await p2.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: true }).catch(() => null);
      await c2.close(); console.log("✓", nom);
    }
  }
  if (["outil", "outil-gratuit"].includes(CONSTRUIRE) && a?.slug) {
    // L'outil ou le jeu tel que l'ouvre un visiteur : pas de compte, on arrive dessus. Puis après quelques vrais clics.
    for (const [nom, vp] of [["outil", { width: 1440, height: 900 }], ["outil-mobile", { width: 390, height: 844 }]]) {
      const c2 = await browser.newContext({ viewport: vp, locale: "fr-FR" }); const p2 = await c2.newPage();
      const erreurs = []; p2.on("pageerror", (e) => erreurs.push(String(e.message).slice(0, 200)));
      await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
      await p2.waitForTimeout(7000);
      await p2.screenshot({ path: `${DOSSIER}/${nom}.png` }).catch(() => null);
      const cadre = p2.frameLocator("iframe").first();
      const texte = await cadre.locator("body").innerText({ timeout: 8000 }).catch(() => "");
      console.log(`${nom} · texte :`, texte.replace(/\s+/g, " ").slice(0, 500));
      console.log(`${nom} · compte ou vente à l'écran :`, /S'inscrire|Créer (un|mon) compte|Essayer gratuitement|par mois|Se connecter/i.test(texte) ? "✗ OUI" : "✓ non");
      // Quelques gestes d'un visiteur : des cases ou des boutons de l'outil (jamais le badge), puis une saisie si un champ existe
      const boutons = cadre.locator("[data-bingoo-outil] button:not([disabled])"); const nb = await boutons.count().catch(() => 0);
      for (const k of [3, 10, 4, 11, 5, 17, 2].filter((x) => x < nb).slice(0, 6)) { await boutons.nth(k).click({ timeout: 3000 }).catch(() => null); await p2.waitForTimeout(700); }
      const champ = cadre.locator("[data-bingoo-outil] input[type=number], [data-bingoo-outil] input[inputmode], [data-bingoo-outil] input[type=text]").first();
      if (await champ.count().catch(() => 0)) { await champ.fill("250", { timeout: 3000 }).catch(() => null); await p2.waitForTimeout(1200); }
      await p2.waitForTimeout(1500);
      await p2.screenshot({ path: `${DOSSIER}/${nom}-apres-clics.png` }).catch(() => null);
      console.log(`${nom} · ${nb} boutons · erreurs de page :`, erreurs.length ? erreurs.join(" | ") : "aucune");
      await c2.close();
    }
    const [o] = await q(`select spec->>'type' type, spec->'outil'->>'genre' genre, length(spec->'ecrans'->0->>'code') taille, jsonb_array_length(spec->'ecrans') ecrans from saas_apps where slug = ${lit(a.slug)}`);
    console.log("Outil construit :", JSON.stringify(o));
  }
  if (CONSTRUIRE === "site" && a?.slug) {
    // Référencement : les balises que lisent Google et les aperçus de partage, sur le lien à partager /s/<site>
    const html = await (await fetch(`${SITE}/s/${a.slug}`)).text();
    const balises = (html.match(/<title>[^<]*<\/title>|<meta (?:name|property)="(?:description|og:[a-z:_]+|twitter:[a-z]+)"[^>]*>|<script type="application\/ld\+json">[\s\S]*?<\/script>/g) ?? []).join("\n");
    fs.writeFileSync(`${DOSSIER}/site-balises.txt`, balises); console.log("Balises du site :\n" + balises);
    for (const [nom, vp] of [["site-en-ligne", { width: 1440, height: 900 }], ["site-en-ligne-mobile", { width: 390, height: 844 }]]) {
      const c2 = await browser.newContext({ viewport: vp, locale: "fr-FR" }); const p2 = await c2.newPage();
      await p2.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p2.waitForTimeout(8000);
      const f = p2.frames().find((x) => x !== p2.mainFrame());
      // Le premier écran tel qu'un visiteur le voit (avant d'agrandir la fenêtre pour la capture pleine page)
      await p2.screenshot({ path: `${DOSSIER}/${nom}-haut.png` }).catch(() => null);
      if (f) console.log("En-tête :", JSON.stringify(await f.evaluate(() => { const n = document.querySelector(".nav"), l = document.querySelector(".nav__link"), h = document.querySelector("main section"); return { nav: n?.className, lien: l && getComputedStyle(l).color, fond: n && getComputedStyle(n).backgroundColor, hero: h?.className, scroll: scrollY, compo: !!window.__bingooNavHaut }; }).catch((e) => String(e))));
      if (f) { const h = await f.evaluate(() => document.body.scrollHeight).catch(() => 0); if (h > vp.height) await p2.setViewportSize({ width: vp.width, height: Math.min(h + 80, 9000) }); await p2.waitForTimeout(1500); }
      await p2.screenshot({ path: `${DOSSIER}/${nom}.png`, fullPage: true }); console.log("✓", nom); await c2.close();
    }
    // Un petit film du site en ligne (souris sur la photo, puis défilement) : montre les effets (ondulation, mots, défilement doux)
    try {
      const cf = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", recordVideo: { dir: `${DOSSIER}/film-tmp`, size: { width: 1440, height: 900 } } });
      const pf = await cf.newPage();
      await pf.goto(`${SITE}/?c=${Date.now()}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
      await pf.waitForTimeout(6000);
      for (let k = 0; k < 60; k++) { await pf.mouse.move(720 + Math.cos(k / 6) * 380, 450 + Math.sin(k / 6) * 200); await pf.waitForTimeout(50); }
      for (let k = 0; k < 26; k++) { await pf.mouse.wheel(0, 260); await pf.waitForTimeout(420); }
      await pf.waitForTimeout(800);
      const chemin = await pf.video()?.path(); await cf.close();
      if (chemin) { fs.renameSync(chemin, `${DOSSIER}/site-film.webm`); console.log("✓ film du site"); }
      fs.rmSync(`${DOSSIER}/film-tmp`, { recursive: true, force: true });
    } catch (e) { console.log("✗ film du site", e.message); }
    // L'espace gérant, vu par le gérant : il crée son accès (adresse de son compte Bingoo!), les demandes reçues avant l'attendent
    const API = `${SB}/functions/v1/t/app/${a.slug}`;
    const mdpG = crypto.randomBytes(15).toString("base64url");
    let acces = await fetch(`${API}/signup`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: EMAIL, password: mdpG, nom: "Robot gérant" }) }).then((r) => r.json());
    console.log("Accès gérant :", acces.token ? "créé" : JSON.stringify(acces).slice(0, 200));
    if (acces.token) {
      const c3 = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", storageState: { cookies: [], origins: [{ origin: SITE, localStorage: [{ name: `bingoo-app:${a.slug}`, value: acces.token }] }] } });
      const p3 = await c3.newPage();
      for (const [nom, ecran] of [["site-gerant-accueil", ""], ["site-gerant-demandes", "demandes"]]) {
        await p3.goto(`${SITE}/?c=${Date.now()}${ecran ? "&ecran=" + ecran : ""}#/app/${a.slug}`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p3.waitForTimeout(7000);
        await p3.screenshot({ path: `${DOSSIER}/${nom}.png` }); console.log("✓", nom);
      }
      await c3.close();
    }
    await photo(page, "site-premiers-clients", "#/explorer/clients");
    await photo(page, "site-mon-saas", "#/explorer/mon-saas");
    // Retour au design précédent (apparence seule) : couleur changée par le gérant, puis retour en un clic, puis annulation
    const [{ id: idSite }] = await q(`select id from saas_apps where slug = ${lit(a.slug)}`);
    const reglage = (corps) => fetch(`${SB}/functions/v1/r/saas-app-reglages`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: ws2, app_id: idSite, ...corps }) }).then(async (r) => [r.status, await r.text()]);
    const etat = async () => (await q(`select spec->'design'->'couleurs'->>'primary' p, spec->>'couleur' c, spec->'site'->>'gabarit' g, jsonb_array_length(coalesce(spec->'designs_precedents','[]'::jsonb)) n, spec->'site'->>'cta' cta from saas_apps where slug = ${lit(a.slug)}`))[0];
    const e0 = await etat(); console.log("Design 0 :", JSON.stringify(e0));
    console.log("Couleur changée :", (await reglage({ quoi: "identite", couleur: "#0F766E" })).join(" ").slice(0, 80));
    const e1 = await etat(); console.log("Design 1 :", JSON.stringify(e1));
    console.log("Retour :", (await reglage({ quoi: "design-revenir" })).join(" ").slice(0, 120));
    const e2 = await etat(); console.log("Design 2 :", JSON.stringify(e2));
    console.log("Annulation du retour :", (await reglage({ quoi: "design-revenir" })).join(" ").slice(0, 60));
    const e3 = await etat(); console.log("Design 3 :", JSON.stringify(e3));
    const okDesign = e1.p === "#0F766E" && e1.n === 1 && e2.p === e0.p && e2.g === e0.g && e2.cta === e0.cta && e3.p === "#0F766E";
    console.log(okDesign ? "✓ retour au design précédent" : "✗ retour au design précédent");
    fs.writeFileSync(`${DOSSIER}/design-retour.json`, JSON.stringify({ ok: okDesign, e0, e1, e2, e3 }, null, 2));
    await reglage({ quoi: "design-revenir" });
    // « Appliquer le nouveau design » sur un site existant : l'ancien est gardé et le retour le rend
    const n0 = await etat();
    console.log("Nouveau design :", (await reglage({ quoi: "design-nouveau" })).join(" ").slice(0, 120));
    const n1 = await etat();
    console.log("Retour après nouveau design :", (await reglage({ quoi: "design-revenir" })).join(" ").slice(0, 60));
    const n2 = await etat();
    const okNouveau = n1.n === n0.n + 1 && n2.p === n0.p && n2.g === n0.g;
    console.log(okNouveau ? "✓ nouveau design puis retour" : "✗ nouveau design puis retour", JSON.stringify({ n0, n1, n2 }));
  }
  await ctx.close();
}
await browser.close();
