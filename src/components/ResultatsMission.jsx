import {useState} from "react";

const sorts={score:"Meilleur score",cost:"Montant croissant",delay:"Délai le plus court",time:"Plus récent"};
const date=t=>new Date(t).toLocaleDateString("fr-FR");
function Group({items,group,simulated}){
  const [sort,setSort]=useState(""), [feedback,setFeedback]=useState("");
  const options=Object.keys(sorts).filter(k=>items.some(x=>x[k]!=null));
  const rows=sort?[...items].sort((a,b)=>a[sort]==null?(b[sort]==null?0:1):b[sort]==null?-1:
    (a[sort]-b[sort])*(sort==="score"||sort==="time"?-1:1)):items;
  const facts=r=>[...r.facts,r.time!=null?date(r.time):"",r.score!=null?"Score "+r.score+"/100":""].filter(Boolean);
  function copy(list,label){
    const text=list.map(r=>[r.title,r.description,facts(r).join(" · "),r.url||"Source à vérifier"].filter(Boolean).join("\n")).join("\n\n");
    navigator.clipboard?.writeText((simulated?"SIMULATION\n":"")+text).then(()=>setFeedback(label),()=>setFeedback("Copie indisponible."));
    if(!navigator.clipboard)setFeedback("Copie indisponible.");
  }
  const btn="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-blue-50";
  return <details className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-1 text-left text-slate-900">
    <summary className="cursor-pointer py-3 text-sm font-semibold text-blue-800">{group} ({items.length})</summary>
    {simulated&&<p className="text-sm text-amber-800">Simulation · données fictives</p>}
    <div className="flex flex-wrap gap-2 pb-2">
      {options.length>0&&items.length>1&&<select aria-label={"Trier · "+group} className={btn+" max-w-full"} value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="">Ordre de la mission</option>
        {options.map(k=><option key={k} value={k}>{k==="cost"&&group==="Fournisseurs"?"Prix unitaire croissant":sorts[k]}</option>)}
      </select>}
      {items.length>1&&<button type="button" className={btn} onClick={()=>copy(rows,"Liste copiée avec les sources disponibles.")}>Copier la liste</button>}
    </div>
    <p role="status" className="text-xs text-blue-800">{feedback}</p>
    <ul className="divide-y divide-slate-200">
      {rows.map((r,i)=><li className="space-y-2 py-4 [overflow-wrap:anywhere]" key={i}>
        <h4 className="text-base font-semibold">{r.title}</h4>
        {r.description&&<p className="text-sm font-normal leading-relaxed text-slate-700">{r.description}</p>}
        <div className="flex flex-wrap gap-1.5">{facts(r).map((x,j)=><span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700" key={j}>{x}</span>)}</div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {r.url&&!simulated?<a className="min-w-0 py-2 text-sm font-medium text-blue-700 underline underline-offset-2" href={r.url} target="_blank" rel="noopener noreferrer">Source · {new URL(r.url).hostname} ↗</a>:<span className="text-xs text-slate-600">{simulated?"Source simulée":"Source à vérifier"}</span>}
          <button type="button" className={btn} onClick={()=>copy([r],"Fiche copiée · "+r.title)}>Copier la fiche</button>
        </div>
      </li>)}
    </ul>
  </details>;
}
export default function ResultatsMission({cards=[],simulated=false}){
  return [...new Set(cards.map(c=>c.group))].map(group=><Group key={group} group={group} simulated={simulated} items={cards.filter(c=>c.group===group)}/>);
}
