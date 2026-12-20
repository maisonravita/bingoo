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
export const OBJECTIFS = [500, 1000, 2000, 3000, 5000, 10000, 25000, 50000, 100000, 1000000];
export const STRATEGIES = [
  { id: "prouve", titre: "Un marché déjà prouvé", description: "Des entreprises avec des revenus vérifiés." },
  { id: "jeune", titre: "Un jeune SaaS en croissance", description: "Des SaaS de moins d’un an, en croissance positive." }
];
// Offres V1 à venir : le catalogue commercial affiché ne définit pas les droits serveur.
export const OFFRES_V1 = [
  { key: "bingoo_pro", label: "Bingoo Pro", price: 9.99, methode: "Construis avec ton IA connectée", cta: "Choisir Pro",
    points: ["50 fiches détaillées / mois", "10 rapports / mois", "30 publicités / mois (5 par SaaS)", "2 projets actifs · 1 hébergé par Bingoo", "Dossier de lancement et optimisation de ton idée", "Connecteur Bingoo pour ChatGPT ou Claude", "Construction avec ton IA, directement dans Bingoo", "1 SaaS hébergé par Bingoo"] },
  { key: "bingoo_build", label: "Bingoo Build", price: 24.99, methode: "Confie la construction à Bingoo", cta: "Choisir Build", recommended: true,
    points: ["200 fiches détaillées / mois", "50 rapports / mois", "150 publicités / mois", "4 projets actifs · 3 hébergés par Bingoo", "Dossier, optimisation et connexion IA", "Construction et modifications par Bingoo (crédits IA)", "Import ZIP, publication et hébergement intégré (en préparation)", "4 vidéos UGC / mois", "2 vidéos motion design autonomes / mois + via ton IA"] },
  { key: "bingoo_studio", label: "Bingoo Studio", price: 49.99, methode: "Construis et développe tes campagnes", cta: "Choisir Studio",
    points: ["500 fiches détaillées / mois", "100 rapports / mois", "500 publicités / mois", "8 projets actifs · 6 hébergés par Bingoo", "Tous les outils de construction Build", "Construction et modifications (crédits IA)", "Import ZIP, publication et hébergement intégré (en préparation)", "12 vidéos UGC / mois", "8 vidéos motion design autonomes / mois + via ton IA"] }
];
// Les fiches du catalogue reprennent souvent le texte d'origine du SaaS, en anglais : on le signale au lieu de le présenter comme une analyse.
const MOTS_EN=/\b(the|your|you|and|with|for|that|tired|build|get|our|from|into|without|instantly|easily|free|of|through|to|is|are|all|more|any|this|it)\b/gi;
const MOTS_FR=/\b(le|la|les|des|une|pour|avec|vos|votre|sans|qui|est|dans|du|aux|et)\b/gi;
export function estAnglais(t){
  if(typeof t!=="string"||t.length<12)return false;
  const en=(t.match(MOTS_EN)??[]).length, fr=(t.match(MOTS_FR)??[]).length;
  return en>=2&&en>fr;
}
export const SECTEURS_DEFAUT = ["Gestion de projet", "Réseaux sociaux", "Marketing et SEO", "Développeurs et no-code", "IA et automatisation", "CRM et ventes", "Éducation", "Santé"];
const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const finite = (v, fallback, min, max) => {
  const num = Number(v);
  return v !== "" && v != null && Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback;
};
// Seuls les champs de l’aperçu public peuvent aussi être conservés dans le brouillon.
export function lireCarteSaas(raw) {
  const domaine = text(raw?.domaine,120).toLowerCase().replace(/^www\./,"");
  const nom = text(raw?.nom,100), revenu = raw?.revenu_30j;
  if (!nom || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domaine) || !Number.isFinite(revenu) || revenu <= 0 ||
      !Number.isFinite(Date.parse(raw?.verifie_at))) return null;
  let vignette = null;
  try { const u = new URL(raw.vignette); if(u.protocol==="https:"&&!u.username&&!u.password&&u.href.length<=2000)vignette=u.href; } catch {}
  return {domaine,nom,revenu_30j:revenu,verifie_at:raw.verifie_at,vignette,
    categorie:text(raw.categorie,60),pays:text(raw.pays,3),fait:text(raw.fait,280),
    pour_qui:text(raw.pour_qui,180),g:Number.isFinite(raw.g)?raw.g:null};
}
export function lireVitrine(raw) {
  const cartes=[],vus=new Set();
  for(const item of Array.isArray(raw?.cartes)?raw.cartes:[]){
    const c=lireCarteSaas(item);
    if(!c||vus.has(c.domaine))continue;
    vus.add(c.domaine);
    const mini=Array.isArray(item.mini)&&item.mini.length>=5&&item.mini.length<=12&&item.mini.every(v=>Number.isFinite(v)&&v>=0&&v<=100)?item.mini:[];
    cartes.push({domaine:c.domaine,nom:c.nom,categorie:c.categorie,revenu_30j:c.revenu_30j,verifie_at:c.verifie_at,g:c.g,mini});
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
    if(!c||vues.has(c.domaine)||(objectif!==null&&(c.revenu_30j<objectif*0.5||c.revenu_30j>objectif*1.5)))continue;
    vues.add(c.domaine);cartes.push(c);
    if(cartes.length===2)break;
  }
  return {cartes,verrouille:raw?.verrouille===true,total:Number.isSafeInteger(raw?.total)&&raw.total>=cartes.length?raw.total:null,
    filtres:{categorie:text(raw?.filtres?.categorie,60)||null,jeune:raw?.filtres?.jeune===true,
      objectif}};
}
export const INTENTIONS_ACCUEIL = INTENTIONS.slice(0,3);
export function lireCartesDecouverte(raw,mode) {
  const max=mode==="tendances"?5:2, cartes=[], vus=new Set();
  for(const item of Array.isArray(raw?.cartes)?raw.cartes:[]){
    const c=lireCarteSaas(item); if(!c||vus.has(c.domaine))continue;
    vus.add(c.domaine);cartes.push(c);if(cartes.length===max)break;
  }
  return cartes;
}
export function parcoursPour(intent) {
  if(intent==="tendances")return ["intention","tendances","projet","offres"];
  if(intent==="idee_personnelle")return ["intention","idee","idee_resultats","offres"];
  return ["concurrents", "publicites"].includes(intent)
    ? ["intention", "marche", "opportunites", "offres"]
    : ["intention", "ambition", "marche", "opportunites", "projet", "offres"];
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
export function proposerNomProjet(source) {
  if(!source)return "";
  const {racines}=univers(source), suffixes=["o","a","is","um","ia","eo","ys","on"];
  const seed=Array.from(source.domaine||source.nom||"").reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
  const marque=identite(source.nom), domaine=identite(String(source.domaine||"").split(".")[0]);
  for(let i=0;i<32;i++){
    const nom=racines[(seed+i)%racines.length]+suffixes[(Math.floor(seed/racines.length)+Math.floor(i/racines.length))%suffixes.length];
    const cle=identite(nom);
    if(![marque,domaine].some(x=>x.length>=3&&(cle.includes(x)||x.includes(cle))))return nom;
  }
  return "Projet "+(seed%10000).toString().padStart(4,"0");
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
export function preparerProjet(raw, source) {
  const carte=lireCarteSaas(source);
  if(!carte)return normaliserBrouillon(raw);
  const precedent=normaliserBrouillon(raw), meme=precedent.inspiration?.domaine===carte.domaine;
  return normaliserBrouillon({...precedent,inspiration:carte,miniAnalyse:meme?precedent.miniAnalyse:null,projectName:meme?precedent.projectName:proposerNomProjet(carte),clientele:carte.pour_qui||(meme?precedent.clientele:""),difference:meme?precedent.difference:""});
}

export function normaliserBrouillon(raw = {}) {
  raw = raw && typeof raw === "object" ? raw : {};
  const inspiration=lireCarteSaas(raw.inspiration);
  const miniAnalyse=lireMiniAnalyse(raw.miniAnalyse,inspiration?.domaine);
  return {
    version: 1,
    intent: INTENTIONS.some(x => x.id === raw.intent) ? raw.intent : "",
    goal: finite(raw.goal, 10000, 500, 1000000),
    price: finite(raw.price, 39, 0.01, 100000),
    category: text(raw.category, 60),
    strategy: STRATEGIES.some(x => x.id === raw.strategy) ? raw.strategy : "prouve",
    idea: text(raw.idea, 400),
    projectName: text(raw.projectName, 100)||proposerNomProjet(inspiration),
    inspiration, miniAnalyse,
    clientele: inspiration?.pour_qui||text(raw.clientele,180)||miniAnalyse?.clientele||"",
    difference: text(raw.difference,280),
    // L'offre du membre, avec ses mots (ce qu'il vend, à qui, à quel prix, ce que son SaaS doit faire) : Bingoo et son IA la suivent
    offre: text(raw.offre,1500),
    selectedPlan: OFFRES_V1.some(x => x.key === raw.selectedPlan) ? raw.selectedPlan : null,
  };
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

