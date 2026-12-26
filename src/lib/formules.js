// Les offres de Bingoo! (12 déc. 2026, prompt master de Jean) : une seule source pour tout le site.
// Mêmes prix et volumes que le serveur (PLANS, LIMITES et PERIODES_PAR_PLAN dans supabase/functions/_shared/core.ts).
// Prix TTC, au mois, sans engagement. Volumes provisoires, à valider sur les coûts réels.
export const OFFRES = [
  { key: "essai", nom: "Gratuit", prix: "0 €", sous: "sans carte bancaire", points: ["Trouve une opportunité adaptée à ton profil", "Découvre de vraies entreprises et leurs revenus", "Accède à la sélection gratuite d'Explorer"] },
  { key: "bingoo_premium", nom: "Bingoo Premium", prix: "29,99 €", sous: "/ mois", vedette: true, points: ["Construction automatique de ton SaaS ou avec ta propre IA", "Plan d'acquisition sur 30 jours", "3 vidéos UGC par mois, créées dès le lancement", "Jusqu'à 3 SaaS hébergés et 3 constructions par mois", "Explorer, Analytics et Bingoo Intelligence"] },
];
export const OFFRES_PAYANTES = OFFRES.filter((o) => o.key !== "essai");
/** Formules payantes (anciennes comprises, gardées pour leurs abonnés) */
export const PAYANTES = ["bingoo_premium", "bingoo_pro", "bingoo_build", "explorer", "explorer_pro", "lancer_pro", "business", "solo", "pro", "site", "student", "entrepreneur", "biz", "max"];
/** Formules sans le badge « Built by Bingoo! », avec nom de domaine (même liste que MARQUE_BLANCHE côté serveur) */
export const SANS_BADGE = ["lancer_pro", "business", "fondateur", "entrepreneur", "biz", "max"];
/** Projets en ligne compris (même règle que LIMITES.projets côté serveur) */
export const PROJETS_COMPRIS = { bingoo_premium: 3, bingoo_pro: 1, bingoo_build: 3, explorer_pro: 1, site: 1, business: 3, lancer_pro: 3, fondateur: 10, student: 1, entrepreneur: 3, biz: 5, max: 15 };
export const NOMS_OFFRE = { bingoo_premium: "Bingoo Premium", bingoo_pro: "Bingoo Pro", bingoo_build: "Bingoo Build", essai: "Gratuit", explorer_pro: "Essentiel", lancer_pro: "Pro", fondateur: "Fondateur", business: "Lancer à plusieurs", site: "Site", video: "Vidéo", explorer: "Trouver", student: "Student Entrepreneur", entrepreneur: "Entrepreneur", biz: "Business", max: "Max" };
/** Offre proposée par défaut quand un membre sans abonnement veut construire */
export const OFFRE_DEFAUT = "bingoo_premium";
export const actif = (ws) => ["active", "trialing", "past_due"].includes(ws?.plan_status);
export const estPayant = (ws) => ws?.plan === "fondateur" || (PAYANTES.includes(ws?.plan) && actif(ws));
export const sansBadge = (ws) => SANS_BADGE.includes(ws?.plan) && actif(ws);
