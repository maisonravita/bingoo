// Les offres de Bingoo! (12 déc. 2026, prompt master de Jean) : une seule source pour tout le site.
// Mêmes prix et volumes que le serveur (PLANS, LIMITES et PERIODES_PAR_PLAN dans supabase/functions/_shared/core.ts).
// Prix TTC, au mois, sans engagement. Volumes provisoires, à valider sur les coûts réels.
export const OFFRES = [
  { key: "essai", nom: "Free", prix: "0 €", sous: "Gratuit, sans carte bancaire", points: ["Quelques échanges avec Mingoo chaque mois", "1 site à partir d'un modèle, à ton nom", "Tu le modifies toi-même dans le Studio", "Avec le badge « Built by Bingoo! »"] },
  { key: "student", nom: "Student Entrepreneur", court: "Student", prix: "9,99 €", sous: "par mois", note: "Avec l'e-mail de ton école ou de ta fac", points: ["1 site, app web ou SaaS en ligne", "30 modifications et 5 vidéos par mois", "Mingoo : stratégie, études de marché, finances", "N'attends pas ton diplôme pour entreprendre"] },
  { key: "entrepreneur", nom: "Entrepreneur", prix: "19,99 €", sous: "par mois", vedette: true, points: ["Jusqu'à 3 sites, apps web ou SaaS en ligne", "Sur ton nom de domaine, sans le badge", "60 modifications et 10 vidéos par mois", "Mingoo : stratégie, marché, finances, prospection"] },
  { key: "biz", nom: "Business", prix: "39,99 €", sous: "par mois", points: ["Jusqu'à 5 projets en ligne", "3 membres dans l'équipe", "120 modifications et 25 vidéos par mois", "Plus de capacité de travail pour Mingoo"] },
  { key: "max", nom: "Max", prix: "99,99 €", sous: "par mois", points: ["Jusqu'à 15 projets en ligne", "10 membres dans l'équipe", "300 modifications et 60 vidéos par mois", "La plus grande capacité de travail"] },
];
export const OFFRES_PAYANTES = OFFRES.filter((o) => o.key !== "essai");
/** Formules payantes (anciennes comprises, gardées pour leurs abonnés) */
export const PAYANTES = ["explorer", "explorer_pro", "lancer_pro", "business", "solo", "pro", "site", "student", "entrepreneur", "biz", "max"];
/** Formules sans le badge « Built by Bingoo! », avec nom de domaine (même liste que MARQUE_BLANCHE côté serveur) */
export const SANS_BADGE = ["lancer_pro", "business", "fondateur", "entrepreneur", "biz", "max"];
/** Projets en ligne compris (même règle que LIMITES.projets côté serveur) */
export const PROJETS_COMPRIS = { explorer_pro: 1, site: 1, business: 3, lancer_pro: 3, fondateur: 10, student: 1, entrepreneur: 3, biz: 5, max: 15 };
export const NOMS_OFFRE = { essai: "Free", explorer_pro: "Essentiel", lancer_pro: "Pro", fondateur: "Fondateur", business: "Lancer à plusieurs", site: "Site", video: "Vidéo", explorer: "Trouver", student: "Student Entrepreneur", entrepreneur: "Entrepreneur", biz: "Business", max: "Max" };
/** Offre proposée par défaut quand un membre sans abonnement veut construire */
export const OFFRE_DEFAUT = "entrepreneur";
export const actif = (ws) => ["active", "trialing", "past_due"].includes(ws?.plan_status);
export const estPayant = (ws) => ws?.plan === "fondateur" || (PAYANTES.includes(ws?.plan) && actif(ws));
export const sansBadge = (ws) => SANS_BADGE.includes(ws?.plan) && actif(ws);
