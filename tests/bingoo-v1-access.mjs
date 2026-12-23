import assert from 'node:assert/strict';
import { regimeV1, autoriseRouteV1, APERCU_TEST } from '../supabase/functions/_shared/bingoo-v1-access.mjs';
import { planV1 } from '../src/lib/bingooV1Access.js';
import { premiumActivationConfirmee } from '../src/lib/premiumWelcome.js';
const now=Date.parse('2026-12-17T10:00:00Z');
const free={bingoo_generation:'v1',plan:'essai',profile:{onboarding_v1:{selectedPlan:'bingoo_build'}}};
const pro={bingoo_generation:'v1',plan:'bingoo_pro',plan_status:'active',stripe_subscription:'sub_test',period_end:'2027-01-17T00:00:00Z'};
const build={...pro,plan:'bingoo_build'};
for (const [ws,expected] of [
  // Mode test : le choix d'offre du parcours ouvre ses droits ; hors mode test, ce n'est jamais un achat
  [free,APERCU_TEST?'build':'free'],[{...free,profile:{onboarding_v1:{selectedPlan:'bingoo_pro'}}},APERCU_TEST?'pro':'free'],[{bingoo_generation:'v1',plan:'essai'},'free'],[pro,'pro'],[build,'build'],
  [{plan:'essai',profile:{onboarding_v1:{version:1}}},'free'],
  [{...pro,plan_status:'past_due'},'free'],[{...pro,plan_status:'trialing'},'free'],
  [{...pro,stripe_subscription:''},'free'],[{...pro,period_end:'2026-12-16'},'free'],
  [{...pro,plan:'entrepreneur'},'free'],[{plan:'entrepreneur',plan_status:'active'},'legacy'],
  [{...pro,bingoo_generation:'legacy'},'pro'],[{bingoo_generation:'legacy',plan:'essai'},'legacy']
]) {
  assert.equal(regimeV1(ws,now),expected);
  assert.equal(planV1(ws,now),expected);
}
// Roadmap point 11 : après une résiliation (compte repassé en gratuit), le membre récupère toujours son code et ses données
for (const url of ['/functions/v1/v/export','/functions/v1/v/explorer-apercu','/functions/v1/r/compte-supprimer','/functions/v1/k/billing-portal','/functions/v1/k/billing-checkout','/functions/v1/k/plans']) assert.equal(autoriseRouteV1('free',url),true,url);
for (const url of ['/functions/v1/v/explorer-fiche','/functions/v1/v/explorer-selection','/functions/v1/k/code-promo','/functions/v1/a/chat','/functions/v1/r/saas-construire','/functions/v1/r/studio-generate','/functions/v1/r/apikey-create','/functions/v1/k/competitor-ads','/functions/v1/v/commande']) assert.equal(autoriseRouteV1('free',url),false,url);
for(const url of ['/functions/v1/v/explorer-detail','/functions/v1/v/explorer-fiche','/functions/v1/v/explorer-accueil']) {
  assert.equal(autoriseRouteV1('pro',url),true);
  assert.equal(autoriseRouteV1('build',url),true);
}
assert.equal(autoriseRouteV1('pro','/functions/v1/r/saas-construire'),false);
assert.equal(autoriseRouteV1('build','/functions/v1/r/saas-construire'),false,'construction réservée à un lot ultérieur avec crédits');
assert.equal(autoriseRouteV1('legacy','/functions/v1/r/saas-construire'),true);
assert.equal(autoriseRouteV1('free','/functions/v1/v/explorer-apercu/evil'),false);
console.log('Droits V1 côté Edge et affichage : Free, Pro, Build, héritage, routes directes et impayés OK');

// Retour du paiement : seule l'activation réelle de Premium déclenche les félicitations.
const premium={...build,plan:'bingoo_premium'};
assert.equal(premiumActivationConfirmee(premium,now),true);
for(const ws of [undefined,free,pro,build,{...premium,plan_status:'past_due'},{...premium,plan_status:'trialing'},{...premium,stripe_subscription:''},{...premium,period_end:'2026-12-16'}])assert.equal(premiumActivationConfirmee(ws,now),false);
// Un membre bloqué doit pouvoir écrire : la page Aide appelait une route fermée à toutes les offres (23 déc. 2026)
for (const r of ['free','pro','build']) assert.equal(autoriseRouteV1(r,'/functions/v1/r/support'),true,r);
// Deux fonctions Premium affichées dans Explorer étaient refusées à leurs propres abonnés
for (const r of ['v/etude-url-v1','v/fiches-fr-v1']) { assert.equal(autoriseRouteV1('build','/functions/v1/'+r),true,r); assert.equal(autoriseRouteV1('free','/functions/v1/'+r),false,r); }
