import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { demander } from "../lib/demander";
import { charger } from "../lib/charger";
import { indexChoisi } from "../lib/choix";
import ResultatsBingoo from "../components/ResultatsBingoo";
import ChoixFormule from "../components/ChoixFormule";
import { nomCanal, plan30, promptClaude } from "../lib/plan30";
import { ANGLES, BUDGETS, angleDe, enFrancais, kitDiffusion, methodesAcquisition, premiersClients, resumeFr, semaineClients } from "../lib/angle";
import { demanderCompte, estInvite } from "../lib/invite";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { Spinner, useToast } from "../components/ui";
import CompanyLogo from "../components/CompanyLogo";
import { LineChart } from "../components/Charts";
import { lazy, Suspense } from "react";
const Connecteur = lazy(() => import("./Connecteur"));
const IsoMonde = lazy(() => charger(() => import("../components/IsoMonde")));
import AppCadre, { API, blogApp, lienApp } from "../components/AppCadre";
const VideoPub = lazy(() => charger(() => import("../components/VideoPub")));
const Revelation = lazy(() => charger(() => import("./Revelation")));
const Modeles = lazy(() => charger(() => import("./Modeles")));
const MesProjets = lazy(() => charger(() => import("./MesProjets")));
const MonActivite = lazy(() => charger(() => import("./MonActivite")));
const ExplorerDecouverte = lazy(() => charger(() => import("./ExplorerDecouverte")));
const Bureau = lazy(() => charger(() => import("./Bureau")));
const Integrations = lazy(() => charger(() => import("./Integrations")));
const MingooPage = lazy(() => charger(() => import("./Mingoo")));
const MonSaas = lazy(() => charger(() => import("./MonSaas")));
const ApplisMobiles = lazy(() => charger(() => import("../components/ApplisMobiles")));
const IdeePage = lazy(() => charger(() => import("./Idee")));
const CopiePage = lazy(() => charger(() => import("./Copie")));
const MotionPage = lazy(() => charger(() => import("./Motion")));
const ValiderIdee = lazy(() => charger(() => import("../components/ValiderIdee")));
const MesFavoris = lazy(() => charger(() => import("../components/MesFavoris")));
import Favori from "../components/Favori";
import { CarteSaas } from "../components/Cartes";
import { cleIcone, iconePng } from "../lib/appIcone";
import AppTelephone from "../components/AppTelephone";
import { cx } from "../lib/utils";
import { lireQuestion } from "../lib/question";

// Explorer : la base de SaaS de Bingoo! (le « TrendTrack des SaaS »). Liste filtrable, puis fiche détaillée par logiciel.
// Toutes les informations sont lues sur les sites des logiciels eux-mêmes, avec l'adresse de la page et la date du relevé.
const HF = { fontFamily: "var(--font-titre)" };
export const CATEGORIES = ["CRM et ventes", "Prospection et emailing", "Marketing et SEO", "Réseaux sociaux et contenu", "Facturation et comptabilité", "Paie et RH", "Recrutement", "Gestion de projet", "Collaboration et documents", "Support client", "E-commerce", "Paiement et finance", "Juridique", "Immobilier", "Santé", "Éducation et formation", "Commerce et restauration", "Logistique et transport", "Développeurs et no-code", "Données et analytics", "Sécurité et conformité", "IA et automatisation", "Événements", "BTP et artisans", "Agences et freelances", "Autre"];
const PAYS_BASE = { FR: "France", BE: "Belgique", CH: "Suisse", DE: "Allemagne", ES: "Espagne", IT: "Italie", GB: "Royaume-Uni", NL: "Pays-Bas", PT: "Portugal", IE: "Irlande", SE: "Suède", DK: "Danemark", PL: "Pologne", AT: "Autriche", US: "États-Unis", CA: "Canada", AU: "Australie", IN: "Inde", IL: "Israël" };
// Tous les codes pays traduits en français (le navigateur connaît les noms), avec repli sur la liste de base
const nomsPays = (() => { try { return new Intl.DisplayNames(["fr"], { type: "region" }); } catch { return null; } })();
const PAYS = new Proxy(PAYS_BASE, { get: (o, k) => o[k] ?? (typeof k === "string" && /^[A-Z]{2}$/.test(k) ? (() => { try { const n = nomsPays?.of(k); return n && n !== k ? n : undefined; } catch { return undefined; } })() : undefined) });
const TOUS_PAYS = (() => { const L = "AD AE AL AM AO AR AT AU AZ BA BD BE BF BG BH BJ BO BR BY CA CD CG CH CI CL CM CN CO CR CY CZ DE DK DO DZ EC EE EG ES ET FI FR GA GB GE GH GN GR GT HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KR KW KZ LB LK LT LU LV LY MA MC MD ME MG MK ML MR MT MU MX MY MZ NE NG NI NL NO NZ OM PA PE PH PK PL PT PY QA RE RO RS RU RW SA SE SG SI SK SN TD TG TH TN TR TW TZ UA UG US UY UZ VE VN ZA".split(" "); return L.map((c) => [c, PAYS[c] ?? c]).sort((a, b) => a[1].localeCompare(b[1], "fr")); })();
const drapeau = (c) => c && /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map((x) => 127397 + x.charCodeAt(0))) : "";
const date = (d) => d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : null;
// Un revenu vérifié sous 100 $ par mois (ou à 0) est affiché tel quel, sans étoile ni couleur « succès »
// Étiquettes trop génériques pour aider à choisir (souvent reprises en anglais de TrustMRR)
const GENERIQUES = new Set(["saas", "ai", "ia", "b2b", "b2c", "startups", "startup", "web", "app", "apps", "tools", "productivity", "marketing", "content creation", "dev tools", "developer tools", "mobile apps", "other", "autre", "logiciel", "software"]);
const etiquettes = (s) => (s.tags ?? []).filter((t) => !GENERIQUES.has(String(t).toLowerCase()));
const preuveFaible = (su) => (su?.type === "revenu_verifie" && Number(su.montant ?? 0) < 1200) || /prévision|objectif|non réalisé/i.test(su?.preuve ?? "");
const TRIS = [["copiable", "Les plus faciles à lancer"], ["succes_montant", "Plus gros revenu prouvé"], ["score_croissance", "En croissance"], ["postes", "Qui recrutent le plus"], ["nouveaute", "Nouveautés récentes"], ["rang_web", "Les plus connus"], ["prix_entree_eur", "Prix d'entrée"], ["created_at", "Ajoutés récemment"]];
const PAGE = 48;
// Niveau de formule pour Explorer : 1 = Starter, 2 = Pro, 3 = Business (et anciennes formules, aperçu, fondateur)
// Pro (l'offre la plus haute en vente) a tout, export compris
const niv = (ws) => (ws?.plan === "explorer" || ws?.plan === "site" ? 1 : ws?.plan === "explorer_pro" ? 2 : 3);
function Verrou({ titre, texte, sombre = false }) {
  const nav = useNavigate();
  return (
    <section className={cx("rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3", sombre ? "bg-ink text-white" : "bg-white border border-line")}>
      <div><p className="font-bold">{titre}</p><p className={cx("text-[13.5px]", sombre ? "text-white/70" : "text-ink-soft")}>{texte}</p></div>
      <button onClick={() => nav("/abonnement")} className="shrink-0 rounded-xl bg-accent text-white px-5 py-2.5 font-bold hover:bg-accent-dark">Voir les offres</button>
    </section>
  );
}
// Prix d'entrée lisible : abonnement en €/mois, sinon prix à l'usage tel qu'affiché, sinon sur devis
const usage = (s) => s.prix_usage ?? (["usage", "commission"].includes(s.modele_prix) ? s.prix_affiche : null);
const prixCourt = (s) => s.prix_entree_eur != null ? `dès ${s.prix_entree_eur} €/mois` : usage(s) ? `à l'usage` : s.sur_devis ? "sur devis" : "prix non affiché";

export default function Explorer({ domaine: fixe }) {
  const { domaine } = useParams();
  const d = fixe ?? domaine;
  const { session, ws } = useWs();
  // Sans compte, on ne peut pas explorer Bingoo! : seul le parcours « Trouver mon SaaS » est ouvert
  // Galerie de modèles : ouverte à tous (l'invité crée son compte au moment de lancer)
  // « Construire mon idée » (page d'accueil) : l'aperçu gratuit est ouvert à tous, le compte est demandé au moment de construire
  if (d === "motion") return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><MotionPage /></Suspense>;
  if (d === "idee") return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><IdeePage /></Suspense>;
  if (d === "copie") return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><CopiePage /></Suspense>;
  if (d === "modeles") return <><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><Modeles /></Suspense></>;
  if (estInvite(session)) return <Navigate to="/explorer/idee" replace />;
  // Après le paiement : le flou disparaît, puis Bingoo! construit le SaaS choisi
  if (d === "revelation") return <Suspense fallback={null}><Revelation paramsDe={paramsDe} /></Suspense>;
  // L'espace de son SaaS : accueil, atelier (plein écran), premiers clients, vidéo pub, réglages, dossier
  // Mes projets : tous les projets du membre (gratuit ou payant), l'atelier s'ouvre sur celui qu'il choisit
  // 12 déc. 2026 : Mingoo, la conversation au centre de Bingoo!
  if (d === "mingoo" && ws) return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><MingooPage /></Suspense>;
  // 13 déc. 2026 (Jean) : le bureau, accueil de l'espace — tout sur un écran (lancer Mingoo, applications, activité)
  if (d === "decouvrir" && ws) return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><ExplorerDecouverte /></Suspense>;
  if (d === "bureau" && ws) return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><Bureau /></Suspense>;
  if (d === "activite" && ws) return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><MonActivite /></Suspense>;
  // 13 déc. 2026 (Jean) : la boîte mail et les connecteurs, ouverts à tout compte (gratuit compris)
  if (d === "integrations" && ws) return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><Integrations /></Suspense>;
  if (d === "projets" && ws) return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><MesProjets /></Suspense>;
  // L'espace d'un projet (gratuit ou payant : les limites de l'offre sont vérifiées par le serveur à chaque action)
  if (["mon-saas", "nouveau", "atelier", "clients", "methodes", "tiktok", "video", "reglages-saas", "dossier"].includes(d) && ws) return <Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><MonSaas page={d} /></Suspense>;
  // « Mon espace » d'un compte sans abonnement (un compte payé a son accueil de projet)
  if (d === "espace") return <Navigate to="/explorer/projets" replace />;
  // 7 déc. 2026 (Jean) : plus de moteur de recherche ni de bibliothèque de SaaS ; seule la construction reste
  if (!["lancer", "demande", "connecteur"].includes(d ?? "")) return <Navigate to="/explorer/projets" replace />;
  // Avant le paiement, avec un compte gratuit : explorer est ouvert (liste, niches, classement, ce qui monte, chiffres),
  // la fiche complète, les pubs, la veille et la construction sont réservées à l'abonnement
  if (ws && !estPaye(ws)) {
    if (!d) return <><Onglets actif="liste" /><Liste /></>;
    if (d === "favoris") return <><Onglets actif="favoris" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><MesFavoris /></Suspense></>;
    if (d === "valider") return <><Onglets actif="valider" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><ValiderIdee /></Suspense></>;
    if (d === "applis") return <><Onglets actif="applis" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><ApplisMobiles /></Suspense></>;
    if (["niches", "classement", "marche", "chiffres"].includes(d)) return <><Onglets actif={d} />{d === "niches" ? <Niches /> : d === "classement" ? <Classement /> : d === "marche" ? <Marche /> : <ChiffresSaas />}</>;
    if (d === "lancer") return <Navigate to="/abonnement" replace />;
    // 15 déc. 2026 : le dossier commun (V7) ouvre le connecteur, y compris en gratuit (la page dit elle-même ce qui demande une offre payante)
    if (d === "connecteur") return <><Onglets actif="connecteur" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><Connecteur /></Suspense></>;
    if (d.includes(".")) return <FicheApercu domaine={d} />;
    // Compte sans abonnement : son espace (« Mon espace ») (plus l'ancien questionnaire « Tu viens sur Bingoo! pour quoi ? »)
    if (d !== "trouver") return <Navigate to="/explorer/projets" replace />;
  }
  if (d === "favoris") return <><Onglets actif="favoris" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><MesFavoris /></Suspense></>;
  if (d === "valider") return <><Onglets actif="valider" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><ValiderIdee /></Suspense></>;
  if (d === "applis") return <><Onglets actif="applis" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><ApplisMobiles /></Suspense></>;
  if (d === "bouge") return <><Onglets actif="bouge" /><Fil /></>;
  if (d === "suivis") return <><Onglets actif="suivis" /><Suivis /></>;
  if (d === "marche") return <><Onglets actif="marche" /><Marche /></>;
  if (d === "lancer") return <Lancer />;
  if (d === "carte") return <><Onglets actif="carte" /><Carte /></>;
  if (d === "pubs") return <><Onglets actif="pubs" /><Pubs /></>;
  if (d === "idees") return <><Onglets actif="idees" /><Idees /></>;
  if (d === "createurs") return <><Onglets actif="createurs" /><Createurs /></>;
  if (d === "bourse") return <><Onglets actif="bourse" /><Bourse /></>;
  if (d === "racheter") return <><Onglets actif="racheter" /><Racheter /></>;
  if (d === "niches") return <><Onglets actif="niches" /><Niches /></>;
  if (d === "classement") return <><Onglets actif="classement" /><Classement /></>;
  if (d === "copier") return <><Onglets actif="copier" /><PageCopier /></>;
  if (d === "trouver") return <><Onglets actif="trouver" trouver /><TrouveTonSaas /></>;
  if (d === "vendre") return <><Onglets actif="vendre" /><AchatVente /></>;
  if (d === "demande") return <><Onglets actif="demande" /><DemandeBingoo /></>;
  if (d === "connecteur") return <><Onglets actif="connecteur" /><Suspense fallback={<div className="py-24 grid place-items-center"><Spinner /></div>}><Connecteur /></Suspense></>;
  if (d === "chiffres") return <><Onglets actif="chiffres" /><ChiffresSaas /></>;
  if (d === "comparer") return <Comparer />;
  return d ? <Fiche domaine={d} /> : <><Onglets actif="liste" /><Liste /></>;
}

// 6 entrées. Les pages marquées « cachée » restent ouvertes par lien mais ne s'affichent pas dans les sous-onglets
const RUBRIQUES = [
  ["Idées qui rapportent", [["liste", "Tous les SaaS", "/explorer"], ["trouver", "Trouver mon idée", "/explorer/trouver"], ["modeles", "Partir d'un modèle", "/explorer/modeles"], ["copier", "À lancer", "/explorer/copier"], ["niches", "Par niche", "/explorer/niches"], ["classement", "Classement", "/explorer/classement"], ["marche", "Ce qui monte", "/explorer/marche"], ["applis", "Applis mobiles", "/explorer/applis"],
    ["chiffres", "Chiffres d'un SaaS", "/explorer/chiffres", true], ["carte", "L'archipel", "/explorer/carte", true], ["idees", "Idées et réussites", "/explorer/idees", true], ["pubs", "Pubs et e-mails", "/explorer/pubs", true], ["suivis", "Mes suivis", "/explorer/suivis", true], ["bouge", "Ce qui a bougé", "/explorer/bouge", true], ["createurs", "Mes SaaS", "/explorer/createurs", true]]],
  ["Valider une idée", [["valider", "Valider une idée", "/explorer/valider"]]],
  ["Mes favoris", [["favoris", "Mes favoris", "/explorer/favoris"]]],
  ["Chercher avec Bingoo!", [["demande", "Chercher avec Bingoo!", "/explorer/demande"], ["connecteur", "Dans mon assistant (Claude, ChatGPT…)", "/explorer/connecteur"]]],
  ["Acheter / vendre", [["vendre", "À vendre", "/explorer/vendre"], ["bourse", "Construits sur Bingoo!", "/explorer/bourse", true], ["racheter", "SaaS qui s'endorment", "/explorer/racheter", true]]],
];
// Pages qui dépendent de contenus encore rares : cachées tant qu'elles sont vides (sauf si on y est)
let VIDES = null;
const chargerVides = () => VIDES ?? (VIDES = Promise.all([supabase.rpc("saas_bourse_liste"), supabase.rpc("saas_endormis", { p_categorie: null })]).then(([b, r]) => ({ bourse: !(b.data ?? []).length, racheter: !(r.data ?? []).length })).catch(() => ({})));
function Onglets({ actif, trouver }) {
  const nav = useNavigate();
  const [vides, setVides] = useState({});
  useEffect(() => { chargerVides().then(setVides); }, []);
  const { session: sess0, ws: ws0 } = useWs();
  const libre = !estInvite(sess0) && !estPaye(ws0);
  const RUBS = libre ? RUBRIQUES.filter(([l]) => ["Idées qui rapportent", "Valider une idée", "Mes favoris"].includes(l)).map(([l, pages]) => [l, l === "Idées qui rapportent" ? pages.filter(([k]) => ["liste", "trouver", "niches", "classement", "marche"].includes(k)) : pages]) : RUBRIQUES;
  const rub = RUBS.find(([, pages]) => pages.some(([k]) => k === actif)) ?? RUBS[0];
  const [guide, setGuide] = useState(guideActif);
  const [etape, setEtape] = useState(1);
  useEffect(() => { const f = (e) => setEtape(e.detail); window.addEventListener("bingoo-etape", f); return () => window.removeEventListener("bingoo-etape", f); }, []);
  const { session: sess, ws: wsO } = useWs();
  const invite = estInvite(sess);
  const avantPaiement = invite || !estPaye(wsO);
  if ((guide || avantPaiement) && trouver) return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line bg-white px-4 py-3">
        <span className="font-bold text-[14px]">Ton premier SaaS en 3 étapes</span>
        <ol className="flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-ink-soft">
          {["Réponds aux questions", "Choisis ton SaaS à succès", "Bingoo! construit ta version"].map((l, k) => <li key={l} className={cx(k + 1 === etape && "font-semibold text-ink", k + 1 < etape && "line-through")}>{k + 1}. {l}</li>)}
        </ol>
        {!avantPaiement && <button onClick={() => (finirGuide(), setGuide(false), nav("/explorer"))} className="ml-auto text-[13.5px] font-semibold text-accent-dark hover:underline">Voir tout Bingoo!</button>}
      </div>
    </div>
  );
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
      <div className="inline-flex max-w-full overflow-x-auto rounded-xl bg-white border border-line p-1">
        {RUBS.map(([l, pages]) => <Fragment key={l}><button onClick={() => nav(pages[0][2])} className={cx("shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-[14px] font-semibold transition", rub[0] === l ? "bg-ink text-white" : "text-ink-soft hover:text-ink")}>{l}</button></Fragment>)}
      </div>
      {rub[1].filter(([k, , , cachee]) => (!vides[k] && !cachee) || k === actif).length > 1 && (
        <div className="mt-2 flex gap-4 overflow-x-auto px-1 text-[13.5px]">
          {rub[1].filter(([k, , , cachee]) => (!vides[k] && !cachee) || k === actif).map(([k, l, to]) => <button key={k} onClick={() => nav(to)} className={cx("shrink-0 whitespace-nowrap border-b-2 pb-1 font-medium transition", actif === k ? "border-accent text-ink" : "border-transparent text-ink-soft hover:text-ink")}>{l}</button>)}
        </div>
      )}
    </div>
  );
}

const EV = {
  trafic_hausse: ["Gagne du trafic", "#15803D"], trafic_baisse: ["Perd du trafic", "#B91C1C"],
  prix_hausse: ["Hausse de prix", "#B91C1C"], prix_baisse: ["Baisse de prix", "#15803D"], gratuit_ajoute: ["Lance une version gratuite", "#15803D"], gratuit_retire: ["Retire sa version gratuite", "#B91C1C"],
  essai_change: ["Change son essai gratuit", "#92400E"], recrutement_hausse: ["Recrute davantage", "#15803D"], recrutement_baisse: ["Recrute moins", "#92400E"], recrute_debut: ["Commence à recruter", "#15803D"],
  recrute_fin: ["N'a plus d'offre d'emploi", "#92400E"], nouveaute: ["Publie une nouveauté", "#1765E8"], nouveau_saas: ["Entre dans la base", "#5B5D66"],
};
export function evTexte(e) {
  const [l, c] = EV[e.type] ?? [e.type, "#5B5D66"];
  const det = e.type === "nouveaute" ? "" : e.avant && e.apres ? ` : ${e.avant} → ${e.apres}` : e.apres ? ` : ${e.apres} poste${Number(e.apres) > 1 ? "s" : ""}` : e.avant ? ` (${e.avant} avant)` : "";
  return <span><span className="font-semibold" style={{ color: c }}>{l}</span>{det}</span>;
}

function Chip({ on, children, onClick }) {
  return <button type="button" onClick={onClick} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-medium transition", on ? "bg-ink text-white border-ink" : "bg-white border-line hover:border-ink-faint")}>{children}</button>;
}

function Liste({ copier: copierPage = false }) {
  const navDem = useNavigate();
  const [parcours] = useState(() => lirePar());
  // Première visite : on commence par les 3 questions (une seule fois)
  // 30 nov. 2026 (Jean) : « SaaS à succès » montre directement les SaaS qui marchent, plus de questionnaire au premier passage
  void guideActif; void navDem;
  const nav = useNavigate();
  const { ws } = useWs();
  // Affichage en cartes (par défaut) ou en tableau, gardé d'une visite à l'autre
  const [vue, setVueL] = useState(() => { try { return localStorage.getItem("bingoo-vue-liste") || "cartes"; } catch { return "cartes"; } });
  const choisirVue = (v) => { setVueL(v); try { localStorage.setItem("bingoo-vue-liste", v); } catch { /* stockage indisponible */ } };
  const toast = useToast();
  const loc = useLocation();
  const [toutesNiches, setToutesNiches] = useState(false);
  const [f, setF] = useState(() => { const p = new URLSearchParams(loc.search); return { q: "", categorie: p.get("categorie") ?? "", pays: p.get("pays") ?? "", prixMax: "", gratuit: false, recrute: false, actif: false, succes: p.get("succes") !== "0", copier: copierPage || p.get("copier") === "1", genre: p.get("genre") ?? "", tri: copierPage || p.get("copier") === "1" ? "copiable" : p.get("succes") === "1" ? "succes_montant" : "score_croissance", tag: p.get("tag") ?? "" }; });
  const [ia, setIa] = useState(null); // recherche par le sens : { q, termes, resultats }
  // Export CSV de la liste affichée (formule Business)
  const exporter = (liste) => {
    if (niv(ws) < 3) { toast("L'export est dans les offres Entrepreneur, Business et Max", "bad"); nav("/abonnement"); return; }
    const col = ["nom", "domaine", "categorie", "pays", "prix_entree_eur", "gratuit", "recrute", "postes", "nouveaute", "rang_web", "tags", "description"];
    const cel = (v) => { const t = Array.isArray(v) ? v.join(" | ") : v == null ? "" : String(v); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const csv = "\ufeff" + [col.join(";"), ...liste.map((r) => col.map((c) => cel(r[c])).join(";"))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `bingoo-saas-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  };
  const [iaBusy, setIaBusy] = useState(false);
  const [niches, setNiches] = useState([]);
  useEffect(() => { supabase.rpc("saas_niches", { cat: f.categorie || null }).then(({ data }) => setNiches(data ?? [])); }, [f.categorie]);
  const chercherIA = async () => {
    const q = f.q.trim(); if (q.length < 3) return;
    setIaBusy(true);
    try { const r = await fn("r/saas-recherche", { workspace_id: ws.id, q, categorie: f.categorie || null }); setIa({ q, ...r }); }
    catch (x) { toast(x.message, "bad"); } finally { setIaBusy(false); }
  };
  const [rows, setRows] = useState(null), [erreurListe, setErreurListe] = useState(false), [relire, setRelire] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [stats, setStats] = useState(null);
  const [ajout, setAjout] = useState("");
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState([]);
  const basculer = (d) => setSel((x) => x.includes(d) ? x.filter((y) => y !== d) : x.length >= 4 ? x : [...x, d]);
  const set = (k, v) => { setPage(0); setF((x) => ({ ...x, [k]: v })); };
  const vitrine = !!rows?.some((x) => x.vitrine || x.libre);

  useEffect(() => {
    let q = supabase.from("saas_liste").select("id, domaine, nom, categorie, description, pays, prix_entree_eur, prix_usage, gratuit, essai, sur_devis, recrute, postes, nouveaute, score_croissance, lu_at, tags, rang_web, succes, estimation, genre, copiable, copiable_raisons, preuve_ancienne, created_at, constructible, en_decollage, vitrine, image, cible, difficulte, libre", { count: "estimated" });
    if (f.tag) q = q.contains("tags", [f.tag]);
    if (f.q.trim()) q = q.or(`nom.ilike.%${f.q.trim().replace(/[%,()]/g, "")}%,domaine.ilike.%${f.q.trim().replace(/[%,()]/g, "")}%,description.ilike.%${f.q.trim().replace(/[%,()]/g, "")}%`);
    if (f.categorie) q = q.eq("categorie", f.categorie);
    if (f.pays) q = q.eq("pays", f.pays);
    if (f.prixMax) q = q.lte("prix_entree_eur", Number(f.prixMax));
    if (f.gratuit) q = q.eq("gratuit", true);
    if (f.recrute) q = q.eq("recrute", true);
    if (f.succes) q = q.eq("a_succes", true);
    if (f.decollage) q = q.eq("en_decollage", true);
    if (f.copier) q = q.gte("copiable", 60);
    // Filtres pour débutants (plan partie 5), lus dans les raisons calculées chaque nuit par la base
    if (f.seul) q = q.contains("copiable_raisons", ["Petite équipe"]).not("copiable_raisons", "cs", '{"Technologie que Bingoo! ne construit pas encore (vidéo, image, 3D, appli mobile, infrastructure…)"}').not("copiable_raisons", "cs", '{"Vente sur devis (cycle long)"}');
    if (f.sansPub) q = q.contains("copiable_raisons", ["Clients trouvés sans pub payante"]);
    if (f.franceVide) q = q.contains("copiable_raisons", ["Pas d'équivalent français repéré"]);
    if (f.genre) q = q.eq("genre", f.genre);
    if (f.actif) q = q.gte("nouveaute", new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10));
    if (f.copier || copierPage) q = q.order("constructible", { ascending: false, nullsFirst: false });
    if (f.tri === "copiable") q = q.order("copiable", { ascending: false, nullsFirst: false }).order("revenu_tri", { ascending: false, nullsFirst: false });
    else { const tri = !estPaye(ws) && ["score_croissance", "succes_montant", "rang_web"].includes(f.tri) ? "revenu_tri" : f.tri; q = q.order(tri, { ascending: tri === "prix_entree_eur" || tri === "rang_web", nullsFirst: false }).order("nom").range(page * PAGE, page * PAGE + PAGE - 1); }
    let vivant = true;
    // Base froide (premier passage de la journée) : la liste peut dépasser le délai ; on réessaie avant de dire qu'il n'y a rien
    // (2 déc. 2026 : « Aucun SaaS ne correspond » s'affichait avec « 27 067 résultats » au-dessus)
    const lire = (essai) => q.then(({ data, count, error }) => {
      if (!vivant) return;
      if (error && essai < 2) { setTimeout(() => vivant && lire(essai + 1), 800); return; }
      if (error) { setErreurListe(true); setRows([]); return; }
      setErreurListe(false); setRows(data ?? []); setTotal(count ?? 0);
    });
    lire(0);
    return () => { vivant = false; };
  }, [f, page, relire]);

  useEffect(() => {
    // Compté côté base : l'API ne renvoie jamais plus de 1 000 lignes, donc compter ici donnait un faux total
    supabase.rpc("saas_stats_entete").then(({ data }) => { if (data) setStats(data); });
  }, []);

  const ajouter = async (e) => {
    e.preventDefault(); if (!ajout.trim()) return; setBusy(true);
    try { const r = await fn("r/saas-add", { workspace_id: ws.id, url: ajout }); if (r.statut === "ok") nav(`/explorer/${r.domaine}`); else toast(r.statut === "pas_saas" ? "Ce site ne ressemble pas à un logiciel en ligne." : "Ce site n'a pas pu être lu pour l'instant.", "bad"); }
    catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] sm:text-[36px] font-black leading-tight tracking-tight" style={HF}>{copierPage ? "Ils gagnent déjà de l'argent. À toi de faire pareil." : f.succes ? "Les SaaS qui gagnent déjà de l'argent." : "Tous les SaaS et applis web, au même endroit."}</h1>
          {copierPage && <button onClick={() => navDem("/explorer/trouver")} className="mt-2 mb-1 inline-flex items-center gap-2 rounded-full bg-accent-soft text-accent-dark px-3.5 py-1.5 text-[13.5px] font-semibold hover:bg-accent-soft/70">{parcours?.etape === 3 ? "Mes SaaS sur mesure" : "Trouve le tien en quelques questions"} →</button>}
          {copierPage ? <p className="text-ink-soft text-[15px] max-w-3xl">Des SaaS au revenu prouvé, tenus par de petites équipes, avec un prix simple, et souvent sans équivalent en France. Choisis-en un, puis « Lancer ma version » : Bingoo! le construit à ton nom.</p> : <p className="text-ink-soft text-[15px]">{f.succes ? <>Revenus publiés par les SaaS eux-mêmes, souvent vérifiés chez leur outil de paiement. <button type="button" onClick={() => set("succes", false)} className="font-semibold text-ink underline">Voir tous les logiciels{stats ? ` (${stats.total.toLocaleString("fr-FR")})` : ""}</button></> : stats ? `${stats.total.toLocaleString("fr-FR")} logiciels suivis, dans ${stats.cats.length} catégories et ${stats.pays.length} pays` : "…"}</p>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (ajout.trim().length > 3) nav(`/explorer/chiffres?u=${encodeURIComponent(ajout.trim())}`); }} className="flex w-full sm:w-auto gap-2">
          <input value={ajout} onChange={(e) => setAjout(e.target.value)} placeholder="Combien gagne… (colle une adresse)" className="min-w-0 flex-1 sm:flex-none sm:w-64 rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-ink" />
          <button className="shrink-0 whitespace-nowrap rounded-xl bg-ink text-white px-4 py-2.5 text-[14px] font-semibold">Voir ses chiffres</button>
        </form>
      </div>


      <div className="mt-5 rounded-2xl bg-white border border-line p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <form onSubmit={(e) => { e.preventDefault(); chercherIA(); }} className="flex-1 min-w-full sm:min-w-[260px] flex rounded-xl border border-line focus-within:border-ink overflow-hidden">
            <input value={f.q} onChange={(e) => { set("q", e.target.value); setIa(null); }} placeholder="Un nom, ou ce que tu cherches : « relancer mes factures impayées »" className="flex-1 min-w-0 px-3 py-2.5 text-[14px] outline-none" />
            <button disabled={iaBusy || f.q.trim().length < 3} title="Recherche par le sens (français ou anglais)" className="shrink-0 px-3 text-[13px] font-semibold text-accent-dark hover:bg-accent-soft/40 disabled:opacity-40">{iaBusy ? "…" : "Recherche intelligente ↵"}</button>
          </form>
          <select value={f.categorie} onChange={(e) => set("categorie", e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] max-sm:w-full">
            <option value="">Toutes les catégories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={f.pays} onChange={(e) => set("pays", e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] max-sm:w-full">
            <option value="">Tous les pays</option>{(stats?.pays ?? []).map(([c, n]) => <option key={c} value={c}>{drapeau(c)} {PAYS[c] ?? c} ({n})</option>)}
          </select>
          <select value={f.prixMax} onChange={(e) => set("prixMax", e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] max-sm:w-full">
            <option value="">Tous les prix</option>{[10, 20, 50, 100, 200].map((p) => <option key={p} value={p}>Jusqu'à {p} €/mois</option>)}
          </select>
          <select value={f.tri} onChange={(e) => set("tri", e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] max-sm:w-full">
            {TRIS.map(([k, l]) => <option key={k} value={k}>Trier : {l}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex rounded-full border border-line bg-white p-0.5">{[["", "Tout"], ["saas", "SaaS"], ["app_web", "Applis web"]].map(([k, l]) => <button key={k || "tout"} type="button" onClick={() => set("genre", k)} className={cx("rounded-full px-3 py-1 text-[13px] font-medium transition", f.genre === k ? "bg-ink text-white" : "text-ink-soft hover:text-ink")}>{l}</button>)}</span>
          <Chip on={f.copier} onClick={() => setF((x) => ({ ...x, copier: !x.copier, tri: !x.copier ? "copiable" : (x.tri === "copiable" ? "score_croissance" : x.tri) }))}>Faciles à lancer</Chip>
          <Chip on={f.succes} onClick={() => setF((x) => ({ ...x, succes: !x.succes, decollage: false, tri: !x.succes ? "succes_montant" : (x.tri === "succes_montant" ? "score_croissance" : x.tri) }))}>SaaS à succès</Chip>
          <Chip on={f.decollage} onClick={() => setF((x) => ({ ...x, decollage: !x.decollage, succes: false, tri: !x.decollage ? "succes_montant" : x.tri }))}>En décollage</Chip>
          <Chip on={f.seul} onClick={() => set("seul", !f.seul)}>Lançable seul</Chip>
          <Chip on={f.sansPub} onClick={() => set("sansPub", !f.sansPub)}>Sans pub payante</Chip>
          <Chip on={f.franceVide} onClick={() => set("franceVide", !f.franceVide)}>Marché français vide</Chip>
          <Chip on={f.gratuit} onClick={() => set("gratuit", !f.gratuit)}>Version gratuite</Chip>
          <Chip on={f.recrute} onClick={() => set("recrute", !f.recrute)}>Recrutent</Chip>
          <Chip on={f.actif} onClick={() => set("actif", !f.actif)}>Nouveauté ce mois-ci</Chip>
          {f.categorie && <BoutonSuivre categorie={f.categorie} petit />}
        </div>
        {niches.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[12px] font-semibold text-ink-faint mr-1">Niches{f.categorie ? ` · ${f.categorie}` : ""} :</span>
            {niches.slice(0, toutesNiches ? 16 : 7).map((n) => <button key={n.tag} type="button" onClick={() => set("tag", f.tag === n.tag ? "" : n.tag)} className={cx("rounded-full px-2.5 py-1 text-[12.5px] transition", f.tag === n.tag ? "bg-accent text-white" : "bg-paper hover:bg-accent-soft/50")}>{n.tag} <span className="opacity-60 tnum">{n.n}</span></button>)}
          {niches.length > 7 && <button type="button" onClick={() => setToutesNiches((v) => !v)} className="text-[12.5px] font-semibold text-ink-soft hover:text-ink px-1.5">{toutesNiches ? "Moins" : `+ ${Math.min(16, niches.length) - 7} autres`}</button>}
          </div>
        )}
      </div>

      {ia ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-ink-faint">{ia.resultats.length} résultat{ia.resultats.length > 1 ? "s" : ""} pour « {ia.q} » · cherché aussi :</span>
          {ia.termes.slice(0, 10).map((t) => <span key={t} className="rounded-md bg-paper px-2 py-0.5">{t}</span>)}
          {ia.categorie_suggeree && !f.categorie && <button onClick={() => { set("categorie", ia.categorie_suggeree); setIa(null); }} className="rounded-md border border-line bg-white px-2 py-0.5 hover:border-ink">Voir toute la catégorie {ia.categorie_suggeree}</button>}
          <button onClick={() => setIa(null)} className="underline text-ink-soft">Effacer</button>
        </div>
      ) : <div className="mt-4 flex items-center justify-between gap-2"><p className="text-[13px] text-ink-faint">{rows ? vitrine ? "Vitrine gratuite : les SaaS qui gagnent le plus" : (() => {
            // Le nombre renvoyé par la base est une estimation : sans filtre (ou avec seulement une catégorie ou un pays), on prend le compte exact de l'en-tête.
            const autres = f.tag || f.q.trim() || f.prixMax || f.gratuit || f.recrute || f.succes || f.decollage || f.copier || f.genre || f.actif;
            let n = total, exact = false;
            if (stats && !autres && !f.categorie && !f.pays) { n = stats.total; exact = true; }
            else if (stats && !autres && f.categorie && !f.pays) { const c = (stats.cats ?? []).find(([k]) => k === f.categorie); if (c) { n = c[1]; exact = true; } }
            else if (stats && !autres && f.pays && !f.categorie) { const c = (stats.pays ?? []).find(([k]) => k === f.pays); if (c) { n = c[1]; exact = true; } }
            return `${exact ? "" : "environ "}${n.toLocaleString("fr-FR")} résultat${n > 1 ? "s" : ""}`;
          })() : ""}{f.tag ? ` · niche « ${f.tag} »` : ""}</p>
        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-[12.5px] font-semibold">{[["cartes", "Cartes"], ["tableau", "Tableau"]].map(([k, l]) => <button key={k} onClick={() => choisirVue(k)} className={cx("rounded-md px-2.5 py-1", vue === k ? "bg-ink text-white" : "text-ink-soft hover:text-ink")}>{l}</button>)}</div>
          {rows?.length > 0 && !vitrine && <button onClick={() => exporter(rows)} className="text-[13px] font-semibold underline">Exporter (CSV)</button>}
        </div></div>}
      {(() => { const liste = ia ? ia.resultats : rows; return !liste ? <div className="py-20 grid place-items-center"><Spinner /></div> : !liste.length ? (
        erreurListe ? <p className="py-16 text-center text-ink-soft">La liste met plus de temps que prévu à charger. <button onClick={() => { setRows(null); setRelire((x) => x + 1); }} className="font-semibold text-ink underline">Réessayer</button></p>
        : <p className="py-16 text-center text-ink-soft">Aucun SaaS ne correspond. Élargis les filtres, ou ajoute le logiciel que tu cherches.</p>
      ) : vue === "cartes" ? (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {(vitrine ? liste.slice(0, 20) : liste).map((s) => <CarteSaas key={s.id ?? s.domaine} s={s} ouvrir={() => nav(`/explorer/${s.domaine}`)} debloquer={() => nav("/abonnement")} />)}
        </div>
      ) : (
        <div className="mt-2 rounded-2xl border border-line bg-white overflow-hidden">
          <div className="hidden lg:grid grid-cols-[28px_1fr_190px_110px_120px] gap-4 px-5 py-2 border-b border-line bg-paper/60 text-[11.5px] font-semibold text-ink-faint">
            <span /><span>Logiciel</span><span title="Revenus en dollars, tels que publiés par les SaaS ; prix convertis en euros">Revenu ($)</span><span>Prix (€)</span><span>Signaux</span>
          </div>
          {(vitrine ? liste.slice(0, 20) : liste).map((s, i) => {
            const faible = s.succes && (s.preuve_ancienne || preuveFaible(s.succes));
            return (
              s.vitrine ? <button key={s.id} onClick={() => nav("/abonnement")} className="relative block w-full border-b border-line last:border-0 px-4 sm:px-5 py-3.5 text-left hover:bg-paper/50">
                <span className="flex select-none items-center gap-3 blur-[6px]" aria-hidden><span className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-accent-soft to-[#E9E1FF]" /><span className="min-w-0 flex-1"><span className="block font-bold">{["Saasify Pro", "Bookeasy", "Flowmate", "Clientio", "Postwise", "Invoicely"][i % 6]}</span><span className="block text-[13.5px] text-ink-soft">Un logiciel qui encaisse déjà chaque mois, avec un prix simple.</span></span><span className="font-bold">12 400 $/mois</span></span>
                <span className="absolute inset-0 grid place-items-center"><span className="rounded-full bg-white px-4 py-1.5 text-[13px] font-bold shadow-sm">🔒 Débloquer · {s.categorie}</span></span>
              </button> :
              <div key={s.id} role="button" tabIndex={0} onClick={() => nav(`/explorer/${s.domaine}`)} onKeyDown={(e) => e.key === "Enter" && nav(`/explorer/${s.domaine}`)}
                className={cx("cursor-pointer grid grid-cols-[28px_1fr] lg:grid-cols-[28px_1fr_190px_110px_120px] gap-x-4 gap-y-2 px-4 sm:px-5 py-3.5 border-b border-line last:border-0 items-center hover:bg-paper/50", sel.includes(s.domaine) && "bg-accent-soft/30")}>
                <label onClick={(e) => e.stopPropagation()} title="Comparer" className="self-start pt-3 flex justify-center cursor-pointer"><input type="checkbox" checked={sel.includes(s.domaine)} onChange={() => basculer(s.domaine)} className="h-4 w-4 accent-[#15161A]" /></label>
                <div className="min-w-0 flex items-start gap-3">
                  <CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="w-10 h-10 shrink-0" pad="p-1.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold truncate">{s.nom} <span className="font-normal">{drapeau(s.pays)}</span> <span className="text-[12.5px] font-normal text-ink-faint">{s.categorie}</span></p>
                    {s.description ? <p className="text-[13.5px] text-ink-soft line-clamp-1">{s.description}</p> : <p className="text-[13px] text-ink-faint italic">Description en cours de lecture</p>}
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[11.5px]">
                      {s.copiable >= 60 && <span title={(s.copiable_raisons ?? []).join(" · ")} className="rounded-md bg-[#DCFCE7] text-[#166534] px-1.5 py-0.5 font-semibold">Facile à lancer {s.copiable}</span>}
                      {s.en_decollage && <span className="rounded-md bg-accent-soft text-accent-dark px-1.5 py-0.5 font-semibold">En décollage</span>}
                      {s.genre === "app_web" && <span className="rounded-md bg-[#E0E7FF] text-[#3730A3] px-1.5 py-0.5">Appli web</span>}
                      {s.constructible === false && <span className="text-ink-faint">version adaptée</span>}
                      {etiquettes(s).slice(0, 2).map((t) => <button key={t} type="button" onClick={(e) => { e.stopPropagation(); setIa(null); set("tag", t); }} className="text-ink-faint hover:text-accent-dark">#{t.replace(/\s+/g, "-")}</button>)}
                    </div>
                  </div>
                  <Favori id={s.id} nom={s.nom} />
                </div>
                <div className="col-start-2 lg:col-start-auto text-[13px] min-w-0">
                  {s.vitrine ? <Floute i={i} />
                    : s.succes ? <p title={s.succes.preuve} className={cx("line-clamp-2", faible ? "text-ink-faint" : "font-semibold text-[#78350F]")}>{faible ? "" : ""}{s.succes.preuve}</p>
                    : s.estimation ? <p className="text-ink-soft" title={s.estimation.methode === "trafic" ? "Estimation d'après le trafic du site : revenus publiés des SaaS au trafic comparable" : "Estimation d'après l'effectif officiel"}>≈ {montantCourt(s.estimation.bas)} à {montantCourt(s.estimation.haut)} / mois <span className="text-ink-faint">estimé</span></p>
                    : <p className="text-ink-faint">Non public</p>}
                </div>
                <div className="col-start-2 lg:col-start-auto text-[13px]">
                  <p className="font-semibold tnum">{prixCourt(s).replace(/^./, (c) => c.toUpperCase())}</p>
                  {(s.gratuit || s.essai) && <p className="text-[12px] text-ink-faint">{s.gratuit ? "Version gratuite" : "Essai gratuit"}</p>}
                </div>
                <div className="col-start-2 lg:col-start-auto flex flex-wrap gap-1 text-[11.5px]">
                  {s.recrute && <span className="rounded-md bg-[#DCFCE7] text-[#166534] px-1.5 py-0.5">Recrute{s.postes ? ` · ${s.postes}` : ""}</span>}
                  {s.nouveaute && Date.parse(s.nouveaute) > Date.now() - 30 * 864e5 && <span className="rounded-md bg-accent-soft text-accent-dark px-1.5 py-0.5">Nouveauté {date(s.nouveaute)}</span>}
                  {s.succes?.fonde && Date.parse(s.succes.fonde) > Date.now() - 183 * 864e5 && Number(s.succes.montant ?? 0) >= 1200 && <span className="rounded-md bg-accent text-white px-1.5 py-0.5 font-semibold">Lancé récemment</span>}
                  {s.score_croissance > 0 && <span title="Score de croissance (recrutement, nouveautés)" className="rounded-md bg-paper px-1.5 py-0.5 tnum">Croissance {s.score_croissance}</span>}
                </div>
              </div>
            );
          })}
        </div>
      ); })()}
      {vitrine && !ia && <VitrineFin reste={stats ? stats.total - Math.min(20, rows.length) : 0} />}
      {sel.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 rounded-2xl bg-ink text-white shadow-xl px-4 py-3 flex items-center gap-3">
          <span className="text-[14px]">{sel.length} SaaS sélectionné{sel.length > 1 ? "s" : ""} (4 au plus)</span>
          <button disabled={sel.length < 2} onClick={() => niv(ws) < 2 ? (toast("Comparer est dans les offres payantes", "bad"), nav("/abonnement")) : nav(`/explorer/comparer?d=${sel.join(",")}`)} className="rounded-lg bg-accent px-4 py-2 text-[14px] font-bold disabled:opacity-50">Comparer</button>
          <button onClick={() => setSel([])} className="text-[13px] text-white/70 hover:text-white">Effacer</button>
        </div>
      )}
      {!ia && !vitrine && total > PAGE && (
        <div className="mt-5 flex items-center justify-center gap-3 text-[14px]">
          <button disabled={!page} onClick={() => setPage(page - 1)} className="rounded-lg border border-line bg-white px-3 py-1.5 disabled:opacity-40">Précédent</button>
          <span className="tnum text-ink-soft">{page + 1} / {Math.ceil(total / PAGE)}</span>
          <button disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)} className="rounded-lg border border-line bg-white px-3 py-1.5 disabled:opacity-40">Suivant</button>
        </div>
      )}
    </div>
  );
}

const METHODE = [["affiliation", "Programme d'affiliation"], ["integrations", "Intégrations / marketplace"], ["outils_gratuits", "Outils gratuits"], ["comparatifs", "Pages comparatifs / alternatives"], ["producthunt", "Product Hunt"], ["g2", "Fiche G2"], ["capterra", "Fiche Capterra"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"], ["x", "X (Twitter)"]];

// Le délai et le budget pour lancer sa version : à la main (ordre de grandeur, développeur indépendant) contre Bingoo!
function LancerCout({ s, className }) {
  const jours = s.copiable >= 60 ? 25 : s.copiable >= 30 ? 45 : 70;
  const eur = (n) => `${Math.round(n / 1000).toLocaleString("fr-FR")} 000 €`;
  return (
    <div className={cx("grid sm:grid-cols-2 gap-3 max-w-2xl", className)}>
      <div className="rounded-xl border border-line bg-white px-4 py-3"><p className="text-[12.5px] text-ink-faint">La faire développer</p><p className="mt-0.5 text-[18px] font-black" style={HF}>≈ {Math.round(jours / 5)} semaines · {eur(jours * 400)}</p><p className="text-[12px] text-ink-faint">Ordre de grandeur : un développeur indépendant à 400 € par jour, sans compter le site, les paiements et la mise en ligne.</p></div>
      <div className="rounded-xl border-2 border-accent bg-accent-soft/40 px-4 py-3"><p className="text-[12.5px] text-accent-dark font-semibold">Avec Bingoo!</p><p className="mt-0.5 text-[18px] font-black" style={HF}>En ligne le jour même</p><p className="text-[12px] text-ink-soft">Ta version construite, ton site, les comptes de tes clients, l'abonnement avec ton Stripe : compris dans l'abonnement.</p></div>
    </div>
  );
}

// Compte gratuit : chiffres masqués côté serveur, on montre un montant flouté (faux) et un cadenas
const FAUX = ["12,4 k$", "48 k$", "7,9 k$", "23 k$", "105 k$", "31 k$"];
function Floute({ i = 0, suffixe = " / mois", className }) {
  return <span title="Débloque pour voir" className={cx("inline-flex items-center gap-1.5", className)}><span className="blur-[5px] select-none font-semibold text-[#78350F]" aria-hidden>{FAUX[i % FAUX.length]}{suffixe}</span><span aria-label="Verrouillé">🔒</span></span>;
}
function VitrineFin({ reste, quoi = "SaaS" }) {
  const nav = useNavigate();
  return (
    <div className="mt-4 rounded-2xl border-2 border-accent bg-accent-soft/40 p-5 sm:p-6 flex flex-wrap items-center gap-4">
      <div className="flex-1 min-w-[240px]">
        <p className="text-[19px] font-black leading-tight" style={HF}>{reste ? `Débloque les ${reste.toLocaleString("fr-FR")} autres ${quoi}` : `Débloque tous les ${quoi}`} et leurs revenus</p>
        <p className="mt-1 text-[13.5px] text-ink-soft">Revenus vérifiés, trafic, fiches complètes, pubs et clients. Et Bingoo! construit ta version et la met en ligne.</p>
      </div>
      <button onClick={() => nav("/abonnement")} className="rounded-xl bg-accent px-6 py-3 font-bold text-white hover:bg-accent-dark">Débloquer</button>
    </div>
  );
}

// La fiche d'un SaaS sans abonnement : ses chiffres publics (revenu, trafic, prix), le reste réservé à l'abonnement
function FicheApercu({ domaine }) {
  const nav = useNavigate();
  const [s, setS] = useState(undefined);
  useEffect(() => { supabase.from("saas_liste").select("domaine, nom, categorie, description, pays, prix_entree_eur, sur_devis, gratuit, rang_web, succes, estimation, copiable, vitrine").eq("domaine", domaine).maybeSingle().then(({ data }) => setS(data ?? null)); }, [domaine]);
  if (s === undefined) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  if (!s) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-ink-soft">Ce SaaS n'est pas dans Bingoo!. <button onClick={() => nav("/explorer")} className="underline">Retour à la liste</button></div>;
  const bloque = [["Ses fonctionnalités, écran par écran", "et ce que ta version reprendrait"], ["Ses prix et ses formules", "comparés aux concurrents"], ["Ses pubs et ses vidéos", "les angles qui lui amènent des clients"], ["Ses clients", "les entreprises qui l'utilisent, tes futurs prospects"], ["Sa croissance", "recrutements, nouveautés, évolution du trafic"], ["Lancer ta version", "Bingoo! la construit, la met en ligne et t'aide à vendre"]];
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
      <button onClick={() => nav("/explorer")} className="text-[13px] text-ink-soft hover:text-ink">← Tous les SaaS</button>
      <div className="mt-3 flex items-start gap-4">
        <CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="w-14 h-14 shrink-0" pad="p-2" />
        <div className="min-w-0"><h1 className="text-[34px] font-black leading-tight" style={HF}>{s.nom}</h1><p className="text-[14px] text-ink-soft">{s.categorie}{s.pays ? ` · ${s.pays}` : ""} · {s.domaine}</p></div>
      </div>
      {s.description && <p className="mt-3 max-w-3xl text-[15.5px] text-ink-soft">{s.description}</p>}
      <div className="mt-5 grid sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-line bg-white p-4"><p className="text-[12.5px] text-ink-faint">Revenu par mois</p><p className="mt-1 text-[22px] font-black tnum" style={HF}>{s.vitrine ? <Floute suffixe="" /> : s.succes?.montant ? montantCourt(s.succes.montant / 12) : s.estimation ? `${montantCourt(s.estimation.bas)} à ${montantCourt(s.estimation.haut)}` : "non connu"}</p><p className="text-[12px] text-ink-faint">{s.vitrine ? "débloque pour voir" : s.succes?.montant ? (s.succes.type === "revenu_verifie" ? "vérifié" : "publié") : s.estimation ? "estimé, fiabilité faible" : ""}</p></div>
        <div className="rounded-2xl border border-line bg-white p-4"><p className="text-[12.5px] text-ink-faint">Trafic</p><p className="mt-1 text-[22px] font-black tnum" style={HF}>{s.vitrine ? <Floute i={3} suffixe="" /> : s.rang_web ? `N° ${Number(s.rang_web).toLocaleString("fr-FR")}` : "faible"}</p><p className="text-[12px] text-ink-faint">{s.vitrine ? "débloque pour voir" : s.rang_web ? "classement mondial des sites" : "hors des 500 000 sites les plus visités"}</p></div>
        <div className="rounded-2xl border border-line bg-white p-4"><p className="text-[12.5px] text-ink-faint">Prix d'entrée</p><p className="mt-1 text-[22px] font-black tnum" style={HF}>{s.prix_entree_eur != null ? `${s.prix_entree_eur} €` : s.sur_devis ? "sur devis" : s.gratuit ? "gratuit" : "non affiché"}</p><p className="text-[12px] text-ink-faint">{s.prix_entree_eur != null ? "par mois" : ""}</p></div>
      </div>
      <h2 className="mt-6 text-[17px] font-bold">Lancer ta version de {s.nom}</h2>
      <LancerCout s={s} className="mt-2" />
      <section className="mt-5 rounded-3xl border border-line bg-white p-6">
        <h2 className="text-[20px] font-black" style={HF}>La fiche complète de {s.nom}</h2>
        <div className="mt-4 grid sm:grid-cols-2 gap-3">{bloque.map(([t, d]) => <div key={t} className="flex gap-3 rounded-xl bg-paper px-4 py-3"><span aria-hidden>🔒</span><div><p className="font-semibold text-[14.5px]">{t}</p><p className="text-[13px] text-ink-soft">{d}</p></div></div>)}</div>
        <div className="mt-5 flex flex-wrap items-center gap-3"><button onClick={() => nav("/abonnement")} className="rounded-xl bg-accent px-6 py-3 font-bold text-white hover:bg-accent-dark">Débloquer et lancer ma version</button><p className="text-[13px] text-ink-faint">Explorer reste gratuit. L'abonnement ouvre les fiches complètes et construit ton SaaS.</p></div>
      </section>
    </div>
  );
}

// Fiche au format « rapport » : à droite, l'image du produit, les chiffres clés et les actions
// Dossier de lancement (plan partie 5) : une page pour décider, écrite à partir des données de la fiche (2 crédits)
function DossierLancement({ s }) {
  const { ws } = useWs(); const toast = useToast();
  const cle = `bingoo-dossier:${s.id}`;
  const [d, setD] = useState(() => { try { return JSON.parse(localStorage.getItem(cle) || "null"); } catch { return null; } });
  const [ouvert, setOuvert] = useState(false), [busy, setBusy] = useState(false);
  const faire = async () => {
    if (!window.confirm("Préparer le dossier de lancement de " + s.nom + " ? Il coûte 50 crédits (rendus si ça échoue).")) return;
    setBusy(true);
    try { const r = await fn("r/dossier-saas", { workspace_id: ws.id, saas_id: s.id }); setD(r.dossier); setOuvert(true); try { localStorage.setItem(cle, JSON.stringify(r.dossier)); } catch { /* stockage plein */ } }
    catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };
  const bloc = (t, contenu) => contenu && (Array.isArray(contenu) ? contenu.length > 0 : true) && <section className="mt-5"><h3 className="text-[15px] font-bold">{t}</h3>{Array.isArray(contenu) ? <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14.5px]">{contenu.map((x, i) => <li key={i}>{typeof x === "string" ? x : <><b>{x.nom}</b> : {x.note}</>}</li>)}</ul> : <p className="mt-1.5 text-[14.5px] leading-relaxed">{contenu}</p>}</section>;
  return (
    <>
      <button onClick={() => (d ? setOuvert(true) : faire())} disabled={busy} className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-[14px] font-bold hover:border-ink/40 disabled:opacity-50">{busy ? "Préparation du dossier… (30 s)" : d ? "Voir mon dossier de lancement" : "Dossier de lancement · 50 crédits"}</button>
      {ouvert && d && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setOuvert(false)}>
          <div className="max-h-[88vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-6 text-ink" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3"><div><p className="text-[12px] font-bold uppercase tracking-wider text-accent-dark">Dossier de lancement</p><h2 className="text-[24px] font-black">Ta version de {d.saas?.nom}</h2><p className="text-[12px] text-ink-faint">Préparé le {new Date(d.at).toLocaleDateString("fr-FR")} à partir des données de la fiche. Un revenu vérifié n'est pas un bénéfice, et rien ne garantit le succès.</p></div><button onClick={() => setOuvert(false)} className="text-[22px] leading-none text-ink-faint" aria-label="Fermer">×</button></div>
            {bloc("En bref", d.verdict)}{bloc("Le marché", d.marche)}{bloc("Les concurrents", d.concurrents)}{bloc("Le prix à viser", d.prix)}{bloc("Ce que ta première version doit faire", d.fonctions)}{bloc("Tes 10 premiers clients", d.premiers_clients)}{bloc("Les risques", d.risques)}
            <div className="mt-6 flex flex-wrap gap-2"><button onClick={() => { const t = [`Dossier de lancement : ta version de ${d.saas?.nom}`, d.verdict, d.marche, ...(d.concurrents ?? []).map((c) => `- ${c.nom} : ${c.note}`), d.prix, ...(d.fonctions ?? []).map((x) => `- ${x}`), ...(d.premiers_clients ?? []).map((x) => `- ${x}`), ...(d.risques ?? []).map((x) => `- ${x}`)].filter(Boolean).join("\n\n"); navigator.clipboard?.writeText(t).then(() => toast("Dossier copié"), () => null); }} className="rounded-xl border border-line px-4 py-2 text-[14px] font-semibold">Copier le texte</button><button onClick={() => { localStorage.removeItem(cle); setD(null); setOuvert(false); }} className="rounded-xl px-4 py-2 text-[14px] font-semibold text-ink-faint">Effacer ce dossier</button></div>
          </div>
        </div>
      )}
    </>
  );
}

function RapportCote({ s, lancer }) {
  const [bad, setBad] = useState(false);
  const mrr = Number(s.succes?.mrr ?? 0) || Number(s.succes?.revenu_30j ?? 0) || (s.succes?.montant ? Number(s.succes.montant) / 12 : 0);
  const verifie = s.succes?.type === "revenu_verifie";
  const cible = /b2b|entreprise|professionnel|équipe|agence|commerç|business/i.test(s.cible ?? "") ? "B2B" : /b2c|particulier|grand public|consommateur|personnes|parents|étudiant/i.test(s.cible ?? "") ? "B2C" : null;
  return (
    <div className="w-full lg:w-[360px] shrink-0 rounded-2xl border border-line bg-white p-3">
      <div className="aspect-[16/10] overflow-hidden rounded-xl border border-line bg-paper">
        {s.image && !bad ? <img src={s.image} alt={`Aperçu de ${s.nom}`} onError={() => setBad(true)} className="h-full w-full object-cover object-top" />
          : <div className="grid h-full w-full place-items-center"><CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="w-20 h-20" pad="p-2.5" /></div>}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-paper py-2.5"><p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-faint">Revenu</p><p className="mt-0.5 font-black tnum text-[15px]">{mrr > 0 ? `${Math.round(mrr).toLocaleString("fr-FR")} $` : "—"}</p><p className="text-[10.5px] text-ink-faint">{mrr > 0 ? (verifie ? "vérifié / mois" : "public / mois") : "non public"}</p></div>
        <div className="rounded-xl bg-paper py-2.5"><p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-faint">Prix</p><p className="mt-0.5 font-black tnum text-[15px]">{s.prix_entree_eur != null ? `${s.prix_entree_eur} €` : s.gratuit ? "Gratuit" : "—"}</p><p className="text-[10.5px] text-ink-faint">{s.prix_entree_eur != null ? "dès, par mois" : s.sur_devis ? "sur devis" : "à l'entrée"}</p></div>
        <div className="rounded-xl bg-paper py-2.5" title="Estimation : 1 = un week-end en solo, 10 = plusieurs mois"><p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-faint">Difficulté</p><p className="mt-0.5 font-black tnum text-[15px]">{s.difficulte != null ? `${s.difficulte}/10` : "—"}</p><p className="text-[10.5px] text-ink-faint">estimée</p></div>
      </div>
      {(s.categorie || cible) && <div className="mt-2.5 flex flex-wrap gap-1.5">{s.categorie && <span className="rounded-full bg-accent/10 text-accent-dark px-2.5 py-1 text-[12px] font-semibold">{s.categorie}</span>}{cible && <span className="rounded-full bg-ink text-white px-2.5 py-1 text-[12px] font-semibold">{cible}</span>}</div>}
      {/* Ce que le chiffre veut dire, et la fraîcheur de la fiche (plan partie 5) */}
      {mrr > 0 && <p className="mt-2.5 rounded-lg bg-paper px-2.5 py-2 text-[12px] leading-snug text-ink-soft">{verifie ? "Revenu vérifié : ce que ce SaaS encaisse chaque mois, lu chez son outil de paiement." : "Revenu annoncé ou estimé, non vérifié."} Ce n'est pas son bénéfice, et ça ne garantit pas que ta version gagnera autant.</p>}
      {(s.trustmrr?.lu_at || s.lu_at) && <p className="mt-1.5 text-[11.5px] text-ink-faint">Fiche mise à jour le {new Date(s.trustmrr?.lu_at || s.lu_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>}
      <button onClick={lancer} className="mt-3 w-full rounded-xl bg-accent text-white px-4 py-3 text-[15px] font-bold hover:bg-accent-dark">Lancer ma version</button>
      <p className="mt-1.5 text-[11.5px] leading-snug text-ink-faint">Bingoo! part du logiciel déjà testé le plus proche, ajoute ce qui manque, et te dit franchement ce qui n'est pas couvert.</p>
      <DossierLancement s={s} />
      <button onClick={() => { window.location.hash = `#/explorer/connecteur?saas=${s.id}&nom=${encodeURIComponent(s.nom ?? "")}`; }} className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-[14px] font-bold hover:border-ink/40">Le faire avec ChatGPT ou Claude</button>
      <div className="mt-2 grid grid-cols-2 gap-2"><Favori grand id={s.id} nom={s.nom} className="w-full px-2" /><BoutonSuivre saasId={s.id} /></div>
      <a href={`https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=ALL&q=${encodeURIComponent(s.nom || s.domaine)}`} target="_blank" rel="noopener noreferrer" className="mt-2 block rounded-xl border border-line bg-white px-3 py-2.5 text-center text-[13.5px] font-semibold hover:border-ink">Voir ses pubs Facebook et Instagram ↗</a>
    </div>
  );
}

function Fiche({ domaine }) {
  const nav = useNavigate();
  const { ws } = useWs();
  const toast = useToast();
  const [s, setS] = useState(undefined);
  const [rel, setRel] = useState([]);
  const [ev, setEv] = useState([]);
  const [sim, setSim] = useState([]);
  const [limite, setLimite] = useState(null);
  const [quota, setQuota] = useState(null);
  const [hist, setHist] = useState(null);
  const [pubs, setPubs] = useState([]);
  const [noto, setNoto] = useState([]);
  const [mails, setMails] = useState([]);
  const [dort, setDort] = useState(null);
  useEffect(() => {
    setS(undefined); setLimite(null); setDort(null);
    supabase.rpc("saas_endormi_de", { p_domaine: domaine }).then(({ data }) => setDort(data ?? null));
    supabase.rpc("saas_fiche", { ws: ws.id, d: domaine }).then(async ({ data, error }) => {
      if (error || !data) { setS(null); return; }
      if (data.limite) { setLimite(data); setS(null); return; }
      setS(data.saas); setRel(data.releves ?? []); setEv(data.evenements ?? []); setQuota(data.max ? { vues: data.vues, max: data.max } : null); setHist(data.histoire ?? null);
      // L'histoire (chiffres publics, levées) se cherche à la demande, sur un clic : elle utilise l'IA
      supabase.rpc("saas_pubs_de", { ws: ws.id, d: domaine }).then(({ data: p }) => setPubs(p ?? []));
      supabase.rpc("saas_notoriete_de", { ws: ws.id, d: domaine }).then(({ data: n }) => setNoto(n ?? []));
      supabase.rpc("saas_emails_de", { ws: ws.id, d: domaine }).then(({ data: e }) => setMails(e ?? []));
      const { data: o } = await supabase.from("saas_liste").select("id, domaine, nom, pays, prix_entree_eur, prix_usage, sur_devis, score_croissance").eq("categorie", data.saas.categorie).neq("id", data.saas.id).order("score_croissance", { ascending: false, nullsFirst: false }).limit(6);
      setSim(o ?? []);
    });
  }, [domaine, ws.id]);
  const prixPts = useMemo(() => rel.filter((r) => r.prix_entree_eur != null).map((r) => ({ v: r.prix_entree_eur, label: new Date(r.at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) })), [rel]);
  const postesPts = useMemo(() => rel.filter((r) => r.postes != null).map((r) => ({ v: r.postes, label: new Date(r.at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) })), [rel]);
  if (s === undefined) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  if (limite) return (
    <div className="max-w-xl mx-auto px-6 py-16 text-center">
      {limite.max ? <>
      <p className="text-[13px] font-bold uppercase tracking-wide text-accent-dark">Limite de la semaine atteinte</p>
      <h1 className="mt-2 text-[28px] font-black leading-tight" style={HF}>Tu as ouvert {limite.max} fiches SaaS cette semaine.</h1>
      <p className="mt-2 text-ink-soft">La fiche de {limite.nom} se débloque avec la formule supérieure, ou la semaine prochaine. La liste et les filtres restent illimités.</p>
      </> : <>
      <p className="text-[13px] font-bold uppercase tracking-wide text-accent-dark">Fiche complète</p>
      <h1 className="mt-2 text-[28px] font-black leading-tight" style={HF}>Débloque la fiche de {limite.nom}</h1>
      <p className="mt-2 text-ink-soft">Historique des prix, pubs en cours, emails envoyés à leurs clients, notoriété et comment ils ont trouvé leurs premiers clients. La liste, les classements et les filtres restent gratuits.</p>
      </>}
      <div className="mt-6 flex justify-center gap-2"><button onClick={() => nav("/abonnement")} className="rounded-xl bg-accent text-white px-5 py-3 font-bold">Voir les formules</button><button onClick={() => nav("/explorer")} className="rounded-xl border border-line bg-white px-5 py-3 font-semibold">Retour à Explorer</button></div>
    </div>
  );
  if (!s) return <div className="max-w-3xl mx-auto px-6 py-16 text-center"><p className="text-ink-soft">Ce SaaS n'est pas (encore) dans la base.</p><button onClick={() => nav("/explorer")} className="mt-4 underline">Retour à Explorer</button></div>;
  const m = s.methode ?? {};
  const canaux = METHODE.filter(([k]) => m[k]);
  const lien = (u, t) => u ? <a href={u} target="_blank" rel="noopener noreferrer" className="underline decoration-line hover:decoration-ink">{t}</a> : t;
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <button onClick={() => nav("/explorer")} className="text-[13.5px] text-ink-soft hover:text-ink">← Explorer</button>
      <div className="mt-3 flex flex-wrap lg:flex-nowrap items-start gap-5">
        <CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="w-16 h-16" pad="p-2" />
        <div className="flex-1 min-w-[240px]">
          <h1 className="text-[30px] font-black leading-tight tracking-tight" style={HF}>{s.nom} <span className="text-[22px]">{drapeau(s.pays)}</span></h1>
          <p className="text-ink-soft">{s.categorie} · <a href={`https://${s.domaine}`} target="_blank" rel="noopener noreferrer" className="underline">{s.domaine}</a>{s.pays ? ` · ${PAYS[s.pays] ?? s.pays}` : ""}</p>
          <p className="mt-2 text-[15.5px] max-w-2xl">{resumeFr({ ...s, audience: s.trustmrr?.audience })}</p>
          {!enFrancais(s) && s.description && <p lang="en" className="mt-1 text-[13px] text-ink-faint max-w-2xl">Sur son site : {s.description}</p>}
          {s.succes && <p className={cx("mt-3 inline-flex flex-wrap items-center gap-x-2 rounded-xl px-3.5 py-2 text-[14px]", preuveFaible(s.succes) ? "bg-paper text-ink-soft" : "bg-[#FEF3C7] text-[#78350F]")}><b>{s.succes.annee && s.succes.annee < new Date().getFullYear() - 4 ? "Ancien chiffre :" : preuveFaible(s.succes) ? (s.succes.type === "revenu_verifie" ? "Revenu vérifié :" : "Chiffre non prouvé :") : Number(s.succes.montant ?? 0) < 12000 && s.succes.type === "revenu_verifie" ? "En décollage :" : "Preuve de succès :"}</b> {preuveSansCroissance(s.succes.preuve)}{croissanceDe(s) != null ? ` (${pct30(croissanceDe(s))} en 30 jours)` : ""}{s.succes.source && <a href={s.succes.source} target="_blank" rel="noopener noreferrer" className="underline text-[12.5px] opacity-80">source</a>}</p>}
          {s.copiable != null && (
            <div className={cx("mt-3 rounded-xl border px-3.5 py-2.5 max-w-2xl", s.copiable >= 60 ? "border-[#BBF7D0] bg-[#F0FDF4]" : "border-line bg-white")}>
              <p className="text-[14px]"><b>{s.copiable >= 60 ? "Bon modèle à lancer" : s.copiable >= 30 ? "À lancer avec un angle précis" : "Difficile à lancer tel quel"}</b> <span className="text-ink-faint tnum">· {s.copiable}/100</span></p>
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12.5px] text-ink-soft">{(s.copiable_raisons ?? []).map((r) => /^En croissance \(/.test(r) ? (croissanceDe(s) > 0 ? `En croissance (${pct30(croissanceDe(s))} en 30 jours)` : null) : raisonFr(r)).filter(Boolean).map((r) => <li key={r}>{/Géant|Grosse|devis|Pas encore de revenu|très faible/.test(r) ? "–" : "✓"} {r}</li>)}</ul>
            </div>
          )}
          <LancerCout s={s} className="mt-3" />
          {(s.succes?.fondateurs ?? []).length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2"><span className="text-[12.5px] font-semibold text-ink-faint">Fondé par</span>{s.succes.fondateurs.map((f) => <Fondateur key={f.lien} f={f} grand />)}</div>
          )}
          {!s.succes && s.estimation && <p className="mt-3 inline-flex flex-wrap items-center gap-x-2 rounded-xl bg-paper px-3.5 py-2 text-[14px] text-ink-soft"><b className="text-ink">Revenu estimé :</b> {montantCourt(s.estimation.bas)} à {montantCourt(s.estimation.haut)} par mois <span className="text-[12.5px] text-ink-faint">{s.estimation.methode === "trafic" ? `(d'après son trafic, N° ${Number(s.estimation.rang).toLocaleString("fr-FR")} mondial : revenus publiés de ${s.estimation.comparables} SaaS au trafic comparable. Fiabilité faible, mesuré le ${new Date(s.estimation.calcule_at).toLocaleDateString("fr-FR")})` : `(d'après l'effectif officiel, ${s.estimation.effectif} : 80 000 à 180 000 € par salarié et par an)`}</span></p>}
          {s.entreprise?.nom && !s.entreprise.refus && <p className="mt-2 text-[13px] text-ink-soft">Société : <b>{s.entreprise.nom}</b>{s.entreprise.creation ? ` · créée en ${s.entreprise.creation.slice(0, 4)}` : ""}{s.entreprise.effectif ? ` · ${s.entreprise.effectif.libelle}` : ""}{s.entreprise.ca ? ` · CA ${s.entreprise.annee} : ${(s.entreprise.ca / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M€` : ""}{s.entreprise.resultat != null && s.entreprise.ca ? ` · résultat : ${(s.entreprise.resultat / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M€` : ""} · <a href={s.entreprise.source} target="_blank" rel="noopener noreferrer" className="underline">annuaire officiel</a></p>}
          {(s.succes?.courbe ?? []).filter((x) => x.m !== new Date().toISOString().slice(0, 7)).length > 2 && (
            <div className="mt-3 max-w-md rounded-xl border border-line bg-white px-4 py-3">
              <div className="flex items-baseline justify-between text-[12.5px]"><b>Revenu vérifié, mois par mois</b><span className="text-ink-faint">{s.succes.abonnements ? `${s.succes.abonnements.toLocaleString("fr-FR")} abonnés · ` : ""}{s.succes.fonde ? `créé en ${s.succes.fonde.slice(0, 4)}` : ""}</span></div>
              <div className="mt-2"><Sparkline pts={s.succes.courbe.filter((x) => x.m !== new Date().toISOString().slice(0, 7)).map((x) => ({ n: x.v }))} h={56} /></div>
              <div className="flex justify-between text-[11.5px] text-ink-faint tnum"><span>{s.succes.courbe[0].m}</span><span>{s.succes.courbe.filter((x) => x.m !== new Date().toISOString().slice(0, 7)).at(-1).m}</span></div>
            </div>
          )}
          {etiquettes(s).length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{etiquettes(s).map((t) => <span key={t} className="rounded-full bg-paper px-2.5 py-1 text-[12.5px]">{t}</span>)}</div>}
        </div>
        <RapportCote s={s} lancer={() => nav(`/explorer/lancer?d=${s.domaine}`)} />
      </div>

      {s.trustmrr && <BlocTrustmrr s={s} />}
      {!s.lu_at && s.succes?.source?.includes("trustmrr.com") ? <FicheTrustmrr s={s} /> : (<>
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["Prix d'entrée", s.prix_entree_eur != null ? `${s.prix_entree_eur} €/mois` : usage(s) ? "À l'usage" : s.sur_devis ? "Sur devis" : s.lecture === "sans_ia" ? "Non détecté" : "Non affiché", usage(s) ?? (s.prix_affiche && s.devise !== "€" ? `affiché ${s.prix_affiche}` : ""), s.liens?.prix],
          ["Gratuit / essai", s.gratuit ? "Version gratuite" : s.essai ? (/\d/.test(s.essai) ? `Essai ${s.essai}` : "Essai gratuit") : "Non", "", s.liens?.prix],
          ["Recrute", s.recrute ? `Oui${s.postes ? ` · ${s.postes} poste${s.postes > 1 ? "s" : ""}` : ""}` : "Pas d'offre lue", "", s.liens?.carrieres],
          ["Dernière nouveauté", date(s.nouveaute) ?? "Non trouvée", "changelog ou blog", s.liens?.nouveautes],
        ].map(([t, v, sub, u]) => (
          <div key={t} className="rounded-2xl bg-white border border-line p-4">
            <p className="text-[12.5px] text-ink-faint">{t}</p>
            <p className="mt-1 text-[19px] font-bold">{lien(u, v)}</p>
            {sub && <p className="text-[12px] text-ink-faint">{sub}</p>}
          </div>
        ))}
      </div>

      <div className="mt-4 grid lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold">Formules</h2>
          {s.formules?.length ? (
            <div className="mt-3 grid sm:grid-cols-2 gap-2">{s.formules.map((x, i) => <div key={i} className="rounded-xl bg-paper px-3 py-2.5"><p className="font-semibold text-[14px]">{x.nom}</p><p className="text-[13.5px] text-ink-soft">{x.prix}</p></div>)}</div>
          ) : <p className="mt-2 text-[14px] text-ink-faint">Formules non lisibles sur la page des tarifs.</p>}
          <h2 className="mt-6 font-bold">Historique du prix d'entrée</h2>
          <div className="mt-2">{prixPts.length > 1 ? <LineChart points={prixPts} unit=" €" height={160} /> : <p className="text-[13.5px] text-ink-faint">Un relevé par mois : la courbe apparaît dès le deuxième relevé.</p>}</div>
          <h2 className="mt-6 font-bold">Postes ouverts dans le temps</h2>
          <div className="mt-2">{postesPts.length > 1 ? <LineChart points={postesPts} height={140} /> : <p className="text-[13.5px] text-ink-faint">La courbe apparaît dès le deuxième relevé.</p>}</div>
        </section>
        <section className="rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold">Sa méthode d'acquisition</h2>
          <p className="text-[12.5px] text-ink-faint">Ce qu'on voit sur son site</p>
          {canaux.length ? <ul className="mt-3 space-y-1.5 text-[14px]">{canaux.map(([k, l]) => <li key={k} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-accent" />{lien(m[k], l)}</li>)}</ul> : <p className="mt-3 text-[14px] text-ink-faint">Aucun canal visible sur la page d'accueil.</p>}
          <h2 className="mt-6 font-bold">Notoriété web</h2>
          {s.rang_web ? (
            <div className="mt-1">
              <p className="text-[22px] font-black tnum" style={HF}>N° {Number(s.rang_web).toLocaleString("fr-FR")} <span className="text-[13px] font-semibold text-ink-faint">mondial</span></p>
              {s.rang_web_avant && s.rang_web_avant !== s.rang_web && <p className={cx("text-[13px] font-semibold", s.rang_web < s.rang_web_avant ? "text-[#15803D]" : "text-[#B91C1C]")}>{s.rang_web < s.rang_web_avant ? "▲ gagne" : "▼ perd"} {Math.abs(s.rang_web_avant - s.rang_web).toLocaleString("fr-FR")} places en un mois</p>}
              {noto.length > 1 && <div className="mt-2"><LineChart points={noto.map((n) => ({ v: n.sous_reseaux ?? 0, label: new Date(n.jour).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) }))} height={90} unit=" sites" /></div>}
              <p className="mt-1 text-[11.5px] text-ink-faint">Classé parmi le million de sites les plus cités par d'autres sites. Source : Majestic Million CSV by Majestic 12, licence CC BY 3.0.</p>
            </div>
          ) : <p className="mt-1 text-[13.5px] text-ink-faint">Pas dans le million de sites les plus cités sur le web (ou pas encore relevé).</p>}
          <h2 className="mt-6 font-bold">Outils de son site</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">{(s.outils ?? []).filter((o) => o.toLowerCase() !== (s.nom ?? "").toLowerCase()).map((o) => <span key={o} className="rounded-md bg-paper px-2 py-1 text-[12.5px]">{o}</span>)}{!(s.outils ?? []).length && <span className="text-[13.5px] text-ink-faint">Aucun repéré</span>}</div>
          <p className="mt-6 text-[12px] text-ink-faint">Relevé du {date(s.lu_at)}. Informations lues sur le site du logiciel{s.lecture === "sans_ia" ? " : prix, version gratuite et essai détectés automatiquement, à vérifier sur son site. La description en français et les formules arriveront à la prochaine lecture." : "."}</p>
        </section>
      </div>
      </>)}

      {dort?.score >= 35 && <BlocEndormi d={dort} s={s} />}
      {hist && hist.statut !== "en_cours" && <section className="mt-4"><Histoire h={hist} /></section>}
      {!hist && <button onClick={() => fn("r/saas-histoire-demande", { workspace_id: ws.id, domaine }).then((r) => {
        if (r?.statut !== "en_cours") { if (r?.statut === "ok") supabase.rpc("saas_fiche", { ws: ws.id, d: domaine }).then(({ data: d2 }) => setHist(d2?.histoire ?? null)); return; }
        setHist({ statut: "en_cours" });
        setTimeout(() => supabase.rpc("saas_fiche", { ws: ws.id, d: domaine }).then(({ data: d2 }) => setHist(d2?.histoire ?? null)), 55000);
      }, (e) => toast(e.message, "bad"))} className="mt-4 text-[13.5px] font-semibold text-accent-dark hover:underline">Chercher l'histoire de {s.nom} (chiffre d'affaires, levées, fondateurs)</button>}
      {hist?.statut === "en_cours" && <p className="mt-4 flex items-center gap-2 text-[13.5px] text-ink-soft"><span className="h-2 w-2 rounded-full bg-accent animate-pulse" />Bingoo! cherche les chiffres publics de {s.nom} (chiffre d'affaires, levées, fondateurs)…</p>}
      {mails.length > 0 && (
        <section className="mt-4 rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold">Ses e-mails</h2>
          <p className="text-[12.5px] text-ink-faint">Sa newsletter et ses e-mails marketing, reçus par Bingoo! depuis l'inscription publique</p>
          <div className="mt-3 space-y-2">{mails.slice(0, 10).map((m) => <CarteMail key={m.id} m={m} />)}</div>
        </section>
      )}
      {niv(ws) < 2 ? <div className="mt-4"><Verrou sombre titre={`Ses pubs, ses e-mails et ses clients`} texte={`Avec une offre payante : les publicités et les e-mails de ${s.nom}, et les types d'entreprises qui achètent ce genre de logiciel.`} /></div>
        : <div className="mt-4"><Clients domaine={s.domaine} titre={`Les clients de ${s.nom}, tes prospects`} /></div>}
      {(pubs.length > 0 || s.pubs_at) && (
        <section className="mt-4 rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold">Ses publicités</h2>
          <p className="text-[12.5px] text-ink-faint">Bibliothèque publicitaire officielle de Meta · pubs diffusées en Europe sur 12 mois · une pub qui tourne 30 jours ou plus est presque toujours rentable</p>
          {pubs.length ? <div className="mt-3 grid md:grid-cols-2 gap-3">{pubs.slice(0, 8).map((p) => <CartePub key={p.ext_id} p={p} />)}</div>
            : <p className="mt-2 text-[13.5px] text-ink-faint">Aucune pub Facebook ou Instagram diffusée en Europe sur les 12 derniers mois.</p>}
        </section>
      )}

      <section className="mt-4 rounded-2xl bg-white border border-line p-5">
        <h2 className="font-bold">Ce qui a bougé</h2>
        {ev.length ? <ul className="mt-3 divide-y divide-line">{ev.map((e, i) => <li key={i} className="py-2 flex items-center gap-3 text-[14px]"><span className="text-ink-faint tnum w-24 shrink-0">{date(e.at)}</span><span>{evTexte(e)}</span></li>)}</ul>
          : <p className="mt-2 text-[13.5px] text-ink-faint">Rien pour l'instant : chaque relevé est comparé au précédent (prix, formules gratuites, essai, recrutement, nouveautés).</p>}
      </section>
      {quota && <p className="mt-3 text-[12.5px] text-ink-faint text-right">{quota.vues} fiche{quota.vues > 1 ? "s" : ""} ouverte{quota.vues > 1 ? "s" : ""} sur {quota.max} cette semaine</p>}

      {sim.length > 0 && (
        <section className="mt-4 rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold">SaaS similaires · {s.categorie}</h2>
          <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {sim.map((o) => (
              <button key={o.id} onClick={() => nav(`/explorer/${o.domaine}`)} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left hover:border-ink-faint">
                <CompanyLogo name={o.nom} url={`https://${o.domaine}`} className="w-9 h-9" />
                <div className="min-w-0 flex-1"><p className="font-semibold text-[14px] truncate">{o.nom} {drapeau(o.pays)}</p><p className="text-[12.5px] text-ink-faint">{prixCourt(o)}</p></div>
                {o.score_croissance > 0 && <span className="text-[12px] font-bold tnum text-ink-soft">{o.score_croissance}</span>}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}


// ---------------------------------------------------------------- Ce qui a bougé
function Fil() {
  const nav = useNavigate();
  const [jours, setJours] = useState(30);
  const [cat, setCat] = useState("");
  const [rows, setRows] = useState(null);
  useEffect(() => { setRows(null); supabase.rpc("saas_fil", { jours, cat: cat || null }).then(({ data }) => setRows(data ?? [])); }, [jours, cat]);
  const parJour = useMemo(() => { const m = new Map(); for (const r of rows ?? []) { const k = r.at.slice(0, 10); m.set(k, [...(m.get(k) ?? []), r]); } return [...m.entries()]; }, [rows]);
  const compte = (t) => (rows ?? []).filter((r) => t.includes(r.type)).length;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[30px] font-black tracking-tight" style={HF}>Ce qui a bougé</h1>
      <p className="text-ink-soft">Chaque relevé est comparé au précédent : prix, version gratuite, essai, recrutement, nouveautés publiées.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <select value={jours} onChange={(e) => setJours(Number(e.target.value))} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[14px]">{[7, 30, 90].map((j) => <option key={j} value={j}>{j} derniers jours</option>)}</select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[14px]"><option value="">Toutes les catégories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {rows && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[["Changements de prix", ["prix_hausse", "prix_baisse"]], ["Recrutement", ["recrutement_hausse", "recrutement_baisse", "recrute_debut", "recrute_fin"]], ["Nouveautés publiées", ["nouveaute"]], ["Gratuit et essai", ["gratuit_ajoute", "gratuit_retire", "essai_change"]]].map(([t, k]) => (
            <div key={t} className="rounded-2xl bg-white border border-line p-4"><p className="text-[26px] font-black tnum" style={HF}>{compte(k)}</p><p className="text-[13px] text-ink-soft">{t}</p></div>
          ))}
        </div>
      )}
      {!rows ? <div className="py-16 grid place-items-center"><Spinner /></div> : !rows.length ? (
        <p className="mt-6 rounded-2xl bg-white border border-line p-6 text-ink-soft">Aucun changement sur la période. Les SaaS sont relus une fois par semaine : les premiers changements apparaissent après le deuxième relevé de chaque logiciel.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {parJour.map(([j, l]) => (
            <section key={j}>
              <p className="text-[12.5px] font-bold uppercase tracking-wide text-ink-faint">{new Date(j).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</p>
              <ul className="mt-2 rounded-2xl bg-white border border-line divide-y divide-line">
                {l.map((r, i) => (
                  <li key={i} onClick={() => nav(`/explorer/${r.domaine}`)} className="px-4 py-3 flex items-center gap-3 cursor-pointer hover:bg-paper/60">
                    <CompanyLogo name={r.nom} url={`https://${r.domaine}`} className="w-9 h-9" />
                    <div className="min-w-0 flex-1"><p className="text-[14.5px]"><span className="font-bold">{r.nom}</span> {drapeau(r.pays)} · {evTexte(r)}</p><p className="text-[12.5px] text-ink-faint">{r.categorie}</p></div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Pays et tendances
function Sparkline({ pts, h = 44 }) {
  if (pts.length < 2) return <div style={{ height: h }} />;
  const max = Math.max(...pts.map((p) => p.n)), min = Math.min(...pts.map((p) => p.n));
  const W = 200, xy = pts.map((p, i) => [(i / (pts.length - 1)) * W, h - 4 - ((p.n - min) / Math.max(1, max - min)) * (h - 8)]);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return <svg viewBox={`0 0 ${W} ${h}`} className="w-full" style={{ height: h }} preserveAspectRatio="none"><path d={`${d} L${W},${h} L0,${h} Z`} fill="#1765E8" fillOpacity=".1" /><path d={d} fill="none" stroke="#1765E8" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

function Marche() {
  const { ws } = useWs();
  const [m, setM] = useState(null);
  const [t, setT] = useState(null);
  const [theme, setTheme] = useState("tous");
  useEffect(() => {
    supabase.rpc("saas_marche").then(({ data }) => setM(data ?? []));
    fn("r/saas-tendances", { workspace_id: ws.id }).then(setT).catch(() => setT({ series: [] }));
  }, [ws.id]);
  const pays = useMemo(() => {
    const g = new Map();
    for (const r of m ?? []) {
      const x = g.get(r.pays) ?? { pays: r.pays, n: 0, recrutent: 0, postes: 0, gratuits: 0, actifs: 0, cats: [] };
      x.n += Number(r.n); x.recrutent += Number(r.recrutent); x.postes += Number(r.postes); x.gratuits += Number(r.gratuits); x.actifs += Number(r.actifs_30j); x.cats.push([r.categorie, Number(r.n), Number(r.postes)]);
      g.set(r.pays, x);
    }
    return [...g.values()].filter((x) => x.pays !== "??").sort((a, b) => b.n - a.n);
  }, [m]);
  // Écarts entre pays : catégories bien représentées ailleurs, peu présentes en France
  const ecarts = useMemo(() => {
    const parCat = new Map();
    for (const r of m ?? []) { if (r.pays === "??") continue; const x = parCat.get(r.categorie) ?? { fr: 0, ailleurs: 0, postes: 0 }; if (r.pays === "FR") x.fr += Number(r.n); else { x.ailleurs += Number(r.n); x.postes += Number(r.postes); } parCat.set(r.categorie, x); }
    return [...parCat.entries()].filter(([c, x]) => c !== "Autre" && x.ailleurs >= 3).map(([c, x]) => ({ c, ...x, ratio: x.ailleurs / Math.max(1, x.fr) })).sort((a, b) => b.ratio - a.ratio).slice(0, 6);
  }, [m]);
  const serie = t?.series?.find((s) => s.id === theme);
  const nav = useNavigate();
  const [niches, setNiches] = useState(null);
  const [canaux, setCanaux] = useState(null);
  useEffect(() => { supabase.rpc("saas_micro_stats").then(({ data }) => setNiches(data ?? [])); supabase.rpc("saas_canaux_tendance").then(({ data }) => setCanaux(data ?? [])); }, []);
  const accelerent = (niches ?? []).filter((x) => x.n_rev >= 4 && x.crois_med != null).sort((a, b) => b.crois_med - a.crois_med).slice(0, 8);
  const maxA = Math.max(1, ...accelerent.map((x) => x.crois_med));
  const canauxTop = (canaux ?? []).filter((x) => x.n >= 8).sort((a, b) => (b.en_croissance / b.n) - (a.en_croissance / a.n)).slice(0, 8);
  const creaTop = (t?.series ?? []).filter((x) => x.id !== "tous" && x.evolution_3m != null).sort((a, b) => b.evolution_3m - a.evolution_3m)[0];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[32px] sm:text-[42px] font-black leading-[1.02] tracking-tight" style={HF}>Ce qui monte en ce moment</h1>
      <p className="mt-2 text-[15px] text-ink-soft max-w-2xl">Les niches dont les SaaS grandissent le plus, les façons de trouver des clients qui marchent, et ce qui se crée en France. Revenus vérifiés chez les outils de paiement, créations tirées des annonces légales officielles.</p>

      <div className="mt-6 grid md:grid-cols-3 gap-4">
        {[
          ["La niche qui grandit le plus", accelerent[0] ? `${accelerent[0].emoji} ${accelerent[0].nom}` : "…", accelerent[0] ? `+${accelerent[0].crois_med} % de revenu médian en 30 jours` : "", accelerent[0] && (() => nav(`/explorer/niches?n=${accelerent[0].slug}`))],
          ["Le canal qui fait grandir", canauxTop[0] ? (CANAL_FR[canauxTop[0].canal] ?? canauxTop[0].canal) : "…", canauxTop[0] ? `${Math.round((canauxTop[0].en_croissance / canauxTop[0].n) * 100)} % des SaaS qui l'utilisent grandissent de plus de 10 % par mois` : "", null],
          ["Ce qui se crée le plus en France", creaTop?.label ?? "…", creaTop ? `${creaTop.evolution_3m > 0 ? "+" : ""}${creaTop.evolution_3m} % de créations en 3 mois` : "", creaTop && (() => setTheme(creaTop.id))],
        ].map(([t2, v, sous, go]) => (
          <button key={t2} disabled={!go} onClick={go ?? undefined} className="text-left rounded-2xl bg-ink text-white p-5 disabled:cursor-default">
            <p className="text-[13px] text-white/60">{t2}</p>
            <p className="mt-1 text-[22px] font-black leading-tight" style={HF}>{v}</p>
            <p className="mt-1 text-[13px] text-white/70">{sous}</p>
          </button>
        ))}
      </div>

      <div className="mt-4 grid lg:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold text-[17px]">Les niches qui accélèrent</h2>
          <p className="text-[12.5px] text-ink-faint">Croissance médiane du revenu sur 30 jours, niches d'au moins 4 SaaS rentables</p>
          {!niches ? <div className="py-10 grid place-items-center"><Spinner /></div> : <div className="mt-4 space-y-2.5">{accelerent.map((x) => (
            <button key={x.slug} onClick={() => nav(`/explorer/niches?n=${x.slug}`)} className="w-full text-left group">
              <div className="flex items-baseline justify-between gap-2 text-[14px]"><span className="font-semibold truncate group-hover:text-accent-dark">{x.emoji} {x.nom}</span><span className="tnum font-bold text-good">+{x.crois_med} %</span></div>
              <div className="mt-1 h-2 rounded-full bg-paper overflow-hidden"><div className="h-full rounded-full bg-good" style={{ width: `${(x.crois_med / maxA) * 100}%` }} /></div>
            </button>
          ))}</div>}
        </section>
        <section className="rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold text-[17px]">Comment les SaaS qui grandissent trouvent leurs clients</h2>
          <p className="text-[12.5px] text-ink-faint">Part des SaaS rentables qui grandissent de plus de 10 % par mois, selon le canal qu'ils utilisent</p>
          {!canaux ? <div className="py-10 grid place-items-center"><Spinner /></div> : <div className="mt-4 space-y-2.5">{canauxTop.map((x) => { const p = Math.round((x.en_croissance / x.n) * 100); return (
            <div key={x.canal}>
              <div className="flex items-baseline justify-between gap-2 text-[14px]"><span className="font-semibold">{CANAL_FR[x.canal] ?? x.canal} <span className="font-normal text-ink-faint text-[12.5px]">{x.n} SaaS, médiane {dollar(x.mrr_med)} / mois</span></span><span className="tnum font-bold">{p} %</span></div>
              <div className="mt-1 h-2 rounded-full bg-paper overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${p}%` }} /></div>
            </div>
          ); })}</div>}
        </section>
      </div>

      <section className="mt-5 rounded-2xl bg-white border border-line p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-bold text-[17px]">Créations d'éditeurs de logiciels en France</h2><p className="text-[12.5px] text-ink-faint">{t?.source ?? "…"} · 12 derniers mois complets</p></div>
          <select value={theme} onChange={(e) => setTheme(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2 text-[14px]">{(t?.series ?? []).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
        </div>
        <div className="mt-4">{!t ? <div className="py-10 grid place-items-center"><Spinner /></div> : serie?.points?.length ? <LineChart points={serie.points.map((p) => ({ v: p.n, label: new Date(p.mois + "-01").toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }) }))} height={200} unit=" créations" /> : <p className="text-ink-faint text-[14px]">Données indisponibles pour l'instant.</p>}</div>
        {t?.series?.length > 0 && (
          <div className="mt-5 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
            {t.series.filter((s) => s.id !== "tous").sort((a, b) => (b.evolution_3m ?? -999) - (a.evolution_3m ?? -999)).map((s) => (
              <button key={s.id} onClick={() => setTheme(s.id)} className={cx("text-left rounded-xl border p-3 transition", theme === s.id ? "border-ink" : "border-line hover:border-ink-faint")}>
                <div className="flex items-baseline justify-between gap-2"><p className="font-semibold text-[13.5px] truncate">{s.label}</p>{s.evolution_3m != null && <span title="Évolution sur 3 mois" className={cx("shrink-0 whitespace-nowrap text-[12.5px] font-bold tnum", s.evolution_3m >= 0 ? "text-[#15803D]" : "text-[#B91C1C]")}>{s.evolution_3m > 0 ? "+" : ""}{s.evolution_3m} %</span>}</div>
                <p className="text-[12px] text-ink-faint">{s.dernier} créations le mois dernier · évolution sur 3 mois</p>
                <Sparkline pts={s.points} />
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="mt-4 rounded-2xl bg-white border border-line p-5">
        <h2 className="font-bold text-[17px]">Les SaaS par pays</h2>
        <p className="text-[12.5px] text-ink-faint">Base Explorer · pays lu sur le site de chaque logiciel</p>
        {!m ? <div className="py-10 grid place-items-center"><Spinner /></div> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[14px] tnum min-w-[720px]">
              <thead><tr className="text-left text-[12px] text-ink-faint border-b border-line"><th className="py-2 pr-3 font-medium">Pays</th><th className="py-2 px-2 font-medium text-right">SaaS</th><th className="py-2 px-2 font-medium text-right">Recrutent</th><th className="py-2 px-2 font-medium text-right">Postes ouverts</th><th className="py-2 px-2 font-medium text-right">Gratuits</th><th className="py-2 px-2 font-medium text-right">Nouveauté &lt; 30 j</th><th className="py-2 pl-3 font-medium">Catégories les plus présentes</th></tr></thead>
              <tbody>{pays.map((p) => (
                <tr key={p.pays} className="border-b border-line last:border-0">
                  <td className="py-2.5 pr-3 font-semibold">{drapeau(p.pays)} {PAYS[p.pays] ?? p.pays}</td><td className="py-2.5 px-2 text-right">{p.n}</td><td className="py-2.5 px-2 text-right">{p.recrutent}</td><td className="py-2.5 px-2 text-right">{p.postes}</td><td className="py-2.5 px-2 text-right">{p.gratuits}</td><td className="py-2.5 px-2 text-right">{p.actifs}</td>
                  <td className="py-2.5 pl-3 text-[13px] text-ink-soft">{p.cats.sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, n]) => `${c} (${n})`).join(" · ")}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      {ecarts.length > 0 && (
        <section className="mt-4 rounded-2xl bg-white border border-line p-5">
          <h2 className="font-bold text-[17px]">Fort ailleurs, rare en France</h2>
          <p className="text-[12.5px] text-ink-faint">Catégories où la base compte beaucoup plus de SaaS étrangers que français</p>
          <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ecarts.map((e) => (
              <div key={e.c} className="rounded-xl bg-paper p-4"><p className="font-semibold">{e.c}</p><p className="mt-1 text-[13.5px] text-ink-soft tnum">{e.ailleurs} SaaS à l'étranger ({e.postes} postes ouverts) · {e.fr} en France</p></div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Clients à démarcher (niche ou SaaS → cibles Bingoo!)
function Clients({ domaine, categorie, tag, titre = "Qui démarcher dans cette niche" }) {
  const nav = useNavigate();
  const toast = useToast();
  const { ws, reload } = useWs();
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const voir = async () => {
    setBusy(true);
    try { setR(await fn("r/saas-clients", { workspace_id: ws.id, domaine: domaine ?? null, categorie: categorie ?? null, tag: tag ?? null })); }
    catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };
  return (
    <section className="rounded-2xl bg-ink text-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-bold text-[17px]">{titre}</h2><p className="text-[13px] text-white/70">Les entreprises qui achètent ce genre de logiciel, comptées dans le registre officiel.{["explorer", "explorer_pro", "lancer_pro", "business"].includes(ws.plan) ? " Leurs codes d'activité te servent à les trouver dans ton outil de prospection." : " Ajoute-les à tes cibles : Bingoo! trouve le décideur et prépare les messages."}</p></div>
        {!r && <button onClick={voir} disabled={busy} className="shrink-0 rounded-xl bg-accent px-5 py-3 font-bold hover:bg-accent-dark disabled:opacity-60">{busy ? "Recherche…" : "Voir qui démarcher"}</button>}
      </div>
      {r && (r.segments?.length ? (
        <div className="mt-4 grid md:grid-cols-2 gap-3">
          {r.segments.map((sg) => (
            <div key={sg.label} className="rounded-xl bg-white/[.07] p-4 flex flex-col">
              <div className="flex items-start justify-between gap-3"><p className="font-bold">{sg.label}</p>{sg.total != null && <p className="shrink-0 text-right"><span className="text-[20px] font-black tnum" style={HF}>{Number(sg.total) >= 10000 ? "10 000+" : Number(sg.total).toLocaleString("fr-FR")}</span><br /><span className="text-[11.5px] text-white/60">entreprises</span></p>}</div>
              <p className="mt-1 text-[13.5px] text-white/80 flex-1">{sg.pourquoi}</p>
              <p className="mt-2 text-[12.5px] text-white/60">À qui écrire : {sg.interlocuteur || "dirigeant"} · NAF {sg.naf.join(", ")}</p>
            </div>
          ))}
          <p className="md:col-span-2 text-[11.5px] text-white/50">Segments proposés par Bingoo! à partir de ce que ces logiciels vendent et à qui ; nombres : {r.source}.</p>
        </div>
      ) : <p className="mt-3 text-white/70 text-[14px]">Pas assez d'informations sur ces logiciels pour proposer des clients.</p>)}
    </section>
  );
}

// ---------------------------------------------------------------- E-mails (bibliothèque)
const TYPE_MAIL = { promotion: ["Promotion", "#B91C1C"], lancement: ["Lancement", "#1765E8"], contenu: ["Contenu", "#1D4ED8"], evenement: ["Événement", "#7C3AED"], temoignage: ["Témoignage", "#15803D"], relance: ["Relance", "#92400E"], bienvenue: ["Bienvenue", "#0E7490"], autre: ["Autre", "#5B5D66"] };
function CarteMail({ m, saas }) {
  const { ws } = useWs();
  const [corps, setCorps] = useState(null);
  const [l, c] = TYPE_MAIL[m.kind] ?? TYPE_MAIL.autre;
  const lire = async () => { if (corps != null) { setCorps(null); return; } const { data } = await supabase.rpc("saas_email_body", { ws: ws.id, id: m.id }); setCorps(data ?? ""); };
  return (
    <article className="rounded-xl border border-line p-3.5">
      <div className="flex flex-wrap items-center gap-2 text-[12px]">
        {saas && <span className="font-bold text-[13.5px]">{saas.nom} {drapeau(saas.pays)}</span>}
        <span className="rounded-md px-1.5 py-0.5 font-bold text-white" style={{ background: c }}>{l}</span>
        <span className="text-ink-faint">{date(m.recu_at)}</span>
      </div>
      <p className="mt-1.5 font-semibold text-[14px]">{m.subject}</p>
      {m.resume && <p className="text-[13.5px] text-ink-soft">{m.resume}</p>}
      {m.offre && <p className="mt-1 text-[13px]"><span className="font-semibold">Offre : </span>{m.offre}</p>}
      <button onClick={lire} className="mt-1.5 text-[12.5px] font-semibold underline">{corps != null ? "Fermer" : "Lire l'e-mail"}</button>
      {corps != null && <p className="mt-2 max-h-72 overflow-y-auto whitespace-pre-line rounded-lg bg-paper p-3 text-[13px] text-ink-soft">{corps || "Texte indisponible."}</p>}
    </article>
  );
}

// ---------------------------------------------------------------- Pubs (bibliothèque Meta)
const PLATEFORME = { facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", audience_network: "Audience Network", threads: "Threads" };
function CartePub({ p, saas }) {
  const j = Number(p.jours ?? 0), marche = j >= 30;
  return (
    <article className="rounded-xl border border-line p-4 flex flex-col">
      <div className="flex flex-wrap items-center gap-2 text-[12px]">
        {saas && <span className="font-bold text-[13.5px]">{saas.nom} {drapeau(saas.pays)}</span>}
        <span className={cx("rounded-md px-1.5 py-0.5 font-bold", p.active ? "bg-[#DCFCE7] text-[#15803D]" : "bg-paper text-ink-soft")}>{p.active ? `Active depuis ${j} j` : `Arrêtée après ${j} j`}</span>
        {marche && <span className="rounded-md bg-accent text-white px-1.5 py-0.5 font-bold">Marche</span>}
        <span className="text-ink-faint">{(p.plateformes ?? []).map((x) => PLATEFORME[x] ?? x).join(", ")}</span>
      </div>
      {p.titre && <p className="mt-2 font-semibold text-[14px]">{p.titre}</p>}
      <p className="mt-1 text-[13.5px] text-ink-soft whitespace-pre-line line-clamp-5 flex-1">{p.body || "Pub sans texte (image ou vidéo seule)"}</p>
      <div className="mt-2 flex items-center justify-between text-[12px] text-ink-faint">
        <span>{p.started ? `Depuis le ${date(p.started)}` : ""}{p.reach ? ` · ${Number(p.reach).toLocaleString("fr-FR")} personnes touchées en Europe` : ""}</span>
        <a href={p.snapshot_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline">Voir la pub</a>
      </div>
    </article>
  );
}

function Pubs() {
  const { ws } = useWs();
  if (niv(ws) < 2) return <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6"><h1 className="text-[30px] font-black tracking-tight" style={HF}>Pubs et e-mails</h1><div className="mt-4"><Verrou titre="Comment ils vont chercher leurs clients" texte="Les publicités Facebook et Instagram et les e-mails des SaaS de ta niche, dans les offres payantes." /></div></div>;
  return <PubsContenu />;
}
function PubsContenu() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [cat, setCat] = useState("");
  const [tag, setTag] = useState("");
  const [niches, setNiches] = useState([]);
  const [d, setD] = useState(null);
  const [seulMarche, setSeulMarche] = useState(true);
  const [em, setEm] = useState(null);
  useEffect(() => { setEm(null); supabase.rpc("saas_emails_niche", { ws: ws.id, cat: cat || null, tag: tag || null }).then(({ data }) => setEm(data ?? { emails: [], types: {}, inscrits: 0 })); }, [ws.id, cat, tag]);
  useEffect(() => { supabase.rpc("saas_niches", { cat: cat || null }).then(({ data }) => setNiches(data ?? [])); }, [cat]);
  useEffect(() => { setD(null); supabase.rpc("saas_pubs_niche", { ws: ws.id, cat: cat || null, tag: tag || null }).then(({ data }) => setD(data ?? { pubs: [], courbe: [], annonceurs: [], total: 0 })); }, [ws.id, cat, tag]);
  const pubs = (d?.pubs ?? []).filter((p) => !seulMarche || Number(p.jours) >= 30);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[30px] font-black tracking-tight" style={HF}>Pubs et e-mails</h1>
      <p className="text-ink-soft">Comment les SaaS de ta niche vont chercher leurs clients : leurs publicités Facebook et Instagram, et les e-mails qu'ils envoient à leurs abonnés.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select value={cat} onChange={(e) => { setCat(e.target.value); setTag(""); }} className="rounded-xl border border-line bg-white px-3 py-2 text-[14px]"><option value="">Toutes les catégories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        {niches.slice(0, 12).map((n) => <Chip key={n.tag} on={tag === n.tag} onClick={() => setTag(tag === n.tag ? "" : n.tag)}>{n.tag}</Chip>)}
      </div>
      {!d ? <div className="py-16 grid place-items-center"><Spinner /></div> : !Number(d.total) ? (
        <div className="mt-6 rounded-2xl bg-white border border-line p-8 text-center">
          <p className="text-[19px] font-bold">Les publicités arrivent.</p>
          <p className="mt-1 text-ink-soft max-w-xl mx-auto">Bingoo! se branche sur la bibliothèque publicitaire officielle de Meta : chaque pub diffusée en Europe, avec ses dates exactes et le nombre de personnes touchées. Le premier relevé apparaîtra ici.</p>
        </div>
      ) : (
        <>
          <div className="mt-4 grid lg:grid-cols-3 gap-4">
            <section className="lg:col-span-2 rounded-2xl bg-white border border-line p-5">
              <h2 className="font-bold">Pubs actives par mois</h2>
              <p className="text-[12.5px] text-ink-faint">{cat || tag ? [cat, tag].filter(Boolean).join(" · ") : "Toute la base"} · 12 derniers mois</p>
              <div className="mt-3">{(d.courbe ?? []).some((c) => Number(c.n)) ? <LineChart points={d.courbe.map((c) => ({ v: Number(c.n), label: new Date(c.mois + "-01").toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }) }))} height={180} unit=" pubs" /> : <p className="text-[13.5px] text-ink-faint">Pas de pub dans cette niche sur 12 mois.</p>}</div>
            </section>
            <section className="rounded-2xl bg-white border border-line p-5">
              <h2 className="font-bold">Qui investit le plus</h2>
              <ul className="mt-2 divide-y divide-line">{(d.annonceurs ?? []).slice(0, 8).map((a) => (
                <li key={a.domaine}><button onClick={() => nav(`/explorer/${a.domaine}`)} className="w-full py-2 flex items-center justify-between gap-2 text-left text-[14px] hover:underline"><span className="truncate">{a.nom} {drapeau(a.pays)}</span><span className="shrink-0 text-[12.5px] text-ink-faint tnum">{a.actives} active{a.actives > 1 ? "s" : ""} · {a.total} en 12 mois</span></button></li>
              ))}</ul>
            </section>
          </div>
          <div className="mt-5 flex items-center justify-between gap-2">
            <h2 className="font-bold text-[17px]">{seulMarche ? "Pubs diffusées 30 jours ou plus" : "Toutes les pubs, les plus longues d'abord"}</h2>
            <Chip on={seulMarche} onClick={() => setSeulMarche(!seulMarche)}>Seulement celles qui marchent</Chip>
          </div>
          {pubs.length ? <div className="mt-3 grid md:grid-cols-2 xl:grid-cols-3 gap-3">{pubs.map((p) => <CartePub key={p.domaine + p.ext_id} p={p} saas={p} />)}</div> : <p className="mt-3 text-ink-faint">Aucune pub de 30 jours ou plus dans cette sélection.</p>}
          <p className="mt-4 text-[12px] text-ink-faint">Source : bibliothèque publicitaire de Meta (pubs diffusées dans l'Union européenne). Seules les pubs publiées par la page du logiciel lui-même sont gardées.</p>
        </>
      )}
      <section className="mt-8">
        <h2 className="font-bold text-[20px]">Leurs derniers e-mails</h2>
        <p className="text-[13px] text-ink-faint">Bingoo! est abonné à la newsletter publique de {em?.inscrits ?? "…"} SaaS. Chaque e-mail reçu est classé et résumé.</p>
        {em && Object.keys(em.types ?? {}).length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(em.types).sort((a, b) => b[1] - a[1]).map(([k, n]) => <span key={k} className="rounded-full bg-white border border-line px-2.5 py-1 text-[12.5px]">{(TYPE_MAIL[k] ?? TYPE_MAIL.autre)[0]} <span className="tnum text-ink-faint">{n}</span></span>)}<span className="text-[12px] text-ink-faint self-center">sur 90 jours</span></div>}
        {!em ? <div className="py-10 grid place-items-center"><Spinner /></div> : em.emails?.length ? <div className="mt-3 grid md:grid-cols-2 gap-3">{em.emails.map((m) => <CarteMail key={m.id} m={m} saas={m} />)}</div>
          : <p className="mt-3 rounded-2xl bg-white border border-line p-5 text-ink-soft">Les premiers e-mails arrivent : les inscriptions aux newsletters se font chaque nuit, et les SaaS envoient en général leur premier e-mail dans la semaine.</p>}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- Idées et réussites
const CHIFFRE = { ca: "Chiffre d'affaires", arr: "Revenu annuel récurrent", mrr: "Revenu mensuel récurrent", levee: "Levée de fonds", salaries: "Salariés", clients: "Clients" };
const montant = (v) => v >= 1e9 ? `${(v / 1e9).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Md€` : v >= 1e6 ? `${(v / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M€` : v >= 1e3 ? `${Math.round(v / 1e3)} k€` : `${v} €`;
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "source"; } };

function Histoire({ h, saas, onOuvrir }) {
  const ch = [...(h.chiffres ?? [])].sort((a, b) => (b.valeur_eur ?? 0) - (a.valeur_eur ?? 0));
  const tete = ch.find((c) => ["ca", "arr", "mrr"].includes(c.type)) ?? ch.find((c) => c.type === "levee") ?? ch[0];
  return (
    <article className="rounded-2xl bg-white border border-line p-5">
      <div className="flex flex-wrap items-start gap-3">
        {saas && <button onClick={onOuvrir} className="shrink-0"><CompanyLogo name={saas.nom} url={`https://${saas.domaine}`} className="w-11 h-11" /></button>}
        <div className="flex-1 min-w-[200px]">
          {saas ? <button onClick={onOuvrir} className="text-left"><h3 className="font-bold text-[17px] hover:underline">{saas.nom} {drapeau(saas.pays)}</h3></button> : <h2 className="font-bold">Son histoire</h2>}
          <p className="text-[13px] text-ink-faint">{[saas?.categorie, h.annee_creation && `créé en ${h.annee_creation}`, h.fondateurs?.length && `par ${h.fondateurs.join(", ")}`].filter(Boolean).join(" · ")}</p>
        </div>
        {tete && <div className="text-right"><p className="text-[24px] font-black leading-none tnum" style={HF}>{tete.valeur_eur != null ? montant(tete.valeur_eur) : tete.valeur.toLocaleString("fr-FR")}</p><p className="mt-1 text-[12px] text-ink-faint">{CHIFFRE[tete.type]}{tete.annee ? ` · ${tete.annee}` : ""}</p></div>}
      </div>
      {h.histoire && <p className="mt-3 text-[14.5px] leading-relaxed">{h.histoire}</p>}
      {h.lecons?.length > 0 && (
        <div className="mt-3 rounded-xl bg-[#FFF7F3] px-4 py-3">
          <p className="text-[12px] font-bold uppercase tracking-wide text-accent-dark">Comment il a grandi</p>
          <ul className="mt-1 space-y-1 text-[14px]">{h.lecons.map((l, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{l}</li>)}</ul>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {saas && <button onClick={(e) => { e.stopPropagation(); window.location.hash = `#/explorer/lancer?d=${saas.domaine}`; }} className="rounded-full bg-accent text-white px-3 py-1 text-[12.5px] font-bold hover:bg-accent-dark">Lancer ma version</button>}
        {ch.map((c, i) => <a key={i} href={c.source} target="_blank" rel="noopener noreferrer" title={c.source} className="rounded-full border border-line px-2.5 py-1 text-[12.5px] hover:border-ink-faint">{c.texte} <span className="text-ink-faint">· {hote(c.source)}</span></a>)}
      </div>
    </article>
  );
}

const IDEE = {
  importer: ["À lancer en France", "#1D4ED8"],
  gratuit: ["Place pour une offre gratuite", "#15803D"],
  chauffe: ["Marché qui accélère", "#1765E8"],
};
function idees(d) {
  const out = [];
  for (const n of [...(d?.niches ?? []), ...(d?.categories ?? [])]) {
    const x = { ...n, n: Number(n.n), fr: Number(n.fr), etranger: Number(n.etranger), recrutent: Number(n.recrutent), postes: Number(n.postes), gratuits: Number(n.gratuits), actifs: Number(n.actifs), prix: n.prix_median != null ? Math.round(n.prix_median) : null };
    const tag = x.genre === "tag";
    if (x.etranger >= 3 && (tag ? x.fr === 0 : x.etranger >= 4 * Math.max(1, x.fr)))
      out.push({ k: "importer", x, poids: x.etranger * 2 + x.recrutent * 3, texte: `Parmi les ${x.fr + x.etranger} SaaS dont le pays est connu : ${x.etranger} étrangers, ${x.fr === 0 ? "aucun français" : `${x.fr} seulement en France`}.${x.recrutent ? ` ${x.recrutent} d'entre eux recrutent, signe que la demande existe.` : ""}` });
    if (x.n >= 4 && x.gratuits === 0 && x.prix != null && x.prix >= 15)
      out.push({ k: "gratuit", x, poids: x.n + x.prix / 10, texte: `Aucun des ${x.n} SaaS n'a de version gratuite, et l'entrée coûte ${x.prix} € par mois en médiane. Une offre gratuite ou moins chère se remarquerait.` });
    if (x.n >= 3 && (x.recrutent / x.n >= 0.4 || x.actifs / x.n >= 0.5))
      out.push({ k: "chauffe", x, poids: x.recrutent * 3 + x.actifs * 2 + x.postes / 10, texte: `${x.recrutent} sur ${x.n} recrutent (${x.postes} postes ouverts)${x.actifs ? ` et ${x.actifs} ont sorti une nouveauté ce mois-ci` : ""}. L'argent et les équipes arrivent sur ce sujet.` });
  }
  return out.sort((a, b) => b.poids - a.poids);
}

function Idees() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [vue, setVue] = useState("reussites");
  const [cat, setCat] = useState("");
  const [r, setR] = useState(null);
  const [d, setD] = useState(null);
  const [type, setType] = useState("");
  const [cli, setCli] = useState(null);
  useEffect(() => { setR(null); supabase.rpc("saas_reussites", { ws: ws.id, cat: cat || null, lim: 60 }).then(({ data }) => setR(data ?? [])); }, [ws.id, cat]);
  useEffect(() => { supabase.rpc("saas_idees", { ws: ws.id }).then(({ data }) => setD(data ?? {})); }, [ws.id]);
  const liste = useMemo(() => idees(d).filter((i) => !type || i.k === type), [d, type]);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[30px] font-black tracking-tight" style={HF}>Idées et réussites</h1>
      <p className="text-ink-soft">Les SaaS qui chiffrent le plus et comment ils ont grandi, puis les idées que la base fait ressortir.</p>
      <div className="mt-4 rounded-2xl bg-ink text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><p className="font-bold text-[17px]">Un SaaS marche ? Lance ta version, à ton nom.</p><p className="text-[13.5px] text-white/70">Colle son adresse : ses fonctionnalités, ton équivalent, les prix, le plan d'affaires et le texte pour le faire coder.</p></div>
        <AutreSaas grand />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Chip on={vue === "reussites"} onClick={() => setVue("reussites")}>Ceux qui chiffrent le plus</Chip>
        <Chip on={vue === "idees"} onClick={() => setVue("idees")}>Idées à prendre</Chip>
      </div>

      {vue === "reussites" && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12.5px] text-ink-faint max-w-2xl">Chiffres publiés par la presse ou par l'entreprise elle-même, chacun avec sa source. Classés par chiffre d'affaires ou revenu annuel connu.</p>
            <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2 text-[14px]"><option value="">Toutes les catégories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
          {!r ? <div className="py-16 grid place-items-center"><Spinner /></div> : r.length ? (
            <div className="mt-3 grid lg:grid-cols-2 gap-3">{r.map((h) => <Histoire key={h.domaine} h={h} saas={h} onOuvrir={() => nav(`/explorer/${h.domaine}`)} />)}</div>
          ) : <p className="mt-6 text-ink-faint">Aucune réussite chiffrée pour l'instant dans cette catégorie. La base en ajoute plusieurs par heure.</p>}
        </>
      )}

      {vue === "idees" && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Chip on={!type} onClick={() => setType("")}>Toutes</Chip>
            {Object.entries(IDEE).map(([k, [l]]) => <Chip key={k} on={type === k} onClick={() => setType(k)}>{l}</Chip>)}
          </div>
          <p className="mt-2 text-[12.5px] text-ink-faint">Calculé sur les {d?.total ?? "…"} SaaS lus de la base (pays, prix, recrutement, nouveautés). Plus la base grandit, plus les idées sont fiables.</p>
          {!d ? <div className="py-16 grid place-items-center"><Spinner /></div> : liste.length ? (
            <div className="mt-3 grid md:grid-cols-2 xl:grid-cols-3 gap-3">
              {liste.map((i) => (
                <article key={i.k + i.x.niche} className="rounded-2xl bg-white border border-line p-5 flex flex-col">
                  <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: IDEE[i.k][1] }}>{IDEE[i.k][0]}</p>
                  <h3 className="mt-1 text-[19px] font-black leading-tight first-letter:uppercase" style={HF}>{i.x.niche}</h3>
                  <p className="text-[12px] text-ink-faint">{i.x.genre === "tag" ? "niche" : "catégorie"} · {i.x.n} SaaS{i.x.prix != null ? ` · ${i.x.prix} €/mois en médiane` : ""}</p>
                  <p className="mt-2 text-[14px] text-ink-soft flex-1">{i.texte}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{(i.x.exemples ?? []).map((e) => <button key={e.domaine} onClick={() => nav(`/explorer/${e.domaine}`)} className="rounded-full bg-paper px-2.5 py-1 text-[12.5px] hover:bg-line">{e.nom} {drapeau(e.pays)}</button>)}</div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                    <button onClick={() => nav(i.x.genre === "tag" ? `/explorer?tag=${encodeURIComponent(i.x.niche)}` : `/explorer?categorie=${encodeURIComponent(i.x.niche)}`)} className="text-[13.5px] font-semibold underline">Voir les {i.x.n} SaaS</button>
                    <button onClick={() => { if (niv(ws) < 2) { nav("/abonnement"); return; } setCli(i.x); setTimeout(() => document.getElementById("clients-niche")?.scrollIntoView({ behavior: "smooth" }), 50); }} className="text-[13.5px] font-semibold text-accent-dark underline">Qui démarcher</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="mt-6 text-ink-faint">Pas encore assez de SaaS lus pour faire ressortir des idées.</p>}
          {cli && <div id="clients-niche" className="mt-4"><Clients key={cli.genre + cli.niche} categorie={cli.genre === "categorie" ? cli.niche : null} tag={cli.genre === "tag" ? cli.niche : null} titre={`Qui démarcher : ${cli.niche}`} /></div>}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Marchés de niche : où il reste de la place, où l'argent est déjà prouvé
const VERDICT = {
  rentable: ["Petite niche rentable", "#15803D", "#DCFCE7", "Peu de concurrents, et de petits SaaS y gagnent déjà de l'argent. La meilleure place pour démarrer."],
  ouverte: ["Niche ouverte", "#1D4ED8", "#DBEAFE", "Des SaaS de taille modeste y gagnent de l'argent et la concurrence reste raisonnable."],
  disputee: ["Très disputée", "#0F4FC0", "#FFEDD5", "Beaucoup de concurrents : il faudra viser un public précis pour te distinguer."],
  geants: ["Tenue par des géants", "#6B7280", "#F3F4F6", "Les seuls revenus connus sont ceux de très grandes entreprises. Difficile d'y entrer seul."],
  a_prouver: ["Pas encore de preuve", "#6B7280", "#F3F4F6", "Aucun revenu connu pour l'instant dans la base. À valider avant d'y aller."],
};
const TRIS_NICHE = [["score", "Les meilleures places"], ["concurrence", "Le moins de concurrents"], ["indes", "Le plus de petits SaaS rentables"], ["croissance", "La plus forte croissance"]];
const pct = (v) => `${v > 0 ? "+" : ""}${Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

function Niches() {
  const nav = useNavigate();
  const loc = useLocation();
  const ouverte = new URLSearchParams(loc.search).get("n");
  const [d, setD] = useState(null);
  const [tri, setTri] = useState("rentables");
  const [q, setQ] = useState("");
  useEffect(() => { supabase.rpc("saas_micro_stats").then(({ data }) => setD(data ?? [])); }, []);
  const liste = useMemo(() => {
    const l = (d ?? []).filter((x) => !q.trim() || `${x.nom} ${x.phrase}`.toLowerCase().includes(q.trim().toLowerCase()));
    const k = { rentables: (x) => -(x.n_rev * 1000 + (x.mrr_med ?? 0) / 100), mediane: (x) => -(x.n_rev >= 3 ? x.mrr_med ?? 0 : -1), sansfr: (x) => (x.fr > 0 ? 1e9 : 0) - x.n_rev, solos: (x) => -x.solos, croissance: (x) => -(x.n_rev >= 3 ? x.crois_med ?? -999 : -999) }[tri];
    return [...l].sort((a, b) => k(a) - k(b));
  }, [d, tri, q]);
  if (ouverte) return <MicroDetail slug={ouverte} info={(d ?? []).find((x) => x.slug === ouverte)} retour={() => nav("/explorer/niches")} />;
  const max = Math.max(1, ...(d ?? []).map((x) => x.n_rev));
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[32px] sm:text-[42px] font-black leading-[1.02] tracking-tight" style={HF}>Les niches où de petits SaaS gagnent de l'argent</h1>
      <p className="mt-2 text-[15px] text-ink-soft max-w-2xl">Des marchés précis, pas de grandes catégories : « humaniser les textes IA », « Pinterest », « CV et recherche d'emploi »… Pour chacun, combien de SaaS y font un revenu vérifié et combien ils gagnent.</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {[["rentables", "Le plus de SaaS rentables"], ["mediane", "Revenu médian le plus haut"], ["croissance", "Qui grandissent le plus"], ["solos", "Tenues par des solos"], ["sansfr", "Sans concurrent français"]].map(([k, l]) => <Chip key={k} on={tri === k} onClick={() => setTri(k)}>{l}</Chip>)}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher une niche" className="ml-auto w-full sm:w-56 rounded-xl border border-line bg-white px-3 py-2 text-[14px] outline-none focus:border-ink" />
      </div>
      {!d ? <div className="py-16 grid place-items-center"><Spinner /></div> : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {liste.map((x, i) => (
            <button key={x.slug} onClick={() => nav(`/explorer/niches?n=${x.slug}`)} className="group text-left flex flex-col rounded-2xl border border-line bg-white p-5 hover:border-ink/25 transition">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-[13px] font-black tnum text-ink-soft">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[16.5px] leading-tight">{x.nom}</p>
                  <p className="mt-0.5 text-[13px] text-ink-soft line-clamp-2">{x.phrase}</p>
                </div>
              </div>
              {x.fr === 0 && x.n_rev > 0 && <span className="mt-3 self-start rounded-full bg-[#DBEAFE] text-[#1E40AF] px-2.5 py-1 text-[11.5px] font-semibold">Aucun concurrent français</span>}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-paper/70 border border-line p-3">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-faint">SaaS rentables</p>
                  <p className="mt-1 tnum"><b className="text-[18px]">{x.n_rev}</b> <span className="text-[12.5px] text-ink-faint">sur {Number(x.n).toLocaleString("fr-FR")}</span></p>
                  <div className="mt-2 h-1.5 rounded-full bg-white overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${(x.n_rev / max) * 100}%` }} /></div>
                </div>
                <div className="rounded-xl bg-paper/70 border border-line p-3">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-faint">Revenu médian</p>
                  <p className="mt-1 text-[18px] font-black tnum">{x.mrr_med ? dollar(x.mrr_med) : "–"}<span className="text-[11.5px] font-normal text-ink-faint">{x.mrr_med ? " / mois" : ""}</span></p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[13px]">
                <span className="text-ink-faint shrink-0">Le plus gros</span>
                <span className="min-w-0 truncate">{x.top?.[0] ? <><b>{x.top[0].nom}</b> <span className="tnum text-ink-soft">{dollar(x.top[0].mrr)} / mois</span></> : <span className="text-ink-faint">pas encore de revenu vérifié</span>}</span>
                <span className="ml-auto shrink-0 font-semibold text-accent-dark group-hover:underline">Voir la niche</span>
              </div>
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-[12px] text-ink-faint">Un SaaS est rangé dans la niche dont les mots-clés apparaissent dans son nom ou ce qu'il fait. « Rentable » : au moins 100 $ par mois vérifiés chez son outil de paiement.</p>
    </div>
  );
}

function MicroDetail({ slug, info, retour }) {
  const nav = useNavigate();
  const [l, setL] = useState(null);
  const [vue, setVue] = useState("revenu");
  useEffect(() => { supabase.rpc("saas_micro_detail", { p_slug: slug }).then(({ data }) => setL(data ?? [])); }, [slug]);
  const rows = (l ?? []).filter((s) => vue === "tous" || (vue === "revenu" ? s.mrr >= 100 : s.copiable >= 60));
  const canaux = useMemo(() => {
    const c = {}; (l ?? []).filter((s) => s.mrr >= 100).forEach((s) => (s.canaux ?? []).forEach((k) => { c[k] = (c[k] ?? 0) + 1; }));
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [l]);
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <button onClick={retour} className="text-[13.5px] font-semibold text-ink-soft hover:text-ink">Toutes les niches</button>
      <div className="mt-3 flex items-center gap-4">
        <div><h1 className="text-[32px] sm:text-[40px] font-black leading-tight tracking-tight" style={HF}>{info?.nom ?? slug}</h1><p className="text-[15px] text-ink-soft">{info?.phrase}</p></div>
      </div>
      {info && (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-x-6 gap-y-4 rounded-2xl border border-line bg-white p-5">
          {[["SaaS dans la niche", info.n], ["Avec un revenu vérifié", info.n_rev], ["Revenu médian", info.mrr_med ? `${dollar(info.mrr_med)} / mois` : "–"], ["Revenu cumulé", info.mrr_total ? `${dollar(info.mrr_total)} / mois` : "–"], ["Concurrents français", info.fr]].map(([t, v]) => (
            <div key={t}><p className="text-[12px] text-ink-faint">{t}</p><p className="text-[22px] font-black tnum" style={HF}>{v}</p></div>
          ))}
        </div>
      )}
      {canaux.length > 0 && <div className="mt-4"><p className="text-[13px] text-ink-soft">Comment les SaaS rentables de cette niche trouvent leurs clients</p><div className="mt-1.5 flex flex-wrap gap-1.5">{canaux.map(([k, n]) => <span key={k} className="rounded-md bg-accent-soft/70 text-accent-dark px-2.5 py-1 text-[13px] font-medium">{CANAL_FR[k] ?? k} <span className="opacity-60 tnum">{n}</span></span>)}</div></div>}
      <div className="mt-6 flex flex-wrap gap-2">
        <Chip on={vue === "revenu"} onClick={() => setVue("revenu")}>Avec un revenu vérifié</Chip>
        <Chip on={vue === "copier"} onClick={() => setVue("copier")}>Faciles à lancer</Chip>
        <Chip on={vue === "tous"} onClick={() => setVue("tous")}>Tous</Chip>
      </div>
      {!l ? <div className="py-16 grid place-items-center"><Spinner /></div> : !rows.length ? <p className="mt-6 text-ink-faint">Rien dans cette sélection : essaie « Tous ».</p> : (
        <div className="mt-3 rounded-2xl bg-white border border-line overflow-hidden">
          {rows.map((s) => (
            <div key={s.domaine} onClick={() => nav(`/explorer/${s.domaine}`)} className="cursor-pointer grid grid-cols-[auto_1fr_auto] md:grid-cols-[auto_1fr_130px_auto] items-center gap-x-4 gap-y-2 px-4 sm:px-5 py-3.5 border-b border-line last:border-0 hover:bg-paper/50">
              <CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="w-10 h-10" pad="p-1.5" />
              <div className="min-w-0">
                <p className="font-bold truncate">{s.nom} <span className="font-normal">{drapeau(s.pays)}</span></p>
                <p className="text-[13px] text-ink-soft line-clamp-1">{s.description}</p>
                {(s.canaux ?? []).length > 0 && <p className="mt-0.5 text-[12px] text-ink-faint truncate">{s.canaux.slice(0, 4).map((c) => CANAL_FR[c] ?? c).join(", ")}</p>}
              </div>
              <div className="text-right">
                {s.mrr > 0 ? <><p className="font-black tnum" style={HF}>{dollar(s.mrr)}</p><p className="text-[11px] text-ink-faint">par mois, vérifié</p></> : s.preuve ? <p className="text-[12px] text-ink-soft max-w-[140px] line-clamp-2">{s.preuve}</p> : <p className="text-[12px] text-ink-faint">Non public</p>}
                {s.crois != null && s.mrr > 0 && <p className={cx("text-[12px] font-bold tnum", s.crois > 0 ? "text-good" : "text-bad")}>{s.crois > 0 ? "+" : ""}{Math.round(s.crois)} %</p>}
              </div>
              <button onClick={(e) => { e.stopPropagation(); nav(`/explorer/lancer?d=${s.domaine}`); }} className="col-span-3 md:col-span-1 justify-self-end rounded-xl bg-accent text-white px-4 py-2 text-[13px] font-bold hover:bg-accent-dark">Lancer ma version</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Lancer ma version : un SaaS inspiré d'un SaaS qui marche
/** N'importe quel SaaS, même absent de la base : on colle son adresse. */
function AutreSaas({ grand = false }) {
  const nav = useNavigate();
  const [u, setU] = useState("");
  const go = (e) => { e.preventDefault(); const d = u.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase(); if (d.includes(".")) { setU(""); nav(`/explorer/lancer?d=${encodeURIComponent(d)}`); } };
  return (
    <form onSubmit={go} className={cx("flex gap-2", grand ? "w-full max-w-xl" : "")}>
      <input value={u} onChange={(e) => setU(e.target.value)} placeholder={grand ? "adresse du SaaS à concurrencer, ex. notion.so" : "Un autre SaaS : son adresse"} className={cx("flex-1 min-w-0 rounded-xl border border-line bg-white px-3 outline-none focus:border-ink", grand ? "py-3 text-[15px]" : "py-2 text-[13.5px] w-56")} />
      <button className={cx("shrink-0 rounded-xl bg-ink text-white font-bold hover:bg-black", grand ? "px-5 py-3 text-[15px]" : "px-3 py-2 text-[13px]")}>{grand ? "Lancer ma version" : "OK"}</button>
    </form>
  );
}
const eurs = (n) => `${Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;
// Le chemin unique : choisir → son aperçu → ton projet → construit → en ligne
const ETAPES_PARCOURS = ["Choisir un SaaS", "Son aperçu", "Ton projet", "Ta version construite", "En ligne"];
function Parcours({ etape }) {
  return (
    <ol className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px] print:hidden" aria-label="Étapes">
      {ETAPES_PARCOURS.map((t, i) => (
        <li key={t} className="flex items-center gap-1.5">
          <span className={cx("rounded-full px-2.5 py-1 font-semibold", i < etape ? "bg-[#DCFCE7] text-[#166534]" : i === etape ? "bg-ink text-white" : "bg-paper text-ink-faint")}>{i < etape ? "✓ " : `${i + 1}. `}{t}</span>
          {i < ETAPES_PARCOURS.length - 1 && <span className="text-ink-faint">›</span>}
        </li>
      ))}
    </ol>
  );
}

// Ce que la version construite par Bingoo! fera, et ce qu'elle ne fera pas encore
const FERA = ["Site, comptes de tes clients, essai gratuit et abonnements (ton Stripe)", "Les écrans propres à son type de logiciel : éditeur de documents, tableau de projets, formulaires, toile de création, vitrine, assistant intégré, agenda…", "Pages publiques sans compte : réservation, formulaire, avis, commande", "Vrais e-mails : confirmations, rappels planifiés, relances", "Documents PDF (devis, factures, contrats), photos et fichiers", "Assistant intégré qui rédige, résume et analyse", "Agenda à ajouter dans Google Agenda ou Outlook"];
const FERA_PAS = ["Vidéo, image ou son générés", "Appli mobile native ou extension de navigateur", "SMS", "Synchronisation dans les deux sens avec Google, Outlook ou un autre logiciel"];
function CeQueTaCopieFera({ saas, compact = false }) {
  return (
    <div className={cx("rounded-2xl border p-4", saas?.constructible === false ? "border-[#FED7AA] bg-[#FFF7ED]" : "border-line bg-white")}>
      <p className="font-bold text-[15px]">Ce que ta version fera dès le premier jour</p>
      {saas?.constructible === false && <p className="mt-1 text-[13.5px] text-[#9A3412]">Certaines fonctions de {saas.nom} (connexion à d'autres services, publication automatique, données achetées…) seront adaptées : Bingoo! construit la version la plus proche possible, et tu l'ajustes ensuite.</p>}
      <div className={cx("mt-2 grid gap-x-6 gap-y-1 text-[13.5px]", compact ? "" : "sm:grid-cols-2")}>
        <ul className="space-y-1">{FERA.map((t) => <li key={t} className="flex gap-1.5"><span className="text-[#15803D]">✓</span>{t}</li>)}</ul>
        <ul className="space-y-1 text-ink-soft"><li className="font-semibold text-ink">Pas encore :</li>{FERA_PAS.map((t) => <li key={t} className="flex gap-1.5"><span>–</span>{t}</li>)}</ul>
      </div>
    </div>
  );
}
function Lancer() {
  const nav = useNavigate();
  const loc = useLocation();
  const { ws } = useWs();
  const toast = useToast();
  const qs = new URLSearchParams(loc.search);
  const d = qs.get("d") ?? "";
  // L'angle choisi dans « Trouver mon SaaS » (version française, pour un métier, en plus simple) guide la construction
  const angleType = qs.get("angle");
  const angleMetier = qs.get("m") ?? "";
  const [saas, setSaas] = useState(null);
  const [p, setP] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [construit, setConstruit] = useState(null);
  // Une fois construit : une fonction est « dans ta version » seulement si un écran construit la couvre vraiment (mots en commun)
  const motsDe = (t) => new Set(String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 5));
  const motsConstruits = (construit?.ecrans ?? []).length ? motsDe((construit.ecrans ?? []).map((e) => `${e.titre} ${e.but ?? ""} ${(e.fonctions ?? []).join(" ")}`).join(" ")) : null;
  const faitDeja = motsConstruits ? (t) => { const m = [...motsDe(t)]; const n = m.filter((w) => motsConstruits.has(w) || [...motsConstruits].some((c) => c.startsWith(w.slice(0, 6)))).length; return n >= 2 || (m.length && n / m.length >= 0.4); } : null;
  // Un abonnement = un SaaS : si le sien est déjà construit, un autre coûte des crédits (le serveur le refuse sinon)
  const [autre, setAutre] = useState(null);
  useEffect(() => {
    Promise.all([
      supabase.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).not("statut", "in", "(remplace,erreur,validation,retire)"),
      fn("r/credits", { workspace_id: ws.id }).catch(() => null),
    ]).then(([a, c]) => setAutre({ deja: (a.count ?? 0) > 0, solde: Number(c?.solde ?? 0) }));
  }, [ws.id]);
  const COUT_AUTRE = 60;
  const bloque = !!autre?.deja && autre.solde < COUT_AUTRE;
  useEffect(() => { if (p?.id) supabase.from("saas_apps").select("statut, spec->ecrans, spec->formules, domaine_statut, public").eq("projet_id", p.id).maybeSingle().then(({ data }) => setConstruit(data ?? null)); }, [p?.id]);
  useEffect(() => {
    supabase.from("saas_liste").select("nom, domaine, categorie, description, pays, prix_entree_eur, succes, constructible").eq("domaine", d).maybeSingle().then(({ data }) => setSaas(data ?? null));
    supabase.from("saas_projets").select("id, data, at, statut").eq("workspace_id", ws.id).eq("data->inspire->>domaine", d).eq("statut", "pret").order("at", { ascending: false }).limit(1).then(({ data }) => setP(data?.[0] ? { id: data[0].id, ...data[0].data } : null));
  }, [d, ws.id]);
  // Le projet se prépare en tâche de fond (une à deux minutes) : on interroge la base toutes les 4 secondes
  const generer = async () => {
    if (niv(ws) < 2) { nav("/abonnement"); return; }
    if (bloque) { nav("/abonnement#credits"); return; }
    setBusy(true);
    try {
      const a = angleType && saas ? angleDe(saas, { metier: angleMetier }, angleType) : null;
      const { id } = await fn("r/saas-lancer", { workspace_id: ws.id, domaine: d, angle: a ? `${a.titre}. ${a.brief}` : null });
      for (let i = 0; i < 75; i++) {
        await new Promise((r) => setTimeout(r, 4000));
        const { data } = await supabase.from("saas_projets").select("data, statut, erreur").eq("id", id).maybeSingle();
        if (data?.statut === "pret") { setP({ id, ...data.data }); return; }
        if (data?.statut === "erreur") throw new Error("La préparation a échoué, réessaie dans un instant.");
      }
      throw new Error("C'est plus long que prévu : reviens sur cette page dans quelques minutes.");
    } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };
  const Bloc = ({ titre, sous, children, className }) => <section className={cx("rounded-2xl bg-white border border-line p-5 break-inside-avoid", className)}><h2 className="font-bold text-[17px]">{titre}</h2>{sous && <p className="text-[12.5px] text-ink-faint">{sous}</p>}<div className="mt-3">{children}</div></section>;
  if (p === undefined) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  const nomInspi = saas?.nom ?? p?.inspire?.nom ?? d;
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 print:py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button onClick={() => nav(saas ? `/explorer/${d}` : "/explorer/idees")} className="text-[13px] text-ink-soft hover:text-ink">← {saas ? nomInspi : "Idées et réussites"}</button>
        <AutreSaas />
      </div>
      <Parcours etape={!p ? 1 : !(construit?.ecrans ?? []).length ? 2 : construit.domaine_statut === "ok" || construit.public ? 4 : 3} />
      {!p ? (
        <div className="mt-4 rounded-3xl border border-line bg-white p-8">
          <p className="text-[13px] font-bold uppercase tracking-wide text-accent-dark">Lancer ma version</p>
          <h1 className="mt-2 text-[32px] sm:text-[42px] font-black leading-[1.05] text-ink" style={HF}>{nomInspi ? `${nomInspi} marche. Lance ta version, à ton nom.` : "Lance ton SaaS, à ton nom."}</h1>
          {angleType && saas && <p className="mt-3 inline-block rounded-lg bg-accent-soft px-3 py-1.5 text-[15px] font-semibold text-accent-dark">Ta version : {angleDe(saas, { metier: angleMetier }, angleType).court}</p>}
          <p className="mt-3 max-w-2xl text-ink-soft text-[16px]">Bingoo! construit {nomInspi ? `ta version de ${nomInspi}` : "ton SaaS"} et la met en ligne : ton site, les comptes de tes clients, l'abonnement avec ton Stripe, ton domaine. D'abord, il prépare ton projet en une à deux minutes : chaque fonctionnalité et ton équivalent, tes prix face aux siens et ton plan sur 12 mois. Ensuite, un clic pour construire.</p>
          <p className="mt-3 text-[13px] text-ink-faint">Concurrence loyale : les mêmes fonctionnalités, mais ton nom, tes mots et ton design. Reprendre la marque, les textes mot pour mot ou le design {nomInspi ? `de ${nomInspi}` : "d'un concurrent"} exposerait à des poursuites.</p>
          {autre?.deja && <div className={cx("mt-5 max-w-2xl rounded-xl px-4 py-3 text-[14px]", bloque ? "bg-paper border border-line text-ink-soft" : "bg-accent-soft text-ink")}>
            <b className="text-ink">Ton abonnement comprend un SaaS, et le tien est déjà construit.</b> Un autre SaaS coûte {COUT_AUTRE} crédits, et ton premier reste en ligne.{bloque ? ` Il te manque ${COUT_AUTRE - autre.solde} crédits.` : ` Tu as ${autre.solde} crédits.`}
          </div>}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button onClick={generer} disabled={busy || autre === null} className={cx("rounded-xl px-7 py-3.5 font-bold disabled:opacity-60", bloque ? "bg-line text-ink-faint cursor-pointer hover:bg-line" : "bg-accent text-white hover:bg-accent-dark")}>{busy ? "Préparation de ton projet… (une à deux minutes)" : niv(ws) < 2 ? "Disponible avec une offre payante" : bloque ? "Préparer mon projet" : autre?.deja ? `Préparer mon projet · ${COUT_AUTRE} crédits` : "Préparer mon projet"}</button>
            {bloque && <a href="#/abonnement#credits" className="rounded-xl bg-ink px-5 py-3.5 font-bold text-white hover:opacity-90">Recharger des crédits</a>}
            {d && <a href={`#/explorer/connecteur?domaine=${encodeURIComponent(d)}&nom=${encodeURIComponent(nomInspi || d)}`} className="rounded-xl border border-ink/15 bg-white px-5 py-3.5 font-bold hover:border-ink/40">Le faire avec ChatGPT ou Claude</a>}
          </div>
        </div>
      ) : null}
      {!p && <div className="mt-4"><CeQueTaCopieFera saas={saas} /></div>}
      {!p && <Apercu domaine={d} />}
      {!p ? null : (
        <>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[13px] font-semibold text-accent-dark">Ta version de {nomInspi}</p>
              <h1 className="mt-1 text-[36px] sm:text-[46px] font-black leading-[1.02]" style={HF}>{p.nom}</h1>
              <p className="mt-1 text-[18px] text-ink-soft max-w-3xl">{p.pitch}</p>
            </div>
            <div className="flex gap-2 print:hidden">
              <button onClick={() => window.print()} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[14px] font-semibold hover:border-ink-faint">Imprimer ou PDF</button>
              <button onClick={generer} disabled={busy} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[14px] font-semibold hover:border-ink-faint disabled:opacity-60">{busy ? "Nouvelle version…" : "Autre version"}</button>
            </div>
          </div>

          <Construire projet={p} />
          <Budget projet={p} inspire={saas} />

          <div className="mt-5 grid md:grid-cols-2 gap-4">
            <Bloc titre="Le besoin">{<><p className="text-[14.5px]">{p.probleme}</p><p className="mt-2 text-[14px] text-ink-soft"><b className="text-ink">Pour qui :</b> {p.cible}</p></>}</Bloc>
            <Bloc titre="Le marché" sous="Relevé dans la base Explorer">
              <div className="grid grid-cols-3 gap-2 text-center">
                {[[p.inspire?.prix != null ? `${p.inspire.prix} €` : p.inspire?.usage ? "à l'usage" : "—", p.inspire?.prix == null && p.inspire?.usage ? p.inspire.usage : `prix d'entrée de ${nomInspi}`], [p.marche?.mediane != null ? `${p.marche.mediane} €` : "—", "prix médian du marché"], [p.marche?.concurrents ?? "—", "concurrents suivis"]].map(([v, l]) => <div key={l} className="rounded-xl bg-paper py-3"><p className="text-[22px] font-black tnum" style={HF}>{v}</p><p className="text-[11.5px] text-ink-faint px-1">{l}</p></div>)}
              </div>
            </Bloc>
          </div>

          {p.equivalences?.length > 0 && (
            <Bloc className="mt-4" titre="Fonction par fonction" sous={`Ce que fait ${nomInspi}, lu sur son site, et ton équivalent`}>
              <table className="w-full text-[14px]"><thead><tr className="text-left text-[12px] text-ink-faint"><th className="pb-1.5 font-medium w-1/2">Chez {nomInspi}</th><th className="pb-1.5 font-medium">Chez {p.nom}</th></tr></thead>
                <tbody>{p.equivalences.map((x, i) => <tr key={i} className="border-t border-line align-top"><td className="py-2 pr-4 text-ink-soft">{x.chez_eux}</td><td className="py-2 font-medium">{faitDeja ? (faitDeja(x.chez_toi) ? <span className="mr-1.5 rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[11px] font-bold text-[#166534]">Dans ta version</span> : <span className="mr-1.5 rounded bg-paper px-1.5 py-0.5 text-[11px] font-bold text-ink-soft">À ajouter</span>) : x.v1 === false ? <span className="mr-1.5 rounded bg-paper px-1.5 py-0.5 text-[11px] font-bold text-ink-soft">Plus tard</span> : x.v1 === true ? <span className="mr-1.5 rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[11px] font-bold text-[#166534]">Dans ta version</span> : "✓ "}{x.chez_toi}</td></tr>)}</tbody></table>
              {faitDeja ? <p className="mt-2 text-[12.5px] text-ink-faint">« Dans ta version » : comparé aux écrans réellement construits. « À ajouter » : demande-le dans l'atelier en une phrase, ou fais-le coder ensuite (le texte pour un développeur est plus bas).</p>
                : p.equivalences.some((x) => x.v1 === false) && <p className="mt-2 text-[12.5px] text-ink-faint">« Plus tard » : Bingoo! ne le construit pas encore ; tu pourras le faire coder ensuite (le texte pour un développeur est plus bas).</p>}
            </Bloc>
          )}
          <h2 className="mt-6 font-bold text-[20px]">Tes petits plus face à {nomInspi}</h2>
          <div className="mt-2 grid md:grid-cols-3 gap-3">{(p.differences ?? []).map((x, i) => <div key={i} className="rounded-2xl bg-accent-soft/60 border border-accent/20 p-4 break-inside-avoid"><p className="font-bold">{x.angle}</p><p className="mt-1 text-[14px] text-ink-soft">{x.pourquoi}</p></div>)}</div>

          <div className="mt-4 grid lg:grid-cols-2 gap-4">
            <Bloc titre={faitDeja ? "Pour aller plus loin avec un développeur" : "Le MVP à coder"} sous={`${(p.mvp ?? []).reduce((a, x) => a + Number(x.semaines || 0), 0)} semaines au total, estimées pour une personne`}>
              <ol className="space-y-2">{(p.mvp ?? []).map((x, i) => <li key={i} className="flex gap-3"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-white text-[12px] font-bold">{i + 1}</span><div className="flex-1"><p className="font-semibold text-[14.5px]">{x.fonction} <span className="font-normal text-ink-faint text-[12.5px]">· {x.semaines} sem.</span></p><p className="text-[13.5px] text-ink-soft">{x.pourquoi}</p></div></li>)}</ol>
              {p.plus_tard?.length > 0 && <div className="mt-3"><p className="text-[12px] font-bold uppercase tracking-wide text-ink-faint">Plus tard</p><div className="mt-1 flex flex-wrap gap-1.5">{p.plus_tard.map((x) => <span key={x} className="rounded-full bg-paper px-2.5 py-1 text-[12.5px]">{x}</span>)}</div></div>}
            </Bloc>
            <Bloc titre="Les outils" sous={`Environ ${eurs(p.plan?.couts_fixes ?? 0)} par mois au démarrage`}>
              <table className="w-full text-[14px]"><tbody>{(p.stack ?? []).map((x, i) => <tr key={i} className="border-t border-line first:border-0"><td className="py-2 text-ink-soft">{x.brique}</td><td className="py-2 font-semibold">{x.outil}</td><td className="py-2 text-right tnum">{x.cout_mois ? eurs(x.cout_mois) : "gratuit"}</td></tr>)}</tbody></table>
            </Bloc>
          </div>

          <h2 className="mt-6 font-bold text-[20px]">Tes prix</h2>
          <div className="mt-2 grid md:grid-cols-3 gap-3">{(construit?.formules?.length ? construit.formules : p.formules ?? []).map((f, i) => <div key={i} className={cx("rounded-2xl border p-5 break-inside-avoid", i === 1 ? "bg-ink text-white border-ink" : "bg-white border-line")}><p className="font-bold">{f.nom}</p><p className="mt-1 text-[32px] font-black tnum" style={HF}>{eurs(f.prix)}<span className={cx("text-[13px] font-medium", i === 1 ? "text-white/60" : "text-ink-faint")}> / mois</span></p><p className={cx("text-[13.5px]", i === 1 ? "text-white/75" : "text-ink-soft")}>{f.pour}</p><ul className="mt-2 space-y-1 text-[13.5px]">{(f.inclus ?? []).map((x) => <li key={x}>✓ {x}</li>)}</ul></div>)}</div>

          <Bloc className="mt-4" titre="Le plan d'affaires sur 12 mois" sous={`Calculé à partir des hypothèses ci-dessous, prix moyen ${eurs(p.plan?.prix_moyen ?? 0)} par mois et par client, frais de paiement 3 %. Ce sont des hypothèses prudentes, pas une promesse.`}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[[p.hypotheses?.clients_mois_1, "clients le 1er mois"], [`${p.hypotheses?.croissance_mensuelle_pct} %`, "croissance par mois"], [`${p.hypotheses?.churn_mensuel_pct} %`, "clients perdus par mois"], [p.plan?.equilibre ? `mois ${p.plan.equilibre}` : "après 12 mois", "rentable à partir de"]].map(([v, l]) => <div key={l} className="rounded-xl bg-paper p-3"><p className="text-[20px] font-black tnum" style={HF}>{v}</p><p className="text-[12px] text-ink-faint">{l}</p></div>)}
            </div>
            <div className="mt-4"><LineChart points={(p.plan?.mois ?? []).map((m) => ({ v: m.mrr, label: `M${m.mois}` }))} height={160} unit=" €" /></div>
            <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-[13.5px] tnum">
              <thead><tr className="text-left text-[12px] text-ink-faint"><th className="py-1.5 font-medium">Mois</th><th className="font-medium">Nouveaux</th><th className="font-medium">Clients</th><th className="font-medium">Revenu mensuel</th><th className="font-medium">Charges</th><th className="font-medium">Résultat</th><th className="font-medium">Cumul</th></tr></thead>
              <tbody>{(p.plan?.mois ?? []).map((m) => <tr key={m.mois} className="border-t border-line"><td className="py-1.5">{m.mois}</td><td>{m.nouveaux}</td><td>{m.clients}</td><td className="font-semibold">{eurs(m.mrr)}</td><td>{eurs(m.charges)}</td><td className={m.resultat >= 0 ? "text-[#15803D]" : "text-[#B91C1C]"}>{eurs(m.resultat)}</td><td className={m.cumul >= 0 ? "text-[#15803D]" : "text-[#B91C1C]"}>{eurs(m.cumul)}</td></tr>)}</tbody>
            </table></div>
            <p className="mt-2 text-[12px] text-ink-faint">Sans salaire ni marketing payant : à ajouter selon ta situation. Je ne suis pas un conseiller financier ; vérifie ces chiffres avant d'investir.</p>
          </Bloc>

          <div className="mt-4 grid lg:grid-cols-2 gap-4">
            <Bloc titre="Trouver tes premiers clients">{<ul className="space-y-2">{(p.acquisition ?? []).map((x, i) => <li key={i}><p className="font-semibold text-[14.5px]">{x.canal}</p><p className="text-[13.5px] text-ink-soft">{x.comment}</p></li>)}</ul>}</Bloc>
            <Bloc titre="Les risques et la parade">{<ul className="space-y-2">{(p.risques ?? []).map((x, i) => <li key={i}><p className="font-semibold text-[14.5px]">{x.risque}</p><p className="text-[13.5px] text-ink-soft">{x.parade}</p></li>)}</ul>}</Bloc>
          </div>
          {p.construction && (
            <Bloc className="mt-4" titre="Le cahier des charges" sous="Pour aller plus loin avec ton propre code ou un développeur : tout ton SaaS décrit en un texte.">
              <textarea readOnly value={p.construction} rows={10} className="w-full rounded-xl border border-line bg-paper p-3 text-[13px] font-mono leading-relaxed" />
              <button onClick={() => { navigator.clipboard?.writeText(p.construction).then(() => toast("Texte copié"), () => toast("Copie impossible : sélectionne le texte", "bad")); }} className="mt-2 rounded-xl bg-ink text-white px-4 py-2.5 text-[14px] font-bold hover:bg-black print:hidden">Copier le texte</button>
            </Bloc>
          )}
          <p className="mt-4 text-[12px] text-ink-faint">Projet préparé par Bingoo! à partir des données de la base Explorer. Ta version de {nomInspi}, sans en reprendre le nom, les textes mot pour mot ni le design. Vérifie la disponibilité du nom (INPI, nom de domaine) avant de le déposer.</p>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Bingoo! construit le SaaS
// Une vraie application en ligne (site, comptes, écrans avec données), hébergée sur #/app/<slug>, modifiable en une phrase.
// ---------------------------------------------------------------- Son aperçu, avant de préparer le projet (sans IA)
// Mêmes chiffres que sur les cartes : une seule croissance (arrondie), les canaux déclarés si le site n'en montre pas
const croissanceDe = (s) => { const v = parseFloat(String(s?.succes?.croissance_30j ?? s?.trustmrr?.croissance_mrr_30j ?? "").replace(",", ".").replace("%", "")); return Number.isFinite(v) ? v : null; };
const pct30 = (c) => `${c > 0 ? "+" : ""}${Math.round(c).toLocaleString("fr-FR")} %`;
const preuveSansCroissance = (p) => (p ?? "").replace(/\s*\([+-−]?[\d.,\s]+\s?% en 30 jours\)/, "");
const raisonFr = (r) => r.replace("copie une niche, pas tout le produit", "lance-toi sur une niche, pas sur tout le produit");
function Apercu({ domaine }) {
  const nav = useNavigate();
  const [a, setA] = useState(undefined);
  useEffect(() => { supabase.rpc("saas_apercu", { d: domaine }).then(({ data }) => setA(data ?? null)); }, [domaine]);
  if (!a) return null;
  const canaux = METHODE.filter(([k]) => a.methode?.[k]);
  const Carte = ({ titre, children }) => <section className="rounded-2xl bg-white border border-line p-5"><h2 className="font-bold text-[16px]">{titre}</h2><div className="mt-2 text-[14px]">{children}</div></section>;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-2">
        {a.succes?.preuve && <span className={cx("rounded-lg px-3 py-1.5 text-[13.5px] font-semibold", preuveFaible(a.succes) ? "bg-paper text-ink-soft" : "bg-[#FEF3C7] text-[#78350F]")}>{preuveFaible(a.succes) ? "Revenu vérifié : " : ""}{preuveSansCroissance(a.succes.preuve)}{a.croissance != null ? ` (${pct30(a.croissance)} en 30 jours)` : ""}</span>}
        {a.copiable != null && <span className={cx("rounded-lg px-3 py-1.5 text-[13.5px] font-semibold", a.copiable >= 60 ? "bg-[#DCFCE7] text-[#166534]" : "bg-paper text-ink-soft")}>{a.copiable >= 60 ? "Facile à lancer" : a.copiable >= 30 ? "À lancer avec un angle précis" : "Difficile à lancer tel quel"} · {a.copiable}/100</span>}
        <span className="text-[12.5px] text-ink-faint">Tiré de ce que Bingoo! a déjà relevé</span>
      </div>
      <div className="mt-3 grid md:grid-cols-3 gap-3">
        <Carte titre="Ce qu'il vend">
          <p>{resumeFr(a)}</p>
          {!enFrancais(a) && a.description && <p lang="en" className="mt-1.5 text-[12.5px] text-ink-faint">Sur son site : {a.description}</p>}
          {(a.formules ?? []).length > 0 && <ul className="mt-2 space-y-1">{a.formules.slice(0, 4).map((f) => <li key={f.nom} className="flex justify-between gap-3 text-[13.5px]"><span>{f.nom}</span><span className="tnum text-ink-soft">{f.prix}</span></li>)}</ul>}
        </Carte>
        <Carte titre="Pourquoi lui">
          {(a.copiable_raisons ?? []).length ? <ul className="space-y-1">{a.copiable_raisons.map((r) => /^En croissance \(/.test(r) ? (a.croissance > 0 ? `En croissance (${pct30(a.croissance)} en 30 jours)` : null) : raisonFr(r)).filter(Boolean).map((r) => <li key={r} className={/Géant|Grosse|devis|Pas encore de revenu|très faible/.test(r) ? "text-ink-soft" : ""}>{/Géant|Grosse|devis|Pas encore de revenu|très faible/.test(r) ? "– " : "✓ "}{r}</li>)}</ul> : <p className="text-ink-soft">Pas encore assez de données sur ce SaaS.</p>}
        </Carte>
        <Carte titre="Comment il trouve ses clients">
          {canaux.length ? <ul className="space-y-1">{canaux.map(([k, l]) => <li key={k}><a href={a.methode[k]} target="_blank" rel="noopener noreferrer" className="hover:underline">→ {l}</a></li>)}</ul> : (a.canaux ?? []).length ? <><p>{a.canaux.slice(0, 5).map(nomCanal).join(", ")}</p><p className="mt-1 text-[12.5px] text-ink-faint">Déclaré par le fondateur</p></> : <p className="text-ink-soft">Non précisé pour l'instant.</p>}
        </Carte>
      </div>
      <section className="mt-3 rounded-2xl bg-white border border-line p-5">
        <h2 className="font-bold text-[16px]">Qui le fait déjà en France</h2>
        {(a.concurrents_fr ?? []).length ? (
          <>
            <p className="text-[13.5px] text-ink-soft">{a.concurrents_fr.length} SaaS français proches dans la base. Ton angle devra se démarquer d'eux.</p>
            <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">{a.concurrents_fr.map((c) => <button key={c.domaine} onClick={() => nav(`/explorer/${c.domaine}`)} className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2 text-left hover:border-ink-faint"><CompanyLogo name={c.nom} url={`https://${c.domaine}`} className="w-8 h-8" pad="p-1" /><span className="min-w-0"><span className="block font-semibold truncate">{c.nom}</span><span className="block text-[12px] text-ink-faint truncate">{c.preuve ?? (c.prix_entree_eur != null ? `dès ${c.prix_entree_eur} €/mois` : "prix non affiché")}</span></span></button>)}</div>
          </>
        ) : <p className="text-[14px]"><b className="text-[#166534]">Aucun équivalent français repéré</b> <span className="text-ink-soft">parmi les {a.fr_categorie} SaaS français de la catégorie « {a.categorie} » : la place est peut-être à prendre.</span></p>}
      </section>
      <p className="mt-3 text-[13px] text-ink-soft">En préparant ton projet, Bingoo! ajoute : chaque fonctionnalité et ton équivalent, tes prix face aux siens, ton plan d'affaires et ta page de précommande. Puis il construit ta version.</p>
    </div>
  );
}

// ---------------------------------------------------------------- Ouverture : prévenir la liste d'attente (le créateur décide quand)
function OuvertureListe({ app, projet }) {
  const { ws } = useWs();
  const toast = useToast();
  const [l, setL] = useState(null);
  const [busy, setBusy] = useState(false);
  const charger = () => supabase.from("saas_app_liste").select("precommande, prevenu_at").eq("app_id", app.id).limit(2000).then(({ data }) => setL(data ?? []));
  useEffect(() => { charger(); }, [app.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!l || !l.length) return null;
  const attente = l.filter((x) => !x.prevenu_at), pre = attente.filter((x) => x.precommande).length;
  const prevenir = async () => {
    if (!await demander(`Envoyer l'e-mail d'ouverture à ${attente.length} inscrit${attente.length > 1 ? "s" : ""} ?`)) return;
    setBusy(true);
    try { const r = await fn("r/saas-validation", { workspace_id: ws.id, projet_id: projet.id, quoi: "prevenir" }); toast(`${r.envoyes} e-mail${r.envoyes > 1 ? "s" : ""} envoyé${r.envoyes > 1 ? "s" : ""}`); await charger(); }
    catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };
  return (
    <div className="mt-5 rounded-2xl bg-[#D9F96B]/15 border border-[#D9F96B]/30 p-4 flex flex-wrap items-center justify-between gap-3">
      {attente.length ? (
        <>
          <p className="text-[14px]"><b>{attente.length} personne{attente.length > 1 ? "s" : ""} attend{attente.length > 1 ? "ent" : ""} l'ouverture</b>{pre ? `, dont ${pre} qui ont déjà payé leur précommande` : ""}. Préviens-les : celles qui ont précommandé retrouvent leur accès en créant leur compte avec la même adresse.</p>
          <button onClick={prevenir} disabled={busy} className="rounded-xl bg-accent px-5 py-2.5 text-[14px] font-bold hover:bg-accent-dark disabled:opacity-60">{busy ? "Envoi…" : "Prévenir mes inscrits"}</button>
        </>
      ) : <p className="text-[14px] text-white/75">✓ Tes {l.length} inscrits ont été prévenus de l'ouverture.</p>}
    </div>
  );
}

// ---------------------------------------------------------------- Valider avant de construire : page de précommande
function Validation({ projet, app, recharger }) {
  const { ws } = useWs();
  const toast = useToast();
  const [liste, setListe] = useState([]);
  const [busy, setBusy] = useState(false);
  const v = app?.validation?.actif ? app.validation : null;
  useEffect(() => { if (v) supabase.from("saas_app_liste").select("email, formule, precommande, montant, at").eq("app_id", app.id).order("at", { ascending: false }).limit(200).then(({ data }) => setListe(data ?? [])); }, [app?.id, v?.actif]); // eslint-disable-line react-hooks/exhaustive-deps
  const creer = async () => { setBusy(true); try { await fn("r/saas-validation", { workspace_id: ws.id, projet_id: projet.id, quoi: "creer" }); await recharger(); toast("Ta page de précommande est en ligne"); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  const [cle, setCle] = useState("");
  const brancher = async () => { setBusy(true); try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "paiement", cle: cle.trim(), actif: true }); setCle(""); await recharger(); toast("Stripe branché : les précommandes sont ouvertes"); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  const regler = async (champs) => { try { await fn("r/saas-validation", { workspace_id: ws.id, projet_id: projet.id, quoi: "reglages", ...champs }); await recharger(); } catch (x) { toast(x.message, "bad"); } };
  if (!v) return (
    <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-5 max-w-3xl">
      <p className="font-bold text-[16px]">Valide avant de construire</p>
      <p className="mt-1 text-[14px] text-white/70">Mets en ligne une page de lancement de {projet.nom} en un clic : les visiteurs laissent leur e-mail ou précommandent avec une remise de premier client. Fixe-toi un objectif (par exemple 10 précommandes) : s'il est atteint, construis. Sinon, change d'angle avant d'y passer des semaines.</p>
      <button onClick={creer} disabled={busy} className="mt-4 rounded-xl bg-white text-ink px-5 py-2.5 text-[14px] font-bold hover:bg-white/90 disabled:opacity-60">{busy ? "Mise en ligne…" : "Créer ma page de précommande"}</button>
    </div>
  );
  const lien = lienApp(app.slug, app.domaine_statut === "ok" ? app.domaine : null);
  const pre = liste.filter((x) => x.precommande), total = pre.reduce((a, x) => a + Number(x.montant || 0), 0);
  const pct = Math.min(100, Math.round((pre.length / Math.max(1, v.objectif ?? 10)) * 100));
  return (
    <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="font-bold text-[16px]">Ta page de précommande est en ligne</p><p className="text-[13px] text-white/60 break-all">{lien}</p></div>
        <div className="flex flex-wrap gap-2">
          <a href={lien} target="_blank" rel="noreferrer" className="rounded-xl bg-accent px-4 py-2 text-[13.5px] font-bold hover:bg-accent-dark">Ouvrir ↗</a>
          <button onClick={() => navigator.clipboard?.writeText(lien).then(() => toast("Lien copié"))} className="rounded-xl bg-white/10 px-4 py-2 text-[13.5px] font-semibold hover:bg-white/20">Copier le lien</button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[[liste.length, "inscrits"], [pre.length, `précommandes sur ${v.objectif ?? 10}`], [`${Math.round(total).toLocaleString("fr-FR")} €`, "encaissés"]].map(([n, l]) => <div key={l} className="rounded-xl bg-white/5 p-3"><p className="text-[22px] font-black tnum" style={HF}>{n}</p><p className="text-[12px] text-white/55">{l}</p></div>)}
      </div>
      <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[#D9F96B]" style={{ width: `${pct}%` }} /></div>
      <p className="mt-2 text-[13px] text-white/70">{pre.length >= (v.objectif ?? 10) ? "Objectif atteint : le marché a dit oui. Construis ton SaaS, tes clients t'attendent." : `Encore ${(v.objectif ?? 10) - pre.length} précommande${(v.objectif ?? 10) - pre.length > 1 ? "s" : ""} pour valider. Partage le lien là où sont tes clients.`}</p>
      {!app.paiement?.actif && (
        <div className="mt-3 rounded-xl bg-white/5 p-3">
          <p className="text-[13px] text-[#D9F96B]">Pour encaisser les précommandes, branche ton compte Stripe. En attendant, la page récolte les e-mails.</p>
          <div className="mt-2 flex flex-wrap gap-2"><input type="password" value={cle} onChange={(e) => setCle(e.target.value)} placeholder="Clé secrète Stripe (sk_live_… ou rk_live_…)" autoComplete="off" className="flex-1 min-w-[220px] rounded-lg bg-white/10 border border-white/15 px-3 py-2 text-[13.5px]" />
            <button disabled={busy || cle.trim().length < 20} onClick={brancher} className="rounded-lg bg-white text-ink px-4 py-2 text-[13.5px] font-bold disabled:opacity-50">Brancher Stripe</button></div>
          <p className="mt-1.5 text-[12px] text-white/45">Dans Stripe : Développeurs → Clés API. La clé reste côté serveur : elle n'apparaît jamais dans ta page.</p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-[13px] text-white/70">
        <label className="flex items-center gap-2">Objectif <input type="number" min={1} defaultValue={v.objectif ?? 10} onBlur={(e) => Number(e.target.value) !== v.objectif && regler({ objectif: e.target.value })} className="w-16 rounded-lg bg-white/10 border border-white/15 px-2 py-1" /> précommandes</label>
        <label className="flex items-center gap-2">Remise des premiers <input type="number" min={0} max={90} defaultValue={v.remise ?? 30} onBlur={(e) => Number(e.target.value) !== v.remise && regler({ remise: e.target.value })} className="w-16 rounded-lg bg-white/10 border border-white/15 px-2 py-1" /> %</label>
      </div>
      {liste.length > 0 && <details className="mt-3"><summary className="cursor-pointer text-[13px] text-white/70">Voir les {liste.length} inscrits</summary><ul className="mt-2 max-h-48 overflow-y-auto text-[13px] divide-y divide-white/10">{liste.map((x) => <li key={x.email} className="py-1.5 flex justify-between gap-3"><span className="truncate">{x.email}</span><span className={x.precommande ? "text-[#D9F96B] font-semibold" : "text-white/45"}>{x.precommande ? `précommande ${x.formule ?? ""} · ${x.montant} €` : "liste d'attente"}</span></li>)}</ul></details>}
      <p className="mt-3 text-[12.5px] text-white/50">Quand tu construis, Bingoo! garde la même adresse : ta page de précommande devient ton SaaS, et ta liste reste ici.</p>
    </div>
  );
}

// ---------------------------------------------------------------- Ton budget : ce que coûte le lancement, et ce que rapporte chaque euro de pub
// Coûts certains (abonnement Bingoo!, domaine, frais Stripe) + simulation sur 12 mois à partir de TES hypothèses (modifiables).
const BINGOO_PRO = 39.99; // €/mois (formule 1 mois), construction, hébergement, e-mails et paiements inclus
const DOMAINE_AN = 12; // ≈ €/an pour un .com ou un .fr
const STRIPE = (prix) => prix * 0.015 + 0.25; // carte européenne standard
function Budget({ projet, inspire }) {
  const cle = `bingoo-budget:${projet.id}`;
  const prixDefaut = Math.round(projet.plan?.prix_moyen ?? projet.formules?.[1]?.prix ?? projet.formules?.[0]?.prix ?? 29);
  const [h, setH] = useState(() => {
    const def = { pub: 0, organiques: 3, prix: prixDefaut, cac: prixDefaut * 3, churn: Number(projet.hypotheses?.churn_mensuel_pct ?? 5) };
    try { return { ...def, ...JSON.parse(localStorage.getItem(cle) ?? "{}") }; } catch { return def; }
  });
  const maj = (k, v) => setH((x) => { const n = { ...x, [k]: Math.max(0, Number(v) || 0) }; try { localStorage.setItem(cle, JSON.stringify(n)); } catch { /* stockage indisponible */ } return n; });
  const fixes = BINGOO_PRO + DOMAINE_AN / 12;
  // Simulation mois par mois : nouveaux clients = pub ÷ coût d'acquisition, moins les départs
  const mois = [];
  let clients = 0, cumul = 0, rentable = null;
  for (let m = 1; m <= 12; m++) {
    clients = clients * (1 - h.churn / 100) + Number(h.organiques ?? 0) + (h.cac > 0 ? h.pub / h.cac : 0);
    const revenu = clients * h.prix, frais = clients * STRIPE(h.prix);
    const depenses = fixes + h.pub + frais, resultat = revenu - depenses;
    cumul += resultat;
    if (rentable === null && resultat >= 0) rentable = m;
    mois.push({ m, clients, revenu, depenses, resultat, cumul });
  }
  const fin = mois[11];
  const besoin = -Math.min(0, ...mois.map((x) => x.cumul)); // trésorerie à avancer avant que ça rapporte
  const mrrLeader = inspire?.succes?.mrr ?? (inspire?.succes?.montant ? inspire.succes.montant / 12 : null);
  const e = (n) => `${Math.round(n).toLocaleString("fr-FR")} €`;
  const champ = (k, label, suffixe, pas = 1) => (
    <label key={k} className="flex flex-col gap-1 text-[12.5px] text-ink-soft">{label}
      <span className="flex items-center rounded-xl border border-line bg-white px-3 py-2 focus-within:border-ink"><input type="number" min="0" step={pas} value={h[k]} onChange={(ev) => maj(k, ev.target.value)} className="w-full bg-transparent text-[15px] font-semibold text-ink outline-none tnum" /><span className="text-ink-faint">{suffixe}</span></span>
    </label>
  );
  return (
    <section className="mt-5 rounded-2xl bg-white border border-line p-5 break-inside-avoid">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-bold text-[17px]">Tes chiffres de départ</h2><p className="text-[12.5px] text-ink-faint">Change les chiffres : tout se recalcule.</p></div>
      <div className="mt-3 grid lg:grid-cols-[1fr_1.3fr] gap-5">
        <div>
          <p className="text-[13px] font-semibold">Ce que coûte le lancement, chaque mois</p>
          <table className="mt-1.5 w-full text-[14px]"><tbody>
            <tr className="border-t border-line"><td className="py-1.5">Bingoo! <span className="text-ink-faint text-[12.5px]">(construction, hébergement, e-mails, paiements)</span></td><td className="py-1.5 text-right tnum">{e(BINGOO_PRO)}</td></tr>
            <tr className="border-t border-line"><td className="py-1.5">Nom de domaine <span className="text-ink-faint text-[12.5px]">(≈ {DOMAINE_AN} € par an)</span></td><td className="py-1.5 text-right tnum">{e(DOMAINE_AN / 12)}</td></tr>
            <tr className="border-t border-line"><td className="py-1.5">Frais Stripe <span className="text-ink-faint text-[12.5px]">(1,5 % + 0,25 € par paiement)</span></td><td className="py-1.5 text-right tnum text-ink-soft">{(STRIPE(h.prix)).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} € par client</td></tr>
            <tr className="border-t border-line"><td className="py-1.5 font-semibold">Pour démarrer, sans pub</td><td className="py-1.5 text-right tnum font-semibold">{e(fixes)} / mois</td></tr>
          </tbody></table>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {champ("organiques", "Clients trouvés sans pub, par mois", "clients")}
            {champ("pub", "Budget pub par mois (0 € pour commencer)", "€", 50)}
            {champ("prix", "Ton prix par client", "€/mois")}
            {h.pub > 0 && champ("cac", "Coût pour gagner un client en pub", "€", 5)}
            {champ("churn", "Clients perdus par mois", "%", 0.5)}
          </div>
          <p className="mt-2 text-[12px] text-ink-faint">Par défaut : 3 clients par mois trouvés sans payer (contenu, réseaux, communautés, prospection), 0 € de pub, et {h.churn} % des clients qui partent chaque mois. Ce sont des hypothèses de départ, à remplacer par tes vrais chiffres.</p>
        </div>
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {[[Math.round(fin.clients), "clients au bout d'un an"], [e(fin.revenu), "de revenu mensuel au 12e mois"], [rentable ? `mois ${rentable}` : "après 12 mois", "rentable à partir de"], [besoin > 0 ? e(besoin) : "0 €", besoin > 0 ? "à avancer au total" : "à avancer : tu couvres tes frais"]].map(([v, l]) => <div key={l} className="rounded-xl bg-paper p-3"><p className="text-[19px] font-black tnum" style={HF}>{v}</p><p className="text-[11.5px] text-ink-faint">{l}</p></div>)}
          </div>
          <div className="mt-3 rounded-xl border border-line p-3"><p className="text-[12.5px] text-ink-soft">Revenu mensuel, mois 1 à 12</p><div className="mt-1"><Sparkline pts={mois.map((x) => ({ n: x.revenu }))} h={60} /></div></div>
          <p className="mt-3 text-[13.5px]">{h.pub > 0 ? <>Avec <b>{Number(h.organiques ?? 0)} clients par mois sans payer</b> et <b>{e(h.pub)} de pub</b> (environ {(h.pub / Math.max(h.cac, 1)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} clients de plus), voici ta trajectoire.</> : <>Sans un euro de pub : <b>{Number(h.organiques ?? 0)} clients par mois</b> trouvés grâce au contenu, aux réseaux et à la prospection suffisent à construire un revenu. La pub pourra accélérer plus tard.</>}
            {mrrLeader && fin.revenu > 0 ? <> {inspire.nom} fait {e(mrrLeader / 1.08)} par mois : tu en serais à {Math.max(0.1, (fin.revenu / (mrrLeader / 1.08)) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} % au bout d'un an.</> : null}</p>
        </div>
      </div>
    </section>
  );
}

// Vérification avant livraison : chaque écran est ouvert en coulisses avec les données d'exemple ;
// ceux qui plantent sont réécrits automatiquement, puis tout est revérifié.
function Verification({ app, recharger }) {
  const { ws } = useWs();
  const aFaire = app.verif?.version !== app.version;
  const enReparation = !aFaire && (app.verif?.repare ?? []).length > 0;
  useEffect(() => {
    if (!aFaire) return;
    const ecoute = async (e) => {
      if (e.data?.type !== "bingoo-verif" || e.data.slug !== app.slug) return;
      try { await fn("r/saas-app-verif", { workspace_id: ws.id, app_id: app.id, resultats: e.data.resultats }); } catch { /* réessayé à la prochaine ouverture */ }
      recharger();
    };
    window.addEventListener("message", ecoute);
    return () => window.removeEventListener("message", ecoute);
  }, [aFaire, app.id, app.version]); // eslint-disable-line react-hooks/exhaustive-deps
  // Réparation en cours : la nouvelle version arrive en une à deux minutes
  useEffect(() => {
    if (!enReparation) return;
    const t = setInterval(recharger, 8000), fin = setTimeout(() => clearInterval(t), 4 * 60e3);
    return () => { clearInterval(t); clearTimeout(fin); };
  }, [enReparation, app.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = (app.spec?.ecrans ?? []).length;
  const ko = (app.verif?.resultats ?? []).filter((r) => !r.ok).length;
  return (
    <div className="mt-4 flex items-center gap-2 text-[13.5px]">
      {aFaire ? <><span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-[#D9F96B] animate-spin" /><span className="text-white/80">Bingoo! teste chaque écran de ton SaaS…</span></>
        : enReparation ? <><span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-[#D9F96B] animate-spin" /><span className="text-white/80">Bingoo! répare {app.verif.repare.length} écran{app.verif.repare.length > 1 ? "s" : ""} qui ne s'ouvrai{app.verif.repare.length > 1 ? "ent" : "t"} pas bien…</span></>
        : ko ? <span className="text-[#FCA5A5]">{ko} écran{ko > 1 ? "s" : ""} sur {n} ne s'ouvre{ko > 1 ? "nt" : ""} toujours pas bien. Demande sa correction ci-dessous en une phrase.</span>
        : <span className="text-[#86EFAC]">✓ Testé par Bingoo! : les {n} écrans s'ouvrent et affichent leurs données.</span>}
      {aFaire && <AppCadre slug={app.slug} spec={app.spec} version={app.version} verif className="absolute -left-[9999px] top-0 w-[1200px] h-[800px]" />}
    </div>
  );
}

function Construire({ projet }) {
  const { ws } = useWs();
  const nav = useNavigate();
  const toast = useToast();
  const [app, setApp] = useState(undefined);
  const [ecran, setEcran] = useState("");
  const [demande, setDemande] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [voirLigne, setVoirLigne] = useState(false);
  const charger = () => supabase.from("saas_apps").select("id, slug, statut, etape, erreur, spec, brouillon, version, maj, verif, paiement, domaine, domaine_statut, public, jumeau_at, lancement, ab, email_dom, icones, validation, connexions, github").eq("projet_id", projet.id).maybeSingle().then(({ data }) => { setApp(data ?? null); return data; });
  useEffect(() => { charger(); }, [projet.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Construction ou modification en tâche de fond : on interroge la base toutes les 5 secondes
  useEffect(() => {
    if (app?.statut !== "en_cours") return;
    const t = setInterval(async () => {
      const d = await charger();
      if (d?.statut === "pret" && d.erreur) toast(d.erreur, "bad");
      if (d?.statut === "erreur") toast(d.erreur || "La construction a échoué, réessaie", "bad");
    }, 5000);
    return () => clearInterval(t);
  }, [app?.statut]); // eslint-disable-line react-hooks/exhaustive-deps
  const construire = async () => {
    if (niv(ws) < 2) { nav("/abonnement"); return; }
    try { await fn("r/saas-construire", { workspace_id: ws.id, projet_id: projet.id }); await charger(); }
    catch (x) {
      // Un autre SaaS que celui de l'abonnement : il s'ajoute pour 60 crédits, après confirmation
      if (!/crédits/.test(x.message ?? "")) { toast(x.message, "bad"); return; }
      if (!await demander(`${x.message}\n\nLancer ce SaaS pour 1 500 crédits ?`, { ok: "Lancer pour 1 500 crédits" })) return;
      try { await fn("r/saas-construire", { workspace_id: ws.id, projet_id: projet.id, credits: true }); await charger(); toast("1 500 crédits utilisés : Bingoo! construit ton nouveau SaaS"); }
      catch (y) { toast(y.message, "bad"); if (/Recharge/.test(y.message ?? "")) nav("/abonnement#credits"); }
    }
  };
  const modifier = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    try { const r = await fn("r/saas-app-modifier", { workspace_id: ws.id, app_id: app.id, ecran: ecran || "nouveau", demande }); setDemande(""); await charger(); toast(`Bingoo! code ta modification : l'aperçu arrive dans une minute${r?.credit ? " (25 crédits utilisés)" : ""}`); }
    catch (x) { toast(x.message, "bad"); if (/Recharge/.test(x.message ?? "")) nav("/abonnement#credits"); } finally { setEnvoi(false); }
  };
  if (app === undefined) return null;
  const lien = app ? lienApp(app.slug, app.domaine_statut === "ok" ? app.domaine : null) : "";
  const pret = app?.spec?.ecrans?.length > 0;
  // Modification en attente : l'aperçu montre la nouvelle version, à mettre en ligne ou à abandonner
  const attente = app?.statut !== "en_cours" && app?.brouillon?._modif ? app.brouillon : null;
  const decider = async (valider) => {
    try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: valider ? "brouillon-valider" : "brouillon-annuler" }); await charger(); toast(valider ? "Je la teste sur une version d'aperçu : elle sera en ligne dans une minute si tout fonctionne" : "Modification abandonnée"); setVoirLigne(false); }
    catch (x) { toast(x.message, "bad"); }
  };
  return (
    <section className="mt-5 rounded-3xl bg-ink text-white p-6 sm:p-8 print:hidden">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[13px] font-bold uppercase tracking-wide text-[#D9F96B]">Ton SaaS en ligne</p>
          <h2 className="mt-1 text-[26px] sm:text-[32px] font-black leading-[1.08]" style={HF}>{pret ? `${projet.nom} tourne déjà.` : `Bingoo! construit ${projet.nom} pour toi.`}</h2>
          <p className="mt-2 text-white/70 text-[15px]">{pret ? "Ton site, les comptes de tes clients et chaque écran de l'application, avec des données d'exemple. Partage le lien, essaie-le, et demande des changements en une phrase." : "Bingoo! écrit et met en ligne la première version : le site avec tes prix, la création de compte, et les écrans du produit qui marchent pour de vrai. Trois à cinq minutes."}</p>
        </div>
        {pret && app.statut !== "en_cours" && (
          <div className="flex flex-wrap gap-2">
            <a href={lien} target="_blank" rel="noreferrer" className="rounded-xl bg-accent px-5 py-2.5 text-[14px] font-bold hover:bg-accent-dark">Ouvrir mon SaaS ↗</a>
            <button onClick={() => navigator.clipboard?.writeText(lien).then(() => toast("Lien copié"))} className="rounded-xl bg-white/10 px-4 py-2.5 text-[14px] font-semibold hover:bg-white/20">Copier le lien</button>
            <button onClick={async () => { if (await demander("Reconstruire toute l'application ? Les modifications faites jusqu'ici seront remplacées.")) construire(); }} className="rounded-xl bg-white/10 px-4 py-2.5 text-[14px] font-semibold hover:bg-white/20">Reconstruire</button>
          </div>
        )}
      </div>

      {pret && app.statut !== "en_cours" && !attente && <Verification app={app} recharger={charger} />}
      {pret && app.validation && app.statut !== "en_cours" && <OuvertureListe app={app} projet={projet} />}
      {app?.statut === "en_cours" ? (
        <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-5">
          <div className="flex items-center gap-3"><span className="h-5 w-5 rounded-full border-2 border-white/20 border-t-[#D9F96B] animate-spin" /><p className="font-semibold">{app.etape ?? "Construction en cours"}…</p></div>
          <ol className="mt-4 grid sm:grid-cols-3 gap-2 text-[13px]">
            {["Conception des données et des écrans", "Écriture et vérification du code", "Mise en ligne"].map((t, i) => {
              const ou = /Écriture|Modification/.test(app.etape ?? "") ? 1 : 0;
              return <li key={t} className={cx("rounded-xl px-3 py-2", i < ou ? "bg-[#D9F96B]/20" : i === ou ? "bg-white/10" : "bg-white/5 text-white/45")}>{i < ou ? "✓ " : ""}{t}</li>;
            })}
          </ol>
          <p className="mt-3 text-[12.5px] text-white/50">Tu peux quitter cette page : la construction continue et ton SaaS t'attendra ici.</p>
        </div>
      ) : !pret ? (
        <>
          {app?.statut === "erreur" && <p className="mt-4 rounded-xl bg-[#7F1D1D]/40 px-4 py-3 text-[14px]">{app.erreur || "La construction a échoué."} Relance-la.</p>}
          <Validation projet={projet} app={app} recharger={charger} />
          <button onClick={construire} className="mt-6 rounded-xl bg-accent px-7 py-3.5 font-bold hover:bg-accent-dark">{niv(ws) < 2 ? "Disponible avec une offre payante" : "Construire mon SaaS"}</button>
        </>
      ) : null}

      {pret && attente && (
        <div className="mt-6 rounded-2xl bg-[#D9F96B]/15 border border-[#D9F96B]/40 p-4 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[260px]">
            <p className="font-bold">Aperçu : {(attente._modif.liste ?? [attente._modif]).length > 1 ? `${(attente._modif.liste ?? []).length} modifications en attente` : attente._modif.nouveau ? `nouvel écran « ${attente._modif.titre} »` : `« ${attente._modif.titre} » modifié`}</p>
            <ul className="mt-1 text-[13px] text-white/70 space-y-0.5">{(attente._modif.liste ?? [attente._modif]).map((m, i) => <li key={i}>· {m.nouveau ? "Nouvel écran" : m.titre} : {m.demande.slice(0, 140)}</li>)}</ul>
            <p className="mt-1 text-[12px] text-white/50">Rien n'est encore en ligne : tes clients voient toujours l'ancienne version.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setVoirLigne(!voirLigne)} className="rounded-xl bg-white/10 px-4 py-2.5 text-[14px] font-semibold hover:bg-white/20">{voirLigne ? "Voir l'aperçu" : "Voir la version en ligne"}</button>
            <button onClick={() => decider(false)} className="rounded-xl bg-white/10 px-4 py-2.5 text-[14px] font-semibold hover:bg-white/20">Abandonner</button>
            <button onClick={() => decider(true)} className="rounded-xl bg-accent px-5 py-2.5 text-[14px] font-bold hover:bg-accent-dark">Mettre en ligne</button>
          </div>
        </div>
      )}
      {pret && (
        <div className="mt-6 grid lg:grid-cols-[1fr_300px] gap-4">
          <div className="rounded-2xl overflow-hidden bg-white ring-1 ring-white/10">
            <div className="flex items-center gap-2 bg-[#E8E5DE] px-3 py-2"><span className="flex gap-1.5">{["#F87171", "#FBBF24", "#34D399"].map((c) => <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />)}</span><span className="flex-1 truncate rounded-md bg-white px-2 py-0.5 text-[12px] text-ink-faint">{lien.replace(/^https?:\/\//, "")}</span></div>
            <Suspense fallback={<div className="h-[620px] grid place-items-center"><Spinner /></div>}><AppCadre slug={app.slug} spec={attente && !voirLigne ? attente : app.spec} version={attente && !voirLigne ? `apercu-${attente._modif.at}` : app.version} paiement={app.paiement} ab={app.ab} articles={app.lancement?.articles ?? []} domaine={app.domaine_statut === "ok" ? app.domaine : null} className="block w-full h-[620px] border-0" apercu /></Suspense>
          </div>
          <form onSubmit={modifier} className="rounded-2xl bg-white/5 border border-white/10 p-4 flex flex-col gap-3">
            <p className="font-bold">Modifier en une phrase</p>
            <select value={ecran} onChange={(e) => setEcran(e.target.value)} className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-[14px] outline-none">
              <option value="" className="text-ink">+ Ajouter un écran</option>
              {app.spec.ecrans.map((e) => <option key={e.id} value={e.id} className="text-ink">{e.code ? `Changer « ${e.titre} »` : `Réessayer « ${e.titre} » (pas encore en ligne)`}</option>)}
            </select>
            <textarea value={demande} onChange={(e) => setDemande(e.target.value)} rows={5} placeholder={ecran ? "Ex. : ajoute un filtre par statut et un total en bas du tableau" : "Ex. : un écran Factures pour suivre ce que chaque client doit payer"} className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-[14px] outline-none placeholder:text-white/35" />
            <button disabled={envoi || app.statut === "en_cours" || demande.trim().length < 5} className="rounded-xl bg-accent px-4 py-2.5 text-[14px] font-bold hover:bg-accent-dark disabled:opacity-50">{envoi ? "Envoi…" : "Appliquer"}</button>
            <div className="mt-auto text-[12.5px] text-white/55 space-y-1.5">
              <p>{app.spec.ecrans.length} écrans · {app.spec.collections?.length ?? 0} types de données · version {app.version}</p>
              <p>Chaque client qui crée un compte sur ton SaaS a ses propres données. « Voir la démo » ouvre un compte d'essai rempli d'exemples.</p>
            </div>
          </form>
        </div>
      )}
      {pret && app.statut !== "en_cours" && <Suspense fallback={null}><VideoPub app={app} lien={lien} /></Suspense>}
      {pret && <ReglagesApp app={app} onChange={charger} projet={projet} />}
    </section>
  );
}

// Réglages d'un SaaS construit, par onglets : jumeau, lancement, encaissement, prix testés, e-mails, domaine, monde et bourse, code
export const ONGLETS_APP = [["croissance", "Croissance"], ["versions", "Versions"], ["ia", "Assistant intégré"], ["jumeau", "Jumeau"], ["lancement", "Lancement"], ["blog", "Blog"], ["pages", "Pages"], ["seo", "Référencement"], ["photos", "Photos"], ["automatisations", "Automatisations"], ["encaisser", "Encaisser"], ["prix", "Prix testés"], ["emails", "E-mails"], ["domaine", "Domaine"], ["connecteurs", "Connecteurs"], ["monde", "Monde et bourse"], ["mobile", "Mobile"], ["code", "Code"]];
// ---------------------------------------------------------------- Plan de croissance : tes vrais chiffres, les paliers, et ce qui fait grandir le SaaS copié
const PALIERS = [1000, 10000, 100000];
const CANAL_ACTION = {
  comparatifs: ["Pages « alternative à » et comparatifs", "Publie des pages qui répondent à « alternative à … » et « … vs … » : ce sont des visiteurs prêts à changer d'outil. Les premiers articles sont prêts dans l'onglet Lancement.", "lancement"],
  outils_gratuits: ["Un outil gratuit qui attire ta cible", "Un petit outil utile (calculateur, générateur, modèle) qui se partage et mène à l'inscription. Demande-le à Bingoo! en une phrase dans « Modifier ».", null],
  affiliation: ["Un programme d'affiliation", "Propose une commission récurrente (souvent 20 à 30 %) à ceux qui t'amènent des clients, avec un outil d'affiliation branché sur ton Stripe.", null],
  integrations: ["Les marketplaces d'intégrations", "Sois listé là où tes clients cherchent déjà : les catalogues d'intégrations des outils qu'ils utilisent tous les jours.", null],
  producthunt: ["Un lancement Product Hunt", "Une journée de visibilité auprès des premiers utilisateurs : prépare la page, les visuels et une dizaine de soutiens avant le jour J.", null],
  g2: ["Les avis G2", "Demande un avis à tes 10 premiers clients : les acheteurs comparent les notes avant de choisir.", null],
  capterra: ["Les avis Capterra", "Demande un avis à tes 10 premiers clients : Capterra est souvent la première page vue par les PME qui cherchent un logiciel.", null],
  linkedin: ["LinkedIn chaque semaine", "Raconte ce que tu construis et les problèmes de tes clients, chaque semaine : c'est là que se trouvent les décideurs B2B.", null],
  youtube: ["Des vidéos YouTube", "Des démos et des tutoriels courts : ils se trouvent sur Google pendant des années.", null],
  x: ["X (Twitter)", "Construis en public : tes chiffres, tes nouveautés, tes leçons. C'est le canal des fondateurs qui vendent aux fondateurs.", null],
};
const ETAPES = [
  [0, "Tes 10 premiers clients, à la main", "À ce stade, rien ne remplace le contact direct : ta liste de précommande, les communautés où ta cible pose ses questions, et la prospection (« Voir qui démarcher » sur la fiche du SaaS de départ). Chaque conversation t'apprend ce qui fait acheter."],
  [1000, "Rendre l'acquisition répétable", "Tu as prouvé que ça se vend. Installe maintenant ce qui marche sans toi : les pages comparatifs, l'affiliation, les avis, et les e-mails de relance."],
  [10000, "Accélérer", "Ton coût d'acquisition est connu : c'est le moment de la publicité, des partenariats et des tests de prix (onglet Prix testés)."],
];
function OngletCroissance({ app, appel, projet, allerA }) {
  const [d, setD] = useState(undefined);
  useEffect(() => { appel("croissance").then(setD, () => setD(null)); }, [app.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (d === undefined) return <p className="text-white/50 text-[14px]">Chargement…</p>;
  if (!d) return <p className="text-white/50 text-[14px]">Le plan de croissance n'a pas pu être calculé, réessaie dans un instant.</p>;
  const e = (n) => `${Math.round(n).toLocaleString("fr-FR")} €`;
  const m = d.modele;
  const etape = [...ETAPES].reverse().find(([seuil]) => d.mrr >= seuil) ?? ETAPES[0];
  return (
    <div className="space-y-5">
      <div>
        <p className="font-bold text-[16px]">Tes paliers</p>
        <p className="text-[13px] text-white/55">Revenu mensuel vérifié chez Stripe : {e(d.mrr)} · {d.abonnes} abonné{d.abonnes > 1 ? "s" : ""}{d.prix_moyen ? ` · ${d.prix_moyen.toLocaleString("fr-FR")} € en moyenne par client` : ""} · {d.abonnes_30j} nouvel{d.abonnes_30j > 1 ? "s" : ""} abonné{d.abonnes_30j > 1 ? "s" : ""} ces 30 derniers jours</p>
        <div className="mt-3 grid sm:grid-cols-3 gap-2">
          {PALIERS.map((p) => {
            const clients = d.prix_moyen ? Math.ceil(p / d.prix_moyen) : null;
            const reste = clients != null ? Math.max(0, clients - d.abonnes) : null;
            const mois = reste != null && d.abonnes_30j > 0 ? Math.ceil(reste / d.abonnes_30j) : null;
            const pct = Math.min(100, Math.round((d.mrr / p) * 100));
            return (
              <div key={p} className={cx("rounded-xl p-3", d.mrr >= p ? "bg-[#D9F96B]/20" : "bg-white/5")}>
                <p className="text-[20px] font-black tnum" style={HF}>{e(p)} <span className="text-[12px] font-medium text-white/50">par mois</span></p>
                <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[#D9F96B]" style={{ width: `${pct}%` }} /></div>
                <p className="mt-2 text-[12.5px] text-white/70">{d.mrr >= p ? "✓ Atteint" : clients == null ? "Fixe tes prix pour calculer ce palier" : `${clients.toLocaleString("fr-FR")} clients au total, encore ${reste.toLocaleString("fr-FR")}`}</p>
                {d.mrr < p && clients != null && <p className="text-[12px] text-white/45">{mois == null ? "La date s'affiche dès tes premiers abonnés" : mois <= 24 ? `≈ ${mois} mois au rythme actuel` : `Plus de 2 ans au rythme actuel : vise ${Math.ceil(reste / 12).toLocaleString("fr-FR")} nouveaux abonnés par mois pour y être dans un an`}</p>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="rounded-xl bg-white/5 border border-white/10 p-4">
        <p className="text-[12px] font-bold uppercase tracking-wide text-[#D9F96B]">Ta priorité maintenant</p>
        <p className="mt-1 font-bold">{etape[1]}</p>
        <p className="mt-1 text-[13.5px] text-white/70">{etape[2]}</p>
      </div>
      {m && (
        <div>
          <p className="font-bold text-[16px]">Comment {m.nom} trouve ses clients</p>
          <p className="text-[13px] text-white/55">{m.preuve ? <>{m.preuve}{m.source ? <> · <a href={m.source} target="_blank" rel="noopener noreferrer" className="underline">source</a></> : null}. </> : null}{m.mrr_mensuel && d.mrr > 0 ? `Tu fais ${Math.max(0.1, (d.mrr / m.mrr_mensuel) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} % de son revenu mensuel.` : ""} Ce que voici est relevé sur son site : c'est ce qui le fait grandir.</p>
          {(m.courbe ?? []).length > 2 && <div className="mt-2 max-w-md"><Sparkline pts={m.courbe.map((x) => ({ n: x.v }))} h={40} /></div>}
          <div className="mt-3 grid md:grid-cols-2 gap-2">
            {m.canaux.filter((c) => CANAL_ACTION[c.k]).map((c) => {
              const [titre, texte, onglet] = CANAL_ACTION[c.k];
              return (
                <div key={c.k} className="rounded-xl bg-white/5 p-3">
                  <p className="font-semibold text-[14px]">{titre}</p>
                  <p className="mt-0.5 text-[13px] text-white/65">{texte}</p>
                  <div className="mt-1.5 flex gap-3 text-[12.5px]"><a href={c.url} target="_blank" rel="noopener noreferrer" className="underline text-white/60">Voir le sien</a>{onglet && <button onClick={() => allerA(onglet)} className="underline text-[#D9F96B]">Faire ma version</button>}</div>
                </div>
              );
            })}
            {m.emails > 0 && <div className="rounded-xl bg-white/5 p-3"><p className="font-semibold text-[14px]">Ses e-mails ({m.emails} reçus)</p><p className="mt-0.5 text-[13px] text-white/65">{m.nom} relance ses inscrits par e-mail. Lis-les dans Tendances → Pubs et e-mails, puis active tes propres relances.</p><button onClick={() => allerA("emails")} className="mt-1.5 underline text-[12.5px] text-[#D9F96B]">Mes e-mails</button></div>}
            {m.canaux.length === 0 && m.emails === 0 && <p className="text-[13px] text-white/50">Aucun canal visible sur son site pour l'instant : Bingoo! le relit chaque semaine.</p>}
          </div>
          {m.lecons.length > 0 && (
            <div className="mt-3"><p className="text-[13px] font-semibold">Les leçons de son histoire</p><ul className="mt-1 space-y-1 text-[13px] text-white/70">{m.lecons.map((l) => <li key={l}>→ {l}</li>)}</ul></div>
          )}
        </div>
      )}
      {(d.sources ?? []).length > 0 && (
        <div><p className="font-bold text-[16px]">D'où viennent tes inscrits</p>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-5 gap-2">{d.sources.map((s) => <div key={s.source} className="rounded-lg bg-white/5 px-3 py-2"><p className="text-[13px] font-semibold truncate">{s.source}</p><p className="text-[12px] text-white/55">{s.inscrits} inscrit{s.inscrits > 1 ? "s" : ""} · {s.abonnes} abonné{s.abonnes > 1 ? "s" : ""}</p></div>)}</div>
        </div>
      )}
    </div>
  );
}

export function ReglagesApp({ app, onChange, projet, initial, nu = false, onglet: impose }) {
  const { ws } = useWs();
  const toast = useToast();
  const [onglet, setOnglet] = useState(initial ?? "croissance");
  const [ch, setCh] = useState(null);
  const [busy, setBusy] = useState("");
  const appel = (quoi, extra = {}) => fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi, ...extra });
  useEffect(() => { appel("chiffres").then(setCh, () => setCh(null)); }, [app.id, app.version]); // eslint-disable-line react-hooks/exhaustive-deps
  // Icônes PNG de l'app (téléphone, écran d'accueil) : refaites dès que le nom ou la couleur changent
  useEffect(() => {
    const cle = cleIcone(app.spec.nom, app.spec.couleur);
    if (app.icones?.cle === cle) return;
    appel("icones", { cle, png512: iconePng(app.spec.nom, app.spec.couleur, 512), png192: iconePng(app.spec.nom, app.spec.couleur, 192) }).then(() => onChange(), () => {});
  }, [app.id, app.spec.nom, app.spec.couleur]); // eslint-disable-line react-hooks/exhaustive-deps
  const agir = async (k, f, ok) => { setBusy(k); try { const r = await f(); if (ok) toast(ok); await onChange(); return r; } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  const props = { app, appel, agir, busy, projet, onChange };
  // Sans habillage (page Réglages du SaaS) : seulement le contenu de l'onglet choisi par la page
  const o = impose ?? onglet;
  if (nu) return (
    <div>
      {o === "croissance" && <OngletCroissance {...props} allerA={() => {}} />}
      {o === "seo" && <OngletSeo {...props} />}
      {o === "photos" && <OngletPhotos {...props} />}
      {o === "automatisations" && <OngletAutomatisations {...props} />}
      {o === "versions" && <OngletVersions {...props} />}
      {o === "ia" && <OngletIA {...props} />}
      {o === "jumeau" && <OngletJumeau {...props} />}
      {o === "lancement" && <OngletLancement {...props} />}
      {o === "blog" && <OngletBlog {...props} />}
      {o === "pages" && <OngletPages {...props} />}
      {o === "encaisser" && <OngletEncaisser {...props} />}
      {o === "prix" && <OngletPrix {...props} />}
      {o === "emails" && <OngletEmails {...props} />}
      {o === "domaine" && <OngletDomaine {...props} />}
      {o === "connecteurs" && <OngletConnecteurs {...props} />}
      {o === "monde" && <OngletMonde {...props} />}
      {o === "mobile" && <OngletMobile {...props} />}
      {o === "code" && <OngletCode {...props} />}
    </div>
  );
  return (
    <div className="mt-4 rounded-2xl bg-white/5 border border-white/10">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-px bg-white/10 rounded-t-2xl overflow-hidden">
        {[[ch?.visites_30j ?? "—", "visites (30 j)"], [ch?.comptes ?? "—", "inscrits"], [ch?.essais ?? "—", "en essai"], [ch?.abonnes ?? "—", "abonnés"], [ch ? eurs(ch.mrr) : "—", "revenu mensuel"]].map(([v, l]) => <div key={l} className="bg-ink px-4 py-3"><p className="text-[22px] font-black tnum" style={HF}>{v}</p><p className="text-[12px] text-white/50">{l}</p></div>)}
      </div>
      {ch?.quota && <p className="px-4 pt-2.5 text-[12.5px] text-white/50">Ce mois-ci : {ch.quota.constructions}/{ch.quota.construire} construction{ch.quota.construire > 1 ? "s" : ""} · {ch.quota.modifications}/{ch.quota.modifier} modifications</p>}
      <div className="flex gap-1 overflow-x-auto sm:flex-wrap px-3 pt-3 border-b border-white/10">
        {ONGLETS_APP.map(([k, l]) => <button key={k} onClick={() => setOnglet(k)} className={cx("shrink-0 rounded-t-lg px-3 py-2 text-[13.5px] font-semibold", onglet === k ? "bg-white/10 text-white" : "text-white/55 hover:text-white")}>{l}</button>)}
      </div>
      <div className="p-4 sm:p-5">
        {onglet === "croissance" && <OngletCroissance {...props} allerA={setOnglet} />}
        {onglet === "versions" && <OngletVersions {...props} />}
        {onglet === "ia" && <OngletIA {...props} />}
        {onglet === "jumeau" && <OngletJumeau {...props} />}
        {onglet === "lancement" && <OngletLancement {...props} />}
        {onglet === "blog" && <OngletBlog {...props} />}
        {onglet === "pages" && <OngletPages {...props} />}
        {onglet === "seo" && <OngletSeo {...props} />}
        {onglet === "photos" && <OngletPhotos {...props} />}
        {onglet === "automatisations" && <OngletAutomatisations {...props} />}
        {onglet === "encaisser" && <OngletEncaisser {...props} />}
        {onglet === "prix" && <OngletPrix {...props} />}
        {onglet === "emails" && <OngletEmails {...props} />}
        {onglet === "domaine" && <OngletDomaine {...props} />}
        {onglet === "connecteurs" && <OngletConnecteurs {...props} />}
        {onglet === "monde" && <OngletMonde {...props} />}
        {onglet === "mobile" && <OngletMobile {...props} />}
        {onglet === "code" && <OngletCode {...props} />}
      </div>
    </div>
  );
}
const champSombre = "w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-[14px] outline-none placeholder:text-white/35";
const btnSombre = "rounded-xl bg-white/10 px-4 py-2 text-[13.5px] font-semibold hover:bg-white/20 disabled:opacity-50";
const btnAccent = "rounded-xl bg-accent px-4 py-2 text-[13.5px] font-bold hover:bg-accent-dark disabled:opacity-50";
const Explication = ({ children }) => <p className="text-[13.5px] text-white/65 max-w-3xl">{children}</p>;
const TableDns = ({ dns }) => <table className="mt-2 w-full font-mono text-[11.5px]"><thead><tr className="text-left text-white/45"><th className="py-1 font-medium">Type</th><th className="font-medium">Nom</th><th className="font-medium">Valeur</th></tr></thead><tbody>{dns.map((r, i) => <tr key={i} className="border-t border-white/10 align-top"><td className="py-1 pr-2">{r.type}{r.ok ? " ✓" : ""}</td><td className="pr-2 break-all"><button type="button" title="Copier" onClick={() => navigator.clipboard?.writeText(r.nom)} className="text-left hover:text-[#D9F96B]">{r.nom} ⧉</button></td><td className="break-all"><button type="button" title="Copier" onClick={() => navigator.clipboard?.writeText(r.valeur)} className="text-left hover:text-[#D9F96B]">{r.valeur} ⧉</button>{r.priorite != null ? ` (priorité ${r.priorite})` : ""}</td></tr>)}</tbody></table>;

// 1. Le jumeau : ce que sort le SaaS d'inspiration, à ajouter en un clic
function OngletJumeau({ app, appel, agir, busy, projet, onChange }) {
  const { ws } = useWs();
  const toast = useToast();
  const [sg, setSg] = useState(null);
  const charger = () => supabase.from("saas_app_suggestions").select("*").eq("app_id", app.id).order("at", { ascending: false }).limit(30).then(({ data }) => setSg(data ?? []));
  useEffect(() => { charger(); }, [app.id, app.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const ajouter = async (x) => {
    try {
      await fn("r/saas-app-modifier", { workspace_id: ws.id, app_id: app.id, ecran: "nouveau", demande: `${x.titre}. ${x.detail ?? ""}`, suggestion: x.id });
      setEnCours((c) => ({ ...c, [x.id]: true }));
      toast("Bingoo! code cet écran : l'aperçu arrive dans une minute, en haut"); onChange();
    } catch (e) { toast(e.message, "bad"); }
  };
  const ignorer = async (x) => { await supabase.from("saas_app_suggestions").update({ statut: "ignoree" }).eq("id", x.id); charger(); };
  const [enCours, setEnCours] = useState({});
  const prix = (x) => agir(`prix${x.id}`, async () => { await appel("prix-suggeres", { suggestion: x.id }); await charger(); }, "Nouveaux prix en ligne");
  const enApercu = new Set(((app.brouillon?._modif?.liste ?? (app.brouillon?._modif ? [app.brouillon._modif] : [])).map((m) => m.suggestion)).filter(Boolean));
  const nomInsp = projet?.inspire?.nom ?? "ton modèle";
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Explication>Chaque semaine, Bingoo! relit le plan du site de {nomInsp} (nouvelles pages fonctionnalités, intégrations, produits) et ses prix. Une nouveauté ? Un clic : Bingoo! la code dans {app.spec.nom}, tu la vois en aperçu, puis tu la mets en ligne. Un changement de prix ? Tes prix suivent dans les mêmes proportions, si tu le veux. Les nouveautés arrivent aussi dans l'e-mail du lundi.</Explication>
        <button disabled={!!busy} onClick={() => agir("jumeau", async () => { const r = await appel("jumeau"); await charger(); if (!r.nouvelles) toast(`Rien de nouveau chez ${nomInsp} pour l'instant`); }, null)} className={btnSombre}>{busy === "jumeau" ? "Recherche…" : "Vérifier maintenant"}</button>
      </div>
      <div className="mt-4 space-y-2">
        {sg === null ? <Spinner /> : !sg.filter((x) => x.statut !== "ignoree").length ? <p className="text-[13.5px] text-white/45">Aucune nouveauté repérée chez {nomInsp} pour l'instant. Prochaine vérification automatique dans la semaine{app.jumeau_at ? "" : " (la première a lieu sous 24 heures)"}.</p> : sg.filter((x) => x.statut !== "ignoree").map((x) => (
          <div key={x.id} className="rounded-xl bg-white/[.06] p-4 flex flex-wrap items-start gap-3">
            <div className="flex-1 min-w-[240px]">
              <p className="font-bold">{x.titre}</p>
              <p className="mt-0.5 text-[13.5px] text-white/70">{x.detail}</p>
              <p className="mt-1 text-[12px] text-white/40">{new Date(x.at).toLocaleDateString("fr-FR")}{x.source && <> · <a href={x.source} target="_blank" rel="noreferrer" className="underline">source</a></>}</p>
            </div>
            {x.statut === "ajoutee" ? <span className="rounded-lg bg-[#15803D]/30 px-2.5 py-1 text-[12px] font-bold text-[#86EFAC]">{x.type === "prix" ? "PRIX APPLIQUÉS" : "EN LIGNE"}</span>
              : enApercu.has(x.id) ? <span className="rounded-lg bg-[#D9F96B]/25 px-2.5 py-1 text-[12px] font-bold text-[#D9F96B]">EN APERÇU · À VALIDER EN HAUT</span>
              : enCours[x.id] || (app.statut === "en_cours" && Object.keys(enCours).length) ? <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[12px] font-bold">CODAGE EN COURS…</span>
              : x.type === "prix" && x.donnees?.formules ? (
                <div className="flex gap-2"><button onClick={() => prix(x)} disabled={!!busy} className={btnAccent}>Appliquer ces prix</button><button onClick={() => ignorer(x)} className={btnSombre}>Garder les miens</button></div>
              ) : x.type === "fonction" ? (
                <div className="flex gap-2"><button onClick={() => ajouter(x)} disabled={app.statut === "en_cours"} className={btnAccent}>L'ajouter à {app.spec.nom}</button><button onClick={() => ignorer(x)} className={btnSombre}>Ignorer</button></div>
              ) : <button onClick={() => ignorer(x)} className={btnSombre}>Vu</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

// 5. Lancement : liens suivis par canal, démo animée, plan des 30 jours à cocher, annuaires, e-mails, articles, qui démarcher.
// Tout sauf les articles marche sans IA (textes construits à partir du projet).
const CANAUX = [["linkedin", "LinkedIn"], ["email", "E-mails"], ["reseau", "Ton réseau (WhatsApp, SMS)"], ["producthunt", "Product Hunt"], ["annuaires", "Annuaires de logiciels"], ["blog", "Articles"], ["pub", "Publicité"]];
const ANNUAIRES = [
  ["Product Hunt", "https://www.producthunt.com/posts/new", "Le lancement mondial des nouveaux logiciels"],
  ["BetaList", "https://betalist.com/submit", "Les premiers utilisateurs curieux"],
  ["Indie Hackers", "https://www.indiehackers.com/products", "La communauté des créateurs indépendants"],
  ["SaaSHub", "https://www.saashub.com/submit", "Alternatives aux grands logiciels"],
  ["AlternativeTo", "https://alternativeto.net/manage-item/", "Ceux qui cherchent une alternative à ton modèle"],
  ["Capterra", "https://www.capterra.fr/vendors/sign-up", "Annuaire des logiciels professionnels (Gartner)"],
  ["appvizer", "https://www.appvizer.fr/", "Comparateur français de logiciels"],
  ["G2", "https://sell.g2.com/", "Avis et comparatifs B2B"],
];
function kitBase(app, projet) {
  const s = app.spec, insp = projet?.inspire?.nom ?? "les outils existants", f0 = (s.formules ?? [])[0];
  const prix = f0 ? `dès ${f0.prix} € par mois` : "à petit prix";
  // Cible en milieu de phrase : seule la première lettre passe en minuscule (« TPE » reste « TPE »)
  const cible = String(s.cible ?? "les professionnels").replace(/\.$/, "").replace(/^(\p{Lu})(\p{Ll})/u, (_, a, b) => a.toLowerCase() + b);
  return {
    emails: [
      { but: "Prospection à froid", sujet: `${s.nom} : ${String(s.slogan || s.pitch).slice(0, 60)}`, corps: `Bonjour {prenom},\n\nJe vous écris car {entreprise} est concernée : ${s.nom} est fait pour ${cible}.\n\n${s.probleme ?? ""}\n\nNous avons créé ${s.nom} pour ça : ${s.pitch} ${prix}, avec ${app.paiement?.essai_jours ?? 14} jours d'essai gratuit.\n\nVous voulez que je vous montre en 15 minutes ?\n\nBonne journée,\n{ton prénom}\n\nSi vous ne souhaitez plus recevoir de message de ma part, répondez simplement « stop ».` },
      { but: "Annonce à ton réseau", sujet: `Je lance ${s.nom} !`, corps: `Salut {prenom},\n\nJe lance ${s.nom} : ${s.pitch}\n\nC'est pensé pour ${cible}, en alternative française à ${insp}, ${prix}.\n\nTu connais quelqu'un à qui ça servirait ? Un transfert de ce message m'aiderait énormément.\n\nMerci !\n{ton prénom}` },
      { but: "Relance", sujet: `Re : ${s.nom}`, corps: `Bonjour {prenom},\n\nJe me permets de revenir vers vous au sujet de ${s.nom}. Une démo de 30 secondes est ici : {lien de la démo}\n\nSi ce n'est pas le bon moment, aucun souci : dites-le-moi et je ne vous relancerai plus.\n\n{ton prénom}` },
    ],
    plan: [
      ["profil", "Jour 1", "Mets le lien de ton SaaS (avec ?src=linkedin) dans ton profil LinkedIn et ta signature e-mail."],
      ["reseau", "Jour 1-2", "Envoie l'annonce à 30 personnes de ton réseau, une par une (lien ?src=reseau)."],
      ["demo", "Jour 2", "Partage la démo animée dans un post LinkedIn : le problème, ta solution, le lien."],
      ["annuaires", "Semaine 1", "Inscris ton SaaS dans les annuaires ci-dessous (lien ?src=annuaires)."],
      ["prospection", "Semaine 1-2", "Écris à 20 entreprises par jour, prises dans « Qui démarcher » (lien ?src=email)."],
      ["appels", "Semaine 2", "Appelle ceux qui ont ouvert ou répondu ; propose 15 minutes de démo."],
      ["producthunt", "Semaine 3", "Lance-toi sur Product Hunt un mardi (lien ?src=producthunt)."],
      ["bilan", "Jour 30", "Regarde ci-dessus quel canal a amené des inscrits et des abonnés : double-le, coupe le reste."],
    ],
  };
}

// Blog : le membre écrit ses articles (l'IA rédige à partir d'un sujet, sans rien inventer sur lui), il les relit,
// les corrige et les supprime ; chaque article est une page lue par Google (/a/<app>/<article>, /blog sur son domaine)
function OngletBlog({ app, appel, onChange }) {
  const toast = useToast();
  const dom = app.domaine_statut === "ok" ? app.domaine : null;
  const blog = blogApp(app.slug, dom);
  const [arts, setArts] = useState(app.lancement?.articles ?? []);
  const [sujet, setSujet] = useState(""), [busy, setBusy] = useState(""), [edit, setEdit] = useState(null);
  // Écrire soi-même (sans IA, sans crédit) ; l'aide à l'écriture (plan, relecture, titres) coûte 1 crédit et ne publie rien
  const vide = { titre: "", categorie: "", contenu: "" };
  const [neuf, setNeuf] = useState(null), [aide, setAide] = useState(null);
  const cats = [...new Set(arts.map((a) => a.categorie).filter(Boolean))];
  const ecrire = async () => { if (sujet.trim().length < 4) return; setBusy("ecrire"); try { const r = await appel("article-ecrire", { sujet: sujet.trim() }); setArts(r.articles); setSujet(""); toast("Article écrit et en ligne"); onChange?.(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  const publier = async () => { setBusy("publier"); try { const r = await appel("article-creer", neuf); setArts(r.articles); setNeuf(null); setAide(null); toast("Article publié"); onChange?.(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  const demanderAide = async (mode, cible, poser) => { setBusy("aide-" + mode); try { const r = await appel("article-aide", { mode, titre: cible.titre, contenu: cible.contenu }); setAide({ ...r.aide, poser }); } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  const garder = async () => { setBusy("garder"); try { const r = await appel("article-modifier", edit); setArts(r.articles); setEdit(null); setAide(null); toast("Article enregistré"); } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  const retirer = async (slug) => { if (!window.confirm("Supprimer cet article ? Il ne sera plus en ligne.")) return; try { const r = await appel("article-supprimer", { slug }); setArts(r.articles); } catch (x) { toast(x.message, "bad"); } };
  const champ = "w-full rounded-lg border border-black/10 px-2.5 py-2";
  const boutonsAide = (cible, poser) => (
    <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
      <span className="opacity-60">Aide à l'écriture, 25 crédits :</span>
      {[["plan", "Un plan"], ["relecture", "Relire mon texte"], ["titres", "Des titres"]].map(([m, l]) => <button key={m} type="button" onClick={() => demanderAide(m, cible, poser)} disabled={!!busy} className="rounded-full border border-black/15 px-2.5 py-1 font-semibold hover:bg-black/5 disabled:opacity-40">{busy === "aide-" + m ? "…" : l}</button>)}
    </div>
  );
  const blocAide = aide && (
    <div className="space-y-2 rounded-lg bg-[#F4F6FB] p-3 text-[13.5px]">
      {aide.mode === "titres" ? <>{aide.titres.map((t) => <button key={t} type="button" onClick={() => { aide.poser({ titre: t }); setAide(null); }} className="block w-full rounded-lg bg-white px-2.5 py-2 text-left font-semibold hover:bg-black/5">{t}</button>)}</>
        : <><pre className="max-h-64 overflow-auto whitespace-pre-wrap font-sans">{aide.contenu}</pre>{aide.remarques?.length > 0 && <ul className="list-disc pl-5 opacity-70">{aide.remarques.map((r) => <li key={r}>{r}</li>)}</ul>}
          <button type="button" onClick={() => { aide.poser({ contenu: aide.contenu }); setAide(null); }} className="rounded-lg bg-[#1A1A1A] px-3 py-1.5 text-[13px] font-semibold text-white">{aide.mode === "plan" ? "Partir de ce plan" : "Garder la version relue"}</button></>}
      <button type="button" onClick={() => setAide(null)} className="ml-2 text-[13px] font-semibold opacity-60">Fermer</button>
    </div>
  );
  return (
    <div className="space-y-5">
      <Explication>Des articles qui répondent aux questions que tes clients tapent dans Google, et qui les amènent vers toi. Écris-les toi-même (gratuit), ou donne un sujet et Bingoo! écrit l'article sans rien inventer sur toi. Chaque article est en ligne tout de suite, avec son adresse, ses balises pour Google et des boutons de partage.</Explication>
      {neuf ? (
        <div className="space-y-2 rounded-xl border border-black/10 bg-white p-3 text-[#1A1A1A]">
          <input value={neuf.titre} onChange={(e) => setNeuf({ ...neuf, titre: e.target.value })} placeholder="Titre : la question que ton client taperait dans Google" aria-label="Titre" className={`${champ} text-[15px] font-semibold`} />
          <input value={neuf.categorie} onChange={(e) => setNeuf({ ...neuf, categorie: e.target.value })} list="blog-cats" placeholder="Catégorie (facultatif) : Conseils, Actualités…" aria-label="Catégorie" className={`${champ} text-[13.5px]`} />
          <datalist id="blog-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
          <textarea value={neuf.contenu} onChange={(e) => setNeuf({ ...neuf, contenu: e.target.value })} rows={14} placeholder={"Ton texte. Pour un intertitre, commence la ligne par ## ; pour une liste, par - ; pour du gras, **entre deux étoiles**."} aria-label="Texte" className={`${champ} text-[14px]`} />
          {boutonsAide(neuf, (x) => setNeuf((n) => ({ ...n, ...x })))}
          {blocAide}
          <div className="flex gap-2"><button onClick={publier} disabled={busy === "publier" || neuf.titre.trim().length < 4 || neuf.contenu.trim().length < 80} className="rounded-lg bg-[#1765E8] px-3.5 py-2 text-[13.5px] font-semibold text-white disabled:opacity-40">{busy === "publier" ? "Publication…" : "Publier l'article"}</button><button onClick={() => { setNeuf(null); setAide(null); }} className="rounded-lg px-3 py-2 text-[13.5px] font-semibold">Annuler</button></div>
        </div>
      ) : (
        <div className="space-y-2">
          <button onClick={() => setNeuf(vide)} className="rounded-xl bg-[#1A1A1A] px-4 py-2.5 text-[14px] font-semibold text-white">Écrire un article moi-même</button>
          <div className="flex flex-wrap gap-2">
            <input value={sujet} onChange={(e) => setSujet(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") ecrire(); }} placeholder="Ou un sujet, et Bingoo! l'écrit : « comment choisir un bouquet de mariage »…" aria-label="Sujet de l'article" className="min-w-[260px] flex-1 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-[14px] text-[#1A1A1A]" />
            <button onClick={ecrire} disabled={busy === "ecrire" || sujet.trim().length < 4} className="rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-40">{busy === "ecrire" ? "Écriture… (30 s environ)" : "Écrire l'article"}</button>
          </div>
        </div>
      )}
      {arts.length > 0 && <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] font-semibold"><a href={blog} target="_blank" rel="noreferrer" className="underline">Voir le blog en ligne ↗</a><a href={`${blog}rss.xml`} target="_blank" rel="noreferrer" className="underline">Flux RSS</a><a href={`${blog}sitemap.xml`} target="_blank" rel="noreferrer" className="underline" title="À donner à Google dans la Search Console">Plan du blog pour Google</a></p>}
      <div className="space-y-2">
        {!arts.length && <p className="text-[14px] opacity-70">Pas encore d'article. Commence par la question qu'on te pose le plus souvent.</p>}
        {arts.map((a) => edit?.slug === a.slug ? (
          <div key={a.slug} className="space-y-2 rounded-xl border border-black/10 bg-white p-3 text-[#1A1A1A]">
            <input value={edit.titre} onChange={(e) => setEdit({ ...edit, titre: e.target.value })} aria-label="Titre" className={`${champ} text-[15px] font-semibold`} />
            <input value={edit.categorie} onChange={(e) => setEdit({ ...edit, categorie: e.target.value })} list="blog-cats" placeholder="Catégorie" aria-label="Catégorie" className={`${champ} text-[13.5px]`} />
            <datalist id="blog-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
            <input value={edit.resume} onChange={(e) => setEdit({ ...edit, resume: e.target.value })} aria-label="Résumé" className={`${champ} text-[13.5px]`} />
            <textarea value={edit.contenu} onChange={(e) => setEdit({ ...edit, contenu: e.target.value })} rows={14} aria-label="Contenu" className={`${champ} text-[14px]`} />
            {boutonsAide(edit, (x) => setEdit((n) => ({ ...n, ...x })))}
            {blocAide}
            <div className="flex gap-2"><button onClick={garder} disabled={busy === "garder"} className="rounded-lg bg-[#1A1A1A] px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-40">Enregistrer</button><button onClick={() => { setEdit(null); setAide(null); }} className="rounded-lg px-3 py-1.5 text-[13px] font-semibold">Annuler</button></div>
          </div>
        ) : (
          <div key={a.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-[#1A1A1A]">
            <div className="min-w-0 flex-1"><p className="truncate text-[14.5px] font-semibold">{a.categorie && <span className="mr-2 rounded-full bg-black/5 px-2 py-0.5 text-[11.5px] font-semibold uppercase tracking-wide opacity-70">{a.categorie}</span>}{a.titre}</p><p className="truncate text-[12.5px] opacity-60">{a.resume}</p></div>
            <div className="flex gap-1.5 text-[13px] font-semibold"><a href={`${blog}${a.slug}`} target="_blank" rel="noreferrer" className="rounded-lg px-2.5 py-1.5 hover:bg-black/5">Voir</a><button onClick={() => { setAide(null); setEdit({ slug: a.slug, titre: a.titre, categorie: a.categorie ?? "", resume: a.resume ?? "", contenu: a.contenu ?? "" }); }} className="rounded-lg px-2.5 py-1.5 hover:bg-black/5">Modifier</button><button onClick={() => retirer(a.slug)} className="rounded-lg px-2.5 py-1.5 text-[#B42318] hover:bg-black/5">Supprimer</button></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Pages : un site de plusieurs pages. Le membre donne un titre et ce qu'il veut y mettre ; Bingoo! écrit la page dans le
// style du site et l'ajoute au menu. L'accueil garde l'en-tête et le pied de page, partagés par toutes les pages.
// ---------------------------------------------------------------- Référencement : ce que Google lira, et ce qui manque
// Tout est calculé à partir du projet réel (aucune note inventée, aucun chiffre de trafic) : chaque ligne dit quoi faire.
// Les photos du membre dans sa page de site : la première en fond du haut de page, les autres en bande d'images.
// Posées sans IA et sans crédit ; les retirer remet la page comme avant. Bingoo! n'ajoute jamais d'image à lui.
function OngletPhotos({ app, appel, onChange }) {
  const toast = useToast();
  const s = app.spec ?? {};
  const [photos, setPhotos] = useState(Array.isArray(s.site?.photos) ? s.site.photos : []), [busy, setBusy] = useState(false);
  if (s.type !== "site" || !s.site?.page) return <Explication>Les photos se posent sur la page d'un site construit par Bingoo!. Pour un logiciel ou un outil, joins une image à ta demande dans l'atelier.</Explication>;
  const garder = async (liste) => { const r = await appel("photos", { photos: liste }); setPhotos(r.photos ?? []); onChange?.(); };
  const ajouter = async (fichiers) => {
    const place = 6 - photos.length; if (place <= 0) return;
    setBusy(true);
    try {
      const liste = [...photos];
      for (const f of [...(fichiers ?? [])].slice(0, place)) {
        if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { toast("Image PNG, JPG ou WebP seulement.", "bad"); continue; }
        const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(f); });
        const k = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const r = await appel("image", { image: c.toDataURL("image/jpeg", 0.86) });
        liste.push(r.url);
      }
      await garder(liste); toast("Photos posées sur ta page");
    } catch (x) { toast(x.message ?? "Photo non envoyée", "bad"); } finally { setBusy(false); }
  };
  const retirer = async (u) => { setBusy(true); try { await garder(photos.filter((x) => x !== u)); toast("Photo retirée"); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  const premiere = async (u) => { setBusy(true); try { await garder([u, ...photos.filter((x) => x !== u)]); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  return (
    <div className="space-y-5">
      <Explication>Dépose tes vraies photos (6 au plus). La première devient le fond du haut de ta page, les suivantes forment une bande d'images avant la fin. C'est immédiat et sans crédit. Si tu les retires, ta page revient comme avant. Bingoo! n'ajoute jamais d'image à ta place.</Explication>
      <div className="rounded-xl border border-black/10 bg-white p-4">
        {photos.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((u, i) => <div key={u} className="overflow-hidden rounded-lg border border-black/10">
            <img src={u} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
            <div className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
              {i === 0 ? <span className="font-semibold text-[#1A1A1A]">Haut de page</span> : <button type="button" disabled={busy} onClick={() => premiere(u)} className="font-semibold text-[#6B6B6B] underline disabled:opacity-50">Mettre en haut</button>}
              <button type="button" disabled={busy} onClick={() => retirer(u)} className="font-semibold text-[#B42318] disabled:opacity-50">Retirer</button>
            </div>
          </div>)}
        </div>}
        <label className={`mt-3 inline-flex cursor-pointer items-center rounded-full bg-[#1765E8] px-4 py-2 text-[14px] font-semibold text-white ${busy || photos.length >= 6 ? "pointer-events-none opacity-50" : ""}`}>
          {busy ? "Un instant…" : photos.length ? "Ajouter des photos" : "Déposer mes photos"}
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" disabled={busy} onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
        </label>
        <p className="mt-2 text-[13px] text-[#6B6B6B]">{photos.length}/6 photo{photos.length > 1 ? "s" : ""}. Des photos larges et nettes rendent mieux en haut de page.</p>
      </div>
    </div>
  );
}

// Automatisations d'un logiciel : « quand une fiche est créée ou modifiée dans telle liste, alors… ». Jouées par le serveur.
const OPS_AUTO = [["=", "est égal à"], ["!=", "est différent de"], ["contient", "contient"], [">", "est supérieur à"], ["<", "est inférieur à"], ["rempli", "est rempli"]];
function OngletAutomatisations({ app, appel, onChange }) {
  const toast = useToast();
  const s = app.spec ?? {}, cols = (s.collections ?? []).filter((c) => c?.nom && (c.champs ?? []).length);
  const [liste, setListe] = useState(Array.isArray(s.automatisations) ? s.automatisations : []), [busy, setBusy] = useState(false);
  const vide = { nom: "", evenement: "fiche_creee", collection: cols[0]?.nom ?? "", avecSi: false, champ: "", op: "=", valeur: "", type: "modifier", aChamp: "", aValeur: "", aCol: cols[1]?.nom ?? cols[0]?.nom ?? "", sujet: "", texte: "" };
  const [f, setF] = useState(vide), [ouvert, setOuvert] = useState(false);
  if (s.type === "site" || s.type === "outil" || !cols.length) return <Explication>Les automatisations concernent les logiciels qui ont des listes (clients, commandes, rendez-vous…). Un site ou un outil n'en a pas besoin.</Explication>;
  const lib = (c) => c?.label || c?.nom, champs = (nom) => (cols.find((c) => c.nom === nom)?.champs ?? []), nomChamp = (col, ch) => { const x = champs(col).find((y) => y.nom === ch); return x?.label || String(ch).replace(/_/g, " "); };
  const garder = async (l, msg) => { setBusy(true); try { const r = await appel("automatisations", { liste: l }); setListe(r.automatisations ?? []); onChange?.(); if (msg) toast(msg); return r.automatisations ?? []; } catch (x) { toast(x.message, "bad"); return null; } finally { setBusy(false); } };
  const ajouter = async () => {
    const action = f.type === "modifier" ? { type: "modifier", champ: f.aChamp || champs(f.collection)[0]?.nom, valeur: f.aValeur }
      : f.type === "creer" ? { type: "creer", collection: f.aCol, data: Object.fromEntries(champs(f.aCol).filter((c) => champs(f.collection).some((x) => x.nom === c.nom)).map((c) => [c.nom, `{{${c.nom}}}`])) }
      : { type: "email", sujet: f.sujet, texte: f.texte };
    const nouvelle = { nom: f.nom.trim() || "Automatisation", evenement: f.evenement, collection: f.collection, ...(f.avecSi ? { si: { champ: f.champ || champs(f.collection)[0]?.nom, op: f.op, valeur: f.valeur } } : {}), alors: [action] };
    const r = await garder([...liste, nouvelle]);
    if (r && r.length > liste.length) { toast("Automatisation ajoutée"); setF(vide); setOuvert(false); } else if (r) toast("Cette automatisation n'a pas pu être gardée : vérifie les champs choisis.", "bad");
  };
  const phrase = (a) => `Quand une fiche est ${a.evenement === "fiche_creee" ? "créée" : "modifiée"} dans « ${lib(cols.find((c) => c.nom === a.collection)) ?? a.collection} »${a.si ? ` et que « ${nomChamp(a.collection, a.si.champ)} » ${OPS_AUTO.find((o) => o[0] === a.si.op)?.[1] ?? a.si.op}${a.si.op === "rempli" ? "" : ` « ${a.si.valeur} »`}` : ""} : ${(a.alors ?? []).map((x) => x.type === "modifier" ? `mettre « ${nomChamp(a.collection, x.champ)} » à « ${x.valeur} »` : x.type === "creer" ? `créer une fiche dans « ${lib(cols.find((c) => c.nom === x.collection)) ?? x.collection} »` : `m'envoyer l'e-mail « ${x.sujet} »`).join(", puis ")}.`;
  const sel = "mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-[15px]", et = "block text-[13px] font-semibold text-[#1A1A1A]";
  return (
    <div className="space-y-5">
      <Explication>Ce que ton logiciel fait tout seul. Une automatisation part quand une fiche est créée ou modifiée dans une de tes listes : elle peut changer un champ, créer une fiche ailleurs ou t'envoyer un e-mail. Elle tourne sur le serveur, pour chaque utilisateur de ton logiciel, dans son propre espace. Dans un texte, {"{{champ}}"} reprend la valeur de la fiche.</Explication>
      <div className="rounded-xl border border-black/10 bg-white p-4">
        {liste.length === 0 && <p className="text-[15px] text-[#6B6B6B]">Aucune automatisation pour l'instant.</p>}
        <ul className="divide-y divide-black/10">
          {liste.map((a) => <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold text-[#1A1A1A]">{a.nom}</p><p className="mt-0.5 text-[14px] text-[#4A4A4A]">{phrase(a)}</p></div>
            <div className="flex items-center gap-3 text-[13px] font-semibold">
              <button type="button" disabled={busy} onClick={() => garder(liste.map((x) => x.id === a.id ? { ...x, actif: a.actif === false } : x), a.actif === false ? "Automatisation remise en marche" : "Automatisation mise en pause")} className="underline disabled:opacity-50">{a.actif === false ? "En pause · relancer" : "Active · mettre en pause"}</button>
              <button type="button" disabled={busy} onClick={() => garder(liste.filter((x) => x.id !== a.id), "Automatisation supprimée")} className="text-[#B42318] disabled:opacity-50">Supprimer</button>
            </div>
          </li>)}
        </ul>
        {!ouvert && liste.length < 12 && <button type="button" onClick={() => setOuvert(true)} className="mt-3 rounded-full bg-[#1765E8] px-4 py-2 text-[14px] font-semibold text-white">Ajouter une automatisation</button>}
        {ouvert && <div className="mt-4 grid gap-3 border-t border-black/10 pt-4 sm:grid-cols-2">
          <label className={`${et} sm:col-span-2`}>Nom<input value={f.nom} maxLength={80} onChange={(e) => setF({ ...f, nom: e.target.value })} placeholder="Facture quand la commande est payée" className={sel} /></label>
          <label className={et}>Quand une fiche est<select value={f.evenement} onChange={(e) => setF({ ...f, evenement: e.target.value })} className={sel}><option value="fiche_creee">créée</option><option value="fiche_modifiee">modifiée</option></select></label>
          <label className={et}>Dans la liste<select value={f.collection} onChange={(e) => setF({ ...f, collection: e.target.value, champ: "", aChamp: "" })} className={sel}>{cols.map((c) => <option key={c.nom} value={c.nom}>{lib(c)}</option>)}</select></label>
          <label className={`${et} flex items-center gap-2 sm:col-span-2`}><input type="checkbox" checked={f.avecSi} onChange={(e) => setF({ ...f, avecSi: e.target.checked })} /> Seulement si une condition est vraie</label>
          {f.avecSi && <>
            <label className={et}>Le champ<select value={f.champ} onChange={(e) => setF({ ...f, champ: e.target.value })} className={sel}>{champs(f.collection).map((c) => <option key={c.nom} value={c.nom}>{nomChamp(f.collection, c.nom)}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2"><label className={et}>&nbsp;<select value={f.op} onChange={(e) => setF({ ...f, op: e.target.value })} className={sel}>{OPS_AUTO.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>{f.op !== "rempli" && <label className={et}>Valeur<input value={f.valeur} maxLength={120} onChange={(e) => setF({ ...f, valeur: e.target.value })} className={sel} /></label>}</div>
          </>}
          <label className={`${et} sm:col-span-2`}>Alors<select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className={sel}><option value="modifier">changer un champ de cette fiche</option>{cols.length > 1 && <option value="creer">créer une fiche dans une autre liste</option>}<option value="email">m'envoyer un e-mail</option></select></label>
          {f.type === "modifier" && <><label className={et}>Le champ<select value={f.aChamp} onChange={(e) => setF({ ...f, aChamp: e.target.value })} className={sel}>{champs(f.collection).map((c) => <option key={c.nom} value={c.nom}>{nomChamp(f.collection, c.nom)}</option>)}</select></label><label className={et}>Nouvelle valeur<input value={f.aValeur} maxLength={300} onChange={(e) => setF({ ...f, aValeur: e.target.value })} className={sel} /></label></>}
          {f.type === "creer" && <label className={`${et} sm:col-span-2`}>Dans la liste<select value={f.aCol} onChange={(e) => setF({ ...f, aCol: e.target.value })} className={sel}>{cols.filter((c) => c.nom !== f.collection).map((c) => <option key={c.nom} value={c.nom}>{lib(c)}</option>)}</select><span className="mt-1 block font-normal text-[#6B6B6B]">Les champs qui portent le même nom dans les deux listes sont recopiés.</span></label>}
          {f.type === "email" && <><label className={`${et} sm:col-span-2`}>Objet<input value={f.sujet} maxLength={120} onChange={(e) => setF({ ...f, sujet: e.target.value })} placeholder="Nouvelle commande de {{client}}" className={sel} /></label><label className={`${et} sm:col-span-2`}>Message<textarea rows={3} value={f.texte} maxLength={1200} onChange={(e) => setF({ ...f, texte: e.target.value })} className={sel} /></label></>}
          <div className="flex gap-3 sm:col-span-2"><button type="button" disabled={busy || (f.type === "email" && !f.sujet.trim())} onClick={ajouter} className="rounded-full bg-[#1765E8] px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Un instant…" : "Enregistrer"}</button><button type="button" onClick={() => setOuvert(false)} className="text-[13px] font-semibold text-[#6B6B6B] underline">Annuler</button></div>
        </div>}
      </div>
    </div>
  );
}

function OngletSeo({ app, appel, onChange }) {
  const toast = useToast();
  const s = app.spec ?? {}, site = s.type === "site", st = s.site ?? {};
  const auto = { titre: (site ? `${s.nom} · ${st.metier || ""}${st.ville ? ` à ${st.ville}` : ""}` : `${s.nom} · ${s.slogan || s.cible_courte || "logiciel en ligne"}`).replace(/\s+·\s*$/, "").slice(0, 70), description: String(s.pitch || s.slogan || "").replace(/\s+/g, " ").slice(0, 158) };
  const [titre, setTitre] = useState(s.seo?.titre || auto.titre), [description, setDescription] = useState(s.seo?.description || auto.description), [busy, setBusy] = useState(false);
  const accueil = (st.page?.sections ?? []).map((x) => x.html ?? "").join("\n");
  const html = [accueil, ...(st.pages ?? []).flatMap((p) => p.sections ?? []).map((x) => x.html ?? "")].join("\n");
  // Un grand titre par page : on compte celui de l'accueil (chaque page en plus a le sien, c'est normal)
  const h1 = (accueil.match(/<h1[\s>]/gi) ?? []).length, imgs = html.match(/<img\b[^>]*>/gi) ?? [], sansAlt = imgs.filter((x) => !/\balt="[^"]{3,}"/i.test(x)).length;
  const articles = (app.lancement?.articles ?? []).length, pages = (st.pages ?? []).length;
  const points = [
    [titre.length >= 30 && titre.length <= 65, "Le titre fait entre 30 et 65 caractères", `Il en fait ${titre.length}. Trop court, il dit peu ; trop long, Google le coupe.`],
    [description.length >= 70, "La description fait au moins 70 caractères", `Elle en fait ${description.length}. Dis en une ou deux phrases ce que tu proposes et pour qui.`],
    ...(site ? [
      [!!st.ville && titre.toLowerCase().includes(String(st.ville).toLowerCase()), "Ta ville est dans le titre", st.ville ? `Ajoute « ${st.ville} » au titre : on te cherche avec le nom de la ville.` : "Ta ville n'est pas renseignée : donne-la à l'atelier, on te cherche avec le nom de la ville."],
      ...(html ? [[h1 === 1, "L'accueil a un seul grand titre", h1 === 0 ? "Aucun grand titre trouvé : demande à l'atelier « mets un grand titre en haut de la page »." : `${h1} grands titres trouvés : demande à l'atelier de n'en garder qu'un.`],
        [sansAlt === 0, "Chaque image a un texte de remplacement", `${sansAlt} image${sansAlt > 1 ? "s" : ""} sur ${imgs.length} sans texte : demande à l'atelier « décris chaque image pour Google ».`]] : []),
      [pages >= 1, "Au moins une page en plus de l'accueil", "Ajoute une page « À propos » ou « Tarifs » dans l'onglet Pages : plus de pages, plus de recherches où apparaître."],
    ] : []),
    [articles >= 3, "Au moins 3 articles de blog", `Tu en as ${articles}. Chaque article répond à une question que tes clients tapent dans Google : onglet Blog.`],
    [app.domaine_statut === "ok", "Ton propre nom de domaine", "Un nom de domaine à toi inspire confiance et garde ton référencement si tu changes d'outil : rubrique Nom de domaine."],
  ];
  const ok = points.filter((p) => p[0]).length;
  const garder = async () => { setBusy(true); try { await appel("seo", { titre: titre.trim(), description: description.trim() }); toast("Enregistré : Google le lira à son prochain passage"); onChange?.(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  if (s.type === "outil") return <Explication>Une app web tient en une page : son titre et sa description sont déjà lus par Google. Le suivi détaillé du référencement concerne les sites et les logiciels.</Explication>;
  return (
    <div className="space-y-5">
      <Explication>Ce que Google et les réseaux lisent de ton projet, et ce qui lui manque pour mieux apparaître. Les points sont vérifiés sur ton projet réel. Bingoo! ne connaît pas ton trafic : pour le mesurer, branche Google Analytics dans Connecteurs.</Explication>
      <div className="rounded-xl border border-black/10 bg-white p-4">
        <label className="block text-[13px] font-semibold text-[#1A1A1A]" htmlFor="seo-titre">Titre dans Google <span className="font-normal text-[#6B6B6B]">· {titre.length}/70</span></label>
        <input id="seo-titre" value={titre} maxLength={70} onChange={(e) => setTitre(e.target.value)} className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-[15px]" />
        <label className="mt-3 block text-[13px] font-semibold text-[#1A1A1A]" htmlFor="seo-desc">Description sous le titre <span className="font-normal text-[#6B6B6B]">· {description.length}/158</span></label>
        <textarea id="seo-desc" value={description} maxLength={158} rows={3} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-[15px]" />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={garder} disabled={busy || titre.trim().length < 5} className="rounded-full bg-[#1765E8] px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Un instant…" : "Enregistrer"}</button>
          <button type="button" onClick={() => { setTitre(auto.titre); setDescription(auto.description); }} className="text-[13px] font-semibold text-[#6B6B6B] underline">Remettre ceux proposés par Bingoo!</button>
        </div>
      </div>
      <div className="rounded-xl border border-black/10 bg-white p-4">
        <p className="text-[15px] font-bold text-[#1A1A1A]">{ok} point{ok > 1 ? "s" : ""} sur {points.length} en place</p>
        <ul className="mt-3 space-y-2.5">{points.map(([bon, quoi, aide]) => <li key={quoi} className="flex items-start gap-2.5 text-[14px]"><span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white ${bon ? "bg-[#2F7A4D]" : "bg-[#B45309]"}`}>{bon ? "✓" : "!"}</span><span><span className="font-semibold text-[#1A1A1A]">{quoi}</span>{!bon && <span className="block text-[13.5px] text-[#6B6B6B]">{aide}</span>}</span></li>)}</ul>
      </div>
    </div>
  );
}
function OngletPages({ app, appel, onChange }) {
  const toast = useToast();
  const moteur = app.spec?.site?.page?.sections?.length > 0;
  const [pages, setPages] = useState((app.spec?.site?.pages ?? []).map((x) => ({ slug: x.slug, titre: x.titre })));
  const [titre, setTitre] = useState(""), [consigne, setConsigne] = useState(""), [busy, setBusy] = useState(false);
  const IDEES = [["À propos", "Qui je suis, mon parcours et ma façon de travailler"], ["Tarifs", "Mes tarifs et ce qui est compris"], ["Réalisations", "Mes derniers travaux, avec quelques mots sur chacun"], ["Mariages", "Ce que je propose pour les mariages et comment ça se passe"]];
  const ajouter = async () => { setBusy(true); try { const r = await appel("page-ajouter", { titre: titre.trim(), consigne: consigne.trim() }); setPages(r.pages); setTitre(""); setConsigne(""); toast("Page écrite et ajoutée au menu"); onChange?.(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  const retirer = async (slug) => { if (!window.confirm("Supprimer cette page ? Elle disparaît du menu.")) return; try { const r = await appel("page-supprimer", { slug }); setPages(r.pages); onChange?.(); } catch (x) { toast(x.message, "bad"); } };
  if (!moteur) return <Explication>Les pages supplémentaires sont disponibles sur les sites récents. Demande à l'atelier d'ajouter une section à ta page en attendant.</Explication>;
  return (
    <div className="space-y-5">
      <Explication>Ajoute des pages à ton site : « À propos », « Tarifs », « Réalisations »… Donne un titre et dis ce que tu veux y mettre : Bingoo! écrit la page dans le style de ton site (sans rien inventer sur toi) et l'ajoute au menu. 8 pages au plus.</Explication>
      <div className="flex flex-wrap gap-1.5">{IDEES.map(([t, c]) => <button key={t} type="button" onClick={() => { setTitre(t); setConsigne(c); }} className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1A1A1A]">{t}</button>)}</div>
      <div className="space-y-2">
        <input value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={40} placeholder="Titre de la page (ex. À propos)" aria-label="Titre de la page" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-[14px] text-[#1A1A1A] outline-none" />
        <textarea value={consigne} onChange={(e) => setConsigne(e.target.value)} rows={4} maxLength={1000} placeholder="Ce que la page doit contenir. Donne les vrais faits : ton parcours, tes prix, tes diplômes… Bingoo! n'invente rien." aria-label="Contenu voulu" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-[14px] text-[#1A1A1A] outline-none" />
        <button onClick={ajouter} disabled={busy || titre.trim().length < 2 || consigne.trim().length < 10} className="rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-40">{busy ? "Écriture de la page… (1 minute environ)" : "Écrire la page"}</button>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between rounded-xl border border-black/10 bg-white px-3 py-2.5 text-[#1A1A1A]"><p className="text-[14.5px] font-semibold">Accueil</p><span className="text-[12.5px] opacity-60">page principale</span></div>
        {pages.map((x) => <div key={x.slug} className="flex items-center justify-between gap-2 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-[#1A1A1A]"><p className="truncate text-[14.5px] font-semibold">{x.titre}</p><button onClick={() => retirer(x.slug)} className="rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-[#B42318] hover:bg-black/5">Supprimer</button></div>)}
      </div>
    </div>
  );
}

function OngletLancement({ app, appel, agir, busy, projet, onChange }) {
  const toast = useToast();
  const l = app.lancement ?? {};
  const base = kitBase(app, projet);
  const dom = app.domaine_statut === "ok" ? app.domaine : null;
  const racine = lienApp(app.slug, dom);
  const blog = blogApp(app.slug, dom);
  const avecSrc = (src, extra = "") => `${racine}?src=${src}${extra}`;
  const demo = `${racine}?tour=1&src=demo`;
  const [stats, setStats] = useState(null);
  const [fait, setFait] = useState(l.fait ?? {});
  useEffect(() => { supabase.rpc("saas_app_sources", { p_app: app.id }).then(({ data }) => setStats(data ?? [])); }, [app.id]);
  const copier = (t) => navigator.clipboard?.writeText(t).then(() => toast("Copié"), () => toast("Copie impossible", "bad"));
  const cocher = async (cle) => { const v = !fait[cle]; setFait({ ...fait, [cle]: v }); try { await appel("lancement-fait", { cle, fait: v }); } catch (x) { toast(x.message, "bad"); } };
  const st = (k) => (stats ?? []).find((x) => x.source === k) ?? { vues: 0, inscrits: 0, abonnes: 0 };
  const emails = l.emails?.length ? l.emails : base.emails;
  const faits = base.plan.filter(([k]) => fait[k]).length + ANNUAIRES.filter(([n]) => fait[`a:${n}`]).length;
  const total = base.plan.length + ANNUAIRES.length;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Explication>Tout pour trouver tes premiers clients, et savoir quel canal marche. Chaque lien de partage porte sa source : Bingoo! compte les visites, les inscriptions et les abonnés de chacun.</Explication>
        <div className="w-48"><div className="flex justify-between text-[12px] text-white/55"><span>Lancement</span><span>{faits}/{total}</span></div><div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${(faits / total) * 100}%` }} /></div></div>
      </div>

      <div>
        <p className="font-bold">Tes liens à partager <span className="font-normal text-white/50 text-[13px]">· 90 derniers jours</span></p>
        <div className="mt-2 overflow-x-auto rounded-xl bg-white/[.06]"><table className="w-full min-w-[620px] text-[13.5px]"><thead><tr className="text-left text-[11.5px] text-white/45"><th className="px-3 py-2 font-medium">Canal</th><th className="font-medium">Lien</th><th className="font-medium text-right">Visites</th><th className="font-medium text-right">Inscrits</th><th className="font-medium text-right px-3">Abonnés</th></tr></thead>
          <tbody>{CANAUX.map(([k, n]) => { const x = st(k); const u = avecSrc(k); return <tr key={k} className="border-t border-white/10"><td className="px-3 py-2 font-semibold">{n}</td><td><button onClick={() => copier(u)} className="max-w-[260px] truncate rounded-md bg-white/10 px-2 py-1 font-mono text-[11.5px] hover:bg-white/20" title={`Copier ${u}`}>…?src={k} · copier</button></td><td className="text-right tnum">{x.vues}</td><td className="text-right tnum">{x.inscrits}</td><td className="text-right tnum px-3">{x.abonnes}</td></tr>; })}
            {(stats ?? []).filter((x) => !CANAUX.some(([k]) => k === x.source)).map((x) => <tr key={x.source} className="border-t border-white/10 text-white/60"><td className="px-3 py-2">{x.source === "direct" ? "Accès direct" : x.source}</td><td /><td className="text-right tnum">{x.vues}</td><td className="text-right tnum">{x.inscrits}</td><td className="text-right tnum px-3">{x.abonnes}</td></tr>)}</tbody></table></div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-white/[.06] p-4">
          <p className="font-bold">La démo animée</p>
          <p className="text-[13px] text-white/60">{app.spec.nom} se présente tout seul, écran par écran, avec un compte d'exemple. Pour tes posts, tes e-mails, ta signature.</p>
          <div className="mt-2 flex gap-2"><input readOnly value={demo} className={champSombre} onFocus={(e) => e.target.select()} /><button onClick={() => copier(demo)} className={btnSombre}>Copier</button><a href={demo} target="_blank" rel="noreferrer" className={btnSombre}>Voir</a></div>
          <button onClick={() => copier(`<iframe src="${demo}" width="100%" height="620" style="border:0;border-radius:16px" title="${app.spec.nom}" loading="lazy"></iframe>`)} className="mt-2 text-[12.5px] underline text-white/70">Copier le code pour l'intégrer sur un site</button>
        </div>
        <div className="rounded-xl bg-white/[.06] p-4">
          <p className="font-bold">Les 30 premiers jours</p>
          <ul className="mt-2 space-y-1.5">{base.plan.map(([k, q, t]) => <li key={k}><label className="flex gap-2.5 text-[13.5px] cursor-pointer"><input type="checkbox" checked={!!fait[k]} onChange={() => cocher(k)} className="mt-1" /><span className={cx(fait[k] && "line-through text-white/40")}><b className="text-[#D9F96B]">{q}</b> · {t}</span></label></li>)}</ul>
        </div>
      </div>

      <div>
        <p className="font-bold">Les annuaires de logiciels <span className="font-normal text-white/50 text-[13px]">· une inscription chacun, avec le lien {`?src=annuaires`}</span></p>
        <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-4 gap-2">{ANNUAIRES.map(([n, u, d]) => <div key={n} className={cx("rounded-xl p-3", fait[`a:${n}`] ? "bg-[#15803D]/20" : "bg-white/[.06]")}><div className="flex items-center justify-between gap-2"><a href={u} target="_blank" rel="noreferrer" className="font-semibold hover:underline">{n} ↗</a><input type="checkbox" checked={!!fait[`a:${n}`]} onChange={() => cocher(`a:${n}`)} title="Fait" /></div><p className="text-[12px] text-white/55">{d}</p></div>)}</div>
      </div>

      <div>
        <p className="font-bold">Les e-mails de lancement <span className="font-normal text-white/50 text-[13px]">· à envoyer toi-même, remplace {"{prenom}"} et {"{entreprise}"}</span></p>
        <div className="mt-2 grid md:grid-cols-3 gap-2">{emails.map((m, i) => <div key={i} className="rounded-xl bg-white/[.06] p-3 flex flex-col"><p className="text-[12px] font-bold uppercase tracking-wide text-[#D9F96B]">{m.but}</p><p className="mt-1 font-semibold text-[14px]">{m.sujet}</p><p className="mt-1 text-[12.5px] text-white/65 whitespace-pre-line flex-1">{String(m.corps).replace("{lien de la démo}", demo)}</p><button onClick={() => copier(`${m.sujet}\n\n${String(m.corps).replace("{lien de la démo}", demo)}`)} className={cx(btnSombre, "mt-2 self-start")}>Copier</button></div>)}</div>
      </div>

      <div className="rounded-xl bg-white/[.06] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="font-bold">Les articles <span className="font-normal text-white/50 text-[13px]">· pages publiques lisibles par Google, liées depuis ton site</span></p><p className="text-[13px] text-white/60">Trois articles sur ce que tape ta cible dans Google (« alternative à {projet?.inspire?.nom ?? "…"} », « comment … »), écrits par Bingoo!.</p></div>
          <button disabled={!!busy} onClick={() => agir("lancement", () => appel("lancement"), "Articles en ligne")} className={l.articles?.length ? btnSombre : btnAccent}>{busy === "lancement" ? "Écriture… (une minute)" : l.articles?.length ? "Réécrire les articles" : "Écrire les articles"}</button>
        </div>
        {l.articles?.length > 0 && <div className="mt-2 grid md:grid-cols-3 gap-2">{l.articles.map((x) => <a key={x.slug} href={`${blog}${x.slug}`} target="_blank" rel="noreferrer" className="rounded-xl bg-white/5 p-3 hover:bg-white/10"><p className="font-semibold text-[14px]">{x.titre}</p><p className="mt-1 text-[12.5px] text-white/55">{x.resume}</p></a>)}</div>}
      </div>

      {projet?.inspire?.domaine && <Clients domaine={projet.inspire.domaine} titre={`Qui démarcher pour ${app.spec.nom}`} />}
    </div>
  );
}

// Encaissement des abonnements (Stripe du créateur)
function OngletEncaisser({ app, appel, agir, busy }) {
  const toast = useToast();
  const [cle, setCle] = useState(""), [cleVisible, setCleVisible] = useState(false), [part, setPart] = useState(false);
  const pay = app.paiement ?? {};
  const [essai, setEssai] = useState(pay.essai_jours ?? 14), [com, setCom] = useState(pay.commission ?? 10), [pk, setPk] = useState("");
  // Place de marché : une collection de transactions entre deux membres (réservations, commandes…)
  const marche = (app.spec?.collections ?? []).some((c) => c?.partage === "parties");
  // Retour de Stripe (?stripe=ok|annule|erreur|expire) : on le dit clairement, puis on nettoie l'adresse
  useEffect(() => {
    const m = /[?&]stripe=(ok|annule|erreur|expire)/.exec(window.location.href)?.[1];
    if (!m) return;
    toast({ ok: "Stripe connecté : tes clients paieront après leur essai, l'argent arrive sur ton compte.", annule: "Connexion à Stripe annulée.", erreur: "La connexion à Stripe n'a pas abouti : réessaie, ou colle ta clé ci-dessous.", expire: "Le lien a expiré : clique de nouveau sur « Connecter Stripe »." }[m], m === "ok" ? undefined : "bad");
    window.history.replaceState(null, "", window.location.href.replace(/[?&]stripe=[a-z]+/, ""));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const connecter = async () => { setPart(true); try { const r = await appel("stripe-connect"); window.location.href = r.url; } catch (e) { setPart(false); setCleVisible(true); toast(e.message, "bad"); } };
  return pay.compte ? (
    <div className="space-y-2.5 max-w-xl">
      <p className="text-[14px] text-white/75">Stripe branché : <b className="text-white">{pay.compte}</b>{pay.test && <span className="ml-1.5 rounded bg-[#D9F96B]/25 px-1.5 py-0.5 text-[11px] font-bold text-[#D9F96B]">MODE TEST</span>}</p>
      <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={!!pay.actif} disabled={!!busy} onChange={(e) => agir("actif", () => appel("paiement", { actif: e.target.checked }), e.target.checked ? "Abonnements activés" : "Application gratuite")} />Abonnement obligatoire après l'essai</label>
      <label className="flex items-center gap-2 text-[14px]">Modèle <select value={pay.modele ?? "abonnement"} onChange={(e) => agir("modele", () => appel("paiement", { modele: e.target.value }), e.target.value === "unique" ? "Paiement unique : tes clients paient une fois, accès à vie" : "Abonnement mensuel enregistré")} className="rounded-lg bg-white/10 border border-white/15 px-2 py-1"><option value="abonnement" className="text-ink">Abonnement mensuel (SaaS)</option><option value="unique" className="text-ink">Paiement unique, accès à vie (appli web)</option></select></label>
      <label className="flex items-center gap-2 text-[14px]">Essai gratuit <input type="number" min={0} max={60} value={essai} onChange={(e) => setEssai(e.target.value)} onBlur={() => Number(essai) !== Number(pay.essai_jours ?? 14) && agir("essai", () => appel("paiement", { essai_jours: Number(essai) }), "Durée d'essai enregistrée")} className="w-16 rounded-lg bg-white/10 border border-white/15 px-2 py-1" /> jours</label>
      {marche && <div className="mt-3 space-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
        <label className="flex items-center gap-2 text-[14px] font-medium"><input type="checkbox" checked={!!pay.membres} disabled={!!busy} onChange={(e) => agir("membres", () => appel("paiement", { membres: e.target.checked }), e.target.checked ? "Les membres peuvent se payer entre eux" : "Paiements entre membres coupés")} />Les membres se paient entre eux dans l'application</label>
        <p className="text-[12.5px] text-white/55">Chaque membre qui reçoit de l'argent active son compte en 3 minutes (Stripe vérifie son identité). Celui qui paie règle par carte, l'argent va directement au membre, et ta commission arrive sur ton Stripe. Il faut avoir activé Stripe Connect dans ton tableau de bord Stripe (Connect → Commencer).</p>
        {pay.membres && !pay.test && !pay.pk && <div className="space-y-1.5 pt-1"><p className="text-[12.5px] text-white/65">Dernière étape : ta clé publique Stripe (Développeurs → Clés API, elle commence par pk_live_). Elle n'est pas secrète : elle permet à chaque membre d'envoyer son identité directement à Stripe.</p><div className="flex gap-2"><input value={pk} onChange={(e) => setPk(e.target.value)} placeholder="pk_live_…" className={champSombre} autoComplete="off" /><button disabled={!!busy || pk.trim().length < 20} onClick={() => agir("pk", async () => { await appel("paiement", { pk: pk.trim() }); setPk(""); }, "Clé publique enregistrée")} className={btnAccent}>Enregistrer</button></div></div>}
        {pay.membres && <label className="flex items-center gap-2 text-[14px]">Ta commission <input type="number" min={0} max={50} step={0.5} value={com} onChange={(e) => setCom(e.target.value)} onBlur={() => Number(com) !== Number(pay.commission ?? 0) && agir("commission", () => appel("paiement", { commission: Number(com) }), "Commission enregistrée")} className="w-20 rounded-lg bg-white/10 border border-white/15 px-2 py-1" /> % de chaque paiement</label>}
      </div>}
      <button disabled={!!busy} onClick={async () => { if (await demander("Débrancher Stripe ? L'application redevient gratuite.")) agir("cle", () => appel("paiement", { cle: "" }), "Stripe débranché"); }} className="text-[12.5px] text-white/50 underline">Débrancher Stripe</button>
    </div>
  ) : (
    <div className="space-y-2.5 max-w-xl">
      <Explication>Connecte ton compte Stripe (ou crée-le en 5 minutes) : l'argent de tes abonnés arrive directement chez toi, sans commission de Bingoo!. Tu n'as rien à copier.</Explication>
      <button disabled={part} onClick={connecter} className={btnAccent}>{part ? "Ouverture de Stripe…" : "Connecter Stripe"}</button>
      {!cleVisible ? <button onClick={() => setCleVisible(true)} className="block text-[12.5px] text-white/50 underline">Je préfère coller une clé (sk_test_ pour essayer sans vrai paiement)</button> : (
        <div className="space-y-2 pt-1">
          <p className="text-[12.5px] text-white/55">Stripe → Développeurs → Clés API. La clé reste sur le serveur, personne ne peut la relire.</p>
          <input value={cle} onChange={(e) => setCle(e.target.value)} placeholder="sk_live_… ou sk_test_…" className={champSombre} autoComplete="off" />
          <button disabled={!!busy || cle.trim().length < 20} onClick={() => agir("cle", async () => { await appel("paiement", { cle: cle.trim(), actif: true }); setCle(""); }, "Stripe branché : tes clients paieront après l'essai")} className={btnAccent}>{busy === "cle" ? "Vérification…" : "Brancher avec la clé"}</button>
        </div>
      )}
    </div>
  );
}

// 7. Tests A/B : prix ou durée d'essai. La moitié des visiteurs voit B ; Bingoo! calcule la probabilité que B fasse mieux.
function OngletPrix({ app, appel, agir, busy }) {
  const [r, setR] = useState(null);
  const [type, setType] = useState(app.ab?.type ?? "prix");
  const [ecart, setEcart] = useState(app.ab?.ecart ?? 20);
  const [essaiB, setEssaiB] = useState(app.ab?.essai_b ?? 7);
  useEffect(() => { appel("ab-resultats").then(setR, () => setR(null)); }, [app.id, app.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const actif = !!r?.actif;
  const t = actif ? r.type ?? "prix" : type;
  const f = app.spec.formules ?? [];
  const ec = Number(actif ? r.ecart : ecart);
  const essaiA = Number(actif ? r.essai_a : app.paiement?.essai_jours ?? 14), eB = Number(actif ? r.essai_b : essaiB);
  const decrire = (v) => t === "essai" ? `Essai de ${v === "A" ? essaiA : eB} jours` : f.map((x) => `${x.nom} ${v === "A" ? x.prix : Math.round(Number(x.prix) * (1 + ec / 100))} €`).join(" · ");
  const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1).replace(".", ",")} %` : "—");
  const p = r?.proba_b;
  const lancer = () => agir("ab", async () => setR(await appel("ab", { actif: true, type, ecart: Number(ecart), essai_b: Number(essaiB) })), "Test lancé");
  return (
    <div className="space-y-4">
      <Explication>La moitié des visiteurs voit la version A (la tienne), l'autre la version B. Bingoo! compte visites, inscriptions et abonnements de chaque côté et calcule la probabilité que B fasse mieux. À 95 % (et 50 visites par côté au moins), le gagnant est sûr : tu le gardes en un clic, ou Bingoo! le garde pour toi.</Explication>
      {!actif && (
        <div className="rounded-xl bg-white/[.06] p-4 space-y-3">
          <div className="flex gap-1.5">{[["prix", "Tester les prix"], ["essai", "Tester la durée d'essai"]].map(([k, l]) => <button key={k} onClick={() => setType(k)} className={cx("rounded-lg px-3 py-1.5 text-[13.5px] font-semibold", type === k ? "bg-white text-ink" : "bg-white/10")}>{l}</button>)}</div>
          {type === "prix" ? <label className="block text-[13.5px]">Prix B : tes prix <input type="number" step={5} min={-50} max={100} value={ecart} onChange={(e) => setEcart(e.target.value)} className="mx-1 w-20 rounded-lg bg-white/10 border border-white/15 px-2 py-1" /> % <span className="text-white/50">({decrire("B")})</span></label>
            : <label className="block text-[13.5px]">Essai B : <input type="number" min={0} max={60} value={essaiB} onChange={(e) => setEssaiB(e.target.value)} className="mx-1 w-20 rounded-lg bg-white/10 border border-white/15 px-2 py-1" /> jours <span className="text-white/50">(A : {app.paiement?.essai_jours ?? 14} jours)</span></label>}
          {type === "essai" && !app.paiement?.actif && <p className="text-[12.5px] text-[#D9F96B]">Branche Stripe (onglet « Encaisser ») pour que la durée d'essai compte.</p>}
          <button disabled={!!busy} onClick={lancer} className={btnAccent}>Lancer le test</button>
        </div>
      )}
      {actif && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[14px]">Test en cours depuis le {new Date(r.debut).toLocaleDateString("fr-FR")} · {t === "essai" ? "durée d'essai" : "prix"}</p>
          <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={!!r.auto} onChange={(e) => agir("abauto", async () => setR(await appel("ab", { auto: e.target.checked })), e.target.checked ? "Bingoo! gardera le gagnant tout seul" : null)} />Garder le gagnant automatiquement</label>
          <button disabled={!!busy} onClick={async () => { if (await demander("Arrêter le test sans rien changer ?")) agir("ab", async () => setR(await appel("ab", { appliquer: "A" })), "Test arrêté"); }} className={btnSombre}>Arrêter le test</button>
        </div>
      )}
      {(actif || r?.debut) && (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            {["A", "B"].map((v) => {
              const x = r?.resultats?.[v] ?? { vues: 0, inscrits: 0, abonnes: 0, revenu: 0 };
              return (
                <div key={v} className={cx("rounded-xl p-4", r?.gagnant === v ? "bg-[#15803D]/25 ring-1 ring-[#86EFAC]/40" : "bg-white/[.06]")}>
                  <p className="font-bold">Version {v} {v === "A" && <span className="font-normal text-white/50">(la tienne)</span>} {r?.gagnant === v && <span className="ml-1 text-[12px] text-[#86EFAC]">GAGNANT</span>}</p>
                  <p className="text-[13px] text-white/60">{decrire(v)}</p>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-center">{[[x.vues, "visites"], [pct(x.inscrits, x.vues), "s'inscrivent"], [pct(x.abonnes, x.vues), "s'abonnent"], [x.vues ? eurs(Math.round((x.revenu / x.vues) * 100) / 100) : "—", "par visite"]].map(([n, l]) => <div key={l}><p className="text-[16px] font-black tnum" style={HF}>{n}</p><p className="text-[11px] text-white/50">{l}</p></div>)}</div>
                </div>
              );
            })}
          </div>
          {p != null && (
            <div>
              <div className="flex justify-between text-[12.5px] text-white/60"><span>Probabilité que B fasse mieux ({r.mesure})</span><b className="text-white">{Math.round(p * 100)} %</b></div>
              <div className="mt-1 h-2 rounded-full bg-white/10 overflow-hidden relative"><div className="h-full rounded-full" style={{ width: `${p * 100}%`, background: p >= 0.95 ? "#22C55E" : p <= 0.05 ? "#F87171" : "#D9F96B" }} /><span className="absolute top-0 h-full w-px bg-white/50" style={{ left: "95%" }} /><span className="absolute top-0 h-full w-px bg-white/50" style={{ left: "5%" }} /></div>
              <p className="mt-1 text-[12px] text-white/45">{r.gagnant ? `Gagnant sûr : la version ${r.gagnant}.` : !r.assez ? `Encore ${Math.max(0, 50 - Math.min(r.resultats.A.vues, r.resultats.B.vues))} visites par côté au moins.` : "Pas encore assez net : on continue."} {r.mesure === "taux d'inscription" ? "Dès 5 abonnés, la mesure passe au revenu par visite." : ""}</p>
            </div>
          )}
          {r?.gagnant && actif && <button disabled={!!busy} onClick={() => agir("ab", async () => setR(await appel("ab", { appliquer: r.gagnant })), r.gagnant === "B" ? "Version B gardée" : "Ta version reste")} className={btnAccent}>{r.gagnant === "B" ? (t === "essai" ? `Passer à ${eB} jours d'essai` : "Garder les prix B") : "Garder ma version"}</button>}
        </>
      )}
      {(r?.historique ?? []).length > 0 && (
        <div>
          <p className="font-bold text-[14px]">Tests passés</p>
          <ul className="mt-1 space-y-1 text-[13px] text-white/70">{[...r.historique].reverse().map((h, i) => <li key={i}>· {new Date(h.au).toLocaleDateString("fr-FR")} : {h.type === "essai" ? `essai ${h.essai_a} j contre ${h.essai_b} j` : `prix ${h.ecart > 0 ? "+" : ""}${h.ecart} %`} → {h.gagnant === "B" ? "B gardé" : "A gardé"}{h.proba_b != null ? ` (B meilleur à ${Math.round(h.proba_b * 100)} %)` : ""}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

// 9. E-mails de l'app : modèles modifiables (et désactivables), e-mail d'essai, annonces à tous les comptes, domaine d'envoi
const VARS_MAIL = "{prenom} {app} {jours} {formule}";
function OngletEmails({ app, appel, agir, busy }) {
  const toast = useToast();
  const [et, setEt] = useState(null);
  const [edit, setEdit] = useState(null);
  const [ann, setAnn] = useState({ sujet: "", texte: "", bouton: "" });
  const [dom, setDom] = useState("");
  const e = app.email_dom;
  const charger = () => appel("emails").then(setEt, () => setEt(null));
  useEffect(() => { charger(); }, [app.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (e?.id && e.statut !== "ok") appel("email-verifier").then(() => {}, () => {}); }, [e?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const maj = (type, extra, ok) => agir(`m${type}`, async () => setEt(await appel("emails", { type, ...extra })), ok);
  return (
    <div className="space-y-5">
      <Explication>{app.spec.nom} envoie tout seul ses e-mails, au bon moment, depuis {e?.statut === "ok" ? <b>bonjour@{e.domaine}</b> : <><b>apps@maisonravita.fr</b> (ou ton domaine, plus bas)</>}. Modifie leurs textes, coupe ceux que tu ne veux pas, envoie-toi un essai. Chaque e-mail a un lien de désinscription.</Explication>
      {et && <div className="flex flex-wrap gap-2 text-[13px]">{[[et.joignables, "comptes joignables"], [et.desabonnes, "désinscrits"], [Object.values(et.modeles).reduce((n, m) => n + m.envoyes_30j, 0) + et.annonces_30j, "e-mails envoyés sur 30 jours"]].map(([v, l]) => <span key={l} className="rounded-lg bg-white/[.06] px-3 py-1.5"><b className="tnum">{v}</b> {l}</span>)}</div>}
      <div className="space-y-2">{et === null ? <Spinner /> : Object.entries(et.modeles).map(([k, m]) => (
        <div key={k} className={cx("rounded-xl p-3.5", m.actif ? "bg-white/[.06]" : "bg-white/[.03] opacity-70")}>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2"><input type="checkbox" checked={m.actif} disabled={k === "invitation" || !!busy} onChange={(ev) => maj(k, { actif: ev.target.checked }, ev.target.checked ? `« ${m.nom} » activé` : `« ${m.nom} » coupé`)} /><span className="font-bold">{m.nom}</span></label>
            <span className="text-[12.5px] text-white/50 flex-1">{m.quand} · {m.envoyes_30j} envoyé{m.envoyes_30j > 1 ? "s" : ""} sur 30 jours{m.modifie ? " · texte modifié" : ""}</span>
            <button onClick={() => setEdit(edit?.type === k ? null : { type: k, sujet: m.sujet, texte: m.texte, bouton: m.bouton })} className={btnSombre}>{edit?.type === k ? "Fermer" : "Modifier"}</button>
            <button disabled={!!busy} onClick={() => agir(`t${k}`, async () => { const r = await appel("email-test", { type: k }); toast(`Essai envoyé à ${r.a}`); }, null)} className={btnSombre}>M'envoyer un essai</button>
          </div>
          {edit?.type === k && (
            <div className="mt-3 space-y-2">
              <input value={edit.sujet} onChange={(ev) => setEdit({ ...edit, sujet: ev.target.value })} className={champSombre} placeholder="Sujet" />
              <textarea value={edit.texte} onChange={(ev) => setEdit({ ...edit, texte: ev.target.value })} rows={7} className={champSombre} />
              <input value={edit.bouton} onChange={(ev) => setEdit({ ...edit, bouton: ev.target.value })} className={champSombre} placeholder="Texte du bouton" />
              <div className="flex flex-wrap items-center gap-2"><button disabled={!!busy} onClick={() => { maj(k, { sujet: edit.sujet, texte: edit.texte, bouton: edit.bouton }, "Modèle enregistré"); setEdit(null); }} className={btnAccent}>Enregistrer</button>{m.modifie && <button onClick={() => { maj(k, { reinitialiser: true }, "Texte d'origine remis"); setEdit(null); }} className={btnSombre}>Remettre le texte d'origine</button>}<span className="text-[12px] text-white/45">Variables : {VARS_MAIL}</span></div>
            </div>
          )}
        </div>
      ))}</div>

      <div className="rounded-xl bg-white/[.06] p-4 space-y-2">
        <p className="font-bold">Envoyer une annonce à tes clients</p>
        <p className="text-[13px] text-white/60">Une nouveauté, une offre, un mot : envoyé à tous les comptes {et ? `(${et.joignables})` : ""}, sans les désinscrits. Une annonce par semaine au plus.{et?.derniere_annonce ? ` Dernière : ${new Date(et.derniere_annonce).toLocaleDateString("fr-FR")}.` : ""}</p>
        <input value={ann.sujet} onChange={(ev) => setAnn({ ...ann, sujet: ev.target.value })} className={champSombre} placeholder="Sujet, ex. : Nouveau dans {app} : les relances automatiques" />
        <textarea value={ann.texte} onChange={(ev) => setAnn({ ...ann, texte: ev.target.value })} rows={5} className={champSombre} placeholder={"Bonjour {prenom},\n\n…"} />
        <div className="flex flex-wrap gap-2">
          <button disabled={!!busy || ann.texte.length < 10} onClick={() => agir("anntest", async () => { await appel("annonce", { ...ann, test: true }); toast("Essai envoyé à ton adresse"); }, null)} className={btnSombre}>M'envoyer un essai</button>
          <button disabled={!!busy || ann.texte.length < 10 || ann.sujet.length < 3} onClick={async () => { if (await demander(`Envoyer cette annonce à ${et?.joignables ?? "tous les"} comptes ?`)) agir("ann", async () => { const r = await appel("annonce", ann); toast(`Annonce envoyée à ${r.envoyes} compte${r.envoyes > 1 ? "s" : ""}`); setAnn({ sujet: "", texte: "", bouton: "" }); charger(); }, null); }} className={btnAccent}>{busy === "ann" ? "Envoi…" : "Envoyer à tous"}</button>
        </div>
      </div>

      {e ? (
        <div className="rounded-xl bg-white/[.06] p-4">
          <p className="text-[14px]">Domaine d'envoi : <b>{e.domaine}</b> <span className={cx("ml-1 rounded px-1.5 py-0.5 text-[11px] font-bold", e.statut === "ok" ? "bg-[#15803D]/30 text-[#86EFAC]" : "bg-[#D9F96B]/25 text-[#D9F96B]")}>{e.statut === "ok" ? "VÉRIFIÉ" : "EN ATTENTE DU DNS"}</span></p>
          {e.statut !== "ok" && <><p className="mt-2 text-[12.5px] text-white/60">Ajoute ces enregistrements chez ton registraire :</p><TableDns dns={e.dns ?? []} /></>}
          <div className="mt-3 flex gap-2">{e.statut !== "ok" && <button disabled={!!busy} onClick={() => agir("ev", () => appel("email-verifier"), null)} className={btnSombre}>{busy === "ev" ? "Vérification…" : "Vérifier"}</button>}<button disabled={!!busy} onClick={() => agir("ed", () => appel("email-domaine", { domaine: "" }), "Domaine d'envoi retiré")} className={btnSombre}>Retirer</button></div>
        </div>
      ) : (
        <div className="rounded-xl bg-white/[.06] p-4"><p className="font-bold">Envoyer depuis ton domaine</p><p className="text-[13px] text-white/60">Tes e-mails partiront de bonjour@tondomaine.fr : plus pro, et moins de courrier indésirable.</p><div className="mt-2 flex gap-2 max-w-xl"><input value={dom} onChange={(x) => setDom(x.target.value)} placeholder="monsaas.fr" className={champSombre} /><button disabled={!!busy || !/\./.test(dom)} onClick={() => agir("ed", () => appel("email-domaine", { domaine: dom.trim() }), "Domaine ajouté : il reste le DNS")} className={btnAccent}>Utiliser ce domaine</button></div></div>
      )}
    </div>
  );
}

// Nom de domaine de l'app
// Connecteurs en un clic : on colle un identifiant, Bingoo! branche le service sur la page en ligne
const CONNECTEURS = [
  ["ga", "Google Analytics", "Combien de visiteurs, d'où ils viennent, ce qu'ils regardent.", "G-ABC123XYZ", "Google Analytics → Administration → Flux de données → ID de mesure"],
  ["pixel", "Meta Pixel", "Mesure tes pubs Facebook et Instagram, et recible tes visiteurs.", "123456789012345", "Meta Business → Gestionnaire d'événements → Sources de données → ID du pixel"],
  ["gtm", "Google Tag Manager", "Pour brancher d'autres outils de mesure toi-même.", "GTM-AB12CD", "Tag Manager → en haut de l'espace de travail, l'ID GTM-…"],
  ["calendly", "Calendly", "Un bouton « Prendre rendez-vous » qui ouvre ton agenda Calendly.", "https://calendly.com/ton-nom", "Calendly → ta page de réservation → copier le lien"],
  ["mailchimp", "Mailchimp", "Un bouton « Recevoir nos nouvelles » qui inscrit tes visiteurs à ta liste.", "https://xxx.us21.list-manage.com/subscribe/post?u=…&id=…", "Mailchimp → Audience → Formulaires d'inscription → Formulaires intégrés → l'adresse dans action=\"…\""],
];
function OngletConnecteurs({ app, appel, agir, busy }) {
  const [v, setV] = useState(() => ({ ...(app.spec?.connecteurs ?? {}) }));
  const actifs = Object.keys(app.spec?.connecteurs ?? {}).length;
  return (
    <div className="max-w-2xl">
      <p className="text-[13.5px] text-white/65">Colle un identifiant, Bingoo! branche le service sur ta page en ligne. Pour la mesure et la publicité, tes visiteurs voient un bandeau cookies : rien n'est mesuré sans leur accord.</p>
      <div className="mt-4 space-y-3">
        {CONNECTEURS.map(([k, nom, quoi, ex, ou]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-white/[.04] p-3.5">
            <div className="flex items-center gap-2"><b className="text-[14px]">{nom}</b>{app.spec?.connecteurs?.[k] && <span className="rounded bg-[#15803D] px-1.5 py-0.5 text-[11px] font-bold !text-white">branché</span>}</div>
            <p className="mt-0.5 text-[12.5px] text-white/55">{quoi}</p>
            <input value={v[k] ?? ""} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} placeholder={ex} className={cx(champSombre, "mt-2")} />
            <p className="mt-1 text-[11.5px] text-white/40">Où le trouver : {ou}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button disabled={!!busy} onClick={() => agir("connecteurs", () => appel("connecteurs", { connecteurs: v }), "Connecteurs enregistrés : ils sont actifs sur ta page en ligne")} className="rounded-xl bg-[#1765E8] px-4 py-2 text-[13.5px] font-semibold !text-white hover:brightness-110 disabled:opacity-50">Enregistrer</button>
        <span className="text-[12.5px] text-white/45">{actifs ? `${actifs} branché${actifs > 1 ? "s" : ""}` : "Aucun branché pour l'instant"}</span>
      </div>
      <ConnexionsSortantes app={app} appel={appel} />
    </div>
  );
}
// Connexions sortantes : à chaque demande ou fiche, Bingoo! prévient l'adresse donnée par Zapier, Make, n8n, ou un salon Slack, Discord, Google Chat ou Teams (message lisible)
const EVENEMENTS_CX = [["demande", "Une demande arrive depuis le site"], ["fiche_creee", "Une fiche est créée dans le logiciel"], ["fiche_modifiee", "Une fiche est modifiée dans le logiciel"]];
function ConnexionsSortantes({ app, appel }) {
  const toast = useToast();
  const site = app.spec?.type === "site";
  const [liste, setListe] = useState(() => (app.connexions?.liste ?? []).map((w) => ({ id: w.id, url: w.url, evenements: w.evenements, secret: w.secret })));
  const [url, setUrl] = useState(""), [ev, setEv] = useState(site ? ["demande"] : ["fiche_creee"]), [busy, setBusy] = useState("");
  const journal = app.connexions?.journal ?? [];
  const faire = async (k, f) => { setBusy(k); try { return await f(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  if (app.spec?.type === "outil") return null;
  return (
    <div className="mt-8 border-t border-white/10 pt-6">
      <p className="text-[15px] font-bold">Relier tes autres outils</p>
      <p className="mt-1 text-[13.5px] text-white/65">À chaque {site ? "demande reçue sur ton site" : "fiche créée ou modifiée"}, Bingoo! prévient l'outil de ton choix. Avec Zapier, Make ou n8n, tu ajoutes alors un rendez-vous dans Google Agenda, tu envoies un message WhatsApp ou tu crées une ligne dans ta comptabilité, sans donner aucune clé à Bingoo!.</p>
      <p className="mt-2 text-[12.5px] text-white/45">Dans Zapier : crée un Zap qui commence par « Webhooks by Zapier · Catch Hook », et colle ici l'adresse qu'il te donne. Dans Make : module « Webhooks · Custom webhook ». Pour être prévenu dans Slack, Discord, Google Chat ou Teams, colle l'adresse « webhook entrant » du salon : Bingoo! y écrit un message lisible.</p>
      {liste.length > 0 && <ul className="mt-4 space-y-2">{liste.map((w) => (
        <li key={w.id} className="rounded-xl border border-white/10 bg-white/[.04] p-3.5">
          <p className="break-all text-[13.5px] font-semibold">{w.url}</p>
          <p className="mt-0.5 text-[12.5px] text-white/55">{w.evenements.map((e) => EVENEMENTS_CX.find(([k]) => k === e)?.[1] ?? e).join(" · ")}</p>
          {w.type ? <p className="mt-1 text-[11.5px] text-white/40">{w.collection ? `Fiches de « ${w.collection} » · ` : ""}Colonnes reliées par leur nom{w.colonnes?.length ? ` (${w.colonnes.slice(0, 8).join(", ")}${w.colonnes.length > 8 ? "…" : ""})` : ""}. La clé reste sur le serveur.</p>
            : <p className="mt-1 break-all text-[11.5px] text-white/40">Signature : chaque envoi porte l'en-tête X-Bingoo-Signature, calculé avec ce secret : {w.secret}</p>}
          <div className="mt-2 flex gap-2 text-[13px] font-semibold">
            <button disabled={!!busy} onClick={() => faire("t" + w.id, async () => { const r = await appel("connexion-tester", { id: w.id }); toast(r.recu ? "Envoi d'essai bien reçu par ton outil" : r.code ? `Ton outil a répondu ${r.code} : vérifie l'adresse` : "Adresse injoignable : vérifie-la", r.recu ? undefined : "bad"); })} className="rounded-lg bg-white/10 px-3 py-1.5 !text-white hover:bg-white/15 disabled:opacity-50">{busy === "t" + w.id ? "Envoi…" : "Envoyer un essai"}</button>
            <button disabled={!!busy} onClick={() => faire("s" + w.id, async () => { const r = await appel("connexion-supprimer", { id: w.id }); setListe(r.liste); })} className="rounded-lg px-3 py-1.5 text-white/60 hover:text-white">Retirer</button>
          </div>
        </li>))}</ul>}
      <div className="mt-4 rounded-xl border border-white/10 bg-white/[.04] p-3.5">
        <label className="text-[13px] font-semibold" htmlFor="cx-url">Adresse à prévenir</label>
        <input id="cx-url" type="url" name="cx-url" autoComplete="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.zapier.com/hooks/catch/…" className={cx(champSombre, "mt-1.5")} />
        <div className="mt-2.5 space-y-1.5">{EVENEMENTS_CX.filter(([k]) => site ? k === "demande" : k !== "demande").map(([k, l]) => <label key={k} className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={ev.includes(k)} onChange={(e) => setEv((x) => e.target.checked ? [...x, k] : x.filter((y) => y !== k))} />{l}</label>)}</div>
        <button disabled={!!busy || !url.trim() || !ev.length} onClick={() => faire("a", async () => { const r = await appel("connexion-ajouter", { url: url.trim(), evenements: ev }); setListe(r.liste); setUrl(""); toast("Connexion ajoutée : envoie un essai pour vérifier"); })} className="mt-3 rounded-xl bg-[#1765E8] px-4 py-2 text-[13.5px] font-semibold !text-white hover:brightness-110 disabled:opacity-50">{busy === "a" ? "Un instant…" : "Ajouter la connexion"}</button>
      </div>
      <OutilNatif app={app} site={site} ev={ev} setEv={setEv} faire={faire} busy={busy} setListe={setListe} appel={appel} />
      {journal.length > 0 && <div className="mt-4"><p className="text-[12.5px] font-semibold text-white/60">Derniers envois</p><ul className="mt-1.5 space-y-1 text-[12.5px] text-white/55">{journal.slice(0, 6).map((j, i) => <li key={i}>{new Date(j.at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {j.evenement === "essai" ? "essai" : EVENEMENTS_CX.find(([k]) => k === j.evenement)?.[1] ?? j.evenement} · {j.code >= 200 && j.code < 300 ? "reçu" : j.code ? `réponse ${j.code}` : "injoignable"}</li>)}</ul></div>}
    </div>
  );
}
// Notion et Airtable en direct : une ligne ajoutée dans ta base à chaque demande ou fiche, sans Zapier
function OutilNatif({ app, site, faire, busy, setListe, appel }) {
  const toast = useToast();
  const [type, setType] = useState(""), [cle, setCle] = useState(""), [lien, setLien] = useState(""), [col, setCol] = useState(""), [evs, setEvs] = useState(site ? ["demande"] : ["fiche_creee"]);
  const cols = app.spec?.collections ?? [];
  const AIDE = {
    notion: ["Notion", "1. notion.so/profile/integrations → Nouvelle intégration → copie la « clé secrète » (ntn_…). 2. Ouvre ta base Notion en pleine page → ••• → Connexions → ajoute ton intégration. 3. Copier le lien de la base.", "ntn_…", "https://www.notion.so/…"],
    airtable: ["Airtable", "1. airtable.com/create/tokens → Créer un jeton avec data.records:write et schema.bases:read, et ta base dans « Accès ». 2. Ouvre la table, copie l'adresse de la page (elle contient app… et tbl…).", "pat…", "https://airtable.com/app…/tbl…"],
  };
  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-white/[.04] p-3.5">
      <p className="text-[13.5px] font-semibold">Ajouter une ligne dans Notion ou Airtable</p>
      <p className="mt-0.5 text-[12.5px] text-white/55">Sans Zapier : chaque {site ? "demande" : "fiche"} devient une ligne de ta base. Les colonnes qui portent le même nom que tes champs ({site ? "nom, email, telephone, service, date_souhaitee, message…" : "les noms de tes champs"}) sont remplies.</p>
      <div className="mt-2.5 flex gap-2">{["notion", "airtable"].map((t) => <button key={t} onClick={() => setType(type === t ? "" : t)} className={cx("rounded-lg border px-3 py-1.5 text-[13px] font-semibold", type === t ? "border-[#1765E8] bg-[#1765E8]/15" : "border-white/15 hover:border-white/30")}>{AIDE[t][0]}</button>)}</div>
      {type && <div className="mt-3 space-y-2">
        <p className="text-[12px] text-white/50">{AIDE[type][1]}</p>
        <input type="password" name="cle-outil" autoComplete="new-password" data-1p-ignore="true" data-lpignore="true" value={cle} onChange={(e) => setCle(e.target.value)} placeholder={AIDE[type][2]} aria-label={`Clé ${AIDE[type][0]}`} className={champSombre} />
        <input type="url" name="lien-outil" autoComplete="url" value={lien} onChange={(e) => setLien(e.target.value)} placeholder={AIDE[type][3]} aria-label={`Lien de la base ${AIDE[type][0]}`} className={champSombre} />
        {!site && cols.length > 1 && <select value={col} onChange={(e) => setCol(e.target.value)} className={champSombre} aria-label="Collection envoyée"><option value="">Toutes les fiches</option>{cols.map((c) => <option key={c.nom} value={c.nom}>{c.label ?? c.nom}</option>)}</select>}
        {!site && <div className="flex flex-wrap gap-3">{[["fiche_creee", "Fiche créée"], ["fiche_modifiee", "Fiche modifiée"]].map(([k, l]) => <label key={k} className="flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={evs.includes(k)} onChange={(e) => setEvs(e.target.checked ? [...evs, k] : evs.filter((x) => x !== k))} />{l}</label>)}</div>}
        <button disabled={!!busy || cle.trim().length < 10 || lien.trim().length < 10 || !evs.length} onClick={() => faire("o", async () => { const r = await appel("connexion-ajouter", { type, cle: cle.trim(), lien: lien.trim(), collection: col || undefined, evenements: evs }); setListe(r.liste); setCle(""); setLien(""); setType(""); toast(`${AIDE[type][0]} branché : clique sur « Envoyer un essai » pour voir la ligne arriver`); })} className="rounded-xl bg-[#1765E8] px-4 py-2 text-[13.5px] font-semibold !text-white disabled:opacity-50">{busy === "o" ? "Vérification…" : `Brancher ${AIDE[type][0]}`}</button>
      </div>}
    </div>
  );
}
// Marque blanche (nom de domaine, retrait du badge « Built by Bingoo! ») : l'abonnement Pro
const MARQUE_BLANCHE = ["lancer_pro", "business", "fondateur", "entrepreneur", "biz", "max"];
const aMarqueBlanche = (ws) => MARQUE_BLANCHE.includes(ws?.plan) && ["active", "trialing", "past_due"].includes(ws?.plan_status);
function BadgeBingoo({ app, appel, agir, busy, mb }) {
  const [sans, setSans] = useState(!!app.spec?.sans_badge);
  return (
    <div className="mb-5 rounded-xl border border-white/10 p-3.5 max-w-2xl">
      <p className="text-[14px] font-semibold">Badge « Built by Bingoo! »</p>
      {mb ? (
        <label className="mt-2 flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={sans} disabled={!!busy} onChange={(e) => { const v = e.target.checked; agir("badge", async () => { await appel("badge", { sans: v }); setSans(v); }, v ? "Badge retiré" : "Badge remis"); }} />Retirer le badge de mes pages en ligne</label>
      ) : (
        <p className="mt-1 text-[13px] text-white/60">Il s'affiche en bas de tes pages en ligne. Pour le retirer et mettre ton {app.spec?.type === "site" ? "site" : "SaaS"} sur ton propre nom de domaine, passe à l'offre <b className="text-white">Lancer Pro</b>. <a href="#/abonnement?formule=entrepreneur" className="font-semibold text-[#D9F96B] underline underline-offset-2">Voir l'offre</a></p>
      )}
    </div>
  );
}
function OngletDomaine({ app, appel, agir, busy }) {
  const { ws } = useWs();
  const mb = aMarqueBlanche(ws);
  return <><BadgeBingoo app={app} appel={appel} agir={agir} busy={busy} mb={mb} />{mb || app.domaine ? <OngletDomaineInterne app={app} appel={appel} agir={agir} busy={busy} /> : (
    <div className="max-w-xl"><Explication>Ton {app.spec?.type === "site" ? "site" : "SaaS"} sur ton adresse, par exemple monsite.fr : c'est compris dans l'abonnement Pro, avec le retrait du badge.</Explication>
      <a href="#/abonnement?formule=entrepreneur" className="mt-3 inline-block rounded-lg bg-accent px-3.5 py-2 text-[13px] font-bold hover:bg-accent-dark">Passer à Entrepreneur</a></div>
  )}</>;
}
function OngletDomaineInterne({ app, appel, agir, busy }) {
  const [dom, setDom] = useState("");
  const [dns, setDns] = useState(null);
  const [reg, setReg] = useState(null);
  useEffect(() => { if (app.domaine && app.domaine_statut !== "ok") appel("domaine-verifier").then((r) => { setDns(r.dns); setReg(r.registraire); }, () => {}); }, [app.domaine]); // eslint-disable-line react-hooks/exhaustive-deps
  return app.domaine ? (
    <div className="max-w-2xl">
      <EtapesDomaine etape={app.domaine_statut === "ok" ? 4 : 3} />
      <p className="text-[14px]"><b>{app.domaine}</b> <span className={cx("ml-1 rounded px-1.5 py-0.5 text-[11px] font-bold", app.domaine_statut === "ok" ? "bg-[#15803D]/30 text-[#86EFAC]" : "bg-[#D9F96B]/25 text-[#D9F96B]")}>{app.domaine_statut === "ok" ? "EN LIGNE" : "EN ATTENTE DU DNS"}</span></p>
      {app.domaine_statut !== "ok" && dns && <>
        <p className="mt-2 text-[12.5px] text-white/60">{reg?.nom ? <>Ton domaine est chez <b className="text-white">{reg.nom}</b>. Ouvre ses réglages DNS et ajoute ces lignes :</> : "Chez ton registraire (OVH, Gandi, IONOS…), ajoute ces lignes :"}</p>
        {reg?.lien && <a href={reg.lien} target="_blank" rel="noreferrer" className="mt-2 inline-block rounded-lg bg-accent px-3.5 py-2 text-[13px] font-bold hover:bg-accent-dark">Ouvrir les DNS chez {reg.nom} ↗</a>}
        <TableDns dns={dns} />
        <p className="mt-1 text-[12px] text-white/45">C'est tout. Bingoo! vérifie toutes les heures et t'envoie un e-mail dès que ton SaaS répond sur {app.domaine} (de quelques minutes à quelques heures).</p></>}
      <div className="mt-3 flex gap-2">
        {app.domaine_statut !== "ok" && <button disabled={!!busy} onClick={() => agir("verif", async () => { const r = await appel("domaine-verifier"); setDns(r.dns); if (r.statut !== "ok") throw new Error("Pas encore : le DNS ne pointe pas vers Bingoo!"); }, "Domaine en ligne")} className={btnSombre}>{busy === "verif" ? "Vérification…" : "Vérifier"}</button>}
        <button disabled={!!busy} onClick={async () => { if (await demander(`Retirer ${app.domaine} ?`)) agir("dom", () => appel("domaine", { domaine: "" }), "Domaine retiré"); }} className={btnSombre}>Retirer</button>
      </div>
    </div>
  ) : (
    <div className="space-y-2.5 max-w-xl">
      <EtapesDomaine etape={1} />
      <Explication>Ton SaaS sur ton adresse, par exemple monsaas.fr ou app.monsaas.fr. Achète le domaine chez un registraire, puis indique-le ici. Tes articles seront aussi sur monsaas.fr/blog.</Explication>
      <div className="flex gap-2"><input value={dom} onChange={(e) => setDom(e.target.value)} placeholder="monsaas.fr" className={champSombre} /><button disabled={!!busy || !/\./.test(dom)} onClick={() => agir("dom", async () => { const r = await appel("domaine", { domaine: dom.trim() }); setDns(r.dns); setReg(r.registraire); }, "Domaine ajouté : il reste à régler le DNS")} className={btnAccent}>{busy === "dom" ? "Ajout…" : "Utiliser ce domaine"}</button></div>
    </div>
  );
}

// Le nom de domaine pas à pas (clients Pro) : où en est le membre, et quoi faire maintenant
function EtapesDomaine({ etape }) {
  const E = [
    ["Achète ton nom", <>Chez OVH, Gandi ou IONOS, environ 10 € par an : <a href="https://www.ovhcloud.com/fr/domains/" target="_blank" rel="noreferrer" className="underline">OVH</a> · <a href="https://www.gandi.net/fr/domain" target="_blank" rel="noreferrer" className="underline">Gandi</a> · <a href="https://www.ionos.fr/domaine/noms-de-domaine" target="_blank" rel="noreferrer" className="underline">IONOS</a></>],
    ["Écris-le ici", "Par exemple monsite.fr. Bingoo! te donne alors les lignes à ajouter."],
    ["Ajoute les lignes chez ton registraire", "Un copier-coller dans ses réglages DNS. Bingoo! vérifie toutes les heures et t'écrit quand c'est prêt."],
    ["En ligne sur ton nom", "Ton site répond sur ton adresse, avec le cadenas https."],
  ];
  return (
    <ol className="mb-4 space-y-2">
      {E.map(([t, d], i) => {
        const n = i + 1, fait = n < etape || etape === 4, encours = n === etape && etape !== 4;
        return (
          <li key={t} className={cx("flex gap-3 rounded-xl border p-3", encours ? "border-[#D9F96B]/60 bg-[#D9F96B]/10" : "border-white/10 bg-white/[.03]")}>
            <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold", fait ? "bg-[#15803D] text-white" : encours ? "bg-[#D9F96B] text-[#0B1B33]" : "bg-white/10 text-white/60")}>{fait ? "✓" : n}</span>
            <div><p className={cx("text-[13.5px] font-semibold", !fait && !encours && "text-white/60")}>{t}</p>{(encours || (n === 1 && etape <= 2)) && <p className="mt-0.5 text-[12.5px] text-white/65">{d}</p>}</div>
          </li>
        );
      })}
    </ol>
  );
}

// Versions : chaque mise en ligne garde la précédente ; on revient en arrière en un clic
function OngletVersions({ app, appel, agir, busy }) {
  const [v, setV] = useState(null);
  useEffect(() => { appel("versions").then(setV, () => setV([])); }, [app.version]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-2.5 max-w-2xl">
      <Explication>Chaque fois que ton SaaS change en ligne (modification, réparation, reconstruction), la version d'avant est gardée. Si quelque chose ne te plaît plus, reviens en arrière : la version choisie repasse le contrôle de Bingoo!.</Explication>
      <p className="text-[13.5px]"><b>Version en ligne : {app.version}</b></p>
      {!v ? <Spinner /> : !v.length ? <p className="text-[13.5px] text-white/55">Pas encore d'ancienne version : elles apparaîtront à ta première modification.</p> : (
        <ul className="divide-y divide-white/10 rounded-xl border border-white/10">
          {v.map((x) => (
            <li key={x.version} className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 text-[13.5px]">
              <span className="font-semibold">Version {x.version}</span>
              <span className="text-white/55">{new Date(x.at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              <span className="flex-1 text-white/55 truncate">{x.ecrans.join(" · ")}</span>
              <button disabled={!!busy} onClick={async () => { if (await demander(`Remettre en ligne la version ${x.version} ?`)) agir(`v${x.version}`, () => appel("restaurer", { version: x.version }), `Version ${x.version} remise en ligne`); }} className={btnSombre}>{busy === `v${x.version}` ? "…" : "Revenir à celle-ci"}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Assistant IA intégré : quota inclus chaque mois, puis la clé Anthropic du créateur (collée par lui)
function OngletIA({ app, appel, agir, busy }) {
  const [e, setE] = useState(null);
  const [cle, setCle] = useState("");
  const charger = () => appel("ia-etat").then(setE, () => setE(null));
  useEffect(() => { charger(); }, [app.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!e) return <Spinner />;
  const pct = Math.min(100, Math.round((e.mois / Math.max(1, e.inclus)) * 100));
  return (
    <div className="space-y-3 max-w-xl">
      <Explication>Ton SaaS a un assistant intégré (rédiger, résumer, analyser). Ta formule inclut {e.inclus.toLocaleString("fr-FR")} réponses par mois, pour toutes tes applications. Au-delà, branche ta propre clé Anthropic : les réponses te sont alors facturées directement par Anthropic, sans limite de Bingoo!.</Explication>
      {!e.cle && (
        <div>
          <p className="text-[13.5px]">Ce mois-ci : <b>{e.mois.toLocaleString("fr-FR")}</b> / {e.inclus.toLocaleString("fr-FR")} réponses</p>
          <div className="mt-1.5 h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 90 ? "#F87171" : "#D9F96B" }} /></div>
        </div>
      )}
      {e.cle ? (
        <div className="flex flex-wrap items-center gap-2 text-[13.5px]"><span>Clé branchée : <b className="font-mono">{e.cle}</b> · {e.mois.toLocaleString("fr-FR")} réponses ce mois-ci</span><button disabled={!!busy} onClick={() => agir("ia", async () => { await appel("ia-cle", { cle: "" }); await charger(); }, "Clé retirée : retour au quota inclus")} className={btnSombre}>Retirer</button></div>
      ) : (
        <div className="flex gap-2"><input type="password" name="cle-outil" autoComplete="new-password" data-1p-ignore="true" data-lpignore="true" value={cle} onChange={(x) => setCle(x.target.value)} placeholder="sk-ant-…" className={champSombre} /><button disabled={!!busy || cle.length < 20} onClick={() => agir("ia", async () => { await appel("ia-cle", { cle }); setCle(""); await charger(); }, "Clé branchée")} className={btnAccent}>{busy === "ia" ? "Vérification…" : "Brancher"}</button></div>
      )}
      <p className="text-[12px] text-white/45">Crée une clé sur console.anthropic.com (rubrique API Keys). Elle est gardée côté serveur et n'est jamais affichée en entier.</p>
    </div>
  );
}

// 2 et 3. Le monde des SaaS et la bourse
function OngletMonde({ app, appel, agir, busy }) {
  const nav = useNavigate();
  const [vente, setVente] = useState(undefined);
  const [stats, setStats] = useState(null);
  const [prix, setPrix] = useState("");
  const [desc, setDesc] = useState("");
  const charger = () => {
    supabase.rpc("saas_bourse_liste").then(({ data }) => setVente((data ?? []).find((x) => x.slug === app.slug) ?? null));
    supabase.rpc("saas_apps_monde").then(({ data }) => setStats((data ?? []).find((x) => x.slug === app.slug) ?? null));
  };
  useEffect(() => { charger(); }, [app.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const e = stats ? estimer({ ...stats, resilies_90j: 0, age_jours: Math.round((Date.now() - new Date(stats.at).getTime()) / 864e5) }) : null;
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="rounded-xl bg-white/[.06] p-4 space-y-2">
        <p className="font-bold">Le monde des SaaS</p>
        <p className="text-[13px] text-white/65">{app.spec.nom} devient un bâtiment sur l'île des créateurs : un étage de plus tous les 1 000 € de revenu mensuel vérifié, un phare à 10 000 €. Il entre aussi dans le classement des créateurs (nom de ton espace, revenu, abonnés).</p>
        {app.public && <div className="rounded-lg bg-white/5 p-2.5"><p className="text-[12.5px] text-white/60">Ton badge à poser sur ton site (il se met à jour tout seul) :</p><img src={`${API}/${app.slug}/badge.svg`} alt="Revenu vérifié par Bingoo!" className="mt-1.5 h-9" /><button onClick={() => navigator.clipboard?.writeText(`<a href="https://bingoo.fr/#/explorer/createurs"><img src="${API}/${app.slug}/badge.svg" alt="Revenu vérifié par Bingoo!" height="36"></a>`)} className="mt-1.5 text-[12.5px] underline text-white/70">Copier le code du badge</button></div>}
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={!!app.public} disabled={!!busy} onChange={(ev) => agir("pub", () => appel("public", { public: ev.target.checked }), ev.target.checked ? `${app.spec.nom} apparaît dans le monde` : "Retiré du monde et du classement")} />Afficher {app.spec.nom} dans le monde et le classement</label>
      </div>
      <div className="rounded-xl bg-white/[.06] p-4 space-y-2">
        <p className="font-bold">La bourse des SaaS</p>
        {vente === undefined ? <Spinner /> : vente ? (
          <>
            <p className="text-[13.5px]">En vente à <b>{eurs(vente.prix)}</b> · {vente.interets} acheteur{vente.interets > 1 ? "s" : ""} en discussion{vente.meilleure_offre ? ` · meilleure offre ${eurs(vente.meilleure_offre)}` : ""}</p>
            <div className="flex flex-wrap gap-2"><button onClick={() => nav("/explorer/bourse")} className={btnAccent}>Voir les conversations</button><button disabled={!!busy} onClick={() => agir("bourse", async () => { await appel("bourse", { retirer: true }); charger(); }, "Retiré de la bourse")} className={btnSombre}>Retirer de la vente</button></div>
          </>
        ) : (
          <>
            <p className="text-[13px] text-white/65">Mets {app.spec.nom} en vente : les acheteurs voient son revenu, ses abonnés et ses désabonnements relus dans Stripe, sa courbe et son ancienneté. Vous négociez dans Bingoo!, sans échanger vos e-mails.</p>
            {e ? <p className="text-[13px]">Estimation Bingoo! : <b>{eurs(e.bas)} – {eurs(e.haut)}</b> <span className="text-white/50">({e.multiple.toFixed(1).replace(".", ",")} × le revenu annuel)</span> <button onClick={() => setPrix(String(Math.round((e.bas + e.haut) / 2)))} className="ml-1 underline text-white/70">utiliser</button></p> : <p className="text-[12.5px] text-white/45">Pas encore de revenu : l'estimation apparaîtra avec tes premiers abonnés.</p>}
            <input type="number" min={100} value={prix} onChange={(ev) => setPrix(ev.target.value)} placeholder="Prix demandé (€)" className={champSombre} />
            <textarea value={desc} onChange={(ev) => setDesc(ev.target.value)} rows={3} placeholder="Pourquoi tu vends, ce que l'acheteur récupère (code, domaine, clients), le temps que ça demande par semaine…" className={champSombre} />
            <button disabled={!!busy || !(Number(prix) >= 100)} onClick={() => agir("bourse", async () => { await appel("bourse", { prix: Number(prix), description: desc }); charger(); }, `${app.spec.nom} est en vente`)} className={btnAccent}>Mettre en vente</button>
          </>
        )}
      </div>
    </div>
  );
}

// 10. L'app sur téléphone : QR code pour l'ouvrir, icône, raccourcis, installation sur Android, iPhone et ordinateur
function OngletMobile({ app }) {
  const ecrans = (app.spec.ecrans ?? []).filter((e) => e.code).slice(0, 4);
  const { ws } = useWs();
  return (
    <div className="space-y-5">
      <AppTelephone app={app} wsId={ws?.id} sombre />
      <div className="space-y-4">
        <Explication>{app.spec.nom} s'installe comme une vraie application, sur téléphone et sur ordinateur : son icône sur l'écran d'accueil, en plein écran, sans passer par l'App Store ni le Play Store. Tes clients n'ont rien à télécharger.</Explication>
        <div className="flex items-center gap-4">
          {app.icones?.u192 ? <img src={app.icones.u192} alt="" className="h-16 w-16 rounded-2xl shadow-lg" /> : <span className="grid h-16 w-16 place-items-center rounded-2xl text-white text-[28px] font-black" style={{ background: app.spec.couleur }}>{String(app.spec.nom)[0]}</span>}
          <div className="text-[13px] text-white/65"><p className="font-bold text-white">L'icône de {app.spec.nom}</p><p>À ta couleur, refaite toute seule si tu changes le nom ou la couleur.</p></div>
        </div>
        <div className="grid md:grid-cols-3 gap-2 text-[13px]">
          {[["Android", "Un bouton « Installer l'application » apparaît en bas de l'écran ; sinon, menu ⋮ → « Installer l'application »."], ["iPhone et iPad", "Dans Safari : Partager ⬆︎ → « Sur l'écran d'accueil ». Ton SaaS l'explique lui-même à tes clients."], ["Ordinateur", "Chrome et Edge : l'icône d'installation dans la barre d'adresse."]].map(([t, d]) => <div key={t} className="rounded-xl bg-white/[.06] p-3"><p className="font-bold">{t}</p><p className="mt-0.5 text-white/60">{d}</p></div>)}
        </div>
        {ecrans.length > 0 && <div className="text-[13px] text-white/65"><p className="font-bold text-white">Raccourcis</p><p>Un appui long sur l'icône ouvre directement : {ecrans.map((e) => e.titre).join(", ")}.</p></div>}
        <p className="text-[12px] text-white/45">Les bibliothèques de l'app sont gardées sur l'appareil : elle s'ouvre plus vite à chaque fois. Les données, elles, restent en ligne (il faut du réseau pour les voir à jour).</p>
      </div>
    </div>
  );
}

// Le code
function OngletCode({ app, appel, onChange }) {
  const toast = useToast();
  const pay = app.paiement ?? {};
  const dom = app.domaine_statut === "ok" ? app.domaine : null;
  const args = { spec: app.spec, slug: app.slug, api: API, lien: lienApp(app.slug, dom), paiement: { actif: !!pay.actif, essai_jours: pay.essai_jours ?? 14 } };
  const [gh, setGh] = useState(app.github ?? null), [depot, setDepot] = useState(""), [jeton, setJeton] = useState(""), [busy, setBusy] = useState("");
  const faire = async (k, f) => { setBusy(k); try { await f(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  const envoyer = () => faire("e", async () => { const { fichiersCode } = await import("../lib/appExport"); const r = await appel("github-envoyer", { fichiers: fichiersCode(args) }); setGh(r.github); toast(r.inchange ? "Rien de nouveau : ton dépôt est déjà à jour" : "Code envoyé sur GitHub"); onChange?.(); });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Explication>Tout ton projet dans un dossier : l'application prête à héberger, le code de chaque écran, tes données et leur schéma PostgreSQL, et un mode d'emploi. Il est à toi.</Explication>
        <button onClick={async () => { const { telechargerCode } = await import("../lib/appExport"); telechargerCode(args); }} className="rounded-xl bg-white px-4 py-2 text-[13.5px] font-semibold !text-[#1A1A1A] hover:bg-white/90">Télécharger le code</button>
      </div>
      <div className="border-t border-white/10 pt-5">
        <p className="text-[15px] font-bold">Ton code sur GitHub</p>
        <p className="mt-1 text-[13.5px] text-white/65">Bingoo! envoie le code de ton projet sur ton dépôt GitHub, un commit à chaque envoi : tu gardes l'historique et tu peux y faire travailler un développeur. L'envoi va de Bingoo! vers GitHub ; ce qui est modifié sur GitHub ne revient pas dans Bingoo!.</p>
        {gh?.depot ? (
          <div className="mt-3 rounded-xl border border-white/10 bg-white/[.04] p-3.5">
            <p className="text-[14px] font-semibold">github.com/{gh.depot} <span className="font-normal text-white/50">· branche {gh.branche}</span></p>
            {gh.dernier ? <p className="mt-0.5 text-[12.5px] text-white/55">Dernier envoi le {new Date(gh.dernier.at).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · <a href={gh.dernier.url} target="_blank" rel="noreferrer" className="underline">voir le commit</a></p> : <p className="mt-0.5 text-[12.5px] text-white/55">Rien d'envoyé pour l'instant.</p>}
            <div className="mt-2.5 flex gap-2 text-[13px] font-semibold">
              <button disabled={!!busy} onClick={envoyer} className="rounded-lg bg-[#1765E8] px-3.5 py-1.5 !text-white hover:brightness-110 disabled:opacity-50">{busy === "e" ? "Envoi…" : "Envoyer la version actuelle"}</button>
              <button disabled={!!busy} onClick={() => faire("d", async () => { await appel("github-debrancher"); setGh(null); })} className="rounded-lg px-3 py-1.5 text-white/60 hover:text-white">Débrancher</button>
            </div>
          </div>
        ) : (
          <div className="mt-3 max-w-xl rounded-xl border border-white/10 bg-white/[.04] p-3.5">
            <label className="text-[13px] font-semibold" htmlFor="gh-depot">Ton dépôt</label>
            <input id="gh-depot" name="gh-depot" autoComplete="off" value={depot} onChange={(e) => setDepot(e.target.value)} placeholder="ton-compte/mon-projet" className={cx(champSombre, "mt-1.5")} />
            <label className="mt-3 block text-[13px] font-semibold" htmlFor="gh-jeton">Jeton d'accès à ce dépôt</label>
            <input id="gh-jeton" name="gh-jeton" type="text" autoComplete="off" spellCheck={false} data-1p-ignore data-lpignore="true" style={{ WebkitTextSecurity: "disc" }} value={jeton} onChange={(e) => setJeton(e.target.value)} placeholder="github_pat_…" className={cx(champSombre, "mt-1.5")} />
            <p className="mt-1.5 text-[12px] text-white/45">Jamais ton mot de passe. Sur GitHub : Settings › Developer settings › Fine-grained tokens › Generate new token, limité à ce seul dépôt, avec le droit « Contents : Read and write ». Bingoo! le range côté serveur et ne l'affiche plus.</p>
            <button disabled={!!busy || !depot.trim() || !jeton.trim()} onClick={() => faire("b", async () => { const r = await appel("github-brancher", { depot: depot.trim(), jeton: jeton.trim() }); setGh(r.github); setJeton(""); toast("Dépôt branché : tu peux envoyer ton code"); })} className="mt-3 rounded-xl bg-[#1765E8] px-4 py-2 text-[13.5px] font-semibold !text-white hover:brightness-110 disabled:opacity-50">{busy === "b" ? "Vérification…" : "Brancher mon dépôt"}</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Mes SaaS construits et classement des créateurs
const croissance = (a) => Number(a.mrr_30j) > 0 ? Math.round((Number(a.mrr) / Number(a.mrr_30j) - 1) * 100) : Number(a.mrr) > 0 ? null : 0;
const CLASSEMENTS = [["mrr", "Revenu", (a) => Number(a.mrr)], ["croissance", "Croissance du mois", (a) => Number(a.mrr) - Number(a.mrr_30j)], ["nouveaux", "Nouveaux comptes", (a) => Number(a.nouveaux_30j)]];
function Createurs() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [mes, setMes] = useState(null);
  const [cl, setCl] = useState(null);
  const [histo, setHisto] = useState({});
  const [tri, setTri] = useState("mrr");
  useEffect(() => {
    supabase.from("saas_apps").select("id, slug, spec, statut, public, domaine, domaine_statut, at, projet_id, saas_projets(data)").eq("workspace_id", ws.id).order("at", { ascending: false }).then(({ data }) => setMes(data ?? []));
    supabase.rpc("saas_apps_monde").then(({ data }) => setCl(data ?? []));
    supabase.from("saas_app_mrr_jour").select("app_id, jour, mrr").gte("jour", new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10)).order("jour").then(({ data }) => {
      const h = {}; for (const r of data ?? []) (h[r.app_id] ??= []).push({ n: Number(r.mrr) }); setHisto(h);
    });
  }, [ws.id]);
  const chiffres = (slug) => (cl ?? []).find((x) => x.slug === slug);
  const f = CLASSEMENTS.find((x) => x[0] === tri)[2];
  const publics = (cl ?? []).filter((a) => a.public).sort((x, y) => f(y) - f(x));
  const mesPrives = (cl ?? []).filter((a) => a.a_moi && !a.public).map((a) => ({ ...a, place: publics.filter((p) => f(p) > f(a)).length + 1 }));
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[30px] font-black tracking-tight" style={HF}>Mes SaaS</h1>
      <p className="text-ink-soft">Les SaaS que Bingoo! a construits pour toi. Les revenus sont relus chaque nuit dans Stripe : jamais un chiffre déclaré.</p>
      {mes === null ? <div className="py-10 grid place-items-center"><Spinner /></div> : !mes.length ? (
        <div className="mt-2 rounded-2xl bg-white border border-line p-6"><p className="font-bold text-[17px]">Ton premier SaaS commence ici.</p><p className="mt-1 text-ink-soft">Réponds à quelques questions : Bingoo! te montre les SaaS en tendance qui gagnent déjà de l'argent, puis construit ta version et la met en ligne.</p><button onClick={() => nav("/explorer/trouver")} className="mt-4 rounded-xl bg-accent px-5 py-2.5 text-[14px] font-bold text-white hover:bg-accent-dark">Trouver mon SaaS</button></div>
      ) : (
        <div className="mt-2 grid md:grid-cols-2 lg:grid-cols-3 gap-3">{mes.map((a) => {
          const insp = a.saas_projets?.data?.inspire;
          const c = chiffres(a.slug);
          const mrr = Number(c?.mrr ?? 0), etage = Math.floor(mrr / 1000), vers = (etage + 1) * 1000;
          const g = c ? croissance(c) : 0;
          return (
            <div key={a.id} className="rounded-2xl bg-white border border-line p-4 flex flex-col">
              <div className="flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center rounded-xl text-white font-black" style={{ background: a.spec?.couleur ?? "#4F46E5" }}>{String(a.spec?.nom ?? "S")[0]}</span><div className="min-w-0 flex-1"><p className="font-bold truncate">{a.spec?.nom ?? "En construction"}</p><p className="text-[12.5px] text-ink-faint truncate">{insp ? `Concurrent de ${insp.nom}` : ""}</p></div><span className={cx("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", a.public ? "bg-[#DCFCE7] text-[#15803D]" : "bg-paper text-ink-faint")}>{a.public ? "DANS LE MONDE" : "PRIVÉ"}</span></div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">{[[eurs(mrr), "par mois"], [c?.abonnes ?? 0, "abonnés"], [g == null ? "nouveau" : `${g > 0 ? "+" : ""}${g} %`, "sur 30 jours"]].map(([v, l]) => <div key={l} className="rounded-xl bg-paper py-2"><p className="text-[16px] font-black tnum">{v}</p><p className="text-[11px] text-ink-faint">{l}</p></div>)}</div>
              {(histo[a.id]?.length ?? 0) > 1 && <div className="mt-2"><Sparkline pts={histo[a.id]} h={36} /></div>}
              <div className="mt-2"><div className="flex justify-between text-[11.5px] text-ink-faint"><span>{etage ? `${etage} étage${etage > 1 ? "s" : ""}` : "Rez-de-chaussée"}{mrr >= 10000 ? " · phare allumé" : ""}</span><span>prochain étage à {eurs(vers)}</span></div><div className="mt-1 h-1.5 rounded-full bg-paper overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, ((mrr % 1000) / 1000) * 100)}%` }} /></div></div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => nav(`/explorer/lancer?d=${insp?.domaine ?? ""}`)} className="rounded-xl bg-ink text-white px-3.5 py-2 text-[13.5px] font-bold">Gérer</button>
                {a.spec?.ecrans?.length > 0 && <a href={lienApp(a.slug, a.domaine_statut === "ok" ? a.domaine : null)} target="_blank" rel="noreferrer" className="rounded-xl border border-line px-3.5 py-2 text-[13.5px] font-semibold hover:border-ink-faint">Ouvrir ↗</a>}
              </div>
            </div>
          );
        })}</div>
      )}
      {publics.length > 0 && <>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-bold text-[19px]">Classement des créateurs</h2><p className="text-[13px] text-ink-faint">Seuls les créateurs qui l'ont accepté y figurent (onglet « Monde et bourse » de leur SaaS).</p></div>
        <div className="flex gap-1.5">{CLASSEMENTS.map(([k, l]) => <Chip key={k} on={tri === k} onClick={() => setTri(k)}>{l}</Chip>)}</div>
      </div>
      <div className="mt-2 rounded-2xl bg-white border border-line overflow-hidden">
        {cl === null ? <div className="py-10 grid place-items-center"><Spinner /></div> : !publics.length ? <p className="p-5 text-ink-soft">Personne dans le classement pour l'instant. Sois le premier : dans ton SaaS, onglet « Monde et bourse ».</p> : (
          <table className="w-full text-[14px]"><thead><tr className="text-left text-[12px] text-ink-faint border-b border-line"><th className="px-4 py-2 font-medium w-10">#</th><th className="font-medium">SaaS</th><th className="font-medium hidden sm:table-cell">Créateur</th><th className="font-medium text-right">Revenu / mois</th><th className="font-medium text-right hidden md:table-cell">30 jours</th><th className="font-medium text-right hidden sm:table-cell">Abonnés</th><th className="font-medium text-right px-4">Nouveaux</th></tr></thead>
            <tbody>{publics.slice(0, 100).map((a, i) => { const g = croissance(a); return <tr key={a.slug} className={cx("border-t border-line first:border-0", a.a_moi && "bg-accent-soft/50")}><td className="px-4 py-2.5 font-black tnum">{i + 1}</td><td><a href={lienApp(a.slug, a.domaine)} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-semibold hover:underline"><span className="h-5 w-5 rounded-md" style={{ background: a.couleur ?? "#4F46E5" }} />{a.nom}{a.a_moi && <span className="rounded-full bg-accent text-white px-1.5 text-[10.5px] font-bold">TOI</span>}</a></td><td className="text-ink-soft hidden sm:table-cell">{a.createur}</td><td className="text-right font-bold tnum">{eurs(a.mrr)}</td><td className={cx("text-right tnum hidden md:table-cell", g > 0 ? "text-[#15803D]" : g < 0 ? "text-[#B91C1C]" : "text-ink-faint")}>{g == null ? "nouveau" : `${g > 0 ? "+" : ""}${g} %`}</td><td className="text-right tnum hidden sm:table-cell">{a.abonnes}</td><td className="text-right tnum px-4">{a.nouveaux_30j}</td></tr>; })}</tbody></table>
        )}
      </div>
      </>}
      {mesPrives.length > 0 && <p className="mt-2 text-[13px] text-ink-soft">{mesPrives.map((a) => `${a.nom} serait ${a.place}${a.place === 1 ? "er" : "e"} s'il était affiché`).join(" · ")}. Pour entrer dans le classement : onglet « Monde et bourse » de ton SaaS.</p>}
    </div>
  );
}

// ---------------------------------------------------------------- Bourse des SaaS
/** Estimation indicative : multiple du revenu annuel selon la croissance, l'ancienneté et les désabonnements. */
function estimer(x) {
  const mrr = Number(x.mrr ?? 0), arr = mrr * 12;
  if (!arr) return null;
  const g = Number(x.mrr_30j) > 0 ? mrr / Number(x.mrr_30j) - 1 : 0;
  const churn = Number(x.abonnes) + Number(x.resilies_90j ?? 0) > 0 ? Number(x.resilies_90j ?? 0) / (Number(x.abonnes) + Number(x.resilies_90j ?? 0)) / 3 : 0;
  let m = 2.5 + (g > 0.1 ? 0.5 : 0) + (g > 0.3 ? 0.5 : 0) + (Number(x.age_jours) > 365 ? 0.5 : 0) - (churn > 0.08 ? 0.7 : 0) - (mrr < 500 ? 0.5 : 0);
  m = Math.max(1, Math.min(5, m));
  const r = (n) => Math.round(n / 100) * 100;
  return { bas: r(arr * (m - 0.5)), haut: r(arr * (m + 0.5)), multiple: m };
}
const TRIS_BOURSE = [["mrr", "Revenu", (x) => -Number(x.mrr)], ["prix", "Prix", (x) => Number(x.prix)], ["multiple", "Multiple", (x) => Number(x.mrr) ? Number(x.prix) / (Number(x.mrr) * 12) : 99], ["croissance", "Croissance", (x) => -(Number(x.mrr) - Number(x.mrr_30j))]];

function Bourse() {
  const { ws } = useWs();
  const [l, setL] = useState(null);
  const [fils, setFils] = useState([]);
  const [tri, setTri] = useState("mrr");
  const [cat, setCat] = useState("");
  const [ouvert, setOuvert] = useState(null);
  const charger = () => { supabase.rpc("saas_bourse_liste").then(({ data }) => setL(data ?? [])); supabase.rpc("saas_bourse_fils").then(({ data }) => setFils(data ?? [])); };
  useEffect(() => { charger(); }, [ws.id]);
  const f = TRIS_BOURSE.find((x) => x[0] === tri)[2];
  const cats = [...new Set((l ?? []).map((x) => x.categorie).filter(Boolean))].sort();
  const liste = (l ?? []).filter((x) => !cat || x.categorie === cat).sort((a, b) => f(a) - f(b));
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[30px] font-black tracking-tight" style={HF}>La bourse des SaaS</h1>
      <p className="text-ink-soft max-w-3xl">Des SaaS construits sur Bingoo!, à reprendre. Revenu, abonnés et désabonnements sont relus chaque nuit dans Stripe : jamais un chiffre déclaré. Vous discutez et négociez ici, sans échanger vos e-mails ; une fois payé, Bingoo! transfère l'application sur l'espace de l'acheteur (commission de 5 %, payée par le vendeur).</p>
      {fils.length > 0 && (
        <div className="mt-5 rounded-2xl bg-white border border-line">
          <p className="px-4 pt-3 font-bold">Mes conversations</p>
          <ul className="mt-1">{fils.map((x) => (
            <li key={x.bourse_id + x.acheteur_ws}><button onClick={() => setOuvert({ bourse_id: x.bourse_id, acheteur: x.acheteur_ws, nom: x.nom, prix: x.prix, vendeur: x.je_vends, autre: x.je_vends ? x.acheteur : x.vendeur })} className="w-full flex items-center gap-3 px-4 py-2.5 border-t border-line text-left hover:bg-paper">
              <span className="min-w-0 flex-1"><span className="font-semibold">{x.nom}</span> <span className="text-[12.5px] text-ink-faint">· {x.je_vends ? `acheteur : ${x.acheteur}` : `vendeur : ${x.vendeur}`}</span><span className="block text-[13px] text-ink-soft truncate">{String(x.dernier ?? "").replace(/^Offre : (\d+) €$/, (_, n) => `Offre : ${eurs(Number(n))}`)}</span></span>
              {x.vente === "attente_paiement" && <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-bold text-[#15803D]">OFFRE ACCEPTÉE</span>}
              {x.statut_offre === "proposee" && x.je_vends && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent-dark">OFFRE {eurs(x.offre)}</span>}
              {x.non_lus > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{x.non_lus}</span>}
            </button></li>
          ))}</ul>
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5"><Chip on={!cat} onClick={() => setCat("")}>Toutes les catégories</Chip>{cats.map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(cat === c ? "" : c)}>{c}</Chip>)}</div>
        <div className="flex gap-1.5">{TRIS_BOURSE.map(([k, t]) => <Chip key={k} on={tri === k} onClick={() => setTri(k)}>{t}</Chip>)}</div>
      </div>
      {l === null ? <div className="py-16 grid place-items-center"><Spinner /></div> : !liste.length ? (
        <div className="mt-5 rounded-2xl bg-white border border-line p-6"><p>Aucun SaaS en vente pour l'instant. Pour vendre le tien : ouvre-le dans « Mes SaaS », onglet « Monde et bourse ».</p></div>
      ) : (
        <div className="mt-4 grid md:grid-cols-2 gap-4">{liste.map((b) => {
          const e = estimer(b);
          const g = Number(b.mrr_30j) > 0 ? Math.round((Number(b.mrr) / Number(b.mrr_30j) - 1) * 100) : null;
          return (
            <div key={b.id} className="rounded-2xl bg-white border border-line p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white font-black text-[18px]" style={{ background: b.couleur ?? "#4F46E5" }}>{String(b.nom ?? "S")[0]}</span><div className="min-w-0"><p className="font-bold text-[17px] truncate">{b.nom}</p><p className="text-[12.5px] text-ink-faint">{b.categorie ? `${b.categorie} · ` : ""}{b.inspire ? `concurrent de ${b.inspire} · ` : ""}{b.age_jours} jours</p></div></div>
                <p className="shrink-0 text-right"><span className="text-[24px] font-black tnum" style={HF}>{eurs(b.prix)}</span><br /><span className="text-[11.5px] text-ink-faint">{Number(b.mrr) ? `${(b.prix / (b.mrr * 12)).toFixed(1).replace(".", ",")} × le revenu annuel` : "prix demandé"}</span></p>
              </div>
              <p className="mt-2 text-[14px] text-ink-soft">{b.pitch}</p>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">{[[eurs(b.mrr), "par mois ✓"], [g == null ? "—" : `${g > 0 ? "+" : ""}${g} %`, "sur 30 jours"], [b.abonnes, "abonnés"], [b.resilies_90j, "résiliés 90 j"]].map(([v, t]) => <div key={t} className="rounded-xl bg-paper py-2"><p className="text-[15px] font-black tnum">{v}</p><p className="text-[10.5px] text-ink-faint">{t}</p></div>)}</div>
              {(b.courbe?.length ?? 0) > 1 && <div className="mt-2"><Sparkline pts={b.courbe.map((p) => ({ n: Number(p.n) }))} h={34} /></div>}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-soft">
                {e && <span>Estimation Bingoo! : <b className="text-ink">{eurs(e.bas)} – {eurs(e.haut)}</b></span>}
                {b.meilleure_offre && <span>Meilleure offre : <b className="text-ink">{eurs(b.meilleure_offre)}</b></span>}
                <span>{b.interets} acheteur{b.interets > 1 ? "s" : ""} en discussion</span>
              </div>
              {b.description && <p className="mt-3 text-[13.5px] whitespace-pre-line">{b.description}</p>}
              <div className="mt-auto pt-4 flex flex-wrap gap-2">
                <a href={lienApp(b.slug, null)} target="_blank" rel="noreferrer" className="rounded-xl border border-line px-4 py-2.5 text-[14px] font-semibold hover:border-ink-faint">Essayer ↗</a>
                {b.a_moi ? <p className="self-center text-[13px] text-ink-faint">C'est ton annonce : réponds aux acheteurs dans « Mes conversations ».</p>
                  : <button onClick={() => setOuvert({ bourse_id: b.id, acheteur: ws.id, nom: b.nom, prix: b.prix, vendeur: false, autre: b.vendeur, nouveau: !b.deja })} className="rounded-xl bg-accent text-white px-4 py-2.5 text-[14px] font-bold hover:bg-accent-dark">{b.deja ? "Reprendre la discussion" : "Discuter ou faire une offre"}</button>}
              </div>
            </div>
          );
        })}</div>
      )}
      <p className="mt-4 text-[12px] text-ink-faint">L'estimation est indicative (multiple du revenu annuel selon la croissance, l'ancienneté et les désabonnements). Je ne suis pas un conseiller financier : vérifie les chiffres et fais-toi accompagner pour une vente importante.</p>
      {ouvert && <FilBourse fil={ouvert} onClose={() => { setOuvert(null); charger(); }} />}
    </div>
  );
}

// Conversation acheteur / vendeur : messages, offre, acceptation, transfert
function FilBourse({ fil, onClose }) {
  const { ws } = useWs();
  const toast = useToast();
  const [msgs, setMsgs] = useState(null);
  const [vente, setVente] = useState(null);
  const [texte, setTexte] = useState(fil.nouveau ? "Bonjour, ton SaaS m'intéresse. " : "");
  const [offre, setOffre] = useState("");
  const [busy, setBusy] = useState(false);
  const bas = useMemo(() => ({ el: null }), []);
  const charger = async () => {
    const { data } = await supabase.from("saas_bourse_messages").select("*").eq("bourse_id", fil.bourse_id).eq("acheteur_ws", fil.acheteur).order("at");
    setMsgs(data ?? []);
    const { data: v } = await supabase.from("saas_bourse_ventes").select("statut, prix, commission").eq("bourse_id", fil.bourse_id).eq("acheteur_ws", fil.acheteur).order("at", { ascending: false }).limit(1);
    setVente(v?.[0] ?? null);
    if ((data ?? []).length) fn("r/saas-bourse-lu", { workspace_id: ws.id, bourse_id: fil.bourse_id, acheteur: fil.acheteur }).catch(() => {});
    setTimeout(() => bas.el?.scrollIntoView({ block: "end" }), 50);
  };
  useEffect(() => { charger(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (f, ok) => { setBusy(true); try { await f(); if (ok) toast(ok); await charger(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  const envoyer = (e) => { e.preventDefault(); act(async () => { await fn("r/saas-bourse-message", { workspace_id: ws.id, bourse_id: fil.bourse_id, acheteur: fil.acheteur, texte, offre: offre || null }); setTexte(""); setOffre(""); }); };
  const derniere = [...(msgs ?? [])].reverse().find((m) => m.statut_offre === "proposee");
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 grid place-items-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl flex flex-col max-h-[88vh]">
        <div className="flex items-start justify-between gap-3 p-5 border-b border-line">
          <div><p className="font-bold text-[18px]">{fil.nom} <span className="font-normal text-ink-faint text-[14px]">· en vente à {eurs(fil.prix)}</span></p><p className="text-[13px] text-ink-faint">{fil.vendeur ? `Acheteur : ${fil.autre}` : `Vendeur : ${fil.autre}`}</p></div>
          <button onClick={onClose} className="text-ink-faint hover:text-ink text-[22px] leading-none">×</button>
        </div>
        <div className="flex-1 overflow-auto p-5 space-y-2.5">
          {msgs === null ? <Spinner /> : !msgs.length ? <p className="text-[14px] text-ink-soft">Présente-toi, pose tes questions (clients, temps passé, raisons de la vente) ou fais directement une offre.</p> : msgs.map((m) => {
            const moi = m.de_ws === ws.id;
            return (
              <div key={m.id} className={cx("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px]", moi ? "ml-auto bg-ink text-white" : "bg-paper")}>
                {m.offre != null && <p className="font-bold">Offre : {eurs(m.offre)} {m.statut_offre === "acceptee" ? "· acceptée ✓" : m.statut_offre === "refusee" ? "· refusée" : m.statut_offre === "remplacee" ? "· remplacée" : "· en attente"}</p>}
                {m.texte && <p className="whitespace-pre-line">{m.texte}</p>}
                <p className={cx("mt-1 text-[11px]", moi ? "text-white/50" : "text-ink-faint")}>{new Date(m.at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
              </div>
            );
          })}
          <div ref={(el) => { bas.el = el; }} />
        </div>
        {fil.vendeur && derniere && !vente?.statut?.startsWith("a") && (
          <div className="mx-5 mb-2 rounded-2xl bg-accent-soft/60 p-3 flex flex-wrap items-center gap-2"><p className="flex-1 text-[14px]">Offre de <b>{eurs(derniere.offre)}</b> à décider</p><button disabled={busy} onClick={() => act(() => fn("r/saas-bourse-offre", { workspace_id: ws.id, message_id: derniere.id, accepter: false }), "Offre refusée")} className="rounded-xl border border-line bg-white px-3 py-2 text-[13.5px] font-semibold">Refuser</button><button disabled={busy} onClick={() => act(() => fn("r/saas-bourse-offre", { workspace_id: ws.id, message_id: derniere.id, accepter: true }), "Offre acceptée")} className="rounded-xl bg-accent text-white px-3 py-2 text-[13.5px] font-bold">Accepter</button></div>
        )}
        {vente?.statut === "attente_paiement" && (
          <div className="mx-5 mb-2 rounded-2xl bg-[#DCFCE7] p-3 text-[13.5px]">
            <p><b>Vente conclue à {eurs(vente.prix)}.</b> {fil.vendeur ? `Une fois le paiement reçu, transfère l'application. Commission Bingoo! : ${eurs(vente.commission)}.` : "Organise le paiement avec le vendeur ; il te transfère l'application dès réception."}</p>
            {fil.vendeur && <button disabled={busy} onClick={async () => { if (await demander(`Paiement reçu ? ${fil.nom} va passer sur l'espace de l'acheteur et ton Stripe sera débranché.`)) act(() => fn("r/saas-bourse-vendu", { workspace_id: ws.id, bourse_id: fil.bourse_id, acheteur: fil.acheteur }), "Transféré !"); }} className="mt-2 rounded-xl bg-[#15803D] text-white px-3 py-2 font-bold">Paiement reçu : transférer {fil.nom}</button>}
          </div>
        )}
        {vente?.statut === "a_facturer" ? <p className="p-5 pt-2 text-[14px] font-semibold text-[#15803D]">✓ {fil.nom} a été transféré.</p> : (
          <form onSubmit={envoyer} className="p-5 pt-2 border-t border-line flex flex-col gap-2">
            <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={2} placeholder="Ton message" className="rounded-xl border border-line px-3 py-2 text-[14px] outline-none focus:border-ink" />
            <div className="flex gap-2">
              {!fil.vendeur && <input type="number" min={100} value={offre} onChange={(e) => setOffre(e.target.value)} placeholder="Offre en € (facultatif)" className="flex-1 rounded-xl border border-line px-3 py-2 text-[14px] outline-none focus:border-ink" />}
              <button disabled={busy || (!texte.trim() && !offre)} className="ml-auto rounded-xl bg-ink text-white px-5 py-2 font-bold disabled:opacity-50">{offre ? "Envoyer l'offre" : "Envoyer"}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Démarrer : 3 questions, puis les SaaS à copier faits pour toi
const SECTEURS = ["Marketing et SEO", "Réseaux sociaux et contenu", "IA et automatisation", "Données et analytics", "Développeurs et no-code", "CRM et ventes", "Prospection et emailing", "E-commerce", "Support client", "Gestion de projet", "Facturation et comptabilité", "Éducation et formation", "Immobilier", "Santé", "Commerce et restauration", "BTP et artisans"];
// Trouve ton SaaS : 5 questions, puis les SaaS au revenu vérifié qui collent à ta façon de vendre (données TrustMRR : canaux, cible, taille, équipe)
// Les pays proposés en premier (les plus fréquents chez nos visiteurs) ; les autres se choisissent dans la liste
const PAYS_RAPIDES = ["FR", "BE", "CH", "CA", "MA", "US", "GB", "ES"];
const TOUTES_QUESTIONS = [
  { k: "continent", q: "Sur quel continent es-tu ?", aide: "Bingoo! part de ce qui marche déjà sur ton continent, et de ce qui marche ailleurs sans équivalent chez toi.", opts: [
    ["europe", "Europe", "France, Belgique, Suisse, Luxembourg…"], ["amerique_nord", "Amérique du Nord", "Canada, États-Unis"], ["afrique", "Afrique", "Maroc, Algérie, Tunisie, Sénégal, Côte d'Ivoire…"], ["moyen_orient", "Moyen-Orient", "Émirats, Liban, Arabie saoudite…"], ["amerique_latine", "Amérique latine", "Mexique, Brésil, Colombie…"], ["asie", "Asie", "Inde, Japon, Singapour…"], ["oceanie", "Océanie", "Australie, Nouvelle-Zélande"],
  ] },
  { k: "situation", q: "Tu fais quoi aujourd'hui ?", aide: "Bingoo! adapte ton plan au temps et à l'énergie que tu as vraiment.", opts: [
    ["etudiant", "Étudiant", "En cours, en alternance ou en stage"], ["salarie", "Salarié", "Un travail à côté du projet"], ["independant", "Indépendant ou freelance", "Tu as déjà des clients pour ton activité"], ["entreprise", "J'ai déjà une entreprise", "Tu veux ajouter un logiciel à ce que tu fais"], ["recherche", "En recherche d'emploi", "Tu as du temps à y consacrer"],
  ] },
  { k: "experience", q: "Tu as déjà lancé quelque chose en ligne ?", aide: "Aucune mauvaise réponse : ça change seulement le rythme de ton plan.", opts: [
    ["jamais", "Jamais", "Ce serait mon premier projet"], ["abandonne", "Oui, mais j'ai arrêté", "Le projet n'est pas allé au bout"], ["vendu", "Oui, et j'ai déjà vendu", "Quelques ventes, même petites"], ["tourne", "Oui, et ça tourne", "J'ai déjà une activité en ligne qui rapporte"],
  ] },
  { k: "blocage", q: "Qu'est-ce qui t'a le plus freiné jusqu'ici ?", aide: "Bingoo! met l'accent de ton plan sur ce point-là.", opts: [
    ["idee", "Trouver la bonne idée", "Je ne savais pas quoi lancer"], ["construire", "Construire le produit", "La technique me bloquait"], ["clients", "Trouver des clients", "Je ne savais pas comment vendre"], ["tenir", "Tenir dans la durée", "Je commence, puis j'arrête"],
  ] },
  { k: "objectif", jauge: true, q: "Combien espères-tu gagner par mois ?", aide: "Glisse la jauge. Bingoo! te montre des SaaS qui font déjà ce chiffre : un objectif, pas une promesse." },
  { k: "delai", q: "Quand aimerais-tu avoir ton premier client ?", aide: "Ton plan s'organise autour de cette date. C'est un objectif, pas une promesse : ça dépend aussi du marché.", opts: [
    ["mois", "Dans le mois", "Je veux avancer vite"], ["trois", "D'ici 3 mois", "Le rythme le plus courant"], ["six", "D'ici 6 mois", "Je préfère construire sans pression"],
  ] },
  { k: "temps", q: "Combien d'heures par semaine peux-tu y mettre ?", aide: "Avec peu de temps, Bingoo! choisit des SaaS tenus par une seule personne et qu'il sait construire en entier.", opts: [
    ["peu", "Moins de 5 heures", "À côté d'un travail ou des études"], ["moyen", "5 à 15 heures", "Quelques soirées et le week-end"], ["beaucoup", "Plus de 15 heures", "C'est mon projet principal"],
  ] },
  { k: "budget", q: "Quel budget peux-tu mettre chaque mois, en plus de Bingoo! ?", aide: "Pour la publicité ou des outils. Zéro, c'est possible : ton plan s'en passe.", opts: [
    ["zero", "0 €", "Uniquement du temps"], ["petit", "Jusqu'à 100 €", "Un petit coup de pouce"], ["moyen", "100 à 500 €", "De quoi tester la publicité"], ["gros", "Plus de 500 €", "Je peux investir pour aller plus vite"],
  ] },
  { k: "audience", q: "À qui veux-tu vendre ?", aide: "Les pros paient plus cher ; les particuliers sont plus nombreux.", opts: [
    ["B2B", "Aux professionnels", "Entreprises, indépendants, agences"], ["B2C", "Aux particuliers", "Créateurs, étudiants, grand public"], ["", "Peu importe", "Bingoo! cherche des deux côtés"],
  ] },
  { k: "langue", q: "Dans quelle langue veux-tu vendre ?", aide: "Ton site, tes messages et tes contenus seront écrits dans cette langue.", opts: [
    ["fr", "En français", "France, Belgique, Suisse, Québec…"], ["en", "En anglais", "Le plus grand marché"], ["deux", "Les deux", "Une version dans chaque langue"],
  ] },
  { k: "profil", q: "Qu'est-ce que tu sais le mieux faire ?", aide: "Bingoo! construit le logiciel : ta force sert à trouver les clients.", opts: [
    ["vente", "Vendre et convaincre", "Prospection, réseau, marketing"], ["code", "La technique", "Je code ou je comprends les outils"], ["aucun", "Ni l'un ni l'autre", "Je débute, je veux du simple"],
  ] },
  { k: "canaux", multi: true, q: "Comment te vois-tu trouver tes clients ?", aide: "Bingoo! cherche des SaaS qui gagnent déjà de l'argent exactement comme ça. Plusieurs réponses possibles.", opts: [
    ["seo", "Écrire et être trouvé sur Google", "Blog, SEO, newsletter"],
    ["reseaux", "Publier sur les réseaux", "TikTok, X, Instagram, Reddit, LinkedIn"],
    ["prospection", "Contacter les gens directement", "E-mails, messages, appels"],
    ["pub", "Payer de la publicité", "Google Ads, Meta Ads, influenceurs"],
    ["bouche", "Bouche-à-oreille et affiliation", "Parrainage, partenaires"],
  ] },
  { k: "refus", multi: true, aucun: "Rien, je suis prêt à tout", q: "Qu'est-ce que tu refuses de faire ?", aide: "Bingoo! écarte les SaaS qui trouvent leurs clients comme ça, et ton plan n'en parlera pas.", opts: [
    ["appeler", "Appeler ou démarcher des inconnus", "Appels, messages et e-mails à froid"],
    ["video", "Me montrer en vidéo", "TikTok, YouTube, Reels"],
    ["ecrire", "Écrire du contenu chaque semaine", "Articles, posts, newsletter"],
    ["pub", "Payer de la publicité", "Google Ads, Meta Ads"],
  ] },
  { k: "motivation", q: "Au fond, pourquoi tu te lances ?", aide: "Ça ne change pas tes SaaS, mais Bingoo! s'en souvient pour t'aider à tenir.", opts: [
    ["liberte", "Être libre de mon temps", "Choisir quand et où je travaille"], ["revenu", "Un revenu en plus", "Mieux vivre, mettre de côté"], ["quitter", "Quitter mon travail actuel", "Construire ma porte de sortie"], ["prouver", "Me prouver que j'en suis capable", "Aller au bout d'un projet à moi"],
  ] },
  { k: "secteurs", multi: true, secteurs: true, q: "Des secteurs qui t'attirent ?", aide: "Aucun, c'est très bien aussi : Bingoo! cherche partout." },
];
// Avant le paiement : 6 questions, celles qui changent la liste de SaaS (« 30 secondes »). Les autres affinent le plan après le paiement.
const QUESTIONS = ["continent", "objectif", "audience", "temps", "canaux", "secteurs"].map((k) => TOUTES_QUESTIONS.find((q) => q.k === k));
const SURTITRES = { continent: "Ton marché", objectif: "Ton objectif", audience: "Tes clients", temps: "Ton rythme", canaux: "Ta façon de vendre", secteurs: "Idée · domaine" };
export const QUESTIONS_AFFINE = TOUTES_QUESTIONS.filter((q) => !QUESTIONS.includes(q));
// Les icônes des réponses (traits simples, mêmes proportions que le reste de l'interface)
const Coche = () => <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
const tr = (d) => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
const IC = {
  google: tr(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  reseaux: tr(<><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" /></>),
  contact: tr(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>),
  pub: tr(<><path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" /><path d="M16 9a4 4 0 0 1 0 6" /></>),
  bouche: tr(<><path d="M7 10h10M7 14h6" /><path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z" /></>),
  telephone: tr(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />),
  video: tr(<><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></>),
  ecrire: tr(<><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="m13.5 6.5 4 4" /></>),
  piece: tr(<><circle cx="12" cy="12" r="8" /><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.7 0-2.8 1-2.8 2.1 0 2.9 5.6 1.4 5.6 4.3 0 1.2-1.2 2.1-2.8 2.1-1.1 0-2.1-.5-2.6-1.5M12 6.5v1.5M12 16v1.5" /></>),
  maison: tr(<><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10" /></>),
  fusee: tr(<><path d="M5 19c1.5-1.5 3-1.5 4 0s-1 3-4 4c1-3 2.5-5.5 0-4z" /><path d="M9 15 15 9c2-2 4.5-3.5 6-4-.5 1.5-2 4-4 6l-6 6z" /><path d="m9 11-3 0-2 2 4 1M13 15v3l-2 2-1-4" /></>),
  horloge: tr(<><circle cx="12" cy="12" r="8" /><path d="M12 8v4l2.5 2" /></>),
  mallette: tr(<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18" /></>),
  personne: tr(<><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1-3.5 3.8-5 7-5s6 1.5 7 5" /></>),
  globe: tr(<><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16" /></>),
  cible: tr(<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" /></>),
  code: tr(<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12" />),
  etoile: tr(<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1 5.5L12 16.4 7.1 19l1-5.5L4 9.7 9.6 9z" />),
};
const ICONES_OPTIONS = {
  canaux: { seo: "google", reseaux: "reseaux", prospection: "contact", pub: "pub", bouche: "bouche" },
  refus: { appeler: "telephone", video: "video", ecrire: "ecrire", pub: "pub" },
  temps: { peu: "horloge", moyen: "horloge", beaucoup: "horloge" },
  audience: { B2B: "mallette", B2C: "personne", "": "globe" },
  ambition: { complement: "piece", vivre: "maison", gros: "fusee" },
  profil: { vente: "cible", code: "code", aucun: "etoile" },
  continent: { europe: "globe", amerique_nord: "globe", afrique: "globe", moyen_orient: "globe", amerique_latine: "globe", asie: "globe", oceanie: "globe" },
  situation: { etudiant: "etoile", salarie: "mallette", independant: "personne", entreprise: "maison", recherche: "google" },
  experience: { jamais: "etoile", abandonne: "horloge", vendu: "piece", tourne: "fusee" },
  blocage: { idee: "google", construire: "code", clients: "cible", tenir: "horloge" },
  delai: { mois: "fusee", trois: "horloge", six: "horloge" },
  budget: { zero: "etoile", petit: "piece", moyen: "piece", gros: "pub" },
  langue: { fr: "bouche", en: "globe", deux: "globe" },
  motivation: { liberte: "horloge", revenu: "piece", quitter: "fusee", prouver: "cible" },
};
const iconeOption = (k, v) => IC[ICONES_OPTIONS[k]?.[v ?? ""]] ?? IC.etoile;
// Le petit mot après chaque réponse : ce que Bingoo! en fait concrètement
const RETOURS = {
  continent: (v) => `Des SaaS rentables sont déjà nés ${v === "europe" ? "en Europe" : v === "afrique" ? "en Afrique" : v === "asie" ? "en Asie" : v === "oceanie" ? "en Océanie" : v === "amerique_nord" ? "en Amérique du Nord" : v === "amerique_latine" ? "en Amérique latine" : "au Moyen-Orient"}, et d'autres attendent encore leur version chez toi. La place est peut-être pour toi.`,
  situation: { etudiant: "Imagine finir tes études avec ton propre business qui tourne déjà. C'est le meilleur moment pour te lancer.", salarie: "Imagine le jour où ton SaaS rapporte autant que ton salaire et que tu choisis la suite. Beaucoup de fondateurs ont commencé exactement comme toi.", independant: "Imagine des revenus qui tombent même quand tu ne travailles pas pour un client. Ton expérience est ton meilleur atout.", entreprise: "Imagine un logiciel qui rapporte chaque mois en plus de ton activité. Tu as déjà une longueur d'avance.", recherche: "Et si ton prochain travail, c'était ton propre SaaS ? Tu as le temps de le construire maintenant." },
  experience: { jamais: "Chaque fondateur a eu un premier jour. Le tien commence aujourd'hui.", abandonne: "Cette fois, tu as un plan, des SaaS qui ont fait leurs preuves et une étape par jour. Imagine aller au bout.", vendu: "Tu as déjà vendu : tu sais que c'est possible. Imagine le faire chaque mois, automatiquement.", tourne: "Tu as déjà prouvé que tu sais faire. Imagine ce que tu peux construire maintenant, avec un logiciel en plus." },
  blocage: { idee: "Plus besoin de chercher l'idée parfaite : tu pars de SaaS qui encaissent déjà. Il ne reste qu'à faire ta version.", construire: "Bingoo! construit le logiciel pour toi. Imagine : ton SaaS en ligne, à ton nom, sans écrire une ligne de code.", clients: "Imagine ouvrir ta boîte mail et trouver tes premiers clients à contacter, avec le message déjà écrit. C'est ce qu'on va faire.", tenir: "Une petite étape chaque matin. Imagine où tu en seras dans 3 mois en avançant juste un peu chaque jour." },
  delai: { mois: "Imagine ton premier client dans quelques semaines. Ça arrive à ceux qui parlent à leurs futurs clients dès le premier jour.", trois: "Dans 3 mois, tu pourrais avoir ton SaaS en ligne et tes premiers clients. C'est le rythme de beaucoup de fondateurs.", six: "Six mois pour construire quelque chose de solide. Imagine ton SaaS tourner à la rentrée prochaine." },
  budget: { zero: "Beaucoup de SaaS à succès ont démarré avec zéro euro de publicité. Le tien peut faire pareil.", petit: "Même un petit budget peut amener tes premiers clients au bon moment. Imagine ta première pub qui fonctionne.", moyen: "Avec ce budget, tu pourrais tester plusieurs pistes et garder celle qui marche. De quoi accélérer.", gros: "Un vrai accélérateur : imagine ton SaaS devant des milliers de clients potentiels dès son lancement." },
  audience: { B2B: "Les pros paient bien : imagine quelques dizaines de clients qui suffisent à atteindre ton objectif.", B2C: "Imagine des centaines d'utilisateurs qui découvrent ton appli grâce à une seule vidéo qui marche.", "": "Bingoo! cherche des deux côtés pour trouver l'opportunité qui te ressemble le plus." },
  langue: { fr: "Beaucoup de SaaS qui encaissent n'ont pas encore de version française. Imagine être le premier.", en: "Le plus grand marché du monde. Imagine des clients sur tous les continents.", deux: "Deux langues, deux marchés. Imagine ton SaaS vendu des deux côtés de l'Atlantique." },
  profil: { vente: "Savoir vendre, c'est l'atout numéro un. Avec Bingoo! qui construit, tu as tout pour réussir.", code: "Imagine ce que tu peux faire avec un SaaS déjà construit et tes compétences pour l'améliorer.", aucun: "Pas besoin d'être expert : Bingoo! construit, et te dit quoi faire chaque jour. Tu apprends en avançant." },
  motivation: { liberte: "Imagine ne plus demander la permission pour prendre un jour off. C'est ça qu'on construit.", revenu: "Imagine ce revenu en plus, chaque mois, qui tombe tout seul. On commence aujourd'hui.", quitter: "Imagine le jour où tu poses ta démission parce que ton SaaS paie. Construisons-le pas à pas.", prouver: "Imagine dire : je l'ai fait. Le premier pas, c'est maintenant." },
};
// La jauge du revenu espéré : en euros, ramenée aux trois tailles de SaaS du serveur
const OBJ_MIN = 500, OBJ_MAX = 30000, OBJ_DEFAUT = 3000;
const commentaireObjectif = (v) => v < 1000 ? ["Un premier pas", "Imagine ton premier virement Stripe arriver pendant que tu dors. Ça commence par ce montant-là."]
  : v < 3000 ? ["Un vrai complément", "Imagine : ton loyer ou tes courses payés chaque mois par ton propre logiciel. C'est exactement ce que font des milliers de petits SaaS."]
  : v < 7000 ? ["De quoi en vivre", "Imagine pouvoir vivre de ton SaaS, choisir tes horaires et travailler d'où tu veux. Des fondateurs seuls y arrivent chaque année."]
  : v <= 15000 ? ["Tu vises gros", "Tu vises gros, et tu as raison : des SaaS tenus par une ou deux personnes font ce chiffre aujourd'hui. Pourquoi pas le tien ?"]
  : ["Tu vises très gros", "Les plus grands SaaS ont tous commencé exactement là où tu es : avec une idée et un premier client. Le tien pourrait être le prochain."];
const ambitionDe = (r) => { const o = r.objectif ?? null; if (o == null) return r.ambition ?? "vivre"; return o < 2000 ? "complement" : o <= 10000 ? "vivre" : "gros"; };
const CONTINENTS = { europe: "Europe", amerique_nord: "Amérique du Nord", afrique: "Afrique", moyen_orient: "Moyen-Orient", amerique_latine: "Amérique latine", asie: "Asie", oceanie: "Océanie" };
// Un refus ne peut pas contredire un canal choisi juste avant (« Payer de la publicité » des deux côtés)
const REFUS_CONTRAIRE = { appeler: "prospection", pub: "pub", ecrire: "seo" };
const optionsDe = (Q, r) => Q.k === "refus" ? Q.opts.filter(([v]) => !(r.canaux ?? []).includes(REFUS_CONTRAIRE[v])) : Q.opts;
const QK = (k) => TOUTES_QUESTIONS.find((q) => q.k === k);
const lirePar = () => { try { return JSON.parse(localStorage.getItem("bingoo-parcours2") ?? "null"); } catch { return null; } };
// Mode débutant : tant que le premier parcours n'est pas fini, un seul chemin guidé
// Les personnes déjà venues avant ce mode ne le voient pas
export const guideActif = () => { try { return localStorage.getItem("bingoo-guide") !== "fini" && !lirePar()?.fini && (localStorage.getItem("bingoo-guide") === "en_cours" || !localStorage.getItem("bingoo-parcours-vu")); } catch { return false; } };
const finirGuide = () => { try { localStorage.setItem("bingoo-guide", "fini"); } catch { /* stockage indisponible */ } };
const paramsDe = (r) => ({ continent: r.continent || null, langue: r.langue || null, categories: r.secteurs, canaux: r.canaux, refus: [...new Set([...(r.refus ?? []).filter((v) => !(r.canaux ?? []).includes(REFUS_CONTRAIRE[v])), ...(r.budget === "zero" ? ["pub"] : [])])], audience: r.audience || null, profil: r.profil ?? "aucun", ambition: ambitionDe(r), temps: r.temps ?? "moyen", metier: r.idee || null, objectif: r.objectif != null ? Math.round(r.objectif * 1.08) : null });
export function TrouveTonSaas() {
  const { ws, session, reload } = useWs();
  const avant = lirePar();
  // Retour de la page de paiement sans payer : on revient directement sur ses SaaS, pas à la première question
  const annule = /paiement=annule/.test(window.location.href) && !!avant?.fini;
  // Arrivé depuis « Écris ton idée » (page d'accueil) : l'idée oriente la recherche, et on passe directement aux questions
  const [idee] = useState(() => { try { const x = JSON.parse(localStorage.getItem("bingoo-idee") ?? "null"); return x?.texte && Date.now() - (x.at ?? 0) < 7 * 86400e3 ? x : null; } catch { return null; } });
  const [r, setR] = useState(() => ({ canaux: [], refus: [], secteurs: [], audience: null, ambition: null, profil: null, temps: null, ...(avant ?? {}), ...(idee ? { idee: idee.texte, ...(!avant?.fini ? { but: "lancer" } : {}) } : {}), metier: "", etape: annule ? QUESTIONS.length : 0 }));
  // Chaque nouvelle question s'affiche depuis le haut (sinon la page reste défilée, surtout sur mobile)
  const etapeVue = useRef(null);
  useEffect(() => { if (etapeVue.current !== null && etapeVue.current !== r.etape) { try { window.scrollTo({ top: 0, behavior: "smooth" }); document.querySelector("main")?.scrollTo?.({ top: 0, behavior: "smooth" }); } catch (_) { /* rien */ } } etapeVue.current = r.etape; }, [r.etape]);
  const [res, setRes] = useState(null);
  const [ap, setAp] = useState(null);
  const [planVu, setPlanVu] = useState(annule);
  // L'écran « domaine » : combien de SaaS rentables par domaine et le revenu du n°1 (vrais chiffres de la base)
  const [statsSect, setStatsSect] = useState(null);
  useEffect(() => { supabase.rpc("saas_secteurs_stats").then(({ data }) => setStatsSect(data ?? {})); }, []);
  const retour = (() => { const Qc = QUESTIONS[r.etape]; if (Qc?.jauge) return commentaireObjectif(r.objectif ?? OBJ_DEFAUT)[1]; const v = Qc?.k ? r[Qc.k] : null; const m = Qc && RETOURS[Qc.k]; if (!m || v == null || Array.isArray(v)) return null; return typeof m === "function" ? m(v) : m[v] ?? null; })();
  const invite = estInvite(session);
  // Les 3 SaaS, le plan et le prompt se débloquent une fois le paiement reçu (le serveur n'envoie que le premier avant)
  // Aperçu « comme un visiteur » (?visiteur=1) : voir la page de résultats d'avant paiement
  // (aucun risque : ce n'est que la page qu'un visiteur voit déjà)
  const [visiteur] = useState(() => /visiteur=1/.test(window.location.href));
  const debloque = estPaye(ws) && !visiteur;
  const navT = useNavigate();
  const sauver = (n) => { try { localStorage.setItem("bingoo-parcours2", JSON.stringify({ ...n, fini: n.etape >= QUESTIONS.length || n.fini })); } catch { /* stockage indisponible */ } };
  const aller = (n) => {
    setR(n); sauver(n);
    if (n.etape >= QUESTIONS.length) supabase.from("saas_preferences").upsert({ workspace_id: ws.id, secteurs: n.secteurs ?? [], profil: n.profil ?? null, reponses: { continent: n.continent ?? null, objectif: n.objectif ?? null, situation: n.situation ?? null, experience: n.experience ?? null, blocage: n.blocage ?? null, delai: n.delai ?? null, budget: n.budget ?? null, langue: n.langue ?? null, motivation: n.motivation ?? null, canaux: n.canaux, refus: n.refus, temps: n.temps, audience: n.audience, ambition: n.ambition }, maj: new Date().toISOString() }).then(() => {});
  };
  const charger = () => {
    setRes(undefined);
    supabase.rpc("saas_pour_moi3", { p: paramsDe(r) }).then(({ data }) => {
      let l = data ?? [];
      // Choisi avant le paiement (« Lancer celui-ci ») : il passe en premier
      try { const k = indexChoisi(l); if (k > 0) l = [l[k], ...l.slice(0, k), ...l.slice(k + 1)]; localStorage.removeItem(CLE_CHOIX); } catch { /* stockage indisponible */ }
      setRes(l);
    });
  };
  useEffect(() => { if (r.etape >= QUESTIONS.length) { if (debloque) charger(); else setRes([]); } }, [r.etape, debloque]); // eslint-disable-line react-hooks/exhaustive-deps
  // La preuve en direct : combien de SaaS au revenu vérifié collent déjà aux réponses données
  useEffect(() => {
    if (r.etape >= QUESTIONS.length && debloque) return;
    const t = setTimeout(() => supabase.rpc("saas_pour_moi_apercu", { p: { continent: r.continent || null, categories: r.secteurs, canaux: r.canaux, refus: r.refus ?? [], audience: r.audience || null, objectif: r.objectif != null ? Math.round(r.objectif * 1.08) : null, temps: r.temps } }).then(({ data }) => data && setAp(data)), 250);
    return () => clearTimeout(t);
  }, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  const fini = r.etape >= QUESTIONS.length;
  const Q = QUESTIONS[r.etape];
  const choisi = (k, v) => Array.isArray(r[k]) ? r[k].includes(v) : r[k] === v;
  const basculer = (k, v) => setR({ ...r, [k]: r[k].includes(v) ? r[k].filter((x) => x !== v) : [...r[k], v] });
  const lib = (k, v, i = 1) => QK(k).opts.find((o) => o[0] === (v ?? ""))?.[i];
  const resume = [
    r.continent ? CONTINENTS[r.continent] : null,
    ((t) => t ? t[0].toUpperCase() + t.slice(1) : "")(r.canaux.map((c) => lib("canaux", c)?.toLowerCase()).filter(Boolean).join(", ")),
    r.refus?.length ? `Sans : ${r.refus.map((c) => lib("refus", c)?.toLowerCase()).join(", ")}` : null,
    lib("temps", r.temps) && `${lib("temps", r.temps)} par semaine`,
    r.audience === "B2B" ? "Aux professionnels" : r.audience === "B2C" ? "Aux particuliers" : r.audience === "" ? "Pros et particuliers" : null, r.objectif ? `${Number(r.objectif).toLocaleString("fr-FR")} € par mois visés` : null, r.secteurs.join(", "),
  ].filter(Boolean);
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {idee && <div className="relative z-[2] mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-accent/25 bg-accent-soft/40 px-4 py-3 text-[14.5px]"><span className="font-bold text-accent-dark">Ton idée{idee.type === "app" ? " d'app" : idee.type === "site" ? " de site" : " de SaaS"}</span><span className="min-w-0 flex-1 italic">« {idee.texte} »</span><span className="text-[13px] text-ink-soft">Bingoo! cherche ce qui encaisse déjà sur ce créneau, puis construit ta version.</span></div>}
      {!fini && r.etape === 0 && !r.but && !avant?.fini ? (
        <div className="mx-auto max-w-4xl pt-6 pb-16">
          <p className="text-[13px] font-bold uppercase tracking-[.18em] text-accent-dark">30 secondes chrono</p>
          <h1 className="mt-2 leading-[1.04] tracking-[-.02em]" style={{ ...HF, fontWeight: 900, fontSize: "clamp(34px, 4.2vw, 54px)" }}>Tu viens sur Bingoo! pour quoi ?</h1>
          <p className="mt-3 text-[17px] text-ink-soft">Choisis, Bingoo! s'adapte à toi.</p>
          <div className="mt-9 grid sm:grid-cols-2 gap-4">{[
            ["lancer", "Lancer mon SaaS", "Bingoo! te trouve un SaaS qui encaisse déjà, construit ta version et t'aide à vendre.", "fusee"],
            ["idee", "Trouver une idée", "Des SaaS qui gagnent déjà de l'argent dans ta niche.", "google"],
            ["verifier", "Vérifier un SaaS", "Son revenu, son trafic, ses prix : est-ce que ce marché rapporte vraiment ?", "piece"],
            ["concurrents", "Voir mes concurrents", "Qui fait la même chose, et combien ils gagnent.", "personne"],
          ].map(([k, l, d, ic]) => (
            <button key={k} type="button" onClick={() => {
              if (k === "lancer" || k === "idee") return setR({ ...r, but: k });
              if (invite) return demanderCompte("Crée ton compte gratuit pour explorer les SaaS qui marchent.");
              navT(k === "verifier" ? "/explorer/chiffres" : "/explorer");
            }} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white text-left shadow-[0_1px_2px_rgba(16,24,40,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-28px_rgba(21,23,42,.45)]">
              <span className="flex h-36 w-full self-stretch items-center justify-center border-b border-line bg-paper/70 p-4"><ApercuBut k={k} stats={statsSect} /></span>
              <span className="flex items-start gap-4 p-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-accent to-[#F08A4B] text-white shadow-[0_10px_24px_-12px_rgba(224,83,31,.8)] [&_svg]:h-6 [&_svg]:w-6">{IC[ic]}</span>
              <span className="min-w-0 flex-1"><span className="block font-bold text-[18px] leading-tight">{l}</span><span className="mt-1 block text-[14.5px] leading-snug text-ink-soft">{d}</span></span>
              <span className="mt-1 text-ink-faint transition group-hover:translate-x-0.5" aria-hidden>→</span>
              </span>
            </button>
          ))}</div>
        </div>
      ) : !fini ? (
        <div className="relative -mx-4 sm:-mx-6 -mt-8 px-4 sm:px-6 pt-10 pb-16 overflow-hidden">
          <div className="pointer-events-none absolute inset-0" style={{ WebkitMaskImage: "linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent)", maskImage: "linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent)" }} aria-hidden>
            <div className="fx-grille" />
            <span className="fx-aurore h-[260px] w-[260px] bg-[#D9F96B] left-[8%] top-10" />
            <span className="fx-aurore h-[240px] w-[240px] bg-[#9B6BFF] right-[8%] top-40" style={{ animationDelay: "-6s" }} />
          </div>
          <div className="relative z-[1] mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10 lg:items-start">
          <div className="mx-auto w-full max-w-2xl lg:max-w-none">
            <div className="flex items-center justify-between gap-3 text-[13px] text-ink-faint">
              {r.etape > 0 ? <button onClick={() => setR({ ...r, etape: r.etape - 1 })} className="inline-flex items-center gap-1 font-semibold text-ink-soft hover:text-ink"><span aria-hidden>←</span> Retour</button> : <span />}
              <span className="tnum">Question {r.etape + 1} sur {QUESTIONS.length}</span>
              {avant?.fini && r.etape === 0 ? <button onClick={() => aller({ ...r, etape: QUESTIONS.length })} className="font-semibold text-accent-dark hover:underline">Mes derniers résultats</button> : <span />}
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-black/[.06] overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-accent via-[#F08A4B] to-[#9B6BFF] transition-all duration-500" style={{ width: `${((r.etape + 1) / QUESTIONS.length) * 100}%` }} /></div>
            {ap && <div className="lg:hidden mt-4 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-2.5" aria-live="polite"><span className="text-[13px] leading-tight text-ink-soft">Tes SaaS au revenu vérifié, triés par revenu{ap.mediane ? <> · médiane <b className="text-ink">{dollar(ap.mediane)}</b>/mois</> : ""}</span><span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-good" /></div>}
            <div key={r.etape} className="land-in">
              <p className="mt-10 lg:mt-12 text-[13px] font-bold uppercase tracking-[.18em] text-accent-dark">{SURTITRES[Q.k] ?? "Ton projet"}</p>
              <h1 className="mt-2 leading-[1.04] tracking-[-.02em]" style={{ ...HF, fontWeight: 900, fontSize: "clamp(34px, 4.2vw, 54px)" }}>{Q.q}</h1>
              <p className="mt-3 max-w-xl text-[17px] text-ink-soft">{Q.aide}</p>
              {Q.pays ? (
                <div className="mt-8">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{PAYS_RAPIDES.map((c) => {
                    const on = r.pays === c;
                    return (
                      <button key={c} type="button" onClick={() => setR({ ...r, pays: c })}
                        className={cx("relative rounded-2xl border bg-white/90 px-4 py-5 text-center backdrop-blur transition hover:-translate-y-0.5", on ? "border-transparent ring-2 ring-accent shadow-[0_18px_40px_-20px_rgba(224,83,31,.7)]" : "border-line hover:border-ink-faint")}>
                        {on && <span className="absolute right-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full bg-accent text-white"><Coche /></span>}
                        <span className="block text-[34px] leading-none" aria-hidden>{drapeau(c)}</span>
                        <span className="mt-2.5 block font-bold text-[15px]">{PAYS[c]}</span>
                      </button>
                    );
                  })}</div>
                  <label className="mt-4 flex items-center justify-center gap-3 text-[14px] text-ink-soft">Un autre pays
                    <select value={PAYS_RAPIDES.includes(r.pays) ? "" : r.pays ?? ""} onChange={(e) => e.target.value && setR({ ...r, pays: e.target.value })} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[14.5px] text-ink outline-none focus:border-ink">
                      <option value="">Choisir…</option>
                      {TOUS_PAYS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
                    </select>
                  </label>
                </div>
              ) : Q.jauge ? (
                <Jauge valeur={r.objectif ?? OBJ_DEFAUT} onChange={(v) => setR({ ...r, objectif: v })} />
              ) : Q.secteurs ? (
                <div className="mt-9 grid sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">{SECTEURS.map((c) => { const st = statsSect?.[c]; const on = choisi("secteurs", c); return (
                  <button key={c} type="button" onClick={() => basculer("secteurs", c)} className={cx("flex items-center gap-3 rounded-3xl border bg-white px-4 py-4 text-left shadow-[0_1px_2px_rgba(16,24,40,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-28px_rgba(21,23,42,.45)]", on ? "border-transparent ring-2 ring-accent" : "border-line")}>
                    <span className="flex shrink-0 -space-x-4">{(st?.logos ?? []).slice(0, 2).map((d, i) => <span key={d} className="grid h-11 w-11 place-items-center overflow-hidden rounded-xl border-2 border-white bg-white shadow-sm" style={{ zIndex: 3 - i }}><CompanyLogo name={d} url={`https://${d}`} className="h-full w-full" pad="p-1" /></span>)}{!st?.logos?.length && <span className="h-12 w-12 rounded-xl bg-paper" />}</span>
                    <span className="min-w-0 flex-1"><span className="block font-bold text-[15.5px] leading-tight line-clamp-2">{c}</span>
                      <span className="mt-0.5 block text-[13.5px] text-ink-soft">{st ? `${Number(st.n).toLocaleString("fr-FR")} SaaS` : "…"}</span>
                      {st?.top ? <span className="block whitespace-nowrap text-[13.5px] font-bold text-good">n°1 · {dollar(st.top)}/mois</span> : null}</span>
                    <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full transition", on ? "bg-accent text-white" : "text-ink-faint")}>{on ? <Coche /> : <span aria-hidden>→</span>}</span>
                  </button>); })}</div>
              ) : (
                <div className={cx("mt-9 grid gap-4", optionsDe(Q, r).length > 2 ? "sm:grid-cols-2" : "")}>{optionsDe(Q, r).map(([v, t, sous]) => {
                  const on = choisi(Q.k, v);
                  return (
                    <button key={v || "tout"} type="button" onClick={() => Q.multi ? basculer(Q.k, v) : setR({ ...r, [Q.k]: v })}
                      className={cx("group flex items-center gap-4 rounded-3xl border bg-white px-5 py-5 text-left shadow-[0_1px_2px_rgba(16,24,40,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-28px_rgba(21,23,42,.45)]", on ? "border-transparent ring-2 ring-accent shadow-[0_18px_40px_-20px_rgba(224,83,31,.7)]" : "border-line hover:border-ink-faint")}>
                      <span className={cx("grid h-14 w-14 shrink-0 place-items-center rounded-2xl transition [&_svg]:h-6 [&_svg]:w-6", on ? "fx-pastille text-white" : "bg-gradient-to-br from-accent to-[#F08A4B] text-white shadow-[0_10px_24px_-12px_rgba(224,83,31,.8)]")}>{iconeOption(Q.k, v)}</span>
                      <span className="min-w-0 flex-1"><span className="block font-bold text-[18px] leading-tight">{t}</span>{sous && <span className="mt-1 block text-[14.5px] leading-snug text-ink-soft">{sous}</span>}</span>
                      <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition", on ? "border-accent bg-accent text-white" : "border-line")}>{on && <Coche />}</span>
                    </button>
                  );
                })}</div>
              )}
            </div>
            {!Q.multi && retour && <div key={`m-${r.etape}-${Q.jauge ? commentaireObjectif(r.objectif ?? OBJ_DEFAUT)[0] : r[Q.k]}`} className="land-in mt-6 fx-halo rounded-2xl" aria-live="polite"><div className="flex items-start gap-3 rounded-2xl bg-white px-5 py-4"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full fx-pastille text-white text-[12px] font-black">B!</span><p className="text-[15px] leading-snug">{retour}</p></div></div>}
            <button onClick={() => aller({ ...r, ...(Q.jauge && r.objectif == null ? { objectif: OBJ_DEFAUT } : {}), etape: r.etape + 1 })} disabled={!Q.multi && !Q.jauge && r[Q.k] == null}
              className="fx-brille mt-8 w-full rounded-2xl bg-accent py-4 text-[16.5px] font-bold text-white shadow-[0_18px_40px_-18px_rgba(224,83,31,.8)] transition hover:bg-accent-dark disabled:opacity-40 disabled:shadow-none">
              {Q.multi ? (r.etape === QUESTIONS.length - 1 ? (r.secteurs.length ? "Voir mes SaaS" : "Peu importe, cherche partout") : r[Q.k].length ? "Continuer" : Q.aucun ?? "Passer") : "Continuer"}
            </button>
            {r.etape === 0 && <p className="mt-2 text-center text-[12.5px] text-ink-faint">6 questions, 30 secondes. Tes résultats complets avec un abonnement, sans engagement.</p>}
          </div>
          <PanneauDirect ap={ap} r={r} stats={statsSect} />
          </div>
        </div>
      ) : (
        <div>
          <div className="text-center">
            <div>
              <h1 className="text-[32px] sm:text-[44px] font-black leading-tight tracking-tight" style={HF}>{debloque ? ((res ?? []).slice(0, 3).every((x) => Number(x.croissance) > 0) ? "Tes 3 SaaS en tendance" : "Tes 3 SaaS") : ap?.n ? `${Number(ap.n).toLocaleString("fr-FR")} SaaS gagne${Number(ap.n) > 1 ? "nt" : ""} déjà de l'argent` : "Tes SaaS à succès"}</h1>
              <p className="mx-auto mt-2 max-w-2xl text-[15px] text-ink-soft">{debloque ? `Ils encaissent déjà, vérifié chez leur outil de paiement${(res ?? []).slice(0, 3).every((x) => Number(x.croissance) > 0) ? ", leur revenu monte en ce moment," : ","} et ils trouvent leurs clients comme tu veux le faire.` : "Ils encaissent déjà, vérifié chez leur outil de paiement, et ils trouvent leurs clients comme tu veux le faire. Choisis celui que tu veux lancer."}</p>
            </div>
          </div>
          {resume.length > 0 && <div className="mt-4 flex flex-wrap justify-center gap-1.5">{resume.map((x) => <span key={x} className="rounded-full bg-white border border-line px-3 py-1 text-[12.5px] text-ink-soft">{x}</span>)}<button onClick={() => setR({ ...r, etape: 0 })} className="rounded-full px-3 py-1 text-[12.5px] font-semibold text-accent-dark hover:underline">Changer mes réponses</button></div>}
          {!debloque ? (
            ap === null ? <div className="py-16 grid place-items-center"><Spinner /></div> : !planVu ? <PlanChiffre r={r} ap={ap} onSuite={() => setPlanVu(true)} /> : <Debloquer total={ap?.n} tendance={ap?.tendance} mediane={ap?.mediane} invite={invite} r={r} />
          ) : res === undefined || res === null ? <div className="py-16 grid place-items-center"><Spinner /></div> : !res.length ? (
            <div className="mt-8 rounded-2xl border border-line bg-white p-6"><p className="font-bold">Rien qui colle à toutes tes réponses pour l'instant.</p><p className="mt-1 text-ink-soft">Retire un secteur ou une façon de trouver des clients : la bibliothèque grandit chaque jour.</p><button onClick={() => setR({ ...r, etape: 0 })} className="mt-4 rounded-xl bg-ink text-white px-5 py-2.5 font-semibold">Changer mes réponses</button></div>
          ) : (
            <Paquet res={res} r={r} />
          )}
        </div>
      )}
    </div>
  );
}
// Les petites vignettes du premier écran, faites avec de vrais SaaS de la base
function ApercuBut({ k, stats }) {
  const cats = Object.entries(stats ?? {}).filter(([c, v]) => c !== "Autre" && v?.top && v?.logos?.length >= 3).sort((a, b) => b[1].top - a[1].top);
  const [c1, c2, c3] = cats;
  const nomDe = (d) => String(d ?? "").replace(/^www\./, "").split(".")[0].replace(/^./, (x) => x.toUpperCase());
  const logo = (d, cl = "h-9 w-9") => <span key={d} className={cx("grid shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-white bg-white shadow-sm", cl)}><CompanyLogo name={d} url={`https://${d}`} className="h-full w-full" pad="p-1" /></span>;
  if (!c1) return null;
  // Une vraie capture d'un SaaS construit par Bingoo! (pas de fenêtre dessinée)
  if (k === "lancer") return <img src="/accueil/construit-fini.jpg" alt="Un SaaS construit par Bingoo!, en ligne" loading="lazy" className="mx-auto block h-full max-h-[112px] w-auto rounded-lg border border-line object-cover object-left-top shadow-sm" />;
  if (k === "idee") return (
    <span className="mx-auto flex max-w-[260px] items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm">{logo(c1[1].logos[0], "h-11 w-11")}<span className="min-w-0"><span className="block truncate text-[14px] font-bold">{nomDe(c1[1].logos[0])}</span><span className="block truncate text-[11px] text-ink-faint">{c1[0]}</span><span className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-good/10 px-1.5 py-0.5 text-[12px] font-bold text-good"><span className="blur-[4px] select-none" aria-hidden>{dollar(c1[1].top)}</span>/mois 🔒</span></span></span>
  );
  if (k === "verifier") return (
    <span className="flex flex-col items-center gap-2"><span className="rounded-full border border-line bg-white px-3 py-1 text-[12px]">« {c2?.[0]?.toLowerCase() ?? "ton idée"} »</span><span className="text-accent" aria-hidden>↓</span><span className="flex items-center gap-1.5">{(c2?.[1]?.logos ?? []).slice(0, 3).map((d) => logo(d))}<span className="ml-1 rounded-full bg-good/10 px-2 py-0.5 text-[11.5px] font-bold text-good">✓ marché validé</span></span></span>
  );
  return (
    <span className="mx-auto block max-w-[280px] space-y-1.5">{[c1, c2, c3].filter(Boolean).map(([c, v], i) => <span key={c} className="flex items-center gap-2 rounded-lg border border-line bg-white px-2 py-1"><span className="w-3 text-[11px] text-ink-faint">{i + 1}</span>{logo(v.logos[0], "h-6 w-6 rounded-md border")}<span className="min-w-0 flex-1 truncate text-[12px] font-semibold">{nomDe(v.logos[0])}</span><span className="rounded bg-good/10 px-1.5 text-[11px] font-bold text-good"><span className="blur-[4px] select-none" aria-hidden>{dollar(v.top)}</span></span></span>)}</span>
  );
}
// À droite des questions : la recherche qui se resserre en direct (vrais chiffres de la base, recalculés à chaque réponse)
function PanneauDirect({ ap, r, stats }) {
  const marche = (r.secteurs ?? []).reduce((s, c) => s + Number(stats?.[c]?.n ?? 0), 0);
  const [lead, setLead] = useState([]);
  const cats = (r.secteurs ?? []).join("|");
  useEffect(() => { supabase.rpc("saas_leaders", { p_cats: r.secteurs ?? [] }).then(({ data }) => setLead(data ?? [])); }, [cats]); // eslint-disable-line react-hooks/exhaustive-deps
  // Taille de la base entière : Bingoo! passe tout au crible (plus de petit chiffre filtré qui faisait croire à une base vide)
  const [base, setBase] = useState(null);
  useEffect(() => { supabase.rpc("saas_stats_entete").then(({ data }) => { if (data?.total) setBase(Number(data.total) + Number(data.applis ?? 0)); }); }, []);
  const filtres = [r.objectif && `${Number(r.objectif).toLocaleString("fr-FR")} €`, r.audience === "B2B" ? "pros" : r.audience === "B2C" ? "particuliers" : null, ...(r.secteurs ?? []).map((s) => s.split(" ")[0].toLowerCase()), "rentables"].filter(Boolean);
  const pts = (x) => (Array.isArray(x.courbe) ? x.courbe : []).filter((p) => p.m !== new Date().toISOString().slice(0, 7)).slice(-8).map((p) => ({ n: Number(p.v) || 0 }));
  const flou = <span className="select-none rounded-md bg-good/10 px-2 py-0.5 text-[12px] font-bold text-good blur-[4px]" aria-hidden>12,4 k$/mois</span>;
  const [premier, ...autres] = lead;
  return (
    <aside className="hidden lg:block sticky top-20 mt-24 overflow-hidden rounded-[28px] border border-line bg-white shadow-[0_40px_80px_-50px_rgba(21,23,42,.55)]" aria-live="polite">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-5 py-4"><svg viewBox="0 0 24 24" className="h-4.5 w-4.5 text-ink-faint" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>{filtres.map((f) => <span key={f} className="rounded-lg bg-accent-soft px-2 py-1 text-[13px] font-semibold text-accent-dark">{f}</span>)}<span className="h-4 w-px animate-pulse bg-ink-faint" /></div>
      <div className="px-5 pt-4"><p className="flex items-baseline gap-2"><span className="text-[34px] font-black leading-none tnum" style={HF}>{base ? base.toLocaleString("fr-FR") : "…"}</span><span className="text-[14px] text-ink-soft">SaaS passés au crible pour toi</span></p><p className="mt-1 text-[12.5px] text-ink-faint">Tes résultats sont triés par revenu. Bingoo! construit ta version de celui que tu choisis.</p></div>
      {premier && <div className="mx-4 mt-3 rounded-2xl bg-paper p-4"><p className="text-[11px] font-bold uppercase tracking-[.16em] text-ink-faint">{(r.secteurs ?? []).length ? "Meilleur de ton domaine" : "Meilleur résultat"}</p>
        <div className="mt-2 flex items-center gap-2.5"><CompanyLogo name={premier.nom} url={`https://${premier.domaine}`} className="h-9 w-9 shrink-0" pad="p-1" /><p className="min-w-0 flex-1 truncate font-bold text-[15.5px]">{premier.nom}</p></div>
        <div className="mt-2 flex items-end justify-between gap-3">{flou}<div className="w-32">{pts(premier).length > 2 && <Sparkline pts={pts(premier)} h={40} />}</div></div></div>}
      <ul className="mt-1 px-2 pb-2">{autres.slice(0, 4).map((x) => <li key={x.domaine} className="flex items-center gap-3 rounded-xl px-3 py-2.5"><CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="h-9 w-9 shrink-0" pad="p-1" /><p className="min-w-0 flex-1 truncate font-semibold text-[14.5px]">{x.nom}</p><div className="w-16">{pts(x).length > 2 && <Sparkline pts={pts(x)} h={22} />}</div>{flou}</li>)}</ul>
      <p className="flex items-center gap-1.5 border-t border-line px-5 py-3 text-[12.5px] text-ink-faint"><span className="h-2 w-2 rounded-full bg-good" />Données mises à jour aujourd'hui · revenus visibles à la fin</p>
    </aside>
  );
}
// Pendant les questions : de vrais chiffres de la base, recalculés à chaque réponse (rien d'inventé)
function PreuveDirecte({ ap }) {
  if (!ap.n) return <p className="mt-8 rounded-2xl border border-line bg-white px-5 py-4 text-[14px] text-ink-soft">Aucun SaaS vérifié ne colle encore à toutes ces réponses : élargis un peu, la bibliothèque grandit chaque jour.</p>;
  const e = ap.exemple;
  return (
    <div className="mt-8 rounded-2xl border border-line bg-white px-5 py-4" aria-live="polite">
      <p className="text-[15px]">Des SaaS au revenu vérifié collent déjà à tes réponses{ap.mediane ? <>, avec un revenu médian de <b className="tnum">{dollar(ap.mediane)}</b> par mois</> : null}.{ap.tendance ? <> Plusieurs sont en tendance : leur revenu monte ce mois-ci.</> : null}</p>
      {e && <p className="mt-1.5 text-[13.5px] text-ink-soft">Le plus gros d'entre eux encaisse <b className="text-ink">{dollar(e.mrr)}</b> par mois{e.croissance ? `, ${pct30(e.croissance)} en 30 jours` : ""}.</p>}
      {ap.tests >= 50 && <p className="mt-1 text-[12.5px] text-ink-faint">{Number(ap.tests).toLocaleString("fr-FR")} personnes ont déjà fait ce parcours.</p>}
    </div>
  );
}
export const estPaye = (ws) => ws?.plan === "fondateur" || (["explorer", "explorer_pro", "lancer_pro", "business", "solo", "pro", "student", "entrepreneur", "biz", "max"].includes(ws?.plan) && ["active", "trialing", "past_due"].includes(ws?.plan_status));
// Avant paiement : le premier SaaS en clair (la preuve), les deux autres, le plan et le prompt une fois l'abonnement réglé.
// Le serveur n'envoie que le premier tant que rien n'est payé : les cartes floutées sont factices.
// La jauge du revenu espéré : glisser, voir le chiffre et ce qu'il représente en clients
function Jauge({ valeur, onChange }) {
  const pct = ((valeur - OBJ_MIN) / (OBJ_MAX - OBJ_MIN)) * 100;
  // 17 € : prix d'entrée médian des SaaS de la base (relevé du 16/11/2026, 6 461 SaaS avec un prix affiché)
  const clients = Math.ceil(valeur / 17);
  const repere = commentaireObjectif(valeur)[0];
  return (
    <div className="mt-10 rounded-3xl border border-line bg-white/90 p-6 sm:p-8 text-center backdrop-blur">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-accent-dark">{repere}</p>
      <p className="mt-2 text-[52px] sm:text-[64px] font-black leading-none tracking-tight tnum fx-texte" style={HF}>{valeur.toLocaleString("fr-FR")} €</p>
      <p className="mt-1 text-[14px] text-ink-soft">par mois</p>
      <input type="range" min={OBJ_MIN} max={OBJ_MAX} step={500} value={valeur} onChange={(e) => onChange(Number(e.target.value))} aria-label="Revenu espéré par mois"
        className="jauge mt-8 w-full" style={{ background: `linear-gradient(90deg, #1765E8, #9B6BFF ${pct}%, #ECEAE4 ${pct}%)` }} />
      <div className="mt-2 flex justify-between text-[12px] text-ink-faint tnum"><span>{OBJ_MIN.toLocaleString("fr-FR")} €</span><span>{OBJ_MAX.toLocaleString("fr-FR")} € et plus</span></div>
      <p className="mt-6 rounded-2xl bg-paper px-4 py-3 text-[14.5px]">Au prix d'entrée médian d'un SaaS (17 € par mois), c'est environ <b className="tnum">{clients.toLocaleString("fr-FR")} clients</b>. Un repère, pas une promesse.</p>
    </div>
  );
}
// Avant la liste : l'objectif traduit en nombre de clients, réparti sur les façons de trouver des clients choisies.
// Un repère pour se fixer un cap, calculé sur des hypothèses affichées, jamais une promesse.
const OBJECTIF = { complement: 1000, vivre: 5000, gros: 10000 };
const PRIX_CLIENT = { B2B: 39, B2C: 12, "": 25 };
const NOM_CANAL = { seo: "Google et ton contenu", reseaux: "Les réseaux", prospection: "Le contact direct", pub: "La publicité", bouche: "Le bouche-à-oreille" };
// Les canaux qu'un refus interdit : « écrire du contenu » exclut Google et les publications sur les réseaux
const CANAUX_INTERDITS = { appeler: ["prospection"], ecrire: ["seo", "reseaux"], video: [], pub: ["pub"] };
function PlanChiffre({ r, ap, onSuite }) {
  const objectif = r.objectif ?? OBJECTIF[r.ambition] ?? 5000;
  const prix = PRIX_CLIENT[r.audience ?? ""] ?? 25;
  const clients = Math.ceil(objectif / prix);
  const interdits = new Set((r.refus ?? []).flatMap((x) => CANAUX_INTERDITS[x] ?? []).concat(r.budget === "zero" ? ["pub"] : []));
  const voulus = (r.canaux ?? []).filter((c) => !interdits.has(c));
  const canaux = (voulus.length ? voulus : ["bouche", "seo", "reseaux", "prospection", "pub"].filter((c) => !interdits.has(c))).slice(0, 3);
  const liste = canaux.length ? canaux : ["bouche"];
  const parts = liste.map((c, k) => [c, k === 0 ? clients - Math.floor(clients / liste.length) * (liste.length - 1) : Math.floor(clients / liste.length)]);
  const audessus = ap?.au_dessus;
  // Un conseil quand l'objectif est grand pour le temps ou le délai choisis (sans jamais décourager)
  const conseil = objectif >= 7000 && r.temps === "peu" ? `Conseil : avec moins de 5 heures par semaine, vise d'abord ${Math.min(2000, objectif).toLocaleString("fr-FR")} € par mois, puis monte en puissance quand ton SaaS tourne.`
    : objectif >= 7000 && r.delai === "mois" ? "Conseil : vise ton premier client dans le mois, et ce montant sur la durée. Les plus beaux SaaS se construisent client après client."
    : null;
  return (
    <div className="land-in mx-auto mt-10 max-w-2xl">
      <div className="fx-halo rounded-3xl"><div className="rounded-3xl bg-white p-6 sm:p-10 text-center">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-accent-dark">Ton plan, calculé sur tes réponses</p>
        <p className="mt-3 text-[15px] text-ink-soft">Pour atteindre chaque mois</p>
        <p className="text-[48px] sm:text-[60px] font-black leading-none tracking-tight tnum fx-texte" style={HF}>{objectif.toLocaleString("fr-FR")} €</p>
        <p className="mt-3 text-[16px]">il te faut environ <b className="tnum">{clients.toLocaleString("fr-FR")} clients</b> à {prix} € par mois{r.audience === "B2B" ? ", le prix courant d'un outil pour les pros" : r.audience === "B2C" ? ", le prix courant d'une appli grand public" : ""}.</p>
        <div className="mt-8 space-y-3 text-left">{parts.map(([c, n]) => (
          <div key={c} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14.5px] sm:flex-nowrap">
            <span className="min-w-0 flex-1 font-semibold sm:w-44 sm:flex-none sm:shrink-0">{NOM_CANAL[c] ?? c}</span>
            <span className="relative order-last h-2.5 w-full rounded-full bg-paper sm:order-none sm:w-auto sm:flex-1"><span className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-accent to-[#9B6BFF]" style={{ width: `${Math.max(8, (n / clients) * 100)}%` }} /></span>
            <b className="shrink-0 text-right tnum sm:w-24">{n.toLocaleString("fr-FR")} clients</b>
          </div>
        ))}</div>
        {!voulus.length && <p className="mt-3 text-[12.5px] text-ink-faint">Tirés des façons de trouver des clients que tu n'as pas refusées.</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-[12.5px]">{[
          r.delai && `Premier client visé : ${{ mois: "dans le mois", trois: "d'ici 3 mois", six: "d'ici 6 mois" }[r.delai]}`,
          r.budget && (r.budget === "zero" ? "Sans publicité payante" : `Budget : ${{ petit: "jusqu'à 100 €", moyen: "100 à 500 €", gros: "plus de 500 €" }[r.budget]} par mois`),
          r.langue && `Vendu ${{ fr: "en français", en: "en anglais", deux: "en français et en anglais" }[r.langue]}`,
        ].filter(Boolean).map((x) => <span key={x} className="rounded-full border border-line bg-white px-3 py-1 text-ink-soft">{x}</span>)}</div>
        {ap?.n ? <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-[14px]">{audessus ? <><b className="tnum">{Number(audessus).toLocaleString("fr-FR")}</b> SaaS au revenu vérifié font déjà {objectif.toLocaleString("fr-FR")} € par mois ou plus, parmi les <b className="tnum">{Number(ap.n).toLocaleString("fr-FR")}</b> qui collent à ton profil. C'est possible.</> : <>Parmi les <b className="tnum">{Number(ap.n).toLocaleString("fr-FR")}</b> SaaS qui collent à ton profil, aucun n'atteint encore {objectif.toLocaleString("fr-FR")} € par mois. Une place à prendre : tu pourrais être le premier.</>}</p> : null}
        {conseil && <p className="mt-3 rounded-xl border border-accent/20 bg-accent-soft/40 px-4 py-3 text-[14px]">{conseil}</p>}
        <p className="mt-4 text-[12.5px] text-ink-faint">Un repère pour te fixer un cap, pas une promesse de revenus.</p>
        <button onClick={onSuite} className="fx-brille mt-8 w-full rounded-2xl bg-accent py-4 text-[16.5px] font-bold text-white shadow-[0_18px_40px_-18px_rgba(224,83,31,.8)] hover:bg-accent-dark">Voir mes SaaS à succès</button>
      </div></div>
    </div>
  );
}
const CLE_CHOIX = "bingoo-choix";
// « Lancer celui-ci » avant paiement : on garde le SaaS choisi (son rang) et on file au paiement de la formule Essentiel
async function lancerApresPaiement({ periode, invite, ws, nav }) {
  if (invite) return demanderCompte("Crée ton compte : tu arrives ensuite directement au paiement, et ton SaaS s'ouvre dès qu'il est reçu.");
  try { const { url } = await fn("billing-checkout", { workspace_id: ws.id, plan: "entrepreneur", periode: "mois", retour: "revelation" }); if (url) { window.location.href = url; return; } } catch { /* paiement pas encore ouvert : on passe par la page Abonnement */ }
  nav(`/abonnement?formule=entrepreneur&periode=mois`);
}
const Cadenas = ({ className = "h-3.5 w-3.5" }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
// Avant paiement : les SaaS à succès qui collent aux réponses, avec leurs vrais chiffres, mais sans leur nom ni ce qui permet de les reproduire.
// Le serveur n'envoie ni nom, ni domaine tant que rien n'est payé ; ce qu'il fait et pour qui sont réécrits sans marque.
function CarteFloutee({ x, k, paysVise, onLancer, busy }) {
  const t = tendanceDe(x.croissance);
  return (
    <div className="fx-spot flex flex-col rounded-2xl border border-line bg-white p-4 sm:p-5 transition hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(21,23,42,.45)]">
      <div className="flex items-start gap-3">
        <span className="h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br from-accent-soft to-[#E9E1FF] blur-[3px]" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="select-none font-bold text-[15.5px] blur-[6px]" aria-hidden>{["Saasify Pro", "Bookeasy", "Flowmate", "Clientio", "Postwise", "Invoicely"][k % 6]}</p>
          <p className="mt-0.5 truncate text-[12.5px] text-ink-faint">{x.categorie}</p>{x.pays && x.pays !== "??" && <p className="truncate text-[12px] text-ink-faint">Origine : {drapeau(x.pays)} {PAYS[x.pays] ?? x.pays}</p>}
        </div>
        <div className="text-right"><p className="font-black text-[16px] leading-tight tnum">{dollar(x.mrr)}</p><p className="text-[11px] text-ink-faint">par mois, vérifié</p></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {t && <span className={cx("rounded-full px-2.5 py-1 text-[12px] font-semibold", t[2])}>{t[1]}{x.croissance != null ? ` · ${pct30(x.croissance)} en 30 j` : ""}</span>}
        {x.sans_local && <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent-dark">Pas d'équivalent en français</span>}
        {x.local && <span className="rounded-full bg-[#E4ECFB] px-2.5 py-1 text-[12px] font-semibold text-[#2B59C3]">Marche déjà sur ton continent</span>}
      </div>
      {/* Juste de quoi avoir envie : ce qu'il fait, en deux lignes. Le reste (nom, fiche, comment il trouve ses clients) après paiement. */}
      {x.fait
        ? <p className="mt-3 text-[13.5px] leading-snug text-ink line-clamp-2" lang={x.fr ? "fr" : undefined}>{x.fait}</p>
        : <p className="mt-3 h-[38px] select-none text-[13px] leading-snug text-ink-soft blur-[5px]" aria-hidden>Un logiciel simple qui aide ses clients à gagner du temps chaque semaine, avec un prix clair.</p>}
      <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-paper px-3 py-1.5 text-[12.5px] font-semibold text-ink-soft"><Cadenas />Son nom et ta version après paiement</p>
      <button onClick={() => onLancer(x.rang ?? k, x.ref)} disabled={busy} className="fx-brille mt-4 rounded-xl bg-accent py-3 text-[14.5px] font-bold text-white hover:bg-accent-dark disabled:opacity-60">Lancer celui-ci</button>
    </div>
  );
}
// Le n°1 en clair avant paiement : la preuve que c'est réel, et ce que Bingoo! en ferait pour toi
function CarteClaire({ x, onLancer, busy }) {
  const t = tendanceDe(x.croissance);
  return (
    <div className="fx-halo rounded-3xl"><div className="rounded-3xl bg-white p-5 sm:p-7">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-good/10 px-3 py-1 text-[12px] font-bold uppercase tracking-wide text-good"><span className="h-1.5 w-1.5 rounded-full bg-good" />N°1 · débloqué pour toi</p>
      <div className="mt-4 flex flex-wrap items-start gap-4">
        <CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="w-14 h-14 shrink-0" pad="p-2" />
        <div className="min-w-0 flex-1"><p className="text-[22px] sm:text-[26px] font-black leading-tight [overflow-wrap:anywhere]" style={HF}>{x.nom}</p><p className="text-[13.5px] text-ink-soft">{x.categorie} · <a href={`https://${x.domaine}`} target="_blank" rel="noopener noreferrer" className="underline">{x.domaine}</a>{x.pays && x.pays !== "??" ? ` · ${drapeau(x.pays)} ${PAYS[x.pays] ?? x.pays}` : ""}</p></div>
        <div className="basis-full sm:basis-auto flex items-baseline gap-2 sm:block sm:text-right"><p className="text-[28px] font-black leading-none tnum whitespace-nowrap" style={HF}>{dollar(x.mrr)}</p><p className="text-[12px] text-ink-faint">par mois, vérifié</p></div>
      </div>
      {x.fait && <p className="mt-3 text-[15px] text-ink" lang={x.fr ? "fr" : undefined}>{x.fait}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {t && <span className={cx("rounded-full px-2.5 py-1 text-[12px] font-semibold", t[2])}>{t[1]}{x.croissance != null ? ` · ${pct30(x.croissance)} en 30 j` : ""}</span>}
        {x.rang_web && <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink-soft">Trafic : N° {Number(x.rang_web).toLocaleString("fr-FR")} mondial</span>}
        {x.sans_local && <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent-dark">Pas d'équivalent en français</span>}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-line p-3">
        <div className="flex min-w-0 flex-col items-start gap-1.5"><span className="grid h-11 w-11 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-full border-[3px] border-accent text-[16px] font-black tnum" style={HF}>{x.copiable != null ? Math.max(1, Math.min(10, Math.round(10 - x.copiable / 10))) : "–"}</span><span className="text-[11px] font-bold uppercase leading-tight tracking-wide text-ink-faint">Difficulté<br /><span className="normal-case font-normal">sur 10</span></span></div>
        <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wide text-ink-faint">Trafic</p><p className="mt-1 text-[15px] font-black tnum" style={HF}>{x.rang_web ? `N° ${Number(x.rang_web).toLocaleString("fr-FR")}` : "faible"}</p><p className="text-[11px] text-ink-faint">mondial</p></div>
        <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wide text-ink-faint"><span className="sm:hidden">Revenu</span><span className="hidden sm:inline">Revenu mensuel</span></p>{Array.isArray(x.courbe) && x.courbe.length > 2 ? <Sparkline pts={x.courbe.filter((p) => p.m !== new Date().toISOString().slice(0, 7)).slice(-8).map((p) => ({ n: Number(p.v) || 0 }))} h={34} /> : <p className="mt-1 text-[15px] font-black tnum" style={HF}>{dollar(x.mrr)}</p>}</div>
      </div>
      <LancerCout s={x} className="mt-3" />
      <button onClick={() => onLancer(0, x.ref)} disabled={busy} className="fx-brille mt-5 w-full sm:w-auto rounded-xl bg-accent px-7 py-3.5 text-[15.5px] font-bold text-white hover:bg-accent-dark disabled:opacity-60">Lancer ma version de {x.nom}</button>
    </div></div>
  );
}
function CarteVerrouillee({ x, k, onLancer, busy, className }) {
  return (
    <div className={cx("relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white p-5", className)}>
      <p className="w-fit rounded-md border border-line px-2 py-0.5 text-[11.5px] font-bold">N°{(x.rang ?? k) + 1}</p>
      <div className="mt-3 flex items-center gap-3"><span className="h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br from-accent-soft to-[#E9E1FF] blur-[2px]" aria-hidden /><div className="min-w-0 flex-1"><p className="select-none font-bold text-[16px] blur-[6px]" aria-hidden>{["Saasify Pro", "Bookeasy", "Flowmate", "Clientio", "Postwise", "Invoicely"][k % 6]}</p><p className="truncate text-[12.5px] text-ink-faint">{x.categorie}</p></div></div>
      {x.fait && <p className="mt-3 text-[13.5px] leading-snug text-ink-soft line-clamp-3" lang={x.fr ? "fr" : undefined}>{x.fait}</p>}
      <div className="relative mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-line p-3">
        <div className="blur-[5px]" aria-hidden><p className="text-[11px] font-bold uppercase text-ink-faint">Trafic</p><Sparkline pts={[3, 4, 3, 6, 7, 9].map((n) => ({ n }))} h={30} /></div>
        <div className="blur-[5px]" aria-hidden><p className="text-[11px] font-bold uppercase text-ink-faint">Revenu</p><Sparkline pts={[2, 3, 5, 4, 7, 8].map((n) => ({ n }))} h={30} /></div>
        <button onClick={() => onLancer(x.rang ?? k, x.ref)} disabled={busy} className="absolute inset-0 m-auto flex h-fit w-fit items-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-[13.5px] font-bold text-white shadow-lg"><Cadenas />Débloque pour voir</button>
      </div>
      <p className="mt-3 text-[13px] font-semibold text-ink-soft">Revenu vérifié : <span className="select-none blur-[5px]" aria-hidden>{dollar(Math.round(Number(x.mrr || 9000) * 1.37))}</span> / mois</p>
    </div>
  );
}
function Debloquer({ total, tendance, mediane, invite, r }) {
  const nav = useNavigate();
  const { ws } = useWs();
  const [liste, setListe] = useState(undefined);
  const [n, setN] = useState(9);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setListe(undefined); supabase.rpc("saas_pour_moi_floute", { p: paramsDe(r) }).then(({ data, error }) => setListe(error ? null : (data ?? []))); }, [r.etape]); // eslint-disable-line react-hooks/exhaustive-deps
  const { fondateur: prixFondateur, periodes } = useFormules();
  const [choix, setChoix] = useState(null); // rang du SaaS choisi : on montre les formules
  const lancer = (rang, ref) => { try { localStorage.setItem(CLE_CHOIX, JSON.stringify({ rang, ref: ref ?? null })); } catch { /* stockage indisponible */ } setChoix(rang); setTimeout(() => document.getElementById("formules")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const payer = async (periode) => { setBusy(periode); try { await lancerApresPaiement({ periode, invite, ws, nav }); } finally { setBusy(false); } };
  const debloquer = () => lancer(0);
  const formules = choix !== null && (
    <section id="formules" className="land-in mt-10 scroll-mt-6 rounded-3xl bg-white p-5 sm:p-8 shadow-[0_40px_90px_-50px_rgba(21,23,42,.5)] ring-1 ring-black/[.06]">
      <p className="text-[13px] font-semibold text-accent-dark">Ton plan est prêt</p>
      <h2 className="mt-1 text-[26px] sm:text-[32px] font-black leading-tight" style={HF}>Choisis ta formule et lance ton SaaS</h2>
      <p className="mt-1.5 mb-6 text-[14.5px] text-ink-soft">Son nom, sa fiche et ta version s'affichent dès le paiement reçu, et Bingoo! commence à le construire.</p>
      <ChoixFormule periodes={periodes} fondateur={prixFondateur} busy={busy} onChoisir={payer} />
    </section>
  );
  const bandeau = (
    <div className="mt-8 fx-halo rounded-3xl"><div className="rounded-3xl bg-white p-5 sm:p-7 flex flex-wrap items-center gap-5">
      <div className="flex-1 min-w-[260px]">
        <h2 className="text-[22px] sm:text-[26px] font-black leading-tight" style={HF}>Tes SaaS à succès, prêts à être lancés</h2>
        <p className="mt-1.5 text-[14.5px] text-ink-soft">{total ? <>Bingoo! a trouvé <b className="text-ink">{Number(total).toLocaleString("fr-FR")}</b> SaaS au revenu vérifié qui collent à tes réponses{tendance ? <>, dont <b className="text-ink">{Number(tendance).toLocaleString("fr-FR")}</b> en tendance</> : null}{mediane ? <>, revenu médian {dollar(mediane)} par mois</> : null}. </> : null}Leur nom, leur fiche, ta version, ton plan et tes premiers clients s'affichent dès ton paiement reçu.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => (invite ? demanderCompte("Crée ton compte gratuit pour explorer les SaaS qui marchent.") : nav("/explorer"))} className="rounded-xl border border-line bg-white px-5 py-3.5 font-bold hover:border-ink">Explorer gratuitement</button>
        <button onClick={debloquer} disabled={busy} className="fx-brille rounded-xl bg-accent text-white px-6 py-3.5 font-bold hover:bg-accent-dark disabled:opacity-60">{liste?.length > 1 ? (Math.max(liste.length, Number(total || 0)) - 1 > 1 ? `Débloquer les ${Math.max(liste.length, Number(total || 0)) - 1} autres` : "Débloquer l'autre") : "Débloquer mes résultats"}</button>
      </div>
    </div></div>
  );
  if (liste === undefined) return <div className="py-16 grid place-items-center"><Spinner /></div>;
  const elargi = liste?.length && (r.secteurs ?? []).length > 0 && !liste.some((x) => (r.secteurs ?? []).includes(x.categorie));
  if (liste?.length) return (
    <>
      {elargi && <p className="mt-6 rounded-2xl bg-paper px-4 py-3 text-center text-[14px] text-ink-soft">Aucun SaaS de {(r.secteurs ?? []).length > 1 ? "tes secteurs" : `« ${r.secteurs[0]} »`} ne coche encore toutes tes réponses : voici les plus proches dans d'autres secteurs.</p>}
      {liste[0]?.clair ? (
        <>
          <div className="mt-8 grid items-center gap-5 lg:grid-cols-[1fr_1.55fr_1fr]">
            {liste[1] ? <CarteVerrouillee x={liste[1]} k={1} onLancer={lancer} busy={busy} className="hidden lg:flex opacity-80 scale-[.96]" /> : <span />}
            <CarteClaire x={liste[0]} onLancer={lancer} busy={busy} />
            {liste[2] ? <CarteVerrouillee x={liste[2]} k={2} onLancer={lancer} busy={busy} className="hidden lg:flex opacity-80 scale-[.96]" /> : <span />}
          </div>
          {liste.length > 3 && <h2 className="mt-12 text-[22px] font-black" style={HF}>Les {Math.max(liste.length, Number(total || 0)) - 1} autres, prêts à être débloqués</h2>}
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{liste.slice(1, n).map((x, k) => <CarteVerrouillee key={x.rang ?? k} x={x} k={k + 1} onLancer={lancer} busy={busy} className={k < 2 ? "lg:hidden" : ""} />)}</div>
          <div className="h-24" />
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 px-4 py-3 backdrop-blur">
            <div className="mx-auto flex max-w-3xl gap-3">
              <button onClick={() => (invite ? demanderCompte("Crée ton compte gratuit pour explorer les SaaS qui marchent.") : nav("/explorer"))} className="flex-1 rounded-2xl border border-line bg-white py-3.5 text-[15px] font-bold hover:border-ink">Explorer gratuitement</button>
              <button onClick={debloquer} disabled={busy} className="fx-brille flex-[2] rounded-2xl bg-accent py-3.5 text-[15.5px] font-bold text-white hover:bg-accent-dark disabled:opacity-60"><span className="inline-flex items-center gap-2"><Cadenas />{Math.max(liste.length, Number(total || 0)) - 1 > 1 ? `Débloquer les ${Math.max(liste.length, Number(total || 0)) - 1} autres` : "Débloquer l'autre"}</span></button>
            </div>
          </div>
        </>
      ) : <>
      {bandeau}
      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{liste.slice(0, n).map((x, k) => <CarteFloutee key={x.rang ?? k} x={x} k={k} paysVise={r.pays} onLancer={lancer} busy={busy} />)}</div>
      </>}
      {formules}
      {liste.length > n && <div className="mt-6 text-center"><button onClick={() => setN(n + 9)} className="rounded-xl border border-line bg-white px-5 py-2.5 text-[14px] font-semibold hover:border-ink-faint">Voir {Math.min(9, liste.length - n)} SaaS de plus</button></div>}
      <ResultatsBingoo className="mt-8" />
    </>
  );
  // Rien à montrer : on le dit franchement, sans fausses cartes ni bouton de paiement
  return (
    <div className="mt-8 rounded-3xl border border-line bg-white p-6 sm:p-8 text-center">
      <p className="text-[20px] font-black" style={HF}>{liste === null ? "Tes résultats n'ont pas pu se charger." : "Aucun SaaS ne colle encore à toutes tes réponses."}</p>
      <p className="mx-auto mt-2 max-w-[520px] text-[15px] text-ink-soft">{liste === null ? "Recharge la page dans un instant : tes réponses sont gardées." : "Utilise « Changer mes réponses » en haut de la page : retire un secteur ou une façon de trouver tes clients, et Bingoo! cherche à nouveau."}</p>
      <button onClick={() => (liste === null ? window.location.reload() : window.scrollTo({ top: 0, behavior: "smooth" }))} className="mt-5 rounded-xl bg-ink px-6 py-3 font-bold text-white hover:bg-black">{liste === null ? "Recharger" : "Changer mes réponses"}</button>
    </div>
  );
}
// Les formules en vente et le prix fondateur (serveur), avec repli sur les valeurs locales
function useFormules() {
  const [f, setF] = useState({ fondateur: null, periodes: null });
  useEffect(() => { fn("plans").then((r) => setF({ fondateur: r.fondateur?.left > 0 ? r.fondateur.price : null, periodes: (r.plans ?? []).find((p) => p.key === "explorer_pro")?.periodes ?? null })).catch(() => {}); }, []);
  return f;
}
// Le paquet de sortie : tes 3 SaaS, chacun avec son angle (ta version), puis pour celui choisi :
// le plan sur 30 jours, tes 10 premiers clients (où les trouver, quoi leur dire, ton tableau) et le prompt pour ton Claude
const lienLancer = (s, a) => `/explorer/lancer?d=${s.domaine}&angle=${a.type}${a.type === "metier" ? `&m=${encodeURIComponent(a.metier)}` : ""}`;
function Paquet({ res, r }) {
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const [forces, setForces] = useState({});
  const [prompt, setPrompt] = useState(false);
  const [copie, setCopie] = useState(false);
  useEffect(() => { finirGuide(); window.dispatchEvent(new CustomEvent("bingoo-etape", { detail: 2 })); }, []);
  const s = res[Math.min(i, res.length - 1)];
  const [metierLibre, setMetierLibre] = useState(r.metier ?? "");
  const rr = { ...r, metier: metierLibre };
  const a = angleDe(s, rr, forces[s.domaine]);
  const p = plan30(s, rr, a);
  const texte = `${promptClaude(s, r)}\n\nL'angle de ma version : ${a.titre}. ${a.brief}`;
  const copier = () => { navigator.clipboard?.writeText(texte).then(() => { setCopie(true); setTimeout(() => setCopie(false), 2000); }); };
  return (
    <>
      <div className="mt-6 grid md:grid-cols-3 gap-4">{res.slice(0, 3).map((x, k) => <CartePourToi key={x.domaine} x={x} r={rr} force={forces[x.domaine]} grand premier={k === i} onChoisir={() => setI(k)} choisi={k === i} />)}</div>
      <section className="mt-8 rounded-3xl border-2 border-ink bg-white p-5 sm:p-7">
        <p className="text-[13px] font-semibold text-accent-dark">Ta version</p>
        <h2 className="mt-1 text-[24px] sm:text-[30px] font-black leading-tight" style={HF}>{a.titre}</h2>
        <p className="mt-2 text-[15px] text-ink-soft max-w-3xl">{a.phrase}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-ink-faint">Un autre angle ?</span>
          {ANGLES.map(([k, l]) => <button key={k} onClick={() => setForces({ ...forces, [s.domaine]: k })} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-medium", a.type === k ? "bg-ink text-white border-ink" : "bg-white border-line hover:border-ink-faint")}>{l}</button>)}
          {a.type === "metier" && <input value={metierLibre} onChange={(e) => setMetierLibre(e.target.value.slice(0, 60))} placeholder="Quel métier ?" className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] outline-none focus:border-ink w-44" />}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={() => nav(lienLancer(s, a))} className="rounded-xl bg-accent text-white px-6 py-3.5 font-bold hover:bg-accent-dark">Bingoo! construit ma version</button>
          <button onClick={() => nav(`/explorer/connecteur?domaine=${encodeURIComponent(s.domaine)}&nom=${encodeURIComponent(s.nom ?? s.domaine)}`)} className="rounded-xl border border-ink/15 bg-white px-6 py-3.5 font-bold hover:border-ink/40">Le faire avec ChatGPT ou Claude</button>
        </div>
      </section>
      <CommentIlSeFaitConnaitre s={s} />
      <section className="mt-6 rounded-3xl border border-line bg-white overflow-hidden">
        <div className="px-5 sm:px-7 pt-6 pb-4 border-b border-line">
          <h2 className="text-[22px] font-black leading-tight" style={HF}>Ton plan sur 30 jours</h2>
          <p className="text-[13.5px] text-ink-soft">{p.sesCanaux.length ? <>Tiré des canaux qu'utilise vraiment {s.nom} : <b className="text-ink">{p.sesCanaux.map(nomCanal).join(", ")}</b>.</> : <>Tiré des canaux qui marchent {a.type === "metier" ? `pour toucher ${a.les}` : "pour ce genre de SaaS"} : <b className="text-ink">{p.canaux.map(nomCanal).join(", ")}</b>.</>}{r.refus?.length ? " Sans ce que tu refuses de faire." : ""}</p>
        </div>
        <ol className="grid md:grid-cols-2">
          {p.semaines.map((w, k) => (
            <li key={w.titre} className={cx("px-5 sm:px-7 py-5 border-line", k % 2 === 0 && "md:border-r", k < 2 && "border-b")}>
              <p className="font-bold text-[15.5px]">{w.titre}</p>
              <ul className="mt-2 space-y-1.5 text-[13.5px] text-ink-soft">{w.actions.map((x) => <li key={x} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /><span>{x}</span></li>)}</ul>
            </li>
          ))}
        </ol>
      </section>
      <PremiersClients s={s} a={a} r={r} />
      <div className="mt-6 rounded-2xl border border-line bg-paper px-5 sm:px-7 py-4">
        <button onClick={() => setPrompt(!prompt)} className="text-[14px] font-semibold hover:underline">{prompt ? "Masquer" : "Tu préfères coder toi-même ? Voir le prompt à donner à ton Claude"}</button>
        {prompt && (
          <div className="mt-3">
            <pre className="whitespace-pre-wrap rounded-xl border border-line bg-white p-4 text-[12.5px] leading-relaxed max-h-80 overflow-auto">{texte}</pre>
            <button onClick={copier} className="mt-2 rounded-xl bg-ink text-white px-4 py-2 text-[13.5px] font-semibold">{copie ? "Prompt copié" : "Copier le prompt"}</button>
          </div>
        )}
      </div>
      {res.length > 3 && <><h2 className="mt-10 text-[19px] font-bold">Aussi pour toi</h2><div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{res.slice(3).map((x) => <CartePourToi key={x.domaine} x={x} r={rr} />)}</div></>}
    </>
  );
}

// Tes 10 premiers clients : la semaine à cocher, les prospects trouvés par Bingoo! (registre public des entreprises)
// avec leur suivi enregistré dans Bingoo!, les messages prêts à copier et les autres endroits où chercher
const ETATS = [["", "À contacter"], ["contacte", "Contacté"], ["repondu", "A répondu"], ["essai", "En essai"], ["payant", "Payant"], ["non", "Pas intéressé"]];
// Liens de recherche prêts : la personne n'a qu'à cliquer (sa ville ajoutée quand la recherche est locale)
const OU = {
  maps: ["Google Maps", (q, v) => `https://www.google.com/maps/search/${encodeURIComponent([q, v].filter(Boolean).join(" "))}`],
  pagesjaunes: ["Pages Jaunes", (q, v) => `https://www.pagesjaunes.fr/annuaire/chercherlespros?quoiqui=${encodeURIComponent(q)}&ou=${encodeURIComponent(v || "France")}`],
  google: ["Google", (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`],
  linkedin: ["LinkedIn", (q, v) => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent([q, v].filter(Boolean).join(" "))}`],
  facebook: ["Groupes Facebook", (q) => `https://www.facebook.com/search/groups/?q=${encodeURIComponent(q)}`],
  instagram: ["Instagram", (q) => `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(q)}`],
};
function QuiDemarcher({ cb, busy, ville, majVille, refaire, copier, copie }) {
  if (!cb) return <div className="py-10 grid place-items-center text-center"><Spinner /><p className="mt-3 text-[13.5px] text-ink-soft">{busy ? "Bingoo! prépare qui démarcher pour ton SaaS…" : "Tes cibles n'ont pas pu être préparées."}</p>{!busy && <button onClick={refaire} className="mt-3 rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold hover:border-ink">Réessayer</button>}</div>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[240px]">
          {cb.commencer && <p className="text-[15px]"><b>Par où commencer :</b> {cb.commencer}</p>}
          {cb.eviter && <p className="mt-1 text-[13.5px] text-ink-soft"><b>À éviter au début :</b> {cb.eviter}</p>}
        </div>
        <label className="text-[13px] text-ink-soft">Ta ville (pour les recherches locales)<input value={ville} onChange={(e) => majVille(e.target.value)} placeholder="ex. Lyon" className="mt-1 block w-48 rounded-xl border border-line bg-white px-3 py-2 text-[14px] text-ink" /></label>
      </div>
      <div className="grid lg:grid-cols-3 gap-3">
        {cb.cibles.map((c, i) => (
          <div key={i} className={cx("rounded-2xl border p-4 flex flex-col", i === 0 ? "border-accent bg-accent-soft/30" : "border-line bg-white")}>
            <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent-dark">{i === 0 ? "Cible n°1 · la plus facile" : `Cible n°${i + 1}`}</p>
            <p className="mt-1 text-[17px] font-black leading-snug" style={HF}>{c.qui.charAt(0).toUpperCase() + c.qui.slice(1)}</p>
            {c.combien && <p className="text-[12.5px] text-ink-faint">{c.combien}</p>}
            <p className="mt-2 text-[13.5px] text-ink-soft">{c.pourquoi}</p>
            <p className="mt-3 text-[12px] font-semibold text-ink-faint">OÙ LES TROUVER</p>
            <ul className="mt-1 space-y-1.5">{c.ou.map((o, k) => { const [nom, url] = OU[o.type] ?? OU.google; return <li key={k} className="text-[13px]"><a href={url(o.recherche, ville.trim())} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent-dark underline">{nom} : « {o.recherche}{["maps", "pagesjaunes", "linkedin"].includes(o.type) && ville.trim() ? ` ${ville.trim()}` : ""} » ↗</a><span className="block text-ink-soft">{o.texte}</span></li>; })}</ul>
            {c.accroche && <div className="mt-auto pt-3"><p className="text-[12px] font-semibold text-ink-faint">TA PREMIÈRE PHRASE</p><p className="mt-1 rounded-xl bg-paper px-3 py-2 text-[13.5px]">« {c.accroche} »</p><button onClick={() => copier(c.accroche, `acc${i}`)} className="mt-1.5 text-[12.5px] font-semibold underline">{copie === `acc${i}` ? "Copié ✓" : "Copier"}</button></div>}
          </div>
        ))}
      </div>
      {cb.reseaux?.length > 0 && (
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="font-bold text-[15px]">Les réseaux du métier</p>
          <ul className="mt-2 grid sm:grid-cols-2 gap-2">{cb.reseaux.map((x, i) => <li key={i} className="text-[13.5px]"><a href={OU.google[1](x.nom)} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{x.nom} ↗</a><span className="text-ink-faint"> · {x.type}</span><span className="block text-ink-soft">{x.comment}</span></li>)}</ul>
        </div>
      )}
      <p className="text-[12px] text-ink-faint">Préparé par Bingoo! pour ton SaaS. Vérifie les noms avant de les citer. <button onClick={refaire} disabled={busy} className="underline disabled:opacity-50">{busy ? "En cours…" : "Proposer d'autres cibles"}</button></p>
    </div>
  );
}

export function PremiersClients({ s, a, r, app }) {
  const { ws } = useWs();
  const toast = useToast();
  const lienSaas = app ? lienApp(app.slug, app.domaine_statut === "ok" ? app.domaine : null) : null;
  const kit = app ? kitDiffusion(s, a, r, app, lienSaas) : null;
  const pc0 = premiersClients(s, a, r);
  // SaaS construit : les messages sont déjà remplis (nom, prix, lien suivi par canal) ; sinon les modèles à crochets
  const pc = kit ? { ...pc0, messages: kit.messages } : pc0;
  // Le budget du fondateur décide des méthodes proposées (0 € : seulement les méthodes gratuites)
  const [budget, setBudget] = useState(() => { try { return localStorage.getItem("bingoo-budget") ?? ((r?.refus ?? []).includes("pub") ? "zero" : "zero"); } catch { return "zero"; } });
  const choisirBudget = (b) => { setBudget(b); try { localStorage.setItem("bingoo-budget", b); } catch { /* stockage indisponible */ } };
  const meth = methodesAcquisition(s, a, r, app, budget);
  const [onglet, setOnglet] = useState("qui");
  // Qui démarcher : préparé une fois pour ce SaaS (cibles, où les trouver, quoi leur dire), avec les liens de recherche sur ta ville
  const [cb, setCb] = useState(null);
  const [cbBusy, setCbBusy] = useState(false);
  const [ville, setVille] = useState(() => { try { return localStorage.getItem("bingoo-ville") ?? ""; } catch { return ""; } });
  const majVille = (v) => { setVille(v); try { localStorage.setItem("bingoo-ville", v); } catch { /* stockage indisponible */ } };
  const chargerCibles = async (refaire = false) => {
    setCbBusy(true);
    try { setCb(await fn("r/saas-cibles", { workspace_id: ws.id, domaine: s.domaine, angle: a.brief, ...(refaire ? { refaire: true } : {}) })); }
    // Préparation automatique à l'affichage : un échec (IA en pause) ne s'affiche pas en erreur, la section reste simplement à préparer
    catch (err) { if (refaire) toast(err.message, "bad"); } finally { setCbBusy(false); }
  };
  useEffect(() => { setCb(null); chargerCibles(); }, [s.domaine, ws.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const semaine = semaineClients(s, a, r, cb);
  const cleJ = `bingoo-semaine-${s.domaine}`;
  const [faits, setFaits] = useState(() => { try { return JSON.parse(localStorage.getItem(cleJ) ?? "[]"); } catch { return []; } });
  useEffect(() => { try { setFaits(JSON.parse(localStorage.getItem(cleJ) ?? "[]")); } catch { setFaits([]); } }, [cleJ]);
  const cocher = (k) => { const n = faits.includes(k) ? faits.filter((x) => x !== k) : [...faits, k]; setFaits(n); try { localStorage.setItem(cleJ, JSON.stringify(n)); } catch { /* stockage indisponible */ } };
  const [copie, setCopie] = useState(null);
  const copier = (t, k) => navigator.clipboard?.writeText(t).then(() => { setCopie(k); setTimeout(() => setCopie(null), 2000); });
  // La semaine démarrée (et l'e-mail de chaque matin)
  const [lanc, setLanc] = useState(undefined);
  const [mails, setMails] = useState(true);
  useEffect(() => { supabase.from("saas_lancements").select("id, debut, emails").eq("workspace_id", ws.id).eq("domaine", s.domaine).maybeSingle().then(({ data }) => setLanc(data ?? null)); }, [s.domaine, ws.id]);
  const jourDe = (l) => l ? Math.floor((new Date(new Date().toDateString()) - new Date(`${l.debut}T00:00:00`)) / 86400000) + 1 : 0;
  const jour = jourDe(lanc);
  const demarrer = async () => {
    const { data, error } = await supabase.from("saas_lancements").upsert({ workspace_id: ws.id, domaine: s.domaine, titre: a.titre, etapes: semaine, emails: mails, debut: new Date().toLocaleDateString("en-CA"), dernier_envoi: 0 }, { onConflict: "workspace_id,domaine" }).select("id, debut, emails").single();
    if (error) toast(error.message, "bad"); else { setLanc(data); toast(mails ? "C'est parti : l'étape du jour t'attend chaque matin dans ta boîte mail" : "C'est parti : jour 1 aujourd'hui", "good"); }
  };
  const basculerMails = async (v) => { setLanc({ ...lanc, emails: v }); await supabase.from("saas_lancements").update({ emails: v }).eq("id", lanc.id); };
  // Prospects enregistrés pour cette version
  const [pros, setPros] = useState(null);
  const [dep, setDep] = useState(() => { try { return localStorage.getItem("bingoo-departement") ?? ""; } catch { return ""; } });
  const [busy, setBusy] = useState(false);
  const [ajout, setAjout] = useState("");
  const charger = () => supabase.from("saas_prospects_lancement").select("id, nom, ville, dirigeant, prenom, depuis, maps, etat, maj").eq("workspace_id", ws.id).eq("domaine", s.domaine).order("created_at").then(({ data }) => setPros(data ?? []));
  useEffect(() => { charger(); }, [s.domaine, ws.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const trouver = async (e) => {
    e?.preventDefault();
    try { localStorage.setItem("bingoo-departement", dep.trim()); } catch { /* stockage indisponible */ }
    setBusy(true);
    try {
      const x = await fn("r/saas-prospects", { workspace_id: ws.id, domaine: s.domaine, metier: a.type === "metier" ? a.metier : null, categorie: s.categorie, departement: dep.trim() });
      toast(x.trouves ? `${x.trouves} prospects trouvés : ${x.cible}, département ${x.departement}` : "Aucun établissement trouvé : essaie un département voisin", x.trouves ? "good" : "bad");
      await charger();
    } catch (err) { toast(err.message, "bad"); } finally { setBusy(false); }
  };
  const etat = async (id, v) => { setPros(pros.map((p) => (p.id === id ? { ...p, etat: v } : p))); await supabase.from("saas_prospects_lancement").update({ etat: v, maj: new Date().toISOString() }).eq("id", id); };
  const ajouter = async (e) => { e.preventDefault(); if (!ajout.trim()) return; await supabase.from("saas_prospects_lancement").insert({ workspace_id: ws.id, domaine: s.domaine, siret: `manuel-${Date.now()}`, nom: ajout.trim().slice(0, 80) }); setAjout(""); charger(); };
  const premier = (pc.messages[0] ?? ["", ""])[1];
  const relanceTxt = (pc.messages.find(([t]) => /^Relance/.test(t)) ?? ["", ""])[1];
  const pour = (txt, p) => txt.replace("[prénom]", p.prenom ?? "").replace(/Bonjour ,/g, "Bonjour,").replace(/^Objet : .*\n\n/, "");
  const messagePour = (p) => pour(premier, p);
  // À relancer : contacté il y a 4 jours ou plus, sans réponse
  const aRelancer = (p) => p.etat === "contacte" && p.maj && Date.now() - new Date(p.maj).getTime() >= 4 * 86400000;
  const nRelance = (pros ?? []).filter(aRelancer).length;
  const mailto = (txt) => { const m = /^Objet : (.*)\n\n([\s\S]*)$/.exec(txt); return `mailto:?subject=${encodeURIComponent(m ? m[1] : "")}&body=${encodeURIComponent(m ? m[2] : txt)}`; };
  const payants = (pros ?? []).filter((x) => x.etat === "payant").length;
  const contactes = (pros ?? []).filter((x) => x.etat && x.etat !== "").length;
  const cibleTxt = a.type === "metier" ? a.les : "tes clients";
  // Les prospects trouvés pour toi : formules 3 mois et 12 mois (les messages, les groupes et le plan restent ouverts à tous)
  // 30 nov. 2026 : compris dans Essentiel et Pro, au mois comme à l'année (la durée « 3 mois » n'existe plus)
  const verrou = false;
  return (
    <section className="mt-6 rounded-3xl border border-line bg-white overflow-hidden">
      <div className="px-5 sm:px-7 pt-6 pb-4 border-b border-line flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[220px]">
          <h2 className="text-[22px] font-black leading-tight" style={HF}>Ton plan pour tes 10 premiers clients</h2>
          <p className="text-[13.5px] text-ink-soft">Un jour, une étape, dès que ta version est en ligne : tu n'attends pas qu'elle soit parfaite.</p>
        </div>
        <div className="text-right"><p className="text-[28px] font-black tnum leading-none" style={HF}>{payants}<span className="text-ink-faint text-[18px]"> / 10</span></p><p className="text-[12px] text-ink-faint">clients payants</p></div>
      </div>
      <div className="px-5 sm:px-7 pt-4 flex gap-4 overflow-x-auto border-b border-line text-[14px]">
        {[["qui", "Qui démarcher"], ["semaine", `Ta semaine (${faits.length}/7)`], ["methodes", "Les méthodes"], ["prospects", `Tes prospects${pros?.length ? ` (${contactes}/${pros.length})` : ""}${nRelance ? ` · ${nRelance} à relancer` : ""}`], ["dire", "Quoi leur dire"], ...(kit ? [["groupes", "Groupes et réseaux"]] : []), ["ou", "Où chercher encore"]].map(([k, l]) => <button key={k} onClick={() => setOnglet(k)} className={cx("shrink-0 pb-2.5 -mb-px border-b-2 font-semibold whitespace-nowrap", onglet === k ? "border-accent text-ink" : "border-transparent text-ink-soft hover:text-ink")}>{l}</button>)}
      </div>
      <div className="px-5 sm:px-7 py-5">
        {onglet === "qui" && <QuiDemarcher cb={cb} busy={cbBusy} ville={ville} majVille={majVille} refaire={() => chargerCibles(true)} copier={copier} copie={copie} />}
        {onglet === "semaine" && lanc !== undefined && (
          <div className="mb-4 rounded-2xl bg-paper border border-line p-4 flex flex-wrap items-center gap-3">
            {!lanc ? (
              <>
                <div className="flex-1 min-w-[220px]"><p className="font-semibold text-[14.5px]">Prêt à commencer ta semaine ?</p><p className="text-[12.5px] text-ink-soft">Bingoo! t'envoie chaque matin l'étape du jour, avec où tu en es.</p></div>
                <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={mails} onChange={(e) => setMails(e.target.checked)} className="h-4 w-4 accent-[#15803D]" />Recevoir l'étape chaque matin</label>
                <button onClick={demarrer} className="rounded-xl bg-accent text-white px-5 py-2.5 font-bold hover:bg-accent-dark">Commencer aujourd'hui</button>
              </>
            ) : (
              <>
                <div className="flex-1 min-w-[220px]"><p className="font-semibold text-[14.5px]">{jour > 7 ? "Ta semaine est terminée" : `Jour ${Math.max(1, jour)} sur 7`}{jour >= 1 && jour <= 7 ? ` : ${semaine[jour - 1]?.titre.toLowerCase()}` : ""}</p><p className="text-[12.5px] text-ink-soft">{jour > 7 ? "Fais le point dans « Tes prospects », puis recommence avec le canal qui a le mieux marché." : "Fais l'étape du jour et coche-la."}</p></div>
                <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={!!lanc.emails} onChange={(e) => basculerMails(e.target.checked)} className="h-4 w-4 accent-[#15803D]" />Recevoir l'étape chaque matin</label>
                {jour > 7 && <button onClick={demarrer} className="rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold hover:border-ink">Recommencer une semaine</button>}
              </>
            )}
          </div>
        )}
        {onglet === "semaine" && (
          <ol className="grid md:grid-cols-2 gap-3">{semaine.map((d, k) => {
            const fait = faits.includes(d.j);
            const auj = lanc && jour === k + 1;
            return (
              <li key={d.j} className={cx("rounded-2xl border p-4", fait ? "border-good bg-good/5" : auj ? "border-accent border-2" : "border-line")}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={fait} onChange={() => cocher(d.j)} className="h-5 w-5 accent-[#15803D]" />
                  <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-ink-faint">{d.j}</span>
                  <span className={cx("font-bold text-[15px]", fait && "line-through text-ink-soft")}>{d.titre}</span>
                </label>
                <ul className="mt-2 ml-8 space-y-1 text-[13.5px] text-ink-soft">{d.actions.map((x) => <li key={x}>{x}</li>)}</ul>
              </li>
            );
          })}</ol>
        )}
        {onglet === "prospects" && verrou && (
          <div className="rounded-2xl bg-paper border border-line p-5 flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[220px]"><p className="font-semibold text-[15px]">Les établissements qui ont le problème, trouvés pour toi</p><p className="mt-1 text-[13.5px] text-ink-soft">Jusqu'à 50 établissements de ton département avec le nom du dirigeant, ton suivi et les relances repérées : c'est dans les formules 3 mois et 12 mois.</p></div>
            <a href="#/abonnement" className="rounded-xl bg-accent px-5 py-3 font-bold text-white hover:bg-accent-dark">Passer à 3 mois</a>
          </div>
        )}
        {onglet === "prospects" && !verrou && (
          <div>
            <form onSubmit={trouver} className="flex flex-wrap items-end gap-2 rounded-2xl bg-paper border border-line p-4">
              <div className="flex-1 min-w-[220px]">
                <p className="font-semibold text-[14.5px]">Bingoo! trouve {cibleTxt} de ton département</p>
                <p className="text-[12.5px] text-ink-soft">Établissements en activité, tirés du registre public des entreprises, avec le nom du dirigeant quand il est publié.</p>
              </div>
              <input value={dep} onChange={(e) => setDep(e.target.value.slice(0, 3))} placeholder="Département (ex. 75)" className="w-44 rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-ink" />
              <button disabled={busy || !dep.trim()} className="rounded-xl bg-accent text-white px-5 py-2.5 font-bold hover:bg-accent-dark disabled:opacity-50">{busy ? "Recherche…" : pros?.length ? "En trouver d'autres" : "Trouver mes prospects"}</button>
            </form>
            {pros === null ? <div className="py-8 grid place-items-center"><Spinner /></div> : !pros.length ? (
              <p className="mt-4 text-[13.5px] text-ink-soft">{a.type === "metier" || ["Immobilier", "Commerce et restauration", "Santé", "BTP et artisans", "Éducation et formation", "E-commerce"].includes(s.categorie) ? "Indique ton département : Bingoo! te sort jusqu'à 50 établissements à contacter." : "Pour ce SaaS, choisis l'angle « Pour un métier » plus haut : Bingoo! saura alors quels établissements chercher."}</p>
            ) : (
              <>
                <div className="mt-4 h-2 rounded-full bg-line overflow-hidden"><div className="h-full bg-good transition-all" style={{ width: `${Math.min(100, payants * 10)}%` }} /></div>
                <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">{pros.map((p, k) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5">
                    <div className="flex-1 min-w-[180px]">
                      <p className="font-semibold text-[14px]">{p.nom}</p>
                      <p className="text-[12.5px] text-ink-faint">{[p.ville, p.dirigeant && `dirigé par ${p.dirigeant}`, p.depuis && `depuis ${p.depuis}`].filter(Boolean).join(" · ")}</p>
                    </div>
                    {aRelancer(p) && <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11.5px] font-bold text-[#78350F]">À relancer</span>}
                    {p.maps && <a href={p.maps} target="_blank" rel="noopener noreferrer" className="text-[12.5px] font-semibold text-accent-dark hover:underline">Site et téléphone</a>}
                    {aRelancer(p) && relanceTxt ? <button onClick={() => copier(pour(relanceTxt, p), `r${k}`)} className="rounded-lg border border-[#B45309] px-2.5 py-1 text-[12.5px] font-semibold text-[#78350F] hover:bg-[#FEF3C7]">{copie === `r${k}` ? "Copié" : "Copier la relance"}</button>
                      : <button onClick={() => copier(messagePour(p), `p${k}`)} className="rounded-lg border border-line px-2.5 py-1 text-[12.5px] font-semibold hover:border-ink">{copie === `p${k}` ? "Copié" : "Copier son message"}</button>}
                    <select value={p.etat} onChange={(e) => etat(p.id, e.target.value)} className={cx("rounded-lg border border-line px-2 py-1 text-[12.5px]", p.etat === "payant" && "bg-good text-white border-good", p.etat === "non" && "text-ink-faint")}>{ETATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  </li>
                ))}</ul>
              </>
            )}
            <form onSubmit={ajouter} className="mt-3 flex gap-2"><input value={ajout} onChange={(e) => setAjout(e.target.value)} placeholder="Ajouter quelqu'un que tu connais" className="flex-1 rounded-xl border border-line bg-white px-3 py-2 text-[13.5px] outline-none focus:border-ink" /><button className="rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold hover:border-ink">Ajouter</button></form>
            {(r.refus ?? []).includes("appeler") && <p className="mt-3 rounded-xl bg-accent-soft/60 px-3 py-2 text-[13px]">Tu as dit ne pas vouloir démarcher : garde cette liste pour repérer qui croiser dans les groupes et les salons, ou écris seulement à ceux qui t'inspirent.</p>}
            <p className="mt-2 text-[12px] text-ink-faint">Contacte les professionnels sur leur adresse professionnelle et retire tout de suite ceux qui ne veulent pas être recontactés.</p>
          </div>
        )}
        {onglet === "methodes" && (
          <div>
            <div className="rounded-2xl bg-paper border border-line p-4">
              <p className="font-semibold text-[14.5px]">Combien peux-tu mettre pour trouver tes clients ?</p>
              <div className="mt-3 grid sm:grid-cols-3 gap-2">{BUDGETS.map(([k, l, d]) => (
                <button key={k} onClick={() => choisirBudget(k)} className={cx("rounded-xl border-2 px-3 py-2.5 text-left transition", budget === k ? "border-accent bg-white" : "border-line bg-white/60 hover:border-ink-faint")}>
                  <p className="font-bold text-[14px]">{l}</p><p className="text-[12.5px] text-ink-soft">{d}</p>
                </button>
              ))}</div>
              <p className="mt-3 text-[13.5px] text-ink-soft">{meth.conseil}</p>
            </div>
            <ol className="mt-4 space-y-3">{meth.pour.map((m, k) => (
              <li key={m.k} className={cx("rounded-2xl border p-4", k < 2 ? "border-accent border-2" : "border-line")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="grid place-items-center h-7 w-7 shrink-0 rounded-full bg-accent-soft text-accent-dark text-[13px] font-bold">{k + 1}</span>
                  <p className="font-bold text-[16px]">{m.nom}</p>
                  {k < 2 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11.5px] font-bold text-white">Commence par celle-ci</span>}
                  <span className={cx("rounded-full px-2 py-0.5 text-[11.5px] font-semibold", m.cout === 0 ? "bg-good/10 text-good" : "bg-[#FEF3C7] text-[#78350F]")}>{m.cout === 0 ? "Gratuit" : m.cout === 1 ? "Petit budget" : "Budget pub"}</span>
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[11.5px] text-ink-soft">{m.delai}</span>
                  {m.modele && <span className="rounded-full bg-ink px-2 py-0.5 text-[11.5px] font-semibold text-white">{meth.modeleNom} l'utilise</span>}
                </div>
                <p className="mt-2 text-[13.5px] text-ink-soft">{m.pourquoi}</p>
                <ul className="mt-2 space-y-1 text-[13.5px]">{m.etapes.map((e) => <li key={e} className="flex gap-2"><span className="text-accent-dark">→</span><span>{e}</span></li>)}</ul>
                {(m.va || m.lien) && <div className="mt-3 flex flex-wrap gap-2">
                  {m.va && <button onClick={() => setOnglet(m.va === "groupes" && !kit ? "dire" : m.va)} className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] font-semibold hover:border-ink">{m.va === "groupes" ? "Mes groupes et mon post" : "Mes messages prêts"}</button>}
                  {m.lien && <a href={`#${m.lien[0]}`} className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] font-semibold hover:border-ink">{m.lien[1]}</a>}
                </div>}
              </li>
            ))}</ol>
            {meth.plusTard.length > 0 && (
              <div className="mt-4 rounded-2xl bg-paper border border-line p-4">
                <p className="font-semibold text-[14px]">Plus tard, quand tes premiers clients paieront</p>
                <p className="mt-1 text-[13px] text-ink-soft">{meth.plusTard.map((m) => m.nom).join(" · ")}. Pas besoin d'y penser maintenant : ce que tu encaisses avec les méthodes gratuites financera ces tests.</p>
              </div>
            )}
            {meth.refusees.length > 0 && <p className="mt-3 text-[13px] text-ink-soft">Mises de côté parce que tu as dit ne pas vouloir les faire : {meth.refusees.map((m) => m.nom.toLowerCase()).join(", ")}. Tu peux changer d'avis à tout moment dans ton parcours.</p>}
            <p className="mt-3 text-[12px] text-ink-faint">Aucune méthode ne garantit un résultat : teste, mesure avec tes liens suivis (?src=…), garde ce qui amène des inscrits.</p>
          </div>
        )}
        {onglet === "ou" && (
          <ol className="space-y-3">{pc.ou.map(([t, d], k) => (
            <li key={t} className="flex gap-3"><span className="grid place-items-center h-6 w-6 shrink-0 rounded-full bg-accent-soft text-accent-dark text-[12.5px] font-bold">{k + 1}</span><div><p className="font-semibold text-[14.5px]">{t}</p><p className="text-[13.5px] text-ink-soft">{d}</p></div></li>
          ))}</ol>
        )}
        {onglet === "dire" && (
          <div className="grid md:grid-cols-2 gap-3">{pc.messages.map(([t, m], k) => (
            <div key={t} className="rounded-2xl border border-line p-4 flex flex-col">
              <p className="font-semibold text-[14px]">{t}</p>
              <pre className="mt-2 flex-1 whitespace-pre-wrap font-sans text-[13px] text-ink-soft leading-relaxed">{m}</pre>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => copier(m, k)} className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] font-semibold hover:border-ink">{copie === k ? "Copié" : "Copier"}</button>
                {kit && /^Objet : /.test(m) && <a href={mailto(m)} className="rounded-lg bg-ink px-3 py-1.5 text-[12.5px] font-semibold text-white hover:opacity-90">Ouvrir dans ma messagerie</a>}
              </div>
            </div>
          ))}</div>
        )}
        {kit && onglet === "dire" && <p className="mt-3 text-[12.5px] text-ink-faint">Chaque lien porte sa source (?src=email, ?src=instagram…) : dans « Kit de lancement », tu vois quel canal t'amène des inscrits. Bingoo! n'envoie rien à ta place.</p>}
        {kit && onglet === "groupes" && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-paper border border-line p-4">
              <p className="font-semibold text-[14px]">Ton post, prêt à publier</p>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] text-ink-soft leading-relaxed">{(kit.messages.find(([t]) => /^Post/.test(t)) ?? ["", ""])[1]}</pre>
              <button onClick={() => copier((kit.messages.find(([t]) => /^Post/.test(t)) ?? ["", ""])[1], "post")} className="mt-3 rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] font-semibold hover:border-ink">{copie === "post" ? "Copié" : "Copier le post"}</button>
            </div>
            <div className="grid md:grid-cols-2 gap-3">{kit.groupes.map(([t, liens, conseil]) => (
              <div key={t} className="rounded-2xl border border-line p-4">
                <p className="font-semibold text-[14.5px]">{t}</p>
                <p className="mt-1 text-[13px] text-ink-soft">{conseil}</p>
                <div className="mt-2 flex flex-wrap gap-2">{liens.map(([m, u]) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line px-2.5 py-1 text-[12.5px] font-semibold hover:border-ink">Chercher « {m} » ↗</a>)}</div>
              </div>
            ))}</div>
            <p className="text-[12.5px] text-ink-faint">Lis les règles de chaque groupe avant de publier : beaucoup interdisent la pub directe, mais acceptent une question ou un retour d'expérience.</p>
          </div>
        )}
      </div>
    </section>
  );
}
// La tendance d'un SaaS : son revenu des 30 derniers jours (vérifié), en 4 semaines, et la variation sur 30 jours
const tendanceDe = (c) => c == null ? null : c >= 30 ? ["", "En pleine tendance", "text-[#B42318] bg-[#FEF3F2]"] : c >= 10 ? ["", "En hausse", "text-good bg-good/10"] : c < -10 ? ["", "En baisse", "text-ink-soft bg-paper"] : ["", "Stable", "text-ink-soft bg-paper"];
function Tendance({ x }) {
  const t = tendanceDe(x.croissance);
  const j = Array.isArray(x.jours) ? x.jours.map((d) => Number(d.v) || 0) : [];
  const sem = j.length >= 28 ? [0, 1, 2, 3].map((k) => j.slice(Math.max(0, j.length - 28 + k * 7), j.length - 28 + (k + 1) * 7).reduce((a, b) => a + b, 0)) : [];
  const max = Math.max(1, ...sem);
  if (!t) return null;
  return (
    <div className="mt-3 flex items-end justify-between gap-3">
      <span className={cx("rounded-full px-2.5 py-1 text-[12.5px] font-semibold", t[2])}>{t[1]}{x.croissance != null ? ` · ${x.croissance > 0 ? "+" : ""}${String(Math.round(x.croissance)).replace(".", ",")} % en 30 j` : ""}</span>
      {sem.length === 4 && <span className="flex items-end gap-1 h-7" title="Revenu vérifié, semaine par semaine (4 dernières semaines)">{sem.map((v, k) => <span key={k} className={cx("w-2.5 rounded-sm", k === 3 ? "bg-accent" : "bg-line")} style={{ height: `${Math.max(12, (v / max) * 100)}%` }} />)}</span>}
    </div>
  );
}
// Sa visibilité : trafic, autorité sur Google, canaux où il se montre et pub payante (déclarés au fondateur sur TrustMRR, ou pubs Meta relevées)
const PAYANTS = ["Google Ads", "Meta Ads", "TikTok Ads", "LinkedIn Ads", "X Ads", "YouTube Ads", "Influencers"];
const milliers = (n) => n >= 1000 ? `${String(Math.round(n / 100) / 10).replace(".", ",")} k` : String(Math.round(n));
function Visibilite({ x, court }) {
  const canaux = x.canaux ?? [];
  const pub = canaux.filter((c) => PAYANTS.includes(c));
  const morceaux = [
    x.visiteurs ? `${milliers(Number(x.visiteurs))} visites/mois` : null,
    x.autorite != null ? `Autorité Google ${Math.round(x.autorite)}/100` : null,
    pub.length || x.pubs_actives ? `Pub : ${x.pubs_actives ? `${x.pubs_actives} pubs Meta actives` : pub.slice(0, 2).map(nomCanal).join(", ")}` : canaux.length ? `Sans pub : ${canaux.filter((c) => !PAYANTS.includes(c)).slice(0, 2).map(nomCanal).join(", ")}` : null,
  ].filter(Boolean);
  if (!morceaux.length) return null;
  return court ? <p className="mt-2 text-[12.5px] text-ink-soft leading-relaxed">{morceaux.join(" · ")}</p> : null;
}
function CommentIlSeFaitConnaitre({ s }) {
  const canaux = s.canaux ?? [];
  const pub = canaux.filter((c) => PAYANTS.includes(c));
  const orga = canaux.filter((c) => !PAYANTS.includes(c));
  const tuiles = [
    ["Trafic", s.visiteurs ? `${milliers(Number(s.visiteurs))} visites par mois` : "Non publié", s.visiteurs && s.mrr ? `soit ${String(Math.round((s.mrr / s.visiteurs) * 100) / 100).replace(".", ",")} $ de revenu par visite` : ""],
    ["Visibilité sur Google", s.autorite != null ? `Autorité ${Math.round(s.autorite)}/100` : "Non mesurée", s.autorite != null ? (s.autorite < 20 ? "Faible : la place est à prendre sur Google" : s.autorite < 45 ? "Moyenne : battable avec du contenu régulier" : "Forte : difficile à dépasser sur Google") : ""],
    ["Pub payante", s.pubs_actives ? `${s.pubs_actives} pubs Meta actives` : pub.length ? pub.map(nomCanal).join(", ") : "Aucune déclarée", pub.length || s.pubs_actives ? "Il paie pour se montrer : regarde ses pubs pour t'en inspirer" : Number(s.croissance ?? s.crois) > 0 ? "Il grandit sans pub : tu peux faire pareil" : "Pas de pub repérée chez lui"],
    ["Ce qui marche sans payer", orga.length ? orga.slice(0, 4).map(nomCanal).join(", ") : "Non précisé", orga.length ? "Déclaré par le fondateur" : ""],
  ];
  return (
    <section className="mt-6 rounded-3xl border border-line bg-white p-5 sm:p-7">
      <h2 className="text-[22px] font-black leading-tight" style={HF}>Comment {s.nom} se fait connaître</h2>
      <p className="text-[13.5px] text-ink-soft">Sa visibilité, sa pub et ses canaux : fais pareil, là où il est faible tu passes devant.</p>
      <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{tuiles.map(([l, v, d]) => (
        <div key={l} className="rounded-2xl border border-line p-4"><p className="text-[12.5px] text-ink-faint">{l}</p><p className="mt-1 font-bold text-[15px]">{v}</p>{d && <p className="mt-1 text-[12.5px] text-ink-soft">{d}</p>}</div>
      ))}</div>
      <div className="mt-4 flex flex-wrap gap-2 text-[13px]">
        <a href={`https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=ALL&q=${encodeURIComponent(s.nom)}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-line px-3 py-2 font-semibold hover:border-ink">Voir ses pubs Facebook et Instagram</a>
        <a href={`https://adstransparency.google.com/?domain=${encodeURIComponent(s.domaine)}&region=anywhere`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-line px-3 py-2 font-semibold hover:border-ink">Voir ses pubs Google</a>
        <a href={`https://${s.domaine}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-line px-3 py-2 font-semibold hover:border-ink">Voir son site</a>
      </div>
    </section>
  );
}
function CartePourToi({ x, r, force, grand, premier, onChoisir, choisi }) {
  const nav0 = useNavigate();
  const { session } = useWs();
  const nav = (to) => estInvite(session) ? demanderCompte("Crée ton compte pour voir sa fiche et lancer ta version.") : nav0(to);
  const a = r ? angleDe(x, r, force) : null;
  return (
    <div className={cx("rounded-2xl border bg-white flex flex-col", grand ? "p-5" : "p-4", premier ? "border-ink ring-1 ring-ink" : "border-line")}>
      <div className="flex items-center gap-3">
        <CompanyLogo name={x.nom} url={`https://${x.domaine}`} className={grand ? "w-11 h-11" : "w-9 h-9"} pad="p-1.5" />
        <div className="min-w-0 flex-1"><p className="font-bold truncate">{x.nom} {drapeau(x.pays)}</p><p className="text-[12.5px] text-ink-faint truncate">{x.categorie}</p></div>
        {x.mrr > 0 && <div className="text-right"><p className="font-black tnum leading-none" style={HF}>{dollar(x.mrr)}</p><p className="text-[11px] text-ink-faint">par mois, vérifié</p></div>}
      </div>
      <Tendance x={x} />
      <Visibilite x={x} court />
      {a && <p className="mt-3 rounded-lg bg-accent-soft/70 px-2.5 py-1.5 text-[13px] font-semibold text-accent-dark">Ta version : {a.court}</p>}
      <p className={cx("mt-3 text-ink-soft", grand ? "text-[14px] line-clamp-3" : "text-[13px] line-clamp-2")}>{resumeFr(x)}</p>
      {grand && !enFrancais(x) && x.description && <p lang="en" className="mt-1 text-[12px] text-ink-faint line-clamp-2" title={x.description}>Sur son site : {x.description}</p>}
      {(x.pourquoi ?? []).length > 0 && <ul className="mt-3 space-y-1 text-[13px] flex-1">{x.pourquoi.slice(0, grand ? 4 : 2).map((t) => <li key={t} className="flex gap-2"><span className="text-good">✓</span><span>{t}</span></li>)}</ul>}
      <div className="mt-4 flex gap-2">
        {onChoisir
          ? <button onClick={onChoisir} className={cx("flex-1 rounded-xl font-bold px-3 py-2.5 text-[13.5px] whitespace-nowrap", choisi ? "bg-ink text-white" : "border border-line hover:border-ink")}>{choisi ? "Choisi" : "Choisir celui-ci"}</button>
          : <button onClick={() => nav(a ? lienLancer(x, a) : `/explorer/lancer?d=${x.domaine}`)} className="flex-1 rounded-xl bg-accent text-white font-bold hover:bg-accent-dark px-3 py-2 text-[13px]">Lancer ma version</button>}
        <button onClick={() => nav(`/explorer/${x.domaine}`)} className={cx("rounded-xl border border-line font-semibold hover:border-ink-faint", grand ? "px-4 py-2.5 text-[14px]" : "px-3 py-2 text-[13px]")}>Sa fiche</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Demande à Bingoo! : une question en français, des SaaS avec leurs vrais chiffres
// Idées de questions, rangées par intention (titre, sous-titre, question envoyée)
const EXEMPLES_QUESTIONS = [
  ["Ce qui grandit", "Les SaaS qui scalent ce mois-ci", "Trouve-moi 3 SaaS de facturation qui scalent en ce moment"],
  ["Faisable en solo", "Petits SaaS tenus par une seule personne", "Des petits SaaS tenus par une seule personne qui gagnent plus de 2 000 $"],
  ["Réseaux sociaux", "Les outils TikTok qui grandissent", "Les outils TikTok qui grandissent le plus"],
  ["Racheter", "Un SaaS à vendre dans un secteur", "Un SaaS à racheter dans l'immobilier"],
  ["Place à prendre", "Rien d'équivalent en France", "Des SaaS pour les pros sans équivalent français"],
  ["Revenu vérifié", "Plus de 10 000 $ par mois", "Des SaaS B2B qui gagnent plus de 10 000 $ par mois"],
];
function DemandeBingoo() {
  const loc = useLocation();
  const nav = useNavigate();
  const { ws } = useWs();
  const toast = useToast();
  const [q, setQ] = useState(new URLSearchParams(loc.search).get("q") ?? "");
  const [r, setR] = useState(null);
  const [lu, setLu] = useState([]);
  const [busy, setBusy] = useState(false);
  const demander = async (texte = q) => {
    if (texte.trim().length < 4) return;
    setQ(texte); setBusy(true);
    const { p, lu: l } = lireQuestion(texte);
    setLu(l);
    let { data } = await supabase.rpc("saas_recherche", { p });
    // Rien avec les mots-clés : on retente sans eux pour ne jamais laisser une question sans réponse
    if (!data?.saas?.length && p.texte) { const { texte: _t, ...sansTexte } = p; ({ data } = await supabase.rpc("saas_recherche", { p: sansTexte })); if (data?.saas?.length) setLu([...l, "élargi : aucun SaaS pour ces mots-clés exacts"]); }
    setR(data ?? { total: 0, saas: [] }); setBusy(false);
  };
  useEffect(() => { if (q) demander(q); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const suivre = async (domaine) => {
    const { data: s } = await supabase.from("saas").select("id").eq("domaine", domaine).maybeSingle();
    if (!s) return;
    const { error } = await supabase.from("saas_suivis").insert({ workspace_id: ws.id, saas_id: s.id });
    toast(error ? (/offre/i.test(error.message) ? error.message : "Déjà suivi") : "Suivi : alerte chaque lundi s'il bouge", error ? (/offre/i.test(error.message) ? "bad" : undefined) : "good");
  };
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className={cx("mx-auto text-center", r ? "max-w-3xl" : "max-w-3xl pt-6 sm:pt-12")}>
        <p className="text-[12.5px] font-bold tracking-wider text-accent-dark">DEMANDE À BINGOO!</p>
        <h1 className="mt-1 text-[32px] sm:text-[44px] font-black leading-[1.05] tracking-tight" style={HF}>{r ? "Ta recherche" : "Que veux-tu trouver ?"}</h1>
        {!r && <p className="mt-2 text-[15.5px] text-ink-soft">Pose ta question comme à un ami. Bingoo! répond avec des SaaS et leurs vrais chiffres : revenu vérifié, croissance, comment ils trouvent leurs clients.</p>}
        <form onSubmit={(e) => { e.preventDefault(); demander(); }} className="mt-5 flex items-center gap-2 rounded-2xl border border-line bg-white p-2 pl-4 shadow-[0_18px_50px_-30px_rgba(15,23,42,.45)] focus-within:border-ink">
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-ink-faint" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Trouve-moi des SaaS de facturation qui scalent en ce moment" className="flex-1 min-w-0 bg-transparent py-2.5 text-[16px] outline-none" />
          <button disabled={busy || q.trim().length < 4} className="shrink-0 rounded-xl bg-ink text-white px-4 sm:px-5 py-2.5 text-[14px] sm:text-[14.5px] font-bold disabled:opacity-40">{busy ? "Recherche…" : "Demander"}</button>
        </form>
        {r && <button onClick={() => { setR(null); setQ(""); setLu([]); }} className="mt-3 text-[13.5px] font-semibold text-ink-soft hover:text-ink">Nouvelle question</button>}
      </div>
      {!r && (
        <div className="mx-auto mt-8 max-w-4xl">
          <p className="text-[12px] font-bold uppercase tracking-wider text-ink-faint">Pour commencer</p>
          <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {EXEMPLES_QUESTIONS.map(([titre, sous, x]) => (
              <button key={x} onClick={() => demander(x)} className="group text-left rounded-2xl border border-line bg-white p-4 hover:border-ink/30 transition">
                <p className="font-bold text-[15px]">{titre}</p>
                <p className="mt-0.5 text-[13px] text-ink-soft">{sous}</p>
                <p className="mt-3 text-[12.5px] italic text-ink-faint line-clamp-2">« {x} »</p>
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13.5px] text-ink-soft">
            <span>Tu préfères demander dans ton assistant (Claude, ChatGPT, Le Chat, Gemini…) ?</span>
            <button onClick={() => nav("/explorer/connecteur")} className="font-semibold text-accent-dark hover:underline">Connecte Bingoo! à ton assistant</button>
          </div>
        </div>
      )}
      {r && (
        <div className="mt-6">
          <div className="mx-auto max-w-3xl flex flex-wrap items-center justify-center gap-1.5 text-[13px]">
            {lu.length > 0 && <span className="text-ink-faint">Bingoo! a compris :</span>}
            {lu.map((x) => <span key={x} className="rounded-full bg-white border border-line px-2.5 py-1 font-semibold">{x}</span>)}
            <span className="text-ink-soft">· {Number(r.total).toLocaleString("fr-FR")} SaaS trouvés</span>
          </div>
          {!r.saas.length ? <div className="mt-4 rounded-2xl border border-line bg-white p-6"><p className="font-bold">Aucun SaaS ne répond à tout ça.</p><p className="mt-1 text-ink-soft">Enlève une contrainte (montant, pays, cible) ou essaie un autre mot.</p></div> : (
            <div className="mt-3 space-y-3">{r.saas.map((s, i) => (
              <div key={s.domaine} className="rounded-2xl border border-line bg-white p-4 sm:p-5 grid sm:grid-cols-[auto_1fr_auto] gap-4 items-start">
                <div className="flex items-center gap-3"><span className="w-6 text-right text-[15px] font-black text-ink-faint tnum">{i + 1}</span><CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="w-12 h-12" pad="p-1.5" /></div>
                <div className="min-w-0">
                  <p className="font-bold text-[17px]">{s.nom} <span className="font-normal">{drapeau(s.pays)}</span> <span className="text-[13px] font-normal text-ink-faint">{s.domaine}</span></p>
                  <p className="text-[14px] text-ink-soft line-clamp-2">{resumeFr(s)}</p>
                  {!enFrancais(s) && s.description && <p lang="en" className="text-[12px] text-ink-faint line-clamp-1">Sur son site : {s.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                    {s.encaisse_30j != null && <span><span className="text-ink-faint">Encaissé 30 j </span><b className="tnum">{dollar(s.encaisse_30j)}</b></span>}
                    {s.abonnes != null && <span><span className="text-ink-faint">Abonnés </span><b className="tnum">{Number(s.abonnes).toLocaleString("fr-FR")}</b></span>}
                    {s.visiteurs_30j != null && <span><span className="text-ink-faint">Visiteurs 30 j </span><b className="tnum">{Number(s.visiteurs_30j).toLocaleString("fr-FR")}</b></span>}
                    {s.equipe && <span><span className="text-ink-faint">Équipe </span><b>{s.equipe.replace(/people|persons?/i, "pers.")}</b></span>}
                    {s.a_vendre && <span className="font-semibold text-accent-dark">À vendre{s.prix_vente ? ` : ${dollar(s.prix_vente)}` : ""}</span>}
                  </div>
                  {(s.canaux ?? []).length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{s.canaux.slice(0, 5).map((c) => <span key={c} className="rounded-md bg-accent-soft/70 text-accent-dark px-2 py-0.5 text-[12px] font-medium">{CANAL_FR[c] ?? c}</span>)}</div>}
                </div>
                <div className="sm:text-right">
                  <p className="text-[24px] font-black tnum leading-none" style={HF}>{s.mrr ? dollar(s.mrr) : "–"}</p>
                  <p className="text-[11.5px] text-ink-faint">{s.mrr ? "par mois, vérifié" : "revenu non public"}</p>
                  {s.croissance_30j != null && s.mrr && <p className={cx("text-[13px] font-bold tnum", s.croissance_30j >= 0 ? "text-good" : "text-bad")}>{s.croissance_30j > 0 ? "+" : ""}{Math.round(s.croissance_30j)} % en 30 j</p>}
                  <div className="mt-3 flex sm:justify-end gap-1.5 flex-wrap">
                    <button onClick={() => nav(`/explorer/lancer?d=${s.domaine}`)} className="rounded-lg bg-accent text-white px-3 py-1.5 text-[13px] font-bold whitespace-nowrap">Lancer ma version</button>
                    <button onClick={() => suivre(s.domaine)} className="rounded-lg border border-line px-3 py-1.5 text-[13px] font-semibold hover:border-ink-faint">Suivre</button>
                    <button onClick={() => nav(`/explorer/${s.domaine}`)} className="rounded-lg border border-line px-3 py-1.5 text-[13px] font-semibold hover:border-ink-faint">Fiche</button>
                  </div>
                </div>
              </div>
            ))}</div>
          )}
          <p className="mt-6 rounded-xl bg-paper border border-line px-4 py-3 text-[13.5px]">Tu préfères demander directement à ton assistant (Claude, ChatGPT, Le Chat, Gemini…) ? <button onClick={() => nav("/explorer/connecteur")} className="font-semibold underline">Connecte Bingoo! à ton assistant</button> : elle répondra avec ces mêmes chiffres.</p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- À copier : les SaaS qui gagnent déjà de l'argent, lisibles comme une liste d'affaires
const CANAL_FR = { "SEO": "SEO", "Blog": "Blog", "Content marketing": "Contenu", "Newsletter": "Newsletter", "Email marketing": "E-mailing", "App store optimization": "App Store", "X / Twitter": "X", "Instagram": "Instagram", "Reddit": "Reddit", "LinkedIn": "LinkedIn", "YouTube": "YouTube", "TikTok": "TikTok", "Facebook": "Facebook", "Threads": "Threads", "Pinterest": "Pinterest", "Discord": "Discord", "Hacker News": "Hacker News", "Forums": "Forums", "Slack communities": "Slack", "Product Hunt": "Product Hunt", "Cold email": "E-mails à froid", "Cold DM": "Messages privés", "Cold calling": "Appels", "Partnerships": "Partenariats", "Events & conferences": "Salons", "Google Ads": "Google Ads", "Meta Ads": "Meta Ads", "LinkedIn Ads": "LinkedIn Ads", "TikTok Ads": "TikTok Ads", "X Ads": "X Ads", "YouTube Ads": "YouTube Ads", "Influencers": "Influenceurs", "Word of mouth": "Bouche-à-oreille", "Referral program": "Parrainage", "Affiliate": "Affiliation" };
const FILTRES_COPIER = [
  ["taille", "Revenu", [["", "Tous"], ["petit", "100 à 3 000 $"], ["moyen", "3 000 à 20 000 $"], ["gros", "20 000 $ et plus"]]],
  ["canal", "Trouve ses clients par", [["", "Tous"], ["seo", "Google et contenu"], ["reseaux", "Réseaux sociaux"], ["prospection", "Prospection"], ["pub", "Publicité"], ["bouche", "Bouche-à-oreille"]]],
  ["audience", "Vend à", [["", "Tous"], ["B2B", "Des pros"], ["B2C", "Des particuliers"]]],
];
function PageCopier() {
  const nav = useNavigate();
  const [f, setF] = useState({ taille: "", canal: "", audience: "", categorie: "", tri: "copiable", q: "" });
  const [page, setPage] = useState(0);
  const [d, setD] = useState(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    let vivant = true; setD(null);
    const t = setTimeout(() => supabase.rpc("saas_a_copier", { p_taille: f.taille || null, p_canal: f.canal || null, p_audience: f.audience || null, p_categorie: f.categorie || null, p_tri: f.tri, p_q: f.q.trim() || null, p_offset: page * 30 })
      .then(({ data }) => { if (vivant) setD(data ?? { total: 0, rows: [] }); }), f.q ? 300 : 0);
    return () => { vivant = false; clearTimeout(t); };
  }, [f, page]);
  const set = (k, v) => { setPage(0); setF((x) => ({ ...x, [k]: v })); };
  const [vue, setVueC] = useState(() => { try { return localStorage.getItem("bingoo-vue-liste") || "cartes"; } catch { return "cartes"; } });
  const choisirVue = (v) => { setVueC(v); try { localStorage.setItem("bingoo-vue-liste", v); } catch { /* stockage indisponible */ } };
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-end">
        <div>
          <h1 className="text-[32px] sm:text-[42px] font-black leading-[1.02] tracking-tight" style={HF}>Ils gagnent déjà de l'argent.<br />Choisis-en un, Bingoo! le construit à ton nom.</h1>
          <p className="mt-3 text-[15px] text-ink-soft max-w-2xl">Chaque revenu est relu chez l'outil de paiement du SaaS. Tu vois comment il trouve ses clients, à qui il vend et qui le fait tourner.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (url.trim().length > 3) nav(`/explorer/chiffres?u=${encodeURIComponent(url.trim())}`); }} className="rounded-2xl bg-ink text-white p-4">
          <p className="font-bold">Tu as déjà un SaaS en tête ?</p>
          <p className="text-[13px] text-white/60">Colle son adresse : ses chiffres, puis un bouton pour lancer ta version.</p>
          <div className="mt-3 flex gap-2"><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="ex. url2pin.com" className="flex-1 min-w-0 rounded-xl bg-white text-ink px-3 py-2 text-[14px] outline-none" /><button className="rounded-xl bg-accent px-4 py-2 text-[14px] font-semibold">Voir</button></div>
        </form>
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-white p-4 space-y-3">
        {FILTRES_COPIER.map(([k, l, opts]) => (
          <div key={k} className="flex flex-wrap items-center gap-1.5">
            <span className="w-full sm:w-44 shrink-0 text-[13px] font-semibold text-ink-soft">{l}</span>
            {opts.map(([v, t]) => <button key={v || "tous"} type="button" onClick={() => set(k, v)} className={cx("rounded-full px-3 py-1.5 text-[13px] font-medium transition", f[k] === v ? "bg-ink text-white" : "bg-paper hover:bg-line")}>{t}</button>)}
          </div>
        ))}
        <div className="flex flex-wrap gap-2 pt-1">
          <input value={f.q} onChange={(e) => set("q", e.target.value)} placeholder="Chercher un nom ou un mot (ex. pinterest, facture)" className="flex-1 min-w-[220px] rounded-xl border border-line px-3 py-2 text-[14px] outline-none focus:border-ink" />
          <select value={f.categorie} onChange={(e) => set("categorie", e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2 text-[14px]"><option value="">Tous les secteurs</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select value={f.tri} onChange={(e) => set("tri", e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2 text-[14px]"><option value="copiable">Les plus faciles à lancer</option><option value="revenu">Plus gros revenu</option><option value="croissance">Plus forte croissance</option><option value="recent">Ajoutés récemment</option></select>
        </div>
      </div>

      <p className="mt-5 text-[13px] text-ink-faint tnum">{d ? `${Number(d.total).toLocaleString("fr-FR")} SaaS à lancer` : "Recherche…"}</p>
      <div className="mt-2 flex justify-end"><div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-[12.5px] font-semibold">{[["cartes", "Cartes"], ["tableau", "Tableau"]].map(([k, l]) => <button key={k} onClick={() => choisirVue(k)} className={cx("rounded-md px-2.5 py-1", vue === k ? "bg-ink text-white" : "text-ink-soft hover:text-ink")}>{l}</button>)}</div></div>
      {d && d.rows.length > 0 && vue === "cartes" ? (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {d.rows.map((x) => <CarteSaas key={x.domaine} s={{ ...x, description: resumeFr(x), succes: x.mrr > 0 ? { mrr: x.mrr, type: x.type_preuve } : null, cible: x.cible || x.audience }} ouvrir={() => nav(`/explorer/${x.domaine}`)} />)}
        </div>
      ) : (
      <div className="mt-2 rounded-2xl border border-line bg-white overflow-hidden">
        {!d ? <div className="py-16 grid place-items-center"><Spinner /></div> : !d.rows.length ? (
          <div className="p-8"><p className="font-bold">Aucun SaaS ne coche tous ces filtres.</p><p className="mt-1 text-ink-soft">Enlève un filtre : par exemple la façon de trouver des clients.</p></div>
        ) : d.rows.map((x) => <LigneCopier key={x.domaine} x={x} />)}
      </div>
      )}
      {d && d.total > 30 && <div className="mt-4 flex items-center justify-center gap-3 text-[14px]">
        <button disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-xl border border-line bg-white px-4 py-2 font-semibold disabled:opacity-40">Précédents</button>
        <span className="text-ink-faint tnum">{page + 1} / {Math.ceil(d.total / 30)}</span>
        <button disabled={(page + 1) * 30 >= d.total} onClick={() => setPage(page + 1)} className="rounded-xl border border-line bg-white px-4 py-2 font-semibold disabled:opacity-40">Suivants</button>
      </div>}
    </div>
  );
}
function LigneCopier({ x }) {
  const nav = useNavigate();
  const pts = (x.courbe ?? []).slice(-8).map((v) => ({ n: Number(v) }));
  const canaux = (x.canaux ?? []).slice(0, 3).map((c) => CANAL_FR[c] ?? c);
  const infos = [x.audience && (/B2B/.test(x.audience) ? (/B2C/.test(x.audience) ? "Pros et particuliers" : "Vend aux pros") : "Vend aux particuliers"), x.equipe && (/^1\b|solo/i.test(x.equipe) ? "Une seule personne" : `Équipe : ${x.equipe.replace(/people|persons?/i, "personnes")}`), x.abonnes ? `${Number(x.abonnes).toLocaleString("fr-FR")} abonnés` : null].filter(Boolean);
  return (
    <div onClick={() => nav(`/explorer/${x.domaine}`)} className="cursor-pointer grid grid-cols-[auto_1fr_auto] md:grid-cols-[auto_1fr_120px_130px_auto] items-center gap-x-4 gap-y-2 px-4 sm:px-5 py-4 border-b border-line last:border-0 hover:bg-paper/50">
      <CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="w-11 h-11 self-start" pad="p-1.5" />
      <div className="min-w-0">
        <p className="font-bold text-[16px] truncate">{x.nom} <span className="font-normal">{drapeau(x.pays)}</span> <span className="text-[12.5px] font-normal text-ink-faint">{x.categorie}</span></p>
        <p className="text-[13.5px] text-ink-soft line-clamp-1">{resumeFr(x)}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px]">
          {canaux.map((c) => <span key={c} className="rounded-md bg-accent-soft/70 text-accent-dark px-2 py-0.5 font-medium">{c}</span>)}
          {infos.map((t) => <span key={t} className="text-ink-faint">{t}</span>)}
          {x.constructible === false && <span className="text-ink-faint">version adaptée</span>}
        </div>
      </div>
      <div className="hidden md:block">{pts.length > 2 && <Sparkline pts={pts} h={34} />}</div>
      <div className="text-right">
        <p className="text-[19px] font-black tnum leading-none" style={HF}>{x.mrr > 0 ? dollar(x.mrr) : "—"}</p>
        <p className="text-[11.5px] text-ink-faint">par mois, vérifié</p>
        {x.crois != null && <p className={cx("text-[12px] font-bold tnum", x.crois > 0 ? "text-good" : x.crois < 0 ? "text-bad" : "text-ink-faint")}>{x.crois > 0 ? "+" : ""}{Number(x.crois).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} % en 30 j</p>}
      </div>
      <div className="col-span-3 md:col-span-1 flex items-center gap-2 justify-end">
        {x.copiable != null && <span title={(x.copiable_raisons ?? []).join(" · ")} className={cx("rounded-lg px-2 py-1 text-[12px] font-bold tnum", x.copiable >= 60 ? "bg-[#DCFCE7] text-[#166534]" : "bg-paper text-ink-soft")}>{x.copiable}/100</span>}
        <button onClick={(e) => { e.stopPropagation(); nav(`/explorer/lancer?d=${x.domaine}`); }} className="rounded-xl bg-accent text-white px-4 py-2 text-[13.5px] font-bold hover:bg-accent-dark whitespace-nowrap">Lancer ma version</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Acheter / vendre un SaaS
function AchatVente() {
  const { ws } = useWs();
  const toast = useToast();
  const nav = useNavigate();
  const [l, setL] = useState(null);
  const [dem, setDem] = useState(null);
  const [vue, setVue] = useState("vendre");
  const [form, setForm] = useState(null);
  const [contact, setContact] = useState(null);
  // Un débutant ne rachète pas un SaaS à 10 M$ : on commence par les plus abordables
  const [budget, setBudget] = useState("petit");
  const BUDGETS = [["petit", "Moins de 10 000 $", (p) => p != null && p < 10000], ["moyen", "10 000 à 100 000 $", (p) => p >= 10000 && p < 100000], ["gros", "Plus de 100 000 $", (p) => p >= 100000], ["tous", "Tous", () => true]];
  const prixDe = (x) => (Number(x.prix) > 0 ? Number(x.prix) : null); // 0 = « à discuter »
  // Hors « Tous », seulement des SaaS qui encaissent déjà : un projet sans revenu n'est pas une affaire à racheter
  const visibles = (l ?? []).filter((x) => BUDGETS.find((b) => b[0] === budget)[2](prixDe(x)) && (budget === "tous" || Number(x.mrr || x.mrr_declare) > 0)).sort((a, b) => (prixDe(a) ?? Infinity) - (prixDe(b) ?? Infinity));
  const charger = () => { supabase.rpc("saas_a_vendre", { ws: ws.id }).then(({ data }) => setL(data ?? [])); supabase.rpc("saas_demandes_liste", { ws: ws.id }).then(({ data }) => setDem(data ?? [])); };
  useEffect(() => { charger(); }, [ws.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const retirer = async (table, id) => { await supabase.from(table).update({ statut: "retiree" }).eq("id", id); toast("Retiré", "good"); charger(); };
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid lg:grid-cols-[1fr_auto] gap-5 items-end">
        <div>
          <h1 className="text-[32px] sm:text-[42px] font-black leading-[1.02] tracking-tight" style={HF}>Acheter ou vendre un SaaS</h1>
          <p className="mt-2 text-[15px] text-ink-soft max-w-2xl">Reprends un SaaS qui tourne déjà, ou vends le tien à quelqu'un qui le fera grandir. Quand le SaaS est sur TrustMRR, son revenu est vérifié chez son outil de paiement.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setForm("annonce")} className="rounded-xl bg-accent text-white px-5 py-3 font-bold hover:bg-accent-dark">Vendre mon SaaS</button>
          <button onClick={() => setForm("demande")} className="rounded-xl border-2 border-ink bg-white px-5 py-3 font-bold hover:bg-paper">Je cherche à acheter</button>
        </div>
      </div>
      <div className="mt-6 flex gap-2">
        <Chip on={vue === "vendre"} onClick={() => setVue("vendre")}>À vendre {l ? `(${l.length})` : ""}</Chip>
        <Chip on={vue === "acheteurs"} onClick={() => setVue("acheteurs")}>Ils cherchent à acheter {dem ? `(${dem.length})` : ""}</Chip>
      </div>
      {vue === "vendre" && <div className="mt-3 flex flex-wrap gap-2 text-[13px]">{BUDGETS.map(([k, t]) => <button key={k} onClick={() => setBudget(k)} className={cx("rounded-full border px-3 py-1.5 font-medium", budget === k ? "bg-ink text-white border-ink" : "bg-white border-line hover:border-ink-faint")}>{t}</button>)}</div>}
      {vue === "vendre" ? (!l ? <div className="py-16 grid place-items-center"><Spinner /></div> : !l.length ? (
        <div className="mt-4 rounded-2xl border border-line bg-white p-6"><p className="font-bold">Rien à vendre pour l'instant.</p><p className="mt-1 text-ink-soft">Les SaaS mis en vente sur TrustMRR apparaissent ici au fil de leur relecture. Tu peux aussi être le premier à publier une annonce.</p></div>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">{visibles.map((x) => (
          <div key={x.source + x.id} className="min-w-0 rounded-2xl border border-line bg-white p-5 flex flex-col">
            <div className="flex items-start gap-3">
              <CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="w-11 h-11" pad="p-1.5" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[16px] truncate">{x.nom} <span className="font-normal">{drapeau(x.pays)}</span></p>
                <p className="text-[12.5px] text-ink-faint truncate">{[x.categorie, x.domaine].filter(Boolean).join(", ")}</p>
              </div>
              <span className={cx("shrink-0 rounded-md px-2 py-0.5 text-[11.5px] font-semibold", x.source === "trustmrr" ? "bg-[#E0E7FF] text-[#3730A3]" : "bg-accent-soft text-accent-dark")}>{x.source === "trustmrr" ? "En vente sur TrustMRR" : x.moi ? "Mon annonce" : "Annonce Bingoo!"}</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div><p className="text-[11.5px] text-ink-faint">Prix demandé</p><p className="text-[20px] font-black tnum" style={HF}>{x.prix ? dollar(x.prix) : "À discuter"}</p></div>
              <div><p className="text-[11.5px] text-ink-faint">Revenu par mois</p><p className="text-[20px] font-black tnum" style={HF}>{x.mrr ? dollar(x.mrr) : x.mrr_declare ? dollar(x.mrr_declare) : "–"}</p><p className="text-[11px] text-ink-faint">{x.mrr ? "vérifié" : x.mrr_declare ? "déclaré par le vendeur" : ""}</p></div>
              <div><p className="text-[11.5px] text-ink-faint">Multiple</p><p className="text-[20px] font-black tnum" style={HF}>{/* calculé ici à partir du prix et du revenu affichés, pour que les trois chiffres de la carte restent cohérents */}{Number(x.prix) > 0 && (x.mrr || x.mrr_declare) > 0 ? `${(x.prix / ((x.mrr || x.mrr_declare) * 12)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ×` : parseFloat(x.multiple) > 0 ? String(x.multiple).replace(".", ",").replace(/x$/i, " ×") : "–"}</p><p className="text-[11px] text-ink-faint">du revenu annuel</p></div>
            </div>
            {x.message && <p className="mt-3 text-[13.5px] text-ink-soft line-clamp-3">« {x.message} »</p>}
            {x.offres != null && <p className="mt-2 text-[12.5px] text-ink-faint">{x.offres} offre{x.offres > 1 ? "s" : ""} déjà reçue{x.offres > 1 ? "s" : ""}{x.depuis ? `, en vente depuis le ${new Date(x.depuis).toLocaleDateString("fr-FR")}` : ""}</p>}
            <div className="mt-4 pt-1 flex flex-wrap gap-2 mt-auto">
              {x.source === "trustmrr" ? <a href={x.offre_url ?? `https://trustmrr.com`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-ink text-white px-4 py-2 text-[13.5px] font-semibold">Faire une offre sur TrustMRR</a>
                : x.moi ? <button onClick={() => retirer("saas_annonces", x.id)} className="rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold">Retirer mon annonce</button>
                : <button onClick={() => setContact({ annonce_id: x.id, nom: x.nom })} className="rounded-xl bg-ink text-white px-4 py-2 text-[13.5px] font-semibold">Contacter le vendeur</button>}
              <button onClick={() => nav(`/explorer/chiffres?u=${encodeURIComponent(x.domaine)}`)} className="rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold hover:border-ink-faint">Ses chiffres</button>
            </div>
          </div>
        ))}</div>
      )) : (!dem ? <div className="py-16 grid place-items-center"><Spinner /></div> : !dem.length ? (
        <div className="mt-4 rounded-2xl border border-line bg-white p-6"><p className="font-bold">Personne n'a encore publié de recherche.</p><p className="mt-1 text-ink-soft">Dis ce que tu cherches : les vendeurs te contacteront.</p></div>
      ) : (
        <div className="mt-4 rounded-2xl border border-line bg-white overflow-hidden">{dem.map((x) => (
          <div key={x.id} className="px-5 py-4 border-b border-line last:border-0 flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{x.acheteur ?? "Un membre"} cherche un SaaS{x.budget_max ? ` jusqu'à ${dollar(x.budget_max)}` : ""}</p>
              {(x.secteurs ?? []).length > 0 && <p className="text-[13px] text-ink-faint">{x.secteurs.join(", ")}</p>}
              {x.message && <p className="mt-1 text-[14px] text-ink-soft">« {x.message} »</p>}
            </div>
            {x.moi ? <button onClick={() => retirer("saas_demandes", x.id)} className="rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold">Retirer</button>
              : <button onClick={() => setContact({ demande_id: x.id, nom: x.acheteur })} className="rounded-xl bg-ink text-white px-4 py-2 text-[13.5px] font-semibold">Lui proposer mon SaaS</button>}
          </div>
        ))}</div>
      ))}
      {form && <FormAnnonce type={form} fermer={(ok) => { setForm(null); if (ok) { charger(); setVue(form === "annonce" ? "vendre" : "acheteurs"); } }} />}
      {contact && <ContactAnnonce c={contact} fermer={() => setContact(null)} />}
    </div>
  );
}
function FormAnnonce({ type, fermer }) {
  const { ws, session } = useWs();
  const toast = useToast();
  const [v, setV] = useState({ domaine: "", nom: "", prix: "", mrr: "", message: "", budget: "", secteurs: [] });
  const [busy, setBusy] = useState(false);
  const envoyer = async (e) => {
    e.preventDefault();
    if (estInvite(session)) return demanderCompte("Les acheteurs et vendeurs doivent pouvoir te répondre.");
    setBusy(true);
    const num = (x) => (x === "" ? null : Math.round(Number(String(x).replace(/[^\d.]/g, ""))) || null);
    const domaine = v.domaine.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase();
    const { error } = type === "annonce"
      ? await supabase.from("saas_annonces").insert({ workspace_id: ws.id, domaine, nom: v.nom.trim() || null, prix: num(v.prix), mrr_declare: num(v.mrr), message: v.message.trim() || null })
      : await supabase.from("saas_demandes").insert({ workspace_id: ws.id, budget_max: num(v.budget), secteurs: v.secteurs, message: v.message.trim() || null });
    setBusy(false);
    if (error) return toast(error.message, "bad");
    if (type === "annonce" && domaine) fn("r/saas-chiffres", { workspace_id: ws.id, url: domaine }).catch(() => null);
    toast(type === "annonce" ? "Annonce publiée" : "Recherche publiée", "good"); fermer(true);
  };
  const champ = "w-full rounded-xl border border-line px-3 py-2.5 text-[14.5px] outline-none focus:border-ink";
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 grid place-items-center p-4" onClick={(e) => e.target === e.currentTarget && fermer(false)}>
      <form onSubmit={envoyer} className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-3 max-h-[90vh] overflow-y-auto">
        <p className="text-[22px] font-black" style={HF}>{type === "annonce" ? "Vendre mon SaaS" : "Je cherche un SaaS à acheter"}</p>
        {type === "annonce" ? <>
          <p className="text-[13.5px] text-ink-soft">Construit sur Bingoo! ? Mets-le plutôt en vente depuis « Mes SaaS » : son revenu Stripe y est vérifié chaque nuit. Ici, pour n'importe quel autre SaaS.</p>
          <label className="block"><span className="text-[13px] font-semibold">Adresse du SaaS</span><input required value={v.domaine} onChange={(e) => setV({ ...v, domaine: e.target.value })} placeholder="monsaas.com" className={champ} /></label>
          <label className="block"><span className="text-[13px] font-semibold">Nom</span><input value={v.nom} onChange={(e) => setV({ ...v, nom: e.target.value })} className={champ} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[13px] font-semibold">Prix demandé ($)</span><input inputMode="numeric" value={v.prix} onChange={(e) => setV({ ...v, prix: e.target.value })} placeholder="ex. 20000" className={champ} /></label>
            <label className="block"><span className="text-[13px] font-semibold">Revenu par mois ($)</span><input inputMode="numeric" value={v.mrr} onChange={(e) => setV({ ...v, mrr: e.target.value })} placeholder="déclaré" className={champ} /></label>
          </div>
          <p className="text-[12px] text-ink-faint">Si ton SaaS est sur TrustMRR, Bingoo! affiche son revenu vérifié à côté de ton annonce.</p>
        </> : <>
          <label className="block"><span className="text-[13px] font-semibold">Budget maximum ($)</span><input inputMode="numeric" value={v.budget} onChange={(e) => setV({ ...v, budget: e.target.value })} placeholder="ex. 50000" className={champ} /></label>
          <div><span className="text-[13px] font-semibold">Secteurs</span><div className="mt-1 flex flex-wrap gap-1.5">{SECTEURS.map((c) => { const on = v.secteurs.includes(c); return <button key={c} type="button" onClick={() => setV({ ...v, secteurs: on ? v.secteurs.filter((x) => x !== c) : [...v.secteurs, c] })} className={cx("rounded-full border px-3 py-1 text-[12.5px]", on ? "bg-ink text-white border-ink" : "border-line")}>{c}</button>; })}</div></div>
        </>}
        <label className="block"><span className="text-[13px] font-semibold">{type === "annonce" ? "Pourquoi tu vends, ce qui est inclus" : "Ce que tu cherches"}</span><textarea rows={4} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} className={champ} /></label>
        <div className="flex gap-2 pt-1"><button disabled={busy} className="rounded-xl bg-accent text-white px-5 py-2.5 font-bold disabled:opacity-60">{busy ? "Publication…" : "Publier"}</button><button type="button" onClick={() => fermer(false)} className="rounded-xl border border-line px-5 py-2.5 font-semibold">Annuler</button></div>
      </form>
    </div>
  );
}
function ContactAnnonce({ c, fermer }) {
  const { ws } = useWs();
  const toast = useToast();
  const [t, setT] = useState("");
  const [busy, setBusy] = useState(false);
  const envoyer = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await fn("r/annonce-contact", { workspace_id: ws.id, ...c, message: t }); toast("Message envoyé", "good"); fermer(); }
    catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 grid place-items-center p-4" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <form onSubmit={envoyer} className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-3">
        <p className="text-[22px] font-black" style={HF}>{c.annonce_id ? `Écrire au vendeur de ${c.nom}` : `Proposer ton SaaS à ${c.nom ?? "cet acheteur"}`}</p>
        <textarea required rows={5} value={t} onChange={(e) => setT(e.target.value)} placeholder={c.annonce_id ? "Présente-toi, dis ce qui t'intéresse et pose tes questions." : "Ton SaaS, son revenu, son prix."} className="w-full rounded-xl border border-line px-3 py-2.5 text-[14.5px] outline-none focus:border-ink" />
        <p className="text-[12.5px] text-ink-faint">Ton message part par e-mail avec ton adresse : la réponse arrive directement dans ta boîte.</p>
        <div className="flex gap-2"><button disabled={busy || t.trim().length < 10} className="rounded-xl bg-accent text-white px-5 py-2.5 font-bold disabled:opacity-50">{busy ? "Envoi…" : "Envoyer"}</button><button type="button" onClick={fermer} className="rounded-xl border border-line px-5 py-2.5 font-semibold">Annuler</button></div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------- Classement : les SaaS qui grossissent le plus vite (revenus vérifiés)
const ONGLETS_CLASSEMENT = [["encaisse", "Le plus encaissé en 30 jours", "Argent réellement encaissé sur les 30 derniers jours, relevé chez l'outil de paiement du SaaS (Stripe, Dodo, Lemon Squeezy…)."], ["mois", "Croissance du mois", "Croissance du MRR sur 30 jours : au moins 1 000 $ aujourd'hui et 300 $ il y a 30 jours, pour éviter les pourcentages gonflés par un tout petit départ."], ["trimestre", "Sur 3 mois", "Revenu du dernier mois complet comparé à celui d'il y a 3 mois."], ["revenu", "Plus gros revenu", "Le MRR vérifié le plus élevé."], ["jeunes", "Nés cette année", "Créés il y a moins de 12 mois, déjà au-dessus de 1 000 $ par mois."]];
const montantCourt = (n) => n >= 1e6 ? `${(n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M$` : n >= 1e3 ? `${Math.round(n / 1e3)} k$` : `${Math.round(n)} $`;
const MARCHES_FR = { AI: "IA", "Dev Tools": "Outils développeurs", Marketing: "Marketing", Analytics: "Analytics", Productivity: "Productivité", Sales: "Ventes", "Content Creation": "Création de contenu", Education: "Éducation", "E-comm": "E-commerce", "E-commerce": "E-commerce", "Mobile Apps": "Applis mobiles", "Design Tools": "Design", "Recruiting & HR": "Recrutement et RH", Fintech: "Finance", Security: "Sécurité", "Social Media": "Réseaux sociaux", "Health & Fitness": "Santé et sport", Entertainment: "Divertissement", Community: "Communauté", "No-Code": "No-code", Marketplace: "Marketplace", Games: "Jeux", "Customer Support": "Support client", "Real Estate": "Immobilier", Legal: "Juridique", Travel: "Voyage", Crypto: "Crypto", "News & Magazines": "Médias" };
const marcheFr = (m) => MARCHES_FR[m] ?? m;
const dollar = (n) => n == null ? "—" : n >= 1e6 ? `${(n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M$` : n >= 1e4 ? `${Math.round(n / 1e3)} k$` : `${Math.round(n).toLocaleString("fr-FR")} $`;
/** Fondateur affiché publiquement par la startup sur TrustMRR. */
function Fondateur({ f, className = "", grand = false }) {
  const [ok, setOk] = useState(true);
  return (
    <a href={f.lien} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className={cx("items-center gap-2 min-w-0 hover:underline", className.includes("hidden") ? "" : "flex", className)}>
      {f.photo && ok ? <img src={f.photo} alt="" onError={() => setOk(false)} referrerPolicy="no-referrer" className={cx("rounded-full object-cover shrink-0 bg-paper", grand ? "w-10 h-10" : "w-7 h-7")} /> : <span className={cx("rounded-full bg-paper grid place-items-center font-bold text-ink-soft shrink-0", grand ? "w-10 h-10" : "w-7 h-7 text-[12px]")}>{f.nom.slice(0, 1).toUpperCase()}</span>}
      <span className="min-w-0"><span className={cx("block truncate font-semibold", grand ? "text-[15px]" : "text-[13px]")}>{f.nom}</span>{f.x_abonnes ? <span className="block text-[11.5px] text-ink-faint">{f.x_abonnes.toLocaleString("fr-FR")} abonnés sur X</span> : null}</span>
    </a>
  );
}

// Tout ce que la fiche publique TrustMRR contient : chiffres vérifiés (paiements, trafic) et ce que le fondateur déclare
const TM_LIBELLES = { Frontend: "Interface", Backend: "Serveur et paiement", Mobile: "Mobile", AI: "IA", Database: "Base de données", Hosting: "Hébergement", Infrastructure: "Infrastructure" };
const pctFr = (v) => v ? String(v).replace(".", ",").replace("%", " %") : null;
function BlocTrustmrr({ s }) {
  const t = s.trustmrr ?? {};
  const r = t.revenus ?? {};
  const [plus, setPlus] = useState(false);
  // Un montant plus petit qu'une période plus courte est un trou de la source : on ne l'affiche pas
  let max = 0;
  const periodes = [["24 h", r.h24], ["7 jours", r.j7], ["30 jours", r.j30], ["3 mois", r.m3], ["6 mois", r.m6], ["12 mois", r.m12], ["Depuis le début", r.total]].filter((x) => x[1] != null)
    .filter(([, v], k, a) => { const ok = Number(v) >= max && !(Number(v) === 0 && a.slice(k + 1).some((y) => Number(y[1]) > 0)); max = Math.max(max, Number(v)); return ok; });
  const mesures = [
    ["MRR", t.mrr != null ? dollar(t.mrr) : null, croissanceDe(s) != null ? `${pct30(croissanceDe(s))} en 30 jours` : ""],
    ["Abonnés actifs", t.abonnements?.toLocaleString("fr-FR"), ""],
    ["Clients", t.clients?.toLocaleString("fr-FR"), ""],
    ["Utilisateurs (estimés)", t.utilisateurs?.toLocaleString("fr-FR"), "déclaré"],
    ["Visiteurs sur 30 jours", t.visiteurs_30j?.toLocaleString("fr-FR"), t.analytics?.ga ? "Google Analytics" : ""],
    ["Revenu par visiteur", t.revenu_par_visiteur != null ? `${t.revenu_par_visiteur.toLocaleString("fr-FR")} $` : null, "30 jours"],
    ["Marge", pctFr(t.marge), "30 jours"],
    ["Désabonnement", pctFr(t.churn), ""],
    ["Autorité du domaine", t.domain_rating != null ? `${t.domain_rating}/100` : null, "SEO"],
    ...Object.entries(t.autres_mesures ?? {}).map(([k, v]) => [k, String(v), ""]),
  ].filter((x) => x[1]);
  const jours = t.jours ?? [], maxJ = Math.max(1, ...jours.map((j) => j.v));
  const fiche = [["Sa promesse", t.proposition], ["Le problème qu'il résout", t.probleme], ["Son prix", t.prix], ["Pour qui", [t.persona, t.audience].filter(Boolean).join(" · ")], ["Équipe", t.equipe], ["Financement", t.financement], ["En plus", t.infos]].filter((x) => x[1]);
  const vente = t.vente ?? {};
  return (
    <section className="mt-6 rounded-2xl bg-white border border-line p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold text-[17px]">Les chiffres vérifiés</h2>
        <p className="text-[12px] text-ink-faint">{t.paiement ? `Vérifié dans ${t.paiement.replace(/\s*\(.*\)/, "")}` : "Vérifié chez le prestataire de paiement"}{s.succes?.verifie_at || t.lu_at ? ` le ${new Date(s.succes?.verifie_at ?? t.lu_at).toLocaleDateString("fr-FR")}` : ""} · <a href={s.succes?.source} target="_blank" rel="noopener noreferrer" className="underline">fiche TrustMRR</a></p>
      </div>
      {periodes.length > 0 && <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2">{periodes.map(([k, v]) => (
        <div key={k} className="rounded-xl bg-paper px-3 py-2"><p className="text-[11.5px] text-ink-faint">Encaissé · {k}</p><p className="font-bold tnum">{dollar(v)}</p></div>
      ))}</div>}
      {mesures.length > 0 && <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">{mesures.map(([k, v, sub]) => (
        <div key={k} className="rounded-xl border border-line px-3 py-2"><p className="text-[11.5px] text-ink-faint">{k}</p><p className="font-bold tnum">{v}</p>{sub && <p className="text-[11px] text-ink-faint">{sub}</p>}</div>
      ))}</div>}
      {jours.length > 1 && <div className="mt-4">
        <p className="text-[12.5px] font-semibold">Encaissé chaque jour, 30 derniers jours</p>
        <div className="mt-2 flex items-end gap-[2px] h-20">{jours.map((j) => <div key={j.d} title={`${new Date(j.d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} : ${dollar(j.v)}`} className="flex-1 rounded-t bg-accent/70 hover:bg-accent min-h-[2px]" style={{ height: `${Math.max(2, (j.v / maxJ) * 100)}%` }} />)}</div>
        <div className="flex justify-between text-[11px] text-ink-faint mt-1"><span>{new Date(jours[0].d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span><span>{new Date(jours[jours.length - 1].d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span></div>
      </div>}
      {vente.a_vendre && <div className="mt-4 rounded-xl bg-[#FEF3C7] text-[#78350F] px-4 py-3 text-[13.5px]"><b>À vendre sur TrustMRR{vente.prix ? ` : ${dollar(vente.prix)}` : ""}</b>{vente.multiple ? ` (${String(vente.multiple).replace(".", ",")} le revenu annuel)` : ""}{vente.offres != null ? `, ${vente.offres} offre${vente.offres > 1 ? "s" : ""} reçue${vente.offres > 1 ? "s" : ""}` : ""}.{vente.message && <span className="block mt-1 italic">« {vente.message} »</span>}{vente.offre_url && <a href={vente.offre_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold underline">Faire une offre sur TrustMRR</a>}</div>}

      <div className="mt-5 flex items-baseline justify-between gap-2"><h2 className="font-bold text-[17px]">Ce que dit le fondateur</h2><p className="text-[12px] text-ink-faint">déclaré sur TrustMRR, non vérifié</p></div>
      {t.description && <p className="mt-2 text-[14px] text-ink-soft whitespace-pre-line">{t.description}</p>}
      {fiche.length > 0 && <dl className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">{fiche.map(([k, v]) => <div key={k}><dt className="text-[12px] text-ink-faint">{k}</dt><dd className="text-[14px]">{v}</dd></div>)}</dl>}
      {(t.canaux ?? []).length > 0 && <div className="mt-4"><p className="text-[12px] text-ink-faint">Comment il trouve ses clients</p><div className="mt-1 flex flex-wrap gap-1.5">{t.canaux.map((c) => <span key={c} className="rounded-md bg-accent-soft/60 px-2 py-1 text-[12.5px]">{c}</span>)}</div></div>}
      {Object.keys(t.tech ?? {}).length > 0 && <div className="mt-4"><p className="text-[12px] text-ink-faint">Avec quoi il est construit</p><div className="mt-1 space-y-1">{Object.entries(t.tech).map(([k, l]) => <p key={k} className="text-[13px]"><span className="text-ink-faint">{TM_LIBELLES[k] ?? k} : </span>{l.join(", ")}</p>)}</div></div>}
      {(t.marches ?? []).length > 0 && <p className="mt-3 text-[12.5px] text-ink-faint">Marchés : {t.marches.join(", ")}</p>}
      {(t.captures ?? []).length > 0 && <div className="mt-4">
        <button type="button" onClick={() => setPlus((v) => !v)} className="text-[13px] font-semibold text-accent-dark hover:underline">{plus ? "Masquer" : "Voir"} {t.captures.length > 1 ? "ses captures d'écran" : "sa capture d'écran"}</button>
        {plus && <div className="mt-2 grid sm:grid-cols-2 gap-3">{t.captures.map((c) => <a key={c.url} href={c.url} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-line overflow-hidden max-h-80"><img src={c.url} alt={c.titre} loading="lazy" className="w-full object-cover object-top" /></a>)}</div>}
      </div>}
    </section>
  );
}

// Colle l'adresse d'un SaaS : ses chiffres (base Bingoo!, revenus vérifiés TrustMRR, sans IA) et un bouton pour le copier
function ChiffresSaas() {
  const { ws } = useWs();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const depart = new URLSearchParams(loc.search).get("u") ?? "";
  const [url, setUrl] = useState(depart);
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState(null);
  const [lecture, setLecture] = useState(false);
  const chercher = async (u = url) => {
    if (u.trim().length < 4) return;
    setBusy(true); setR(null);
    try { setR(await fn("r/saas-chiffres", { workspace_id: ws.id, url: u })); }
    catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };
  useEffect(() => { if (depart) chercher(depart); }, [depart]); // eslint-disable-line react-hooks/exhaustive-deps
  const lire = async () => {
    setLecture(true);
    try { const a = await fn("r/saas-add", { workspace_id: ws.id, url: r.domaine }); if (a.statut === "ok") nav(`/explorer/${a.domaine}`); else toast(a.statut === "pas_saas" ? "Ce site ne ressemble pas à un logiciel en ligne." : "Ce site n'a pas pu être lu pour l'instant.", "bad"); }
    catch (x) { toast(x.message, "bad"); } finally { setLecture(false); }
  };
  const s = r?.saas, t = s?.trustmrr ?? {}, su = s?.succes ?? {};
  const mrr = t.mrr ?? (su.mrr != null ? Number(su.mrr) : null);
  const crois = t.croissance_mrr_30j ?? su.croissance_30j;
  const mois = (su.courbe ?? []).filter((c) => c.m < new Date().toISOString().slice(0, 7)).map((c) => ({ v: c.v, label: c.m }));
  const cases = s ? [
    ["Encaissé sur 30 jours", t.revenus?.j30 != null ? dollar(t.revenus.j30) : su.revenu_30j ? dollar(Number(su.revenu_30j)) : null],
    ["Encaissé depuis le début", t.revenus?.total != null ? dollar(t.revenus.total) : su.revenu_total ? dollar(Number(su.revenu_total)) : null],
    ["Abonnés actifs", (t.abonnements ?? su.abonnements) != null ? Number(t.abonnements ?? su.abonnements).toLocaleString("fr-FR") : null],
    ["Visiteurs sur 30 jours", t.visiteurs_30j?.toLocaleString("fr-FR")],
    ["Revenu par visiteur", t.revenu_par_visiteur != null ? `${t.revenu_par_visiteur.toLocaleString("fr-FR")} $` : null],
    ["Marge", pctFr(t.marge)],
    ["Équipe", t.equipe],
    ["Créé en", su.fonde ? new Date(su.fonde).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : null],
  ].filter((x) => x[1]) : [];
  const autreChiffre = !mrr && su.preuve ? su.preuve : null;
  const estimation = !mrr && !su.preuve && s?.estimation?.centre ? `≈ ${Number(s.estimation.centre).toLocaleString("fr-FR")} € par mois` : null;
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-[32px] sm:text-[44px] font-black leading-[1.02] tracking-tight" style={HF}>Combien gagne ce SaaS ?</h1>
      <p className="mt-2 text-[15.5px] text-ink-soft max-w-2xl">Colle son adresse. Bingoo! cherche son revenu vérifié chez son outil de paiement, ses abonnés et comment il trouve ses clients. Puis tu peux lancer le même, à ton nom.</p>
      <form onSubmit={(e) => { e.preventDefault(); chercher(); }} className="mt-5 flex gap-2 max-w-2xl">
        <input value={url} onChange={(e) => setUrl(e.target.value)} autoFocus placeholder="ex. url2pin.com" className="flex-1 min-w-0 rounded-2xl border-2 border-ink bg-white px-4 py-3 text-[17px] outline-none" />
        <button disabled={busy || url.trim().length < 4} className="rounded-2xl bg-accent text-white px-6 py-3 text-[15px] font-bold disabled:opacity-50">{busy ? "Recherche…" : "Voir ses chiffres"}</button>
      </form>
      {busy && <p className="mt-4 text-[14px] text-ink-soft">Bingoo! cherche dans sa bibliothèque, puis sur TrustMRR…</p>}

      {r && (
        <div className="mt-8 rounded-3xl border border-line bg-white overflow-hidden">
          <div className="p-5 sm:p-7 grid md:grid-cols-[1fr_auto] gap-6 items-center">
            <div className="flex items-center gap-4 min-w-0">
              <CompanyLogo name={s?.nom ?? r.domaine} url={`https://${r.domaine}`} className="w-14 h-14 shrink-0" pad="p-2" />
              <div className="min-w-0">
                <p className="text-[24px] font-black truncate" style={HF}>{s?.nom ?? r.domaine} {s?.pays && <span className="font-normal text-[20px]">{drapeau(s.pays)}</span>}</p>
                <p className="text-[13.5px] text-ink-faint truncate">{[s?.categorie, r.domaine].filter(Boolean).join(", ")}</p>
                {s?.description && <p className="mt-1 text-[14px] text-ink-soft line-clamp-2">{s.description}</p>}
              </div>
            </div>
            <div className="md:text-right">
              {mrr != null ? <>
                <p className="text-[44px] font-black tnum leading-none" style={HF}>{dollar(mrr)}</p>
                <p className="text-[13px] text-ink-faint">par mois, vérifié{t.paiement ? ` dans ${t.paiement.replace(/\s*\(.*\)/, "")}` : ""}</p>
                {crois && <p className={cx("mt-1 text-[14px] font-bold tnum", String(crois).startsWith("-") ? "text-bad" : "text-good")}>{pctFr(crois)} en 30 jours</p>}
              </> : autreChiffre ? <><p className="text-[20px] font-black max-w-xs" style={HF}>{autreChiffre}</p><p className="text-[12.5px] text-ink-faint">chiffre public, pas un revenu vérifié</p></>
                : estimation ? <><p className="text-[28px] font-black" style={HF}>{estimation}</p><p className="text-[12.5px] text-ink-faint">estimation Bingoo!, pas un chiffre vérifié</p></>
                : <p className="text-[15px] text-ink-soft max-w-xs">Pas de revenu public trouvé : il n'est pas sur TrustMRR.</p>}
            </div>
          </div>
          {mois.length > 2 && <div className="px-5 sm:px-7"><p className="text-[12.5px] font-semibold text-ink-soft">Encaissé chaque mois</p><LineChart points={mois} unit=" $" height={140} /></div>}
          {cases.length > 0 && <div className="px-5 sm:px-7 pt-4 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">{cases.map(([k, v]) => <div key={k}><p className="text-[12px] text-ink-faint">{k}</p><p className="text-[18px] font-bold tnum">{v}</p></div>)}</div>}
          {(t.canaux ?? []).length > 0 && <div className="px-5 sm:px-7 pt-5"><p className="text-[12.5px] text-ink-faint">Comment il trouve ses clients</p><div className="mt-1.5 flex flex-wrap gap-1.5">{t.canaux.map((c) => <span key={c} className="rounded-md bg-accent-soft/70 text-accent-dark px-2.5 py-1 text-[13px] font-medium">{CANAL_FR[c] ?? c}</span>)}</div></div>}
          <div className="mt-6 px-5 sm:px-7 py-5 bg-paper/70 border-t border-line flex flex-wrap items-center gap-3">
            <button onClick={() => nav(`/explorer/lancer?d=${encodeURIComponent(r.domaine)}`)} className="rounded-xl bg-accent text-white px-6 py-3 text-[15px] font-bold hover:bg-accent-dark">Lancer ma version</button>
            {s?.statut === "ok" ? <button onClick={() => nav(`/explorer/${r.domaine}`)} className="rounded-xl border border-line bg-white px-5 py-3 text-[14.5px] font-semibold hover:border-ink-faint">Voir sa fiche complète</button>
              : <button onClick={lire} disabled={lecture} className="rounded-xl border border-line bg-white px-5 py-3 text-[14.5px] font-semibold hover:border-ink-faint disabled:opacity-60">{lecture ? "Lecture de son site…" : "Lire son site (prix, version gratuite)"}</button>}
            {r.trustmrr && <span className="text-[12px] text-ink-faint">Source : TrustMRR{t.synchro ? `, relevé le ${new Date(t.synchro).toLocaleDateString("fr-FR")}` : ""}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

// Fiche pas encore lue par Bingoo! : on montre ce que TrustMRR publie (chiffres Stripe), sans afficher de « Non » qu'on n'a pas vérifié
// « Décortiquer ce SaaS » : analyse REA de ses pages publiques, résumée en français
function Decortiquer({ s, ws }) {
  const toast = useToast();
  const nav = useNavigate();
  const [d, setD] = useState(undefined);
  const lire = () => fn("r/saas-decortiquer", { workspace_id: ws.id, domaine: s.domaine, lire: true }).then(setD, () => setD(null));
  useEffect(() => { if (ws?.id) lire(); }, [s.domaine, ws?.id]);
  useEffect(() => {
    if (!d || !["attente", "en_cours", "analyse"].includes(d.statut)) return;
    const t = setInterval(lire, 20000); return () => clearInterval(t);
  }, [d?.statut]);
  if (d === undefined) return null;
  const r = d?.resultat;
  const enCours = ["attente", "en_cours", "analyse"].includes(d?.statut);
  const lancer = () => fn("r/saas-decortiquer", { workspace_id: ws.id, domaine: s.domaine }).then(setD, (e) => toast(e.message, "bad"));
  if (!r) return (
    <section className="mt-4 rounded-2xl bg-white border border-line p-5">
      <h2 className="font-bold">Décortiquer {s.nom}</h2>
      <p className="mt-1 text-[13.5px] text-ink-soft">Bingoo! ouvre ses pages publiques dans un vrai navigateur et relève ses fonctionnalités, ses écrans, son parcours d'inscription et sa technique. Tu sais ce qu'il faut pour lancer ta version.</p>
      {enCours
        ? <p className="mt-3 flex items-center gap-2 text-[13.5px] text-ink-soft"><span className="h-2 w-2 rounded-full bg-accent animate-pulse" />{d.statut === "analyse" ? "Analyse terminée, Bingoo! rédige le résumé…" : "Analyse en cours, compte 10 à 20 minutes. Tu peux quitter la page."}</p>
        : <button onClick={lancer} className="mt-3 rounded-xl bg-ink text-white px-4 py-2.5 text-[14px] font-semibold">Décortiquer {s.nom}</button>}
    </section>
  );
  return (
    <section className="mt-4 rounded-2xl bg-white border border-line p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold">{s.nom} décortiqué</h2>
        <p className="text-[12px] text-ink-faint">{[`${r.source?.pages?.length ?? 0} pages lues`, r.source?.routes ? `${r.source.routes} écrans relevés` : null, r.source?.api ? `${r.source.api} appels relevés` : null, d.fait_at ? new Date(d.fait_at).toLocaleDateString("fr-FR") : null].filter(Boolean).join(" · ")}</p>
      </div>
      {r.resume && <p className="mt-2 text-[14.5px]">{r.resume}</p>}
      <div className="mt-4 grid lg:grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold text-[14px]">Fonctionnalités</h3>
          <ul className="mt-2 space-y-2">{(r.fonctionnalites ?? []).map((f, i) => (
            <li key={i} className="rounded-xl bg-paper px-3 py-2"><p className="text-[14px] font-semibold">{f.nom}</p><p className="text-[13px] text-ink-soft">{f.detail}</p>{f.preuve && <p className="mt-0.5 font-mono text-[11.5px] text-ink-faint break-all">{f.preuve}</p>}</li>
          ))}</ul>
        </div>
        <div className="space-y-4">
          {r.parcours?.length > 0 && <div><h3 className="font-semibold text-[14px]">Parcours client</h3><ol className="mt-2 space-y-1.5 list-decimal pl-5 text-[13.5px]">{r.parcours.map((x, i) => <li key={i}>{x}</li>)}</ol></div>}
          {r.tarifs?.length > 0 && <div><h3 className="font-semibold text-[14px]">Tarifs</h3><div className="mt-2 grid sm:grid-cols-2 gap-2">{r.tarifs.map((t, i) => <div key={i} className="rounded-xl bg-paper px-3 py-2"><p className="text-[13.5px] font-semibold">{t.formule} · {t.prix}</p><p className="text-[12.5px] text-ink-soft">{t.inclus}</p></div>)}</div></div>}
          {r.arguments?.length > 0 && <div><h3 className="font-semibold text-[14px]">Ce qu'il met en avant</h3><ul className="mt-2 space-y-1 text-[13.5px] list-disc pl-5">{r.arguments.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
          {(r.technologies?.length > 0 || r.integrations?.length > 0) && <div><h3 className="font-semibold text-[14px]">Technique et intégrations</h3><div className="mt-2 flex flex-wrap gap-1.5">{[...(r.technologies ?? []), ...(r.integrations ?? [])].slice(0, 16).map((x) => <span key={x} className="rounded-md bg-paper px-2 py-1 text-[12.5px]">{x}</span>)}{(r.technologies?.length ?? 0) + (r.integrations?.length ?? 0) > 16 && <span className="px-1 py-1 text-[12.5px] text-ink-faint">et {(r.technologies?.length ?? 0) + (r.integrations?.length ?? 0) - 16} autres</span>}</div></div>}
        </div>
      </div>
      {r.plan && (
        <div className="mt-5 rounded-xl border border-accent/40 bg-accent/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-[14px]">Ta version</h3>
            <button onClick={() => nav(`/explorer/lancer?d=${s.domaine}`)} className="rounded-xl bg-accent text-white px-4 py-2 text-[13.5px] font-bold hover:bg-accent-dark">Lancer ma version avec ces fonctions</button>
          </div>
          <div className="mt-2 grid sm:grid-cols-2 gap-4 text-[13.5px]">
            <div><p className="font-semibold">Pour démarrer</p><ul className="mt-1 list-disc pl-5 space-y-1">{(r.plan.indispensables ?? []).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
            <div><p className="font-semibold">Pour faire mieux</p><ul className="mt-1 list-disc pl-5 space-y-1">{(r.plan.pour_faire_mieux ?? []).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          </div>
        </div>
      )}
      <p className="mt-4 text-[11.5px] text-ink-faint">Relevé par REA sur les pages publiques de {s.nom}. Ta version reprend toutes ces fonctions, avec son propre code, ses propres textes et son propre design.</p>
    </section>
  );
}

function FicheTrustmrr({ s }) {
  const su = s.succes ?? {};
  const tuiles = s.trustmrr ? [] : [
    ["Abonnés actifs", su.abonnements ? Number(su.abonnements).toLocaleString("fr-FR") : null, "vérifié"],
    ["Revenu total encaissé", su.revenu_total ? dollar(Number(su.revenu_total)) : null, "depuis le lancement"],
    ["Créé en", su.fonde ? new Date(su.fonde).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : null, ""],
    ["À vendre", su.a_vendre ? "Oui, sur TrustMRR" : null, su.a_vendre ? "le fondateur accepte des offres" : ""],
  ].filter((t) => t[1]);
  return (
    <>
      {tuiles.length > 0 && <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">{tuiles.map(([t, v, sub]) => (
        <div key={t} className="rounded-2xl bg-white border border-line p-4"><p className="text-[12.5px] text-ink-faint">{t}</p><p className="mt-1 text-[19px] font-bold">{v}</p>{sub && <p className="text-[12px] text-ink-faint">{sub}</p>}</div>
      ))}</div>}
      <section className="mt-4 rounded-2xl bg-white border border-line p-5">
        {!s.trustmrr && su.probleme && su.probleme !== s.description && <><h2 className="font-bold">Le problème qu'il résout</h2><p className="mt-1 text-[14.5px]">{su.probleme}</p></>}
        {!s.trustmrr && su.prix && <><h2 className={cx("font-bold", su.probleme && su.probleme !== s.description && "mt-5")}>Son prix, selon sa fiche TrustMRR</h2><p className="mt-1 text-[14.5px]">{su.prix}</p></>}
        <p className="mt-5 rounded-xl bg-paper px-4 py-3 text-[13px] text-ink-soft">Fiche importée de TrustMRR : le revenu et les abonnés viennent directement de son outil de paiement. Bingoo! n'a pas encore lu son site : la description en français, les formules, la version gratuite, le recrutement et la méthode d'acquisition s'ajouteront à sa première lecture.</p>
        <a href={`https://${s.domaine}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-[13.5px] font-semibold text-accent-dark hover:underline">Voir son site →</a>
      </section>
    </>
  );
}

function Classement() {
  const nav = useNavigate();
  const [tri, setTri] = useState("encaisse");
  const [rows, setRows] = useState(undefined);
  useEffect(() => { setRows(undefined); supabase.rpc("saas_classement", { p_tri: tri }).then(({ data }) => setRows(data ?? [])); }, [tri]);
  const info = ONGLETS_CLASSEMENT.find((o) => o[0] === tri);
  const vitrine = !!rows?.some((x) => x.vitrine || x.libre);
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <p className="text-[12.5px] font-bold tracking-wider text-accent-dark">CLASSEMENT</p>
      <h1 className="text-[34px] font-black leading-tight tracking-tight" style={HF}>Les SaaS qui grossissent le plus vite.</h1>
      <p className="mt-1 text-ink-soft max-w-3xl">Uniquement des revenus vérifiés directement chez leur prestataire de paiement (Stripe, Dodo, Lemon Squeezy…, via TrustMRR), pas des chiffres déclarés. Chaque MRR affiché a moins de 45 jours, avec sa date de relevé ; la petite courbe montre le revenu encaissé chaque mois.</p>
      <div className="mt-5 flex flex-wrap gap-1.5">{ONGLETS_CLASSEMENT.map(([k, l]) => <Chip key={k} on={tri === k} onClick={() => setTri(k)}>{l}</Chip>)}</div>
      <p className="mt-2 text-[12.5px] text-ink-faint">{info[2]}</p>
      {rows === undefined ? <p className="py-16 text-center text-ink-soft">Chargement…</p> : !rows.length ? <p className="py-16 text-center text-ink-soft">Le classement se remplit : Bingoo! lit en ce moment les revenus vérifiés de milliers de SaaS. Reviens dans quelques heures.</p> : (
        <div className="mt-4 rounded-2xl border border-line bg-white overflow-hidden">
          <div className="flex items-center gap-3 sm:gap-4 px-3 sm:px-5 py-2 border-b border-line bg-paper/60 text-[11.5px] font-semibold text-ink-faint">
            <span className="w-7" /><span className="w-10" /><span className="flex-1">SaaS</span>
            <span className="hidden lg:block w-44">Fondateur</span>
            <span className="hidden md:block w-28" title="Revenu réellement encaissé chaque mois (mois terminés)">Encaissé par mois</span>
            <span className="w-24 text-right" title="Revenu relu chez le prestataire de paiement">{tri === "encaisse" ? "Encaissé 30 j" : "MRR actuel"}</span>
            <span className="w-20 text-right">{tri === "trimestre" ? "3 mois" : "30 jours"}</span>
          </div>
          {rows.map((x, i) => {
            const pts = (x.courbe ?? []).map((c) => ({ n: c.v }));
            const crois = tri === "trimestre" ? x.crois_3m : x.crois_30j;
            const ouvrir = () => x.statut === "ok" ? nav(`/explorer/${x.domaine}`) : window.open(x.source, "_blank", "noopener");
            return (
              <button key={x.domaine} onClick={ouvrir} className="w-full text-left flex items-center gap-3 sm:gap-4 px-3 sm:px-5 py-3 border-b border-line last:border-0 hover:bg-paper/60">
                <span className={cx("w-7 text-right tnum font-black", i < 3 ? "text-accent-dark text-[18px]" : "text-ink-faint")}>{i + 1}</span>
                <CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="w-10 h-10 shrink-0" pad="p-1.5" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold truncate">{x.nom} <span className="font-normal">{drapeau(x.pays)}</span></p>
                  <p className="text-[12.5px] text-ink-faint truncate">{x.categorie ?? (x.marches ?? []).filter((m) => m !== "SaaS").slice(0, 2).map(marcheFr).join(" · ")} · {x.domaine}{x.fonde ? ` · créé en ${x.fonde.slice(0, 4)}` : ""}</p>
                </div>
                {x.fondateurs?.[0] && <Fondateur f={x.fondateurs[0]} className="hidden lg:flex w-44" />}
                <div className="hidden md:block w-28">{pts.length > 1 && <Sparkline pts={pts} h={30} />}</div>
                {x.vitrine ? <div className="w-24 text-right"><Floute i={i} suffixe="" /></div> : <div className="w-24 text-right"><p className="font-bold tnum">{dollar(tri === "encaisse" ? x.j30 : x.mrr ?? x.revenu_mois)}</p><p className="text-[11.5px] text-ink-faint" title={x.verifie_at ? `Relu le ${new Date(x.verifie_at).toLocaleDateString("fr-FR")}` : undefined}>{x.verifie_at ? `${x.paiement ? x.paiement.replace(/\s*\(.*\)/, "") + ", " : ""}${new Date(x.verifie_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : x.mrr ? "MRR" : "par mois"}</p></div>}
                <div className="w-20 text-right">{crois != null && <span className={cx("inline-block rounded-lg px-2 py-1 text-[12.5px] font-bold tnum", crois > 0 ? "bg-[#DCFCE7] text-[#166534]" : crois < 0 ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-paper text-ink-soft")}>{crois > 0 ? "+" : ""}{Number(crois).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} %</span>}</div>
              </button>
            );
          })}
        </div>
      )}
      {vitrine && <VitrineFin quoi="SaaS du classement" />}
    </div>
  );
}

// ---------------------------------------------------------------- SaaS qui s'endorment : à racheter, ou leurs clients à récupérer
const couleurScore = (n) => n >= 60 ? "#B91C1C" : n >= 45 ? "#1765E8" : "#D97706";
const ScoreSommeil = ({ n }) => (
  <div className="w-24 shrink-0"><div className="flex items-baseline justify-between"><span className="text-[18px] font-black tnum" style={{ color: couleurScore(n), ...HF }}>{n}</span><span className="text-[10.5px] text-ink-faint">/ 100</span></div><div className="h-1.5 rounded-full bg-paper overflow-hidden"><div className="h-full rounded-full" style={{ width: `${n}%`, background: couleurScore(n) }} /></div></div>
);
const messageRachat = (x) => `Bonjour,

Je suis ${"{ton prénom}"}, entrepreneur dans le logiciel. J'utilise et j'apprécie ${x.nom}, et je cherche à reprendre un logiciel ${x.categorie ? `de ${x.categorie.toLowerCase()} ` : ""}déjà apprécié de ses clients pour continuer à le développer.

Envisageriez-vous de céder ${x.nom}, ou d'en discuter ? Je peux reprendre le produit, ses clients et son support, avec une transition à votre rythme.

Un appel de 20 minutes la semaine prochaine vous conviendrait-il ?

Bien cordialement,
${"{ton prénom}"}`;

function Approcher({ x, onClose }) {
  const toast = useToast();
  const [t, setT] = useState(messageRachat(x));
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 grid place-items-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl p-5">
        <div className="flex items-start justify-between gap-3"><div><p className="font-bold text-[18px]">Approcher l'éditeur de {x.nom}</p><p className="text-[13px] text-ink-faint">Un message court et respectueux, à envoyer toi-même depuis ta boîte.</p></div><button onClick={onClose} className="text-ink-faint hover:text-ink text-[22px] leading-none">×</button></div>
        <textarea value={t} onChange={(e) => setT(e.target.value)} rows={13} className="mt-3 w-full rounded-xl border border-line p-3 text-[14px] outline-none focus:border-ink" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => navigator.clipboard?.writeText(t).then(() => toast("Message copié"))} className="rounded-xl bg-ink text-white px-4 py-2.5 text-[14px] font-bold">Copier le message</button>
          {x.contact ? <a href={x.contact} target="_blank" rel="noreferrer" className="rounded-xl border border-line px-4 py-2.5 text-[14px] font-semibold hover:border-ink-faint">Sa page de contact ↗</a> : <a href={`https://${x.domaine}`} target="_blank" rel="noreferrer" className="rounded-xl border border-line px-4 py-2.5 text-[14px] font-semibold hover:border-ink-faint">Son site ↗</a>}
        </div>
        <p className="mt-2 text-[12px] text-ink-faint">Remplace {"{ton prénom}"}. Écris à l'adresse de contact officielle de l'entreprise, une seule fois, et relance au plus une fois.</p>
      </div>
    </div>
  );
}

function BlocEndormi({ d, s }) {
  const nav = useNavigate();
  const [ouvert, setOuvert] = useState(false);
  return (
    <section className="mt-4 rounded-2xl bg-[#FDF0EC] border border-[#F5C9B8] p-5">
      <div className="flex flex-wrap items-start gap-4">
        <ScoreSommeil n={d.score} />
        <div className="flex-1 min-w-[240px]"><h2 className="font-bold">{s.nom} s'endort</h2><p className="text-[13px] text-ink-soft">Indices relevés{d.depuis ? ` depuis le ${new Date(d.depuis).toLocaleDateString("fr-FR")}` : ""} : à racheter, ou ses clients à récupérer.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{(d.signes ?? []).map((g) => <span key={g.t} className="rounded-full bg-white px-2.5 py-1 text-[12px] font-medium text-[#9A3412]">{g.t}</span>)}</div></div>
        <div className="flex flex-wrap gap-2"><button onClick={() => setOuvert(true)} className="rounded-xl bg-ink text-white px-4 py-2.5 text-[14px] font-bold">Approcher l'éditeur</button><button onClick={() => nav(`/explorer/lancer?d=${s.domaine}`)} className="rounded-xl bg-white border border-line px-4 py-2.5 text-[14px] font-semibold">Récupérer ses clients</button></div>
      </div>
      {ouvert && <Approcher x={{ ...s, contact: d.contact }} onClose={() => setOuvert(false)} />}
    </section>
  );
}

function Racheter() {
  const nav = useNavigate();
  const [cat, setCat] = useState("");
  const [l, setL] = useState(null);
  const [toutes, setToutes] = useState([]);
  const [appro, setAppro] = useState(null);
  const [clients, setClients] = useState(null);
  useEffect(() => { setL(null); supabase.rpc("saas_endormis", { p_categorie: cat || null }).then(({ data }) => { setL(data ?? []); if (!cat) setToutes([...new Set((data ?? []).map((x) => x.categorie))].sort()); }); }, [cat]);
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-[30px] font-black tracking-tight" style={HF}>Les SaaS qui s'endorment</h1>
      <p className="text-ink-soft max-w-3xl">Plus de nouveautés, un pied de page figé, plus de recrutements, du trafic en baisse, des prix qui ne bougent plus : ces SaaS ralentissent. Une cible à racheter (leurs fondateurs sont souvent prêts à vendre), ou des clients à récupérer avec ton propre SaaS. Recalculé chaque nuit ; ceux qui s'endorment dans tes catégories arrivent dans l'e-mail du lundi.</p>
      <div className="mt-4 flex flex-wrap gap-1.5"><Chip on={!cat} onClick={() => setCat("")}>Toutes les catégories</Chip>{toutes.map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(cat === c ? "" : c)}>{c}</Chip>)}</div>
      {l === null ? <div className="py-16 grid place-items-center"><Spinner /></div> : !l.length ? <p className="mt-6 text-ink-soft">Aucun SaaS endormi repéré dans cette catégorie pour l'instant.</p> : (
        <div className="mt-4 rounded-2xl bg-white border border-line overflow-hidden">
          {l.map((x) => (
            <div key={x.domaine} className="px-4 py-3.5 border-t border-line first:border-0">
              <div className="flex flex-wrap items-center gap-3">
                <ScoreSommeil n={x.score} />
                <CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="w-9 h-9" />
                <div className="min-w-[200px] flex-1"><button onClick={() => nav(`/explorer/${x.domaine}`)} className="font-semibold hover:underline">{x.nom}</button>{x.suivi && <span className="ml-2 rounded-full bg-paper px-2 py-0.5 text-[11px] font-bold text-ink-faint">SUIVI</span>}<p className="text-[12.5px] text-ink-faint">{x.categorie}{x.pays ? ` · ${x.pays}` : ""}{x.prix_entree_eur != null ? ` · dès ${x.prix_entree_eur} €/mois` : ""}{x.rang_web ? ` · N° ${Number(x.rang_web).toLocaleString("fr-FR")} mondial` : ""}{x.depuis ? ` · signalé le ${new Date(x.depuis).toLocaleDateString("fr-FR")}` : ""}</p></div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setAppro(x)} className="rounded-xl bg-ink text-white px-3 py-2 text-[13px] font-bold">Approcher l'éditeur</button>
                  <button onClick={() => nav(`/explorer/lancer?d=${x.domaine}`)} className="rounded-xl border border-line px-3 py-2 text-[13px] font-semibold hover:border-ink-faint">Récupérer ses clients</button>
                  <button onClick={() => setClients(clients === x.domaine ? null : x.domaine)} className="rounded-xl border border-line px-3 py-2 text-[13px] font-semibold hover:border-ink-faint">{clients === x.domaine ? "Fermer" : "Ses clients probables"}</button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 pl-[108px] max-sm:pl-0">{(x.signes ?? []).map((g) => <span key={g.t} className="rounded-full bg-[#FDF0EC] px-2.5 py-1 text-[12px] font-medium text-[#9A3412]">{g.t} <span className="opacity-60">+{g.p}</span></span>)}</div>
              {clients === x.domaine && <div className="mt-3"><Clients domaine={x.domaine} titre={`Les clients probables de ${x.nom}`} /></div>}
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-[12px] text-ink-faint">Indices lus sur les sites publics et dans les relevés de Bingoo!, pas une certitude : vérifie avant d'approcher un fondateur. « Ses clients probables » : les entreprises du type de celles qui achètent ce logiciel, comptées dans le registre officiel.</p>
      {appro && <Approcher x={appro} onClose={() => setAppro(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------- Carte du monde
const IleSaas = lazy(() => charger(() => import("../components/IleSaas")));
const ASTUCES = [
  "Clique sur une île pour y débarquer. Glisse pour te déplacer, molette ou pincement pour zoomer.",
  "Les bateaux qui naviguent sont des SaaS à vendre : clique dessus.",
  "La Tour des records grandit avec le nombre de SaaS à plus de 10 000 $ par mois.",
  "Le Sage, sur sa caisse, répond à tes questions : « trouve-moi 3 SaaS TikTok qui scalent ».",
  "La nuit, les fenêtres s'allument et le phare balaie la mer.",
];
function Carte() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [d, setD] = useState(null);
  const [lieu, setLieu] = useState(null);
  const [vente, setVente] = useState(null);
  const [nuit, setNuit] = useState(() => { const h = new Date().getHours(); return h >= 20 || h < 7; });
  const [astuce, setAstuce] = useState(0);
  const [pays, setPays] = useState(false);
  const [data, setData] = useState(null);
  const [apps, setApps] = useState([]);
  useEffect(() => { supabase.rpc("saas_ile", { ws: ws.id }).then(({ data: x }) => setD(x ?? {})); }, [ws.id]);
  useEffect(() => { const i = setInterval(() => setAstuce((a) => (a + 1) % ASTUCES.length), 7000); return () => clearInterval(i); }, []);
  useEffect(() => { if (pays && !data) { supabase.rpc("saas_carte", { ws: ws.id }).then(({ data: x }) => setData(x ?? [])); supabase.rpc("saas_apps_monde").then(({ data: x }) => setApps(x ?? [])); } }, [pays, data, ws.id]);
  const ouvrir = (id, v) => { if (id === "bateau") { setVente(v); setLieu("bateau"); return; } setLieu(id); };
  if (pays) return <AtlasPays data={data} retour={() => setPays(false)} nuit={nuit} setNuit={setNuit} />;
  const fiche = {
    classement: { titre: "La Tour des records", phrase: "Les SaaS qui encaissent le plus, revenus relus chez leur outil de paiement.", corps: (d?.records ?? []).map((r, i) => [`${i + 1}. ${r.nom}`, `${dollar(r.j30)} en 30 j`]), bouton: "Voir le classement", page: "/explorer/classement" },
    niches: { titre: "Le Château des niches", phrase: "Une tour par grande niche. Entre pour voir les 84 marchés précis.", corps: (d?.niches ?? []).map((n) => [`${n.emoji} ${n.nom}`, `${n.n_rev} rentables`]), bouton: "Entrer dans le château", page: "/explorer/niches" },
    phare: { titre: "Le Phare de ce qui monte", phrase: "Il éclaire la niche qui grandit le plus en ce moment.", corps: d?.monte ? [[`${d.monte.emoji} ${d.monte.nom}`, `+${d.monte.crois_med} % en 30 j`]] : [], bouton: "Voir ce qui monte", page: "/explorer/marche" },
    marche: { titre: "Le Marché", phrase: "On y achète et on y vend des SaaS qui tournent déjà.", corps: (d?.ventes ?? []).slice(0, 5).map((v) => [v.nom, v.prix ? dollar(v.prix) : "à discuter"]), bouton: `Voir les ${d?.nb_ventes ?? ""} SaaS à vendre`, page: "/explorer/vendre" },
    chantier: { titre: "Le Chantier naval", phrase: "Ici on construit ta version : choisis un SaaS qui marche, Bingoo! la construit à ton nom.", corps: [["SaaS prêts à lancer", Number(d?.a_copier ?? 0).toLocaleString("fr-FR")], ["Avec un revenu vérifié", Number(d?.verifies ?? 0).toLocaleString("fr-FR")]], bouton: "Choisir un SaaS à lancer", page: "/explorer/copier" },
    createurs: { titre: "L'Île des créateurs", phrase: "Une maison par SaaS construit sur Bingoo!.", corps: [["SaaS construits", d?.apps ?? 0], ["Les tiens", d?.mes_apps ?? 0]], bouton: "Voir mes SaaS", page: "/explorer/createurs" },
    atlas: { titre: "L'Atlas des pays", phrase: "Le monde des SaaS par continent et par pays.", corps: [["Pays représentés", d?.pays ?? 0], ["SaaS dans la bibliothèque", Number(d?.total ?? 0).toLocaleString("fr-FR")]], bouton: "Ouvrir l'atlas", page: null },
    sage: { titre: "Le Sage", phrase: "Pose-lui ta question comme à un ami : il répond avec les vrais chiffres.", corps: [["« Trouve-moi 3 SaaS TikTok qui scalent »", ""], ["« Un petit SaaS à racheter dans l'immobilier »", ""]], bouton: "Lui poser une question", page: "/explorer/demande" },
    bateau: vente ? { titre: vente.nom, phrase: "Ce bateau est à vendre.", corps: [["Prix demandé", vente.prix ? dollar(vente.prix) : "à discuter"]], bouton: "Voir ses chiffres", page: `/explorer/chiffres?u=${encodeURIComponent(vente.domaine)}` } : null,
  }[lieu];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
      <div className="relative h-[72vh] min-h-[480px] overflow-hidden rounded-3xl" style={{ background: nuit ? "#0B2347" : "#1D6FC0" }}>
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center"><Spinner /></div>}>{d && <IleSaas d={d} nuit={nuit} onLieu={ouvrir} />}</Suspense>
        <div className="absolute left-3 top-3 z-20 flex max-w-[min(420px,calc(100%-24px))] items-start gap-3 rounded-2xl bg-[#1A1340]/90 p-3 text-white shadow-lg">
          <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden>
            <rect width="64" height="64" rx="14" fill="#2B1F6B" />
            <path d="M22 50c-2-14 4-28 16-30 9-1 14 6 12 14-1 5-5 8-10 8l4 8z" fill="#1765E8" />
            <path d="M38 20c6-1 11 3 12 9l-8-2z" fill="#F6C343" />
            <path d="M50 29l7 3-7 3z" fill="#F6C343" /><circle cx="44" cy="27" r="2.6" fill="#16213A" /><circle cx="45" cy="26" r="0.9" fill="#fff" />
            <path d="M24 44c-6 2-9 8-8 13 5-2 9-6 10-11z" fill="#2F9E92" /><path d="M30 18c-1-5 2-9 6-10-1 4 0 7 2 9z" fill="#D8433A" />
          </svg>
          <div className="min-w-0"><p className="text-[13px] font-black" style={HF}>Coco, ta guide</p><p key={astuce} className="text-[12.5px] leading-snug text-white/80">{ASTUCES[astuce]}</p></div>
        </div>
        <button onClick={() => setNuit(!nuit)} className="absolute right-3 top-3 z-20 rounded-xl bg-[#1A1340]/90 px-3 py-2 text-[13px] font-bold text-white shadow-lg">{nuit ? "Jour" : "Nuit"}</button>
        {fiche && (
          <div className="absolute bottom-3 left-3 z-20 w-[min(360px,calc(100%-70px))] rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2"><p className="text-[19px] font-black leading-tight" style={HF}>{fiche.titre}</p><button onClick={() => setLieu(null)} aria-label="Fermer" className="text-ink-faint hover:text-ink text-[18px] leading-none">×</button></div>
            <p className="mt-1 text-[13px] text-ink-soft">{fiche.phrase}</p>
            {fiche.corps.length > 0 && <ul className="mt-3 space-y-1.5">{fiche.corps.map(([a, b]) => <li key={a} className="flex items-baseline justify-between gap-3 text-[13.5px]"><span className="truncate">{a}</span>{b !== "" && <b className="tnum shrink-0">{b}</b>}</li>)}</ul>}
            <button onClick={() => fiche.page ? nav(fiche.page) : setPays(true)} className="mt-4 w-full rounded-xl bg-accent text-white py-2.5 text-[14px] font-bold hover:bg-accent-dark">{fiche.bouton}</button>
          </div>
        )}
      </div>
    </div>
  );
}

// L'Atlas des pays, dans le même monde 3D que l'archipel : une île par continent, un immeuble par pays
function AtlasPays({ data, retour, nuit, setNuit }) {
  const nav = useNavigate();
  const [ile, setIle] = useState(null);
  const [pays, setPays] = useState(null);
  const [ileDe, setIleDe] = useState(null);
  useEffect(() => { import("../components/IsoMonde").then((m) => setIleDe(m.ILE_DE)); }, []);
  const choisir = (id, code) => { if (id === "pays") { setPays(code); return; } setPays(null); setIle(id); };
  const p = pays ? (data ?? []).find((q) => q.pays === pays) : null;
  const liste = ile && ileDe ? (data ?? []).filter((q) => ileDe[q.pays] === ile).sort((a, b) => b.n - a.n) : [];
  const NOMS = { amnord: "Amérique du Nord", europe: "Europe", asie: "Asie", amsud: "Amérique du Sud", afrique: "Afrique", oceanie: "Océanie" };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
      <div className="relative h-[72vh] min-h-[480px] overflow-hidden rounded-3xl" style={{ background: nuit ? "#0B2347" : "#1D6FC0" }}>
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center"><Spinner /></div>}>{data && ileDe ? <IleSaas mode="atlas" pays={data} ileDe={ileDe} nuit={nuit} onLieu={choisir} /> : <div className="absolute inset-0 grid place-items-center"><Spinner /></div>}</Suspense>
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2">
          <button onClick={retour} className="rounded-xl bg-[#1A1340]/90 px-3 py-2 text-[13px] font-bold text-white shadow-lg">Retour à l'archipel</button>
        </div>
        {!p && !ile && <p className="absolute bottom-3 left-3 z-20 max-w-[min(420px,calc(100%-70px))] rounded-xl bg-[#1A1340]/90 px-3 py-2 text-[13px] text-white/85 shadow-lg">Une île par continent, un immeuble par pays : plus il est haut, plus il compte de SaaS. Survole un immeuble, clique pour ses SaaS.</p>}
        <button onClick={() => setNuit(!nuit)} className="absolute right-3 top-3 z-20 rounded-xl bg-[#1A1340]/90 px-3 py-2 text-[13px] font-bold text-white shadow-lg">{nuit ? "Jour" : "Nuit"}</button>
        {(p || ile) && (
          <div className="absolute bottom-3 left-3 z-20 w-[min(360px,calc(100%-70px))] max-h-[62%] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[19px] font-black leading-tight" style={HF}>{p ? `${drapeau(p.pays)} ${PAYS[p.pays] ?? p.pays}` : NOMS[ile]}</p>
              <button onClick={() => { if (p) setPays(null); else setIle(null); }} aria-label="Fermer" className="text-ink-faint hover:text-ink text-[18px] leading-none">×</button>
            </div>
            {p ? <>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">{[[p.n, "SaaS"], [p.recrutent ?? 0, "recrutent"], [p.postes ?? 0, "postes ouverts"]].map(([v, l]) => <div key={l} className="rounded-xl bg-paper py-2"><p className="text-[18px] font-black tnum">{Number(v).toLocaleString("fr-FR")}</p><p className="text-[11px] text-ink-faint">{l}</p></div>)}</div>
              {(p.phares ?? []).length > 0 && <ul className="mt-3 space-y-1.5">{p.phares.slice(0, 5).map((x) => <li key={x.domaine}><button onClick={() => nav(`/explorer/${x.domaine}`)} className="w-full flex items-center gap-2.5 rounded-xl border border-line px-2.5 py-1.5 text-left hover:border-ink-faint"><CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="w-7 h-7" /><span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{x.nom}</span></button></li>)}</ul>}
              <button onClick={() => nav(`/explorer?pays=${p.pays}`)} className="mt-3 w-full rounded-xl bg-accent text-white py-2.5 text-[14px] font-bold hover:bg-accent-dark">Voir les {Number(p.n).toLocaleString("fr-FR")} SaaS</button>
            </> : <ul className="mt-2 space-y-0.5">{liste.slice(0, 14).map((q) => (
              <li key={q.pays}><button onClick={() => setPays(q.pays)} className="w-full flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-paper"><span className="text-[18px]">{drapeau(q.pays)}</span><span className="flex-1 text-[14px] truncate">{PAYS[q.pays] ?? q.pays}</span><b className="tnum text-[13.5px]">{Number(q.n).toLocaleString("fr-FR")}</b></button></li>
            ))}</ul>}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Comparer
function Comparer() {
  const nav = useNavigate();
  const { ws } = useWs();
  const { search } = useLocation();
  const doms = useMemo(() => (new URLSearchParams(search).get("d") ?? "").split(",").filter(Boolean).slice(0, 4), [search]);
  const [l, setL] = useState(null);
  useEffect(() => { Promise.all(doms.map((d) => supabase.rpc("saas_fiche", { ws: ws.id, d }).then(({ data }) => data))).then(setL); }, [doms, ws.id]);
  if (!l) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  const ok = l.filter((x) => x?.saas).map((x) => ({ ...x.saas, ev: x.evenements ?? [] }));
  const bloques = l.filter((x) => x?.limite);
  // Lequel copier : revenu prouvé et facilité de copie, en écartant ce que Bingoo! ne sait pas construire
  const note = (s) => (s.copiable ?? 0) - (s.constructible === false ? 100 : 0);
  const meilleur = ok.length > 1 ? [...ok].sort((a, b) => note(b) - note(a))[0] : null;
  const lignes = [
    ["Revenu prouvé", (s) => s.succes?.preuve ? <span className={preuveFaible(s.succes) ? "text-ink-soft" : "text-[#78350F]"}>{preuveFaible(s.succes) ? "" : ""}{s.succes.preuve}</span> : "—"],
    ["Facile à lancer", (s) => s.copiable != null ? <div><b>{s.copiable}/100</b>{(s.copiable_raisons ?? []).slice(0, 3).map((r) => <div key={r} className="text-[12.5px] text-ink-soft">{r}</div>)}</div> : "—"],
    ["Bingoo! sait le construire", (s) => s.constructible === false ? <span className="text-[#9A3412]">Oui, version adaptée</span> : s.constructible ? <span className="text-[#15803D]">Oui</span> : "—"],
    ["Niche", (s) => s.niche ?? "—"],
    ["Catégorie", (s) => s.categorie], ["Pays", (s) => s.pays ? `${drapeau(s.pays)} ${PAYS[s.pays] ?? s.pays}` : "—"],
    ["Prix d'entrée", (s) => s.prix_entree_eur != null ? `${s.prix_entree_eur} €/mois` : usage(s) ? `À l'usage : ${usage(s)}` : s.sur_devis ? "Sur devis" : "Non affiché"],
    ["Version gratuite", (s) => s.gratuit ? "Oui" : "Non"], ["Essai", (s) => s.essai ?? "—"],
    ["Formules", (s) => (s.formules ?? []).map((f) => `${f.nom} : ${f.prix}`).join(" · ") || "—"],
    ["Recrute", (s) => s.recrute ? `Oui${s.postes ? ` · ${s.postes} postes` : ""}` : "Non"], ["Dernière nouveauté", (s) => date(s.nouveaute) ?? "—"],
    ["Score de croissance", (s) => s.score_croissance ?? "—"],
    ["Méthode d'acquisition", (s) => METHODE.filter(([k]) => s.methode?.[k]).map(([, t]) => t).join(", ") || "—"],
    ["Outils du site", (s) => (s.outils ?? []).filter((o) => o.toLowerCase() !== (s.nom ?? "").toLowerCase()).slice(0, 6).join(", ") || "—"],
    ["Derniers changements", (s) => s.ev.slice(0, 3).map((e, i) => <div key={i}>{evTexte(e)}</div>)],
  ];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <button onClick={() => nav("/explorer")} className="text-[13.5px] text-ink-soft hover:text-ink">← Explorer</button>
      <h1 className="mt-2 text-[30px] font-black tracking-tight" style={HF}>Comparaison</h1>
      {bloques.length > 0 && <p className="mt-2 rounded-xl bg-accent-soft px-4 py-3 text-[14px] text-accent-dark">{bloques.map((b) => b.nom).join(", ")} : limite de fiches de la semaine atteinte.</p>}
      {meilleur && note(meilleur) > 0 && <p className="mt-3 rounded-xl bg-[#DCFCE7] px-4 py-3 text-[14px] text-[#166534]"><b>À lancer en premier : {meilleur.nom}</b>. Le revenu y est prouvé, une petite équipe peut le refaire et Bingoo! sait le construire.</p>}
      <div className="mt-4 rounded-2xl bg-white border border-line overflow-x-auto">
        <table className="w-full text-[14px] min-w-[760px]">
          <thead><tr className="border-b border-line"><th className="w-44" />{ok.map((s) => (
            <th key={s.id} className="px-4 py-4 text-left align-top"><button onClick={() => nav(`/explorer/${s.domaine}`)} className="flex items-center gap-3 text-left"><CompanyLogo name={s.nom} url={`https://${s.domaine}`} /><span><span className="block font-bold text-[16px]">{s.nom}</span><span className="block text-[12.5px] text-ink-faint font-normal">{s.domaine}</span></span></button></th>
          ))}</tr></thead>
          <tbody>{lignes.map(([t, f]) => (
            <tr key={t} className="border-b border-line last:border-0 align-top"><td className="px-4 py-3 text-[12.5px] font-semibold text-ink-faint">{t}</td>{ok.map((s) => <td key={s.id} className="px-4 py-3">{f(s)}</td>)}</tr>
          ))}
          <tr><td />{ok.map((s) => <td key={s.id} className="px-4 py-4"><button onClick={() => nav(`/explorer/lancer?d=${s.domaine}`)} className={cx("rounded-xl px-4 py-2.5 text-[13.5px] font-bold", meilleur?.id === s.id ? "bg-accent text-white hover:bg-accent-dark" : "border border-line bg-white hover:border-ink")}>Lancer ma version</button></td>)}</tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}


// ---------------------------------------------------------------- Suivre (un SaaS ou une catégorie) et « Mes suivis »
function BoutonSuivre({ saasId, categorie, petit }) {
  const { ws } = useWs();
  const toast = useToast();
  const [on, setOn] = useState(null);
  useEffect(() => {
    let q = supabase.from("saas_suivis").select("id").eq("workspace_id", ws.id);
    q = saasId ? q.eq("saas_id", saasId) : q.eq("categorie", categorie);
    q.maybeSingle().then(({ data }) => setOn(data?.id ?? false));
  }, [ws.id, saasId, categorie]);
  const basculer = async () => {
    if (on) { await supabase.from("saas_suivis").delete().eq("id", on); setOn(false); toast(categorie ? `Tu ne suis plus « ${categorie} »` : "Tu ne suis plus ce SaaS"); return; }
    const { data, error } = await supabase.from("saas_suivis").insert({ workspace_id: ws.id, ...(saasId ? { saas_id: saasId } : { categorie }) }).select("id").single();
    if (error) { toast(/Starter|offre/i.test(error.message) ? error.message : "Impossible pour l'instant, réessaie", "bad"); return; }
    setOn(data.id); toast(categorie ? `Tu suis « ${categorie} » : chaque lundi, ce qui a bougé` : "Suivi : chaque lundi, ce qui a bougé");
  };
  if (on === null) return null;
  return petit ? (
    <Chip on={!!on} onClick={basculer}>{on ? `✓ Catégorie suivie` : `Suivre « ${categorie} »`}</Chip>
  ) : (
    <button onClick={basculer} title="Alerte chaque lundi quand ses prix, son recrutement ou ses nouveautés bougent" className={cx("rounded-xl px-4 py-2.5 text-[14px] font-bold transition border", on ? "bg-white border-ink" : "bg-white border-line hover:border-ink/30")}>{on ? "✓ Suivi" : "Suivre"}</button>
  );
}

function Suivis() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [r, setR] = useState(null);
  const [tri, setTri] = useState({ k: "prix", sens: 1 });
  const charger = () => supabase.rpc("saas_mes_suivis", { ws: ws.id, jours: 30 }).then(({ data }) => setR(data ?? { saas: [], categories: [], fil: [] }));
  useEffect(() => { charger(); }, [ws.id]);
  const retirerCat = async (c) => { await supabase.from("saas_suivis").delete().eq("workspace_id", ws.id).eq("categorie", c); charger(); };
  if (!r) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  const vide = !r.saas.length && !r.categories.length;
  const estMoi = (x) => r.moi && (x.domaine === r.moi || r.moi.endsWith("." + x.domaine));
  const moi = r.saas.find(estMoi);
  const autres = r.saas.filter((x) => !estMoi(x));
  // Chiffres du tableau de bord, calculés sur les concurrents (sans ton propre SaaS)
  const prix = autres.map((x) => x.prix_entree_eur).filter((v) => v != null).sort((a, b) => a - b);
  const mediane = prix.length ? (prix.length % 2 ? prix[(prix.length - 1) / 2] : Math.round((prix[prix.length / 2 - 1] + prix[prix.length / 2]) / 2)) : null;
  const recrutent = autres.filter((x) => x.recrute), postes = autres.reduce((n, x) => n + (x.postes ?? 0), 0);
  const mois = Date.now() - 30 * 864e5;
  const nouveaux = autres.filter((x) => x.nouveaute && Date.parse(x.nouveaute) > mois).length;
  const changements = r.fil.length;
  const ecart = moi?.prix_entree_eur != null && mediane ? Math.round(((moi.prix_entree_eur - mediane) / mediane) * 100) : null;
  // Courbe : postes ouverts chez les concurrents suivis, semaine par semaine
  const sem = new Map();
  for (const x of autres) for (const p of x.releves ?? []) { const d = new Date(p.at); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const k = d.toISOString().slice(0, 10); const v = sem.get(k) ?? {}; v[x.id] = p.postes ?? 0; sem.set(k, v); }
  const courbe = [...sem.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({ v: Object.values(v).reduce((a, b) => a + b, 0), label: new Date(k).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) }));
  const COL = {
    nom: (x) => x.nom.toLowerCase(), prix: (x) => x.prix_entree_eur ?? 1e9, postes: (x) => -(x.postes ?? 0),
    nouveaute: (x) => -(x.nouveaute ? Date.parse(x.nouveaute) : 0), rang: (x) => x.rang_web ?? 1e9, chg: (x) => -(x.changements ?? 0),
  };
  const lignes = [...autres].sort((a, b) => { const va = COL[tri.k](a), vb = COL[tri.k](b); return (va > vb ? 1 : va < vb ? -1 : 0) * tri.sens; });
  const Th = ({ k, children, className }) => <th className={cx("px-3 py-2.5 font-medium cursor-pointer select-none hover:text-ink whitespace-nowrap", className)} onClick={() => setTri((t) => ({ k, sens: t.k === k ? -t.sens : 1 }))}>{children}{tri.k === k ? (tri.sens > 0 ? " ↓" : " ↑") : ""}</th>;
  const Ligne = ({ x, toi }) => {
    const pts = (x.releves ?? []).map((p) => ({ n: p.postes ?? 0 }));
    const prixAvant = (x.releves ?? []).filter((p) => p.prix != null).slice(-2, -1)[0]?.prix;
    return (
      <tr onClick={() => nav(`/explorer/${x.domaine}`)} className={cx("border-t border-line cursor-pointer hover:bg-paper/60 align-middle", toi && "bg-[#FFF7F3]")}>
        <td className="px-3 py-2.5"><div className="flex items-center gap-2.5 min-w-[180px]"><CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="w-8 h-8" /><span className="min-w-0"><span className="font-semibold">{x.nom}</span> {drapeau(x.pays)}{toi && <span className="ml-1.5 rounded bg-accent text-white px-1.5 py-0.5 text-[10.5px] font-bold">TOI</span>}<span className="block text-[12px] text-ink-faint truncate">{x.domaine}</span></span></div></td>
        <td className="px-3 py-2.5 tnum whitespace-nowrap">{x.prix_entree_eur != null ? <>{x.prix_entree_eur} €{prixAvant != null && prixAvant !== x.prix_entree_eur && <span className={cx("ml-1 text-[12px] font-bold", x.prix_entree_eur > prixAvant ? "text-[#B91C1C]" : "text-[#15803D]")}>{x.prix_entree_eur > prixAvant ? "▲" : "▼"}</span>}</> : <span className="text-ink-faint">{usage(x) ? "à l'usage" : x.sur_devis ? "sur devis" : "—"}</span>}</td>
        <td className="px-3 py-2.5 text-[13px] whitespace-nowrap">{x.gratuit ? "Gratuit" : x.essai ? "Essai" : <span className="text-ink-faint">Non</span>}</td>
        <td className="px-3 py-2.5"><div className="flex items-center gap-2"><span className={cx("tnum w-7 text-right", x.recrute ? "font-semibold text-[#15803D]" : "text-ink-faint")}>{x.postes ?? (x.recrute ? "oui" : 0)}</span><div className="w-20">{pts.length > 1 && new Set(pts.map((p) => p.n)).size > 1 && <Sparkline pts={pts} h={24} />}</div></div></td>
        <td className="px-3 py-2.5 text-[13px] whitespace-nowrap">{x.nouveaute ? date(x.nouveaute) : <span className="text-ink-faint">—</span>}</td>
        <td className="px-3 py-2.5 text-[13px] tnum whitespace-nowrap">{x.rang_web ? <>N° {Number(x.rang_web).toLocaleString("fr-FR")}{x.rang_web_avant && x.rang_web_avant !== x.rang_web && <span className={cx("ml-1 font-bold", x.rang_web < x.rang_web_avant ? "text-[#15803D]" : "text-[#B91C1C]")}>{x.rang_web < x.rang_web_avant ? "▲" : "▼"}</span>}</> : <span className="text-ink-faint">—</span>}</td>
        <td className="px-3 py-2.5 text-center">{x.changements > 0 ? <span className="rounded-md bg-accent-soft text-accent-dark px-2 py-0.5 text-[12px] font-bold">{x.changements}</span> : <span className="text-ink-faint">0</span>}</td>
      </tr>
    );
  };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[30px] font-black tracking-tight" style={HF}>Mes suivis</h1>
          <p className="text-ink-soft">Tes concurrents côte à côte, relus chaque semaine. Chaque lundi matin, un e-mail résume ce qui a bougé.</p></div>
        <button onClick={() => nav("/explorer")} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[14px] font-semibold hover:border-ink-faint">+ Suivre un SaaS</button>
      </div>
      {vide ? (
        <div className="mt-6 rounded-2xl bg-white border border-line p-6">
          <p className="font-semibold">Tu ne suis encore rien.</p>
          <p className="mt-1 text-ink-soft text-[14.5px]">Ouvre la fiche d'un concurrent et clique sur « Suivre », ou choisis une catégorie dans la liste puis « Suivre la catégorie ».</p>
          <button onClick={() => nav("/explorer")} className="mt-4 rounded-xl bg-ink text-white px-4 py-2.5 text-[14px] font-semibold">Parcourir les SaaS</button>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [mediane != null ? `${mediane} €` : "—", "Prix d'entrée médian", ecart != null ? `Toi : ${moi.prix_entree_eur} € (${ecart > 0 ? "+" : ""}${ecart} %)` : `${prix.length} prix affichés sur ${autres.length}`],
              [`${recrutent.length} / ${autres.length}`, "Recrutent en ce moment", postes ? `${postes} postes ouverts au total` : "Aucun poste publié"],
              [String(nouveaux), "Ont sorti une nouveauté", "ces 30 derniers jours"],
              [String(changements), "Changements repérés", "prix, offres, recrutement, en 30 jours"],
            ].map(([v, t, sub]) => (
              <div key={t} className="rounded-2xl bg-white border border-line p-4">
                <p className="text-[28px] font-black leading-none tnum" style={HF}>{v}</p>
                <p className="mt-2 text-[13.5px] font-semibold">{t}</p>
                <p className="mt-0.5 text-[12.5px] text-ink-faint">{sub}</p>
              </div>
            ))}
          </div>

          {r.saas.length > 0 && (
            <section className="mt-4 rounded-2xl bg-white border border-line overflow-x-auto">
              <div className="px-4 pt-4 flex items-baseline justify-between gap-2"><h2 className="font-bold">Ton marché, côte à côte</h2><span className="text-[12px] text-ink-faint">Clique sur un titre pour trier</span></div>
              <table className="mt-2 w-full text-[14px] min-w-[860px]">
                <thead><tr className="text-left text-[12px] text-ink-faint">
                  <Th k="nom">SaaS</Th><Th k="prix">Prix d'entrée</Th><th className="px-3 py-2.5 font-medium">Gratuit / essai</th><Th k="postes">Postes ouverts</Th><Th k="nouveaute">Dernière nouveauté</Th><Th k="rang">Notoriété</Th><Th k="chg" className="text-center">Changements</Th>
                </tr></thead>
                <tbody>{moi && <Ligne x={moi} toi />}{lignes.map((x) => <Ligne key={x.id} x={x} />)}</tbody>
              </table>
            </section>
          )}

          <div className="mt-4 grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              <section className="rounded-2xl bg-white border border-line p-5">
                <h2 className="font-bold">Ce qui a bougé ces 30 derniers jours</h2>
                {r.fil.length ? (
                  <ul className="mt-3 divide-y divide-line">{r.fil.slice(0, 40).map((e, i) => (
                    <li key={i} onClick={() => nav(`/explorer/${e.domaine}`)} className="py-2.5 flex items-center gap-3 cursor-pointer hover:bg-paper/60 -mx-2 px-2 rounded-lg">
                      <span className="text-ink-faint tnum text-[13px] w-20 shrink-0">{date(e.at)}</span>
                      <CompanyLogo name={e.nom} url={`https://${e.domaine}`} className="w-8 h-8" />
                      <span className="text-[14px]"><b>{e.nom}</b> · {evTexte(e)}</span>
                    </li>
                  ))}</ul>
                ) : <p className="mt-2 text-[14px] text-ink-faint">Rien pour l'instant. Chaque SaaS est relu une fois par semaine : les changements apparaissent dès le deuxième relevé.</p>}
              </section>
            </div>
            <div className="space-y-4">
              <section className="rounded-2xl bg-white border border-line p-5">
                <h2 className="font-bold">Postes ouverts chez tes concurrents</h2>
                <p className="text-[12.5px] text-ink-faint">Total semaine par semaine : quand ça monte, ils investissent.</p>
                <div className="mt-2">{courbe.length > 1 ? <LineChart points={courbe} height={120} unit=" postes" /> : <p className="text-[13.5px] text-ink-faint">La courbe apparaît dès le deuxième relevé hebdomadaire.</p>}</div>
              </section>
              <section className="rounded-2xl bg-white border border-line p-5">
                <h2 className="font-bold">Catégories suivies</h2>
                <div className="mt-3 flex flex-wrap gap-2">{r.categories.map((c) => (
                  <span key={c} className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-[13px]">{c}<button onClick={() => retirerCat(c)} title="Ne plus suivre" className="text-ink-faint hover:text-ink">✕</button></span>
                ))}{!r.categories.length && <span className="text-[13.5px] text-ink-faint">Aucune catégorie suivie.</span>}</div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}


// ---------------------------------------------------------------- Démarrage : ton SaaS et tes concurrents suivis en un clic
function Demarrer() {
  const nav = useNavigate();
  const { ws } = useWs();
  const toast = useToast();
  const [rien, setRien] = useState(false);
  const [url, setUrl] = useState((ws.website ?? "").replace(/^https?:\/\//i, "").replace(/\/$/, ""));
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("saas_suivis").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).then(({ count }) => setRien((count ?? 0) === 0)); }, [ws.id]);
  if (!rien) return null;
  const go = async (e) => {
    e.preventDefault(); if (!url.trim()) return; setBusy(true);
    try {
      const r = await fn("r/saas-demarrer", { workspace_id: ws.id, url });
      toast(`${r.concurrents.length} concurrents de ${r.moi.nom} suivis, et la catégorie « ${r.moi.categorie} »`);
      nav("/explorer/suivis");
    } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={go} className="mt-5 rounded-2xl bg-ink text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center gap-4">
      <div className="flex-1">
        <p className="text-[19px] font-bold">Commence par ton marché.</p>
        <p className="mt-1 text-white/75 text-[14.5px]">Donne l'adresse de ton SaaS : Bingoo! le lit, trouve tes concurrents directs et les suit pour toi. Chaque lundi, tu sauras ce qui a bougé.</p>
      </div>
      <div className="flex gap-2 w-full lg:w-auto">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="monsaas.com" className="flex-1 lg:w-64 rounded-xl bg-white text-ink px-4 py-3 text-[15px] outline-none" />
        <button disabled={busy} className="shrink-0 rounded-xl bg-accent px-5 py-3 font-bold hover:bg-accent-dark disabled:opacity-70">{busy ? "Lecture (1 à 2 min)…" : "Suivre mon marché"}</button>
      </div>
    </form>
  );
}
