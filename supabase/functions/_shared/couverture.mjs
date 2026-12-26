// Couverture fonctionnelle d'un SaaS (22 déc. 2026). Kelvo, premier SaaS de la méthode v2, était beau mais on ne pouvait pas y créer un
// poste : chaque écran, écrit en parallèle, supposait qu'un autre s'en chargeait. Ici : qui crée quoi, décidé AVANT, vérifié APRÈS. Sans IA.
const liste = (x) => Array.isArray(x) ? x : [];
const mots = (t) => new Set(String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length > 3).map((m) => m.replace(/s$/, "")));
export const JETON = /^(jeton|token|code_acces|cle_acces)(_|$)/;
export const champJeton = (col) => liste(col?.champs).find((c) => JETON.test(c.nom))?.nom ?? null;

const memesMots = (a, b) => { const m = (x) => String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join(" "); return m(a) === m(b); };
const vide = (v) => v == null || v === "" || v === false || v === "false" || v === 0 || v === "0";
/** Réponse reçue par un lien personnel : ce que l'équipe a déjà rempli reste, la réponse remplit le reste. null si elle parle d'autre chose
 *  (autre jour, autre créneau, autre personne) : elle devient alors une ligne à part, rien n'est perdu ni écrasé. */
export function completerLigne(col, ligne, envoi) {
  const d = { ...ligne }; let dit = false;
  for (const c of liste(col?.champs)) {
    const v = envoi?.[c.nom]; if (vide(v) || JETON.test(c.nom)) continue; dit = true;
    if (/^(statut|etat)/.test(c.nom)) { if (!/pay|regl|encaiss|rembours/i.test(String(v))) d[c.nom] = v; } // un visiteur ne se déclare pas payé
    else if (vide(ligne?.[c.nom])) d[c.nom] = v;
    else if (!memesMots(v, ligne[c.nom])) return null;
  }
  return dit ? d : null;
}

/** Même personne, même date, même créneau : textes et choix envoyés tous présents et identiques sur la ligne (une date encore vide est celle de la signature). */
export const memeConfirmation = (col, ligne, envoi) => { const c = liste(col?.champs).filter((x) => ["texte", "choix"].includes(x.type) && !JETON.test(x.nom) && !/^(statut|etat|note|commentaire|message)/.test(x.nom) && !vide(envoi?.[x.nom])); return c.some((x) => x.type === "texte") && c.every((x) => !vide(ligne?.[x.nom]) && memesMots(ligne[x.nom], envoi[x.nom])) && !!completerLigne(col, ligne, envoi); };

// ---------------------------------------------------------------- Ce qu'une page ouverte à tous peut montrer (24 déc. 2026)
// Décidé ici, appliqué par le serveur à TOUS les SaaS, anciens compris : ni le code écrit par l'IA ni le type d'un champ ne peuvent l'ouvrir.
const GENS = "stagiaire|client|patient|eleve|etudiant|apprenant|adherent|candidat|locataire|participant|inscrit|salarie|beneficiaire|enfant|resident|voyageur|abonne|donateur|benevole|licencie|usager|prospect|acheteur|passager|emprunteur|convive|tuteur|acquereur|victime|signataire";
const FICHIER = new RegExp(`^(${GENS})`), AMBIGU = /^(membre|contact|parent|proprietaire|invite|personne|famille)/, D_UN = new RegExp(`^(nom|prenom|email|mail|tel|telephone|adresse|contact|coordonnees)_(du_|de_la_|de_l_|des_|de_)?(${GENS})|^(${GENS})s?(_|$)`);
const COORD = /^(e_?mail|mail|courriel|tel|telephone|portable|mobile|date_naissance|naissance|num(ero)?_secu)/, CALCUL = /date|heure|debut|fin|duree|creneau|statut|type|jour|_id$/;
export const DRAPEAU = /^(publie|publiee|visible|publique|en_ligne|publiee?_en_ligne|visible_en_ligne|affiche|approuve)$/;
/** Fichier de personnes : par son nom, ou parce que ses fiches ont un prénom, ou un nom ambigu avec des coordonnées. */
export function fichierDePersonnes(col) {
  const n = String(col?.nom ?? ""), ch = liste(col?.champs);
  return FICHIER.test(n) || (AMBIGU.test(n) && ch.some((c) => ["email", "telephone"].includes(c.type) || COORD.test(c.nom))) || (ch.some((c) => c.nom === "prenom") && !/^(equipe|formateur|praticien|intervenant|coach|employe|collaborateur|professeur|enseignant|artisan|conseiller|auteur|artiste)/.test(n));
}
/** Champs lisibles sans lien personnel : une fonction (champ) => oui/non, ou null si la liste entière reste fermée. */
export function lisibleParTous(spec, col) {
  const ch = liste(col?.champs), drapeau = ch.some((c) => c.type === "booleen" && DRAPEAU.test(c.nom)), type = new Map(ch.map((c) => [c.nom, c.type]));
  if (fichierDePersonnes(col) && !drapeau) return null;
  const recu = !drapeau && liste(spec?.ecrans).some((e) => e.public && [e.ecriture, ...liste(e.aussi)].includes(col?.nom)); // envoyé par d'autres visiteurs : de quoi calculer une disponibilité, rien d'autre
  return (k) => !["email", "telephone"].includes(type.get(k)) && !JETON.test(k) && !/^_/.test(k) && (!recu || CALCUL.test(k)) && !(D_UN.test(k) && !/_id$/.test(k) && !["nombre", "booleen", "montant", "date", "choix"].includes(type.get(k)));
}

/** Ce qu'un écran fait de chaque collection : { cree, lit }. */
export function usages(code) {
  const c = String(code ?? ""), cree = new Set(), lit = new Set(), modifie = new Set();
  for (const m of c.matchAll(/(\w+)\s*=\s*useCollection\(\s*["'](\w+)["']/g)) { lit.add(m[2]); if (new RegExp(`\\b${m[1]}\\.add\\(`).test(c)) cree.add(m[2]); }
  for (const m of c.matchAll(/\{([^}]*)\}\s*=\s*useCollection\(\s*["'](\w+)["']/g)) { lit.add(m[2]); if (/\badd\b/.test(m[1]) && /\b\w*add\w*\(/i.test(c)) cree.add(m[2]); }
  for (const m of c.matchAll(/\bdb\.(add|list|get)\(\s*["'](\w+)["']/g)) (m[1] === "add" ? cree : lit).add(m[2]);
  for (const m of c.matchAll(/ui\.Fiches[^>]*?\bcol=(?:\$\{)?["'](\w+)["']/g)) { cree.add(m[1]); lit.add(m[1]); }
  // Bloc réutilisé pour plusieurs données : function Liste({ col }) { const c = useCollection(col) … } puis <Liste col="produits">
  if (/useCollection\(\s*[a-z_]\w*\s*[,)]/.test(c)) for (const m of c.matchAll(/\b(?:col|collection|nom)\s*[=:]\s*(?:\$\{)?\s*["'](\w+)["']/g)) { lit.add(m[1]); if (/\.add\(/.test(c)) cree.add(m[1]); if (/\.update\(/.test(c)) modifie.add(m[1]); }
  // Ajout indirect (« const c = type === "a" ? A : B; c.add(…) ») : on ne sait pas lequel, on ne condamne pas un écran qui marche
  const lies = new Set([...c.matchAll(/(\w+)\s*=\s*useCollection\(/g)].map((m) => m[1]));
  if ([...c.matchAll(/\b(\w+)\.add\(/g)].some((m) => m[1] !== "db" && !lies.has(m[1]) && new RegExp(`\\b${m[1]}\\s*=[^;\\n]*\\b(?:${[...lies].join("|") || "-"})\\b`).test(c)) || /\bdb\.add\(\s*[a-z_]\w*\s*,/.test(c)) for (const n of lit) cree.add(n);
  for (const m of c.matchAll(/(\w+)\s*=\s*useCollection\(\s*["'](\w+)["']/g)) if (new RegExp(`\\b${m[1]}\\.update\\(`).test(c)) modifie.add(m[2]);
  for (const m of c.matchAll(/\{([^}]*)\}\s*=\s*useCollection\(\s*["'](\w+)["']/g)) if (/\bupdate\b/.test(m[1])) modifie.add(m[2]);
  for (const m of c.matchAll(/\bdb\.update\(\s*["'](\w+)["']/g)) modifie.add(m[1]);
  for (const m of c.matchAll(/(?:ui\.Fiches|\bGestion\b)[^>]*?\bcol=(?:\$\{)?["'](\w+)["']/g)) { modifie.add(m[1]); cree.add(m[1]); lit.add(m[1]); }
  for (const m of c.matchAll(/\bReservations\b[^>]*?\bcree="(\w+)"(?:\s+traite="(\w+)")?/g)) { for (const n of [m[1], m[2]].filter(Boolean)) { lit.add(n); modifie.add(n); } cree.add(m[1]); }
  for (const m of c.matchAll(/\b(?:Rendezvous|Affaires|Stock|Factures|Sessions|Lecons|Contenus|Membres|Mesures|Projets|Travaux|EspacePrive|Reglages)\b[^`]*?\bcree="([\w ]+)"/g)) for (const n of m[1].split(" ")) { cree.add(n); lit.add(n); modifie.add(n); }
  for (const m of c.matchAll(/\bDossiers\b[^>]*?\bcol="(\w+)"(?:\s+lie="(\w+)")?/g)) for (const n of [m[1], m[2]].filter(Boolean)) { cree.add(n); lit.add(n); modifie.add(n); }
  if (!modifie.size && /\.update\(/.test(c)) for (const n of lit) modifie.add(n); // modification indirecte : on ne condamne pas sans preuve
  return { cree, lit, modifie };
}
/** Attribue chaque collection à un écran privé : gere (la créer et la modifier) ou suit (traiter ce que les visiteurs envoient). */
const plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function repartir(spec, archi = []) {
  const prives = liste(spec.ecrans).filter((e) => !e.public), publics = liste(spec.ecrans).filter((e) => e.public), out = Object.fromEntries(prives.map((e) => [e.id, { gere: [], suit: [] }]));
  if (!prives.length) return out;
  const demande = new Map(liste(archi).map((e) => [e.id, new Set(liste(e.gere))])), envoyees = new Set(publics.flatMap((e) => [e.ecriture, ...liste(e.aussi)]).filter(Boolean));
  for (const col of liste(spec.collections)) {
    const m = mots(col.nom + " " + (col.label ?? "")), note = (e, i) => (demande.get(e.id)?.has(col.nom) ? 10 : 0) + (i && plat(e.titre) === plat(col.label ?? col.nom) ? 9 : 0) + [...mots(e.titre + " " + e.id)].filter((x) => m.has(x)).length * 4 + [...mots(e.but)].filter((x) => m.has(x)).length - (i === 0 && prives.length > 1 ? 0.9 : 0) - out[e.id].gere.length * 0.4
      // Une demande qui porte le code d'une autre fiche (annuler ce rendez-vous) se traite là où cette fiche se modifie
      + (champJeton(col) && liste(spec.collections).some((c) => c !== col && champJeton(c) && usages(e.code).modifie.has(c.nom)) ? 5 : 0);
    const choisi = prives.map((e, i) => ({ e, n: note(e, i), i })).sort((a, b) => b.n - a.n || a.i - b.i)[0].e;
    // Ce qu'un visiteur envoie se traite ; ce que le professionnel tient aussi lui-même (un rendez-vous, une réparation) se crée et s'avance en plus
    const tenu = demande.get(choisi.id)?.has(col.nom) && !/demande|message|contact|reponse|avis|inscri|candidat|lead/.test(plat(col.nom));
    out[choisi.id][envoyees.has(col.nom) && !tenu ? "suit" : "gere"].push(col.nom);
  }
  return out;
}
/** Un écran remplit-il son rôle ? Rend les défauts bloquants. */
export function manquesEcran(code, role, spec) {
  const u = usages(code), pbs = [];
  for (const n of liste(role?.gere)) if (!u.cree.has(n)) pbs.push(`Aucun moyen de créer « ${n} » : c'est cet écran qui doit le permettre (bouton, formulaire, .add).`);
  for (const n of liste(role?.suit)) if (!u.lit.has(n)) pbs.push(`Les « ${n} » envoyées par les visiteurs ne sont visibles nulle part : cet écran doit les afficher et les traiter.`);
  for (const n of liste(role?.gere)) if (champJeton(liste(spec?.collections).find((c) => c.nom === n)) && !/lienPublic\(/.test(code) && !new RegExp(`(?:Gestion|Dossiers)[^>]*(?:col|lie)=(?:\\$\\{)?["']${n}["']`).test(code)) pbs.push(`« ${n} » s'ouvre par un lien privé : propose « Copier le lien » avec lienPublic(page, jeton).`);
  return pbs;
}
/** Vue d'ensemble, une fois tout écrit : ce que personne ne peut créer, ce que personne ne voit. */
export function orphelines(spec) {
  const prives = liste(spec.ecrans).filter((e) => !e.public), publics = liste(spec.ecrans).filter((e) => e.public), P = prives.map((e) => usages(e.code)), envoyees = new Set(publics.flatMap((e) => [e.ecriture, ...liste(e.aussi)]).filter(Boolean));
  return liste(spec.collections).filter((c) => envoyees.has(c.nom) ? !P.some((u) => u.lit.has(c.nom)) : !P.some((u) => u.cree.has(c.nom))).map((c) => c.nom);
}
// Promesses de la page de vente vérifiables dans le code : si rien ne les tient, la phrase est retirée (jamais une fonction annoncée et absente)
export const PREUVES = [
  // Règles du métier : la preuve est la règle que le serveur applique, ou le composant du kit qui la montre (codeProuve)
  [/en double|double r[ée]servation|surbook|d[ée]j[àa] pris|vraiment libre|places? libres?/i, /REGLE_DOUBLE/], [/vaccins?|p[ée]rim[ée]|date de validit[ée]/i, /REGLE_VALIDITE/], [/expir/i, /REGLE_VALIDITE|REGLE_EXPIRE/],
  [/se calcule|calcul[ée]?\b.{0,40}(?:acompte|prix|montant|s[ée]jour|tarif)|(?:acompte|prix|montant).{0,40}\bcalcul/i, /REGLE_PRIX|tarif\w*\s*[)*]|\*\s*\(?\s*(?:pct|taux|prix|tarif)/i], [/reconna[iî]t|d[ée]j[àa] (?:client|connu|enregistr[ée])/i, /REGLE_RECONNAIT/],
  [/e-?mail.{0,60}(?:part|envoy|confirm|refus)|(?:confirmation|refus|r[ée]ponse).{0,40}par e-?mail/i, /\bemail\s*\(|confirmation\s*:/],
  [/\brappels?\b|relances? automatiques?|vous pr[ée]vient/i, /\bquand\s*:|rappels?\s*:\s*\[|url_surveillee/], [/alertes? (?:par )?e-?mail/i, /\bemail\s*\(|url_surveillee/],
  [/\bpdf\b/i, /\bpdf\s*\(/], [/\bIA\b|intelligence artificielle/, /\bia\s*\(/], [/\bsms\b|whatsapp/i, /(?!)/],
  [/signature [ée]lectronique/i, /(?!)/], [/par (?:consultant|collaborateur|commercial|utilisateur)\b|attribu\w+ .{0,30}(?:consultant|collaborateur)/i, /consultant|collaborateur|responsable|assigne/],
];
// Ce que les composants des familles prouvent quand ils sont là. Leur absence ne condamne rien : un autre écran peut tenir la même promesse autrement
export const PREUVES_KIT = [[/relances?\b(?!.{0,12}automatique)|histoire|historique/i, /REGLE_RELANCE/], [/e-?mail/i, /\bemail\s*\(/], [/seuil|rupture|r[ée]approvision|mouvements?|inventaire|stock/i, /REGLE_STOCK/], [/places?\b|capacit[ée]|complet/i, /REGLE_PLACES/], [/pr[ée]sences?|[ée]margement/i, /REGLE_PRESENCE/], [/progression|avanc|le[çc]ons?\b/i, /REGLE_PROGRESSION/], [/calendrier|publi|choix de sa date|programm/i, /REGLE_CALENDRIER/], [/renouvel|cotisation|adh[ée]sion/i, /REGLE_RENOUVELLEMENT/], [/courbe|[ée]volution|compar|objectif|r[ée]sultat|performance/i, /REGLE_COURBE/], [/t[âa]ches?\b|avancement|[ée]ch[ée]ance|projets?\b/i, /REGLE_AVANCEMENT/], [/espace (?:client|priv[ée])|valid/i, /REGLE_ESPACE/], [/num[ée]rot|tva|[ée]ch[ée]ance|encaiss|retard/i, /REGLE_FACTURE/]];
// Ce que chaque composant du kit sait réellement faire, dit une fois : la page de vente ne peut promettre que cela
const CAPACITE_KIT = [[/\bFactures\b/, "email( pdf( .reduce( REGLE_PRIX REGLE_FACTURE"], [/\bAffaires\b/, "email( .reduce( ui.Select REGLE_RELANCE"], [/\bStock\b/, "email( .reduce( REGLE_STOCK"], [/\bRendezvous\b/, "email( quand: REGLE_DOUBLE"], [/\bSessions\b/, "REGLE_PLACES REGLE_PRESENCE"], [/\bLecons\b/, "REGLE_PROGRESSION"], [/\bContenus\b/, "REGLE_CALENDRIER"], [/\bMembres\b/, "email( .reduce( REGLE_VALIDITE REGLE_RENOUVELLEMENT"], [/\bMesures\b/, "pdf( .reduce( ui.Ligne REGLE_COURBE"], [/\bProjets\b/, ".reduce( REGLE_AVANCEMENT"], [/\bTravaux\b/, "email( .reduce( ui.Select REGLE_AVANCEMENT REGLE_ESPACE REGLE_TRAVAUX"], [/\bEspacePrive\b/, "REGLE_ESPACE"]];
/** Ce que le code et les règles du serveur prouvent ensemble : un composant du kit apporte ses capacités, une règle aussi. */
export function codeProuve(spec) {
  const c = liste(spec.ecrans).map((e) => e.code ?? "").join("\n"), m = spec.metier, kit = [];
  if (m?.periode) kit.push("REGLE_DOUBLE");
  if (Object.keys(m?.validites ?? {}).length && (/\b(Reservations|Dossiers)\b|"forme":"periode"/.test(c) || Object.values(m.validites).flat().some((v) => c.includes(v.champ)))) kit.push("REGLE_VALIDITE");
  if (/\bReservations\b/.test(c)) kit.push("email( pdf( .reduce( REGLE_PRIX", m?.periode?.demandes ? "REGLE_RECONNAIT" : "");
  // Un devis qui a une date de validité : l'écran Devis classe les expirés, l'accueil montre ceux qui expirent d'abord (Nonoon, 26 déc. 2026)
  if (m?.familles?.devis?.echeance && /\b(Factures|Accueil)\b/.test(c)) kit.push("REGLE_EXPIRE");
  for (const [r, x] of CAPACITE_KIT) if (r.test(c)) kit.push(x);
  return c + "\n" + kit.join(" ");
}
export function promessesTenues(spec) {
  const code = codeProuve(spec), faux = PREUVES.filter(([, p]) => !p.test(code)).map(([r]) => r), ment = (...t) => faux.some((r) => r.test(t.filter(Boolean).join(" "))), retires = [];
  const garde = (xs, f) => liste(xs).filter((x) => { const m = ment(...f(x)); if (m) retires.push(f(x).filter(Boolean).join(" : ").slice(0, 140)); return !m; });
  const phrase = (t) => { if (!t || !ment(t)) return t; const p = String(t).split(/(?<=[.!?])\s+/).filter((x) => { if (ment(x)) { retires.push(x.slice(0, 140)); return false; } return true; }); return p.join(" "); };
  const sections = liste(spec.page?.sections).map((s, i) => { const items = s.items ? garde(s.items, (x) => [x.titre, x.texte]) : undefined; return { ...s, ...(s.texte ? { texte: phrase(s.texte) } : {}), ...(s.titre && i && ment(s.titre) ? { titre: "" } : {}), ...(items ? { items } : {}) }; })
    .filter((s, i) => !i || !("items" in s) || s.items.length || s.texte).filter((s, i) => !i || s.titre || ["tarifs", "faq", "cta"].includes(s.type));
  return { retires, spec: { ...spec, ...(spec.page ? { page: { ...spec.page, sections } } : {}), atouts: garde(spec.atouts, (x) => [x.titre, x.texte]), faq: garde(spec.faq, (x) => [x.q, x.r]), formules: liste(spec.formules).map((f) => ({ ...f, inclus: garde(f.inclus, (x) => [x]) })) } };
}
