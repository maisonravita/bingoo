// IA des SaaS des membres : deux limites par membre et par mois, tous ses SaaS ensemble (22 déc. 2026, Jean).
// 1. un nombre de requêtes ; 2. un montant en euros (app_secrets ia_budget_membre_eur). La première atteinte arrête l'assistant.
export const INCLUS = { bingoo_premium: 300, bingoo_build: 300, bingoo_pro: 300, explorer_pro: 300, lancer_pro: 1000, business: 3000, fondateur: 3000, site: 100, student: 300, entrepreneur: 600, biz: 1500, max: 3000 };
export function quotaIa(plan, b) {
  const inclus = INCLUS[plan ?? ""] ?? 300, mois = Number(b?.mois) || 0, eur = Number(b?.eur) || 0, budget = Number(b?.budget ?? 2);
  const part = Math.max(mois / inclus, budget > 0 ? eur / budget : 1);
  return { mois, inclus, part: Math.min(100, Math.floor(part * 100)), alerte: part >= 0.8, fini: part >= 1 };
}
/** Enveloppe commune du jour : suit le nombre d'abonnés. Un jour peut consommer 3 fois la moyenne, sans descendre sous le plancher. */
export const enveloppeApps = (abonnes, budget, plancher) => Math.max(plancher, Math.round(Math.max(0, abonnes) * budget / 30 * 3 * 100) / 100);
