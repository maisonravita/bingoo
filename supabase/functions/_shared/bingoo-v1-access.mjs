// Contrat de droits V1. La base revalide les consultations et quotas atomiquement.
// Les anciennes offres ne sont pas assimilées à Pro/Build, même au même prix.
// Mode test avant l'ouverture du paiement. Au lancement payant : passer à false ICI et
// bingoo_reglages.apercu_test à false en base (les deux ensemble).
export const APERCU_TEST = false;
export function regimeV1(ws, now = Date.now()) {
  // 20 déc. 2026 : Studio n'est plus vendu (fusionné dans Build) ; un ancien choix « Studio » reste traité comme Build en mode test.
  if (ws?.plan === 'bingoo_studio') return 'free';
  // Le frontend peut être publié avant la migration : le marqueur ancien
  // peut uniquement restreindre le Free, jamais accorder un abonnement.
  const apercuAvantMigration = ws?.bingoo_generation == null && (ws?.plan ?? 'essai') === 'essai' && ws?.profile?.onboarding_v1?.version === 1;
  if (ws?.bingoo_generation !== 'v1' && !['bingoo_pro','bingoo_build','bingoo_premium'].includes(ws?.plan) && !apercuAvantMigration) return 'legacy';
  const abonne = ws?.plan_status === 'active' && !!String(ws?.stripe_subscription ?? '').trim() &&
      Date.parse(ws?.period_end ?? '') > now;
  if (abonne && ws.plan === 'bingoo_pro') return 'pro';
  // 21 déc. 2026 : Bingoo Premium (29,99 €) réunit Pro et Build, avec les droits de Build
  if (abonne && (ws.plan === 'bingoo_build' || ws.plan === 'bingoo_premium')) return 'build';
  // Mode test : l'offre choisie dans le parcours ouvre ses droits (même calcul que bingoo_v1_plan en base).
  if (APERCU_TEST) {
    const choix = ws?.profile?.onboarding_v1?.selectedPlan;
    if (choix === 'bingoo_pro') return 'pro';
    if (choix === 'bingoo_build' || choix === 'bingoo_studio' || choix === 'bingoo_premium') return 'build';
  }
  return 'free';
}
// En attendant les lots Stripe/Connect/Build, seuls les endpoints V1 explicitement
// raccordés et les actions de gestion du compte sont ouverts. Ne pas adopter une
// ancienne route par simple égalité de tarif.
const COMPTE = new Set([
  'v/explorer-apercu','v/export','v/onboarding-mini','v/onboarding-decouverte','r/compte-supprimer','r/parrain',
  'k/billing-portal','k/billing-checkout','k/plans','k/abonnement-arret','k/quota','k/garantie','r/credits','r/limites','r/support'
]);
// Construire gratuitement, payer pour mettre en ligne : la conception (par règles, sans IA Bingoo) et « Mes projets »
// sont ouverts à l'offre gratuite V1 (1 projet, 1 SaaS construit par l'IA du membre, non publié).
const GRATUIT = new Set(['v/conception-v1','v/bureau-v1','v/projets-v1','v/opportunite-v1','v/presentateurs']);
const PAYANT = new Set(['v/publier-v1','v/build-v1','v/import-zip','v/studio-ugc','v/onboarding-amplifier','v/premiers-clients-v1','v/explorer-accueil','v/explorer-detail','v/explorer-fiche','v/connecteurs','v/etude-url-v1','v/fiches-fr-v1','r/saas-app-reglages']);
/** Réglages d'un SaaS livré ouverts à Premium (r/saas-app-reglages) : tout ce que ses écrans appellent, vérifié par tests/routes-v1.mjs */
export const REGLAGES_V1 = ['paiement','stripe-connect','chiffres','textes','legal','diagnostic','diagnostic-appliquer','entonnoir','ia-etat','ia-cle'];
export function autoriseRouteV1(regime, pathname) {
  if (regime === 'legacy') return true;
  const route=String(pathname).replace(/^\/functions\/v1\//,'').replace(/^\//,'');
  return COMPTE.has(route) || (['free','pro','build'].includes(regime) && GRATUIT.has(route)) || (['pro','build'].includes(regime) && PAYANT.has(route));
}

