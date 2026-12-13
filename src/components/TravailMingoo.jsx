import {useEffect,useRef,useState} from "react";
import Logo from "./Logo";
import {progress,label} from "../lib/progressionMission.js";
const date=t=>Number.isFinite(Date.parse(t))?new Date(t).toLocaleString("fr-FR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"";
export function CompteurMission({mission}){
 const {count,steps}=progress(mission);
 return steps.length?<div className="mt-2">
  <div aria-hidden className="flex gap-1">{steps.map(s=><span key={s.id} className={"h-1.5 flex-1 rounded-full "+(s.done?"bg-teal-600":"bg-slate-200")}/>)}</div>
  <span className="text-sm">{count} sur {steps.length} étapes réussies</span>
 </div>:null;
}
export default function TravailMingoo({missions,refresh,failed,stamp,activity}){
 const ref=useRef(null),[selected,select]=useState(null);
 const m=missions.find(x=>x.id===selected)??missions[0];
 const p=m&&progress(m);
 useEffect(()=>{if(!m)ref.current?.close()},[m]);
 if(!m)return failed?<button className="mt-2 rounded-full bg-white px-4 py-2 text-slate-900" onClick={refresh}>Suivi indisponible · Réessayer</button>:null;
 return <div className="mt-2 text-sm text-slate-900">
  <button type="button" className="inline-flex max-w-full items-center gap-2 rounded-2xl bg-[#09254d] px-4 py-2.5 font-semibold text-white shadow-md hover:bg-blue-900" onClick={()=>ref.current.showModal()}>
   <span className={"h-2 w-2 rounded-full "+(failed?"bg-amber-400":m.state==="active"?"bg-cyan-300 motion-safe:animate-pulse":"bg-slate-300")}/>
   {failed?"Suivi à actualiser":"Suivre Mingoo"} · {p.steps.length?p.count+"/"+p.steps.length:p.state} →
  </button>
  <dialog ref={ref} aria-labelledby="titre-travail" className="m-auto max-h-[92dvh] w-[94vw] max-w-2xl overflow-auto rounded-3xl bg-slate-50 text-left text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm">
   <div className="bg-gradient-to-br from-[#08234b] to-[#125fd4] p-5 text-white sm:p-7">
    <div className="flex items-center gap-3"><Logo height={36}/><h2 id="titre-travail" className="flex-1 text-xl font-semibold">Journal de Mingoo</h2><button className="min-h-11 rounded-xl border border-white/40 px-3" onClick={()=>ref.current.close()}>Fermer</button></div>
    {missions.length>1&&<select aria-label="Choisir la mission" className="mt-4 w-full rounded-xl bg-white p-3 text-base text-slate-900" value={m.id} onChange={e=>select(e.target.value)}>{missions.map(x=><option key={x.id} value={x.id}>{progress(x).state} · {x.objective}</option>)}</select>}
    <p className="mt-5 text-blue-100">{p.title} · {p.state}</p>
    <h3 className="mt-1 break-words text-xl font-semibold">{m.objective}</h3>
    <div aria-live="polite" className="mt-5 rounded-2xl bg-white p-4 text-slate-900">
     <CompteurMission mission={m}/>
     {p.next&&<p className="mt-2">Prochaine étape prévue · {label(p.next)}</p>}
     {p.next&&date(m.next_at)&&<p>Passage prévu le {date(m.next_at)}</p>}
     {p.pending>0&&<p className="mt-2 font-semibold text-amber-800">{p.pending} message(s) en attente de validation</p>}
    </div>
   </div>
   <div className="p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-2"><p role="status">{failed?"Actualisation impossible · données précédentes":"Relevé du "+date(stamp)}<br/>Actualisation toutes les 30 s</p><button className="min-h-11 rounded-xl border bg-white px-3" onClick={refresh}>Actualiser</button></div>
    <h3 className="mt-5 font-semibold">Actions enregistrées</h3>
    {!p.journal.length&&<p className="mt-2">Aucune action enregistrée pour le moment.</p>}
    <ol>{p.journal.map((x,i)=><li key={x.at+i} className="mt-3 rounded-xl border bg-white p-4">
     <div className="flex flex-wrap justify-between gap-2"><strong className={x.ok?"text-teal-800":"text-amber-800"}>{label(x.step)} · {x.ok?"Réussie":"Non aboutie"}</strong><time>{date(x.at)}</time></div>
     <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{x.text}</p>
    </li>)}</ol>
    <button className="mt-5 w-full rounded-xl bg-blue-700 p-3 font-semibold text-white" onClick={()=>{ref.current.close();activity()}}>Voir les résultats dans Mon activité</button>
   </div>
  </dialog>
 </div>
}