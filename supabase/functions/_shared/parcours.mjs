// Bingoo Quality Engine (22 déc. 2026) : le contrat de parcours d'un SaaS. Décidé AVANT la construction, joué APRÈS par le robot
// (scripts/qualite/robot.mjs), exigé avant toute mise en ligne. Kelvo était validé « 7 écrans sur 7 » alors qu'on ne pouvait pas y créer
// un poste : le robot regardait des écrans, pas ce que l'utilisateur vient y faire. Fonctions pures, sans IA.
import { champJeton, codeProuve, orphelines, repartir, usages, PREUVES, PREUVES_KIT } from "./couverture.mjs";
import { engagementDe, engagementsAJouer } from "./regles-metier.mjs";
const liste = (x) => Array.isArray(x) ? x : [];
const plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const racine = (m) => m.replace(/(aux|x|s|es)$/, "");
export const motsCles = (t) => new Set(plat(t).split(/[^a-z0-9]+/).filter((m) => m.length > 3).map(racine).filter((m) => !VIDES.has(m)));
const VIDES = new Set("pour avec dans leur leurs votre vos vous sans plus tout tous toute chaque entre depuis vers cette sont etre fait nos notre page".split(" ").map(racine));
const commun = (a, b) => [...a].filter((x) => b.has(x)).length;
const STATUT = /^(statut|etape|etat|avancement|phase|status)/;
export const champStatut = (col) => liste(col?.champs).find((c) => c.type === "choix" && STATUT.test(c.nom) && liste(c.valeurs).length > 1) ?? null;
const nomCol = (c) => String(c?.label || c?.nom || "").toLowerCase();

const unique = (c) => /^(profil|parametres?|reglages?|preferences?|configuration|mon_|identite)/.test(plat(c.nom)) && !/s_|clients?|presentes?/.test(plat(c.nom).replace(/^parametres|^reglages|^preferences/, ""));
/** Quelles collections une collection désigne (champ « client » → clients, « session_id » → sessions). */
export function relations(col, collections) {
  const out = [];
  for (const f of liste(col?.champs)) {
    const b = racine(plat(f.nom).replace(/_(id|nom|ref)$/, ""));
    const vise = liste(collections).find((c) => c.nom !== col.nom && (racine(plat(c.nom)) === b || racine(plat(c.nom).split("_")[0]) === b && !plat(c.nom).includes("_")));
    if (vise && (f.type === "texte" || !f.type) && !out.some((x) => x.champ === f.nom)) out.push({ champ: f.nom, vers: vise.nom, parId: /_id$/.test(f.nom) });
  }
  return out;
}
/** Les collections dans l'ordre où un utilisateur les remplit : le client avant son poste, le poste avant la candidature. */
export function ordreNaturel(spec) {
  const cols = liste(spec.collections), vus = new Set(), out = [];
  const visiter = (c, pile = new Set()) => { if (!c || vus.has(c.nom) || pile.has(c.nom)) return; pile.add(c.nom); for (const r of relations(c, cols)) visiter(cols.find((x) => x.nom === r.vers), pile); if (!vus.has(c.nom)) { vus.add(c.nom); out.push(c.nom); } };
  cols.forEach((c) => visiter(c)); return out;
}

/**
 * Contrat complet. roles : { ecran: { gere, suit } } (décidé à la conception ; déduit sinon). metier : parcours proposés par l'architecte.
 * Chaque parcours : { id, type, titre, ecran, collection?, page?, essentiel, etapes: [phrases], suite?: [ids] }.
 */
export function contratParcours(spec, { roles = null, metier = [], fonctions = [] } = {}) {
  const cols = liste(spec.collections), prives = liste(spec.ecrans).filter((e) => !e.public), publics = liste(spec.ecrans).filter((e) => e.public);
  const R = roles ?? repartir(spec, prives.map((e) => ({ id: e.id, gere: [...usages(e.code).cree] }))), titre = (id) => liste(spec.ecrans).find((e) => e.id === id)?.titre ?? id;
  const P = [], ajouter = (p) => { if (!P.some((x) => x.id === p.id)) P.push({ essentiel: true, ...p }); };
  const responsable = (n) => Object.keys(R).find((id) => [...liste(R[id]?.gere), ...liste(R[id]?.suit)].includes(n)) ?? prives[0]?.id;
  ajouter({ id: "compte", type: "compte", titre: "S'inscrire depuis la page de vente", ecran: prives[0]?.id, etapes: ["Ouvrir la page de vente", "Créer un compte", "Arriver dans l'application"] });
  for (const n of ordreNaturel(spec)) {
    const c = cols.find((x) => x.nom === n), ecran = responsable(n), recu = publics.find((e) => e.ecriture === n || liste(e.aussi).includes(n));
    if (recu) ajouter({ id: "recevoir:" + n, type: "recevoir", titre: `Recevoir et traiter : ${nomCol(c)}`, collection: n, page: recu.id, ecran, etapes: [`Un visiteur remplit « ${titre(recu.id)} »`, `L'équipe retrouve son envoi dans « ${titre(ecran)} »`] });
    for (const e of publics.filter((x) => (x.ecriture === n || liste(x.aussi).includes(n)) && x.id !== recu?.id)) ajouter({ id: `recevoir:${n}:${e.id}`, type: "recevoir", titre: `Recevoir depuis « ${e.titre} »`, collection: n, page: e.id, ecran, etapes: [`Un visiteur remplit « ${e.titre} »`, `L'équipe retrouve son envoi dans « ${titre(ecran)} »`] });
    // Réglage unique (profil de l'entreprise, préférences) : une seule fiche, qu'on modifie
    const seule = !recu && !c.partage && (unique(c) || (liste(spec.demo?.[n]).length === 1 && liste(spec.ecrans).some((e) => new RegExp(`useCollection\\(\\s*["']${n}["']`).test(e.code ?? "") && /\.rows(?:\?\.)?\[0\]/.test(e.code))));
    if (seule) ajouter({ id: "regler:" + n, type: "regler", titre: `Régler : ${nomCol(c)}`, collection: n, ecran, etapes: [`Modifier ${nomCol(c)}`, "Enregistrer et relire"] });
    else if (Object.values(R).some((r) => liste(r?.gere).includes(n))) ajouter({ id: "creer:" + n, type: "creer", titre: `Créer : ${nomCol(c)}`, collection: n, ecran, etapes: [`Ouvrir « ${titre(ecran)} »`, `Ajouter une ligne dans ${nomCol(c)}`, "Recharger la page et la retrouver"] });
    if (champStatut(c) && !c.partage && !seule) ajouter({ id: "changer:" + n, type: "changer", titre: `Faire avancer : ${nomCol(c)}`, collection: n, champ: champStatut(c).nom, ecran, etapes: [`Changer « ${champStatut(c).nom} »`, "Recharger la page et retrouver le changement"] });
    const page = champJeton(c) && !recu ? publics.find((e) => liste(e.lecture).includes(n)) : null;
    if (page) ajouter({ id: "lien:" + n, type: "lien", titre: `Partager par lien privé : ${nomCol(c)}`, collection: n, page: page.id, ecran, etapes: ["Copier le lien privé", `Ouvrir « ${titre(page.id)} » comme le client`, "Vérifier qu'un autre lien ne montre rien de ce client"] });
  }
  for (const e of prives) if (/\bemail\s*\(/.test(e.code ?? "")) ajouter({ id: "email:" + e.id, type: "email", titre: `Écrire à quelqu'un depuis « ${e.titre} »`, ecran: e.id, etapes: ["Ouvrir une fiche", "Lancer l'e-mail", "Vérifier qu'il a un vrai contenu"] });
  // Ce que la page de vente promet au-delà des écrans : un geste joué contre le serveur, et qui bloque la mise en ligne s'il échoue
  for (const e of engagementsAJouer(spec)) ajouter({ id: "engagement:" + e.id, type: "engagement", titre: e.titre, etapes: [e.titre, "Faire le geste, puis relire ce qui a changé"] });
  if (Number(spec.metier?.version) >= 3 && liste(spec.formules).some((f) => Number(f?.prix) > 0 && liste(f.inclus).some((t) => !/illimit|plus de/i.test(t) && cols.some((c) => { const m = /(\d[\d\s\u202f.]*)\s+([a-zà-ÿ'’-]+)/i.exec(t); return m && motsCles(m[2]).size && commun(motsCles(m[2]), motsCles(c.nom.replace(/_/g, " ") + " " + (c.label ?? ""))); })))) ajouter({ id: "engagement:limites", type: "engagement", titre: "Les limites de chaque formule sont appliquées", etapes: ["Atteindre la limite", "Vérifier que la fiche suivante est refusée"] });
  ajouter({ id: "isolation", type: "isolation", titre: "Un client ne voit jamais les données d'un autre", etapes: ["Créer un deuxième compte", "Tenter de lire, modifier et supprimer les données du premier"] });
  ajouter({ id: "permissions", type: "permissions", titre: "Chacun n'a que ses droits", etapes: ["Un membre en lecture seule tente d'écrire", "Un visiteur sans compte tente de lire", "Une page publique tente de lire une donnée non prévue"] });
  ajouter({ id: "reconnexion", type: "reconnexion", titre: "Revenir plus tard et tout retrouver", etapes: ["Se déconnecter", "Se reconnecter avec son mot de passe", "Retrouver ses données"] });
  if (liste(spec.formules).some((f) => Number(f?.prix) > 0)) ajouter({ id: "paiement", type: "paiement", titre: "Payer son abonnement", etapes: ["Finir son essai", "Choisir une formule et payer", "Retrouver l'accès", "Résilier et perdre l'accès, sans perdre ses données"] });
  ajouter({ id: "ordinateur", type: "ordinateur", titre: "Tout tient sur un ordinateur", etapes: ["Ouvrir chaque écran à 1366 px de large", "Vérifier que rien ne dépasse et que rien n'est écrasé"] });
  ajouter({ id: "telephone", type: "telephone", titre: "Tout tient sur un téléphone", etapes: ["Ouvrir chaque écran à 390 px de large", "Vérifier que rien ne dépasse, que rien n'est écrasé et que chaque bouton a un nom"] });
  // Parcours métier : une suite d'étapes prouvables. Une étape qui ne mène à rien de vérifiable est écartée, jamais supposée réussie.
  const connus = new Map(P.map((p) => [p.id, p])), FAIRE = { creer: "creer", changer: "changer", recevoir: "recevoir", partager: "lien" };
  for (const [i, m] of liste(metier).slice(0, 8).entries()) {
    const suite = [...new Set(liste(m.etapes).map((x) => `${FAIRE[x?.faire] ?? x?.faire}:${x?.collection}`).filter((x) => connus.has(x)))];
    if (suite.length) ajouter({ id: "metier:" + (i + 1), type: "metier", titre: String(m.titre ?? m.fonction ?? "Parcours métier").slice(0, 120), fonction: String(m.fonction ?? m.titre ?? "").slice(0, 200), ecran: connus.get(suite[0]).ecran, suite, etapes: suite.map((x) => connus.get(x).titre) });
  }
  // Une fonction clé que l'architecte n'a reliée à rien reçoit son parcours ici ; celle qu'aucune donnée ne porte est signalée (sans_parcours)
  const deja = P.filter((p) => p.type === "metier");
  for (const f of liste(fonctions)) {
    if (deja.some((p) => (plat(p.fonction) === plat(f) || commun(motsCles(p.fonction + " " + p.titre), motsCles(f)) >= 2))) continue;
    const suite = parcoursDe(f, P, spec);
    if (suite.length) ajouter({ id: "metier:" + (P.filter((p) => p.type === "metier").length + 1), type: "metier", titre: String(f).slice(0, 120), fonction: String(f).slice(0, 200), ecran: connus.get(suite[0]).ecran, suite, etapes: suite.map((x) => connus.get(x).titre) });
  }
  return P;
}
/** Parcours qui portent une phrase : par le nom des collections et des pages qu'elle cite. */
function parcoursDe(texte, parcours, spec) {
  const m = motsCles(texte), cols = liste(spec.collections).filter((c) => commun(motsCles(c.nom.replace(/_/g, " ") + " " + (c.label ?? "")), m) >= 1).map((c) => c.nom);
  const pages = liste(spec.ecrans).filter((e) => e.public && commun(motsCles(e.titre), m) >= 2).map((e) => e.id), partage = /lien priv|page publique|en ligne|sans (?:cr[ée]er de )?compte|r[ée]pond/i.test(texte);
  // À défaut d'une donnée citée, l'écran que la phrase nomme (« Pipeline », « Planning »)
  const ecrans = cols.length || pages.length ? [] : liste(spec.ecrans).filter((e) => !e.public && commun(motsCles(e.titre), m) >= 1).map((e) => e.id);
  return parcours.filter((p) => ecrans.includes(p.ecran) && ["creer", "changer", "regler"].includes(p.type) || !["metier", "compte", "isolation", "permissions", "email", "engagement"].includes(p.type) && ((cols.includes(p.collection) && (p.type !== "lien" || partage)) || (p.page && pages.includes(p.page)))).map((p) => p.id).slice(0, 6);
}

// Fonctions annoncées qui ne se voient pas dans les données : la preuve est dans le code, ou n'existe pas
const TOUJOURS = /(?!)/, CAPACITES = [
  ["Import de fichier", /\bimport/i, /import(er|ation)?\b[\s\S]{0,1500}\.add\(/i], ["Aux couleurs du client", /aux couleurs|votre logo|marque blanche|personnalis[ée]e? (?:à|avec|aux)/i, /logo|couleur_/i],
  ["Application à installer depuis un magasin", /app store|google play|application mobile native|hors[- ]ligne|hors connexion/i, TOUJOURS],
  ["Connexion à un autre logiciel", /\bapi\b|webhook|zapier|\bmake\b|slack|teams\b|salesforce|hubspot|\bsage\b|quickbooks|pennylane/i, TOUJOURS],
  ["Messagerie instantanée ou visio", /temps r[ée]el|messagerie instantan|\bvisio(?:conf\w*)?\b|appel vid[ée]o/i, TOUJOURS],
["Tournée regroupée par lieu", /(?:class|regroup|tri|rang|organis)\w*[^.]{0,50}\b(?:commune|quartier|secteur|proximit\w*|proches)|foyers proches|itin[ée]raire|optimis\w*[^.]{0,30}(?:tourn[ée]e|trajet|d[ée]placement)/i, TOUJOURS],
  ["Planning rempli par l'accord du client", /(?:accept|accord|sign)\w*[^.]{0,70}\b(?:plac|cr[ée]|ajout|entr|appara|inscri|tomb)\w*[^.]{0,50}(?:planning|agenda)|\b(?:plac|cr[ée]e|ajout|entre|appara|inscri|tombe)\w*[^.]{0,60}(?:planning|agenda)[^.]{0,60}(?:accept|accord|sign)/i, TOUJOURS],
  ["Rendez-vous créé depuis une autre fiche", /rendez-vous[^.]{0,50} depuis (?:une? |la |sa |le )?(?:fiche|rappel)/i, TOUJOURS],
  ["Conformité garantie", /conforme (?:à|aux?) |mise en conformit|garantit? (?:la|votre) conformit/i, TOUJOURS], ["Qualiopi ou certification", /qualiopi|certifi[ée]|agr[ée]ment/i, /qualiopi|certif/i],
  ["Statistiques", /statistiq|graphique|courbe|moyenne|calcul|score|not[ée]e? selon|tableau de bord/i, /\bKpi\b|ui\.(?:Stat|Bar|Ligne|Donut|Anneau)|\.reduce\(/], ["Export", /export|t[ée]l[ée]charg/i, /[\s\S]/],
  ["Personnalisation", /personnalis|logo|couleur/i, /logo|couleur/i], ["Choix d'une personne", /choix d(?:u|e la|'un)|au choix/i, /ui\.Select|<select|Segments/],
  ["Mise à jour automatique", /\bmet(?:tent)? (?:aussitôt |directement )?[àa] jour\b/i, /AUTOMATISATION/], ["Paiement en ligne", /paie(?:ment|nt)? en ligne|carte bancaire en ligne|encaiss(?:er|ez) en ligne|(?:r[èe]gl|pai|vers)\w* (?:l[’']|le |la |son |sa |leur )?(?:acompte|solde|facture)[^.;]{0,20}en ligne/i, /BoutonPayer|encaisser\(/],
];
const GENERAL = /^tout (?:ce qui|essentiel|solo|le|de)|inclus dans|support|assistance|sans engagement|essai|illimit|utilisateurs?|jusqu'à|\d+\s+\w+|prix|tarif|formule|frais|cr[ée]dits?|h[ée]berg|sauvegarde|mise? à jour/i;
/**
 * Relie chaque promesse visible (page de vente, formules, atouts) à une preuve. resultats : { id: ok } après le passage du robot.
 * → [{ texte, ou, preuve: "parcours"|"code"|"general"|null, parcours?, tenue }]. tenue === false : la phrase ne doit pas être publiée.
 */
export function relierPromesses(spec, contrat, resultats = null) {
  const code = codeProuve(spec) + (liste(spec.automatisations).length ? "\nAUTOMATISATION" : ""), out = [], pleine = liste(spec.ecrans).some((e) => e.code);
  const absent = [...PREUVES.map(([r, p]) => ["", r, p]), ...CAPACITES].filter(([, , p]) => pleine ? !p.test(code) : p === TOUJOURS || String(p) === "/(?!)/");
  const juger = (texte, ou) => {
    const t = String(texte ?? "").trim(); if (t.length < 4) return;
    // Un engagement précis se juge sur le comportement, pas sur l'écran qui porte le même nom
    const g = spec.metier?.exigences ? engagementDe(t, spec) : null;
    if (g && (!g.tenu || resultats?.["engagement:" + g.id] === false)) { out.push({ texte: t, ou, preuve: "engagement", engagement: g.id, manque: g.titre, tenue: false }); return; }
    // Un engagement tenu ne couvre que lui : « le devis devient acompte » ne prouve pas « le client règle l'acompte en ligne », écrit dans la même réponse
    const faux = absent.find(([nom, r]) => g ? (/^(?:Paiement en ligne|Planning rempli|Tournée)/.test(nom) && r.test(t)) || t.split(/(?<=[.!?])\s+/).some((x) => r.test(x) && !engagementDe(x, spec)) : r.test(t));
    if (g && !faux) { out.push({ texte: t, ou, preuve: "engagement", engagement: g.id, tenue: true }); return; }
    if (faux) { out.push({ texte: t, ou, preuve: "code", manque: faux[0] || "Fonction absente du code", tenue: false }); return; }
    const ids = parcoursDe(t, contrat, spec);
    if (ids.length) { const rates = resultats ? ids.filter((i) => resultats[i] === false) : []; out.push({ texte: t, ou, preuve: "parcours", parcours: ids, tenue: !rates.length, ...(rates.length ? { rates } : {}) }); return; }
    if ([...PREUVES, ...PREUVES_KIT, ...CAPACITES.map(([, r, p]) => [r, p])].some(([r, p]) => r.test(t) && p.test(code))) { out.push({ texte: t, ou, preuve: "code", tenue: true }); return; }
    // Une fonction vendue (liste des fonctions, formules) que ni un parcours ni le code ne prouve n'est pas annoncée ; ailleurs, c'est un texte
    const vendue = pleine && !GENERAL.test(t) && /^(page:fonctions|formule:)/.test(ou);
    out.push({ texte: t, ou, preuve: GENERAL.test(t) ? "general" : null, ...(vendue ? { manque: "Aucun parcours ni code ne le prouve" } : {}), tenue: !vendue });
  };
  for (const s of liste(spec.page?.sections)) { if (s.type === "probleme" || s.type === "faq") continue; for (const x of liste(s.items)) juger([s.type === "avant_apres" ? "" : x.titre, x.texte].filter(Boolean).join(" : "), "page:" + s.type); if (s.texte) juger(s.texte, "page:" + s.type); }
  for (const a of liste(spec.atouts)) juger([a.titre, a.texte].filter(Boolean).join(" : "), "atouts");
  for (const f of liste(spec.formules)) for (const x of liste(f.inclus)) juger(x, "formule:" + f.nom);
  for (const q of liste(spec.faq)) juger(q.r, "faq");
  return out;
}
/** Retire des textes publics tout ce qu'aucune preuve ne tient. Rend le SaaS nettoyé et la liste retirée. */
export function retirerPromesses(spec, contrat, resultats = null) {
  const faux = (t, ou = "x") => relierPromesses({ ...spec, page: { sections: ou === "formule" ? [] : [{ type: ou, items: [{ texte: t }] }] }, atouts: [], formules: ou === "formule" ? [{ nom: "x", inclus: [t] }] : [], faq: [] }, contrat, resultats).some((p) => !p.tenue), retires = [];
  const joint = (...x) => x.filter(Boolean).join(" : ");
  const garde = (xs, f, ou) => liste(xs).filter((x) => { const t = f(x); if (!t || !faux(t, ou)) return true; retires.push(t.slice(0, 160)); return false; });
  const phrases = (t) => !t || !faux(t) ? t : String(t).split(/(?<=[.!?])\s+/).filter((x) => { if (!faux(x)) return true; retires.push(x.slice(0, 160)); return false; }).join(" ");
  // Une fonction dont une phrase sur deux est fausse garde la phrase vraie
  const item = (x, t, d, ou) => { if (ou === "fonctions" && faux(joint(x[t], x[d]), ou) && !faux(joint(x[t], x[d]))) { retires.push(joint(x[t], x[d]).slice(0, 160)); return null; } const v = { ...x, [d]: phrases(x[d]) }; return !v[d] || faux(joint(v[t], "")) ? null : v; };
  const sections = liste(spec.page?.sections).map((s, i) => ({ ...s, ...(s.type !== "probleme" && s.texte ? { texte: phrases(s.texte) || (s.type === "hero" ? String(spec.slogan ?? "") : "") } : {}), ...(s.items && s.type !== "probleme" ? { items: s.type === "avant_apres" ? garde(s.items, (x) => x.texte) : liste(s.items).map((x) => item(x, "titre", "texte", s.type)).filter(Boolean) } : {}) }))
    .filter((s, i) => !i || !("items" in s) || s.items.length > (s.type === "avant_apres" ? 0 : 1) || !liste(spec.page.sections[i]?.items).length);
  return { retires, spec: { ...spec, ...(spec.page ? { page: { ...spec.page, sections } } : {}), atouts: liste(spec.atouts).map((x) => item(x, "titre", "texte")).filter(Boolean), faq: liste(spec.faq).map((x) => ({ ...x, r: phrases(x.r) })).filter((x) => x.r), formules: liste(spec.formules).map((f) => ({ ...f, inclus: garde(f.inclus, (x) => x, "formule") })) } };
}

/** Les phrases d'un texte (script de vidéo, message d'acquisition) qui promettent ce que ce SaaS ne fait pas. */
export const phrasesFausses = (spec, texte, contrat = liste(spec?.parcours)) => String(texte ?? "").split(/(?<=[.!?…])\s+/).filter((t) => t.trim().length > 3 && relierPromesses({ ...spec, page: null, formules: [], faq: [], atouts: [{ texte: t }] }, contrat).some((p) => !p.tenue));
/** Les fonctions qu'on peut montrer et vendre : celles qu'une preuve tient. */
export const fonctionsProuvees = (spec, contrat = liste(spec?.parcours)) => [...new Set([...liste(spec?.qualite?.fonctions).map(String), ...engagementsAJouer(spec).filter((e) => !["regles", "limites", "confidentiel", "acces"].includes(e.id)).map((e) => e.titre)])].filter((f) => !phrasesFausses(spec, f, contrat).length);

/**
 * Un SaaS est complet quand chacune de ses fonctions clés est prouvée. Sinon : ce qui manque, en clair, et l'écran concerné.
 * Rien n'est supposé : une fonction que ni une règle, ni un composant, ni un parcours ne porte compte comme manquante.
 */
export function completude(spec, contrat = liste(spec?.parcours)) {
  const seule = (t, ou) => relierPromesses({ ...spec, page: null, atouts: [], faq: [], formules: [{ nom: ou, inclus: [t] }] }, contrat)[0], manques = [], fonctions = liste(spec?.qualite?.fonctions);
  for (const f of fonctions) { const p = seule(String(f), "cle"); if (p && !p.tenue) manques.push({ quoi: String(f).slice(0, 160), pourquoi: p.manque ?? "Rien ne le prouve", ecran: null }); }
  for (const e of liste(spec?.ecrans)) {
    if (!e.code) manques.push({ quoi: `L'écran « ${e.titre} »`, pourquoi: "Il n'est pas écrit", ecran: e.id });
    else if (/Écran de secours composé/.test(e.code)) manques.push({ quoi: `L'écran « ${e.titre} »`, pourquoi: "Il n'a que sa gestion de base, pas ce qui était prévu", ecran: e.id });
  }
  { const un = liste(spec?.ecrans).find((e) => !e.public), blocs = [...String(un?.code ?? "").matchAll(/<\$\{([A-Z]\w+)\}/g)].map((m) => m[1]); if (blocs.length && blocs.every((x) => x === "Reglages")) manques.push({ quoi: `L'écran « ${un.titre} »`, pourquoi: "Le premier écran n'affiche que des réglages", ecran: un.id }); }
  for (const id of Object.keys(spec?.qualite?.roles ?? {})) if (!liste(spec.ecrans).some((e) => e.id === id)) manques.push({ quoi: `L'écran « ${id} »`, pourquoi: "Prévu à la conception, absent du SaaS", ecran: id });
  for (const n of orphelines(spec ?? {})) manques.push({ quoi: `Gérer « ${liste(spec.collections).find((c) => c.nom === n)?.label ?? n} »`, pourquoi: "Aucun écran ne le permet", ecran: null });
  return { complet: !manques.length, prouvees: fonctions.length - manques.filter((m) => fonctions.some((f) => String(f).startsWith(m.quoi.slice(0, 80)))).length, fonctions: fonctions.length, manques };
}

/** Une page où le client retrouve SA fiche par un code la lit sans que ce soit déclaré : « Recherche impossible ». L'accès est accordé seulement
 *  aux données protégées par un code (le serveur ne rend alors que la fiche de ce code) ; toute autre lecture reste refusée. */
const nonDeclarees = (spec) => liste(spec?.ecrans).filter((e) => e.public).flatMap((e) => [...new Set([...String(e.code ?? "").matchAll(/\b(?:db\.(?:list|get)|useCollection)\(\s*["'](\w+)["']/g)].map((m) => m[1]))].filter((n) => !liste(e.lecture).includes(n)).map((n) => ({ page: e.id, collection: n, code: !!champJeton(liste(spec.collections).find((c) => c.nom === n)) })));
export function accorderLectures(spec) {
  const poses = nonDeclarees(spec).filter((x) => x.code).map((x) => ({ ...x, ecran: x.page }));
  return !poses.length ? { spec, poses } : { poses, spec: { ...spec, ecrans: spec.ecrans.map((e) => { const l = poses.filter((x) => x.page === e.id); return l.length ? { ...e, lecture: [...liste(e.lecture), ...l.map((x) => x.collection)] } : e; }) } };
}
/** Ce qu'aucun SaaS livré ne doit contenir : bloquant, sans IA. */
export function refus(spec) {
  return [...liste(spec?.ecrans).filter((e) => /\bfetch\s*\(|localStorage|window\.parent|document\.cookie|\beval\s*\(/.test(e.code ?? "")).map((e) => `« ${e.titre} » utilise un accès interdit`),
    ...nonDeclarees(spec).map((x) => `La page « ${liste(spec.ecrans).find((e) => e.id === x.page)?.titre} » lit « ${x.collection} » sans y avoir droit`)];
}

/**
 * Correction sans IA : une donnée que l'écran responsable ne sait pas créer, traiter ou partager y reçoit un onglet de gestion complet
 * (composant Gestion du kit, dessiné comme le reste du SaaS). Gratuit, immédiat, toujours identique. L'IA n'intervient que pour ce qui reste.
 */
export function completer(spec, echecs, contrat) {
  const complements = structuredClone(spec.complements ?? {}), acces = accorderLectures(spec), poses = [...acces.poses]; spec = acces.spec;
  for (const id of echecs) {
    const p = liste(contrat).find((x) => x.id === id); if (!p?.collection || !p.ecran || !["creer", "changer", "recevoir", "lien"].includes(p.type)) continue;
    if (p.type === "recevoir" && liste(echecs).includes("envoi:" + p.id)) continue;
    const e0 = liste(spec.ecrans).find((e) => e.id === p.ecran), u0 = usages(e0?.code);
    if (["creer", "lien"].includes(p.type) && u0.cree.has(p.collection) && spec.metier) continue;
    if (/composé[e]? par Bingoo/.test(e0?.code ?? "") && (u0.cree.has(p.collection) || u0.modifie.has(p.collection))) continue; // l'écran sait déjà le faire : un second onglet cacherait le défaut au lieu de le corriger
    const l = (complements[p.ecran] ??= []), deja = l.find((x) => x.col === p.collection), recu = contrat.some((x) => x.id === "recevoir:" + p.collection);
    if (Object.values(complements).flat().some((x) => x.col === p.collection && x !== deja)) continue;
    if (!deja) { l.push({ col: p.collection, recu }); poses.push({ ecran: p.ecran, collection: p.collection }); }
  }
  for (const k of Object.keys(complements)) if (!complements[k].length) delete complements[k];
  return { spec: { ...spec, complements }, poses };
}

/** Verdict de livraison : un seul parcours essentiel en échec ou non joué suffit à refuser. */
export function verdict(contrat, resultats, version) {
  const par = new Map(liste(resultats).map((r) => [r.id, r])), ess = liste(contrat).filter((p) => p.essentiel);
  const rates = ess.filter((p) => par.get(p.id)?.ok !== true).map((p) => ({ id: p.id, titre: p.titre, ecran: p.ecran ?? null, erreur: par.get(p.id)?.erreur ?? "Parcours non joué", nature: par.get(p.id)?.nature === "limite" ? "limite" : "defaillance" }));
  // Au-delà d'un parcours sur quatre que le robot n'a pas su jouer, il n'y a plus assez de preuves : tout compte comme un échec
  const doutes = rates.filter((x) => x.nature === "limite"), limites = doutes.length <= Math.max(1, Math.floor(ess.length / 4)) ? doutes : [], echecs = rates.filter((x) => !limites.includes(x));
  return { version, ok: ess.length > 0 && !echecs.length, total: ess.length, reussis: ess.length - rates.length, echecs, limites };
}
const GESTES = ["creer", "changer", "regler", "recevoir", "lien"], PAS_TROUVE = /^(Personne ne peut créer|Le champ .* ne peut être changé nulle part|.* ne peut pas être modifié : le réglage|Sur « .* », un visiteur ne peut rien envoyer|Aucun bouton ne donne le lien|Parcours interrompu)/;
/** Un parcours raté est-il une vraie panne, ou un geste que le robot n'a pas su faire ? « limite » seulement avec des preuves : le geste est dans le code,
 *  le serveur l'accepte, et rien n'a échoué pendant l'essai (ni refus du serveur, ni erreur de la page). Dans le doute : défaillance. */
export function natureEchec({ type, erreur, dansLeCode, serveurAccepte, refus, erreurPage }) {
  return GESTES.includes(type) && PAS_TROUVE.test(String(erreur ?? "")) && dansLeCode === true && serveurAccepte === true && !refus && !erreurPage ? "limite" : "defaillance";
}
/** Défaut d'écran purement visuel (contraste, finition) : signalé, ni bloquant ni réécrit par l'IA. */
export const esthetique = (erreur) => { const l = String(erreur ?? "").split(/(?:^| ; )Téléphone : /).filter((x) => x.trim()); return l.length > 0 && l.every((x) => /^(Finition : |Page publique : (contraste insuffisant|texte coupé))/.test(x.trim())); };
/** Peut-on mettre en ligne ? Ne concerne que les SaaS construits avec un contrat de parcours : les autres gardent leur règle. */
export function refusDeLivraison(app) {
  const c = liste(app?.spec?.parcours); if (!c.length) return null;
  const v = app?.verif?.parcours, plein = app.spec.metier ? completude(app.spec, c) : null; // recalculé à chaque fois : corriger le manque suffit à lever le refus
  if (plein && !plein.complet) return `Ton SaaS n'est pas complet : ${plein.manques.slice(0, 2).map((m) => m.quoi.replace(/\.$/, "")).join(" ; ")}. La mise en ligne s'ouvre quand c'est fait.`;
  if (!v || Number(v.version) !== Number(app.version)) return "Bingoo joue encore les parcours de tes futurs clients. La mise en ligne s'ouvre dès qu'ils passent tous.";
  if (v.note && v.ok && !v.note.livrable) return v.note.revue_faite ? `Mise en ligne retenue : ${v.note.bloquants?.[0] ?? String(v.note.total).replace(".", ",") + "/100, il en faut 90"}. Bingoo reprend ce qui manque.` : "Bingoo termine la revue visuelle de ton SaaS. La mise en ligne s'ouvre juste après.";
  if (!v.ok) return `Mise en ligne retenue : ${v.echecs.length > 1 ? v.echecs.length + " parcours essentiels ne fonctionnent" : "un parcours essentiel ne fonctionne"} pas encore (${v.echecs.slice(0, 3).map((e) => e.titre).join(", ")}). Bingoo les corrige.`;
  return null;
}
