import {useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import {fn,supabase} from "../lib/supabase";
import {useWs} from "../lib/ws";
import Logo from "../components/Logo";
import CompanyLogo from "../components/CompanyLogo";
import {ArrowRight, BarChart3, Compass, Globe2, Megaphone, Monitor, Search, ShieldCheck, Volume2, VolumeX} from "lucide-react";

import "./Bienvenue.css";

const intents=[["Trouver une idée","Des SaaS qui gagnent déjà de l’argent dans ta niche."],["Vérifier mon idée","Est-ce que le marché existe et rapporte vraiment ?"],["Voir mes concurrents","Qui fait la même chose ?"],["Trouver des pubs","Les pubs et vidéos disponibles dans ton marché."]];
const goals=[500,1000,2000,3000,5000,10000,25000,50000,100000,1000000];
const intentIcons=[Compass,ShieldCheck,BarChart3,Megaphone];
const platforms=[["Site vitrine","Présenter et vendre un service",Globe2],["SaaS web","Lancer un logiciel accessible en ligne",Monitor]];
const number=value=>Number(value).toLocaleString("fr-FR");
const safeLink=value=>typeof value==="string"&&/^https:\/\//i.test(value)?value:undefined;
const cardsOf=market=>[...new Map((market?.rubriques||[]).flatMap(r=>r.cartes||[]).filter(s=>s.domaine).map(s=>[s.domaine,s])).values()];
const young=cards=>cards.filter(s=>s.croissance>0&&s.fonde&&Date.parse(s.fonde)>=Date.now()-365*864e5).sort((a,b)=>a.revenu_30j-b.revenu_30j||b.croissance-a.croissance);
const card="group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg rounded-2xl border border-slate-200 bg-white/95 p-5 text-left shadow-sm hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500";
function MiniCourbe({company,large=false}){
 const days=Array.isArray(company.jours)&&company.jours.length>1;
 const points=(days?company.jours:company.succes?.courbe||[]).flatMap((point,index)=>{
  const raw=typeof point==="object"?point?.v:point;
  if(raw==null||!Number.isFinite(Number(raw)))return [];
  if(!days&&point.m>=new Date().toISOString().slice(0,7))return [];
  return [{x:index,v:Number(raw)}];
 });
 if(points.length<2)return null;
 const max=Math.max(1,...points.map(p=>p.v)), width=points.at(-1).x-points[0].x;
 const line=points.map(p=>[2+(p.x-points[0].x)*116/width,38-p.v/max*34].join(",")).join(" ");
 return <svg role="img" aria-label={days?"Historique journalier des revenus":"Historique mensuel des revenus"} viewBox="0 0 120 40" className={large?"v7-chart":"w-16 shrink-0"}><polygon points={`2,40 ${line} 118,40`} fill="#dbeafe"/><polyline points={line} fill="none" stroke="#1765E8" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>;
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

function ParcoursV7({onClose,onExplore,onLaunch,workspaceId}) {
 const [step,S]=useState(0),[intent,I]=useState(""),[goal,G]=useState(4),[category,C]=useState(""),[platform,P]=useState(""),[ambition,A]=useState(""),[idea,T]=useState("");
 
 const [catalog,setCatalog]=useState([]),[status,setStatus]=useState("loading"),[report,setReport]=useState(null);
 useEffect(()=>{let active=true;supabase.rpc("saas_carrousel_public").then(({data,error})=>{if(active){setCatalog(Array.isArray(data)?data:[]);setStatus(error?"error":"ready")}},()=>{if(active)setStatus("error")});return()=>{active=false}},[]);
 const names={"postiz.com":"Postiz","llmgateway.io":"LLM Gateway","scalereach.ai":"Scalereach","deeplead.io":"Deeplead","adspirer.com":"Adspirer","plugkit.co":"PlugKit"};
 const [market,setMarket]=useState(null),[marketError,setMarketError]=useState(false),[minUSD,setMinUSD]=useState(0),[sound,setSound]=useState(false),[selection,setSelection]=useState(null),[selectionError,setSelectionError]=useState(false),[retry,setRetry]=useState(0),[detail,setDetail]=useState(null);
 const [sectors,setSectors]=useState({}),[nicheAds,setNicheAds]=useState(undefined),[reportAds,setReportAds]=useState(undefined),[tab,setTab]=useState("Aperçu");
 const [paid,setPaid]=useState(undefined);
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
 useEffect(()=>{if(!workspaceId)return;let active=true;setMarketError(false);setMarket(null);fn("v/explorer-accueil",{workspace_id:workspaceId,categorie:category||null,revenu_min:minUSD||null,objectif:"idee"}).then(d=>{if(active)setMarket(d)},()=>{if(active)setMarketError(true)});return()=>{active=false}},[workspaceId,category,minUSD]);
 const marketCards=cardsOf(market).sort((a,b)=>b.revenu_30j-a.revenu_30j);
 useEffect(()=>{
  if(step!==5||!workspaceId)return;
  let active=true;
  setSelectionError(false);setSelection(null);
  fn("v/explorer-accueil",{workspace_id:workspaceId,categorie:category||null,objectif:"idee",revenu_min:minUSD||null,pitch:idea||null}).then(data=>{
   if(!active)return;
   const cards=cardsOf(data),growth=ambition==="Un petit SaaS qui monte";
   const ranked=growth?young(cards):cards.sort((a,b)=>b.revenu_30j-a.revenu_30j);
   const relevant=new Set(data.rubriques?.find(r=>r.id==="pour_toi")?.cartes?.map(c=>c.domaine));
   if(idea.trim())ranked.sort((a,b)=>Number(relevant.has(b.domaine))-Number(relevant.has(a.domaine)));
   setSelection({cards:ranked.slice(0,9),total:data.total});S(6);
  },()=>{if(active)setSelectionError(true)});
  return()=>{active=false};
 },[step,workspaceId,category,ambition,retry,minUSD,idea]);
 useEffect(()=>{setDetail(null);if(!report?.domaine||!workspaceId)return;let active=true;fn("v/explorer-fiche",{workspace_id:workspaceId,domaine:report.domaine}).then(d=>{if(active)setDetail(d)},()=>{if(active)setDetail(false)});return()=>{active=false}},[report,workspaceId]);
 const money=s=>s.revenu_30j!=null?Number(s.revenu_30j).toLocaleString("fr-FR")+" $ / 30 j":s.succes?.revenu_30j!=null?number(s.succes.revenu_30j)+" $ / 30 j":s.succes?.mrr!=null?Number(s.succes.mrr).toLocaleString("fr-FR")+" $ MRR":"Revenu indisponible";
 const name=s=>s.nom||names[s.domaine]||s.domaine;
 const preview=s=><div className="v7-company"><CompanyLogo name={name(s)} url={`https://${s.domaine}`} className="v7-company-logo" pad="p-0.5"/><span><strong>{name(s)}</strong><small>{money(s)}</small></span><MiniCourbe company={s}/></div>;
 const query=[category,platform,ambition,`Objectif mensuel : ${number(goals[goal])} €`].filter(Boolean).join(" · ");
 const openReport=s=>{setTab("Aperçu");setDetail(null);setReportAds(undefined);setReport(s)};
 const choices=market?.filtres?.categories||Object.keys(sectors);
 const sideCards=market?marketCards:category||minUSD?[]:catalog;
 const example=marketCards.find(s=>safeLink(s.vignette));
 const resultCards=selection?.cards||[];
 const shown=detail||report;
 const related=report&&shown?.categorie?[...new Map([...resultCards,...marketCards]
  .filter(s=>s.domaine!==report.domaine&&s.categorie===shown.categorie)
  .map(s=>[s.domaine,s])).values()].slice(0,6):[];
 const compare=()=>onExplore({
  categorie:category,
  revenu_min:minUSD,
  comparaison:[report,...related.slice(0,2)].map(s=>({domaine:s.domaine,nom:name(s)})),
 });
 const choose=(setter,value)=>{ring();setter(value);S(step+1)};
 return <div className="v7-onboarding" ref={page}>
  <div aria-hidden="true" className="v7-sky"/>
  <header className="v7-header"><div className="v7-header-inner">
   <div className="v7-brand"><Logo height={36}/> Bingoo!</div>
   <div className="v7-progress">
    <span>Étape {report?8:step+1} sur 8</span>
    <div role="progressbar" aria-label="Progression" aria-valuenow={report?8:step+1} aria-valuemin={0} aria-valuemax={8}><i style={{width:`${(report?8:step+1)/8*100}%`}}/></div>
   </div>
   <button className="v7-icon-button" onClick={()=>{setSound(!sound);ring(!sound)}} aria-pressed={sound} aria-label="Son">{sound?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>
  </div></header>
  <main className={`v7-layout ${step===6?"v7-layout-results":""}`}>
   <section key={step} className="min-w-0 v7-enter">
    <button className="v7-back" onClick={()=>step?S(step===6?4:step-1):onClose()}>{step?"← Retour":"Passer au bureau"}</button>
    <h1 tabIndex={-1} ref={heading}>{["Que veux-tu faire avec Bingoo ?","Quel revenu mensuel vises-tu ?","Quel domaine t’intéresse ?","Quel produit veux-tu lancer ?","Quel marché veux-tu explorer ?","Bingoo explore ton marché","Les entreprises à explorer"][step]}</h1>
    <p className="v7-lead">{["Choisis ce que tu veux explorer en premier.","Estime le nombre de clients à atteindre.","Découvre les secteurs à partir de données du catalogue.","Ce choix guidera le brief que tu pourras envoyer à Mingoo.","Compare des leaders ou découvre de jeunes SaaS en croissance.","Nous cherchons dans le catalogue Explorer.","Ouvre un rapport pour étudier une entreprise ou préparer ta propre version."][step]}</p>
    {step===0&&<div className="v7-grid">{intents.map(([title,description],i)=>{
     const Icon=intentIcons[i];
     return <button key={title} className="v7-tile" onClick={()=>choose(I,title)}>
      <div className={`v7-art v7-art-${i}`}>
       {i===0&&(catalog[0]?preview(catalog[0]):<Compass size={48}/>)}
       {i===1&&<div className="v7-query"><Search size={18}/> Ton idée de business <ShieldCheck size={18}/></div>}
       {i===2&&(catalog.length>1?catalog.slice(1,3).map(s=><div key={s.domaine}>{preview(s)}</div>):<BarChart3 size={48}/>)}
       {i===3&&<div className="v7-ad-illustration"><Megaphone size={34}/><span>Bibliothèque Meta</span></div>}
      </div>
      <div className="v7-tile-label"><span className="v7-badge"><Icon size={20}/></span><span><strong>{title}</strong><small>{description}</small></span><ArrowRight size={17}/></div>
     </button>;
    })}</div>}
    {step===1&&<div className="v7-goal">
     {(intent==="Vérifier mon idée"||intent==="Voir mes concurrents")&&<label className="v7-field">{intent==="Vérifier mon idée"?"Ton idée":"Ton activité ou un concurrent à comparer"}<textarea maxLength={400} rows={2} value={idea} onChange={e=>T(e.target.value)}/></label>}
     <output htmlFor="v7-goal-range">{number(goals[goal])} <small>€ / mois</small></output>
     <input id="v7-goal-range" aria-label="Objectif mensuel" aria-valuetext={`${number(goals[goal])} euros par mois`} type="range" min="0" max={goals.length-1} value={goal} onChange={e=>G(Number(e.target.value))} style={{"--v7-fill":`${goal/(goals.length-1)*100}%`}}/>
     <div className="v7-range-labels"><span>500 €</span><span>1 000 000 €</span></div>
     <p>Environ {number(Math.ceil(goals[goal]/39))} clients à 39 € par mois, avant charges.</p>
     <label className="v7-field">Revenu vérifié minimum des entreprises comparées<select value={minUSD} onChange={e=>setMinUSD(Number(e.target.value))}><option value={0}>Tous les revenus</option>{goals.map(v=><option key={v} value={v}>{number(v)} $ sur 30 jours</option>)}</select></label>
     <button className="v7-primary w-full" onClick={()=>{ring();S(2)}}>Continuer <ArrowRight size={17}/></button>
    </div>}
    {step===2&&<div className="v7-grid">
     {choices.map(n=>{
      const stats=sectors[n],verified=market?.marches?.find(m=>m.categorie===n);
      const domains=stats?.logos?.length?stats.logos:marketCards.filter(s=>s.categorie===n).slice(0,3).map(s=>s.domaine);
      return <button key={n} className="v7-sector" onClick={()=>choose(C,n)}>
       <span className="v7-logos">{domains.length?domains.map(domain=><CompanyLogo key={domain} name={domain} url={`https://${domain}`} className="v7-sector-logo" pad="p-0.5"/>):<span className="v7-badge"><Compass size={18}/></span>}</span>
       <span><strong>{n}</strong>{stats?.n!=null&&<small>{number(stats.n)} SaaS recensés dans les relevés sectoriels</small>}{stats?.top!=null?<small className="v7-positive">Plus haut revenu mensuel vérifié · {number(stats.top)} $</small>:verified&&<small className="v7-positive">{number(verified.en_croissance)} en croissance dans l’échantillon vérifié</small>}</span><ArrowRight size={16}/>
      </button>;
     })}
     <button className="v7-sector" onClick={()=>choose(C,"")}><span className="v7-badge"><Globe2 size={18}/></span><strong>Tous les domaines</strong><ArrowRight size={16}/></button>
    </div>}
    {step===3&&<div className="v7-grid">{platforms.map(([n,d,Icon],index)=><button key={n} className="v7-tile" onClick={()=>choose(P,n)}>
     <div className={`v7-art v7-art-${index}`}>{index===1&&example?<CaptureSite key={example.vignette} className="v7-site" src={example.vignette} alt={`Site de ${name(example)}`} fallback={<Icon size={54}/>}/>:<Icon size={54}/>}</div>
     <div className="v7-tile-label"><span><strong>{n}</strong><small>{d}</small></span><ArrowRight size={17}/></div>
    </button>)}</div>}
    {step===4&&<div className="v7-grid">{[["Un marché déjà prouvé","Les entreprises qui encaissent le plus.",marketCards],["Un petit SaaS qui monte","Les SaaS lancés depuis moins d’un an, avec une croissance positive.",young(marketCards)]].map(([n,d,list])=><button key={n} className={card} onClick={()=>choose(A,n)}>
     <strong className="text-lg">{n}</strong><p className="mb-4 text-sm text-slate-600">{d}</p>
     <div className="space-y-2">{list.slice(0,2).map(s=><div key={s.domaine}>{preview(s)}</div>)}</div>
    </button>)}</div>}
    {step===5&&<div role="status" className="v7-goal">{selectionError?<><p>La recherche est momentanément indisponible.</p><button className="v7-primary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></>:<><div className="v7-spinner"/><p>Recherche des entreprises vérifiées…</p></>}</div>}
    {step===6&&<>
     {intent==="Trouver des pubs"&&<section className="v7-ads"><h2>Publicités du marché</h2><Pubs items={nicheAds}/></section>}
     <p className="v7-result-note">{number(resultCards.length)} entreprises dans ta sélection{category? ` · ${category}`:""}</p>
     {resultCards.length===0&&<p>Aucun résultat pour ces critères. Reviens en arrière pour élargir ta recherche.</p>}
     <div className="v7-results">{resultCards.map((s,i)=><article key={s.domaine} className="v7-result">
      <div className="v7-result-media"><CaptureSite src={s.vignette} alt={`Site de ${name(s)}`} fallback={<MiniCourbe company={s} large/>}/></div>
      <div className="v7-result-body">{i===0&&<span className="v7-tag">Première piste</span>}
       <h2>{name(s)}</h2><p className="text-sm text-slate-600">{s.domaine}</p>
       {s.fait&&<p className="line-clamp-3">{s.fait}</p>}
       <div className="v7-metric"><strong>{money(s)}</strong>{s.croissance!=null&&<small className={s.croissance>0?"v7-positive":""}>{s.croissance>0?"+":""}{number(s.croissance)} % sur 30 j</small>}</div>
       <button className="v7-secondary" onClick={()=>openReport(s)}>Ouvrir le rapport <ArrowRight size={16}/></button>
      </div>
     </article>)}</div>
     <div className="v7-actions"><button className="v7-secondary" onClick={onClose}>Ouvrir mon bureau</button>
      <button className="v7-primary" onClick={()=>onExplore({categorie:category,revenu_min:minUSD})}>Explorer le catalogue <ArrowRight size={17}/></button></div>
    </>}
   </section>
   {step!==6&&<aside className="v7-panel">
    <div className="v7-panel-top"><Search size={19}/><h2>Aperçu Explorer</h2></div>
    <div className="v7-panel-body"><div className="v7-tags">{[step>0?intent:null,step>=1?`${number(goals[goal])} € / mois`:null,step>2?category:null,step>3?platform:null,step>4?ambition:null].filter(Boolean).map(t=><span className="v7-tag" key={t}>{t}</span>)}</div>
     {market?.total!=null&&<p className="v7-count"><strong>{number(market.total)}</strong> entreprises dans le catalogue filtré</p>}
     {!sideCards.length&&<p role="status">{marketError?"Catalogue indisponible":market?"Aucune entreprise pour ces filtres.":status==="error"?"Aperçu indisponible.":"Chargement du catalogue…"}</p>}
     <div className="v7-preview-list">{sideCards.slice(0,5).map(s=><div key={s.domaine}>{preview(s)}</div>)}</div>
    </div>
    <footer><span/> Revenus vérifiés, selon les relevés disponibles</footer>
   </aside>}
  </main>

  <dialog ref={dialog} className="v7-dialog" aria-label={report?`Rapport de ${name(report)}`:"Rapport entreprise"} onClose={()=>setReport(null)} onCancel={()=>setReport(null)}>
   {report&&<>
    <header className="v7-dialog-header"><CompanyLogo key={report.domaine} name={name(shown)} url={`https://${report.domaine}`} className="v7-company-logo" pad="p-0.5"/><div><h2>{name(shown)}</h2><a href={safeLink(`https://${report.domaine}`)} target="_blank" rel="noreferrer">{report.domaine} ↗</a></div><button autoFocus className="v7-icon-button" aria-label="Fermer le rapport" onClick={()=>setReport(null)}>✕</button></header>
    <nav className="v7-tabs" aria-label="Sections du rapport">{["Aperçu","Entreprises du secteur","Publicités"].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    <div className="v7-dialog-body">
     {tab==="Aperçu"&&<>
      {detail===null&&<p role="status">Chargement du rapport…</p>}
      {detail===false&&<p>Le rapport détaillé est momentanément indisponible. Voici les données de la sélection.</p>}
      <div className="v7-grid">
       <div className="v7-metric"><small>Revenu sur 30 jours</small><strong>{money(shown)}</strong></div>
       {(shown.g??shown.croissance)!=null&&<div className="v7-metric"><small>Croissance sur 30 jours</small><strong>{number(shown.g??shown.croissance)} %</strong></div>}
       {shown.visiteurs_30j!=null&&<div className="v7-metric"><small>Visiteurs sur 30 jours</small><strong>{number(shown.visiteurs_30j)}</strong></div>}
       {shown.revenus?.m12!=null&&<div className="v7-metric"><small>Revenu sur 12 mois</small><strong>{number(shown.revenus.m12)} $</strong></div>}
      </div>
      <MiniCourbe company={shown} large/>
      <p>{shown.fait||shown.description}</p>
      <dl className="v7-grid">{[["Clients",shown.pour_qui||shown.persona],["Secteur",shown.categorie],["Pays",shown.pays],["Problème résolu",shown.probleme],["Proposition",shown.proposition],["Prix",shown.prix],["Équipe",shown.equipe],["Financement",shown.financement]].filter(([,v])=>typeof v==="string"&&v).map(([label,value])=><div className="v7-metric" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <CaptureSite key={shown.vignette} className="v7-report-image" src={shown.vignette} alt={`Aperçu du site ${name(shown)}`}/>
      {safeLink(shown.source)&&<a className="text-blue-700 underline" href={shown.source} target="_blank" rel="noreferrer">Source du relevé ↗</a>}
     </>}
     {tab==="Entreprises du secteur"&&(related.length?<>
      <button className="v7-secondary justify-self-start" onClick={compare}>Comparer dans Explorer <ArrowRight size={16}/></button>
      {related.map(s=><button className="w-full text-left" key={s.domaine} onClick={()=>openReport(s)}>{preview(s)}</button>)}
     </>:<p>Aucune autre entreprise de ce secteur dans la sélection actuelle.</p>)}
     {tab==="Publicités"&&<Pubs items={reportAds}/>}
    </div>
    <footer className="v7-actions"><button className="v7-primary" onClick={()=>onLaunch({categorie:category,revenu_min:minUSD,item:{domaine:report.domaine,nom:name(shown),fait:shown.fait||shown.description,q:[idea,query].filter(Boolean).join(" · ")}})}>Préparer mon lancement <ArrowRight size={17}/></button></footer>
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
 return <><ParcoursV7 workspaceId={workspaceId} onClose={()=>finish()} onExplore={finish} onLaunch={finish}/>{error&&<div role="alert" className="fixed bottom-4 left-4 z-[70] rounded-xl bg-white p-4 text-red-700">{error}{!workspaceId&&<button className="ml-3 underline" onClick={()=>{setError("");setRetryWorkspace(n=>n+1)}}>Réessayer</button>}</div>}</>;
}
