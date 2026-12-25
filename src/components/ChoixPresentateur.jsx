import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { fn } from "../lib/supabase";
import { lirePresentateur } from "../lib/onboardingV1";

function Tuile({ a, actif, onChoix, i }) {
  const video = useRef(null), [ko, setKo] = useState(false);
  const jouer = () => { video.current?.play().catch(() => {}); };
  const pause = () => { if (video.current && !actif) { video.current.pause(); video.current.currentTime = 0; } };
  useEffect(() => { if (actif) jouer(); else pause(); }, [actif]);
  return <button type="button" className="t-visage" style={{ "--i": i }} aria-pressed={actif} onClick={() => onChoix(a)} onMouseEnter={jouer} onMouseLeave={pause} onFocus={jouer} onBlur={pause}>
    {!ko && a.image ? <img src={a.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setKo(true)} /> : <span className="t-visage-nom">{a.nom.slice(0, 1)}</span>}
    {a.video && !ko && <video ref={video} src={a.video} muted loop playsInline preload="none" aria-hidden="true" />}
    <strong>{a.nom}</strong>
    {actif && <Check className="t-coche" size={18} />}
  </button>;
}

/** Choix du présentateur des trois vidéos de lancement, avant le paiement. Vrais avatars HeyGen, ou « Laisser Bingoo choisir ». */
export default function ChoixPresentateur({ workspaceId, choix, onChoix, onSuite }) {
  const [liste, setListe] = useState(null);
  useEffect(() => {
    let ici = true;
    if (!workspaceId) return;
    fn("v/presentateurs", { workspace_id: workspaceId }).then((r) => { if (ici) setListe((r?.avatars ?? []).map(lirePresentateur).filter(Boolean)); }, () => { if (ici) setListe([]); });
    return () => { ici = false; };
  }, [workspaceId]);
  return <>
    <button type="button" className="t-auto" aria-pressed={!choix} onClick={() => onChoix(null)}>
      <span className="t-icone t-teinte-0"><Sparkles size={22} /></span>
      <span><strong>Laisser Bingoo choisir</strong><small>Quelqu’un de crédible pour ta clientèle, avec une voix française.</small></span>
      {!choix && <Check className="t-coche" size={18} />}
    </button>
    {liste === null ? <div className="t-visages" aria-label="Chargement des présentateurs">{Array.from({ length: 8 }, (_, i) => <span key={i} className="t-visage t-visage-attente" />)}</div>
      : liste.length ? <div className="t-visages">{liste.map((a, i) => <Tuile key={a.id} a={a} i={i} actif={choix?.id === a.id} onChoix={onChoix} />)}</div>
        : <p className="t-message">Les présentateurs ne s’affichent pas pour le moment. Bingoo choisira pour toi, et tu pourras en changer dans Bingoo Studio.</p>}
    <div className="t-bas"><button className="v7-primary w-full" onClick={onSuite}>{choix ? `Continuer avec ${choix.nom}` : "Continuer"} <ArrowRight size={17} /></button></div>
  </>;
}
