// Prix TTC au mois, identifiants Stripe dédiés; jamais les tarifs historiques.
export const OFFERS = Object.freeze({bingoo_pro: { label:'Bingoo Pro', cents:1999 }, bingoo_build:{label:'Bingoo Build',cents:3999}});
export function available(c) {
  return c.enabled === true && ['test','live'].includes(c.mode) && /^(sk|rk)_(test|live)_/.test(c.secret ?? '') && c.secret.split('_')[1] === c.mode && /^whsec_/.test(c.webhook ?? '') && Object.keys(OFFERS).every(k=>/^price_[A-Za-z0-9_]+$/.test(c.prices?.[k] ?? '')) && c.prices.bingoo_pro !== c.prices.bingoo_build;
}
export function validPrice(plan,p,c,{historical=false}={}) {
  return Object.hasOwn(OFFERS,plan) && p?.id === c.prices?.[plan] && (historical || p.active === true) && p.currency === 'eur' && p.unit_amount === OFFERS[plan].cents && p.recurring?.interval === 'month' && p.recurring?.interval_count === 1 && p.tax_behavior === 'inclusive' && p.livemode === (c.mode === 'live');
}
export function subscriptionState(ws,s,c,now=Date.now()) {
  const plan=s?.metadata?.plan, lines=s?.items?.data;
  if(ws?.bingoo_generation !== 'v1' || s?.metadata?.bingoo_billing !== 'v1' || s.metadata.workspace_id !== ws.id || !ws.stripe_customer || ws.stripe_customer !== s.customer || !/^sub_/.test(s.id ?? '') || s.livemode !== (c.mode === 'live') || lines?.length !== 1 || lines[0].quantity !== 1 || !validPrice(plan,lines[0].price,c,{historical:true})) return null;
  if(ws.stripe_subscription && ws.stripe_subscription !== s.id && !['canceled','incomplete_expired'].includes(ws.plan_status)) return null;
  const end=Number(lines[0].current_period_end ?? s.current_period_end) * 1000;
  const period_end=Number.isFinite(end) && end>0 && end<8.64e15 ? new Date(end).toISOString() : null;
  let status=['active','trialing','incomplete','incomplete_expired','past_due','canceled','unpaid','paused'].includes(s.status) ? s.status : 'incomplete';
  if(s.pause_collection && status==='active')status='paused';
  if(status==='active' && (!(end>now) || s.latest_invoice?.status !== 'paid' || !(s.latest_invoice.amount_paid>0) || s.latest_invoice.currency!=='eur'))status='incomplete';
  return {plan,plan_status:status,period_end, stripe_subscription:s.id, stripe_customer:s.customer, periode:'mois',trial_ends:null,pack_ends:null};
}
export function eventSubscription(ev) {
  const o=ev?.data?.object??{};
  let sub=null;
  if(['customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','customer.subscription.paused','customer.subscription.resumed'].includes(ev.type))sub=o.id;
  else if(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed'].includes(ev.type)&&o.mode==='subscription')sub=o.subscription;
  else if(['invoice.paid','invoice.payment_failed','invoice.payment_action_required','invoice.voided','invoice.marked_uncollectible'].includes(ev.type))sub=o.parent?.subscription_details?.subscription??o.subscription;
  return typeof sub==='string' && /^sub_/.test(sub) ? sub : null;
}


// Vérification non mutante du compte et de la configuration avant une ouverture commerciale.
// La présence des événements ne prouve pas leur traitement : tester aussi les handlers.
export const RELEASE_EVENTS = Object.freeze([
  'checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed',
  'customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','customer.subscription.paused','customer.subscription.resumed',
  'invoice.paid','invoice.payment_failed','invoice.payment_action_required','invoice.voided','invoice.marked_uncollectible',
  'charge.dispute.created','charge.refunded','radar.early_fraud_warning.created'
]);
export function releaseChecks({account,prices,portal,endpoint,expectedEndpointUrl},c) {
  const issues=[];
  if(account?.charges_enabled!==true||account.details_submitted!==true||account.payouts_enabled!==true)issues.push('account');
  for(const plan of Object.keys(OFFERS))if(!validPrice(plan,prices?.[plan],c))issues.push('price_'+plan);
  const f=portal?.features;
  if(portal?.active!==true||portal.livemode!==(c.mode==='live')||f?.subscription_cancel?.enabled!==true||f.subscription_cancel.mode!=='at_period_end'||f?.subscription_update?.enabled!==false||f?.invoice_history?.enabled!==true||f?.payment_method_update?.enabled!==true)issues.push('portal');
  if(!expectedEndpointUrl||endpoint?.url!==expectedEndpointUrl||endpoint.status!=='enabled'||endpoint.livemode!==(c.mode==='live'))issues.push('webhook_endpoint');
  const events=new Set(endpoint?.enabled_events??[]);
  if(!RELEASE_EVENTS.every(x=>events.has(x)))issues.push('webhook_events');
  return issues;
}


export const RISK_EVENTS=Object.freeze(['charge.refunded','charge.dispute.created','radar.early_fraud_warning.created']);
export function riskHold(ev) {
  const o=ev?.data?.object??{};
  return ev?.type==='charge.dispute.created'||(ev?.type==='charge.refunded'&&Number(o.amount)>0&&Number(o.amount_refunded)>=Number(o.amount));
}
export async function resolveRiskSubscriptions(ev,get) {
  if(!RISK_EVENTS.includes(ev?.type))return [];
  const o=ev.data?.object??{};
  let pi=o.payment_intent;
  const charge=ev.type==='charge.refunded'?o.id:o.charge;
  if(!pi&&typeof charge==='string'&&/^ch_[A-Za-z0-9_]+$/.test(charge))pi=(await get('charges/'+charge)).payment_intent;
  if(typeof pi!=='string'||!/^pi_[A-Za-z0-9_]+$/.test(pi))return [];
  const invoices=new Set(), subs=new Set(), pages=new Set();
  const params=new URLSearchParams({'payment[type]':'payment_intent','payment[payment_intent]':pi,status:'paid',limit:'100'});
  for(;;){
    const p=await get('invoice_payments?'+params);
    if(!Array.isArray(p.data))throw Error('Liste des paiements de facture invalide');
    for(const v of p.data)if(typeof v.invoice==='string'&&/^in_[A-Za-z0-9_]+$/.test(v.invoice))invoices.add(v.invoice);
    if(!p.has_more)break;
    const after=p.data.at(-1)?.id;
    if(!after||pages.has(after))throw Error('Pagination des factures Stripe invalide');
    pages.add(after);params.set('starting_after',after);
  }
  for(const id of invoices){
    const inv=await get('invoices/'+id);
    const sub=inv.parent?.type==='subscription_details'?inv.parent.subscription_details?.subscription:null;
    if(typeof sub==='string'&&/^sub_[A-Za-z0-9_]+$/.test(sub))subs.add(sub);
  }
  return [...subs];
}
