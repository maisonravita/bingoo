// L'accueil d'un logiciel, déduit de la FORME de ses données (23 déc. 2026). Avant : quatre chiffres et deux graphiques pour tout le monde.
// Un planning s'ouvre sur la journée, un parc locatif sur la grille des loyers, un stock sur ce qui manque. Aucune IA, aucun coût.
const plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), rac = (t) => plat(t).replace(/(aux|x|s)$/, "");
const champ = (c, r, types) => (c.champs ?? []).find((f) => r.test(f.nom) && (!types || types.includes(f.type)))?.nom;
const NOM = /^(nom|titre|sujet|libelle|intitule|client_nom|type)$/, TEXTE = ["texte"], NB = ["nombre", "montant"], DATE = ["date"];
const statutDe = (c) => (c.champs ?? []).find((f) => f.type === "choix" && /^(statut|etape|etat|avancement|phase)/.test(f.nom) && f.valeurs?.length > 1);
/** Enfants d'une donnée : ce qui la désigne par « x_id », ou par le nom d'une personne (« client_nom »). */
const enfants = (cols, p) => cols.filter((c) => c !== p).map((c) => ({ c, lien: champ(c, new RegExp("^" + rac(p.nom) + "s?_id$")), nom: champ(c, new RegExp("^" + rac(p.nom) + "s?_nom$")) })).filter((x) => x.lien || x.nom);

const FORMES = [
  // Une place occupée d'une date à une autre : la journée se lit en arrivées, départs et places libres
  (cols, demo, metier) => metier?.periode ? { forme: "periode", col: metier.periode.col, date: metier.periode.debut } : null,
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
  return { ...plan, nom: champ(c, NOM) ?? champ(c, /_nom$|_titre$/) ?? c.champs[0].nom, label: c.label ?? null, ecran: ecranDe(plan.col) ?? (plan.enfant && ecranDe(plan.enfant)) ?? prives[1]?.id ?? null, ...(courbes[0] ? { courbe: { col: courbes[0].col, date: courbes[0].date, valeur: courbes[0].valeur ?? null } } : {}), disposition: spec.compo?.accueil ?? "marge" };
}
export const codeAccueil = (plan) => `// Accueil composé par Bingoo d'après la forme des données (accueil-metier.mjs)\nconst PLAN = ${JSON.stringify(plan)};\nfunction Ecran({ user }) { return html\`<\${Accueil} plan=\${PLAN} user=\${user}/>\`; }`;

/** Écrans que le kit sait faire mieux que l'IA parce que le métier est reconnu : planning, suivi, fiches liées. Écrits sans IA, null sinon. */
export function composerEcran(spec, e, role = {}) {
  const p = spec?.metier?.periode; if (e?.public || !p) return null;
  const gere = role.gere ?? [], suit = role.suit ?? [], tous = [...gere, ...suit], nom = plat(e.titre), prives = (spec.ecrans ?? []).filter((x) => !x.public), titre = String(e.titre ?? "").replace(/["`$<>\\]/g, "");
  if (prives[0]?.id === e.id && !tous.length) return codeAccueil(planAccueil(spec));
  const bloc = (vue) => `// Écran composé par Bingoo : règles et données du métier (metier.mjs), sans IA\nfunction Ecran() { return html\`<\${Reservations} vue="${vue}" titre="${titre}" cree="${p.col}"${p.demandes ? ` traite="${p.demandes.col}"` : ""}/>\`; }`, siens = [p.col, p.demandes?.col];
  if (tous.every((n) => siens.includes(n)) && (tous.length || nom.includes(rac(plat(p.label))))) return bloc(/planning|calendrier|occupation|agenda|disponib/.test(nom) ? "planning" : "suivi");
  // Fiches rattachées à la période (le chien et son propriétaire, le véhicule et son client) : liste, validités, historique
  const lies = [p.sujet?.col, p.contact?.col].filter(Boolean);
  if (gere.length && gere.length < 3 && !suit.length && gere.every((n) => lies.includes(n))) { const [a, b] = [...gere].sort((x, y) => lies.indexOf(x) - lies.indexOf(y)); return `// Écran composé par Bingoo : fiches liées, validités et historique, sans IA\nfunction Ecran() { return html\`<\${Dossiers} col="${a}"${b ? ` lie="${b}"` : ""} titre="${titre}"/>\`; }`; }
  return null;
}
