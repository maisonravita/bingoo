import { combinedBrief } from "../_shared/mingoo-brief.ts";
import { commercialFlow } from "../_shared/mingoo-commercial.ts";
import { salesReply } from "../_shared/mingoo-sales.ts";
import { agentReply } from "../_shared/mingoo-agents.ts";
import { missionReply } from "../_shared/mingoo-missions-v2-run.ts";
import { wantsOpportunities, readOpportunities } from "../_shared/mingoo-opportunities.ts";
import { impactDays, readImpact } from "../_shared/mingoo-impact.ts";
// Fonction « a » : Mingoo en conversation (conseil et actions business).
import { HttpError, json, readJson, wrap } from "../_shared/http.ts";
import { projectMemory } from "../_shared/mingoo-chat-store.ts";
import { admin, log, quota, requireMember, setAi } from "../_shared/core.ts";
import { assistantTurn } from "../_shared/assistant.ts";
import { mingooStream } from "../_shared/mingoo-endpoint.ts";
import { adresseEnvoi } from "../_shared/mingoo-pj.ts";

Deno.serve(wrap(async (req) => {
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  const name = parts[parts.indexOf("a") + 1] ?? "";
  if (req.method !== "POST") throw new HttpError(405, "POST attendu");
  if (name === "stream") return await stream(req);
  if (name === "pj") {
    // deno-lint-ignore no-explicit-any
    const b = await readJson<any>(req);
    const { ws, userId } = await requireMember(req, b.workspace_id);
    await quota(ws.id, "mingoo_pj", 60, 1, true);
    return json(await adresseEnvoi(ws.id, userId, b.name, b.type, b.size));
  }
  if (name !== "chat") throw new HttpError(404, "Action inconnue");
  // deno-lint-ignore no-explicit-any
  const b = await readJson<any>(req);
  const { ws, userId } = await requireMember(req, b.workspace_id);
  await quota(ws.id, "assistant", 60);
  setAi({ ws: ws.id, feature: "mingoo/chat" });
  const history: {role:string; text:string}[] = (Array.isArray(b.messages) ? b.messages : []).map((m: { role: string; text: string }) => ({ role: String(m.role), text: String(m.text ?? "") }));
  if (b.memory_only === true && (!b.project_key || history.length !== 1))
    throw new HttpError(400,"Un projet et une seule commande sont requis.");
  const last=history.at(-1);
  if (last?.role==="user" && last.text.trim()) {
    if (!b.memory_only && !b.page && !b.attachments?.length) {
      const brief=await combinedBrief(ws.id,last.text);
      if (brief) {
        await log(ws.id,"assistant","Bilan Impact et Radar");
        return json(brief);
      }
    }
    const flow=!b.memory_only && !b.page && !b.attachments?.length ? await commercialFlow(ws,last.text,userId,!b.regenerate) : null;
    if(flow) return json({...flow,steps:[],links:[]});
    const sales=!b.memory_only && !b.page && !b.attachments?.length ? await salesReply(ws,last.text,{user:userId,replay:!!b.regenerate}) : null;
    if(sales!==null) return json({reply:sales,steps:[],links:[],creations:[]});
    const agent=!b.memory_only && !b.page && !b.attachments?.length ? await agentReply(ws.id,userId,last.text,!!b.regenerate) : null;
    if(agent!==null) return json({reply:agent,steps:[],links:[],creations:[]});
    const mission=!b.memory_only && !b.page && !b.attachments?.length ? await missionReply(ws,userId,last.text,!!b.regenerate) : null;
    if(mission!==null) return json({reply:mission,steps:[],links:[],creations:[]});
    if(!b.memory_only && wantsOpportunities(last.text)){
      const reply=await readOpportunities(ws.id);
      await log(ws.id,"assistant","Bilan opportunités");
      return json({reply,steps:[{tool:"bilan_opportunites",label:"Priorités Radar"}],links:[],creations:[]});
    }
    const days=impactDays(last.text);
    if(days && !b.memory_only){
      const reply=await readImpact(ws.id,days);
      await log(ws.id,"assistant","Bilan Impact");
      return json({reply,steps:[{tool:"bilan_impact",label:"Résultats enregistrés"}],links:[],creations:[]});
    }
    const reply=await projectMemory(userId,ws.id,b.project_key,last.text);
    if (reply!==null) {
      await log(ws.id,"assistant","Assistant : mémoire personnelle");
      return json({reply,steps:[],links:[]});
    }
  }
  if (b.memory_only === true) throw new HttpError(400,"Commande inconnue. Écris « Aide mémoire ».");
  // Do not feed previous memory exports or explicit writes back to tool selection.
  const safeHistory=history.filter((m,i)=>i===history.length-1 ||
    !/^(?:Décisions confirmées de ce projet|je (?:confirme|remplace) [^:\n]*:)/iu.test(m.text.trim()));
  return json(await assistantTurn(ws, req.headers.get("Authorization") ?? "", safeHistory, userId, typeof b.project_key==="string" ? b.project_key : undefined));
}));

// Conversation enregistrée, réponse en streaming : le même service sert l'application et l'extension
async function stream(req: Request) {
  // deno-lint-ignore no-explicit-any
  const b = await readJson<any>(req);
  const { ws, userId } = await requireMember(req, b.workspace_id);
  return await mingooStream(req, ws, userId, b, req.headers.get("Authorization") ?? "", "mingoo/chat");
}
