import { admin } from "./core.ts";
import { HttpError } from "./http.ts";

export async function activeChoices(member:unknown,workspace:string,project:string) {
  if (typeof member!=="string" || !member) throw new HttpError(403,"Session membre requise");
  const {data,error}=await admin.from("mingoo_memory_v1").select("topic,content")
    .eq("user_id",member).eq("workspace_id",workspace).eq("project_key",project)
    .eq("kind","decision").eq("obsolete",false).order("topic").limit(21);
  if (error || !data) throw new HttpError(503,"Impossible de vérifier les décisions. Réessaie dans un instant.");
  return data;
}
