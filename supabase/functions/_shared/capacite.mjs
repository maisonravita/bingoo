// Capacité d'accueil (24 déc. 2026, Jean : « pas de quota arbitraire de nouveaux abonnés »). Règles pures, testées dans tests/capacite.mjs.
// Chaque vente apporte de quoi payer sa propre livraison ; ce qui limite, ce sont le plafond global autorisé, les comptes fournisseurs et le délai promis, jamais un nombre de clients.
/** Une première vente nette de frais Stripe (29,99 € moins 1,5 % et 0,25 €). Sert avant l'encaissement ; ensuite, seul l'argent réellement reçu compte. */
export const NET_VENTE = 29.29;
export const JOURS_LIVRAISON = 2, MINUTES_PROJET = 15, MINUTES_BASE = 60, MINUTES_ROBOT = 5, ROBOTS = 8, COUT_MAX_CLIENT = 7.5, MO_CLIENT = 60, SIMULTANEES_MIN = 2, SIMULTANEES_MAX = 6;

/** Combien de constructions avancent ensemble : 2 au calme, une de plus tous les 3 projets en attente. Dès que l'IA a refusé récemment, on revient à une seule. */
export const simultaneesPour = ({ total = 0, panneRecente = false, max = SIMULTANEES_MAX }) => Math.max(1, Math.min(max, panneRecente ? 1 : SIMULTANEES_MIN + Math.floor(Math.max(0, total - SIMULTANEES_MIN) / 3)));
/** Délai estimé en minutes : analyse, construction et essais du robot, plus la file. Construction et essais avancent en même temps : le plus lent des deux fixe l'attente. */
export const delaiMinutes = (attente, max = SIMULTANEES_MAX) => MINUTES_BASE + Math.max(Math.ceil(attente / simultaneesPour({ total: attente, max })) * MINUTES_PROJET, Math.ceil(attente / ROBOTS) * MINUTES_ROBOT);
export const texteDelai = (minutes) => { const h = Math.ceil(minutes / 60); return h < 24 ? `${h} à ${h + 1} heures` : `${Math.ceil(h / 24)} à ${Math.ceil(h / 24) + 1} jours`; };
export const texteAttente = (minutes) => minutes < 60 ? `environ ${minutes} minutes` : `environ ${Math.round(minutes / 60)} h`;

/** Peut-on encaisser un client de plus ? budget : réponse de ia_plafond_du_jour(). attente : projets payés ou en cours de paiement, pas encore livrés, hors celui-ci.
 *  solde : reste avant la limite Anthropic (€, null = inconnu : on ne vend pas). avatar : solde HeyGen ($, Infinity = recharge automatique, null = illisible : les vidéos partiront plus tard). */
export function peutVendre({ budget, depense, solde, avatar, avatarClient, cout, coutIA, attente, videos = 0, paiements = 0, stockage = null, max }) {
  const n = attente + 1, marge = 1e-6, aPayer = n * cout + videos * (cout - coutIA); // les SaaS livrés attendent encore leurs vidéos
  if (!budget || !Number.isFinite(depense) || !(cout > 0) || !(coutIA > 0)) return { ok: false, raison: "budget illisible" };
  if (budget.base <= 0) return { ok: false, raison: "IA en pause" };
  if (solde == null || solde + marge < n * coutIA) return { ok: false, raison: "crédit ou limite Anthropic" };
  if (avatar != null && avatar + marge < (n + videos) * avatarClient) return { ok: false, raison: "solde HeyGen" };
  // Les vidéos du client doivent avoir où être rangées
  if (stockage && stockage.pris + (n + videos) * MO_CLIENT > stockage.max) return { ok: false, raison: "espace de stockage" };
  // Sans plafond global autorisé, l'ancienne règle : le budget du jour seul
  if (budget.global == null) return budget.plafond - depense + marge >= aPayer ? { ok: true } : { ok: false, raison: "budget du jour" };
  if (budget.base + budget.caisse - depense + (paiements + 1) * budget.part * NET_VENTE + marge < aPayer) return { ok: false, raison: "ventes encaissées insuffisantes" };
  // Le plafond global suit les ventes (7,5 € par client à livrer, comme en base) : c'est une sécurité, jamais un quota
  if (Math.max(budget.global * JOURS_LIVRAISON, budget.base + n * COUT_MAX_CLIENT) - depense + marge < aPayer) return { ok: false, raison: "plafond global autorisé" };
  if (delaiMinutes(attente, max) > JOURS_LIVRAISON * 24 * 60) return { ok: false, raison: "délai de livraison" };
  return { ok: true };
}
/** Combien de clients peuvent encore être acceptés d'affilée (sans qu'aucun ne soit livré entre-temps). */
export function placesRestantes(etat, borne = 1000) { let k = 0; while (k < borne && peutVendre({ ...etat, attente: etat.attente + k, paiements: (etat.paiements ?? 0) + k }).ok) k++; return k; }

/** Lignes « balance_transactions » de Stripe → argent net par paiement (frais déduits, remboursements et litiges en négatif), en euros. */
export const lignesNettes = (lignes) => (lignes ?? []).filter((l) => l?.currency === "eur" && ["charge", "payment", "refund", "payment_refund", "adjustment"].includes(l.type)).map((l) => { const s = l.source ?? {}; return { id: String(l.id), client: String(s.customer?.id ?? s.customer ?? s.charge?.customer ?? ""), net_eur: Math.round(Number(l.net ?? 0)) / 100, at: new Date(Number(l.created) * 1000).toISOString() }; }).filter((l) => l.client);
