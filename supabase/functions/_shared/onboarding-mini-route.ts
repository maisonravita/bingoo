import { admin, ask, setAi } from "./core.ts";
import { HttpError } from "./http.ts";
import { carteReservee, donneesMini, secoursMini, nettoyerMini, promptMini } from "./onboarding-mini.mjs";

export async function miniAnalyse(ws: string, domaine: unknown) {
  if(typeof domaine!=="string"||domaine.length>120||!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domaine)) throw new HttpError(400,"Domaine invalide.");
  const {data:reservation,error:reserveError}=await admin.from("onboarding_saas_previews").select("snapshot").eq("workspace_id",ws).maybeSingle();
  if(reserveError)throw new HttpError(503,"Sélection indisponible.");
  const carte=carteReservee(reservation?.snapshot,domaine);
  if(!carte)throw new HttpError(403,"Cette entreprise ne fait pas partie de ta sélection.");
  const [catalogue,saas]=await Promise.all([
    admin.from("explorer_reussites_v2").select("fait,pour_qui,probleme").eq("domaine",domaine).limit(1).maybeSingle(),
    admin.from("saas").select("description,cible").eq("domaine",domaine).limit(1).maybeSingle()
  ]);
  const facts=donneesMini(carte,catalogue.data,saas.data);
  const fallback=secoursMini(domaine,facts);
  const table=()=>admin.from("onboarding_mini_analyses");
  const cached=await table().select("payload,updated_at").eq("domaine",domaine).maybeSingle();
  if(cached.error)return fallback;
  if(cached.data?.payload?.origine==="ia")return cached.data.payload;
  // Un seul appel par domaine à la fois, nouvelle tentative après 10 min si panne.
  const now=new Date().toISOString();
  const claim=cached.data
    ? await table().update({updated_at:now}).eq("domaine",domaine).eq("updated_at",cached.data.updated_at).lt("updated_at",new Date(Date.now()-600000).toISOString()).select("domaine")
    : await table().insert({domaine,updated_at:now}).select("domaine");
  if(claim.error||!claim.data?.length)return fallback;
  let result=fallback;
  try {
    // Réutilise les plafonds existants des aperçus IA gratuits, sans ouvrir de droits supplémentaires.
    setAi({ws,feature:"explorer/idee-apercu",live:true});
    const raw=await ask(promptMini(facts),{fast:true,system:"Tu analyses des SaaS à partir de données fournies. Réponds uniquement en JSON français. N’invente aucune information."});
    const first=raw.indexOf("{"),last=raw.lastIndexOf("}");
    if(first>=0&&last>first)result=nettoyerMini(domaine,JSON.parse(raw.slice(first,last+1)),facts)||fallback;
  } catch { /* l'aperçu reste disponible malgré un plafond ou une panne IA */ }
  await table().update({payload:result}).eq("domaine",domaine).eq("updated_at",now);
  return result;
}
