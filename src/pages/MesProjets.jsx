import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { choisirProjet, lireProjetChoisi } from "../lib/projetChoisi";
import { lienApp } from "../components/AppCadre";

// « Mes projets » : une galerie sombre (catégories à gauche, grandes vignettes du vrai site à droite).
// Chaque vignette est le site en ligne lui-même, réduit (cadre non cliquable) : jamais une image inventée.
// Un clic ouvre le projet dans l'atelier ; c'est ce projet que l'atelier et le tableau de bord suivent ensuite.
const GENRE = { site: "Site web", saas: "SaaS", app: "App web", blog: "Blog", outil: "App web", jeu: "Jeu" };
const FAMILLE = (t) => (t === "saas" ? "saas" : t === "blog" ? "blog" : t === "app" || t === "outil" || t === "jeu" ? "app" : "site");
const EN_LIGNE = (s) => s === "pret" || s === "ouvert";
const ETAT = (s) => (EN_LIGNE(s) ? "En ligne" : s === "erreur" ? "À relancer" : "En construction");
const date = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

// Icônes au trait (grille 24), dans le style de la barre de gauche
const ICONES = {
  tous: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z",
  site: "M3 5h18v14H3zM3 9h18M6 7h.01M8.5 7h.01",
  saas: "M4 4h16v12H4zM8 20h8M12 16v4M8 12V9M12 12V7M16 12v-2",
  app: "M7 3h10v18H7zM11 18h2",
  blog: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  video: "M3 6h13v12H3zM16 10l5-3v10l-5-3",
  plus: "M12 5v14M5 12h14",
};
const Icone = ({ d }) => <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

// Le vrai site, rendu à 1440 px puis réduit à la largeur de la vignette (chargé seulement quand il approche de l'écran)
function Vignette({ p }) {
  const boite = useRef(null), [k, setK] = useState(0.25), [vu, setVu] = useState(false), [pret, setPret] = useState(false);
  useEffect(() => {
    const el = boite.current; if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / 1440)); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVu(true); io.disconnect(); } }, { rootMargin: "300px" }); io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  const nom = p.nom || p.metier || "Mon projet";
  return (
    <div ref={boite} className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#26262B]">
      {EN_LIGNE(p.statut) && p.slug && vu && (
        <iframe title={`Aperçu de ${nom}`} src={`${window.location.origin}/#/app/${p.slug}`} loading="lazy" tabIndex={-1} aria-hidden onLoad={() => setTimeout(() => setPret(true), 1200)}
          className={`pointer-events-none absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-500 ${pret ? "opacity-100" : "opacity-0"}`}
          style={{ width: 1440, height: 1080, transform: `scale(${k})` }} />
      )}
      {(!EN_LIGNE(p.statut) || !pret) && (
        <div className="absolute inset-0 grid place-items-center" style={{ background: `radial-gradient(120% 90% at 30% 20%, ${p.couleur || "#1765E8"}55, transparent 60%), #1E1E22` }}>
          <span className="grid h-14 w-14 place-items-center rounded-2xl text-[24px] font-bold text-white" style={{ background: p.couleur || "#1765E8" }}>{String(nom)[0].toUpperCase()}</span>
        </div>
      )}
    </div>
  );
}

export default function MesProjets() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [projets, setProjets] = useState(null), [videos, setVideos] = useState([]);
  const [cat, setCat] = useState("tous"), [etat, setEtat] = useState("tous");
  useEffect(() => { supabase.from("videos_membre").select("id, titre, format, url, created_at").eq("workspace_id", ws.id).order("created_at", { ascending: false }).limit(12).then(({ data }) => setVideos(data ?? []), () => {}); }, [ws.id]);
  useEffect(() => {
    supabase.from("saas_apps").select("id, slug, statut, at, maj, spec->nom, spec->type, spec->couleur, spec->site->metier").eq("workspace_id", ws.id)
      .not("statut", "in", "(remplace,retire)").order("at", { ascending: false }).limit(60)
      .then(({ data }) => setProjets(data ?? []), () => setProjets([]));
  }, [ws.id]);
  const choisi = lireProjetChoisi(ws.id);
  const actif = choisi ?? projets?.[0]?.id;
  const ouvrir = (p, vers) => { choisirProjet(ws.id, p.id); nav(vers); };

  const liste = projets ?? [];
  const compte = (f) => liste.filter((p) => FAMILLE(p.type) === f).length;
  const CATS = [["tous", "Tous", liste.length + videos.length], ["site", "Sites web", compte("site")], ["saas", "SaaS", compte("saas")], ["app", "Apps web", compte("app")], ["blog", "Blogs", compte("blog")], ["video", "Vidéos", videos.length]];
  const visibles = cat === "video" ? [] : liste.filter((p) => (cat === "tous" || FAMILLE(p.type) === cat) && (etat === "tous" || (etat === "ligne") === EN_LIGNE(p.statut)));
  const vids = cat === "tous" || cat === "video" ? videos : [];
  const TITRES = { tous: "Tous tes projets, au même endroit", site: "Tes sites web", saas: "Tes SaaS", app: "Tes apps web", blog: "Tes blogs", video: "Tes vidéos motion design" };

  const lien = (actifCat) => `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14.5px] transition-colors ${actifCat ? "bg-white/[.07] text-white" : "text-[#C9C9CF] hover:bg-white/[.04] hover:text-white"}`;
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
      <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[#141417] text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,.6)] md:flex">
        {/* Catégories */}
        <aside className="border-b border-white/10 p-3 md:w-[260px] md:shrink-0 md:border-b-0 md:border-r md:p-5">
          <div className="flex gap-1 overflow-x-auto md:block md:space-y-1">
            {CATS.map(([id, nom, n]) => (
              <button key={id} type="button" onClick={() => setCat(id)} className={`${lien(cat === id)} shrink-0 md:shrink`}>
                <Icone d={ICONES[id]} /><span className="flex-1 whitespace-nowrap">{nom}</span><span className="text-[12px] text-[#77777F]">{n}</span>
              </button>
            ))}
          </div>
          <p className="mt-7 hidden px-3 text-[12.5px] text-[#77777F] md:block">Créer</p>
          <div className="mt-2 hidden space-y-1 md:block">
            <button type="button" onClick={() => nav("/explorer/nouveau")} className={lien(false)}><Icone d={ICONES.plus} />Nouveau projet</button>
            <button type="button" onClick={() => nav("/explorer/motion")} className={lien(false)}><Icone d={ICONES.video} />Nouvelle vidéo</button>
          </div>
        </aside>

        {/* Galerie */}
        <section className="min-w-0 flex-1">
          <div className="border-b border-white/10 px-5 pb-7 pt-7 sm:px-8">
            <p className="text-[13.5px] text-[#77777F]">Mes projets</p>
            <h1 className="mt-4 max-w-[640px] text-[34px] font-semibold leading-[1.05] tracking-[-.03em] sm:text-[46px]">{TITRES[cat]}</h1>
            <p className="mt-4 max-w-[620px] text-[14.5px] leading-relaxed text-[#8E8E96]">Tes sites, SaaS, apps web, blogs et vidéos. Clique sur un projet pour le modifier dans l'atelier.</p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {cat !== "video" && (
                <select value={etat} onChange={(e) => setEtat(e.target.value)} aria-label="Filtrer par état" className="rounded-xl border border-white/15 bg-[#1C1C20] px-4 py-2.5 text-[14px] text-white outline-none focus:border-white/40">
                  <option value="tous">Tous</option><option value="ligne">En ligne</option><option value="construction">En construction</option>
                </select>
              )}
              <button type="button" onClick={() => nav(cat === "video" ? "/explorer/motion" : "/explorer/nouveau")} className="rounded-xl bg-white px-4 py-2.5 text-[14px] font-semibold text-[#141417] hover:bg-[#E9E9EC] md:hidden">+ Créer</button>
            </div>
          </div>

          <div className="p-5 sm:p-8">
            {projets === null ? <p className="text-[#77777F]">Chargement…</p> : !visibles.length && !vids.length ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
                <p className="text-[18px] font-semibold">{liste.length || videos.length ? "Rien ici pour l'instant" : "Pas encore de projet"}</p>
                <p className="mx-auto mt-1 max-w-md text-[14.5px] text-[#8E8E96]">Décris ton idée en une phrase : un site, un SaaS, une app web, un blog ou une vidéo. Bingoo! le construit pour toi.</p>
                <button type="button" onClick={() => nav(cat === "video" ? "/explorer/motion" : "/explorer/nouveau")} className="mt-5 rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-[#141417] hover:bg-[#E9E9EC]">{cat === "video" ? "Créer ma première vidéo" : "Créer mon premier projet"}</button>
              </div>
            ) : (
              <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 2xl:grid-cols-3">
                {visibles.map((p) => {
                  const nom = p.nom || p.metier || "Mon projet";
                  return (
                    <div key={p.id} className="group">
                      <button type="button" onClick={() => ouvrir(p, "/explorer/atelier")} aria-label={`Ouvrir ${nom} dans l'atelier`} className={`relative block w-full rounded-xl text-left ring-offset-2 ring-offset-[#141417] ${p.id === actif ? "ring-2 ring-[#5B8CFF]" : ""}`}>
                        <Vignette p={p} />
                        <span className={`absolute bottom-3 left-3 rounded-md px-2 py-1 text-[12px] font-semibold backdrop-blur ${EN_LIGNE(p.statut) ? "bg-black/70 text-white" : p.statut === "erreur" ? "bg-[#8E1F0B]/90 text-white" : "bg-[#FFF1A8] text-[#4F4700]"}`}>{ETAT(p.statut)}</span>
                        <span className="absolute inset-0 grid place-items-center rounded-xl bg-black/45 opacity-0 transition-opacity group-hover:opacity-100"><span className="rounded-xl bg-white px-4 py-2 text-[14px] font-semibold text-[#141417]">Ouvrir l'atelier</span></span>
                      </button>
                      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                        <div className="min-w-0 flex-1 basis-[140px]">
                          <p className="truncate text-[15px] font-medium">{nom}</p>
                          <p className="mt-0.5 text-[12.5px] text-[#77777F]">{GENRE[p.type] ?? "Projet"} · {date(p.maj || p.at)}</p>
                        </div>
                        <div className="flex shrink-0 gap-1.5 text-[12.5px]">
                          <button type="button" onClick={() => ouvrir(p, "/explorer/mon-saas")} className="rounded-lg border border-white/15 px-2.5 py-1.5 font-semibold text-[#D6D6DB] hover:border-white/40 hover:text-white">Tableau de bord</button>
                          {EN_LIGNE(p.statut) && p.slug && <a href={lienApp(p.slug)} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/15 px-2.5 py-1.5 font-semibold text-[#D6D6DB] hover:border-white/40 hover:text-white">Voir</a>}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {/* Les vidéos motion design exportées : gardées ici (les 12 dernières), à revoir ou retélécharger */}
                {vids.map((v) => (
                  <div key={v.id}>
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-black">
                      <video src={`${v.url}#t=1`} controls preload="metadata" playsInline className="h-full w-full object-contain" />
                      <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 text-[12px] font-semibold">Vidéo</span>
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div className="min-w-0"><p className="truncate text-[15px] font-medium">{v.titre}</p><p className="mt-0.5 text-[12.5px] text-[#77777F]">Vidéo · {date(v.created_at)}</p></div>
                      <a href={v.url} download className="shrink-0 rounded-lg border border-white/15 px-2.5 py-1.5 text-[12.5px] font-semibold text-[#D6D6DB] hover:border-white/40 hover:text-white">Télécharger</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
