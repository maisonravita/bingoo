// Contrôle des parcours connectés (avec Supabase simulé) : chaque page clé s'affiche sans erreur JavaScript et sans
// débordement, sur téléphone et sur ordinateur. Lancé par `npm run check` après la construction du site.
import { createRequire } from "node:module";
import { servirDist } from "./serve-dist.mjs";
const SITE_LOCAL = await servirDist();
process.on("exit", () => SITE_LOCAL.fermer());
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
const ws = { id: "w1", name: "Essai", plan: "solo", onboarded: true, targets: [{ id: "t1", label: "Agences", actif: true }], domain_status: "", integrations: {}, sender_name: "Jean Test", autonomy: "manuel", created_at: ago(9000), zone: ["75"], profile: { nom: "Essai" } };
const P = { id: "p1", name: "Snapdesk", city: "Paris", contact_name: "Marc Dupont", contact_role: "Directeur", email: "marc@snapdesk.co", signals: [{ label: "Levée de fonds", type: "levee" }], status: "pret", created_at: ago(500) };
const SITE_SPEC = { type:"site", nom:"Atelier Horizon", _moteur:"central", couleur:"#1765E8", ecrans:[{ slug:"accueil", titre:"Accueil", html:"<main><section data-bx='hero1'><h1>Atelier Horizon</h1><p>Architecture durable</p></section></main>" }] };
const SITE_LIVE = { ...SITE_SPEC, ecrans:[{ slug:"accueil", titre:"Accueil", html:"<main><section data-bx='hero1'><h1>Atelier Horizon</h1><p>Version publiée</p></section></main>" }] };
const APP = { id:"a1", projet_id:"sp1", slug:"atelier-horizon", statut:"pret", etape:"Prêt", spec:SITE_SPEC, brouillon:null, domaine:"atelier-horizon.bingoo.fr", domaine_statut:"actif", version:7, verif:{ phase:"ok" }, publie:SITE_LIVE, publie_at:new Date().toISOString() };
const PROJET_SITE = { id:"sp1", workspace_id:"w1", statut:"pret", data:{ nom:"Atelier Horizon", pitch:"Architecture durable", cible:"Particuliers", type:"site" } };
const OPS = [{ id:12, app_id:"a1", resume:"Titre rendu plus premium", auteur:"membre", at:new Date().toISOString(), annule:false }];
const msgs = [{ id: "m1", step: 0, subject: "Votre levée", body: "Bonjour Marc,\n\nTexte.", prospect_id: "p1", prospects: P, status: "brouillon", created_at: ago(100) }];
const replies = [{ id: "r1", prospect_id: "p1", from_email: "marc@snapdesk.co", from_name: "Marc", subject: "Re", body: "Oui", class: "interesse", summary: "Intéressé", reply_body: "Bonjour", handled: false, created_at: ago(200), prospects: P }];
// Une salle de pilotage réaliste (sans carte : la carte se charge depuis Internet)
const PILOTE = { semaine: { lundi: "2026-11-02T00:00:00Z", jour: 4, ouvres: 4 }, objectif: 8, rdv: 3, prevision: 4, manque: 4,
  anneaux: { reactivite: { fait: 3, total: 4 }, regularite: { fait: 3, total: 4 }, resultats: { fait: 3, total: 8 } },
  pipeline: { montant: 3000, semaine: 3000, gagne: 3000, rdv_ouverts: 3, clients: 1, valeur: 3000, taux: 33 }, par_reponse: 990, record: 5,
  reglages: { objectif_rdv: 8, valeur_client: 3000, taux_signature: 33 },
  zones: [{ cle: "75009", nom: "Paris 9e", lat: 48.87, lon: 2.33, cibles: 42, contactees: 10, discussion: 2, gagnees: 1, semaine: 3, pct: 24 }],
  points: [], comptes: [{ id: "p1", nom: "Hays Services", taille: 250, choisi: false, etapes: [1, 1, 1, 0, 0, 0].map((f, i) => ({ label: `Étape ${i + 1}`, fait: !!f })), faites: 3, prochaine: { texte: "Attendre sa réponse", lien: "/prospects" } }],
  priorites: [{ type: "reponse", titre: "Serensia a répondu", detail: "Intéressée, demande une démo", valeur: 990, lien: "/reponses" }], places: 120, total: 140 };
// Parcours Bingoo actuel : espace projets → nouveau projet → idée → atelier.
// Les anciennes routes de prospection ne doivent plus être le cœur du test commercial.
const ROUTES = ["/", "/explorer/projets", "/explorer/nouveau", "/explorer/idee", "/explorer/atelier", "/reglages", "/abonnement"];

let failed = 0;
const browser = await chromium.launch();
for (const [label, opt] of [["téléphone", devices["iPhone 13"]], ["ordinateur", { viewport: { width: 1280, height: 900 } }]]) {
  const ctx = await browser.newContext(opt);
  await ctx.addInitScript(() => { localStorage.setItem("sb-fbsjbnnmzazylmquzryo-auth-token", JSON.stringify({ access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, user: { id: "u1", aud: "authenticated", role: "authenticated", email: "t@t.fr", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01" } })); localStorage.setItem("kairo-ws", "w1"); });
  await ctx.route("**/*", async (route) => {
    const u = route.request().url(), m = route.request().method();
    if (u.startsWith(SITE_LOCAL.url) || u.startsWith("file://")) return route.continue();
    const H = { "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" };
    const J = (o) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o), headers: { ...H, "content-range": `0-0/${Array.isArray(o) ? o.length : 1}` } });
    if (m === "HEAD") return route.fulfill({ status: 200, body: "", headers: { ...H, "content-range": "*/1" } });
    if (u.includes("/rest/v1/workspaces")) return J([ws]);
    if (u.includes("/rest/v1/saas_app_operations")) return J(OPS);\n    if (u.includes("/rest/v1/saas_apps")) return J(u.includes("id=eq.a1") || u.includes("projet_id=eq.sp1") ? APP : []);
    if (u.includes("/rest/v1/videos_membre")) return J([]);
    if (u.includes("/rest/v1/saas_projets")) return J(u.includes("id=eq.sp1") ? PROJET_SITE : []);
    if (u.includes("/rest/v1/messages")) return J(msgs);
    if (u.includes("/rest/v1/replies")) return J(replies);
    if (u.includes("/rest/v1/prospects")) return J([P]);
    if (u.includes("/rest/v1/members")) return J([{ user_id: "u1", email: "t@t.fr", role: "owner", workspace_id: "w1" }]);
    if (u.includes("/rest/v1/rpc/")) return J(false);
    if (u.includes("/rest/v1/")) return J([]);
    if (u.includes("/functions/v1/m/pilotage")) return J(PILOTE);
    if (u.includes("/functions/v1/m/appris")) return J({ calcule_at: "2026-11-05T08:00:00Z", contactes: 42, positifs: 6, rdv: 3, base: 0.16, assez: true, facteurs: [{ cle: "signal:reseau", label: "réseau de plusieurs établissements", n: 18, positifs: 5, taux: 0.27, lift: 1.7 }, { cle: "decideur:oui", label: "décideur nommé dans le message", n: 20, positifs: 5, taux: 0.24, lift: 1.5 }, { cle: "decideur:non", label: "message sans décideur nommé", n: 22, positifs: 1, taux: 0.1, lift: 0.62 }] });
    if (u.includes("/functions/v1/m/push-cle")) return J({ cle: "x" });
    if (u.includes("/functions/v1/")) return J({});
    return route.fulfill({ status: 404, body: "" });
  });
  for (const path of ROUTES) {
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${SITE_LOCAL.url}/index.html#${path}`);
    await page.waitForTimeout(3000); // écran d'accueil : 1,2 s pour un utilisateur connecté
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    const blank = (await page.textContent("body")).trim().length < 40;
    if (errors.length) { failed++; console.log(`  ✗ ${path} (${label}) : ${errors[0]}`); }
    else if (overflow) { failed++; console.log(`  ✗ ${path} (${label}) : déborde en largeur`); }
    else if (blank) { failed++; console.log(`  ✗ ${path} (${label}) : page vide`); }
    else console.log(`  ✓ ${path} (${label})`);
    await page.close();
  }
  // Test du premier geste commercial : depuis « Mes projets », un nouveau client sans projet doit pouvoir
  // arriver à la saisie d'idée sans chercher dans des menus historiques.
  const journey = await ctx.newPage();
  const jerrors = []; journey.on("pageerror", (e) => jerrors.push(e.message));
  await journey.goto(`${SITE_LOCAL.url}/index.html#/explorer/projets`); await journey.waitForTimeout(1800);
  const creer = journey.getByRole("button", { name: /créer mon premier projet|\+ créer/i }).first();
  if (!(await creer.count())) { failed++; console.log(`  ✗ nouveau client (${label}) : bouton de création introuvable`); }
  else {
    await creer.click(); await journey.waitForTimeout(700);
    const zone = journey.locator("#idee-espace");
    if (!(await zone.count())) { failed++; console.log(`  ✗ nouveau client (${label}) : la création n'arrive pas directement à l'idée`); }
    else {
      await zone.fill("Un site premium pour un cabinet d'architecture à Paris");
      const suite = journey.getByRole("button", { name: /construire avec mingoo/i });
      if (!(await suite.isEnabled())) { failed++; console.log(`  ✗ nouveau client (${label}) : impossible de poursuivre après avoir décrit l'idée`); }
      else console.log(`  ✓ nouveau client : projet → idée → construction Mingoo (${label})`);
    }
  }
  if (jerrors.length) { failed++; console.log(`  ✗ nouveau client (${label}) : ${jerrors[0]}`); }

  // Contrat UX : Bingoo ne doit pas réintroduire un tunnel de validation entre l'idée et la construction.
  // Une idée déjà comprise (aperçu interne mémorisé) part automatiquement vers la construction/atelier.
  await journey.evaluate(() => {
    localStorage.setItem("bingoo-idee", JSON.stringify({
      texte: "Un site premium pour un cabinet d'architecture à Paris", type: "site", at: Date.now(),
      apercu: { nom: "Atelier Horizon", metier: "Cabinet d'architecture", pitch: "Des espaces pensés pour durer", cible: "Particuliers et entreprises", cta: "Parler de mon projet", services: ["Architecture", "Rénovation"], modeles_site: [] }
    }));
  });
  await journey.goto(`${SITE_LOCAL.url}/index.html#/explorer/idee`); await journey.waitForTimeout(1400);
  const corpsAuto = (await journey.textContent("body")) ?? "";
  if (/valide(r|z) (l['’])?aperçu|confirme(r|z) (l['’])?aperçu/i.test(corpsAuto)) {
    failed++; console.log(`  ✗ idée → construction (${label}) : une validation d'aperçu a été réintroduite`);
  } else console.log(`  ✓ idée → construction sans tunnel de validation (${label})`);

  await journey.close();

  // Contrat « zéro perte » : un projet existant doit rouvrir son Studio avec sa version de travail,
  // sa version publiée distincte et son historique, même après rechargement.
  const zero = await ctx.newPage();
  const zerrors = []; zero.on("pageerror", (e) => zerrors.push(e.message));
  await zero.evaluateOnNewDocument(() => localStorage.setItem("bingoo-projet-choisi", JSON.stringify({ ws:"w1", id:"a1" })));
  await zero.goto(`${SITE_LOCAL.url}/index.html#/explorer/atelier`); await zero.waitForTimeout(2200);
  const zbody = (await zero.textContent("body")) ?? "";
  if (zerrors.length) { failed++; console.log(`  ✗ zéro perte (${label}) : ${zerrors[0]}`); }
  else if (!/Atelier Horizon/i.test(zbody)) { failed++; console.log(`  ✗ zéro perte (${label}) : projet existant non rouvert`); }
  else {
    await zero.reload(); await zero.waitForTimeout(1800);
    const apresReload = (await zero.textContent("body")) ?? "";
    const partageLive = /Partager la version en ligne|Publié · Partager/i.test(apresReload);
    const historique = /Historique/i.test(apresReload);
    // Le Studio professionnel doit exposer réellement sa structure, pas seulement posséder les opérations dans le moteur.
    let structureUI = true;
    if (label === "desktop") {
      const pagesBtn = zero.getByRole("button", { name: "Pages", exact: true }).first();
      if (!(await pagesBtn.count())) structureUI = false;
      else {
        await pagesBtn.click(); await zero.waitForTimeout(120);
        const panneauPages = (await zero.textContent("body")) ?? "";
        structureUI = /Pages du site/i.test(panneauPages) && /Sections de la page/i.test(panneauPages) && /Ajouter une page/i.test(panneauPages) && /Ajouter une section/i.test(panneauPages);
        const histBtn = zero.getByRole("button", { name: "Historique", exact: true }).first();
        if (await histBtn.count()) { await histBtn.click(); await zero.waitForTimeout(100); structureUI = structureUI && /Titre rendu plus premium/i.test((await zero.textContent("body")) ?? ""); }
        else structureUI = false;
      }
    }
    if (!partageLive) { failed++; console.log(`  ✗ zéro perte (${label}) : distinction brouillon/live absente après rechargement`); }
    else if (!historique) { failed++; console.log(`  ✗ zéro perte (${label}) : historique inaccessible après rechargement`); }
    else if (!structureUI) { failed++; console.log(`  ✗ Studio (${label}) : Pages/Sections/Historique ne sont pas réellement accessibles dans l'interface`); }
    else {
      // Sur téléphone le Studio devient volontairement compact, mais aucune capacité essentielle
      // ne doit disparaître : édition, sélection, image, style, pages/historique et aperçu téléphone.
      if (label === "mobile") {
        const essentiels = ["Modifier un texte", "Sélectionner", "Image", "Style et coordonnées", "Pages", "Historique", "Téléphone"];
        const absents = essentiels.filter((x) => !apresReload.includes(x));
        if (absents.length) { failed++; console.log(`  ✗ parité Studio mobile : outils absents — ${absents.join(", ")}`); }
        else console.log("  ✓ parité Studio mobile : édition, structure et historique accessibles");
      }
      console.log(`  ✓ zéro perte : projet + live + historique survivent au rechargement (${label})`);
    }
  }
  // Parcours client brutal : un commerce local doit pouvoir utiliser les outils essentiels sans connaître le jargon interne.
  if (label === "ordinateur") {
    const brutal = await ctx.newPage();
    await brutal.evaluateOnNewDocument(() => localStorage.setItem("bingoo-projet-choisi", JSON.stringify({ ws:"w1", id:"a1" })));
    await brutal.goto(`${SITE_LOCAL.url}/index.html#/explorer/atelier`); await brutal.waitForTimeout(1800);
    let okBrutal = /Atelier Horizon/i.test((await brutal.textContent("body")) ?? "");
    const tel = brutal.getByRole("button", { name: "Téléphone", exact: true }).first();
    if (await tel.count()) { await tel.click(); await brutal.waitForTimeout(80); okBrutal = okBrutal && (await tel.getAttribute("aria-pressed")) === "true"; } else okBrutal = false;
    const pages = brutal.getByRole("button", { name: "Pages", exact: true }).first();
    if (await pages.count()) {
      await pages.click(); await brutal.waitForTimeout(80);
      okBrutal = okBrutal && /Ajouter une page/i.test((await brutal.textContent("body")) ?? "");
    } else okBrutal = false;
    const hist = brutal.getByRole("button", { name: "Historique", exact: true }).first();
    if (await hist.count()) { await hist.click(); await brutal.waitForTimeout(80); okBrutal = okBrutal && /Titre rendu plus premium/i.test((await brutal.textContent("body")) ?? ""); } else okBrutal = false;
    await brutal.reload(); await brutal.waitForTimeout(1400);
    okBrutal = okBrutal && /Atelier Horizon/i.test((await brutal.textContent("body")) ?? "") && /Historique/i.test((await brutal.textContent("body")) ?? "");
    if (!okBrutal) { failed++; console.log("  ✗ parcours client complet : Studio/mobile/pages/historique/rechargement"); }
    else console.log("  ✓ parcours client complet : Studio → mobile → pages → historique → rechargement");
    await brutal.close();
  }

  await zero.close();

  await ctx.close();
}
await browser.close();
if (failed) { console.log(`\n${failed} problème(s) dans les parcours connectés.`); process.exit(1); }
