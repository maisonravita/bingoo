import assert from 'node:assert/strict';
import * as billing from '../supabase/functions/_shared/bingoo-v1-billing.mjs';
const calls=[];
const get=async path=>{
 calls.push(path);
 if(path==='charges/ch_a')return {id:'ch_a',payment_intent:'pi_a'};
 if(path.startsWith('invoice_payments?')){
   const p=new URLSearchParams(path.split('?')[1]);assert.equal(p.get('payment[type]'),'payment_intent');assert.equal(p.get('payment[payment_intent]'),'pi_a');assert.equal(p.get('status'),'paid');
   return p.get('starting_after')?{data:[{id:'inpay_b',invoice:'in_b'}],has_more:false}:{data:[{id:'inpay_a',invoice:'in_a'}],has_more:true};
 }
 if(path==='invoices/in_a')return {id:'in_a',parent:{type:'subscription_details',subscription_details:{subscription:'sub_a'}}};
 if(path==='invoices/in_b')return {id:'in_b',parent:{type:'quote_details'}};
 throw Error('unexpected '+path);
};
const refund={type:'charge.refunded',data:{object:{id:'ch_a',payment_intent:'pi_a',amount:3999,amount_refunded:3999}}};
assert.deepEqual(await billing.resolveRiskSubscriptions(refund,get),['sub_a']);
assert.equal(billing.riskHold(refund),true);
assert.equal(billing.riskHold({...refund,data:{object:{amount:3999,amount_refunded:1000}}}),false);
const dispute={type:'charge.dispute.created',data:{object:{charge:'ch_a',payment_intent:null}}};
assert.deepEqual(await billing.resolveRiskSubscriptions(dispute,get),['sub_a']);
assert.ok(calls.includes('charges/ch_a'));
assert.equal(billing.riskHold(dispute),true);
assert.equal(billing.riskHold({type:'radar.early_fraud_warning.created'}),false);
assert.deepEqual(await billing.resolveRiskSubscriptions({type:'invoice.paid'},get),[]);
console.log('Bingoo risk events routing OK');
