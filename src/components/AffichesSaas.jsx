import { useEffect, useRef, useState } from "react";

// Aperçus des pages publiques du catalogue (sources dans scripts/captures/explorer-lignes.json).
// Les chiffres, eux, proviennent exclusivement de la vitrine publique actuelle.
const affiches = [
  ["postiz.com", "Postiz", "Planifier ses publications sur plusieurs réseaux sociaux."],
  ["llmgateway.io", "LLM Gateway", "Accéder à plusieurs modèles d’IA avec une seule API."],
  ["scalereach.ai", "Scalereach", "Transformer une vidéo longue en extraits sous-titrés."],
  ["deeplead.io", "Deeplead", "Repérer les prospects et personnaliser les relances."],
  ["adspirer.com", "Adspirer", "Piloter ses campagnes publicitaires depuis un assistant IA."],
  ["plugkit.co", "PlugKit", "Automatiser la création et la publication de contenus."],
];

export default function AffichesSaas({ revenus, lancer, occupe, explorer }) {
  const piste = useRef(null);
  const [pause, setPause] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [survol, setSurvol] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 });
    obs.observe(piste.current);
    return () => obs.disconnect();
  }, []);
  function avancer(sens) {
    const el = piste.current;
    const pas = el.children[1].offsetLeft - el.children[0].offsetLeft;
    const fin = el.scrollWidth - el.clientWidth;
    const cible = (Math.round(el.scrollLeft / pas) + sens) * pas;
    const retour = sens > 0 ? el.scrollLeft >= fin - 2 : el.scrollLeft <= 2;
    el.scrollTo({ left: retour ? (sens > 0 ? 0 : fin) : cible,
      behavior: retour || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  useEffect(() => {
    if (pause || survol || !visible) return;
    const id = setInterval(() => { if (!document.hidden) avancer(1); }, 5500);
    return () => clearInterval(id);
  }, [pause, survol, visible]);

  const rond = "grid h-11 w-11 place-items-center rounded-full bg-white text-xl shadow-sm hover:bg-blue-50";
  return <section id="parcours-v7" aria-labelledby="titre-affiches" aria-roledescription="carrousel"
    className="mx-auto max-w-[1180px] scroll-mt-5 px-1 pb-8 pt-10 sm:px-5 sm:pt-14">
    <h2 id="titre-affiches" className="text-center text-[28px] font-semibold leading-tight tracking-tight sm:text-[38px]">Quel SaaS t’inspire ?</h2>
    <div ref={piste} onMouseEnter={() => setSurvol(true)} onMouseLeave={() => setSurvol(false)}
      onFocus={() => setPause(true)} onPointerDown={() => setPause(true)}
      className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto pb-5 pt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {affiches.map(([domaine, nom, description]) => <article key={domaine}
        className="flex w-[88%] shrink-0 snap-start flex-col overflow-hidden rounded-[23px] bg-white shadow-[0_8px_16px_-10px_rgba(11,27,51,.35)] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]">
        <img src={`/accueil/affiches/${domaine}.jpg`} alt={`Page d’accueil de ${nom}`} width="720" height="405" className="aspect-video w-full border-b border-slate-100 object-cover" />
        <div className="flex flex-1 flex-col p-5">
          <h3 className="text-xl font-semibold tracking-tight">{nom}</h3>
          <p className="mb-4 mt-1 text-[15px] leading-relaxed text-[#43546C]">{description}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
            <button type="button" disabled={occupe} onClick={() => lancer(domaine)} aria-label={`Lancer ma version de ${nom}`}
              className="min-h-11 rounded-full bg-[#0B1B33] px-4 text-sm font-semibold text-white hover:bg-[#243D5E]">Lancer ma version <span aria-hidden>→</span></button>
            {revenus.get(domaine) && <p className="text-xs font-semibold text-[#166534]">{revenus.get(domaine)}<span className="block font-normal">Revenu vérifié</span></p>}
          </div>
        </div>
      </article>)}
    </div>
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" className={rond} aria-label="SaaS précédent" onClick={() => { setPause(true); avancer(-1); }}>←</button>
      <button type="button" className={rond} aria-label={pause ? "Démarrer le défilement" : "Suspendre le défilement"} onClick={() => setPause(!pause)}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d={pause ? "M4 2L14 8 4 14Z" : "M3 2h3v12H3zM10 2h3v12h-3z"}/></svg>
      </button>
      <button type="button" className={rond} aria-label="SaaS suivant" onClick={() => { setPause(true); avancer(1); }}>→</button>
      <button type="button" disabled={occupe} onClick={explorer} className="ml-3 text-sm font-semibold text-[#0B579B] hover:underline">Tout explorer</button>
    </div>
  </section>;
}
