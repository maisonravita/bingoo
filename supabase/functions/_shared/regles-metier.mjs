// Règles et engagements d'un SaaS (23 déc. 2026). Agencia, première agence construite de bout en bout, écrivait « un projet n'est livré que si ses tâches
// sont faites » et « une affaire gagnée devient un client » : des phrases, que rien n'exécutait. Ici : la phrase devient une règle que le serveur applique,
// et chaque engagement de la page de vente est relié à un comportement que le robot joue. Ce qui n'a pas de comportement n'est ni promis, ni compté.
const liste = (x) => Array.isArray(x) ? x : [], plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’]/g, "'").toLowerCase(), rac = (t) => plat(t).split(/[_\s]+/).map((m) => m.replace(/(aux|x|s)$/, "")).join("_");
const NEG = /refus|rejet|annul|abandon|perdu|absent|expire|desist/, vide = (v) => v == null || (typeof v === "string" ? !v.trim() : Array.isArray(v) && !v.length), jour = (x) => String(x ?? "").slice(0, 10);
const joli = (n) => String(n).replace(/_(id|nom)$/, "").replace(/_/g, " ");
/** Champ qui ouvre ou ferme l'espace privé d'une fiche. */
export const champActif = (c, large = true) => liste(c?.champs).find((f) => f.type === "booleen" && (/^(espace|acces|lien|portail|partage)(_(client|prive|public))?_(actif|active|ouvert)$/.test(f.nom) || (large && f.nom === "actif")))?.nom ?? null;
/** Fermé seulement quand on l'a fermé : une fiche plus ancienne que ce réglage garde son lien. */
export const lienOuvert = (data, champ) => !champ || (data?.[champ] !== false && data?.[champ] !== "false");

// Ce que le serveur tient déjà pour chaque famille, reconnu dans la phrase de la conception
const DEJA = { rendezvous: /meme creneau|meme heure|deux fois|chevauch|deux (?:patients|clients|rendez)/, stock: /negati|sous zero|en dessous de zero|quantite disponible|mouvement|seuil/, sessions: /places?\b|complet|deux fois|deja inscrit/, factures: /numer|ne (?:se )?(?:modifi|supprim)|tva|montant|brouillon/, devis: /ne (?:se )?(?:modifi|chang)|montant|facture/, membres: /meme (?:adresse|e-?mail)|doublon|une seule fiche/, lecons: /progress|termin/, contenus: /sans (?:date|texte)/ };
/** Les règles de la conception, rendues exécutoires. Une règle peut être une phrase, ou { texte, donnee, quand: { champ, vaut }, exige: [champs], enfants: { donnee, champ, vaut } }. */
export function compilerRegles(regles, spec, metier) {
  const cols = liste(spec?.collections), F = metier?.familles ?? {}, col = (n) => cols.find((c) => c.nom === n), exigences = [], poses = {}, tenues = [], libres = [];
  const ajouter = (x) => { const y = exigences.find((z) => z.col === x.col && z.champ === x.champ && z.vaut.join() === x.vaut.join()); if (!y) exigences.push(x); else { y.exige = [...new Set([...y.exige, ...x.exige])]; y.enfants ??= x.enfants; y.existe ??= x.existe; } };
  // Une règle n'est tenue que si TOUT ce qu'elle dit l'est : une moitié traduite en champs obligatoires ne prouve ni une capacité, ni l'absence de doublon
  const DOIT = [[/capacite|plus de (?:rendez-vous|depots|reservations)|jour ferme|jours? (?:de fermeture|fermes)/, () => !!F.rendezvous?.capacite || !!metier?.periode?.capacite || !!F.sessions], [/deux fois|chevauch|double reservation|en meme temps/, (t) => !!metier?.periode || !!F.sessions || (!!F.rendezvous && !F.rendezvous.capacite) || (!!F.mesures && /indicateur|releve|resultat/.test(t)) || (!!F.membres && /adresse|fiche/.test(t))], [/(?:decompte|deduit|sort|retire)\w*.{0,40}(?:stock|piece)|(?:stock|piece)\w*.{0,60}(?:decompte|deduit|sort(?:ie)?\b)/, () => !!F.travaux?.postes?.piece || !!F.stock?.mouvements]];
  const entiere = (t) => DOIT.every(([r, ok]) => !r.test(t) || ok(t));
  const lien = (enfant, parent) => { const f = liste(enfant.champs).find((x) => x.type === "texte" && rac(x.nom.replace(/_(id|nom)$/, "")) === rac(parent.nom)); return f && { champ: f.nom, parId: /_id$/.test(f.nom), nom: liste(parent.champs).find((x) => /^(nom|titre|reference|intitule)$/.test(x.nom))?.nom ?? parent.champs[0].nom }; };
  // D'office, même si la conception ne le dit pas : un travail livré est fini, un contenu soumis se lit et a un destinataire
  if (F.projets?.livre) ajouter({ col: F.projets.col, champ: F.projets.statut, vaut: [F.projets.livre], exige: [], enfants: { col: F.projets.taches.col, lien: F.projets.taches.lien, champ: F.projets.taches.statut, vaut: F.projets.taches.fait } });
  if (F.contenus?.attente) ajouter({ col: F.contenus.col, champ: F.contenus.statut, vaut: [F.contenus.attente], exige: [F.contenus.corps, ...(F.contenus.validation && F.contenus.client ? [F.contenus.client.champ] : [])] });
  for (const r of liste(regles)) {
    const texte = String(r?.texte ?? r ?? "").trim(), t = plat(texte); if (!texte) continue; let tenue = false;
    if (r && typeof r === "object" && r.quand) { const c = col(r.donnee), f = liste(c?.champs).find((x) => x.nom === r.quand.champ), vaut = liste(r.quand.vaut ?? []).concat(typeof r.quand.vaut === "string" ? [r.quand.vaut] : []).filter((v) => liste(f?.valeurs).includes(v)), exige = liste(r.exige).filter((n) => liste(c?.champs).some((x) => x.nom === n)), e = col(r.enfants?.donnee), le = e && c && lien(e, c), fe = liste(e?.champs).find((x) => x.nom === r.enfants?.champ);
      // « au moins une ligne rattachée » n'est pas un état : c'est une existence. Un état inconnu rendait la règle impossible à satisfaire
      const etat = le && fe && (liste(fe.valeurs).includes(r.enfants.vaut) || (fe.type === "booleen" && typeof r.enfants.vaut === "boolean")), existe = le && r.enfants && !etat;
      if (vaut.length && (exige.length || etat || existe)) { ajouter({ col: c.nom, champ: f.nom, vaut, exige, ...(etat ? { enfants: { col: e.nom, lien: le, champ: fe.nom, vaut: r.enfants.vaut } } : {}), ...(existe ? { existe: { col: e.nom, label: e.label ?? e.nom, lien: le } } : {}) }); tenue = true; } }
    // Les états cités, entre guillemets, dans la donnée dont la phrase parle
    const cites = [...texte.matchAll(/«\s*([^»]+?)\s*»/g)].map((m) => m[1]), candidats = Object.entries(metier?.cycles ?? {}).map(([n, cy]) => { const c = col(n), fam = Object.entries(F).find(([, f]) => f.col === n)?.[0], mots = [rac(n), ...plat(c?.label).split(/\W+/).map(rac), ...({ affaires: ["affaire", "prospect"], contenus: ["contenu", "publication"], projets: ["projet"] }[fam] ?? [])].filter((m) => m.length > 3); return { n, cy, c, vus: cites.map((v) => v in cy.suites ? v : Object.keys(cy.suites).find((s) => plat(v).startsWith(plat(s)) && v.length - s.length < 3)).filter(Boolean), poids: mots.filter((m) => t.includes(m)).length }; }).filter((x) => x.vus.length).sort((a, b) => b.poids - a.poids || b.vus.length - a.vus.length), x = candidats[0];
    const apres = /\b(?:que? s[i']|qu'avec|qu'apres|sans\b|que lorsque|que quand|doit avoir|exige)/.exec(t);
    if (!tenue && F.affaires?.relance && /relance/.test(t) && /oblig|doit|toujours|tant qu/.test(t)) { poses.relance_due = true; tenue = true; }
    if (!tenue && F.contenus?.validation && /(?:que? s[i']|apres|sans).{0,30}(?:client.{0,25}valid|valid.{0,25}client|accord du client)/.test(t)) { poses.accord_requis = true; tenue = true; }
    if (!tenue && F.mesures && /(?:un seul|une seule|un unique|meme indicateur|deux fois)/.test(t) && /indicateur|releve|resultat|mesure|chiffre/.test(t)) { if (/\bmois\b|mensuel/.test(t)) poses.mois = true; tenue = true; }
    if (!tenue && x && apres) { const suite = t.slice(apres.index), cible = x.vus[0], enfant = cols.find((c) => c.nom !== x.n && lien(c, x.c) && [rac(c.nom), rac(c.label)].some((m) => m.length > 3 && suite.includes(m))), se = enfant && metier.cycles[enfant.nom], ve = se && cites.find((v) => v !== cible && v in se.suites) ;
      if (/tou(?:te)?s\b/.test(suite) && enfant && se) { ajouter({ col: x.n, champ: x.cy.champ, vaut: [cible], exige: [], enfants: { col: enfant.nom, lien: lien(enfant, x.c), champ: se.champ, vaut: ve ?? Object.keys(se.suites).filter((v) => !NEG.test(plat(v))).at(-1) } }); tenue = true; }
      else { const exige = liste(x.c.champs).filter((f) => f.nom !== x.cy.champ && !["json", "booleen"].includes(f.type)).filter((f) => { const m = plat(joli(f.nom)); return suite.includes(m) || (m.includes(" ") && m.split(" ").filter((y) => y.length > 3).every((y) => suite.includes(y))); }).map((f) => f.nom); if (exige.length) { ajouter({ col: x.n, champ: x.cy.champ, vaut: [cible], exige }); tenue = true; } } }
    // Un passage interdit : tenu si l'ordre des états l'interdit déjà
    if (!tenue && x?.vus.length > 1 && x.cy.strict && /ne (?:peut|passe|revient)|jamais/.test(t) && !liste(x.cy.suites[x.vus[0]]).includes(x.vus[1])) tenue = true;
    if (!tenue && liste(spec?.ecrans).some((e) => e.public) && /lien|espace|acces/.test(t) && /ne (?:donne|voit|montre|peut)|que (?:ses|les donnees)|desactiv|inutilisable|autre client/.test(t)) tenue = true; // cheminPrive et champActif, côté serveur
    if (!tenue && metier?.periode && /deux|meme|chevauch|deja pris|a la fois|disponib/.test(t)) tenue = true;
    if (!tenue && Object.keys(F).some((k) => DEJA[k]?.test(t))) tenue = true;
    // « … et qu'une facture existe » : au moins une fiche rattachée
    if (x && /\bexiste|a ete (?:creee?|etablie?|emise?)/.test(t)) { const e = cols.find((c) => c.nom !== x.n && lien(c, x.c) && new RegExp("\\b" + rac(c.nom) + "s?\\b.{0,20}(?:existe|a ete (?:cree|etabli|emis))").test(t)); if (e) ajouter({ col: x.n, champ: x.cy.champ, vaut: [x.vus.at(-1)], exige: [], existe: { col: e.nom, label: e.label ?? e.nom, lien: lien(e, x.c) } }); else tenue = false; }
    (tenue && entiere(t) ? tenues : libres).push(texte);
  }
  return { exigences, poses, tenues, libres };
}
/** Une affaire gagnée devient un client, sans ressaisie : { de, champ, gagne, vers, champs: { nom: "entreprise" … }, jeton, actif, date, cles }. */
export function conversionDe(spec, familles) {
  const f = familles?.affaires, cols = liste(spec?.collections), de = cols.find((c) => c.nom === f?.col); if (!f?.gagne || !de || !/affaire|opportunit|prospect|deal|lead|vente|demande|contact/.test(plat(f.col))) return null;
  const vers = cols.find((c) => c !== de && /^(client|compte|adherent|patient|eleve|locataire)/.test(rac(c.nom)) && liste(c.champs).some((x) => /^nom/.test(x.nom))); if (!vers || f.personne?.col === vers.nom) return null;
  const a = (r) => liste(de.champs).find((x) => r.test(x.nom))?.nom, nom = liste(vers.champs).find((x) => /^nom/.test(x.nom)).nom, champs = { [nom]: a(/^(entreprise|societe|organisation|raison_sociale)$/) ?? a(/^(nom|client|contact)(_complet)?$/) ?? f.nom };
  for (const x of vers.champs) { if (champs[x.nom] || x.type === "booleen" || /^(jeton|token|code_acces|cle_acces|statut|etat)/.test(x.nom)) continue; const y = liste(de.champs).find((z) => z.nom === x.nom && z.type === x.type && x.type !== "json") ?? (["email", "telephone"].includes(x.type) ? liste(de.champs).find((z) => z.type === x.type) : null) ?? (/^(contact|interlocuteur)/.test(x.nom) ? liste(de.champs).find((z) => /^(contact|nom)$/.test(z.nom)) : null); if (y) champs[x.nom] = y.nom; }
  const n = (r, t) => liste(vers.champs).find((x) => r.test(x.nom) && x.type === t)?.nom ?? null;
  return { de: de.nom, champ: f.etape, gagne: f.gagne, vers: vers.nom, nom, champs, email: n(/^email/, "email"), jeton: n(/^(jeton|token|code_acces|cle_acces)(_|$)/, "texte"), actif: champActif(vers), depuis: n(/^(date_debut|debut|client_depuis|date_creation)/, "date") };
}
/** Ce que le serveur doit relire pour juger une exigence. */
export const lecturesExigences = (metier, col, apres, id) => liste(metier?.exigences).filter((x) => x.col === col && (x.enfants || x.existe) && x.vaut.includes(apres[x.champ])).flatMap((x) => [x.enfants, x.existe].filter(Boolean).map((e) => { const v = e.lien.parId ? id : apres[e.lien.nom]; return v ? { cle: "enfants:" + e.col, col: e.col, champ: e.lien.champ, valeur: String(v) } : null; })).filter(Boolean);
/** Une exigence manque-t-elle ? La phrase à montrer, sinon null. Corriger un détail d'une ligne déjà dans cet état ne la rejuge pas. */
export function controlerExigences(metier, col, { avant = null, apres, lus = {} }) {
  for (const x of liste(metier?.exigences)) { if (x.col !== col || !x.vaut.includes(apres[x.champ])) continue; const entre = !avant || avant[x.champ] !== apres[x.champ];
    const manque = x.exige.filter((c) => vide(apres[c]) && (entre || !vide(avant?.[c]))); if (manque.length) return `Avant « ${apres[x.champ]} », indiquez : ${manque.map(joli).join(", ")}.`;
    if (x.existe && entre && !liste(lus["enfants:" + x.existe.col]).some((y) => !NEG.test(plat(Object.values(y.data ?? {}).filter((v) => typeof v === "string").join("|"))))) return `Avant « ${apres[x.champ]} », il manque : ${String(x.existe.label).toLowerCase()}.`;
    if (x.enfants && entre) { const n = liste(lus["enfants:" + x.enfants.col]).filter((y) => y.data?.[x.enfants.champ] !== x.enfants.vaut && !NEG.test(plat(y.data?.[x.enfants.champ]))).length; if (n) return `Avant « ${apres[x.champ]} », terminez ce qui reste : ${n} ${n > 1 ? "éléments ne sont pas" : "élément n'est pas"} à « ${x.enfants.vaut} ».`; } }
  return null;
}
/** Les champs à demander pour que le passage soit accepté : la page les réclame et recommence, au lieu de laisser la personne devant un refus. */
export const champsManquants = (metier, col, { avant = null, apres }) => { for (const x of liste(metier?.exigences)) { if (x.col !== col || !x.vaut.includes(apres[x.champ])) continue; const entre = !avant || avant[x.champ] !== apres[x.champ], m = x.exige.filter((c) => vide(apres[c]) && (entre || !vide(avant?.[c]))); if (m.length) return m; } return []; };
/** Dates que le serveur tient lui-même : une affaire close n'attend plus de relance ; une affaire ouverte en a toujours une ; une demande de validation est datée. */
export function deriverExigences(metier, col, { avant = null, apres }) {
  const a = metier?.familles?.affaires, k = metier?.familles?.contenus, l = { ...apres }, auj = new Date().toISOString().slice(0, 10);
  if (a?.col === col && a.relance) { if (l[a.etape] === a.gagne || NEG.test(plat(l[a.etape]))) { if (l[a.relance]) l[a.relance] = ""; } else if (metier.relance_due && !jour(l[a.relance])) l[a.relance] = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10); }
  if (k?.col === col && k.envoi && l[k.statut] === k.attente && (!avant || avant[k.statut] !== k.attente)) l[k.envoi] = auj;
  return l;
}
/** Les exemples respectent les mêmes règles que les fiches des clients : aucun n'est dans un état que le serveur refuserait, ni daté à l'envers. Modifie demo, rend ce qui a été corrigé. */
export function accorderRegles(demo, metier, auj = new Date().toISOString().slice(0, 10)) {
  const corrige = [], F = metier?.familles ?? {}, k = F.contenus, a = F.affaires, r = F.rendezvous, v = metier?.conversion, plus = (n) => new Date(Date.parse(auj) + n * 864e5).toISOString().slice(0, 10), L = (c) => liste(demo?.[c]);
  const recule = (col, l) => { const cy = metier.cycles[col], b = cy?.retours?.[l[cy.champ]]?.[0]; if (b) l[cy.champ] = b; return b; };
  for (const x of liste(metier?.exigences)) for (const l of L(x.col)) { if (!x.vaut.includes(l[x.champ])) continue;
    if (x.exige.some((c) => vide(l[c])) && recule(x.col, l)) { corrige.push(`${x.col} : exemple incomplet ramené à « ${l[x.champ]} »`); continue; }
    if (x.enfants) for (const e of L(x.enfants.col)) { const lien = e[x.enfants.lien.champ]; if (lien && [l.ref, l.id, l[x.enfants.lien.nom]].includes(lien) && e[x.enfants.champ] !== x.enfants.vaut && !NEG.test(plat(e[x.enfants.champ]))) { e[x.enfants.champ] = x.enfants.vaut; corrige.push(`${x.enfants.col} : terminé avec son dossier`); } } }
  for (const x of liste(metier?.exigences)) if (x.existe) for (const l of L(x.col)) if (x.vaut.includes(l[x.champ]) && !L(x.existe.col).some((e) => [l.ref, l.id, l[x.existe.lien.nom]].includes(e[x.existe.lien.champ])) && recule(x.col, l)) corrige.push(`${x.col} : fiche liée absente`);
  if (v) { const noms = new Set(L(v.vers).map((c) => plat(c[v.nom]))); for (const l of L(v.de)) if (l[v.champ] === v.gagne && !noms.has(plat(l[v.champs[v.nom]])) && recule(v.de, l)) corrige.push(`${v.de} : gagné sans fiche client`); }
  if (a?.relance) for (const l of L(a.col)) { const clos = l[a.etape] === a.gagne || NEG.test(plat(l[a.etape])); if (clos && l[a.relance]) { l[a.relance] = ""; corrige.push(`${a.col} : relance d'une affaire close`); } else if (!clos && !jour(l[a.relance]) && metier.relance_due) { l[a.relance] = plus(3); corrige.push(`${a.col} : relance manquante`); } }
  if (k?.date) L(k.col).forEach((l, i) => { const d = jour(l[k.date]); if (!d) return; if (l[k.statut] === k.publie && d > auj) { l[k.date] = plus(-1 - (i % 6)); corrige.push(`${k.col} : publié dans le futur`); } else if (k.programme && l[k.statut] === k.programme && d < auj) { l[k.date] = plus(1 + (i % 6)); corrige.push(`${k.col} : programmé dans le passé`); } });
  if (r && metier.cycles?.[r.col]) { const s = metier.cycles[r.col].suites, fin = (x) => s[x] && !s[x].length && !NEG.test(plat(x)); for (const l of L(r.col)) { const d = jour(l[r.date]); if (d > auj && fin(l[r.statut])) { recule(r.col, l); corrige.push(`${r.col} : terminé avant d'avoir eu lieu`); } else if (d && d < auj && !fin(l[r.statut])) { const f = liste(s[l[r.statut]]).find(fin); if (f) { l[r.statut] = f; corrige.push(`${r.col} : passé, donc terminé`); } } } }
  return [...new Set(corrige)];
}
/** Saisir deux fois le même indicateur le même mois corrige la valeur : l'enregistrement à remplacer, ou null. */
export function aRemplacer(metier, col, data, memes) { const f = metier?.familles?.mesures; if (!metier?.mois || f?.col !== col) return null; const m = (x) => String(x ?? "").slice(0, 7); return liste(memes).find((x) => x.data[f.indicateur] === data[f.indicateur] && m(x.data[f.date]) === m(data[f.date]) && (!f.sujet || String(x.data[f.sujet.champ] ?? "") === String(data[f.sujet.champ] ?? "")))?.id ?? null; }

// ---------------------------------------------------------------- Engagements : ce que la page de vente promet, et le comportement qui le prouve
const premier = (s) => liste(s?.ecrans).find((e) => !e.public), privee = (s, n) => n && liste(s?.ecrans).some((e) => e.public && liste(e.lecture).includes(n) && /EspacePrive/.test(e.code ?? "EspacePrive")), F = (s) => s?.metier?.familles ?? {};
/** Familles réunies sur le premier écran. */
export const surAccueil = (s) => { const c = premier(s)?.code ?? "", m = /"familles":(\[[^\]]*\])/.exec(c); return m ? JSON.parse(m[1]) : []; };
const PARLE = { travaux: /reparation|atelier|devis|restitution/, affaires: /relance|prospect|affaire/, projets: /tache|echeance|projet/, contenus: /contenu|validation|publication/, rendezvous: /rendez-vous|seance|intervention/, factures: /facture|impaye|encaiss/, stock: /stock|rupture|seuil/, sessions: /session|inscri/, membres: /renouvel|adherent|abonne/ };
export const ENGAGEMENTS = [
  { id: "accueil", titre: "Le premier écran réunit ce qu'il y a à faire", dit: (t, s) => /aujourd'hui|\baccueil\b|meme ecran|en ouvrant|8 h 30|chaque matin/.test(t) && Object.keys(F(s)).filter((k) => PARLE[k]?.test(t)).length > 1, tient: (s, t) => { const A = surAccueil(s); return Object.keys(F(s)).filter((k) => PARLE[k]?.test(t)).every((k) => A.includes(k)); } },
  { id: "conversion", titre: "Une affaire gagnée devient un client", dit: (t) => /(?:gagnee?s?|signee?s?|signature|affaire|prospect).{0,90}(?:devien(?:t|nent)|fiche client|espace prive)|fiche client.{0,70}(?:se cree|creee?s? (?:sans|en)|cree)|cree (?:la|sa) fiche/.test(t) && !/devis|factur/.test(t), tient: (s) => !!s.metier?.conversion },
  { id: "resultats", titre: "Le client retrouve ses résultats dans son espace", dit: (t) => /client|espace|lien/.test(t) && /resultat|performance|chiffres/.test(t) && /\bespace\b|depuis (?:son|leur) lien|(?:client|il|chacun).{0,40}(?:voit|suit|consulte|retrouve)|consulte ses/.test(t), tient: (s) => privee(s, F(s).mesures?.col) },
  { id: "validation", titre: "La demande de validation part au client", dit: (t) => /valid/.test(t) && /e-?mail|\bmail\b/.test(t), tient: (s) => !!(F(s).contenus?.validation && F(s).contenus.client?.email) },
  { id: "relance_validation", titre: "Une validation sans réponse remonte seule", dit: (t) => /valid/.test(t) && /(?:retard|oubli|relance|en attente).{0,80}(?:remont|accueil|aujourd'hui|ressort)|relance de validation/.test(t), tient: (s) => !!F(s).contenus?.envoi && surAccueil(s).includes("contenus") },
  { id: "devis_accepte", titre: "Le client accepte son devis depuis son lien", dit: (t) => /devis/.test(t) && /accept|accord|refus/.test(t) && /en ligne|lien|espace|client/.test(t), tient: (s) => [F(s).travaux, F(s).devis].some((f) => f?.reponse && liste(s?.ecrans).some((e) => e.public && e.ecriture === f.reponse.col && liste(e.lecture).includes(f.col))) },
  { id: "acompte", titre: "Le devis accepté devient une facture d'acompte, puis de solde", dit: (t) => /acompte/.test(t) && /factur|solde/.test(t), tient: (s) => !!(F(s).devis?.accepte && F(s).devis.acompte && F(s).factures?.devis) },
  { id: "relance_devis", titre: "Un devis sans réponse est relancé tout seul", dit: (t) => /devis/.test(t) && /relanc/.test(t) && /automati|tout(?:e)? seule?|sans y penser/.test(t), tient: (s) => liste(s?.automatisations).some((a) => a.actif !== false && [F(s).devis?.col, F(s).travaux?.col].includes(a.collection) && liste(a.alors).some((x) => x.type === "email" && x.a)) },
  { id: "rappel_echeance", titre: "Le rappel part tout seul avant l'échéance", dit: (t) => !/devis|valid|impaye|facture en retard/.test(t) && /rappel|relance|prevenu|echeance/.test(t) && (/(?:rappel|relance|e-?mail|envoi)\w*.{0,60}(?:automati|tout(?:e)? seule?|\bseule?s?\b|sans que vous|sans y penser)|(?:automati|tout(?:e)? seule?).{0,60}(?:rappel|relance)/.test(t) || /(?:annuel|chaque annee|un an|prochain)\w*.{0,60}(?:se calcule|calcule)|(?:se calcule|calcule).{0,60}(?:annuel|un an|prochain|dernier)/.test(t)), tient: (s) => !!s.metier?.echeance?.source },
  { id: "sortie_stock", titre: "Une pièce posée sort du stock", dit: (t) => /(?:piece|stock)/.test(t) && /decompt|deduit|sort du stock|sortent du stock/.test(t), tient: (s) => !!F(s).travaux?.postes?.piece && !!F(s).stock?.mouvements },
  { id: "capacite", titre: "Une journée pleine n'accepte plus de rendez-vous", dit: (t) => /capacite|surcharg|jour complet|places restantes/.test(t) && !!/jour|journee|agenda|depot|rendez/.test(t), tient: (s) => !!(F(s).rendezvous?.capacite || s.metier?.periode?.capacite) },
  { id: "canal", titre: "Les contenus se filtrent par canal", dit: (t) => /filtr/.test(t) && /canal|reseau/.test(t), tient: (s) => !!F(s).contenus?.canaux },
  { id: "acces", titre: "Fermer un espace coupe son lien", dit: (t) => /(?:desactiv|coupe|ferme|retire)\w*.{0,60}(?:lien|acces|espace)|(?:lien|acces|espace).{0,60}(?:desactiv|coupe)/.test(t), tient: (s) => liste(s.collections).some((c) => champActif(c)) },
  { id: "confidentiel", titre: "Le client ne reçoit jamais les notes du professionnel", dit: () => false, tient: (s) => !!s.metier?.cles?.length && !!s.metier.cles[0] && !!F(s) },
  { id: "regles", titre: "Les règles du métier sont tenues par le serveur", dit: () => false, tient: (s) => !!s.metier?.exigences?.length },
];
/** L'engagement que cette phrase prend : { id, tenu, titre }, ou null si elle n'en prend aucun de ceux-là. Un seul manquant suffit. */
export function engagementDe(texte, spec) { const t = plat(texte), pris = ENGAGEMENTS.filter((e) => e.dit(t, spec)).map((e) => ({ id: e.id, titre: e.titre, tenu: !!e.tient(spec, t) })); return pris.find((e) => !e.tenu) ?? pris[0] ?? null; }
/** Ce que le robot doit jouer pour ce SaaS : tout comportement présent, promis ou non. */
export const engagementsAJouer = (spec) => { if (!spec?.metier?.exigences) return []; const tout = Object.values(PARLE).map(String).join(" "); return ENGAGEMENTS.filter((e) => e.id === "accueil" ? surAccueil(spec).length > 1 : e.id === "resultats" ? privee(spec, F(spec).mesures?.col) && F(spec).mesures?.sujet : e.id === "acces" ? liste(spec.ecrans).some((x) => x.public && /EspacePrive/.test(x.code ?? "")) && e.tient(spec, tout) : e.tient(spec, "")).map(({ id, titre }) => ({ id, titre })); };
