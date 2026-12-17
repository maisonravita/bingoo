import { admin, env, alerteJean, type Workspace } from "./core.ts";
import { HttpError } from "./http.ts";
import { OFFERS, available, validPrice, subscriptionState, eventSubscription, RISK_EVENTS, riskHold, resolveRiskSubscriptions } from "./bingoo-v1-billing.mjs";

function config() {
  return {enabled:env("BINGOO_V1_BILLING_ENABLED")==="true",mode:env("BINGOO_V1_STRIPE_MODE"),
    secret:env("STRIPE_SECRET_KEY"),webhook:env("STRIPE_WEBHOOK_SECRET"),
    prices:{bingoo_pro:env("BINGOO_V1_STRIPE_PRICE_PRO"),bingoo_build:env("BINGOO_V1_STRIPE_PRICE_BUILD")},
    portal:env("BINGOO_V1_STRIPE_PORTAL_CONFIGURATION")};
}
async function stripe(c: ReturnType<typeof config>, path: string, method="GET", body?: Record<string,string>, idempotency?: string) {
  const res=await fetch("https://api.stripe.com/v1/"+path,{method,headers:{Authorization:"Bearer "+c.secret,"Content-Type":"application/x-www-form-urlencoded","Stripe-Version":"2025-03-31.basil",...(idempotency?{"Idempotency-Key":idempotency}:{})},body:method==="POST"?new URLSearchParams(body??{}):undefined});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new HttpError(502,"Stripe est momentanément indisponible. Réessaie.");
  return data;
}
export async function offersV1(ws: Workspace) {
  const c=config();
  if(ws.bingoo_generation!=="v1"||!available(c)||!/^bpc_/.test(c.portal))return {payments:false,plans:[]};
  const prices=await Promise.all(Object.entries(c.prices).map(async([k,id])=>[k,await stripe(c,"prices/"+id)] as const));
  const portal=await stripe(c,"billing_portal/configurations/"+c.portal);
  if(!portal.active||portal.features?.subscription_cancel?.enabled!==true||portal.features?.subscription_update?.enabled===true)return {payments:false,plans:[]};
  if(!prices.every(([k,p])=>validPrice(k,p,c)))return {payments:false,plans:[]};
  return {payments:true,plans:Object.entries(OFFERS).map(([key,o])=>({key,label:o.label,price:o.cents/100,periodes:[{key:"mois",mois:1,parMois:o.cents/100}]}))};
}
export async function checkoutV1(ws: Workspace,userId:string,role:string,plan:string) {
  if(role!=="owner"||ws.bingoo_generation!=="v1")throw new HttpError(403,"Seul le propriétaire de cet espace peut souscrire.");
  if(!Object.hasOwn(OFFERS,plan))throw new HttpError(400,"Formule inconnue.");
  if(!(await offersV1(ws)).payments)throw new HttpError(503,"Les nouveaux abonnements ne sont pas encore ouverts.");
  const c=config();
  let customer=ws.stripe_customer;
  if(!customer){
    const u=await admin.auth.admin.getUserById(userId);
    if(u.error||!u.data.user)throw new HttpError(503,"Compte indisponible.");
    // Création stable même si deux requêtes arrivent en même temps.
    const cust=await stripe(c,"customers","POST",{"metadata[workspace_id]":ws.id,email:u.data.user.email??""},"bingoo-v1-customer-"+ws.id);
    customer=cust.id;
    const {error}=await admin.from("workspaces").update({stripe_customer:customer}).eq("id",ws.id).eq("bingoo_generation","v1");
    if(error)throw new HttpError(503,"Client Stripe non enregistré.");
  }
  const subs=await stripe(c,"subscriptions?customer="+encodeURIComponent(customer)+"&status=all&limit=100");
  if(subs.has_more||subs.data?.some((s:any)=>!["canceled","incomplete_expired"].includes(s.status)))throw new HttpError(409,"Un abonnement existe déjà. Gère-le depuis Facturation.");
  const {data:r,error}=await admin.rpc("bingoo_v1_reserve_checkout",{p_ws:ws.id,p_plan:plan});
  if(error||!r?.token)throw new HttpError(409,"Un paiement est déjà en cours. Reprends-le ou réessaie plus tard.");
  const metadata={workspace_id:ws.id,plan,bingoo_billing:"v1",checkout_token:r.token};
  const payload:Record<string,string>={mode:"subscription",customer,locale:"fr","line_items[0][price]":c.prices[plan as keyof typeof c.prices],"line_items[0][quantity]":"1",billing_address_collection:"required","customer_update[address]":"auto","customer_update[name]":"auto",
    expires_at:String(Math.floor(Date.parse(r.expires_at)/1000)),
    success_url:"https://bingoo.fr/#/explorer/bureau?paiement=attente",cancel_url:"https://bingoo.fr/#/explorer/bureau?paiement=annule"};
  for(const [k,v] of Object.entries(metadata)){payload["metadata["+k+"]"]=String(v);payload["subscription_data[metadata]["+k+"]"]=String(v);}
  const s=await stripe(c,"checkout/sessions","POST",payload,"bingoo-v1-checkout-"+r.token);
  if(s.status!=="open"||typeof s.url!=="string"||!s.url.startsWith("https://checkout.stripe.com/"))throw new HttpError(409,"Paiement déjà finalisé ou expiré.");
  return {url:s.url};
}
export async function portalV1(ws: Workspace,role:string) {
  if(role!=="owner"||ws.bingoo_generation!=="v1"||!ws.stripe_customer)throw new HttpError(403,"Facturation indisponible.");
  const c=config();
  if(!c.secret||!/^bpc_/.test(c.portal))throw new HttpError(503,"Portail de facturation non configuré.");
  const p=await stripe(c,"billing_portal/configurations/"+c.portal);
  if(!p.active||p.features?.subscription_cancel?.enabled!==true||p.features?.subscription_update?.enabled===true)throw new HttpError(503,"Portail de facturation non configuré.");
  const s=await stripe(c,"billing_portal/sessions","POST",{customer:ws.stripe_customer,configuration:c.portal,return_url:"https://bingoo.fr/#/abonnement",locale:"fr"});
  return {url:s.url};
}
// Le webhook historique appelle cette fonction seulement APRÈS vérification HMAC.
// Une livraison ancienne relit Stripe; la réservation et la date d'observation empêchent une écriture obsolète.
export async function webhookV1(ev:any,wsId:string):Promise<object|null>{
  const obj=ev.data?.object??{};
  const {data:w,error}=wsId?await admin.from("workspaces").select("*").eq("id",wsId).maybeSingle():{data:null,error:null};
  if(error)throw new HttpError(503,"Facturation indisponible.");
  if(w?.bingoo_generation!=="v1")return obj.metadata?.bingoo_billing==="v1"?{skipped:"espace V1 absent"}:null;
  const c=config();
  if(!c.secret || !["test","live"].includes(c.mode)||ev.livemode!==(c.mode==="live"))return {skipped:"mode Stripe incorrect"};
  const subId=eventSubscription(ev);
  if(!subId)return {skipped:"événement hors abonnement V1"};
  const observed=new Date().toISOString();
  const sub=await stripe(c,"subscriptions/"+subId+"?expand%5B%5D=latest_invoice");
  const state=subscriptionState(w,sub,c);
  if(!state||!sub.metadata?.checkout_token)return {skipped:"contrat V1 non reconnu"};
  const {data,error:err}=await admin.rpc("bingoo_v1_apply_subscription",{p_ws:w.id,p_token:sub.metadata.checkout_token,p_observed:observed,p_state:state});
  if(err)throw new HttpError(503,"Synchronisation Stripe à réessayer.");
  return {ok:true,applied:data===true};
}


// Appelé après la vérification de signature, avant la résolution historique du
// client : les événements de litige/alerte ne contiennent pas toujours le client.
export async function webhookRiskV1(ev:any):Promise<object|null>{
  if(!RISK_EVENTS.includes(ev?.type))return null;
  const c=config();
  if(!c.secret||!["test","live"].includes(c.mode)||ev.livemode!==(c.mode==="live"))return null;
  const subs=await resolveRiskSubscriptions(ev,(path:string)=>stripe(c,path));
  let recorded=0;
  for(const id of subs){
    const sub=await stripe(c,"subscriptions/"+id+"?expand%5B%5D=latest_invoice");
    if(sub.metadata?.bingoo_billing!=="v1"||!sub.customer||!sub.metadata?.checkout_token)continue;
    const {data:w,error}=await admin.from("workspaces").select("*").eq("stripe_customer",sub.customer).eq("bingoo_generation","v1").maybeSingle();
    if(error)throw new HttpError(503,"Synchronisation Stripe à réessayer.");
    if(!w||!subscriptionState(w,sub,c))continue;
    const {data,error:err}=await admin.rpc("bingoo_v1_mark_risk",{
      p_ws:w.id,p_token:sub.metadata.checkout_token,p_event:ev.id,p_customer:sub.customer,p_sub:sub.id,p_kind:ev.type,p_hold:riskHold(ev)
    });
    if(err)throw new HttpError(503,"Signal de risque Stripe à réessayer.");
    if(data===true){
      recorded++;
      await alerteJean("Bingoo V1 : signal de risque Stripe", "Type : "+ev.type+" ; référence "+ev.id+" ; abonnement "+sub.id+". Vérifier dans Stripe avant toute remise en service.").catch(()=>{});
    }
  }
  return recorded?{ok:true,recorded}:null;
}
