import DevisProspect from "./DevisProspect";
import {offer,withOffer} from "../lib/offreMission.js";
import {useState} from "react";
import {demoContent,demoReady} from "../../supabase/functions/_shared/mingoo-demo.ts";

const currency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const money=n=>currency.format(n);
const btn="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50";
function Preview({p,openStudio,disabled}){
  const {html,creation}=demoContent({name:p.name,city:p.city,activity:p.activity});
  if(!demoReady(html))return <p role="alert">Aperçu indisponible. Le chiffrage reste consultable.</p>;
  function download(combined){
    const documentHtml=combined?withOffer(html,p):html;
    if(!demoReady(documentHtml))return;
    const a=document.createElement("a");
    const url=URL.createObjectURL(new Blob([documentHtml],{type:"text/html;charset=utf-8"}));
    a.href=url;
    a.download=(combined?"offre-demo-":"demo-")+p.name.replace(/[^a-z0-9-]+/ig,"-")+".html";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  return <div className="space-y-2">
    <iframe title={"Démonstration de "+p.name} sandbox="" referrerPolicy="no-referrer" srcDoc={html}
      className="h-[45dvh] w-full rounded-xl border border-slate-200 bg-white"/>
    <p className="text-xs text-slate-600">Démo non officielle. Le Studio reprend le brief pour une création distincte.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btn} onClick={()=>download(false)}>Télécharger le HTML</button>
      {p.price&&<button type="button" className={btn} onClick={()=>download(true)}>Télécharger l’offre avec la démo</button>}
      <button type="button" disabled={disabled} onClick={()=>openStudio(creation)} className="min-h-11 rounded-xl bg-blue-700 px-3 text-sm font-semibold text-white disabled:opacity-50">Ouvrir le brief dans le Studio</button>
    </div>
  </div>;
}

function Prospect({p,canDemo,openStudio,disabled}){
  const [preview,setPreview]=useState(false);
  const [feedback,setFeedback]=useState("");
  const t=p.price;
  const proposal=offer(p);
  async function copy(){
    try{await navigator.clipboard.writeText(proposal);setFeedback("Proposition copiée sans les chiffres internes.");}
    catch{setFeedback("Copie indisponible. Sélectionne le texte de la proposition.");}
  }
  return <article className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
    <div><h4 className="font-semibold">{p.name}</h4>
      <p className="text-xs text-slate-600">{[p.activity,p.city].filter(Boolean).join(" · ")}</p>
    </div>
    <p className="font-normal">Besoin à confirmer{p.need?" · "+p.need:""}</p>
    {p.url?<a className="inline-block text-blue-700 underline underline-offset-2" href={p.url} target="_blank" rel="noopener noreferrer">Voir la source · {new URL(p.url).hostname} ↗</a>:<p>Source à vérifier</p>}
    {t?<><div className="rounded-lg bg-white p-3">
      <p className="whitespace-pre-line font-normal leading-6">{proposal}</p>
      <button type="button" className={btn+" mt-2"} onClick={copy}>Copier la proposition</button>
      {feedback&&<p role="status" className="mt-1 text-xs">{feedback}</p>}
    </div>
    <div className="text-xs text-slate-600">Estimations internes · Coûts {money(t.couts)} · Marge {money(t.marge)}
      {t.marge<0&&<p className="mt-1 font-semibold text-red-700">Revois le tarif avant toute proposition.</p>}
    </div></>:<p className="text-amber-800">Chiffrage absent ou incohérent.</p>}
    {t&&<DevisProspect p={p}/>}
    {canDemo&&p.demo&&<button type="button" className={btn+" text-blue-700"} aria-expanded={preview} onClick={()=>setPreview(!preview)}>{preview?"Fermer l’aperçu":"Voir la démo privée"}</button>}
    {preview&&canDemo&&p.demo&&<Preview p={p} openStudio={openStudio} disabled={disabled}/>}
  </article>;
}
export default function ProspectsMission({mission,openStudio,disabled}){
  if(!mission.prospects?.length)return null;
  return <details className="rounded-xl border border-blue-100 p-2">
    <summary className="cursor-pointer py-2 font-semibold text-blue-800">Prospects et offres ({mission.prospects.length})</summary>
    <div className="space-y-3">{mission.prospects.map(p=><Prospect key={JSON.stringify(p)} p={p} canDemo={mission.demos} openStudio={openStudio} disabled={disabled}/>)}</div>
  </details>;
}
