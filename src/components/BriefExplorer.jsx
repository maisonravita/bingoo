import {useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import DossierProjet from "./DossierProjet";
import {brief,draftKey,projectId} from "../lib/briefExplorer.js";
import {transfer} from "../lib/transfertV3";
import {useToast} from "./ui";


export default function BriefExplorer({item,scope,workspace,close}){
  const box=useRef(null), lock=useRef(false), nav=useNavigate();
  const key=draftKey(scope,item);
  const toast=useToast();
  const [saved]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}});
  const latest=useRef(saved);
  const [text,edit]=useState(saved?.text??brief(item));
  const [kind,choose]=useState(saved?.kind==="saas"?"saas":"site");
  const [status,notify]=useState(saved?"Brouillon repris sur cet appareil.":"");
  useEffect(()=>{box.current.showModal()},[]);
  function save(openMingoo=false){
    const value=text.trim();
    if(lock.current||value.length<10)return;
    try{
      const id=projectId(latest.current,kind,value,()=>crypto.randomUUID());
      localStorage.setItem(key,JSON.stringify({id,kind,text:value}));
      latest.current={id,kind,text:value};
      if(!openMingoo){notify("Brouillon enregistré sur cet appareil.");return}
      lock.current=true;
      const format=kind==="site"?"site web":"logiciel SaaS";
      const plan=[
        `Aide-moi à préparer le lancement de mon ${format}.`,
        item.domaine&&`Entreprise de référence : ${item.domaine}`,
        value,
        "Propose une clientèle précise, trois concurrents sourcés, une différenciation, une hypothèse de prix et trois actions pour tester la demande auprès de mes premiers clients. Distingue les faits vérifiés des hypothèses.",
      ].filter(Boolean).join("\n\n");
      if(!transfer(nav,toast,scope,"chat",{texte:plan,brouillon:true}))lock.current=false;
    }catch{lock.current=false;notify("Impossible de conserver le brief. Vérifie le stockage du navigateur.")}
  }
  return <dialog ref={box} onCancel={close} className="m-auto max-h-[90dvh] w-[94vw] max-w-lg rounded-3xl p-5 text-[#0B1B33] backdrop:bg-slate-950/50" aria-labelledby="titre-brief">
    <div className="flex items-center justify-between"><h2 id="titre-brief" className="text-xl font-semibold">Préparer mon lancement</h2><button type="button" onClick={close}>Fermer</button></div>
    <p className="my-3 break-words text-sm">Inspiration · {item.nom||item.titre}</p>
    <label>Format<select className="mb-3 block w-full rounded-xl border p-3" value={kind} onChange={e=>{choose(e.target.value);notify("")}}><option value="site">Site web</option><option value="saas">Logiciel SaaS</option></select></label>
    <label>Mon projet<textarea rows={7} maxLength={1500} className="block w-full rounded-xl border p-3" value={text} onChange={e=>{edit(e.target.value);notify("")}}/></label>
    <p role="status" className="my-2 text-sm">{text.trim().length<10?"Décris ton projet en dix caractères minimum.":status}</p>
    <DossierProjet workspace={workspace} origine="explorer" reference={item.domaine || item.titre || item.nom || ""} concept={text} onSaved={id => nav("/explorer/connecteur?dossier=" + id)} />
    <div className="flex flex-wrap gap-2">
      <button type="button" className="rounded-xl border px-3 py-3 disabled:opacity-50" disabled={text.trim().length<10} onClick={()=>save()}>Enregistrer le brouillon</button>
      <button type="button" className="rounded-xl bg-[#1765E8] px-3 py-3 font-semibold text-white disabled:opacity-50" disabled={text.trim().length<10} onClick={()=>save(true)}>Préparer avec Mingoo</button>
    </div>
  </dialog>
}