// Exécuter uniquement dans l'environnement de déploiement, avec une clé restreinte
// en lecture et les IDs de l'environnement ciblé. Aucun POST et aucun paiement.
import { releaseChecks } from '../../supabase/functions/_shared/bingoo-v1-billing.mjs';
const e=process.env, mode=e.BINGOO_V1_STRIPE_MODE, secret=e.BINGOO_V1_STRIPE_PREFLIGHT_KEY;
const c={mode,prices:{bingoo_pro:e.BINGOO_V1_STRIPE_PRICE_PRO,bingoo_build:e.BINGOO_V1_STRIPE_PRICE_BUILD}};
const portalId=e.BINGOO_V1_STRIPE_PORTAL_CONFIGURATION, endpointId=e.BINGOO_V1_STRIPE_WEBHOOK_ENDPOINT;
const expectedEndpointUrl=e.BINGOO_V1_STRIPE_WEBHOOK_URL;
if(!['test','live'].includes(mode)||!secret?.startsWith('rk_'+mode+'_')||!/^bpc_[A-Za-z0-9]+$/.test(portalId??'')||!/^we_[A-Za-z0-9]+$/.test(endpointId??'')||!expectedEndpointUrl||!Object.values(c.prices).every(id=>/^price_[A-Za-z0-9]+$/.test(id??''))) {
 console.error('Configuration de pré-vérification Stripe incomplète (clé restreinte + références + URL).');process.exit(1);
}
async function get(path) {
 const r=await fetch('https://api.stripe.com/v1/'+path,{headers:{Authorization:'Bearer '+secret,'Stripe-Version':'2026-11-18.endive'}});
 if(!r.ok)throw Error('Stripe HTTP '+r.status+' ('+path.split('/')[0]+')');
 return r.json();
}
try{
 const [account,pro,build,portal,endpoint]=await Promise.all([get('account'),get('prices/'+c.prices.bingoo_pro),get('prices/'+c.prices.bingoo_build),get('billing_portal/configurations/'+portalId),get('webhook_endpoints/'+endpointId)]);
 const issues=releaseChecks({account,prices:{bingoo_pro:pro,bingoo_build:build},portal,endpoint,expectedEndpointUrl},c);
 if(issues.length){console.error('Vérification Stripe en échec : '+issues.join(', '));process.exitCode=1;}
 else console.log('Configuration Stripe vérifiée en lecture seule. Les tests de paiement/handlers restent obligatoires.');
}catch(err){console.error(String(err.message));process.exitCode=1;}
