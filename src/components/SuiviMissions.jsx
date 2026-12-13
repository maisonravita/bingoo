import ResultatsMission from "./ResultatsMission";
import ProspectsMission from "./ProspectsMission";
import MessagesMission from "./MessagesMission";
import {useEffect,useRef,useState} from "react";
import {fn} from "../lib/supabase";

const labels={active:"En cours",pause:"En pause",arretee:"Arrêtée",terminee:"Terminée",echec:"En échec"};
const verbs={cadrer:"Cadrage",rechercher:"Recherche",comparer:"Comparaison",demandes:"Demandes",bilan:"Bilan",evaluer:"Évaluation",analyser:"Analyse",creer:"Création",collecter:"Collecte",lire:"Lecture",classer:"Classement",changements:"Changements",besoins:"Besoins",tarifer:"Tarifs",propositions:"Propositions"};
const euro=n=>Number(n).toLocaleString("fr-FR",{style:"currency",currency:"EUR",maximumFractionDigits:4});
const date=t=>new Date(t).toLocaleString("fr-FR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const btn="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50";

export default function SuiviMissions({workspace,back,submit,openStudio}) {
  const [rows,setRows]=useState(null), [error,setError]=useState(""), [pending,setPending]=useState(false), [choice,setChoice]=useState(null);
  const lock=useRef(false);
  async function refresh(m,action,decision){
    if(lock.current)return;
    lock.current=true;setPending(true);setError("");setChoice(null);
    try{
      if(action)await fn(decision?(action==="envoyer"?"v/envoyer":"v/demande"):"v/suivi",{workspace_id:workspace,mission_id:m.id,version:m.version,action,...decision});
      const data=await fn("v/suivi",{workspace_id:workspace});
      if(!Array.isArray(data.missions))throw Error("Suivi indisponible.");
      setRows(data.missions);
    }catch(e){setError(e.message||"Actualise le suivi avant de réessayer.");}
    finally{lock.current=false;setPending(false);}
  }
  useEffect(()=>{refresh();},[workspace]);
  return <section aria-busy={pending} className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <button type="button" className={btn} onClick={back}>← Retour</button>
      <button type="button" className={btn} disabled={pending} onClick={()=>refresh()}>{pending?"Mise à jour…":"Actualiser"}</button>
    </div>
    <h3 className="text-lg font-semibold">Mes missions</h3>
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
    {rows?.length===0&&<div className="rounded-2xl bg-slate-50 p-5"><p>Tu n’as pas encore de mission confirmée dans cet espace.</p><button type="button" onClick={back} className={btn+" mt-3"}>Préparer une mission</button></div>}
    {rows?.length===20&&<p>Les 20 dernières missions confirmées sont affichées.</p>}
    {rows?.map(m=>{
      const done=m.steps.filter(s=>s.done).length;
      const active=m.state==="active",paused=m.state==="pause";
      const next=m.steps.find(s=>!s.done);
      const disabled=pending||!!error;
      return <article key={m.id} className="space-y-3 rounded-2xl border border-slate-200 p-4 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>{m.title}</strong>
          <span className={"rounded-full px-2.5 py-1 text-xs font-semibold "+(active?"bg-blue-50 text-blue-800":paused?"bg-amber-50 text-amber-900":m.state==="terminee"?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-700")}>{labels[m.state]||m.state}</span></div>
        <p className="text-base leading-snug">{m.objective}</p>
        <div><div className="mb-2 flex justify-between gap-2 text-xs text-slate-600"><span>{done}/{m.steps.length} étapes réussies</span>{(active||paused)&&next&&<span>{verbs[next.key]||next.key}</span>}</div>
          <div className="flex gap-1">{m.steps.map(s=><span key={s.key} title={verbs[s.key]||s.key} className={"h-1.5 flex-1 rounded-full "+(s.done?"bg-blue-600":"bg-slate-200")}/>)}</div></div>
        <div className="text-xs leading-5 text-slate-600">Calcul utilisé · {euro(m.spent)} sur {euro(m.max)}<br/>Échéance · {date(m.end)}</div>
        <details><summary className="cursor-pointer py-2 font-semibold text-blue-700">Résultats et historique</summary>
          <p className="whitespace-pre-wrap text-sm font-normal leading-6">{m.report}</p>
          <ol className="mt-3 space-y-2 border-l pl-3">{m.history.map((h,i)=><li key={i} className="text-sm font-normal"><span className="block text-xs text-slate-500">{date(h.at)} · {h.ok?"Réussi":"À vérifier"}</span>{h.text}</li>)}</ol>
        </details>
        <ResultatsMission cards={m.cards}/>
        <ProspectsMission mission={m} openStudio={openStudio} disabled={disabled}/>
        <MessagesMission mission={m} disabled={disabled} save={refresh}/>
        {m.demos&&<button type="button" disabled={disabled} className={btn+" text-blue-700"} onClick={()=>submit("Démos mission "+m.id)}>Préparer les démos privées</button>}
        {(active||paused)&&<div className="flex flex-wrap gap-2">
          {choice?.id===m.id?<><p className="w-full font-normal">{choice.op==="arreter"?"Arrêter définitivement cette mission ? Les résultats restent disponibles.":"Reprendre dans les limites prévues ? Les prochaines étapes peuvent consommer le budget restant."}</p>
            <button type="button" disabled={disabled} className={btn} onClick={()=>setChoice(null)}>Annuler</button>
            <button type="button" disabled={disabled} className={btn+" text-blue-800"} onClick={()=>refresh(m,choice.op)}>{choice.op==="arreter"?"Confirmer l’arrêt":"Confirmer la reprise"}</button></>:
          <><button type="button" className={btn} disabled={disabled||(paused&&Date.parse(m.end)<=Date.now())} onClick={()=>active?refresh(m,"pause"):setChoice({id:m.id,op:"reprendre"})}>{active?"Mettre en pause":"Reprendre"}</button>
          <button type="button" className={btn+" text-red-700"} disabled={disabled} onClick={()=>setChoice({id:m.id,op:"arreter"})}>Arrêter</button></>}
        </div>}
      </article>
    })}
  </section>;
}
