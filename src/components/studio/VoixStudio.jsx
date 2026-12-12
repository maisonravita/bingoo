import { useState, useRef, useEffect } from "react";

export default function VoixStudio({ dernier, ajouter }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  const active = useRef(null);
  const [mode,setMode] = useState("");
  const [draft,setDraft] = useState("");
  const [notice,setNotice] = useState("");
  const read = dernier?.plan?.etapes?.join(". ") || dernier?.reponse || dernier?.faits?.join(". ") || dernier?.erreur;
  const canRead = synth && window.SpeechSynthesisUtterance && typeof read === "string" && !dernier?.idMemoire;
  function cancel() {
    const current=active.current;
    active.current=null;
    if (current?.abort) current.abort();
    else if (current) synth.cancel();
  }
  useEffect(()=>{
    const hide=()=>{if(document.hidden){cancel();setMode("");}};
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel();};
  },[]);
  function stop(){
    const current=active.current;
    if (mode==="listen" && current) {
      setMode("ending");
      try { current.stop(); } catch { cancel();setMode(""); }
    } else { cancel();setMode(""); }
  }
  function listen(){
    cancel();setNotice("");setMode("listen");
    try {
      const mic=new Recognition();
      active.current=mic;
      mic.lang="fr-FR";
      mic.continuous=true;
      mic.interimResults=false;
      mic.onresult=e=>{
        if(active.current!==mic)return;
        const text=Array.from(e.results).filter(r=>r.isFinal).map(r=>r[0].transcript.trim()).join(" ");
        setDraft(text);
      };
      mic.onend=()=>{if(active.current===mic){active.current=null;setMode("");}};
      mic.onerror=e=>{
        if(active.current!==mic)return;
        active.current=null;setMode("");
        setNotice(e.error==="not-allowed"?"Micro refusé. Autorise-le dans ton navigateur ou écris ton message.":"Dictée interrompue. Vérifie le texte ou réessaie.");
      };
      mic.start();
    } catch { cancel();setMode("");setNotice("Micro indisponible. Tu peux écrire ton message."); }
  }
  function speak(){
    cancel();setNotice("");
    try {
      const speech=new window.SpeechSynthesisUtterance(read);
      speech.lang="fr-FR";active.current=speech;setMode("read");
      speech.onend=speech.onerror=e=>{
        if(active.current!==speech)return;
        active.current=null;setMode("");
        if(e.type==="error")setNotice("Lecture indisponible.");
      };
      synth.speak(speech);
    } catch { cancel();setMode("");setNotice("Lecture indisponible."); }
  }
  if (!Recognition && !canRead) return null;
  const style="rounded-lg border border-line bg-white px-2 py-1 text-[12px] font-medium text-ink-soft hover:border-ink/40";
  return <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-soft">
    {!mode && !draft && Recognition && <button type="button" className={style} onClick={()=>{setNotice("");setMode("consent");}}>Dicter</button>}
    {mode==="consent" && <>
      <p>Ton navigateur peut transmettre l’audio à son service de transcription. Relis le texte avant de l’envoyer.</p>
      <button type="button" className={style} onClick={listen}>Démarrer le micro</button>
      <button type="button" className={style} onClick={stop}>Annuler</button>
    </>}
    {!mode && canRead && <button type="button" className={style} onClick={speak}>Lire la réponse</button>}
    {mode && mode!=="consent" && <button type="button" className={style} onClick={stop}>{mode==="listen"?"Arrêter le micro":mode==="ending"?"Annuler l’écoute":"Arrêter la lecture"}</button>}
    {draft && <p className="w-full max-h-24 overflow-auto break-words" aria-live="polite">{draft}</p>}
    {draft && !mode && <>
      <button type="button" className={style} onClick={()=>{ajouter(draft);setDraft("");setNotice("");}}>Ajouter au message</button>
      <button type="button" className={style} onClick={()=>{setDraft("");setNotice("");}}>Effacer la dictée</button>
    </>}
    {notice && <span role="status">{notice}</span>}
  </div>;
}
