import {useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import {fn,supabase} from "../lib/supabase";
import {useWs} from "../lib/ws";
import Logo from "../components/Logo";
import CompanyLogo from "../components/CompanyLogo";
import CatalogueSaas from "../components/CatalogueSaas";
import ApplisMobiles from "../components/ApplisMobiles";
import {ArrowRight, ArrowUpRight, BarChart3, Bookmark, Check, Compass, Globe2, Megaphone, Search, ShieldCheck, Volume2, VolumeX} from "lucide-react";
import {scopeFor} from "../lib/briefExplorer";
import {readSeries,selectCompanies,verifiedValue} from "../lib/onboardingV7";

import "./Bienvenue.css";

const intents=[["Trouver une idée","Des SaaS qui gagnent déjà de l’argent dans ta niche."],["Vérifier mon idée","Est-ce que le marché existe et rapporte vraiment ?"],["Voir mes concurrents","Qui fait la même chose ?"],["Trouver des pubs","Les pubs et vidéos disponibles dans ton marché."]];
const goals=[500,1000,2000,3000,5000,10000,25000,50000,100000,1000000];
const intentIcons=[Compass,ShieldCheck,BarChart3,Megaphone];
const number=value=>Number(value).toLocaleString("fr-FR");
const safeLink=value=>typeof value==="string"&&/^https:\/\//i.test(value)?value:undefined;
const formatDate=value=>value&&!Number.isNaN(Date.parse(value))?new Date(value).toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}):"";
const compact=value=>Number(value).toLocaleString("fr-FR",{notation:"compact",maximumFractionDigits:1});
const objective=intent=>intent==="Voir mes concurrents"?"vendre":intent==="Vérifier mon idée"?"creer":"idee";
function MiniCourbe({company,large=false}){
 const series=readSeries(company);
 if(!series)return large?<div className="v7-no-chart">Historique non disponible pour cette entreprise.</div>:null;
 const {points,daily}=series,W=large?640:120,H=large?170:40,left=large?58:2,right=W-(large?18:2),top=large?12:3,bottom=H-(large?28:3);
 const max=Math.max(...points.map(p=>p.value),1),span=points.at(-1).index-points[0].index;
 const x=p=>left+(p.index-points[0].index)/span*(right-left);
 const y=value=>bottom-value/max*(bottom-top);
 const line=points.map(p=>x(p)+","+y(p.value)).join(" ");
 return <div className={large?"v7-chart-wrap":"v7-spark"}><svg role="img" aria-label={(daily?"Encaissements journaliers":"Revenus mensuels")+" en dollars, de "+number(Math.min(...points.map(p=>p.value)))+" à "+number(max)+" $"} viewBox={`0 0 ${W} ${H}`} className={large?"v7-chart":"v7-chart-mini"}>
  {large&&[0,max/2,max].map(t=><g key={t}><line x1={left} x2={right} y1={y(t)} y2={y(t)} stroke="#e0e9f4" strokeDasharray="4 4"/><text x={left-7} y={y(t)+4} textAnchor="end" fill="#52647b" fontSize="11">{compact(t)} $</text></g>)}
  <polygon points={`${left},${bottom} ${line} ${right},${bottom}`} fill="#cfe5ff" opacity=".8"/>
  <polyline points={line} fill="none" stroke="#1765E8" strokeWidth={large?2.3:1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/>
  {large&&points.map((p,i)=><circle key={p.index} cx={x(p)} cy={y(p.value)} r={i===points.length-1?4:2.5} fill="#1765E8"><title>{p.date||`Relevé ${i+1}`} : {number(p.value)} $</title></circle>)}
 </svg>{large&&<div className="v7-chart-caption"><span>{formatDate(points[0].date)||"Premier relevé"}</span><span>{daily?"Encaissements par jour":"Revenus par mois"}</span><span>{formatDate(points.at(-1).date)||"Dernier relevé"}</span></div>}</div>;
}
function Bookmarked({company,favorites,toggle}){
 const active=favorites.some(f=>f.domaine===company.domaine);
 return <button type="button" className="v7-bookmark" aria-label={`${active?"Retirer des favoris":"Ajouter aux favoris"} : ${company.nom||company.domaine}`} aria-pressed={active} onClick={()=>toggle(company)}><Bookmark size={18} fill={active?"currentColor":"none"}/></button>;
}
function CaptureSite({src,alt,className,fallback=null}){
 const [failed,setFailed]=useState(false);
 if(failed||!safeLink(src))return fallback;
 return <img src={src} alt={alt} loading="lazy" className={className} onError={()=>setFailed(true)}/>;
}
function Pubs({items}){
 if(items===undefined)return <p role="status">Recherche des publicités…</p>;
 if(items===false)return <p>La bibliothèque publicitaire est momentanément indisponible.</p>;
 if(items===null)return <p>Les créations publicitaires sont accessibles avec une offre payante.</p>;
 if(!items.length)return <p>Aucune publicité disponible pour cette sélection.</p>;
 return <div className="grid gap-3 sm:grid-cols-2">{items.slice(0,6).map((ad,i)=><article className="v7-metric" key={ad.ext_id||i}>
  <strong>{ad.titre||ad.nom||"Publicité Meta"}</strong>
  {ad.body&&<p className="my-2 line-clamp-4 text-sm">{ad.body}</p>}
  {ad.plateformes?.length>0&&<p className="text-sm">{ad.plateformes.join(" · ")}</p>}
  {safeLink(ad.snapshot_url)&&<a className="mt-2 inline-block font-semibold text-blue-700" href={ad.snapshot_url} target="_blank" rel="noreferrer">Voir la création ↗</a>}
 </article>)}</div>;
}

function ParcoursV7({onClose,onExplore,onLaunch,workspaceId,userId}) {
 const [step,S]=useState(0),[intent,I]=useState(""),[goal,G]=useState(4),[category,C]=useState(""),[ambition,A]=useState(""),[idea,T]=useState("");
 
 const [catalog,setCatalog]=useState([]),[status,setStatus]=useState("loading"),[report,setReport]=useState(null);
 useEffect(()=>{let active=true;supabase.rpc("saas_carrousel_public").then(({data,error})=>{if(active){setCatalog(Array.isArray(data)?data:[]);setStatus(error?"error":"ready")}},()=>{if(active)setStatus("error")});return()=>{active=false}},[]);
 const names={"postiz.com":"Postiz","llmgateway.io":"LLM Gateway","scalereach.ai":"Scalereach","deeplead.io":"Deeplead","adspirer.com":"Adspirer","plugkit.co":"PlugKit"};
 const [market,setMarket]=useState(null),[marketError,setMarketError]=useState(false),[sound,setSound]=useState(false),[selection,setSelection]=useState(null),[selectionError,setSelectionError]=useState(false),[retry,setRetry]=useState(0),[detail,setDetail]=useState(null);
 const [sectors,setSectors]=useState({}),[nicheAds,setNicheAds]=useState(undefined),[reportAds,setReportAds]=useState(undefined),[tab,setTab]=useState("Aperçu");
 const [paid,setPaid]=useState(undefined),[catalogueMode,setCatalogueMode]=useState("saas"),[globalCount,setGlobalCount]=useState(null);
 useEffect(()=>{let active=true;supabase.rpc("saas_compte_public").then(({data,error})=>{if(active&&!error&&Number.isFinite(Number(data)))setGlobalCount(Number(data))});return()=>{active=false}},[]);
 const scope=scopeFor(workspaceId,userId),[favorites,setFavorites]=useState([]);
 useEffect(()=>{try{const stored=JSON.parse(localStorage.getItem(scope+"favoris")||"[]");setFavorites(scope&&Array.isArray(stored)?stored:[])}catch{setFavorites([])}},[scope]);
 const toggleFavorite=company=>{if(!scope)return;const next=favorites.some(f=>f.domaine===company.domaine)?favorites.filter(f=>f.domaine!==company.domaine):[company,...favorites].slice(0,30);setFavorites(next);try{localStorage.setItem(scope+"favoris",JSON.stringify(next))}catch{}};
 const [submittedIdea,setSubmittedIdea]=useState("");
 const [comparison,setComparison]=useState([]);
 useEffect(()=>{
  if(!workspaceId)return;
  let active=true;
  supabase.rpc("saas_acces").then(({data,error})=>{if(active)setPaid(error?null:data===true)});
  return()=>{active=false};
 },[workspaceId]);
 const audio=useRef(null),dialog=useRef(null),heading=useRef(null),page=useRef(null);
 useEffect(()=>{let active=true;supabase.rpc("saas_secteurs_stats").then(({data})=>{if(active&&data)setSectors(data)});return()=>{active=false}},[]);
 useEffect(()=>{page.current?.scrollTo(0,0);heading.current?.focus({preventScroll:true})},[step]);
 useEffect(()=>{if(report&&!dialog.current.open)dialog.current.showModal();if(!report&&dialog.current.open)dialog.current.close()},[report]);
 useEffect(()=>{
  if(step!==6||intent!=="Trouver des pubs")return;
  if(paid!==true){setNicheAds(paid===undefined?undefined:paid===null?false:null);return;}
  let active=true;setNicheAds(undefined);
  supabase.rpc("saas_pubs_niche",{ws:workspaceId,cat:category||null,tag:null}).then(({data,error})=>{if(active)setNicheAds(error?false:data?.pubs??[])});
  return()=>{active=false};
 },[step,intent,category,workspaceId,paid]);
 useEffect(()=>{
  if(!report||tab!=="Publicités")return;
  if(paid!==true){setReportAds(paid===undefined?undefined:paid===null?false:null);return;}
  let active=true;setReportAds(undefined);
  supabase.rpc("saas_pubs_de",{ws:workspaceId,d:report.domaine}).then(({data,error})=>{if(active)setReportAds(error?false:data??[])});
  return()=>{active=false};
 },[report,tab,workspaceId,paid]);
 const ring=(enabled=sound)=>{if(!enabled)return;try{const ctx=audio.current??=new AudioContext();ctx.resume().catch(()=>{});const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.value=660;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.025,t);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.start(t);o.stop(t+.2)}catch{}};
 useEffect(()=>()=>{audio.current?.close().catch(()=>{})},[]);
 useEffect(()=>{if(!workspaceId||step>=5)return;let active=true;setMarketError(false);if(step!==1)setMarket(null);const timer=setTimeout(()=>{fn("v/explorer-accueil",{workspace_id:workspaceId,categorie:category||null,revenu_min:goals[goal]||null,objectif:objective(intent),pitch:submittedIdea||null}).then(d=>{if(active)setMarket(d)},()=>{if(active)setMarketError(true)})},step===1?250:0);return()=>{active=false;clearTimeout(timer)}},[workspaceId,category,goal,intent,submittedIdea,step]);
 const marketCards=selectCompanies(market,{idea:submittedIdea,goal:goals[goal]});
 useEffect(()=>{
  if(step!==5||!workspaceId)return;
  let active=true;
  setSelectionError(false);setSelection(null);
  fn("v/explorer-accueil",{workspace_id:workspaceId,categorie:category||null,objectif:objective(intent),revenu_min:goals[goal]||null,pitch:submittedIdea||null,anciennete:ambition==="Un petit SaaS qui monte"?"moins1":null}).then(data=>{
   if(!active)return;
   const ranked=selectCompanies(data,{ambition,idea:submittedIdea,goal:goals[goal]});
   const selected=ranked.slice(0,9);
    if(data.rapport_gratuit){const used=selected.findIndex(c=>c.domaine===data.rapport_gratuit);if(used>0)selected.unshift(selected.splice(used,1)[0]);}
    setComparison([]);setSelection({cards:selected,freeDomain:data.rapport_gratuit,total:data.total,verifiedAt:data.verifie_le});S(6);
  },()=>{if(active)setSelectionError(true)});
  return()=>{active=false};
 },[step,workspaceId,category,ambition,retry,goal,submittedIdea,intent]);
 useEffect(()=>{setDetail(null);if(!report?.domaine||!workspaceId)return;let active=true;fn("v/explorer-fiche",{workspace_id:workspaceId,domaine:report.domaine}).then(d=>{if(active)setDetail(d)},e=>{if(active)setDetail(e?.statut===402?"locked":false)});return()=>{active=false}},[report,workspaceId]);
 const money=s=>verifiedValue(s)!=null?number(verifiedValue(s))+" $ / 30 j":s.succes?.mrr!=null?number(s.succes.mrr)+" $ MRR":"Revenu indisponible";
 const name=s=>s.nom||names[s.domaine]||s.domaine;
 const toggleCompare=s=>setComparison(list=>list.some(c=>c.domaine===s.domaine)?list.filter(c=>c.domaine!==s.domaine):list.length<3?[...list,s]:list);
 const logo=s=><CompanyLogo key={s.domaine} name={name(s)} url={`https://${s.domaine}`} className="v7-company-logo" pad="p-0.5"/>;
 const growth=s=>{const g=s.g??s.croissance;return g!=null&&Number.isFinite(Number(g))?<small className={`v7-growth ${Number(g)>0?"v7-positive":Number(g)<0?"v7-negative":""}`}>{Number(g)>0?"+":""}{number(g)} % sur 30 j</small>:null};
 const featuredMedia=s=>readSeries(s)?<MiniCourbe company={s} large/>:<div className="v7-feature-profile">{logo(s)}<strong>{name(s)}</strong><small>{s.domaine}</small>{s.fonde&&<span>Fondé le {formatDate(s.fonde)}</span>}<p>Historique non disponible pour cette entreprise.</p><button className="v7-secondary" onClick={()=>openReport(s)}>Consulter les données disponibles <ArrowUpRight size={16}/></button></div>;
 const preview=s=><div className="v7-company">{logo(s)}<span><strong>{name(s)}</strong><small>{money(s)}</small></span><MiniCourbe company={s}/></div>;
 const query=[category,ambition,`Objectif mensuel : ${number(goals[goal])} €`].filter(Boolean).join(" · ");
 const openReport=s=>{if(paid!==true&&selection?.cards?.length&&s.domaine!==(selection.freeDomain||selection.cards[0].domaine)){window.location.assign("/abonnement");return;}setTab("Aperçu");setDetail(null);setReportAds(undefined);setReport(s)};
 const choices=[...new Set([...(market?.filtres?.categories||[]),...Object.keys(sectors)])].filter(Boolean);
 const sideCards=market?(step===5?selectCompanies(market,{ambition,idea:submittedIdea,goal:goals[goal]}):marketCards):category?[]:catalog;
 const leadCompany=sideCards[0];
 const resultCards=selection?.cards||[];
 const shown=detail&&typeof detail==="object"?detail:report;
 const related=report&&shown?.categorie?[...new Map([...resultCards,...marketCards]
  .filter(s=>s.domaine!==report.domaine&&s.categorie===shown.categorie)
  .map(s=>[s.domaine,s])).values()].slice(0,6):[];
 const compare=()=>onExplore({
  categorie:category,
  revenu_min:goals[goal],
  comparaison:[report,...related.slice(0,2)].map(s=>({domaine:s.domaine,nom:name(s)})),
 });
 const choose=(setter,value)=>{ring();setter(value);S(step+1)};
 const stageTitles=["Ton point de départ","Ton objectif","Ton secteur","","Ta stratégie","Recherche","Ta sélection"];
 const progress=step<=2?step+1:step-1;
 return <div className="v7-onboarding" ref={page}>
  <div aria-hidden="true" className="v7-sky"/>
  <header className="v7-header"><div className="v7-header-inner">
   <div className="v7-brand"><Logo height={36}/> Bingoo!</div>
   <div className="v7-progress">
    <span>{stageTitles[step]} · {progress}/6</span>
    <div role="progressbar" aria-label="Progression" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={6}><i style={{width:`${progress/6*100}%`}}/></div>
   </div>
   <button className="v7-icon-button" onClick={()=>{setSound(!sound);ring(!sound)}} aria-pressed={sound} aria-label="Son">{sound?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>
  </div></header>
  <main className={`v7-layout ${step===6?"v7-layout-results":""}`}>
   <section key={step} className="min-w-0 v7-enter v7-main-section">
    <button className="v7-back" onClick={()=>{if(step>=5)A("");if(step)S(step>=5?4:step===4?2:step-1);else onClose()}}>{step?"← Retour":"Passer au bureau"}</button>
    <h1 tabIndex={-1} ref={heading}>{["Que veux-tu faire avec Bingoo ?","Quel revenu mensuel vises-tu ?","Quel domaine t’intéresse ?","","Quel marché veux-tu explorer ?","Bingoo explore ton marché","Ta sélection d’entreprises"][step]}</h1>
    <p className="v7-lead">{["Choisis ce que tu veux explorer en premier.","Estime le nombre de clients à atteindre.","Découvre les secteurs à partir de données du catalogue.","","Compare des leaders ou découvre de jeunes SaaS en croissance.","Nous cherchons dans le catalogue Explorer.","Ouvre un rapport pour étudier une entreprise ou préparer ta propre version."][step]}</p>
    {step===0&&<div className="v7-grid v7-intents">{intents.map(([title,description],i)=>{
     const Icon=intentIcons[i];
     return <button key={title} className="v7-tile" onClick={()=>choose(I,title)}>
      <div className="v7-tile-label"><span className="v7-badge"><Icon size={22}/></span><span><strong>{title}</strong><small>{description}</small></span><ArrowUpRight size={19}/></div>
      <div className={`v7-art v7-art-${i}`}>
       {i===0&&(sideCards[0]?<div className="v7-art-example">{preview(sideCards[0])}<div className="v7-art-caption"><Check size={14}/> Revenus du catalogue</div></div>:<Compass size={48}/>)}
       {i===1&&<div className="v7-validation-art"><div className="v7-query"><Search size={16}/> Une idée de business</div><div className="v7-match-logos">{sideCards.slice(0,3).map(s=>logo(s))}<span><ShieldCheck size={16}/> Étudier la demande</span></div></div>}
       {i===2&&(sideCards.length>1?<div className="v7-art-rank">{sideCards.slice(0,3).map((s,rank)=><div className="v7-ranked" key={s.domaine}><b>{rank+1}</b>{preview(s)}</div>)}</div>:<BarChart3 size={48}/>)}
       {i===3&&<div className="v7-ad-illustration"><div className="v7-ad-icon"><Megaphone size={34}/></div><div><strong>Créations Meta</strong><small>Rechercher par marché</small></div><ArrowUpRight size={18}/></div>}
      </div>
     </button>;
    })}</div>}
    {step===1&&<div className="v7-goal">
     {(intent==="Vérifier mon idée"||intent==="Voir mes concurrents")&&<label className="v7-field">{intent==="Vérifier mon idée"?"Ton idée":"Ton activité ou un concurrent à comparer"}<textarea maxLength={400} rows={2} value={idea} onChange={e=>T(e.target.value)}/></label>}
     <div className="v7-goal-head"><small>Objectif de chiffre d’affaires</small><output htmlFor="v7-goal-range">{number(goals[goal])} <small>€ / mois</small></output></div>
     <input id="v7-goal-range" aria-label="Objectif mensuel" aria-valuetext={`${number(goals[goal])} euros par mois`} type="range" min="0" max={goals.length-1} value={goal} onChange={e=>G(Number(e.target.value))} style={{"--v7-fill":`${goal/(goals.length-1)*100}%`}}/>
     <div className="v7-range-labels"><span>500 €</span><span>1 000 000 €</span></div>
     <div className="v7-goal-insight"><span className="v7-badge"><BarChart3 size={23}/></span><div><strong>{number(Math.ceil(goals[goal]/39))} clients</strong><p>À titre indicatif, avec un abonnement à 39 €/mois, avant charges.</p></div></div>
     <button className="v7-primary w-full" onClick={()=>{ring();setSubmittedIdea(idea.trim());S(2)}}>Continuer <ArrowRight size={17}/></button>
    </div>}
    {step===2&&<div className="v7-grid v7-sectors">
     {choices.map(n=>{
      const stats=sectors[n],verified=market?.marches?.find(m=>m.categorie===n);
      const domains=stats?.logos?.length?stats.logos:marketCards.filter(s=>s.categorie===n).slice(0,3).map(s=>s.domaine);
      return <button key={n} className="v7-sector" onClick={()=>{ring();C(n);S(4)}}>
       <span className="v7-logos">{domains.length?domains.map(domain=><CompanyLogo key={domain} name={domain} url={`https://${domain}`} className="v7-sector-logo" pad="p-0.5"/>):<span className="v7-badge"><Compass size={18}/></span>}</span>
       <span><strong>{n}</strong>{stats?.n!=null&&<small>{number(stats.n)} entreprises recensées*</small>}{stats?.top!=null?<small className="v7-positive">Plus haut revenu vérifié · {number(stats.top)} $/mois</small>:verified&&<small className="v7-positive">{number(verified.en_croissance)} en croissance dans l’échantillon vérifié</small>}</span><ArrowRight size={16}/>
      </button>;
     })}
     <button className="v7-sector" onClick={()=>{ring();C("");S(4)}}><span className="v7-badge"><Globe2 size={18}/></span><strong>Tous les domaines</strong><ArrowRight size={16}/></button>
    </div>}
    {step===2&&<p className="v7-source-note">* Statistiques sectorielles du catalogue. Elles ne représentent pas uniquement les entreprises aux revenus vérifiés.</p>}
    {step===3&&<div className="v7-grid v7-platforms">{platforms.map(([n,d,Icon],index)=><button key={n} className="v7-tile" onClick={()=>choose(P,n)}>
     <div className={`v7-art v7-art-${index}`}>{examples[index]?<div className="v7-browser"><div className="v7-browser-bar"><i/><i/><i/><span>{examples[index].domaine}</span></div><CaptureSite key={examples[index].vignette} className="v7-site" src={examples[index].vignette} alt={`Site de ${name(examples[index])}`} fallback={<div className="v7-image-placeholder"><Icon size={42}/><span>Capture indisponible</span></div>}/></div>:<Icon size={54}/>}</div>
     <div className="v7-tile-label"><span><strong>{n}</strong><small>{d}</small></span><ArrowRight size={17}/></div>
    </button>)}</div>}
    {step===3&&examples.length>0&&<p className="v7-source-note">Les captures illustrent des sites publics du catalogue, pas une classification par type de produit.</p>}
    {step===4&&<div className="v7-grid v7-strategies">{[["Un marché déjà prouvé","Les entreprises qui encaissent le plus.",selectCompanies(market,{goal:goals[goal]})],["Un petit SaaS qui monte","Les SaaS lancés depuis moins d’un an, avec une croissance positive.",selectCompanies(market,{ambition:"Un petit SaaS qui monte",goal:goals[goal]})]].map(([n,d,list])=><button key={n} className="v7-strategy" disabled={!list.length} onClick={()=>choose(A,n)}>
     <span className="v7-strategy-label"><span className="v7-badge"><BarChart3 size={21}/></span><ArrowUpRight size={18}/></span><strong>{n}</strong><p>{d}</p>
     <div className="v7-art-rank">{list.slice(0,3).map((s,rank)=><div className="v7-ranked" key={s.domaine}><b>{rank+1}</b>{preview(s)}</div>)}{!list.length&&<p className="v7-source-note">Pas d’exemple disponible avec ces filtres.</p>}</div>
    </button>)}</div>}
    {step===5&&<div role="status" className="v7-goal">{selectionError?<><p>La recherche est momentanément indisponible.</p><button className="v7-primary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></>:<><div className="v7-spinner"/><strong>Recherche des entreprises vérifiées…</strong><p>Nous parcourons Explorer selon tes critères.</p></>}</div>}
    {step===6&&<>
     {intent==="Trouver des pubs"&&<section className="v7-ads"><h2>Publicités du marché</h2><Pubs items={nicheAds}/></section>}
     <div className="v7-selection-summary"><div><strong>{number(resultCards.length)} entreprises sélectionnées</strong><span>{[category,ambition].filter(Boolean).join(" · ")}</span></div><span className="v7-verified"><ShieldCheck size={16}/> Revenus vérifiés</span></div>
     {resultCards.length===0&&<div className="v7-no-chart">Aucun résultat pour ces critères. Reviens en arrière pour élargir ta recherche.</div>}
     <div className="v7-results">{resultCards.map((s,i)=>{const locked=paid!==true&&(selection?.freeDomain?s.domaine!==selection.freeDomain:i>0);return <article key={s.domaine} className={`v7-result ${i===0?"v7-featured":""} ${locked?"v7-locked":""}`}>
      <div className="v7-result-body">
       {i===0&&!locked&&<span className="v7-tag">Première piste à explorer</span>}
       <div className="v7-result-heading">{locked?<span className="v7-badge">🔒</span>:logo(s)}<div><h2>{locked?`Piste ${i+1} à débloquer`:name(s)}</h2>{!locked&&<a href={safeLink(`https://${s.domaine}`)} target="_blank" rel="noreferrer">{s.domaine} ↗</a>}</div>{!locked&&<Bookmarked company={s} favorites={favorites} toggle={toggleFavorite}/>}</div>
       {s.categorie&&<div className="v7-tags"><span className="v7-tag">{s.categorie}</span>{s.pays&&<span className="v7-tag">{s.pays}</span>}</div>}
       {!locked&&s.fait&&<p className="v7-result-description">{s.fait}</p>}
       <div className="v7-result-financial"><div><small>Encaissements vérifiés</small><strong>{locked?"À débloquer":money(s)}</strong>{!locked&&growth(s)}</div>{!locked&&<MiniCourbe company={s}/>}</div>
       <div className="v7-result-controls">{!locked&&<label className="v7-compare-option"><input type="checkbox" checked={comparison.some(c=>c.domaine===s.domaine)} disabled={comparison.length>=3&&!comparison.some(c=>c.domaine===s.domaine)} onChange={()=>toggleCompare(s)}/> Comparer</label>}<button className="v7-secondary" onClick={()=>locked?window.location.assign("/abonnement"):openReport(s)}>{locked?"Débloquer la fiche et le rapport":"Ouvrir le rapport"} <ArrowUpRight size={16}/></button></div>
      </div>
      {i===0&&!locked&&<div className="v7-result-media">{safeLink(s.vignette)?<CaptureSite key={s.vignette} src={s.vignette} alt={`Site de ${name(s)}`} fallback={featuredMedia(s)}/>:featuredMedia(s)}</div>}
     </article>})}</div>
     {paid===true&&<div className="v7-global-catalogue"><div className="v7-catalogue-tabs" role="tablist" aria-label="Explorer le catalogue"><button role="tab" aria-selected={catalogueMode==="saas"} onClick={()=>setCatalogueMode("saas")}>SaaS web</button><button role="tab" aria-selected={catalogueMode==="mobiles"} onClick={()=>setCatalogueMode("mobiles")}>Applications mobiles</button></div>{catalogueMode==="saas"?<CatalogueSaas workspaceId={workspaceId} categorie={category} revenuMin={goals[goal]} anciennete={ambition==="Un petit SaaS qui monte"?"moins1":""} compact onOpen={openReport} onLaunch={s=>onLaunch({categorie:category,revenu_min:goals[goal],item:{domaine:s.domaine,nom:name(s),fait:s.fait,q:[idea,query].filter(Boolean).join(" · ")}})}/>:<ApplisMobiles/>}</div>}
     {paid!==true&&resultCards.length>1&&<div className="v7-paywall"><strong>{selection?.freeDomain&&!resultCards.some(s=>s.domaine===selection.freeDomain)?"Ton rapport gratuit a déjà été ouvert dans un autre marché.":"Une piste et son rapport sont offerts."}</strong><p>Débloque les autres fiches et leurs rapports pour comparer ce marché.</p><a className="v7-primary" href="/abonnement">Voir les offres <ArrowRight size={17}/></a></div>}
     <p className="v7-source-note">{globalCount?`${number(globalCount)} fiches SaaS et applications mobiles dans le catalogue global. `:""}La jauge présente ici les SaaS aux revenus vérifiés proches de ton objectif ; les autres fiches restent explorables dans le catalogue, sans revenu attribué si celui-ci est inconnu. Les revenus vérifiés affichés sont en dollars sur 30 jours ; ton objectif est en euros par mois et sert de repère approximatif. Un revenu n’est pas un bénéfice.{selection?.verifiedAt? ` Relevés au ${formatDate(selection.verifiedAt)}.`:""}</p>
     <div className="v7-actions v7-results-actions"><button className="v7-secondary" onClick={onClose}>Ouvrir mon bureau</button>
      {paid===true&&comparison.length>0&&<button className="v7-secondary" disabled={comparison.length<2} onClick={()=>onExplore({categorie:category,revenu_min:goals[goal],comparaison:comparison.map(s=>({domaine:s.domaine,nom:name(s)}))})}>Comparer ({comparison.length}/3)</button>}
      <button className="v7-primary" onClick={()=>onExplore({categorie:category,revenu_min:goals[goal]})}>Explorer le catalogue <ArrowRight size={17}/></button></div>
    </>}
   </section>
   {step!==6&&<aside className="v7-panel" aria-label="Aperçu Explorer">
    <div className="v7-panel-top"><span className="v7-panel-icon"><Search size={21}/></span><div><h2>Aperçu Explorer</h2><small>Ton marché en direct</small></div><span className="v7-panel-signal"><i/> Catalogue</span></div>
    <div className="v7-panel-body"><div className="v7-tags">{[step>0?intent:null,step>=1?`Objectif : ${number(goals[goal])} €`:null,step>2?category:null,step>4?ambition:null].filter(Boolean).map(t=><span className="v7-tag" key={t}>{t}</span>)}</div>
     {market?.total!=null&&<div className="v7-count"><strong>{number(market.total)}</strong><span>SaaS aux revenus vérifiés correspondant aux critères</span></div>}
     {!sideCards.length&&<div className="v7-no-chart" role="status">{marketError?"Catalogue indisponible":market?"Aucune entreprise pour ces filtres.":status==="error"?"Aperçu indisponible.":"Chargement du catalogue…"}</div>}
     {leadCompany&&<div className="v7-panel-feature"><div className="v7-panel-feature-head"><span>À découvrir</span><ArrowUpRight size={16}/></div><div className="v7-panel-company">{logo(leadCompany)}<div><strong>{name(leadCompany)}</strong><small>{leadCompany.categorie||leadCompany.domaine}</small></div></div><div className="v7-panel-number"><div><strong>{money(leadCompany)}</strong>{growth(leadCompany)}</div><MiniCourbe company={leadCompany}/></div></div>}
     {sideCards.length>1&&<div className="v7-panel-list"><h3>Autres entreprises</h3>{sideCards.slice(1,6).map(s=><div key={s.domaine}>{preview(s)}</div>)}</div>}
    </div>
    <footer><span/> Revenus vérifiés{market?.verifie_le?` · relevés du ${formatDate(market.verifie_le)}`:" · selon les relevés disponibles"}</footer>
   </aside>}
  </main>

  <dialog ref={dialog} className="v7-dialog" aria-label={report?`Rapport de ${name(report)}`:"Rapport entreprise"} onClose={()=>setReport(null)} onCancel={()=>setReport(null)}>
   {report&&<>
    <header className="v7-dialog-header">{logo(shown)}<div><h2>{name(shown)}</h2><a href={safeLink(`https://${report.domaine}`)} target="_blank" rel="noreferrer">{report.domaine} ↗</a>{shown.categorie&&<span className="v7-tag">{shown.categorie}</span>}</div><Bookmarked company={report} favorites={favorites} toggle={toggleFavorite}/><button autoFocus className="v7-icon-button" aria-label="Fermer le rapport" onClick={()=>setReport(null)}>✕</button></header>
    <nav className="v7-tabs" aria-label="Sections du rapport">{["Aperçu","Entreprises du secteur","Publicités"].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}{t==="Entreprises du secteur"&&related.length>0&&<span>{related.length}</span>}</button>)}</nav>
    <div className="v7-dialog-body">
     {tab==="Aperçu"&&<>
      {detail===null&&<p role="status">Chargement du rapport…</p>}
      {detail===false&&<p>Le rapport détaillé est momentanément indisponible. Voici les données de la sélection.</p>}
      <div className="v7-report-metrics">
       <div className="v7-metric"><small>Encaissements sur 30 jours</small><strong>{money(shown)}</strong>{growth(shown)}</div>
       {shown.visiteurs_30j!=null&&<div className="v7-metric"><small>Visiteurs sur 30 jours</small><strong>{number(shown.visiteurs_30j)}</strong></div>}
       {shown.revenus?.m12!=null&&<div className="v7-metric"><small>Revenu sur 12 mois</small><strong>{number(shown.revenus.m12)} $</strong></div>}
       {shown.abonnements!=null&&<div className="v7-metric"><small>Abonnements</small><strong>{number(shown.abonnements)}</strong></div>}
      </div>
      <section className="v7-report-graph"><div className="v7-report-grid-head"><h3>Historique des revenus</h3></div><MiniCourbe company={shown} large/><p className="v7-source-note">Revenus en dollars, non assimilables à un bénéfice.{shown.verifie_at?` Relevé du ${formatDate(shown.verifie_at)}.`:""}</p></section>
      {(shown.fait||shown.description)&&<section className="v7-report-about"><h3>Ce que fait {name(shown)}</h3><p>{shown.fait||shown.description}</p></section>}
      <dl className="v7-grid v7-report-facts">{[["Clients",shown.pour_qui||shown.persona],["Secteur",shown.categorie],["Pays",shown.pays],["Problème résolu",shown.probleme],["Proposition",shown.proposition],["Prix",shown.prix],["Modèle",shown.audience],["Création",formatDate(shown.fonde)],["Équipe",shown.equipe],["Financement",shown.financement]].filter(([,v])=>typeof v==="string"&&v).map(([label,value])=><div className="v7-metric" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <CaptureSite key={shown.vignette} className="v7-report-image" src={shown.vignette} alt={`Aperçu du site ${name(shown)}`}/>
      {safeLink(shown.source)&&<a className="text-blue-700 underline" href={shown.source} target="_blank" rel="noreferrer">Source du relevé ↗</a>}
     </>}
     {tab==="Entreprises du secteur"&&(related.length?<>
      <button className="v7-secondary justify-self-start" onClick={compare}>Comparer dans Explorer <ArrowRight size={16}/></button>
      {related.map(s=><button className="w-full text-left" key={s.domaine} onClick={()=>openReport(s)}>{preview(s)}</button>)}
     </>:<p>Aucune autre entreprise de ce secteur dans la sélection actuelle.</p>)}
     {tab==="Publicités"&&<Pubs items={reportAds}/>}
    </div>
    <footer className="v7-actions"><button className="v7-primary" onClick={()=>onLaunch({categorie:category,revenu_min:goals[goal],item:{domaine:report.domaine,nom:name(shown),fait:shown.fait||shown.description,q:[idea,query].filter(Boolean).join(" · ")}})}>Préparer mon lancement <ArrowRight size={17}/></button></footer>}
   </>}
  </dialog>
 </div>;

}

export default function Bienvenue(){
 const {session,ws,create,reload}=useWs(),nav=useNavigate();
 const lock=useRef(false),id=useRef(null);
 const [error,setError]=useState(""),[workspaceId,setWorkspaceId]=useState(ws?.id),[retryWorkspace,setRetryWorkspace]=useState(0);
 useEffect(()=>{
  if(ws?.id){setWorkspaceId(ws.id);return;}
  if(!session?.user?.id)return;
  let active=true;
  const pending=id.current??=create("","");
  Promise.resolve(pending).then(value=>{if(active)setWorkspaceId(value)},()=>{
   if(active){id.current=null;setError("Impossible de préparer ton espace.")}
  });
  return()=>{active=false};
 },[ws?.id,session?.user?.id,retryWorkspace]);
 async function finish(discovery=null){
  if(lock.current)return;
  lock.current=true;
  setError("");
  try{
   id.current=await (id.current??ws?.id??create("",""));
   const profile={...ws?.profile,mode:"explorer",type:ws?.profile?.type||"saas",apparence:"ciel"};
   const {error}=await supabase.from("workspaces").update({onboarded:true,profile}).eq("id",id.current).select("id").single();
   if(error)throw error;
   nav(discovery?"/explorer/decouvrir":"/explorer/bureau",{
    replace:true,
    state:discovery?{decouverteV7:{...discovery,workspace:id.current,user:session.user.id}}:null,
   });
   await reload();
  }catch{
   lock.current=false;
   setError("Impossible d’ouvrir ton espace. Réessaie.");
  }
 }
 return <><ParcoursV7 workspaceId={workspaceId} userId={session?.user?.id} onClose={()=>finish()} onExplore={finish} onLaunch={finish}/>{error&&<div role="alert" className="fixed bottom-4 left-4 z-[70] rounded-xl bg-white p-4 text-red-700">{error}{!workspaceId&&<button className="ml-3 underline" onClick={()=>{setError("");setRetryWorkspace(n=>n+1)}}>Réessayer</button>}</div>}</>;
}

