// L'accueil d'un logiciel, déduit de la FORME de ses données (23 déc. 2026). Avant : quatre chiffres et deux graphiques pour tout le monde.
// Un planning s'ouvre sur la journée, un parc locatif sur la grille des loyers, un stock sur ce qui manque. Aucune IA, aucun coût.
import { cheminPrive } from "./metier-familles.mjs";
const plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), rac = (t) => plat(t).split(/[_\s]+/).map((m) => m.replace(/(aux|x|s)$/, "")).join("_");
const REGLAGE = /reglage|parametre|preference|^profil|^entreprise$|^mon_/;
const champ = (c, r, types) => (c.champs ?? []).find((f) => r.test(f.nom) && (!types || types.includes(f.type)))?.nom;
const NOM = /^(nom|titre|sujet|libelle|intitule|client_nom|type)$/, TEXTE = ["texte"], NB = ["nombre", "montant"], DATE = ["date"];
const statutDe = (c) => (c.champs ?? []).find((f) => f.type === "choix" && /^(statut|etape|etat|avancement|phase)/.test(f.nom) && f.valeurs?.length > 1);
/** Enfants d'une donnée : ce qui la désigne par « x_id », ou par le nom d'une personne (« client_nom »). */
const enfants = (cols, p) => cols.filter((c) => c !== p).map((c) => ({ c, lien: champ(c, new RegExp("^" + rac(p.nom) + "s?_id$")), nom: champ(c, new RegExp("^" + rac(p.nom) + "s?_nom$")) })).filter((x) => x.lien || x.nom);

const FORMES = [
  // Une place occupée d'une date à une autre : la journée se lit en arrivées, départs et places libres
  (cols, demo, metier) => metier?.periode && !metier.familles?.travaux ? { forme: "periode", col: metier.periode.col, date: metier.periode.debut, familles: ["affaires", "devis", "factures", "stock", "contenus"].filter((x) => metier.familles?.[x]) } : null,
  // Un métier reconnu s'ouvre sur ce qu'il y a à faire aujourd'hui, toutes familles réunies : la plus vivante en grand, les autres à côté
  (cols, demo, metier) => { const k = ["travaux", "rendezvous", "sessions", "affaires", "projets", "factures", "stock", "contenus", "membres", "devis", "lecons", "mesures"].filter((x) => metier?.familles?.[x]); return k.length ? { forme: "famille", col: metier.familles[k[0]].col, familles: k } : null; },
  // Rendez-vous, interventions, séances : une date et une heure
  (cols) => { for (const c of cols) { const date = champ(c, /^(date|jour|debut)$/, DATE), heure = champ(c, /^heure/, TEXTE), iso = !date && champ(c, /^debut$/, TEXTE) && champ(c, /^duree/, NB) ? "debut" : null; if ((date && heure && !champ(c, /^(places|capacite|jauge)/, NB)) || iso) return { forme: "journee", col: c.nom, date: date ?? iso, heure: iso ? null : heure, duree: champ(c, /^(duree|temps)/, NB), qui: champ(c, /^(technicien|intervenant|praticien|membre|coach|formateur|employe|collaborateur|ressource|salle)/, TEXTE) }; } },
  // Dates à remplir : des places, et des inscrits
  (cols) => { for (const c of cols) { const date = champ(c, /^(date|debut)$/), places = champ(c, /^(places|capacite|jauge)/, NB), e = date && places && enfants(cols, c).find((x) => x.lien); if (e) return { forme: "jauges", col: c.nom, date, places, enfant: e.c.nom, lien: e.lien, quantite: champ(e.c, /^(quantite|nb|nombre)/, NB) }; } },
  // Mois par mois : loyers, cotisations, abonnements
  (cols) => { for (const c of cols) { const mois = champ(c, /^(mois|periode)$/, TEXTE), qui = champ(c, /_nom$/, TEXTE), s = statutDe(c); if (mois && qui && s) return { forme: "grille", col: c.nom, mois, qui, statut: s.nom, montant: champ(c, /^(montant|total|loyer)/, NB) }; } },
  // Stock, consommables : une quantité face à un seuil
  (cols) => { for (const c of cols) { const q = champ(c, /^(quantite|stock)/, NB), s = champ(c, /^(seuil|minimum|stock_min)/, NB); if (q && s) return { forme: "seuils", col: c.nom, quantite: q, seuil: s, groupe: champ(c, /^(fournisseur|categorie)/, TEXTE), unite: champ(c, /^unite/, TEXTE) }; } },
  // Demandes à traiter : un message et un état
  (cols, demo) => { for (const c of cols) { const s = statutDe(c), m = champ(c, /^(message|contenu|texte|demande)$/, TEXTE), xs = demo?.[c.nom] ?? []; if (s && m && (!xs.length || xs.filter((l) => String(l[m] ?? "").length > 15).length > xs.length / 2) && champ(c, /^(sujet|titre)$/)) return { forme: "file", col: c.nom, statut: s.nom, message: m, qui: champ(c, /^(nom|client_nom|auteur)$/), urgence: champ(c, /^priorite/) }; } },
  // Dossiers qui avancent : un parent, des éléments cochés ou réglés
  (cols) => { let mieux = null; for (const p of cols) for (const { c, lien, nom } of enfants(cols, p)) { const fait = champ(c, /^(fait|termine|valide|recu)$/, ["booleen"]), s = statutDe(c), date = champ(c, /^(date|echeance)/, DATE); if (!fait && !(s && s.valeurs.length === 2 && date)) continue; const dep = cols.find((d) => d !== c && champ(d, new RegExp("^" + rac(p.nom) + "s?_id$")) && champ(d, /^montant/, NB)), budget = champ(p, /^(budget|prevu|devis)/, NB); mieux ??= { forme: "dossiers", col: p.nom, enfant: c.nom, lien: lien ?? nom, parNom: !lien, fait, statut: fait ? null : s.nom, date, fin: champ(p, /^(fin|echeance|livraison)/, DATE), ...(dep && budget ? { depenses: dep.nom, budget } : {}) }; } return mieux; },
  // Étapes d'un travail : au moins quatre états
  (cols) => { for (const c of cols) { const s = statutDe(c); if (s && s.valeurs.length >= 4) return { forme: "etapes", col: c.nom, statut: s.nom, montant: champ(c, /^(montant|valeur|total)/, NB) }; } },
  // Personnes à suivre : une date qui compte (fin d'adhésion, dernier passage)
  (cols) => { for (const c of cols) { const fin = champ(c, /^(fin|echeance|expire|renouvellement)/, DATE), der = champ(c, /^(derniere|dernier)_/, DATE); if (champ(c, /^nom$/) && (fin || der)) return { forme: "echeances", col: c.nom, date: fin ?? der, passe: !fin, plus: champ(c, /^(formule|points|visites)/), actif: champ(c, /^(valide|actif)$/, ["booleen"]) }; } },
];
/** Le plan de l'accueil, ou null quand aucune forme n'est sûre : l'écran reste alors à écrire. */
export function planAccueil(spec) {
  const cols = (spec?.collections ?? []).filter((c) => c?.champs?.length && !/reglage|parametre|disponibilite|horaire|entreprise|profil/.test(c.nom)); let plan = null; for (const f of FORMES) if ((plan = f(cols, spec.demo, spec.metier) ?? null)) break;
  if (!plan) return null;
  const c = cols.find((x) => x.nom === plan.col), prives = (spec.ecrans ?? []).filter((e) => !e.public), ecranDe = (n) => prives.find((e, i) => i && (rac(e.id) === rac(n) || rac(e.titre).includes(rac(n)) || rac(n).includes(rac(e.id))))?.id ?? null;
  // La courbe du bas : l'argent s'il y en a, sinon l'activité, sur la donnée la plus datée
  const courbes = cols.map((x) => ({ col: x.nom, date: champ(x, /^(date|paye_le|cree_le|jour|derniere_lecon)$/, DATE), valeur: champ(x, /^montant/, NB), n: (spec.demo?.[x.nom] ?? []).length })).filter((x) => x.date && x.n > 7 && !(x.col === plan.col && plan.forme === "journee" && !x.valeur)).sort((a, b) => (b.valeur ? 1 : 0) - (a.valeur ? 1 : 0) || b.n - a.n);
  return { ...plan, nom: champ(c, NOM) ?? champ(c, /_nom$|_titre$/) ?? (c.champs.find((x) => !/_id$|^(jeton|token)/.test(x.nom)) ?? c.champs[0]).nom, label: c.label ?? null, ecran: ecranDe(plan.col) ?? (plan.enfant && ecranDe(plan.enfant)) ?? prives[1]?.id ?? null, ...(courbes[0] ? { courbe: { col: courbes[0].col, date: courbes[0].date, valeur: courbes[0].valeur ?? null } } : {}), disposition: spec.compo?.accueil ?? "marge" };
}
export const codeAccueil = (plan) => `// Accueil composé par Bingoo d'après la forme des données (accueil-metier.mjs)\nconst PLAN = ${JSON.stringify(plan)};\nfunction Ecran({ user }) { return html\`<\${Accueil} plan=\${PLAN} user=\${user}/>\`; }`;

/** Composant complet de chaque famille (modeles/_familles.js, _periode.js). */
export const COMPOSANT = { rendezvous: "Rendezvous", affaires: "Affaires", stock: "Stock", factures: "Factures", devis: "Factures", sessions: "Sessions", lecons: "Lecons", contenus: "Contenus", membres: "Membres", mesures: "Mesures", projets: "Projets", travaux: "Travaux" };
const propre = (t, n = 160) => String(t ?? "").replace(/["`$<>\\{}]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
/** Écrans que le kit sait faire mieux que l'IA parce que le métier est reconnu. L'IA garde les noms, les champs, les états et l'assemblage ; null : l'écran est vraiment propre à ce produit, elle l'écrit. */
export function composerEcran(spec, e, role = {}) {
  const m = spec?.metier, p = m?.periode; if (!m) return null;
  // Espace privé d'un client : ce qui lui est rattaché, famille par famille. Une page publique d'un autre genre reste à écrire
  if (e?.public) { const lus = e.lecture ?? [], F = m.familles ?? {}, montre = ["travaux", "projets", "contenus", "mesures", "rendezvous", "devis", "factures"].filter((k) => F[k] && lus.includes(F[k].col)), siens = new Set(montre.flatMap((k) => [F[k].col, F[k].taches?.col, F[k].validation?.col, F[k].postes?.col, F[k].reponse?.col]).concat(F.travaux && p && lus.includes(F.travaux.col) ? [p.col, p.ressource.col] : [])), racine = lus.find((n) => (spec.collections ?? []).some((c) => c.nom === n && champ(c, /^(jeton|token|code_acces|cle_acces)/)));
    // Ce qui appartient au client sans être une famille connue (ses installations, ses véhicules) : montré tel quel
    const fiches = lus.filter((n) => n !== racine && !siens.has(n) && !REGLAGE.test(n) && ![e.ecriture, ...(e.aussi ?? [])].includes(n) && cheminPrive(spec, e, n));
    return racine && montre.length && montre.every((k) => F[k].col === racine || cheminPrive(spec, e, F[k].col)) && lus.every((n) => n === racine || siens.has(n) || REGLAGE.test(n) || fiches.includes(n)) ? `// Espace privé composé par Bingoo : ce que le client peut voir et ce qu'il peut répondre (metier-familles.mjs), sans IA\nfunction Ecran({ jeton }) { return html\`<\${EspacePrive} jeton=\${jeton} fiche="${racine}" familles=\${${JSON.stringify(montre)}} titre="${String(e.titre ?? "").replace(/["`$<>\\{}]/g, "").slice(0, 60)}"${fiches.length ? ` fiches=\${${JSON.stringify(fiches)}}` : ""}${e.ecriture ? ` cree="${[e.ecriture, ...(e.aussi ?? [])].join(" ")}"` : ""}/>\`; }` : null; }
  const gere = role.gere ?? [], suit = role.suit ?? [], tous = [...gere, ...suit], nom = plat(e.titre), prives = (spec.ecrans ?? []).filter((x) => !x.public), titre = propre(e.titre, 60), dit = ` titre="${titre}"`, col = (n) => (spec.collections ?? []).find((c) => c.nom === n), label = (n) => propre(col(n)?.label ?? n, 40);
  if (prives[0]?.id === e.id && !tous.length) { const plan = planAccueil(spec); return plan && codeAccueil(plan); }
  const blocs = [], reste = new Set(tous), prendre = (code, ...cols) => { for (const n of cols) reste.delete(n); blocs.push([cols.find((n) => tous.includes(n)) ?? cols[0], code]); };
  if (p && (tous.some((n) => [p.col, p.demandes?.col].includes(n)) || (!tous.length && nom.includes(rac(plat(p.label)))))) prendre(`Reservations} vue="${/planning|calendrier|occupation|agenda|disponib/.test(nom) ? "planning" : "suivi"}"${dit} cree="${p.col}"${p.demandes ? ` traite="${p.demandes.col}"` : ""}`, p.col, p.demandes?.col);
  for (const [k, f] of Object.entries(m.familles ?? {})) { const siens = [f.col, f.mouvements?.col, f.inscriptions?.col, f.progression?.col, f.cours?.col, f.taches?.col, f.validation?.col, f.postes?.col, f.reponse?.col].filter(Boolean); if (!siens.slice(0, k === "lecons" || k === "travaux" ? 5 : 3).some((n) => tous.includes(n))) continue; prendre(`${COMPOSANT[k]}${k === "devis" ? '} type="devis"' : "}"}${dit} cree="${siens.join(" ")}"`, ...siens); }
  // Fiches rattachées à d'autres données (un client, un chien, un article) : liste, validités et historique
  const designee = (n) => (spec.collections ?? []).some((c) => c.nom !== n && (c.champs ?? []).some((f) => f.type === "texte" && rac(f.nom.replace(/_(id|nom)$/, "")) === rac(n)));
  const fiches = [...reste].filter((n) => gere.includes(n) && col(n) && !REGLAGE.test(n) && (designee(n) || champ(col(n), /^(email|telephone)$/)));
  if (fiches.length) { const par = [p?.sujet?.col, p?.contact?.col], [a, b] = [...fiches].sort((x, y) => (par.indexOf(x) + 1 || 9) - (par.indexOf(y) + 1 || 9)); prendre(`Dossiers} col="${a}"${b ? ` lie="${b}"` : ""}${dit}`, a, b); }
  for (const n of [...reste]) if (REGLAGE.test(n) && col(n) && gere.includes(n)) prendre(`Reglages} col="${n}"${tous.length === 1 ? dit : ` titre="${label(n)}"`} cree="${n}"`, n);
  // Une donnée secondaire a sa gestion complète en onglet ; au-delà d'une, l'écran mérite d'être pensé
  if (blocs.length && [...reste].length <= 1) for (const n of [...reste]) prendre(`Gestion} col="${n}"${suit.includes(n) ? " recu=${true}" : ""}`, n);
  // Les onglets suivent l'ordre de la conception (« Clients et projets » s'ouvre sur les clients)
  const premier = (n) => !REGLAGE.test(n) && (plat(label(n)) === nom || plat(n) === nom) ? -1 : 0; // l'écran « Réparations » s'ouvre sur les réparations
  blocs.sort((a, b) => premier(a[0]) - premier(b[0]) || ((x) => x < 0 ? 99 : x)(tous.indexOf(a[0])) - ((x) => x < 0 ? 99 : x)(tous.indexOf(b[0])));
  if (!blocs.length || reste.size || blocs.length > 4) return null;
  const tete = "// Écran composé par Bingoo : règles et données du métier (metier.mjs), sans IA\n", rendre = (c) => "<${" + c + "/>";
  blocs.forEach((b, i) => { if (blocs.length > 1) b[1] = b[1].replace(` titre="${titre}"`, ` titre="${label(b[0])}"`); }); // un onglet porte le nom de sa donnée
  if (blocs.length === 1) return tete + "function Ecran() { return html`" + rendre(blocs[0][1]) + "`; }";
  return tete + "function Ecran() {\n  const [vue, setVue] = useState(" + JSON.stringify(blocs[0][0]) + ");\n  return html`<div><div class=\"u-vues mb-5\"><${Onglets} valeur=${vue} onChange=${setVue} options=${" + JSON.stringify(blocs.map(([n]) => [n, label(n)])) + "}/></div>" + blocs.map(([n, c]) => "${vue === " + JSON.stringify(n) + " && html`" + rendre(c) + "`}").join("") + "</div>`;\n}";
}
