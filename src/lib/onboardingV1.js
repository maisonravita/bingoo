import { refProjet } from "../../supabase/functions/_shared/faisabilite-regles.mjs";
// Contrat de la nouvelle offre — clés distinctes des abonnements historiques.
// Ces clés ne déclenchent un paiement que si le serveur renvoie le contrat correspondant.
export const INTENTIONS = [
  { id: "idee", titre: "Trouver mon business", description: "Découvre des SaaS rentables adaptés à ton objectif." },
  { id: "tendances", titre: "Explorer les tendances", description: "Découvre des SaaS en pleine croissance." },
  { id: "idee_personnelle", titre: "J’ai déjà une idée", description: "Trouve des SaaS similaires et améliore ton idée avec Bingoo." },
  { id: "validation", titre: "Vérifier mon idée", description: "Est-ce que le marché existe et rapporte vraiment ?" },
  { id: "concurrents", titre: "Voir mes concurrents", description: "Qui fait la même chose ?" },
  { id: "publicites", titre: "Trouver des pubs", description: "Les pubs et vidéos disponibles dans ton marché." }
];
export const QUESTIONS_PROFIL = [
  { id: "experience", titre: "Ton expérience", question: "As-tu déjà lancé un business en ligne ?", aide: "Bingoo s’adapte à ton niveau.", choix: [
    { id: "debutant", label: "C’est ma première fois" }, { id: "essai", label: "J’ai déjà essayé, sans résultat" }, { id: "entrepreneur", label: "Oui, je veux lancer un nouveau projet" }
  ] },
  { id: "motivation", titre: "Ta motivation", question: "Pourquoi veux-tu lancer ton propre business ?", aide: "Bingoo adapte ses recommandations à tes ambitions.", choix: [
    { id: "complement", label: "Générer un revenu complémentaire" }, { id: "independance", label: "Devenir indépendant" }, { id: "reconversion", label: "Quitter mon travail à terme" }, { id: "entreprise", label: "Créer une véritable entreprise" }, { id: "liberte", label: "Avoir plus de liberté" }, { id: "explorer", label: "Explorer de nouvelles opportunités" }
  ] },
  { id: "disponibilite", titre: "Ton temps", question: "Combien de temps peux-tu consacrer à ton projet ?", aide: "Choisis le rythme qui te correspond.", choix: [
    { id: "30min", label: "Moins de 30 minutes par jour" }, { id: "30a60", label: "30 minutes à 1 heure par jour" }, { id: "1a3h", label: "1 à 3 heures par jour" }, { id: "temps_plein", label: "Je suis prêt à m’y consacrer pleinement" }
  ] },
  { id: "technique", titre: "Tes compétences", question: "Quel est ton niveau technique ?", aide: "Pas besoin de savoir coder pour commencer.", choix: [
    { id: "aucune", label: "Je n’ai aucune connaissance technique" }, { id: "outils", label: "Je suis à l’aise avec les outils numériques" }, { id: "ia", label: "J’utilise déjà des outils d’intelligence artificielle" }, { id: "dev", label: "Je sais développer des applications" }
  ] }
];
// Réponses d'avant le 26 déc. 2026, gardées pour les membres déjà inscrits
const ANCIENNES = { "1h": "1a3h", "3h": "temps_plein", nocode: "outils" };
/** Jauge de revenu : 500 à 20 000 € par mois, par paliers de 500 €. */
export const JAUGE = { min: 500, max: 20000, pas: 500 };
export const STRATEGIES = [
  { id: "prouve", titre: "Un marché déjà prouvé", description: "Des entreprises aux revenus prouvés, que Bingoo sait construire." }
];
// Offres V1 à venir : le catalogue commercial affiché ne définit pas les droits serveur.
export const OFFRES_V1 = [
  // 21 déc. 2026 : une seule offre payante. Premium réunit Pro et Build ; les abonnés Pro et Build gardent leur offre.
  { key: "bingoo_premium", label: "Bingoo Premium", price: 29.99, methode: "Bingoo construit, lance et fait grandir ton SaaS", cta: "Lancer mon SaaS", recommended: true,
    points: ["Construction automatique dès le paiement (ou avec ta propre IA)", "Plan d'acquisition sur 30 jours", "3 vidéos UGC créées au lancement, puis 3 par mois", "Hébergement, publication et paiements sur ton Stripe", "Explorer complet et bibliothèque de publicités", "Bingoo Intelligence, Analytics et Growth Engine"],
    limites: "Inclus chaque mois : 3 constructions complètes, 3 SaaS hébergés, 3 vidéos UGC, 200 fiches, 50 rapports et 150 publicités dans Explorer." }
];
export const OFFRE_GRATUITE = { label: "Bingoo Gratuit", price: 0, methode: "Découvre ton futur business",
  points: ["Questionnaire personnalisé", "Des opportunités notées pour toi", "La preuve que ces modèles se vendent déjà", "Un aperçu flouté de ton futur SaaS", "Explorer en accès limité"] };
// Les fiches du catalogue reprennent souvent le texte d'origine du SaaS, en anglais : on le signale au lieu de le présenter comme une analyse.
const MOTS_EN=/\b(the|your|you|and|with|for|that|tired|build|get|our|from|into|without|instantly|easily|free|of|through|to|is|are|all|more|any|this|it)\b/gi;
const MOTS_FR=/\b(le|la|les|des|une|pour|avec|vos|votre|sans|qui|est|dans|du|aux|et)\b/gi;
export function estAnglais(t){
  if(typeof t!=="string"||t.length<12)return false;
  const en=(t.match(MOTS_EN)??[]).length, fr=(t.match(MOTS_FR)??[]).length;
  return en>=2&&en>fr;
}
export const SECTEURS_DEFAUT = ["Gestion de projet", "Réseaux sociaux et contenu", "Marketing et SEO", "Développeurs et no-code", "IA et automatisation", "CRM et ventes", "Éducation et formation", "Santé"];
const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const finite = (v, fallback, min, max) => {
  const num = Number(v);
  return v !== "" && v != null && Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback;
};
// Seuls les champs de l’aperçu public peuvent aussi être conservés dans le brouillon.
export function lireCarteSaas(raw) {
  const domaine = text(raw?.domaine,120).toLowerCase().replace(/^www\./,"");
  const nom = text(raw?.nom,100), revenu = raw?.revenu_30j;
  // Une inspiration (Explorer ou adresse collée) n'a pas de revenu connu : on le dit, on n'invente rien
  const inconnu = raw?.preuve === "inconnu" && !(revenu > 0);
  if (!nom || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domaine) || (!inconnu && (!Number.isFinite(revenu) || revenu <= 0)) ||
      !Number.isFinite(Date.parse(raw?.verifie_at))) return null;
  let vignette = null;
  try { const u = new URL(raw.vignette); if(u.protocol==="https:"&&!u.username&&!u.password&&u.href.length<=2000)vignette=u.href; } catch {}
  return {domaine,nom,revenu_30j:inconnu?0:revenu,verifie_at:raw.verifie_at,vignette,
    categorie:text(raw.categorie,60),pays:text(raw.pays,3),fait:text(raw.fait,280),
    pour_qui:text(raw.pour_qui,180),g:Number.isFinite(raw.g)?raw.g:null,
    montant_affiche:text(raw.montant_affiche,60),preuve:text(raw.preuve,20),date_chiffre:text(raw.date_chiffre,30),source:text(raw.source??raw.source_url,500),...(lireScore(raw.score)?{score:lireScore(raw.score)}:{})};
}
/** Le score calculé par le serveur. Une note absente ou hors bornes ne s'affiche pas. */
export function lireScore(s) {
  if (!Number.isInteger(s?.note) || s.note < 0 || s.note > 100) return null;
  return { note: s.note, label: text(s.label, 60), pour_toi: (Array.isArray(s.pour_toi) ? s.pour_toi : []).map(x => text(x, 160)).filter(Boolean).slice(0, 4), a_savoir: (Array.isArray(s.a_savoir) ? s.a_savoir : []).map(x => text(x, 160)).filter(Boolean).slice(0, 2), methode: text(s.methode, 500),
    axes: (Array.isArray(s.axes) ? s.axes : []).slice(0, 10).map(a => ({ id: text(a?.id, 20), titre: text(a?.titre, 60), note: Number.isInteger(a?.note) ? a.note : null, pourquoi: text(a?.pourquoi, 400) })).filter(a => a.titre) };
}
export function lireVitrine(raw) {
  const cartes=[],vus=new Set();
  for(const item of Array.isArray(raw?.cartes)?raw.cartes:[]){
    const c=lireCarteSaas(item);
    if(!c||vus.has(c.domaine))continue;
    vus.add(c.domaine);
    const mini=Array.isArray(item.mini)&&item.mini.length>=5&&item.mini.length<=12&&item.mini.every(v=>Number.isFinite(v)&&v>=0&&v<=100)?item.mini:[];
    cartes.push({domaine:c.domaine,nom:c.nom,categorie:c.categorie,revenu_30j:c.revenu_30j,verifie_at:c.verifie_at,g:c.g,montant_affiche:c.montant_affiche,preuve:c.preuve,date_chiffre:c.date_chiffre,source:c.source,mini});
    if(cartes.length===5)break;
  }
  return cartes;
}
export function lireCompteurCatalogue(raw) {
  const n=typeof raw==="number"?raw:typeof raw==="string"&&/^\d+$/.test(raw)?Number(raw):null;
  return Number.isSafeInteger(n)&&n>=0?n:null;
}
export function lireSelection(raw) {
  const vues = new Set(), cartes = [];
  const objectif=Number.isFinite(raw?.filtres?.objectif)?raw.filtres.objectif:Number.isFinite(raw?.filtres?.revenu_min)?raw.filtres.revenu_min:null;
  for(const item of Array.isArray(raw?.cartes)?raw.cartes:[]){
    const c=lireCarteSaas(item);
    if(!c||vues.has(c.domaine))continue;
    vues.add(c.domaine);cartes.push(c);
    if(cartes.length===2)break;
  }
  return {cartes,sous_seuil:raw?.sous_seuil===true,verrouille:raw?.verrouille===true,total:Number.isSafeInteger(raw?.total)&&raw.total>=cartes.length?raw.total:null,
    filtres:{categorie:text(raw?.filtres?.categorie,60)||null,jeune:raw?.filtres?.jeune===true,
      objectif}};
}
export const INTENTIONS_ACCUEIL = INTENTIONS.slice(0,3);
/** Pourquoi cette entreprise est proposée, et en quoi elle s'éloigne de ce que le membre a demandé. Rien n'est arrondi en sa faveur. */
export function expliquerCarte(c, { category, goal }) {
  if (c.commun || c.ecart) return { pour: c.commun, ecart: c.ecart };
  const memeSecteur = !!category && c.categorie === category, r = goal > 0 && c.revenu_30j > 0 ? c.revenu_30j / goal : 0;
  return {
    pour: memeSecteur ? `Elle est dans le secteur que tu as choisi : ${category}.` : category ? "" : "Son activité fait partie de celles que Bingoo sait construire.",
    ecart: [category && !memeSecteur ? `Elle n'est pas dans ton secteur : ${c.categorie || "secteur non précisé"} au lieu de ${category}. Bingoo n'a rien de plus proche à te proposer aujourd'hui.` : "",
      r >= 5 ? "Son chiffre d'affaires dépasse de loin ton objectif : c'est une entreprise installée, pas un niveau à attendre au début." : r > 0 && r <= 0.5 ? "Son chiffre d'affaires est en dessous de ton objectif." : ""].filter(Boolean).join(" "),
  };
}
export function lireCartesDecouverte(raw,mode) {
  const max=mode==="tendances"?5:2, cartes=[], vus=new Set();
  for(const item of Array.isArray(raw?.cartes)?raw.cartes:[]){
    const c=lireCarteSaas(item); if(!c||vus.has(c.domaine))continue;
    vus.add(c.domaine);cartes.push({...c,...(mode==="tendances"?{}:{commun:text(item.commun,200),ecart:text(item.ecart,300)})});if(cartes.length===max)break;
  }
  return cartes;
}
export function parcoursPour(intent) {
  if(intent==="tendances")return ["intention","tendances","projet","presentateur","offres"];
  if(intent==="idee_personnelle")return ["intention","idee","idee_resultats","presentateur","offres"];
  return ["concurrents", "publicites"].includes(intent)
    ? ["intention", "marche", "opportunites", "offres"]
    // 21 déc. 2026 : parcours par défaut sans écran de choix d'intention (accessible par « Modifier mon parcours »)
    : intent && !["idee","validation"].includes(intent) ? ["intention", "ambition", "marche", "opportunites", "projet", "presentateur", "offres"]
    : [...QUESTIONS_PROFIL.map(q=>q.id), "ambition", "marche", "opportunites", "projet", "presentateur", "offres"];
}
export function nombreClients(goal, price) {
  return Number.isFinite(Number(goal)) && Number(price) > 0 && Number.isFinite(Number(price))
    ? Math.ceil(Number(goal) / Number(price)) : null;
}
// Suggestions locales : aucune marque, aucun contenu privé ni appel IA payant.
const identite = v => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const univers = c => {
  const cat = String(c?.categorie??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  if(/restaur|commerc|retail|boutique|vente|crm/.test(cat))return {racines:["Taveli","Serveli","Comely","Mercavi"],pistes:["Raccourcir les actions quotidiennes sur mobile.","Simplifier la prise en main pour un petit commerce ou une équipe."]};
  if(/marketing|seo|reseau|publicit/.test(cat))return {racines:["Viseli","Promavi","Campeli","Audelia"],pistes:["Réduire le temps nécessaire pour lancer une première campagne ou analyse.","Présenter les résultats et les prochaines actions de façon claire."]};
  if(/gestion|productiv|projet/.test(cat))return {racines:["Ordelia","Planavi","Teskeli","Flovena"],pistes:["Réduire le nombre d’étapes pour organiser le travail.","Rendre les informations essentielles accessibles depuis un tableau clair."]};
  if(/donnee|analytic|data|analyse/.test(cat))return {racines:["Dateli","Clarevi","Mesovia","Indiceli"],pistes:["Rendre les indicateurs faciles à comprendre et à exporter.","Proposer une configuration simple avec un premier résultat rapide."]};
  return {racines:["Nuvéli","Alvori","Veluni","Lumavi"],pistes:["Simplifier le parcours jusqu’au premier résultat utile.","Tester les fonctions essentielles avec la clientèle visée avant d’ajouter des options."]};
};
// Nom de marque proposé : deux ou trois syllabes tirées d'un grand choix, selon le SaaS d'origine (domaine + catégorie).
// Avant, 4 racines par univers donnaient sans cesse les mêmes noms (Veluni…, Alvori…). Jamais le nom ni le domaine de l'original.
const DEBUTS=["Ka","Lu","No","Vi","Sa","Ri","Te","Mo","Za","Pe","Ny","Or","El","Bi","Cora","Fla","Gri","Ju","Kel","Mi","Pra","Qui","Sol","Tra","Ver","Xa","Yo","Ze","Ala","Bru","Cle","Dra","Fen","Hal","Iva","Lio","Mar","Nao","Oli","Pal","Ro","Sy","Ti","Ul","Wa"];
const MILIEUX=["","","","li","ra","no","vi","ta","me","so","ri"];
const FINS=["ra","no","vy","lo","ta","mi","ko","sa","ly","ro","va","ne","zo","ka","lia","nio","ria","sto","via","ban","lux","mo","pi","ter","vo","de","na","on","is","ia","eo","um"];
export function proposerNomProjet(source) {
  if(!source)return "";
  const graine=Array.from(String(source.domaine||"")+"|"+String(source.categorie||"")+"|"+String(source.nom||"")).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
  const marque=identite(source.nom), domaine=identite(String(source.domaine||"").split(".")[0]);
  for(let i=0;i<48;i++){
    const h=Math.imul(graine^(i*2654435761),2246822519)>>>0;
    const nom=DEBUTS[h%DEBUTS.length]+MILIEUX[(h>>>7)%MILIEUX.length]+FINS[(h>>>13)%FINS.length];
    const cle=identite(nom);
    if(nom.length>=4&&nom.length<=10&&![marque,domaine].some(x=>x.length>=3&&(cle.includes(x)||x.includes(cle))))return nom.charAt(0)+nom.slice(1).toLowerCase();
  }
  return "Projet "+(graine%10000).toString().padStart(4,"0");
}
export function pistesProjet(source) {
  if(!source)return [];
  return [...univers(source).pistes, "Concevoir une identité visuelle et une interface originales, puis valider les améliorations auprès des utilisateurs."];
}
export function lireMiniAnalyse(raw,domaine) {
  if(!raw||!domaine||raw.domaine!==domaine||!["ia","catalogue"].includes(raw.origine))return null;
  return {domaine,origine:raw.origine,resume:text(raw.resume,360),concept:text(raw.concept,180),
    clientele:text(raw.clientele,180),clientele_inferree:raw.clientele_inferree!==false,
    pistes:Array.isArray(raw.pistes)?raw.pistes.filter(x=>typeof x==="string").map(x=>text(x,170)).filter(Boolean).slice(0,3):[]};
}
export function appliquerMiniAnalyse(raw, result) {
  const d=normaliserBrouillon(raw), a=lireMiniAnalyse(result,d.inspiration?.domaine);
  if(!a)return d;
  const clientele=d.inspiration?.pour_qui || (d.clientele && d.clientele!==d.miniAnalyse?.clientele ? d.clientele : a.clientele);
  return normaliserBrouillon({...d,miniAnalyse:a,clientele});
}
/** Une autre idée est un autre projet : le nom, le secteur et l'offre du précédent ne le suivent pas (les ramoneurs s'appelaient « Cartons », 25 déc. 2026). */
export function changerIdee(raw, avant) {
  const d = normaliserBrouillon(raw), net = (t) => String(t ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  return !net(avant) || net(avant) === net(d.idea) ? d : normaliserBrouillon({ ...d, projectName: "", category: "", clientele: "", difference: "", offre: "", miniAnalyse: null, avatarUgc: null });
}
export function preparerProjet(raw, source) {
  const carte=lireCarteSaas(source);
  if(!carte)return normaliserBrouillon(raw);
  const precedent=normaliserBrouillon(raw), meme=precedent.inspiration?.domaine===carte.domaine;
  return normaliserBrouillon({...precedent,avatarUgc:meme?precedent.avatarUgc:null,inspiration:carte,miniAnalyse:meme?precedent.miniAnalyse:null,projectName:meme?precedent.projectName:proposerNomProjet(carte),clientele:carte.pour_qui||(meme?precedent.clientele:""),difference:meme?precedent.difference:""});
}

const lienSur = v => { try { const u = new URL(v); return u.protocol==="https:"&&!u.username&&!u.password&&u.href.length<=2000 ? u.href : null; } catch { return null; } };
export function lirePresentateur(raw) {
  const id = typeof raw?.id === "string" && /^groupe:[a-z0-9]{6,64}$/i.test(raw.id) ? raw.id : null, nom = text(raw?.nom, 40);
  return id && nom ? { id, nom, genre: raw.genre === "homme" ? "homme" : "femme", image: lienSur(raw.image), video: lienSur(raw.video) } : null;
}
export function normaliserBrouillon(raw = {}) {
  raw = raw && typeof raw === "object" ? raw : {};
  const inspiration=lireCarteSaas(raw.inspiration);
  const miniAnalyse=lireMiniAnalyse(raw.miniAnalyse,inspiration?.domaine);
  return {
    version: 1,
    intent: INTENTIONS.some(x => x.id === raw.intent) ? raw.intent : "idee",
    profilEntrepreneur: Object.fromEntries(QUESTIONS_PROFIL.map(q=>{const v=raw.profilEntrepreneur?.[q.id];return [q.id,ANCIENNES[v]??v];}).filter(([id,v])=>QUESTIONS_PROFIL.find(q=>q.id===id).choix.some(c=>c.id===v))),
    goal: finite(raw.goal, 10000, 500, 1000000),
    price: finite(raw.price, 39, 0.01, 100000),
    category: text(raw.category, 60),
    strategy: STRATEGIES.some(x => x.id === raw.strategy) ? raw.strategy : "prouve",
    idea: text(raw.idea, 600),
    projectName: text(raw.projectName, 100)||proposerNomProjet(inspiration),
    inspiration, miniAnalyse,
    clientele: inspiration?.pour_qui||text(raw.clientele,180)||miniAnalyse?.clientele||"",
    difference: text(raw.difference,280),
    // L'offre du membre, avec ses mots (ce qu'il vend, à qui, à quel prix, ce que son SaaS doit faire) : Bingoo et son IA la suivent
    offre: text(raw.offre,1500),
    // Qui construit : Bingoo (par défaut) ou l'IA du membre, par le connecteur
    // Présentateur des trois vidéos de lancement (avatar HeyGen) ; absent = Bingoo choisit
    ...(lirePresentateur(raw.avatarUgc) ? { avatarUgc: lirePresentateur(raw.avatarUgc) } : {}),
    ...(raw.mode === "ia" ? { mode: "ia" } : {}),
    selectedPlan: OFFRES_V1.some(x => x.key === raw.selectedPlan) ? raw.selectedPlan : null,
    // Écran où le membre en était : retrouvé s'il ferme la page. Un écran qui n'existe pas dans son parcours est ignoré.
    ...(parcoursPour(raw.intent || "idee").includes(raw.etape) ? { etape: raw.etape } : {}),
  };
}
// Présentation uniquement : les droits et la génération restent contrôlés côté serveur.
export function detailsApercuProjet(raw, paid) {
  if (!paid) return { masque: true, nom: null, concept: null, clientele: null, prix: null };
  const draft = normaliserBrouillon(raw);
  return { masque: false, nom: draft.projectName, concept: draft.miniAnalyse?.concept || draft.miniAnalyse?.resume || draft.inspiration?.fait || "",
    clientele: draft.clientele, prix: draft.price };
}
// Le retour JSON de l'aperçu ne contient que des agrégats. Aucun domaine ou revenu individuel.
export function lireApercu(raw) {
  const categories = Array.isArray(raw?.categories) ? raw.categories
    .filter(x => typeof x === "string" && x.trim().length > 0 && x.length <= 60).slice(0, 100) : [];
  const total = raw?.total;
  return { categories: [...new Set(categories)], total: Number.isSafeInteger(total) && total >= 0 ? total : null };
}
export function requeteApercu(raw, workspaceId) {
  const draft = normaliserBrouillon(raw);
  return {
    workspace_id: workspaceId,
    categorie: draft.category || null,
    jeune: draft.strategy === "jeune",
    // Objectif EUR utilisé uniquement comme repère de sélection numérique en USD ;
    // l'interface l'annonce explicitement, aucune conversion de devises implicite.
    objectif: ["idee", "validation"].includes(draft.intent) ? draft.goal : null,
    revenu_min: ["idee", "validation"].includes(draft.intent) ? draft.goal : null, // compatibilité déploiement
  };
}
export function offreDisponible(raw, key) {
  const offer = OFFRES_V1.find(o => o.key === key);
  if (!offer || raw?.payments !== true || !Array.isArray(raw.plans)) return false;
  return raw.plans.some(p => p.key === key && p.label === offer.label && Number(p.price) === offer.price &&
    Array.isArray(p.periodes) && p.periodes.some(period => period.key === "mois" && Number(period.parMois) === offer.price));
}
export function resumeProjet(raw) {
  const d = normaliserBrouillon(raw);
  const ligne = [
    d.projectName && "Nom du projet : " + d.projectName,
    ...QUESTIONS_PROFIL.map(q=>{const choix=q.choix.find(c=>c.id===d.profilEntrepreneur[q.id]);return choix? q.titre+" : "+choix.label+".":null;}),
    d.inspiration && "Entreprise d’inspiration : " + d.inspiration.nom + " (" + d.inspiration.domaine + "). Concept public : " + (d.miniAnalyse?.resume||d.inspiration.fait),
    d.miniAnalyse?.concept && "Concept proposé : " + d.miniAnalyse.concept,
    d.clientele && "Ma clientèle : " + d.clientele,
    !d.inspiration && d.difference && "Ma différenciation : " + d.difference,
    d.inspiration && "Pistes d’amélioration à valider : " + (d.miniAnalyse?.pistes.length?d.miniAnalyse.pistes:pistesProjet(d.inspiration)).join(" "),
    d.idea && "Mon idée : " + d.idea,
    d.category && "Marché : " + d.category,
    !["tendances","idee_personnelle"].includes(d.intent) && "Objectif de chiffre d’affaires mensuel : " + d.goal + " € (objectif, non garanti).",
    !["tendances","idee_personnelle"].includes(d.intent) && "Prix mensuel envisagé : " + d.price + " €.",
    "Créer un produit original, sans reprendre la marque, le code ni les contenus protégés d'une entreprise existante.",
  ].filter(Boolean);
  return ligne.join("\n");
}


/** Premium : le lancement automatique suit le membre. Même projet : gardé tel quel. Autre projet : il repart, sauf s'il a déjà servi (SaaS construit ou en construction). */
export function avecLancementAuto(ancien, nouveau) {
  const auto = ancien?.auto;
  if (!auto?.demande) return nouveau;
  const cle = refProjet;
  const servi = ["fini", "construction", "videos", "rendus"].includes(auto.etat);
  // Construction avec l'IA du membre : Bingoo ne lance rien tout seul. Il repart si le membre revient à « Bingoo le construit ».
  if (nouveau?.mode === "ia") return servi ? (cle(ancien) === cle(nouveau) ? { ...nouveau, auto } : nouveau) : { ...nouveau, auto: { demande: auto.demande, etat: "stop" } };
  if (ancien?.mode === "ia" && auto.etat === "stop") return { ...nouveau, auto: { demande: auto.demande, etat: "attente", refus: null } };
  if (cle(ancien) === cle(nouveau)) return { ...nouveau, auto };
  if (["fini", "construction", "videos", "rendus", "stop"].includes(auto.etat)) return nouveau;
  return { ...nouveau, auto: { demande: auto.demande, etat: "attente", refus: auto.refus ?? null } };
}
