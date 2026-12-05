// Moteur de commandes de l'atelier (5 déc. 2026) : comprend une demande en français courant SANS IA et la transforme en
// opérations structurées (action, cible, propriété, valeur, portée), exécutées d'un bloc par le serveur
// (supabase/functions/_shared/atelier-commandes.ts).
//
// Il s'appuie sur ce que l'aperçu affiche vraiment : l'inventaire des éléments (type, texte, partie, position, styles
// calculés) envoyé par la page, l'élément sélectionné, les pages du projet. Si plusieurs cibles sont possibles, il propose
// un choix ; si la demande est vague, il pose une question avec des réponses cliquables ; s'il ne comprend pas, il le dit.
//
// Ajouter une commande = déclarer dans COMMANDES ses formulations (motifs), les cibles compatibles et l'opération à faire.

// ───────────── Le français de tous les jours : accents, fautes fréquentes, politesse
export const norm = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
const FAUTES = [
  [/\bag+r?[ae]n?d/g, "agrand"], [/\bsu+p+r?im/g, "supprim"], [/\bbou?t+on/g, "bouton"], [/\bbtn\b/g, "bouton"], [/\btit+r+e/g, "titre"],
  [/\bparagra(ph|f)e?/g, "paragraphe"], [/\bim+age/g, "image"], [/\bfoto/g, "photo"], [/\bcoul+eu?re?\b/g, "couleur"], [/\brajout/g, "ajout"],
  [/\b(met|mai|mais|mettre|mettez)\b(?= (le|la|les|l'|un|une|ca|en|ce|cet|cette|tout|des|du))/g, "mets"], [/\bdeplas/g, "deplac"], [/\benleve?/g, "enleve"],
  [/\bduplik/g, "dupliqu"], [/\bsection(s)?\b/g, "section$1"], [/\bmenue\b/g, "menu"], [/\bmobil\b/g, "mobile"], [/\btelefone|telphone/g, "telephone"],
  [/\bgrossi[rst]?\b/g, "agrandis"], [/\bgrandis\b/g, "agrandis"], [/\bretr?ecis\w*/g, "reduis"], [/\breduire|reduit\b/g, "reduis"],
  [/\bcentrer|centrez|centr[ée]\b/g, "centre"], [/\bsoulign\w*/g, "souligne"],
];
const POLITESSE = /^(?:(?:est[- ]ce que |est ce que )?(?:tu |vous )?(?:peux|peut|pourrais|pourrait|pourriez|pouvez)(?:-tu|-vous| tu| vous)? |j'aimerais(?: bien)?(?: que tu| qu'on| que)? |je voudrais(?: que tu| qu'on| que)? |je veux(?: que tu| qu'on| que)? |il faudrait(?: que tu)? |il faut |fais en sorte que |merci de |stp |svp |s'il te plait |alors |ok |bon )+/;
export function nettoyer(t) {
  let d = norm(t).replace(/[«»"“”]/g, '"');
  for (const [a, b] of FAUTES) d = d.replace(a, b);
  for (let k = 0; k < 4; k++) d = d.replace(POLITESSE, "");
  return d.replace(/\b(stp|svp|s'il te plait|s'il vous plait|merci( beaucoup)?)\b/g, "").replace(/\s+/g, " ").replace(/[ ,.!?]+$/, "").trim();
}
/** Les textes cités par la personne, gardés à l'identique (accents, ponctuation, majuscules) */
export const citations = (t) => [...String(t ?? "").matchAll(/[«“"]\s*([^»”"]{1,300}?)\s*[»”"]/g)].map((m) => m[1]);
/** Une demande en plusieurs étapes : « ajoute une page Contact, mets-la dans le menu et déplace-la après Tarifs » */
const VERBES = "annule|retablis|refais|retire|enleve|supprime|efface|vire|cache|masque|affiche|montre|reaffiche|ajoute|cree|insere|duplique|copie|deplace|monte|remonte|descends?|place|mets?|passe|change|modifie|remplace|renomme|agrandis|reduis|augmente|diminue|arrondis|centre|aligne|relie|souligne|colore|ecris|rends";
export function decouper(texte) {
  // Les citations sont protégées (une virgule à l'intérieur ne coupe pas la phrase)
  const cites = []; const sur = String(texte).replace(/[«“"][^»”"]*[»”"]/g, (m) => { cites.push(m); return `\u0001${cites.length - 1}\u0001`; });
  const re = new RegExp(`\\s*(?:[.;!\\n]+|,\\s*(?:puis|et|ensuite)?|\\s(?:puis|ensuite|et aussi)\\s|\\set\\s(?=(?:${VERBES}|${VERBES.split("|").map((v) => v + "-(?:la|le|les)").join("|")})\\b))\\s*`, "i");
  return sur.split(re).map((x) => x.replace(/\u0001(\d+)\u0001/g, (_m, i) => cites[Number(i)]).trim()).filter((x) => x.length > 1);
}

// ───────────── Les valeurs : couleurs, tailles, crans
const COULEURS = [
  [/bleu marine|marine/, "#1E2A5A", "bleu marine"], [/bleu ciel|bleu clair/, "#3B9BE0", "bleu clair"], [/turquoise/, "#0E9F9A", "turquoise"], [/bleu/, "#1D4ED8", "bleu"],
  [/vert fonce|vert sapin/, "#14532D", "vert foncé"], [/vert clair/, "#34A86B", "vert clair"], [/vert/, "#15803D", "vert"], [/bordeaux/, "#7F1D1D", "bordeaux"], [/rouge/, "#DC2626", "rouge"],
  [/rose (pale|clair|poudre)/, "#F2B8C6", "rose clair"], [/rose/, "#DB2777", "rose"], [/violet|mauve|lilas/, "#7C3AED", "violet"], [/orange/, "#EA580C", "orange"], [/jaune/, "#EAB308", "jaune"],
  [/dore|\bor\b/, "#B8862B", "doré"], [/marron|brun|chocolat/, "#7C4A21", "marron"], [/beige|creme|sable/, "#E8DCC4", "beige"], [/gris (clair|perle)/, "#E5E7EB", "gris clair"], [/gris fonce|anthracite/, "#374151", "gris foncé"], [/gris/, "#6B7280", "gris"],
  [/noir/, "#111111", "noir"], [/blanc/, "#FFFFFF", "blanc"],
];
export function couleurDe(d) {
  const h = d.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i);
  if (h) { const x = h[1].length === 3 ? h[1].split("").map((c) => c + c).join("") : h[1]; return { hex: "#" + x.toUpperCase(), nom: "#" + x.toUpperCase() }; }
  for (const [re, hex, nom] of COULEURS) if (re.test(d)) return { hex, nom };
  return null;
}
const clair = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) > 170; };
const px = (d) => { const m = d.match(/(\d{1,3}(?:[.,]\d)?)\s*(px|pixels?)\b/); return m ? Number(m[1].replace(",", ".")) : null; };
const pc = (d) => { const m = d.match(/(\d{1,3})\s*(%|pour ?cents?)/); return m ? Number(m[1]) : null; };
const intensite = (d) => (/\b(un (petit )?peu|legerement|un poil|un chouia|a peine)\b/.test(d) ? 0.5 : /\b(beaucoup|bien|vraiment|tres|nettement|enormement|deux fois)\b/.test(d) ? 2 : 1);
// Échelle typographique : crans de 1,2 (un cran), arrondis au demi-pixel
const echelon = (v, sens, k) => Math.round(Math.max(8, Math.min(220, v * Math.pow(sens > 0 ? 1.2 : 1 / 1.2, k))) * 2) / 2;

// ───────────── Les cibles : ce que la personne nomme
const NOMS = [
  ["bouton", /\b(boutons?|cta)\b/], ["sous-titre", /\bsous-titres?\b/], ["titre", /\b(grands? titres?|gros titres?|titres?)\b/], ["image", /\b(images?|photos?|visuels?|illustrations?|logos?)\b/],
  ["lien", /\bliens?\b/], ["carte", /\b(cartes?|vignettes?|encarts?)\b/], ["texte", /\b(textes?|paragraphes?|phrases?|descriptions?|ecritures?)\b/], ["section", /\b(sections?|parties?|blocs?|rubriques?)\b/],
];
const LIBELLE = { bouton: "bouton", titre: "titre", "sous-titre": "sous-titre", image: "image", lien: "lien", carte: "carte", texte: "texte", section: "partie", "lien-menu": "lien du menu" };
const SYNONYMES_SECTION = [
  [/\b(haut de (la )?page|en-tete|entete|premier ecran|banniere|couverture|accueil)\b/, (s) => s.premier],
  [/\b(prix|tarifs?|formules?|offres?)\b/, (s) => /tarif|prix|formule|offre/.test(s.n)], [/\b(avis|temoignages?|clients? disent)\b/, (s) => /avis|temoign/.test(s.n)],
  [/\b(questions?|faq)\b/, (s) => /question|faq/.test(s.n)], [/\b(contact|formulaire|coordonnees)\b/, (s) => /contact|ecri|joindre|form/.test(s.n)],
  [/\b(equipe)\b/, (s) => /equipe/.test(s.n)], [/\b(services?|prestations?|soins|carte|menu du jour)\b/, (s) => /service|prestation|soin|carte/.test(s.n)],
  [/\b(galerie|realisations|portfolio)\b/, (s) => /galerie|realisation|portfolio/.test(s.n)], [/\b(horaires?|adresse|acces|plan)\b/, (s) => /horaire|adresse|acces|venir|plan/.test(s.n)],
  [/\b(a propos|histoire|qui sommes|presentation)\b/, (s) => /propos|histoire|qui sommes|presentation/.test(s.n)], [/\b(pied de page|bas de page|footer)\b/, (s) => s.pied],
];
const MOTS_VIDES = new Set("le la les l' un une des du de d' au aux a en dans sur sous avec pour par et ou plus moins tout tous toute toutes ce cet cette ces ca cela son sa ses mon ma mes ton ta tes qui que quoi partie section page bloc site".split(" "));
const motsUtiles = (t) => norm(t).split(/[^a-z0-9']+/).filter((w) => w.length > 2 && !MOTS_VIDES.has(w));

/** La partie de page désignée par un bout de phrase (« les avis », « la section tarifs », « le haut de la page ») */
export function sectionParNom(sections, bout) {
  const L = sections.map((s, i) => ({ ...s, n: norm(`${s.id} ${s.titre ?? ""}`), premier: i === sections.findIndex((x) => !x.menu), pied: !!s.pied }));
  for (const [re, f] of SYNONYMES_SECTION) if (re.test(bout)) { const s = L.find(f); if (s) return s; }
  const w = motsUtiles(bout); if (!w.length) return null;
  const best = L.map((s) => ({ s, k: w.filter((m) => s.n.includes(m)).length })).sort((a, b) => b.k - a.k)[0];
  return best?.k ? best.s : null;
}
export function pageParNom(pages, bout) {
  const w = norm(bout).replace(/^(la |une |de la |de |du )?page /, "").replace(/^(la|le|les|l') /, "").trim();
  return pages.find((p) => norm(p.titre) === w || p.slug === w) ?? pages.find((p) => w && (norm(p.titre).includes(w) || w.includes(norm(p.titre)))) ?? null;
}
const decrire = (e) => `${LIBELLE[e.type] ?? "élément"}${e.texte ? ` « ${e.texte.slice(0, 40)} »` : ""}${e.dansMenu ? " dans le menu" : e.dansPied ? " en bas de page" : e.sectionTitre ? ` (partie « ${e.sectionTitre.slice(0, 30)} »)` : ""}`;
const cibleOp = (e) => ({ page: e.page || "accueil", section: e.section, tag: e.tag, index: e.index, ...(e.type === "image" ? { src: e.src } : { texte: e.texte }) });

/**
 * Trouve l'élément visé dans une phrase. Ordre : la cible nommée explicitement ; « ça / cet élément / -le » = l'élément
 * sélectionné ; sinon la dernière cible si elle est claire. Rend { el } , { els } (plusieurs : un choix à faire) ou { aucun }.
 */
export function trouverCible(d, brut, ctx, types = null) {
  const inv = ctx.inv ?? { elements: [], sections: [] }, E = inv.elements ?? [];
  if (ctx.force) { const f = E.find((e) => e.cle === ctx.force); if (f) return { el: f }; }
  // Le nom employé (« le texte du bouton » vise le bouton ; « le fond de la partie avis » vise la partie)
  const sous = d.match(/\b(texte|ecriture|fond|couleur|lien|taille|police|bordure|coins?|ombre)\s+(?:du|de la|de l'|des)\s+(bouton|titre|sous-titre|lien|image|photo|carte|section|partie|bloc)s?\b/);
  let type = null;
  if (sous) type = { bouton: "bouton", titre: "titre", "sous-titre": "sous-titre", lien: "lien", image: "image", photo: "image", carte: "carte", section: "section", partie: "section", bloc: "section" }[sous[2]];
  else for (const [t, re] of NOMS) if (re.test(d)) { type = t; break; }
  if (types && type && !types.includes(type)) type = null;
  const pronom = /\b(ca|cela|ceci|cet element|cet objet|celui-ci|celle-ci|celui-la|celle-la|ce bouton|ce titre|ce texte|cette image|cette photo|ce lien|cette carte|ce bloc|cette partie|cette section|selection|selectionne)\b|-(le|la|les)\b|\b(le|la|l') (agrandir|reduire|supprimer|changer|deplacer|mettre|centrer|colorer)\b/.test(d);
  const sel = ctx.selection ? E.find((e) => e.cle === ctx.selection.cle) ?? ctx.selection : null;
  if (!type || (pronom && sel && (!type || sel.type === type || (type === "texte" && ["titre", "sous-titre", "texte"].includes(sel.type)))) && !/\b(du|de la|des) (menu|page)\b/.test(d)) {
    if (sel) return { el: sel };
    if (ctx.derniere?.el && pronom) return { el: ctx.derniere.el };
    if (!type) return { aucun: true };
  }
  // Les candidats : du bon type, sur la bonne page et au bon endroit
  let L = E.filter((e) => e.type === type || (type === "texte" && e.type === "sous-titre") || (type === "lien" && e.type === "lien-menu") || (type === "titre" && /\b(grands?|gros) titres?\b/.test(d) ? e.niveau === 1 : false));
  if (type === "titre" && /\b(grands?|gros|principal) titres?\b|\btitre principal\b/.test(d)) L = E.filter((e) => e.type === "titre" && e.niveau === 1).concat(E.filter((e) => e.type === "titre" && e.niveau !== 1)).slice(0, 1);
  if (/\b(du|dans le|le) menu\b|\bdu haut\b.*\bmenu\b/.test(d)) L = L.filter((e) => e.dansMenu); else if (!/\bmenu\b/.test(d) && type !== "lien") L = L.filter((e) => !e.dansMenu || type === "image");
  if (/\b(pied de page|bas de page|tout en bas)\b/.test(d)) L = L.filter((e) => e.dansPied);
  // Dans une partie nommée (« le titre de la partie avis », « le bouton dans les tarifs »)
  const m = d.match(/\b(?:de la|dans la|de|dans|des|du) (?:section|partie|bloc|rubrique) ([a-z0-9' -]+?)(?=$| (?:en|a|au|plus|sur|pour)\b)|\b(?:dans|de) (?:les|la|le) (avis|tarifs|prix|questions|faq|contact|equipe|services|prestations|galerie|horaires)\b/);
  if (m) { const s = sectionParNom(inv.sections ?? [], m[1] ?? m[2]); if (s) L = L.filter((e) => e.section === s.id); }
  // Au-dessus / en dessous d'un repère (« le titre au-dessus des prix », « le bouton sous le titre »)
  const rel = d.match(/\b(au-dessus|au dessus|avant|en dessous|en-dessous|sous|apres) (?:de |du |des |de la |de l')?(?:la |le |les |l')?([a-z0-9' -]{3,40})$/);
  if (rel && L.length > 1) {
    const repS = sectionParNom(inv.sections ?? [], rel[2]), repE = !repS ? trouverCible(nettoyer(rel[2]), rel[2], { ...ctx, selection: null, force: null }).el : null;
    const y0 = repE ? repE.ordre : repS ? Math.min(...E.filter((e) => e.section === repS.id).map((e) => e.ordre)) : null;
    if (y0 != null) { const avant = /dessus|avant/.test(rel[1]); const tri = L.filter((e) => (avant ? e.ordre < y0 : e.ordre > y0)).sort((a, b) => (avant ? b.ordre - a.ordre : a.ordre - b.ordre)); if (tri.length) L = [tri[0]]; }
  }
  // Le texte qui désigne l'élément : cité, ou les mots qui suivent son nom (« le bouton Réserver »)
  const cites = citations(brut);
  const apresNom = (() => { const re = new RegExp(`\\b(?:bouton|titre|lien|carte|image|photo|texte)s?\\s+([a-z0-9' -]{3,40}?)(?=$|\\s+(?:en|du|de|dans|plus|sur|a|au|par|pour|qui|avec|tout|et|vers|soit|moins)\\b)`); const x = d.match(re)?.[1]?.trim() ?? ""; return x && !/^(principal|du haut|de la|des|en|plus|qui|au|soit|un peu|tout|moins|sur|dans)/.test(x) && !couleurDe(x) ? x : ""; })();
  const designe = cites.find((c) => L.some((e) => norm(e.texte).includes(norm(c)))) ?? apresNom;
  if (designe) { const v = norm(designe), exacts = L.filter((e) => norm(e.texte) === v), proches = L.filter((e) => norm(e.texte).includes(v)); if (exacts.length || proches.length) L = exacts.length ? exacts : proches; else if (apresNom && !cites.length) { /* mot qui n'est pas un texte : on l'ignore */ } }
  // Rang (« le deuxième bouton », « le dernier titre »)
  const RANGS = { premier: 1, premiere: 1, "1er": 1, "1ere": 1, deuxieme: 2, second: 2, seconde: 2, "2e": 2, "2eme": 2, troisieme: 3, "3e": 3, "3eme": 3, quatrieme: 4, "4e": 4, cinquieme: 5, "5e": 5 };
  const r = d.match(/\b(premiere?|1ere?|deuxieme|seconde?|2e(?:me)?|troisieme|3e(?:me)?|quatrieme|4e|cinquieme|5e|dernier|derniere)\b/);
  L.sort((a, b) => a.ordre - b.ordre);
  if (r) { const k = /dernier/.test(r[1]) ? L.length - 1 : (RANGS[r[1]] ?? 1) - 1; return L[k] ? { el: L[k] } : { aucun: true, type }; }
  if (L.length === 1) return { el: L[0] };
  if (!L.length) return { aucun: true, type };
  // La sélection tranche si elle est parmi les candidats ; sinon un choix court
  if (sel && L.some((e) => e.cle === sel.cle)) return { el: L.find((e) => e.cle === sel.cle) };
  if (type === "titre" && !designe && L.some((e) => e.niveau === 1) && !/\btitres\b/.test(d)) return { el: L.find((e) => e.niveau === 1) };
  return { els: L.slice(0, 6), type };
}

// ───────────── La portée : cet élément, tous ceux de la page, tout le site, téléphone ou ordinateur
const mediaDe = (d) => (/\b(sur |en |version |uniquement sur |seulement sur |que sur )(le )?(mobile|telephone|portable|smartphone|petit ecran)\b|\bsur mobile\b/.test(d) ? "mobile" : /\b(sur |en |version |uniquement sur |seulement sur )(l')?(ordinateur|ordi|pc|desktop|grand ecran|bureau)\b/.test(d) ? "ordi" : "tout");
const MEDIA_TXT = { mobile: " sur mobile", ordi: " sur ordinateur", tout: "" };
const collectif = (d) => { const m = d.match(/\btou(?:s|tes) les (boutons|titres|textes|paragraphes|images|photos|liens|parties|sections)\b/); if (!m) return null; const genre = { boutons: "boutons", titres: "titres", textes: "textes", paragraphes: "textes", images: "images", photos: "images", liens: "liens", parties: "sections", sections: "sections" }[m[1]]; const site = /\b(du site|de tout le site|sur tout le site|partout|toutes les pages|tout le site)\b/.test(d); return { genre, site }; };

// ───────────── Les propriétés d'apparence (sur les valeurs réellement calculées de l'élément)
function apparence(d, el, genreCollectif) {
  const css = {}, dit = [], st = el?.styles ?? {}, k = intensite(d), type = el?.type ?? { boutons: "bouton", titres: "titre", textes: "texte", images: "image", liens: "lien", sections: "section" }[genreCollectif];
  const texteDu = /\b(texte|ecriture|police|lettres?)\s+(du|de la|des)\b/.test(d) || ["titre", "sous-titre", "texte", "lien", "lien-menu"].includes(type);
  const precis = px(d), pourc = pc(d);
  const plus = /\b(agrandis|agrandir|plus grand|plus grande|plus gros|plus grosse|en plus grand|en grand|augmente|plus visible|plus imposant|zoom\w*)\b/.test(d) && !/\b(espace|marge|arrondi)/.test(d);
  const moins = /\b(reduis|plus petit|plus petite|rapetiss\w*|diminue|moins grand|moins gros|plus discret|moins visible)\b/.test(d) && !/\b(espace|marge|arrondi)/.test(d);
  const taillePrecise = precis != null && /\b(taille|police|texte|ecriture|font|px|pixels?)\b/.test(d) && !/\b(espace|marge|arrondi|bordure|largeur|hauteur)\b/.test(d);
  if (taillePrecise && type !== "image") { css.taille = precis; dit.push(`taille ${precis} px`); }
  else if (plus || moins) {
    const s = plus ? 1 : -1;
    if (type === "image") { const w = st.largeur || 400; css.largeur = Math.round(Math.max(60, w * Math.pow(s > 0 ? 1.2 : 1 / 1.2, k))) + "px"; dit.push(plus ? "agrandie" : "réduite"); }
    else if (type === "bouton" && !texteDu) { const [t, r] = st.padding ?? [12, 22]; const f = Math.pow(s > 0 ? 1.3 : 1 / 1.3, k); css.padding = `${Math.round(Math.max(4, t * f))}px ${Math.round(Math.max(8, r * f))}px`; dit.push(plus ? "agrandi" : "réduit"); }
    else if (type === "section") { const p = st.padding?.[0] ?? 64; css.padding = `${Math.round(Math.max(8, p * Math.pow(s > 0 ? 1.3 : 1 / 1.3, k)))}px ${Math.round(st.padding?.[1] ?? 24)}px`; dit.push(plus ? "plus haute" : "plus compacte"); }
    else { css.taille = echelon(st.taille || 16, s, k); dit.push(plus ? "agrandi" : "réduit"); }
  }
  if (pourc != null && /\blargeur|large\b/.test(d)) { css.largeur = Math.min(100, pourc) + "%"; dit.push(`largeur ${pourc} %`); }
  else if (precis != null && /\blargeur|large\b/.test(d)) { css.largeur = precis + "px"; dit.push(`largeur ${precis} px`); }
  else if (/\bpleine largeur|toute la largeur\b/.test(d)) { css.largeur = "100%"; dit.push("pleine largeur"); }
  else if (/\bplus large\b/.test(d)) { css.largeur = Math.round((st.largeur || 300) * 1.2) + "px"; dit.push("plus large"); }
  else if (/\bmoins large|plus etroit\b/.test(d)) { css.largeur = Math.round((st.largeur || 300) / 1.2) + "px"; dit.push("moins large"); }
  // Couleurs : le texte ou le fond (« le texte du bouton en blanc » ≠ « le fond du bouton en blanc »)
  const c = couleurDe(d.replace(/\b(sur|en) (fond|arriere-plan) \w+/, (x) => x));
  if (c && /\b(en|couleur|colore|passe|mets|change|fond|teinte)\b/.test(d)) {
    const fond = /\b(fond|arriere-plan|background)\b/.test(d) || (type === "bouton" && !texteDu) || type === "section";
    if (fond) { css.fond = c.hex; if (type === "bouton" || type === "section") css.couleur = clair(c.hex) ? "#111111" : "#FFFFFF"; dit.push(`fond ${c.nom}`); }
    else { css.couleur = c.hex; dit.push(c.nom); }
  }
  if (/\b(pas en gras|plus en gras|sans gras|moins gras|enleve le gras)\b/.test(d)) { css.poids = 400; dit.push("sans gras"); } else if (/\b(gras|epais|plus gras)\b/.test(d)) { css.poids = 800; dit.push("en gras"); }
  if (/\bitalique\b/.test(d)) { const non = /\b(pas|plus|sans|enleve)\b.*italique/.test(d); css.italique = !non; dit.push(non ? "sans italique" : "en italique"); }
  if (/\bmajuscules?\b/.test(d)) { const non = /\b(minuscules?|pas en majuscules?|sans majuscules?)\b/.test(d); css.majuscules = !non; dit.push(non ? "en minuscules" : "en majuscules"); }
  if (/\b(centre|au centre|au milieu)\b/.test(d)) { css.align = "center"; dit.push("centré"); } else if (/\ba gauche\b|\baligne a gauche\b/.test(d)) { css.align = "left"; dit.push("à gauche"); } else if (/\ba droite\b/.test(d)) { css.align = "right"; dit.push("à droite"); }
  // Espacements
  if (/\b(plus d'espace|plus espace|plus aere|aere|respire|plus d'air|espace plus|espacement plus)\b/.test(d)) { const p = st.padding ?? [16, 16]; css.padding = `${Math.round(p[0] * 1.35 + 4)}px ${Math.round(p[1] * 1.2 + 2)}px`; css.marge_haut = Math.round((st.marge_haut || 0) + 12 * k); css.marge_bas = Math.round((st.marge_bas || 0) + 12 * k); dit.push("plus d'espace"); }
  else if (/\b(moins d'espace|moins espace|resserre|plus compact|plus serre|colle)\b/.test(d)) { const p = st.padding ?? [16, 16]; css.padding = `${Math.round(Math.max(0, p[0] / 1.35))}px ${Math.round(Math.max(0, p[1] / 1.2))}px`; css.marge_haut = Math.max(0, Math.round((st.marge_haut || 0) - 10 * k)); css.marge_bas = Math.max(0, Math.round((st.marge_bas || 0) - 10 * k)); dit.push("moins d'espace"); }
  else if (precis != null && /\b(espace|espacement|marge|padding)\b/.test(d)) { css.padding = `${precis}px ${precis}px`; dit.push(`espacement ${precis} px`); }
  // Coins, bordure, ombre
  if (/\b(coins? carres?|pas arrondis?|sans arrondi|angles? droits?|enleve l'arrondi)\b/.test(d)) { css.arrondi = 0; dit.push("coins carrés"); }
  else if (/\b(arrondi|arrondis|coins? ronds?|plus rond|moins carre)\b/.test(d)) { css.arrondi = precis ?? Math.round(Math.max(st.arrondi || 0, 4) + 8 * k); dit.push(`coins arrondis${precis ? ` (${precis} px)` : ""}`); }
  if (/\b(sans bordure|enleve la bordure|retire la bordure|pas de bordure|sans contour)\b/.test(d)) { css.bordure = "aucune"; dit.push("sans bordure"); }
  else if (/\b(bordure|contour|encadre)\b/.test(d)) { const cb = c?.hex ?? (st.couleur && /^#/.test(st.couleur) ? st.couleur : "#111111"); css.bordure = `${precis && precis < 20 ? precis : 2}px ${cb}`; dit.push("avec une bordure"); }
  if (/\b(sans ombre|enleve l'ombre|retire l'ombre|pas d'ombre)\b/.test(d)) { css.ombre = "aucune"; dit.push("sans ombre"); }
  else if (/\bombre\b/.test(d)) { css.ombre = /\b(forte|marquee|grosse|plus d'ombre)\b/.test(d) ? "forte" : "douce"; dit.push("avec une ombre"); }
  if (/\bespacement des lettres|lettres plus espacees\b/.test(d)) { css.espacement = 2; dit.push("lettres espacées"); }
  return { css, dit };
}

// ───────────── Le registre des commandes : formulations, cibles compatibles, opération
const SUPPR = /\b(supprime|retire|enleve|efface|vire|degage|ote|elimine)\b/, CACHER = /\b(cache|masque|rends? invisible)\b/, MONTRER = /\b(affiche|montre|reaffiche|fais reapparaitre|rends? visible)\b/;
const AJOUT = /\b(ajoute|cree|insere|rajoute|mets un|mets une|place un|place une|il me faut un|il me faut une|nouvelle|nouveau)\b/, DUPL = /\b(duplique|copie|clone|double)\b/;
const DEPL = /\b(deplace|monte|remonte|descends?|place|mets|passe|bouge|remets)\b/;
const POS = /\b(avant|apres|au-dessus|au dessus|en dessous|en-dessous|sous|tout en haut|en haut|tout en bas|en bas|en premier|en dernier|premier|derniere?)\b/;
const pronomPage = /\b(mets|place|deplace|ajoute|renomme|duplique)-la\b|\bla (mettre|placer|deplacer)\b|\bcette (nouvelle )?page\b|\bla nouvelle page\b/;

// ───────────── Parties entières (« ajoute une section contact », « il me faudrait une FAQ », « mets les horaires »)
const GENRES_PARTIE = [
  ["contact", /\b(contact|formulaire( de contact)?|nous (ecrire|joindre|contacter)|me (contacter|joindre)|prise de contact)\b/, "Contact"],
  ["apropos", /\b(a propos|qui (sommes|suis)[- ]?(nous|je)?|notre histoire|mon histoire|presentation|qui on est)\b/, "À propos"],
  ["infos", /\b(horaires?( d'ouverture)?|adresse|plan d'acces|acces|nous trouver|venir|carte avec (notre|l'|mon|ton|votre) adresse|coordonnees|infos? pratiques?)\b/, "Infos pratiques"],
  ["tarifs", /\b(tarifs?|prix|grille tarifaire|formules?)\b/, "Tarifs"],
  ["faq", /\b(faq|questions?( frequentes)?|foire aux questions)\b/, "Questions"],
  ["avis", /\b(avis( clients?)?|temoignages?)\b/, "Avis"],
  ["chiffres", /\b(chiffres?( cles)?|statistiques?)\b/, "Chiffres clés"],
  ["galerie", /\b(galerie|photos|realisations|portfolio)\b/, "Galerie"],
  ["equipe", /\b(equipe)\b/, "Équipe"],
  ["services", /\b(services?|prestations?|offres?|soins|ce que (nous faisons|je fais))\b/, "Services"],
];
const VERBE_AJOUT = /^(ajoute|ajouter|rajoute|cree|creer|insere|integre|mets|met|place|fais|il me faut|il faut|il faudrait|je veux|j'aimerais|je voudrais|on pourrait avoir|ajoute moi|rajoute moi)\b/;
export function genrePartie(d) {
  const reste = d.replace(VERBE_AJOUT, "").replace(/^\s*(moi |nous )?(aussi |encore )?(une?|des|les|la|le|l'|du|de la|ma|mon|mes|notre|nos)?\s*(nouvelle |nouveau |petite? |vraie? )?/, "");
  const parti = /^(section|partie|bloc|rubrique|zone|encart|espace)s?\b/.test(reste);
  const objet = reste.replace(/^(section|partie|bloc|rubrique|zone|encart|espace)s?\s*(de |d'|des |du |avec |pour |sur |"|«)?\s*(la |les |le |l'|une |un |nos |notre |mes |mon )?/, "");
  if (!parti && /^(bouton|titre|sous-titre|paragraphe|texte|phrase|image|photo|lien|carte(?! avec)|ligne|question)s?\b/.test(objet)) return null;
  for (const [g, re, nom] of GENRES_PARTIE) if (re.test(objet.slice(0, 60))) return { genre: g, nom, parti };
  return parti ? { genre: "texte", nom: "Texte", parti } : null;
}
const minus = (t) => String(t || "").charAt(0).toLowerCase() + String(t || "").slice(1);
function contenuPartie(g, ctx, brut) {
  const nom = ctx.site?.nom || "notre maison", metier = ctx.site?.metier || "", co = ctx.site?.coordonnees || {}, cites = citations(brut);
  const paires = cites.map((c) => c.split(/\s*[:–—|]\s*|\s+-\s+/));
  if (g === "contact") return { contenu: { sous: "Contact", titre: "Parlons de votre projet", texte: "Une question, une demande de rendez-vous ? Écrivez-nous : nous vous répondons rapidement." } };
  if (g === "apropos") return { contenu: { sous: "À propos", titre: cites[0] || `${nom}, en quelques mots`, paragraphes: cites.length > 1 ? cites.slice(1) : [
    `${nom}${metier ? `, ${minus(metier)}` : ""} : notre façon de travailler est simple. Vous écouter, vous conseiller honnêtement et faire un travail soigné.`,
    "Chaque demande est différente : nous prenons le temps de comprendre la vôtre avant de vous proposer ce qui vous convient vraiment."] }, images: true };
  if (g === "services") return { contenu: { sous: "Services", titre: "Ce que nous proposons", items: paires.length ? paires.map(([t, d]) => [t, d || ""]) : [
    ["Premier rendez-vous", "Un échange pour comprendre votre besoin, vos attentes et vos contraintes."], ["Accompagnement sur mesure", "Une solution pensée pour vous, expliquée simplement, sans jargon."], ["Suivi", "Nous restons disponibles après, pour ajuster si besoin."]] } };
  if (g === "faq") return { contenu: { sous: "Questions", titre: "Vos questions", items: paires.length ? paires.map(([q, r]) => [q, r || "Contactez-nous : nous vous répondons rapidement."]) : [
    ["Comment prendre rendez-vous ?", "Par le formulaire de contact ou par téléphone : nous vous répondons rapidement pour fixer un créneau."],
    ["Quels sont vos délais ?", "Nous vous proposons un premier rendez-vous dans les meilleurs délais, selon vos disponibilités."],
    ["Combien ça coûte ?", "Chaque demande est différente : nous vous donnons un prix clair avant de commencer, sans surprise."]] } };
  if (g === "tarifs") { if (!paires.length) return { question: "Quelles prestations et quels prix ? Écris-les entre guillemets, par exemple :", choix: [{ label: "Écrire mes tarifs", remplir: "ajoute une section tarifs « Séance découverte : 30 € » « Suivi mensuel : 120 € »" }] };
    return { contenu: { sous: "Tarifs", titre: "Nos tarifs", items: paires.map((p) => p.length >= 3 ? [p[0], p[1], p[2]] : [p[0], "", p[1] || "Sur demande"]) } }; }
  if (g === "avis") { if (!paires.length) return { question: "Je ne mets que de vrais avis. Colle le texte d'un avis et le prénom du client :", choix: [{ label: "Écrire un avis", remplir: "ajoute une section avis « Texte de l'avis — Prénom »" }] };
    return { contenu: { sous: "Avis", titre: "Ils nous ont fait confiance", items: paires.map(([t, n]) => [t, n || ""]) } }; }
  if (g === "chiffres") { if (!paires.length) return { question: "Je ne mets que tes vrais chiffres. Écris-les entre guillemets :", choix: [{ label: "Écrire mes chiffres", remplir: "ajoute une section chiffres « 10 ans : d'expérience » « 500 : clients accompagnés »" }] };
    return { contenu: { sous: "En chiffres", titre: "Quelques repères", items: paires.map(([v, l]) => [v, l || ""]) } }; }
  if (g === "equipe") { if (!paires.length) return { question: "Qui fait partie de l'équipe ? Écris chaque personne entre guillemets :", choix: [{ label: "Écrire l'équipe", remplir: "ajoute une section équipe « Prénom : son rôle »" }] };
    return { contenu: { sous: "L'équipe", titre: "Qui sommes-nous", items: paires.map(([t, d]) => [t, d || ""]) } }; }
  if (g === "galerie") { const im = (ctx.inv?.images ?? []); if (im.length < 2) return { erreur: "Il faut au moins deux photos sur le site pour une galerie : ajoute tes photos avec l'outil Image, puis redemande." };
    return { contenu: { sous: "Galerie", titre: cites[0] || "En images" }, images: true }; }
  if (g === "infos") { const L = []; if (co.adresse) L.push(["Adresse", co.adresse]); if (co.telephone) L.push(["Téléphone", co.telephone]); if (co.email) L.push(["E-mail", co.email]); if (co.zone && !co.adresse) L.push(["Zone", co.zone]);
    const h = cites.find((c) => /\d/.test(c)); if (h) L.unshift(["Horaires", h.replace(/\s*[,;]\s*/g, "\n")]);
    if (/horaire/.test(nettoyer(brut)) && !h) return { question: "Quels sont tes horaires ? Écris-les entre guillemets :", choix: [{ label: "Écrire mes horaires", remplir: "ajoute les horaires « Lundi au vendredi : 9h – 19h, samedi : 9h – 13h »" }] };
    if (!L.length) return { erreur: "Je n'ai ni ton adresse ni ton téléphone : renseigne-les dans « Style et coordonnées », puis redemande." };
    return { contenu: { sous: "Infos pratiques", titre: "Nous trouver", items: L } }; }
  return { contenu: { sous: "", titre: cites[0] || "Notre approche", paragraphes: cites.slice(1).length ? cites.slice(1) : ["Écrivez ici ce que vous voulez dire à vos visiteurs."] } };
}
const ACCROCHES = {
  chaleureuse: (n, m) => [/^chez\b/i.test(n) ? `Bienvenue ${minus(n)}` : `Bienvenue chez ${n}`, /^chez\b/i.test(n) ? `${n}, on prend soin de vous` : `Chez ${n}, on prend soin de vous`, m ? `${m}, avec le sourire` : `Ici, vous êtes attendu`],
  professionnelle: (n, m) => [m ? `${m} : un travail sérieux, des résultats concrets` : `Un travail sérieux, des résultats concrets`, `${n}, votre partenaire de confiance`, `L'exigence au service de vos projets`],
  courte: (n, m) => [`${n}`, m ? `${m}, tout simplement` : `Tout simplement`, `Bien plus qu'un service`],
  dynamique: (n, m) => [`Passez à la vitesse supérieure`, `${n} : on s'y met ?`, m ? `${m}, version énergie` : `Place à l'action`],
};

export const COMMANDES = [
  { nom: "annuler", motifs: [/^(annule|annuler|defais|reviens? en arriere|retour en arriere|ctrl ?\+? ?z|undo)\b/], faire: () => ({ annuler: true }) },
  { nom: "retablir", motifs: [/^(retablis|retablir|refais|redo|ctrl ?\+? ?y|remets? (la|ma) (derniere )?modif)/], faire: () => ({ retablir: true }) },


  // Parties entières
  { nom: "partie-ajouter", motifs: [VERBE_AJOUT, /^(une?|des|d'autres|une autre)\s/], si: (d) => !/\bpage\b/.test(d) && !/\b(a jour|change|modifie|corrige|actualise)\b/.test(d) && !!genrePartie(d), faire: (d, brut, ctx) => {
    const { genre, nom } = genrePartie(d), S = ctx.inv?.sections ?? [], page = ctx.inv?.page || "accueil";
    const deja = genre === "texte" ? null : S.filter((s) => !s.menu).find((s) => { const n = norm(`${s.id} ${s.titre ?? ""}`); return (GENRES_PARTIE.find((x) => x[0] === genre)?.[1] ?? /$^/).test(n) || (genre === "faq" && /question|faq/.test(n)) || (genre === "apropos" && /propos|histoire|qui/.test(n)); });
    const encore = /\b(une autre|un autre|deuxieme|seconde|encore une|nouvelle)\b/.test(d);
    if (deja && !encore) return { question: `Il y a déjà une partie ${nom} sur la page (« ${deja.titre || deja.id} »). Que veux-tu faire ?`, choix: [
      { label: "La mettre plus haut", texte: `mets la partie ${deja.id} tout en haut` }, { label: "La dupliquer", texte: `duplique la partie ${deja.id}` },
      ...(genre === "contact" ? [{ label: "Faire une page Contact", texte: "ajoute une page Contact" }] : genre === "faq" ? [{ label: "Ajouter une question", remplir: "ajoute la question « » avec la réponse « »" }] : []),
      { label: `En ajouter une autre`, texte: `ajoute une autre section ${nom.toLowerCase()}` }] };
    const c = contenuPartie(genre, ctx, brut); if (c.question || c.erreur) return c;
    const p = d.match(/\b(apres|avant|sous|au-dessus de|au dessus de|en dessous de)\s+(?:la |les |le |l')?(?:section |partie )?([a-z0-9' -]{3,40})$/);
    let apres = null; if (p) { const ref = sectionParNom(S.filter((s) => !s.menu), p[2]); if (ref) { const i = S.findIndex((s) => s.id === ref.id); apres = /avant|dessus/.test(p[1]) ? S[i - 1]?.id ?? null : ref.id; } }
    const ou = /\b(en haut|tout en haut|au debut|en premier)\b/.test(d) ? "haut" : null;
    return { ops: [{ op: "partie-ajouter", page, genre, contenu: c.contenu, theme: ctx.inv?.theme ?? null, images: c.images ? (genre === "apropos" ? (ctx.inv?.images ?? []).slice(1) : (ctx.inv?.images ?? [])) : undefined, ...(apres ? { apres } : {}), ...(ou ? { ou } : {}), fait: `partie ${nom} ajoutée${apres ? ` après « ${S.find((s) => s.id === apres)?.titre || apres} »` : ou ? " en haut de la page" : ""} : clique sur ses textes pour les personnaliser` }] };
  } },
  // Une question dans la FAQ (« ajoute une question sur les délais », « ajoute la question « … » avec la réponse « … » »)
  { nom: "faq-question", motifs: [/\b(ajoute|rajoute|mets|cree|insere)\b.*\bquestion\b/], faire: (d, brut, ctx) => {
    const cites = citations(brut).filter((x) => x.trim()), S = ctx.inv?.sections ?? [];
    const faq = S.find((s) => !s.menu && /question|faq/.test(norm(`${s.id} ${s.titre ?? ""}`)));
    const SUJETS = [[/delai/, "Quels sont vos délais ?", "Nous vous proposons un premier rendez-vous dans les meilleurs délais, selon vos disponibilités."],
      [/prix|tarif|cout|combien/, "Combien ça coûte ?", "Chaque demande est différente : nous vous donnons un prix clair avant de commencer, sans surprise."],
      [/paiement|payer|regler/, "Comment se passe le paiement ?", "Le prix est annoncé à l'avance ; nous vous indiquons les moyens de paiement acceptés lors de la prise de rendez-vous."],
      [/rendez-vous|rdv|reserv/, "Comment prendre rendez-vous ?", "Par le formulaire de contact ou par téléphone : nous vous répondons rapidement pour fixer un créneau."],
      [/annul|report/, "Puis-je annuler ou déplacer un rendez-vous ?", "Oui : prévenez-nous le plus tôt possible et nous trouvons ensemble un autre créneau."],
      [/deplac|domicile|zone|secteur/, "Vous déplacez-vous ?", "Contactez-nous en indiquant votre adresse : nous vous disons rapidement si nous intervenons chez vous."],
      [/horaire|ouvert/, "Quels sont vos horaires ?", "Nos horaires sont indiqués sur cette page ; en dehors, écrivez-nous et nous vous répondons dès que possible."]];
    let q = cites[0], r = cites[1];
    if (!q) { const s = SUJETS.find(([re]) => re.test(d)); if (!s) return { question: "Quelle question veux-tu ajouter ?", choix: [...SUJETS.slice(0, 5).map(([, x]) => ({ label: x, texte: `ajoute la question « ${x} »` })), { label: "Une autre…", remplir: "ajoute la question « » avec la réponse « »" }] }; q = s[1]; r = r || s[2]; }
    if (!r) r = SUJETS.find(([re]) => re.test(norm(q)))?.[2] ?? "Contactez-nous : nous vous répondons rapidement.";
    return { ops: [{ op: "faq-question", page: ctx.inv?.page || "accueil", section: faq?.id ?? null, question: q, reponse: r, theme: ctx.inv?.theme ?? null, fait: `question « ${q} » ajoutée${faq ? "" : " dans une nouvelle partie Questions"} (clique sur la réponse pour l'ajuster)` }] };
  } },
  // L'accroche du premier écran (« rends l'accroche plus chaleureuse », « change le grand titre »)
  { nom: "accroche", motifs: [/\b(accroche|slogan|phrase d'accueil|titre principal|grand titre)\b/], si: (d) => !/\b(couleur|taille|gras|agrandis|reduis|centre|police|rouge|bleu|vert|noir|blanc)\b/.test(d) && !/^(ajoute|rajoute|cree|insere|ajouter)\b/.test(d), faire: (d, brut, ctx) => {
    const h = (ctx.inv?.elements ?? []).find((e) => e.type === "titre" && e.niveau === 1 && !e.dansMenu) ?? (ctx.inv?.elements ?? []).find((e) => e.type === "titre" && !e.dansMenu);
    if (!h) return { erreur: "Je ne trouve pas l'accroche sur la page affichée." };
    const cite = citations(brut)[0]; if (cite) return { el: h, ops: [{ op: "texte", avant: "", apres: cite, cible: cibleOp(h), fait: `accroche remplacée par « ${cite} »` }] };
    const ton = /chaleur|accueill|humain|douce|sympa|convivial/.test(d) ? "chaleureuse" : /pro|serieu|sobre|elegant|chic/.test(d) ? "professionnelle" : /court|simple|percutant/.test(d) ? "courte" : /dynamique|energi|punchy|fun/.test(d) ? "dynamique" : "chaleureuse";
    const nomS = ctx.site?.nom || "nous", met = ctx.site?.metier || "";
    return { question: `Voici trois accroches ${ton === "courte" ? "plus courtes" : `plus ${ton}s`} pour remplacer « ${h.texte.slice(0, 60)} ». Laquelle ?`, choix: [...ACCROCHES[ton](nomS, met).map((x) => ({ label: x, texte: `remplace l'accroche par « ${x} »`, cle: h.cle })), { label: "J'écris la mienne", remplir: "remplace l'accroche par « »" }] };
  } },
  // Les prix (« mets mes tarifs à jour », « change mes prix »)
  { nom: "prix", motifs: [/\b(tarifs?|prix)\b.*\b(a jour|jour|change|modifie|actualise|corrige|met)\b|\b(mets?|change|modifie|actualise|corrige|mettre)\b.*\b(tarifs?|prix)\b/], si: (d, ctx, brut) => citations(brut).length === 0 && !VERBE_AJOUT.test(d.replace(/^mets? (a jour )?/, "")) , faire: (d, brut, ctx) => {
    const P = (ctx.inv?.elements ?? []).filter((e) => e.texte && e.texte.length <= 40 && /\d\s?(€|euros?)|€\s?\d|\bsur demande\b/i.test(e.texte) && !["section", "carte"].includes(e.type));
    const vus = new Set(), L = P.filter((e) => !vus.has(e.texte) && vus.add(e.texte)).slice(0, 10);
    if (!L.length) return { question: "Je ne vois pas de prix sur cette page. Veux-tu ajouter une partie Tarifs ?", choix: [{ label: "Ajouter mes tarifs", remplir: "ajoute une section tarifs « Prestation : prix »" }] };
    return { question: "Quel prix veux-tu changer ?", choix: L.map((e) => ({ label: e.texte, remplir: `remplace « ${e.texte} » par « »` })) };
  } },
  // Pages
  { nom: "page-ajouter", motifs: [/\b(ajoute|cree|rajoute|fais|mets|nouvelle)\b.*\bpage\b/], faire: (d, brut, ctx) => {
    if (/\b(menu)\b/.test(d) && !/\b(nouvelle|ajoute une|cree une|rajoute une)\b/.test(d)) return null;
    const t = (citations(brut)[0] ?? brut.match(/page\s+(?:«\s*)?([A-ZÀ-Üa-zà-ü0-9' -]{2,30}?)(?:\s*»)?(?=$|[,.]|\s+(?:et|dans|au|avec|apres|avant|qui|pour)\b)/i)?.[1] ?? "").trim();
    if (!t) return { question: "Comment s'appelle la nouvelle page ?", choix: ["Contact", "Tarifs", "À propos", "Services"].map((x) => ({ label: x, texte: `ajoute une page ${x}` })) };
    const titre = t.charAt(0).toUpperCase() + t.slice(1), slug = norm(titre).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "page";
    if ((ctx.pages ?? []).some((p) => p.slug === slug || norm(p.titre) === norm(titre))) return { erreur: `Une page « ${titre} » existe déjà.` };
    const menu = !/\b(hors|sans|pas dans le) menu\b/.test(d);
    ctx.derniere = { page: { slug, titre, nouvelle: true } }; ctx.pages = [...(ctx.pages ?? []), { slug, titre, menu }];
    return { ops: [{ op: "page-ajouter", slug, titre, menu, fait: `page ${titre} ajoutée${menu ? " au menu" : ""}` }] };
  } },
  { nom: "page-menu", motifs: [/\bmenu\b/], faire: (d, brut, ctx) => {
    const pageRef = pronomPage.test(d) || /-la\b/.test(d) ? ctx.derniere?.page : null;
    const nomLien = citations(brut)[0] ?? d.replace(/\b(retire|enleve|supprime|cache|masque|ajoute|mets|place|deplace|rajoute)(-la)?\b/, "").replace(/\b(du|dans le|au|le|de|des|du haut) menu\b.*$/, "").replace(/^(la |le |les |l'|lien |page |onglet |l'onglet )+/, "").replace(/\b(la page|le lien|l'onglet)\b/g, "").trim();
    const pg = pageRef ?? pageParNom(ctx.pages ?? [], nomLien);
    const apres = d.match(/\b(apres|avant)\s+(?:la page |le lien |l'onglet )?([a-z0-9' -]{2,30})$/);
    if (SUPPR.test(d) || CACHER.test(d)) {
      if (pg) return { ops: [{ op: "menu-retirer", page: pg.slug, fait: `${pg.titre} retiré du menu (la page reste accessible par son adresse)` }] };
      const lien = (ctx.inv?.elements ?? []).find((e) => e.dansMenu && ["lien-menu", "lien", "bouton"].includes(e.type) && norm(e.texte) === norm(nomLien));
      if (lien?.pageLien) return { ops: [{ op: "menu-retirer", page: lien.pageLien, fait: `${lien.texte} retiré du menu (la page reste accessible)` }] };
      if (lien) return { ops: [{ op: "menu-retirer", texte: lien.texte, fait: `lien « ${lien.texte} » retiré du menu (sa partie reste sur la page)` }] };
      return { erreur: `Je ne trouve pas « ${nomLien} » dans le menu.` };
    }
    if (/\b(ajoute|mets|place|rajoute|remets|deplace)\b/.test(d)) {
      if (pg?.nouvelle && (ctx.pages ?? []).find((p) => p.slug === pg.slug)?.menu && !apres) return { ops: [] };
      if (pg) { const ops = [{ op: "menu-ajouter", page: pg.slug, ...(apres ? { apres: apres[2] } : {}), fait: `page ${pg.titre} dans le menu${apres ? ` ${apres[1] === "avant" ? "avant" : "après"} ${apres[2]}` : ""}` }]; if (apres && apres[1] === "avant") ops[0].apres = ""; return { ops }; }
      const s = sectionParNom(ctx.inv?.sections ?? [], nomLien);
      if (s) return { ops: [{ op: "menu-ajouter", href: `#${s.id}`, texte: s.titre?.slice(0, 24) || s.id, fait: `lien vers « ${s.titre ?? s.id} » ajouté au menu` }] };
    }
    return null;
  } },
  { nom: "page-deplacer", motifs: [/\b(deplace|mets|place|range)(-la)?\b.*\b(apres|avant)\b/], si: (d, ctx) => pronomPage.test(d) || /-la\b/.test(d) && ctx.derniere?.page || /\bpage\b/.test(d), faire: (d, brut, ctx) => {
    const pg = (pronomPage.test(d) || /-la\b/.test(d)) ? ctx.derniere?.page : pageParNom(ctx.pages ?? [], d.match(/page\s+([a-z0-9' -]+?)\s+(apres|avant)/)?.[1] ?? "");
    const m = d.match(/\b(apres|avant)\s+(?:la page |le lien |l'onglet )?([a-z0-9' -]{2,30})$/); if (!pg || !m) return null;
    const ref = pageParNom(ctx.pages ?? [], m[2]);
    return { ops: [ref && ref.slug !== pg.slug ? { op: "page-deplacer", slug: pg.slug, ref: ref.slug, ou: m[1] === "avant" ? "avant" : "apres" } : { op: "menu-deplacer", page: pg.slug, apres: m[1] === "avant" ? "" : m[2] }].map((o) => ({ ...o, fait: `page ${pg.titre} placée ${m[1] === "avant" ? "avant" : "après"} ${cap(m[2])}` })) };
  } },
  { nom: "page-renommer", motifs: [/\b(renomme|appelle|change le nom de|rebaptise)\b.*\bpage\b|\bpage\b.*\b(renomme|s'appelle|devient)\b/], faire: (d, brut, ctx) => {
    const cite = citations(brut), pg = pageParNom(ctx.pages ?? [], d.match(/page\s+([a-z0-9' -]+?)\s+(en|par|:|devient|pour)/)?.[1] ?? d.match(/page\s+([a-z0-9' -]+)/)?.[1] ?? "") ?? ctx.derniere?.page;
    const titre = cite[cite.length - 1] ?? brut.match(/\b(?:en|par|devient)\s+([^,.]{2,40})$/i)?.[1]?.trim();
    if (!pg || !titre) return null;
    return { ops: [{ op: "page-renommer", slug: pg.slug, titre, fait: `page ${pg.titre} renommée « ${titre} »` }] };
  } },
  { nom: "page-dupliquer", motifs: [/\b(duplique|copie|clone)\b.*\bpage\b/], faire: (d, brut, ctx) => { const pg = pageParNom(ctx.pages ?? [], d.replace(/^.*\bpage\s+/, "")) ?? (/\bcette page\b/.test(d) ? (ctx.pages ?? []).find((p) => p.slug === ctx.inv?.page) : null); return pg ? { ops: [{ op: "page-dupliquer", slug: pg.slug, fait: `page ${pg.titre} dupliquée` }] } : null; } },
  { nom: "page-supprimer", motifs: [/\b(supprime|efface|retire|enleve|vire)\b.*\bpage\b/], si: (d) => !/\bmenu\b/.test(d), faire: (d, brut, ctx) => {
    const pg = pageParNom(ctx.pages ?? [], d.replace(/^.*\bpage\s+/, "")) ?? (/\bcette page\b/.test(d) ? (ctx.pages ?? []).find((p) => p.slug === ctx.inv?.page) : null);
    if (!pg) return { erreur: "Je ne trouve pas cette page. Les pages du site : " + ((ctx.pages ?? []).map((p) => p.titre).join(", ") || "aucune page en plus") + "." };
    return { ops: [{ op: "page-supprimer", slug: pg.slug, ...(ctx.confirmeLiens ? { liens: "retirer" } : {}), fait: `page ${pg.titre} supprimée` }] };
  } },

  // Remplacer un texte (« remplace “A” par “B” », « change le texte du bouton Réserver en “Prendre RDV” »)
  { nom: "texte", motifs: [/\b(remplace|change|modifie|corrige|ecris|mets|transforme|renomme)\b/], si: (d, ctx, brut) => citations(brut).length >= 1 && !/\bpage\b/.test(d), faire: (d, brut, ctx) => {
    const cites = citations(brut);
    if (cites.length >= 2) {
      // Si le premier texte cité est celui d'un seul élément, seul cet élément change ; sinon partout où il est écrit
      const E = (ctx.inv?.elements ?? []).filter((e) => e.texte && e.texte.includes(cites[0]) && !["image", "section"].includes(e.type));
      const exact = E.filter((e) => norm(e.texte) === norm(cites[0]));
      const el = exact.length === 1 ? exact[0] : E.length === 1 ? E[0] : null;
      return { ops: [{ op: "texte", avant: cites[0], apres: cites[1], ...(el ? { cible: cibleOp(el) } : {}), fait: `« ${cites[0]} » remplacé par « ${cites[1]} »` }] };
    }
    const r = trouverCible(d, brut.replace(/[«“"][^»”"]*[»”"]/g, ""), ctx, null);
    if (r.els) return { choix: r.els, demande: brut };
    if (!r.el) return null;
    if (/\b(lien|adresse|destination)\b/.test(d) && !/\btexte\b/.test(d)) return null;
    return { el: r.el, ops: [{ op: "texte", avant: "", apres: cites[0], cible: cibleOp(r.el), fait: `texte du ${LIBELLE[r.el.type] ?? "bloc"} remplacé par « ${cites[0]} »` }] };
  } },

  // Liens : vers une page, une partie, une adresse, un e-mail, un téléphone (« relie le bouton Réserver à la page Contact »)
  { nom: "lien", motifs: [/\b(relie|lien|pointe|mene|amene|envoie|redirige|renvoie|dirige|ouvre)\b.*\b(vers|a la page|sur la page|au|a l'|a la|sur)\b/, /\bdestination\b/], faire: (d, brut, ctx) => {
    const url = brut.match(/https?:\/\/[^\s"«»]+/)?.[0], mail = brut.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0], tel = brut.match(/(?:\+33|0)[1-9](?:[ .-]?\d{2}){4}/)?.[0];
    const vers = d.split(/\b(vers|a la page|sur la page|a l'|a la|au|sur)\b/).slice(-1)[0] ?? "";
    const pg = pageParNom(ctx.pages ?? [], vers.replace(/^\s*(la )?page /, "")), sec = !pg ? sectionParNom(ctx.inv?.sections ?? [], vers) : null;
    const href = url ?? (mail ? `mailto:${mail}` : tel ? `tel:${tel.replace(/[ .-]/g, "")}` : pg ? `#page:${pg.slug}` : sec ? `#${sec.id}` : null);
    if (!href) return { erreur: "Je n'ai pas trouvé la destination : donne une page du site, une partie, une adresse web, un e-mail ou un téléphone." };
    const r = trouverCible(d.split(/\b(vers|a la page|sur la page)\b/)[0], brut, ctx, ["bouton", "lien", "lien-menu"]);
    if (r.els) return { choix: r.els, demande: brut };
    if (!r.el || !["bouton", "lien", "lien-menu"].includes(r.el.type) || r.el.tag !== "a") return { erreur: "Sélectionne le bouton ou le lien à relier (ou nomme-le : « le bouton Réserver »)." };
    return { el: r.el, ops: [{ op: "lien", cible: cibleOp(r.el), href, fait: `${decrire(r.el)} mène maintenant ${pg ? `à la page ${pg.titre}` : sec ? `à « ${sec.titre ?? sec.id} »` : `à ${href.replace(/^mailto:|^tel:/, "")}`}` }] };
  } },

  // Parties de page : supprimer, masquer, afficher, dupliquer, déplacer
  { nom: "section", motifs: [/\b(section|partie|bloc|rubrique)s?\b/, /^(monte|remonte|descends?)\b/], si: (d) => !/\b(titre|bouton|texte|image|photo|carte|lien)s?\b/.test(d.replace(/\b(fond|couleur) (de la|du) (section|partie|bloc)\b/, "")) || /\b(section|partie|bloc) (titre|texte|image)/.test(d), faire: (d, brut, ctx) => {
    const S = ctx.inv?.sections ?? [], page = ctx.inv?.page || "accueil";
    const nomS = d.replace(/\b(supprime|retire|enleve|efface|vire|cache|masque|affiche|montre|reaffiche|duplique|copie|deplace|monte|remonte|descends?|place|mets|passe)\b/g, " ").split(/\b(avant|apres|au-dessus|au dessus|en dessous|sous|tout en haut|en haut|tout en bas|en bas)\b/)[0];
    let s = /\b(cette|ca|la selection)\b/.test(d) && ctx.selection ? S.find((x) => x.id === ctx.selection.section) : sectionParNom(S, nomS);
    if (!s && ctx.selection) s = S.find((x) => x.id === ctx.selection.section);
    if (!s) {
      if (MONTRER.test(d)) { const cachees = (ctx.cachees ?? []); const c = sectionParNom(cachees, nomS); if (c) return { ops: [{ op: "section-afficher", page, id: c.id, fait: `partie « ${c.titre ?? c.id} » de nouveau affichée` }] }; }
      return { question: "Quelle partie de la page ?", choix: S.filter((x) => !x.menu).slice(0, 8).map((x) => ({ label: x.titre || x.id, texte: `${brut} (partie ${x.id})`, sectionForcee: x.id })) };
    }
    const nom = `partie « ${s.titre || s.id} »`;
    if (SUPPR.test(d)) return { ops: [{ op: "section-supprimer", page, id: s.id, fait: `${nom} supprimée` }] };
    if (CACHER.test(d)) return { ops: [{ op: "section-masquer", page, id: s.id, fait: `${nom} masquée (« affiche la partie ${s.titre || s.id} » la remet)` }] };
    if (MONTRER.test(d)) return { ops: [{ op: "section-afficher", page, id: s.id, fait: `${nom} affichée` }] };
    if (DUPL.test(d)) return { ops: [{ op: "section-dupliquer", page, id: s.id, fait: `${nom} dupliquée` }] };
    if (DEPL.test(d)) {
      const p = d.match(/\b(avant|apres|au-dessus de|au dessus de|en dessous de|sous|tout en haut|en haut|tout en bas|en bas|en premier|en dernier)\b\s*(.*)$/);
      let vers = null;
      if (p && /haut|premier/.test(p[1])) vers = "haut"; else if (p && /bas|dernier/.test(p[1])) vers = "bas";
      else if (p) { const ref = sectionParNom(S.filter((x) => x.id !== s.id), p[2]); if (!ref) return { erreur: `Je ne trouve pas la partie « ${p[2]} ».` }; vers = { id: ref.id, ou: /avant|dessus/.test(p[1]) ? "avant" : "apres" }; }
      else if (/\b(monte|remonte)\b/.test(d)) vers = "monter"; else if (/\bdescends?\b/.test(d)) vers = "descendre";
      if (!vers) return { question: `Où placer la ${nom} ?`, choix: [{ label: "Plus haut", texte: `monte la partie ${s.id}` }, { label: "Plus bas", texte: `descends la partie ${s.id}` }, { label: "Tout en haut", texte: `mets la partie ${s.id} tout en haut` }, { label: "Tout en bas", texte: `mets la partie ${s.id} tout en bas` }] };
      return { ops: [{ op: "section-deplacer", page, id: s.id, vers, fait: `${nom} déplacée${typeof vers === "object" ? ` ${vers.ou === "avant" ? "avant" : "après"} « ${S.find((x) => x.id === vers.id)?.titre ?? vers.id} »` : vers === "haut" ? " tout en haut" : vers === "bas" ? " tout en bas" : vers === "monter" ? " plus haut" : " plus bas"}` }] };
    }
    return null;
  } },

  // Éléments : ajouter
  { nom: "element-ajouter", motifs: [AJOUT], si: (d) => /\b(titre|sous-titre|paragraphe|texte|phrase|bouton|image|photo|carte)\b/.test(d) && !/\bpage\b/.test(d), faire: (d, brut, ctx) => {
    const genre = /\bbouton\b/.test(d) ? "bouton" : /\b(image|photo)\b/.test(d) ? "image" : /\bcarte\b/.test(d) ? "carte" : /\b(titre|sous-titre)\b/.test(d) ? "titre" : "paragraphe";
    const E = ctx.inv?.elements ?? [], vide = !citations(brut)[0];
    const texte = citations(brut)[0] ?? { titre: "Votre titre", paragraphe: "Votre texte ici : cliquez dessus pour l'écrire.", bouton: "Nous contacter", carte: "", image: "" }[genre] ?? "";
    let position = null, ou = "le bas de la page";
    const p = d.match(/\b(avant|apres|au-dessus|au dessus|en dessous|en-dessous|sous|a la fin|au debut|tout en bas|en bas|tout en haut)\b\s*(?:de |du |des |de la |de l')?(.*)$/);
    if (p && p[2] && !/^(la page|page)$/.test(p[2].trim())) {
      const repS = sectionParNom(ctx.inv?.sections ?? [], p[2]), repE = trouverCible(nettoyer(p[2]), p[2], { ...ctx, force: null, selection: null }).el;
      if (repE && (!repS || /\b(titre|bouton|texte|image|photo|paragraphe)\b/.test(p[2]))) { position = { cible: cibleOp(repE), ou: /avant|dessus/.test(p[1]) ? "avant" : "apres" }; ou = `${/avant|dessus/.test(p[1]) ? "au-dessus" : "sous"} ${decrire(repE)}`; }
      else if (repS) { position = { section: repS.id, page: ctx.inv?.page || "accueil", ou: /avant|debut|haut|dessus/.test(p[1]) ? "debut" : "fin" }; ou = `dans « ${repS.titre ?? repS.id} »`; }
    } else if (ctx.selection && !/\b(tout en bas|en bas de la page|a la fin de la page)\b/.test(d)) { const sel = E.find((e) => e.cle === ctx.selection.cle) ?? ctx.selection; position = { cible: cibleOp(sel), ou: "apres" }; ou = `sous ${decrire(sel)}`; }
    if (!position) { const S = (ctx.inv?.sections ?? []).filter((x) => !x.menu && !x.pied); const der = S[S.length - 1]; if (!der) return { erreur: "Je n'ai pas trouvé où l'ajouter." }; position = { section: der.id, page: ctx.inv?.page || "accueil", ou: "fin" }; ou = `en bas de la page`; }
    // Le style du projet : la classe d'un élément du même genre déjà présent
    const modeleCls = (t) => E.find((e) => e.type === t && e.classe && !e.dansMenu)?.classe ?? "";
    if (genre === "image") { const src = (ctx.jointes ?? [])[0]; if (!src) return { erreur: "Joins d'abord ton image avec le trombone, puis redemande « ajoute cette image sous le titre »." }; return { ops: [{ op: "element-ajouter", genre, src, texte, position, fait: `image ajoutée ${ou}` }] }; }
    if (genre === "carte") { const carte = (position.cible ? E.filter((e) => e.type === "carte" && e.section === position.cible.section) : E.filter((e) => e.type === "carte" && (!position.section || e.section === position.section))).slice(-1)[0]; if (!carte) return { erreur: "Il n'y a pas de cartes dans cette partie : sélectionne une carte existante, puis demande « ajoute une carte »." }; return { ops: [{ op: "element-ajouter", genre, texte, modele: cibleOp(carte), fait: `carte ajoutée dans « ${carte.sectionTitre ?? carte.section} »` }] }; }
    const href = genre === "bouton" ? (() => { const v = d.match(/\bvers (?:la page )?([a-z0-9' -]+)$/)?.[1]; const pg = v ? pageParNom(ctx.pages ?? [], v) : null; return pg ? `#page:${pg.slug}` : "#accueil-contact"; })() : undefined;
    return { ops: [{ op: "element-ajouter", genre, texte, href, classe: modeleCls(genre === "titre" ? "titre" : genre === "bouton" ? "bouton" : "texte"), position, fait: `${genre === "paragraphe" ? "paragraphe" : genre} ${texte && !vide ? `« ${texte.slice(0, 40)} » ` : ""}ajouté ${ou}${vide && genre !== "image" ? " : clique dessus pour écrire ton texte" : ""}` }] };
  } },

  // Éléments : supprimer, masquer, afficher, dupliquer, déplacer
  { nom: "element", motifs: [SUPPR, CACHER, MONTRER, DUPL, /\b(deplace|monte|descends?|remonte|bouge)\b/], faire: (d, brut, ctx) => {
    const r = trouverCible(d.split(/\b(avant|apres|au-dessus|au dessus|en dessous|sous)\b/)[0], brut, ctx);
    if (r.els) return { choix: r.els, demande: brut };
    if (!r.el) return r.type ? { erreur: `Je ne trouve pas ce ${LIBELLE[r.type] ?? "élément"} sur la page affichée.` } : { erreur: "Sélectionne l'élément dans l'aperçu (outil Sélectionner), ou nomme-le : « le bouton Réserver », « le deuxième titre »." };
    const el = r.el, nom = decrire(el), media = mediaDe(d);
    if (el.type === "section") return null;
    if (SUPPR.test(d) && media === "tout") return { el, ops: [{ op: "element-supprimer", cible: cibleOp(el), fait: `${cap(nom)} supprimé` }] };
    if (CACHER.test(d) || SUPPR.test(d)) return { el, ops: [{ op: "style", cible: cibleOp(el), media, css: { cache: true }, fait: `${cap(nom)} masqué${MEDIA_TXT[media]}` }] };
    if (MONTRER.test(d)) return { el, ops: [{ op: "style", cible: cibleOp(el), media, css: { cache: null }, fait: `${cap(nom)} affiché${MEDIA_TXT[media]}` }] };
    if (DUPL.test(d)) return { el, ops: [{ op: "element-dupliquer", cible: cibleOp(el), fait: `${cap(nom)} dupliqué` }] };
    const p = d.match(/\b(avant|apres|au-dessus|au dessus|en dessous|en-dessous|sous)\b\s*(?:de |du |des |de la |de l')?(.+)$/);
    if (p) {
      const repS = sectionParNom(ctx.inv?.sections ?? [], p[2]), repE = trouverCible(nettoyer(p[2]), p[2], { ...ctx, force: null, selection: null }).el;
      const vers = repE && repE.cle !== el.cle ? { cible: cibleOp(repE), ou: /avant|dessus/.test(p[1]) ? "avant" : "apres" } : repS ? { section: repS.id, page: ctx.inv?.page || "accueil", ou: /avant|dessus/.test(p[1]) ? "debut" : "fin" } : null;
      if (!vers) return { erreur: `Je ne trouve pas « ${p[2]} » sur la page.` };
      return { el, ops: [{ op: "element-deplacer", cible: cibleOp(el), vers, fait: `${cap(nom)} déplacé` }] };
    }
    return null;
  } },

  // Apparence : taille, couleurs, gras, alignement, espacements, coins, bordure, ombre, largeur (élément, page, site ; mobile ou ordinateur)
  { nom: "apparence", motifs: [/\b(agrandis|agrandir|plus grand|plus gros|reduis|plus petit|augmente|diminue|zoom|taille|px|pixels?|couleur|en (rouge|bleu|vert|noir|blanc|jaune|orange|rose|violet|gris|marron|beige|dore|bordeaux|turquoise)|fond|gras|italique|majuscules?|minuscules|centre|a gauche|a droite|espace|aere|resserre|marge|arrondi|arrondis|coins?|bordure|contour|ombre|large|largeur|#[0-9a-f]{3,6})\b/], faire: (d, brut, ctx) => {
    const media = mediaDe(d), coll = collectif(d);
    if (coll) {
      const { css, dit } = apparence(d, null, coll.genre); if (!Object.keys(css).length) return null;
      const page = coll.site ? null : (ctx.inv?.page || "accueil");
      return { ops: [{ op: "style-global", genre: coll.genre, page, media, css, fait: `tous les ${coll.genre}${coll.site ? " du site" : " de la page"} : ${dit.join(", ")}${MEDIA_TXT[media]}` }] };
    }
    // La couleur principale du site (« mets le site en vert », « change la couleur principale »)
    if (/\b(couleur principale|couleur du site|le site en|theme|couleur de la marque|couleurs? du site)\b/.test(d)) { const c = couleurDe(d); if (c) {
        // La couleur d'accent réelle du site est remplacée partout ; un site sans accent : ses boutons pleins prennent la couleur
        const ancien = ctx.inv?.theme?.accentSature ?? null, sur = clair(c.hex) ? "#111111" : "#FFFFFF";
        const boutons = ancien ? [] : (ctx.inv?.elements ?? []).filter((e) => e.type === "bouton" && !e.dansMenu && e.styles?.fond).slice(0, 8);
        return { ops: [{ op: "reglage", couleur: c.hex, ...(ancien ? { ancien } : {}), fait: `couleur principale du site : ${c.nom}` }, ...boutons.map((e) => ({ op: "style", cible: cibleOp(e), media: "tout", css: { fond: c.hex, couleur: sur } }))] }; }
      return { question: "Quelle couleur pour ton site ?", choix: ["bleu", "vert", "bordeaux", "noir", "doré", "rose", "orange", "violet"].map((x) => ({ label: cap(x), texte: `mets la couleur du site en ${x}` })).concat([{ label: "Un code précis…", remplir: "mets la couleur du site en #" }]) }; }
    const r = trouverCible(d, brut, ctx);
    if (r.els) return { choix: r.els, demande: brut };
    if (!r.el) return r.type ? { erreur: `Je ne trouve pas ce ${LIBELLE[r.type] ?? "élément"} sur la page affichée.` } : { erreur: "Sélectionne l'élément dans l'aperçu (outil Sélectionner), ou nomme-le : « le titre », « le bouton Réserver »." };
    const el = r.el;
    if (el.type === "section") {
      const { css, dit } = apparence(d, el); if (!Object.keys(css).length) return null;
      return { el, ops: [{ op: "style", cible: { page: el.page || "accueil", section: el.section, tag: el.tag, index: 0, texte: "" }, media, css, fait: `partie « ${el.sectionTitre ?? el.section} » : ${dit.join(", ")}${MEDIA_TXT[media]}` }] };
    }
    const { css, dit } = apparence(d, el); if (!Object.keys(css).length) return null;
    return { el, ops: [{ op: "style", cible: cibleOp(el), media, css, fait: `${cap(decrire(el))} ${dit.join(", ")}${MEDIA_TXT[media]}` }] };
  } },

  // Police du site (« change la police des titres en Playfair Display », « une police plus élégante »)
  { nom: "police", motifs: [/\b(police|typo|typographie|font)\b/], faire: (d) => {
    const POLICES = ["Inter", "Plus Jakarta Sans", "Manrope", "DM Sans", "Nunito", "Space Grotesk", "Outfit", "Poppins", "Montserrat", "Raleway", "Lato", "Open Sans", "Roboto", "Work Sans", "Sora", "Lexend", "Barlow", "Rubik", "Quicksand", "Fraunces", "Playfair Display", "Lora", "Merriweather", "DM Serif Display", "Cormorant Garamond", "Bebas Neue", "Oswald", "Archivo", "Urbanist"];
    const p = POLICES.find((x) => d.includes(norm(x))) ?? (/elegant|chic|luxe|serif|classe/.test(d) ? "Playfair Display" : /moderne|sobre|simple|epure/.test(d) ? "Inter" : /rond|douce|amical|ludique/.test(d) ? "Nunito" : /impact|condense|affiche/.test(d) ? "Bebas Neue" : null);
    if (!p) return { question: "Quelle police ?", choix: ["Playfair Display (élégante)", "Inter (moderne)", "Nunito (douce)", "Bebas Neue (affiche)"].map((x) => ({ label: x, texte: `mets la police ${x.split(" (")[0]}` })) };
    const titres = /\btitres?\b/.test(d), texte = /\b(texte|paragraphes?)\b/.test(d) && !titres;
    return { ops: [{ op: "reglage", ...(texte ? {} : { police_titres: p }), ...(titres ? {} : { police: p }), fait: `police${titres ? " des titres" : texte ? " du texte" : ""} : ${p}` }] };
  } },

  // Demande vague sur l'élément sélectionné : « change ça », « je veux modifier ce bouton », « rends ça plus moderne »
  { nom: "vague", motifs: [/\b(change|modifie|ameliore|retouche|arrange|refais|rends?|travaille|je veux changer|fais quelque chose)\b/], faire: (d, brut, ctx) => {
    const r = trouverCible(d, brut, ctx); const el = r.el;
    if (r.els) return { choix: r.els, demande: brut };
    if (!el) return null;
    const moderne = /\b(moderne|joli|beau|pro|professionnel|chic|elegant|attirant|mieux|sympa)\b/.test(d);
    const A = { bouton: ["agrandis ça", "arrondis les coins de ça", "ajoute une ombre à ça", "mets le fond de ça en noir", "change le texte de ça", "supprime ça"], titre: ["agrandis ça", "mets ça en gras", "centre ça", "mets ça en majuscules", "change le texte de ça", "supprime ça"], "sous-titre": ["agrandis ça", "réduis ça", "centre ça", "change le texte de ça", "supprime ça"], texte: ["agrandis ça", "réduis ça", "centre ça", "mets ça en gras", "change le texte de ça", "supprime ça"], image: ["agrandis ça", "arrondis les coins de ça", "ajoute une ombre à ça", "supprime ça"], carte: ["arrondis les coins de ça", "ajoute une ombre à ça", "mets plus d'espace dans ça", "duplique ça", "supprime ça"], lien: ["mets ça en gras", "change la couleur de ça", "change le texte de ça", "supprime ça"], "lien-menu": ["mets ça en gras", "change le texte de ça", "supprime ça"] }[el.type] ?? ["agrandis ça", "supprime ça"];
    const L = moderne ? A.filter((x) => /arrondis|ombre|espace|majuscules|gras/.test(x)).concat(["mets plus d'espace autour de ça"]).slice(0, 4) : A;
    return { question: moderne ? `« Plus moderne » n'est pas un réglage précis. Pour ${decrire(el)}, je peux :` : `Que veux-tu changer sur ${decrire(el)} ?`, choix: L.map((x) => ({ label: cap(x.replace(/ (de |à )?ça$/, "").replace(/ ça$/, "")), texte: x, cle: el.cle, ...(/change le texte/.test(x) ? { remplir: "remplace le texte de ça par « »" } : {}) })) };
  } },
];

const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);

/**
 * Analyse une demande complète. Rend :
 *  { ops, faits }                         — tout est compris : à exécuter d'un bloc
 *  { choix, demande } / { question, choix } — il faut un choix ou une précision (rien n'est modifié)
 *  { annuler } / { retablir }
 *  { erreur } / { inconnu, compris }      — rien n'est modifié ; ce qui n'est pas compris est dit
 */
export function analyser(texte, ctx0 = {}) {
  const ctx = { ...ctx0, pages: [...(ctx0.pages ?? [])] };
  const morceaux = decouper(texte); if (!morceaux.length) return { inconnu: true, compris: [] };
  const ops = [], faits = [], compris = [];
  for (const brut of morceaux) {
    const d = nettoyer(brut);
    let res = null;
    for (const c of COMMANDES) {
      if (!c.motifs.some((m) => m.test(d))) continue;
      if (c.si && !c.si(d, ctx, brut)) continue;
      res = c.faire(d, brut, ctx);
      if (res) break;
    }
    if (!res) return { inconnu: true, compris, morceau: brut, idees: idees(d, ctx, brut) };
    if (res.annuler || res.retablir) { if (morceaux.length > 1) return { erreur: "Demande « annule » ou « rétablis » seule, dans un message à part." }; return res; }
    if (res.choix && !res.question) { const L = res.choix.map((e) => cap(decrire(e))); return { choix: res.choix.map((e, i) => ({ label: L.filter((x) => x === L[i]).length > 1 ? `${L[i]} — ${L.slice(0, i + 1).filter((x) => x === L[i]).length}${L.slice(0, i + 1).filter((x) => x === L[i]).length === 1 ? "er" : "e"} sur la page` : L[i], texte, cle: e.cle })), question: "Il y en a plusieurs. Lequel ?", demande: texte }; }
    if (res.question || res.erreur) return res;
    ops.push(...res.ops); faits.push(...res.ops.map((o) => o.fait).filter(Boolean)); compris.push(brut);
    if (res.el) ctx.derniere = { ...(ctx.derniere ?? {}), el: res.el };
  }
  return { ops, faits };
}

/** Ce que la personne voulait sans doute : des demandes comprises, tirées des mots de sa phrase */
export function idees(d, ctx = {}, brut = "") {
  // L'élément sélectionné d'abord : une phrase sans verbe sur un texte = le nouveau texte ; sur une photo = ce qu'elle doit montrer
  const E = ctx.inv?.elements ?? [], sel = ctx.selection ? E.find((e) => e.cle === ctx.selection.cle) : null, phrase = String(brut).trim().replace(/^[«"“]|[»"”]$/g, "").trim();
  const O = [];
  if (sel && sel.type === "image") O.push({ label: "Mettre ma propre photo", action: "photo", src: sel.src }, { label: `Faire créer par Bingoo! une photo : « ${phrase.slice(0, 60)} »`, ia: true, texte: `Remplace cette image par une photo qui montre : ${phrase}` });
  else if (sel && sel.type !== "section" && phrase.length <= 160) O.push({ label: `Écrire « ${phrase.slice(0, 50)} » à la place`, texte: `remplace le texte de ça par « ${phrase} »`, cle: sel.cle });
  if (sel) O.push(...[`agrandis ça`, `change la couleur de ça`, `supprime ça`].map((t) => ({ label: cap(t.replace(/ (de )?ça$/, "")), texte: t, cle: sel.cle })));
  else if (phrase.length <= 120 && !/\b(ajoute|supprime|retire|change|mets|agrandis|reduis)\b/.test(d)) {
    const h = E.find((e) => e.type === "titre" && e.niveau === 1 && !e.dansMenu);
    if (h) O.push({ label: `Mettre « ${phrase.slice(0, 50)} » comme accroche`, texte: `remplace l'accroche par « ${phrase} »`, cle: h.cle });
    if ((ctx.inv?.images ?? []).length) O.push({ label: "Une photo qui montre ça (sélectionne-la d'abord)", action: "selectionner" });
  }
  const L = [], g = GENRES_PARTIE.find(([, re]) => re.test(d));
  if (g) L.push(`ajoute une section ${g[2].toLowerCase()}`);
  const c = couleurDe(d); if (c) L.push(`mets le site en ${c.nom}`), L.push(`mets le titre en ${c.nom}`);
  if (/(titre|accroche)/.test(d)) L.push("agrandis le titre", "rends l'accroche plus chaleureuse");
  if (/bouton/.test(d)) L.push("agrandis le bouton", "arrondis les coins des boutons");
  if (/(image|photo)/.test(d)) L.push("agrandis l'image", "ajoute une galerie");
  if (/(menu|page)/.test(d)) L.push("ajoute une page Contact", "retire Tarifs du menu");
  if (/(texte|ecrit|phrase)/.test(d)) L.push("remplace « ancien texte » par « nouveau texte »");
  for (const x of ["ajoute une section contact", "change la couleur du site", "rends l'accroche plus chaleureuse", "ajoute une question sur les délais"]) if (L.length < 4 && !L.includes(x)) L.push(x);
  return [...O, ...[...new Set(L)].map((t) => ({ label: cap(t), texte: t }))].slice(0, 6);
}
/** Les phrases que l'atelier comprend (aide affichée quand une demande n'est pas comprise) */
export const EXEMPLES = ["agrandis le titre", "mets le bouton Réserver en rouge", "remplace « Nos offres » par « Nos formules »", "retire Tarifs du menu", "ajoute une page Contact", "monte la partie avis", "mets le fond de la partie contact en noir", "centre le titre uniquement sur mobile", "tous les boutons de la page en arrondi", "annule ça"];
