import {demoLink} from "../lib/parcoursCommercial.js";
import {matchingOffer} from "../lib/offreMission.js";
import {useState} from "react";

const states={a_valider:"À valider",validee:"Validé",refusee:"Refusé",envoi:"Envoi en cours",envoyee:"Envoyé"};
const btn="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50";
const primary="min-h-11 rounded-xl bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50";
const field="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-base";
function Message({d,disabled,save,version,proposal}){
  const [mode,setMode]=useState("read");
  const [subject,setSubject]=useState(d.objet);
  const initial=d.pied&&d.message.endsWith(d.pied)?d.message.slice(0,-d.pied.length):d.message;
  const [body,setBody]=useState(initial);
  const [copy,setCopy]=useState("");
  const text=d.message.trim()+"\n\n"+d.signature;
  const canSend=d.from&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contact?.trim()||"");
  const locked=["envoyee","envoi"].includes(d.statut);
  const nextBody=body.trimEnd()+(body.trim()?"\n\n":"")+proposal;
  const tooLong=nextBody.length+d.pied.length>5000;
  const [link,setLink]=useState("");
  const href=demoLink(link);
  const linked=body.trimEnd()+"\n\nDémonstration non officielle à découvrir ici · "+href;
  const editing=mode==="edit";
  return <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong>{d.fournisseur}</strong>
      <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold">{states[d.statut]||d.statut}</span></div>
    <div className="text-sm text-slate-600">À · {d.contact||"Adresse non renseignée"}{!locked&&<div>De · {d.from||"Boîte non connectée"}</div>}</div>
    {editing?<><label className="block">Objet<input className={field} maxLength={200} value={subject} onChange={e=>setSubject(e.target.value)}/></label>
      <label className="block">Message<textarea className={field} rows={7} maxLength={5000-d.pied.length} value={body} onChange={e=>setBody(e.target.value)}/></label>
      {proposal&&!body.includes(proposal)&&<div className="space-y-2 rounded-lg bg-white p-3 text-sm"><p className="whitespace-pre-line">{proposal}</p><button type="button" className={btn} disabled={disabled||tooLong} onClick={()=>setBody(nextBody)}>Insérer cette offre dans le brouillon</button><p>{tooLong?"Raccourcis le message avant insertion.":"Vérifie les tarifs déjà présents. La démo ne sera pas jointe automatiquement."}</p></div>}
      {d.pied&&<div className="space-y-2 rounded-lg bg-white p-3">
        <label>Lien HTTPS de la démo déjà hébergée<input type="url" className={field} value={link} onChange={e=>setLink(e.target.value)}/></label>
        <p className="text-xs">Vérifie que la démo est accessible au destinataire. Aucun fichier ne sera joint.</p>
        {link&&!href&&<p role="alert">Utilise un lien HTTPS sans identifiants, paramètres ni fragment.</p>}
        {href&&<a href={href} target="_blank" rel="noopener noreferrer" className="block text-blue-700 underline">Vérifier sur {new URL(href).hostname} ↗</a>}
        {href&&linked.length+d.pied.length>5000&&<p>Raccourcis le message avant insertion.</p>}
        <button type="button" className={btn} disabled={disabled||!href||body.includes(href)||linked.length+d.pied.length>5000} onClick={()=>{setBody(linked);setLink("")}}>Insérer le lien dans le message</button>
      </div>}
      {d.pied&&<p className="text-xs text-slate-600">{d.pied.trim()}</p>}
      <p className="text-xs">Toute modification demande une nouvelle validation.</p></>:
      <><h4 className="font-semibold">{d.objet}</h4>
        <p className="whitespace-pre-wrap rounded-lg bg-white p-3 text-sm font-normal leading-6">{locked?d.message:text}</p></>}
    {mode==="send"&&<p role="alert" className="font-medium text-blue-900">Ce message signé partira immédiatement depuis ta boîte vers {d.contact}. L’envoi ne pourra pas être annulé.</p>}
    {d.statut==="validee"&&!canSend&&<p className="text-xs">Pour envoyer, il faut une boîte connectée et une adresse valide. Tu peux copier le texte.</p>}
    <div className="flex flex-wrap gap-2">
      {mode!=="read"?<>
        <button type="button" className={btn} disabled={disabled} onClick={()=>{setSubject(d.objet);setLink("");setBody(initial);setMode("read")}}>Annuler</button>
        {editing?<button type="button" className={primary} disabled={disabled||!subject.trim()||body.trim().length<10} onClick={()=>save("modifier",{objet:subject.trim(),message:body.trim()})}>Enregistrer</button>:
        <button type="button" className={primary} disabled={disabled||!canSend} onClick={()=>save("envoyer",{confirmation:{version,from:d.from,to:d.contact.trim(),subject:d.objet.trim().slice(0,200),text}})}>Confirmer et envoyer</button>}
      </>:<>
        {!locked&&<button type="button" className={btn} disabled={disabled} onClick={()=>setMode("edit")}>Modifier</button>}
        <button type="button" className={btn} onClick={async()=>{try{await navigator.clipboard.writeText(d.objet+"\n\n"+(locked?d.message:text));setCopy("Copié")}catch{setCopy("Copie indisponible")}}}>{copy||"Copier"}</button>
        {!locked&&d.statut!=="refusee"&&<button type="button" className={btn+" text-red-700"} disabled={disabled} onClick={()=>save("refuser")}>Refuser</button>}
        {d.statut==="a_valider"&&<button type="button" className={primary} disabled={disabled} onClick={()=>save("valider")}>Valider sans envoyer</button>}
        {d.statut==="validee"&&canSend&&<button type="button" className={primary} disabled={disabled} onClick={()=>setMode("send")}>Vérifier l’envoi</button>}
      </>}
    </div>
  </section>;
}
export default function MessagesMission({mission:m,disabled,save}){
  const list=m.messages;
  if(!list?.length)return null;
  const count=list.filter(d=>d.statut==="a_valider").length;
  return <details className="rounded-xl border border-blue-100 p-2">
    <summary className="cursor-pointer py-2 font-semibold text-blue-800">Messages ({list.length}) · {count} à valider</summary>
    {m.state==="active"&&<p>La mission travaille encore. Les décisions seront disponibles à la fin de la mission ou en pause.</p>}
    <div className="mt-2 space-y-3">{list.map((d,index)=><Message proposal={matchingOffer(m,d)} key={JSON.stringify([index,d.objet,d.message,d.contact,d.statut,d.signature,d.from])} d={d} version={m.version}
      disabled={disabled||m.state==="active"||list.some(x=>x.statut==="envoi")}
      save={(action,extra)=>save(m,action,{index,...extra})}/>)}</div>
  </details>;
}
