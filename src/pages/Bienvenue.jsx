import {useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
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
export default function Bienvenue(){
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