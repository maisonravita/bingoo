import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { fn } from "../lib/supabase";

// Mon bureau (V1) : le centre du parcours. Bingoo Intelligence lit l'état réel du projet
// (analyse, conception, construction, SaaS, encaissement, plan, vidéos), le place dans l'une des 5 étapes
// et n'affiche qu'UNE action prioritaire. Le membre n'a rien à comprendre de la technique.
export default function BureauV1({ workspaceId, onAller, apercu }) {
  const [etat, setEtat] = useState(null), [erreur, setErreur] = useState("");
  const charger = useCallback(async () => {
    if (!workspaceId) return;
    try { setEtat(await fn("v/bureau-v1", { workspace_id: workspaceId })); setErreur(""); }
    catch (e) { setErreur(e?.message || "Ton bureau n'a pas pu se mettre à jour."); }
  }, [workspaceId]);
  useEffect(() => { charger(); }, [charger]);
  // Une étape en cours (analyse, construction) : le bureau se met à jour seul
  useEffect(() => { if (!etat) return; const t = setInterval(() => { if (!document.hidden) charger(); }, etat.action?.enCours ? 15000 : 45000); return () => clearInterval(t); }, [!etat, etat?.action?.enCours, charger]);

  if (!etat) return <div className="v1-bureau-project">{erreur ? <p>{erreur}</p> : <p className="v1-bureau-attente"><Loader2 size={18} className="animate-spin"/> Bingoo regarde où en est ton projet…</p>}</div>;
  const a = etat.action;
  return <>
    <div className="v1-bureau-project">
      <small>{apercu ? "Mon projet · aperçu" : "Mon projet"}</small>
      <h2>{etat.projet || "Mon futur business"}</h2>
      <ol className="v1-etapes" aria-label="Où en est ton projet">
        {etat.etapes.map((e, i) => <li key={e.id} className={e.fait ? "fait" : e.actuelle ? "actuelle" : ""} aria-current={e.actuelle ? "step" : undefined}>
          <span className="v1-etape-pastille">{e.fait ? <Check size={13}/> : i + 1}</span><span>{e.label}</span>
        </li>)}
      </ol>
      <div className="v1-action">
        <p className="v1-action-label">{a.enCours ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14}/>} Ta prochaine étape</p>
        <h3>{a.titre}</h3>
        <p>{a.texte}</p>
        <button className="v7-primary" onClick={() => onAller(a.cible)}>{a.bouton} <ArrowRight size={17}/></button>
      </div>
    </div>
    {etat.contexte?.length > 0 && <div className="v1-intelligence">
      <p><Sparkles size={15}/> Ce que Bingoo sait de ton projet</p>
      <ul>{etat.contexte.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>}
  </>;
}
