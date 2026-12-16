import Bienvenue, { BureauApercuV1 } from "./pages/Bienvenue";
import { estPayant } from "./lib/formules";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import { WsProvider, useWs } from "./lib/ws";
import { ToastProvider } from "./components/ui";
import Layout from "./components/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import Splash from "./components/Splash";
import Auth, { PasswordRecovery } from "./pages/Auth";
const Parametres = lazy(() => charger(() => import("./pages/Parametres")));
const Equipe = lazy(() => charger(() => import("./pages/Equipe")));
const Admin = lazy(() => charger(() => import("./pages/Admin")));
const Aide = lazy(() => charger(() => import("./pages/Aide")));
const Abonnement = lazy(() => charger(() => import("./pages/Abonnement")));
import Join, { JOIN_KEY } from "./pages/Join";
import Explorer from "./pages/Explorer";
const PublicRetrait = lazy(() => charger(() => import("./pages/PublicRetrait")));
import Landing from "./pages/Landing";
import MingooVisiteur from "./pages/MingooVisiteur";
const Realisations = lazy(() => import("./pages/Realisations"));
const DesignSystem = lazy(() => charger(() => import("./pages/DesignSystem")));
const RocketFerme = lazy(() => charger(() => import("./pages/RocketFerme")));
const PublicApp = lazy(() => charger(() => import("./pages/PublicApp")));
import { Conditions, Confidentialite, legalReady, MentionsLegales, Opposition } from "./pages/Legal";
import { supabase } from "./lib/supabase";
import { charger } from "./lib/charger";
import { EntreeInvite, EspaceInvite, EspaceDepart, departEnAttente, estInvite } from "./lib/invite";
import { CLE_INSCRIPTION_V1, inscriptionV1Demandee, lireDepartV7 } from "./lib/entreeV7";

function Gate() {
  const { session, list, ws } = useWs();
  const loc = useLocation();
  let inscriptionV1 = inscriptionV1Demandee(null, loc.pathname, loc.search);
  try { inscriptionV1 ||= inscriptionV1Demandee(localStorage, loc.pathname, loc.search); } catch { /* stockage indisponible */ }
  useEffect(() => {
    if (session && !estInvite(session) && ws?.onboarded) {
      try { localStorage.removeItem(CLE_INSCRIPTION_V1); } catch { /* stockage indisponible */ }
    }
  }, [session?.user?.id, ws?.id, ws?.onboarded]);
  useEffect(() => {
    if (!ws) return;
    const url = (window.location.origin + window.location.pathname).replace(/\/$/, "");
    if (ws.app_url !== url && /^https:/.test(url)) supabase.from("workspaces").update({ app_url: url }).eq("id", ws.id).then(() => {});
  }, [ws?.id, ws?.app_url]);
  if (loc.pathname === "/retrait") return <PublicRetrait />;
  if (loc.pathname === "/accueil") return <Landing />;
  // Toutes les réalisations (« Afficher plus » de l'accueil), dans l'allure de l'accueil
  if (loc.pathname === "/realisations") return <Suspense fallback={<Splash />}><Realisations /></Suspense>;
  // Le design system de Bingoo! : tous les composants communs, en vrai, en clair et en sombre
  if (loc.pathname === "/design-system") return <Suspense fallback={<Splash />}><DesignSystem /></Suspense>;
  // « Pas d'idée ? » : les SaaS qui marchent, en public (quelques-uns en clair, le reste flouté)
  // 7 déc. 2026 (Jean) : plus de moteur de recherche ni de bibliothèque de SaaS ; seule la construction reste
  if (loc.pathname === "/decouvrir") return <Navigate to="/" replace />;
  if (loc.pathname === "/rocket-ferme") return <Suspense fallback={<Splash />}><RocketFerme /></Suspense>;
  if (loc.pathname.startsWith("/app/")) return <PublicApp slug={loc.pathname.split("/")[2] ?? ""} />;
  if (loc.pathname === "/desabonne") return <div className="min-h-screen grid place-items-center bg-paper p-6 text-center"><div><p className="text-[22px] font-black">{new URLSearchParams(loc.search).get("ok") === "1" ? "C'est noté." : "Lien expiré."}</p><p className="mt-2 text-ink-soft">{new URLSearchParams(loc.search).get("ok") === "1" ? "Tu ne recevras plus les relances ni les annonces de cette application. Les e-mails liés à ton compte et à ton paiement restent envoyés." : "Ce lien de désinscription n'est plus valable."}</p></div></div>;
  if (loc.pathname === "/opposition") return <Opposition />;
  if (legalReady && loc.pathname === "/mentions-legales") return <MentionsLegales />;
  if (legalReady && loc.pathname === "/confidentialite") return <Confidentialite />;
  if (legalReady && loc.pathname === "/conditions") return <Conditions />;
  const jm = loc.pathname.match(/^\/rejoindre\/([0-9a-f-]{36})/i);
  if (jm) { try { localStorage.setItem(JOIN_KEY, jm[1]); } catch { /* stockage indisponible */ } }
  let pendingJoin = jm?.[1] ?? null;
  if (!pendingJoin) { try { pendingJoin = localStorage.getItem(JOIN_KEY); } catch { /* stockage indisponible */ } }
  if (session === undefined || (session && list === null)) {
    return <Splash />;
  }
  // Visiteur : la page d'accueil ; la connexion et l'inscription sont sur /connexion
  // Un visiteur déjà passé (session invité) qui revient sur bingoo.fr voit l'accueil, pas le questionnaire
  // 12 déc. 2026 (Jean) : sans compte, bingoo.fr s'ouvre sur Mingoo (comme ChatGPT déconnecté) ; la présentation reste sur /accueil
  if ((!session || estInvite(session)) && loc.pathname === "/" && !pendingJoin) return <MingooVisiteur />;
  // « Se connecter » depuis une visite sans compte : la page de connexion, sans recréer de session invité
  let veutConnexion = false; try { veutConnexion = localStorage.getItem("bingoo-connexion") === "1"; if (session && !estInvite(session)) localStorage.removeItem("bingoo-connexion"); } catch { /* stockage indisponible */ }
  if (!session && !pendingJoin && loc.pathname.startsWith("/explorer") && !veutConnexion) return <EntreeInvite repli={<Auth />} />;
  if (!session) return <Auth invited={!!pendingJoin} />;
  if (pendingJoin) return <Join token={pendingJoin} />;
  // Nouvelle inscription : le TrendTrack des SaaS (une question, l'adresse du SaaS)
  if (estInvite(session) && (!ws || !ws.onboarded)) return <EspaceInvite />;
  // Compte créé juste après avoir écrit une idée ou une adresse sur l'accueil : on file droit à la construction
  // L’inscription générique ouvre le parcours V1, même après confirmation par e-mail.
  const vers = !inscriptionV1 && (!ws || !ws.onboarded) ? departEnAttente() : null;
  if (vers) return <EspaceDepart vers={vers} />;
  if (!ws || !ws.onboarded) return <Bienvenue key={session.user.id} />;
  // Le nouveau mode gratuit est une vitrine. Les comptes existants non migrés gardent leur accès.
  const paidV1 = ["bingoo_pro", "bingoo_build"].includes(ws.plan) && ["active", "trialing", "past_due"].includes(ws.plan_status);
  const gestionCompteV1 = ["/reglages", "/aide"].includes(loc.pathname) || (loc.pathname === "/abonnement" && !!ws.stripe_customer);
  if (!estInvite(session) && ws.profile?.onboarding_v1?.version === 1 && !estPayant(ws) && !paidV1 && !gestionCompteV1)
    return <BureauApercuV1 key={ws.id + ":" + session.user.id} />;
  // Le lien de confirmation par e-mail peut revenir sur l'accueil même pour un compte
  // déjà préparé. Reprendre uniquement une entrée V7 valide et encore en attente.
  if (!inscriptionV1 && !estInvite(session) && ["/", "/connexion"].includes(loc.pathname)) {
    try { const depart = lireDepartV7(localStorage); if (depart) return <Navigate to={depart.vers} replace />; } catch { /* stockage indisponible */ }
  }
  return (
    <Layout>
      <ErrorBoundary resetKey={loc.pathname}>
      <Routes>
        <Route path="/" element={<Navigate to="/explorer/bureau" replace />} />
        {/* Retour de Google ou de Microsoft après connexion de la boîte (adresse fixée côté serveur) */}
        <Route path="/connexions" element={<RetourConnexion />} />
        <Route path="/reglages" element={<Parametres />} />
        <Route path="/equipe" element={<Equipe />} />
        <Route path="/explorer" element={<Explorer />} />
        <Route path="/explorer/:domaine" element={<Explorer />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/aide" element={<Aide />} />
        <Route path="/abonnement" element={<Abonnement />} />
        {/* Les pages de l'ancien Bingoo (prospection) ont été retirées : tout le reste renvoie vers son SaaS */}
        <Route path="*" element={<Navigate to="/explorer/bureau" replace />} />
      </Routes>
      </ErrorBoundary>
    </Layout>
  );
}

// Un nom de domaine qui n'est pas celui de Bingoo! : c'est le domaine d'un SaaS construit par Bingoo!, on n'affiche que lui
const HOTE = window.location.hostname;
const DOMAINE_APP = /(^|\.)maisonravita\.fr$|(^|\.)bingoo\.fr$|\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(HOTE) ? null : HOTE;

// Google et Microsoft renvoient vers #/connexions?gmail=… : on garde le message et on ouvre Intégrations
function RetourConnexion() {
  const { search } = useLocation();
  return <Navigate to={`/explorer/integrations${search}`} replace />;
}

export default function App() {
  if (DOMAINE_APP) return <Suspense fallback={<Splash />}><PublicApp domaine={DOMAINE_APP} /></Suspense>;
  return <AppBingoo />;
}
function AppBingoo() {
  // Lien « mot de passe oublié » : Supabase ouvre une session de récupération, on demande le nouveau mot de passe
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === "PASSWORD_RECOVERY") setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return <ToastProvider><WsProvider><Suspense fallback={<Splash />}><Gate /></Suspense>{recovery && <PasswordRecovery onDone={() => setRecovery(false)} />}</WsProvider></ToastProvider>;
}


