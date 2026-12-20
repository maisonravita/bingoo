import { ExternalLink } from "lucide-react";
import { liensBibliotheques } from "../lib/bibliothequesPubs.js";

// Les pubs en cours d'un SaaS, directement dans les bibliothèques publiques de Meta, TikTok et Google
export default function BibliothequesPubs({ saas, titre = true }) {
  const liens = liensBibliotheques(saas);
  if (!liens.length) return null;
  return <div className="rounded-xl border border-[#DFE8F3] bg-[#F8FAFE] p-4">
    {titre && <p className="text-sm font-semibold text-[#10243E]">Voir les pubs en cours de {saas.nom || saas.domaine}</p>}
    <p className="mt-0.5 text-xs text-[#52647B]">Dans les bibliothèques publiques des réseaux. Repère celles qui tournent depuis longtemps : ce sont celles qui rapportent.</p>
    <div className="mt-3 flex flex-wrap gap-2">{liens.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] bg-white px-3 py-2 text-sm font-semibold text-[#164781] hover:border-[#1765E8]">
      <span>{l.nom}<span className="block text-[11px] font-medium text-[#7A8AA0]">{l.detail}</span></span><ExternalLink size={14}/>
    </a>)}</div>
  </div>;
}
