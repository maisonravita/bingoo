import { admin, quota } from "./core.ts";
import { cibleNaf } from "./premiers-clients.ts";

const normalize=(text:string)=>text.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const safe=(s:string)=>String(s||"").replace(/[^\p{L}\p{N} &.'’()-]/gu," ").replace(/\s+/g," ").trim().slice(0,90);
type Town={nom:string;codesPostaux:string[]};
type Place={siret:string;code_postal:string;libelle_commune:string;etat_administratif:string;activite_principale?:string;liste_enseignes?:string[]};
type Company={siren:string;nom_raison_sociale:string;nature_juridique:string;etat_administratif:string;activite_principale:string;statut_diffusion?:string;matching_etablissements?:Place[];siege?:Place};
type Lead={siret:string;siren:string;name:string;activity:string;city:string;postal:string;naf:string};
type Result={leads:Lead[];error?:string};
const fail=(error:string):Result=>({leads:[],error});

export function registryTarget(input:string){
  const m=input.trim().match(/^([\p{L} ’'-]{2,55}) à ([\p{L} ’'-]{2,55}|\d{5})(?: #(\d{14}))?$/iu);
  if(!m) return null;
  const job=cibleNaf(m[1],null);
  if(!job?.naf.length) return null;
  return {job,where:m[2].trim(),siret:m[3]};
}
export function localCompanies(rows:Company[],town:Town,naf:string[],activity:string,siret?:string){
  const hits:Lead[]=[];
  for(const r of rows){
    if(!/^\d{9}$/.test(r.siren)||!r.nom_raison_sociale||!/^5\d{3}$/.test(r.nature_juridique)||r.etat_administratif!=="A"||
       (r.statut_diffusion&&r.statut_diffusion!=="O")||!naf.includes(r.activite_principale)) continue;
    for(const e of [...(r.matching_etablissements??[]),r.siege]){
      if(!e||!/^\d{14}$/.test(e.siret)||!e.siret.startsWith(r.siren)||(siret&&siret!==e.siret)||
         e.etat_administratif!=="A"||!town.codesPostaux.includes(e.code_postal)||!e.libelle_commune||
         (e.activite_principale&&!naf.includes(e.activite_principale))) continue;
      const city=normalize(e.libelle_commune),base=normalize(town.nom);
      if(city!==base&&!(["lyon","paris","marseille"].includes(base)&&city.startsWith(base)&&/^\d+(er|e|eme)?(arrondissement|arr)?$/.test(city.slice(base.length)))) continue;
      const name=safe(e.liste_enseignes?.[0]||r.nom_raison_sociale);
      if(name) hits.push({name,city:safe(town.nom),activity,postal:e.code_postal,siret:e.siret,siren:r.siren,naf:r.activite_principale});
      break;
    }
  }
  return hits;
}

async function get(url:URL){
  const res=await fetch(url,{headers:{accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(6500)});
  if(!res.ok) throw Error("registre "+res.status);
  return await res.json();
}
export async function lookupRegistry(target:NonNullable<ReturnType<typeof registryTarget>>,read=get):Promise<Result>{
  const {job,where,siret}=target;
  const postal=/^\d{5}$/.test(where);
  const geo=new URL("https://geo.api.gouv.fr/communes");
  geo.searchParams.set(postal?"codePostal":"nom",where);
  geo.searchParams.set("fields","nom,codesPostaux");
  const towns=(await read(geo) as Town[]).filter(t=>postal?t.codesPostaux.includes(where):normalize(t.nom)===normalize(where));
  if(!towns.length) return fail("Commune introuvable. Précise une ville française ou son code postal.");
  if(towns.length!==1) return fail("Plusieurs communes correspondent. Précise "+(postal?"le nom de la commune.":"le code postal."));
  const town=towns[0];
  if(postal) town.codesPostaux=[where];
  const url=new URL("https://recherche-entreprises.api.gouv.fr/search");
  if(siret) url.searchParams.set("q",siret);
  else {
    url.searchParams.set("code_postal",town.codesPostaux.join(","));
    url.searchParams.set("activite_principale",job.naf.join(","));
    url.searchParams.set("etat_administratif","A");
    url.searchParams.set("per_page","25");
  }
  const body=await read(url);
  if(!Array.isArray(body?.results)) throw Error("registre");
  return {leads:localCompanies(body.results,town,job.naf,job.libelle,siret)};
}
export async function discover(w:string,request:string):Promise<Result>{
  const target=registryTarget(request);
  if(!target) return fail("Précise un métier reconnu et une commune française, par exemple « restaurant à Lyon ».");
  try {
    const access=await admin.rpc("saas_paye_ws",{p_ws:w});
    if(access.error) return fail("Vérification de la formule indisponible.");
    if(access.data!==true) return fail("La recherche de nouveaux prospects nécessite une formule éligible. Tu peux utiliser ton CRM.");
    await quota(w,"saas_prospects",15);
    const logged=await admin.from("activity").insert({workspace_id:w,kind:"saas_prospects",summary:"Mingoo · consultation du registre"});
    if(logged.error) return fail("Impossible de comptabiliser la recherche. Aucun appel au registre.");
    const result=await lookupRegistry(target);
    if(result.error) return result;
    if(!result.leads.length) return fail("Aucune société active correspondante dans les résultats examinés. Essaie un autre métier ou code postal.");
    const leads=await excludeKnown(w,result.leads);
    return leads.length?{leads}:fail("Aucune nouvelle société après vérification des doublons et exclusions du CRM.");
  }catch(e){
    return fail((e as {status?:number})?.status===429?"Quota de recherche atteint. Réessaie demain.":"Recherche indisponible ou incomplète. Aucun prospect ajouté. Réessaie plus tard.");
  }
}
async function excludeKnown(w:string,leads:Lead[]){
  const ids=leads.map(l=>l.siren);
  const known=await admin.from("prospects").select("siren,siret,name").eq("workspace_id",w)
    .or("siren.in.("+ids.join(",")+"),siret.in.("+leads.map(l=>l.siret).join(",")+")");
  if(known.error||!known.data) throw Error("CRM");
  const seen=new Set<string>();
  const out:Lead[]=[];
  for(const l of leads){
    if(seen.has(l.siren)||known.data.some((p:{siren:string;siret:string})=>p.siren===l.siren||p.siret===l.siret)) continue;
    seen.add(l.siren);
    const check=await admin.from("prospects").select("id").eq("workspace_id",w).ilike("name",l.name).limit(1);
    if(check.error||!check.data) throw Error("CRM");
    if(!check.data.length) out.push(l);
    if(out.length===3||seen.size>=6) break;
  }
  return out;
}
export function registryReport(leads:Lead[]){
  return "Registre public français · consultation du "+new Date().toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"})+
    "\nActivité déclarée et localisation vérifiées. Besoin commercial, présence en ligne et coordonnées à vérifier.\n\n"+
    leads.map((p,i)=>(i+1)+". "+p.name+" · "+p.activity+" ("+p.naf+") · "+p.postal+" "+p.city+"\n[Annuaire des entreprises](https://annuaire-entreprises.data.gouv.fr/etablissement/"+p.siret+") · #"+p.siret).join("\n\n");
}
