import { ShieldCheck } from "lucide-react";
import { lirePreuve } from "../lib/preuve";

export default function Preuve({ c, className = "" }) {
  const p = lirePreuve(c);
  if (!p) return <div className={"rounded-xl bg-[#F4F6FA] p-3 text-xs text-[#52647B] " + className}>Revenus inconnus{c?.prix ? <span className="mt-1 block text-[#26476F]">Prix affiché sur son site : <strong>{c.prix}</strong></span> : null}</div>;
  const texte = <><ShieldCheck size={14} className="shrink-0"/> {p.origine}{p.date ? ` · ${p.date}` : ""}</>;
  return <div className={"rounded-xl bg-[#F0F6FE] p-3 text-left " + className}>
    <p className="text-xs text-[#52647B]">{p.titre}</p>
    <p className="mt-1 text-xl font-extrabold tracking-tight text-[#10243E]">{p.montant.replace(/ de chiffre d['’]affaires/, "")}</p>
    {p.source ? <a href={p.source} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#0E7866] underline underline-offset-2">{texte}</a> : <p className="mt-2 flex items-center gap-1 text-xs text-[#0E7866]">{texte}</p>}
  </div>;
}
