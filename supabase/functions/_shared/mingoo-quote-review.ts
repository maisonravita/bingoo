import { admin, type Workspace } from "./core.ts";
import { quotePDF } from "./mingoo-quote-pdf.ts";

async function sha(value:string|Uint8Array){
  const bytes=typeof value==="string"?new TextEncoder().encode(value):new Uint8Array(value);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
}
export async function quoteRow(ws:Workspace,pid:string,item:Workspace["catalog"][number],qty:number,day:string){
  const line={label:item.label,unit:item.unit||"",price:item.price,qty};
  const hash=await sha(JSON.stringify([ws.id,pid,line,ws.vat_rate,day]));
  const id=[hash.slice(0,8),hash.slice(8,12),"5"+hash.slice(13,16),"a"+hash.slice(17,20),hash.slice(20,32)].join("-");
  return {id,workspace_id:ws.id,prospect_id:pid,number:"MS-"+hash.slice(0,16).toUpperCase(),title:item.label,
    lines:[line],recurring:/mois|mensuel/i.test(line.unit),vat_rate:ws.vat_rate,total_ht:Math.round(item.price*100)*qty/100,status:"brouillon"};
}
export function reviewCommand(text:string){
  const m=text.trim().match(/^(PDF|Valider) devis (MS-[a-f0-9]{16})(?: ([a-f0-9]{12}))?$/i);
  if(!m||!!m[3]!== (m[1].toLowerCase()==="valider")) return null;
  return {number:m[2].toUpperCase(),code:m[3]?.toLowerCase()};
}
export async function saveQuote(ws:Workspace,pid:string,item:Workspace["catalog"][number],qty:number){
  const row=await quoteRow(ws,pid,item,qty,new Date().toISOString().slice(0,10));
  const {error}=await admin.from("quotes").insert(row);
  if(error&&error.code!=="23505") throw error;
  const {data}=await admin.from("quotes").select("number,status").eq("workspace_id",ws.id).eq("id",row.id).eq("prospect_id",pid).single();
  if(!data||data.number!==row.number) throw Error("quote");
  if(data.status!=="brouillon") return "Devis déjà enregistré · "+data.number+" · "+data.status;
  return (error?"Brouillon déjà enregistré":"Brouillon enregistré dans le CRM")+" · "+row.number+". Aucun envoi. Pour le relire, écris « PDF devis "+row.number+" ».";
}
type Buyer={id:string;name:string;email:string;status:string;next_action_at:string|null;next_action:string|null;city:string;address:string;postal_code:string};
export async function reviewQuote(ws:Workspace,user:string,cmd:{number:string;code?:string},blocked:(w:string,p:Buyer,f:boolean)=>Promise<boolean>){
  const {data:q,error}=await admin.from("quotes").select("id,number,title,status,lines,notes,vat_rate,total_ht,recurring,valid_until,created_at,prospect_id")
    .eq("workspace_id",ws.id).eq("number",cmd.number).eq("status","brouillon").single();
  if(error||!q) return "Brouillon introuvable ou ambigu dans cet espace.";
  const {data:p}=await admin.from("prospects").select("id,name,email,status,next_action_at,next_action,city,address,postal_code")
    .eq("workspace_id",ws.id).eq("id",q.prospect_id).single();
  if(!p||!p.name||await blocked(ws.id,p,false)) return "Validation bloquée. Vérifie le destinataire, les réponses et les oppositions.";
  const l=q.lines?.[0],rate=q.vat_rate;
  if(q.lines?.length!==1||q.notes||!l?.label||q.title!==l.label||!Number.isInteger(l.qty)||l.qty<1||l.qty>9999||
     ![rate,l.price].every(n=>Number.isFinite(n)&&n>=0&&Math.abs(n*100-Math.round(n*100))<0.00001)||
     rate>100||l.price>100000000||Math.round(l.price*100)*l.qty/100!==q.total_ht||
     (q.valid_until&&q.valid_until<new Date().toISOString().slice(0,10))) return "Vérifie les lignes, les conditions, la validité et les montants dans le CRM.";
  const seller=ws.legal_name||ws.name;
  if(!seller||/[\r\n]/.test(seller+l.label)||/[<>,;\s]/.test(p.email)) return "Vérifie les coordonnées et le libellé.";
  let bytes:Uint8Array;
  try {
    bytes=quotePDF({number:q.number,date:new Date(q.created_at).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"}),
      seller:[seller,ws.postal_address,ws.siret?"SIRET "+ws.siret:"",ws.sender_email],
      buyer:[p.name,p.address,[p.postal_code,p.city].filter(Boolean).join(" ")],label:l.label,unit:l.unit,qty:l.qty,price:l.price,rate,monthly:q.recurring,until:q.valid_until});
  }catch{return "Le texte dépasse le format A4 ou contient des caractères non pris en charge. Aucun PDF tronqué ne sera fourni.";}
  const message=["À : "+p.email,"Objet : Devis "+q.number+" — "+l.label,"","Bonjour,","Vous trouverez en pièce jointe notre proposition pour "+l.label+". Souhaitez-vous en discuter ?","Bien cordialement,",seller].join("\n");
  const file=await sha(bytes),digest=await sha(JSON.stringify([file,message,p.id,ws.id,user]));
  const reviews=admin.from("mingoo_quote_reviews_v2");
  if(cmd.code){
    const now=new Date().toISOString();
    const {data,error}=await reviews.update({approved_at:now}).eq("workspace_id",ws.id).eq("user_id",user).eq("quote_id",q.id)
      .eq("digest",digest).eq("code",cmd.code).is("approved_at",null).gt("expires_at",now).select("quote_id").maybeSingle();
    if(error) throw error;
    return data?"Validation enregistrée pour "+q.number+" et "+p.email+". Envoi manuel uniquement. Aucun message envoyé.":"Code expiré, déjà utilisé ou document modifié. Redemande « PDF devis "+q.number+" ».";
  }
  const path=ws.id+"/"+user+"/devis/"+file+"/"+q.number+".pdf";
  const storage=admin.storage.from("mingoo-pj");
  const upload=await storage.upload(path,bytes,{contentType:"application/pdf",upsert:false});
  if(upload.error){
    const existing=await storage.download(path);
    if(!existing.data||await sha(new Uint8Array(await existing.data.arrayBuffer()))!==file) throw upload.error;
  }
  const link=await storage.createSignedUrl(path,600,{download:q.number+".pdf"});
  if(!link.data?.signedUrl) throw Error("pdf");
  const code=crypto.randomUUID().replaceAll("-","").slice(0,12);
  const review=await reviews.upsert({workspace_id:ws.id,user_id:user,quote_id:q.id,digest,code,
    expires_at:new Date(Date.now()+600000).toISOString(),approved_at:null},{onConflict:"workspace_id,user_id,quote_id"});
  if(review.error) throw review.error;
  return "PDF privé · lien valable 10 minutes\n"+link.data.signedUrl+"\n\n"+message+"\n\nRelis le PDF et vérifie les conditions et le destinataire. Pour valider cet envoi manuel sous 10 minutes, écris « Valider devis "+q.number+" "+code+" ». Aucun envoi automatique.";
}
