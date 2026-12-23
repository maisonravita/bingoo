import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import ParcoursV7 from "../components/ParcoursV7";
import AffichesSaas from "../components/AffichesSaas";
import Logo from "../components/Logo";
import CielNuit from "../components/CielNuit";
import GrilleOffres from "../components/GrilleOffres";
import { CLE_DEPART_V7, CLE_CHAT_VISITEUR, intentionV7, preparerEntreeV7, enregistrerEntreeV7, VERS_EXPLORER, CLE_INSCRIPTION_V1, VERS_INSCRIPTION_V1, preparerInscriptionV1 } from "../lib/entreeV7";

// Accueil public V7 : la saisie est conservée jusqu’au compte, sans analyse automatique.
// Les deux fonds historiques de Bingoo!, enregistrés localement pour un premier affichage fiable.
// Les fonds sont peints sur des calques dédiés : on anime le décor, jamais le contenu.
const SUGGESTIONS = ["Un logiciel de réservation pour les coiffeurs", "Un CRM pour les indépendants", "Un outil de gestion de stock"];
const CTA = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0B1B33] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[#243D5E] disabled:opacity-60";
const Ico = ({ d, className = "h-5 w-5" }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const I = {
  fleche: "M5 12h14m-6-6 6 6-6 6", recherche: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z",
};

export default function MingooVisiteur() {
  const nav = useNavigate();
  const { search } = useLocation();
  const [parcours, setParcours] = useState(false);
  const [saisie, setSaisie] = useState("");
  const [choix, setChoix] = useState(null);
  const modeEntree = choix ?? intentionV7(saisie);
  const [offres, setOffres] = useState(() => new URLSearchParams(search).get("offres") === "1");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [catalogue, setCatalogue] = useState([]);
  const zone = useRef(null);
  const enCours = useRef(false);
  useEffect(() => { const z = zone.current; if (z) { z.style.height = "auto"; z.style.height = Math.min(z.scrollHeight, 200) + "px"; } }, [saisie]);
  // Notre catalogue : des SaaS que Bingoo sait construire, avec la preuve publique de leurs revenus
  useEffect(() => {
    let actif = true;
    supabase.rpc("saas_carrousel_public").then(({ data, error }) => { if (actif && !error && Array.isArray(data)) setCatalogue(data.filter((s) => s?.domaine && s?.nom)); }, () => {});
    return () => { actif = false; };
  }, []);
  const connexion = async (mode, vers, entree = null) => {
    // Explorer et le connecteur demandent un vrai compte (l'invité serait renvoyé vers le Studio).
    const nouveau = mode === "signup" && !vers && !entree;
    try {
      if (nouveau) preparerInscriptionV1(localStorage);
      else localStorage.removeItem(CLE_INSCRIPTION_V1);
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
    nav(nouveau ? VERS_INSCRIPTION_V1 : vers ?? (mode === "login" ? "/connexion?mode=login" : "/connexion"));
  };
  const lancer = async (action) => {
    if (enCours.current) return;
    enCours.current = true; setOccupe(true); setErreur("");
    try { await action(); } catch { setErreur("Impossible d'ouvrir Bingoo! pour le moment. Réessaie dans un instant."); }
    finally { enCours.current = false; setOccupe(false); }
  };
  const envoyer = () => {
    if (modeEntree === "inspiration") { setParcours(true); return; }
    const p = preparerEntreeV7(saisie, modeEntree);
    if (p.erreur) { setErreur(p.erreur); return; }
    lancer(() => connexion("signup", p.vers, p));
  };
  const explorer = () => setParcours(true);
  const poursuivre = (texte, type) => { const p = preparerEntreeV7(texte, type); if (p.erreur) { setErreur(p.erreur); return; } setParcours(false); lancer(() => connexion("signup", p.vers, p)); };
  const amorcer = (texte) => { setChoix(null); setSaisie(texte); setErreur(""); zone.current?.focus(); zone.current?.scrollIntoView({ block: "center" }); };
  const modes = [["idee", "Mon idée"], ["adresse", "Un SaaS"], ["inspiration", "Inspire-moi"]];
  const placeholder = choix === "adresse" ? "Ex. redak.io" : choix === "inspiration" ? "Ex. Des idées pour les indépendants…" : "Décris ton idée ou colle le lien d’un SaaS…";
  const action = modeEntree === "adresse" ? "Voir la fiche" : modeEntree === "inspiration" ? (saisie.trim() ? "Trouver des idées" : "Découvrir les idées") : "Commencer";
  return (
    <div className="bingoo-sky-page bingoo-night-page relative isolate min-h-screen text-[#0B1B33]">
      <CielNuit />
      <main className="mx-auto max-w-[1440px] px-3 pt-3 sm:px-5 sm:pt-5">
        <section className="relative text-white">
          <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-3 gap-y-3 px-4 py-4 sm:px-8 sm:py-5">
            <Link to="/" aria-label="Bingoo!, accueil" className="flex shrink-0 items-center"><Logo inverse height={48} /></Link>
            <nav aria-label="Navigation principale" className="order-3 flex w-full items-center justify-center gap-4 text-[14px] font-medium sm:order-none sm:w-auto sm:gap-6">
              <button type="button" disabled={occupe} onClick={explorer} className="py-2 hover:underline underline-offset-4">Explorer</button>
              <button type="button" onClick={() => document.getElementById("parcours-v7")?.scrollIntoView({ block: "start" })} className="py-2 hover:underline underline-offset-4">Exemples</button>
              <button type="button" onClick={() => setOffres(true)} className="py-2 hover:underline underline-offset-4">Tarifs</button>
            </nav>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("login"))} className="rounded-full border border-white/55 bg-[#0B1B33]/20 px-3 py-2.5 text-[13px] font-semibold hover:bg-[#0B1B33]/45 sm:px-4">Se connecter</button>
              <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("signup"))} className="hidden rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0B1B33] hover:bg-[#E9F4FF] lg:inline-flex">Inscription gratuite</button>
            </div>
          </header>
          <div className="mx-auto flex w-full max-w-[1340px] flex-col items-center px-4 pb-9 pt-6 text-center sm:px-8 sm:pb-14 sm:pt-12 lg:pt-16">
            <p className="mb-4 text-[15px] font-medium text-[#E4F3FF] sm:text-[17px]">Des SaaS qui gagnent de l’argent, que Bingoo sait construire</p>
            <h1 className="mx-auto max-w-[1000px] text-[clamp(30px,5.4vw,72px)] font-bold leading-[1.02] tracking-[-.065em] text-white" style={{fontFamily:"Arial, Helvetica, sans-serif",textWrap:"balance"}}>
              Crée ta version d’un <span>business qui marche déjà.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[1060px] text-[16px] leading-[1.6] text-white sm:mt-6 sm:text-[19px]">Trouve ton idée, crée ton SaaS avec l’IA ou confie-le à Bingoo, puis prépare tes pubs.</p>
            <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("signup"))} className="bingoo-night-cta mt-8 inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#0B1B33] px-8 py-4 text-lg font-semibold text-white shadow-xl transition hover:bg-[#243D5E] disabled:opacity-60">Commencer gratuitement <Ico d={I.fleche} /></button>
            {erreur && <p role="alert" className="mt-3 rounded-xl bg-white px-4 py-2 text-[14px] text-red-800">{erreur}</p>}

          </div>
        </section>
        <AffichesSaas catalogue={catalogue} occupe={occupe} explorer={explorer}
          lancer={domaine => lancer(() => connexion("signup", VERS_EXPLORER, preparerEntreeV7(domaine, "adresse")))} />
        <details className="mx-auto mb-10 max-w-2xl rounded-2xl bg-white/90 px-5 py-4">
          <summary className="cursor-pointer font-semibold">Comment ça marche ?</summary>
          <p className="mt-3 text-sm leading-relaxed">Découvre une opportunité adaptée à ton profil. Premium permet de lancer la construction de ton propre SaaS, de préparer ton acquisition et de vérifier ton produit avant de le publier.</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-[#0B579B]">
            <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("signup", "/explorer/connecteur"))}>Découvrir le connecteur</button>
            <Link to="/realisations">Voir les réalisations</Link>
          </div>
        </details>
      </main>
      <footer className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-[#C7D9EC] px-5 py-6 text-[13px] text-[#43546C]">
        <Link to="/conditions" className="hover:underline">Conditions</Link><Link to="/confidentialite" className="hover:underline">Confidentialité</Link><Link to="/mentions-legales" className="hover:underline">Mentions légales</Link><a href="mailto:bingoo@maisonravita.fr" className="hover:underline">Aide</a>
        <button type="button" onClick={() => setOffres(true)} className="hover:underline">Offres et tarifs</button>
      </footer>
      {parcours && <ParcoursV7 initial={saisie} onClose={() => setParcours(false)} onExplore={texte => poursuivre(texte, "inspiration")} onIdea={texte => poursuivre(texte, "idee")} />}
      {offres && <Offres onClose={() => setOffres(false)} onInscription={() => lancer(() => connexion("signup"))} />}
    </div>
  );
}

// Les deux offres Bingoo, en fenêtre
function Offres({ onClose, onInscription }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#0B1B33]/40 p-3 backdrop-blur-sm sm:p-6" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label="Offres et tarifs" className="mx-auto mt-[3vh] w-full max-w-[820px] rounded-[26px] bg-white p-5 shadow-[0_30px_80px_-20px_rgba(0,20,60,.5)] sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div><h2 className="text-[28px] font-medium tracking-[-.03em] text-[#0D0D0D] sm:text-[34px]">Choisis ton offre</h2><p className="mt-1 text-[14.5px] text-[#5D5D5D]">Découvre ton projet gratuitement, puis lance-le avec Premium.</p></div>
          <button onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#3D3D3D] hover:bg-[#F1F4F8]">✕</button>
        </div>
        <GrilleOffres onChoisir={() => onInscription()} />
      </div>
    </div>
  );
}

