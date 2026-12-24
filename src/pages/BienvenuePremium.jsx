import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, Rocket, TrendingUp, Video, Loader2 } from "lucide-react";
import { useWs } from "../lib/ws";
import { premiumActivationConfirmee } from "../lib/premiumWelcome.js";
import Logo from "../components/Logo";
import CielNuit from "../components/CielNuit";
import "./Bienvenue.css";

// Décor déterministe : aucune animation lourde ni dépendance réseau, respect du mouvement réduit.
const CONFETTIS=Array.from({length:42},(_,i)=>({left:((i*37+7)%100)+"%",delay:(i%12)*.115+"s",duration:(2.6+(i%7)*.23)+"s",angle:((i%5)-2)*55+"px",color:["#70b5ff","#fff2b0","#b1a1ff","#ffffff","#7fe0a8"][i%5]}));
export default function BienvenuePremium(){
  const {ws,reload}=useWs(),nav=useNavigate();
  const actif=premiumActivationConfirmee(ws);
  const [delai,setDelai]=useState(false),[essai,setEssai]=useState(0);
  useEffect(()=>{
    if(actif)return;
    let stop=false,timer,deadline=Date.now()+35000;
    async function verifier(){
      if(stop)return;
      if(Date.now()>=deadline){setDelai(true);return;}
      try{await reload();}catch{/* Un délai réseau ne vaut pas un paiement refusé. */}
      if(!stop)timer=setTimeout(verifier,2500);
    }
    timer=setTimeout(verifier,800);
    return()=>{stop=true;clearTimeout(timer);};
  },[actif,reload,essai]);
  const draft=ws?.profile?.onboarding_v1;
  const projet=!!(draft?.inspiration||draft?.idea)&&!["concurrents","publicites"].includes(draft?.intent);
  const bureau=()=>nav("/explorer/bureau",{replace:true}), construction=()=>nav("/explorer/bureau",{replace:true,state:{module:"build"}});
  return <div className="v7-onboarding v1-onboarding bingoo-night-page v1-premium-welcome">
    <CielNuit/>
    <header className="v1-welcome-logo"><Logo inverse height={48}/></header>
    {actif&&<div className="v1-welcome-confetti" aria-hidden="true">{CONFETTIS.map((c,i)=><i key={i} style={{left:c.left,animationDelay:c.delay,animationDuration:c.duration,background:c.color,"--drift":c.angle}}/>)}</div>}
    <main className="v1-welcome-main">
      {actif?<section className="v1-welcome-card v1-welcome-success">
        <div className="v1-welcome-orbit" aria-hidden="true"><span>✦</span><div><Rocket size={42} strokeWidth={1.7}/><i><Check size={17} strokeWidth={3}/></i></div><span>✧</span></div>
        <div className="v1-welcome-confirmed"><Check size={15}/> Bingoo Premium activé</div>
        <h1>Félicitations !</h1>
        <p className="v1-welcome-headline">La meilleure décision ?<br/>Celle de passer à l’action.</p>
        <p className="v1-welcome-text">{projet?"Aujourd’hui, ton idée devient un vrai projet. Bingoo va t’accompagner pour construire ton SaaS et préparer son lancement.":"Tu as franchi une nouvelle étape. Tout Bingoo est à toi pour découvrir, construire et développer ton prochain business."}</p>
        <div className="v1-welcome-next">
          <h2>{projet?"Ce qui t’attend maintenant":"Tout ce que tu peux faire maintenant"}</h2>
          <div><Rocket size={22}/><span><strong>Ton SaaS personnalisé</strong><small>{projet?"Analyse et construction de ton produit":"Trouver et construire ton prochain projet"}</small></span></div>
          <div><TrendingUp size={22}/><span><strong>Ton plan d’acquisition sur 30 jours</strong><small>Les actions pour préparer tes premiers clients</small></span></div>
          <div><Video size={22}/><span><strong>3 vidéos UGC de lancement</strong><small>Créées après la construction de ton SaaS</small></span></div>
        </div>
        <button className="v7-primary v1-welcome-cta" onClick={projet?construction:bureau}>{projet?"Voir mon SaaS se construire":"Découvrir mon bureau"} <ArrowRight size={19}/></button>
        <p className="v1-welcome-footer">Ton aventure commence maintenant.</p>
      </section>:<section className="v1-welcome-card v1-welcome-pending" aria-live="polite">
        <div className="v1-welcome-orbit" aria-hidden="true"><div><Loader2 size={37} className={delai?"":"v1-welcome-spinner"}/></div></div>
        <h1>{delai?"Encore un instant":"On vérifie ton abonnement…"}</h1>
        <p className="v1-welcome-text">{delai?"L’activation peut prendre un peu plus de temps. Tu peux vérifier de nouveau ou retrouver ton espace membre.":"Bingoo attend la confirmation de Stripe avant d’activer Premium."}</p>
        {delai&&<button className="v7-primary v1-welcome-cta" onClick={()=>{setDelai(false);setEssai(n=>n+1)}}>Vérifier à nouveau</button>}
        <button className="v1-welcome-skip" onClick={bureau}>Accéder à mon bureau</button>
      </section>}
    </main>
  </div>;
}
