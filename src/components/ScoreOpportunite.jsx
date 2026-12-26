import { useState } from "react";
import { Check } from "lucide-react";

// Score d'opportunité : plusieurs axes, chacun avec la donnée qui le justifie, et deux conseils. Bingoo conseille, le membre décide.
export default function ScoreOpportunite({ score }) {
  const [detail, setDetail] = useState(false);
  const couleur = (n) => n >= 70 ? "#7fe0a8" : n >= 55 ? "#ffd48a" : "#ffb4a6";
  return <div className="mb-5 rounded-2xl border border-[#E3E8F0] bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-[24px] font-extrabold" style={{ background: couleur(score.global), color: "#06112e" }}>{score.global}</div>
      <div className="min-w-0 flex-1 basis-40"><p className="text-[13px] font-semibold uppercase tracking-wide text-[#52647B]">Score d'opportunité</p><p className="text-[18px] font-bold text-[#10243E]">{score.verdict}</p></div>
      <button type="button" onClick={() => setDetail(!detail)} className="rounded-xl border border-[#D5E3F2] px-3 py-2 text-[14px] font-semibold text-[#164781]">{detail ? "Masquer le détail" : "Voir le détail"}</button>
    </div>
    {score.alerte && <p className="mt-3 rounded-xl bg-[#FFF4E5] px-3 py-2 text-[14px] text-[#7A4A00]">{score.alerte}</p>}
    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{score.axes.map((a) => <div key={a.id} className="rounded-xl bg-[#F8FAFD] p-3">
      <div className="flex items-center justify-between gap-2"><p className="text-[13px] font-semibold text-[#26476F]">{a.titre}</p>{a.note == null ? <span className="text-[13px] text-[#52647B]">Non mesuré</span> : <span className="text-[14px] font-bold" style={{ color: couleur(a.note) }}>{a.note}</span>}</div>
      {a.note != null && <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E3E8F0]"><div className="h-full rounded-full" style={{ width: a.note + "%", background: couleur(a.note) }}/></div>}
      {detail && <p className="mt-2 text-[13px] leading-relaxed text-[#52647B]">{a.pourquoi}</p>}
    </div>)}</div>
    <div className="mt-3"><p className="text-[14px] font-bold text-[#10243E]">Recommandations de Bingoo</p><ul className="mt-1 space-y-1 text-[14px] text-[#26476F]">{score.conseils.map((c) => <li key={c} className="flex items-start gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[#1765E8]"/>{c}</li>)}</ul></div>
    <p className="mt-3 text-[12px] text-[#7A8AA0]">{score.methode}</p>
  </div>;
}

