// Connecteur Bingoo! pour Claude, ChatGPT et tout client MCP (protocole Model Context Protocol, transport HTTP sans session).
// Adresse : /functions/v1/t/mcp/<clé>  (ou la clé en « Authorization: Bearer »). La clé se crée dans Bingoo! (Réglages > Connecteur).
// Aucun appel d'IA côté Bingoo! : c'est l'IA du client qui pose les questions, Bingoo! fournit les données.
// deno-lint-ignore-file no-explicit-any
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.45.4";

const SITE = "https://bingoo.fr";

const INSTRUCTIONS = `Bingoo! sert aussi à CONSTRUIRE et mettre en ligne un SaaS avec l'utilisateur : quand il veut lancer sa version d'un SaaS ou créer un logiciel, appelle guide_construction, puis preparer_saas, propose ta conception, puis creer_saas et ecrire_ecran pour chaque écran ; termine en donnant l'adresse du SaaS en ligne, et corrige avec voir_saas ce que le robot de vérification signale.
Bingoo! propose un catalogue court de SaaS qu'il sait construire, chacun avec un revenu à preuve publique : soit le chiffre d'affaires de l'entreprise (comptes déposés), soit un montant publié par le fondateur. Donne toujours le montant tel quel (champ revenu), sa date, sa preuve et le lien source.
Le chiffre d'affaires d'une entreprise peut couvrir d'autres activités et n'est pas un bénéfice : dis-le. Ne le convertis pas en revenu mensuel et n'invente jamais de croissance.
« niveau » : constructible (Bingoo! le livre en entier) ou adaptable (version simplifiée, décrite dans « version_simplifiee »).
Pour « trouve-moi un SaaS dans X » : appelle chercher_saas avec le métier ou le secteur. S'il n'y a rien, dis-le, puis propose valider_idee. Les « inspirations » servent à étudier un marché : revenus inconnus, faisabilité à vérifier dans Bingoo! avant de construire. Dis-le toujours.
Pour suivre un SaaS (alerte chaque lundi quand ses prix, son recrutement ou ses nouveautés bougent) : suivre_saas.
N'emploie jamais les mots « copie » ou « copier » : on parle de « lancer sa version » d'un SaaS (mêmes fonctionnalités, son nom, ses mots, son design).
Si une réponse contient « offre: gratuite », les chiffres marqués « réservé aux abonnés Bingoo! » sont masqués : ne les invente jamais, dis-le à l'utilisateur et donne-lui le lien d'abonnement.`;

const outils = () => [
  { name: "chercher_saas", description: "Cherche dans le catalogue Bingoo! : des SaaS que Bingoo! sait construire, avec un revenu à preuve publique (montant, date, source), le niveau de faisabilité et le lien Bingoo!. Sans critère : tout le catalogue.",
    inputSchema: { type: "object", properties: {
      texte: { type: "string", description: "Métier, besoin ou nom, ex. « devis », « recrutement », « formation »." },
      categorie: { type: "string", description: "Secteur exact, ex. « CRM et ventes »." },
      nombre: { type: "number", description: "Nombre de résultats (1 à 20, 10 par défaut)." },
    } } },
  { name: "fiche_saas", description: "La fiche d'un SaaS du catalogue Bingoo! : ce qu'il fait, pour qui, prix affiché, revenu avec sa preuve et sa date, niveau de faisabilité et version simplifiée éventuelle.",
    inputSchema: { type: "object", properties: { domaine: { type: "string", description: "Adresse du SaaS, ex. tally.so" } }, required: ["domaine"] } },
  { name: "suivre_saas", description: "Ajoute un SaaS aux suivis du compte Bingoo! : alerte chaque lundi quand ses prix, son recrutement ou ses nouveautés bougent.", inputSchema: { type: "object", properties: { domaine: { type: "string" } }, required: ["domaine"] } },
  { name: "chercher_applis", description: "Cherche des applis mobiles (App Store, hors jeux) : nom, éditeur, catégorie, note, nombre d'avis, prix, abonnement ou non, et meilleur rang dans le classement « meilleures recettes » de leur catégorie (Apple ne publie pas les revenus : ce rang est le seul signal public).",
    inputSchema: { type: "object", properties: {
      texte: { type: "string", description: "Mots-clés cherchés dans le nom, l'éditeur et la description, ex. « calorie », « invoice »." },
      categorie: { type: "string", description: "Catégorie App Store en français, ex. « Productivité », « Forme et santé », « Finance »." },
      abonnement: { type: "boolean", description: "Seulement les applis avec un abonnement." },
      tri: { type: "string", enum: ["avis", "revenus", "note", "recent"], description: "avis (les plus utilisées), revenus (meilleur rang recettes), note, recent (mises à jour récemment)." },
      nombre: { type: "number", description: "Nombre de résultats (1 à 30, 10 par défaut)." },
    } } },
  { name: "valider_idee", description: "Confronte une idée de SaaS ou d'appli à ce que Bingoo! connaît : concurrents proches, prix médian, applis mobiles du même type. Donne ensuite ton propre verdict à partir de ces données, sans inventer de chiffre.",
    inputSchema: { type: "object", properties: { idee: { type: "string", description: "L'idée en une phrase, ex. « facturation pour freelances »." } }, required: ["idee"] } },
  { name: "mes_favoris", description: "Les SaaS et applis mobiles mis en favoris (cœur) dans le compte Bingoo!, avec leur prix, catégorie, note et lien.", inputSchema: { type: "object", properties: {} } },
  { name: "mes_suivis", description: "Les SaaS et catégories suivis par le compte Bingoo!.", inputSchema: { type: "object", properties: {} } },
];

// Comptes gratuits : 20 questions par mois et par espace, revenus et chiffres d'affaires masqués (comme la vitrine du site).
export const QUOTA_GRATUIT = 20;
export const QUOTA_PAYANT = 5000;
// V1 gratuit : appels aux outils de construction par mois et par espace (construire un SaaS en demande une cinquantaine)
export const QUOTA_CONSTRUIRE_GRATUIT = 300;
const ABONNEMENT = `${SITE}/#/abonnement`;
export const MASQUE = "réservé aux abonnés Bingoo!";
const CHIFFRES = new Set(["revenu", "mrr", "mrr_declare", "mrr_min", "croissance_30j", "croissance_mrr_30j", "croissance_3_mois", "crois", "encaisse_30j", "abonnes", "visiteurs_30j", "succes", "trustmrr", "estimation", "revenu_par_jour_30j", "courbe_mensuelle", "revenu_median_mois", "revenu_cumule_mois", "croissance_mediane_30j", "avec_revenu_verifie", "prix_vente", "rang_web", "preuve", "revenu", "montant", "multiple", "copiable_raisons"]);
export function masquer(v: any): any {
  if (Array.isArray(v)) return v.map(masquer);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, CHIFFRES.has(k) ? (x == null ? null : MASQUE) : masquer(x)]));
  return v;
}
// Ce que l'offre gratuite ne fait pas du tout : tout le contenu est un revenu.
export const PAYANT_SEUL = new Set<string>();

const lien = (d: string) => `${SITE}/#/explorer/${d}`;
const nb = (v: unknown, def: number, max: number) => Math.max(1, Math.min(max, Math.round(Number(v ?? def)) || def));

// deno-lint-ignore no-explicit-any
async function avecNiveau(admin: SupabaseClient, lignes: any[]) {
  const { data } = await admin.from("faisabilite").select("cle, niveau, adaptation").in("cle", lignes.map((x) => "d:" + x.domaine));
  const par = new Map((data ?? []).map((x: any) => [x.cle, x]));
  return lignes.map((x) => { const f: any = par.get("d:" + x.domaine); return { nom: x.nom, domaine: x.domaine, categorie: x.categorie, pays: x.pays, fait: x.fait, pour_qui: x.pour_qui,
    revenu: x.montant_affiche, date: x.date_chiffre, preuve: x.preuve === "comptes" ? "comptes déposés de l'entreprise" : "publié par le fondateur", source: x.source,
    niveau: f?.niveau ?? null, version_simplifiee: f?.niveau === "adaptable" ? f.adaptation : null, lien_bingoo: lien(x.domaine), lancer_ma_version: `${SITE}/#/explorer/lancer?d=${x.domaine}` }; });
}

async function appeler(admin: SupabaseClient, ws: string, nom: string, a: any) {
  if (nom === "chercher_saas") {
    const n = nb(a?.nombre, 10, 20), cat = String(a?.categorie ?? "").trim().toLowerCase();
    const { data, error } = await admin.rpc("explorer_reussites_chercher_v2", { q: String(a?.texte ?? "").slice(0, 200), lim: 20 });
    if (error) throw new Error("Catalogue indisponible pour le moment.");
    const lignes = (data ?? []).filter((x: any) => !cat || String(x.categorie).toLowerCase().includes(cat)).slice(0, n);
    const saas = await avecNiveau(admin, lignes);
    // Peu de résultats vérifiés : on complète avec les inspirations (revenus inconnus, faisabilité à vérifier)
    const texte = String(a?.texte ?? "").trim();
    const { data: insp } = texte && saas.length < n ? await admin.rpc("explorer_inspirations_chercher", { q: texte.slice(0, 100), lim: n - saas.length }) : { data: [] };
    return { total: saas.length, saas, inspirations: (insp ?? []).filter((x: any) => !cat || String(x.categorie).toLowerCase().includes(cat)).map((x: any) => ({ nom: x.nom, domaine: x.domaine, categorie: x.categorie, fait: x.fait, prix_affiche: x.prix, revenu: null, niveau: "à vérifier dans Bingoo! avant de construire", lien_bingoo: lien(x.domaine) })) };
  }
  if (nom === "fiche_saas") {
    const d = String(a?.domaine ?? "").trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase();
    const { data: f } = await admin.rpc("explorer_fiche_v2", { d });
    if (!f) return { trouve: false, message: `${d} n'est pas dans le catalogue Bingoo!. Appelle chercher_saas pour voir ceux que Bingoo! sait construire.` };
    const [base] = await avecNiveau(admin, [f as any]);
    return { ...base, prix_affiche: (f as any).prix ?? null, description: (f as any).description ?? null };
  }
  if (nom === "suivre_saas") {
    const d = String(a?.domaine ?? "").trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase();
    const { data: s } = await admin.from("saas").select("id, nom").eq("domaine", d).eq("statut", "ok").maybeSingle();
    if (!s) return { ok: false, message: `${d} n'est pas (encore) dans Bingoo!.` };
    const { data: deja } = await admin.from("saas_suivis").select("id").eq("workspace_id", ws).eq("saas_id", s.id).maybeSingle();
    if (!deja) { const { error } = await admin.from("saas_suivis").insert({ workspace_id: ws, saas_id: s.id }); if (error) return { ok: false, message: /offre/i.test(error.message) ? error.message : "Suivi impossible pour l'instant, réessaie." }; }
    return { ok: true, message: `${s.nom} est suivi : alerte chaque lundi s'il bouge.`, lien_bingoo: lien(d) };
  }
  if (nom === "chercher_applis") {
    const { data, error } = await admin.rpc("saas_mobiles_liste", { p_q: a?.texte ? String(a.texte) : null, p_categorie: a?.categorie ? String(a.categorie) : null, p_tri: a?.tri ?? "avis", p_abonnement: a?.abonnement === true ? true : null, p_offset: 0 });
    if (error) throw new Error(error.message);
    const rows = (data ?? []).slice(0, nb(a?.nombre, 10, 30));
    return { total: rows[0]?.total ?? 0, applis: rows.map(({ total: _t, icone: _i, ...x }: any) => x) };
  }
  if (nom === "valider_idee") {
    const { data, error } = await admin.rpc("saas_valider_idee", { p_texte: String(a?.idee ?? "").slice(0, 500) });
    if (error) throw new Error(error.message);
    return { ...data, top: (data?.top ?? []).map((s: any) => ({ ...s, lien_bingoo: lien(s.domaine) })) };
  }
  if (nom === "mes_favoris") {
    const { data } = await admin.from("saas_favoris").select("created_at, saas:saas_id(nom, domaine, description, categorie, prix_entree_eur), appli:mobile_id(nom, editeur, categorie, note, avis, rang_revenus, url)").eq("workspace_id", ws).order("created_at", { ascending: false });
    return { favoris: (data ?? []).map((x: any) => x.saas
      ? { type: "saas", nom: x.saas.nom, domaine: x.saas.domaine, description: x.saas.description, categorie: x.saas.categorie, prix_entree_eur: x.saas.prix_entree_eur, lien_bingoo: lien(x.saas.domaine), lancer_ma_version: `${SITE}/#/explorer/lancer?d=${x.saas.domaine}` }
      : { type: "appli", ...x.appli }) };
  }
  if (nom === "mes_suivis") {
    const { data } = await admin.from("saas_suivis").select("categorie, saas:saas_id(nom, domaine)").eq("workspace_id", ws);
    return { suivis: (data ?? []).map((x: any) => x.saas ? { nom: x.saas.nom, domaine: x.saas.domaine, lien_bingoo: lien(x.saas.domaine) } : { categorie: x.categorie }) };
  }
  throw new Error(`Outil inconnu : ${nom}`);
}

const json = (o: unknown, status = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "Access-Control-Allow-Origin": "*", ...extra } });

export async function mcpBingoo(req: Request, admin: SupabaseClient, cleChemin: string | null) {
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, authorization, mcp-session-id, mcp-protocol-version", "Access-Control-Allow-Methods": "POST, GET, OPTIONS, DELETE" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Connecteur Bingoo! : envoie des requêtes MCP en POST.", { status: 405, headers: { ...cors, Allow: "POST" } });
  const cle = cleChemin || (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const empreinte = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cle)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const { data: k } = cle ? await admin.from("saas_api_cles").select("id, workspace_id, appels, appels_mois, mois, revoquee").eq("empreinte", empreinte).maybeSingle() : { data: null };
  if (!k || k.revoquee) return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Clé Bingoo! invalide ou révoquée : crée-en une dans Bingoo!, menu « Demande à Bingoo! », onglet « Dans Claude ou ChatGPT »." } }, 401, cors);
  const { data: regime, error: droitsErreur } = await admin.rpc("bingoo_v1_plan", { p_ws: k.workspace_id });
  // V1 : connecteur ouvert à Bingoo Pro et Build (et à l'offre choisie en mode test, calculé par bingoo_v1_plan)
  const v1 = regime === "pro" || regime === "build";
  // V1 gratuit : construire son SaaS avec son IA est gratuit (outils de construction seulement) ; la mise en ligne demande Pro
  const v1Gratuit = regime === "free";
  if (droitsErreur || (regime !== "legacy" && !v1 && !v1Gratuit)) return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: droitsErreur ? "Droits indisponibles." : `Le connecteur Bingoo! est inclus dans Bingoo Premium : ${SITE}/#/explorer/bureau` } }, droitsErreur ? 503 : 402, cors);
  let corps: any; try { corps = await req.json(); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON invalide" } }, 400, cors); }
  const traiter = async (m: any) => {
    if (!m || typeof m !== "object") return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Requête invalide" } };
    if (m.id === undefined || m.id === null) return null; // notification : pas de réponse
    try {
      if (m.method === "initialize") return { jsonrpc: "2.0", id: m.id, result: { protocolVersion: m.params?.protocolVersion ?? "2025-03-26", capabilities: { tools: { listChanged: false } }, serverInfo: { name: "Bingoo!", version: "1.0.0" }, instructions: INSTRUCTIONS } };
      if (m.method === "ping") return { jsonrpc: "2.0", id: m.id, result: {} };
      if (m.method === "tools/list") { const { OUTILS_CONSTRUIRE } = await import("./mcp-construire.ts"); return { jsonrpc: "2.0", id: m.id, result: { tools: [...outils(), ...OUTILS_CONSTRUIRE] } }; }
      if (m.method === "tools/call") {
        if (v1Gratuit) {
          const { OUTILS_CONSTRUIRE_NOMS, appelerConstruire } = await import("./mcp-construire.ts");
          const nomOutil = String(m.params?.name ?? "");
          if (!OUTILS_CONSTRUIRE_NOMS.has(nomOutil) || nomOutil === "publicite_a_adapter") throw new Error(`Cet outil est inclus dans Bingoo Premium (29,99 € par mois). Avec l'offre gratuite, ton IA peut construire ton SaaS dans Bingoo ; sa mise en ligne et les données du catalogue demandent Bingoo Premium : ${SITE}/#/explorer/bureau`);
          const mois = new Date().toISOString().slice(0, 7);
          const { data: cles } = await admin.from("saas_api_cles").select("appels_mois, mois").eq("workspace_id", k.workspace_id);
          const total = (cles ?? []).reduce((t: number, c: any) => t + (c.mois === mois ? c.appels_mois ?? 0 : 0), 0);
          if (total >= QUOTA_CONSTRUIRE_GRATUIT) throw new Error(`Les ${QUOTA_CONSTRUIRE_GRATUIT} appels gratuits de ce mois sont utilisés. Ils reviennent le 1er du mois prochain, ou tout de suite avec Bingoo Premium : ${SITE}/#/explorer/bureau`);
          const ceMois = k.mois === mois ? (k.appels_mois ?? 0) : 0;
          await admin.from("saas_api_cles").update({ appels: (k.appels ?? 0) + 1, appels_mois: ceMois + 1, mois, dernier_usage: new Date().toISOString() }).eq("id", k.id);
          const rc = masquer(await appelerConstruire(k.workspace_id, nomOutil, m.params?.arguments ?? {}));
          return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: JSON.stringify(rc) }], structuredContent: rc } };
        }
        // L'abonnement est vérifié à chaque question : un abonnement terminé repasse aussitôt en offre gratuite.
        const paye = v1 ? true : (await admin.rpc("saas_cle_payante", { p_ws: k.workspace_id })).data;
        const mois = new Date().toISOString().slice(0, 7);
        const ceMois = k.mois === mois ? (k.appels_mois ?? 0) : 0;
        if (paye) {
          if (ceMois >= QUOTA_PAYANT) throw new Error(`Limite de ${QUOTA_PAYANT} questions ce mois-ci pour cette clé : elle repart le 1er du mois prochain.`);
        } else {
          if (PAYANT_SEUL.has(m.params?.name)) throw new Error(`Cet outil est réservé aux abonnés Bingoo! (offre gratuite : revenus masqués). Pour tout débloquer : ${ABONNEMENT}`);
          // quota compté sur tout l'espace, pour qu'une nouvelle clé ne remette pas le compteur à zéro
          const { data: cles } = await admin.from("saas_api_cles").select("appels_mois, mois").eq("workspace_id", k.workspace_id);
          const total = (cles ?? []).reduce((t: number, c: any) => t + (c.mois === mois ? c.appels_mois ?? 0 : 0), 0);
          if (total >= QUOTA_GRATUIT) throw new Error(`Les ${QUOTA_GRATUIT} questions gratuites de ce mois sont utilisées. Elles reviennent le 1er du mois prochain, ou tout de suite avec un abonnement Bingoo! : ${ABONNEMENT}`);
        }
        await admin.from("saas_api_cles").update({ appels: (k.appels ?? 0) + 1, appels_mois: ceMois + 1, mois, dernier_usage: new Date().toISOString() }).eq("id", k.id);
        const a = m.params?.arguments ?? {};
        // Outils de construction (mode « Construire avec mon IA ») : réservés aux abonnés qui peuvent construire, contrôlé dans l'outil
        const { OUTILS_CONSTRUIRE_NOMS, appelerConstruire } = await import("./mcp-construire.ts");
        if (OUTILS_CONSTRUIRE_NOMS.has(m.params?.name)) {
          const rc = await appelerConstruire(k.workspace_id, m.params.name, a);
          return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: JSON.stringify(rc) }], structuredContent: rc } };
        }
        let r = await appeler(admin, k.workspace_id, m.params?.name, a);
        // V1 : une fiche détaillée consomme le quota du mois (Pro 50, Build 200), comme dans l'Explorer
        if (v1 && m.params?.name === "fiche_saas" && r?.domaine) {
          const { data: ok } = await admin.rpc("bingoo_v1_reserver", { p_ws: k.workspace_id, p_genre: "fiche", p_domaine: r.domaine, p_item: "" });
          if (!ok) throw new Error(`Tu as utilisé toutes les fiches détaillées de ton offre ce mois-ci. Elles reviennent le 1er du mois prochain.`);
        }
        if (!paye) r = { offre: "gratuite", a_savoir: `Offre gratuite : ${QUOTA_GRATUIT} questions par mois, revenus, croissance et trafic masqués (« ${MASQUE} »). Dis-le à l'utilisateur et donne-lui ce lien pour tout voir : ${ABONNEMENT}`, ...masquer(r) };
        return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: JSON.stringify(r) }], structuredContent: r } };
      }
      if (m.method === "resources/list") return { jsonrpc: "2.0", id: m.id, result: { resources: [] } };
      if (m.method === "prompts/list") return { jsonrpc: "2.0", id: m.id, result: { prompts: [] } };
      return { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: `Méthode inconnue : ${m.method}` } };
    } catch (e) {
      if (m.method === "tools/call") return { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: `Erreur : ${(e as Error).message}` }], isError: true } };
      return { jsonrpc: "2.0", id: m.id, error: { code: -32603, message: (e as Error).message } };
    }
  };
  if (Array.isArray(corps)) {
    const r = (await Promise.all(corps.map(traiter))).filter(Boolean);
    return r.length ? json(r, 200, cors) : new Response(null, { status: 202, headers: cors });
  }
  const r = await traiter(corps);
  return r ? json(r, 200, cors) : new Response(null, { status: 202, headers: cors });
}
