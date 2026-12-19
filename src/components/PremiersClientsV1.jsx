import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Target, Video } from "lucide-react";
import { fn } from "../lib/supabase";

// « Tes 10 premiers clients » (Bingoo Pro / Build) : le plan d'action une fois le SaaS en ligne, construit à partir
// des canaux du SaaS d'origine. Les cases Stripe et infos légales se cochent seules ; les autres, le membre les coche.
export default function PremiersClientsV1({ workspaceId, onPubs }) {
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
    {plan.canaux_origine?.length > 0 && <p className="rounded-xl bg-[#F0F6FE] p-3 text-[14px] leading-relaxed text-[#26476F]"><strong>{plan.inspiration}</strong> trouve ses clients avec : {plan.canaux_origine.join(", ")}. Ton plan commence par ces canaux.</p>}
    {plan.organique && <div className="rounded-xl border border-[#BFD6F6] bg-[#F5F9FF] p-4">
      <p className="flex items-center gap-2 text-[17px] font-bold text-[#10243E]"><Video size={18} className="text-[#1765E8]"/> {plan.organique.titre}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-[#26476F]">{plan.organique.pourquoi}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{plan.organique.plateformes.map((x) => <span key={x} className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-[#164781]">{x}</span>)}</div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div><p className="text-[13px] font-semibold uppercase tracking-wide text-[#52647B]">La méthode</p><ol className="mt-1 list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-[#10243E]">{plan.organique.methode.map((x) => <li key={x}>{x}</li>)}</ol></div>
        <div><p className="text-[13px] font-semibold uppercase tracking-wide text-[#52647B]">Idées de vidéos</p><ul className="mt-1 list-disc space-y-1 pl-5 text-[14px] leading-relaxed text-[#10243E]">{plan.organique.idees.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
    </div>}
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
