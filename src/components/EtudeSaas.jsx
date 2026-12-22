import { useState } from "react";
import { ArrowRight, Check, Copy, Loader2, Search, Sparkles } from "lucide-react";
import { fn } from "../lib/supabase";
import { noterNiveau } from "./Niveau.jsx";

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1256c7] disabled:opacity-50";
const outline = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#D7E2EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#163252] hover:bg-[#EEF5FF] disabled:opacity-50";

/** Lecture d'un SaaS par Bingoo : faisabilité, problème résolu, façons de se différencier. */
export async function etudier(workspaceId, adresse) {
  const r = await fn("v/etude-url-v1", { workspace_id: workspaceId, adresse });
  noterNiveau(r.domaine, r);
  return r;
}

/** Le brief d'un projet avancé, à donner à une IA et un outil de code hors de Bingoo. */
function briefAvance(e) {
  return [`Aide-moi à créer ma propre version, originale, d'un logiciel comme ${e.nom} (${e.domaine}).`, `Ce qu'il fait : ${e.fait}`, e.pour_qui && `Pour qui : ${e.pour_qui}`, e.probleme && `Problème à résoudre : ${e.probleme}`,
    e.raison && `Point difficile : ${e.raison}`, e.differenciation?.length && `Pistes pour me différencier :\n${e.differenciation.map((x) => "- " + x).join("\n")}`,
    "N'utilise ni son nom, ni son logo, ni ses textes, ni son design. Commence par me dire ce qui est réaliste pour un débutant, puis propose une première version en 5 fonctions maximum."].filter(Boolean).join("\n");
}

/** Deux façons de construire, seulement quand Bingoo sait livrer. */
export function ChoixConstruction({ e, onCreer, busy }) {
  const [copie, setCopie] = useState(false);
  if (e.niveau === "non_constructible") return <div className="mt-4"><button className={outline + " w-full"} onClick={async () => { try { await navigator.clipboard.writeText(briefAvance(e)); setCopie(true); } catch { setCopie(false); } }}>{copie ? <><Check size={16}/> Brief copié : colle-le dans ton IA</> : <><Copy size={16}/> Copier le brief pour mon IA</>}</button>
    <p className="mt-2 text-xs text-[#52647B]">Ce projet se construit hors de Bingoo : il ne sera ni hébergé ni publié ici.</p></div>;
  if (!["constructible", "adaptable"].includes(e.niveau)) return null;
  return <div className="mt-4 grid gap-2 sm:grid-cols-2">
    <button className={primary} disabled={busy} onClick={() => onCreer(e, "bingoo")}>Bingoo le construit <ArrowRight size={16}/></button>
    <button className={outline} disabled={busy} onClick={() => onCreer(e, "ia")}><Sparkles size={16}/> Je le construis avec mon IA</button>
  </div>;
}

export function Etude({ e }) {
  const L = ({ t, children }) => children ? <div className="border-b border-[#EEF2F7] py-2.5"><p className="text-sm font-semibold text-[#52647B]">{t}</p><div className="mt-0.5 text-sm text-[#10243E]">{children}</div></div> : null;
  const puces = (l) => l?.length ? <ul className="list-disc space-y-1 pl-5">{l.map((x) => <li key={x}>{x}</li>)}</ul> : null;
  return <div>
    {e.niveau !== "constructible" && e.raison && <p className="mt-2 text-sm text-[#52647B]">Hors de portée de Bingoo : {e.raison}</p>}
    <div className="mt-3"><L t="Ce qu’il fait">{e.fait}</L><L t="Qui paie">{e.pour_qui}</L><L t="Le problème résolu">{e.probleme}</L><L t="Comment il gagne de l’argent">{e.modele}</L><L t="Comment faire une version à toi">{puces(e.differenciation)}</L><L t="À surveiller">{puces(e.risques)}</L></div>
    <p className="mt-3 text-xs text-[#52647B]">Lecture automatique de sa page publique : vérifie les points importants avant de te lancer.</p>
  </div>;
}

/** « Un SaaS vu ailleurs ? » : l'adresse suffit. */
export function AdresseSaas({ workspaceId, onEtude }) {
  const [v, setV] = useState(""), [charge, setCharge] = useState(false), [erreur, setErreur] = useState("");
  return <form className="rounded-2xl border border-[#BFD6F6] bg-[#F5F9FF] p-4" onSubmit={async (ev) => { ev.preventDefault(); if (charge || !v.trim()) return; setCharge(true); setErreur(""); try { onEtude(await etudier(workspaceId, v.trim())); setV(""); } catch (x) { setErreur(x?.message || "Analyse indisponible pour le moment."); } finally { setCharge(false); } }}>
    <label htmlFor="adresse-saas" className="block text-sm font-bold text-[#10243E]">Un SaaS vu ailleurs ? Colle son adresse</label>
    <p className="mt-0.5 text-xs text-[#52647B]">Bingoo te dit s’il peut construire ta version, et comment te différencier.</p>
    <div className="mt-3 flex flex-wrap gap-2"><input id="adresse-saas" value={v} onChange={(x) => setV(x.target.value)} maxLength={300} inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="exemple.com" className="min-h-11 min-w-0 flex-1 basis-52 rounded-xl border border-[#D7E2EE] bg-white px-3 text-[15px] outline-none focus:border-[#1765E8]"/>
      <button className={primary} disabled={charge || !v.trim()}>{charge ? <><Loader2 size={16} className="animate-spin"/> Lecture du site…</> : <><Search size={16}/> Analyser</>}</button></div>
    {erreur && <p role="alert" className="mt-2 text-sm text-[#9B1C1C]">{erreur}</p>}
  </form>;
}
