// Modèles faits main, troisième série (30 nov. 2026, liste de Jean) : estimateur de prix, annuaire, stock, adhérents…
// Même principe que modeles.ts et modeles-plus.ts : écrans écrits et testés à l'avance (dossier modeles/<modele>/),
// l'IA (modèle rapide) n'adapte que le vocabulaire et les exemples. Style d'après les intérieurs d'applis envoyés par Jean.
// deno-lint-ignore-file no-explicit-any
import { MODELES_CODE } from "./modeles-code.ts";

const NOMS = ["Claire Martin", "Thomas Bernard", "Sophie Dubois", "Lucas Moreau", "Camille Laurent", "Julien Simon", "Emma Michel", "Hugo Lefebvre", "Léa Garcia", "Nathan Roux", "Chloé David", "Louis Bertrand", "Manon Fournier", "Arthur Girard", "Inès Bonnet", "Paul Dupont", "Jade Lambert", "Raphaël Fontaine", "Zoé Rousseau", "Gabriel Vincent"];
const court = (x: unknown, n: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const liste = (x: unknown) => (Array.isArray(x) ? x : []);
const mel = (n: string) => n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]+/g, ".") + "@exemple.fr";
const jour = (d: number) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
const instant = (d: number, h = 10) => jour(d) + "T" + String(h).padStart(2, "0") + ":" + String((((d * 17 + h * 7) % 60) + 60) % 60).padStart(2, "0") + ":00Z";
const hasardDe = (g: number) => () => { g = (g * 9301 + 49297) % 233280; return g / 233280; };
const nombre = (x: unknown, d: number) => { const n = Number(x); return isFinite(n) ? n : d; };
const avecCode = (modele: string, V: any, ecrans: any[]) => { const code = MODELES_CODE[modele] ?? {}, tete = `const V = ${JSON.stringify(V)};\n`; return ecrans.map((e) => code[e.id] ? ({ ...e, code: tete + code[e.id], ok: true, modele }) : e); };

// ---------------------------------------------------------------- Estimateur de prix (grille de tarifs, simulateur public, demandes)
export const PERSO_ESTIMATION = (p: any) => `Un estimateur de prix en ligne (le client choisit et voit son prix tout de suite) va être livré pour ce métier : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { presta: le nom d'une offre au singulier dans ce métier (« Prestation », « Formule », « Soin », « Service »…), prestas: au pluriel, client: au singulier (« Client », « Cliente »…), clients: au pluriel }
- tarifs : 6 offres réalistes de ce métier en France, réparties en 2 ou 3 catégories : { nom (40 caractères max), categorie (2 mots), prix (euros TTC, nombre), unite (« forfait », « m² », « heure », « jour », « personne », « unité » ou « km » : la façon dont ce métier calcule vraiment ce prix), description (une phrase) }
- options : 4 options qui changent le prix : { nom (30 caractères max), type (« fixe » pour un montant en euros, « pourcent » pour un pourcentage du prix), valeur (nombre ; négatif pour une remise), description (une phrase) }
Tout en français, sans nom de marque réelle. Majuscule au début de chaque mot de vocab.`;

export function specEstimation(perso: any) {
  const v = perso?.vocab ?? {};
  const V: any = { presta: court(v.presta, 24) || "Prestation", prestas: court(v.prestas, 24) || "Prestations", client: court(v.client, 24) || "Client", clients: court(v.clients, 24) || "Clients", demandes: "Demandes" };
  const ecrans = avecCode("estimation", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les demandes reçues, ce qui est en cours, ce qui est gagné, et qui rappeler." },
    { id: "simulateur", titre: "Estimer", icone: "tag", but: "Le calcul du prix en direct, pour répondre à un client au téléphone." },
    { id: "demandes", titre: "Demandes", icone: "message", but: "Chaque estimation faite par un client, avec le prix calculé, à suivre jusqu'à la vente." },
    { id: "tarifs", titre: "Mes tarifs", icone: "reglages", but: "Les prix de base et les options que le simulateur utilise." },
    { id: "pub_estimer", titre: "Simulateur", icone: "carte", but: "La page publique où le client choisit, voit son prix tout de suite et l'envoie.", public: true, lecture: ["tarifs", "options"], ecriture: "demandes" },
  ]);
  const collections = [
    { nom: "tarifs", label: V.prestas, champs: [{ nom: "nom", type: "texte" }, { nom: "categorie", type: "texte" }, { nom: "prix", type: "nombre" }, { nom: "unite", type: "texte" }, { nom: "description", type: "texte" }, { nom: "actif", type: "booleen" }] },
    { nom: "options", label: "Options", champs: [{ nom: "nom", type: "texte" }, { nom: "type", type: "choix", valeurs: ["fixe", "pourcent"] }, { nom: "valeur", type: "nombre" }, { nom: "description", type: "texte" }, { nom: "actif", type: "booleen" }] },
    { nom: "demandes", label: "Demandes", champs: [{ nom: "client_nom", type: "texte" }, { nom: "client_email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "tarif_id", type: "texte" }, { nom: "tarif_nom", type: "texte" }, { nom: "quantite", type: "nombre" }, { nom: "options", type: "json" }, { nom: "total", type: "nombre" }, { nom: "statut", type: "choix", valeurs: ["nouvelle", "contactee", "gagnee", "perdue"] }, { nom: "source", type: "texte" }, { nom: "message", type: "texte" }, { nom: "date", type: "date" }] },
  ];
  const UNITES = ["forfait", "m²", "heure", "jour", "personne", "unité", "km"];
  const T0 = liste(perso?.tarifs).length >= 3 ? liste(perso.tarifs) : [
    { nom: "Forfait découverte", categorie: "Formules", prix: 49, unite: "forfait", description: "L'essentiel pour commencer, sans surprise." },
    { nom: "Forfait complet", categorie: "Formules", prix: 129, unite: "forfait", description: "Tout compris, avec le suivi." },
    { nom: "Forfait premium", categorie: "Formules", prix: 249, unite: "forfait", description: "Le plus complet, avec priorité." },
    { nom: "Intervention à l'heure", categorie: "Sur mesure", prix: 45, unite: "heure", description: "Facturée au temps passé." },
    { nom: "Journée complète", categorie: "Sur mesure", prix: 320, unite: "jour", description: "Une journée entière consacrée à votre projet." },
    { nom: "Au mètre carré", categorie: "Sur mesure", prix: 18, unite: "m²", description: "Prix selon la surface." },
  ];
  const tarifs = T0.slice(0, 9).map((t: any, i: number) => ({ ref: "t" + (i + 1), nom: court(t?.nom, 60) || "Offre " + (i + 1), categorie: court(t?.categorie, 30), prix: Math.max(1, Math.round(nombre(t?.prix, 50))), unite: UNITES.includes(t?.unite) ? t.unite : "forfait", description: court(t?.description, 200), actif: true }));
  const O0 = liste(perso?.options).length ? liste(perso.options) : [
    { nom: "Urgence (sous 48 h)", type: "pourcent", valeur: 20, description: "Passage en priorité." },
    { nom: "Déplacement", type: "fixe", valeur: 30, description: "Intervention chez vous." },
    { nom: "Produits fournis", type: "fixe", valeur: 25, description: "Nous apportons tout le nécessaire." },
    { nom: "Remise fidélité", type: "pourcent", valeur: -10, description: "Pour nos clients réguliers." },
  ];
  const options = O0.slice(0, 6).map((o: any, i: number) => ({ ref: "o" + (i + 1), nom: court(o?.nom, 40) || "Option " + (i + 1), type: o?.type === "pourcent" ? "pourcent" : "fixe", valeur: Math.round(nombre(o?.valeur, 10)), description: court(o?.description, 160), actif: true }));
  const h = hasardDe(53);
  const qte = (t: any) => t.unite === "m²" ? 20 + Math.round(h() * 60) : t.unite === "heure" ? 1 + Math.round(h() * 5) : t.unite === "jour" ? 1 + Math.round(h() * 3) : t.unite === "km" ? 10 + Math.round(h() * 40) : t.unite === "personne" || t.unite === "unité" ? 1 + Math.round(h() * 8) : 1;
  const demandes: any[] = [];
  for (let i = 0; i < 34; i++) {
    const t = tarifs[Math.floor(Math.pow(h(), 1.4) * tarifs.length)], q = qte(t), opts = options.filter(() => h() < 0.3);
    const base = t.prix * q + opts.filter((o) => o.type === "fixe").reduce((a, o) => a + o.valeur, 0), total = Math.round(base * (1 + opts.filter((o) => o.type === "pourcent").reduce((a, o) => a + o.valeur, 0) / 100));
    const age = Math.round(Math.pow(h(), 0.9) * 56), nom = NOMS[(i * 7) % NOMS.length];
    const statut = age <= 7 ? (h() < 0.7 ? "nouvelle" : "contactee") : age <= 12 ? (h() < 0.5 ? "contactee" : h() < 0.7 ? "gagnee" : "nouvelle") : (h() < 0.55 ? "gagnee" : h() < 0.8 ? "perdue" : "contactee");
    demandes.push({ client_nom: nom, client_email: mel(nom), telephone: "06 " + String(10 + i).padStart(2, "0") + " 42 18 " + String(30 + i).slice(-2), tarif_id: t.ref, tarif_nom: t.nom, quantite: q, options: opts.map((o) => o.nom), total, statut, source: h() < 0.8 ? "Page publique" : "Simulateur", message: "", date: jour(-age), cree_le: instant(-age, 9 + (i % 9)) });
  }
  // Les quatre demandes les plus récentes restent à rappeler : le tableau de bord montre tout de suite qui appeler
  demandes.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).forEach((d) => { d.statut = "nouvelle"; });
  return { vocab: V, ecrans, collections, demo: { tarifs, options, demandes }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

export const FAIT_TROIS: Record<string, string> = {
  estimation: "Cette version fait exactement ceci, et rien d'autre : une grille de tarifs (prix de base au forfait, au m², à l'heure, à la journée, par personne, à l'unité ou au km, rangés par catégorie, visibles ou masqués) et des options qui changent le prix (montant fixe ou pourcentage, remises comprises) ; une page publique où le client choisit son offre, sa quantité et ses options, voit le prix se calculer en direct et l'envoie avec ses coordonnées (il reçoit son estimation par e-mail) ; les demandes reçues avec le prix calculé, suivies par statut (nouvelle, contactée, gagnée, perdue) et l'envoi de l'estimation par e-mail ; un simulateur interne pour estimer au téléphone ; un tableau de bord (demandes du mois, montant en cours, gagné, offres les plus demandées, qui rappeler). Pas de paiement en ligne, pas de devis PDF numéroté ni de facture, pas de prise de rendez-vous.",
};
