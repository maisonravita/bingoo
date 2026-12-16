import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { estPayant } from "../lib/formules";
import Logo from "../components/Logo";
import {
  ArrowRight, ArrowUpRight, BarChart3, Check, Compass, FileText,
  Globe2, Lock, Megaphone, Monitor, PencilLine, Search, ShieldCheck,
  TrendingUp, Volume2, VolumeX, Rocket, Code, Users, Briefcase
} from "lucide-react";
import {
  DEMO_V1, INTENTIONS, OBJECTIFS, OFFRES_V1, SECTEURS_DEFAUT, STRATEGIES,
  lireApercu, nombreClients, normaliserBrouillon, offreDisponible, parcoursPour, requeteApercu
} from "../lib/onboardingV1";
import "./Bienvenue.css";

const format = value => new Intl.NumberFormat("fr-FR").format(value);
const eur = value => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
const icons = [Compass, ShieldCheck, BarChart3, Megaphone];
const isCreation = intent => !["concurrents", "publicites"].includes(intent);
const TITRES = {
  intention: ["Ton point de départ", "Et si ton prochain business existait déjà ?", "Dis-nous ce que tu souhaites accomplir."],
  ambition: ["Ton ambition", "Combien aimerais-tu générer chaque mois ?", "Définis ton objectif de chiffre d'affaires."],
  marche: ["Ton marché", "Dans quel domaine veux-tu te lancer ?", "Choisis ton secteur et le type d'opportunité que tu recherches."],
  opportunites: ["Ta sélection", "Ta sélection d’entreprises", "Découvre un exemple de business existant et imagine ta propre version."],
  projet: ["Ton futur business", "Ton futur business", "Imagine ta propre version, adaptée à ta clientèle."],
  offres: ["Ton lancement", "Choisis comment construire ton business", "Choisis la méthode qui te correspond."],
};
function DemoApercu({ future = false, nom }) {
  return <div className={"v1-demo-visual " + (future ? "v1-demo-futur" : "v1-demo-existant")} aria-label="Illustration de démonstration">
    <strong>{future ? nom || "MyDock" : "Cooldock"}</strong>
    <p>{future ? "Ton espace de travail intelligent." : "Widgets de productivité pour Mac."}</p>
    <div className={future ? "v1-dashboard-demo" : "v1-dock-demo"} aria-hidden="true">
      {future ? <><span/><div><i/><span/><span/><span/></div></> : [0,1,2,3,4].map(i => <span key={i}/>)}
    </div>
  </div>;
}
function DemoCarte({ onAction }) {
  return <article className="v1-demo-card">
    <div className="v1-demo-content">
      <small className="v1-demo-label">Exemple fixe de démonstration</small>
      <div className="v1-demo-heading"><span className="v1-demo-icon"><Monitor size={25}/></span><div><h2>{DEMO_V1.name}</h2><p>Productivité</p></div></div>
      <div className="v1-revenue"><small>Encaissements historiques sur 30 jours</small><strong>{format(DEMO_V1.revenu)} {DEMO_V1.devise}</strong></div>
      <p>{DEMO_V1.concept}.</p>
      <p className="v7-source-note">{DEMO_V1.source} Ce n'est pas un relevé en temps réel.</p>
      {onAction && <button className="v7-primary" onClick={onAction}>Créer ma version <ArrowRight size={17}/></button>}
    </div>
    <DemoApercu/>
  </article>;
}
function Verrou({ label, detail }) {
  return <div className="v1-locked"><span className="v7-badge"><Lock size={19}/></span><div><strong>{label}</strong><small>{detail}</small></div></div>;
}
function PlanCards({ onChoose, busy, selected, status, paid }) {
  return <>
    <div className="v1-plans">
      {OFFRES_V1.map((offer, i) => <article key={offer.key} className={"v1-plan " + (i ? "v1-plan-build" : "v1-plan-pro")}>
        <div className="v1-plan-icons">{i ? <Rocket size={31}/> : <><Code size={28}/><Globe2 size={26}/></>}</div>
        <h2>{offer.label}</h2>
        <strong className="v1-method">{offer.methode}</strong>
        <div className="v1-price"><strong>{eur(offer.price)}</strong><small> / mois</small></div>
        <ul>{offer.points.map(p => <li key={p}><Check size={17}/><span>{p}</span></li>)}</ul>
        {!paid && <button className={i ? "v7-primary" : "v1-outline"} onClick={() => onChoose(offer.key)} disabled={busy !== null}>{busy === offer.key ? "Vérification de l’offre…" : selected === offer.key ? "Reprendre mon choix" : offer.cta}</button>}
      </article>)}
    </div>
    {status && <p className="v1-status" role="status">{status}</p>}
    <p className="v7-source-note">Les abonnements sont mensuels. Les crédits et l’hébergement de Build restent soumis aux limites de l’offre. Aucun paiement ne sera engagé sans confirmation du tarif et de la disponibilité par le serveur.</p>
  </>;
}
function ParcoursV1({ initial, initialPage, workspaceId, paid, onFinish, onChoosePlan }) {
  const [draft, setDraft] = useState(() => normaliserBrouillon(initial));
  const [page, setPage] = useState(initialPage || "intention");
  const [sound, setSound] = useState(false);
  const [categories, setCategories] = useState([]);
  const [preview, setPreview] = useState({ key: "", data: null, error: false });
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(null);
  const [status, setStatus] = useState("");
  const heading = useRef(null), scroll = useRef(null), audio = useRef(null), choosing = useRef(false);
  const stages = parcoursPour(draft.intent);
  const index = Math.max(0, stages.indexOf(page));
  const info = TITRES[page];
  const creation = isCreation(draft.intent);
  const set = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));
  const ring = (enabled = sound) => {
    if (!enabled) return;
    try {
      const ctx = audio.current ??= new AudioContext();
      ctx.resume().catch(() => {});
      const o = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime;
      o.frequency.value = 660; gain.gain.setValueAtTime(.025, now); gain.gain.exponentialRampToValueAtTime(.0001, now + .18);
      o.connect(gain); gain.connect(ctx.destination); o.start(now); o.stop(now + .2);
    } catch { /* son facultatif */ }
  };
  useEffect(() => () => { audio.current?.close().catch(() => {}); }, []);
  const aller = next => { ring(); setStatus(""); setPage(next); };
  const ouvrirProjet = () => {
    setDraft(prev => ({ ...prev, projectName: prev.projectName.trim() || "MyDock" }));
    aller("projet");
  };
  const retour = () => index > 0 ? aller(stages[index - 1]) : onFinish(draft);
  useEffect(() => { scroll.current?.scrollTo(0,0); heading.current?.focus({preventScroll:true}); }, [page]);
  const params = requeteApercu(draft, workspaceId);
  const previewKey = JSON.stringify(params);
  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = lireApercu(await fn("v/explorer-apercu", JSON.parse(previewKey)));
        if (!active) return;
        setPreview({key: previewKey, data, error: data.total === null});
        if (data.categories.length) setCategories(data.categories);
      } catch {
        if (active) setPreview({key: previewKey, data: null, error: true});
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [workspaceId, previewKey, retry]);
  const currentPreview = preview.key === previewKey ? preview : null;
  const total = currentPreview?.data?.total ?? null;
  const options = categories.length ? categories : SECTEURS_DEFAUT;
  const choose = async key => {
    if (choosing.current) return;
    choosing.current = true;
    setBusy(key); setStatus("");
    const next = { ...draft, selectedPlan: key };
    setDraft(next);
    try { setStatus(await onChoosePlan(next, key)); }
    catch (err) { setStatus(err?.message || "Impossible de vérifier l'offre. Réessaie."); }
    finally { choosing.current = false; setBusy(null); }
  };
  const question = !creation && page === "marche" ? "Quel marché veux-tu étudier ?" :
    !creation && page === "opportunites" ? (draft.intent === "publicites" ? "Les publicités de ton marché." : "Les entreprises de ton marché.") :
    !creation && page === "offres" ? (draft.intent === "publicites" ? "Débloque les publicités des SaaS." : "Débloque les données de ton marché.") : info[1];
  return <div className="v7-onboarding v1-onboarding" ref={scroll}>
    <div className="v7-sky" aria-hidden="true"/>
    <header className="v7-header"><div className="v7-header-inner">
      <div className="v7-brand"><Logo height={36}/> Bingoo!</div>
      <div className="v7-progress">
        <span>{info[0]} · {index + 1}/{stages.length}</span>
        <div role="progressbar" aria-label="Progression" aria-valuenow={index+1} aria-valuemin={0} aria-valuemax={stages.length}><i style={{width: ((index+1)/stages.length*100)+"%"}}/></div>
      </div>
      <button className="v7-icon-button" onClick={() => {setSound(!sound);ring(!sound);}} aria-label="Son" aria-pressed={sound}>{sound ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>
    </div></header>
    <main className={"v7-layout " + (["opportunites", "projet", "offres"].includes(page) ? "v7-layout-results v1-wide" : "")}>
      <section key={page} className="min-w-0 v7-enter v7-main-section">
        <button className="v7-back" onClick={retour} disabled={busy !== null}>{index ? "← Retour" : "Passer au bureau"}</button>
        <h1 tabIndex={-1} ref={heading}>{question}</h1>
        <p className="v7-lead">{!creation && page === "offres" ? "Accède aux données correspondant à ton marché avec l’offre adaptée." : !creation && page === "opportunites" ? "Les résultats détaillés et les créations publicitaires sont réservés aux abonnés." : creation && page === "offres" && draft.projectName.trim() ? "Choisis ta méthode de lancement pour " + draft.projectName.trim() + "." : info[2]}</p>
        {page === "intention" && <div className="v7-grid v1-intentions">{INTENTIONS.map((it,i) => {const Icon=icons[i];return <button className="v7-tile v1-intention" key={it.id} onClick={() => {setDraft(p => ({...p, intent:it.id})); aller(parcoursPour(it.id)[1]);}}>
          <Icon className="v1-intention-icon" size={27}/><strong>{it.titre}</strong><p>{it.description}</p><ArrowUpRight size={17} className="v1-intention-arrow"/>
        </button>;})}</div>}
        {page === "ambition" && <div className="v7-goal v1-goal">
          {draft.intent === "validation" && <label className="v7-field">Ton idée<textarea rows={2} maxLength={400} value={draft.idea} onChange={e=>set("idea",e.target.value)} placeholder="Décris ton concept…"/></label>}
          <div className="v7-goal-head"><small>Ton objectif de chiffre d'affaires</small><output htmlFor="v1-goal">{format(draft.goal)} <small>€ / mois</small></output></div>
          <input id="v1-goal" type="range" min="0" max={OBJECTIFS.length-1} value={Math.max(0,OBJECTIFS.indexOf(draft.goal))} onChange={e=>set("goal",OBJECTIFS[Number(e.target.value)])} aria-label="Objectif mensuel" aria-valuetext={format(draft.goal)+" euros par mois"} style={{"--v7-fill":(Math.max(0,OBJECTIFS.indexOf(draft.goal))/(OBJECTIFS.length-1)*100)+"%"}}/>
          <div className="v7-range-labels"><span>500 €</span><span>1 000 000 €</span></div>
          <label className="v7-field">Prix mensuel de ton futur abonnement (€)<input type="number" min=".01" max="100000" step=".01" value={draft.price} onChange={e=>set("price",e.target.value === "" ? "" : Number(e.target.value))}/></label>
          <div className="v7-goal-insight"><span className="v7-badge"><BarChart3 size={23}/></span><div><strong>{nombreClients(draft.goal,draft.price) === null ? "—" : format(nombreClients(draft.goal,draft.price))+" clients"}</strong><p>Nombre indicatif d’abonnés nécessaires, avant charges. Aucun revenu garanti.</p></div></div>
          <button className="v7-primary w-full" disabled={nombreClients(draft.goal,draft.price)===null || draft.price<.01 || draft.price>100000} onClick={()=>aller("marche")}>Continuer <ArrowRight size={17}/></button>
        </div>}
        {page === "marche" && <>
          {draft.intent === "concurrents" && <label className="v7-field v1-market-input">Ton activité ou un concurrent à étudier<textarea rows={2} maxLength={400} value={draft.idea} onChange={e=>set("idea",e.target.value)}/></label>}
          <div className="v7-grid v1-sectors" role="group" aria-label="Secteur">
            {["",...options].map((n,i)=><button type="button" className="v7-sector v1-sector" key={n||"tous"} onClick={()=>set("category",n)} aria-pressed={draft.category===n}><span className="v7-badge">{i===0?<Globe2 size={20}/>:<Compass size={20}/>}</span><strong>{n||"Tous les domaines"}</strong>{draft.category===n?<Check size={18}/>:<ArrowRight size={16}/>}</button>)}
          </div>
          <h2 className="v1-section-heading">Quel type d’opportunité recherches-tu ?</h2>
          <div className="v7-grid v1-strategies" role="group" aria-label="Stratégie">{STRATEGIES.map((s,i)=><button key={s.id} className="v7-strategy" aria-pressed={draft.strategy===s.id} onClick={()=>set("strategy",s.id)}><span className="v7-strategy-label"><span className="v7-badge">{i?<TrendingUp size={21}/>:<ShieldCheck size={21}/>}</span>{draft.strategy===s.id&&<Check size={20}/>}</span><strong>{s.titre}</strong><p>{s.description}</p></button>)}</div>
          <button className="v7-primary w-full v1-next" onClick={()=>aller("opportunites")}>Découvrir mes opportunités <ArrowRight size={17}/></button>
        </>}
        {page === "opportunites" && <>
          <div className="v1-results-summary">
            <div><small>{!creation?"SaaS recensés dans ce marché":"Opportunités identifiées"}</small><strong>{total===null?"—":format(total)}</strong>{total===0&&<p>Aucun résultat pour ces critères. Tu peux modifier ta recherche.</p>}</div>
            {creation&&<div><small>Ton objectif</small><strong>{format(draft.goal)} € <span>/ mois</span></strong></div>}
          </div>
          {currentPreview?.error?<p role="status" className="v1-status">La sélection en direct est momentanément indisponible. <button className="v7-secondary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></p>:total===null&&<p role="status" className="v1-status">Recherche dans Explorer…</p>}
          {creation&&<DemoCarte onAction={ouvrirProjet}/>}
          <div className="v1-locked-grid">
            {draft.intent==="publicites"?["Annonces et créations","Publicités vidéo","Historique publicitaire"].map(t=><Verrou key={t} label={t} detail="Réservé aux abonnés"/>):
              ["Fiches des SaaS", "Revenus et rapports", "Publicités des concurrents"].map(t=><Verrou key={t} label={t} detail="Données premium verrouillées"/>)}
          </div>
          <p className="v7-source-note">{creation?"La démonstration est identique pour tous et ne fait pas partie du résultat personnalisé. Ton objectif en euros sert de repère numérique pour la sélection en dollars, sans conversion de devises. ":""}{draft.strategy==="jeune"?"La sélection jeune SaaS se limite aux entreprises de moins d’un an ayant une croissance positive dans l’échantillon vérifié.":""}</p>
          {!creation&&<button className="v7-primary w-full v1-next" onClick={()=>aller("offres")}>{draft.intent==="publicites"?"Débloquer les publicités":"Débloquer mes données"} <ArrowRight size={17}/></button>}
        </>}
        {page === "projet" && <>
          <div className="v1-comparison">
            <article className="v1-compare-card"><small className="v1-demo-label">Business existant · démonstration</small><h2 className="v1-compare-name">Cooldock</h2><DemoApercu/><div className="v1-revenue"><small>Encaissements historiques sur 30 jours</small><strong>{format(DEMO_V1.revenu)} $</strong></div><dl><dt>Clientèle</dt><dd>{DEMO_V1.clientele}</dd><dt>Concept</dt><dd>{DEMO_V1.concept}</dd></dl><p className="v7-source-note">{DEMO_V1.source}</p></article>
            <article className="v1-compare-card v1-own"><small className="v1-demo-label">Mon futur business</small><label className="v1-name"><input aria-label="Nom du projet" maxLength={100} value={draft.projectName} onChange={e=>set("projectName",e.target.value)} placeholder="MyDock"/><PencilLine size={17} aria-hidden="true"/></label><DemoApercu future nom={draft.projectName}/><div className="v1-revenue"><small>Mon objectif mensuel</small><strong>{format(draft.goal)} €</strong></div><dl><dt>Ma clientèle · exemple</dt><dd>Freelances et entrepreneurs</dd><dt>Ma différence · exemple</dt><dd>Espace de travail personnalisé</dd></dl><p className="v7-source-note">Illustration d’un concept original, pas un produit déjà généré ni une promesse de revenus.</p></article>
          </div>
          <div className="v1-dossier"><span className="v7-badge"><FileText size={22}/></span><div><strong>Ton dossier de lancement</strong><small>Fonctionnalités, design, clientèle, stratégie et cahier des charges.</small></div><Lock size={18}/></div>
          <div className="v1-project-actions"><button className="v7-primary w-full" onClick={()=>{set("projectName",draft.projectName.trim()||"MyDock");aller("offres");}}>Construire mon business <ArrowRight size={17}/></button></div>
        </>}
        {page === "offres" && <>
          <PlanCards onChoose={choose} selected={draft.selectedPlan} busy={busy} status={status} paid={paid}/>
          <button className="v1-free-link" disabled={busy!==null} onClick={()=>onFinish(draft)}>{paid?"Accéder à mon bureau":"Continuer en mode aperçu"}</button>
        </>}
      </section>
      {["intention","ambition","marche"].includes(page)&&<aside className="v7-panel v1-panel" aria-label="Aperçu Explorer">
        <div className="v7-panel-top"><span className="v7-panel-icon"><Search size={21}/></span><div><h2>Aperçu Explorer</h2><small>Ton marché en direct</small></div></div>
        <div className="v7-panel-body"><div className="v7-tags">{[INTENTIONS.find(x=>x.id===draft.intent)?.titre,creation&&draft.intent?"Objectif : "+format(draft.goal)+" €":null,draft.category,page==="marche"?STRATEGIES.find(s=>s.id===draft.strategy)?.titre:null].filter(Boolean).map(t=><span className="v7-tag" key={t}>{t}</span>)}</div>
          <div className="v7-count"><strong>{total===null?"—":format(total)}</strong><span>{currentPreview?.error?"Aperçu indisponible pour le moment":total===null?"Recherche en cours…":"Pistes identifiées dans la sélection"}</span></div>
          <Verrou label="Entreprises de ton marché" detail="Noms et revenus réservés aux abonnés"/>
          <Verrou label="Rapports et publicités" detail="Débloque tes analyses avec Pro ou Build"/>
          <div className="v1-fixed-note"><span>Exemple de démonstration fixe</span><strong>Cooldock</strong><small>Un aperçu avant de découvrir ta sélection.</small></div>
        </div>
      </aside>}
    </main>
  </div>;
}

// Un choix d'offre ne vaut jamais confirmation de paiement. La formule et son tarif
// doivent correspondre à un contrat actif provenant du serveur. Aucun ancien SKU n'est réutilisé.
export default function Bienvenue({ initialPage, onFinished }) {
  const {session,ws,create,reload}=useWs(), nav=useNavigate();
  const id=useRef(null), lock=useRef(false);
  const [workspaceId,setWorkspaceId]=useState(ws?.id), [error,setError]=useState(""), [retry,setRetry]=useState(0);
  useEffect(()=>{
    if(ws?.id){setWorkspaceId(ws.id);return;}
    if(!session?.user?.id)return;
    let active=true;
    const pending=id.current??=create("","");
    Promise.resolve(pending).then(value=>{if(active)setWorkspaceId(value)},()=>{if(active){id.current=null;setError("Impossible de préparer ton espace.");}});
    return()=>{active=false;};
  },[ws?.id,session?.user?.id,retry]);
  async function enregistrer(draft, terminer) {
    const workspace=await (id.current??ws?.id??create("",""));
    id.current=workspace;
    const propre=normaliserBrouillon(draft);
    const { data: current, error: lecture } = await supabase.from("workspaces").select("profile").eq("id",workspace).single();
    if(lecture)throw lecture;
    const profile={...current?.profile,mode:"explorer",type:current?.profile?.type||"saas",apparence:"ciel",onboarding_v1:propre,objectif:propre.intent==="concurrents"||propre.intent==="publicites"?"vendre":propre.intent==="validation"?"creer":"idee"};
    const {error:e}=await supabase.from("workspaces").update({profile,...(terminer?{onboarded:true}:{})}).eq("id",workspace).select("id").single();
    if(e)throw e;
    return workspace;
  }
  async function finir(draft){
    if(lock.current)return;
    lock.current=true;setError("");
    try{await enregistrer(draft,true);await reload();nav("/explorer/bureau",{replace:true});onFinished?.();}
    catch{lock.current=false;setError("Impossible d’enregistrer ton parcours. Réessaie.");}
  }
  async function choisirOffre(draft,key){
    const workspace=await enregistrer(draft,false);
    let plans;
    try{plans=await fn("plans");}catch{return "Ton choix a été enregistré. La vérification du paiement est momentanément indisponible.";}
    if(!offreDisponible(plans,key))return "Ton choix est enregistré. Le paiement de cette nouvelle offre n’est pas encore ouvert.";
    const r=await fn("billing-checkout",{workspace_id:workspace,plan:key,periode:"mois",retour:"/explorer/bureau"});
    if(r?.change){await finir(draft);return "Offre mise à jour.";}
    if(typeof r?.url!=="string"||!/^https:\/\//.test(r.url))throw new Error("Le lien de paiement n'est pas disponible.");
    await enregistrer(draft,true);
    window.location.assign(r.url);
    return "Ouverture du paiement…";
  }
  const paid=estPayant(ws)||(["bingoo_pro","bingoo_build"].includes(ws?.plan)&&["active","trialing","past_due"].includes(ws?.plan_status));
  return <><ParcoursV1 initial={ws?.profile?.onboarding_v1} initialPage={initialPage} workspaceId={workspaceId} paid={paid} onFinish={finir} onChoosePlan={choisirOffre}/>{error&&<div role="alert" className="fixed bottom-4 left-4 z-[70] rounded-xl bg-white p-4 text-red-700">{error}{!workspaceId&&<button className="ml-3 underline" onClick={()=>{setError("");setRetry(n=>n+1);}}>Réessayer</button>}</div>}</>;
}

export function BureauApercuV1(){
  const {ws}=useWs(), nav=useNavigate(), [reprendre,setReprendre]=useState(null);
  const draft=normaliserBrouillon(ws?.profile?.onboarding_v1);
  if(reprendre)return <Bienvenue initialPage={reprendre} onFinished={()=>setReprendre(null)}/>;
  return <div className="v7-onboarding v1-onboarding"><div className="v7-sky" aria-hidden="true"/><header className="v7-header"><div className="v1-bureau-header"><div className="v7-brand"><Logo height={36}/> Bingoo!</div><span>Mode aperçu</span><div className="v1-account-actions"><button className="v7-secondary" onClick={()=>nav("/reglages")}>Mon compte</button>{ws?.stripe_customer&&<button className="v7-secondary" onClick={()=>nav("/abonnement")}>Facturation</button>}<button className="v7-secondary" onClick={()=>supabase.auth.signOut()}>Se déconnecter</button></div></div></header><main className="v1-bureau">
    <nav aria-label="Bureau" className="v1-bureau-nav"><strong>Bureau</strong>{[[Compass,"Explorer"],[Megaphone,"Publicités"],[Briefcase,"Mon business"],[Code,"Build Studio"],[Users,"Veille"]].map(([Icon,t])=><button key={t} onClick={()=>setReprendre("offres")}><Icon size={18}/>{t}<Lock size={14}/></button>)}</nav>
    <section className="v1-bureau-main"><h1>Bienvenue dans ton bureau.</h1><p className="v7-lead">Ton parcours est enregistré. Débloque les outils pour passer à l’action.</p>
      <div className="v1-bureau-project"><small>Mon projet · aperçu</small><h2>{draft.projectName||"Mon futur business"}</h2>{isCreation(draft.intent)&&<p>Objectif : {format(draft.goal)} €/mois</p>}<button className="v7-primary" onClick={()=>setReprendre("offres")}>Voir les offres <ArrowRight size={17}/></button></div>
      <div className="v1-locked-grid">{["Mon dossier","Mes publicités","Mes concurrents","Mon lancement"].map(t=><button className="v1-bureau-tile" key={t} onClick={()=>setReprendre("offres")}><Lock size={20}/><strong>{t}</strong></button>)}</div>
      <button className="v7-secondary" onClick={()=>setReprendre("intention")}>Modifier mon parcours</button>
    </section>
  </main></div>;
}
