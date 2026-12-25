// Contrôle d'un écran AVANT de l'enregistrer, sans IA et en quelques millisecondes (22 déc. 2026). Avant, ces défauts n'étaient vus
// qu'après livraison, par le robot ou par le membre. « bloquant » : l'écran ne marcherait pas ; « finition » : il ferait brouillon.
export const COMPOSANTS = ["Accueil", "FicheRapide", "Barres", "Anneau", "Entonnoir", "Chaleur", "FormulaireEtapes", "Onglets", "TitreCarte", "Avatar", "Tendance", "Kpi", "Segments", "Pastille", "Menu", "Carte", "Entete", "Recherche", "Pill", "Vide", "Bouton", "ChoixRecherche", "Panneau", "Courbe",
  // Espaces de travail : annoncés à l'IA mais oubliés ici, chaque écran qui s'en servait était refusé puis réécrit (et repayé)
  "Etapes", "Semaine", "AFaire", "Fiche", "Frise", "Appel", "Remplissage", "Gestion",
  "Journee", "Boite", "Score", "Occupation", "Chemin", "Indicateurs", "Allure", "Couloirs", "Reservations", "Dossiers", "OccupationJours", "Rendezvous", "Affaires", "Stock", "Factures", "Sessions", "Lecons", "Contenus", "Membres", "Mesures", "Projets", "Travaux", "EspacePrive", "Reglages", "Barre", "Liste", "Chiffres", "Chiffre", "SaisieFamille", "ChampSaisie"];
const FOURNIS = new Set([...COMPOSANTS, "Icone", "Fragment"]);
export const UI = new Set(["Page", "Card", "Stat", "Badge", "Button", "Input", "Textarea", "Select", "Modal", "Table", "Empty", "Loading", "Tabs", "Bar", "Ligne", "Donut", "Progress", "Calendrier", "Kanban", "Icone", "Creneaux", "Editeur", "Chat", "ConstructeurFormulaire", "Questionnaire", "Vitrine", "EditeurVitrine", "Toile", "Tableau", "Fiches", "Formulaire", "Chrono", "Liste", "Galerie", "Fil", "Anneau", "Classement", "Fichier", "BoutonPayer"]);
const tous = (re, t) => [...t.matchAll(re)];
/** Fin d'une balise ouvrante, en sautant ses attributs \${…} et ses textes. seule : la balise se ferme elle-même (/>). */
function finBalise(c, i) {
  let prof = 0, q = null;
  for (; i < c.length; i++) {
    const x = c[i];
    if (q) { if (x === "\\") i++; else if (x === q) q = null; continue; }
    if (x === '"' || x === "'") q = x; else if (x === "{") prof++; else if (x === "}") prof--;
    else if (x === ">" && prof <= 0) return { fin: i + 1, seule: c[i - 1] === "/" };
  }
  return null;
}
// Une vue fiche (en-tête fermé seul) suivie d'une vue liste est correcte : l'ancienne règle la refusait et a fait perdre un SaaS entier (23 déc. 2026)
function pageDansEntete(c) {
  for (const m of tous(/<\$\{Entete\}/g, c)) {
    const b = finBalise(c, m.index + m[0].length); if (!b || b.seule || /\bactions=/.test(c.slice(m.index, b.fin))) continue;
    const f = c.indexOf("</${Entete}>", b.fin); if (f > 0 && /\$\{(?:Kpi|Carte|ui\.Card|ui\.Table|ui\.Kanban|Recherche)\}/.test(c.slice(b.fin, f))) return true;
  }
  return false;
}
/** Un bouton « Copier le lien » vers une page publique qui n'existe pas : le client du client tombe sur une erreur (Elsa, 23 déc. 2026). */
export const liensMorts = (code, spec) => [...new Set([...String(code ?? "").matchAll(/["'](pub_\w+)["']/g)].map((m) => m[1]))].filter((id) => !(spec?.ecrans ?? []).some((e) => e.id === id))
  .map((id) => `Un lien envoyé au client ouvre « ${id} », une page qui n'existe pas (pages : ${(spec?.ecrans ?? []).filter((e) => e.public).map((e) => e.id).join(", ") || "aucune"}). Retire ce lien et son bouton ; si une réponse du client était attendue, l'utilisateur la saisit lui-même ici, dans une fenêtre avec tous les champs de cette donnée.`);
export function controlerEcran(code, ecran, spec) {
  const c = String(code ?? ""), bloquant = [], finition = [];
  if (!/function\s+Ecran\s*\(/.test(c)) return { bloquant: ["Il manque function Ecran(props) { … }."], finition };
  const declares = new Set(tous(/\b(?:function|const|let|class)\s+([A-Z]\w*)/g, c).map((m) => m[1]));
  for (const m of tous(/\{\s*([^}=]*?)\s*\}\s*=/g, c)) for (const n of m[1].split(",")) { const k = n.split(":").pop().trim(); if (/^[A-Z]\w*$/.test(k)) declares.add(k); }
  for (const n of new Set(tous(/<\$\{([A-Z]\w*)\}/g, c).map((m) => m[1]))) if (!FOURNIS.has(n) && !declares.has(n)) bloquant.push(`Le composant ${n} n'existe pas : utilise un composant fourni ou définis-le.`);
  for (const n of new Set(tous(/\bui\.([A-Z]\w*)/g, c).map((m) => m[1]))) if (!UI.has(n)) bloquant.push(`ui.${n} n'existe pas.`);
  for (const n of COMPOSANTS) if (new RegExp(`\\b(?:const|let|class)\\s+${n}\\b`).test(c)) bloquant.push(`${n} est déjà fourni : ne le redéfinis pas.`);
  const cols = new Set((spec?.collections ?? []).map((x) => x.nom));
  const lues = new Set(tous(/\buseCollection\(\s*["'](\w+)["']|\bdb\.(?:list|get|update|remove)\(\s*["'](\w+)["']/g, c).map((m) => m[1] ?? m[2]));
  const ecrites = new Set(tous(/\bdb\.add\(\s*["'](\w+)["']/g, c).map((m) => m[1]));
  for (const n of new Set([...lues, ...ecrites, ...tous(/\bcol=(?:\$\{)?["'](\w+)["']/g, c).map((m) => m[1])])) if (!cols.has(n)) bloquant.push(`La collection « ${n} » n'existe pas (collections : ${[...cols].join(", ")}).`);
  const ids = new Set((spec?.ecrans ?? []).map((e) => e.id));
  for (const m of tous(/\bgo\(\s*["'](\w+)["']/g, c)) if (!ids.has(m[1])) bloquant.push(`go("${m[1]}") ouvre un écran qui n'existe pas.`);
  bloquant.push(...liensMorts(c, spec));
  if (ecran?.public) {
    for (const n of lues) if (cols.has(n) && !(ecran.lecture ?? []).includes(n)) bloquant.push(`Page publique : la collection « ${n} » n'est pas lisible ici (lisibles : ${(ecran.lecture ?? []).join(", ")}).`);
    for (const n of ecrites) if (![ecran.ecriture, ...(ecran.aussi ?? [])].includes(n)) bloquant.push(`Page publique : écriture possible seulement dans « ${[ecran.ecriture, ...(ecran.aussi ?? [])].filter(Boolean).join(", ") || "aucune"} ».`);
    if (/\bdb\.(update|remove)\(|\.(update|remove)\(/.test(c)) bloquant.push("Page publique : ni update ni remove, seulement db.add.");
    if (/[^.\w]go\(/.test(c)) bloquant.push("Page publique : pas de go(), tout se passe sur la page.");
  } else if (!COMPOSE.test(c) && !/\$\{Entete\}|\$\{ui\.Page\}/.test(c)) finition.push("Commence l'écran par Entete (titre, phrase, actions).");
  // Toute la page glissée dans l'en-tête, sans actions= : elle se tasserait dans la zone des boutons
  if (pageDansEntete(c)) finition.push("La page est à l'intérieur de Entete : ferme Entete après les boutons.");
  if (/\balert\s*\(/.test(c)) bloquant.push("Pas de alert : avertir().");
  if (/onClick=\$\{\(\)\s*=>\s*(?:\{\s*\}|null|undefined|void 0)\s*\}/.test(c)) bloquant.push("Un bouton ne fait rien : chaque bouton agit vraiment.");
  if (/\bemail\(\{[^}]*texte:[^}]*(?:,|:)\s*(?:\\n)+["'`]/.test(c)) bloquant.push("Un e-mail partirait vide : ouvre une fenêtre avec objet et message à relire avant l'envoi.");
  if (ecran?.public && /location\.(?:search|hash|href)/.test(c)) bloquant.push("Page publique : pas de window.location, le lien privé arrive dans props.jeton.");
  if (/href=["']#["']/.test(c)) bloquant.push("Un lien ne mène nulle part (href=\"#\").");
  if (/lorem ipsum|bient[ôo]t disponible|coming soon|à venir prochainement/i.test(c) || /\bTODO\b/.test(c)) bloquant.push("Aucune fonction « bientôt disponible » ni texte de remplissage.");
  const recherche = /\$\{Recherche\}/.test(c) || /placeholder=(?:\$\{)?["'][^"']*recherch/i.test(c);
  if (recherche && /\$\{ui\.Table\}/.test(c)) finition.push("Deux recherches l'une sous l'autre : ui.Table a déjà la sienne.");
  if (/#[0-9a-f]{6}|code couleur|hexad/i.test(tous(/(?:label|placeholder)=(?:\$\{)?["']([^"']+)["']/g, c).map((m) => m[1]).join(" "))) finition.push("Ne demande jamais un code couleur : <input type=\"color\">.");
  if (/(?:adresse|url|lien)[^"']{0,20}(?:logo|image|photo)/i.test(tous(/label=(?:\$\{)?["']([^"']+)["']/g, c).map((m) => m[1]).join(" | "))) finition.push("Ne demande jamais l'adresse d'une image : ui.Fichier pour l'envoyer.");
  if (/\bjour\b/.test(c) && /horaire|disponibilit/i.test((ecran?.id ?? "") + (ecran?.titre ?? "")) && !/\.sort\(|Lundi["'\s,]/i.test(c)) finition.push("Range les jours dans l'ordre de la semaine (lundi d'abord).");
  const couleurs = new Set(tous(/(?:bg|text|border)-\[#([0-9a-fA-F]{3,6})\]/g, c).map((m) => m[1].toLowerCase()));
  if (couleurs.size > 3) finition.push("Trop de couleurs écrites à la main : bg-[var(--c)], slate et les Pill suffisent.");
  if (/bg-(?:red|green)-(?:500|600|700)/.test(c)) finition.push("Pas de gros boutons rouges ou verts : Bouton secondaire, et Pill pour les statuts.");
  if (!ecran?.public && c.length < 900 && !COMPOSE.test(c)) finition.push("Écran trop pauvre : état vide utile, actions et mise en forme attendus.");
  return { bloquant: [...new Set(bloquant)], finition: [...new Set(finition)] };
}

/** Défauts avec lesquels l'écran ne s'ouvrirait pas ou toucherait à ce qu'il ne doit pas. Les autres se corrigent après, par le robot : ils ne coûtent plus le SaaS. */
export const estDur = (d) => /syntaxe|^Interdit|n'existe pas|Il manque function|déjà fourni|^Page publique|^Pas de alert|bientôt disponible/.test(d);
/** Écran de secours, sans IA : la gestion complète (liste, recherche, ajout, modification, suppression) de chaque donnée dont l'écran est responsable. */
const COMPOSE = /\$\{(?:Accueil|Reservations|Dossiers|Rendezvous|Affaires|Stock|Factures|Sessions|Lecons|Contenus|Membres|Mesures|Projets|Travaux|EspacePrive|Reglages)\}/; // un composant entier apporte son titre, ses actions et ses états vides
export function codeSecours(role, spec) {
  const cols = [...(role?.gere ?? []).map((n) => [n, false]), ...(role?.suit ?? []).map((n) => [n, true])], nom = (n) => (spec?.collections ?? []).find((c) => c.nom === n)?.label ?? n;
  if (!cols.length) return null;
  const vue = ([n, recu]) => "<${Gestion} col=\"" + n + "\"" + (recu ? " recu=${true}" : "") + "/>";
  if (cols.length === 1) return "// Écran de secours composé par Bingoo, sans IA\nfunction Ecran() { return html`" + vue(cols[0]) + "`; }";
  return "// Écran de secours composé par Bingoo, sans IA\nfunction Ecran() {\n  const [vue, setVue] = useState(" + JSON.stringify(cols[0][0]) + ");\n  return html`<div><div class=\"mb-5\"><${Onglets} valeur=${vue} onChange=${setVue} options=${" + JSON.stringify(cols.map(([n]) => [n, nom(n)])) + "}/></div>" + cols.map((c) => "${vue === " + JSON.stringify(c[0]) + " && html`" + vue(c) + "`}").join("") + "</div>`;\n}";
}
