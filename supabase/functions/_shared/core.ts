// Accès base (service), contrôle d'accès par espace, appels à Claude.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { HttpError } from "./http.ts";
import { regimeV1, autoriseRouteV1 } from "./bingoo-v1-access.mjs";
// @ts-ignore module JS partagé (testé dans tests/plafond-ia.mjs)
import { enveloppeApps } from "./quota-ia.mjs";
import { compteBloque, decisionPlafond, dejaAlerte, MSG_PLAFOND_IA } from "./plafond-ia.mjs";
import { aiCtx, setAi } from "./ai-ctx.ts";
// @ts-ignore module JS partagé
import { ouvrirCaisse, PLAFOND_PROJET } from "./caisse-projet.mjs";
export { setAi } from "./ai-ctx.ts";

export const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

export const env = (name: string, fallback = "") => Deno.env.get(name) || Deno.env.get(`${name}_KAIRO`) || fallback;

export type Workspace = {
  id: string; name: string; website: string; bingoo_generation?: "legacy" | "v1";
  profile: Profile; targets: Target[]; zone: string[];
  sender_name: string; sender_email: string; signature: string; postal_address: string;
  domain: string; domain_id: string; domain_status: string; domain_records: unknown[];
  daily_limit: number; onboarded: boolean;
  booking_slug: string; availability: Record<string, [string, string][]>; meeting_minutes: number; meeting_location: string;
  catalog: { label: string; unit: string; price: number }[]; vat_rate: number; autonomy: "valider" | "auto";
  reply_domain: string; reply_domain_id: string; reply_status: string; reply_records: unknown[]; legal_name: string; siret: string; app_url: string;
  warmup_started: string | null; plan: string; plan_status: string; trial_ends: string | null;
  stripe_customer: string; stripe_subscription: string; period_end: string | null;
  integrations: { mailbox?: { ok: boolean; email: string; provider: string; at: string }; hubspot?: { ok: boolean; at: string; portal?: string }; pipedrive?: { ok: boolean; at: string; company?: string } };
  calendar_token: string;
  intelligence?: any; intelligence_at?: string | null; knowledge?: string;
};

/** Fiche « Ce que Bingoo! peut répondre » sans les lignes encore à compléter. */
export function knowledgeOf(ws: { knowledge?: string }) {
  return (ws.knowledge ?? "").split("\n").filter((l) => !/\[à compléter/i.test(l)).join("\n").trim().slice(0, 4000);
}

// ---------------------------------------------------------------- Abonnements
// ai : budget IA mensuel en euros (coût réel pour Bingoo!), plafond du coût IA par client.
// Grille du 10 nov. 2026 (le TrendTrack des SaaS) : Starter 19,99 €, Pro 39,99 € (29 € à vie pour les 50 premiers, voir FOUNDER),
// Business 69,99 €, Entreprise sur devis ; annuel : −20 %. Ces trois formules sont la veille du marché, sans prospection.
// Solo, Pro (ancien) et Équipe ne sont plus vendues : les abonnés existants les gardent, avec la prospection.
// Plafonds IA réglés pour garder au moins ~50 % de marge brute même quand le client consomme tout son quota.
// Grille par quota (business plan du 6 nov. 2026) : quota = prospects contactés par mois (premier e-mail parti, contact trouvé et vérifié).
// Relances, Radar et Espion restent compris dans la limite IA. credits = recherches vérifiées d'e-mails (comptées seulement si trouvé).
export const PLANS: Record<string, { label: string; price: number; factor: number; seats: number; credits: number; ai: number; quota: number }> = {
  // Gratuit : presque aucune IA (2 centimes par mois au plus) ; tout ce qui ne demande pas d'IA reste ouvert
  essai: { label: "Aperçu gratuit", price: 0, factor: 0.5, seats: 1, credits: 0, ai: 0.04, quota: 0 }, // 29 nov. 2026 : 0,04 € = l'aperçu + la page des 3 modèles réécrite pour le client
  // Veille du marché SaaS, sans prospection (pas d'envoi, pas de tâches de prospection de nuit)
  explorer: { label: "Trouver", price: 9.99, factor: 0.5, seats: 1, credits: 0, ai: 1, quota: 0 },
  // 30 nov. 2026 (Jean) : Gratuit + Essentiel 14,99 € + Pro 39,99 €
  explorer_pro: { label: "Essentiel", price: 14.99, factor: 0.5, seats: 1, credits: 0, ai: 4, quota: 0 },
  business: { label: "Lancer à plusieurs", price: 69.99, factor: 1, seats: 3, credits: 0, ai: 12, quota: 0 },
  // 20 nov. 2026 : formule supérieure de Lancer, toujours un seul SaaS, pour ceux qui modifient beaucoup
  lancer_pro: { label: "Pro", price: 39.99, factor: 1, seats: 1, credits: 0, ai: 10, quota: 0 },
  // Vidéos motion design seulement (20 par mois), sans site ni SaaS
  video: { label: "Vidéo", price: 9.99, factor: 0.5, seats: 1, credits: 0, ai: 1, quota: 0 },
  // 20 nov. 2026 : un site web (vitrine d'un commerce, d'un artisan, d'un indépendant), sans les données ni les outils SaaS
  site: { label: "Site", price: 9.99, factor: 0.5, seats: 1, credits: 0, ai: 2, quota: 0 },
  // 20 déc. 2026 (Jean) : offres V1 — Pro (le membre construit avec son IA) et Build (Bingoo construit, Studio UGC compris)
  bingoo_pro: { label: "Bingoo Pro", price: 9.99, factor: 0.5, seats: 1, credits: 0, ai: 1, quota: 0 },
  bingoo_build: { label: "Bingoo Build", price: 34.99, factor: 1, seats: 1, credits: 0, ai: 10, quota: 0 },
  bingoo_premium: { label: "Bingoo Premium", price: 29.99, factor: 1, seats: 1, credits: 0, ai: 8.5, quota: 0 },
  // Anciennes formules (prospection), plus vendues
  solo: { label: "Solo", price: 39.99, factor: 1, seats: 1, credits: 140, ai: 6, quota: 100 },
  pro: { label: "Pro (prospection)", price: 69.99, factor: 2, seats: 2, credits: 420, ai: 14, quota: 300 },
  equipe: { label: "Équipe", price: 109, factor: 4, seats: 5, credits: 1000, ai: 24, quota: 700 },
  fondateur: { label: "Fondateur", price: 0, factor: 1, seats: 50, credits: 5000, ai: 15, quota: 5000 },
  // 12 déc. 2026 (prompt master, Jean) : Free / Student Entrepreneur / Entrepreneur / Business / Max, prix TTC.
  // ai = plafond IA du mois (≈ 30 % du prix net de frais : objectif de marge brute de 70 %). Réglable par espace (ai_budget_eur).
  student: { label: "Student Entrepreneur", price: 9.99, factor: 0.5, seats: 1, credits: 0, ai: 2.85, quota: 0 },
  entrepreneur: { label: "Entrepreneur", price: 19.99, factor: 1, seats: 1, credits: 0, ai: 5.8, quota: 0 },
  biz: { label: "Business", price: 39.99, factor: 1, seats: 3, credits: 0, ai: 11.6, quota: 0 },
  max: { label: "Max", price: 99.99, factor: 2, seats: 10, credits: 0, ai: 29, quota: 0 },
};
/** Limites de chaque formule, par mois (le 1er du mois remet tout à zéro). Au-delà : les crédits.
 *  Pensées pour que l'IA d'un abonné coûte toujours moins que son abonnement, même au prix annuel (9,99 €/mois).
 *  ia = plafond de dépense IA du mois pour l'espace, en euros (constructions comprises). */
/** Ce que l'offre gratuite peut demander à l'IA : l'aperçu d'une idée et une vidéo par mois (limitée dans la route), rien d'autre. */
export const GRATUIT_IA = /^(explorer\/idee-apercu|video|support)$/;
/** Marque blanche (retirer le badge « Built by Bingoo! », brancher son nom de domaine) : l'offre du dessus seulement. */
export const MARQUE_BLANCHE = ["lancer_pro", "business", "fondateur", "entrepreneur", "biz", "max"];
export const marqueBlanche = (ws: { plan?: string | null; plan_status?: string | null } | null | undefined) => !!ws && MARQUE_BLANCHE.includes(ws.plan ?? "") && ["active", "trialing", "past_due"].includes(ws.plan_status ?? "");
/** 29 nov. 2026 : l'offre gratuite = un seul aperçu d'idée par compte, rien mis en ligne. */
export const APERCUS_GRATUITS = 1;
// videos : vidéos motion design comprises chaque mois (au-delà : COUT_CREDITS.video la vidéo)
export const LIMITES: Record<string, { construire: number; modifier: number; tiktok: number; pareil: number; scripts: number; ia: number; videos: number; projets: number }> = {
  explorer: { construire: 0, modifier: 0, tiktok: 0, pareil: 0, scripts: 0, ia: 1, videos: 0, projets: 0 },
  explorer_pro: { construire: 3, modifier: 30, tiktok: 4, pareil: 20, scripts: 4, ia: 4, videos: 5, projets: 1 },
  business: { construire: 10, modifier: 100, tiktok: 12, pareil: 60, scripts: 12, ia: 12, videos: 20, projets: 3 },
  lancer_pro: { construire: 3, modifier: 100, tiktok: 8, pareil: 40, scripts: 8, ia: 10, videos: 20, projets: 3 },
  site: { construire: 2, modifier: 30, tiktok: 0, pareil: 0, scripts: 0, ia: 2, videos: 5, projets: 1 },
  video: { construire: 0, modifier: 0, tiktok: 0, pareil: 0, scripts: 0, ia: 1, videos: 20, projets: 0 },
  fondateur: { construire: 10, modifier: 100, tiktok: 12, pareil: 60, scripts: 12, ia: 12, videos: 20, projets: 10 },
  // 12 déc. 2026 : les 5 offres du prompt master (volumes provisoires, à valider sur les coûts réels mesurés)
  student: { construire: 3, modifier: 30, tiktok: 4, pareil: 20, scripts: 4, ia: 2.85, videos: 5, projets: 1 },
  entrepreneur: { construire: 6, modifier: 60, tiktok: 8, pareil: 40, scripts: 8, ia: 5.8, videos: 10, projets: 3 },
  biz: { construire: 10, modifier: 120, tiktok: 12, pareil: 60, scripts: 12, ia: 11.6, videos: 25, projets: 5 },
  max: { construire: 30, modifier: 300, tiktok: 30, pareil: 150, scripts: 30, ia: 29, videos: 60, projets: 15 },
};
export const limitesDe = (plan?: string | null) => LIMITES[plan ?? ""] ?? LIMITES.explorer;
/** Ce qui compte pour chaque limite (le type d'activité enregistré) */
export const ACTIVITE_LIMITE = { construire: "construire", modifier: "modifier_app", tiktok: "tiktok", pareil: "tiktok_pareil", scripts: "scripts_video" } as const;
export type Limite = keyof typeof ACTIVITE_LIMITE;
const NOMS_LIMITE: Record<Limite, string> = { construire: "constructions", modifier: "modifications", tiktok: "recherches TikTok", pareil: "scripts « Faire pareil »", scripts: "lots de 10 scripts vidéo" };
export async function utiliseMois(wsId: string, k: Limite) {
  const { count } = await admin.from("activity").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).eq("kind", ACTIVITE_LIMITE[k]).gte("created_at", monthStart());
  return count ?? 0;
}
/** Vérifie la limite du mois ; 402 avec un message clair si elle est atteinte. */
export async function limiteMois(wsId: string, plan: string | null | undefined, k: Limite) {
  const max = limitesDe(plan)[k];
  const utilise = await utiliseMois(wsId, k);
  if (max <= 0) {
    const construction = k === "construire" || k === "modifier";
    const message = plan === "video"
      ? "Ta formule Vidéo comprend les vidéos. Pour construire ou faire modifier un site ou un SaaS par Bingoo!, choisis une offre dans Abonnement (Bingoo Premium, 29,99 € par mois)."
      : construction
        ? "Pour que Bingoo! construise ou modifie ton site ou SaaS, choisis une offre dans Abonnement (Bingoo Premium, 29,99 € par mois)."
        : "Cette fonction est comprise dans les offres payantes (Bingoo Premium, 29,99 € par mois).";
    throw new HttpError(402, message);
  }
  if (utilise >= max) throw new HttpError(402, `Tu as utilisé tes ${max} ${NOMS_LIMITE[k]} du mois. Ça repart le 1er du mois${k === "modifier" || k === "construire" ? ", ou continue avec tes crédits" : ""}.`);
  return { utilise, max };
}

/** Prix fondateur : les 50 premiers abonnés au mois paient 19 € par mois à vie. */
// 27 nov. 2026 : Essentiel passe à 9,99 € ; le prix fondateur (19 €) n'a plus de sens et n'est plus proposé (places 0)
export const FOUNDER = { plan: "explorer_pro", price: 19, places: 0 };
/** Formule en vente : « Lancer », un seul SaaS par abonnement, payé au mois, au trimestre ou à l'année (prix affichés par mois).
 *  Plus la durée est longue, plus elle comprend de choses. Les anciennes formules (Trouver, Lancer à plusieurs) restent pour leurs abonnés. */
export const PERIODES: Record<string, { label: string; mois: number; parMois: number; inclus: string[] }> = {
  mois: { label: "1 mois", mois: 1, parMois: 14.99, inclus: ["1 site ou SaaS en ligne, à ton nom", "Comptes clients et paiements sur ton Stripe", "1 000 crédits d'usage par mois : 30 modifications et 5 vidéos", "Ton plan pour tes 10 premiers clients", "L'assistant intégré de ton site ou SaaS"] },
  an: { label: "12 mois", mois: 12, parMois: 149.9 / 12, inclus: ["Tout ce qu'il y a dans 1 mois", "149,90 € HT facturés une fois par an : 2 mois offerts"] },
};
// 12 déc. 2026 (Jean, prompt master) : Free + 4 offres payantes. Essentiel, Pro, Site et Vidéo ne sont plus vendues, gardées pour leurs abonnés
export const VENTE = ["bingoo_premium"];
/** Anciennes formules en vente jusqu'au 12 déc. 2026 : leurs abonnés peuvent passer directement à une nouvelle offre */
export const VENTE_AVANT = ["explorer_pro", "lancer_pro", "bingoo_pro", "bingoo_build", "student", "entrepreneur", "biz", "max"];
/** Prix affichés TTC (le prix payé) pour les offres de 2026-12 ; les anciennes restent HT */
export const PRIX_TTC = ["bingoo_premium", "bingoo_pro", "bingoo_build", "student", "entrepreneur", "biz", "max"];
/** « Trouver » : seulement les chiffres (pas de construction), au mois, sans engagement. Les autres formules suivent PERIODES. */
export const PERIODES_PAR_PLAN: Record<string, typeof PERIODES> = {
  bingoo_pro: { mois: { label: "1 mois", mois: 1, parMois: 9.99, inclus: ["Explorer complet", "Connecteur pour ton IA", "1 SaaS hébergé"] } },
  bingoo_premium: { mois: { label: "1 mois", mois: 1, parMois: 29.99, inclus: ["Bingoo construit ton SaaS (ou ton IA)", "3 SaaS hébergés, 3 constructions par mois", "3 vidéos UGC par mois, créées dès le lancement"] } },
  bingoo_build: { mois: { label: "1 mois", mois: 1, parMois: 34.99, inclus: ["Bingoo construit ton SaaS", "3 SaaS hébergés", "Studio UGC : 4 vidéos par mois"] } },
  explorer: { mois: { label: "1 mois", mois: 1, parMois: 9.99, inclus: ["Tous les revenus vérifiés, la croissance et le trafic", "Le classement et les SaaS à vendre", "Valider une idée, les applis, les niches", "Le connecteur Claude / ChatGPT (5 000 questions par mois)", "Sans engagement"] } },
};
// Pro : site ou SaaS en marque blanche, 100 modifications et 20 vidéos par mois
PERIODES_PAR_PLAN.lancer_pro = {
  mois: { label: "1 mois", mois: 1, parMois: 39.99, inclus: ["Jusqu'à 3 sites ou SaaS en ligne", "Sur ton nom de domaine", "Sans le badge « Built by Bingoo! » ni le « Fait avec Bingoo! » des vidéos", "4 250 crédits d'usage par mois : 100 modifications, 20 vidéos et 750 crédits en plus", "1 000 réponses de l'assistant intégré par mois"] },
  an: { label: "12 mois", mois: 12, parMois: 399.9 / 12, inclus: ["Tout ce qu'il y a dans 1 mois", "399,90 € HT facturés une fois par an : 2 mois offerts"] },
};
// Vidéo : seulement des vidéos motion design
PERIODES_PAR_PLAN.video = {
  mois: { label: "1 mois", mois: 1, parMois: 9.99, inclus: ["20 vidéos motion design par mois, à tes couleurs", "Retouches en discutant", "Vertical, carré ou paysage", "Toute la bibliothèque de styles"] },
};
// Site : moins cher qu'un SaaS (pas de données de marché, pas de comptes clients ni d'abonnements à gérer)
PERIODES_PAR_PLAN.site = {
  mois: { label: "1 mois", mois: 1, parMois: 9.99, inclus: ["Ton site en ligne, hébergement inclus", "Les demandes de tes clients reçues par e-mail et rangées", "Tes services, tes prix et tes horaires modifiables à tout moment", "Ton plan pour tes premiers clients du quartier", "1 000 crédits d'usage par mois : 30 modifications et 5 vidéos"] },
  an: { label: "12 mois", mois: 12, parMois: 7.99, inclus: ["Tout ce qu'il y a dans 1 mois", "95,88 € facturés une fois par an (2 € de moins chaque mois)", "Réponse prioritaire par e-mail"] },
};
const MOIS = (prix: number, inclus: string[]) => ({ mois: { label: "1 mois", mois: 1, parMois: prix, inclus } });
PERIODES_PAR_PLAN.student = MOIS(9.99, ["Pour les étudiants (adresse e-mail de ton école ou de ta fac)", "1 site, app web ou SaaS en ligne", "30 modifications et 5 vidéos par mois", "Mingoo : stratégie, études de marché, finances"]);
PERIODES_PAR_PLAN.entrepreneur = MOIS(19.99, ["Jusqu'à 3 sites, apps web ou SaaS en ligne", "Sur ton nom de domaine, sans le badge Bingoo!", "60 modifications et 10 vidéos par mois", "Mingoo : stratégie, études de marché, finances, prospection"]);
PERIODES_PAR_PLAN.biz = MOIS(39.99, ["Jusqu'à 5 projets en ligne", "3 membres dans l'équipe", "120 modifications et 25 vidéos par mois", "Tout Entrepreneur, avec plus de capacité de travail"]);
PERIODES_PAR_PLAN.max = MOIS(99.99, ["Jusqu'à 15 projets en ligne", "10 membres dans l'équipe", "300 modifications et 60 vidéos par mois", "La plus grande capacité de travail de Mingoo"]);
/** Formules qui permettent de construire un SaaS (la formule Site ne construit que des sites) */
export const CONSTRUIT_SAAS = ["explorer_pro", "lancer_pro", "business", "fondateur", "student", "entrepreneur", "biz", "max"];
/** Pack de démarrage (paiement unique) : un mois de Site ou de SaaS, ou 10 vidéos, pour essayer avant l'abonnement */
export const DEMARRAGE = { price: 9.99, jours: 30, choix: { site: "Site", explorer_pro: "SaaS", video: "Vidéos" } as Record<string, string>, creditsVideo: 20 };
export const periodesDe = (plan: string) => PERIODES_PAR_PLAN[plan] ?? PERIODES;
export const VEILLE_SEULE = ["bingoo_premium", "bingoo_pro", "bingoo_build", "explorer", "explorer_pro", "lancer_pro", "business", "site", "student", "entrepreneur", "biz", "max"];
/** Offre étudiante : réservée aux adresses e-mail d'établissements d'enseignement (contrôle simple, à compléter par une vérification) */
export const EMAIL_ETUDIANT = /(\.edu|\.ac\.[a-z]{2}|\.edu\.[a-z]{2})$|@(etu|etud|etudiant|student|students|edu|ens)[.-]|@[a-z0-9.-]*(univ|universite|ecole|school|isg|essec|hec|escp|edhec|skema|neoma|kedge|grenoble-em|em-lyon|iae|insa|polytechnique|sorbonne|sciencespo|epitech|epita|efrei|esiea|ece|isep|esgi|iscod|psb|inseec|iseg|ipag|eslsca|esce|idrac|iut)[a-z0-9.-]*\.[a-z]{2,}$/i;
type PlanFields = { plan?: string; plan_status?: string; trial_ends?: string | null; pack_ends?: string | null; stripe_subscription?: string | null };
/** Bloque les actions payantes quand l'essai est fini ou que l'abonnement n'est plus réglé. */
export function assertPlan(ws: PlanFields) {
  const plan = ws.plan ?? "essai";
  if (plan === "fondateur") return;
  if (plan === "essai") {
    // Tant que le paiement en ligne n'est pas ouvert (pas de clé Stripe), un essai ne bloque jamais : le client ne pourrait pas payer
    if (ws.trial_ends && ws.trial_ends < new Date().toISOString().slice(0, 10) && env("STRIPE_SECRET_KEY")) throw new HttpError(402, "Ton essai gratuit est terminé : choisis une formule dans Réglages → Abonnement pour continuer.");
    return;
  }
  if (!(plan in PLANS)) throw new HttpError(402, "Formule inconnue : choisis une formule dans Réglages → Abonnement.");
  // Pack de démarrage : un mois, puis l'abonnement prend le relais
  const fin = (ws as { pack_ends?: string | null }).pack_ends;
  if (fin && !(ws as { stripe_subscription?: string | null }).stripe_subscription && fin < new Date().toISOString().slice(0, 10)) throw new HttpError(402, "Ta période offerte (mois de démarrage ou code promo) est finie : choisis ton abonnement dans Abonnement pour continuer (ton projet est gardé).");
  // Liste blanche : seuls un abonnement réglé ou une période d'essai Stripe donnent accès aux actions payantes
  const st = ws.plan_status ?? "";
  if (st === "active" || st === "trialing") return;
  if (["past_due", "unpaid"].includes(st)) throw new HttpError(402, "Ton dernier paiement a échoué : mets à jour ta carte dans Réglages → Abonnement.");
  if (["incomplete", "paused"].includes(st)) throw new HttpError(402, "Ton paiement n'est pas encore confirmé : termine-le dans Réglages → Abonnement.");
  throw new HttpError(402, "Ton abonnement est arrêté : choisis une formule dans Réglages → Abonnement pour reprendre.");
}
/** Même règle, sans erreur : sert à écarter les espaces non à jour des tâches planifiées. */
export function planOk(ws: PlanFields) {
  try { assertPlan(ws); return true; } catch { return false; }
}
/** Abonnement à jour ET formule qui comprend la prospection (Explorer seul n'en a pas) : pour les tâches de prospection. */
export function prospectionOk(ws: PlanFields) {
  return planOk(ws) && !VEILLE_SEULE.includes(ws.plan ?? "");
}

/** Domaine de la plateforme qui reçoit les réponses de tous les espaces (r-<jeton>@…). */
export const PLATFORM_DOMAIN = () => env("PLATFORM_REPLY_DOMAIN", "maisonravita.fr");
/** Les réponses des prospects reviennent-elles bien dans Bingoo! ? (sinon pas de relance automatique) */
export function repliesTracked(ws: Workspace) {
  return (ws.reply_status === "verified" && !!ws.reply_domain) || !!PLATFORM_DOMAIN();
}

/** L'espace peut-il envoyer des e-mails ? (domaine vérifié ou boîte mail connectée) */
export function sendReady(ws: Workspace) {
  if (ws.integrations?.mailbox?.ok) return !!ws.postal_address;
  return ws.domain_status === "verified" && !!ws.postal_address && ws.sender_email.toLowerCase().endsWith("@" + ws.domain);
}
export type Profile = {
  nom?: string; resume?: string; offre?: string; clients_types?: string; preuves?: string[];
  differenciation?: string; ville?: string; ton?: string; type?: "saas" | "services" | "terrain" | "produits"; vend_public?: boolean;
};
export type Target = {
  id: string; label: string; pourquoi?: string; naf: string[]; tranches?: string[]; siege_only?: boolean;
  interlocuteur?: string; angle?: string; pour_qui?: string; actif?: boolean; total?: number; next_page?: number | null;
  confiance?: "forte" | "moyenne" | "a_tester"; moment?: string;
};
export type Prospect = {
  id: string; workspace_id: string; target: string; name: string; org: string; siren: string | null; siret: string | null;
  activity: string; address: string; postal_code: string; city: string; contact_name: string; contact_role: string;
  website: string; email: string; phone: string; status: string; enriched_at: string | null; enrich_note: string;
  public_token: string; next_action_at: string | null; next_action: string; notes: string; signals: { type: string; label: string }[];
  insight: Record<string, unknown> | null; score: number | null; deal_value: number | null; margin_pct: number | null;
  linkedin_status: string;
};

/** Utilisateur connecté + vérification qu'il est membre de l'espace demandé. */
export async function requireMember(req: Request, workspaceId: unknown): Promise<{ userId: string; ws: Workspace; role: string }> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Connexion requise");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Session expirée, reconnecte-toi");
  if (typeof workspaceId !== "string" || !/^[0-9a-f-]{36}$/.test(workspaceId)) throw new HttpError(400, "Espace manquant");
  const { data: m } = await admin.from("members").select("role").eq("workspace_id", workspaceId).eq("user_id", data.user.id).maybeSingle();
  if (!m) throw new HttpError(403, "Accès refusé à cet espace");
  setAi({ ws: workspaceId, live: true });
  const { data: ws } = await admin.from("workspaces").select("*").eq("id", workspaceId).single();
  if (!ws) throw new HttpError(503, "Espace indisponible.");
  const regime = regimeV1(ws);
  if (!autoriseRouteV1(regime, new URL(req.url).pathname))
    throw new HttpError(402, regime === "free" ? "Cette fonctionnalité nécessite un abonnement Bingoo." : "Cette fonctionnalité Bingoo sera disponible après son intégration.");
  return { userId: data.user.id, ws: ws as Workspace, role: m.role as string };
}

export async function log(workspaceId: string, kind: string, summary: string) {
  await admin.from("activity").insert({ workspace_id: workspaceId, kind, summary });
}

/** Limite quotidienne d'actions IA par espace (protège le budget). */
export async function quota(workspaceId: string, kind: string, max: number, wanted = 1, offert = false): Promise<number> {
  const { data: w, error: planError } = await admin.from("workspaces").select("plan, plan_status, trial_ends, pack_ends, stripe_subscription").eq("id", workspaceId).single();
  if (planError || !w) throw new HttpError(503, "Abonnement indisponible, réessaie dans un instant");
  // offert : action de l'offre gratuite (aperçu d'une idée), ouverte même après la fin de l'essai
  if (!(offert && (w?.plan ?? "essai") === "essai")) assertPlan(w ?? {});
  max = Math.max(1, Math.round(max * (PLANS[w?.plan ?? "essai"]?.factor ?? 1)));
  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const { count, error: countError } = await admin.from("activity").select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId).eq("kind", kind).gte("created_at", since.toISOString());
  if (countError || count == null || !Number.isSafeInteger(count) || count < 0) {
    throw new HttpError(503, "Quota indisponible, réessaie dans un instant");
  }
  const left = Math.max(0, max - count);
  if (left <= 0) throw new HttpError(429, "Limite du jour atteinte pour cette action, elle se réinitialise demain");
  return Math.min(left, wanted);
}

// ---------------------------------------------------------------- Claude
// @ts-ignore module JS partagé
import { sansReflexion } from "./reflexion-ia.mjs";
const WRITE_MODEL = () => env("ANTHROPIC_MODEL", "claude-sonnet-5-5");
const FAST_MODEL = () => env("ANTHROPIC_FAST_MODEL", "claude-haiku-5-5");
const DESIGN_MODEL = () => env("ANTHROPIC_DESIGN_MODEL", "claude-opus-5-5");
type Block = { type: string; text?: string };
export type AskOpts = { fast?: boolean; fort?: boolean; maxTokens?: number; system?: string; cacheSystem?: boolean; tools?: unknown[]; sources?: string[]; images?: string[]; maxImages?: number };

// ---------------------------------------------------------------- Coût IA : mesure, budgets, garde-fous
// Prix en dollars par million de jetons (entrée, sortie), relevés le 23 déc. 2026 sur platform.claude.com/docs/en/about-claude/pricing.
// Modifiables via le secret AI_PRICES (JSON). Recherche web : 10 $ les 1 000. Avant : Opus 5/25, Sonnet 3/15, Haiku 1/5, trop hauts.
const TARIFS: Record<string, [number, number]> = { opus: [4, 20], sonnet: [2, 10], haiku: [0.1, 0.5] };
const PRICES = (): Record<string, [number, number]> => {
  try { return { ...TARIFS, ...JSON.parse(env("AI_PRICES", "{}")) }; } catch { return TARIFS; }
};
const USD_EUR = () => Number(env("USD_EUR", "0.94")) || 0.94; // BCE, 18 déc. 2026 : 1 € = 1,0704 $
type Usage = { input_tokens?: number; output_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number; server_tool_use?: { web_search_requests?: number } };
export function aiCost(model: string, u: Usage) {
  const p = PRICES(), fam = Object.keys(p).find((k) => model.includes(k)) ?? "sonnet";
  const entree = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
  // Haiku coûte cinq fois plus dès que la demande dépasse 100 000 jetons ; la relecture du cache vaut 5 % de l'entrée, 10 % chez Haiku
  const long = fam === "haiku" && entree > 100_000 ? 5 : 1, pin = p[fam][0] * long, pout = p[fam][1] * long;
  const input = (u.input_tokens ?? 0) + 1.25 * (u.cache_creation_input_tokens ?? 0) + (fam === "haiku" ? 0.1 : 0.05) * (u.cache_read_input_tokens ?? 0);
  const usd = (input * pin + (u.output_tokens ?? 0) * pout) / 1e6 + (u.server_tool_use?.web_search_requests ?? 0) * Number(env("AI_SEARCH_USD", "0.01"));
  return Math.round(usd * USD_EUR() * 1e5) / 1e5;
}
const caisse = ouvrirCaisse({ rpc: (n: string, a: unknown) => admin.rpc(n, a as never) as any, prix: aiCost, refuser: (s: number, m: string) => new HttpError(s, m) });
const reserver = (body: Record<string, unknown>) => { const c = aiCtx.getStore() ?? {}; return caisse.engager(body, c.ws, c.contexte); };
/** Une demande partie dont la réponse s'est perdue est sans doute facturée : elle entre dans le plafond du JOUR à son prix maximal.
 *  Une demande jamais partie (serveur injoignable) ne coûte rien : ni le projet ni la journée ne la paient. */
const JAMAIS_PARTIE = /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|dns error|client error \(Connect\)|error trying to connect/i;
async function noterPerdu(body: Record<string, unknown>, e: unknown, engage: string | null) {
  const x = e as { message?: string; cause?: { code?: string; message?: string } };
  if (JAMAIS_PARTIE.test([x?.message, x?.cause?.code, x?.cause?.message].join(" "))) { await caisse.regler(engage, 0); return; }
  const texte = JSON.stringify(body, (_k, v) => v?.type === "image" ? "" : v), ctx = aiCtx.getStore() ?? {};
  await aiCtx.run({ ...ctx, feature: `${String(ctx.feature ?? "autre")}/perdu`.slice(0, 80) }, () => aiRecord(String(body.model), { input_tokens: Math.ceil(texte.length / 2.5), output_tokens: Number(body.max_tokens) || 0 }, true));
}
/** Réponse payée mais refusée par nos contrôles : gardée avec son motif, pour ne plus chercher à l'aveugle. */
export const garderRefus = (ws: string | null | undefined, etape: string, motif: string, reponse: unknown) =>
  admin.from("ia_refus").insert({ workspace_id: ws ?? null, etape: etape.slice(0, 80), motif: motif.slice(0, 2000), reponse: (typeof reponse === "string" ? reponse : JSON.stringify(reponse ?? null)).slice(0, 60000) })
    .then(({ error }) => { if (error) console.error("ia_refus", error.message); }, (e: unknown) => console.error("ia_refus", e));
/** Plafond d'un projet, en euros : le même pour l'analyse, la conception, l'écriture, les corrections et la revue visuelle. */
export async function plafondProjet() {
  const { data } = await admin.from("app_secrets").select("value").eq("name", "build_plafond_eur").maybeSingle();
  return Number(String(data?.value ?? "").replace(",", ".")) || PLAFOND_PROJET;
}
/** Avant la construction, l'analyse et la conception dépensent sur cette clé ; elle est rattachée au projet au démarrage. */
export const cleAvant = (ws: string | null | undefined, domaine: string | null | undefined) => `avant:${ws ?? "-"}:${String(domaine ?? "idee").toLowerCase()}`;
export async function aiRecord(model: string, u: Usage, coupe = false) {
  const ctx = aiCtx.getStore() ?? {};
  if (ctx.compteur) {
    const k = ctx.compteur; k.cout += aiCost(model, u); k.appels++;
    k.entree += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0); k.sortie += u.output_tokens ?? 0;
    k.modeles[model] = (k.modeles[model] ?? 0) + 1;
  }
  const ligne = {
    workspace_id: ctx.ws ?? null, ...(ctx.missionId ? {mission_id:ctx.missionId} : {}), feature: (ctx.feature ?? "autre").slice(0, 80), model,
    input_tokens: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0), output_tokens: u.output_tokens ?? 0,
    searches: u.server_tool_use?.web_search_requests ?? 0, cost_eur: aiCost(model, u),
    cache_lu: u.cache_read_input_tokens ?? 0, cache_ecrit: u.cache_creation_input_tokens ?? 0,
  };
  // Tant que la colonne contexte n'existe pas (migration pas encore passée), la dépense est notée sans elle : jamais perdue
  let r = ctx.contexte ? await admin.from("ai_usage").insert({ ...ligne, contexte: { projet: ctx.contexte.projet, phase: ctx.contexte.phase, cible: ctx.contexte.cible, ...(coupe ? { coupe } : {}) } }) : null;
  if (!r || ["42703", "PGRST204"].includes(r.error?.code ?? "")) r = null;
  await (r ? Promise.resolve(r) : admin.from("ai_usage").insert(ligne)).then(({error})=>{ if(error) console.error("ai_usage",error.code); }, (e: unknown) => console.error("ai_usage", e));
}
export const monthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString(); };
const dayStart = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.toISOString(); };
/** Dépense IA (euros) d'un espace depuis le début du mois, ou de toute la plateforme depuis minuit. */
export function checkedCost(data:unknown,error:unknown):number {
  if (error || !(typeof data==="number" || (typeof data==="string" && /^\d+(?:\.\d+)?$/.test(data))) ||
      !Number.isFinite(Number(data)) || Number(data)<0)
    throw new HttpError(503,"Budget IA indisponible. Réessaie dans un instant.");
  return Number(data);
}
async function dailyPool(pool:string) {
  const {data,error}=await admin.rpc("mingoo_pool_cost_v1",{pool_key:pool,since_at:dayStart()});
  return checkedCost(data,error);
}
export async function aiSpent(wsId: string | null, since = wsId ? monthStart() : dayStart()) {
  const { data,error } = await admin.rpc("ai_spent", { p_ws: wsId, p_since: since });
  return checkedCost(data,error);
}
export async function aiSpentUsage(wsId: string) {
  const { data,error } = await admin.rpc("ai_spent_usage", { p_ws: wsId, p_since: monthStart() });
  return checkedCost(data,error);
}
/** Budget IA mensuel d'un espace (réglage propre à l'espace, sinon celui de son offre). */
export async function aiBudget(wsId: string) {
  const { data: w } = await admin.from("workspaces").select("plan, ai_budget_eur").eq("id", wsId).single();
  return Number(w?.ai_budget_eur ?? LIMITES[w?.plan ?? ""]?.ia ?? PLANS[w?.plan ?? "essai"]?.ai ?? 4);
}
/** Recharges achetées et pas encore consommées (elles ne servent qu'au-delà de l'enveloppe du mois). */
export async function aiBalance(wsId: string) {
  const { data } = await admin.rpc("ai_balance", { p_ws: wsId });
  return Number(data ?? 0);
}
/** Recharges IA vendues : prix payé (HT) → travail IA ajouté (coût pour Bingoo!), environ 50 % de marge. */
export const PACKS: Record<string, { label: string; price: number; credit: number; work: string; prospects?: number; credits?: number }> = {
  s: { label: "Recharge S", price: 7, credit: 3.5, work: "environ 500 e-mails rédigés de plus" },
  m: { label: "Recharge M", price: 17, credit: 9, work: "environ 1 300 e-mails rédigés de plus" },
  l: { label: "Recharge L", price: 35, credit: 19, work: "environ 2 800 e-mails rédigés de plus" },
  p100: { label: "Recharge 100 prospects", price: 19, credit: 0, work: "100 prospects contactés de plus ce mois-ci", prospects: 100 },
  // Crédits Bingoo! : modification en plus 1, vidéo en plus 2, autre site 30, autre SaaS 60
  c20: { label: "500 crédits", price: 9.99, credit: 0, work: "20 modifications ou 10 vidéos en plus", credits: 20 },
  c60: { label: "1 500 crédits", price: 24.99, credit: 0, work: "60 modifications ou 30 vidéos en plus", credits: 60 },
  c150: { label: "3 750 crédits", price: 49.99, credit: 0, work: "150 modifications ou 75 vidéos en plus", credits: 150 },
};
/** Affichage (4 déc. 2026, Jean : « parler en 1 000 crédits » comme Lovable et Bolt) : 1 crédit interne = 25 crédits
 *  montrés au membre. Les calculs restent en crédits internes ; tout ce qui s'affiche passe par cr(). Essentiel = 1 000 */
export const CREDITS_AFFICHES = 25;
export const cr = (n: number) => Math.round(Number(n ?? 0) * CREDITS_AFFICHES);
export const crTxt = (n: number) => `${cr(n).toLocaleString("fr-FR").replace(/\u202f/g, " ")} crédit${Math.abs(cr(n)) > 1 ? "s" : ""}`;
/** Ce que coûte chaque action en crédits Bingoo! */
export const COUT_CREDITS = { modification: 1, video: 2, video_retouche: 1, saas: 60, site: 30, retouches: 1 };
/** Retouches directes dans l'atelier (texte, image, couleur, police, ordre des sections) : sans IA, comprises chaque mois ;
 *  au-delà, 1 crédit (COUT_CREDITS.retouches) les RETOUCHES_PAR_CREDIT suivantes. */
/** 4 déc. 2026 (Jean) : recharges réservées aux abonnés ; un compte gratuit est envoyé vers Essentiel ou Pro. */
export const estGratuit = (plan: string | null | undefined) => ["essai", "explorer", ""].includes(String(plan ?? ""));
export const SUITE_GRATUIT = "Choisis une offre dans Abonnement pour continuer (Bingoo Premium, 29,99 € par mois).";
async function planDe(wsId: string) { const { data } = await admin.from("workspaces").select("plan").eq("id", wsId).maybeSingle(); return (data as { plan?: string } | null)?.plan ?? ""; }
export const RETOUCHES_MOIS: Record<string, number> = { explorer: 30, explorer_pro: 100, site: 100, lancer_pro: 300, business: 300, video: 30, fondateur: 1000, student: 100, entrepreneur: 200, biz: 400, max: 1000 };
export const RETOUCHES_PAR_CREDIT = 10;
/** Crédits compris chaque mois dans Pro (30 nov. 2026, Jean : l'offre la plus chère a tout, crédits compris) */
export const CREDITS_PRO_MOIS = 30;
export async function retoucheDirecte(wsId: string, plan: string | null | undefined, quoi: string) {
  const max = RETOUCHES_MOIS[plan ?? ""] ?? 30;
  const { count } = await admin.from("activity").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).eq("kind", "retouche").gte("created_at", monthStart());
  const utilise = count ?? 0;
  // Au-delà des retouches comprises : 1 crédit au début de chaque tranche de 10
  if (utilise >= max && (utilise - max) % RETOUCHES_PAR_CREDIT === 0) {
    const { data } = await admin.rpc("credits_depenser", { p_ws: wsId, p_n: COUT_CREDITS.retouches, p_motif: `${RETOUCHES_PAR_CREDIT} retouches en plus` });
    if (!data) throw new HttpError(402, estGratuit(plan) ? `Tu as fait tes ${max} retouches comprises ce mois-ci. ${SUITE_GRATUIT}` : `Tu as fait tes ${max} retouches comprises ce mois-ci. ${crTxt(1)} = ${RETOUCHES_PAR_CREDIT} retouches de plus : recharge tes crédits dans Abonnement, ou attends le 1er du mois.`);
  }
  const debite = utilise >= max && (utilise - max) % RETOUCHES_PAR_CREDIT === 0;
  const { data: ligne } = await admin.from("activity").insert({ workspace_id: wsId, kind: "retouche", summary: quoi.slice(0, 80) }).select("id").single();
  return { utilise: utilise + 1, max, id: (ligne as { id?: string } | null)?.id ?? null, debite };
}
/** Une retouche qui n'a pas pu se faire n'est pas comptée (et le crédit éventuel est rendu). */
export async function retoucheAnnulee(wsId: string, r: { id: string | null; debite: boolean } | null | undefined) {
  if (!r) return;
  if (r.id) await admin.from("activity").delete().eq("id", r.id).eq("workspace_id", wsId).eq("kind", "retouche");
  if (r.debite) await creditsRendre(wsId, COUT_CREDITS.retouches, "Retouche non faite : crédit rendu");
}
/** Compte une retouche, la fait, et la décompte si elle échoue. */
export async function avecRetouche<T>(wsId: string, plan: string | null | undefined, quoi: string, faire: () => Promise<T>, compter = true): Promise<T> {
  const r = compter ? await retoucheDirecte(wsId, plan, quoi) : null;
  try { return await faire(); } catch (e) { await retoucheAnnulee(wsId, r).catch(() => null); throw e; }
}
export async function creditsSolde(wsId: string): Promise<number> {
  const { data } = await admin.rpc("credits_solde", { p_ws: wsId });
  return Number(data ?? 0);
}
/** Dépense des crédits ; sinon 402 avec un message clair (combien il en faut, combien il en reste). */
export async function creditsDepenser(wsId: string, n: number, motif: string) {
  const { data, error } = await admin.rpc("credits_depenser", { p_ws: wsId, p_n: n, p_motif: motif });
  if (error) throw new HttpError(500, "Crédits : " + error.message);
  if (!data) {
    const solde = await creditsSolde(wsId);
    throw new HttpError(402, `Il te faut ${crTxt(n)} (tu en as ${cr(solde)}). ${estGratuit(await planDe(wsId)) ? SUITE_GRATUIT : "Recharge tes crédits dans Abonnement."}`);
  }
}
/** Rend des crédits (travail qui a échoué). */
export async function creditsRendre(wsId: string, n: number, motif: string) {
  await admin.from("credits").insert({ workspace_id: wsId, delta: n, motif });
}
/** Reste-t-il de la marge pour un travail optionnel (veille de nuit, recherches web) ? share = part du budget qu'il peut atteindre. */
export async function aiRoom(wsId: string, share = 0.6) {
  const [spent, budget, extra] = await Promise.all([aiSpent(wsId), aiBudget(wsId), aiBalance(wsId)]);
  return spent < (budget + extra) * share;
}
/** Garde-fou avant chaque appel : plafond quotidien de toute la plateforme, puis budget mensuel de l'espace. */
/** IA automatique (app_secrets « background_ai ») : « on » partout, « clients » = seulement les vrais clients
 *  (les espaces « fondateur », tes espaces de test, ne consomment plus rien la nuit), « off » = arrêtée partout. */
export async function bgMode(): Promise<"on" | "off" | "clients"> {
  const { data } = await admin.from("app_secrets").select("value").eq("name", "background_ai").maybeSingle();
  return data?.value === "off" ? "off" : data?.value === "clients" ? "clients" : "on";
}
export async function backgroundPaused() { return (await bgMode()) === "off"; }
/** Espace de test (formule fondateur) : pas d'IA automatique en mode « clients ». */
export const isTestSpace = (w: { plan?: string | null }) => w.plan === "fondateur";

// ---------------------------------------------------------------- Garde-fou du crédit IA (le compte Anthropic rechargé)
// app_secrets : « ia_credit_eur » = ce qui a été mis sur le compte, « ia_credit_depuis » = date de la recharge,
// « ia_reserve_eur » = ce qu'on garde pour les clients. Dépense comptée avec 30 % de marge (le compteur sous-estimait : compte vide le 20/11 alors qu'il annonçait 3 €).
// Sous la réserve : seules les demandes des personnes connectées passent (construire, Atelier…), plus aucune tâche de fond.
// Sous 0,50 € : tout s'arrête proprement, avant que le compte Anthropic ne soit à zéro.
let soldeCache: { at: number; restant: number | null } = { at: 0, restant: null };
export async function iaSolde(): Promise<{ credit: number; depense: number; restant: number; reserve: number } | null> {
  const { data } = await admin.from("app_secrets").select("name, value").in("name", ["ia_credit_eur", "ia_credit_depuis", "ia_reserve_eur", "ia_credit_epuise_at", "ia_recharge_auto", "ia_limite_mois_usd"]);
  const v = (k: string) => (data ?? []).find((x: { name: string }) => x.name === k)?.value ?? null;
  const credit = Number(v("ia_credit_eur")), depuis = v("ia_credit_depuis");
  // Recharge automatique activée chez Anthropic : plus de solde à déclarer. Le budget du jour borne la dépense ; un vrai refus « solde vide » (carte refusée) arrête tout jusqu'à la prochaine réponse de l'IA.
  if (v("ia_recharge_auto") === "1") {
    // Limite mensuelle fixée dans la Console Anthropic (déclarée ici, en dollars) : on s'arrête de vendre avant de la toucher, pas après
    const limite = Number(v("ia_limite_mois_usd")) * 0.94 || 1000; let pris = 0;
    if (v("ia_limite_mois_usd")) { const { data: d, error } = await admin.rpc("ia_depense_anthropic", { p_since: monthStart() }); if (error) throw error; pris = Number(d ?? 0); }
    const restant = v("ia_credit_epuise_at") ? 0 : Math.max(0, Math.round((limite - pris) * 100) / 100);
    return { credit: limite, depense: limite - restant, restant, reserve: Number(v("ia_reserve_eur") ?? 3) };
  }
  if (!credit || !depuis) return null;
  // Les vidéos se paient chez HeyGen, pas sur le compte Anthropic. La base rend 1 000 lignes au plus par lecture : tout est lu, sinon le crédit restant serait surestimé
  let depense = 0; for (let k = 0; ; k++) { const { data: u, error } = await admin.from("ai_usage").select("cost_eur").gte("at", depuis).neq("model", "heygen").order("id").range(k * 1000, k * 1000 + 999); if (error) throw error; depense += (u ?? []).reduce((a: number, r: { cost_eur: number | null }) => a + Number(r.cost_eur ?? 0), 0) * 1.3; if ((u ?? []).length < 1000) break; }
  const epuise = v("ia_credit_epuise_at");
  if (epuise && new Date(epuise).getTime() > new Date(depuis).getTime()) return { credit, depense: credit, restant: 0, reserve: Number(v("ia_reserve_eur") ?? 3) };
  return { credit, depense: Math.round(depense * 100) / 100, restant: Math.round((credit - depense) * 100) / 100, reserve: Number(v("ia_reserve_eur") ?? 3) };
}
/** Prévient Jean par e-mail (adresse dans app_secrets « ia_alerte_email »). Ne bloque jamais l'appelant. */
export async function alerteJean(sujet: string, texte: string) {
  try {
    const { data: to } = await admin.from("app_secrets").select("value").eq("name", "ia_alerte_email").maybeSingle();
    const key = env("RESEND_API_KEY"), dom = PLATFORM_DOMAIN();
    if (!to?.value || !key || !dom) return;
    await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: `Bingoo! <alertes@${dom}>`, to: [to.value], subject: sujet, text: texte }) });
  } catch (_) { /* une alerte ratée ne doit rien casser */ }
}
async function alerteSolde(niveau: string, restant: number) {
  const nom = `ia_alerte_${niveau}`;
  const { data: deja } = await admin.from("app_secrets").select("value").eq("name", nom).maybeSingle();
  const { data: dep } = await admin.from("app_secrets").select("value").eq("name", "ia_credit_depuis").maybeSingle();
  if (deja?.value && dep?.value && new Date(deja.value).getTime() >= new Date(dep.value).getTime()) return; // déjà prévenu depuis la dernière recharge
  await admin.from("app_secrets").upsert({ name: nom, value: new Date().toISOString() });
  const { data: to } = await admin.from("app_secrets").select("value").eq("name", "ia_alerte_email").maybeSingle();
  const key = env("RESEND_API_KEY"), dom = PLATFORM_DOMAIN();
  if (!to?.value || !key || !dom) return;
  const texte = niveau === "bas"
    ? `Il reste environ ${restant.toFixed(2)} € de crédit IA, soit à peu près une construction de SaaS. Recharge le compte Anthropic dès le prochain abonnement encaissé, puis dis-le à Claude pour mettre le compteur à jour.`
    : niveau === "stop"
    ? `Le crédit IA de Bingoo! est presque vide (${restant.toFixed(2)} € restants) : toute l'IA est en pause pour ne pas atteindre zéro. Recharge le compte Anthropic, puis dis-le à Claude pour relancer.`
    : `Il reste ${restant.toFixed(2)} € de crédit IA : les tâches de fond (lecture et classement des SaaS) sont en pause, seules les demandes des utilisateurs passent encore.`;
  await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: `Bingoo! <alertes@${dom}>`, to: [to.value], subject: niveau === "bas" ? "Bingoo! : moins d'1 € de crédit IA, pense à recharger" : niveau === "stop" ? "Bingoo! : crédit IA presque vide, IA en pause" : "Bingoo! : crédit IA bas, tâches de fond en pause", text: texte }) }).catch(() => null);
}
// Le vrai solde Anthropic fait foi. L'alerte part au plus une fois par jour (avant : une seule fois par recharge déclarée,
// donc plus jamais depuis le 1er décembre ; le crédit s'est vidé le 21 sans que personne ne soit prévenu).
async function noterCreditVide() {
  try {
    const maintenant = new Date().toISOString();
    const { data } = await admin.from("app_secrets").select("value").eq("name", "ia_alerte_vide").maybeSingle();
    await admin.from("app_secrets").upsert({ name: "ia_credit_epuise_at", value: maintenant });
    soldeCache = { at: Date.now(), restant: 0 };
    if (dejaAlerte(data?.value, maintenant)) return;
    await admin.from("app_secrets").upsert({ name: "ia_alerte_vide", value: maintenant });
    await admin.from("admin_alertes").insert({ texte: "Anthropic refuse de facturer (crédit épuisé ou limite mensuelle atteinte) : IA et ventes en pause" }).then(() => null, () => null);
    await alerteJean("Bingoo! : crédit IA épuisé, IA en pause", "Anthropic refuse les demandes : le crédit du compte est à zéro (carte refusée ?) ou la limite de dépenses mensuelle fixée dans la Console est atteinte. Les ventes sont fermées et les constructions en cours sont en pause, sans perte. Recharge ou relève la limite sur platform.claude.com (Facturation, Limites de dépenses) : Bingoo! réessaie chaque minute et reprend tout seul.");
  } catch (_) { /* une alerte ratée ne doit rien casser */ }
}
/** L'IA répond : la recharge est passée, le marqueur « épuisé » est levé (sinon les tâches de fond restaient bloquées). */
async function finCreditVide() {
  if (soldeCache.restant !== 0) return;
  await admin.from("app_secrets").delete().eq("name", "ia_credit_epuise_at").then(() => null, () => null);
  soldeCache = { at: 0, restant: null };
}
/** Chaque minute, tant que le compte est bloqué : un appel d'un jeton (moins de 0,0001 €) dit s'il répond de nouveau. Sans lui, les ventes resteraient fermées après une recharge si personne n'utilise l'IA. */
export async function essaiReprise(): Promise<boolean | null> {
  const { data } = await admin.from("app_secrets").select("value").eq("name", "ia_credit_epuise_at").maybeSingle(), cle = env("ANTHROPIC_API_KEY");
  if (!data?.value || !cle) return null;
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(15000), headers: { "x-api-key": cle, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ model: FAST_MODEL(), max_tokens: 1, messages: [{ role: "user", content: "ok" }] }) }).catch(() => null);
  if (!r?.ok) return false;
  await admin.from("app_secrets").delete().in("name", ["ia_credit_epuise_at", "ia_panne_at"]); soldeCache = { at: 0, restant: null }; panneCache = { at: 0, val: false };
  return true;
}
async function gardeCredit(live: boolean) {
  if (Date.now() - soldeCache.at > 30000) soldeCache = { at: Date.now(), restant: (await iaSolde().catch(() => null))?.restant ?? null };
  const r = soldeCache.restant;
  if (r == null) return;
  if (r <= 1 && r > 0.5) await alerteSolde("bas", r);
  if (r <= 0.5) {
    await alerteSolde("stop", r);
    // Décision de Jean (20 nov.) : la pause automatique ne bloque plus les clients (interrupteur « ia_sans_limite » = 1 dans app_secrets).
    // Les demandes des utilisateurs passent jusqu'au vrai solde Anthropic ; seules les tâches de fond restent en pause.
    const { data: sl } = await admin.from("app_secrets").select("value").eq("name", "ia_sans_limite").maybeSingle();
    if (!(sl?.value === "1" && live)) throw new HttpError(503, MSG_PAUSE_IA);
    return;
  }
  const { data } = await admin.from("app_secrets").select("value").eq("name", "ia_reserve_eur").maybeSingle();
  const reserve = Number(data?.value ?? 3);
  if (r <= reserve && !live) { await alerteSolde("reserve", r); throw new HttpError(503, "Tâches de fond en pause : capacité réservée aux utilisateurs."); }
}

// ── Protection globale des dépenses IA (22 déc. 2026, Jean) ─────────────────────────────────────────────────────
// Un seul plafond par jour pour TOUT ce qui coûte (Anthropic, images, avatars, voix) : construction Bingoo Build et vidéos UGC
// comprises, alors qu'elles passaient à côté. Au plafond : tout s'arrête, même les demandes des membres, et Jean est prévenu
// par e-mail (à 80 %, puis à l'arrêt ; une fois par jour chacun). Reprise automatique à minuit UTC.
export type BudgetJour = { base: number; global: number | null; part: number; net: number; caisse: number; plafond: number };
/** Budget du jour : la base, plus la part des ventes encaissées pas encore dépensée, sous le plafond global autorisé (migration budget_evolutif). */
export async function budgetDuJour(): Promise<BudgetJour> {
  const { data, error } = await admin.rpc("ia_plafond_du_jour"); const b = data as BudgetJour | null;
  if (error || !b || !Number.isFinite(Number(b.plafond))) throw new HttpError(503, "Plafonds IA indisponibles.");
  return { ...b, base: Number(b.base), global: b.global == null ? null : Number(b.global), part: Number(b.part), net: Number(b.net), caisse: Number(b.caisse), plafond: Number(b.plafond) };
}
export async function gardeDepense(live = !!(aiCtx.getStore() ?? {}).live) {
  const [{ data, error }, budget] = await Promise.all([admin.from("app_secrets").select("name, value").in("name", ["ia_plafond_alerte_80", "ia_plafond_alerte_stop"]), budgetDuJour()]);
  if (error || !data) throw new HttpError(503, "Plafonds IA indisponibles.");
  const v = (k: string) => (data as { name: string; value: string }[]).find((x) => x.name === k)?.value ?? null;
  const { plafond, base } = budget, depense = await aiSpent(null);
  const { bloque, alerte } = decisionPlafond({ depense, plafond, live, base });
  const maintenant = new Date().toISOString();
  if (alerte && !dejaAlerte(v(`ia_plafond_alerte_${alerte}`), maintenant)) {
    await admin.from("app_secrets").upsert({ name: `ia_plafond_alerte_${alerte}`, value: maintenant }).then(() => null, () => null);
    await admin.from("admin_alertes").insert({ texte: alerte === "stop" ? `IA en pause : ${depense.toFixed(2)} € dépensés aujourd'hui, plafond ${plafond.toFixed(2)} €` : `IA à 80 % du plafond du jour : ${depense.toFixed(2)} € sur ${plafond.toFixed(2)} €` }).then(() => null, () => null);
    await alerteJean(alerte === "stop" ? `Bingoo! : IA en pause, plafond de ${plafond.toFixed(2)} € atteint` : `Bingoo! : 80 % du budget IA du jour utilisé`,
      alerte === "stop"
        ? `Bingoo! a dépensé ${depense.toFixed(2)} € d'IA aujourd'hui, pour un plafond de ${plafond.toFixed(2)} €. Toute l'IA est en pause, constructions comprises. Aucun projet n'est perdu : tout reprend seul à minuit UTC (1 h à Paris en hiver).\n\nPour reprendre plus tôt : augmente le budget de base dans l'administration, ou « ia_plafond_global_jour » (plafond global autorisé) dans Supabase, table app_secrets.`
        : `Bingoo! a dépensé ${depense.toFixed(2)} € d'IA aujourd'hui, sur un plafond de ${plafond.toFixed(2)} €. À ${plafond.toFixed(2)} €, toute l'IA se mettra en pause jusqu'à minuit UTC.\n\nPlafond réglable : « ia_plafond_jour » dans Supabase (table app_secrets), en euros par jour.`);
  }
  if (bloque) throw new HttpError(503, live ? MSG_PLAFOND_IA : "Pause de sécurité : les tâches de fond s'arrêtent avant le plafond IA du jour.");
}
/** Vrai si l'IA peut travailler maintenant (plafond, coupure, panne récente). Ne dépense rien. */
export async function iaDisponible(wsId?: string | null): Promise<boolean> {
  if (await iaEnPanne(wsId)) return false;
  return await gardeDepense(true).then(() => true, () => false);
}

export async function aiGuard() {
  const ctx = aiCtx.getStore() ?? {};
  await gardeDepense(!!ctx.live);
  await gardeCredit(!!ctx.live);
  if (ctx.essential) return; // réponses de prospects : toujours traitées (plafond par prospect dans pro.ts)
  // Plafonds réglables sans redéploiement (app_secrets « ia_plafond_jour », « ia_plafond_explorer », en euros par jour)
  const { data: regl, error: settingsError } = await admin.from("app_secrets").select("name, value").in("name", ["ia_plafond_jour", "ia_plafond_explorer", "ia_plafond_verif", "catalogue_ia", "ia_plafond_apps", "ia_budget_membre_eur"]);
  if (settingsError || !regl) throw new HttpError(503,"Plafonds IA indisponibles.");
  const reg = (k: string) => { const v = (regl ?? []).find((x: { name: string }) => x.name === k)?.value; return v != null && v !== "" && !isNaN(Number(v)) ? Number(v) : null; };
  const ws = ctx.ws;
  if (!ws && String(ctx.feature ?? "").startsWith("app/")) {
    // IA des SaaS construits par Bingoo! (utilisée par leurs clients) : enveloppe à part, plafonnée aussi par application et par compte
    // Réglable sans redéploiement : app_secrets « ia_plafond_apps » (euros par jour, toutes les apps ensemble)
    const { count: abonnes } = await admin.from("workspaces").select("id", { count: "exact", head: true }).like("plan", "bingoo%").eq("plan_status", "active").not("stripe_subscription", "is", null);
    const capApps = enveloppeApps(abonnes ?? 0, reg("ia_budget_membre_eur") ?? 2, reg("ia_plafond_apps") ?? 0.5);
    if ((await dailyPool("apps")) >= capApps) throw new HttpError(503, "L'assistant est très demandé aujourd'hui, réessaie dans quelques heures.");
    return;
  }
  if (!ws && ctx.feature === "explorer/verif") {
    // Vérification « Bingoo! sait-il le construire ? » : prioritaire (c'est ce qui décide ce qu'on montre), enveloppe à part et petite
    const capV = reg("ia_plafond_verif") ?? 0.3;
    if ((await dailyPool("verify")) >= capV) throw new HttpError(503, "Vérification des SaaS en pause jusqu'à demain (enveloppe du jour atteinte).");
    return;
  }
  if (!ws && String(ctx.feature ?? "").startsWith("explorer/") && ctx.feature !== "explorer/traduction" && reg("catalogue_ia") !== 1) {
    // Ajout de nouveaux SaaS au catalogue (lecture des sites, amorçage, niches, sous-niches, enrichissements) : SANS IA.
    // Chaque étape bascule sur sa version sans IA (mots-clés, prix affichés, signes d'un SaaS). Rallumer : app_secrets catalogue_ia = 1.
    throw new HttpError(503, "Catalogue : lecture simplifiée");
  }
  if (!ws && String(ctx.feature ?? "").startsWith("explorer/")) {
    // Base Explorer (lecture des SaaS, niches, recherche) : enveloppe à part, pour ne pas épuiser celle des outils gratuits
    const capEx = reg("ia_plafond_explorer") ?? Number(env("AI_EXPLORER_CAP_EUR", "6"));
    if ((await dailyPool("explorer")) >= capEx) throw new HttpError(503, "Lecture de la base Explorer en pause jusqu'à demain (enveloppe du jour atteinte).");
    return;
  }
  if (!ws) {
    // Outils gratuits et travaux de la plateforme : enveloppe à part, qui ne peut pas priver les clients
    const freeCap = Number(env("AI_FREE_CAP_EUR", "2"));
    if ((await dailyPool("free")) >= freeCap) throw new HttpError(503, "L'outil gratuit est très demandé aujourd'hui : crée ton compte Bingoo! pour y accéder tout de suite.");
    return;
  }
  // Bingoo V1 : les fonctions IA de Pro et Build suivent les droits V1 (bingoo_v1_plan), pas les anciennes formules
  // Bingoo Build : la construction par Bingoo (droits V1 « build »), qui ne doit pas s'arrêter à mi-chemin
  if (ctx.feature === "build/v1" || ctx.feature === "studio/ugc") {
    const { data: regime, error: e } = await admin.rpc("bingoo_v1_plan", { p_ws: ws });
    if (e) throw new HttpError(503, "Abonnement indisponible.");
    if (regime !== "build") throw new HttpError(402, ctx.feature === "studio/ugc" ? "Les vidéos UGC sont comprises dans Bingoo Premium." : "La construction par Bingoo est comprise dans Bingoo Premium.");
    return;
  }
  const v1Payant = /^(build\/conception|onboarding\/amplifier)$/.test(String(ctx.feature ?? ""));
  if (v1Payant) {
    const { data: regime, error: e } = await admin.rpc("bingoo_v1_plan", { p_ws: ws });
    if (e) throw new HttpError(503, "Abonnement indisponible.");
    if (regime !== "pro" && regime !== "build") throw new HttpError(402, "Cette fonction est incluse dans Bingoo Premium.");
  } else
  // Offre gratuite : seuls les aperçus d'idée appellent l'IA, et jamais plus de 2 centimes par mois (vérifié ici, côté serveur)
  {
    const { data: wp, error: planError } = await admin.from("workspaces").select("plan").eq("id", ws).maybeSingle();
    if (planError || !wp) throw new HttpError(503,"Abonnement indisponible.");
    // Premier outil ou jeu offert : sa construction, sa vérification et quelques retouches, dans une enveloppe de 50 centimes
    if (wp?.plan === "essai" && /^construire/.test(String(ctx.feature ?? ""))) {
      const { data: offerts } = await admin.from("saas_apps").select("id, o1:spec->offert, o2:brouillon->offert").eq("workspace_id", ws).limit(3);
      if (!(offerts ?? []).some((a: any) => a.o1 === true || a.o2 === true)) {
        // Pas encore d'application : la construction du projet offert démarre juste après (vérifiée par la route)
        const { count } = await admin.from("saas_projets").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("data->>offert", "true");
        if (!(count ?? 0)) throw new HttpError(402, "Ça fait partie des offres payantes : choisis une offre dans Abonnement pour que Bingoo! s'en occupe.");
      }
      if ((await aiSpent(ws)) > Number(env("OUTIL_OFFERT_EUR", "0.5"))) throw new HttpError(402, "Tu as utilisé tout ce qui était offert avec ton premier projet. Pour continuer à le modifier, choisis une offre dans Abonnement : il reste en ligne.");
    } else
    if (wp?.plan === "essai" && ctx.feature === "mingoo/chat") {
      // 12 déc. 2026 (offre Free du prompt master : 10 crédits) : quelques échanges avec Mingoo chaque mois, plafonnés en euros
      if ((await aiSpent(ws)) >= Number(env("MINGOO_GRATUIT_EUR", "0.2"))) throw new HttpError(402, "Tu as utilisé les échanges offerts ce mois-ci avec Mingoo. Pour continuer, choisis une offre dans Mon abonnement : ta conversation est gardée.");
    } else
    if (wp?.plan === "essai") {
      if (!GRATUIT_IA.test(String(ctx.feature ?? ""))) throw new HttpError(402, "Ça fait partie des offres payantes : choisis une offre dans Abonnement pour que Bingoo! s'en occupe.");
      // Garde-fou contre les visiteurs en série : au-delà de 4 € d'aperçus gratuits dans la journée (toute la plateforme), on demande un compte
      if ((await dailyPool("previews")) >= Number(env("APERCUS_GRATUITS_JOUR_EUR", "4"))) throw new HttpError(403, "Beaucoup de monde aujourd'hui : crée ton compte gratuit pour voir l'aperçu de ton idée.");
      if ((await aiSpent(ws)) + 0.008 > PLANS.essai.ai) throw new HttpError(402, "Tu as déjà vu l'aperçu gratuit de ton idée. Pour en voir d'autres et construire ton projet, choisis Bingoo Premium (29,99 € par mois).");
    }
  }
  if (!ctx.live) {
    // Interrupteur général de l'IA automatique (nuit, tâches de fond) : app_secrets « background_ai » = « off ».
    // Ce que l'utilisateur lance lui-même et les réponses des prospects continuent.
    const mode = await bgMode();
    if (mode === "off") throw new HttpError(503, "Automatisations en pause sur la plateforme.");
    if (mode === "clients" && ws) {
      const { data: w } = await admin.from("workspaces").select("plan").eq("id", ws).maybeSingle();
      if (w && isTestSpace(w)) throw new HttpError(503, "Automatisations en pause sur les espaces de test.");
    }
  }
  // Construire, réparer, modifier un SaaS : déjà limités par les quotas mensuels de la formule
  // (3 ou 10 constructions, 30 ou 100 modifications) ; ils ne doivent pas s'arrêter à mi-chemin faute d'enveloppe.
  if (/^construire|^video/.test(String(ctx.feature ?? ""))) {
    // Une construction ne doit pas s'arrêter à mi-chemin : seulement un plafond dur, très au-dessus de l'usage normal
    // (les constructions et modifications en plus sont payées en crédits).
    const [spent, budget, extra] = await Promise.all([aiSpent(ws), aiBudget(ws), aiBalance(ws)]);
    if (spent >= budget * 2.5 + extra) throw new HttpError(402, "Tu as atteint la limite d'utilisation de ce mois. Elle repart le 1er du mois.");
    return;
  }
  // Les constructions ont leur propre quota : elles ne comptent pas dans l'enveloppe des autres usages
  const [spent, budget] = await Promise.all([aiSpentUsage(ws), aiBudget(ws)]);
  if (spent >= budget) {
    // Au-delà de l'enveloppe : on puise dans les recharges achetées, s'il en reste
    const extra = await aiBalance(ws);
    if (extra > 0) return;
    const { count } = await admin.from("activity").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("kind", "budget_ia").ilike("summary", "Enveloppe du mois utilisée%").gte("created_at", monthStart());
    if (!count) await admin.from("activity").insert({ workspace_id: ws, kind: "budget_ia", summary: "Enveloppe du mois utilisée : ton équipe Bingoo! est en pause. Recharge pour continuer tout de suite (réponses des prospects toujours traitées)." });
    throw new HttpError(402, estGratuit(await planDe(ws)) ? "Tu as utilisé ce que comprend l'offre gratuite. " + SUITE_GRATUIT : "L'enveloppe du mois est utilisée : ton équipe Bingoo! est en pause. Ajoute une recharge dans Abonnement pour continuer tout de suite, ou attends le 1er du mois.");
  }
  if (spent >= budget * 0.8) {
    const { count } = await admin.from("activity").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("kind", "budget_ia").ilike("summary", "80 %%").gte("created_at", monthStart());
    if (!count) await admin.from("activity").insert({ workspace_id: ws, kind: "budget_ia", summary: "80 % de l'enveloppe du mois utilisée : la veille de nuit passe en mode économe. Une recharge permet de garder le plein régime." });
  }
}

/** Même appel, lu au fil de l'eau : à l'échéance, les blocs déjà terminés sont gardés et la dépense est notée. */
async function callFlux(body: Record<string, unknown>, key: string, echeance: number) {
  const { creerFlux } = await import("./flux-ia.mjs");
  const stop = new AbortController(), minuterie = setTimeout(() => stop.abort(), Math.max(1000, echeance - Date.now()));
  const flux = creerFlux();
  let engage = await reserver(body).catch((e) => { clearTimeout(minuterie); throw e; });
  try {
    let res: Response | null = null;
    for (let essai = 0; ; essai++) {
      try {
        res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: stop.signal, headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ ...body, stream: true }) });
        if (![429, 500, 502, 503, 504, 529].includes(res.status) || essai >= 2) break;
        await res.body?.cancel().catch(() => null);
      } catch (e) { if (stop.signal.aborted) throw e; await noterPerdu(body, e, engage); if (essai >= 2) throw e; engage = await reserver(body); } // coupure réseau : l'essai perdu reste compté au maximum
      await new Promise((r) => setTimeout(r, [2000, 5000][essai] ?? 5000));
    }
    if (!res!.ok) { await caisse.regler(engage, 0); return { ok: false, status: res!.status, data: await res!.json().catch(() => ({})) }; }
    const lecteur = res!.body!.pipeThrough(new TextDecoderStream()).getReader();
    try { for (;;) { const { done, value } = await lecteur.read(); if (done) break; flux.lire(value); } }
    catch (e) { if (!stop.signal.aborted) console.warn("IA : flux interrompu", (e as Error)?.message); }
    const data = flux.resultat();
    await aiRecord(String(body.model), data.usage, data.coupe || data.stop_reason === "max_tokens");
    if (data.usage?.input_tokens != null) await caisse.regler(engage, aiCost(String(body.model), data.usage), data.coupe || data.stop_reason === "max_tokens"); // sinon : prix inconnu, la réserve reste
    if (data.erreur && !data.content.length) return { ok: false, status: 529, data: { error: { message: data.erreur } } };
    return { ok: true, status: 200, data };
  } catch (e) {
    if (stop.signal.aborted) { await noterPerdu(body, e, engage); return { ok: true, status: 200, data: { ...flux.resultat(), coupe: true } }; }
    throw e;
  } finally { clearTimeout(minuterie); }
}

async function call(body: Record<string, unknown>, key: string) {
  // L'IA surchargée ou une coupure réseau ne fait pas échouer l'action : jusqu'à 3 nouveaux essais, espacés (2 s, 5 s, 10 s)
  let res: Response | null = null, engage = await reserver(body);
  for (let essai = 0; ; essai++) {
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (![429, 500, 502, 503, 504, 529].includes(res.status) || essai >= 3) break;
    } catch (e) { await noterPerdu(body, e, engage); if (essai >= 3) throw e; engage = await reserver(body); }
    const pause = [2000, 5000, 10000][essai] ?? 10000;
    console.warn(`IA ${res?.status ?? "réseau"} : nouvel essai dans ${pause / 1000} s`);
    await res?.body?.cancel().catch(() => null);
    await new Promise((r) => setTimeout(r, pause));
  }
  const data = await res!.json().catch(() => ({}));
  if (res!.ok && data?.usage) await aiRecord(String(body.model), data.usage, data.stop_reason === "max_tokens");
  if (!res!.ok || data?.usage) await caisse.regler(engage, res!.ok ? aiCost(String(body.model), data.usage) : 0, data?.stop_reason === "max_tokens");
  return { ok: res!.ok, status: res!.status, data };
}

// ── Mode secours (5 déc. 2026, Jean : « Bingoo! doit marcher aussi sans IA, quand il y a une panne tout est impacté »)
// Une panne de l'IA (crédit épuisé, clé refusée, service surchargé ou en erreur) est notée ; pendant 5 minutes, les parcours
// qui ont une version sans IA (aperçu et construction d'un site, vidéo) la prennent directement, puis l'IA est réessayée.
export const MSG_PAUSE_IA = "Bingoo! est en pause quelques instants. En attendant, tout ce qui se fait à la main marche : clique sur un texte pour le changer, et utilise Sélectionner, les couleurs, les polices et les sections.";
let panneCache = { at: 0, val: false };
// Interrupteur « IA coupée » (5 déc. 2026, Jean : « quand l'IA sera coupée faut que ça marche quand même ») :
// app_secrets « ia_coupee » = "1" coupe l'IA pour tous ; une liste d'identifiants d'espaces (séparés par des virgules)
// la coupe pour ces espaces seulement (tests du robot). Coupée, toute demande à l'IA est refusée tout de suite ET notée
// (ai_usage, modèle « coupee », coût 0) : un parcours qui tente encore l'IA se voit, même rattrapé par son mode secours.
let coupeCache = { at: 0, val: "" };
async function valeurCoupee(): Promise<string> {
  if (Date.now() - coupeCache.at < 15e3) return coupeCache.val;
  const { data } = await admin.from("app_secrets").select("value").eq("name", "ia_coupee").maybeSingle();
  coupeCache = { at: Date.now(), val: String(data?.value ?? "").trim() }; return coupeCache.val;
}
export async function iaCoupee(wsId?: string | null): Promise<boolean> {
  const v = await valeurCoupee(); if (!v) return false;
  if (v === "1") return true;
  const ws = wsId ?? (aiCtx.getStore() ?? {}).ws;
  return !!ws && v.split(",").map((x) => x.trim()).includes(String(ws));
}
export async function iaEnPanne(wsId?: string | null): Promise<boolean> {
  if (await iaCoupee(wsId)) return true;
  if (Date.now() - panneCache.at < 30e3) return panneCache.val;
  const { data } = await admin.from("app_secrets").select("value").eq("name", "ia_panne_at").maybeSingle();
  const val = !!data?.value && Date.now() - new Date(String(data.value)).getTime() < 5 * 60e3;
  panneCache = { at: Date.now(), val }; return val;
}
async function noterPanne(panne: boolean) {
  panneCache = { at: Date.now(), val: panne };
  if (panne) await admin.from("app_secrets").upsert({ name: "ia_panne_at", value: new Date().toISOString() }).then(() => null, () => null);
  else await admin.from("app_secrets").delete().eq("name", "ia_panne_at").then(() => null, () => null);
}
/** L'erreur vient-elle d'une IA indisponible (et pas d'une demande refusée) ? */
// deno-lint-ignore no-explicit-any
export function estPanneIA(e: any): boolean {
  return (e instanceof HttpError && (e.status === 503 || (e.status === 502 && /^IA :|^Service indisponible :|aucun texte|aucune réponse reçue|n'a pas pu/i.test(e.message)))) || /timeout|timed out|aborted|fetch failed/i.test(String(e?.message ?? e?.name ?? ""));
}
/** Tente la version avec IA ; en panne (ou déjà notée en panne), la version sans IA prend le relais. */
export async function avecSecours<T>(ia: () => Promise<T>, secours: () => Promise<T> | T, quoi = ""): Promise<T> {
  if (await iaEnPanne()) { console.log("mode secours (IA en panne) :", quoi); return await secours(); }
  try { return await ia(); } catch (e) { if (!estPanneIA(e)) throw e; console.warn("IA indisponible, mode secours :", quoi, (e as Error)?.message); return await secours(); }
}

export async function ask(prompt: string, opts: AskOpts = {}): Promise<string> {
  if (await iaCoupee()) {
    const c = aiCtx.getStore() ?? {};
    console.warn("IA coupée : appel refusé", c.feature ?? "autre");
    await admin.from("ai_usage").insert({ workspace_id: c.ws ?? null, feature: `coupee/${String(c.feature ?? "autre")}`.slice(0, 80), model: "coupee", input_tokens: 0, output_tokens: 0, searches: 0, cost_eur: 0 }).then(() => null, () => null);
    throw new HttpError(503, MSG_PAUSE_IA);
  }
  const key = env("ANTHROPIC_API_KEY");
  if (!key) throw new HttpError(500, "Clé ANTHROPIC_API_KEY manquante dans les secrets Supabase");
  await aiGuard();
  // Mode économe pour le travail de fond (nuit, tâches automatiques) : les recherches web, de loin le poste le plus cher,
  // passent au modèle rapide avec 4 recherches au plus. Ce que l'utilisateur lance lui-même garde le modèle complet.
  // Désactivable avec le secret AI_ECO_BACKGROUND=0.
  const ctx = aiCtx.getStore() ?? {};
  const web = (opts.tools ?? []).some((t) => (t as { name?: string }).name === "web_search");
  const eco = web && !ctx.live && !ctx.essential && env("AI_ECO_BACKGROUND", "1") !== "0";
  if (eco) opts = { ...opts, fast: true, tools: (opts.tools ?? []).map((t) => (t as { name?: string }).name === "web_search" ? { ...(t as object), max_uses: Math.min(Number((t as { max_uses?: number }).max_uses ?? 4), 4) } : t) };
  const base: Record<string, unknown> = {
    // fort : la passe de design des sites (1er déc. 2026, choix de Jean : 2 à 3 € par site, le meilleur modèle pour le design)
    model: opts.fort ? DESIGN_MODEL() : opts.fast ? FAST_MODEL() : WRITE_MODEL(),
    max_tokens: Math.max(opts.maxTokens ?? 1500, 1500),
    // cacheSystem : consigne longue et identique d'un appel à l'autre (moteur de pages), relue à 10 % du prix
    system: opts.system && opts.cacheSystem ? [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }] : opts.system ?? "Tu es un expert en développement commercial B2B en France. Réponds en français.",
    // Images jointes (adresses publiques) : l'IA les voit avant de lire la demande
    messages: [{ role: "user", content: opts.images?.length ? [...opts.images.slice(0, Math.min(20, opts.maxImages ?? 4)).map((url) => ({ type: "image", source: { type: "url", url } })), { type: "text", text: prompt }] : prompt }],
  };
  if (opts.tools?.length) base.tools = opts.tools;
  const text = (d: { content?: Block[] }) => (d.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim();
  // Pas de réflexion étendue : elle consomme le budget de sortie et peut couper la réponse
  base.thinking = sansReflexion(String(base.model));
  // Les adresses réellement renvoyées par la recherche web (pour écarter un lien qui n'en vient pas)
  // deno-lint-ignore no-explicit-any
  const garder = (d: any) => { if (!opts.sources) return; for (const b of d?.content ?? []) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const x of b.content) if (x?.url) opts.sources.push(String(x.url));
    for (const c of b.citations ?? []) if (c?.url) opts.sources.push(String(c.url));
  } };
  const run = async () => {
    let r = await call(base, key);
    if (r.ok) garder(r.data);
    // Selon le modèle, « disabled » est refusé : Sonnet 5.5 coupe la réflexion préalable avec « between_tools »
    // (sinon elle mange le budget de sortie et le temps de la fonction) ; en dernier recours, le réglage par défaut
    if (!r.ok && r.status === 400 && /thinking/i.test(r.data?.error?.message ?? "")) {
      base.thinking = { type: "between_tools" };
      r = await call(base, key);
      if (!r.ok && r.status === 400 && /thinking/i.test(r.data?.error?.message ?? "")) { delete base.thinking; r = await call(base, key); }
    }
    for (let i = 0; i < 3 && r.ok && r.data?.stop_reason === "pause_turn"; i++) {
      base.messages = [{ role: "user", content: prompt }, { role: "assistant", content: r.data.content }];
      r = await call(base, key);
      if (r.ok) garder(r.data);
    }
    return r;
  };
  let r = await run();
  // Réponse coupée faute de place : on relance une fois avec un budget plus large
  if (r.ok && r.data?.stop_reason === "max_tokens" && !opts.tools?.length && Number(base.max_tokens) < 32000) {
    console.warn("max_tokens atteint", base.max_tokens, JSON.stringify(r.data?.usage ?? {}));
    base.max_tokens = Math.min(32000, Number(base.max_tokens) * 2);
    base.messages = [{ role: "user", content: prompt }];
    r = await run();
  }
  if (r.ok && panneCache.val) await noterPanne(false); // l'IA répond de nouveau : fin du mode secours
  if (r.ok) await finCreditVide();
  if (!r.ok) {
    const msg = r.data?.error?.message ?? `erreur ${r.status}`;
    if (compteBloque(msg) || r.status === 401 || r.status === 402 || r.status === 429 || r.status >= 500 || /overloaded|x-api-key|authentication/i.test(msg)) await noterPanne(true);
    if (compteBloque(msg)) {
      await noterCreditVide();
      throw new HttpError(503, MSG_PAUSE_IA); // Jean est prévenu par e-mail
    }
    if (r.status === 401 || /x-api-key|authentication/i.test(msg)) {
      // Clé de l'IA refusée : Jean est prévenu par e-mail (au plus une fois par heure), le visiteur voit un message propre
      const { data: d } = await admin.from("app_secrets").select("value").eq("name", "ia_cle_refusee_at").maybeSingle();
      if (!d?.value || Date.now() - new Date(String(d.value)).getTime() > 3600e3) {
        await admin.from("app_secrets").upsert({ name: "ia_cle_refusee_at", value: new Date().toISOString() }).then(() => null, () => null);
        await alerteJean("Bingoo! : la clé de l'IA est refusée", "Anthropic refuse la clé ANTHROPIC_API_KEY : plus aucun aperçu, construction ni vidéo ne marche. Crée une nouvelle clé sur console.anthropic.com et remplace-la dans Supabase → Edge Functions → Secrets.").catch(() => null);
      }
      throw new HttpError(503, MSG_PAUSE_IA);
    }
    throw new HttpError(502, "Service indisponible : " + msg);
  }
  const out = text(r.data);
  if (!out) throw new HttpError(502, `Aucune réponse reçue (${r.data?.stop_reason ?? "?"})`);
  return out;
}

/** Un tour de conversation avec outils (Bingoo Build : Bingoo construit le SaaS comme l'IA connectée du membre). Renvoie la réponse brute. */
// deno-lint-ignore no-explicit-any
export async function iaMessages(body: Record<string, any>, echeance = 0): Promise<any> {
  const appel = (c: Record<string, unknown>, k: string) => echeance ? callFlux(c, k, echeance) : call(c, k);
  if (await iaCoupee()) throw new HttpError(503, MSG_PAUSE_IA);
  const key = env("ANTHROPIC_API_KEY");
  if (!key) throw new HttpError(500, "Clé ANTHROPIC_API_KEY manquante dans les secrets Supabase");
  await aiGuard();
  const corps: Record<string, unknown> = { model: WRITE_MODEL(), ...body };
  corps.thinking ??= sansReflexion(String(corps.model));
  let r: { ok: boolean; status: number; data: any } = await appel(corps, key);
  if (!r.ok && r.status === 400 && /thinking/i.test(r.data?.error?.message ?? "")) { delete (corps as Record<string, unknown>).thinking; r = await appel(corps, key); }
  if (!r.ok) {
    const msg = r.data?.error?.message ?? `erreur ${r.status}`;
    if (compteBloque(msg) || r.status === 401 || r.status >= 500 || /overloaded/i.test(msg)) await noterPanne(true);
    if (compteBloque(msg)) await noterCreditVide();
    // Demande refusée telle quelle (400) : réessayer à l'identique ne sert à rien, ce n'est pas une panne passagère
    throw new HttpError(compteBloque(msg) || /overloaded/i.test(msg) || r.status >= 500 ? 503 : r.status === 400 ? 422 : 502, "IA : " + msg);
  }
  if (panneCache.val) await noterPanne(false);
  await finCreditVide();
  return r.data;
}

/** Referme un JSON tronqué au dernier élément complet. */
export function repairJson(t: string): unknown {
  if (!t.startsWith("{")) return null;
  const stack: string[] = [];
  let inStr = false, esc = false;
  const cuts: { at: number; closers: string }[] = [];
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{" || c === "[") stack.push(c === "{" ? "}" : "]");
    else if (c === "}" || c === "]") {
      stack.pop();
      if (!stack.length) { cuts.push({ at: i + 1, closers: "" }); break; }
      cuts.push({ at: i + 1, closers: [...stack].reverse().join("") });
    } else if (c === ",") cuts.push({ at: i, closers: [...stack].reverse().join("") });
  }
  for (let k = cuts.length - 1; k >= 0 && k >= cuts.length - 40; k--) {
    try { return JSON.parse(t.slice(0, cuts[k].at) + cuts[k].closers); } catch { /* point de coupe précédent */ }
  }
  return null;
}

// Bingoo! doit toujours répondre à la demande d'un client : jamais de refus ni de demande de précisions à la place du JSON
const TOUJOURS_JSON = "\n\nRéponds uniquement avec un objet JSON valide, sans texte autour. Si la demande est courte ou qu'une information manque, complète avec ce qui est habituel pour ce genre de projet, avec des textes prudents et généraux : ne refuse jamais et ne demande jamais de précisions.";
export async function askJson<T>(prompt: string, opts: AskOpts = {}): Promise<T> {
  try { return await askJsonUneFois<T>(prompt, opts); }
  catch (e) {
    // Une seconde chance si l'IA a répondu par du texte (refus, question) au lieu du JSON
    if (!(e instanceof HttpError) || e.status !== 502) throw e;
    console.warn("askJson : seconde tentative");
    return await askJsonUneFois<T>(prompt + "\n\nIMPORTANT : ta réponse précédente n'était pas du JSON. Rends maintenant le JSON complet demandé, rien d'autre.", opts);
  }
}
async function askJsonUneFois<T>(prompt: string, opts: AskOpts = {}): Promise<T> {
  const text = await ask(prompt + TOUJOURS_JSON, opts);
  const fenced = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].at(-1);
  if (fenced) { try { return JSON.parse(fenced[1]) as T; } catch { /* suite */ } }
  const first = text.indexOf("{"), end = text.lastIndexOf("}");
  if (first >= 0 && end > first) { try { return JSON.parse(text.slice(first, end + 1)) as T; } catch { /* suite */ } }
  // Réponse coupée en cours de route : on garde tout ce qui est complet
  if (first >= 0) {
    const repaired = repairJson(text.slice(first));
    if (repaired && typeof repaired === "object") { console.warn("JSON réparé", text.length); return repaired as T; }
  }
  // Texte parasite avec des accolades avant le JSON : on avance d'accolade en accolade
  for (let start = text.indexOf("{", first + 1); start >= 0 && start < end; start = text.indexOf("{", start + 1)) {
    try { return JSON.parse(text.slice(start, end + 1)) as T; } catch { /* on avance */ }
  }
  console.error("JSON illisible", text.length, text.slice(0, 300), "…", text.slice(-300));
  throw new HttpError(502, "Réponse illisible, réessaie");
}
