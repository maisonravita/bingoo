import { useEffect, useRef, useState } from "react";
import CompanyLogo from "./CompanyLogo";
import Preuve from "./Preuve";

// Extrait de notre catalogue (saas_carrousel_public) : aperçu publié par le SaaS lui-même, revenu avec sa preuve et sa date.
function Apercu({ c }) {
 const [ko,setKo]=useState(false);
 return c.image&&!ko?<img src={c.image} alt={`Aperçu de ${c.nom}`} loading="lazy" referrerPolicy="no-referrer" onError={()=>setKo(true)} className="aspect-video w-full object-cover"/>
  :<div className="grid aspect-video w-full place-items-center bg-gradient-to-br from-[#E5F0FF] to-[#F8FAFE]"><CompanyLogo name={c.nom} url={"https://"+c.domaine} className="h-16 w-16 rounded-2xl" pad="p-1"/></div>;
}

export default function AffichesSaas({ catalogue, lancer, occupe, explorer }) {
 const piste=useRef(null), n=catalogue.length;
 const [pause,setPause]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const [survol,setSurvol]=useState(false);
 useEffect(()=>{
   if(pause||survol||n<4)return;
   let frame,last=0,pos=piste.current.scrollLeft;
   const tick=t=>{const el=piste.current;if(!el||!el.children[n])return;
     if(last&&!document.hidden){const limite=el.children[n].offsetLeft-el.children[0].offsetLeft;pos+=Math.min(t-last,50)*.035;if(pos>=limite)pos-=limite;el.scrollLeft=pos;}
     last=t;frame=requestAnimationFrame(tick);
   };frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[pause,survol,n]);
 if(!n)return null;
 return <section id="parcours-v7" aria-labelledby="titre-affiches" className="mx-auto max-w-[1320px] px-3 py-12 sm:py-16">
 <div className="mx-auto mb-6 max-w-3xl text-center text-white drop-shadow-md"><p className="text-xs font-semibold tracking-[.22em]">L’INSPIRATION COMMENCE ICI</p><h2 id="titre-affiches" className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Et si c’était ton prochain business ?</h2><p className="mt-3 text-white">Des entreprises réelles. Leurs revenus, avec la source.</p></div>
 <div ref={piste} onMouseEnter={()=>setSurvol(true)} onMouseLeave={()=>setSurvol(false)} onFocus={()=>setPause(true)} onPointerDown={()=>setPause(true)} className="relative flex gap-5 overflow-x-auto py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
 {(n<4?catalogue:[...catalogue,...catalogue]).map((c,i)=><article key={c.domaine+i} className="flex w-[85%] shrink-0 flex-col overflow-hidden rounded-[26px] border border-white/80 bg-white shadow-xl transition-transform hover:-translate-y-1 sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
 <Apercu c={c}/>
 <div className="flex flex-1 flex-col p-5"><h3 className="text-xl font-bold tracking-tight">{c.nom}</h3><p className="text-xs text-slate-500">{c.domaine}</p>
 <Preuve c={c} className="my-4"/>
 <p className="mb-4 text-sm leading-relaxed text-slate-600">{c.fait}</p><button disabled={occupe} onClick={()=>lancer(c.domaine)} className="mt-auto rounded-xl bg-[#0B1B33] px-4 py-3 text-sm font-semibold text-white">Lancer ma version →</button></div></article>)}
 </div><div className="flex items-center justify-center gap-5 text-white"><button className="rounded-full bg-[#0B1B33]/70 px-4 py-2 text-sm" disabled={occupe} onClick={explorer}>Découvrir toutes les opportunités →</button><button className="text-xs underline underline-offset-4" onClick={()=>setPause(!pause)}>{pause?"Reprendre":"Pause"}</button></div></section>;
}
