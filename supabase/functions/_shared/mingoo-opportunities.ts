import { admin } from "./core.ts";
import { HttpError } from "./http.ts";

export function wantsOpportunities(text:string) {
  return /^(?:(?:montre|donne)[- ]moi )?(?:mes opportunités(?: commerciales)?|mingoo opportunities|quelles sont mes opportunités)(?: du jour)?[.!?]?$/iu.test(text.trim());
}

export function prepareOpportunity(kind:string) {
  if(kind==="appel_offres") return {action:"Vérifie les critères du lot et les pièces exigées avant de chiffrer une réponse.",effort:3,value:3};
  if(kind==="renouvellement") return {action:"Vérifie la date de renouvellement et compare les conditions actuelles à ton offre.",effort:2,value:2};
  if(["demande","besoin","essai"].includes(kind)) return {action:"Vérifie que la demande est toujours ouverte et choisis une fonctionnalité à montrer en démo.",effort:1,value:3};
  if(["creation","etablissement","demenagement"].includes(kind)) return {action:"Vérifie l’adresse et les services déjà disponibles en ligne avant de préparer une démo locale.",effort:1,value:1};
  if(kind==="recrutement") return {action:"Relis les missions du poste et repère une tâche que ton offre pourrait simplifier.",effort:1,value:2};
  return {action:"Recoupe le signal avec une source récente et identifie un problème précis que ton offre pourrait résoudre.",effort:2,value:1};
}

type Signal = {
  id:string; kind:string; company:string; city:string; title:string; summary:string;
  created_at:string; published:string|null; deadline:string|null; expires_at:string|null;
  source:string; url:string; score:number|null; group_key:string|null; feedback:string|null;
  watch?:boolean;mingoo_v1?:ReturnType<typeof prepareOpportunity>|null;
};
const day=86400000;
const clean=(v:string,n=100)=>String(v||"").replace(/[<>\[\]*_\x60\\#\u202a-\u202e]/gu," ").replace(/\s+/gu," ").trim().slice(0,n);
function webLink(v:string) {
  try {
    const u=new URL(v);
    if(u.protocol==="https:" && !u.username && !u.password && u.href.length<=350) return u.href;
  } catch { /* Source sans lien */ }
  return "";
}

export function opportunityBrief(rows:Signal[],now=Date.now()) {
  const ranked=rows.flatMap(o=>{
    const created=Date.parse(o.created_at);
    if(!(created<=now && created>=now-60*day) || o.feedback==="pas_pertinent" || o.kind==="difficulte") return [];
    if([o.deadline,o.expires_at].some(d=>d!=null && !(Date.parse(d)>now))) return [];
    const name=clean(o.company)||clean(o.title);
    if(!name) return [];
    const link=webLink(o.url),source=clean(o.source);
    const dated=o.published && Date.parse(o.published)<=now ? o.published.slice(0,10) : "";
    const documented=!!(link && source && dated);
    const expected=prepareOpportunity(o.kind);
    const stored=o.mingoo_v1;
    const action=stored?.action===expected.action ? stored.action : expected.action;
    const left=o.deadline ? (Date.parse(o.deadline)-now)/day : Infinity;
    const urgency=left<=3?20:left<=10?10:0;
    const feasible=left<1 && expected.effort===3 ? -18 : link?4:0;
    const watched=o.watch===true;
    const priority=(o.score??0)+urgency+feasible+(watched?12:0)+(documented?8:0)+expected.value*4-expected.effort*3;
    const group=o.group_key && o.group_key!=="n:" ? o.group_key : name.toLowerCase();
    const detail=clean(o.summary,160)||clean(o.title,160);
    const lines=[
      [name,clean(o.city),watched?"compte surveillé":"",o.deadline?"échéance le "+o.deadline.slice(0,10):""].filter(Boolean).join(" · "),
      detail!==name?detail:"",
      [source||"Source à vérifier",dated?"publié le "+dated:"détecté le "+o.created_at.slice(0,10),documented?"signal documenté":"confiance limitée",link].filter(Boolean).join(" · "),
      action
    ];
    return [{group,priority,created,id:o.id,text:lines.filter(Boolean).join("\n")}];
  }).sort((a,b)=>b.priority-a.priority||b.created-a.created||a.id.localeCompare(b.id));
  const seen=new Set<string>();
  const top=ranked.filter(x=>!seen.has(x.group)&&seen.add(x.group)).slice(0,3);
  if(!top.length) return "Aucune piste exploitable dans les nouveaux signaux du Radar examinés sur 60 jours.";
  return "Tes priorités Radar · Besoins à confirmer\n\n"+top.map((x,i)=>(i+1)+". "+x.text).join("\n\n")+"\n\nAucun message envoyé par ce bilan.";
}

export async function readOpportunities(wsId:string,ids?:string[]) {
  const now=Date.now(),iso=new Date(now).toISOString();
  const query=admin.from("radar_opps")
    .select("id,kind,company,city,title,summary,source,url,published,created_at,deadline,expires_at,score,group_key,feedback,raw->watch,raw->mingoo_v1")
    .eq("workspace_id",wsId).eq("status","nouveau").neq("kind","difficulte")
    .gte("created_at",new Date(now-60*day).toISOString())
    .or("feedback.is.null,feedback.neq.pas_pertinent")
    .or("expires_at.is.null,expires_at.gt."+iso).or("deadline.is.null,deadline.gt."+iso)
    .order("score",{ascending:false,nullsFirst:false}).order("created_at",{ascending:false}).order("id").limit(200);
  const {data,error}=await (ids ? query.in("id",ids) : query);
  if (error?.code==="42501" || error?.code==="PGRST301") throw new HttpError(403,"Accès refusé à ce bilan.");
  if(error) throw new HttpError(503,"Lecture du Radar indisponible. Réessaie dans un instant.");
  return opportunityBrief(data??[],now);
}
