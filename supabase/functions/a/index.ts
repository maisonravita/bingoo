// Fonction « a » : Mingoo en conversation (conseil et actions business).
import { HttpError, json, readJson, wrap } from "../_shared/http.ts";
import { projectMemory } from "../_shared/mingoo-chat-store.ts";
import { admin, log, quota, requireMember, setAi } from "../_shared/core.ts";
import { assistantTurn } from "../_shared/assistant.ts";
import { cors } from "../_shared/http.ts";
import { assistantStream, cutFrom, newConversation, ownConversation, recentHistory, saveMessage } from "../_shared/mingoo-stream.ts";
import { adresseEnvoi, blocsPieces, piecesValides } from "../_shared/mingoo-pj.ts";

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
  return json(await assistantTurn(ws, req.headers.get("Authorization") ?? "", safeHistory, userId));
}));

// Conversation enregistrée, réponse en streaming (événements SSE : start, step, delta, done, error)
async function stream(req: Request) {
  // deno-lint-ignore no-explicit-any
  const b = await readJson<any>(req);
  const { ws, userId } = await requireMember(req, b.workspace_id);
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 8000) : "";
  const regenerate = b.regenerate === true;
  const pieces = piecesValides(b.attachments, ws.id, userId);
  if (!regenerate && !text && !pieces.length) throw new HttpError(400, "Écris ta demande");
  // Offre Free comprise : la conversation reste ouverte, le coût est plafonné dans aiGuard
  await quota(ws.id, "assistant", 60, 1, true);
  setAi({ ws: ws.id, feature: "mingoo/chat" });

  let c = b.conversation_id ? await ownConversation(b.conversation_id, ws.id, userId) : null;
  if (regenerate || b.edit_from) {
    if (!c) throw new HttpError(400, "Conversation requise");
    if (regenerate) {
      const last = (await recentHistory(c.id, 1));
      if (!last.length) throw new HttpError(400, "Rien à régénérer");
      const { data } = await admin.from("mingoo_messages_v1").select("id, role").eq("conversation_id", c.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (data?.role === "assistant") await cutFrom(c.id, data.id);
    } else await cutFrom(c.id, b.edit_from);
  }
  if (!c) c = await newConversation(ws.id, userId, text);
  const userMessageId = text || pieces.length ? await saveMessage(c.id, "user", text, "done", pieces.length ? { attachments: pieces } : {}) : null;
  const history = await recentHistory(c.id);
  if (!history.length || history[history.length - 1].role !== "user") throw new HttpError(400, "Rien à régénérer");
  const latest = history[history.length - 1].text;
  const piecesDernier = history[history.length - 1].attachments ?? [];
  await log(ws.id, "assistant", "Mingoo : conversation");

  const stop = new AbortController();
  req.signal?.addEventListener("abort", () => stop.abort());
  const enc = new TextEncoder();
  const conversation = c;
  const body = new ReadableStream({
    async start(ctrl) {
      const emit = (e: Record<string, unknown>) => { if (stop.signal.aborted) return; try { ctrl.enqueue(enc.encode("data: " + JSON.stringify(e) + "\n\n")); } catch { stop.abort(); } };
      emit({ type: "start", conversation_id: conversation.id, title: conversation.title, user_message_id: userMessageId });
      let partial = "";
      try {
        // Les commandes de mémoire (« Je confirme … : … ») sont traitées sans IA
        const memo = await projectMemory(userId, ws.id, undefined, latest);
        if (memo !== null) {
          emit({ type: "delta", text: memo });
          const id = await saveMessage(conversation.id, "assistant", memo, "done", { memory: true });
          emit({ type: "done", message_id: id, meta: { memory: true } });
        } else {
          if (piecesDernier.length) emit({ type: "step", tool: "pieces", label: "Mingoo lit tes fichiers" });
          const blocs = piecesDernier.length ? await blocsPieces(piecesDernier) : [];
          const r = await assistantStream(ws, req.headers.get("Authorization") ?? "", userId, history, (e) => { if (e.type === "delta") partial += String(e.text ?? ""); emit(e); }, stop.signal, blocs, b.profonde === true);
          const status = stop.signal.aborted ? "stopped" : "done";
          const id = await saveMessage(conversation.id, "assistant", r.text || partial || "Je n’ai pas pu confirmer le résultat. Vérifie les étapes avant de relancer la demande.", status, r.meta);
          emit({ type: "done", message_id: id, meta: r.meta, status });
        }
      } catch (e) {
        const aborted = stop.signal.aborted || (e instanceof Error && e.name === "AbortError");
        const message = aborted ? "" : (e instanceof Error ? e.message : String(e));
        try {
          const id = await saveMessage(conversation.id, "assistant", aborted ? partial : (partial ? partial + "\n\n" : "") + message, aborted ? "stopped" : "error", {});
          emit(aborted ? { type: "done", message_id: id, status: "stopped", meta: {} } : { type: "error", message, message_id: id });
        } catch { emit({ type: "error", message: message || "Interruption" }); }
      } finally { try { ctrl.close(); } catch { /* déjà fermé */ } }
    },
    cancel() { stop.abort(); },
  });
  return new Response(body, { headers: { ...cors, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" } });
}
