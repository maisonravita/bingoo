import { presenceReply } from "./mingoo-presence.ts";
import { auditReply, type StudioFix } from "./mingoo-audit.ts";
import { discover, registryReport, registryTarget } from "./mingoo-registry.ts";
import { admin, type Workspace } from "./core.ts";
import { blocked, salesDraft } from "./mingoo-sales.ts";
import { demoContent } from "./mingoo-demo.ts";

const help="Écris « Démo et offre pour NOM | OFFRE | 1 » ou remplace NOM par une activité et une ville, par exemple « restaurant à Lyon ». Utilise « Mon catalogue » pour retrouver tes tarifs.";
export function parseDemo(input:string){
  const m=input.trim().match(/^(?:prépare(?:-moi)? (?:une )?)?démo et (?:une )?offre pour ([^\n]+)$/iu);
  if(!m) return null;
  const [target,label,qty,...extra]=m[1].split("|").map(x=>x.trim());
  if(!target||target.length>150||/[\\%*_]/.test(target)||!label||label.length>160||!/^\d{1,4}$/.test(qty)||!Number(qty)||extra.length) return {error:help};
  return {target,label,qty:Number(qty)};
}
const display=(s:string)=>String(s||"").replace(/[<>\[\]*_\x60\\#\u202a-\u202e]/gu," ").replace(/\s+/gu," ").trim().slice(0,100);
async function download(w:string,u:string,html:string){
  const bytes=new TextEncoder().encode(html);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  const storage=admin.storage.from("mingoo-pj"),path=w+"/"+u+"/demos/"+hash+".txt";
  const {error}=await storage.upload(path,bytes,{contentType:"text/plain",upsert:false});
  if(error){
    const cached=await storage.download(path);
    if(!cached.data||await cached.data.text()!==html) throw error;
  }
  const link=await storage.createSignedUrl(path,600,{download:"demo-bingoo.html"});
  if(!link.data?.signedUrl) throw Error("link");
  return "[Télécharger la démo HTML]("+link.data.signedUrl+") · lien privé valable 10 minutes. Ouvre le fichier dans ton navigateur.";
}


const crm=(ws:Workspace)=>admin.from("prospects").select("id,name,activity,city,status,email,next_action_at,next_action").eq("workspace_id",ws.id)
      .in("status",["nouveau","pret","a_valider","envoye","repondu","rdv","client"]);

type DemoLead={id:string;name:string;activity:string;city:string|null};
async function prepareDemo(ws:Workspace,p:DemoLead,label:string,qty:number,user?:string){
  const draft=salesDraft(p.name,ws.catalog??[],ws.vat_rate,label,qty);
  if(!draft.startsWith("Proposition pour ")) return {reply:draft,creations:[]};
  const identity={name:display(p.name),activity:display(p.activity),city:display(p.city??"")};
  const {html,creation}=demoContent(identity);
  const resume="Démo et offre pour "+p.id+" | "+label+" | "+qty;
  let preview="Pour télécharger l’aperçu, écris « "+resume+" ».";
  if(user){
    try{preview=await download(ws.id,user,html);}
    catch{preview="Téléchargement indisponible. Le brief et le chiffrage sont conservés. Réessaie avec « "+resume+" ».";}
  }
  const reply=["Fiche CRM · "+[identity.name,identity.activity,identity.city].filter(Boolean).join(" · "),
    "Démo non officielle · "+preview,"Le bouton Studio lance une construction distincte. Rien n’est publié.",draft,
    "Pour enregistrer le brouillon, écris « Enregistrer devis pour "+p.id+" | "+label+" | "+qty+" »."].join("\n\n");
  return {reply,creations:[creation]};
}

const batchHelp="Écris « Prépare 3 démos et offres pour restaurant à Lyon | Site vitrine | 1 ». Choisis de 1 à 5 fiches CRM et une offre de ton catalogue.";
async function batch(ws:Workspace,input:string,user?:string,replay=false){
  const stop=(reply:string)=>({reply,creations:[]});
  if(!user||replay) return stop("Relance la commande directement pour préparer les démos privées.");
  const match=input.match(/^(?:prépare(?:-moi)? )?([1-5]) démos? et offres? pour (.+)$/iu);
  if(!match) return stop(batchHelp);
  const count=Number(match[1]);
  const cmd=parseDemo("Démo et offre pour "+match[2]);
  if(!cmd?.target||!cmd.label||!cmd.qty) return stop(batchHelp);
  const zone=cmd.target.match(/^(.+?) à (.+)$/iu);
  if(!zone||!zone[1].trim()||!zone[2].trim()) return stop(batchHelp);
  const check=salesDraft("prospect",ws.catalog??[],ws.vat_rate,cmd.label,cmd.qty);
  if(!check.startsWith("Proposition pour ")) return stop(check);

  const selected:DemoLead[]=[];
  const seen=new Set<string>();
  try {
    const {data,error}=await crm(ws).ilike("activity","%"+zone[1].trim()+"%").ilike("city",zone[2].trim())
      .order("score",{ascending:false,nullsFirst:false}).order("id").limit(15);
    if(error||!data) throw Error("CRM");
    // Finish eligibility checks before creating any private file.
    for(const p of data){
      const mail=p.email?.trim().toLowerCase();
      if(!p.id||!mail||!p.name?.trim()||!p.activity?.trim()||seen.has(mail)||seen.has(p.id)) continue;
      if(await blocked(ws.id,p,false)) continue;
      selected.push(p);
      seen.add(mail);
      seen.add(p.id);
      if(selected.length===count) break;
    }
  } catch {return stop("Vérification CRM indisponible. Aucune démo préparée.");}
  if(!selected.length) return stop("Aucune fiche éligible parmi les 15 premières correspondances du CRM.");
  const creations=[];
  const sections=[selected.length+" sur "+count+" · Fiches CRM retenues parmi les 15 premières correspondances. Aucun envoi ni publication."];
  for(const p of selected){
    const demo=await prepareDemo(ws,p,cmd.label,cmd.qty,user);
    creations.push(...demo.creations);
    sections.push(demo.reply);
  }
  return {reply:sections.join("\n\n---\n\n"),creations};
}

export async function commercialFlow(ws:Workspace,input:string,user?:string,allowRegistry=true){
  if(/^(?:prépare(?:-moi)? )?\d+ démos? et offres?\b/iu.test(input.trim())) return batch(ws,input.trim(),user,!allowRegistry);
  if(user){
    const creations:StudioFix[]=[];
    const audit=await auditReply(ws,user,input,allowRegistry,creations);
    if(audit!==null) return {reply:audit,creations};
    const presence=await presenceReply(ws.id,input,allowRegistry);
    if(presence!==null) return {reply:presence,creations:[]};
  }
  const search=input.trim().match(/^(?:trouve(?:-moi)? (?:des |les )?|cherche (?:des )?|nouveaux prospects pour )(.+ à .+?)[.!?]?$/iu);
  if(search&&user){
    const target=search[1].replace(/^prospects? (?:pour |dans |en )?/iu,"");
    if(!registryTarget(target)) return null;
    if(!allowRegistry) return {reply:"Relance la recherche directement pour confirmer l’utilisation du quota.",creations:[]};
    const found=await discover(ws.id,target);
    return {reply:found.error??(registryReport(found.leads)+"\n\nPour préparer une démo et un chiffrage interne, écris « Démo et offre pour "+target+" #"+found.leads[0].siret+" | OFFRE | 1 ». Remplace OFFRE par une prestation de ton catalogue. Pour vérifier une présence numérique, écris « Présence de "+target+" #"+found.leads[0].siret+" ». Chaque vérification publique utilise une recherche et peut décompter une lecture de site."),creations:[]};
  }
  const cmd=parseDemo(input);
  if(!cmd) return null;
  const stop=(reply:string)=>({reply,creations:[]});
  if(!cmd.target||!cmd.label||!cmd.qty) return stop(help);
  const {target,label,qty}=cmd;
  try {
    const query=()=>crm(ws);
    const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(target);
    let result=await (uuid?query().eq("id",target):query().ilike("name",target)).order("id").limit(6);
    if(result.error) throw result.error;
    const zone=target.match(/^(.+?) à (.+)$/i);
    if(!result.data?.length&&zone){
      result=await query().ilike("activity","%"+zone[1]+"%").ilike("city",zone[2]).order("score",{ascending:false,nullsFirst:false}).order("id").limit(6);
      if(result.error) throw result.error;
    }
    if(!result.data?.length&&zone&&user&&registryTarget(target)){
      if(!allowRegistry) return stop("Relance la commande directement pour confirmer la recherche publique.");
      const check=salesDraft("prospect",ws.catalog??[],ws.vat_rate,label,qty,true);
      if(!check.startsWith("Proposition pour ")) return stop(check);
      const found=await discover(ws.id,target);
      if(found.error||!found.leads.length) return stop(found.error||"Aucune nouvelle piste.");
      const lead=found.leads[0];
      const {html,creation}=demoContent({name:lead.name,city:lead.city,activity:lead.activity});
      const resume="Démo et offre pour "+target.replace(/ #\d{14}$/,"")+" #"+lead.siret+" | "+label+" | "+qty;
      let link;
      try{link=await download(ws.id,user,html);}
      catch{link="Aperçu indisponible. Le brief Studio et le chiffrage restent disponibles.";}
      return {creations:[creation],reply:[registryReport(found.leads),
        "Démo non officielle pour "+lead.name+" · "+link,
        salesDraft(lead.name,ws.catalog??[],ws.vat_rate,label,qty,true),
        "Usage interne. Vérifie le besoin, le contact et les oppositions avant toute démarche. Aucun import, envoi ni publication.",
        "Pour reprendre ou changer le SIRET · « "+resume+" ». Chaque consultation du registre utilise le quota de recherche."
      ].join("\n\n")};
    }
    const candidates=[];
    for(const p of result.data??[]) {
      if(!p.name||!p.activity||await blocked(ws.id,p,false)) continue;
      candidates.push(p);
    }
    if(!candidates.length) return stop("Aucun prospect exploitable dans les six premières fiches du CRM. Vérifie le nom, l’activité, l’adresse et les oppositions.");
    if(candidates.length>1) return stop("Plusieurs fiches correspondent. Reprends la commande avec l’identifiant choisi à la place du nom.\n"+candidates.map(p=>[display(p.name),display(p.city),p.id].join(" · ")).join("\n"));
    const p=candidates[0];
    return prepareDemo(ws,p,label,qty,user);
  } catch{return stop("Lecture CRM incomplète. Aucun envoi ni publication. Réessaie dans un instant.");}
}
