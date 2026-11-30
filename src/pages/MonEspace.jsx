import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { IdeeHero } from "./Landing";

// « Mon espace » d'un compte sans abonnement : sa nouvelle idée, ses projets, et de quoi aller plus loin.
// (Avant, il était renvoyé vers l'accueil public ou vers l'ancien questionnaire.)
const CIEL = "url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg) center 40% / cover, #1E7FD6";
const GENRE = { site: "Site web", saas: "SaaS", app: "App web", blog: "Blog", video: "Vidéo", outil: "Outil" };

export default function MonEspace() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [email, setEmail] = useState("");
  const [projets, setProjets] = useState(null);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")).catch(() => {}); }, []);
  useEffect(() => {
    if (!ws?.id) return;
    supabase.from("saas_apps").select("id, slug, spec->nom, spec->type, spec->couleur, statut, at").eq("workspace_id", ws.id)
      .not("statut", "in", "(remplace,erreur,retire)").order("at", { ascending: false }).limit(12)
      .then(({ data }) => setProjets(data ?? []), () => setProjets([]));
  }, [ws?.id]);
  const prenom = (email.split("@")[0] || "").split(/[._-]/)[0];
  const raccourcis = [
    ["Partir d'un modèle", "Des sites, SaaS et vidéos prêts à adapter.", "/explorer/modeles"],
    ["Créer une vidéo", "Une vidéo motion design pour présenter ton projet.", "/explorer/motion"],
    ["Idées qui rapportent", "Des SaaS qui gagnent déjà de l'argent, avec leurs chiffres.", "/explorer"],
    ["Mon abonnement", "Choisis une offre, ou entre ton code promo.", "/abonnement"],
  ];
  return (
    <div className="pb-16">
      {/* Mêmes réglages que le ciel de l'accueil : bouton vert, aide sur fond bleu, amorces blanches */}
      <style>{`.ciel .hero-aide{color:#fff;width:fit-content;max-width:720px;margin-left:auto;margin-right:auto;padding:6px 12px;border-radius:10px;background:rgba(11,63,143,.5);backdrop-filter:blur(4px);text-align:center}.ciel .hero-envoyer{background:#D9F96B;color:#0B1B33}.ciel .hero-envoyer:hover{background:#E6FB92}.ciel .hero-amorces button{background:rgba(255,255,255,.92);border-color:rgba(255,255,255,.95);color:#0B1B33}.ciel .hero-amorces button:hover{background:#fff}.ciel .hero-amorces button:last-child{background:#0B1B33;border-color:#0B1B33;color:#fff}`}</style>
      <section className="ciel px-2 pt-2 sm:px-3 sm:pt-3">
        <div className="relative overflow-hidden rounded-[22px] px-5 sm:px-10 pt-14 sm:pt-16 pb-14 text-center text-white" style={{ background: CIEL }}>
          <p className="text-[13px] font-semibold uppercase tracking-[.16em] text-white/85">Mon espace{prenom ? ` · ${prenom}` : ""}</p>
          <h1 className="mx-auto mt-3 max-w-[820px] text-[34px] sm:text-[50px] font-medium leading-[1.05] tracking-[-.04em]">Quelle est ta prochaine idée ?</h1>
          <div className="mt-6 text-left"><IdeeHero nav={nav} nb={null} /></div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
        <h2 className="text-[22px] font-semibold tracking-[-.02em]">Mes projets</h2>
        {projets === null ? <p className="mt-3 text-ink-faint">Chargement…</p> : !projets.length ? (
          <p className="mt-2 text-[15px] text-ink-soft">Pas encore de projet : écris ton idée juste au-dessus, Bingoo! s'occupe du reste.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projets.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[18px] font-bold text-white" style={{ background: p.couleur || "#1E7FD6" }}>{String(p.nom || "P")[0].toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.nom || "Mon projet"}</p>
                  <p className="text-[13px] text-ink-faint">{GENRE[p.type] ?? "Projet"} · {p.statut === "pret" || p.statut === "ouvert" ? "construit" : "en préparation"}</p>
                </div>
                <button type="button" onClick={() => nav("/abonnement")} className="shrink-0 rounded-full bg-ink px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-ink/85">Débloquer</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
        <h2 className="text-[22px] font-semibold tracking-[-.02em]">Aller plus loin</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {raccourcis.map(([t, d, to]) => (
            <button key={to} type="button" onClick={() => nav(to)} className="rounded-2xl border border-line bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="block text-[16px] font-semibold">{t} <span aria-hidden>→</span></span>
              <span className="mt-1 block text-[14px] text-ink-soft">{d}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
