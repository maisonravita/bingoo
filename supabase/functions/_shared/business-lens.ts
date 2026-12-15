// Business Lens (14 déc. 2026, vision de Jean) : depuis l'extension Chrome, Mingoo analyse n'importe quel business visité
// (entreprise, SaaS, boutique, fournisseur, publicité) et peut le transformer en projet concret dans Bingoo!.
// Ce qui se lit sans IA vient de la page elle-même (prix affichés, actions, contacts, offres) et de la base Bingoo!
// (revenus vérifiés si l'entreprise y est). L'analyse (modèle économique, forces, faiblesses, budget…) est faite par Mingoo ;
// sans Mingoo disponible ou en offre gratuite, la fiche le dit au lieu d'inventer.

export type PageLue = { url: string; titre: string; description: string; texte: string; prix: string[]; liens: { texte: string; href: string }[]; techno: string[]; pageTarifs: string | null; pub: boolean };
export type Analyse = {
  modele_economique: string; produits: { nom: string; prix: string | null }[]; cible: string; forces: string[]; faiblesses: string[];
  avantages: string[]; opportunites: string[]; budget: { min_eur: number | null; max_eur: number | null; detail: string }; faire_mieux: string[];
};
export const SECTIONS: [keyof Analyse, string][] = [
  ["modele_economique", "Modèle économique"], ["produits", "Produits, services et tarifs"], ["cible", "Clientèle cible"],
  ["forces", "Forces"], ["faiblesses", "Faiblesses"], ["avantages", "Avantages concurrentiels"], ["opportunites", "Opportunités inexploitées"],
  ["budget", "Budget pour lancer une activité similaire"], ["faire_mieux", "Comment faire mieux"],
];

const court = (v: unknown, n = 400) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const liste = (v: unknown, n = 5) => (Array.isArray(v) ? v : []).map((x) => court(x, 220)).filter(Boolean).slice(0, n);

/** Nettoie ce que l'extension envoie (la page vient du navigateur du membre : on ne lui fait pas confiance). */
export function lirePage(b: Record<string, unknown>): PageLue {
  let url: URL;
  try { url = new URL(String(b.url ?? "")); } catch { throw new RangeError("Adresse de page invalide."); }
  if (!/^https?:$/.test(url.protocol)) throw new RangeError("Seules les pages web publiques s'analysent.");
  const pub = b.mode === "pub";
  const tarifs = court(b.tarifs, 5000);
  let pageTarifs: string | null = null;
  try { const t = new URL(String(b.page_tarifs ?? "")); if (t.origin === url.origin && tarifs) pageTarifs = t.origin + t.pathname; } catch { /* pas de page des tarifs */ }
  const texte = (court(b.texte, 12000) + (pageTarifs ? ` [Page des tarifs ${pageTarifs}] ${tarifs}` : "")).trim();
  if (texte.length < (pub ? 30 : 80)) throw new RangeError(pub ? "Sélectionne le texte de la publicité, puis clic droit → Analyser cette pub." : "Cette page n'a presque pas de texte : ouvre la page d'accueil ou la page des tarifs.");
  return {
    url: url.origin + url.pathname, titre: court(b.titre, 200), description: court(b.description, 400), texte,
    prix: liste(b.prix, 20).map((x) => x.slice(0, 80)),
    liens: (Array.isArray(b.liens) ? b.liens : []).slice(0, 60).map((l: any) => ({ texte: court(l?.texte, 80), href: court(l?.href, 300) })).filter((l) => l.texte),
    techno: liste(b.techno, 25).map((x) => x.slice(0, 40)), pageTarifs, pub,
  };
}

/** Ce qui se lit dans la page, sans IA ni supposition. */
export function constatsSansIA(p: PageLue) {
  const t = p.texte.toLowerCase();
  const prixTexte = [...new Set([...p.prix, ...(p.texte.match(/(?:€|\$|£)\s?\d[\d\s.,]*(?:\s?\/\s?(?:mois|an|month|year|mo|yr))?|\d[\d\s.,]*\s?(?:€|\$|£|eur|usd)(?:\s?(?:ht|ttc))?(?:\s?\/\s?(?:mois|an|month|year|mo|yr))?/gi) ?? [])
    .map((x) => x.replace(/\s+/g, " ").trim())])].filter((x) => /\d/.test(x)).slice(0, 12);
  const abonnement = /\/\s?(mois|an|month|year|mo|yr)\b|par mois|per month|abonnement|subscription/.test(t);
  const essai = /essai gratuit|free trial|try (it )?free|gratuit pendant|\d+ jours gratuits|start for free|commencer gratuitement/.test(t);
  const gratuit = /\bgratuit\b|\bfree\b|freemium/.test(t);
  const modele = abonnement ? "Abonnement" + (essai ? ", avec essai gratuit" : gratuit ? ", avec une offre gratuite" : "")
    : /panier|ajouter au panier|add to cart|livraison|shipping/.test(t) ? "Vente en ligne (boutique)"
    : /devis|quote|sur mesure|rendez-vous|appointment/.test(t) ? "Service sur devis ou rendez-vous"
    : /commission|marketplace|vendeurs|sellers/.test(t) ? "Plateforme qui met en relation (commission probable)" : null;
  const actions = [...new Set(p.liens.map((l) => l.texte).filter((x) => /essai|try|start|commencer|s'inscrire|sign up|réserver|book|acheter|buy|commander|order|devis|quote|contact|demo|démo/i.test(x)))].slice(0, 6);
  const canaux = [
    /linkedin\.com/.test(JSON.stringify(p.liens)) && "LinkedIn", /instagram\.com/.test(JSON.stringify(p.liens)) && "Instagram",
    /tiktok\.com/.test(JSON.stringify(p.liens)) && "TikTok", /youtube\.com/.test(JSON.stringify(p.liens)) && "YouTube",
    /(facebook|fb)\.com/.test(JSON.stringify(p.liens)) && "Facebook", /\/blog\b|\/articles?\b/.test(JSON.stringify(p.liens)) && "Blog (référencement)",
    /affili|parrain|referral/.test(t) && "Affiliation ou parrainage",
  ].filter(Boolean) as string[];
  return { prix: prixTexte, modele, actions, canaux, essai, abonnement, techno: p.techno, page_tarifs: p.pageTarifs };
}

/** Une seule analyse vraie : la réponse de Mingoo est remise en forme, champ par champ, sans rien ajouter. */
export function nettoyerAnalyse(x: any): Analyse | null {
  if (!x || typeof x !== "object") return null;
  const n = (v: unknown) => { const k = Number(v); return Number.isFinite(k) && k >= 0 && k < 1e9 ? Math.round(k) : null; };
  const a: Analyse = {
    modele_economique: court(x.modele_economique, 500),
    produits: (Array.isArray(x.produits) ? x.produits : []).slice(0, 8).map((p: any) => ({ nom: court(p?.nom, 120), prix: p?.prix ? court(p.prix, 60) : null })).filter((p: any) => p.nom),
    cible: court(x.cible, 400), forces: liste(x.forces), faiblesses: liste(x.faiblesses), avantages: liste(x.avantages), opportunites: liste(x.opportunites),
    budget: { min_eur: n(x.budget?.min_eur), max_eur: n(x.budget?.max_eur), detail: court(x.budget?.detail, 500) },
    faire_mieux: liste(x.faire_mieux),
  };
  if (a.budget.min_eur != null && a.budget.max_eur != null && a.budget.min_eur > a.budget.max_eur) [a.budget.min_eur, a.budget.max_eur] = [a.budget.max_eur, a.budget.min_eur];
  return a.modele_economique || a.forces.length ? a : null;
}

export const promptLens = (p: PageLue, c: ReturnType<typeof constatsSansIA>, verifie: { revenu_30j?: number | null; croissance_30j?: string | null } | null) =>
  `${p.pub ? "Analyse cette PUBLICITÉ (texte ci-dessous, vue sur la page indiquée) et le business qui la diffuse : ce qu'il vend, à qui, avec quel argument, ce qui marche dans la pub et comment faire une meilleure pub.\n" : ""}Analyse ce business à partir de sa page web, pour un entrepreneur qui veut lancer une activité similaire et faire mieux. Français, tutoiement, phrases courtes et concrètes. N'invente aucun chiffre : si une information n'est pas dans la page, dis « non affiché » ou estime-la en le disant (« estimation »).
Page : ${p.url}
Titre : ${p.titre}
Description : ${p.description}
Prix relevés dans la page : ${c.prix.join(" · ") || "aucun"}
Boutons d'action : ${c.actions.join(" · ") || "aucun"}
Canaux visibles : ${c.canaux.join(", ") || "aucun"}
Outils repérés dans la page : ${p.techno.join(", ") || "aucun"}
${verifie?.revenu_30j ? `Revenu vérifié (30 derniers jours, outil de paiement) : ${verifie.revenu_30j} $, croissance ${verifie.croissance_30j ?? "inconnue"}.` : "Revenu : non vérifié."}
Texte de la page :
${p.texte.slice(0, 9000)}

Réponds en JSON seul :
{"modele_economique":"comment il gagne de l'argent","produits":[{"nom":"…","prix":"… ou null"}],"cible":"à qui il vend","forces":["…"],"faiblesses":["…"],"avantages":["ce qui le protège de la concurrence"],"opportunites":["ce qu'il n'exploite pas"],"budget":{"min_eur":0,"max_eur":0,"detail":"ce que couvre ce budget pour lancer une version plus simple, en France"},"faire_mieux":["comment faire mieux que lui, concrètement"]}`;

/** Le texte qui part vers Bingoo! quand le membre transforme l'analyse en projet. */
export function briefProjet(p: PageLue, a: Analyse | null, nom: string) {
  return [
    `Lancer une activité inspirée de ${nom} (${new URL(p.url).hostname}), avec mon propre nom et ma propre identité.`,
    a?.modele_economique && `Modèle : ${a.modele_economique}`,
    a?.cible && `Clients visés : ${a.cible}`,
    a?.faire_mieux?.length ? `Faire mieux : ${a.faire_mieux.slice(0, 3).join(" ; ")}` : "",
    a?.budget?.max_eur ? `Budget : ${a.budget.min_eur ?? 0} à ${a.budget.max_eur} €` : "",
  ].filter(Boolean).join("\n").slice(0, 1000);
}
