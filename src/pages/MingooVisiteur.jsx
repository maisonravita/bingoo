import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import CompanyLogo from "../components/CompanyLogo";
import { resumeFr } from "../lib/angle";
import Logo from "../components/Logo";
import GrilleOffres from "../components/GrilleOffres";
import { CLE_DEPART_V7, CLE_CHAT_VISITEUR, intentionV7, preparerEntreeV7, enregistrerEntreeV7, VERS_EXPLORER } from "../lib/entreeV7";

// Accueil public V7 : la saisie est conservée jusqu’au compte, sans analyse automatique.
// Les deux fonds historiques de Bingoo!, enregistrés localement pour un premier affichage fiable.
const CIEL = "linear-gradient(180deg,rgba(11,27,51,.34) 0%,rgba(11,27,51,.38) 65%,rgba(11,27,51,.12) 100%), url(/accueil/ciel-v7.webp) center 40% / cover, #1765A9";
const NUAGES = "linear-gradient(rgba(246,250,255,.5), rgba(246,250,255,.5)), url(/accueil/nuages-v7.webp) center / cover no-repeat fixed, #EEF5FC";
const SUGGESTIONS = ["Un logiciel de réservation pour les coiffeurs", "Un CRM pour les indépendants", "Un outil de gestion de stock"];
const CTA = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0B1B33] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[#243D5E] disabled:opacity-60";
const TEXTE = "text-[15px] leading-relaxed text-[#43546C]";
const revenuVerifie = (s) => {
  if (s.succes?.type !== "revenu_verifie") return null;
  // MRR et revenu sur 30 jours sont des indicateurs distincts, pas une estimation annuelle divisée par 12.
  const mrr = Number(s.succes.mrr), trente = Number(s.succes.revenu_30j);
  const m = Number.isFinite(mrr) && mrr > 0 ? [mrr, "MRR"] : Number.isFinite(trente) && trente > 0 ? [trente, "sur 30 jours"] : null;
  return m ? `${m[0].toLocaleString("fr-FR", { maximumFractionDigits: 0 })} $ · ${m[1]}` : null;
};

const Ico = ({ d, className = "h-5 w-5" }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const I = {
  fleche: "M5 12h14m-6-6 6 6-6 6", recherche: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z",
  idee: "M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7",
  outils: "M4 5h16v14H4zM4 10h16M8 7.5h.01M11 7.5h.01M9 14l-2 2 2 2m6-4 2 2-2 2",
  pub: "M3 11v4l5 1 10 5V5L8 10l-5 1zM8 16l2 5m10-11 2-2m-2 8 2 2",
};

export default function MingooVisiteur() {
  const nav = useNavigate();
  const { search } = useLocation();
  const [saisie, setSaisie] = useState("");
  const [choix, setChoix] = useState(null);
  const modeEntree = choix ?? intentionV7(saisie);
  const [offres, setOffres] = useState(() => new URLSearchParams(search).get("offres") === "1");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [nb, setNb] = useState(null);
  const [vitrine, setVitrine] = useState([]);
  const zone = useRef(null);
  const enCours = useRef(false);
  useEffect(() => { const z = zone.current; if (z) { z.style.height = "auto"; z.style.height = Math.min(z.scrollHeight, 200) + "px"; } }, [saisie]);
  // Même RPC publique que Landing : ce nombre compte les références du catalogue,
  // pas les entreprises dont le chiffre d'affaires est vérifié.
  useEffect(() => {
    let actif = true;
    supabase.rpc("saas_compte_public").then(({ data, error }) => {
      const nombre = Number(data);
      if (actif && !error && Number.isSafeInteger(nombre) && nombre > 0) setNb(nombre);
    }, () => {});
    // Seules les références mises en clair par le serveur peuvent apparaître ici.
    supabase.rpc("saas_decouvrir").then(({ data, error }) => {
      if (actif && !error && Array.isArray(data?.clairs)) setVitrine(data.clairs.filter(s => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(s?.domaine ?? "") && s.nom).slice(0, 3));
    }, () => {});
    return () => { actif = false; };
  }, []);
  const connexion = async (mode, vers, entree = null) => {
    // Explorer et le connecteur demandent un vrai compte (l'invité serait renvoyé vers le Studio).
    try {
      if (mode === "login" || vers) localStorage.setItem("bingoo-connexion", "1");
      if (entree) enregistrerEntreeV7(localStorage, entree);
      else {
        if (vers) localStorage.setItem(CLE_DEPART_V7, JSON.stringify({ vers, at: Date.now() }));
        else localStorage.removeItem(CLE_DEPART_V7);
        localStorage.removeItem(CLE_CHAT_VISITEUR);
      }
    } catch { if (entree) { setErreur("Ton navigateur empêche de garder ta saisie. Autorise le stockage local avant de continuer."); return; } }
    const { error } = await supabase.auth.signOut();
    if (error && error.name !== "AuthSessionMissingError") throw error;
    nav(vers ?? (mode === "login" ? "/connexion?mode=login" : "/connexion"));
  };
  const lancer = async (action) => {
    if (enCours.current) return;
    enCours.current = true; setOccupe(true); setErreur("");
    try { await action(); } catch { setErreur("Impossible d'ouvrir Bingoo! pour le moment. Réessaie dans un instant."); }
    finally { enCours.current = false; setOccupe(false); }
  };
  const envoyer = () => {
    const p = preparerEntreeV7(saisie, modeEntree);
    if (p.erreur) { setErreur(p.erreur); return; }
    lancer(() => connexion("signup", p.vers, p));
  };
  const explorer = () => lancer(() => connexion("signup", VERS_EXPLORER, preparerEntreeV7("", "inspiration")));
  const amorcer = (texte) => { setChoix(null); setSaisie(texte); setErreur(""); zone.current?.focus(); zone.current?.scrollIntoView({ block: "center" }); };
  const modes = [["idee", "Mon idée"], ["adresse", "Un SaaS"], ["inspiration", "Inspire-moi"]];
  const placeholder = choix === "adresse" ? "Ex. redak.io" : choix === "inspiration" ? "Ex. Des idées pour les indépendants…" : "Décris ton idée ou colle le lien d’un SaaS…";
  const action = modeEntree === "adresse" ? "Voir la fiche" : modeEntree === "inspiration" ? (saisie.trim() ? "Trouver des idées" : "Découvrir les idées") : "Commencer";
  return (
    <div className="min-h-screen text-[#0B1B33]" style={{ background: NUAGES }}>
      <main className="mx-auto max-w-[1440px] px-3 pt-3 sm:px-5 sm:pt-5">
        <section className="relative overflow-hidden rounded-[26px] text-white shadow-[0_24px_70px_-48px_rgba(11,27,51,.7)]" style={{ background: CIEL }}>
          <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-3 gap-y-3 px-4 py-4 sm:px-8 sm:py-5">
            <Link to="/" aria-label="Bingoo!, accueil" className="flex shrink-0 items-center gap-2"><Logo height={36} /><span className="text-[21px] font-bold tracking-tight">Bingoo!</span></Link>
            <nav aria-label="Navigation principale" className="order-3 flex w-full items-center justify-center gap-4 text-[14px] font-medium sm:order-none sm:w-auto sm:gap-6">
              <button type="button" disabled={occupe} onClick={explorer} className="py-2 hover:underline underline-offset-4">Explorer</button>
              <button type="button" onClick={() => document.getElementById("parcours-v7")?.scrollIntoView({ block: "start" })} className="py-2 hover:underline underline-offset-4">Comment ça marche</button>
              <button type="button" onClick={() => setOffres(true)} className="py-2 hover:underline underline-offset-4">Tarifs</button>
            </nav>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("login"))} className="rounded-full border border-white/55 bg-[#0B1B33]/20 px-3 py-2.5 text-[13px] font-semibold hover:bg-[#0B1B33]/45 sm:px-4">Se connecter</button>
              <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("signup"))} className="hidden rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0B1B33] hover:bg-[#E9F4FF] lg:inline-flex">Inscription gratuite</button>
            </div>
          </header>
          <div className="mx-auto flex w-full max-w-[1040px] flex-col items-center px-4 pb-9 pt-6 text-center sm:px-8 sm:pb-14 sm:pt-12 lg:pt-16">
            <p className="mb-4 text-[15px] font-medium text-[#E4F3FF] sm:text-[17px]">{nb ? `${nb.toLocaleString("fr-FR")} SaaS et applications à explorer` : "Des idées de business à explorer"}</p>
            <h1 className="max-w-[910px] text-[clamp(35px,5.1vw,68px)] font-semibold leading-[1.07] tracking-[-.05em] text-white">
              Crée ta version d’un <span className="text-[#D6ECFF]">business qui marche déjà.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[720px] text-[16px] leading-[1.6] text-white sm:mt-6 sm:text-[19px]">Trouve ton idée, construis ta version avec ChatGPT ou Claude — ou bientôt avec Bingoo! — puis prépare tes publicités pour la faire connaître.</p>
            <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} className="mt-6 w-full max-w-[740px] rounded-[23px] border border-white/70 bg-white p-3 text-left text-[#0B1B33] shadow-[0_22px_60px_-24px_rgba(0,20,60,.75)] focus-within:ring-4 focus-within:ring-white/40 sm:mt-8 sm:p-4">
              <label htmlFor="idee-v7" className="sr-only">Ton idée ou le lien d’un SaaS</label>
              <textarea id="idee-v7" ref={zone} value={saisie} onChange={(e) => { setSaisie(e.target.value); setErreur(""); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); envoyer(); } }} rows={2} maxLength={8000} placeholder={placeholder} className="block min-h-[72px] max-h-[200px] w-full resize-none border-0 bg-transparent px-2 py-2 text-[16px] leading-relaxed outline-none ring-0 placeholder:text-[#627389] focus:ring-0 focus-visible:outline-none sm:text-[18px]" />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EDF5] pt-3">
                <div role="group" aria-label="Ton point de départ" className="flex w-full flex-wrap justify-between gap-1 sm:w-auto sm:justify-start">
                  {modes.map(([id, label]) => <button key={id} type="button" aria-pressed={modeEntree === id} onClick={() => { setChoix(id); setErreur(""); zone.current?.focus(); }} className={`min-h-11 rounded-full px-2.5 py-2 text-[13px] font-semibold transition sm:px-3 sm:text-[14px] ${modeEntree === id ? "bg-[#E8F3FF] text-[#0B579B] ring-1 ring-inset ring-[#1765A9]/30" : "text-[#43546C] hover:bg-[#EEF5FC]"}`}>{label}</button>)}
                </div>
                <button type="submit" disabled={occupe || (!saisie.trim() && modeEntree !== "inspiration")} className={CTA + " w-full sm:w-auto"}>{action} <Ico d={I.fleche} /></button>
              </div>
            </form>
            {erreur && <p role="alert" className="mt-3 rounded-xl bg-white px-4 py-2 text-[14px] text-red-800">{erreur}</p>}
            <button type="button" disabled={occupe} onClick={explorer} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-3 text-[14px] font-semibold text-[#0B1B33] hover:bg-[#E9F4FF]"><Ico d={I.recherche} /> Explorer les business <Ico d={I.fleche} /></button>
            <div className="mt-4 hidden flex-wrap items-center justify-center gap-2 sm:flex" aria-label="Exemples d’idées">
              {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => amorcer(s)} className="rounded-full border border-white/35 bg-[#0B1B33]/30 px-3 py-2 text-[12.5px] font-medium text-white hover:bg-[#0B1B33]/55 sm:text-[13px]">{s}</button>)}
            </div>
            <p className="mt-3 rounded-xl bg-[#0B1B33]/35 px-3 py-1.5 text-[13px] text-white">Ton point de départ est gardé avant l’inscription. Explorer demande un compte gratuit.</p>

          </div>
        </section>
        {vitrine.length > 0 && <section aria-labelledby="vitrine-titre" className="mx-auto max-w-[1180px] px-1 pt-9 sm:px-5 sm:pt-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 id="vitrine-titre" className="text-[26px] font-semibold tracking-tight sm:text-[34px]">Des business à découvrir</h2><p className={"mt-1 " + TEXTE}>Un aperçu du catalogue Explorer.</p></div>
            <button type="button" disabled={occupe} onClick={explorer} className="inline-flex items-center gap-2 font-semibold text-[#0B579B] hover:underline">Tout explorer <Ico d={I.fleche} /></button>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {vitrine.map(s => <article key={s.domaine} className="flex min-w-0 flex-col overflow-hidden rounded-[23px] bg-white/95 p-4 shadow-[0_18px_48px_-30px_rgba(11,27,51,.45)]">
              <div className="flex items-center gap-3"><CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="h-11 w-11" /><div className="min-w-0"><h3 className="truncate text-[17px] font-semibold">{s.nom}</h3><p className="truncate text-[13px] text-[#627389]">{s.categorie || s.domaine}</p></div></div>
              {typeof s.image === "string" && /^https:\/\//i.test(s.image) && <img src={s.image} alt={`Aperçu de ${s.nom}`} loading="lazy" onError={e => { e.currentTarget.hidden = true; }} className="mt-3 aspect-[16/9] w-full rounded-xl border border-[#E5EDF5] object-cover object-top" />}
              <p className={"mt-3 line-clamp-3 " + TEXTE}>{resumeFr(s) || s.description || "Description en cours de lecture"}</p>
              {revenuVerifie(s) && <p className="mt-3 text-sm font-semibold text-[#166534]">{revenuVerifie(s)} <span className="block text-xs font-medium">Revenu vérifié dans le catalogue</span></p>}
              <div className="mt-auto pt-4"><button type="button" disabled={occupe} onClick={() => amorcer(s.domaine)} className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#EEF5FC] px-4 py-3 text-[14px] font-semibold hover:bg-[#DEEEFF]">Créer ma version <Ico d={I.fleche} /></button></div>
            </article>)}
          </div>
        </section>}
        <section id="parcours-v7" aria-labelledby="parcours-titre" className="mx-auto max-w-[1180px] scroll-mt-5 px-1 pb-12 pt-9 sm:px-5 sm:pb-16 sm:pt-14">
          <h2 id="parcours-titre" className="text-center text-[28px] font-semibold leading-tight tracking-tight sm:text-[38px]">De l’idée au lancement</h2>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            <article className="flex flex-col rounded-[23px] bg-white/95 p-6 shadow-[0_18px_48px_-30px_rgba(11,27,51,.45)]">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E8F3FF] text-[#1765A9]"><Ico d={I.recherche} /></span>
              <h3 className="mt-4 text-xl font-semibold">Trouve ce qui marche</h3>
              <p className={"mt-2 " + TEXTE}>Explore les SaaS, leurs marchés et les chiffres disponibles. Tu peux aussi partir de ta propre idée.</p>
              <button type="button" disabled={occupe} onClick={explorer} className="mt-5 self-start font-semibold text-[#0B579B] underline underline-offset-4">Découvrir les business</button>
            </article>
            <article className="flex flex-col rounded-[23px] bg-white/95 p-6 shadow-[0_18px_48px_-30px_rgba(11,27,51,.45)]">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E8F3FF] text-[#1765A9]"><Ico d={I.outils} /></span>
              <h3 className="mt-4 text-xl font-semibold">Construis à ta façon</h3>
              <p className={"mt-2 " + TEXTE}>Connecte ChatGPT ou Claude pour concevoir et construire ta version. Le parcours de construction directement avec Bingoo! est en préparation.</p>
              <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("signup", "/explorer/connecteur"))} className="mt-5 self-start font-semibold text-[#0B579B] underline underline-offset-4">Découvrir le connecteur</button>
            </article>
            <article className="flex flex-col rounded-[23px] bg-white/95 p-6 shadow-[0_18px_48px_-30px_rgba(11,27,51,.45)]">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E8F3FF] text-[#1765A9]"><Ico d={I.pub} /></span>
              <h3 className="mt-4 text-xl font-semibold">Fais-toi connaître</h3>
              <p className={"mt-2 " + TEXTE}>Ton objectif : un SaaS hébergé et des publicités à préparer avec Mingoo Ads, pour lancer ton activité. La diffusion automatique reste à venir.</p>
              <Link to="/realisations" className="mt-5 self-start font-semibold text-[#0B579B] underline underline-offset-4">Voir les réalisations</Link>
            </article>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-[#C7D9EC] px-5 py-6 text-[13px] text-[#43546C]">
        <Link to="/conditions" className="hover:underline">Conditions</Link><Link to="/confidentialite" className="hover:underline">Confidentialité</Link><Link to="/mentions-legales" className="hover:underline">Mentions légales</Link><a href="mailto:bingoo@maisonravita.fr" className="hover:underline">Aide</a>
        <button type="button" onClick={() => setOffres(true)} className="hover:underline">Offres et tarifs</button>
      </footer>
      {offres && <Offres onClose={() => setOffres(false)} onInscription={() => lancer(() => connexion("signup"))} />}
    </div>
  );
}

// Les offres (Free, Student Entrepreneur, Entrepreneur, Business, Max), en fenêtre comme sur ChatGPT
function Offres({ onClose, onInscription }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#0B1B33]/40 p-3 backdrop-blur-sm sm:p-6" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label="Offres et tarifs" className="mx-auto mt-[3vh] w-full max-w-[1280px] rounded-[26px] bg-white p-5 shadow-[0_30px_80px_-20px_rgba(0,20,60,.5)] sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div><h2 className="text-[28px] font-medium tracking-[-.03em] text-[#0D0D0D] sm:text-[34px]">Choisissez votre offre</h2><p className="mt-1 text-[14.5px] text-[#5D5D5D]">La même intelligence dans toutes les offres : seule la capacité de travail change.</p></div>
          <button onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#3D3D3D] hover:bg-[#F1F4F8]">✕</button>
        </div>
        <GrilleOffres onChoisir={() => onInscription()} />
      </div>
    </div>
  );
}
