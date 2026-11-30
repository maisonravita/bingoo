import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { choisirProjet, lireProjetChoisi } from "../lib/projetChoisi";

// « Mes projets » : tous les projets du membre (sites, SaaS, apps web, blogs, outils).
// Un clic ouvre le projet dans l'atelier ; c'est ce projet que l'atelier et le tableau de bord suivent ensuite.
const GENRE = { site: "Site web", saas: "SaaS", app: "App web", blog: "Blog", outil: "App web", jeu: "Jeu" };
const ETAT = (s) => (s === "pret" || s === "ouvert" ? ["En ligne", "#0C5132", "#CDFEE1"] : s === "erreur" ? ["À relancer", "#8E1F0B", "#FEE9E8"] : ["En construction", "#4F4700", "#FFF1A8"]);

export default function MesProjets() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [projets, setProjets] = useState(null), [videos, setVideos] = useState([]);
  useEffect(() => { supabase.from("videos_membre").select("id, titre, format, url, created_at").eq("workspace_id", ws.id).order("created_at", { ascending: false }).limit(12).then(({ data }) => setVideos(data ?? []), () => {}); }, [ws.id]);
  const choisi = lireProjetChoisi(ws.id);
  useEffect(() => {
    supabase.from("saas_apps").select("id, slug, statut, at, maj, spec->nom, spec->type, spec->couleur, spec->site->metier").eq("workspace_id", ws.id)
      .not("statut", "in", "(remplace,retire)").order("at", { ascending: false }).limit(60)
      .then(({ data }) => setProjets(data ?? []), () => setProjets([]));
  }, [ws.id]);
  const ouvrir = (p, vers) => { choisirProjet(ws.id, p.id); nav(vers); };
  const actif = choisi ?? projets?.[0]?.id;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-.02em] text-[#1A1A1A]">Mes projets</h1>
          <p className="mt-1 text-[14.5px] text-[#616161]">Tes sites, SaaS, apps web et blogs. Ouvre-en un pour le modifier dans l'atelier.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => nav("/explorer/motion")} className="rounded-xl border border-[#E3E3E3] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#1A1A1A] hover:bg-[#FAFAFA]">Créer une vidéo</button>
          <button type="button" onClick={() => nav("/explorer/nouveau")} className="rounded-xl bg-[#1A1A1A] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#333]">+ Créer un projet</button>
        </div>
      </div>

      {projets === null ? <p className="mt-8 text-[#8A8A8A]">Chargement…</p> : !projets.length ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#D4D4D4] bg-white p-10 text-center">
          <p className="text-[18px] font-semibold text-[#1A1A1A]">Pas encore de projet</p>
          <p className="mx-auto mt-1 max-w-md text-[14.5px] text-[#616161]">Décris ton idée en une phrase : un site, un SaaS, une app web, un blog ou une vidéo. Bingoo! le construit pour toi.</p>
          <button type="button" onClick={() => nav("/explorer/nouveau")} className="mt-5 rounded-xl bg-[#1765E8] px-5 py-3 text-[15px] font-semibold text-white hover:brightness-110">Créer mon premier projet</button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projets.map((p) => {
            const [etat, fg, bg] = ETAT(p.statut);
            const nom = p.nom || p.metier || "Mon projet";
            return (
              <div key={p.id} className={`flex flex-col rounded-2xl border bg-white p-5 ${p.id === actif ? "border-[#1765E8] ring-1 ring-[#1765E8]" : "border-[#E3E3E3]"}`}>
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[20px] font-bold text-white" style={{ background: p.couleur || "#1765E8" }}>{String(nom)[0].toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold text-[#1A1A1A]">{nom}</p>
                    <p className="text-[13px] text-[#8A8A8A]">{GENRE[p.type] ?? "Projet"} · {new Date(p.maj || p.at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</p>
                  </div>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold" style={{ color: fg, background: bg }}>{etat}</span>
                </div>
                <div className="mt-5 flex flex-wrap gap-2 whitespace-nowrap text-[13.5px]">
                  <button type="button" onClick={() => ouvrir(p, "/explorer/atelier")} className="flex-1 rounded-xl bg-[#1A1A1A] px-3 py-2 text-[13.5px] font-semibold text-white hover:bg-[#333]">Ouvrir l'atelier</button>
                  <button type="button" onClick={() => ouvrir(p, "/explorer/mon-saas")} className="rounded-xl border border-[#E3E3E3] px-3 py-2 text-[13.5px] font-semibold text-[#1A1A1A] hover:bg-[#FAFAFA]">Tableau de bord</button>
                  {(p.statut === "pret" || p.statut === "ouvert") && p.slug && <a href={`#/app/${p.slug}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-[#E3E3E3] px-3 py-2 text-[13.5px] font-semibold text-[#1A1A1A] hover:bg-[#FAFAFA]">Voir</a>}
                </div>
              </div>
            );
          })}
          <button type="button" onClick={() => nav("/explorer/nouveau")} className="grid min-h-[150px] place-items-center rounded-2xl border border-dashed border-[#D4D4D4] bg-white/60 text-[15px] font-semibold text-[#616161] hover:border-[#1A1A1A] hover:text-[#1A1A1A]">+ Créer un nouveau projet</button>
        </div>
      )}

      {/* Les vidéos motion design exportées : gardées ici (les 12 dernières), à revoir ou retélécharger */}
      <div className="mt-10 flex items-end justify-between gap-4">
        <h2 className="text-[20px] font-semibold tracking-[-.01em] text-[#1A1A1A]">Mes vidéos</h2>
        <button type="button" onClick={() => nav("/explorer/motion")} className="text-[14px] font-semibold text-[#1765E8] hover:underline">+ Créer une vidéo</button>
      </div>
      {!videos.length ? <p className="mt-2 text-[14.5px] text-[#616161]">Tes vidéos motion design apparaîtront ici dès que tu en exportes une.</p> : (
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {videos.map((v) => (
            <div key={v.id} className="overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
              <video src={`${v.url}#t=1`} controls preload="metadata" playsInline className={`w-full bg-black ${v.format === "vertical" || v.format === "9:16" ? "aspect-[9/16]" : v.format === "carre" || v.format === "1:1" ? "aspect-square" : "aspect-video"}`} />
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div className="min-w-0"><p className="truncate text-[14px] font-semibold text-[#1A1A1A]">{v.titre}</p><p className="text-[12px] text-[#8A8A8A]">{new Date(v.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</p></div>
                <a href={v.url} download className="shrink-0 rounded-lg border border-[#E3E3E3] px-2.5 py-1.5 text-[12.5px] font-semibold hover:bg-[#FAFAFA]">Télécharger</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
