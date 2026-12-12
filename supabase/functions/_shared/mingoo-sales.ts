import { reviewCommand, reviewQuote, saveQuote } from "./mingoo-quote-review.ts";
import { admin, type Workspace } from "./core.ts";

const help="Écris « Mes relances », « Suivi de NOM », « Mon catalogue » ou « Devis pour NOM | OFFRE | QUANTITÉ ».";
const stages=["envoye","repondu","rdv"];
type Prospect={id:string;name:string;status:string;email:string|null;next_action_at:string|null;next_action:string|null;city:string|null};
const clean=(s:string|null)=>String(s??"").replace(/[<>\[\]*_\x60\\#\u202a-\u202e]/gu," ").replace(/\s+/gu," ").trim().slice(0,160);
const money=(c:number)=>(c/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
const valid=(n:number)=>Number.isFinite(n)&&n>=0&&n<=100000000&&Math.abs(n*100-Math.round(n*100))<0.00001;
const key=(s:string)=>s.trim().toLowerCase();
export function salesCommand(input:string) {
  const text=input.trim();
  if(/^(?:bingoo sales|mingoo sales)$/iu.test(text)) return {op:"help"};
  if(/^(?:mes relances|prépare mes relances|qui dois-je relancer)(?: du jour| aujourd’hui| aujourd'hui)?[.!?]?$/iu.test(text)) return {op:"due"};
  if(/^mon catalogue$/iu.test(text)) return {op:"catalog"};
  const match=text.match(/^(suivi de|(?:prépare (?:un |une )?)?(?:devis|proposition(?: commerciale)?) pour) ([^\n]+)$/iu);
  if(!match) return null;
  const [name,label,q,...rest]=match[2].split("|").map(s=>s.trim());
  if(!name||rest.length) return {op:"help"};
  if(key(match[1])==="suivi de") return label===undefined?{op:"track",name}:{op:"help"};
  if(!label||!q||!/^\d{1,4}$/.test(q)||!Number(q)) return {op:"help"};
  return {op:"quote",name,label,qty:Number(q)};
}

export function salesDraft(name:string,catalog:Workspace["catalog"],rate:number,label:string,qty:number,internal=false) {
  const matches=catalog.filter(i=>i?.label&&key(i.label)===key(label));
  if(matches.length!==1) return "Offre absente ou ambiguë. Vérifie « Mon catalogue ».";
  const item=matches[0];
  if(!valid(item.price)||!valid(rate)||rate>100||!Number.isInteger(qty)||qty<1||qty>9999)
    return "Vérifie le prix HT, le taux de TVA et la quantité avant de chiffrer.";
  const price=Math.round(item.price*100),ht=price*qty;
  const tax=Number((BigInt(ht)*BigInt(Math.round(rate*100))+BigInt(5000))/BigInt(10000));
  const lines=[
    "Proposition pour "+clean(name)+" · Brouillon à valider",
    "Besoin à confirmer avec le prospect. Offre proposée — "+clean(item.label)+".",
    "Devis indicatif · "+qty+" × "+money(price)+" HT"+(item.unit?" (unité catalogue : "+clean(item.unit)+")":""),
    "Total HT "+money(ht)+" · TVA "+rate+" % "+money(tax)+" · TTC "+money(ht+tax),
    "Bonjour, je vous propose "+clean(item.label)+" pour "+money(ht)+" HT. Est-ce que cette offre correspond à vos priorités ? Je peux préciser le périmètre et le calendrier avec vous.",
    "Avant envoi, vérifie le destinataire, les prestations incluses, la durée et les conditions de paiement. Aucun devis enregistré ni message envoyé."
  ];
  return (internal?lines.slice(0,4):lines).join("\n\n");
}

export async function blocked(w:string,p:Prospect,follow:boolean) {
  const mail=p.email?.trim().toLowerCase();
  if(!mail||!/^\S+@\S+\.\S+$/.test(mail)||!(follow?stages:[...stages,"client","nouveau","pret","a_valider"]).includes(p.status)) return true;
  const literal=mail.replace(/[\\%_]/g,"\\$&");
  const checks=await Promise.all([
    admin.from("suppressions").select("email").eq("email",mail).limit(1),
    admin.from("prospects").select("id").eq("workspace_id",w).eq("status","refus").ilike("email",literal).limit(1),
    ...["prospect_id","from_email"].map(field=>{
      let query=admin.from("replies").select("id").eq("workspace_id",w);
      query=field==="prospect_id"?query.eq(field,p.id):query.ilike(field,literal);
      return query.or(follow?"class.in.(stop,pas_interesse),handled.eq.false":"class.in.(stop,pas_interesse)").limit(1);
    })
  ]);
  if(checks.some(x=>x.error||!x.data)) throw new Error("sales checks");
  return checks.some(x=>x.data?.length);
}

export async function salesReply(ws:Workspace,input:string,direct?:{user:string;replay:boolean}) {
  const review=reviewCommand(input),save=/^enregistrer (?:un )?devis pour /iu.test(input.trim());
  if(review||save){
    if(!direct||direct.replay) return "Écris directement la commande dans le chat pour gérer un devis.";
    if(review){
      try{return await reviewQuote(ws,direct.user,review,blocked);}catch{return "Impossible de vérifier le PDF ou sa validation. Consulte le suivi avant de réessayer.";}
    }
    input=input.trim().replace(/^enregistrer (?:un )?/iu,"");
  }
  const cmd=salesCommand(input);
  if(!cmd) return null;
  const catalog=ws.catalog??[];
  if(cmd.op==="help") return help;
  if(cmd.op==="catalog") return catalog.slice(0,40).map(i=>clean(i.label)+" · "+(valid(i.price)?money(Math.round(i.price*100))+" HT":"prix à vérifier")+" "+clean(i.unit)).join("\n")||"Catalogue vide. Renseigne tes tarifs avant de chiffrer.";
  try {
    let q=admin.from("prospects").select("id,name,city,email,status,next_action_at,next_action").eq("workspace_id",ws.id);
    if(cmd.op==="due") {
      const today=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});
      const {data,error}=await q.in("status",stages).lte("next_action_at",today).order("next_action_at").order("id").limit(20);
      if(error) throw error;
      const seen=new Set<string>(),out:string[]=[];
      for(const p of (data??[]) as Prospect[]){
        const email=p.email?.trim().toLowerCase();
        if(!email||seen.has(email)||!p.name) continue;
        seen.add(email);
        const task=clean(p.next_action);
        if(!/^(relanc|vérifier qu.il a répondu|reprendre contact)/iu.test(task)||await blocked(ws.id,p,true)) continue;
        out.push(clean(p.name)+" · "+p.next_action_at+" · "+task+"\nBonjour, je reviens vers vous au sujet de "+clean(p.name)+". Souhaitez-vous poursuivre notre échange ou préférez-vous que je clôture le suivi ?\nVérifie le destinataire sur la fiche avant envoi.");
        if(out.length===3) break;
      }
      return out.length?"Relances à valider · Aucun envoi\n\n"+out.join("\n\n"):"Aucune relance prête parmi les 20 premières échéances. Vérifie les réponses et les tâches dans les prospects.";
    }
    if(!cmd.name||cmd.name.includes("*")) return help;
    q=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(cmd.name)?q.eq("id",cmd.name):q.ilike("name",cmd.name.replace(/[\\%_*]/g,"\\$&"));
    const {data,error}=await q.limit(5);
    if(error) throw error;
    if(!data?.length) return "Prospect introuvable dans cet espace. Vérifie son nom exact.";
    if(data.length!==1) return "Précise la fiche avec son identifiant à la place du nom.\n"+data.map((p:Prospect)=>[clean(p.name),clean(p.city),p.id].join(" · ")).join("\n");
    const p=data[0] as Prospect;
    if(p.id!==cmd.name && key(p.name)!==key(cmd.name)) return "Vérifie le nom exact du prospect.";
    if(cmd.op==="quote"){
      if(await blocked(ws.id,p,false)) return "Brouillon bloqué. Vérifie le statut, l’adresse et les oppositions sur la fiche.";
      const draft=salesDraft(p.name,catalog,ws.vat_rate,cmd.label!,cmd.qty!);
      if(!draft.startsWith("Proposition pour ")) return draft;
      if(save) return await saveQuote(ws,p.id,catalog.find(i=>key(i.label)===key(cmd.label!))!,cmd.qty!);
      return draft+"\nPour enregistrer ce brouillon, écris « Enregistrer devis pour "+p.id+" | "+cmd.label+" | "+cmd.qty+" ».";
    }
    const result=await admin.from("quotes").select("number,status,total_ht,created_at").eq("workspace_id",ws.id).eq("prospect_id",p.id).order("created_at",{ascending:false}).limit(3);
    if(result.error) throw result.error;
    return [clean(p.name)+" · "+p.status, [p.next_action_at,clean(p.next_action)].filter(Boolean).join(" · ")||"Aucune prochaine action renseignée.",
      ...(result.data?.length?result.data.map((d:{number:string;status:string;total_ht:number})=>clean(d.number)+" · "+d.status+" · "+(valid(d.total_ht)?money(Math.round(d.total_ht*100))+" HT":"montant à vérifier")):["Aucun devis enregistré."])].join("\n");
  } catch {if(save) return "Enregistrement non confirmé. Consulte le suivi du prospect avant de réessayer.";return "Lecture commerciale incomplète. Aucun brouillon préparé. Réessaie dans un instant.";}
}
