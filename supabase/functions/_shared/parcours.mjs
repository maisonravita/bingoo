// Bingoo Quality Engine (22 déc. 2026) : le contrat de parcours d'un SaaS. Décidé AVANT la construction, joué APRÈS par le robot
// (scripts/qualite/robot.mjs), exigé avant toute mise en ligne. Kelvo était validé « 7 écrans sur 7 » alors qu'on ne pouvait pas y créer
// un poste : le robot regardait des écrans, pas ce que l'utilisateur vient y faire. Fonctions pures, sans IA.
import { champJeton, repartir, usages, PREUVES } from "./couverture.mjs";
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
    const c = cols.find((x) => x.nom === n), ecran = responsable(n), recu = publics.find((e) => e.ecriture === n);
    if (recu) ajouter({ id: "recevoir:" + n, type: "recevoir", titre: `Recevoir et traiter : ${nomCol(c)}`, collection: n, page: recu.id, ecran, etapes: [`Un visiteur remplit « ${titre(recu.id)} »`, `L'équipe retrouve son envoi dans « ${titre(ecran)} »`] });
    // Réglage unique (profil de l'entreprise, préférences) : une seule fiche, qu'on modifie
    const seule = !recu && !c.partage && (unique(c) || (liste(spec.demo?.[n]).length === 1 && liste(spec.ecrans).some((e) => new RegExp(`useCollection\\(\\s*["']${n}["']`).test(e.code ?? "") && /\.rows(?:\?\.)?\[0\]/.test(e.code))));
    if (seule) ajouter({ id: "regler:" + n, type: "regler", titre: `Régler : ${nomCol(c)}`, collection: n, ecran, etapes: [`Modifier ${nomCol(c)}`, "Enregistrer et relire"] });
    else if (Object.values(R).some((r) => liste(r?.gere).includes(n))) ajouter({ id: "creer:" + n, type: "creer", titre: `Créer : ${nomCol(c)}`, collection: n, ecran, etapes: [`Ouvrir « ${titre(ecran)} »`, `Ajouter une ligne dans ${nomCol(c)}`, "Recharger la page et la retrouver"] });
    if (champStatut(c) && !c.partage && !seule) ajouter({ id: "changer:" + n, type: "changer", titre: `Faire avancer : ${nomCol(c)}`, collection: n, champ: champStatut(c).nom, ecran, etapes: [`Changer « ${champStatut(c).nom} »`, "Recharger la page et retrouver le changement"] });
    const page = champJeton(c) && !recu ? publics.find((e) => liste(e.lecture).includes(n)) : null;
    if (page) ajouter({ id: "lien:" + n, type: "lien", titre: `Partager par lien privé : ${nomCol(c)}`, collection: n, page: page.id, ecran, etapes: ["Copier le lien privé", `Ouvrir « ${titre(page.id)} » comme le client`, "Vérifier qu'un autre lien ne montre rien de ce client"] });
  }
  for (const e of prives) if (/\bemail\s*\(/.test(e.code ?? "")) ajouter({ id: "email:" + e.id, type: "email", titre: `Écrire à quelqu'un depuis « ${e.titre} »`, ecran: e.id, etapes: ["Ouvrir une fiche", "Lancer l'e-mail", "Vérifier qu'il a un vrai contenu"] });
  ajouter({ id: "isolation", type: "isolation", titre: "Un client ne voit jamais les données d'un autre", etapes: ["Créer un deuxième compte", "Tenter de lire, modifier et supprimer les données du premier"] });
  ajouter({ id: "permissions", type: "permissions", titre: "Chacun n'a que ses droits", etapes: ["Un membre en lecture seule tente d'écrire", "Un visiteur sans compte tente de lire", "Une page publique tente de lire une donnée non prévue"] });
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
  return parcours.filter((p) => ecrans.includes(p.ecran) && ["creer", "changer", "regler"].includes(p.type) || !["metier", "compte", "isolation", "permissions", "email"].includes(p.type) && ((cols.includes(p.collection) && (p.type !== "lien" || partage)) || (p.page && pages.includes(p.page)))).map((p) => p.id).slice(0, 6);
}

// Fonctions annoncées qui ne se voient pas dans les données : la preuve est dans le code, ou n'existe pas
const TOUJOURS = /(?!)/, CAPACITES = [
  ["Import de fichier", /\bimport/i, /import(er|ation)?\b[\s\S]{0,1500}\.add\(/i], ["Aux couleurs du client", /aux couleurs|votre logo|marque blanche|personnalis[ée]e? (?:à|avec|aux)/i, /logo|couleur_/i],
  ["Application à installer depuis un magasin", /app store|google play|application mobile native|hors[- ]ligne|hors connexion/i, TOUJOURS],
  ["Connexion à un autre logiciel", /\bapi\b|webhook|zapier|\bmake\b|slack|teams\b|salesforce|hubspot|\bsage\b|quickbooks|pennylane/i, TOUJOURS],
  ["Messagerie instantanée ou visio", /temps r[ée]el|messagerie instantan|visio|appel vid[ée]o/i, TOUJOURS],
["Conformité garantie", /conforme (?:à|aux?) |mise en conformit|garantit? (?:la|votre) conformit/i, TOUJOURS], ["Qualiopi ou certification", /qualiopi|certifi[ée]|agr[ée]ment/i, /qualiopi|certif/i],
  ["Statistiques", /statistiq|graphique|courbe|moyenne|calcul|score|not[ée]e? selon|tableau de bord/i, /\bKpi\b|ui\.(?:Stat|Bar|Ligne|Donut|Anneau)|\.reduce\(/], ["Export", /export|t[ée]l[ée]charg/i, /[\s\S]/],
  ["Personnalisation", /personnalis|logo|couleur/i, /logo|couleur/i], ["Choix d'une personne", /choix d(?:u|e la|'un)|au choix/i, /ui\.Select|<select|Segments/],
  ["Mise à jour automatique", /\bmet(?:tent)? (?:aussitôt |directement )?[àa] jour\b/i, /AUTOMATISATION/], ["Paiement en ligne", /paie(?:ment|nt)? en ligne|carte bancaire en ligne|encaiss(?:er|ez) en ligne/i, /BoutonPayer|encaisser\(/],
];
const GENERAL = /^tout (?:ce qui|essentiel|solo|le|de)|inclus dans|support|assistance|sans engagement|essai|illimit|utilisateurs?|jusqu'à|\d+\s+\w+|prix|tarif|formule|frais|cr[ée]dits?|h[ée]berg|sauvegarde|mise? à jour/i;
/**
 * Relie chaque promesse visible (page de vente, formules, atouts) à une preuve. resultats : { id: ok } après le passage du robot.
 * → [{ texte, ou, preuve: "parcours"|"code"|"general"|null, parcours?, tenue }]. tenue === false : la phrase ne doit pas être publiée.
 */
export function relierPromesses(spec, contrat, resultats = null) {
  const code = liste(spec.ecrans).map((e) => e.code ?? "").join("\n") + (liste(spec.automatisations).length ? "\nAUTOMATISATION" : ""), out = [], pleine = liste(spec.ecrans).some((e) => e.code);
  const absent = [...PREUVES.map(([r, p]) => ["", r, p]), ...CAPACITES].filter(([, , p]) => pleine ? !p.test(code) : p === TOUJOURS || String(p) === "/(?!)/");
  const juger = (texte, ou) => {
    const t = String(texte ?? "").trim(); if (t.length < 4) return;
    const faux = absent.find(([, r]) => r.test(t)); if (faux) { out.push({ texte: t, ou, preuve: "code", manque: faux[0] || "Fonction absente du code", tenue: false }); return; }
    const ids = parcoursDe(t, contrat, spec);
    if (ids.length) { const rates = resultats ? ids.filter((i) => resultats[i] === false) : []; out.push({ texte: t, ou, preuve: "parcours", parcours: ids, tenue: !rates.length, ...(rates.length ? { rates } : {}) }); return; }
    if ([...PREUVES, ...CAPACITES.map(([, r, p]) => [r, p])].some(([r, p]) => r.test(t) && p.test(code))) { out.push({ texte: t, ou, preuve: "code", tenue: true }); return; }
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
  const sections = liste(spec.page?.sections).map((s, i) => ({ ...s, ...(s.type !== "probleme" && s.texte ? { texte: phrases(s.texte) } : {}), ...(s.items && s.type !== "probleme" ? { items: s.type === "avant_apres" ? garde(s.items, (x) => x.texte) : liste(s.items).map((x) => item(x, "titre", "texte", s.type)).filter(Boolean) } : {}) }))
    .filter((s, i) => !i || !("items" in s) || s.items.length > (s.type === "avant_apres" ? 0 : 1) || !liste(spec.page.sections[i]?.items).length);
  return { retires, spec: { ...spec, ...(spec.page ? { page: { ...spec.page, sections } } : {}), atouts: liste(spec.atouts).map((x) => item(x, "titre", "texte")).filter(Boolean), faq: liste(spec.faq).map((x) => ({ ...x, r: phrases(x.r) })).filter((x) => x.r), formules: liste(spec.formules).map((f) => ({ ...f, inclus: garde(f.inclus, (x) => x, "formule") })) } };
}

/**
 * Correction sans IA : une donnée que l'écran responsable ne sait pas créer, traiter ou partager y reçoit un onglet de gestion complet
 * (composant Gestion du kit, dessiné comme le reste du SaaS). Gratuit, immédiat, toujours identique. L'IA n'intervient que pour ce qui reste.
 */
export function completer(spec, echecs, contrat) {
  const complements = structuredClone(spec.complements ?? {}), poses = [];
  for (const id of echecs) {
    const p = liste(contrat).find((x) => x.id === id); if (!p?.collection || !p.ecran || !["creer", "changer", "recevoir", "lien"].includes(p.type)) continue;
    if (p.type === "recevoir" && liste(echecs).includes("envoi:" + p.collection)) continue;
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
  const v = app?.verif?.parcours;
  if (!v || Number(v.version) !== Number(app.version)) return "Bingoo joue encore les parcours de tes futurs clients. La mise en ligne s'ouvre dès qu'ils passent tous.";
  if (!v.ok) return `Mise en ligne retenue : ${v.echecs.length > 1 ? v.echecs.length + " parcours essentiels ne fonctionnent" : "un parcours essentiel ne fonctionne"} pas encore (${v.echecs.slice(0, 3).map((e) => e.titre).join(", ")}). Bingoo les corrige.`;
  return null;
}
