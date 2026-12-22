import { useEffect, useState } from "react";
import { ArrowRight, Bookmark, Compass, Database, Lock, Search, ShieldCheck, TrendingUp } from "lucide-react";
import CompanyLogo from "./CompanyLogo";
import { Niveau, useNiveau } from "./Niveau.jsx";
import { fn, supabase } from "../lib/supabase";
import { lireCartesDecouverte, lireSelection, lireCompteurCatalogue, normaliserBrouillon, preparerProjet, requeteApercu } from "../lib/onboardingV1";

const TABS = [
  ["pour_toi","Pour toi",Compass],["tendances","Tendances",TrendingUp],["catalogue","Catalogue",Database],["favoris","Favoris",Bookmark],
];
const montant = n => Number(n).toLocaleString("fr-FR");
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1256c7] disabled:opacity-50";
const outline = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#D7E2EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#163252] hover:bg-[#EEF5FF] disabled:opacity-50";
export const EXPLORER_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

export function ExplorerHeader({ tab, onTab, query, onQuery, onSearch, locked=false, onOffers, goal, category, count, onglets=true, countLabel="SaaS et applications au catalogue" }) {
  return <header className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-[#0B1B33] sm:text-[40px]">Bingoo Explorer</h1><p className="mt-1 text-[15px] text-[#52647B]">Trouve ton prochain business.</p></div>
      {count != null && <div className="rounded-xl border border-[#E0E9F4] bg-white px-4 py-2"><strong className="block text-xl font-bold tabular-nums text-[#0B1B33]">{montant(count)}</strong><span className="text-xs text-[#52647B]">{countLabel}</span></div>}
    </div>
    <form className="flex flex-wrap gap-2 rounded-2xl border border-[#E0E9F4] bg-white p-2" onSubmit={e=>{e.preventDefault();locked?onOffers():onSearch()}}>
      <label className="flex min-w-0 flex-1 items-center gap-2 px-2 sm:px-3"><Search size={20} className="shrink-0 text-[#6582A4]"/><input aria-label="Rechercher un SaaS" maxLength={120} value={query} onChange={e=>onQuery(e.target.value)} placeholder="Rechercher un SaaS, un marché…" className="min-w-0 w-full bg-transparent py-2 text-[15px] outline-none"/></label>
      <button className={primary} type="submit">{locked?<Lock size={16}/>:<Search size={16}/>} {locked?"Débloquer":"Rechercher"}</button>
    </form>
    {locked && <p className="-mt-3 text-xs text-[#52647B]">La recherche complète est réservée aux abonnés.</p>}
    {onglets && <div className="flex flex-wrap gap-1 border-b border-[#DAE4F0]" role="group" aria-label="Rubriques Explorer">
      {TABS.map(([id,label,Icon])=><button type="button" key={id} aria-pressed={tab===id} className={"inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold transition sm:px-4 "+(tab===id?"border-[#1765E8] text-[#1765E8]":"border-transparent text-[#52647B] hover:text-[#1765E8]")} onClick={()=>onTab(id)}><Icon size={17}/>{label}</button>)}
    </div>}
    {tab==="pour_toi" && (goal||category) && <div className="flex flex-wrap items-center gap-2 text-sm text-[#52647B]">{goal&&<span className="rounded-lg border border-[#DDE8F4] bg-white px-3 py-1.5">Objectif : <strong className="text-[#12365E]">{montant(goal)} €/mois</strong></span>}{category&&<span className="rounded-lg border border-[#DDE8F4] bg-white px-3 py-1.5">{category}</span>}</div>}
  </header>;
}
function Note({ children }) { return <div className="rounded-2xl border border-[#DFE8F3] bg-white p-5 text-sm text-[#52647B]">{children}</div>; }
function CardImage({c}) {
  const [failed,setFailed]=useState(false);
  return c.vignette&&!failed?<img src={c.vignette} alt={"Aperçu de "+c.nom} loading="lazy" onError={()=>setFailed(true)} className="h-36 w-full object-cover object-top"/>:
    <div className="grid h-36 place-items-center bg-gradient-to-br from-[#E5F0FF] to-[#F8FAFE]"><CompanyLogo name={c.nom} url={"https://"+c.domaine} className="h-16 w-16 rounded-2xl" pad="p-1"/></div>;
}
function CarteApercu({ c, favorite, onFavorite, onDetail, onCreate, busy }) {
  const n = useNiveau(c.domaine);
  return <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#DFE8F3] bg-white shadow-sm">
    <button type="button" onClick={()=>onDetail(c)} aria-label={"Voir la fiche de "+c.nom} className="block w-full overflow-hidden text-left"><CardImage c={c}/></button>
    <div className="flex flex-1 flex-col gap-3 p-4">
      <div className="flex items-center gap-2"><CompanyLogo name={c.nom} url={"https://"+c.domaine} className="h-10 w-10 shrink-0 rounded-xl" pad="p-0.5"/><div className="min-w-0 flex-1"><h3 className="truncate text-base font-bold text-[#10243E]">{c.nom}</h3><span className="block truncate text-xs text-[#52647B]">{c.domaine}</span></div><button type="button" title={favorite?"Retirer des favoris":"Ajouter aux favoris"} aria-label={(favorite?"Retirer ":"Ajouter ")+c.nom+(favorite?" des favoris":" aux favoris")} aria-pressed={favorite} onClick={()=>onFavorite(c)} className="grid h-9 w-9 place-items-center rounded-lg border border-[#E1E9F3] text-[#1765E8]"><Bookmark size={18} fill={favorite?"currentColor":"none"}/></button></div>
      <div className="flex flex-wrap gap-1.5">{c.categorie&&<span className="w-fit rounded-md bg-[#EFF4FB] px-2 py-1 text-xs text-[#426082]">{c.categorie}</span>}<Niveau n={n}/></div>
      <div className="rounded-xl bg-[#F0F6FE] p-3"><div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs text-[#52647B]">Encaissements sur 30 jours</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-[#10243E]">{montant(c.revenu_30j)} $</p></div>{c.g!==null&&<span className={"rounded-md px-2 py-1 text-xs font-bold "+(c.g>0?"bg-[#DCFCE7] text-[#15803D]":c.g<0?"bg-red-50 text-red-700":"bg-white text-slate-600")}>{c.g>0?"+":""}{montant(c.g)} %</span>}</div><p className="mt-2 flex items-center gap-1 text-xs text-[#0E7866]"><ShieldCheck size={14}/> Revenus vérifiés</p></div>
      {c.fait&&<p className="line-clamp-2 text-sm leading-relaxed text-[#52647B]">{c.fait}</p>}
      <div className="mt-auto grid gap-2 pt-2"><button type="button" onClick={()=>onCreate(c)} disabled={busy||n?.niveau==="non_constructible"} className={primary}>Créer le mien <ArrowRight size={16}/></button><button type="button" onClick={()=>onDetail(c)} className={outline}>Voir la fiche</button></div>
    </div>
  </article>;
}
function ApercuFiche({c,onClose,onOffers,onCreate,busy}){
  useEffect(()=>{const close=e=>{if(e.key==="Escape")onClose()};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[onClose]);
  return <div className="fixed inset-0 z-[85] grid place-items-center bg-[#0B1B33]/50 p-3" onClick={onClose}><section role="dialog" aria-modal="true" aria-label={"Fiche de "+c.nom} onClick={e=>e.stopPropagation()} className="max-h-[90vh] w-full max-w-[620px] overflow-auto rounded-2xl bg-white p-5 text-[#10243E] sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{c.nom}</h2><button className={outline} onClick={onClose} aria-label="Fermer la fiche">✕</button></div><div className="my-4 overflow-hidden rounded-xl"><CardImage c={c}/></div><p className="text-xs text-[#52647B]">Encaissements vérifiés · 30 jours</p><strong className="text-3xl">{montant(c.revenu_30j)} $</strong><p className="mt-1 text-xs text-[#52647B]">Relevé du {new Date(c.verifie_at).toLocaleDateString("fr-FR")}</p>{c.fait&&<p className="my-4 text-sm">{c.fait}</p>}<Note><Lock size={18} className="mb-2 text-[#1765E8]"/><strong className="text-[#10243E]">Rapport complet réservé aux abonnés</strong><p className="mt-1">Clientèle, fonctionnalités, modèle économique et publicités disponibles selon ton offre.</p><button className={outline+" mt-3"} onClick={onOffers}>Voir les offres</button></Note><button className={primary+" mt-4 w-full"} disabled={busy} onClick={()=>onCreate(c)}>Créer le mien <ArrowRight size={16}/></button></section></div>;
}

// Aucun appel aux routes payantes : uniquement les aperçus V1 déjà autorisés côté serveur.
export function ExplorerApercu({ ws, userId, draft: initial, onOffers, onResume, onCreate }) {
  const draft=normaliserBrouillon(initial);
  const [tab,setTab]=useState("pour_toi"),[query,setQuery]=useState(""),[count,setCount]=useState(null);
  const [selection,setSelection]=useState(null),[trends,setTrends]=useState(null),[retry,setRetry]=useState(0),[detail,setDetail]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const key="bingoo-explorer-apercu-favoris:"+userId+":"+ws.id;
  const [favoriteIds,setFavoriteIds]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(v)?v.filter(x=>typeof x==="string").slice(0,30):[]}catch{return[]}});
  const classic=draft.intent==="idee"||draft.intent==="validation";
  const request=JSON.stringify(requeteApercu(draft,ws.id));
  useEffect(()=>{let active=true;supabase.rpc("saas_compte_public").then(({data,error})=>{if(active&&!error)setCount(lireCompteurCatalogue(data))}).catch(()=>{});return()=>{active=false}},[]);
  useEffect(()=>{
    if(!classic)return;let active=true;setSelection(null);
    supabase.rpc("onboarding_selection_v3",{ws:ws.id,p:JSON.parse(request),choix:null}).then(({data,error})=>{if(active)setSelection(error?{error:true}:lireSelection(data))}).catch(()=>{if(active)setSelection({error:true})});
    return()=>{active=false};
  },[classic,ws.id,request,retry]);
  useEffect(()=>{
    if(tab!=="tendances"||trends!==null)return;
    let active=true;fn("v/onboarding-decouverte",{workspace_id:ws.id,mode:"tendances"}).then(r=>{if(active)setTrends({cartes:lireCartesDecouverte(r,"tendances")})}).catch(()=>{if(active)setTrends({error:true})});return()=>{active=false};
  },[tab,ws.id,trends,retry]);
  const matches=selection?.filtres?.objectif===draft.goal&&selection?.filtres?.categorie===(draft.category||null)&&selection?.filtres?.jeune===(draft.strategy==="jeune");
  const mismatch=classic&&selection&&!selection.error&&!matches;
  const personalized=classic?(matches?selection?.cartes||[]:[]):draft.inspiration?[draft.inspiration]:[];
  const trendsCards=trends?.cartes||[];
  const all=[...new Map([...personalized,...trendsCards].map(c=>[c.domaine,c])).values()];
  const cards=tab==="pour_toi"?personalized:tab==="tendances"?trendsCards:all.filter(c=>favoriteIds.includes(c.domaine));
  const toggle=c=>setFavoriteIds(prev=>{const next=prev.includes(c.domaine)?prev.filter(x=>x!==c.domaine):[c.domaine,...prev].slice(0,30);try{localStorage.setItem(key,JSON.stringify(next))}catch{}return next});
  async function create(c){
    if(busy)return;setBusy(true);setError("");try{
      if(classic&&personalized.some(p=>p.domaine===c.domaine)){
        const {data,error}=await supabase.rpc("onboarding_selection_v3",{ws:ws.id,p:JSON.parse(request),choix:c.domaine});if(error)throw error;
        const saved=lireSelection(data);setSelection(saved);const match=saved.cartes.find(x=>x.domaine===c.domaine);
        if(!saved.verrouille||!match||saved.filtres.objectif!==draft.goal||saved.filtres.categorie!==(draft.category||null)||saved.filtres.jeune!==(draft.strategy==="jeune"))throw Error("Ta sélection enregistrée ne correspond plus aux critères. Reprends ton parcours pour la vérifier.");
        onCreate(preparerProjet(draft,match),"projet");
      }else if(trendsCards.some(t=>t.domaine===c.domaine)){
        onCreate(preparerProjet({...draft,intent:"tendances"},c),"projet");
      }else if(draft.inspiration?.domaine===c.domaine){
        onCreate(preparerProjet(draft,c),draft.intent==="idee_personnelle"?"offres":"projet");
      }
    }catch(e){setError(e?.message||"Impossible de confirmer le choix. Réessaie.");setDetail(null)}finally{setBusy(false)}
  }
  const loading=tab==="pour_toi"&&classic&&selection===null||tab==="tendances"&&trends===null;
  const failed=tab==="pour_toi"&&selection?.error||tab==="tendances"&&trends?.error;
  return <section className="min-w-0 space-y-5 text-[#10243E]">
    <ExplorerHeader tab={tab} onTab={setTab} query={query} onQuery={setQuery} locked onOffers={onOffers} goal={classic?draft.goal:null} category={classic?draft.category:null} count={count}/>
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {tab==="catalogue"?<><div className="rounded-2xl border border-[#D6E4F6] bg-white p-6"><Database size={30} className="mb-3 text-[#1765E8]"/><h2 className="text-xl font-bold">Explore tout le catalogue</h2><p className="mt-2 text-sm text-[#52647B]">Recherche par secteur, encaissements, croissance, pays et ancienneté avec un abonnement.</p><button className={primary+" mt-4"} onClick={onOffers}><Lock size={16}/> Débloquer le catalogue</button></div><div className={EXPLORER_GRID}>{Array.from({length:3},(_,i)=><div key={i} className="rounded-2xl border border-[#DFE8F3] bg-white p-4"><div className="grid h-28 place-items-center rounded-xl bg-[#F1F5FA]"><Lock size={24} className="text-[#7B93AE]"/></div><p className="mt-3 font-semibold">SaaS à débloquer</p><p className="mt-1 text-sm text-[#52647B]">Fiche et revenus réservés aux abonnés</p></div>)}</div></>:<>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold tracking-tight">{tab==="pour_toi"?"Ta sélection":tab==="tendances"?"Les SaaS qui décollent":"Mes favoris"}</h2>{tab==="pour_toi"&&<button className={outline} onClick={()=>onResume("intention")}>Modifier mon parcours</button>}</div>
      {loading&&<div role="status" aria-label="Chargement" className={EXPLORER_GRID}>{Array.from({length:tab==="tendances"?5:2},(_,i)=><div key={i} className="h-72 animate-pulse rounded-2xl bg-[#E4EBF5]"/>)}</div>}
      {failed&&<Note>La sélection est momentanément indisponible. <button className={outline+" ml-2"} onClick={()=>{if(tab==="tendances")setTrends(null);setRetry(n=>n+1)}}>Réessayer</button></Note>}
      {tab==="pour_toi"&&mismatch&&<Note>Ton aperçu est enregistré pour d’autres critères. <button className={outline+" mt-2"} onClick={()=>onResume("opportunites")}>Reprendre ma sélection</button></Note>}
      {!loading&&!failed&&!cards.length&&!(tab==="pour_toi"&&mismatch)&&<Note>{tab==="favoris"?"Retrouve les favoris présents dans tes aperçus actuels. Tes autres favoris réapparaissent lorsqu’ils sont accessibles.":tab==="tendances"?"Pas de tendance vérifiée disponible pour le moment.":"Aucun SaaS sélectionné. Choisis ton domaine et ton objectif pour trouver des opportunités."} <button className={outline+" mt-2"} onClick={()=>tab==="pour_toi"?onResume("intention"):setTab(tab==="favoris"?"pour_toi":"catalogue")}>{tab==="pour_toi"?"Trouver mon business":tab==="favoris"?"Explorer ma sélection":"Voir le catalogue"}</button></Note>}
      <div className={EXPLORER_GRID}>{cards.map(c=><CarteApercu key={c.domaine} c={c} favorite={favoriteIds.includes(c.domaine)} onFavorite={toggle} onDetail={setDetail} onCreate={create} busy={busy}/>)}</div>
      {tab!=="favoris"&&!loading&&<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFE8F3] bg-white p-4"><div className="flex items-center gap-3"><Lock size={22} className="text-[#6582A4]"/><div><strong>Le reste du catalogue est verrouillé</strong><p className="text-sm text-[#52647B]">Accède aux fiches, rapports et publicités avec un abonnement.</p></div></div><button className={primary} onClick={onOffers}>Voir les offres <ArrowRight size={16}/></button></div>}
    </>}
    <p className="text-xs text-[#52647B]">Les encaissements historiques ne sont ni des bénéfices ni des prévisions.</p>
    {detail&&<ApercuFiche c={detail} onClose={()=>setDetail(null)} onOffers={onOffers} onCreate={create} busy={busy}/>}
  </section>;
}
