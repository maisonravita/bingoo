// Mode « Construire avec mon IA » : l'IA du membre (Claude, ChatGPT, Cursor…) construit un SaaS AVEC Bingoo!, par le connecteur.
// Bingoo! fournit le dossier (produit d'origine, famille, kit, règles), héberge, enregistre chaque écran, vérifie et met en ligne.
// Aucun appel d'IA côté Bingoo! : l'IA du membre conçoit et écrit le code ; Bingoo! contrôle la syntaxe et l'identité, puis son robot vérifie.
// deno-lint-ignore-file no-explicit-any
// @ts-ignore module JS partagé
// @ts-ignore module JS partagé (testé dans tests/signe.mjs)
import { recolorer, soignerCode } from "./direction-artistique.mjs";
import { coupeAuMot } from "./methode-v2.mjs";
import { alignerCode } from "./contrat-donnees.ts";
import { admin, limitesDe, limiteMois } from "./core.ts";
import { HttpError } from "./http.ts";
import { FAMILLES, familleParDefaut } from "./familles.ts";
import { DOC, DOC_PUBLIC, ICONES, erreurSyntaxe, nouveauSlug } from "./app-build.ts";
import { sansIdentite } from "./identite.ts";

/** Un texte trop long s'arrête à la fin d'une phrase : « ses factures, sans » se lisait sur la page du SaaS (25 déc. 2026). */
const finDePhrase = (t: unknown, n: number) => { const x = String(t ?? "").trim(); if (x.length <= n) return x; const c = x.slice(0, n), k = Math.max(c.lastIndexOf(". "), c.lastIndexOf("! "), c.lastIndexOf("? ")); return k > n / 3 ? c.slice(0, k + 1) : c.replace(/[\s,;:]+\S*$/, "") + "…"; };
const SITE = "https://www.bingoo.fr";
import { controlerPage, GUIDE_PAGE, nettoyerPage, structureOrigine } from "./page-plan.ts";
const TYPES = ["texte", "nombre", "montant", "date", "choix", "booleen", "email", "telephone", "lien", "json"];
const snake = (x: unknown, d: string) => String(x ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || d;

export const OUTILS_CONSTRUIRE = [
  { name: "mes_dossiers", description: "Liste les dossiers de projet du membre (créés depuis l'Explorer ou Business Lens) pour reprendre un projet. Sans argument.", inputSchema: { type: "object", properties: {} } },
  { name: "ouvrir_dossier", description: "Ouvre un dossier de projet (concept, clientèle, fonctionnalités, écrans, tarifs, différenciation) avant de préparer ou reprendre la construction.", inputSchema: { type: "object", properties: { dossier_id: { type: "string" } }, required: ["dossier_id"] } },
  { name: "mettre_a_jour_dossier", description: "Complète ou corrige un dossier de projet du membre (clientèle, fonctionnalités, écrans, tarifs, différenciation) au fil de la conversation, pour que toute autre IA reprenne exactement où vous en êtes. N'envoie que les champs qui changent.", inputSchema: { type: "object", properties: { dossier_id: { type: "string" }, clientele: { type: "string" }, fonctionnalites: { type: "string" }, ecrans: { type: "string" }, tarifs: { type: "string" }, differenciation: { type: "string" } }, required: ["dossier_id"] } },
  { name: "noter_decision", description: "Enregistre dans le dossier une décision prise avec le membre (choix de nom, d'écran, de prix, de cible…), en une phrase claire. À appeler à chaque décision : c'est la mémoire du projet, relue par ouvrir_dossier même si le membre change d'IA.", inputSchema: { type: "object", properties: { dossier_id: { type: "string" }, decision: { type: "string" } }, required: ["dossier_id", "decision"] } },
  { name: "guide_construction", description: "À lire EN PREMIER avant de construire un SaaS avec Bingoo! : la marche à suivre, le format du SaaS, les 12 familles de logiciels et leurs règles d'interface, le kit de composants (ui.*, useCollection, email, pdf, ia…) et les règles de qualité. Sans argument.", inputSchema: { type: "object", properties: {} } },
  { name: "preparer_saas", description: "Le dossier pour lancer sa propre version d'un SaaS du catalogue Bingoo! : ce que fait le produit d'origine, ses fonctions relevées sur ses pages publiques, ses prix, sa famille probable et le guide de cette famille. À appeler après avoir choisi un SaaS (chercher_saas, fiche_saas).", inputSchema: { type: "object", properties: { saas_id: { type: "string", description: "Identifiant du SaaS d'origine (champ id de chercher_saas) ou adresse de son site (ex. notion.so)" } }, required: ["saas_id"] } },
  { name: "creer_saas", description: "Crée le SaaS du membre dans Bingoo! (brouillon hébergé) : nom ORIGINAL, accroche, famille, couleur, collections de données, écrans et pages publiques. Compte comme une construction de l'abonnement. Ensuite, écrire chaque écran avec ecrire_ecran : quand le dernier écran est écrit, le SaaS est construit et attend le résultat du robot ; le membre le regarde en aperçu dans son bureau puis clique « Publier ».", inputSchema: { type: "object", properties: {
    saas_id: { type: "string", description: "SaaS d'origine (facultatif)" }, dossier_id: { type: "string", description: "Dossier de projet d'où vient ce SaaS (facultatif, voir ouvrir_dossier) : le SaaS y sera rattaché" }, nom: { type: "string", description: "Nom original, jamais celui du produit d'origine" }, pitch: { type: "string" }, cible: { type: "string" }, slogan: { type: "string" },
    famille: { type: "string", enum: Object.keys(FAMILLES) }, couleur: { type: "string", description: "#xxxxxx, assez foncée pour du texte blanc" },
    style: { type: "string", enum: ["moderne", "doux", "sombre", "editorial", "vif", "rond", "tech", "elegant", "sport", "geometrique"] },
    formules: { type: "array", items: { type: "object", properties: { nom: { type: "string" }, prix: { type: "number" }, pour: { type: "string" }, inclus: { type: "array", items: { type: "string" } } } } },
    collections: { type: "array", items: { type: "object", properties: { nom: { type: "string" }, label: { type: "string" }, partage: { type: "boolean" }, champs: { type: "array", items: { type: "object", properties: { nom: { type: "string" }, type: { type: "string", enum: TYPES }, valeurs: { type: "array", items: { type: "string" } } } } } } } },
    ecrans: { type: "array", description: "Écrans de l'application, le premier est l'espace principal du produit", items: { type: "object", properties: { id: { type: "string" }, titre: { type: "string" }, icone: { type: "string", enum: ICONES }, but: { type: "string" } } } },
    pages_publiques: { type: "array", description: "Pages ouvertes sans compte par les clients du membre (réservation, formulaire, vitrine…)", items: { type: "object", properties: { id: { type: "string" }, titre: { type: "string" }, but: { type: "string" }, lecture: { type: "array", items: { type: "string" } }, ecriture: { type: "string" }, ia: { type: "boolean" } } } },
    demo: { type: "object", description: "Données d'exemple : { <collection>: [ 6 à 12 éléments réalistes ] }" },
    atouts: { type: "array", description: "3 à 6 atouts pour la page de présentation : { titre (5 mots), texte (une phrase concrète) }", items: { type: "object", properties: { titre: { type: "string" }, texte: { type: "string" } } } },
    faq: { type: "array", description: "3 à 5 questions fréquentes : { q, r }", items: { type: "object", properties: { q: { type: "string" }, r: { type: "string" } } } },
    page: { type: "object", description: "Page de présentation sur mesure : { sections: [{ type, variante, surtitre, titre, texte, items: [{ titre, texte }], bouton }] } en suivant structure_page_origine (voir guide_construction). Textes originaux obligatoires." },
  }, required: ["nom", "pitch", "famille", "collections", "ecrans"] } },
  { name: "ecrire_ecran", description: "Enregistre le code d'un écran (une fonction Ecran en Preact + htm, voir guide_construction). Bingoo! vérifie la syntaxe et retire toute trace du produit d'origine. Sert aussi à améliorer un écran d'un SaaS déjà en ligne (nouvelle version publiée aussitôt, puis revérifiée par le robot).", inputSchema: { type: "object", properties: { app_id: { type: "string" }, ecran_id: { type: "string" }, code: { type: "string" } }, required: ["app_id", "ecran_id", "code"] } },
  { name: "modifier_saas", description: "Fait évoluer un SaaS du membre, sans limite : identité (nom, accroche, couleur, style, formules), nouvelles collections ou nouveaux champs, nouveaux écrans ou pages publiques (avec leur code), écrans retirés, renommés ou réordonnés, données d'exemple. Les changements d'un SaaS en ligne sont publiés aussitôt (nouvelle version revérifiée par le robot). Pour réécrire un écran existant, utilise ecrire_ecran.", inputSchema: { type: "object", properties: {
    app_id: { type: "string" }, nom: { type: "string" }, pitch: { type: "string" }, slogan: { type: "string" }, couleur: { type: "string" }, style: { type: "string" },
    formules: { type: "array", items: { type: "object" } },
    atouts: { type: "array", items: { type: "object", description: "{ titre, texte }" } }, faq: { type: "array", items: { type: "object", description: "{ q, r }" } },
    page: { type: "object", description: "Page de présentation sur mesure : { sections: [{ type, variante, surtitre, titre, texte, items: [{ titre, texte }], bouton }] } en suivant structure_page_origine (voir guide_construction). Textes originaux obligatoires." },
    ajouter_collections: { type: "array", items: { type: "object", description: "{ nom, label, partage?, champs: [{ nom, type, valeurs? }] }" } },
    ajouter_champs: { type: "array", items: { type: "object", description: "{ collection, champs: [{ nom, label (le nom affiché, avec ses accents), type, valeurs? }] } : le champ apparaît seul dans les formulaires et les fiches des écrans composés par Bingoo" } },
    ajouter_ecrans: { type: "array", items: { type: "object", description: "{ id, titre, icone, but, code, public?: true, lecture?: [collections], ecriture?: collection } : le code est obligatoire" } },
    retirer_ecrans: { type: "array", items: { type: "string" } },
    renommer_ecrans: { type: "array", items: { type: "object", description: "{ id, titre?, icone? }" } },
    ordre_ecrans: { type: "array", items: { type: "string" }, description: "Nouvel ordre des écrans (ids)" },
    embleme: { type: "string", description: "Logo : appareil_photo, objectif, cadre_photo, ou une icône parmi " + ICONES.join(", ") + ". Si rien ne correspond à la demande, choisis le plus proche et dis-le." },
    automatisations: { type: "array", description: "Automatisations à ajouter ou remplacer (même nom = remplacée). Jouées par le serveur quand un utilisateur crée ou modifie une fiche, sans rien coder. Une relance attendue sans écran passe par ici, jamais par un bouton.", items: { type: "object", description: "{ nom, evenement: 'fiche_creee'|'fiche_modifiee', collection, si?: { champ, op: '='|'!='|'contient'|'>'|'<'|'rempli', valeur }, alors: [ { type: 'modifier', champ, valeur } | { type: 'creer', collection, data } | { type: 'email', a?: '{{email}}' (champ de la fiche) ou '{{client.email}}' (champ de la fiche désignée par le champ client), sujet, texte, apres_jours?: 1 à 90 } ] }. Dans sujet et texte, {{champ}} prend la valeur de la fiche ; {{lien}} devient le lien personnel du client vers son espace (n'écris jamais une adresse toi-même). Sans 'a', l'e-mail va au titulaire du compte. Avec apres_jours, l'e-mail ne part que si la condition 'si' est encore vraie ce jour-là : « relancer un devis sans réponse » = quand le statut devient envoyé, e-mail au client après 7 jours." } },
    retirer_automatisations: { type: "array", items: { type: "string" }, description: "Noms des automatisations à retirer" },
    demo: { type: "object", description: "Données d'exemple à remplacer : { <collection>: [éléments] }" },
  }, required: ["app_id"] } },
  { name: "voir_saas", description: "Un SaaS du membre : sa conception, ses écrans (avec leur code si ecran_id est donné), son état et ce que le robot de vérification a trouvé à corriger.", inputSchema: { type: "object", properties: { app_id: { type: "string" }, ecran_id: { type: "string" } }, required: ["app_id"] } },
  { name: "mes_saas", description: "Les SaaS construits par le membre : nom, état, adresse en ligne, résultat de la vérification.", inputSchema: { type: "object", properties: {} } },
  { name: "tester_connexion", description: "Vérifie que le connecteur Bingoo! fonctionne : renvoie le compte et le projet en cours du membre. À appeler quand le membre demande de tester sa connexion Bingoo!.", inputSchema: { type: "object", properties: {} } },
  { name: "publicite_a_adapter", description: "Une publicité Meta d'un SaaS qui marche (identifiant ext_id donné par le membre depuis « Pubs qui marchent » dans Bingoo!), avec le projet du membre, pour la réécrire pour SON SaaS : 3 accroches, le texte principal, une idée de visuel et l'appel à l'action. Jamais la marque, le nom ni les phrases de la pub d'origine.", inputSchema: { type: "object", properties: { ext_id: { type: "string" } }, required: ["ext_id"] } },
];
export const OUTILS_CONSTRUIRE_NOMS = new Set(OUTILS_CONSTRUIRE.map((o) => o.name));

const GUIDE = () => `MARCHE À SUIVRE
1. Choisir un SaaS qui marche (chercher_saas, fiche_saas), puis preparer_saas pour son dossier.
2. Concevoir SA PROPRE version : nom original, identité, textes réécrits ; on reprend la logique fonctionnelle, les parcours et les interactions caractéristiques, jamais le nom, les textes ni le design du produit d'origine.
3. creer_saas : famille, collections (les données), écrans (le premier = l'espace principal du produit), pages publiques, données d'exemple.
4. ecrire_ecran pour chaque écran et chaque page publique (ids renvoyés par creer_saas). Le SaaS se met en ligne quand le dernier est écrit.
5. voir_saas : le robot de Bingoo! ouvre chaque écran dans un vrai navigateur (dans les 10 minutes) ; corrige avec ecrire_ecran ce qu'il signale.
6. Pour rivaliser vraiment : couvre les « indispensables » du plan_pour_rivaliser de preparer_saas, puis ajoute ce qui fait mieux (modifier_saas pour ajouter écrans, données et pages publiques). Ne t'arrête pas à une première version minimale : un membre attend un logiciel complet, au niveau de ses concurrents.
Montre l'adresse du SaaS au membre à la fin.

RÈGLES DE TRAVAIL
- Rien d'inconnu n'est présenté comme connu : ce que le dossier ne montre pas (une fonction, un prix, une intégration), tu le dis au membre au lieu de l'inventer. Aucune fonction affichée qui ne marche pas pour de vrai.
- Salle blanche : tu ne pars que de ce qu'un visiteur voit du produit d'origine (le dossier de preparer_saas, ses pages publiques). Jamais son code, ses textes ni son design.
- Teste avant de dire « c'est prêt » : le robot de Bingoo! joue chaque écran comme un vrai utilisateur (il clique sur « Ajouter », remplit le formulaire, enregistre, et clique sur chaque bouton d'action). Chaque bouton doit faire quelque chose et chaque formulaire doit enregistrer. Lis son verdict avec voir_saas et corrige jusqu'à ce qu'il soit vert.
- Si une décision revient au membre (nom, cible, prix, fonction à garder ou non), pose-lui la question en mots simples, avec 2 ou 3 choix, plutôt que de décider à sa place.
- Si tu corriges deux fois le même écran sans que le verdict du robot change, arrête-toi et explique au membre ce qui bloque, au lieu de tourner en rond.

FAMILLES (choisis celle du produit d'origine ; chacune a sa logique propre, un outil de notes n'est pas un logiciel de gestion)
${Object.entries(FAMILLES).map(([k, f]) => `## ${k} — ${f.label}\nQuand : ${f.quand}\nPremier écran : ${f.accueil}\n${f.guide}`).join("\n\n")}

ÉCRIRE UN ÉCRAN (le kit disponible dans chaque écran)
${DOC}

${GUIDE_PAGE}

PAGES PUBLIQUES (écrans dont l'id commence par pub_)
${DOC_PUBLIC({ lecture: ["<collections en lecture>"], ecriture: "<collection en écriture>" })}`;

async function espace(wsId: string) {
  const { data: ws } = await admin.from("workspaces").select("id, plan").eq("id", wsId).single();
  return ws as any;
}
async function appDuMembre(wsId: string, appId: string) {
  const { data: a } = await admin.from("saas_apps").select("id, slug, statut, spec, brouillon, version, verif, projet_id, maj, attente_validation").eq("id", String(appId ?? "")).eq("workspace_id", wsId).maybeSingle();
  if (!a) throw new Error("SaaS introuvable dans ce compte Bingoo! (vérifie app_id avec mes_saas).");
  return a as any;
}
const adresse = (slug: string) => `${SITE}/#/app/${slug}`;

// Contrôle de tout code d'écran envoyé par l'IA du membre : forme, syntaxe, appels interdits, puis retrait de toute trace du produit d'origine
async function codeControle(app: any, spec: any, brut: unknown, id: string) {
  const code = soignerCode(String(brut ?? "").replace(/^```(?:js|javascript|jsx)?\s*|```\s*$/g, "").trim());
  if (code.length > 60000) throw new Error(`Écran ${id} trop long (60 000 caractères au plus) : découpe-le en plusieurs écrans ou factorise.`);
  if (!/function\s+Ecran\s*\(/.test(code)) throw new Error(`L'écran ${id} doit définir function Ecran(props) { … } (voir guide_construction).`);
  const err = erreurSyntaxe(code);
  if (err) throw new Error(`Erreur de syntaxe dans ${id} : ${err}. Corrige et renvoie l'écran.`);
  if (/\bfetch\s*\(|localStorage|window\.parent|document\.cookie|\beval\s*\(/.test(code)) throw new Error("Interdit dans un écran : fetch, localStorage, window.parent, document.cookie, eval. Utilise useCollection, db, email, pdf, ia.");
  const { data: pr } = await admin.from("saas_projets").select("data").eq("id", app.projet_id).maybeSingle();
  const ins = (pr?.data as any)?.inspire;
  // Contrat de données : champs et valeurs alignés sur les données du SaaS (sans IA) ; les doutes restants sont rendus à l'IA du membre
  const ct = alignerCode(code, spec);
  if (ct.alertes.length) DERNIERES_ALERTES.set(id, ct.alertes); else DERNIERES_ALERTES.delete(id);
  return ins ? sansIdentite(ct.code, { nom: ins.nom, domaine: ins.domaine }, spec.nom).valeur : ct.code;
}
const DERNIERES_ALERTES = new Map<string, string[]>();
const colDe = (c: any, i: number) => ({
  nom: snake(c?.nom, `donnees_${i + 1}`), label: String(c?.label ?? c?.nom ?? "").slice(0, 40), ...(c?.partage === true ? { partage: true } : {}),
  champs: (Array.isArray(c?.champs) ? c.champs : []).slice(0, 24).map((x: any, j: number) => ({ nom: snake(x?.nom, `champ_${j + 1}`), type: TYPES.includes(x?.type) ? x.type : "texte", ...(typeof x?.label === "string" && x.label.trim() ? { label: x.label.trim().slice(0, 40) } : {}), ...(x?.type === "choix" && Array.isArray(x?.valeurs) ? { valeurs: x.valeurs.slice(0, 12).map(String) } : {}) })),
});

async function projetEnCours(wsId: string) {
  const { data: w } = await admin.from("workspaces").select("name, profile").eq("id", wsId).maybeSingle();
  const d = (w as any)?.profile?.onboarding_v1 ?? {};
  return { compte: (w as any)?.name ?? null, projet: d.projectName ?? null, inspire_de: d.inspiration?.nom ?? null, concept: d.conception?.concept ?? null, clientele: d.conception?.clientele ?? d.clientele ?? null, formules: d.conception?.formules ?? null };
}

export async function appelerConstruire(wsId: string, nom: string, a: any) {
  if (nom === "tester_connexion") {
    const p = await projetEnCours(wsId);
    return { connexion: "ok", message: "Le connecteur Bingoo! fonctionne. Dis au membre que c'est bon : il peut revenir dans Bingoo! et lancer la construction.", ...p };
  }
  if (nom === "publicite_a_adapter") {
    const ext = String(a?.ext_id ?? "").trim().slice(0, 200);
    if (!ext) throw new Error("Donne l'identifiant de la publicité (ext_id), visible sous la pub dans Bingoo!.");
    const { data: pub } = await admin.from("saas_pubs").select("ext_id, page_name, body, titre, plateformes, started, stopped, saas:saas_id(domaine, nom, categorie)").eq("ext_id", ext).maybeSingle();
    if (!pub) throw new Error("Publicité introuvable. Ouvre « Pubs qui marchent » dans Bingoo! et copie à nouveau la demande.");
    const dom = String((pub as any).saas?.domaine ?? "").replace(/^www\./, "").toLowerCase();
    // Même règle que dans Bingoo! : la pub compte dans le quota « publicités » du mois (une seule fois)
    const { data: ok } = await admin.rpc("bingoo_v1_reserver", { p_ws: wsId, p_genre: "publicite", p_domaine: dom, p_item: ext });
    if (!ok) throw new Error("Tu as utilisé toutes les publicités de ton offre ce mois-ci (ou les 5 de ce SaaS). Elles reviennent le 1er du mois prochain.");
    const jours = (pub as any).started ? Math.round(((pub as any).stopped ? Date.parse((pub as any).stopped) : Date.now()) - Date.parse((pub as any).started)) / 86400000 : null;
    return {
      publicite: { annonceur: (pub as any).page_name, texte: (pub as any).body, titre: (pub as any).titre, plateformes: (pub as any).plateformes, diffusee_depuis_jours: jours === null ? null : Math.max(0, Math.round(jours)), active: !(pub as any).stopped },
      saas_d_origine: { nom: (pub as any).saas?.nom ?? null, categorie: (pub as any).saas?.categorie ?? null },
      projet_du_membre: await projetEnCours(wsId),
      consigne: "Réécris cette publicité pour le SaaS du membre (projet_du_membre) : garde ce qui la rend efficace (l'angle, la promesse, la structure, la longueur), mais avec ses propres mots, son nom et ses formules. Donne : 3 accroches au choix (40 caractères max), le texte principal (125 caractères max conseillés), une idée de visuel décrite simplement, l'appel à l'action. Jamais le nom, la marque ni une phrase de la pub d'origine. Aucune promesse chiffrée qui ne soit pas vraie pour le SaaS du membre.",
    };
  }
  if (nom === "mes_dossiers" || nom === "ouvrir_dossier" || nom === "mettre_a_jour_dossier" || nom === "noter_decision") {
    const liste = nom === "mes_dossiers";
    if (!liste && !/^[0-9a-f-]{36}$/i.test(String(a?.dossier_id ?? ""))) throw new Error("Identifiant de dossier invalide.");
    if (liste) {
      const { data, error } = await admin.from("dossiers_projet").select("id, origine, reference, concept, app_id, created_at, maj").eq("workspace_id", wsId).order("created_at", { ascending: false }).limit(50);
      if (error) throw new Error("Impossible de lire les dossiers de cet espace.");
      return { dossiers: data ?? [] };
    }
    const { data: d, error } = await admin.from("dossiers_projet").select("*").eq("workspace_id", wsId).eq("id", a.dossier_id).maybeSingle();
    if (error) throw new Error("Impossible de lire les dossiers de cet espace.");
    if (!d) throw new Error("Ce dossier n'existe pas dans ton espace.");
    if (nom === "mettre_a_jour_dossier") {
      const champs = Object.fromEntries(["clientele", "fonctionnalites", "ecrans", "tarifs", "differenciation"].filter((k) => typeof a?.[k] === "string").map((k) => [k, String(a[k]).trim().slice(0, 4000)]));
      if (!Object.keys(champs).length) throw new Error("Rien à mettre à jour : envoie au moins un champ (clientele, fonctionnalites, ecrans, tarifs, differenciation).");
      const { error: e } = await admin.from("dossiers_projet").update({ ...champs, maj: new Date().toISOString() }).eq("id", d.id).eq("workspace_id", wsId);
      if (e) throw new Error("Mise à jour impossible.");
      return { ok: true, mis_a_jour: Object.keys(champs) };
    }
    if (nom === "noter_decision") {
      const texte = String(a?.decision ?? "").trim().slice(0, 1000);
      if (texte.length < 3) throw new Error("Décris la décision en une phrase.");
      const { error: e } = await admin.from("dossier_decisions").insert({ dossier_id: d.id, workspace_id: wsId, texte, auteur: "ia" });
      if (e) throw new Error("Décision non enregistrée.");
      await admin.from("dossiers_projet").update({ maj: new Date().toISOString() }).eq("id", d.id);
      return { ok: true, decision: texte };
    }
    // ouvrir_dossier : le dossier, ses décisions (plus récentes d'abord) et le SaaS qui y est rattaché
    const [{ data: dec }, { data: app }] = await Promise.all([
      admin.from("dossier_decisions").select("texte, auteur, created_at").eq("dossier_id", d.id).order("created_at", { ascending: false }).limit(50),
      d.app_id ? admin.from("saas_apps").select("id, slug, statut, etape, spec, brouillon").eq("id", d.app_id).eq("workspace_id", wsId).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const saas = app ? { app_id: (app as any).id, nom: ((app as any).spec ?? (app as any).brouillon)?.nom ?? null, statut: (app as any).statut, etape: (app as any).etape, adresse: (app as any).statut === "pret" ? adresse((app as any).slug) : null } : null;
    // Le déroulé de la page d'accueil du SaaS d'origine, à suivre pour la page de présentation (sans ses textes)
    const structure_page_origine = d.origine === "explorer" && d.reference ? await structureOrigine(String(d.reference)).catch(() => null) : null;
    // Mémoire centrale du projet (Bingoo Intelligence) : offre, score, plan validé, décisions, ce qui a déjà été essayé
    const { contexteProjet } = await import("./contexte-projet.ts");
    const memoire_projet = await contexteProjet(wsId).catch(() => null);
    return { ...d, ...(memoire_projet ? { memoire_projet } : {}), ...(structure_page_origine ? { structure_page_origine } : {}), decisions: dec ?? [], saas, a_faire: saas ? "Reprends ce SaaS avec voir_saas et modifier_saas ; note chaque nouvelle décision avec noter_decision." : "Propose la conception, puis creer_saas avec ce dossier_id ; note chaque décision avec noter_decision et complète le dossier avec mettre_a_jour_dossier." };
  }
  if (nom === "guide_construction") return { guide: GUIDE() };

  if (nom === "mes_saas") {
    const { data } = await admin.from("saas_apps").select("id, slug, statut, etape, spec, verif, maj").eq("workspace_id", wsId).not("statut", "in", "(remplace,retire)").order("maj", { ascending: false }).limit(30);
    return { saas: (data ?? []).map((x: any) => ({ app_id: x.id, nom: x.spec?.nom ?? null, famille: x.spec?.famille ?? null, statut: x.statut, etape: x.etape, adresse: x.statut === "pret" ? adresse(x.slug) : null, verification: x.verif ? { ok: x.verif.ok, a_corriger: (x.verif.resultats ?? []).filter((r: any) => !r.ok).map((r: any) => ({ ecran: r.id, probleme: r.erreur })) } : "pas encore vérifié" })) };
  }

  if (nom === "preparer_saas") {
    // L'identifiant du catalogue, ou simplement l'adresse du site (notion.so)
    const cle = String(a?.saas_id ?? a?.domaine ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
    const estId = /^[0-9a-f-]{36}$/.test(cle);
    const { data: s } = await admin.from("saas").select("id, nom, domaine, description, categorie, cible, prix_entree_eur, formules, micro, pitch_fr, difficulte").eq(estId ? "id" : "domaine", cle).maybeSingle();
    if (!s) throw new Error("SaaS introuvable : prends l'id renvoyé par chercher_saas, ou l'adresse exacte de son site.");
    const { data: d } = await admin.from("saas_decortique").select("statut, resultat, fait_at").eq("domaine", (s as any).domaine).maybeSingle();
    const r: any = (d as any)?.resultat ?? null;
    // Pas de relevé détaillé (ou trop ancien) : Bingoo! lance l'analyse des pages publiques du produit (quelques minutes)
    let analyse = (d as any)?.statut ?? null;
    if (!r && !["attente", "en_cours", "analyse"].includes(analyse ?? "")) { await admin.from("saas_decortique").upsert({ domaine: (s as any).domaine, statut: "attente", essais: 0, at: new Date().toISOString(), demande_par: wsId, erreur: null }); analyse = "attente"; }
    const famille = familleParDefaut([s.categorie, s.description, (s as any).micro].join(" "));
    return {
      origine: { nom: s.nom, domaine: s.domaine, description: s.description, categorie: s.categorie, cible: (s as any).cible ?? null, prix_entree_eur: s.prix_entree_eur, formules: (s as any).formules ?? null, en_bref: (s as any).pitch_fr ?? null, difficulte: (s as any).difficulte ?? null },
      releve_pages_publiques: r ? { resume: r.resume ?? null, fonctionnalites: (r.fonctionnalites ?? []).slice(0, 30), parcours: (r.parcours ?? []).slice(0, 12), tarifs: r.tarifs ?? [], integrations: (r.integrations ?? []).slice(0, 20), arguments: (r.arguments ?? []).slice(0, 10) }
        : `Analyse détaillée des pages publiques de ${s.domaine} lancée par Bingoo! : rappelle preparer_saas dans 3 à 5 minutes pour avoir le relevé complet (fonctionnalités, parcours, tarifs, plan). En attendant, appuie-toi sur la description et sur ce que tu sais de ce produit, sans inventer d'écran interne.`,
      plan_pour_rivaliser: r?.plan ? { indispensables: r.plan.indispensables ?? [], pour_faire_mieux: r.plan.pour_faire_mieux ?? [] } : null,
      famille_probable: famille, guide_famille: FAMILLES[famille].guide,
      structure_page_origine: await structureOrigine(s.domaine).catch(() => null),
      a_respecter: `Nom, logo, textes et design ORIGINAUX (jamais « ${s.nom} » ni son domaine) ; même logique fonctionnelle, mêmes parcours, mêmes interactions caractéristiques. Lis guide_construction avant creer_saas.`,
    };
  }

  if (nom === "creer_saas") {
    const ws = await espace(wsId);
    const { data: regime } = await admin.rpc("bingoo_v1_plan", { p_ws: wsId });
    if (regime === "pro" || regime === "build" || regime === "free") {
      // V1 : nombre de SaaS hébergés par Bingoo selon l'offre (gratuit 1 non publié, Pro 1, Build 3)
      const { data: plafonds } = await admin.rpc("bingoo_v1_plafonds", { p_formule: regime });
      const max = Number((plafonds as any)?.hebergements ?? 0);
      const { count } = await admin.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).not("statut", "in", "(remplace,retire)");
      if ((count ?? 0) >= max) throw new Error(`${regime === "free" ? "L'offre gratuite" : "Ton offre"} comprend ${max} SaaS : fais évoluer le SaaS existant avec modifier_saas (mes_saas pour le retrouver).`);
    } else if (regime !== "legacy") {
      throw new Error(`Construire un SaaS avec Bingoo! est inclus dans Bingoo Premium : ${SITE}/#/explorer/bureau`);
    } else if (!(limitesDe(ws?.plan).construire > 0) && ws?.plan !== "fondateur") throw new Error(`Construire un SaaS demande une offre Bingoo! payante (Bingoo Premium, 29,99 € par mois) : ${SITE}/#/abonnement`);
    const famille = FAMILLES[a?.famille] ? a.famille : familleParDefaut(`${a?.pitch ?? ""} ${a?.cible ?? ""}`);
    const F = FAMILLES[famille];
    const collections = (Array.isArray(a?.collections) ? a.collections : []).slice(0, 10).map(colDe);
    if (!collections.length) throw new Error("Il faut au moins une collection de données.");
    const cols = new Set(collections.map((c: any) => c.nom));
    const ecrans: any[] = (Array.isArray(a?.ecrans) ? a.ecrans : []).slice(0, 12).map((e: any, i: number) => ({ id: snake(e?.id ?? e?.titre, `ecran_${i + 1}`), titre: coupeAuMot(e?.titre ?? `Écran ${i + 1}`, 28), icone: ICONES.includes(e?.icone) ? e.icone : "liste", but: String(e?.but ?? "").slice(0, 300) }));
    if (!ecrans.length) throw new Error("Il faut au moins un écran.");
    for (const x of (Array.isArray(a?.pages_publiques) ? a.pages_publiques : []).slice(0, 3)) {
      const ecriture = cols.has(snake(x?.ecriture, "")) ? snake(x.ecriture, "") : null;
      const lecture = [...new Set([...(Array.isArray(x?.lecture) ? x.lecture : []).map((c: any) => snake(c, "")).filter((c: string) => cols.has(c)), ...(ecriture ? [ecriture] : [])])].slice(0, 4);
      ecrans.push({ id: `pub_${snake(x?.id ?? x?.titre, "page")}`, titre: coupeAuMot(x?.titre ?? "Page publique", 44), icone: "carte", but: String(x?.but ?? "").slice(0, 300), public: true, lecture, ecriture, ...(x?.ia === true ? { ia: true } : {}) });
    }
    const vus = new Set<string>(); for (const e of ecrans) { while (vus.has(e.id)) e.id += "_2"; vus.add(e.id); }
    const cleO = String(a?.saas_id ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
    const { data: origine } = cleO ? await admin.from("saas").select("id, nom, domaine, categorie, prix_entree_eur").eq(/^[0-9a-f-]{36}$/.test(cleO) ? "id" : "domaine", cleO).maybeSingle() : { data: null };
    const nomSaas = String(a?.nom ?? "").trim().slice(0, 40);
    if (!nomSaas) throw new Error("Donne un nom original au SaaS.");
    if (origine && nomSaas.toLowerCase().includes(String((origine as any).nom).toLowerCase())) throw new Error(`Le nom doit être original : pas « ${(origine as any).nom} ».`);
    const demo = a?.demo && typeof a.demo === "object" && !Array.isArray(a.demo) ? Object.fromEntries(Object.entries(a.demo).filter(([k, v]) => cols.has(k) && Array.isArray(v)).map(([k, v]) => [k, (v as any[]).slice(0, 30)])) : {};
    const spec0: any = {
      nom: nomSaas, pitch: finDePhrase(a?.pitch, 300), cible: String(a?.cible ?? "").slice(0, 200), slogan: String(a?.slogan ?? a?.pitch ?? "").slice(0, 90),
      couleur: /^#[0-9a-f]{6}$/i.test(a?.couleur ?? "") ? a.couleur : "#4338CA", ...(a?.style ? { style: String(a.style) } : {}),
      famille, interface: F.interface, disposition: F.disposition, forme: "arrondi", fond: "blanc",
      formules: (Array.isArray(a?.formules) ? a.formules : []).slice(0, 3).filter((f: any) => f?.nom).map((f: any) => ({ nom: String(f.nom).slice(0, 40), prix: Number(f.prix) || 0, pour: String(f.pour ?? "").slice(0, 120), inclus: (Array.isArray(f.inclus) ? f.inclus : []).slice(0, 8).map((x: any) => String(x).slice(0, 90)) })),
      collections, ecrans, demo, construit_par: "ia_membre", ...(a?.importe === true ? { importe: true } : {}),
      atouts: (Array.isArray(a?.atouts) ? a.atouts : []).slice(0, 6).filter((x: any) => x?.titre).map((x: any) => ({ titre: String(x.titre).slice(0, 50), texte: String(x.texte ?? "").slice(0, 200) })),
      faq: (Array.isArray(a?.faq) ? a.faq : []).slice(0, 6).filter((x: any) => x?.q && x?.r).map((x: any) => ({ q: String(x.q).slice(0, 140), r: String(x.r).slice(0, 400) })),
    };
    // Page de présentation sur mesure : déroulé du site d'origine, textes du membre (contrôle anti-reprise)
    let domaineOrigine = (origine as any)?.domaine ?? null;
    if (!domaineOrigine && /^[0-9a-f-]{36}$/i.test(String(a?.dossier_id ?? ""))) {
      const { data: dos } = await admin.from("dossiers_projet").select("reference, origine").eq("id", a.dossier_id).eq("workspace_id", wsId).maybeSingle();
      if ((dos as any)?.origine === "explorer" && (dos as any)?.reference) domaineOrigine = String((dos as any).reference);
    }
    // saas_projets.saas_id est obligatoire : l'original est retrouvé par le dossier si l'IA ne l'a pas passé,
    // sinon on rattache au SaaS « support » des projets sans original (avant : une création sur deux échouait)
    let origineId = (origine as any)?.id ?? null;
    if (!origineId && domaineOrigine) origineId = ((await admin.from("saas").select("id").eq("domaine", domaineOrigine).maybeSingle()).data as any)?.id ?? null;
    if (!origineId) origineId = ((await admin.from("saas").select("id").eq("domaine", "idee.bingoo.fr").maybeSingle()).data as any)?.id ?? null;
    const page = a?.page ? nettoyerPage(a.page) : null;
    await controlerPage(page, domaineOrigine);
    if (page) spec0.page = page;
    const spec = origine ? sansIdentite(spec0, { nom: (origine as any).nom, domaine: (origine as any).domaine }, nomSaas).valeur : spec0;
    if (regime === "legacy") await limiteMois(wsId, ws?.plan, "construire"); // V1 : plafond d'hébergement vérifié plus haut
    const { data: pr, error: e1 } = await admin.from("saas_projets").insert({ workspace_id: wsId, saas_id: origineId, statut: "pret", data: { nom: nomSaas, pitch: spec.pitch, cible: spec.cible, construction: "ia_membre", ...(origine ? { inspire: { nom: (origine as any).nom, domaine: (origine as any).domaine, categorie: (origine as any).categorie, prix: (origine as any).prix_entree_eur } } : {}) } }).select("id").single();
    if (e1) throw new Error("Création impossible : " + e1.message);
    const { data: app, error: e2 } = await admin.from("saas_apps").insert({ projet_id: pr!.id, workspace_id: wsId, slug: nouveauSlug(nomSaas), statut: "en_cours", brouillon: spec, etape: `Écriture des écrans (0/${ecrans.length})`, attente_validation: regime === "pro" || regime === "build" || regime === "free" }).select("id, slug").single();
    if (e2) throw new Error("Création impossible : " + e2.message);
    let dossierLie = false;
    if (/^[0-9a-f-]{36}$/i.test(String(a?.dossier_id ?? ""))) {
      const { data: lie } = await admin.from("dossiers_projet").update({ app_id: app!.id, maj: new Date().toISOString() }).eq("id", a.dossier_id).eq("workspace_id", wsId).select("id");
      dossierLie = !!lie?.length;
    }
    return { ...(a?.dossier_id ? { dossier_rattache: dossierLie } : {}), app_id: app!.id, adresse_future: adresse(app!.slug), famille, a_ecrire: ecrans.map((e) => ({ ecran_id: e.id, titre: e.titre, public: !!e.public, ...(e.public ? { lecture: e.lecture, ecriture: e.ecriture } : {}) })), suite: "Écris chaque écran avec ecrire_ecran (une fonction Ecran, voir guide_construction). Le SaaS se met en ligne quand le dernier est écrit." };
  }

  if (nom === "ecrire_ecran") {
    const app = await appDuMembre(wsId, a?.app_id);
    const spec = (app.brouillon ?? app.spec) as any;
    if (!spec?.ecrans?.some((e: any) => e.id === a?.ecran_id)) throw new Error(`Écran inconnu : ${a?.ecran_id}. Écrans : ${(spec?.ecrans ?? []).map((e: any) => e.id).join(", ")}`);
    const propre = await codeControle(app, spec, a?.code, a?.ecran_id);
    { const { composantsPerdus } = await import("./consolider.mjs"), perdus = app.statut === "pret" ? composantsPerdus(spec.ecrans.find((e: any) => e.id === a.ecran_id)?.code, propre) as string[] : []; if (perdus.length) throw new Error(`Refusé : cette version perd ${perdus.map((n) => `<\${${n}}>`).join(", ")}, qui porte les règles, les rappels et les liens de cet écran. Garde ce composant tel quel et ajoute ta demande autour. Un champ ajouté avec modifier_saas y apparaît tout seul ; le planning a déjà ses vues jour, semaine et mois.`); }
    if (app.brouillon && app.statut !== "pret") {
      const { data: fin } = await admin.rpc("saas_app_ecran_set", { p_app: app.id, p_id: a.ecran_id, p_code: propre, p_ok: true });
      const { data: apres } = await admin.from("saas_apps").select("brouillon, slug").eq("id", app.id).single();
      const restants = ((apres?.brouillon as any)?.ecrans ?? []).filter((e: any) => !e.code).map((e: any) => e.id);
      const al = DERNIERES_ALERTES.get(String(a?.ecran_id)); const aVerifier = al ? { a_verifier: al } : {};
      if (fin === "pret") {
        const { alerterCreateur } = await import("./createur-alertes.ts");
        await alerterCreateur(app.id, "pret");
        const { data: verrou } = await admin.rpc("saas_app_verrouille", { p_ws: wsId });
        // V1 : le créateur regarde son SaaS en aperçu puis clique « Publier » (rien n'est public avant)
        if (!verrou && app.attente_validation) return { ...aVerifier, statut: "pret_a_valider", apercu: `${SITE}/#/explorer/bureau`, suite: "Le SaaS est construit. Le robot de Bingoo! doit encore vérifier ses écrans. Dis à l'utilisateur de l'ouvrir dans son bureau Bingoo! (étape « Ton SaaS ») : il le voit en aperçu, sur ordinateur et téléphone, puis clique « Publier » pour le mettre en ligne. Rien n'est public avant. Appelle voir_saas pour corriger ce que le robot signale." };
        if (verrou) return { ...aVerifier, statut: "pret_a_mettre_en_ligne", apercu: `${SITE}/#/explorer/bureau`, suite: `Le SaaS est construit. Dis à l'utilisateur qu'il peut le voir dans son bureau Bingoo! (étape « Ton SaaS ») : il est visible par lui seul. Pour le mettre en ligne, le connecter à son Stripe et le partager, il doit passer à Bingoo Premium (29,99 € par mois) depuis son bureau. Le robot de Bingoo! vérifie chaque écran dans les 10 minutes : appelle voir_saas ensuite pour corriger ce qu'il signale.` };
      }
      return fin === "pret" ? { ...aVerifier, statut: "en_ligne", adresse: adresse(app.slug), suite: "Le SaaS est en ligne. Le robot de Bingoo! vérifie chaque écran dans les 10 minutes : appelle voir_saas ensuite pour corriger ce qu'il signale." } : { ...aVerifier, statut: "en_cours", ecrans_restants: restants };
    }
    // SaaS déjà en ligne : nouvelle version de l'écran, publiée aussitôt (puis revérifiée par le robot)
    const nouvelle = { ...spec, ecrans: spec.ecrans.map((e: any) => e.id === a.ecran_id ? { ...e, code: propre, ok: true } : e) };
    await admin.from("saas_apps").update({ spec: nouvelle, version: (app.version ?? 1) + 1, maj: new Date().toISOString() }).eq("id", app.id);
    const al2 = DERNIERES_ALERTES.get(String(a?.ecran_id));
    return { ...(al2 ? { a_verifier: al2 } : {}), statut: "mis_a_jour", adresse: adresse(app.slug), version: (app.version ?? 1) + 1 };
  }

  if (nom === "modifier_saas") {
    const app = await appDuMembre(wsId, a?.app_id);
    const enBrouillon = !!app.brouillon && app.statut !== "pret";
    const s0 = (enBrouillon ? app.brouillon : app.spec) as any;
    const s: any = structuredClone(s0);
    const fait: string[] = [];
    if (a?.nom) { s.nom = String(a.nom).slice(0, 40); fait.push("nom"); }
    if (a?.pitch) { s.pitch = finDePhrase(a.pitch, 300); fait.push("accroche"); }
    if (a?.slogan) { s.slogan = String(a.slogan).slice(0, 90); fait.push("slogan"); }
    if (/^#[0-9a-f]{6}$/i.test(a?.couleur ?? "")) { Object.assign(s, recolorer(s, a.couleur)); fait.push("couleur"); }
    if (a?.embleme) { const { SIGNES_CHOIX } = await import("./signe.mjs"), dessin = (SIGNES_CHOIX as any)[a.embleme]; if (!dessin && !ICONES.includes(a.embleme)) throw new Error(`Logo inconnu : ${a.embleme}. Possibles : ${[...Object.keys(SIGNES_CHOIX), ...ICONES].join(", ")}`);
      // Le dessin propre au SaaS passait avant l'icône demandée : le logo ne changeait pas à l'écran (Déclic, 24 déc. 2026)
      if (dessin) { s.signe = dessin; delete s.embleme; } else { s.embleme = a.embleme; delete s.signe; } fait.push("logo"); }
    if (a?.style) { s.style = String(a.style).slice(0, 20); fait.push("style"); }
    if (Array.isArray(a?.atouts)) { s.atouts = a.atouts.slice(0, 6).filter((x: any) => x?.titre).map((x: any) => ({ titre: String(x.titre).slice(0, 50), texte: String(x.texte ?? "").slice(0, 200) })); fait.push("atouts"); }
    if (Array.isArray(a?.faq)) { s.faq = a.faq.slice(0, 6).filter((x: any) => x?.q && x?.r).map((x: any) => ({ q: String(x.q).slice(0, 140), r: String(x.r).slice(0, 400) })); fait.push("questions fréquentes"); }
    if (a?.page) {
      const page = nettoyerPage(a.page);
      const { data: prj } = await admin.from("saas_projets").select("data").eq("id", app.projet_id).maybeSingle();
      await controlerPage(page, (prj?.data as any)?.inspire?.domaine ?? null);
      if (page) { s.page = page; fait.push("page de présentation"); }
    }
    if (Array.isArray(a?.formules)) { s.formules = a.formules.slice(0, 3).filter((f: any) => f?.nom).map((f: any) => ({ nom: String(f.nom).slice(0, 40), prix: Number(f.prix) || 0, pour: String(f.pour ?? "").slice(0, 120), inclus: (Array.isArray(f.inclus) ? f.inclus : []).slice(0, 8).map((x: any) => String(x).slice(0, 90)) })); fait.push("formules"); }
    s.collections = Array.isArray(s.collections) ? s.collections : [];
    for (const [i, c] of (Array.isArray(a?.ajouter_collections) ? a.ajouter_collections : []).entries()) { const n = colDe(c, s.collections.length + i); if (s.collections.some((x: any) => x.nom === n.nom)) throw new Error(`La collection ${n.nom} existe déjà : utilise ajouter_champs.`); s.collections.push(n); fait.push(`collection ${n.nom}`); }
    if (s.collections.length > 14) throw new Error("14 collections au plus.");
    for (const x of (Array.isArray(a?.ajouter_champs) ? a.ajouter_champs : [])) { const c = s.collections.find((k: any) => k.nom === snake(x?.collection, "")); if (!c) throw new Error(`Collection inconnue : ${x?.collection}`); for (const ch of colDe({ champs: x?.champs }, 0).champs) if (!c.champs.some((k: any) => k.nom === ch.nom)) c.champs.push(ch); fait.push(`champs de ${c.nom}`); }
    const cols = new Set(s.collections.map((c: any) => c.nom));
    const retirer = new Set((Array.isArray(a?.retirer_ecrans) ? a.retirer_ecrans : []).map(String));
    if (retirer.size) { s.ecrans = s.ecrans.filter((e: any) => !retirer.has(e.id)); fait.push(`${retirer.size} écran(s) retiré(s)`); }
    for (const r of (Array.isArray(a?.renommer_ecrans) ? a.renommer_ecrans : [])) { const e = s.ecrans.find((x: any) => x.id === r?.id); if (!e) throw new Error(`Écran inconnu : ${r?.id}`); if (r.titre) e.titre = String(r.titre).slice(0, 30); if (ICONES.includes(r.icone)) e.icone = r.icone; fait.push(`écran ${e.id} renommé`); }
    for (const [i, x] of (Array.isArray(a?.ajouter_ecrans) ? a.ajouter_ecrans : []).entries()) {
      const pub = x?.public === true || String(x?.id ?? "").startsWith("pub_");
      let id = snake(x?.id ?? x?.titre, `ecran_${s.ecrans.length + i + 1}`); if (pub && !id.startsWith("pub_")) id = `pub_${id}`;
      if (s.ecrans.some((e: any) => e.id === id)) throw new Error(`L'écran ${id} existe déjà : utilise ecrire_ecran pour le réécrire.`);
      const code = await codeControle(app, s, x?.code, id);
      const ecriture = pub && cols.has(snake(x?.ecriture, "")) ? snake(x.ecriture, "") : null;
      s.ecrans.push({ id, titre: String(x?.titre ?? id).slice(0, 30), icone: ICONES.includes(x?.icone) ? x.icone : pub ? "carte" : "liste", but: String(x?.but ?? "").slice(0, 300), code, ok: true,
        ...(pub ? { public: true, lecture: [...new Set([...(Array.isArray(x?.lecture) ? x.lecture : []).map((c: any) => snake(c, "")).filter((c: string) => cols.has(c)), ...(ecriture ? [ecriture] : [])])].slice(0, 4), ecriture } : {}) });
      fait.push(`écran ${id} ajouté`);
    }
    if (Array.isArray(a?.ordre_ecrans) && a.ordre_ecrans.length) { const rang = new Map(a.ordre_ecrans.map((id: any, i: number) => [String(id), i])); s.ecrans.sort((x: any, y: any) => (rang.get(x.id) ?? 99) - (rang.get(y.id) ?? 99)); fait.push("ordre des écrans"); }
    if (Array.isArray(a?.retirer_automatisations) && a.retirer_automatisations.length) { const n = new Set(a.retirer_automatisations.map(String)); s.automatisations = (s.automatisations ?? []).filter((x: any) => !n.has(x.nom)); fait.push("automatisation retirée"); }
    if (Array.isArray(a?.automatisations) && a.automatisations.length) {
      const { nettoyerAutos } = await import("./automatisations.ts"), neuves = nettoyerAutos(a.automatisations, s);
      // Jamais d'automatisation écartée en silence : l'IA l'annoncerait alors qu'elle n'existe pas
      if (neuves.length !== a.automatisations.length || neuves.some((x, i) => x.alors.length !== (a.automatisations[i]?.alors ?? []).length || !!x.si !== !!a.automatisations[i]?.si)) throw new Error("Automatisation refusée : vérifie la collection, les noms de champs, l'événement et l'adresse « a » ({{email}} ou {{client.email}}). Collections : " + s.collections.map((c: any) => `${c.nom} (${c.champs.map((x: any) => x.nom).join(", ")})`).join(" ; "));
      const noms = new Set(neuves.map((x) => x.nom)), garde = (s.automatisations ?? []).filter((x: any) => !noms.has(x.nom)); if (garde.length + neuves.length > 12) throw new Error("12 automatisations au plus.");
      s.automatisations = [...garde, ...neuves]; fait.push(`automatisation ${[...noms].join(", ")}`);
    }
    if (!s.ecrans.some((e: any) => !e.public)) throw new Error("Il faut garder au moins un écran.");
    if (s.ecrans.length > 16) throw new Error("16 écrans au plus : regroupe des fonctions dans un même écran.");
    if (a?.demo && typeof a.demo === "object") { s.demo = { ...(s.demo ?? {}), ...Object.fromEntries(Object.entries(a.demo).filter(([k, v]) => cols.has(k) && Array.isArray(v)).map(([k, v]) => [k, (v as any[]).slice(0, 30)])) }; fait.push("données d'exemple"); }
    if (!fait.length) return { statut: "inchange", note: "Aucun changement demandé." };
    if (enBrouillon) {
      const n = s.ecrans.length, faits = s.ecrans.filter((e: any) => e.code).length;
      await admin.from("saas_apps").update({ brouillon: s, etape: `Écriture des écrans (${faits}/${n})`, maj: new Date().toISOString() }).eq("id", app.id);
      return { statut: "brouillon_modifie", fait, ecrans_restants: s.ecrans.filter((e: any) => !e.code).map((e: any) => e.id) };
    }
    await admin.from("saas_apps").update({ spec: s, version: (app.version ?? 1) + 1, maj: new Date().toISOString() }).eq("id", app.id);
    return { statut: "mis_a_jour", fait, adresse: adresse(app.slug), version: (app.version ?? 1) + 1, suite: "Nouvelle version en ligne ; le robot la revérifie dans les 10 minutes (voir_saas)." };
  }

  if (nom === "voir_saas") {
    const app = await appDuMembre(wsId, a?.app_id);
    const s = (app.brouillon ?? app.spec) as any;
    const e = a?.ecran_id ? (s?.ecrans ?? []).find((x: any) => x.id === a.ecran_id) : null;
    if (a?.ecran_id && !e) throw new Error(`Écran inconnu : ${a.ecran_id}`);
    const v = app.verif as any, aJour = v && v.version === app.version;
    return {
      app_id: app.id, nom: s?.nom, famille: s?.famille ?? null, statut: app.statut, adresse: app.statut === "pret" ? adresse(app.slug) : null, version: app.version,
      collections: s?.collections ?? [], ecrans: (s?.ecrans ?? []).map((x: any) => ({ ecran_id: x.id, titre: x.titre, public: !!x.public, ecrit: !!x.code, lignes: x.code ? String(x.code).split("\n").length : 0 })),
      ...(e ? {} : { presentation: { slogan: s?.slogan ?? null, accroche: s?.pitch ?? null, page: s?.page ?? null, formules: s?.formules ?? [], atouts: s?.atouts ?? [], faq: s?.faq ?? [], couleur: s?.design?.couleurs?.primary ?? s?.couleur ?? null, embleme: s?.embleme ?? null }, automatisations: s?.automatisations ?? [] }),
      ...(e ? { ecran: { ecran_id: e.id, titre: e.titre, but: e.but, code: e.code ?? null } } : {}),
      verification: aJour ? { ok: v.ok, a_corriger: (v.resultats ?? []).filter((r: any) => !r.ok).map((r: any) => ({ ecran_id: r.id, probleme: r.erreur })) } : app.statut === "pret" ? "en attente : le robot vérifie cette version dans les 10 minutes" : "le SaaS n'est pas encore en ligne",
    };
  }
  throw new HttpError(400, `Outil inconnu : ${nom}`);
}
