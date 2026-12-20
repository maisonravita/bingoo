import { useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Video } from "lucide-react";
import { ETAPES_ORGANIQUE, EXEMPLE_ORGANIQUE, IDEES_ORGANIQUE, lecteurOrigine } from "../lib/organique.js";

// Contenu organique étape par étape : une idée par écran, avec la vidéo d'exemple dans un cadre de téléphone.
// La vidéo n'est pas hébergée par Bingoo : lecteur officiel de sa plateforme + lien vers l'original.
export default function OrganiqueEtapes() {
  const [i, setI] = useState(0);
  const e = ETAPES_ORGANIQUE[i], n = ETAPES_ORGANIQUE.length;
  const ex = EXEMPLE_ORGANIQUE, lecteur = lecteurOrigine(ex?.url);
  return <div className="rounded-xl border border-[#BFD6F6] bg-[#F5F9FF] p-4 sm:p-5">
    <p className="flex items-center gap-2 text-[17px] font-bold text-[#10243E]"><Video size={18} className="text-[#1765E8]"/> Contenu organique : 3 vidéos par jour</p>
    <p className="mt-1 text-[14px] text-[#26476F]">Gratuit, et chaque vidéo qui marche continue d'amener des visiteurs. Suis les étapes dans l'ordre.</p>
    <div className="mt-4 grid items-start gap-5 md:grid-cols-[1fr_220px]">
      <div>
        <div className="flex gap-1" role="tablist" aria-label="Étapes du contenu organique">{ETAPES_ORGANIQUE.map((x, k) => <button key={x.titre} role="tab" aria-selected={k === i} aria-label={`Étape ${k + 1} : ${x.titre}`} onClick={() => setI(k)} className={`h-1.5 flex-1 rounded-full ${k <= i ? "bg-[#1765E8]" : "bg-[#D5E3F2]"}`}/>)}</div>
        <p className="mt-4 text-[13px] font-semibold uppercase tracking-wide text-[#52647B]">Étape {i + 1} sur {n}</p>
        <h3 className="mt-1 text-[22px] font-bold tracking-tight text-[#10243E]">{e.titre}</h3>
        <p className="mt-3 text-[16px] leading-relaxed text-[#10243E]">{e.texte}</p>
        <p className="mt-3 rounded-lg border-l-4 border-[#1765E8] bg-white px-3 py-2 text-[15px] text-[#26476F]"><span className="font-semibold text-[#164781]">Exemple :</span><br/>{e.exemple}</p>
        {ex && e.t && <p className="mt-2 text-[13px] text-[#52647B]">Dans la vidéo d'exemple : à {e.t}.</p>}
        <div className="mt-5 flex items-center gap-2">
          <button onClick={() => setI((k) => Math.max(0, k - 1))} disabled={i === 0} className="inline-flex items-center gap-1 rounded-xl border border-[#D5E3F2] bg-white px-3 py-2 text-[14px] font-semibold text-[#164781] disabled:opacity-40"><ChevronLeft size={16}/> Précédent</button>
          {i < n - 1 ? <button onClick={() => setI((k) => k + 1)} className="inline-flex items-center gap-1 rounded-xl bg-[#1765E8] px-4 py-2 text-[14px] font-semibold text-white">Suivant <ChevronRight size={16}/></button>
            : <span className="text-[14px] font-semibold text-[#167A3E]">C'est parti : coche « Publier 3 vidéos par jour » dans ta liste.</span>}
        </div>
      </div>
      <figure className="mx-auto w-[200px]">
        <div className="relative aspect-[9/19] w-full overflow-hidden rounded-[28px] border-[6px] border-[#0B1B33] bg-[#0B1B33] shadow-lg">
          <span className="absolute left-1/2 top-1.5 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-[#0B1B33]"/>
          {lecteur?.src ? <iframe src={lecteur.src} title={`Exemple de vidéo virale sur ${lecteur.plateforme}`} className="h-full w-full bg-white" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy"/>
            : <div className="grid h-full place-items-center p-4 text-center text-[12px] leading-relaxed text-white/70">L'exemple de vidéo virale arrive bientôt ici.</div>}
        </div>
        <figcaption className="mt-2 text-center text-[12px] text-[#52647B]">Exemple de vidéo qui marche{ex?.vues ? ` · ${ex.vues}` : ""}
          {ex?.url && <a href={ex.url} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center justify-center gap-1 font-semibold text-[#1765E8] underline">Voir l'original sur {lecteur.plateforme}{ex.auteur ? ` · ${ex.auteur}` : ""} <ExternalLink size={12}/></a>}
        </figcaption>
      </figure>
    </div>
    <details className="mt-4 rounded-lg bg-white p-3"><summary className="cursor-pointer text-[14px] font-semibold text-[#164781]">6 idées de vidéos</summary>
      <ul className="mt-2 space-y-1.5 text-[14px] text-[#10243E]">{IDEES_ORGANIQUE.map((x) => <li key={x}>• {x}</li>)}</ul></details>
  </div>;
}
