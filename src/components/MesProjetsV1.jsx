import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, FolderOpen, Link2, Loader2, Trash2 } from "lucide-react";
import { fn } from "../lib/supabase";
import { useWs } from "../lib/ws";

// Mes projets (Bingoo Pro / Build) : chaque projet garde son parcours, sa conception et son SaaS.
// On passe de l'un à l'autre ; un projet sans SaaS en ligne peut être supprimé pour libérer une place de l'offre.
export default function MesProjetsV1({ onOuvrir, onNouveau }) {
  const { ws, reload } = useWs();
  const [etat, setEtat] = useState(null), [erreur, setErreur] = useState(""), [charge, setCharge] = useState(""), [confirmer, setConfirmer] = useState(null);
  const lire = useCallback(async () => {
    try { setEtat(await fn("v/projets-v1", { workspace_id: ws.id })); setErreur(""); }
    catch (e) { setErreur(e?.message || "Tes projets sont indisponibles pour le moment."); }
  }, [ws?.id]);
  useEffect(() => { if (ws?.id) lire(); }, [ws?.id, lire]);
  const agir = async (action, id) => {
    setCharge(action + id); setErreur("");
    try { await fn("v/projets-v1", { workspace_id: ws.id, action, id }); setConfirmer(null); if (action === "activer") { await reload(); onOuvrir?.(); } await lire(); }
    catch (e) { setErreur(e?.message || "Ça n'a pas marché, réessaie."); }
    finally { setCharge(""); }
  };
  if (!etat && !erreur) return <p className="flex items-center gap-2 text-sm text-[#7A8AA0]"><Loader2 size={16} className="animate-spin"/> Chargement de tes projets…</p>;
  const projets = etat?.projets ?? [], limite = etat?.limite ?? 0, plein = limite > 0 && projets.length >= limite;
  return <section aria-label="Mes projets" className="rounded-2xl border border-[#E3E8F0] bg-white p-5 text-[#10243E]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[20px] font-bold"><FolderOpen size={20} className="text-[#1765E8]"/> Mes projets</h2>
      {limite > 0 && <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${plein ? "bg-[#FFF6E5] text-[#8A5A00]" : "bg-[#EEF2F7] text-[#52647B]"}`}>{projets.length} / {limite} projet{limite > 1 ? "s" : ""}</span>}
    </div>
    {erreur && <p role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{erreur}</p>}
    {!projets.length && !erreur && <p className="mt-3 text-sm text-[#52647B]">Pas encore de projet. Choisis un SaaS dans Explorer et clique sur « Créer le mien ».</p>}
    <ul className="mt-3 space-y-2">{projets.map((p) => <li key={p.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${p.actif ? "border-[#1765E8] bg-[#F4F8FF]" : "border-[#E3E8F0]"}`}>
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-bold">{p.nom}{p.actif && <span className="inline-flex items-center gap-1 rounded-full bg-[#1765E8] px-2 py-0.5 text-[11px] font-semibold text-white"><Check size={12}/> En cours</span>}</p>
        <p className="text-[13px] text-[#52647B]">{p.inspiration ? `Inspiré de ${p.inspiration}` : p.domaine}{p.saas ? ` · SaaS ${p.saas.statut === "pret" ? (p.saas.a_valider ? "construit, à valider" : "en ligne") : "en construction"}` : " · pas encore de SaaS"}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {p.saas?.statut === "pret" && <a href={`https://www.bingoo.fr/#/app/${p.saas.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5E3F2] px-3 py-2 text-[13px] font-semibold text-[#164781]"><Link2 size={14}/> Voir le SaaS</a>}
        {!p.actif && p.reprenable && <button disabled={!!charge} onClick={() => agir("activer", p.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1765E8] px-3 py-2 text-[13px] font-semibold text-white disabled:opacity-60">{charge === "activer" + p.id ? <Loader2 size={14} className="animate-spin"/> : <ArrowRight size={14}/>} Ouvrir</button>}
        {!p.actif && !p.saas && (confirmer === p.id
          ? <><button disabled={!!charge} onClick={() => agir("supprimer", p.id)} className="rounded-lg bg-[#B42318] px-3 py-2 text-[13px] font-semibold text-white disabled:opacity-60">Confirmer la suppression</button><button onClick={() => setConfirmer(null)} className="rounded-lg border border-[#D5E3F2] px-3 py-2 text-[13px] font-semibold text-[#52647B]">Annuler</button></>
          : <button onClick={() => setConfirmer(p.id)} aria-label={`Supprimer ${p.nom}`} className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1D4D0] px-3 py-2 text-[13px] font-semibold text-[#B42318]"><Trash2 size={14}/> Supprimer</button>)}
      </div>
    </li>)}</ul>
    {plein ? <p className="mt-3 text-[13px] text-[#8A5A00]">{limite === 1 ? "Tu as 1 projet à la fois : en choisir un autre dans Explorer remplace celui-ci, tant que son SaaS n'est pas construit." : `Tes ${limite} places sont utilisées : supprime un projet sans SaaS pour en lancer un nouveau.`}</p>
      : <button onClick={onNouveau} className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold text-[#1765E8]">Nouveau projet depuis Explorer <ArrowRight size={15}/></button>}
  </section>;
}
