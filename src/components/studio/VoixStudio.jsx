import { useState, useRef, useEffect } from "react";

export default function VoixStudio({ dernier, ajouter, rond = false }) {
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
  // Version ronde (barre de Mingoo sur le bureau, 13 déc.) : micro en icône, ondes animées pendant l'écoute
  if (rond) {
    if (!Recognition) return null;
    const pill="rounded-full border border-[#D9E1EC] bg-white px-3 py-1.5 text-[14px] font-medium text-[#0B1B33] transition hover:bg-[#F2F6FC] active:scale-95";
    return <div className="contents">
      <style>{"@keyframes onde{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.9);opacity:0}}"}</style>
      {mode!=="listen" && mode!=="ending" && <button type="button" onClick={()=>{setNotice("");setMode(mode==="consent"?"":"consent");}} title="Dicter" aria-label="Dicter ton message"
        className="grid h-10 w-10 place-items-center rounded-full border border-[#D9E1EC] text-[#3A4A60] transition hover:bg-[#F2F6FC] active:scale-95">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
      </button>}
      {(mode==="listen"||mode==="ending") && <button type="button" onClick={stop} aria-label="Arrêter le micro" className="relative grid h-10 w-10 place-items-center rounded-full bg-[#E5484D] text-white">
        <span className="absolute inset-0 rounded-full bg-[#E5484D] [animation:onde_1.4s_ease-out_infinite]" aria-hidden />
        <span className="absolute inset-0 rounded-full bg-[#E5484D] [animation:onde_1.4s_ease-out_.7s_infinite]" aria-hidden />
        <span className="relative h-3.5 w-3.5 rounded-[3px] bg-white" aria-hidden />
      </button>}
      {(mode==="listen"||mode==="ending") && <span className="text-[14px] font-medium text-[#E5484D]" aria-live="polite">J'écoute… parle naturellement</span>}
      {mode==="consent" && <div className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-[#F7F9FC] px-3 py-2 text-[13.5px] text-[#3A4A60]">
        <span className="min-w-0 flex-1">Ton navigateur transmet l'audio à son service de transcription. Tu relis le texte avant l'envoi.</span>
        <button type="button" className={pill} onClick={listen}>Démarrer</button><button type="button" className={pill} onClick={stop}>Annuler</button>
      </div>}
      {draft && !mode && <div className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-[#F7F9FC] px-3 py-2">
        <p className="min-w-0 flex-1 break-words text-[14.5px] text-[#0B1B33]" aria-live="polite">« {draft} »</p>
        <button type="button" className={pill} onClick={()=>{ajouter(draft);setDraft("");setNotice("");}}>Ajouter</button>
        <button type="button" className={pill} onClick={()=>{setDraft("");setNotice("");}}>Effacer</button>
      </div>}
      {notice && <span role="status" className="w-full text-[13.5px] text-[#B45309]">{notice}</span>}
    </div>;
  }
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
