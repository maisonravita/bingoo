// Vérification des SaaS livrés, côté serveur : chaque SaaS prêt dont la version n'a pas encore été vérifiée est ouvert
// dans un vrai navigateur, écran par écran, avec ses données d'exemple. Les résultats partent à « saas-app-verif »,
// qui fait réécrire automatiquement les écrans cassés (2 essais par écran) ; la version réparée est revérifiée au passage suivant.
// Avant, la vérification n'avait lieu que si le membre ouvrait la page de son SaaS dans Bingoo! et la laissait ouverte.
import { liensMorts } from "../supabase/functions/_shared/qualite-ecran.mjs";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";

const TOK = process.env.SUPABASE_ACCESS_TOKEN, REF = "fbsjbnnmzazylmquzryo";
const MAX = Number(process.env.MAX || 15), SLUG = process.env.SLUG || "", BLANC = process.env.BLANC === "1";
async function q(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: sql }) });
  if (!r.ok) throw new Error(`SQL ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.json();
}
const MOTEUR = String(process.env.GITHUB_SHA ?? "local").slice(0, 12); // un essai de mise à niveau par version du moteur
const lit = (v) => "'" + String(v).replace(/'/g, "''") + "'";

// La coque des SaaS (src/lib/appShell.js) est regroupée en un module importable par Node
execFileSync("npx", ["esbuild", "src/lib/appShell.js", "--bundle", "--format=esm", "--platform=node", "--outfile=/tmp/appShell.verif.mjs", "--log-level=warning"], { stdio: "inherit" });
const { appHtml } = await import("/tmp/appShell.verif.mjs");
execFileSync("npx", ["esbuild", "supabase/functions/_shared/familles.ts", "--bundle", "--format=esm", "--platform=node", "--outfile=/tmp/familles.verif.mjs", "--log-level=warning"], { stdio: "inherit" });
const { FAMILLES } = await import("/tmp/familles.verif.mjs");

// Contrôle de fidélité (sans IA) : règles partagées avec la construction (supabase/functions/_shared/fidelite.ts)
execFileSync("npx", ["esbuild", "supabase/functions/_shared/fidelite.ts", "--bundle", "--format=esm", "--platform=node", "--outfile=/tmp/fidelite.verif.mjs", "--log-level=warning"], { stdio: "inherit" });
const { fidelite: fideliteF } = await import("/tmp/fidelite.verif.mjs");
const fidelite = (spec) => fideliteF(spec, FAMILLES);

// Mise à niveau d'un SaaS livré avant une amélioration du moteur : même remise d'aplomb qu'après une modification, sans IA. La version d'avant reste dans l'historique.
// D'office pour un SaaS pas encore publié et refusé au contrôle : le membre n'attend plus que quelqu'un relance quoi que ce soit (Suie, Cartons, 25 déc. 2026)
async function niveler(SLUG) {
  const { consolider, constat, pertes } = await import("../supabase/functions/_shared/consolider.mjs"), { METIER_SIGNE, signe } = await import("../supabase/functions/_shared/signe.mjs"), [a] = await q(`select id, version, spec from saas_apps where slug = ${lit(SLUG)} and statut = 'pret'`);
  if (a) { const c = consolider(a.spec), texte = [a.spec.pitch, a.spec.cible].join(" "); if (METIER_SIGNE.some(([m]) => m.test(texte)) && !a.spec.logo) c.spec.signe = signe(a.spec.direction?.id, a.spec.nom, texte); const perdu = pertes(a.spec, c.spec);
    console.log("Mise à niveau :", c.ajouts.join(", ") || "rien à ajouter", "|", constat(a.spec, c.spec).join(" "), perdu.length ? "| REFUSÉE, pertes : " + perdu.join(", ") : "");
    if (!perdu.length && JSON.stringify(c.spec) !== JSON.stringify(a.spec)) await q(`update saas_apps set spec = ${lit(JSON.stringify(c.spec))}::jsonb, version = version + 1, maj = now() - interval '1 minute', verif = verif || '{"phase":"en_cours","essais":{},"dernieres":{},"en_reparation":[],"passages":0,"injouable":0}'::jsonb where id = ${lit(a.id)} and version = ${Number(a.version)}`); }
}
if (process.env.NIVEAU === "1" && SLUG) await niveler(SLUG);
else if (!BLANC && !Number(process.env.PART)) for (const x of await q(`select slug from saas_apps where statut = 'pret' and attente_validation and coalesce((spec->'metier'->>'version')::int, 0) >= 3 and verif->'parcours'->>'ok' = 'false' and coalesce(verif->>'moteur', '') <> ${lit(MOTEUR)} ${SLUG ? `and slug = ${lit(SLUG)}` : ""} order by maj desc limit 5`)) await niveler(x.slug).then(() => q(`update saas_apps set verif = coalesce(verif, '{}'::jsonb) || jsonb_build_object('moteur', ${lit(MOTEUR)}::text) where slug = ${lit(x.slug)}`)).catch((e) => console.log("  mise à niveau impossible :", x.slug, String(e?.message ?? e).slice(0, 120)));
// Plusieurs robots à la fois quand la file grandit : chacun sa part des SaaS, jamais le même (PART/PARTS, voir verif-apps.yml)
const PARTS = Math.max(1, Number(process.env.PARTS) || 1), PART = Number(process.env.PART) || 0;
const enLigne = await q(`select id, workspace_id, slug, version, spec, attente_validation from saas_apps where statut = 'pret'
  ${SLUG ? `and slug = ${lit(SLUG)}` : BLANC ? "" : `and (verif is null or coalesce((verif->>'version')::int, -1) <> version or coalesce((verif->>'at')::timestamptz, 'epoch') < now() - interval '1 day' or (verif->>'phase' = 'en_cours' and jsonb_array_length(coalesce(verif->'en_reparation', '[]'::jsonb)) = 0)) and maj < now() - interval '20 seconds' and mod(abs(hashtext(id::text)), ${PARTS}) = ${PART}`}
  order by (verif is null or coalesce((verif->>'version')::int, -1) <> version) desc, maj limit ${MAX}`); // le plus ancien d'abord : personne n'est doublé pendant un pic
// Tour quotidien (1er déc. 2026) : un SaaS ou un site déjà vérifié est revu chaque jour, même sans changement
// (une bibliothèque externe, la coque ou un service peuvent casser ce qui marchait la veille)
// Modifications de l'atelier en attente de test sur leur version d'aperçu (le membre a fermé la page) : testées ici,
// et publiées seulement si tout passe (r/saas-app-verif-brouillon)
const apercus = BLANC ? [] : (await q(`select id, workspace_id, slug, version, brouillon - '_modif' - '_test' as spec, coalesce((brouillon->'_test'->>'passages')::int, 0) passage from saas_apps
  where brouillon->'_test'->>'phase' = 'en_cours' and jsonb_array_length(coalesce(brouillon->'_test'->'en_reparation', '[]'::jsonb)) = 0
  ${SLUG ? `and slug = ${lit(SLUG)}` : `and maj < now() - interval '20 seconds'`} limit ${MAX}`)).map((a) => ({ ...a, apercu: true }));
const apps = [...apercus, ...enLigne];
console.log(apps.length, "SaaS à vérifier");
async function verifierBlogs() {
  if (Number(process.env.PART)) return; // un seul robot s'en charge
  if (BLANC) return;
// Blogs des membres, une fois par jour : la liste, le flux RSS et le dernier article doivent répondre
// (une alerte dans l'administration sinon ; aucune donnée de la base dans les journaux, seulement des compteurs)
try {
  const [der] = await q(`select value from app_secrets where name = 'blogs_verif_at'`);
  if (!der?.value || Date.now() - new Date(der.value).getTime() > 20 * 3600e3) {
    await q(`insert into app_secrets (name, value) values ('blogs_verif_at', ${lit(new Date().toISOString())}) on conflict (name) do update set value = excluded.value`);
    const blogs = await q(`select id, workspace_id, slug, (select x->>'slug' from jsonb_array_elements(lancement->'articles') x order by x->>'at' desc nulls last limit 1) dernier
      from saas_apps where statut = 'pret' and jsonb_array_length(coalesce(lancement->'articles', '[]'::jsonb)) > 0 and slug not like '%-modele' limit 200`);
    let bons = 0, ko = 0;
    for (const b of blogs) {
      const urls = [`/a/${b.slug}`, `/a/${b.slug}/rss.xml`, ...(b.dernier ? [`/a/${b.slug}/${b.dernier}`] : [])];
      const pbs = [];
      for (const u of urls) {
        const r = await fetch(`https://www.bingoo.fr${u}`, { signal: AbortSignal.timeout(20000), headers: { "user-agent": "Bingoo-verif/1.0" } }).catch(() => null);
        const t = r?.ok ? await r.text().catch(() => "") : "";
        if (!r?.ok || t.length < 200) pbs.push(`${u.replace(`/a/${b.slug}`, "") || "/"} : ${r?.status ?? "injoignable"}`);
      }
      if (pbs.length) { ko++; await q(`insert into admin_alertes (workspace_id, app_id, ecran, texte) values (${lit(b.workspace_id)}, ${lit(b.id)}, 'blog', ${lit("Blog en panne : " + pbs.join(" ; "))})`); } else bons++;
    }
    console.log(`Blogs : ${bons} bons, ${ko} en panne`);
  }
} catch (e) { console.log("blogs : vérification impossible", String(e?.message ?? e).slice(0, 120)); }
}
if (!apps.length) { await verifierBlogs(); process.exit(0); }

// Petit serveur local : la page de chaque SaaS est servie depuis une vraie adresse (les modules ES en ont besoin)
let page = "";
const srv = http.createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(page); }).listen(0);
const port = srv.address().port;
const { chromium } = createRequire(import.meta.url)("playwright");
// Locale française jusque dans le navigateur (le champ date s'affichait mm/dd/yyyy et la relecture le notait comme défaut)
const browser = await chromium.launch({ args: ["--lang=fr-FR"] });
let total = 0, casses = 0;

let CLE_SERVICE = null;
const cleService = async () => CLE_SERVICE ??= (await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${TOK}` } })).json()).find((k) => k.name === "service_role")?.api_key;
/** Photos de chaque section du site publié (1440 et 390 px), envoyées au directeur artistique (r/site-oeil). */
// Le cadre qui porte le site (jamais celui du plan Google Maps posé dans la page depuis le 1er déc. 2026)
async function cadreDuSite(p) {
  for (const f of p.frames()) { if (/maps\.google|google\.com\/maps/.test(f.url())) continue; if (await f.locator("main section, main .section, #hero").count().catch(() => 0)) return f; }
  return p.mainFrame();
}
const refsModeles = new Map();
async function refModele(a, SB, cle) {
  const id = String(a.spec?.site?.modele_site ?? "");
  if (!/^[a-z0-9-]{2,40}$/.test(id)) return null;
  if (refsModeles.has(id)) return refsModeles.get(id);
  const [m] = await q(`select spec, slug from saas_apps where slug = ${lit(id + "-modele")}`);
  if (!m?.spec?.site?.page?.sections?.length) { refsModeles.set(id, null); return null; }
  page = appHtml({ spec: m.spec, slug: m.slug, api: "https://exemple.invalid/api" });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" });
  const p = await ctx.newPage();
  await p.goto(`http://localhost:${port}/`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(3500);
  const fr = await cadreDuSite(p);
  const h = Math.min(4800, await fr.evaluate(() => document.documentElement.scrollHeight).catch(() => 2700));
  const urls = [];
  for (let k = 0, y = 0; k < 3 && y < h; k++, y += 1600) {
    await fr.evaluate((yy) => scrollTo(0, yy), y).catch(() => null); await p.waitForTimeout(900);
    const img = await p.screenshot({ type: "jpeg", quality: 60 }).catch(() => null);
    if (!img) continue;
    const chemin = `oeil/ref-${id}-${k}.jpg`;
    const up = await fetch(`${SB}/storage/v1/object/apps/${chemin}`, { method: "POST", headers: { Authorization: `Bearer ${cle}`, apikey: cle, "content-type": "image/jpeg", "x-upsert": "true" }, body: img });
    if (up.ok) urls.push(`${SB}/storage/v1/object/public/apps/${chemin}`);
  }
  await ctx.close();
  const ref = urls.length ? { nom: m.spec.nom ?? id, captures: urls } : null;
  refsModeles.set(id, ref);
  return ref;
}
async function oeil(a) {
  const SB = `https://${REF}.supabase.co`, cle = await cleService();
  if (!cle) throw new Error("clé de stockage indisponible");
  const ids = a.spec.site.page.sections.map((x) => x.id).filter((id) => id !== "nav" && /^[a-z0-9-]{1,40}$/.test(id)).slice(0, 8);
  const caps = Object.fromEntries(ids.map((id) => [id, { id }]));
  page = appHtml({ spec: a.spec, slug: a.slug, api: "https://exemple.invalid/api" });
  for (const [largeur, cleC] of [[1440, "ordi"], [390, "tel"]]) {
    const ctx = await browser.newContext({ viewport: { width: largeur, height: 900 }, locale: "fr-FR", ...(largeur < 500 ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    await p.goto(`http://localhost:${port}/`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null); await p.waitForTimeout(3500);
    const fr = await cadreDuSite(p);
    for (const id of ids) {
      const el = fr.locator(`#${id}`).first();
      if (!(await el.count())) continue;
      await el.scrollIntoViewIfNeeded().catch(() => null); await p.waitForTimeout(700);
      const box = await el.boundingBox().catch(() => null); if (!box || box.height < 20) continue;
      const img = await p.screenshot({ type: "jpeg", quality: 70, clip: { x: 0, y: Math.max(0, box.y), width: largeur, height: Math.min(box.height, largeur < 500 ? 1400 : 1000) } }).catch(() => null);
      if (!img) continue;
      const chemin = `oeil/${a.slug}-v${a.version}-${id}-${cleC}.jpg`;
      const up = await fetch(`${SB}/storage/v1/object/apps/${chemin}`, { method: "POST", headers: { Authorization: `Bearer ${cle}`, apikey: cle, "content-type": "image/jpeg", "x-upsert": "true" }, body: img });
      if (up.ok) caps[id][cleC] = `${SB}/storage/v1/object/public/apps/${chemin}`;
    }
    await ctx.close();
  }
  const captures = Object.values(caps).filter((c) => c.ordi);
  console.log(`  œil : ${captures.length} sections photographiées`);
  if (captures.length < 2) return;
  // La référence : le modèle dont le site est copié, photographié en entier (3 morceaux au plus) pour que le directeur
  // artistique compare au modèle, et non à son idée de ce qui est beau
  const modele = await refModele(a, SB, cle).catch((e) => { console.log("  œil : modèle non photographié", String(e?.message ?? e).slice(0, 80)); return null; });
  const [{ value: cron }] = await q(`select value from app_secrets where name = 'cron_key'`);
  const r = await fetch(`${SB}/functions/v1/r/site-oeil`, { method: "POST", headers: { "content-type": "application/json", "x-cron-key": cron, apikey: cle }, body: JSON.stringify({ workspace_id: a.workspace_id, app_id: a.id, captures, ...(modele ? { modele } : {}) }), signal: AbortSignal.timeout(170000) });
  const j = await r.json().catch(() => ({}));
  console.log(`  œil (tour ${j.tour ?? "?"}) : ${r.status} note ${j.note ?? "?"}/10, la plus basse ${j.min ?? "?"}${j.encore ? ", nouveau tour" : ""} · ${(j.notes ?? []).map((x) => `${x.id} ${x.note}`).join(", ")} · refaites : ${(j.refaites ?? []).join(" ; ") || "aucune"}${j.error ? " · " + String(j.error).slice(0, 120) : ""}`);
  return j;
}

/** Un vrai client sur l'adresse publique : s'inscrire, entrer dans l'app (ordinateur et téléphone). → { compte?, telephone? } */
async function parcoursClient(a) {
  const out = {};
  let indisponibles = 0;
  const prefixe = `demo-verif${Date.now().toString(16)}`;
  for (const [largeur, haut, tel] of [[1280, 900, false], [390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: largeur, height: haut }, locale: "fr-FR", ...(tel ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    try {
      const reponse = await p.goto(`https://www.bingoo.fr/#/app/${a.slug}`, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => null);
      if (!reponse?.ok()) { indisponibles++; continue; }
      await p.waitForTimeout(3500);
      // L'app publique vit dans un cadre (AppCadre) : on cherche les boutons et le formulaire à l'intérieur
      await p.locator("iframe").first().waitFor({ timeout: 15000 }).catch(() => {});
      const r = (await p.locator("iframe").count()) ? p.frameLocator("iframe").first() : p;
      await r.locator("a, button").first().waitFor({ timeout: 15000 }).catch(() => {});
      const contenu = await r.locator("body").innerText({ timeout: 5000 }).catch(() => "");
      if (!contenu.trim() && !(await r.locator("input, button, canvas").count())) {
        indisponibles++;
        continue;
      }
      // Le bouton d'inscription de la page de vente, ou le lien « Pas encore de compte ? » de la connexion
      const inscription = r.getByRole("button", { name: /cr[ée]er (un|mon|votre) compte|commencer|essayer|s'inscrire|d[ée]marrer|je m'inscris/i }).or(r.getByRole("link", { name: /cr[ée]er (un|mon|votre) compte|commencer|essayer|s'inscrire|d[ée]marrer/i }));
      let clique = "";
      if (!(await r.getByLabel(/^E-mail$/i).count())) {
        if (await inscription.count()) { const b0 = inscription.first(); clique = `${(await b0.textContent().catch(() => "")).trim().slice(0, 40)} → ${await b0.getAttribute("href").catch(() => null) ?? "bouton"}`; await b0.click({ timeout: 8000 }); }
        else { const conn = r.getByRole("button", { name: /se connecter|connexion/i }); if (await conn.count()) await conn.first().click({ timeout: 8000 }); }
        await p.waitForTimeout(1200);
      }
      const basculer = r.getByRole("button", { name: /^cr[ée]er (un|mon) compte$|^s'inscrire$|^inscription$/i });
      if (!(await r.getByLabel(/votre nom/i).count()) && await basculer.count()) { await basculer.first().click(); await p.waitForTimeout(500); }
      if (!(await r.getByLabel(/^E-mail$/i).count())) { out.compte ??= `${tel ? "Au téléphone, l" : "L"}e formulaire de création de compte est introuvable depuis la page d'accueil${clique ? ` (clic sur « ${clique} », adresse ensuite ${p.url().replace(/^https:\/\/[^/]+/, "")}, ${await r.locator("input").count()} champ(s) visibles)` : ` (aucun bouton d'inscription trouvé ; ${JSON.stringify(await p.evaluate(() => { const a = [...(document.querySelector("iframe")?.contentDocument ?? document).querySelectorAll('a[href="#essai"]')]; return { cadres: document.querySelectorAll("iframe").length, texte: document.body.innerText.length, essai: a.length, visibles: a.filter((x) => x.getClientRects().length).length, noms: a.slice(0, 3).map((x) => [x.innerText.slice(0, 30), x.closest("[aria-hidden],[inert]")?.tagName ?? null]) }; }).catch((e) => String(e).slice(0, 80)))})`}.`; await ctx.close(); continue; }
      if (await r.getByLabel(/votre nom/i).count()) await r.getByLabel(/votre nom/i).fill("Client Test");
      await r.getByLabel(/^E-mail$/i).fill(`${prefixe}${tel ? "t" : "o"}@demo.local`);
      await r.getByLabel(/mot de passe/i).fill(`Verif-${Math.random().toString(36).slice(2, 12)}9`);
      await r.getByRole("button", { name: /cr[ée]er mon compte/i }).click({ timeout: 8000 });
      // Entré : le formulaire disparaît et l'application s'affiche
      const entre = await r.getByLabel(/mot de passe/i).waitFor({ state: "detached", timeout: 20000 }).then(() => true, () => false);
      if (!entre) { const msg = (await r.locator("form .text-red-600").first().textContent().catch(() => "")) || "rien ne se passe"; out.compte ??= `${tel ? "Au téléphone, l" : "L"}a création de compte échoue (${String(msg).slice(0, 120)}).`; await ctx.close(); continue; }
      await p.waitForTimeout(2500);
      if (tel) {
        const deborde = await p.evaluate(() => { const d = document.querySelector("iframe")?.contentDocument; return Math.max(document.documentElement.scrollWidth - window.innerWidth, d ? d.documentElement.scrollWidth - window.innerWidth : 0); });
        if (deborde > 4) out.telephone = `Au téléphone (390 px), l'écran ouvert après l'inscription déborde de ${deborde} px sur le côté : rien ne doit dépasser de la largeur de l'écran.`;
      }
    } catch (e) { out.compte ??= `Le parcours client s'interrompt (${String(e?.message ?? e).split("\n")[0].slice(0, 120)}).`; }
    finally { await ctx.close(); }
  }
  out.indisponible = indisponibles === 2;
  // Les comptes d'essai et leurs données d'exemple sont retirés
  await q(`with u as (select id from saas_app_users where app_id = ${lit(a.id)} and email like ${lit(prefixe + "%@demo.local")})
    , r as (delete from saas_app_rows where user_id in (select id from u) returning 1)
    delete from saas_app_users where id in (select id from u)`).catch((e) => console.log("  nettoyage du compte d'essai impossible :", String(e?.message ?? e).slice(0, 80)));
  return out;
}
async function testerMobile(a) {
  let ctx, resultat = null;
  try {
    ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR", hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    await p.exposeFunction("__resultat", r => { resultat = r; });
    await p.addInitScript(() => addEventListener("message", e => { if (e.data?.type === "bingoo-verif") window.__resultat(e.data); }));
    await p.goto(`http://localhost:${port}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
    const fin = Date.now() + 25000 + (a.spec?.ecrans?.length ?? 8) * 9000;
    while (!resultat && Date.now() < fin) await p.waitForTimeout(500);
  } catch (e) { console.log("  test mobile incomplet :", String(e?.message ?? e).slice(0,100)); }
  finally { if (ctx) await ctx.close().catch(() => {}); }
  return resultat?.resultats ?? null;
}
// Bingoo Quality Engine : les parcours du contrat (spec.parcours), joués de bout en bout. Ce qui peut se corriger sans IA l'est tout de suite,
// puis TOUT est rejoué depuis zéro ; seul le dernier passage compte.
async function jouerContrat(a) {
  if (!a.spec?.parcours?.length || a.apercu) return null;
  // Cinq vues pour la revue visuelle ; les autres captures restent sur la machine du robot
  const premier = a.spec.ecrans?.find((e) => !e.public)?.id, second = a.spec.ecrans?.filter((e) => !e.public)[1]?.id, VUES = { "ordinateur-_vente": "page de vente, ordinateur", [`ordinateur-${premier}`]: "écran principal, ordinateur", [`ordinateur-${second}`]: "deuxième écran, ordinateur", "telephone-_vente": "page de vente, téléphone", [`telephone-${premier}`]: "écran principal, téléphone" }, prises = new Map();
  const tels = new Map([premier, second].filter(Boolean).map((id) => [`telephone-${id}`, id]));
  const captures = async (nom, img) => { if (VUES[nom] || tels.has(nom)) prises.set(nom, img); };
  try {
    const { jouerParcours } = await import("./qualite/robot.mjs"), { completer, contratParcours } = await import("../supabase/functions/_shared/parcours.mjs");
    const voir = (p, ok, e, pr) => console.log(`    ${ok ? "✓" : ok === null ? "?" : "✗"} ${p.titre}${ok ? "" : " : " + e}`), corrige = [];
    const direct = BLANC || !a.attente_validation ? null : await enDirect(a), voirD = (p, ok, e, pr) => { voir(p, ok, e, pr); direct?.resultat(p.titre, ok); };
    let spec = a.spec, r = await jouerParcours({ spec, contrat: contratParcours(spec, spec.qualite ?? {}), navigateur: browser, appHtml, version: a.version, voir: voirD, captures, direct }); await direct?.fin();
    for (let k = 0; k < 2 && !r.verdict.ok; k++) {
      const c = completer(spec, r.resultats.filter((x) => x.ok === false).map((x) => x.id), r.contrat); if (!c.poses.length) break;
      corrige.push(...c.poses); spec = c.spec; console.log("    corrigé sans IA :", c.poses.map((x) => x.collection).join(", "));
      r = await jouerParcours({ spec, contrat: r.contrat.map((p) => ({ ...p, essentiel: true })), navigateur: browser, appHtml, version: a.version, voir, captures });
    }
    const reel = await isolationReelle(a); if (reel) r.resultats = r.resultats.map((x) => x.id === "isolation" ? { ...x, ok: x.ok && reel.ok, ...(reel.ok ? { preuve: `${x.preuve ?? ""} ; confirmé sur le serveur en ligne` } : { erreur: reel.erreur }) } : x);
    console.log(`  parcours : ${r.verdict.reussis}/${r.verdict.total}${r.verdict.ok ? "" : ", livraison refusée"} en ${Math.round(r.ms / 1000)} s`);
    const urls = [], cle = BLANC || r.note.bloquants.length ? null : await cleService();
    if (cle) for (const [nom, img] of prises) { if (!VUES[nom]) continue; const chemin = `revue/${a.id}-${nom}-${a.version}.jpg`, up = await fetch(`https://${REF}.supabase.co/storage/v1/object/apps/${chemin}`, { method: "POST", headers: { Authorization: `Bearer ${cle}`, apikey: cle, "content-type": "image/jpeg", "x-upsert": "true" }, body: img }); if (up.ok) urls.push({ titre: VUES[nom], url: `https://${REF}.supabase.co/storage/v1/object/public/apps/${chemin}` }); }
    // Les vrais écrans au téléphone, pour la page de vente : adresse fixe, remplacée à chaque passage (données d'exemple seulement)
    const vues = {};
    if (cle && spec.direction?.id) for (const [nom, id] of tels) { if (!prises.has(nom)) continue; const chemin = `vues/${a.id}-${id}.jpg`, up = await fetch(`https://${REF}.supabase.co/storage/v1/object/apps/${chemin}`, { method: "POST", headers: { Authorization: `Bearer ${cle}`, apikey: cle, "content-type": "image/jpeg", "x-upsert": "true" }, body: prises.get(nom) }); if (up.ok) vues[id] = `https://${REF}.supabase.co/storage/v1/object/public/apps/${chemin}`; }
    console.log(`  technique : ${r.note.technique}/100 ; à prouver en réel : ${r.note.a_verifier.map((x) => x.titre).join(", ") || "rien"}${r.note.bloquants.length ? " ; bloquant : " + r.note.bloquants.slice(0, 3).join(", ") : ""}`);
    return { contrat: r.contrat, resultats: r.resultats, corrige, mesures: { vues: r.mesures.vues.map(({ detail: _d, ...v }) => v), erreursJs: r.mesures.erreursJs }, captures: urls, vues, ...(spec.complements ? { complements: spec.complements } : {}) };
  } catch (e) { console.log("  parcours impossibles à jouer :", String(e?.stack ?? e).slice(0, 400)); return null; }
}
/** Le robot vu en direct par le membre pendant « Les essais » : douze images au plus, remplacées à chaque passage, et l'avancement (données d'essai seulement). */
async function enDirect(a) {
  const cle = await cleService().catch(() => null); if (!cle) return null;
  const base = `https://${REF}.supabase.co/storage/v1/object/apps/essais/${a.id}`, etat = { version: a.version, etape: "", resultats: [], image: null }; let n = 0, der = 0, envoi = Promise.resolve();
  const poser = (nom, corps, type) => fetch(`${base}/${nom}`, { method: "POST", headers: { Authorization: `Bearer ${cle}`, apikey: cle, "content-type": type, "cache-control": "max-age=0", "x-upsert": "true" }, body: corps, signal: AbortSignal.timeout(8000) }).then((r) => r.ok).catch(() => false);
  const ecrire = () => { envoi = envoi.then(() => poser("direct.json", JSON.stringify({ ...etat, at: new Date().toISOString() }), "application/json")); return envoi; };
  return { libre: () => Date.now() - der > 500, etape: (t) => { etat.etape = t; ecrire(); }, resultat: (titre, ok) => { etat.resultats.push({ titre, ok }); ecrire(); }, fin: () => { etat.fini = true; return ecrire(); },
    image: (img, infos) => { der = Date.now(); const k = n++ % 12, i = n; envoi = envoi.then(() => poser(`${k}.jpg`, img, "image/jpeg")).then((ok) => { if (ok) { etat.image = { k, n: i, ...infos }; } }); ecrire(); } };
}
/** Le vrai serveur et la vraie base : deux comptes de démonstration, l'un écrit, l'autre ne doit rien voir. Tout est effacé ensuite. */
async function isolationReelle(a) {
  const col = a.spec.collections?.find((c) => !c.partage && c.nom !== a.spec.metier?.periode?.col && c.champs?.some((f) => f.type === "texte")), champ = col?.champs.find((f) => f.type === "texte")?.nom, ids = []; if (!col) return null;
  const api = async (action, corps, jeton) => { const r = await fetch(`https://${REF}.supabase.co/functions/v1/t/app/${a.slug}/${action}`, { method: "POST", headers: { "content-type": "application/json", ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps ?? {}), signal: AbortSignal.timeout(20000) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  try {
    const [A, B] = [(await api("demo")).body, (await api("demo")).body]; if (!A?.token || !B?.token) return null; ids.push(A.user.id, B.user.id);
    const x = (await api("add", { col: col.nom, data: { [champ]: "Essai isolation" } }, A.token)).body; if (!x?.id) return { ok: false, erreur: "Le serveur en ligne n'enregistre pas." };
    if ((await api("get", { col: col.nom, id: x.id }, A.token)).body?.[champ] !== "Essai isolation") return { ok: false, erreur: "Une donnée enregistrée en ligne n'est pas retrouvée." };
    if ((await api("get", { col: col.nom, id: x.id }, B.token)).status === 200 || (await api("list", { col: col.nom }, B.token)).body?.some?.((l) => l.id === x.id)) return { ok: false, erreur: "Sur le serveur en ligne, un client voit les données d'un autre." };
    return { ok: true };
  } catch (e) { console.log("  contrôle en ligne impossible :", String(e?.message ?? e).slice(0, 100)); return null; }
  finally { for (const id of ids.filter((i) => /^[0-9a-f-]{36}$/.test(i))) await q(`with r as (delete from saas_app_rows where user_id = ${lit(id)} and app_id = ${lit(a.id)} returning 1) delete from saas_app_users where id = ${lit(id)} and app_id = ${lit(a.id)} and email like '%@demo.local'`).catch(() => null); }
}
for (const a of apps) {
  const t0 = Date.now();
  let resultats = null, mobilePromise = null;
  try {
    page = appHtml({ spec: a.spec, slug: a.slug, api: "https://exemple.invalid/api", verif: true });
    if (!a.apercu && !["site", "outil"].includes(a.spec?.type)) mobilePromise = testerMobile(a);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
    const p = await ctx.newPage();
    await p.exposeFunction("__resultat", (r) => { resultats = r; });
    await p.addInitScript(() => addEventListener("message", (e) => { if (e.data?.type === "bingoo-verif") window.__resultat(e.data); }));
    await p.goto(`http://localhost:${port}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
    const fin = Date.now() + 25000 + (a.spec?.ecrans?.length ?? 8) * 9000;
    while (!resultats && Date.now() < fin) await p.waitForTimeout(500);
    // Diagnostic de lisibilité (DEBUG_TEXTE=mot) : couleurs calculées seulement, aucun contenu
    if (process.env.DEBUG_TEXTE) console.log("  diagnostic :", JSON.stringify(await p.evaluate((mot) => [...document.querySelectorAll("#root *")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === mot)).slice(0, 4).map((el) => { const chaine = []; for (let n = el; n && n.nodeType === 1 && chaine.length < 6; n = n.parentElement) { const cs = getComputedStyle(n); chaine.push([cs.backgroundColor, cs.backgroundImage.slice(0, 60)]); } return { couleur: getComputedStyle(el).color, inline: el.style.color, lisible: el.dataset.lisible ?? null, fonds: chaine }; }), process.env.DEBUG_TEXTE)));
    await ctx.close();
  } catch (e) { console.log("  page impossible à ouvrir :", String(e?.message ?? e).slice(0, 200)); }
  if (!resultats) {
    console.log(`✗ ${a.slug} : la vérification n'a pas abouti (coque qui ne démarre pas)`); casses++;
    // Pendant la boucle de livraison, une application qui ne démarre pas est un vrai résultat : tous ses écrans partent en correction
    if (!a.spec?.ecrans?.length) continue;
    resultats = { ecrans: a.spec.ecrans.length, resultats: a.spec.ecrans.map((e) => ({ id: e.id, ok: false, erreur: "L'application ne démarre pas : la page reste blanche ou plante à l'ouverture." })) };
  }
  const mobile = await mobilePromise;
  if (Array.isArray(mobile)) for (const m of mobile.filter(r => r.ok === false)) {
    const d = resultats.resultats.find(r => r.id === m.id);
    if (d) { d.ok = false; d.erreur = [d.erreur, "Téléphone : " + (m.erreur || "Test en échec")].filter(Boolean).join(" ; ").slice(0,700); }
  }
  // Site avec système de design : la page publique sur ordinateur, tablette et téléphones étroits (débordements, chevauchements, zones tactiles), et
  // les balises de partage sur la vraie adresse publique. Les problèmes vont sur l'écran d'accueil, comme au robot de la page.
  if (a.spec?.type === "site" && a.spec?.design && !a.apercu && resultats?.resultats?.length) {
    const pbs = [];
    for (const largeur of [1280, 768, 390, 320]) {
      let pub = null;
      try {
        page = appHtml({ spec: a.spec, slug: a.slug, api: "https://exemple.invalid/api", verif: "public" });
        const ctx = await browser.newContext({ viewport: { width: largeur, height: 800 }, locale: "fr-FR", isMobile: true, hasTouch: true });
        const p = await ctx.newPage();
        await p.exposeFunction("__resultat", (r) => { pub = r; });
        await p.addInitScript(() => addEventListener("message", (e) => { if (e.data?.type === "bingoo-verif") window.__resultat(e.data); }));
        await p.goto(`http://localhost:${port}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
        const fin = Date.now() + 30000;
        while (!pub && Date.now() < fin) await p.waitForTimeout(400);
        await ctx.close();
      } catch (e) { console.log(`  page publique à ${largeur} px impossible à ouvrir :`, String(e?.message ?? e).slice(0, 120)); }
      const r = (pub?.resultats ?? []).find((x) => x.id === "_public");
      if (r?.erreur) pbs.push(`à ${largeur} px : ${r.erreur.replace(/^Page publique : /, "")}`);
    }
    // Diagnostic des zones vides (debug=vide) : capture pleine page et ce qui se trouve dans la plus grande bande vide
    if (process.env.DEBUG_TEXTE === "vide") for (const largeur of [1280, 390]) {
      try {
        // La page telle qu'un visiteur la voit (sans le mode vérification, qui passe à la suite au bout de 1,6 s)
        page = appHtml({ spec: a.spec, slug: a.slug, api: "https://exemple.invalid/api" });
        const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur > 800 ? 900 : 800 }, locale: "fr-FR" }); const p = await ctx.newPage();
        await p.goto(`http://localhost:${port}/`, { waitUntil: "domcontentloaded", timeout: 60000 }); await p.waitForFunction(() => document.querySelector("h1"), null, { timeout: 20000 }).catch(() => null); await p.waitForTimeout(1600);
        fs.mkdirSync("/tmp/vide", { recursive: true }); await p.screenshot({ path: `/tmp/vide/${a.slug}-${largeur}.png`, fullPage: true });
        const d = await p.evaluate(() => {
          const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05; };
          const pas = 8, occ = new Set(), tous = [...document.querySelectorAll("body *")].filter(vis);
          for (const el of tous) { if (!el.matches("h1,h2,h3,h4,p,li,a,button,img,svg,input,textarea,select,video,canvas,picture") && ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !/url\(/.test(getComputedStyle(el).backgroundImage)) continue; const r = el.getBoundingClientRect(); for (let y = Math.max(0, Math.floor((r.top + scrollY) / pas)); y <= Math.floor((r.bottom + scrollY) / pas); y++) occ.add(y); }
          const fin = Math.floor(document.documentElement.scrollHeight / pas); let v = 0, max = 0, debut = 0, best = 0;
          for (let y = 0; y < fin; y++) { if (occ.has(y)) v = 0; else { if (!v) debut = y; v++; if (v > max) { max = v; best = debut; } } }
          const y0 = best * pas, y1 = (best + max) * pas, mid = (y0 + y1) / 2;
          const dans = [...document.querySelectorAll("body *")].filter((el) => { const r = el.getBoundingClientRect(); return r.top + scrollY <= mid && r.bottom + scrollY >= mid && r.width > 50; }).slice(-8)
            .map((el) => { const cs = getComputedStyle(el); return `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} h=${Math.round(el.getBoundingClientRect().height)} op=${cs.opacity} vis=${cs.visibility} bg=${cs.backgroundImage.slice(0, 40)} img=${el.tagName === "IMG" ? (el.complete && el.naturalWidth ? "ok" : "non chargée") : ""}`; });
          const imgs = [...document.querySelectorAll("img")].map((im) => `${im.complete && im.naturalWidth ? "chargée" : "NON chargée"} h=${Math.round(im.getBoundingClientRect().height)} ${String(im.getAttribute("src") ?? "").slice(0, 40)}`);
          const caches = [...document.querySelectorAll("section, [data-enter], [data-reveal]")].filter((el) => Number(getComputedStyle(el).opacity) < 0.05).length;
          const css = (sel) => { const el = document.querySelector(sel); if (!el) return sel + " absent"; const cs = getComputedStyle(el); return `${sel} h=${Math.round(el.getBoundingClientRect().height)} display=${cs.display} align-self=${cs.alignSelf} aspect=${cs.aspectRatio} pos=${cs.position} rows=${cs.gridTemplateRows}`; };
          let regle = false; try { for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (String(r.cssText).includes(".hero-split > .hero-copy")) regle = true; } catch (x) {} } } catch (x) {}
          dans.push(`règle hero chargée : ${regle}`, css("#hero > .wrap"), css("#hero .hero-text"), css("#hero .hero-copy"), css("#hero .hero-visual"), css("#hero .hero-visual img"));
          return { y0, y1, hauteur: document.documentElement.scrollHeight, dans, imgs, caches };
        });
        console.log(`  vide ${largeur}px : bande ${d.y0}-${d.y1} sur ${d.hauteur}, sections invisibles : ${d.caches}`); for (const x of d.dans) console.log("    ·", x); for (const x of d.imgs) console.log("    img", x);
        await ctx.close();
      } catch (e) { console.log("  diagnostic vide impossible :", String(e?.message ?? e).slice(0, 120)); }
    }
    try {
      const h = await (await fetch(`https://www.bingoo.fr/s/${a.slug}`, { signal: AbortSignal.timeout(20000) })).text();
      const manque = ["og:title", "og:description", "og:image", "description"].filter((n) => !new RegExp(`<meta (?:property|name)="${n}" content="[^"]+"`).test(h));
      if (manque.length) pbs.push(`balises de partage absentes : ${manque.join(", ")}`);
    } catch (e) { console.log("  adresse publique injoignable :", String(e?.message ?? e).slice(0, 80)); }
    if (pbs.length) {
      const r0 = resultats.resultats[0];
      r0.ok = false; r0.erreur = String((r0.erreur ? r0.erreur + " " : "") + "Page publique " + pbs.join(" ; ")).slice(0, 700);
    }
  }
  // 29 nov. 2026 : le parcours d'un vrai client, sur l'adresse publique du SaaS, à l'ordinateur puis au téléphone :
  // il crée un compte (adresse de démonstration, jamais comptée dans les inscriptions du membre ni écrite), arrive dans
  // l'application, et au téléphone rien ne déborde de l'écran. Le compte d'essai est supprimé juste après.
  if (!BLANC && !a.apercu && !a.attente_validation && !["site", "outil"].includes(a.spec?.type) && resultats?.resultats?.length) {
    const echecs = await parcoursClient(a);
    if (echecs.indisponible) {
      console.error("::error::Page publique indisponible sur ordinateur et téléphone");
      process.exitCode = 1;
      await q(`insert into admin_alertes (workspace_id, app_id, ecran, texte)
        values (${lit(a.workspace_id)}, ${lit(a.id)}, 'disponibilite', 'Page publique indisponible ou vide sur ordinateur et téléphone. Vérifier le SaaS publié.')
        on conflict (app_id, ecran) where traitee_at is null do nothing`);
    }
    if (echecs.compte) await q(`insert into admin_alertes (workspace_id, app_id, ecran, texte) values (${lit(a.workspace_id)}, ${lit(a.id)}, 'inscription', ${lit("Parcours client : " + echecs.compte)})`).catch(() => {});
    if (echecs.telephone && resultats.resultats?.length) { const r0 = resultats.resultats[0]; r0.ok = false; r0.erreur = String((r0.erreur ? r0.erreur + " " : "") + echecs.telephone).slice(0, 700); }
    console.log(`  parcours client : compte ${echecs.compte ? "✗" : "✓"} · téléphone ${echecs.telephone ? "✗" : "✓"}`);
    if (echecs.compte) console.log(`    ${echecs.compte}`);
  }
  // Un écran qui s'affiche bien mais trahit sa famille est aussi à reprendre
  const fid = fidelite(a.spec);
  for (const e of a.spec?.metier ? a.spec.ecrans ?? [] : []) { const m = liensMorts(e.code, a.spec); if (m.length) fid[e.id] = m.join(" "); }
  resultats.resultats = resultats.resultats.map((r) => r.ok && fid[r.id] ? { ...r, ok: false, erreur: fid[r.id] } : r);
  const ko = resultats.resultats.filter((r) => !r.ok);
  total++; if (ko.length) casses++;
  console.log(`${ko.length ? "✗" : "✓"} ${a.slug} (${a.spec?.nom}) : ${resultats.resultats.length - ko.length}/${resultats.ecrans} écrans bons en ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const r of ko) console.log(`    - ${r.id} : ${String(r.erreur ?? "").slice(0, 220)}`);
  // Boucle « œil » (1er déc. 2026) : un site qui marche est photographié section par section (ordinateur et téléphone),
  // les photos vont dans le stockage, et r/site-oeil les fait juger par un directeur artistique qui fait refaire les
  // sections faibles. Une fois par version ; jamais pour une modification en aperçu.
  // (seule la page publique compte ici : ses problèmes sont rangés sur le premier écran)
  // Un défaut de la page publique (contraste, débordement…) ne bloque plus l'équipe : c'est à elle de le corriger ;
  // seule une page qui ne s'affiche pas l'arrête
  const pagePublique = ko.find((r) => r.id === resultats.resultats[0]?.id);
  if (a.spec?.type === "site" && a.spec?.site?.oeil?.version === a.version) console.log("  œil : déjà passé sur cette version");
  if (!BLANC && !(pagePublique && /ne s.affiche pas|page blanche|plantage|erreur javascript|injoignable/i.test(String(pagePublique.erreur ?? ""))) && a.spec?.type === "site" && a.spec?.site?.page?.sections?.length && !a.apercu && a.spec?.site?.oeil?.version !== a.version) {
    try {
      const j = await oeil(a);
      // Nouveau tour de l'équipe : le site corrigé est repris tout de suite dans ce même passage (testé, puis regardé)
      if (j?.encore && (a._tours ?? 0) < 3) { const [n] = await q(`select id, workspace_id, slug, version, spec from saas_apps where id = ${lit(a.id)}`); if (n) apps.push({ ...n, _tours: (a._tours ?? 0) + 1 }); }
    } catch (e) { console.log("  œil impossible :", String(e?.message ?? e).slice(0, 160)); }
  }
  const qualite = await jouerContrat(a);
  // Ce qu'une vidéo pourra montrer de ce SaaS : relevé une fois par version livrable, avant l'écriture des scripts
  if (!BLANC && !a.apercu && a.spec?.type !== "site" && qualite?.resultats?.every((x) => x.ok !== false)) try {
    const [d] = await q(`select (demos->>'version')::int as v from saas_apps where id = ${lit(a.id)}`);
    if (d?.v !== a.version) { const { releverDemos } = await import("./ugc-demos.mjs"), l = await releverDemos({ spec: a.spec, navigateur: browser, appHtml }); await q(`update saas_apps set demos = ${lit(JSON.stringify({ version: a.version, liste: l }))}::jsonb where id = ${lit(a.id)} and version = ${Number(a.version)}`); console.log(`  démonstrations filmables : ${l.length}`); }
  } catch (e) { console.log("  démonstrations non relevées :", String(e?.message ?? e).slice(0, 160)); }
  // Envoi à Bingoo! (clé interne lue dans la base, jamais affichée) : enregistre le résultat et lance la réparation
  if (BLANC) continue;
  // Même contrat que le robot ouvert dans l'Atelier : le serveur transmet aussi les défauts visuels structurés.
  // Ainsi fermer la page ne peut jamais contourner le verrou visuel avant publication.
  const tous = resultats.resultats ?? [];
  const visuel = {
    debordements: tous.filter((x) => /débord|overflow/i.test(String(x.erreur ?? ""))),
    collisions: tous.filter((x) => /collision|chevauch/i.test(String(x.erreur ?? ""))),
    textesCoupes: tous.filter((x) => /texte coup|tronqu/i.test(String(x.erreur ?? ""))),
    contrastes: tous.filter((x) => /contraste|illisible/i.test(String(x.erreur ?? ""))),
  };
  const corps = JSON.stringify(a.apercu
    ? { workspace_id: a.workspace_id, app_id: a.id, passage: a.passage, resultats: tous, visuel }
    : { workspace_id: a.workspace_id, app_id: a.id, version: a.version, resultats: tous, visuel, ...(Array.isArray(mobile) ? { mobile } : {}), ...(qualite ? { qualite } : {}) });
  if (a.apercu) console.log("    (version d'aperçu d'une modification de l'atelier)");
  await q(`select net.http_post(url := 'https://${REF}.supabase.co/functions/v1/r/${a.apercu ? "saas-app-verif-brouillon" : "saas-app-verif"}', body := ${lit(corps)}::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-key', (select value from app_secrets where name = 'cron_key')), timeout_milliseconds := 60000)`);
}
await browser.close(); srv.close();
await verifierBlogs();
console.log(`Bilan : ${total} SaaS vérifiés, ${casses} avec au moins un écran à réparer`);
fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY || "/dev/null", `${total} SaaS vérifiés, ${casses} à réparer\n`);
