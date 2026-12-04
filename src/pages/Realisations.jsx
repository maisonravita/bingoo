// Accueil public de Bingoo! : page Réalisations (nouvelle allure : ciel, mono, citron)
import { Fragment, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import mascotte from "../assets/mascotte-blanche.png";
import { cx } from "../lib/utils";
import { MEILLEURS_MODELES, NOMS_STYLES, VIDEOS_RANGS, VITRINE, vitrineTriee } from "./Landing";
import { useWs } from "../lib/ws";
import { MODELES_SITE } from "../../supabase/functions/_shared/site-modeles-liste.ts";

// « Afficher plus » de l'accueil : toutes les réalisations de Bingoo!, dans la même allure que l'accueil (ciel, mono, citron).
// Un clic ramène sur l'accueil avec l'idée du modèle dans le champ ET le modèle retenu : la construction reprend son design.
const JK = { fontFamily: "'Plus Jakarta Sans', Geist, system-ui, sans-serif" };
const CIEL = "https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg";
const NUAGES = "https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/d180de3f-3a4f-42c4-8aaf-733e5a253045.jpg";
const OUVERTS = 12; // en clair pour tout le monde ; les suivants se débloquent avec un abonnement
const paye = (ws) => ws?.plan === "fondateur" || (["explorer", "explorer_pro", "lancer_pro", "business", "solo", "pro"].includes(ws?.plan) && ["active", "trialing", "past_due"].includes(ws?.plan_status));
const Cadenas = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>;
const Arrow = ({ className = "h-4 w-4" }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

export const choisirModele = (nav, [id, nom, , texte, genre]) => {
  try { sessionStorage.setItem("bingoo-modele-choisi", JSON.stringify({ id, nom, texte, genre: genre ?? "site" })); } catch { /* stockage indisponible */ }
  nav("/accueil");
};


// Les modèles vidéo (motion design) : la vidéo joue au survol ; un clic ramène sur l'accueil avec ce style retenu
const STYLES_PAGE_VIDEO = ["vitrine3d", "showreel", "lancement", "typo"];
function CarteVideo({ v: [f, nom, quoi, look], nav }) {
  const ref = useRef(null);
  const partir = () => {
    if (STYLES_PAGE_VIDEO.includes(look)) { nav("/explorer/motion"); return; } // ces styles partent du site du membre, depuis la page Vidéo
    try { localStorage.setItem("bingoo-style-video", JSON.stringify({ look, nom, at: Date.now() })); sessionStorage.setItem("bingoo-modele-choisi", JSON.stringify({ nom, look })); } catch { /* stockage indisponible */ }
    nav("/accueil");
  };
  return (
    <button onClick={partir} onMouseEnter={() => ref.current?.play().catch(() => {})} onMouseLeave={() => ref.current?.pause()} className="group overflow-hidden rounded-[20px] bg-white/75 p-2 text-left backdrop-blur-sm transition hover:-translate-y-1 hover:bg-white">
      <div className="relative aspect-[9/16] overflow-hidden rounded-[14px] bg-[#0B1B33]">
        <video ref={ref} poster={`/videos/${f}.jpg?v=5`} muted loop playsInline preload="none" className="h-full w-full object-cover" aria-label={`Vidéo ${nom}, faite avec Bingoo!`}><source src={`/videos/${f}.mp4?v=5`} type="video/mp4" /><source src={`/videos/${f}.webm?v=5`} type="video/webm" /></video>
        <span className="ciel-mono absolute left-2.5 top-2.5 rounded-full bg-[#D9F96B] px-2.5 py-1 text-[10px] uppercase tracking-[.12em] text-[#0B1B33]">▶ Vidéo</span>
      </div>
      <span className="block px-1.5 pt-2.5 pb-1"><span className="block truncate text-[15px] font-semibold text-ink">{nom}</span><span className="block truncate text-[12.5px] text-ink-soft">{quoi}</span><span className="mt-1 block text-[11.5px] font-semibold text-[#1765E8]">Style {NOMS_STYLES[look] ?? look} →</span></span>
    </button>
  );
}

export default function Realisations() {
  const nav = useNavigate();
    useEffect(() => { document.title = "Réalisations · Bingoo!"; window.scrollTo(0, 0); }, []);
  // 4 déc. 2026 (Jean : « nos modèles ne sont plus là ») : la page ne montrait que la vitrine (93 sites) ; elle montre
  // maintenant toute la bibliothèque, les modèles sans fiche de vitrine à la suite
  const ajoutes = MODELES_SITE.filter((m) => !VITRINE.some((v) => v[0] === m.id) && !["trajet"].includes(m.id))
    .map((m) => [m.id, m.nom, m.genre === "blog" ? `Blog · ${m.pour}` : `Site · ${m.pour}`, `Le site de mon activité : ${m.pour.toLowerCase()}`, m.genre === "blog" ? "blog" : "site"]);
  // (Jean, 19 h 39 : « mets ça un peu plus haut ») : juste après ses favoris, avant le reste de la vitrine et les logiciels
  const triee = vitrineTriee(VITRINE), nbFavoris = MEILLEURS_MODELES.filter((id) => VITRINE.some((v) => v[0] === id)).length;
  const liste = [...triee.slice(0, nbFavoris), ...ajoutes, ...triee.slice(nbFavoris)];
  // 4 déc. 2026 (Jean) : tous les modèles en clair pour tout le monde
  const ws = useWs()?.ws, ouvert = true; void paye; void ws;
  const debloquer = () => nav("/abonnement?formule=explorer_pro&periode=mois");
  return (
    <div className="min-h-screen text-ink" style={{ ...JK, background: `linear-gradient(rgba(246,250,255,.42), rgba(246,250,255,.42)), url(${NUAGES}) center / cover no-repeat fixed, #EEF5FC` }}>
      <style>{`/* Police mono retirée (29 nov. 2026, Jean la trouvait laide) : les étiquettes et boutons reprennent la police du site */.ciel-mono{font-family:"Plus Jakarta Sans",Geist,system-ui,sans-serif;font-weight:600;text-transform:none!important;letter-spacing:0!important;font-size:max(13.5px,1em)!important}.ciel-mono *{text-transform:none!important;letter-spacing:0!important}`}</style>
      <header className="absolute inset-x-0 top-0 z-30 px-3 sm:px-6 pt-3">
        <div className="mx-auto flex h-[58px] max-w-[1240px] items-center justify-between gap-3 pl-5 pr-2 text-white">
          <button onClick={() => nav("/accueil")} aria-label="Bingoo!, accueil" className="shrink-0"><img src={mascotte} alt="Bingoo!" className="h-8 w-auto select-none" draggable={false} /></button>
          <div className="ciel-mono flex items-center gap-2 text-[11.5px] uppercase tracking-[.12em]">
            <button onClick={() => nav("/accueil")} className="rounded-full px-3 sm:px-4 py-2.5 uppercase tracking-[.12em] text-white/90 hover:bg-white/15 hover:text-white transition">← Accueil</button>
            <button onClick={() => nav("/accueil")} className="rounded-full bg-[#D9F96B] px-4 sm:px-5 py-2.5 uppercase tracking-[.12em] text-[#0B1B33] hover:bg-[#E6FB92] transition">Commencer</button>
          </div>
        </div>
      </header>

      <section className="px-2 pt-2 sm:px-3 sm:pt-3">
        <div className="rounded-[22px] px-5 sm:px-10 pt-[120px] sm:pt-[140px] pb-16 text-center text-white [text-shadow:0_2px_18px_rgba(0,40,110,.45)]" style={{ background: `linear-gradient(180deg, rgba(10,50,120,.18) 0%, rgba(10,50,120,.28) 70%, rgba(246,250,255,.4) 100%), url(${CIEL}) center 40% / cover, #1E7FD6` }}>
          <p className="ciel-mono text-[11px] uppercase tracking-[.16em] text-white/90">• Réalisations</p>
          <h1 className="mx-auto mt-5 max-w-[900px] text-[38px] sm:text-[60px] font-medium leading-[1.04] tracking-[-.045em]">
            <span className="block">Tout ce que Bingoo!</span><span className="block text-[#D6ECFF]">a déjà construit.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[600px] text-[16px] sm:text-[18px] leading-[1.5] text-white/90">Choisis celui qui te plaît : Bingoo! reprend son design et l'adapte à ton activité, avec tes textes et tes couleurs.</p>
        </div>
      </section>

      <main className="mx-auto max-w-[1240px] px-5 sm:px-8 pt-10 pb-24">
        {/* 4 déc. 2026 (Jean : « rajoute-les aux modèles ») : toutes les vidéos en motion design, avant les sites */}
        <h2 className="text-[26px] sm:text-[32px] font-medium tracking-[-.035em] text-ink">Vidéos en motion design <span className="text-ink-soft">({VIDEOS_RANGS[0].length})</span></h2>
        <p className="mt-1.5 text-[15px] text-ink-soft">Choisis un style : Bingoo! refait la même vidéo pour ton activité.</p>
        <div className="mt-5 mb-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{VIDEOS_RANGS[0].map((v) => <CarteVideo key={v[0]} v={v} nav={nav} />)}</div>
        <h2 className="mb-5 text-[26px] sm:text-[32px] font-medium tracking-[-.035em] text-ink">Sites, blogs et logiciels</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {liste.map((v, i) => { const [slug, nom, label] = v, cache = !ouvert && i >= OUVERTS; return (<Fragment key={slug}>
            {!ouvert && i === OUVERTS && (
              <div className="sm:col-span-2 lg:col-span-3 flex flex-col items-center gap-4 rounded-[22px] bg-[#0B1B33] px-6 py-8 text-center text-white sm:flex-row sm:text-left">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#D9F96B] text-[#0B1B33]"><Cadenas /></span>
                <span className="min-w-0"><span className="block text-[22px] font-medium tracking-[-.03em]">Débloque tous les modèles</span><span className="mt-1 block text-[15px] text-white/75">Avec Essentiel à 9,99 € par mois, sans engagement : tous les designs, et ton site ou SaaS en ligne.</span></span>
                <button onClick={debloquer} className="ciel-mono shrink-0 rounded-full bg-[#D9F96B] px-5 py-3 text-[11.5px] uppercase tracking-[.12em] text-[#0B1B33] hover:bg-[#E6FB92] sm:ml-auto">Voir tous les modèles →</button>
              </div>
            )}
            <button onClick={() => (cache ? debloquer() : choisirModele(nav, v))} className="group overflow-hidden rounded-[20px] bg-white/75 p-2.5 text-left backdrop-blur-sm transition hover:-translate-y-1 hover:bg-white">
              <div className="relative aspect-[8/5] overflow-hidden rounded-[14px] bg-white shadow-[0_18px_40px_-28px_rgba(11,27,51,.45)]">
                <img src={`/vitrine/${slug}.jpg`} alt={cache ? "" : `${nom}, ${label.toLowerCase()} construit avec Bingoo!`} loading="lazy" className={cx("h-full w-full object-cover object-top transition duration-700", cache ? "scale-110 blur-[10px]" : "group-hover:scale-[1.04]")} />
                {cache && <span className="absolute inset-0 grid place-items-center bg-white/20"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0B1B33] text-[#D9F96B] shadow-lg"><Cadenas /></span></span>}
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pt-3 pb-1.5">
                <span className="min-w-0"><span className={cx("block text-[16px] font-semibold text-ink", cache && "blur-[5px] select-none")}>{nom}</span><span className="block truncate text-[13px] text-ink-soft">{label}</span></span>
                <span className="ciel-mono inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0B1B33] px-3.5 py-2 text-[10.5px] uppercase tracking-[.12em] text-white transition group-hover:bg-[#1765E8]">{cache ? "Débloquer" : "Partir de celui-ci"} <Arrow className="h-3 w-3 text-[#D9F96B]" /></span>
              </div>
            </button></Fragment>); })}
        </div>
      </main>
    </div>
  );
}
