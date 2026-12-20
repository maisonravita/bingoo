import { useState } from "react";
import { ArrowRight, Check, Copy, Rocket } from "lucide-react";
import { etapesMiseEnLigne } from "../lib/miseEnLigne.js";
import { copier } from "../lib/presse.js";

// Juste après le passage à Pro : le SaaS est en ligne, voici ce qu'il reste à faire, dans l'ordre, jusqu'au premier
// encaissement. Chaque ligne ouvre le bon onglet des réglages (ou l'étape 5). Disparaît quand tout est fait.
const cle = (id) => `bingoo-mise-en-ligne:${id}`;
const lire = (id) => { try { return JSON.parse(localStorage.getItem(cle(id)) ?? "{}"); } catch { return {}; } };

export default function ApresMiseEnLigne({ app, onOnglet, onClients }) {
  const [vu, setVu] = useState(() => lire(app.id));
  const [copie, setCopie] = useState(false);
  const marquer = (k) => { const n = { ...vu, [k]: true }; setVu(n); try { localStorage.setItem(cle(app.id), JSON.stringify(n)); } catch { /* stockage indisponible */ } };
  const etapes = etapesMiseEnLigne(app, vu);
  const faites = etapes.filter((e) => e.fait).length;
  if (faites === etapes.length) return null;
  const prochaine = etapes.find((e) => !e.fait);
  const adresse = `https://www.bingoo.fr/#/app/${app.slug}`;
  const aller = (e) => { if (e.onglet) { onOnglet(e.onglet); if (e.id === "prix") marquer("prix"); } else if (e.id === "clients") { marquer("clients"); onClients(); } };
  return <div className="mt-4 rounded-xl border border-[#BFD6F6] bg-[#F5F9FF] p-4 sm:p-5">
    <p className="flex items-center gap-2 text-[17px] font-bold text-[#10243E]"><Rocket size={18} className="text-[#1765E8]"/> Ton SaaS est en ligne · {faites}/{etapes.length}</p>
    <div className="mt-2 h-1.5 rounded-full bg-[#D5E3F2]"><div className="h-full rounded-full bg-[#1765E8]" style={{ width: `${(faites / etapes.length) * 100}%` }}/></div>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-[13px] text-[#10243E]">{adresse}</code>
      <button onClick={async () => setCopie(await copier(adresse))} className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] bg-white px-3 py-2 text-[14px] font-semibold text-[#164781]">{copie ? <><Check size={15}/> Copiée</> : <><Copy size={15}/> Copier l'adresse</>}</button>
    </div>
    <ol className="mt-4 space-y-2">{etapes.map((e) => <li key={e.id} className={`flex items-start gap-3 rounded-xl px-3 py-2.5 ${e === prochaine ? "bg-white shadow-sm" : ""}`}>
      <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[13px] font-bold ${e.fait ? "bg-[#167A3E] text-white" : e === prochaine ? "bg-[#1765E8] text-white" : "bg-[#EAF2FF] text-[#1765E8]"}`}>{e.fait ? <Check size={14}/> : etapes.indexOf(e) + 1}</span>
      <div className="min-w-0 flex-1">
        <p className={`text-[15px] font-semibold ${e.fait ? "text-[#52647B] line-through" : "text-[#10243E]"}`}>{e.titre}</p>
        {!e.fait && <p className="text-[14px] text-[#52647B]">{e.texte}</p>}
      </div>
      {!e.fait && (e.onglet || e.id === "clients") && <button onClick={() => aller(e)} className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[14px] font-semibold ${e === prochaine ? "bg-[#1765E8] text-white" : "border border-[#D5E3F2] bg-white text-[#164781]"}`}>{e.id === "stripe" ? "Connecter" : e.id === "clients" ? "Voir le plan" : "Ouvrir"} <ArrowRight size={15}/></button>}
    </li>)}</ol>
  </div>;
}
