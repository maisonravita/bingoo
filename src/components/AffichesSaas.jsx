import { useEffect, useRef, useState } from "react";

// Aperçus des pages publiques du catalogue (sources dans scripts/captures/explorer-lignes.json).
// Les chiffres, eux, proviennent exclusivement de la vitrine publique actuelle.
const affiches = [
  ["postiz.com", "Postiz", "Planifier ses publications sur plusieurs réseaux sociaux."],
  ["llmgateway.io", "LLM Gateway", "Accéder à plusieurs modèles d’IA avec une seule API."],
  ["scalereach.ai", "Scalereach", "Transformer une vidéo longue en extraits sous-titrés."],
  ["deeplead.io", "Deeplead", "Repérer les prospects et personnaliser les relances."],
  ["adspirer.com", "Adspirer", "Piloter ses campagnes publicitaires depuis un assistant IA."],
  ["plugkit.co", "PlugKit", "Automatiser la création et la publication de contenus."],
];

function CourbeRevenu({ valeurs }) {
 const v=Array.isArray(valeurs)?valeurs.filter(x=>x && typeof x.m==="string" && /^\d{4}-\d{2}$/.test(x.m) && x.m < new Date().toISOString().slice(0,7)).sort((a,b)=>a.m.localeCompare(b.m)).slice(-6).map(x=>x.v):[];
 if(v.length<2||v.some(x=>typeof x!=="number"||!Number.isFinite(x)||x<0))return <p className="mt-2 text-xs text-slate-500">Historique non disponible</p>;
 const max=Math.max(...v,1), pts=v.map((x,i)=>[5+i*290/(v.length-1),65-x/max*58]);
 const line=pts.map(p=>p.join(",")).join(" ");
 const color=v.at(-1)>=v[0]?"#059669":"#dc2626";
 return <div className="mt-3"><svg viewBox="0 0 300 72" className="w-full" role="img" aria-label={"Historique mensuel en dollars : "+v.join(", ")}><polygon points={"5,70 "+line+" 295,70"} fill={color} opacity=".10"/><polyline points={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"/>{pts.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.5" fill={color}/>)}</svg><p className="text-xs text-slate-500">Revenus mensuels · {v.length} mois</p></div>;
}

export default function AffichesSaas({ revenus, lancer, occupe, explorer }) {
 const piste=useRef(null);
 const [pause,setPause]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const [survol,setSurvol]=useState(false);
 useEffect(()=>{
   if(pause||survol)return;
   let frame,last=0,pos=piste.current.scrollLeft;
   const tick=t=>{const el=piste.current;if(!el)return;
     if(last&&!document.hidden){const limite=el.children[6].offsetLeft-el.children[0].offsetLeft;pos+=Math.min(t-last,50)*.035;if(pos>=limite)pos-=limite;el.scrollLeft=pos;}
     last=t;frame=requestAnimationFrame(tick);
   };frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[pause,survol]);
 return <section id="parcours-v7" aria-labelledby="titre-affiches" className="mx-auto max-w-[1320px] px-3 py-12 sm:py-16">
 <div className="mx-auto mb-6 max-w-3xl text-center text-white drop-shadow-md"><p className="text-xs font-semibold tracking-[.22em]">L’INSPIRATION COMMENCE ICI</p><h2 id="titre-affiches" className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Et si c’était ton prochain business ?</h2><p className="mt-3 text-white">Des entreprises réelles. Des opportunités à explorer.</p></div>
 <div ref={piste} onMouseEnter={()=>setSurvol(true)} onMouseLeave={()=>setSurvol(false)} onFocus={()=>setPause(true)} onPointerDown={()=>setPause(true)} className="relative flex gap-5 overflow-x-auto py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
 {[...affiches,...affiches].map(([domaine,nom,description],i)=><article key={domaine+i} className="flex w-[85%] shrink-0 flex-col overflow-hidden rounded-[26px] border border-white/80 bg-white shadow-xl transition-transform hover:-translate-y-1 sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
 <img src={`/accueil/affiches/${domaine}.jpg`} alt={`Page d’accueil de ${nom}`} width="720" height="405" className="aspect-video w-full object-cover"/>
 <div className="flex flex-1 flex-col p-5"><h3 className="text-xl font-bold tracking-tight">{nom}</h3><p className="text-xs text-slate-500">{domaine}</p>
 <div className="my-4 rounded-2xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Revenu vérifié</p><p className="mt-1 text-lg font-bold text-emerald-800">{revenus.get(domaine)?.label||"Non disponible"}</p>{revenus.get(domaine)?.croissance && <p className="text-sm font-semibold text-slate-700">{revenus.get(domaine).croissance} sur 30 jours</p>}<CourbeRevenu valeurs={revenus.get(domaine)?.courbe}/>{revenus.get(domaine)?.date && <p className="mt-1 text-xs text-slate-500">TrustMRR · {revenus.get(domaine).date.slice(0,10)}</p>}</div>
 <p className="mb-4 text-sm leading-relaxed text-slate-600">{description}</p><button disabled={occupe} onClick={()=>lancer(domaine)} className="mt-auto rounded-xl bg-[#0B1B33] px-4 py-3 text-sm font-semibold text-white">Lancer ma version →</button></div></article>)}
 </div><div className="flex items-center justify-center gap-5 text-white"><button className="rounded-full bg-[#0B1B33]/70 px-4 py-2 text-sm" disabled={occupe} onClick={explorer}>Découvrir toutes les opportunités →</button><button className="text-xs underline underline-offset-4" onClick={()=>setPause(!pause)}>{pause?"Reprendre":"Pause"}</button></div></section>;
}
