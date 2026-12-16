import {useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import {fn,supabase} from "../lib/supabase";
import {useWs} from "../lib/ws";
import Logo from "../components/Logo";
import {publicSite,startPlan} from "../lib/premierDepart.js";
import "./Bienvenue.css";

const choices=[
 ["idee","J’ai une idée","Décris ce que tu veux créer.","M12 2v20M2 12h20M5 5l14 14M19 5 5 19"],
 ["site","J’ai déjà un site","Choisis ce que tu veux améliorer.","M3 4h18v16H3zM3 9h18M6 6.5h1M9 6.5h1"],
 ["inspiration","Je cherche une idée","Explore des projets à adapter.","M12 2 22 12 12 22 2 12ZM12 8v8M8 12h8"]
];
const examples=[
 ["Services","Minute douce","Un salon de coiffure avec prise de rendez-vous en ligne, prestations et tarifs.","#f9d5bd"],
 ["Boutique","Studio Argile","Une boutique de céramiques artisanales avec collections, panier et retrait à l’atelier.","#c1dfce"],
 ["Logiciel","Relais","Un logiciel pour les conciergeries qui organise les arrivées, les ménages et les équipes.","#cbd5ff"],
 ["Cours","À main levée","Des ateliers de dessin pour débutants avec calendrier, niveaux et inscription.","#ffe395"],
 ["Services","Balade club","Une activité de promenade de chiens avec réservation de créneaux par quartier.","#bddffd"],
 ["Boutique","Les boutures","Une boutique de plantes avec conseils d’entretien et livraison locale.","#c4e7a4"]
];
const sky="url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg) center/cover";
function BienvenueHistorique(){
 const {session,ws,create,reload}=useWs(),nav=useNavigate();
 const [mode,pick]=useState(""),[step,go]=useState(0),[idea,write]=useState(""),[site,address]=useState("");
 const [theme,paint]=useState("ciel"),[sound,toggle]=useState(true),[error,warn]=useState(""),[busy,wait]=useState(false);
 const [category,filter]=useState("Tout"),[index,select]=useState(0);
 const audio=useRef(null),lock=useRef(false),id=useRef(null),heading=useRef(null);
 const list=examples.filter(x=>category==="Tout"||x[0]===category),current=list[index]||list[0];
 const plan=startPlan(mode,mode==="site"?site:mode==="idee"?idea:current[2]);
 useEffect(()=>{heading.current?.focus()},[step]);
 useEffect(()=>()=>{const ctx=audio.current;if(ctx)setTimeout(()=>ctx.close().catch(()=>{}),650)},[]);
 function ring(enabled=sound){
   if(!enabled)return;
   try{
    const ctx=audio.current??=new AudioContext();
    ctx.resume().catch(()=>{});
    [523.25,659.25,987.77].forEach((hz,i)=>{
      const o=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.078;
      o.frequency.value=hz;o.connect(gain);gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.034,t+.018);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.4);o.start(t);o.stop(t+.42);
    });
   }catch{/* Le son reste facultatif. */}
 }
 async function finish(data){
   if(!data||lock.current)return;
   lock.current=true;wait(true);warn("");ring();
   try{
    const user=session.user.id;
    id.current??=ws?.id??await create("","");
    const profile={...ws?.profile,mode:"explorer",type:ws?.profile?.type||"saas",apparence:theme,...(data.objectif?{objectif:data.objectif}:{})};
    const {error}=await supabase.from("workspaces").update({onboarded:true,profile}).eq("id",id.current).select("id").single();
    if(error)throw error;
    nav("/explorer/bureau",{replace:true,state:{premier:{user,ws:id.current,text:data.text,site:mode==="site"&&data.objectif==="diriger"?publicSite(site):null}}});
    await reload();
   }catch{lock.current=false;wait(false);warn("Ton espace n’a pas pu être ouvert. Réessaie sans quitter cette page.")}
 }
 const title=step===0?"Par où veux-tu commencer ?":step===2?"Choisis ton ambiance":mode==="site"?"Quelle est l’adresse de ton site ?":mode==="idee"?"Qu’as-tu en tête ?":"Quelle idée te parle ?";
 return <main className="b-welcome" style={{background:theme==="ciel"?"linear-gradient(160deg,#041438e8,#06469a99),"+sky:"#102b53"}}>
  <header><strong>Bingoo!</strong><button disabled={busy} aria-pressed={sound} onClick={()=>{toggle(!sound);if(sound)audio.current?.suspend().catch(()=>{});else ring(true)}}>{sound?"Son activé":"Son coupé"}</button></header>
  <section key={step}>
   <div className="bw-logo"><Logo height={54}/></div>
   <p>{step===0?"Bienvenue, je suis Mingoo.":"Étape "+(step+1)+" sur 3"}</p>
   <h1 tabIndex={-1} ref={heading}>{title}</h1>
   <fieldset disabled={busy}>
   {step===0?<div className="bw-cards">{choices.map(([key,label,desc,path])=><button key={key} onClick={()=>{pick(key);ring();go(1)}}>
    <svg aria-hidden="true" width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
    <strong>{label} ↗</strong><span>{desc}</span></button>)}</div>:
   step===2?<><div className="bw-cards bw-pair">{["ciel","uni"].map(k=><button key={k} aria-pressed={theme===k} onClick={()=>paint(k)}>
    <div className="bw-mini" style={{background:k==="ciel"?sky:"#102b53"}}><i/><i/><i/></div>
    <strong>{k==="ciel"?"Ciel Bingoo":"Bleu uni"} {theme===k?"✓":""}</strong></button>)}</div>
    <p>{mode==="site"?"Mingoo lancera le diagnostic de ton site.":"Ton message sera prêt à relire sur le bureau. Rien ne sera envoyé."}</p></>:
   mode==="idee"?<textarea aria-label="Ton idée" maxLength={1500} rows={5} value={idea} onChange={e=>write(e.target.value)} placeholder="Je veux créer un site pour mon restaurant avec réservation…"/>:
   mode==="site"?<><input aria-label="Adresse publique du site" inputMode="url" maxLength={500} value={site} onChange={e=>address(e.target.value)} placeholder="monsite.fr"/><p>Adresse publique sans paramètres ni identifiants.</p></>:
   <><div className="bw-tabs">{["Tout",...new Set(examples.map(x=>x[0]))].map(k=><button key={k} aria-pressed={category===k} onClick={()=>{filter(k);select(0)}}>{k}</button>)}</div>
   <article aria-live="polite" style={{background:current[3]}}><small>EXEMPLE DE PROJET · {current[0]}</small><h2>{current[1]}</h2><p>{current[2]}</p></article>
   {list.length>1&&<div className="bw-tabs"><button aria-label="Précédent" onClick={()=>select((index+list.length-1)%list.length)}>←</button><button onClick={()=>select((index+1+Math.floor(Math.random()*(list.length-1)))%list.length)}>Surprends-moi</button><button aria-label="Suivant" onClick={()=>select((index+1)%list.length)}>→</button></div>}</>}
   {step>0&&<button className="bw-next" disabled={!plan} onClick={()=>{if(step===2)finish(plan);else{ring();go(2)}}}>{busy?"Ouverture…":step===2&&mode!=="site"?"Ouvrir mon bureau":"Continuer"}</button>}
   <button className="bw-back" onClick={()=>step?go(step-1):finish(startPlan("skip",""))}>{step?"← Retour":"Passer et découvrir mon bureau"}</button>
   </fieldset>
   {error&&<p role="alert">{error}</p>}
  </section>
 </main>
}
const categories=["Fitness & Santé","Finance & Budget","Éducation","Intelligence artificielle","Marketing","E-commerce","Productivité","Immobilier","Voyage","Créateurs de contenu"];
const intents=[["Trouver une idée","Des SaaS qui gagnent déjà de l’argent dans ta niche."],["Vérifier mon idée","Est-ce que le marché existe et rapporte vraiment ?"],["Voir mes concurrents","Qui fait la même chose ?"],["Trouver des pubs","Les pubs et vidéos disponibles dans ton marché."]];
const goals=[500,1000,2000,3000,5000,10000,25000,50000,100000,1000000];
const card="rounded-2xl border border-slate-200 bg-white/95 p-5 text-left shadow-sm hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500";
function MiniCourbe({points,large=false}){const p=(Array.isArray(points)?points:[]).filter(x=>Number.isFinite(x.v)&&x.m<new Date().toISOString().slice(0,7));if(p.length<2)return null;const max=Math.max(1,...p.map(x=>x.v));const line=p.map((x,i)=>[i*120/(p.length-1),38-x.v/max*34].join(",")).join(" ");return <svg role="img" aria-label="Historique mensuel des revenus" viewBox="0 0 120 40" className={large?"w-full":"w-20"}><polyline points={line} fill="none" stroke="#16a34a" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>}
function ParcoursV7({onClose,onExplore,onIdea,workspaceId,initial=""}) {
 const [step,S]=useState(0),[intent,I]=useState(""),[goal,G]=useState(4),[category,C]=useState(""),[platform,P]=useState(""),[ambition,A]=useState(""),[idea,T]=useState(initial);
 
 const [catalog,setCatalog]=useState([]),[status,setStatus]=useState("loading"),[report,setReport]=useState(null);
 useEffect(()=>{let active=true;supabase.rpc("saas_carrousel_public").then(({data,error})=>{if(active){setCatalog(Array.isArray(data)?data:[]);setStatus(error?"error":"ready")}},()=>{if(active)setStatus("error")});return()=>{active=false}},[]);
 const names={"postiz.com":"Postiz","llmgateway.io":"LLM Gateway","scalereach.ai":"Scalereach","deeplead.io":"Deeplead","adspirer.com":"Adspirer","plugkit.co":"PlugKit"};
 const [sound,setSound]=useState(false),[selection,setSelection]=useState(null),[selectionError,setSelectionError]=useState(false),[retry,setRetry]=useState(0),[detail,setDetail]=useState(null);
 useEffect(()=>{if(step!==5)return;let active=true;setSelectionError(false);setSelection(null);if(!workspaceId){setSelectionError(true);return;}fn("v/explorer-accueil",{workspace_id:workspaceId,categorie:category||null,objectif:"idee",pays:null,anciennete:null,revenu_min:null}).then(d=>{if(!active)return;const cards=[...new Map((d.rubriques||[]).flatMap(r=>r.cartes||[]).filter(s=>s.domaine).map(s=>[s.domaine,s])).values()];setSelection({total:d.total,cards:cards.sort((a,b)=>(ambition==="Un petit SaaS qui monte"?(b.croissance??-Infinity)-(a.croissance??-Infinity):(b.revenu_30j??0)-(a.revenu_30j??0)))});S(6)},()=>{if(active)setSelectionError(true)});return()=>{active=false}},[step,workspaceId,category,ambition,retry]);
 useEffect(()=>{setDetail(null);if(!report?.domaine||!workspaceId)return;let active=true;fn("v/explorer-fiche",{workspace_id:workspaceId,domaine:report.domaine}).then(d=>{if(active)setDetail(d)},()=>{if(active)setDetail(false)});return()=>{active=false}},[report,workspaceId]);
 const money=s=>s.revenu_30j!=null?Number(s.revenu_30j).toLocaleString("fr-FR")+" $ / 30 j":s.succes?.mrr!=null?Number(s.succes.mrr).toLocaleString("fr-FR")+" $ MRR":"Revenu indisponible";
 const curve=s=>s.succes?.courbe??(s.jours||[]).map((v,i)=>({m:"2000-"+String(i+1).padStart(2,"0"),v:Number(v?.v??v)}));

 const preview=(s)=><div className="flex items-center gap-2 rounded-xl border bg-white p-3"><img alt="" className="h-8 w-8 rounded" src={"https://www.google.com/s2/favicons?sz=64&domain="+encodeURIComponent(s.domaine)}/><span className="flex-1 text-sm font-semibold">{s.nom||names[s.domaine]||s.domaine}</span><MiniCourbe points={curve(s)}/></div>;
 const query=[category,platform,ambition].filter(Boolean).join(" ");
 const choose=(setter,value)=>{setter(value);S(step+1)};
 return <div className="fixed inset-0 z-50 isolate overflow-y-auto text-[#0B1B33]">
 <div aria-hidden className="fixed -inset-[8%] -z-10" style={{background:"linear-gradient(#f6faffdf,#f6faffcf),url(/accueil/ciel-v7.webp) center / cover, #EEF5FC",animation:"v7Cloud 32s ease-in-out infinite alternate"}}/>
 <style>{`@keyframes v7Cloud{from{transform:translateX(-4%)}to{transform:translateX(4%)}} @keyframes v7Enter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @media(prefers-reduced-motion:reduce){.v7-enter{animation:none!important}}`}</style><header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/80 bg-white/90 px-5 py-4 backdrop-blur"><div className="flex items-center gap-2 font-bold"><Logo height={32}/>Bingoo!</div><progress aria-label="Progression" value={step+1} max={7} className="h-2 w-1/3 accent-[#0B1B33]"/><button onClick={()=>setSound(!sound)} aria-pressed={sound} aria-label="Son">{sound?"Son activé":"Son coupé"}</button></header>
 <main className={"mx-auto grid max-w-[1200px] gap-8 px-5 py-16 "+(step===6?"":"lg:grid-cols-[1.8fr_1fr]")}>
 <section key={step} className="min-w-0 v7-enter" style={{animation:"v7Enter .35s ease both"}}><button className="mb-8 text-sm" onClick={()=>step?S(step-1):onClose()}>← Retour</button>
 <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">{["Tu viens sur Bingoo pour quoi ?","Tu veux gagner combien par mois ?","Dans quel domaine veux-tu ton idée ?","Tu veux un site web ou une appli ?","Tu vises quoi exactement ?","Préparation de ta recherche","Ta sélection"][step]}</h1>
 {step===0&&<div className="grid gap-3 sm:grid-cols-2">{intents.map(([n,d])=><button key={n} className={card} onClick={()=>choose(I,n)}><div className="mb-4 flex min-h-28 flex-col justify-center gap-2 rounded-xl bg-slate-50 p-3">{catalog.length?catalog.slice(0,n==="Voir mes concurrents"?3:1).map(s=><div key={s.domaine}>{preview(s)}</div>):<span className="text-sm text-slate-500">{status==="loading"?"Chargement…":"Aperçu indisponible"}</span>}</div><strong>{n}</strong><p className="mt-2 text-sm text-slate-600">{d}</p></button>)}</div>}
 {step===1&&<div className="rounded-2xl bg-white/90 p-6 text-center"><div className="text-5xl font-bold">{goals[goal].toLocaleString("fr-FR")} €<small className="text-base"> /mois</small></div><input aria-label="Objectif mensuel" type="range" min="0" max="9" value={goal} onChange={e=>G(Number(e.target.value))} className="my-8 w-full accent-[#0B1B33]"/><p>Environ {Math.ceil(goals[goal]/39).toLocaleString("fr-FR")} clients à 39 €/mois, avant charges.</p><button className="mt-6 w-full rounded-xl bg-[#0B1B33] p-4 text-white" onClick={()=>S(2)}>Continuer →</button></div>}
 {step===2&&<div className="grid gap-3 sm:grid-cols-2">{categories.map(n=><button key={n} className={card} onClick={()=>choose(C,n)}>{n} →</button>)}</div>}
 {step===3&&<div className="grid gap-3 sm:grid-cols-2">{["Site web / SaaS","Application"].map(n=><button key={n} className={card} onClick={()=>choose(P,n)}><div className="mb-4 rounded-xl bg-blue-50 p-8 text-center text-3xl">▣</div>{n} →</button>)}</div>}
 {step===4&&<div className="grid gap-3 sm:grid-cols-2">{[["Un marché déjà prouvé","Des leaders établis."],["Un petit SaaS qui monte","Récent, plus petit."]].map(([n,d])=><button key={n} className={card} onClick={()=>choose(A,n)}><strong>{n}</strong><p>{d}</p></button>)}</div>}
 {step===5&&<div role="status" className="rounded-2xl bg-white p-8">{selectionError?<><p>La recherche est momentanément indisponible.</p><button onClick={()=>setRetry(x=>x+1)}>Réessayer</button></>:<p>Recherche des entreprises vérifiées…</p>}</div>}
 {step===6&&<div className="rounded-2xl bg-white p-6"><h2 className="mb-4 text-center text-2xl font-bold">Entreprises à découvrir</h2><p className="mb-5 text-center text-sm">{selection?.total!=null?`${selection.total} résultats dans le catalogue filtré`:"Résultats du catalogue"} · classés selon ton ambition.</p><div className="mb-6 grid gap-4 md:grid-cols-3">{(selection?.cards||[]).map(s=><article key={s.domaine} className="rounded-2xl border p-5 shadow-sm">{preview(s)}<p className="my-4 text-xl font-bold">{money(s)}</p><MiniCourbe points={curve(s)} large/><button className="mt-4 w-full rounded-xl bg-[#0B1B33] p-3 text-white" onClick={()=>setReport(s)}>Ouvrir le rapport ↗</button></article>)}</div>{intent==="Vérifier mon idée"&&<><textarea aria-label="Ton idée" value={idea} onChange={e=>T(e.target.value)} className="my-4 w-full rounded-xl border p-3"/><button disabled={!idea.trim()} onClick={()=>onIdea(idea)} className="mb-3 block rounded-xl bg-[#0B1B33] p-3 text-white disabled:opacity-50">Vérifier mon idée</button></>}<button onClick={()=>onExplore(`${intent}. Objectif : ${goals[goal]} €/mois. ${query}`)} className="rounded-xl bg-[#0B1B33] p-3 text-white">Continuer avec Mingoo →</button></div>}
 </section>{step!==6&&<aside className="self-start rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-lg lg:sticky lg:top-28"><h2 className="font-semibold">Mingoo prépare ta recherche</h2><div className="my-4 flex flex-wrap gap-2">{[intent,category,platform,ambition].filter(Boolean).map(t=><span key={t} className="rounded-lg bg-blue-50 px-3 py-2 text-sm">{t}</span>)}</div><p className="text-sm text-slate-600">Objectif : {goals[goal].toLocaleString("fr-FR")} €/mois</p><p className="mt-4 text-sm text-slate-600">{status==="loading"?"Chargement des relevés…":status==="error"?"Relevés indisponibles":catalog.length+" entreprises de la vitrine · aperçu non filtré"}</p><div className="mt-3 divide-y">{catalog.map(s=><button key={s.domaine} onClick={()=>setReport(s)} className="flex w-full items-center gap-3 py-3 text-left"><img alt="" className="h-8 w-8 rounded-lg" src={"https://www.google.com/s2/favicons?sz=64&domain="+encodeURIComponent(s.domaine)}/><span className="flex-1"><strong className="block text-sm">{s.nom||names[s.domaine]||s.domaine}</strong><small>{Number(s.succes.mrr).toLocaleString("fr-FR")} $ MRR</small></span><MiniCourbe points={s.succes.courbe}/></button>)}</div></aside>}</main>{report&&<div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/50 p-5"><section role="dialog" aria-modal="true" aria-label="Relevés de revenus" className="w-full max-w-2xl rounded-2xl bg-white p-6"><button className="float-right" onClick={()=>setReport(null)}>Fermer ✕</button><h2 className="text-2xl font-bold">{report.nom||names[report.domaine]||report.domaine}</h2><p className="my-4 text-xl">{money(detail||report)} · TrustMRR</p><MiniCourbe points={curve(detail||report)} large/>{detail&&<div className="my-4 space-y-2"><p>{detail.fait||detail.description}</p><p>{detail.categorie} · {detail.pays}</p>{detail.visiteurs_30j!=null&&<p>{detail.visiteurs_30j.toLocaleString("fr-FR")} visiteurs sur 30 jours</p>}{detail.source&&<a href={detail.source} target="_blank" rel="noreferrer">Source des revenus ↗</a>}</div>}<button className="mt-6 rounded-xl bg-blue-700 p-3 text-white" onClick={()=>onExplore("Créer une version originale de "+report.domaine+" ; "+query)}>Lancer ma version avec Mingoo</button></section></div>}</div>
}

export default function Bienvenue(){
 const {session,ws,create,reload}=useWs(),nav=useNavigate();
 const lock=useRef(false),id=useRef(null);const [error,setError]=useState("");
 async function finish(text){if(lock.current)return;lock.current=true;setError("");try{id.current??=ws?.id??await create("","");const {error}=await supabase.from("workspaces").update({onboarded:true,profile:{...ws?.profile,mode:"explorer",type:ws?.profile?.type||"saas",apparence:"ciel"}}).eq("id",id.current).select("id").single();if(error)throw error;nav("/explorer/bureau",{replace:true,state:{premier:{user:session.user.id,ws:id.current,text,site:null}}});await reload();}catch{lock.current=false;setError("Impossible d’ouvrir ton espace. Réessaie.");}}
 return <><ParcoursV7 workspaceId={ws?.id} onClose={()=>finish("")} onExplore={text=>finish("Aide-moi à trouver des opportunités : "+text)} onIdea={text=>finish("Analyse mon idée : "+text)}/>{error&&<div role="alert" className="fixed bottom-4 left-4 z-[70] rounded-xl bg-white p-4 text-red-700">{error}</div>}</>;
}
