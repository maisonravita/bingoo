import {useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import DossierProjet from "./DossierProjet";
import {brief,draftKey,projectId} from "../lib/briefExplorer.js";
import {auditKey,storeIdea,resumeJob} from "../lib/repriseStudio";


export default function BriefExplorer({item,scope,workspace,user,close}){
  const box=useRef(null), lock=useRef(false), nav=useNavigate();
  const key=draftKey(scope,item);
  const [saved]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}});
  const latest=useRef(saved);
  const [text,edit]=useState(saved?.text??brief(item));
  const [kind,choose]=useState(saved?.kind==="saas"?"saas":"site");
  const [status,notify]=useState(saved?"Brouillon repris sur cet appareil.":"");
  useEffect(()=>{box.current.showModal()},[]);
  function save(start=false){
    const value=text.trim();
    if(lock.current||value.length<10)return;
    try{
      const id=projectId(latest.current,kind,value,()=>crypto.randomUUID());
      localStorage.setItem(key,JSON.stringify({id,kind,text:value}));
      latest.current={id,kind,text:value};
      if(!start){notify("Brouillon enregistré sur cet appareil.");return}
      lock.current=true;
      if(start==="chat"){
        sessionStorage.setItem(scope+"chat",JSON.stringify({at:Date.now(),texte:"Aide-moi à préparer mon "+(kind==="site"?"site":"logiciel")+" avant de le construire.\n"+value}));
        nav("/explorer/mingoo",{state:{explorer:true}});return;
      }
      const k=auditKey(id,workspace,user);
      const idea={texte:value,type:kind,at:Date.now()};
      const resume=resumeJob(localStorage,k,workspace,idea.texte);
      if(!resume)storeIdea(localStorage,idea,k);
      nav(resume?"/explorer/revelation":"/explorer/idee",{state:{auditKey:k}});
    }catch{lock.current=false;notify("Impossible de conserver le brief. Vérifie le stockage du navigateur.")}
  }
  return <dialog ref={box} onCancel={close} className="m-auto max-h-[90dvh] w-[94vw] max-w-lg rounded-3xl p-5 text-[#0B1B33] backdrop:bg-slate-950/50" aria-labelledby="titre-brief">
    <div className="flex items-center justify-between"><h2 id="titre-brief" className="text-xl font-semibold">Préparer ma version</h2><button type="button" onClick={close}>Fermer</button></div>
    <p className="my-3 break-words text-sm">Inspiration · {item.nom||item.titre}</p>
    <label>Format<select className="mb-3 block w-full rounded-xl border p-3" value={kind} onChange={e=>{choose(e.target.value);notify("")}}><option value="site">Site web</option><option value="saas">Logiciel SaaS</option></select></label>
    <label>Mon projet<textarea rows={7} maxLength={1500} className="block w-full rounded-xl border p-3" value={text} onChange={e=>{edit(e.target.value);notify("")}}/></label>
    <p role="status" className="my-2 text-sm">{text.trim().length<10?"Décris ton projet en dix caractères minimum.":status}</p>
    <DossierProjet workspace={workspace} origine="explorer" reference={item.domaine || item.titre || item.nom || ""} concept={text} onSaved={id => nav("/explorer/connecteur?dossier=" + id)} />
    {item.domaine&&<div className="my-3 rounded-2xl bg-[#EEF5FF] p-3 text-sm">
      <p className="font-semibold">Pour une version fidèle à ce concept : ton IA construit, Bingoo! met en ligne.</p>
      <p className="mt-1">Claude, ChatGPT ou Le Chat lisent la fiche de {item.nom||item.domaine} dans Bingoo! et construisent ta version écran par écran.</p>
      <button type="button" className="mt-2 rounded-xl bg-[#0B1B33] px-3 py-2.5 font-semibold text-white" onClick={()=>nav("/explorer/connecteur?saas="+encodeURIComponent(item.domaine)+"&nom="+encodeURIComponent(item.nom||""))}>Construire avec mon IA</button>
    </div>}
    <p className="my-3 text-sm">Dans Bingoo!, ta version part du modèle le plus proche : tu vérifies le modèle et le nom, puis elle s’ouvre dans le Studio avec une adresse bingoo.fr. Relis-la avant d’en partager le lien.</p>
    <div className="flex flex-wrap gap-2">{[[false,"Enregistrer"],["chat","En parler à Mingoo"],["studio","Créer dans Bingoo!"]].map(([mode,label])=><button type="button" className={"rounded-xl border px-3 py-3 disabled:opacity-50 "+(mode==="studio"?"bg-blue-700 text-white":"")} key={label} disabled={text.trim().length<10} onClick={()=>save(mode)}>{label}</button>)}</div>
  </dialog>
}