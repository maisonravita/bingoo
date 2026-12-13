// Captures réelles des écrans de l'espace (bureau, Mon activité) (build de production servi en local, session et réponses Supabase simulées).
// Données de démonstration seulement (missions marquées « simulation ») : aucune requête ne part vers la vraie base.
// Usage : npx vite build && node scripts/captures/ecrans.mjs [chemin-de-chrome] [dossier-de-sortie]
// JOURNAL=1 : écrit aussi les captures dans le journal (morceaux base64), lisibles sans télécharger d'artefact.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { readFileSync as lireFixture } from "node:fs";
// Accueil Explorer : extrait réel de explorer_reussites_v2 (13 déc. 2026), passé par la même logique que le serveur
const { build: esb } = await import("esbuild");
const sortieAccueil = join(process.cwd(), "node_modules", ".explorer-accueil.mjs");
await esb({ entryPoints: ["supabase/functions/_shared/explorer-accueil.ts"], bundle: true, format: "esm", platform: "node", outfile: sortieAccueil, logLevel: "error" });
const { rubriques: rubriquesExplorer, marches: marchesExplorer } = await import(sortieAccueil);
const accueilExplorer = { rubriques: rubriquesExplorer(JSON.parse(lireFixture(new URL("./explorer-lignes.json", import.meta.url))), "vendre", new Date("2026-12-13")),
  marches: marchesExplorer([{ categorie: "Immobilier", n: 21, en_croissance: 9, part_croissance: 43 }, { categorie: "Éducation et formation", n: 51, en_croissance: 20, part_croissance: 39 }, { categorie: "CRM et ventes", n: 100, en_croissance: 36, part_croissance: 36 }, { categorie: "Paie et RH", n: 23, en_croissance: 8, part_croissance: 35 }, { categorie: "Gestion de projet", n: 217, en_croissance: 67, part_croissance: 31 }, { categorie: "Réseaux sociaux et contenu", n: 287, en_croissance: 86, part_croissance: 30 }, { categorie: "Marketing et SEO", n: 299, en_croissance: 85, part_croissance: 28 }, { categorie: "Paiement et finance", n: 43, en_croissance: 11, part_croissance: 26 }]),
  verifie_le: "2026-12-07T06:30:13Z", total: 4528 };
// Serveur du build avec repli sur index.html (routes de l'application comme /explorer/activite)
async function servir(dossier) {
  const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
  const racine = join(process.cwd(), dossier);
  const srv = createServer(async (rq, rs) => {
    const ch = normalize(decodeURIComponent(new URL(rq.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
    let f = join(racine, ch), corps;
    try { corps = await readFile(f); } catch { f = join(racine, "index.html"); corps = await readFile(f); }
    rs.writeHead(200, { "content-type": T[extname(f)] ?? "application/octet-stream" }); rs.end(corps);
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${srv.address().port}`, fermer: () => srv.close() };
}
const req = createRequire(import.meta.url);
let pw; try { pw = req("playwright"); } catch { pw = await import("/tmp/pw/node_modules/playwright-core/index.mjs"); }
const { chromium } = pw;
const CHROME = process.argv[2] || undefined, SORTIE = process.argv[3] || "captures";
mkdirSync(SORTIE, { recursive: true });

const REF = "fbsjbnnmzazylmquzryo", WS = "11111111-1111-4111-8111-111111111111", USER = "22222222-2222-4222-8222-222222222222";
const ilya = (h) => new Date(Date.now() - h * 3600e3).toISOString(), dans = (h) => new Date(Date.now() + h * 3600e3).toISOString();
const user = { user_metadata: { first_name: "Jean" }, id: USER, aud: "authenticated", role: "authenticated", email: "demo@bingoo.fr", is_anonymous: false, app_metadata: { provider: "email" }, user_metadata: {}, created_at: ilya(500) };
const projet = { id: "p1", slug: "atelier-demo", statut: "pret", nom: "Atelier Démo", type: "site", pitch: "Création de sites vitrines pour les restaurants et commerces lyonnais, livrés en une semaine.", metier: "création de sites" };
const ws = { id: WS, name: "Atelier Démo", plan: "entrepreneur", onboarded: true, profile: { bilan_missions: true, mode: "explorer", type: "saas", objectif: "vendre" }, created_at: ilya(400), stripe_status: "active" };
const missions = [
  { id: "m1", kind: "prospection", objective: "5 restaurants à Lyon qui pourraient avoir besoin d'un site", state: "active", steps_done: 5, max_steps: 8, spent_eur: 0.41, max_eur: 1.16, ends_at: dans(60), simulated: true, created_at: ilya(3), updated_at: ilya(0.2),
    journal: [{ step: "propositions", ok: true, text: "3 messages de prospection prêts, en attente de ta validation (rien n'est envoyé) ; 1 sans e-mail public, à contacter autrement." }],
    results: { prospects: [
      { nom: "Le Bouchon des Pentes", ville: "Lyon", besoin: "pas de site internet trouvé", source: "https://annuaire.example/bouchon", tarif: { prix: 990, repere: false } },
      { nom: "Trattoria Saône", ville: "Lyon", besoin: "présent seulement sur instagram.com", source: "https://annuaire.example/trattoria", tarif: { prix: 990, repere: false } },
      { nom: "Maison Brioche", ville: "Lyon", besoin: "site existant, refonte possible", source: "https://maison-brioche.example", tarif: { prix: 890, repere: true } }],
      demandes: [
        { fournisseur: "Le Bouchon des Pentes", contact: "contact@bouchon.example", objet: "Un site pour Le Bouchon des Pentes", message: "Bonjour,\nje crée des sites pour les restaurants lyonnais. Je peux vous montrer une démonstration à votre nom, sans engagement…", statut: "a_valider", type: "prospection" },
        { fournisseur: "Trattoria Saône", contact: null, objet: "Votre site, au-delà d'Instagram", message: "Bonjour,\nvotre page Instagram donne envie ; un site permettrait aussi de réserver en ligne…", statut: "a_valider", type: "prospection" },
        { fournisseur: "Maison Brioche", contact: "bonjour@brioche.example", objet: "Refonte de votre site", message: "Bonjour,\nune version plus rapide et lisible sur téléphone de votre site est possible…", statut: "validee" }] } },
  { id: "m2", kind: "radar", objective: "Appels d'offres nettoyage en Île-de-France", state: "pause", steps_done: 2, max_steps: 8, spent_eur: 0.04, max_eur: 1.16, ends_at: dans(30), simulated: true, created_at: ilya(26), updated_at: ilya(5),
    journal: [{ step: "classer", ok: true, text: "4 signaux classés : 2 à regarder en priorité." }],
    results: { signaux: [{ title: "Nettoyage des locaux d'une mairie (78)", company: "Ville de Versailles", why: "Échéance dans 12 jours", url: "https://marches.example/1" }] } },
  { id: "m3", kind: "fournisseurs", objective: "200 t-shirts brodés, budget 2 000 €", state: "terminee", steps_done: 5, max_steps: 8, spent_eur: 0.52, max_eur: 1.16, ends_at: null, simulated: true, created_at: ilya(70), updated_at: ilya(48),
    journal: [{ step: "bilan", ok: true, text: "Bilan prêt : 3 fournisseurs comparés." }],
    results: { fournisseurs: [{ nom: "Textil Brod Porto", pays: "Portugal", prix_unitaire: 6.9, moq: 100, delai_jours: 15, source: "https://fournisseur.example/porto" }] } },
];
const compteur = { offre: "entrepreneur", enveloppe_eur: 5.8, depense_eur: 2.03, recharges_eur: 0, utilise_pct: 35, repart_le: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 1)).toISOString().slice(0, 10),
  missions: { comprises: true, plafond_par_mission_eur: 1.16, duree_max_heures: 72, actives_max: 3, actives: 1, en_pause: 1, terminees_ce_mois: 1, cout_ce_mois_eur: 0.97 } };

const { url, fermer } = await servir("dist");
const navig = await chromium.launch({ executablePath: CHROME });
for (const [nom, vue] of [["ordinateur", { viewport: { width: 1440, height: 1000 } }], ["telephone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const ctx = await navig.newContext({ ...vue, locale: "fr-FR" });
  await ctx.addInitScript(([ref, session]) => localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(session)),
    [REF, { access_token: "demo", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "demo", user }]);
  await ctx.route(`https://${REF}.supabase.co/**`, (r) => {
    const u = new URL(r.request().url()), p = u.pathname; if (process.env.TRACE) console.log("→", r.request().method(), p);
    const rep = (body) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (p.startsWith("/auth/v1/user")) return rep(user);
    if (p.startsWith("/auth/v1/")) return rep({ access_token: "demo", refresh_token: "demo", expires_in: 3600, user });
    if (p === "/rest/v1/workspaces") return rep([ws]);
    if (p === "/rest/v1/mingoo_missions_v2") return rep(missions);
    if (p === "/rest/v1/saas_apps") return rep([projet]);
    if (p === "/functions/v1/v/connecteurs") return rep({ connecteurs: [{ id: "gmail", nom: "Gmail", connecte: true }] });
    if (p.startsWith("/storage/v1/object/public/")) return r.continue(); // images publiques (le ciel de Bingoo!)
    if (p === "/functions/v1/v/explorer-accueil") return rep(accueilExplorer);
    if (p === "/functions/v1/v/compteur") return rep(compteur);
    if (p === "/functions/v1/r/credits") return rep({ solde: 120 });
    if (p.startsWith("/rest/v1/rpc/")) return rep(null);
    return rep([]);
  });
  for (const [ecran, titre] of [["bureau", "Mon entreprise"], ["decouvrir", "Explorer"], ["activite", "Mon activité"]]) {
    const page = await ctx.newPage();
    const erreurs = []; page.on("pageerror", (e) => erreurs.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_/.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    if (ecran === "bureau") await page.addInitScript(() => localStorage.setItem("bingoo-bureau-visite", "1"));
    await page.goto(`${url}/explorer/${ecran}`, { waitUntil: "networkidle" });
    try { await page.getByText(titre).first().waitFor({ timeout: 25000 }); }
    catch (e) { await page.screenshot({ path: `${SORTIE}/echec-${ecran}-${nom}.png` }); console.log("ÉCHEC", ecran, nom, "URL", page.url(), "texte", (await page.evaluate(() => document.body.innerText)).slice(0, 200), erreurs); process.exitCode = 1; await page.close(); continue; }
    await page.waitForTimeout(1500);
    const f = `${SORTIE}/${ecran}-${nom}.png`;
    await page.screenshot({ path: f, fullPage: true });
    console.log(ecran, nom, erreurs.length ? `erreurs : ${erreurs.join(" | ")}` : "aucune erreur");
    if (process.env.JOURNAL) { const b64 = (await page.screenshot({ type: "jpeg", quality: 60, fullPage: true })).toString("base64"); for (let i = 0, n = 0; i < b64.length; i += 4000, n++) console.log(`CAPTURE ${ecran}-${nom} ${String(n).padStart(3, "0")} ${b64.slice(i, i + 4000)}`); }
    await page.close();
  }
  await ctx.close();
}
await navig.close(); fermer();
