// Captures réelles des écrans de l'espace (bureau, Mon activité) (build de production servi en local, session et réponses Supabase simulées).
// Données de démonstration seulement (missions marquées « simulation ») : aucune requête ne part vers la vraie base.
// Usage : npx vite build && node scripts/captures/ecrans.mjs [chemin-de-chrome] [dossier-de-sortie]
// JOURNAL=1 : écrit aussi les captures dans le journal (morceaux base64), lisibles sans télécharger d'artefact.
import { zipSync, strToU8 } from "fflate";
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
const { pourToi: pourToiExplorer } = await import(sortieAccueil);
const accueilExplorer = { rubriques: [pourToiExplorer(JSON.parse(lireFixture(new URL("./explorer-pour-toi.json", import.meta.url)))), ...rubriquesExplorer(JSON.parse(lireFixture(new URL("./explorer-lignes.json", import.meta.url))), "vendre", new Date("2026-12-13"))],
  marches: marchesExplorer([{ categorie: "Immobilier", n: 21, en_croissance: 9, part_croissance: 43 }, { categorie: "Éducation et formation", n: 51, en_croissance: 20, part_croissance: 39 }, { categorie: "CRM et ventes", n: 100, en_croissance: 36, part_croissance: 36 }, { categorie: "Paie et RH", n: 23, en_croissance: 8, part_croissance: 35 }, { categorie: "Gestion de projet", n: 217, en_croissance: 67, part_croissance: 31 }, { categorie: "Réseaux sociaux et contenu", n: 287, en_croissance: 86, part_croissance: 30 }, { categorie: "Marketing et SEO", n: 299, en_croissance: 85, part_croissance: 28 }, { categorie: "Paiement et finance", n: 43, en_croissance: 11, part_croissance: 26 }]),
  filtres: { categories: ["Gestion de projet", "Réseaux sociaux et contenu", "Marketing et SEO", "IA et automatisation", "CRM et ventes"], pays: ["US", "IN", "FR", "GB", "CA", "DE"] },
  verifie_le: "2026-12-07T06:30:13Z", total: 4515 };
// Réponses publiques simulées à partir de références de la fixture Explorer.
const vitrineAccueil = JSON.parse(lireFixture(new URL("./explorer-lignes.json", import.meta.url))).slice(0, 3).map(s => ({ nom: s.nom, domaine: s.domaine, categorie: s.categorie, pitch_fr: { fait: s.fait }, description: s.fait, image: s.vignette, succes: { type: "revenu_verifie", revenu_30j: s.revenu_30j } }));
const ficheExplorer = JSON.parse(lireFixture(new URL("./explorer-fiche.json", import.meta.url)));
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
const user = { id: USER, aud: "authenticated", role: "authenticated", email: "demo@bingoo.fr", is_anonymous: false, app_metadata: { provider: "email" }, user_metadata: { first_name: "Jean" }, created_at: ilya(500) };
// Projet réel de test de Bingoo! (Minuta, en ligne) : l'aperçu montre son vrai site
const projet = { spec: { nom: "Minuta", ecrans: [], collections: [] }, id: "p1", slug: "minuta-4i3p", statut: "pret", nom: "Minuta", type: "saas", pitch: "Minuta affiche vos vrais créneaux libres sur une page de réservation. Vos clients réservent seuls et reçoivent un rappel.", metier: null };
const ws = { id: WS, name: "Minuta", plan: "entrepreneur", onboarded: true, profile: { bilan_missions: true, mode: "explorer", type: "saas", objectif: "vendre" }, created_at: ilya(400), stripe_status: "active" };
const missions = [
  { id: "m1", kind: "prospection", objective: "5 salons de coiffure à Lyon sans réservation en ligne", state: "pause", steps_done: 5, max_steps: 8, spent_eur: 0.41, max_eur: 1.16, ends_at: dans(60), simulated: true, created_at: ilya(3), updated_at: ilya(0.2),
    journal: [{ step: "propositions", ok: true, text: "3 messages de prospection prêts, en attente de ta validation (rien n'est envoyé) ; 1 sans e-mail public, à contacter autrement." }],
    results: { prospects: [
      { nom: "Salon Lumière", ville: "Lyon 6e", besoin: "réservations seulement par téléphone", source: "https://annuaire.example/lumiere" },
      { nom: "L'Atelier des Pentes", ville: "Lyon 1er", besoin: "agenda papier, pas de rappel SMS", source: "https://annuaire.example/pentes" },
      { nom: "Coiffure Confluence", ville: "Lyon 2e", besoin: "réservation en ligne payante chez un concurrent", source: "https://coiffure-confluence.example" }],
      demandes: [
        { fournisseur: "Salon Lumière", contact: "contact@salonlumiere.example", objet: "Vos clientes réservent seules, même la nuit", message: "Bonjour,\nMinuta affiche vos vrais créneaux libres sur une page de réservation…", statut: "a_valider", type: "prospection" },
        { fournisseur: "L'Atelier des Pentes", contact: null, objet: "Fini les rendez-vous oubliés", message: "Bonjour,\nun rappel envoyé la veille réduit les rendez-vous manqués…", statut: "a_valider", type: "prospection" },
        { fournisseur: "Coiffure Confluence", contact: "bonjour@confluence.example", objet: "Une réservation en ligne sans commission", message: "Bonjour,\nvous payez une commission sur chaque réservation…", statut: "validee", type: "prospection" }] } },
  { id: "m2", kind: "opportunites", objective: "Métiers qui passent à la réservation en ligne en 2026", state: "active", steps_done: 3, max_steps: 8, spent_eur: 0.18, max_eur: 1.16, ends_at: dans(300), simulated: true, created_at: ilya(26), updated_at: ilya(5),
    journal: [{ step: "classer", ok: true, text: "4 pistes classées : 2 à regarder en priorité." }],
    results: { opportunites: [{ titre: "Les kinésithérapeutes adoptent la réservation en ligne", score: 82, source: "https://exemple-etude.fr/kine-reservation" }, { titre: "Toiletteurs pour animaux : agendas encore papier", score: 64, source: "https://exemple-etude.fr/toilettage" }] } },
  { id: "m3", kind: "publicites", objective: "3 annonces Meta pour Minuta auprès des salons", state: "terminee", steps_done: 6, max_steps: 6, spent_eur: 0.33, max_eur: 1.16, ends_at: null, simulated: true, created_at: ilya(70), updated_at: ilya(48),
    journal: [{ step: "bilan", ok: true, text: "3 annonces prêtes à exporter." }],
    results: {
      pubs_vues: [{ marque: "Planity", accroche: "Réservez votre coiffeur en ligne, 24h/24", format: "image", plateforme: "Facebook", depuis: "2026-10-02", source: "https://www.facebook.com/ads/library/" }, { marque: "Salonkee", accroche: "Le logiciel qui remplit votre agenda", format: "vidéo", plateforme: "Instagram", depuis: "2026-11-15", source: "https://www.facebook.com/ads/library/" }],
      pubs: [
        { accroche: "Vos clientes réservent seules", texte: "Fini les appels pendant une coupe : vos clientes prennent rendez-vous en ligne, même la nuit.", visuel: "Une coiffeuse au travail, un téléphone posé avec l'agenda rempli", audience: "Gérants de salons de coiffure, France, 25-55 ans", appel: "En savoir plus" },
        { accroche: "Moins de rendez-vous oubliés", texte: "Un rappel par SMS la veille : moins de fauteuils vides, plus de chiffre.", visuel: "Un fauteuil vide qui se remplit, en deux images", audience: "Instituts et barbiers, 30 km autour de Lyon", appel: "S'inscrire" },
        { accroche: "Sans commission, à 19 € par mois", texte: "Un prix fixe, sans pourcentage sur vos prestations. Essai gratuit 14 jours.", visuel: "Le prix en grand sur fond uni", audience: "Indépendants de la beauté", appel: "Essayer" },
      ] } },
];
const compteur = { offre: "entrepreneur", enveloppe_eur: 5.8, depense_eur: 2.03, recharges_eur: 0, utilise_pct: 35, repart_le: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 1)).toISOString().slice(0, 10),
  missions: { comprises: true, plafond_par_mission_eur: 1.16, duree_max_heures: 72, actives_max: 3, actives: 1, en_pause: 1, terminees_ce_mois: 1, cout_ce_mois_eur: 0.97 } };

const { url, fermer } = await servir("dist");
const navig = await chromium.launch({ executablePath: CHROME });
// « premierpas » : un compte gratuit tout neuf (ni projet, ni mission, ni prénom), comme la capture de Jean du 13 déc.
let vide = false;
for (const [nom, vue] of [["ordinateur", { viewport: { width: 1440, height: 1000 } }], ["portable", { viewport: { width: 1440, height: 722 } }], ["telephone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const ctx = await navig.newContext({ ...vue, locale: "fr-FR" });
  await ctx.addInitScript(([ref, session]) => {
    if (location.pathname === "/" && (!location.hash || location.hash === "#/") && !new URLSearchParams(location.search).has("reprise-v7")) localStorage.removeItem(`sb-${ref}-auth-token`);
    else localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(session));
  },
    [REF, { access_token: "demo", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "demo", user }]);
  let scenario, wsPrepare = true, appelsIA = 0, appelsCatalogue = 0, domainesDemandes = [];
  await ctx.route(`https://${REF}.supabase.co/**`, (r) => {
    const u = new URL(r.request().url()), p = u.pathname; if (process.env.TRACE) console.log("→", r.request().method(), p);
    const rep = (body) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (p === "/functions/v1/v/export" && r.request().method() === "POST") {
      const b = r.request().postDataJSON();
      if (b.app_id !== projet.id || b.workspace_id !== WS) return r.fulfill({ status: 400 });
      return r.fulfill({ contentType: "application/octet-stream", body: Buffer.from(zipSync({ "projet.json": strToU8(JSON.stringify(projet)) })) });
    }
    if (p.startsWith("/auth/v1/user")) return rep(user);
    if (p.startsWith("/auth/v1/")) return rep({ access_token: "demo", refresh_token: "demo", expires_in: 3600, user });
    if (p === "/rest/v1/workspaces") {
      if (r.request().method() === "PATCH") { if (r.request().postDataJSON()?.onboarded === true) wsPrepare = true; return rep([]); }
      return rep([{ ...ws, onboarded: wsPrepare }]);
    }
    if (p === "/rest/v1/dossiers_projet") return rep(vide ? [] : [{ id: "6e8de17c-6f5b-478b-ab46-3bb59cbf76e0", origine: "explorer", reference: "redak.io", concept: "Une équipe qui écrit, illustre et anime le LinkedIn des indépendants français.", clientele: "Consultants et coachs indépendants", fonctionnalites: "", ecrans: "", tarifs: "29 € par mois, sans engagement", differenciation: "Pensé pour les indépendants français", app_id: "a1", created_at: "2026-12-14T22:25:08Z" }]);
    if (p === "/rest/v1/mingoo_missions_v2") return rep(vide ? [] : missions);
    if (p === "/rest/v1/saas_apps" && u.searchParams.get("id")) return rep({ ...projet, id: "a1", statut: "pret", spec: { nom: "Plume", couleur: "#4338CA", pitch: "Plume écrit, illustre et programme les posts LinkedIn des indépendants.", slogan: "Ton LinkedIn tenu sans y passer tes soirées", cible: "Consultants et coachs indépendants", formules: [{ nom: "Solo", prix: 29 }], atouts: [{ titre: "Posts écrits avec ta voix", texte: "Plume apprend ton style à partir de tes anciens posts." }, { titre: "Visuels prêts à publier", texte: "Chaque post arrive avec son visuel." }, { titre: "Programmation automatique", texte: "Tes posts partent aux meilleures heures." }], faq: [{ q: "Puis-je relire avant publication ?", r: "Oui, rien ne part sans ton accord." }] } });
    if (p === "/rest/v1/rpc/saas_mes_suivis") return rep(vide ? { saas: [], categories: [], fil: [] } : { saas: [{ id: "s1", nom: "Taplio", domaine: "taplio.com" }, { id: "s2", nom: "Supergrow", domaine: "supergrow.ai" }], categories: [], fil: [
      { at: "2026-12-14T09:00:00Z", type: "prix_hausse", avant: "39 €", apres: "49 €", nom: "Taplio", domaine: "taplio.com" },
      { at: "2026-12-11T09:00:00Z", type: "gratuit_ajoute", nom: "Supergrow", domaine: "supergrow.ai" },
      { at: "2026-12-08T09:00:00Z", type: "recrute_debut", apres: "2", nom: "Taplio", domaine: "taplio.com" }] });
    if (p === "/rest/v1/dossier_decisions") return rep(vide ? [] : [
      { id: "d2", texte: "Nom retenu : Plume, pour éviter toute confusion avec la référence.", auteur: "ia", created_at: "2026-12-15T07:40:00Z" },
      { id: "d1", texte: "Prix de lancement à 29 € par mois, sans engagement.", auteur: "membre", created_at: "2026-12-14T22:30:00Z" }]);
    if (p === "/rest/v1/saas_apps") { const n = vide ? 0 : 1; return r.request().method() === "HEAD" ? r.fulfill({ status: 200, headers: { "content-range": `*/${n}`, "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" }, body: "" }) : r.fulfill({ status: 200, contentType: "application/json", headers: { "content-range": `0-${n - 1}/${n}`, "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" }, body: JSON.stringify(vide ? [] : [projet]) }); }
    if (p === "/functions/v1/v/connecteurs") return rep({ connecteurs: [
      { id: "gmail", nom: "Gmail", statut: "disponible", connecte: false, mingoo: "Envoie depuis ta boîte les messages que tu as validés." },
      { id: "outlook", nom: "Outlook", statut: "disponible", connecte: false, mingoo: "Envoie depuis ta boîte les messages que tu as validés." },
      { id: "webhook", nom: "Zapier, Make, n8n ou ton serveur", statut: "disponible", connecte: false, mingoo: "Prévient ton outil à chaque demande reçue ou fiche modifiée dans tes projets." },
      { id: "slack", nom: "Slack, Google Chat, Teams", statut: "disponible", connecte: true, mingoo: "Poste un message à chaque événement de tes projets." },
      { id: "airtable", nom: "Airtable", statut: "disponible", connecte: false, mingoo: "Ajoute une ligne à chaque demande reçue." },
      { id: "meta_ads", nom: "Meta Ads (Facebook, Instagram)", statut: "bientot", connecte: false, mingoo: "Lancer et piloter tes campagnes dans ton budget.", blocage: "revue de l'application et vérification d'entreprise par Meta." },
      { id: "google_ads", nom: "Google Ads", statut: "bientot", connecte: false, mingoo: "Lancer et piloter tes campagnes.", blocage: "accès de base à l'API Google Ads." }] });
    if (p === "/functions/v1/o/status") return rep({ google: false, microsoft: true });
    if (p.startsWith("/storage/v1/object/public/")) return r.continue(); // images publiques (le ciel de Bingoo!)
    if (p === "/functions/v1/v/explorer-accueil") return rep(accueilExplorer);
    if (p === "/functions/v1/a/stream" || p === "/functions/v1/v/explorer") { appelsIA++; return rep({}); }
    if (p === "/functions/v1/v/explorer-fiche") {
      if (scenario === "entree-v7") {
        const d = r.request().postDataJSON()?.domaine;
        domainesDemandes.push(d);
        if (d !== ficheExplorer.domaine) return r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "Entreprise introuvable." }) });
      }
      return rep(ficheExplorer);
    }
    // L'aperçu réel du projet (Minuta, public) : lu sur la vraie base avec la clé publique, sans le faux jeton de la démo
    if (p === "/rest/v1/rpc/saas_app_public") { const h = r.request().headers(); return r.continue({ headers: { ...h, authorization: `Bearer ${h.apikey}` } }); }
    if (p === "/functions/v1/v/compteur") return rep(vide ? { ...compteur, enveloppe_eur: 0.04, depense_eur: 0, utilise_pct: 0, missions: { comprises: false } } : compteur);
    if (p === "/functions/v1/r/saas-app-reglages" && r.request().method() === "POST") {
      const b = r.request().postDataJSON();
      if (b.quoi === "resultats-bureau" && b.app_id === "a1" && b.workspace_id === WS)
        return rep(scenario === "resultats" ? { etat: "ok", euros: 87, clients: 3, date: "2026-12-15T08:30:00Z" } : { etat: "absente" });
    }
    if (p === "/functions/v1/r/credits") return rep({ solde: 120 });
    if (p === "/rest/v1/rpc/saas_valider_idee") {
      appelsCatalogue++;
      const q = r.request().postDataJSON()?.p_texte;
      if (q === "échec de simulation") return r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Catalogue indisponible" }) });
      if (q === "marché inconnu") return rep({ concurrents: 0, avec_revenu: 0, applis: 0, top: [], top_applis: [] });
      return rep({ concurrents: 12, avec_revenu: 4, mrr_1000: 3, mrr_median: 3500, prix_median: 25, croissance_mediane: 7, facile_median: 70, applis: 0, applis_recettes: 0, verrouille: true, mots: ["réservation", "coiffeurs"], top: [{ id: "calendesk", nom: ficheExplorer.nom, domaine: ficheExplorer.domaine, description: ficheExplorer.fait, mrr: 9999999 }], top_applis: [] });
    }
    if (p === "/rest/v1/rpc/saas_compte_public") return rep(4515);
    if (p === "/rest/v1/rpc/saas_decouvrir") return rep({ clairs: nom === "portable" ? [] : vitrineAccueil, total: 4515 });
    if (p.startsWith("/rest/v1/rpc/")) return rep(null);
    return rep([]);
  });
  for (const [ecran, titre] of [["analyse-v7", "Ton idée, face au marché."], ["entree-v7", "Crée ta version d’un business qui marche déjà."], ["accueil-v7", "Crée ta version d’un business qui marche déjà."], ["assistance", "Mon abonnement"], ["transfert", "Explorer"], ["confidentialite", "Business Lens pour Chrome"], ["resultats", "Revenu mensuel récurrent"], ["sans-source", "Source non connectée"], ["reglages-saas", "Télécharger le ZIP"], ["bureau", "Bureau Mingoo"], ["decouvrir", "Explorer"], ["fiche", "Explorer"], ["integrations", "Ta boîte mail"], ["activite", "Mon activité"], ["premierpas", "Je suis Mingoo"], ["visiteur", "Ton idée"], ["integrationsvide", "Ta boîte mail"], ["recherche", "Bureau Mingoo"], ["ads", "Mon activité"]]) {
    const bilan = ["resultats", "sans-source"].includes(ecran);
    if (process.env.BILAN && !bilan) continue;
    if (process.env.ECRAN && !process.env.ECRAN.split(",").includes(ecran)) continue;
    if (process.env.ASSISTANCE_SEULE && ecran !== "assistance") continue;
    scenario = ecran;
    vide = ecran === "premierpas" || ecran === "visiteur" || ecran === "integrationsvide";
    const page = await ctx.newPage();
    const erreurs = []; page.on("pageerror", (e) => erreurs.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_/.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    if (bilan || ecran === "bureau" || ecran === "recherche" || vide) await page.addInitScript(() => localStorage.setItem("bingoo-bureau-visite", "1"));
    if (ecran === "visiteur") await page.addInitScript(() => localStorage.setItem("bingoo-idee", JSON.stringify({ texte: "Un site pour mon salon de coiffure à Nantes, avec la prise de rendez-vous", type: "site", at: Date.now() })));
    if (ecran === "tarifs") await page.addInitScript((ref) => localStorage.removeItem(`sb-${ref}-auth-token`), REF);
    if (vide) await page.addInitScript(([ref, session]) => localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(session)),
      [REF, { access_token: "demo", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "demo", user: { ...user, email: "khjiguvyu@gmail.com", user_metadata: {} } }]);
    await page.goto(ecran === "assistance" ? `${url}/abonnement` : ecran === "confidentialite" ? `${url}/#/confidentialite` : ["tarifs", "accueil-v7", "entree-v7"].includes(ecran) ? `${url}/` : `${url}/explorer/${["fiche", "transfert"].includes(ecran) ? "decouvrir" : ecran === "analyse-v7" ? "valider" : ecran === "integrationsvide" ? "integrations" : bilan || ecran === "recherche" ? "bureau" : ecran === "ads" ? "activite" : vide ? "bureau" : ecran}`, { waitUntil: "networkidle" });
    try { await page.getByText(titre).first().waitFor({ timeout: 25000 }); }
    catch (e) { await page.screenshot({ path: `${SORTIE}/echec-${ecran}-${nom}.png` }); console.log("ÉCHEC", ecran, nom, "URL", page.url(), "texte", (await page.evaluate(() => document.body.innerText)).slice(0, 200), erreurs); process.exitCode = 1; await page.close(); continue; }
    await page.waitForTimeout(1500);
    if (["fiche", "transfert"].includes(ecran)) { await page.getByText("Voir la fiche").first().click(); await page.getByText("Analyser cette entreprise").waitFor({ timeout: 15000 }); await page.waitForTimeout(2500); }
    if (ecran === "transfert") {
      await page.getByText("Trouver mes premiers clients", { exact: true }).click();
      await page.waitForFunction(() => [...document.querySelectorAll("textarea")].some(t => t.value.startsWith("Trouve mes 5 premiers clients")), null, { timeout: 10000 });
      await page.waitForTimeout(600);
      if (await page.getByRole("dialog", { name: "Visite du bureau" }).isVisible()) throw new Error("Visite superposée au transfert");
    }
    // Palette Ctrl+K : ouverte au clavier, avec une recherche tapée (« inté » doit proposer Intégrations)
    if (ecran === "recherche") { await page.keyboard.press("Control+k"); await page.keyboard.type("inté"); await page.getByText("Intégrations").last().waitFor({ timeout: 8000 }); await page.waitForTimeout(600); }
    if (ecran === "ads") { const carte = page.locator("article", { hasText: "3 annonces Meta" }).first(); await carte.getByText("Voir les résultats").click(); await page.getByText("Tes 3 publicités").waitFor({ timeout: 8000 }); await carte.scrollIntoViewIfNeeded(); await page.waitForTimeout(600); }
    if (ecran === "tarifs") { await page.getByText("Choisir Entrepreneur").first().scrollIntoViewIfNeeded(); await page.waitForTimeout(800); }
    if (bilan) {
      const zone = page.getByText(titre).first();
      await zone.evaluate(el => el.scrollIntoView({ block: "center" }));
      if (ecran === "sans-source" && await page.getByText("Clients actifs", { exact: true }).count()) throw new Error("Chiffres sans source");
      if (ecran === "resultats") await page.getByText(/87,00.€/).first().waitFor();
    }
    if (ecran === "confidentialite") await page.getByText(titre).first().evaluate(el => el.scrollIntoView());
    if (ecran === "analyse-v7") {
      appelsIA = 0; appelsCatalogue = 0;
      await page.getByLabel("Ton idée originale").fill("Un logiciel de réservation pour les coiffeurs à domicile");
      if (appelsCatalogue) throw new Error("Recherche lancée sans clic");
      await page.waitForTimeout(300);
    }
    if (ecran === "entree-v7") {
      await page.getByRole("textbox", { name: "Ton idée ou le lien d’un SaaS" }).fill("https://www.calendesk.com/tarifs");
      if (await page.getByRole("button", { name: "Un SaaS", exact: true }).getAttribute("aria-pressed") !== "true") throw new Error("Adresse non reconnue");
      await page.waitForTimeout(300);
    }
    const plein = !["entree-v7", "analyse-v7"].includes(ecran) && !bilan && ecran !== "confidentialite" && ecran !== "fiche" && ecran !== "recherche" && ecran !== "tarifs";
    const f = `${SORTIE}/${ecran}-${nom}.png`;
    if (["accueil-v7", "entree-v7", "analyse-v7", "premierpas", "bureau", "activite", "ads", "decouvrir", "fiche", "transfert"].includes(ecran)) {
      const excedent = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (excedent > 1) {
        console.error(ecran, nom, "débordement horizontal", excedent);
        process.exitCode = 1;
      }
    }
    await page.screenshot({ path: f, fullPage: plein });
    console.log(ecran, nom, erreurs.length ? `erreurs : ${erreurs.join(" | ")}` : "aucune erreur");
    if (process.env.JOURNAL) { const b64 = (await page.screenshot({ type: "jpeg", quality: 60, fullPage: plein })).toString("base64"); for (let i = 0, n = 0; i < b64.length; i += 4000, n++) console.log(`CAPTURE ${ecran}-${nom} ${String(n).padStart(3, "0")} ${b64.slice(i, i + 4000)}`); }
    if (ecran === "accueil-v7") {
      if (erreurs.length) throw new Error("Erreur JS sur l’accueil : " + erreurs.join(" | "));
      await page.getByText(/4[\s\u202f]515 SaaS et applications à explorer/).waitFor();
      const champ = page.getByRole("textbox", { name: "Ton idée ou le lien d’un SaaS" });
      await page.getByRole("button", { name: "Exemples", exact: true }).click();
      const section = page.locator("#parcours-v7");
      const piste = section.locator("article").first().locator("..");
      await section.locator("img").evaluateAll(images => Promise.all(images.map(i => i.decode())));
      if (nom === "portable" && await section.getByText("Revenu vérifié").count()) throw new Error("Revenu affiché sans source");
      await section.getByRole("button", { name: "Suspendre le défilement" }).click();
      await section.screenshot({ path: `${SORTIE}/affiches-v7-${nom}.jpg`, quality: 87 });
      if (nom === "ordinateur") {
        await page.mouse.move(0, 0);
        await section.getByRole("button", { name: "Démarrer le défilement" }).click();
        await page.waitForFunction(el => el.scrollLeft > 100, await piste.elementHandle(), { timeout: 9500 });
        await section.getByRole("button", { name: "Suspendre le défilement" }).click();
      } else await section.getByRole("button", { name: "SaaS suivant" }).click();
      await page.waitForFunction(el => el.scrollLeft > 100, await piste.elementHandle());
      await section.getByRole("button", { name: "Lancer ma version de LLM Gateway" }).click();
      await page.getByRole("heading", { name: "Crée ton compte" }).waitFor();
      const choix = await page.evaluate(() => JSON.parse(localStorage.getItem("bingoo-depart")));
      if (choix?.entree?.texte !== "llmgateway.io" || choix.entree.type !== "adresse" || !page.url().includes("/explorer/decouvrir")) throw new Error("SaaS choisi perdu");
      await page.getByRole("link", { name: "Retour au site" }).click();
      await champ.fill("Un CRM pour artisans");
      await page.getByRole("button", { name: "Inspire-moi" }).click();
      await page.getByRole("button", { name: "Trouver des idées", exact: true }).waitFor();
      await page.getByRole("button", { name: "Mon idée", exact: true }).click();
      await champ.fill("Un outil de réservation pour les coiffeurs");
      await page.getByRole("button", { name: "Commencer", exact: true }).click();
      await page.getByRole("heading", { name: "Crée ton compte" }).waitFor();
      const attente = await page.evaluate(() => JSON.parse(localStorage.getItem("bingoo-depart")));
      if (attente?.entree?.texte !== "Un outil de réservation pour les coiffeurs" || !page.url().includes("/explorer/valider")) throw new Error("L'idée ou sa destination est perdue avant inscription");
      await page.getByRole("link", { name: "Retour au site" }).click();
      await page.getByRole("heading", { name: titre }).waitFor();
      await page.getByRole("button", { name: "Explorer les business", exact: true }).click();
      await page.getByRole("heading", { name: "Crée ton compte" }).waitFor();
      if (!page.url().includes("/explorer/decouvrir")) throw new Error("La destination Explorer est perdue");
      await page.getByRole("link", { name: "Retour au site" }).click();
      await page.getByRole("heading", { name: titre }).waitFor();
      await page.locator("summary").filter({ hasText: "Comment ça marche" }).click();
      await page.getByRole("button", { name: "Découvrir le connecteur" }).click();
      await page.getByRole("heading", { name: "Crée ton compte" }).waitFor();
      if (!page.url().includes("/explorer/connecteur")) throw new Error("La destination Connecteur est perdue");
      console.log("Accueil V7 : saisie, choix, inscription, retour et destination Explorer OK");
    }
    if (ecran === "entree-v7") {
      appelsIA = 0; domainesDemandes = [];
      const champ = page.getByRole("textbox", { name: "Ton idée ou le lien d’un SaaS" });
      const attente = () => page.evaluate(() => JSON.parse(localStorage.getItem("bingoo-depart")));
      const accueil = async () => { await page.goto(url + "/", { waitUntil: "networkidle" }); await page.getByRole("heading", { name: titre }).waitFor(); };
      const inscrire = async () => {
        await page.getByRole("heading", { name: "Crée ton compte" }).waitFor();
        await page.getByLabel("Ton e-mail").fill("demo@bingoo.fr");
        await page.getByLabel("Mot de passe", { exact: true }).fill("simulation123!");
        await page.getByRole("button", { name: "Créer mon compte", exact: true }).click();
      };
      const captureSuite = async (id) => {
        await page.waitForTimeout(600);
        const excedent = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (excedent > 1) throw new Error(id + " : débordement horizontal");
        await page.screenshot({ path: `${SORTIE}/${id}-${nom}.png` });
        if (await attente()) throw new Error(id + " : entrée non consommée");
      };
      await champ.fill("https://www.calendesk.com/tarifs?secret=non");
      await page.getByRole("button", { name: "Voir la fiche", exact: true }).click();
      await page.getByRole("heading", { name: "Crée ton compte" }).waitFor();
      if ((await attente())?.entree?.texte !== ficheExplorer.domaine) throw new Error("Domaine non conservé ou paramètres privés gardés");
      await inscrire();
      await page.getByRole("dialog", { name: "Fiche de Calendesk" }).waitFor({ timeout: 15000 });
      if (!domainesDemandes.includes(ficheExplorer.domaine)) throw new Error("La fiche demandée n'est pas celle du SaaS");
      await captureSuite("entree-adresse");

      await accueil();
      wsPrepare = false; // simule un espace non onboardé avant la première inscription
      const idee = "Un outil de réservation pour les coiffeurs à domicile";
      await champ.fill(idee);
      await page.getByRole("button", { name: "Commencer", exact: true }).click();
      await inscrire();
      await page.waitForFunction(t => document.getElementById("validation-idee")?.value === t, idee, { timeout: 15000 });
      await page.getByRole("button", { name: "Continuer sans analyser" }).click();
      await page.waitForFunction(t => document.querySelector('textarea[aria-label="Message à Mingoo"]')?.value === t, idee, { timeout: 15000 });
      await page.getByRole("heading", { name: "Reprenons ton projet." }).waitFor();
      const envoi = await page.getByRole("button", { name: "Envoyer", exact: true }).boundingBox();
      const boutonDictee = page.getByRole("button", { name: "Dicter", exact: true });
      const dictee = await boutonDictee.isVisible() ? await boutonDictee.boundingBox() : null;
      if (envoi && dictee && envoi.x < dictee.x + dictee.width && envoi.x + envoi.width > dictee.x && envoi.y < dictee.y + dictee.height && envoi.y + envoi.height > dictee.y) throw new Error("Les boutons de saisie se chevauchent");
      await captureSuite("entree-idee");
      wsPrepare = true;

      await accueil();
      const recherche = "Je cherche des idées de SaaS pour les artisans";
      await champ.fill(recherche);
      if (await page.getByRole("button", { name: "Inspire-moi", exact: true }).getAttribute("aria-pressed") !== "true") throw new Error("Inspiration non reconnue");
      await page.getByRole("button", { name: "Mon idée", exact: true }).click();
      await page.getByRole("button", { name: "Commencer", exact: true }).waitFor();
      await page.getByRole("button", { name: "Inspire-moi", exact: true }).click();
      await page.getByRole("button", { name: "Trouver des idées", exact: true }).click();
      await page.getByRole("heading", { name: "Crée ton compte" }).waitFor();
      // Simulation du retour du lien e-mail sur la racine avec une session déjà établie.
      await page.goto(url + "/?reprise-v7=1", { waitUntil: "networkidle" });
      await page.waitForFunction(t => document.getElementById("explorer-q")?.value === t, recherche, { timeout: 15000 });
      await captureSuite("entree-inspiration");

      await accueil();
      await champ.fill("https://localhost");
      await page.getByRole("button", { name: "Voir la fiche", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "adresse publique" }).waitFor();
      await champ.fill("https://saas-introuvable.com");
      await page.getByRole("button", { name: "Voir la fiche", exact: true }).click();
      await inscrire();
      await page.getByText("Ce SaaS n’est pas dans le catalogue", { exact: false }).waitFor({ timeout: 15000 });
      await page.getByRole("button", { name: "Préparer l’analyse avec Mingoo" }).click();
      await page.waitForFunction(() => document.querySelector('textarea[aria-label="Message à Mingoo"]')?.value.includes("saas-introuvable.com"), null, { timeout: 15000 });
      if (appelsIA) throw new Error("Un appel IA a été déclenché sans validation");
      if (erreurs.length) throw new Error("Erreur JS : " + erreurs.join(" | "));
      console.log("Entrée V7 : adresse connue/inconnue, idée, nouveau compte, retour e-mail, inspiration et aucun appel IA OK");
    }
    if (ecran === "analyse-v7") {
      const idee = "Un logiciel de réservation pour les coiffeurs à domicile";
      const saisir = page.getByLabel("Ton idée originale");
      const q = page.getByLabel(/Recherche dans le catalogue/);
      const lancer = () => page.getByRole("button", { name: "Analyser mon idée", exact: true }).click();
      const resultat = page.getByRole("heading", { name: "Les indices de marché" });
      await lancer();
      await resultat.waitFor({ timeout: 15000 });
      if (appelsCatalogue !== 1) throw new Error("Le validateur doit faire une seule lecture du catalogue");
      await page.getByText("88/100", { exact: true }).waitFor();
      if (await page.getByText(/9[\s\u202f]?999[\s\u202f]?999/).count()) throw new Error("Revenu individuel masqué exposé");
      await page.getByText("Revenu individuel réservé aux abonnés").waitFor();
      await resultat.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SORTIE}/analyse-indices-${nom}.png` });
      const versions = page.getByRole("heading", { name: "Comment renforcer ton idée" });
      await versions.evaluate(el => el.scrollIntoView({block:"start"}));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SORTIE}/analyse-versions-${nom}.png` });
      await page.getByRole("button", { name: "Voir la fiche", exact: true }).click();
      await page.getByRole("dialog", { name: "Fiche de Calendesk" }).waitFor({ timeout: 15000 });
      await page.goBack({ waitUntil: "networkidle" });
      await page.waitForFunction(t => document.getElementById("validation-idee")?.value === t, idee, { timeout: 15000 });
      await lancer();
      await resultat.waitFor({ timeout: 15000 });
      const optimiser = page.getByLabel("Version resserrée, modifiable");
      const v = await optimiser.inputValue();
      if (!v.startsWith(idee) || !v.includes("créneaux")) throw new Error("L'original ou la piste de réservation manque");
      const choix = v + "\nPriorité : éviter les créneaux doublons.";
      await optimiser.fill(choix);
      await page.getByRole("button", { name: "Retenir cette version" }).click();
      await page.waitForFunction(t => document.querySelector('textarea[aria-label="Message à Mingoo"]')?.value === t, choix, { timeout: 15000 });
      // Vérifier le retour vers une idée sans résultat et l'erreur catalogue, sans faux score.
      await page.goto(url + "/explorer/valider", { waitUntil: "networkidle" });
      await saisir.fill(idee);
      const affiner = page.getByRole("button", { name: "Affiner les mots-clés du catalogue" });
      if (await affiner.isVisible()) await affiner.click();
      await q.fill("marché inconnu");
      await lancer();
      await page.getByText("Marché non confirmé", { exact: true }).waitFor();
      if (await page.getByText(/\d+\/100/, { exact: true }).count()) throw new Error("Faux score malgré absence de preuves");
      await q.fill("échec de simulation");
      await lancer();
      await page.getByRole("alert").filter({hasText:"Le catalogue n’a pas pu être interrogé"}).waitFor();
      if (await saisir.inputValue() !== idee) throw new Error("L'idée a été perdue en cas d'erreur");
      await page.getByRole("button", { name: "Continuer sans analyser" }).click();
      await page.waitForFunction(t => document.querySelector('textarea[aria-label="Message à Mingoo"]')?.value === t, idee, { timeout: 15000 });
      if (appelsIA) throw new Error("Appel IA déclenché sans envoi explicite");
      if (erreurs.length) throw new Error("Erreur JS : " + erreurs.join(" | "));
      console.log("Analyse V7 : lecture explicite, chiffres masqués, choix modifiable, résultat vide, erreur et aucun appel IA OK");
    }
    if (ecran === "reglages-saas") {
      const [zip] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), page.getByText("Télécharger le ZIP").click()]);
      if (zip.suggestedFilename() !== `bingoo-${projet.id}.zip` || await zip.failure()) throw new Error("Échec du téléchargement");
    }
    await page.close();
  }
  await ctx.close();
}
await navig.close(); fermer();
