import SuiviMissions from "./SuiviMissions";
import { useRef, useState } from "react";

const missions = [
  ["prospection","Trouver des clients","5 restaurants à Paris pour une création de site"],
  ["fournisseurs","Comparer des fournisseurs","200 t-shirts brodés, budget 2 000 €"],
  ["opportunités","Explorer des idées","Une activité à Lyon avec un budget de 3 000 €"],
  ["publicités","Préparer une publicité","Promouvoir mon salon de coiffure à Bordeaux"],
  ["radar","Surveiller le marché","Nouveaux commerces dans le Rhône"],
  ["concurrents","Suivre mes concurrents","Évolution des offres de mes concurrents suivis"],
];
const field="mt-1.5 block w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-normal text-slate-900 focus:border-blue-600";
const secondary="min-h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium hover:bg-slate-50";
export default function ActionsMingoo({busy,run,catalog,workspace,openStudio}) {
  const [tracking,setTracking]=useState(false);
  const box=useRef(null);
  const [tab,setTab]=useState(0), [kind,setKind]=useState(0), [goal,setGoal]=useState("");
  const [sector,setSector]=useState(""), [city,setCity]=useState(""), [offer,setOffer]=useState("");
  const [count,setCount]=useState(3), [days,setDays]=useState(30), [radar,setRadar]=useState(true);
  const clean=x=>x.replace(/\s+/gu," ").trim();
  const valid=tab===0 ? clean(goal).length>=8 : tab===1 ?
    [sector,city,offer].every(s=>clean(s)&&!s.includes("|")) && !/[\\%*_]/.test(sector+city) && clean(sector+" à "+city).length<=150 : true;
  function submit(text){
    if(busy||!box.current.open)return;
    box.current.close();
    run(text);
  }
  function prepare(){
    if(!valid)return;
    if(tab===0) submit("Mission "+missions[kind][0]+" : "+clean(goal));
    if(tab===1) submit("Prépare "+count+" démos et offres pour "+clean(sector)+" à "+clean(city)+" | "+clean(offer)+" | 1");
    if(tab===2) submit("Bilan Impact sur "+days+" jours"+(radar?" puis mes opportunités":""));
  }
  return <>
    <button type="button" disabled={busy} onClick={()=>box.current.showModal()} aria-haspopup="dialog"
      className="ml-1 inline-flex min-h-9 items-center gap-2 rounded-full bg-[#EDF4FF] px-3 text-[13px] font-semibold text-[#1358BE] hover:bg-blue-100 disabled:opacity-50">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="1" y="1" width="5" height="5" rx="1"/><rect x="10" y="1" width="5" height="5" rx="1"/><rect x="1" y="10" width="5" height="5" rx="1"/><path d="M12.5 9v7M9 12.5h7"/></svg>
      Actions
    </button>
    <dialog onClose={()=>setTracking(false)} ref={box} aria-labelledby="titre-actions" className="m-auto max-h-[90dvh] w-[min(94vw,480px)] overflow-y-auto rounded-3xl bg-white p-5 text-left text-slate-900 shadow-2xl backdrop:bg-slate-950/40 sm:p-6"
      onPaste={e=>e.stopPropagation()} onDrop={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT")e.preventDefault();}}>
      <div className="flex items-center justify-between">
        <h2 id="titre-actions" className="text-xl font-semibold">Actions Mingoo</h2>
        <button type="button" aria-label="Fermer" onClick={()=>box.current.close()} className="h-10 w-10 rounded-full text-2xl hover:bg-slate-100">×</button>
      </div>
      <div className="my-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
        {["Missions","Sales","Impact"].map((x,i)=><button type="button" key={x} aria-pressed={tab===i} onClick={()=>{setTracking(false);setTab(i)}} className={"min-h-10 rounded-lg text-sm font-semibold "+(tab===i?"bg-white text-blue-700 shadow-sm":"text-slate-600")}>{x}</button>)}
      </div>
      <div className="space-y-4 text-sm font-medium">
        {tab===0 && tracking && <SuiviMissions openStudio={c=>{if(!busy){box.current.close();openStudio(c);}}} workspace={workspace} back={()=>setTracking(false)} submit={submit}/>}
        {tab===0 && !tracking && <>
          <button type="button" className={secondary+" w-full"} onClick={()=>setTracking(true)}>Suivre mes missions</button>
          <label className="block">Nouvelle mission<select className={field} value={kind} onChange={e=>{setKind(Number(e.target.value));}}>{missions.map(([,name],i)=><option key={name} value={i}>{name}</option>)}</select></label>
          <label className="block">Objectif<textarea className={field} rows={3} maxLength={600} value={goal} onChange={e=>setGoal(e.target.value)} placeholder={missions[kind][2]}/></label>
          <p className="font-normal text-slate-600">{clean(goal).length<8?"Décris ton objectif en 8 caractères minimum. ":""}Tu pourras vérifier les limites avant de confirmer le lancement.</p>
        </>}
        {tab===1 && <>
          <div className="flex flex-wrap gap-2"><button type="button" className={secondary} onClick={()=>submit("Mon catalogue")}>Mon catalogue</button><button type="button" className={secondary} onClick={()=>submit("Mes relances")}>Mes relances</button></div>
          <div className="grid grid-cols-2 gap-3">
            <label>Activité CRM<input className={field} maxLength={80} placeholder="Restaurant" value={sector} onChange={e=>setSector(e.target.value)}/></label>
            <label>Ville<input className={field} maxLength={65} placeholder="Lyon" value={city} onChange={e=>setCity(e.target.value)}/></label>
          </div>
          <label className="block">Offre du catalogue<input className={field} maxLength={160} list="mingoo-offres" placeholder="Site vitrine" value={offer} onChange={e=>setOffer(e.target.value)}/></label>
          <datalist id="mingoo-offres">{Array.isArray(catalog)&&catalog.map((x,i)=><option key={i} value={x.label}/>)}</datalist>
          <label className="block">Nombre maximal de démos<select className={field} value={count} onChange={e=>setCount(Number(e.target.value))}>{[1,2,3,4,5].map(x=><option key={x}>{x}</option>)}</select></label>
          <p className="font-normal text-slate-600">Une unité par offre. Les démos et les propositions restent privées. Aucun envoi.</p>
        </>}
        {tab===2 && <>
          <label className="block">Période du bilan<select className={field} value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90].map(x=><option key={x} value={x}>{x} derniers jours</option>)}</select></label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={radar} onChange={e=>setRadar(e.target.checked)}/> Inclure les opportunités Radar sur 60 jours</label>
        </>}
        <button type="button" className="min-h-12 w-full rounded-xl bg-[#1765E8] text-base font-semibold text-white hover:bg-blue-700 disabled:opacity-45" disabled={!valid||busy} onClick={prepare}>{["Préparer la mission","Préparer les démos et offres","Afficher mon bilan"][tab]}</button>
      </div>
    </dialog>
  </>;
}
