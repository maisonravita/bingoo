// Test de bout en bout lancé chaque nuit contre le site en ligne (aucun compte, aucun paiement, aucun appel IA).
// Échoue (et GitHub prévient par e-mail) si un parcours clé casse.
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const SITE = process.env.SITE || "https://bingoo.fr";
const SB = "https://fbsjbnnmzazylmquzryo.supabase.co";
const ANON = process.env.ANON || (await import("node:fs")).readFileSync(".env.production", "utf8").match(/VITE_SUPABASE_ANON_KEY=(\S+)/)[1];
// Le SaaS livré le plus récent (lu dans le plan du site) : le test suit les SaaS réellement en ligne
const APP = process.env.APP || ((await (await fetch(`${SITE}/sitemap-apps.xml`)).text()).match(/\/p\/([a-z0-9-]+)</) || [])[1] || "kineflux-5o1k";
const ko = [], avert = [];
// En cas d'échec d'une étape dans le navigateur : capture d'écran (dossier e2e-echecs, joint à l'exécution) et début du texte affiché
let pageCourante = null;
const DIAG = "e2e-echecs";
const diagnostic = async (nom) => {
  if (!pageCourante) return;
  const fs = await import("node:fs"); fs.mkdirSync(DIAG, { recursive: true });
  const f = `${DIAG}/${nom.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
  await pageCourante.screenshot({ path: f, fullPage: false }).catch(() => null);
  const txt = await pageCourante.evaluate(() => document.body.innerText).catch(() => "");
  console.log(`   · adresse : ${pageCourante.url()}\n   · texte affiché : ${txt.replace(/\s+/g, " ").slice(0, 300) || "(vide)"}\n   · capture : ${f}`);
};
const etape = async (nom, f) => { const t = Date.now(); try { await f(); console.log(`✓ ${nom} (${Date.now() - t} ms)`); } catch (e) { ko.push(nom); console.log(`✗ ${nom} : ${e.message.split("\n")[0]}`); await diagnostic(nom); } };
const verif = (c, m) => { if (!c) throw new Error(m); };

// 1) Bilan de santé côté base
await etape("Bilan de santé de la base", async () => {
  // Un second essai 30 s plus tard : une requête peut dépasser son temps limite quand les tâches de fond chargent la base
  // bingoo_sante n'est plus ouverte aux visiteurs sans compte (elle détaille l'état interne) : le test la lit
  // avec la clé d'administration de GitHub (API de gestion Supabase), sinon par l'API publique.
  const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
  const appel = () => TOKEN
    ? fetch("https://api.supabase.com/v1/projects/fbsjbnnmzazylmquzryo/database/query", { method: "POST", headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ query: "select public.bingoo_sante() as r" }) })
    : fetch(`${SB}/rest/v1/rpc/bingoo_sante`, { method: "POST", headers: { apikey: ANON, authorization: `Bearer ${ANON}`, "content-type": "application/json" }, body: "{}" });
  let r = await appel();
  if (!r.ok) { console.log(`   · HTTP ${r.status}, nouvel essai dans 30 s`); await new Promise((ok) => setTimeout(ok, 30000)); r = await appel(); }
  verif(r.ok, `HTTP ${r.status}${r.status === 401 && !TOKEN ? " (clé SUPABASE_ACCESS_TOKEN absente)" : ""}`);
  const j = await r.json();
  const sante = TOKEN ? (typeof j[0].r === "string" ? JSON.parse(j[0].r) : j[0].r) : j;
  const { checks } = sante;
  // Crédit Anthropic épuisé (marqueur posé par core.ts quand l'API répond « credit balance ») : cause connue, pas une panne du code.
  // Le contrôle « L'IA répond » passe alors en avertissement, daté ; une autre panne de l'IA reste un échec.
  let epuise = null;
  if (TOKEN && checks.some((c) => !c.ok && /IA répond/.test(c.nom))) {
    const q = await fetch("https://api.supabase.com/v1/projects/fbsjbnnmzazylmquzryo/database/query", { method: "POST", headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ query: "select value from public.app_secrets where name = 'ia_credit_epuise_at'" }) }).catch(() => null);
    const v = q?.ok ? (await q.json())?.[0]?.value : null;
    if (v && !Number.isNaN(Date.parse(v))) epuise = new Date(v);
  }
  for (const c of checks) {
    const l = `${c.nom}${c.valeur != null ? ` (${c.valeur})` : ""}`;
    if (c.ok) console.log(`   · ok  ${l}`);
    else if (epuise && /IA répond/.test(c.nom)) { const m = `${l} : crédit Anthropic épuisé depuis le ${epuise.toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}, à recharger`; avert.push(m); console.log(`   · ⚠   ${m}`); }
    else if (c.grave) throw new Error(`KO ${l}`); else { avert.push(l); console.log(`   · ⚠   ${l}`); }
  }
});

// 2) Pages lisibles par Google des SaaS livrés
await etape("Page Google d'un SaaS livré + plan du site", async () => {
  const h = await (await fetch(`${SITE}/p/${APP}`)).text();
  verif(/application\/ld\+json/.test(h) && /<h1>/.test(h), "page de présentation incomplète");
  verif(!/succès de|revendique|\$/.test(h.replace(/<script[\s\S]*?<\/script>/g, "")), "la page reprend des chiffres du SaaS d'origine");
  const x = await (await fetch(`${SITE}/sitemap-apps.xml`)).text();
  verif(x.includes(`/p/${APP}`), "plan du site sans la page");
});

// 3) Mission Mingoo (travail pendant l'absence) menée de bout en bout en IA simulée : aucun coût, aucun envoi.
// La mission de test est supprimée ensuite. Si la fonction « v » n'est pas encore en ligne, c'est un avertissement.
await etape("Mission Mingoo simulée de bout en bout", async () => {
  const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
  if (!TOKEN) { avert.push("mission simulée non testée (clé absente)"); return; }
  const sql = async (query) => { const r = await fetch("https://api.supabase.com/v1/projects/fbsjbnnmzazylmquzryo/database/query", { method: "POST", headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ query }) }); verif(r.ok, `SQL HTTP ${r.status}`); return r.json(); };
  const [{ v: cle }] = await sql("select value as v from app_secrets where name = 'cron_key'");
  const WS = process.env.E2E_WORKSPACE || "bdc6e3ed-d446-4d8f-8700-97d01aa98159";
  const r = await fetch(`${SB}/functions/v1/v/simulation`, { method: "POST", headers: { "x-cron-key": cle, "content-type": "application/json" }, body: JSON.stringify({ workspace_id: WS, kind: process.env.E2E_MISSION || "fournisseurs" }) });
  const corps = await r.text(); // lu une seule fois
  if (r.status === 404 && !/Action inconnue|Espace inconnu/.test(corps)) { avert.push("fonction des missions (v) pas encore en ligne"); console.log("   · ⚠   fonction v absente"); return; }
  verif(r.ok, `HTTP ${r.status} ${corps.slice(0, 200)}`);
  const m = JSON.parse(corps);
  try {
    console.log(`   · ${m.passages.length} passage(s), état ${m.state}`);
    verif(m.state === "terminee", `mission restée à l'état « ${m.state} »`);
    verif(m.passages.every((p) => p.ok !== false), "un passage a échoué");
    verif(/^SIMULATION/.test(m.briefing), "le bilan n'est pas marqué comme simulation");
  } finally {
    if (/^[0-9a-f-]{36}$/.test(m.id)) await sql(`delete from mingoo_missions_v2 where id = '${m.id}' and simulated`);
  }
});

const browser = await chromium.launch();
for (const [label, opt] of [["téléphone", devices["iPhone 13"]], ["ordinateur", { viewport: { width: 1280, height: 860 } }]]) {
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage(); pageCourante = page;
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  const sansErreur = () => { const e = erreurs.splice(0); verif(!e.length, `erreur JavaScript : ${e[0]}`); };
  const debordement = async () => verif(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)), "la page déborde en largeur");

  await etape(`[${label}] Accueil`, async () => {
    await page.goto(`${SITE}/?e2e=${Date.now()}`, { waitUntil: "networkidle", timeout: 45000 });
    // Accueil = conversation avec Mingoo (positionnement du 31 décembre) : la promesse et les premières actions s'affichent
    await page.waitForFunction(() => /Mingoo/.test(document.body.innerText) && /Lancer mon business|Créer un site/.test(document.body.innerText), null, { timeout: 20000 });
    await debordement(); sansErreur();
  });
  await etape(`[${label}] Nouvelle idée (Explorer)`, async () => {
    await page.goto(`${SITE}/?e2e=${Date.now()}#/explorer/idee`, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForFunction(() => /Donne ton idée/.test(document.body.innerText) && /Site web/.test(document.body.innerText), null, { timeout: 15000 });
    await debordement(); sansErreur();
  });
  await etape(`[${label}] Démo d'un SaaS livré`, async () => {
    await page.goto(`${SITE}/?e2e=${Date.now()}#/app/${APP}`, { waitUntil: "networkidle", timeout: 45000 });
    const cadre = await ouvrirDemo(page, APP);
    await cadre.getByText(/1\/\d+ · |essayez librement/).first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(2500);
    const txt = await cadre.locator("body").innerText();
    verif(txt.length > 150 && !/Chargement…?\s*$/.test(txt.trim()), "l'écran de démo reste vide");
    sansErreur();
  });
  await ctx.close(); pageCourante = null;
}
// Ouvre la démo d'un SaaS : par le bouton de sa page d'accueil s'il en a un, sinon par le lien direct (?tour=1),
// car les SaaS à page vitrine (site) ou de type outil n'affichent pas ce bouton
async function ouvrirDemo(page, slug) {
  const cadre = page.frameLocator("iframe").first();
  const ok = await cadre.getByText("Voir la démo en 30 s").first().click({ timeout: 6000 }).then(() => true).catch(() => false);
  if (!ok) { await page.goto(`${SITE}/?e2e=${Date.now()}&tour=1#/app/${slug}`, { waitUntil: "networkidle", timeout: 45000 }); await page.waitForTimeout(3000); }
  return page.frameLocator("iframe").first();
}
// 4) Chaque SaaS livré : sa démo s'ouvre et chacun de ses écrans s'affiche sans erreur
const TOUTES = [...(await (await fetch(`${SITE}/sitemap-apps.xml`)).text()).matchAll(/\/p\/([a-z0-9-]+)</g)].map((m) => m[1]);
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  for (const slug of TOUTES) {
    await etape(`[SaaS ${slug}] tous les écrans de la démo`, () => unSaas(slug).catch(async (e) => {
      // Un second essai : un chargement lent isolé (page blanche une fois) ne doit pas faire échouer la nuit
      console.log(`   · ${e.message.split("\n")[0]} — nouvel essai`); await unSaas(slug);
    }));
  }
  async function unSaas(slug) {
    {
      if (pageCourante && !pageCourante.isClosed()) await pageCourante.close();
      const page = await ctx.newPage(); pageCourante = page; const erreurs = [];
      page.on("pageerror", (e) => erreurs.push(e.message));
      await page.goto(`${SITE}/?e2e=${Date.now()}#/app/${slug}`, { waitUntil: "networkidle", timeout: 45000 });
      const cadre = await ouvrirDemo(page, slug);
      await page.waitForTimeout(2500);
      await page.mouse.click(5, 300); // arrête la visite guidée
      const liens = cadre.locator("aside button, aside a, nav button");
      const n = Math.min(await liens.count(), 12);
      const vides = [];
      for (let i = 0; i < n; i++) {
        const l = liens.nth(i); const nom = (await l.innerText().catch(() => "")).trim();
        if (!nom || /équipe|mes données|installer|déconnexion|se déconnecter/i.test(nom)) continue;
        await l.click({ timeout: 5000 }).catch(() => null);
        // L'écran charge ses données de démo : on lui laisse jusqu'à 8 s avant de le déclarer vide
        let txt = "";
        for (let essai = 0; essai < 16; essai++) {
          await page.waitForTimeout(500);
          txt = await cadre.locator("main").first().innerText().catch(() => "");
          if (txt.trim().length >= 40 && !/Chargement…?\s*$/.test(txt.trim())) break;
        }
        if (/Cet écran n'a pas pu|a rencontré un problème|Erreur dans l'écran/i.test(txt) || txt.trim().length < 40) vides.push(nom);
      }
      verif(!erreurs.length, `erreur JavaScript : ${erreurs[0]}`);
      verif(!vides.length, `écran(s) en erreur ou vide(s) : ${vides.join(", ")}`);
    }
  }
  await ctx.close();
}
await browser.close();

if (avert.length) console.log(`\nÀ surveiller : ${avert.join(" · ")}`);
if (ko.length) { console.log(`\n${ko.length} étape(s) en échec : ${ko.join(" · ")}`); process.exit(1); }
console.log("\nTout est bon.");
