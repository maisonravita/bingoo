import { admin } from "./core.ts";
import { HttpError } from "./http.ts";
import { memoryTurn } from "./mingoo-chat-memory.ts";

export function projectMemory(userId:string, workspaceId:string, project:unknown, text:string) {
  // Old chat clients have one personal space-wide notebook, never a cross-project search.
  const key=project===undefined?"@assistant":project;
  if (typeof key!=="string" || !key.trim() || key.length>100) throw new HttpError(400,"Projet invalide");
  const scope={user_id:userId, workspace_id:workspaceId, project_key:key, kind:"decision"};
  const table=()=>admin.from("mingoo_memory_v1");
  const read=()=>table().select("topic,content,revision,obsolete").match(scope);
  const unavailable=()=>new HttpError(503,"Mémoire indisponible. Relis les décisions avant de réessayer.");
  return memoryTurn(text,{
    async list(){
      const {data,error}=await read().eq("obsolete",false).order("updated_at",{ascending:false}).order("topic").limit(21);
      if (error || !data) throw unavailable();
      return data;
    },
    async find(topic){
      const {data,error}=await read().eq("topic",topic).maybeSingle();
      if (error) throw unavailable();
      return data;
    },
    async save(topic,content,revision){
      const q=revision
        ? table().update({content}).match({...scope,topic,revision,obsolete:false})
        : table().insert({...scope,topic,content});
      const {data,error}=await q.select("revision").maybeSingle();
      if (error?.code==="23505") return false;
      if (error) throw unavailable();
      return !!data;
    },
  });
}
