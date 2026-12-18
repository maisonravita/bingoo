import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Database, Lock, Search, ShieldCheck } from "lucide-react";
import CompanyLogo from "./CompanyLogo";
import { supabase } from "../lib/supabase";

const PAGE = 12;
const fmt = n => Number(n).toLocaleString("fr-FR");
const validDomain = d => typeof d === "string" && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d);
const safeSource = u => typeof u === "string" && /^https:\/\//.test(u);

// Deux sources, une adresse unique. Le serveur fixe les droits, la pagination et les totaux.
export default function CatalogueSaas({ workspaceId, categorie="", pays="", anciennete="", revenuMin="", onOpen, onLaunch, compact=false, searchQuery }) {
  const [source, setSource] = useState("tout"), [saisie, setSaisie] = useState(searchQuery??""), [q, setQ] = useState(searchQuery??"");
  const [secteur,setSecteur]=useState("");
  const cat=categorie||secteur;
  const [page, setPage] = useState(0), [etat, setEtat] = useState(null), [retry, setRetry] = useState(0);
  const [ouvert, setOuvert] = useState(!compact);
  const cle = JSON.stringify([workspaceId,cat,pays,anciennete,revenuMin,source,q]);
  const [pagination, setPagination] = useState(cle);
  const activePage = cle === pagination ? page : 0;
  useEffect(() => { if (cle !== pagination) { setPagination(cle); setPage(0); } }, [cle,pagination]);
  useEffect(() => {
    if (!workspaceId) return;
    let vivant = true;
    setEtat(null);
    supabase.rpc("explorer_catalogue_v7",{ws:workspaceId,p:{categorie:cat,pays,anciennete,revenu_min:revenuMin||0,source,q,offset:activePage*PAGE}}).then(({data,error})=>{
      if(vivant)setEtat(error||!data?{erreur:true}:{...data,cartes:Array.isArray(data.cartes)?data.cartes:[]});
    },()=>{if(vivant)setEtat({erreur:true})});
    return()=>{vivant=false};
  },[workspaceId,cat,pays,anciennete,revenuMin,source,q,activePage,retry]);
  const [secteurs,setSecteurs]=useState([]);
  useEffect(()=>{if(Array.isArray(etat?.categories))setSecteurs(etat.categories)},[etat]);
  const cartes=etat?.cartes?.filter(c=>validDomain(c.domaine))??[];
  const choix=[["tout","Toutes les sources",etat?.trustmrr!=null?Number(etat.trustmrr)+Number(etat.bingoo):null],["trustmrr","TrustMRR",etat?.trustmrr],["bingoo","Bibliothèque Bingoo",etat?.bingoo]];
  const changerSource=s=>{setSource(s);setPage(0);setOuvert(true)};
  return <section className="mt-6 rounded-[22px] border border-blue-100 bg-white p-4 text-slate-900 sm:p-5" aria-label="Catalogue SaaS">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Database size={20} className="shrink-0 text-blue-600"/> Explore tous les SaaS</h2>
        <p className="mt-1 text-sm text-slate-600">TrustMRR et la bibliothèque Bingoo, sans doublons.</p>
      </div>
      {etat?.total!=null&&<div className="text-right"><strong className="block text-2xl tabular-nums text-blue-700">{fmt(etat.total)}</strong><span className="text-xs text-slate-500">résultats accessibles</span></div>}
    </div>
    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Sources du catalogue">
      {choix.map(([id,label,n])=><button type="button" key={id} onClick={()=>changerSource(id)} aria-pressed={source===id} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${source===id?"border-blue-600 bg-blue-50 text-blue-700":"border-slate-200 text-slate-700 hover:bg-slate-50"}`}>{label}{n!=null&&<span className="ml-1.5 tabular-nums">{fmt(n)}</span>}</button>)}
    </div>
    {searchQuery===undefined&&<form className="mt-3 flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();setQ(saisie.trim());setPage(0);setOuvert(true)}}>
      <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3"><Search size={17} className="shrink-0 text-slate-500"/><input className="min-w-0 w-full bg-transparent py-2.5 text-sm outline-none" aria-label="Rechercher dans les SaaS" maxLength={120} placeholder="Nom, domaine, activité…" value={saisie} onChange={e=>setSaisie(e.target.value)}/></label>
      {!categorie&&secteurs.length>0&&<select aria-label="Secteur du catalogue" className="max-w-full rounded-xl border border-slate-200 px-2 text-sm" value={secteur} onChange={e=>{setSecteur(e.target.value);setPage(0);setOuvert(true)}}><option value="">Tous les secteurs</option>{secteurs.map(c=><option key={c} value={c}>{c}</option>)}</select>}
      <button className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Rechercher</button>
      {q&&<button type="button" className="px-2 text-sm font-semibold text-blue-700" onClick={()=>{setSaisie("");setQ("");setPage(0)}}>Effacer</button>}
    </form>}
    {(categorie||pays||anciennete||revenuMin)&&<p className="mt-2 text-xs text-slate-500">Filtres actifs : {[categorie,pays,anciennete?"ancienneté":null,revenuMin?`revenu vérifié ≥ ${fmt(revenuMin)} $`:null].filter(Boolean).join(" · ")}</p>}
    {etat===null&&<p role="status" className="mt-4 text-sm text-slate-600">Chargement du catalogue…</p>}
    {etat?.erreur&&<div role="status" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">Le catalogue étendu est indisponible pour le moment.<button className="font-semibold text-blue-700" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></div>}
    {etat&&!etat.erreur&&<>
      {cartes.length===0?<p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Aucun SaaS ne correspond à ces filtres.</p>:<>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(ouvert?cartes:cartes.slice(0,3)).map(c=><article key={c.domaine} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-3">
            <div className="flex items-start gap-2"><CompanyLogo name={c.nom||c.domaine} url={`https://${c.domaine}`} className="h-10 w-10 shrink-0 rounded-xl" pad="p-0.5"/><div className="min-w-0 flex-1"><h3 className="truncate font-bold">{c.nom||c.domaine}</h3><span className="block truncate text-xs text-slate-500">{c.domaine}</span></div></div>
            <div className="flex flex-wrap gap-1.5 text-xs"><span className="rounded-full bg-blue-50 px-2 py-1 font-semibold text-blue-700">{c.origine==="trustmrr"?"TrustMRR":"Bingoo"}</span>{c.categorie&&<span className="rounded-full bg-white px-2 py-1 text-slate-600">{c.categorie}</span>}</div>
            {c.fait&&<p className="line-clamp-2 text-sm text-slate-700">{c.fait}</p>}
            <div className="mt-auto rounded-xl bg-white p-2 text-sm">
              {c.verifie&&c.revenu_30j!=null?<><strong className="block tabular-nums text-slate-900">{fmt(c.revenu_30j)} $ / 30 j</strong><span className="flex items-center gap-1 text-xs text-green-700"><ShieldCheck size={14}/> Revenu vérifié</span></>:
                c.verrouille?<span className="flex items-center gap-1.5 text-xs text-slate-600"><Lock size={14}/> Données détaillées réservées</span>:<><span className="text-xs text-slate-600">Revenu vérifié non disponible</span>{c.prix&&<p className="mt-1 font-semibold">{c.prix}</p>}</>}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              {c.verifie&&!c.verrouille&&onLaunch&&<button className="rounded-lg bg-[#1765E8] px-3 py-2 text-white" onClick={()=>onLaunch(c)}>Créer le mien <ArrowRight className="inline" size={14}/></button>}
              {c.verifie&&onOpen?<button className="text-blue-700" onClick={()=>onOpen(c)}>Voir la fiche <ArrowUpRight className="inline" size={14}/></button>:!c.verrouille&&onLaunch?<button className="text-blue-700" onClick={()=>onLaunch(c)}>Créer le mien <ArrowUpRight className="inline" size={14}/></button>:null}
              {!c.verrouille&&<a href={`https://${c.domaine}`} target="_blank" rel="noreferrer" className="text-slate-600">Site ↗</a>}
              {c.verifie&&safeSource(c.source_url)&&<a href={c.source_url} target="_blank" rel="noreferrer" className="text-xs text-slate-500">Source ↗</a>}
            </div>
          </article>)}
        </div>
        {!ouvert&&etat.total>3?<button onClick={()=>setOuvert(true)} className="mt-4 rounded-xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">Parcourir les {fmt(etat.total)} résultats <ArrowRight size={16} className="inline"/></button>:ouvert&&<div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button type="button" disabled={activePage===0} onClick={()=>setPage(n=>Math.max(0,n-1))} className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40"><ArrowLeft size={16}/> Précédent</button>
          <span className="text-sm text-slate-600">Page {activePage+1} / {Math.max(1,Math.ceil(etat.total/PAGE))}</span>
          <button type="button" disabled={(activePage+1)*PAGE>=etat.total} onClick={()=>setPage(n=>n+1)} className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40">Suivant <ArrowRight size={16}/></button>
        </div>}
      </>}
      <p className="mt-3 text-xs leading-relaxed text-slate-500">Les deux sources se recoupent : chaque domaine est compté une seule fois. L’accès aux fiches de la bibliothèque dépend de ton offre. Aucune estimation n’est affichée comme un revenu vérifié.{etat.verifie_le?` Dernier relevé disponible : ${new Date(etat.verifie_le).toLocaleDateString("fr-FR")}.`:""}</p>
    </>}
  </section>;
}
