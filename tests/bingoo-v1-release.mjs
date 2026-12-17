import assert from 'node:assert/strict';
import * as billing from '../supabase/functions/_shared/bingoo-v1-billing.mjs';
const config={mode:'live',prices:{bingoo_pro:'price_pro',bingoo_build:'price_build'}};
const price=(id,amount)=>({id,active:true,currency:'eur',unit_amount:amount,recurring:{interval:'month',interval_count:1},tax_behavior:'inclusive',livemode:true});
const inputs={account:{charges_enabled:true,payouts_enabled:true,details_submitted:true},
  prices:{bingoo_pro:price('price_pro',1999),bingoo_build:price('price_build',3999)},
  portal:{id:'bpc_v1',active:true,livemode:true,features:{subscription_cancel:{enabled:true,mode:'at_period_end'},payment_method_update:{enabled:true},invoice_history:{enabled:true},subscription_update:{enabled:false}}},
  endpoint:{status:'enabled',livemode:true,url:'https://example.supabase.co/functions/v1/k/stripe-webhook',enabled_events:['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','customer.subscription.paused','customer.subscription.resumed','invoice.paid','invoice.payment_failed','invoice.payment_action_required','invoice.voided','invoice.marked_uncollectible','charge.dispute.created','charge.refunded','radar.early_fraud_warning.created']},
  expectedEndpointUrl:'https://example.supabase.co/functions/v1/k/stripe-webhook'};
assert.deepEqual(billing.releaseChecks(inputs,config),[]);
assert.ok(billing.releaseChecks({...inputs,endpoint:{...inputs.endpoint,enabled_events:['checkout.session.completed','customer.subscription.updated']}},config).includes('webhook_events'));
assert.ok(billing.releaseChecks({...inputs,prices:{...inputs.prices,bingoo_pro:{...inputs.prices.bingoo_pro,tax_behavior:'unspecified'}}},config).includes('price_bingoo_pro'));
assert.ok(billing.releaseChecks({...inputs,portal:{...inputs.portal,features:{...inputs.portal.features,subscription_cancel:{enabled:false}}}},config).includes('portal'));
assert.ok(billing.releaseChecks({...inputs,account:{...inputs.account,charges_enabled:false}},config).includes('account'));
assert.ok(billing.releaseChecks({...inputs,endpoint:{...inputs.endpoint,url:'https://elsewhere.invalid'}},config).includes('webhook_endpoint'));
assert.ok(billing.releaseChecks({...inputs,endpoint:{...inputs.endpoint,livemode:false}},config).includes('webhook_endpoint'));
console.log('Bingoo V1 release checks OK');
