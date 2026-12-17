import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import AffichesSaas from "../components/AffichesSaas";
import Logo from "../components/Logo";
import GrilleOffres from "../components/GrilleOffres";
import { CLE_DEPART_V7, CLE_CHAT_VISITEUR, intentionV7, preparerEntreeV7, enregistrerEntreeV7, VERS_EXPLORER, CLE_INSCRIPTION_V1, VERS_INSCRIPTION_V1, preparerInscriptionV1 } from "../lib/entreeV7";

// Accueil public V7 : la saisie est conservée jusqu’au compte, sans analyse automatique.
// Les deux fonds historiques de Bingoo!, enregistrés localement pour un premier affichage fiable.
// Les fonds sont peints sur des calques dédiés : on anime le décor, jamais le contenu.
const SUGGESTIONS = ["Un logiciel de réservation pour les coiffeurs", "Un CRM pour les indépendants", "Un outil de gestion de stock"];
const CTA = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0B1B33] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[#243D5E] disabled:opacity-60";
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
  const [revenus, setRevenus] = useState(() => new Map([["adspirer.com",{"label":"54 684 $ · MRR","courbe":[{"m":"2026-02","v":1073},{"m":"2026-03","v":21553},{"m":"2026-04","v":36411},{"m":"2026-05","v":56108},{"m":"2026-06","v":68747}],"croissance":"+30.0%","date":"2026-12-01T03:30:09.515Z"}],["deeplead.io",{"label":"37 363 $ · MRR","courbe":[{"m":"2026-02","v":7042},{"m":"2026-03","v":8139},{"m":"2026-04","v":7074},{"m":"2026-05","v":4839},{"m":"2026-06","v":5401},{"m":"2026-07","v":7050},{"m":"2026-08","v":6369},{"m":"2026-09","v":5830},{"m":"2026-10","v":18356},{"m":"2026-11","v":47730},{"m":"2026-12","v":545}],"croissance":"+89.1%","date":"2026-12-01T08:30:08.017Z"}],["llmgateway.io",{"label":"78 764 $ · MRR","courbe":[{"m":"2025-12","v":46674},{"m":"2026-01","v":57994},{"m":"2026-02","v":76940},{"m":"2026-03","v":63548},{"m":"2026-04","v":85742},{"m":"2026-05","v":92675},{"m":"2026-06","v":101431},{"m":"2026-07","v":161592},{"m":"2026-08","v":249922},{"m":"2026-09","v":51265}],"croissance":"+22.5%","date":"2026-12-01T11:00:21.632Z"}],["plugkit.co",{"label":"13 985 $ · MRR","courbe":[{"m":"2026-09","v":629},{"m":"2026-10","v":4883},{"m":"2026-11","v":14103}],"croissance":"+160.0%","date":"2026-12-01T06:30:13.293Z"}],["postiz.com",{"label":"492 672 $ · MRR","courbe":[{"m":"2025-12","v":15785},{"m":"2026-01","v":18300},{"m":"2026-02","v":46019},{"m":"2026-03","v":82076},{"m":"2026-04","v":92964},{"m":"2026-05","v":117503},{"m":"2026-06","v":152041},{"m":"2026-07","v":178649},{"m":"2026-08","v":192599},{"m":"2026-09","v":247809},{"m":"2026-10","v":386321},{"m":"2026-11","v":546070}],"croissance":"+42.8%","date":"2026-12-01T03:30:09.369Z"}],["scalereach.ai",{"label":"6 822 $ · MRR","courbe":[{"m":"2026-03","v":18},{"m":"2026-04","v":44},{"m":"2026-05","v":70},{"m":"2026-06","v":22},{"m":"2026-08","v":12},{"m":"2026-09","v":15},{"m":"2026-10","v":847},{"m":"2026-11","v":16301}],"croissance":"+742.2%","date":"2026-12-01T15:15:07.870Z"}]]));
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
    supabase.rpc("saas_carrousel_public").then(({ data, error }) => {
      if (actif && !error && Array.isArray(data)) setRevenus(new Map(data.filter(s => s?.domaine).map(s => [s.domaine, { label: revenuVerifie(s), courbe: s.succes?.type === "revenu_verifie" ? s.succes.courbe : null, croissance: s.succes?.croissance_30j, date: s.succes?.verifie_at }])));
    }, () => {});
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
    <div className="bingoo-sky-page relative isolate min-h-screen text-[#0B1B33]">
      <style>{`@keyframes bingooContinuousSky { from { transform: translate3d(-4%, -2%, 0) scale(1.13); } to { transform: translate3d(4%, 2%, 0) scale(1.13); } } .bingoo-continuous-sky { animation: bingooContinuousSky 32s ease-in-out infinite alternate; } @media (prefers-reduced-motion: reduce) { .bingoo-continuous-sky { animation: none; } }`}</style>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#1765A9]">
        <div className="bingoo-continuous-sky absolute inset-0" style={{background:"url(/accueil/ciel-v7.webp) center / cover no-repeat"}} />
        <div className="absolute inset-0" style={{background:"linear-gradient(180deg,rgba(11,27,51,.42),rgba(11,27,51,.25) 45%,rgba(246,250,255,.55))"}} />
      </div>
      <main className="mx-auto max-w-[1440px] px-3 pt-3 sm:px-5 sm:pt-5">
        <section className="relative text-white">
          <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-3 gap-y-3 px-4 py-4 sm:px-8 sm:py-5">
            <Link to="/" aria-label="Bingoo!, accueil" className="flex shrink-0 items-center gap-2"><Logo height={36} /><span className="text-[21px] font-bold tracking-tight">Bingoo!</span></Link>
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
            <p className="mb-4 text-[15px] font-medium text-[#E4F3FF] sm:text-[17px]">{nb ? `${nb.toLocaleString("fr-FR")} SaaS et applications à explorer` : "Des idées de business à explorer"}</p>
            <h1 className="mx-auto max-w-[1260px] text-[clamp(39px,8.4vw,112px)] font-bold leading-[1.02] tracking-[-.065em] text-white" style={{fontFamily:"Arial, Helvetica, sans-serif",textWrap:"balance"}}>
              Crée ta version d’un <span>business qui marche déjà.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[1060px] text-[16px] leading-[1.6] text-white sm:mt-6 sm:text-[19px]">Trouve ton idée, crée ton SaaS avec l’IA ou confie-le à Bingoo, puis prépare tes pubs.</p>
            <button type="button" disabled={occupe} onClick={() => lancer(() => connexion("signup"))} className="mt-8 inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#0B1B33] px-8 py-4 text-lg font-semibold text-white shadow-xl transition hover:bg-[#243D5E] disabled:opacity-60">Commencer gratuitement <Ico d={I.fleche} /></button>
            {erreur && <p role="alert" className="mt-3 rounded-xl bg-white px-4 py-2 text-[14px] text-red-800">{erreur}</p>}
            <p className="mt-3 rounded-xl bg-[#0B1B33]/35 px-3 py-1.5 text-[13px] text-white">Découvre les business avec un compte gratuit.</p>

          </div>
        </section>
        <AffichesSaas revenus={revenus} occupe={occupe} explorer={explorer}
          lancer={domaine => lancer(() => connexion("signup", VERS_EXPLORER, preparerEntreeV7(domaine, "adresse")))} />
        <details className="mx-auto mb-10 max-w-2xl rounded-2xl bg-white/90 px-5 py-4">
          <summary className="cursor-pointer font-semibold">Comment ça marche ?</summary>
          <p className="mt-3 text-sm leading-relaxed">Choisis un SaaS pour étudier son marché dans Explorer. Avec ChatGPT ou Claude, adapte le concept à ta clientèle et construis ta version. Tu pourras ensuite préparer tes publicités avec Mingoo Ads. La construction par Bingoo Build et la diffusion automatique ne sont pas encore disponibles.</p>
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

