import { useEffect, useState } from "react";
import Logo from "./Logo";
const categories=["Fitness & Santé","Finance & Budget","Éducation","Intelligence artificielle","Marketing","E-commerce","Productivité","Immobilier","Voyage","Créateurs de contenu"];
const intents=[["Trouver une idée","Des SaaS qui gagnent déjà de l’argent dans ta niche."],["Vérifier mon idée","Est-ce que le marché existe et rapporte vraiment ?"],["Voir mes concurrents","Qui fait la même chose ?"],["Trouver des pubs","Les pubs et vidéos disponibles dans ton marché."]];
const goals=[500,1000,2000,3000,5000,10000,25000,50000,100000,1000000];
const card="rounded-2xl border border-slate-200 bg-white/95 p-5 text-left shadow-sm hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500";
export default function ParcoursV7({onClose,onExplore,onIdea,initial=""}) {
 const [step,S]=useState(0),[intent,I]=useState(""),[goal,G]=useState(4),[category,C]=useState(""),[platform,P]=useState(""),[ambition,A]=useState(""),[idea,T]=useState(initial);
 useEffect(()=>{if(step===5){const id=setTimeout(()=>S(6),350);return()=>clearTimeout(id)}},[step]);
 const query=[category,platform,ambition].filter(Boolean).join(" ");
 const choose=(setter,value)=>{setter(value);S(step+1)};
 return <div className="fixed inset-0 z-50 isolate overflow-y-auto text-[#0B1B33]">
 <div aria-hidden className="bingoo-sky-page-bg fixed inset-0 -z-10" style={{background:"linear-gradient(#f6faff55,#f6faff55),url(/accueil/nuages-v7.webp) center / cover, #EEF5FC"}}/>
 <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/80 bg-white/90 px-5 py-4 backdrop-blur"><div className="flex items-center gap-2 font-bold"><Logo height={32}/>Bingoo!</div><progress aria-label="Progression" value={step+1} max={7} className="h-2 w-1/3 accent-[#0B1B33]"/><button onClick={onClose} aria-label="Fermer">✕</button></header>
 <main className="mx-auto grid max-w-6xl gap-8 px-5 py-12 lg:grid-cols-[1.7fr_1fr]">
 <section className="min-w-0"><button className="mb-8 text-sm" onClick={()=>step?S(step-1):onClose()}>← Retour</button>
 <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">{["Tu viens sur Bingoo pour quoi ?","Tu veux gagner combien par mois ?","Dans quel domaine veux-tu ton idée ?","Tu veux un site web ou une appli ?","Tu vises quoi exactement ?","Préparation de ta recherche","Ta sélection"][step]}</h1>
 {step===0&&<div className="grid gap-3 sm:grid-cols-2">{intents.map(([n,d])=><button key={n} className={card} onClick={()=>choose(I,n)}><div className="mb-6 rounded-xl bg-blue-50 p-4 text-2xl">↗</div><strong>{n}</strong><p className="mt-2 text-sm text-slate-600">{d}</p></button>)}</div>}
 {step===1&&<div className="rounded-2xl bg-white/90 p-6 text-center"><div className="text-5xl font-bold">{goals[goal].toLocaleString("fr-FR")} €<small className="text-base"> /mois</small></div><input aria-label="Objectif mensuel" type="range" min="0" max="9" value={goal} onChange={e=>G(Number(e.target.value))} className="my-8 w-full accent-[#0B1B33]"/><p>Environ {Math.ceil(goals[goal]/39).toLocaleString("fr-FR")} clients à 39 €/mois, avant charges.</p><button className="mt-6 w-full rounded-xl bg-[#0B1B33] p-4 text-white" onClick={()=>S(2)}>Continuer →</button></div>}
 {step===2&&<div className="grid gap-3 sm:grid-cols-2">{categories.map(n=><button key={n} className={card} onClick={()=>choose(C,n)}>{n} →</button>)}</div>}
 {step===3&&<div className="grid gap-3 sm:grid-cols-2">{["Site web / SaaS","Application"].map(n=><button key={n} className={card} onClick={()=>choose(P,n)}><div className="mb-4 rounded-xl bg-blue-50 p-8 text-center text-3xl">▣</div>{n} →</button>)}</div>}
 {step===4&&<div className="grid gap-3 sm:grid-cols-2">{[["Un marché déjà prouvé","Des leaders établis."],["Un petit SaaS qui monte","Récent, plus petit."]].map(([n,d])=><button key={n} className={card} onClick={()=>choose(A,n)}><strong>{n}</strong><p>{d}</p></button>)}</div>}
 {step===5&&<p role="status">Préparation de tes critères…</p>}
 {step===6&&<div className="rounded-2xl bg-white p-6"><p>Retrouve les références du catalogue dans Explorer.</p>{intent==="Vérifier mon idée"&&<><textarea aria-label="Ton idée" value={idea} onChange={e=>T(e.target.value)} className="my-4 w-full rounded-xl border p-3"/><button disabled={!idea.trim()} onClick={()=>onIdea(idea)} className="mb-3 block rounded-xl bg-[#0B1B33] p-3 text-white disabled:opacity-50">Vérifier mon idée</button></>}<button onClick={()=>onExplore(query)} className="rounded-xl bg-[#0B1B33] p-3 text-white">Explorer gratuitement →</button></div>}
 </section><aside className="self-start rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-lg lg:sticky lg:top-28"><h2 className="font-semibold">Mingoo prépare ta recherche</h2><div className="my-4 flex flex-wrap gap-2">{[intent,category,platform,ambition].filter(Boolean).map(t=><span key={t} className="rounded-lg bg-blue-50 px-3 py-2 text-sm">{t}</span>)}</div><p className="text-sm text-slate-600">Objectif : {goals[goal].toLocaleString("fr-FR")} €/mois</p><p className="mt-4 text-sm text-slate-600">Les résultats réels seront consultables dans Explorer.</p></aside></main></div>
}
