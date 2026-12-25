import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, Loader2, MessageSquareText, Target, Users } from "lucide-react";
import { fn } from "../lib/supabase";
import OrganiqueEtapes from "./OrganiqueEtapes.jsx";

// « Tes 10 premiers clients » (Bingoo Pro / Build) : le plan d'action une fois le SaaS en ligne, construit à partir
// des canaux du SaaS d'origine. Les cases Stripe et infos légales se cochent seules ; les autres, le membre les coche.
// Growth : le plan d'acquisition proposé par Bingoo (cibles, messages, calendrier de tests), que le membre corrige puis valide
function PlanGrowth({ growth, onValider, onStudio }) {
  const [messages, setMessages] = useState(growth.messages), [busy, setBusy] = useState(false), [modif, setModif] = useState(!growth.valide);
  useEffect(() => { setMessages(growth.messages); setModif(!growth.valide); }, [growth]);
  const valider = async () => { setBusy(true); try { await onValider(messages); } finally { setBusy(false); } };
  return <div className="space-y-4 rounded-2xl border border-[#BFD6F6] bg-[#F7FAFF] p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="text-[13px] font-semibold uppercase tracking-wide text-[#1765E8]">Ton plan d'acquisition</p><p className="text-[18px] font-bold text-[#10243E]">Cibles, messages et 4 semaines de tests</p></div>
      {growth.valide && !modif ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EC] px-3 py-1 text-[13px] font-semibold text-[#167A3E]"><Check size={15}/> Plan validé</span> : <span className="rounded-full bg-[#FFF4E0] px-3 py-1 text-[13px] font-semibold text-[#8A5A00]">À valider</span>}
    </div>
    <div>
      <p className="flex items-center gap-2 text-[14px] font-bold text-[#10243E]"><Users size={16} className="text-[#1765E8]"/> Qui viser</p>
      <div className="mt-2 grid gap-2 md:grid-cols-3">{growth.cibles.map((c) => <div key={c.titre} className="rounded-xl border border-[#E3E8F0] bg-white p-3"><p className="text-[14px] font-semibold text-[#10243E]">{c.titre}</p><p className="mt-1 text-[13px] text-[#52647B]">{c.pourquoi}</p></div>)}</div>
    </div>
    <div>
      <p className="flex items-center gap-2 text-[14px] font-bold text-[#10243E]"><MessageSquareText size={16} className="text-[#1765E8]"/> 3 messages à tester {modif && <span className="font-normal text-[#52647B]">· réécris-les avec tes mots si besoin</span>}</p>
      <div className="mt-2 grid gap-2 md:grid-cols-3">{messages.map((m, i) => <div key={m.id} className="rounded-xl border border-[#E3E8F0] bg-white p-3">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-[#1765E8]">{m.angle}</p>
        {modif ? <textarea aria-label={"Message " + m.angle} value={m.texte} onChange={(e) => setMessages((xs) => xs.map((x, k) => k === i ? { ...x, texte: e.target.value.slice(0, 220) } : x))} rows={4} className="mt-1 w-full resize-none rounded-lg border border-[#D5E3F2] p-2 text-[14px] leading-relaxed"/>
          : <p className="mt-1 text-[14px] leading-relaxed text-[#10243E]">« {m.texte} »</p>}
      </div>)}</div>
    </div>
    <div>
      <p className="flex items-center gap-2 text-[14px] font-bold text-[#10243E]"><CalendarDays size={16} className="text-[#1765E8]"/> Calendrier de tests</p>
      <ol className="mt-2 grid gap-2 md:grid-cols-4">{growth.calendrier.map((w) => <li key={w.semaine} className="rounded-xl border border-[#E3E8F0] bg-white p-3">
        <p className="text-[12px] font-semibold text-[#52647B]">Semaine {w.semaine}</p><p className="text-[14px] font-semibold text-[#10243E]">{w.titre}</p>
        <ul className="mt-1.5 space-y-1 text-[13px] text-[#26476F]">{w.actions.map((a) => <li key={a}>• {a}</li>)}</ul>
        <p className="mt-2 text-[12px] font-semibold text-[#0E7866]">Objectif : {w.objectif}</p>
      </li>)}</ol>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      {modif ? <button onClick={valider} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-2.5 text-[15px] font-semibold text-white disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin"/> : <Check size={16}/>} Valider mon plan</button>
        : <button onClick={() => setModif(true)} className="rounded-xl border border-[#D5E3F2] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#164781]">Modifier les messages</button>}
      {growth.valide && onStudio && <button onClick={onStudio} className="text-[14px] font-semibold text-[#1765E8]">Transformer ces messages en vidéos UGC →</button>}
      <span className="text-[13px] text-[#7A8AA0]">Des tests pour trouver ce qui marche : aucun résultat n'est garanti.</span>
    </div>
  </div>;
}

export default function PremiersClientsV1({ workspaceId, onPubs, onStudio }) {
  const [plan, setPlan] = useState(null), [erreur, setErreur] = useState(""), [enCours, setEnCours] = useState("");
  const lire = useCallback(async (extra = {}) => {
    try { setPlan(await fn("v/premiers-clients-v1", { workspace_id: workspaceId, ...extra })); setErreur(""); }
    catch (e) { setErreur(e?.message || "Ton plan est indisponible pour le moment."); }
  }, [workspaceId]);
  useEffect(() => { if (workspaceId) lire(); }, [workspaceId, lire]);
  const cocher = async (x) => { if (x.auto) return; setEnCours(x.id); await lire({ action: "cocher", id: x.id, fait: !x.fait }); setEnCours(""); };
  if (erreur) return <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{erreur}</p>;
  if (!plan) return <p className="flex items-center gap-2 text-[14px] text-[#7A8AA0]"><Loader2 size={16} className="animate-spin"/> Préparation de ton plan…</p>;
  const pct = Math.round((plan.fait / Math.max(1, plan.total)) * 100);
  return <div className="space-y-4">
    {plan.growth && <PlanGrowth growth={plan.growth} onStudio={onStudio} onValider={(messages) => lire({ action: "valider_growth", messages })}/>}
    {plan.canaux_origine?.length > 0 && <p className="rounded-xl bg-[#F0F6FE] p-3 text-[14px] leading-relaxed text-[#26476F]"><strong>{plan.inspiration}</strong> trouve ses clients avec : {plan.canaux_origine.join(", ")}. Ton plan part d'abord des endroits où se trouve ta clientèle.</p>}
    <OrganiqueEtapes/>
    <div className="grid gap-3 md:grid-cols-3">{plan.canaux.map((c) => <div key={c.id} className="rounded-xl border border-[#E3E8F0] bg-white p-4">
      <p className="flex items-center gap-2 font-bold text-[#10243E]"><Target size={16} className="text-[#1765E8]"/> {c.titre}</p>
      {c.vient_de_l_origine && <p className="mt-1 text-[12px] font-semibold text-[#0E7866]">Utilisé par {plan.inspiration ?? "le SaaS d'origine"}</p>}
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-[#26476F]">{c.actions.map((a) => <li key={a}>{a}</li>)}</ol>
      {c.id === "pubs" && onPubs && <button onClick={onPubs} className="mt-2 text-[13px] font-semibold text-[#1765E8]">Voir les pubs qui marchent →</button>}
    </div>)}</div>
    <div className="rounded-xl border border-[#E3E8F0] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold text-[#10243E]">Ta liste</p><span className="text-[13px] font-semibold text-[#52647B]">{plan.fait} / {plan.total} · {pct} %</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF2F7]"><div className="h-full rounded-full bg-[#1765E8] transition-all" style={{ width: pct + "%" }}/></div>
      <ul className="mt-3 space-y-1.5">{plan.checklist.map((x) => <li key={x.id}>
        <button type="button" onClick={() => cocher(x)} disabled={x.auto || !!enCours} aria-pressed={x.fait} className={`flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left text-[14px] ${x.fait ? "text-[#52647B] line-through" : "text-[#10243E]"} ${x.auto ? "cursor-default" : "hover:bg-[#F4F8FF]"}`}>
          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${x.fait ? "border-[#1765E8] bg-[#1765E8] text-white" : "border-[#C9D6E6] bg-white"}`}>{enCours === x.id ? <Loader2 size={12} className="animate-spin text-[#1765E8]"/> : x.fait ? <Check size={13}/> : null}</span>
          <span>{x.texte}{x.auto && !x.fait ? <span className="ml-1 text-[12px] text-[#7A8AA0] no-underline">(se coche tout seul)</span> : null}</span>
        </button>
      </li>)}</ul>
    </div>
  </div>;
}
