import { admin, quota } from "./core.ts";
import { findSite } from "./deep.ts";
import { safeFetchText } from "./safefetch.ts";
import { discover } from "./mingoo-registry.ts";
import { pageReview } from "./mingoo-page-review.ts";

const display=(s:string)=>String(s||"").replace(/[^\p{L}\p{N} &.'’()-]/gu," ").replace(/\s+/gu," ").trim().slice(0,100);
type Company={id?:string;name:string;city:string;website?:string|null;siret?:string|null;postal_code?:string|null};
export function publicPage(value:string){
  try{
    const url=new URL(/^https?:\/\//i.test(value)?value:"https://"+value);
    if(!/^https?:$/.test(url.protocol)||url.username||url.password||url.port||!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(url.hostname)) return null;
    url.search="";url.hash="";
    return url;
  }catch{return null;}
}
async function inspect(w:string,p:Company,source:string){
  const prefix=[display(p.name),display(p.city),source,new Date().toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"})].filter(Boolean).join(" · ")+"\n";
  const known=p.website?.trim();
  if(!known&&!/^\d{14}$/.test(p.siret??"")&&!/^\d{5}$/.test(p.postal_code??""))
    return prefix+"Aucun site renseigné. Il manque le SIRET ou le code postal pour vérifier une correspondance. Tu peux écrire « Analyse le site https://… ».";
  const supplied=known?publicPage(known):null;
  if(known&&!supplied) return prefix+"Adresse non exploitable. Vérifie le lien public.";
  await quota(w,"site_scan",30);
  const event=await admin.from("activity").insert({workspace_id:w,kind:"site_scan",summary:"Mingoo · présence numérique"});
  if(event.error) return prefix+"Décompte indisponible. Analyse suspendue.";
  const url=supplied??publicPage(await findSite({name:p.name,city:p.city,postal_code:p.postal_code,siret:p.siret}));
  if(!url) return prefix+"Aucun site identifié avec suffisamment de certitude. Vérifie la fiche de l’établissement ou ses réseaux sociaux avant de proposer une création.";
  const result=await safeFetchText(url.href,{headers:{accept:"text/html,application/xhtml+xml","user-agent":"BingooBot/1.0 (+https://bingoo.fr)"}},750000,8500);
  const origin=prefix+(known?"Adresse indiquée":"Correspondance possible à confirmer")+" · "+url.hostname+"\n";
  if(!result.ok) return origin+"Lecture impossible"+(result.status?" (HTTP "+result.status+")":"")+". L’existence du site et sa disponibilité restent à vérifier.";
  const final=publicPage(result.url);
  if(!final||!/^\s*(text\/html|application\/xhtml\+xml)\b/i.test(result.type)) return origin+"Cette réponse ne permet pas de vérifier une page HTML.";
  if(final.hostname.replace(/^www\./,"")!==url.hostname.replace(/^www\./,"")) return origin+"Redirection vers "+final.hostname+". Confirme ce domaine avant de l’associer à l’entreprise.";
  if(new TextEncoder().encode(result.text).length>=750000) return origin+"Page trop volumineuse pour une lecture complète. Aucun diagnostic.";
  const link=final.href.replaceAll("(","%28").replaceAll(")","%29");
  return origin+"[Page consultée]("+link+")\n\n"+pageReview(result.text);
}
export async function presenceReply(w:string,input:string,allow=true){
  const text=input.trim();
  const list=/^(?:mes )?prospects sans site[.!?]?$/iu.test(text);
  const match=text.match(/^(?:analyse (?:le )?site(?: de)?|présence(?: numérique)? de) (.{1,250})$/iu);
  if(!list&&!match) return null;
  if(!allow) return "Relance toi-même la commande pour actualiser la présence numérique.";
  try{
    const query=()=>admin.from("prospects").select("id,name,city,website,siret,postal_code").eq("workspace_id",w)
      .in("status",["nouveau","pret","a_valider","envoye","repondu","rdv"]);
    if(list){
      const {data,error}=await query().or("website.is.null,website.eq.").order("score",{ascending:false,nullsFirst:false}).order("id").limit(5);
      if(error) throw error;
      return data?.length?"Fiches CRM sans adresse web renseignée. L’absence de site reste à vérifier.\n\n"+data.map((p:Company)=>display(p.name)+" · "+display(p.city)+"\nAnalyse le site de "+p.id).join("\n\n"):"Aucune fiche active sans adresse web dans cet espace.";
    }
    const target=match![1].trim();
    if(/^https?:\/\//i.test(target)) return await inspect(w,{name:"",city:"",website:target},"Lien fourni");
    if(/ #\d{14}$/.test(target)){
      const result=await discover(w,target);
      const lead=result.leads[0];
      if(!lead) return result.error??"Établissement non retrouvé.";
      return await inspect(w,{...lead,postal_code:lead.postal},"[Registre public](https://annuaire-entreprises.data.gouv.fr/etablissement/"+lead.siret+")");
    }
    if(/[\\%_*]/.test(target)) return "Utilise un nom exact ou un identifiant CRM.";
    const byId=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(target);
    const {data,error}=await (byId?query().eq("id",target):query().ilike("name",target)).limit(5);
    if(error) throw error;
    if(!data?.length) return "Aucune fiche active correspondante. Vérifie le nom ou indique une URL publique.";
    if(data.length!==1) return "Plusieurs fiches correspondent. Utilise l’identifiant CRM.\n"+data.map((p:Company)=>display(p.name)+" · "+display(p.city)+" · "+p.id).join("\n");
    return await inspect(w,data[0],"CRM");
  }catch(e){return (e as {status?:number})?.status===429?"Quota atteint. Réessaie demain.":"Analyse indisponible. Aucune conclusion sur la présence numérique.";}
}
