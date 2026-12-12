import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import Logo from "../components/Logo";

// bingoo.fr sans compte : comme ChatGPT déconnecté, dans le ciel de Bingoo!.
// Aucun appel IA avant inscription (29 nov. 2026, Jean : format gratuit à 0 €) : le premier message est gardé,
// le compte est créé, puis Mingoo y répond tout de suite dans l'espace du membre.
export const CLE_ATTENTE = "bingoo-mingoo-attente";
const CIEL = "url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg) center 40% / cover, #1E7FD6";
const NUAGES = "linear-gradient(rgba(246,250,255,.5), rgba(246,250,255,.5)), url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/d180de3f-3a4f-42c4-8aaf-733e5a253045.jpg) center / cover no-repeat fixed, #EEF5FC";
const SUGGESTIONS = ["Qu'est-ce que tu sais faire ?", "Lancer mon business", "Créer un site", "Trouver des clients"];

const Ico = ({ d, className = "h-[19px] w-[19px]" }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const I = {
  plus: "M12 5v14M5 12h14", side: "M3 5h18v14H3zM9 5v14", ciel: "M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.5A4 4 0 1 1 17 18z",
  offre: "M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8z", galerie: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z",
  aide: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01", ext: "M14 4h6v6M20 4l-9 9M18 14v5H5V6h5",
};

export default function MingooVisiteur() {
  const nav = useNavigate();
  const [saisie, setSaisie] = useState("");
  const [replie, setReplie] = useState(false), [mobile, setMobile] = useState(false), [offres, setOffres] = useState(false);
  const zone = useRef(null);
  useEffect(() => { const z = zone.current; if (z) { z.style.height = "auto"; z.style.height = Math.min(z.scrollHeight, 200) + "px"; } }, [saisie]);
  // Vers l'inscription (ou la connexion) : une éventuelle session de visite anonyme est fermée d'abord
  const compte = (mode) => {
    try { if (mode === "login") localStorage.setItem("bingoo-connexion", "1"); } catch { /* stockage indisponible */ }
    supabase.auth.signOut().finally(() => nav(mode === "login" ? "/connexion?mode=login" : "/connexion"));
  };
  const envoyer = (texte = saisie) => {
    const t = String(texte).trim();
    if (!t) return;
    try { localStorage.setItem(CLE_ATTENTE, JSON.stringify({ texte: t.slice(0, 8000), at: Date.now() })); } catch { /* stockage indisponible */ }
    compte("signup");
  };
  const lien = (icone, label, onClick, externe) => (
    <button onClick={onClick} title={replie ? label : undefined} className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[14px] text-[#0D0D0D] hover:bg-[#E6EEF8] ${replie ? "justify-center px-0" : ""}`}>
      <Ico d={I[icone]} className="h-[18px] w-[18px] text-[#3D3D3D]" />{!replie && <span className="flex-1 truncate">{label}</span>}{!replie && externe && <Ico d={I.ext} className="h-4 w-4 text-[#8F8F8F]" />}
    </button>
  );
  const barre = (etroite) => (
    <div className="flex h-full flex-col">
      <div className={`flex shrink-0 items-center gap-1 px-2 ${etroite ? "flex-col py-3" : "h-14"}`}>
        <button onClick={() => window.scrollTo(0, 0)} className="flex items-center gap-2 rounded-lg px-1.5 py-1"><Logo height={28} />{!etroite && <span className="text-[17px] font-bold tracking-tight text-[#0D0D0D]">Bingoo!</span>}</button>
        {!etroite && <div className="flex-1" />}
        <button onClick={() => (window.matchMedia("(min-width: 768px)").matches ? setReplie(!replie) : setMobile(false))} aria-label={replie ? "Déplier la barre latérale" : "Replier la barre latérale"} className="grid h-9 w-9 place-items-center rounded-lg text-[#5D5D5D] hover:bg-[#E6EEF8]"><Ico d={I.side} /></button>
      </div>
      <nav aria-label="Navigation" className="flex-1 space-y-px overflow-y-auto px-2">
        {lien("plus", "Nouvelle conversation", () => { setSaisie(""); setMobile(false); zone.current?.focus(); })}
        {lien("offre", "Voir les offres et les tarifs", () => { setMobile(false); setOffres(true); })}
        {lien("aide", "Aide", () => window.open("mailto:bingoo@maisonravita.fr"), true)}
      </nav>
      {!etroite && (
        <div className="shrink-0 border-t border-[#E3ECF7] p-4">
          <p className="text-[16px] font-bold leading-snug text-[#0D0D0D]">Obtenez des réponses personnalisées</p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5D5D5D]">Connectez-vous pour que Mingoo retienne votre entreprise, garde vos conversations et construise vos sites et logiciels.</p>
          <button onClick={() => compte("login")} className="mt-3 w-full rounded-full bg-[#0B1B33] py-2.5 text-[14.5px] font-semibold text-white hover:bg-[#13294a]">Se connecter</button>
        </div>
      )}
    </div>
  );
  return (
    <div className="min-h-screen" style={{ background: NUAGES }}>
      <aside className={`fixed inset-y-0 left-0 z-30 hidden border-r border-[#E3ECF7] bg-[#F5F9FE] transition-[width] duration-200 md:block ${replie ? "w-[64px]" : "w-[260px]"}`}>{barre(replie)}</aside>
      {mobile && <div className="fixed inset-0 z-50 bg-black/30 md:hidden" onClick={() => setMobile(false)}><aside className="h-full w-[290px] max-w-[85vw] bg-[#F5F9FE] shadow-2xl" onClick={(e) => e.stopPropagation()}>{barre(false)}</aside></div>}
      <div className={`flex min-h-screen flex-col transition-[padding] duration-200 ${replie ? "md:pl-[64px]" : "md:pl-[260px]"}`}>
        <div className="flex flex-1 flex-col p-3">
          <div className="relative flex flex-1 flex-col overflow-hidden rounded-[22px] text-white" style={{ background: CIEL }}>
            <header className="flex items-center gap-2 p-3 sm:p-4">
              <button onClick={() => setMobile(true)} aria-label="Ouvrir le menu" className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/15 md:hidden"><Ico d={I.side} /></button>
              <div className="flex-1" />
              <button onClick={() => compte("login")} className="rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-[#0B1B33] hover:bg-white/90">Se connecter</button>
              <button onClick={() => compte("signup")} className="rounded-full border border-white/50 bg-white/10 px-4 py-2.5 text-[14px] font-semibold text-white backdrop-blur-sm hover:bg-white/20">Inscription gratuite</button>
            </header>
            <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-4 pb-16 sm:px-6">
              <h1 className="hero-in text-center text-[38px] font-medium leading-[1.04] tracking-[-.045em] sm:text-[60px]" style={{ fontFamily: "\"Plus Jakarta Sans\", Geist, system-ui, sans-serif" }}>
                <span className="block text-white">Donnez vie</span><span className="block text-[#D6ECFF]">à vos ambitions.</span>
              </h1>
              <p className="hero-in mx-auto mt-5 max-w-[560px] text-center text-[16px] leading-[1.5] text-white/90 sm:text-[18px]" style={{ animationDelay: ".1s" }}>Mingoo, votre partenaire IA pour créer, lancer et développer votre business.</p>
              <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} className="mt-8 rounded-[22px] border border-white/70 bg-white p-2 text-[#1A1A1A] shadow-[0_18px_50px_-20px_rgba(0,20,60,.55)] focus-within:shadow-[0_0_0_3px_rgba(255,255,255,.45),0_18px_50px_-20px_rgba(0,20,60,.55)]">
                <textarea ref={zone} value={saisie} onChange={(e) => setSaisie(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); envoyer(); } }}
                  rows={1} maxLength={8000} placeholder="Demandez n'importe quoi à Mingoo..." aria-label="Message à Mingoo" autoFocus
                  className="block max-h-[200px] min-h-[48px] w-full resize-none border-0 bg-transparent px-3 py-3 text-[16px] leading-snug outline-none ring-0 placeholder:text-[#9A9A9A] focus:ring-0 focus-visible:outline-none" />
                <div className="flex justify-end px-1"><button type="submit" disabled={!saisie.trim()} aria-label="Envoyer" className="grid h-10 w-10 place-items-center rounded-full bg-[#1A1A1A] text-white transition disabled:bg-[#D6D6D6]"><Ico d="M12 19V5M5 12l7-7 7 7" className="h-5 w-5" /></button></div>
              </form>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => <button key={s} onClick={() => envoyer(s)} className="rounded-full bg-[#0B3F8F]/45 px-3.5 py-1.5 text-[13.5px] font-medium text-white shadow-[0_6px_18px_-10px_rgba(0,20,60,.6)] backdrop-blur-md transition hover:bg-[#0B3F8F]/65">{s}</button>)}
              </div>
            </div>
          </div>
          {offres && <Offres onClose={() => setOffres(false)} onInscription={() => compte("signup")} />}
          <p className="px-4 pt-3 text-center text-[12px] text-[#4A5B70]">Mingoo est une IA et peut se tromper. En l'utilisant, vous acceptez nos <a href="#/conditions" className="underline underline-offset-2">Conditions</a> et notre <a href="#/confidentialite" className="underline underline-offset-2">Politique de confidentialité</a>.</p>
        </div>
      </div>
    </div>
  );
}

// Les offres réellement en vente aujourd'hui (mêmes contenus que la page Abonnement), en fenêtre comme sur ChatGPT
const OFFRES = [
  { nom: "Démarrage", prix: "0 €", sous: "Sans carte bancaire", points: ["1 site à partir d'un modèle, à ton nom et à ta couleur", "Tu le modifies toi-même dans le Studio", "Avec le badge « Built by Bingoo! »"] },
  { nom: "Essentiel", prix: "14,99 €", sous: "par mois", points: ["1 site ou SaaS en ligne, à ton nom", "Comptes clients et paiements sur ton Stripe", "1 000 crédits d'usage par mois : 30 modifications et 5 vidéos", "L'assistant intégré de ton site ou SaaS"] },
  { nom: "Pro", prix: "39,99 €", sous: "par mois", vedette: true, points: ["Jusqu'à 3 sites ou SaaS en ligne", "Sur ton nom de domaine", "Sans le badge « Built by Bingoo! »", "4 250 crédits d'usage par mois : 100 modifications et 20 vidéos"] },
];
function Offres({ onClose, onInscription }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#0B1B33]/40 p-3 backdrop-blur-sm sm:p-6" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label="Offres et tarifs" className="mx-auto mt-[4vh] w-full max-w-[1040px] rounded-[26px] bg-white p-5 shadow-[0_30px_80px_-20px_rgba(0,20,60,.5)] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div><h2 className="text-[28px] font-medium tracking-[-.03em] text-[#0D0D0D] sm:text-[34px]">Choisissez votre offre</h2><p className="mt-1 text-[14.5px] text-[#5D5D5D]">Prix HT. Sans engagement, vous changez d'offre quand vous voulez.</p></div>
          <button onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#3D3D3D] hover:bg-[#F1F4F8]">✕</button>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {OFFRES.map((o) => (
            <div key={o.nom} className={`flex flex-col rounded-[20px] border p-6 ${o.vedette ? "border-[#1765E8] bg-[#F3F8FF] shadow-[0_0_0_3px_rgba(23,101,232,.12)]" : "border-[#E3ECF7]"}`}>
              <div className="flex items-center justify-between"><p className="text-[20px] font-semibold text-[#0D0D0D]">{o.nom}</p>{o.vedette && <span className="rounded-full bg-[#1765E8] px-2.5 py-1 text-[11.5px] font-semibold text-white">Le plus complet</span>}</div>
              <p className="mt-3"><span className="text-[38px] font-medium tracking-[-.04em] text-[#0D0D0D]">{o.prix}</span> <span className="text-[14px] text-[#5D5D5D]">{o.sous}</span></p>
              <ul className="mt-5 flex-1 space-y-2.5">{o.points.map((p) => <li key={p} className="flex gap-2.5 text-[14px] leading-snug text-[#303030]"><svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-[#1765E8]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>{p}</li>)}</ul>
              <button onClick={onInscription} className={`mt-6 w-full rounded-full py-3 text-[14.5px] font-semibold ${o.vedette ? "bg-[#1765E8] text-white hover:brightness-110" : "bg-[#0B1B33] text-white hover:bg-[#13294a]"}`}>{o.prix === "0 €" ? "Commencer gratuitement" : `Choisir ${o.nom}`}</button>
            </div>
          ))}
        </div>
        <p className="mt-5 text-center text-[13px] text-[#5D5D5D]">Besoin de plus ? Les crédits se rechargent à tout moment depuis votre compte.</p>
      </div>
    </div>
  );
}
