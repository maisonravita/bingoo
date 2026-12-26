// Règles du métier (23 déc. 2026), partagées par le serveur, l'accueil, les écrans, le robot et la page de vente. Pensio, premier SaaS
// construit de bout en bout, laissait passer un séjour « Terminé » à « Refusé » et deux chiens dans le même box : chaque écran avait sa
// propre idée du métier. Ici : une seule description, déduite des données (ou donnée par la conception), appliquée partout. Sans IA.
import { clesPrivees, colsDe, controlerFamille, cycleFamille, accorderExemples, capaciteDe, completerStructure, DITS, famillesDe, jourPlein } from "./metier-familles.mjs";
import { echeanceDe } from "./echeances.mjs";
import { artDe, resserrer } from "./art.mjs";
import { accorderRegles, compilerRegles, controlerExigences, conversionDe } from "./regles-metier.mjs";
const liste = (x) => Array.isArray(x) ? x : [];
const plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), rac = (t) => plat(t).split(/[_\s]+/).map((m) => m.replace(/(aux|x|s)$/, "")).join("_");
const champ = (c, r, types) => liste(c?.champs).find((f) => r.test(f.nom) && (!types || types.includes(f.type)))?.nom ?? null;
const NB = ["nombre", "montant"], REGLAGE = /reglage|parametre|preference|profil/;
export const REFUS = /refus|rejet|decline/, ABANDON = /annul|abandon|perdu|sans suite|absent/, COURS = /en cours|sur place|present|arrive|loue|sorti/, FINI = /termin|clos|fini|parti|rendu|livr|traite|paye|gagn/, ACCEPTE = /confirm|accept|valid|reserve|planifi|programme|prevu/;
const statutDe = (c) => liste(c?.champs).find((f) => f.type === "choix" && /^(statut|etape|etat|avancement|phase)/.test(f.nom) && liste(f.valeurs).length > 1);
const negatif = (v) => REFUS.test(plat(v)) || ABANDON.test(plat(v));

/** États qui peuvent suivre chaque état. On avance d'un pas, on refuse au départ, on annule avant le début, on corrige d'un pas en arrière. */
export function cycleDe(valeurs) {
  const pas = valeurs.filter((v) => !negatif(v)), refus = valeurs.filter((v) => REFUS.test(plat(v))), abandon = valeurs.filter((v) => ABANDON.test(plat(v)) && !REFUS.test(plat(v))), suites = {}, retours = {};
  pas.forEach((v, i) => { const dernier = i === pas.length - 1; suites[v] = [...(dernier ? [] : [pas[i + 1]]), ...(i === 0 ? refus : []), ...(dernier || COURS.test(plat(v)) ? [] : abandon)]; retours[v] = i ? [pas[i - 1]] : []; });
  for (const v of [...refus, ...abandon]) { suites[v] = []; retours[v] = [pas[0]]; }
  return { suites, retours, initial: pas[0] ?? valeurs[0] };
}
/** Une collection désignée par un champ : « box », « box_id », « chien_nom ». */
const cibleDe = (cols, c, f) => cols.find((x) => x !== c && !REGLAGE.test(x.nom) && rac(x.nom) === rac(f.nom.replace(/_(id|nom)$/, "")));
const nomDans = (c) => champ(c, /^(nom|nom_complet|titre|libelle|reference|numero)$/) ?? champ(c, /_nom$|^nom_/) ?? (liste(c?.champs).find((x) => !/_id$|^(jeton|token)/.test(x.nom)) ?? c?.champs?.[0])?.nom ?? null;

/** Un devis, une facture ou une demande accompagne le travail : ce n'est ni ce qu'on confie ni ce qu'on doit choisir avant de planifier. */
const JOUR = /aujourd'hui|accueil|tableau de bord|que (?:dois|faire)|ce matin/, PIECE = /devis|facture|demande|contrat|commande|reponse|message/;
/** Séjours, locations, prêts : une ressource occupée d'une date à une autre. C'est la forme qui manquait à Pensio. */
function periodeDe(cols, publics) {
  for (const c of cols) {
    const debut = champ(c, /^(date_)?(arrivee|debut|depart_le|retrait|entree)|^date_(debut|retrait|entree)/, ["date"]), fin = champ(c, /^(date_)?(fin|retour|sortie)|^date_depart$/, ["date"]), s = statutDe(c);
    if (!debut || !fin || debut === fin || !s) continue;
    // Une session avec des places et des inscrits n'est pas une ressource occupée : deux dates de la même formation peuvent se chevaucher
    if (champ(c, /^(places|capacite|jauge|nb_places)/, NB) && cols.some((x) => x !== c && /inscri|particip|reserv|presence|billet|stagiaire/.test(x.nom) && liste(x.champs).some((f) => f.type === "texte" && cibleDe(cols, x, f) === c))) continue;
    const liens = liste(c.champs).filter((f) => f.type === "texte").map((f) => ({ f, c: cibleDe(cols, c, f) })).filter((x) => x.c);
    // La ressource est ce qu'on compte : elle a un prix, une taille ou un état « en service », et rien ne la rattache à quelqu'un
    const note = ({ c: x }) => (champ(x, /^(tarif|prix|loyer)/, NB) ? 3 : 0) + (champ(x, /^(actif|en_service|disponible)/, ["booleen"]) ? 2 : 0) + (champ(x, /^(capacite|taille|places)/) ? 1 : 0) - (champ(x, /^(email|telephone)$/) ? 4 : 0);
    const r = [...liens].sort((a, b) => note(b) - note(a))[0]; if (!r || note(r) < 1) continue;
    const personnes = liens.filter((x) => x !== r), contact = personnes.find((x) => champ(x.c, /^email/)) ?? null, sujet = personnes.find((x) => x !== contact && !PIECE.test(x.c.nom)) ?? null, lien = (x) => x && { champ: x.f.nom, col: x.c.nom, nom: nomDans(x.c), parId: /_id$/.test(x.f.nom) };
    const V = s.valeurs, de = (re) => V.find((v) => re.test(plat(v)) && !negatif(v)) ?? null, reglages = cols.find((x) => champ(x, /pourcentage_acompte|acompte_(pct|pourcent)|taux_acompte/, ["nombre"])) ?? null;
    const p = { col: c.nom, label: c.label ?? c.nom, debut, fin, titre: champ(c, /^(titre|objet|intitule)$/, ["texte"]), nuits: /arrivee|nuit/.test(debut + JSON.stringify(r.c.champs)), statut: s.nom, demande: ACCEPTE.test(plat(cycleDe(V).initial)) ? null : cycleDe(V).initial, accepte: de(ACCEPTE), encours: de(COURS), fini: de(FINI), refuse: V.find((v) => REFUS.test(plat(v))) ?? null, annule: V.find((v) => ABANDON.test(plat(v))) ?? null,
      ressource: { ...lien(r), label: r.c.label ?? r.c.nom, tarif: champ(r.c, /^(tarif|prix|loyer)/, ["montant", "nombre"]), taille: champ(r.c, /^(taille|type|categorie|capacite)/), actif: champ(r.c, /^(actif|en_service|disponible)/, ["booleen"]) },
      sujet: lien(sujet), contact: contact && { ...lien(contact), email: champ(contact.c, /^email/), telephone: champ(contact.c, /^telephone/) },
      total: champ(c, /^(montant_total|total|montant|prix)/, NB), acompte: champ(c, /^acompte(_demande|_montant)?$|^montant_acompte/, NB), recu: champ(c, /^acompte_(recu|paye|regle)$/, ["booleen"]), recu_le: champ(c, /^date_acompte|^acompte_.*_le$/, ["date"]), mode: champ(c, /^mode_paiement/), notes: champ(c, /^(remarques?|notes?|commentaire)/),
      taux: reglages && { col: reglages.nom, champ: champ(reglages, /pourcentage_acompte|acompte_(pct|pourcent)|taux_acompte/), modalites: champ(reglages, /^modalites/), nom: champ(reglages, /^nom/) } };
    // Les demandes déposées sur la page publique, et la correspondance de leurs champs avec ceux du séjour
    const d = cols.find((x) => x !== c && publics.some((e) => [e.ecriture, ...liste(e.aussi)].includes(x.nom)) && champ(x, new RegExp("^" + debut + "$")) && champ(x, new RegExp("^" + fin + "$")));
    if (d) { const sd = statutDe(d), sg = sujet && rac(sujet.c.nom), cg = contact && rac(contact.c.nom), dn = (g) => g && champ(d, new RegExp(`^nom_${g}$|^${g}_nom$|^${g}$`)); p.demandes = { col: d.nom, label: d.label ?? d.nom, statut: sd?.nom ?? null, neuve: sd?.valeurs[0] ?? null, faite: sd?.valeurs.find((v) => FINI.test(plat(v)) || ACCEPTE.test(plat(v))) ?? sd?.valeurs.at(-1) ?? null, sujet: dn(sg), contact: dn(cg) ?? champ(d, /^nom/), email: champ(d, /^email/), telephone: champ(d, /^telephone/), notes: champ(d, /^(remarques?|message|notes?)/), taille: champ(d, /^taille/), ajour: champ(d, /a_jour|valide/, ["booleen"]) }; }
    return p;
  }
  return null;
}
/** Dates de validité (vaccins, contrôles, assurances) : ce qui expire se voit avant d'être un problème. */
const validitesDe = (cols) => Object.fromEntries(cols.map((c) => [c.nom, liste(c.champs).filter((f) => f.type === "date" && /valid|expir|peremption|echeance_(controle|assurance)/.test(f.nom)).map((f) => ({ champ: f.nom, label: libelleValidite(f.nom) }))]).filter(([, l]) => l.length));
const libelleValidite = (n) => { const t = n.replace(/_?(date_)?(valide|validite|expire|expiration|peremption)(_(jusqu_?au?|j|le|au|fin))*(_|$)/g, " ").replace(/_/g, " ").trim(); return (t || "validité").replace(/^./, (c) => c.toUpperCase()).replace(/\bcppl\b/i, "CPPL"); };

const prisesDe = (p) => p ? [p.col, p.ressource.col, p.demandes?.col].filter(Boolean) : [];
/** Structure complétée de ce que ses familles exigent (metier-familles.mjs), sans toucher à une période déjà reconnue. */
const completer = (spec, options) => completerStructure(spec, prisesDe(periodeDe(liste(spec?.collections), liste(spec?.ecrans).filter((e) => e.public))), options);
/** La description complète, posée une fois dans spec.metier. transitions : celles données par la conception, prioritaires et strictes. */
export function metierDe(spec, transitions = null, regles = null) {
  const cols = liste(spec?.collections), publics = liste(spec?.ecrans).filter((e) => e.public), periode = periodeDe(cols, publics), cycles = {};
  if (periode) { const c = capaciteDe(spec); if (c) periode.capacite = c; }
  for (const c of cols) { const s = statutDe(c); if (!s) continue;
    const dit = liste(transitions).filter((t) => t?.collection === c.nom && s.valeurs.includes(t.de) && s.valeurs.includes(t.vers)), cy = cycleDe(s.valeurs);
    if (dit.length) for (const v of s.valeurs) cy.suites[v] = dit.filter((t) => t.de === v).map((t) => t.vers);
    cycles[c.nom] = { champ: s.nom, ...cy, strict: dit.length > 0 || periode?.col === c.nom }; }
  const familles = famillesDe(spec, prisesDe(periode));
  for (const [k, f] of Object.entries(familles)) if (cycles[f.col] && !liste(transitions).some((t) => t?.collection === f.col)) cycles[f.col] = { ...cycleFamille(k, f, cycles[f.col]), strict: k === "factures" || k === "devis" };
  { const i = familles.sessions?.inscriptions?.col; if (i && cycles[i] && !liste(transitions).some((t) => t?.collection === i)) cycles[i] = { ...cycleFamille("sessions", familles.sessions, cycles[i]), strict: false }; }
  const m = { version: 3, cycles, periode, familles, validites: validitesDe(cols), echeance: echeanceDe(spec), cles: clesPrivees(spec) }, { exigences, poses, libres } = compilerRegles(regles, spec, m), k = familles.contenus, conversion = conversionDe(spec, familles);
  // Les dates que le serveur pose lui-même (devis envoyé, accepté) ne sont jamais réclamées à la personne
  { const w = familles.travaux; if (w) for (const x of exigences) if (x.col === w.col) x.exige = x.exige.filter((n) => n !== w.envoye_le && n !== w.accepte_le);
    for (const f of [familles.factures, familles.devis].filter(Boolean)) for (const x of exigences) if (x.col === f.col) x.exige = x.exige.filter((n) => ![f.paye_le, f.accepte_le, f.total, f.numero].includes(n)); }
  // « Programmé seulement si le client l'a validé » : l'état ne se choisit plus à la main, il vient de l'accord enregistré
  if (poses.accord_requis && k?.validation && cycles[k.col]) { const cy = cycles[k.col]; for (const v of Object.keys(cy.suites)) cy.suites[v] = cy.suites[v].filter((x) => x !== k.valide); cy.strict = true; }
  const phrases = liste(regles).map((x) => String(x?.texte ?? x)).slice(0, 6);
  return { ...m, exigences: exigences.filter((x) => x.exige.length || x.enfants || x.existe), ...poses, ...(conversion ? { conversion } : {}), ...(phrases.length ? { regles: phrases } : {}), ...(libres.length ? { regles_libres: libres } : {}) };
}
/** Tout ce que le moteur fait avant le premier écran : structure complétée, règles posées, exemples cohérents. neuves : données ajoutées et l'écran qui les porte. */
export function preparer(brouillon, conception = {}, { recents = [], garder = false } = {}) {
  const { spec, ajouts } = completer(brouillon, { garder }), metier = metierDe(spec, conception?.transitions, conception?.regles), { demo, corrige } = accorderDemo(spec, metier), neuves = [];
  for (const f of Object.values(metier.familles)) for (const x of [f.mouvements, f.progression, f.validation, f.reponse]) if (x && !liste(brouillon.collections).some((c) => c.nom === x.col)) neuves.push({ col: x.col, avec: f.col, ...(x === f.validation || x === f.reponse ? { recu: true } : {}) });
  corrige.push(...accorderExemples(demo, metier.familles), ...accorderRegles(demo, metier));
  const roles = structuredClone(spec.qualite?.roles ?? {}), prives = liste(spec.ecrans).filter((e) => !e.public), un = prives[0], r1 = roles[un?.id];
  // Le premier écran dit quoi faire aujourd'hui : ce qu'on lui avait confié passe à l'écran de la même famille, sinon il n'en montrerait qu'une
  if (r1 && prives.length > 2 && JOUR.test(plat(un.titre + " " + un.but).replace(/’/g, "'"))) for (const cle of ["gere", "suit"]) for (const n of [...liste(r1[cle])]) { const f = Object.values(metier.familles).find((x) => colsDe(x).includes(n)), ailleurs = f && prives.slice(1).find((e) => liste(roles[e.id]?.gere).some((x) => colsDe(f).includes(x))); if (ailleurs) { r1[cle] = r1[cle].filter((x) => x !== n); (roles[ailleurs.id][cle] ??= []).push(n); } }
  // Les réglages ne sont jamais ce qu'on voit en ouvrant son logiciel : « Aujourd'hui » n'affichait qu'un formulaire de réglages (Suie, 25 déc. 2026)
  if (r1 && prives.length > 1 && JOUR.test(plat(un.titre + " " + un.but).replace(/’/g, "'"))) for (const n of liste(r1.gere).filter((x) => REGLAGE.test(x))) { const gerable = prives.slice(1).filter((e) => !e.code || /composé[e]? par Bingoo/.test(e.code)), vers = gerable.find((e) => REGLAGE.test(plat(e.titre))) ?? gerable.find((e) => liste(roles[e.id]?.gere).some((x) => champ(liste(spec.collections).find((c) => c.nom === x), /^email/))) ?? gerable.at(-1); if (vers) { r1.gere = r1.gere.filter((x) => x !== n); ((roles[vers.id] ??= { gere: [], suit: [] }).gere ??= []).push(n); } }
  for (const n of neuves) for (const r of Object.values(roles)) if (liste(r?.gere).includes(n.avec) && !r.gere.includes(n.col)) (n.recu ? (r.suit ??= []) : r.gere).push(n.col);
  const fini = { ...spec, demo, metier, ...(spec.qualite ? { qualite: { ...spec.qualite, roles } } : {}) }, art = artDe(fini, { recents }); // le geste se lit dans les données : il se choisit une fois le métier posé
  return { spec: art ? { ...fini, art, ...(fini.page?.sections ? { page: { ...fini.page, sections: resserrer(fini.page.sections) } } : {}) } : fini, metier, ajouts, corrige, neuves };
}
/** États proposés depuis v : lui-même, ses suites, puis la correction d'un pas. */
export const etatsPossibles = (cycle, v) => !cycle || !v ? null : [...new Set([v, ...liste(cycle.suites[v]), ...liste(cycle.retours?.[v])])];

const jour = (x) => String(x ?? "").slice(0, 10), fr = (x) => { const [a, m, j] = jour(x).split("-"); return j ? `${j}/${m}/${a}` : ""; };
export const chevauche = (p, a, b) => p.nuits ? jour(a[p.debut]) < jour(b[p.fin]) && jour(b[p.debut]) < jour(a[p.fin]) : jour(a[p.debut]) <= jour(b[p.fin]) && jour(b[p.debut]) <= jour(a[p.fin]);
const bloque = (p, l) => { const v = l[p.statut]; return !negatif(v) && v !== p.demande; };
/** Un enregistrement respecte-t-il le métier ? null si oui, sinon la phrase à montrer. voisins : [{ id, data }] ; ressource : sa fiche (data). */
export function controler(metier, col, { avant = null, apres, id = null, voisins = [], ressource = null, lus = {} }) {
  const cy = metier?.cycles?.[col], p = metier?.periode?.col === col ? metier.periode : null;
  if (cy && avant) {
    const a = avant[cy.champ], b = apres[cy.champ];
    // Hors cycle strict, on ne bloque que l'absurde : ressusciter autrement que d'un pas ce qui est refusé, annulé ou terminé
    if (a && b && a !== b && cy.suites[a] && (cy.strict || !cy.suites[a].length) && !etatsPossibles(cy, a).includes(b)) return `« ${a} » ne peut pas passer à « ${b} ». Suite possible : ${etatsPossibles(cy, a).slice(1).map((x) => `« ${x} »`).join(", ") || "aucune"}.`;
  }
  { const x = controlerExigences(metier, col, { avant, apres, lus }); if (x) return x; }
  if (!p) return controlerFamille(metier, col, { avant, apres, id, lus });
  const change = !avant || [p.debut, p.fin, p.statut, p.ressource.champ].some((k) => String(avant[k] ?? "") !== String(apres[k] ?? "")); // corriger une remarque ne rejuge pas les dates
  if (!change || negatif(apres[p.statut])) return null;
  if (!jour(apres[p.debut]) || !jour(apres[p.fin])) return avant ? null : "Indiquez la date de début et la date de fin.";
  if (jour(apres[p.fin]) < jour(apres[p.debut]) || (p.nuits && jour(apres[p.fin]) === jour(apres[p.debut]))) return "La date de fin doit être après la date de début.";
  const lieu = apres[p.ressource.champ]; if (!lieu) return apres[p.statut] === p.demande ? null : `Choisissez « ${p.ressource.label} » avant de confirmer.`;
  const nom = ressource?.[p.ressource.nom] ?? lieu;
  if (ressource && p.ressource.actif && ressource[p.ressource.actif] === false && apres[p.statut] !== p.fini) return `${nom} n'est pas en service : choisissez-en un autre.`;
  const pris = liste(voisins).find((v) => v.id !== id && v.data?.[p.ressource.champ] === lieu && bloque(p, v.data) && chevauche(p, apres, v.data));
  if (!pris && p.capacite && bloque(p, apres)) return jourPlein(p, liste(lus.reglage)[0]?.data, apres, liste(lus.memes).filter((x) => x.id !== id && bloque(p, x.data)).map((x) => x.data));
  return pris ? `${nom} est déjà pris du ${fr(pris.data[p.debut])} au ${fr(pris.data[p.fin])}${p.sujet && pris.data[p.sujet.champ] && !p.sujet.parId ? ` (${pris.data[p.sujet.champ]})` : ""}.` : null;
}

const NUIT = 864e5, dec = (d, n) => new Date(Date.parse(d + "T12:00Z") + n * NUIT).toISOString().slice(0, 10), duree = (p, l) => Math.max(1, Math.round((Date.parse(jour(l[p.fin])) - Date.parse(jour(l[p.debut]))) / NUIT) + (p.nuits ? 0 : 1));
/** Données d'exemple qui respectent le métier : aucun doublon, aucun état impossible à cette date, montants justes, aucun faux lien. */
export function accorderDemo(spec, metier = spec?.metier) {
  const demo = structuredClone(spec?.demo ?? {}), corrige = [], publiques = liste(spec?.ecrans).some((e) => e.public);
  for (const c of liste(spec?.collections)) for (const f of liste(c.champs)) if (f.type === "lien" && publiques && /page_publique|lien_public|lien_page|lien_reservation|lien_demande/.test(f.nom)) for (const l of liste(demo[c.nom])) if (l[f.nom]) { l[f.nom] = ""; corrige.push(`${c.nom} : faux lien retiré`); }
  // « client: c3 » : l'exemple pointait par référence un champ qui se lit comme un nom, et l'écran montrait un identifiant (Suie, 25 déc. 2026)
  for (const c of liste(spec?.collections)) for (const f of liste(c.champs)) { if (f.type !== "texte" || /_id$/.test(f.nom)) continue; const cible = cibleDe(liste(spec.collections), c, f), n = cible && nomDans(cible); if (!n) continue; for (const l of liste(demo[c.nom])) { const x = l[f.nom] && liste(demo[cible.nom]).find((y) => y.ref && y.ref === l[f.nom]); if (x?.[n]) { l[f.nom] = x[n]; corrige.push(`${c.nom}.${f.nom} : nom au lieu de la référence`); } } }
  const p = metier?.periode; if (!p || !liste(demo[p.col]).length) return { demo, corrige };
  const L = demo[p.col], R = liste(demo[p.ressource.col]), auj = spec.demo_ancre ?? new Date().toISOString().slice(0, 10), cle = (r) => p.ressource.parId ? r.ref : r[p.ressource.nom], ok = (r) => !p.ressource.actif || r[p.ressource.actif] !== false, taux = Number(liste(demo[p.taux?.col])[0]?.[p.taux?.champ]) || 30;
  for (const l of L) {
    if (jour(l[p.fin]) < jour(l[p.debut]) || (p.nuits && jour(l[p.fin]) === jour(l[p.debut]))) { l[p.fin] = dec(jour(l[p.debut]), 3); corrige.push("dates remises dans l'ordre"); }
    if (negatif(l[p.statut])) continue;
    // Le dernier jour, on est encore là : le départ se fait dans la journée
    const juste = jour(l[p.fin]) < auj ? p.fini : jour(l[p.debut]) < auj ? p.encours ?? p.accepte : null, v = l[p.statut];
    if (juste && v !== juste && !(v === p.fini && jour(l[p.fin]) <= auj)) { l[p.statut] = juste; corrige.push(`${v} → ${juste}`); }
    if (!juste && [p.encours, p.fini].includes(v) && jour(l[p.debut]) > auj) { l[p.statut] = p.accepte ?? p.demande; corrige.push(`${v} → ${l[p.statut]}`); }
  }
  // Les plus engagés gardent leur place ; les autres vont sur la première ressource libre, sinon la demande reste à placer
  const poses = []; for (const l of [...L].filter((x) => !negatif(x[p.statut])).sort((a, b) => (b[p.statut] === p.encours) - (a[p.statut] === p.encours) || jour(a[p.debut]).localeCompare(jour(b[p.debut])))) {
    const libre = (r) => ok(r) && !poses.some((x) => x[p.ressource.champ] === cle(r) && chevauche(p, l, x)), ici = R.find((r) => cle(r) === l[p.ressource.champ]), garde = ici && libre(ici) ? ici : R.find(libre);
    if (garde && garde !== ici) { corrige.push(`${l[p.ressource.champ]} → ${cle(garde)}`); l[p.ressource.champ] = cle(garde); }
    if (!garde) { l[p.statut] = p.annule ?? p.refuse ?? l[p.statut]; corrige.push("sans place : annulé"); continue; }
    poses.push(l);
    if (p.ressource.tarif && p.total) { const t = duree(p, l) * (Number(garde[p.ressource.tarif]) || 0); if (t && t !== Number(l[p.total])) { l[p.total] = t; corrige.push("montant recalculé"); } if (p.acompte) l[p.acompte] = Math.round(l[p.total] * taux) / 100; }
  }
  // La capacité d'exemple couvre le planning d'exemple : un jour montré n'est jamais au-delà de ce qui est annoncé
  if (p.capacite) { const g = liste(demo[p.capacite.col])[0], k = p.capacite.champ, engages = L.filter((x) => bloque(p, x)), pointe = Math.max(0, ...engages.map((x) => engages.filter((y) => chevauche(p, x, y)).length)); if (g && Number(g[k]) > 0 && Number(g[k]) < pointe) { g[k] = pointe; corrige.push("capacité d'exemple relevée"); } }
  return { demo, corrige };
}
/** Ce que l'IA doit savoir avant d'écrire un écran : les règles que le serveur appliquera de toute façon. */
export function consigneRegles(metier) {
  if (!metier) return "";
  const l = [], p = metier.periode;
  for (const [n, c] of Object.entries(metier.cycles)) l.push(`- ${n}.${c.champ} : ${Object.entries(c.suites).map(([a, b]) => `${a} → ${b.join(" ou ") || "fin"}`).join(" ; ")}. Ne propose que ces suites (suitesDe("${n}", valeur) les donne).`);
  if (p) l.push(`- ${p.col} : une même valeur de ${p.ressource.champ} ne peut pas être prise deux fois entre ${p.debut} et ${p.fin} ; le serveur refuse et renvoie la phrase à afficher (toast(e.message, "bad")).`);
  for (const [k, f] of Object.entries(metier.familles ?? {})) l.push(`- ${f.col} : ${DITS[k]}.`);
  for (const [n, v] of Object.entries(metier.validites)) l.push(`- ${n} : ${v.map((x) => x.champ).join(", ")} sont des dates de validité ; montre ce qui expire.`);
  for (const r of liste(metier.regles)) l.push(`- ${r}`);
  return l.length ? `RÈGLES DU MÉTIER, appliquées par le serveur :\n${l.join("\n")}\n` : "";
}
