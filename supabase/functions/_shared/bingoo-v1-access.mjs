// Contrat de droits V1. La base revalide les consultations et quotas atomiquement.
// Les anciennes offres ne sont pas assimilées à Pro/Build, même au même prix.
export function regimeV1(ws, now = Date.now()) {
  // Studio reste indisponible jusqu'au raccordement de son abonnement.
  if (ws?.plan === 'bingoo_studio') return 'free';
  // Le frontend peut être publié avant la migration : le marqueur ancien
  // peut uniquement restreindre le Free, jamais accorder un abonnement.
  const apercuAvantMigration = ws?.bingoo_generation == null && (ws?.plan ?? 'essai') === 'essai' && ws?.profile?.onboarding_v1?.version === 1;
  if (ws?.bingoo_generation !== 'v1' && !['bingoo_pro','bingoo_build'].includes(ws?.plan) && !apercuAvantMigration) return 'legacy';
  if (ws?.plan_status !== 'active' || !String(ws?.stripe_subscription ?? '').trim() ||
      !(Date.parse(ws?.period_end ?? '') > now)) return 'free';
  return ws.plan === 'bingoo_pro' ? 'pro' : ws.plan === 'bingoo_build' ? 'build' : 'free';
}
// En attendant les lots Stripe/Connect/Build, seuls les endpoints V1 explicitement
// raccordés et les actions de gestion du compte sont ouverts. Ne pas adopter une
// ancienne route par simple égalité de tarif.
const COMPTE = new Set([
  'v/explorer-apercu','v/onboarding-mini','v/onboarding-decouverte','r/compte-supprimer','r/parrain',
  'k/billing-portal','k/abonnement-arret','k/quota','k/garantie','r/credits','r/limites'
]);
const PAYANT = new Set(['v/onboarding-amplifier','v/explorer-accueil','v/explorer-detail','v/explorer-fiche','v/connecteurs']);
export function autoriseRouteV1(regime, pathname) {
  if (regime === 'legacy') return true;
  const route=String(pathname).replace(/^\/functions\/v1\//,'').replace(/^\//,'');
  return COMPTE.has(route) || (['pro','build'].includes(regime) && PAYANT.has(route));
}

