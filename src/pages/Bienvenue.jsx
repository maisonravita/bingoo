import { lirePreuve } from "../lib/preuve";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { estPayant } from "../lib/formules";
import { planV1 } from "../lib/bingooV1Access.js";
import Logo from "../components/Logo";
import CielNuit from "../components/CielNuit";
import StudioUgc from "../components/StudioUgc.jsx";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, Check, Compass, FileText,
  Globe2, Lightbulb, Lock, Megaphone, Monitor, PencilLine, Search, ShieldCheck,
  TrendingUp, Rocket, Code, Users, Briefcase, Video,
  ChevronUp,
} from "lucide-react";
import {
  INTENTIONS, INTENTIONS_ACCUEIL, lireCartesDecouverte, expliquerCarte, QUESTIONS_PROFIL, OBJECTIFS, OFFRES_V1, OFFRE_GRATUITE, SECTEURS_DEFAUT, STRATEGIES,
  lireApercu, lireSelection, lireVitrine, nombreClients, avecLancementAuto, normaliserBrouillon, offreDisponible, estAnglais, parcoursPour, requeteApercu, changerIdee, preparerProjet, proposerNomProjet, pistesProjet, appliquerMiniAnalyse, detailsApercuProjet
} from "../lib/onboardingV1";
import { MODULES_BINGOO, ModuleBingoo } from "../components/ModulesBingoo";
import { ExplorerApercu } from "../components/ExplorerWorkspace";
import BureauV1 from "../components/BureauV1";
import ConstruireV1 from "../components/ConstruireV1";
import AnalyticsV1 from "../components/AnalyticsV1.jsx";
import QuotaBingoo from "../components/QuotaBingoo";
import ExplorerPro from "../components/ExplorerPro";
import MesProjetsV1 from "../components/MesProjetsV1";
import { constructionOuverte } from "../lib/construireV1.js";
import ChoixPresentateur, { chargerPresentateurs } from "../components/ChoixPresentateur";
import CreerCompte, { lireTransfert, oublierTransfert } from "../components/CreerCompte";
import { estInvite } from "../lib/invite";
import { CLE_INSCRIPTION_V1 } from "../lib/entreeV7";
import { ICONES_REPONSES, iconeSecteur, modeleProche, nomPays } from "../lib/tunnel.js";
import CompanyLogo from "../components/CompanyLogo";
import { propositions, creerDepuisIdee, BRIQUES, ADAPTATIONS } from "../lib/adaptations.js";
import { horsPerimetre, enPhrase } from "../../supabase/functions/_shared/cibles-metier.mjs";
import "./Bienvenue.css";
import "./Tunnel.css";

// 20 déc. 2026 (accord de Jean) : paiement Stripe ouvert pour Bingoo Pro et Build (le bouton mène au paiement).
const APERCU_OFFRES_TEMPORAIRE = false;
const OFFRES_COMMERCIALES_PRETES = true;
const CACHE_VITRINE_MS=10*60*1000;
function TexteSource({ t, vide }) {
  if (!t) return vide ?? null;
  return estAnglais(t) ? <><span lang="en">{t}</span> <small className="v1-texte-en">Texte d’origine, en anglais</small></> : t;
}
function lireCacheVitrine(key){try{const entry=JSON.parse(sessionStorage.getItem(key)||"null");if(entry&&Number.isFinite(entry.at)&&entry.at<=Date.now()&&Date.now()-entry.at<CACHE_VITRINE_MS)return entry.data;}catch{}return null;}
function ecrireCacheVitrine(key,data){try{sessionStorage.setItem(key,JSON.stringify({at:Date.now(),data}));}catch{}}
const format = value => new Intl.NumberFormat("fr-FR", { useGrouping: "always" }).format(value).replace(/\u202f/g, "\u00a0");
const eur = value => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
const icons = [Compass, TrendingUp, Rocket];
const isCreation = intent => !["concurrents", "publicites"].includes(intent);
const TITRES = {
  intention: ["Ton point de départ", "Comment veux-tu lancer ton business ?", "Choisis ton point de départ."],
  tendances: ["À découvrir", "Des SaaS que Bingoo sait construire", "Tirés au hasard dans notre catalogue, avec la preuve de leurs revenus."],
  idee: ["Ton idée", "Décris ton idée de SaaS", "Avec tes mots, comme à un ami. Bingoo la comprend, cherche les SaaS qui existent déjà et te crée le tien."],
  idee_resultats: ["Ton idée", "Voici ce que Bingoo te propose", "Ton SaaS sur mesure, et ceux qui existent déjà sur le même besoin."],
  ambition: ["Ton ambition", "Combien aimerais-tu générer chaque mois ?", "Définis ton objectif de chiffre d'affaires."],
  marche: ["Ton marché", "Dans quel domaine veux-tu te lancer ?", "Choisis ton secteur : Bingoo te trouve un SaaS à créer dedans."],
  opportunites: ["Ta sélection", "Ta sélection d’entreprises", "Des entreprises qui gagnent déjà de l’argent. Choisis celle qui t’inspire pour créer la tienne."],
  projet: ["Ton futur business", "Ton futur business", "Ton projet est prêt à être construit. Il se dévoile avec Bingoo Premium."],
  apercu: ["Ton aperçu", "Voici à quoi pourrait ressembler ton SaaS", "Une prévisualisation de ton futur produit, à partir de ton concept. Il n'est pas encore construit."],
  presentateur: ["Tes vidéos", "Qui présentera ton SaaS ?", "Ce présentateur apparaîtra dans tes trois vidéos de lancement. Bingoo écrit le texte et montre les vrais écrans de ton produit."],
  compte: ["Ton compte", "Crée ton compte", "Toutes tes réponses sont gardées. Dernière étape avant de voir ton offre."],
  offres: ["Ton lancement", "Débloque ton business", "Ton SaaS, ta stratégie de lancement et tes vidéos. Tout dans un seul abonnement."],
};
function ApercuSaas({ c }) {
  const [ko,setKo]=useState(false);
  return c.vignette && !ko ? <img className="v1-saas-image" src={c.vignette} alt={"Aperçu de "+c.nom} loading="lazy" referrerPolicy="no-referrer" onError={()=>setKo(true)}/> :
    <div className="t-enseigne"><CompanyLogo name={c.nom} url={"https://"+c.domaine} className="h-16 w-16 text-2xl" pad="p-2"/></div>;
}
function NouveauApercu({source}) {
  return <figure className="t-exemple"><img src={`/modeles/${modeleProche(source)}-1.webp`} alt="Exemple de logiciel du même métier, rendu par Bingoo" width="1280" height="800"/><figcaption>Exemple de logiciel rendu par Bingoo pour ce métier. Le tien aura ses propres écrans et son design.</figcaption></figure>;
}
function RevenuSaas({c}) {
  const p=lirePreuve(c);
  if(!p)return null;
  const origine=p.origine+(p.date?" · "+p.date:"");
  return <div className="v1-revenue"><small>{p.titre}</small><strong>{p.montant.replace(/ de chiffre d['’]affaires/,"")}</strong>
    <small>{p.source?<a href={p.source} target="_blank" rel="noopener noreferrer">{origine} ↗</a>:origine}</small>
  </div>;
}
function CarteSaas({ c, onAction, busy, action="Créer le mien", recommandee=false, raison=null }) {
  return <article className={"t-saas"+(recommandee?" t-saas-reco":"")}>
    <ApercuSaas key={c.domaine} c={c}/>
    <div className="t-saas-corps">
      {recommandee&&<p className="t-reco">Recommandé par Bingoo pour ton objectif</p>}
      <div className="t-saas-tete"><CompanyLogo name={c.nom} url={"https://"+c.domaine} className="h-11 w-11" pad="p-1"/><div><h2>{c.nom}</h2><a href={"https://"+c.domaine} target="_blank" rel="noopener noreferrer">{c.domaine} ↗</a></div></div>
      {c.fait&&<p className="t-saas-fait"><TexteSource t={c.fait}/></p>}
      {raison?.pour&&<p className="t-saas-raison"><Check size={16}/> <span>{raison.pour}</span></p>}
      {raison?.ecart&&<p className="t-saas-ecart">{raison.ecart}</p>}
      <RevenuSaas c={c}/>
      <div className="t-saas-pied"><span>{[c.categorie,nomPays(c.pays)].filter(Boolean).join(", ")}</span><button className="v7-primary" disabled={busy!==null} onClick={()=>onAction(c)}>{busy===c.domaine?"Préparation…":action} <ArrowRight size={17}/></button></div>
    </div>
  </article>;
}
// Une version que Bingoo règle pour le secteur choisi, avec ses briques certifiées. Le modèle affiché est un vrai SaaS du catalogue qui répond au même besoin.
function CarteAdaptee({ x, secteur, workspaceId, onAction, recommandee }) {
  const [modele, setModele] = useState(null);
  useEffect(() => { let actif = true; fn("v/onboarding-decouverte", { workspace_id: workspaceId, mode: "idee", idee: x.idee }).then((r) => { if (actif) setModele(lireCartesDecouverte(r, "idee_personnelle")[0] ?? null); }, () => {}); return () => { actif = false; }; }, [x.idee, workspaceId]);
  return <article className={"t-saas t-adaptee"+(recommandee?" t-saas-reco":"")}>
    <div className="t-briques"><p>Ce que ton SaaS contiendrait</p><ul>{x.briques.map((b)=><li key={b}><Check size={17}/> {BRIQUES[b]}</li>)}</ul></div>
    <div className="t-saas-corps">
      <p className="t-reco">{recommandee?"Recommandé par Bingoo dans ton secteur : ":"Dans ton secteur : "}{secteur}</p>
      <h2 className="t-adaptee-titre">{x.titre}</h2>
      <p className="t-saas-fait">{x.idee}</p>
      {modele&&<div className="t-modele"><p>Même besoin, déjà vendu par <a href={"https://"+modele.domaine} target="_blank" rel="noopener noreferrer">{modele.nom} ↗</a>{modele.pour_qui?` (${enPhrase(modele.pour_qui)})`:""}</p><RevenuSaas c={modele}/></div>}
      <div className="t-saas-pied"><span>Modifiable avant de continuer</span><button className="v7-primary" onClick={()=>onAction(x)}>Partir de cette version <ArrowRight size={17}/></button></div>
    </div>
  </article>;
}
// Son idée, comprise et transformée en SaaS : toujours proposée, qu'un SaaS proche existe ou non. Sans IA, à partir des briques certifiées.
function CarteIdee({ idee, onAction, onPreciser }) {
  const x=creerDepuisIdee(idee);
  return <article className="t-saas t-adaptee t-saas-reco">
    <div className="t-briques"><p>Ce que ton SaaS contiendrait</p><ul>{x.briques.map((b)=><li key={b}><Check size={17}/> {BRIQUES[b]}</li>)}</ul></div>
    <div className="t-saas-corps">
      <p className="t-reco">Créé par Bingoo à partir de ton idée</p>
      <h2 className="t-adaptee-titre">{x.titre}</h2>
      <p className="t-saas-fait">{x.compris?`Bingoo a compris : ${x.compris}.`:"Dis à qui s’adresse ton idée et ce qu’elle doit régler : Bingoo pourra te proposer mieux."}</p>
      <div className="t-saas-pied"><button className="v7-secondary" onClick={onPreciser}>Préciser mon idée</button><button className="v7-primary" onClick={onAction}>Créer ce SaaS <ArrowRight size={17}/></button></div>
    </div>
  </article>;
}
// Pendant la vraie recherche : les entreprises du catalogue défilent, avec les critères réellement utilisés.
function Recherche({ cartes, criteres }) {
  const noms=cartes.length?cartes:[];
  return <div className="t-recherche" role="status">
    <p className="t-recherche-titre">Bingoo parcourt son catalogue</p>
    {noms.length>0&&<div className="t-defile" aria-hidden="true"><div>{Array.from({length:4},()=>noms).flat().map((c,i)=><span key={i}><CompanyLogo name={c.nom} url={"https://"+c.domaine} className="h-9 w-9" pad="p-1"/>{c.nom}</span>)}</div></div>}
    <ul>{criteres.map((t,i)=><li key={t} style={{"--i":i}}><Check size={16}/> {t}</li>)}</ul>
  </div>;
}
// Repères réels sous les étapes 5 et 6 (à la place de l'ancien panneau latéral, qui changeait la mise en page).
function Reperes({ cartes }) {
  return cartes.length>0&&<aside className="t-reperes" aria-label="Le catalogue Bingoo">
    <ul aria-label="Exemples du catalogue">{cartes.slice(0,3).map(c=><li key={c.domaine}><CompanyLogo name={c.nom} url={"https://"+c.domaine} className="h-8 w-8" pad="p-0.5"/><span><b>{c.nom}</b><small>{lirePreuve(c)?.court??c.categorie}</small></span></li>)}</ul>
  </aside>;
}
// La révélation : de vrais écrans rendus par le moteur Bingoo pour le même métier, annoncés comme un exemple.
function Revelation({ draft, source, objectif }) {
  const m=modeleProche(source);
  return <article className="t-mien">
    <div className="t-ecrans t-ecrans-flous">
      <img className="t-ecran-2" src={`/modeles/${m}-2.webp`} alt="" width="1280" height="800"/>
      <img className="t-ecran-1" src={`/modeles/${m}-1.webp`} alt="" width="1280" height="800"/>
      <p className="t-ecrans-verrou"><Lock size={18}/> Ton SaaS se dévoile avec Bingoo Premium</p>
    </div>
    <dl>
      <div><dt>Le nom de ton SaaS</dt><dd><LignesMasquees courtes/></dd></div>
      <div><dt>Ce qu’il fait et pour qui</dt><dd><LignesMasquees/></dd></div>
      {objectif&&<div><dt>Ton objectif</dt><dd>{format(draft.goal)} € par mois</dd></div>}
    </dl>
  </article>;
}
function Verrou({ label, detail }) {
  return <div className="v1-locked"><span className="v7-badge"><Lock size={19}/></span><div><strong>{label}</strong><small>{detail}</small></div></div>;
}
function VitrineLogo({c}){
  const [failed,setFailed]=useState(false);
  return failed?<span className="v7-company-logo v1-vitrine-letter" aria-hidden>{c.nom.charAt(0).toUpperCase()}</span>:<img className="v7-company-logo v1-vitrine-logo" alt="" src={"https://www.google.com/s2/favicons?domain="+encodeURIComponent(c.domaine)+"&sz=64"} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)} onLoad={e=>{if(e.currentTarget.naturalWidth<=16)setFailed(true)}}/>;
}
function MiniSaas({c}){
  return <div className="v7-company v1-vitrine-mini"><VitrineLogo key={c.domaine} c={c}/><span><strong>{c.nom}</strong><small>{lirePreuve(c)?.court??c.categorie}</small></span></div>;
}
function IntentionArt({i,cartes}){
  const lead=cartes[0];
  return <div className={"v7-art v7-art-"+i}>
    {i===0&&(lead?<div className="v7-art-example"><MiniSaas c={lead}/><div className="v7-art-caption"><Check size={14}/> Revenus du catalogue</div></div>:<Compass size={48}/>)}
    {i===2&&<div className="v7-validation-art"><div className="v7-query"><Search size={16}/> Une idée de business</div><div className="v7-match-logos">{cartes.slice(0,3).map(c=><VitrineLogo key={c.domaine} c={c}/>)}<span><Rocket size={16}/> Améliorer mon idée</span></div></div>}
    {i===1&&(cartes.length>1?<div className="v7-art-rank">{cartes.slice(0,3).map((c,r)=><div className="v7-ranked" key={c.domaine}><b>{r+1}</b><MiniSaas c={c}/></div>)}</div>:<BarChart3 size={48}/>)}
    {i===3&&<div className="v7-ad-illustration"><div className="v7-ad-icon"><Megaphone size={34}/></div><div><strong>Créations Meta</strong><small>Rechercher par marché</small></div><ArrowUpRight size={18}/></div>}
  </div>;
}
function PlanCards({ onChoose, busy, selected, status, paid }) {
  return <>
    {!OFFRES_COMMERCIALES_PRETES && <p className="v1-status" role="status">{APERCU_OFFRES_TEMPORAIRE && !paid ? "Mode test gratuit : choisis n’importe quelle offre pour ouvrir ton bureau en aperçu, sans paiement. " : ""}Les nouvelles fonctionnalités et quotas ci-dessous sont prévus pour le lancement, pas encore activés.</p>}
    <div className="t-offres">
      {OFFRES_V1.map(offer => <article key={offer.key} className="t-premium">
        <header><div><h2>{offer.label}</h2><p>De ton idée à ton premier lancement, sans coder.</p></div><p className="t-prix"><strong>{eur(offer.price)}</strong><span>par mois</span></p></header>
        <ul className="t-kit" aria-label="Ton kit de lancement">
          <li><Monitor size={22}/><div><strong>Ton SaaS personnalisé</strong><span>Construit automatiquement après paiement ou avec ta propre IA.</span></div></li>
          <li><TrendingUp size={22}/><div><strong>Ton plan d’acquisition sur 30 jours</strong><span>Pour savoir quoi faire et à qui vendre.</span></div></li>
          <li><Video size={22}/><div><strong>3 vidéos UGC de lancement</strong><span>Générées après la construction de ton SaaS.</span></div></li>
        </ul>
        {status && <p className="t-message" role="status">{status}</p>}
        {!paid && <button className="v7-primary t-cta" onClick={() => onChoose(offer.key)} disabled={busy !== null}>{busy === offer.key ? (APERCU_OFFRES_TEMPORAIRE ? "Ouverture du bureau…" : "Vérification de l’offre…") : selected === offer.key ? "Reprendre mon choix" : "Lancer mon business"} <ArrowRight size={18}/></button>}
        <p className="t-engagement">Sans engagement, résiliable à tout moment.</p>
        <section className="t-ensuite">
          <h3>Pour continuer à développer ton business</h3>
          <ul>
            <li><Check size={16}/> Hébergement, publication et encaissement sur ton Stripe</li>
            <li><Check size={16}/> Explorer complet et bibliothèque de publicités</li>
            <li><Check size={16}/> Intelligence, Analytics et conseils de croissance</li>
          </ul>
          {offer.limites && <p className="t-limites">{offer.limites}</p>}
        </section>
      </article>)}
      <article className="t-gratuit">
        <h2>{OFFRE_GRATUITE.label}</h2>
        <p className="t-prix"><strong>0 €</strong></p>
        <p>{OFFRE_GRATUITE.methode}</p>
        <ul>{OFFRE_GRATUITE.points.map(p => <li key={p}><Check size={16}/> {p}</li>)}</ul>
        <p className="t-actuelle">Ton offre actuelle</p>
      </article>
    </div>
    <p className="v7-source-note">Ton objectif de revenu est un cap, pas un résultat garanti : il dépend de ton marché et de ton travail d’acquisition.</p>
  </>;
}
// Aperçu flouté du futur SaaS : la vraie page de présentation que Bingoo génère (même moteur que les SaaS construits),
// à partir du concept, du nom et de l'offre du parcours. Aucune IA, aucun écran construit : clairement une prévisualisation.
const COULEURS_APERCU = ["#1765E8", "#C2410C", "#0F766E", "#7C3AED", "#BE185D", "#15803D"];
// Un aperçu utilise le moteur de rendu des SaaS, sans créer ni publier de produit.
function VisuelFutur({ draft, source, compact = false, paid = false }) {
  const [html, setHtml] = useState("");
  const nom = paid ? (draft.projectName?.trim() || proposerNomProjet(source) || "Mon SaaS") : "Mon futur SaaS";
  const concept = paid ? (draft.miniAnalyse?.concept || draft.miniAnalyse?.resume || source?.fait || "") : "Un outil pensé pour simplifier le quotidien de tes futurs clients.";
  const prix = paid ? Math.max(9, Math.round(Number(draft.price) || Number(source?.prix_entree_eur) || 29)) : 29;
  const clientele = paid ? draft.clientele : "tes clients";
  useEffect(() => {
    let actif = true;
    setHtml("");
    import("../lib/appShell.js").then(({ appHtml }) => {
      const couleur = COULEURS_APERCU[[...nom].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COULEURS_APERCU.length];
      const spec = { nom, slogan: concept ? concept.split(/(?<=[.!?])\s/)[0].slice(0, 90) : `${nom}, pensé pour ${clientele || "tes clients"}`, pitch: concept.slice(0, 280), couleur, famille: "gestion",
        formules: [{ nom: "Essentiel", prix, pour: "Pour démarrer", inclus: ["Toutes les fonctions essentielles", "Support par e-mail"] }, { nom: "Pro", prix: Math.round(prix * 2.5), pour: "Pour les équipes", inclus: ["Tout Essentiel", "Utilisateurs illimités"] }],
        atouts: [], ecrans: [], collections: [], demo: {} };
      if (actif) setHtml(appHtml({ spec, slug: "apercu", api: "", apercu: true }));
    }).catch(() => {});
    return () => { actif = false; };
  }, [nom, concept, prix, clientele]);
  return <div className={"v1-apercu" + (compact ? " v1-apercu-compact" : "")}>
    <span className="v1-apercu-badge"><Lock size={13}/> Prévisualisation · à construire</span>
    {html ? <iframe title="Maquette du futur SaaS" srcDoc={html} sandbox="allow-scripts" tabIndex={-1} aria-hidden="true"/> : <div className="v1-apercu-attente">Bingoo prépare l’aperçu…</div>}
  </div>;
}
// Ces lignes illustrent le contenu déblocable sans exposer de détails textuels dans cette vue.
function LignesMasquees({courtes=false}) {
  return <div className={"v1-teaser-lines"+(courtes?" v1-teaser-lines-short":"")} aria-hidden="true"><span/><span/><span/></div>;
}
function InfosPremium({ compact=false }) {
  return <div className={"v1-apercu-resume v1-teaser-resume"+(compact?" v1-teaser-resume-compact":"")}>
    <div><small>Nom et identité</small><LignesMasquees courtes/></div>
    <div><small>Conception de ton SaaS</small><LignesMasquees/></div>
    <div><small>Clientèle et offre</small><LignesMasquees courtes/></div>
    <p className="v1-teaser-lock"><Lock size={15}/> À découvrir avec Bingoo Premium</p>
  </div>;
}
function AnalyseProjet({ source, analyse, analyseEnCours, paid }) {
  if(!source)return null;
  return <article className="v1-dossier v1-project-summary"><div>
    <h2>Comprendre le SaaS et faire mieux</h2>
    {paid ? <>
      {analyseEnCours&&<p role="status">Bingoo analyse l’activité et la clientèle…</p>}
      <p><strong>Ce qu’il fait</strong><br/>{analyse?.resume||<TexteSource t={source.fait} vide="Description à confirmer."/>}</p>
      <p><strong>Comment créer ma version</strong><br/>{analyse?.concept||"Répondre au même besoin avec un produit original."}</p>
      <strong>Pistes d’amélioration à valider</strong><ul>{(analyse?.pistes.length?analyse.pistes:pistesProjet(source)).map(p=><li key={p}>{p}</li>)}</ul>
      {!analyseEnCours&&<p className="v7-source-note">{analyse?.origine==="ia"?"Mini-analyse IA à partir des données du catalogue.":"Aperçu du catalogue : les informations manquantes restent à confirmer."}</p>}
    </> : <>
      <div className="v1-teaser-analysis"><strong>Ce qu’il fait</strong><LignesMasquees/>
        <strong>Comment créer ma version</strong><LignesMasquees/>
        <strong>Pistes d’amélioration à valider</strong><LignesMasquees/>
      </div>
      <p className="v1-teaser-lock"><Lock size={15}/> Analyse et recommandations réservées à Bingoo Premium</p>
    </>}
  </div></article>;
}
function ApercuFutur({ draft, source, paid, onSuite, onGratuit, busy }) {
  const details = detailsApercuProjet(draft, paid);
  return <>
    <VisuelFutur draft={draft} source={source} paid={paid}/>
    {details.masque ? <InfosPremium/> : <div className="v1-apercu-resume">
      <div><small>Nom</small><strong>{details.nom}</strong></div>
      {details.concept && <div><small>Concept</small><p>{details.concept}</p></div>}
      <div><small>Offre envisagée</small><strong>À partir de {details.prix} € par mois</strong></div>
    </div>}
    <p className="v7-source-note">Avec Bingoo Premium, Bingoo analyse {source?.nom || "le SaaS choisi"} page par page, conçoit ta version améliorée, la construit, puis prépare ton plan d’acquisition et tes trois premières vidéos.</p>
    <div className="v1-project-actions"><button className="v7-primary w-full" disabled={busy !== null} onClick={onSuite}>Débloquer mon projet avec Premium <ArrowRight size={17}/></button></div>
    <button className="v1-free-link" disabled={busy !== null} onClick={onGratuit}>Continuer avec Bingoo Gratuit</button>
  </>;
}
// Partir de sa propre idée est possible à chaque moment du parcours, sans perdre ce qui est déjà répondu
function MonIdee({ titre, onClick }) {
  return <button type="button" className="t-mon-idee" onClick={onClick}><Lightbulb size={22}/><span><strong>{titre}</strong><small>Décris-la : Bingoo vérifie qu’il sait la construire avant tout paiement.</small></span><ArrowRight size={18}/></button>;
}
function ParcoursV1({ initial, initialPage, workspaceId, paid, invite = false, onFinish, onChoosePlan, onProgres, onQuitter, onAccueil }) {
  const [draft, setDraft] = useState(() => normaliserBrouillon(initial)), ideeAvant = useRef(normaliserBrouillon(initial).idea);
  const [etape, setPage] = useState((initialPage==="apercu"?"projet":initialPage) || (onProgres && normaliserBrouillon(initial).etape) || parcoursPour(normaliserBrouillon(initial).intent)[0]);
  // Le compte se demande une seule fois, juste avant l’offre (26 déc. 2026). « creationCompte » garde l’écran jusqu’au bout de l’inscription.
  const [creationCompte, setCreationCompte] = useState(false), page = etape === "offres" && (invite || creationCompte) ? "compte" : etape;
  useEffect(() => { if (workspaceId && ["opportunites", "projet", "idee_resultats"].includes(etape)) chargerPresentateurs(workspaceId).catch(() => {}); }, [etape, workspaceId]);
  const [categories, setCategories] = useState([]);
  const [vitrine,setVitrine] = useState(()=>workspaceId?lireVitrine(lireCacheVitrine("bingoo-vitrine-v2:"+workspaceId)):[]);
  const [preview, setPreview] = useState({ key: "", data: null, error: false });
  const [retry, setRetry] = useState(0);
  const [selection,setSelection] = useState({key:"",data:null,error:false});
  const [busy, setBusy] = useState(null);
  const [status, setStatus] = useState(""), [garde, setGarde] = useState("");
  const [analyseEnCours,setAnalyseEnCours]=useState(false);
  const [decouverte,setDecouverte]=useState({key:"",cartes:null,error:false});
  const [choisie,setChoisie]=useState(null), [fouille,setFouille]=useState(false);
  const heading = useRef(null), scroll = useRef(null), audio = useRef(null), choosing = useRef(false);
  const stages = parcoursPour(draft.intent);
  const index = Math.max(0, stages.indexOf(etape));
  const questionProfil = QUESTIONS_PROFIL.find(q=>q.id===page);
  const info = questionProfil ? [questionProfil.titre,questionProfil.question,questionProfil.aide] : (TITRES[page] || TITRES.intention);
  const nouvelleDecouverte=draft.intent==="tendances"||draft.intent==="idee_personnelle";
  const creation = isCreation(draft.intent);
  const versOffres = stages.includes("presentateur") ? "presentateur" : "offres";
  const set = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));
  // Le son démarre uniquement après un geste utilisateur, jamais à l’ouverture.
  const audioContext = () => {
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      return Context ? (audio.current ??= new Context()) : null;
    } catch { return null; }
  };
  const ring = () => {
    const ctx = audioContext();
    if (!ctx) return;
    const play = () => {
      if (audio.current !== ctx || ctx.state !== "running") return;
      try {
        const o = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime;
        o.frequency.value = 660; gain.gain.setValueAtTime(.025, now); gain.gain.exponentialRampToValueAtTime(.0001, now + .18);
        o.connect(gain); gain.connect(ctx.destination); o.start(now); o.stop(now + .2);
      } catch { /* le parcours reste utilisable sans son */ }
    };
    if (ctx.state === "running") play();
    else {
      const started = Date.now();
      ctx.resume().then(() => { if (Date.now() - started < 700) play(); }).catch(() => {});
    }
  };
  // Progression enregistrée toute seule, réponse après réponse. En cas d'échec, on le dit : le membre ne croit pas à tort que c'est gardé.
  const premier = useRef(true);
  useEffect(() => {
    if (!onProgres || !workspaceId) return;
    if (premier.current) { premier.current = false; return; }
    const t = setTimeout(() => { onProgres({ ...draft, etape }).then((ok) => setGarde(ok ? "Progression enregistrée" : ""), () => setGarde("Progression non enregistrée : vérifie ta connexion")); }, 500);
    return () => clearTimeout(t);
  }, [draft, etape, workspaceId]); // eslint-disable-line react-hooks/exhaustive-deps
  const avantIdee = useRef(null); // d'où il vient, pour que « Retour » l'y ramène
  const partirDeMonIdee = (x) => { avantIdee.current = { etape, intent: draft.intent }; setDraft((p) => normaliserBrouillon({ ...p, ...(x?.idee ? { idea: x.idee } : {}), intent: "idee_personnelle", inspiration: null, projectName: "", miniAnalyse: null, clientele: "" })); aller("idee"); };
  useEffect(() => () => { audio.current?.close().catch(() => {}); }, []);
  const aller = next => { ring(); setStatus(""); if(next==="tendances")setDecouverte({key:"",cartes:null,error:false}); setPage(next); };
  // La réponse se colore avant le changement d'écran : le membre voit ce qu'il vient de choisir.
  const repondre = id => {
    if(choisie)return;
    setChoisie(id);
    setDraft(prev=>({...prev,profilEntrepreneur:{...prev.profilEntrepreneur,[page]:id}}));
    setTimeout(()=>{setChoisie(null);aller(stages[index+1]);},260);
  };
  // La sélection reste masquée le temps de voir la recherche (2,2 s au plus, jamais si les animations sont coupées)
  useEffect(()=>{
    if(page!=="opportunites"||!creation||window.matchMedia("(prefers-reduced-motion: reduce)").matches){setFouille(false);return;}
    setFouille(true);const t=setTimeout(()=>setFouille(false),2200);return()=>clearTimeout(t);
  },[page]);
  const ouvrirProjet = async c => {
    if(choosing.current||busy!==null||!workspaceId)return;
    if(nouvelleDecouverte){setDraft(prev=>preparerProjet(prev,c));aller(draft.intent==="tendances"?"projet":versOffres);return;}
    // Réveille l’audio avant la requête asynchrone, pendant le clic.
    const ctx=audioContext(); if(ctx?.state!=="running")ctx?.resume().catch(()=>{});
    choosing.current=true;setBusy(c.domaine);setStatus("");
    try{
      const {data,error}=await supabase.rpc("onboarding_selection_v3",{ws:workspaceId,p:params,choix:c.domaine});
      if(error)throw error;
      const saved=lireSelection(data);
      setSelection({key:previewKey,data:saved,error:false});
      const selected=saved.cartes.find(card=>card.domaine===c.domaine);
      const memesCriteres=saved.filtres.categorie===(draft.category||null);
      if(!saved.verrouille||!selected||!memesCriteres){
        setStatus("La sélection a changé. Vérifie les entreprises avant de choisir de nouveau.");
        return;
      }
      setDraft(prev => preparerProjet(prev,selected));
      aller("projet");
    }catch{setStatus("Impossible de confirmer ton choix. Réessaie.");}
    finally{choosing.current=false;setBusy(null);}
  };
  const retour = () => etape==="idee"&&avantIdee.current ? (setDraft((p) => normaliserBrouillon({ ...p, intent: avantIdee.current.intent })), aller(avantIdee.current.etape)) : index > 0 ? aller(etape==="offres"&&draft.intent==="tendances"&&!draft.inspiration?"tendances":etape==="offres"&&creation&&!nouvelleDecouverte&&!draft.inspiration?"opportunites":stages[index - 1]) : invite ? onAccueil() : onFinish(draft);
  useEffect(() => { scroll.current?.scrollTo(0,0); heading.current?.focus({preventScroll:true}); }, [page]);
  useEffect(()=>{
    if(!workspaceId)return;
    let active=true;
    const key="bingoo-vitrine-v2:"+workspaceId;
    const cache=lireCacheVitrine(key);
    setVitrine(lireVitrine(cache));
    // Les cinq exemples ne sont pas personnalisés. Le cache est scoped à cet
    // espace, l'app vérifie toujours l'appartenance côté serveur au rafraîchissement.
    (async()=>{
      let result=await supabase.rpc("onboarding_vitrine_v2",{ws:workspaceId});
      // Déploiement progressif : l'ancien RPC reste compatible.
      if(result.error?.code==="PGRST202"||result.error?.code==="42883")result=await supabase.rpc("onboarding_vitrine_v1",{ws:workspaceId});
      if(!active||result.error)return;
      const cartes=lireVitrine(result.data);
      if(cartes.length){setVitrine(cartes);ecrireCacheVitrine(key,{cartes});}
    })().catch(()=>{});
    return()=>{active=false;};
  },[workspaceId]);
  const cleDecouverte=draft.intent==="tendances"?"tendances":draft.idea.trim();
  useEffect(()=>{
    if(!workspaceId||!["tendances","idee_resultats"].includes(page)||(page!=="tendances"&&decouverte.key===cleDecouverte&&decouverte.cartes!==null))return;
    let actif=true;setDecouverte({key:cleDecouverte,cartes:null,error:false});
    fn("v/onboarding-decouverte",{workspace_id:workspaceId,mode:draft.intent==="tendances"?"tendances":"idee",idee:draft.intent==="idee_personnelle"?draft.idea.trim():undefined}).then(r=>{if(actif)setDecouverte({key:cleDecouverte,cartes:lireCartesDecouverte(r,draft.intent),error:false});}).catch(e=>{if(actif)setDecouverte({key:cleDecouverte,cartes:null,error:true,message:e?.message});});
    return()=>{actif=false;};
  },[workspaceId,page,cleDecouverte,retry]);
  const params = requeteApercu(draft, workspaceId);
  const previewKey = JSON.stringify(params);
  useEffect(() => {
    // L’accueil utilise uniquement la vitrine et le compteur public ; la sélection
    // finale calcule déjà son propre total. Ne lance pas un agrégat doublon.
    if (!workspaceId || !(["ambition","marche"].includes(page)||(!creation&&page==="opportunites"))) return;
    if(preview.key===previewKey&&preview.data&&!preview.error)return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = lireApercu(await fn("v/explorer-apercu", JSON.parse(previewKey)));
        if (!active) return;
        setPreview({key: previewKey, data, error: data.total === null});
        if (data.categories.length) setCategories(data.categories);
      } catch {
        if (active) setPreview({key: previewKey, data: null, error: true});
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [workspaceId, previewKey, retry, page]);
  useEffect(()=>{
    if(!workspaceId||!creation||page!=="opportunites")return;
    let active=true;
    (async()=>{
      try{
        const response=await supabase.rpc("onboarding_selection_v3",{ws:workspaceId,p:JSON.parse(previewKey),choix:null});
        if(response.error)throw response.error;
        const data=lireSelection(response.data);
        if(active)setSelection({key:previewKey,data,error:false});
      }catch(error){console.warn("Sélection onboarding indisponible",error?.code||"unknown");if(active)setSelection({key:previewKey,data:null,error:true});}
    })();
    return()=>{active=false;};
  },[workspaceId,creation,page,previewKey,retry]);
  const currentPreview = preview.key === previewKey ? preview : null;
  const currentSelection = selection.key===previewKey?selection:null;
  const resultSelection=currentSelection?.data;
  const source=draft.inspiration;
  const analyse=draft.miniAnalyse;
  const concept=analyse?.concept||analyse?.resume||source?.fait;
  const cible=source?.pour_qui||analyse?.clientele;
  useEffect(()=>{
    if(page!=="projet"||nouvelleDecouverte||!workspaceId||!source?.domaine||analyse?.origine==="ia")return;
    let active=true;
    setAnalyseEnCours(true);
    fn("v/onboarding-mini",{workspace_id:workspaceId,domaine:source.domaine}).then(result=>{
      if(active)setDraft(prev=>appliquerMiniAnalyse(prev,result));
    }).catch(()=>{}).finally(()=>{if(active)setAnalyseEnCours(false);});
    return()=>{active=false;};
  },[page,workspaceId,source?.domaine]);

  // Une sélection déjà validée reste la même quel que soit l’objectif ; dans un autre secteur, Bingoo propose ses propres SaaS au lieu de bloquer
  const correspond=!!resultSelection && (resultSelection.filtres.categorie===(draft.category||null) || !resultSelection.verrouille);
  const total = creation&&page==="opportunites" ? (correspond?resultSelection.total:currentPreview?.data?.total??null) : currentPreview?.data?.total ?? null;
  const choix = propositions(draft.category, correspond ? resultSelection.cartes : []);
  const options = [...new Set([...(categories.length ? categories : SECTEURS_DEFAUT), ...(creation ? Object.keys(ADAPTATIONS) : [])])]; // les secteurs sans SaaS livrable ont une version adaptée
  const choose = async key => {
    if (choosing.current) return;
    choosing.current = true;
    setBusy(key); setStatus("");
    const next = { ...draft, selectedPlan: key };
    setDraft(next);
    try { setStatus(await onChoosePlan(next, key)); }
    catch (err) { setStatus(err?.message || "Impossible de vérifier l'offre. Réessaie."); }
    finally { choosing.current = false; setBusy(null); }
  };
  const question = !creation && page === "marche" ? "Quel marché veux-tu étudier ?" :
    !creation && page === "opportunites" ? (draft.intent === "publicites" ? "Les publicités de ton marché." : "Les entreprises de ton marché.") :
    !creation && page === "offres" ? (draft.intent === "publicites" ? "Débloque les publicités des SaaS." : "Débloque les données de ton marché.") : info[1];
  return <div className={"v7-onboarding v1-onboarding bingoo-night-page v1-tunnel t-page-"+page} style={{"--alt":stages.length>1?index/(stages.length-1):0}}>
    <CielNuit />
    <header className="t-tete">
      <Logo inverse height={40}/>
      <div className="t-progres">
        <p><span>{info[0]}{garde&&<small className="t-garde" role="status">{garde}</small>}</span><span>{index + 1} sur {stages.length}</span></p>
        <div role="progressbar" aria-label="Progression" aria-valuenow={index+1} aria-valuemin={1} aria-valuemax={stages.length}>{stages.map((x,i)=><i key={x} className={i<index?"fait":i===index?"ici":""}/>)}</div>
      </div>
      {onQuitter&&<button type="button" className="t-quitter" onClick={onQuitter}>{invite?"Se connecter":"Se déconnecter"}</button>}
    </header>
    <div className="t-scene" ref={scroll}>
    <main className="t-main">
      <section key={page} className="min-w-0 v7-main-section t-entree">
        <button className="t-retour" onClick={retour} disabled={busy !== null}>{index ? <><ArrowLeft size={16}/> Retour</> : invite ? <><ArrowLeft size={16}/> Accueil</> : "Passer au bureau"}</button>
        <h1 tabIndex={-1} ref={heading}>{question}</h1>
        <p className="v7-lead">{!creation && page === "offres" ? "Accède aux données correspondant à ton marché avec l’offre adaptée." : !creation && page === "opportunites" ? "Les résultats détaillés et les créations publicitaires sont réservés aux abonnés." : paid && creation && page === "offres" && draft.projectName.trim() ? "Choisis ta méthode de lancement pour " + draft.projectName.trim() + "." : info[2]}</p>
        {page === "intention" && <div className="v7-grid v7-intents">{INTENTIONS_ACCUEIL.map((it,i) => {const Icon=icons[i];return <button className="v7-tile" key={it.id} onClick={() => {setDraft(p => normaliserBrouillon({...p,intent:it.id,idea:it.id===p.intent?p.idea:"",inspiration:it.id===p.intent?p.inspiration:null,projectName:it.id===p.intent?p.projectName:"",miniAnalyse:it.id===p.intent?p.miniAnalyse:null,clientele:it.id===p.intent?p.clientele:""})); const chemin=parcoursPour(it.id); aller(chemin[0]==="intention"?chemin[1]:chemin[0]);}}>
          <div className="v7-tile-label"><span className="v7-badge"><Icon size={22}/></span><span><strong>{it.titre}</strong><small>{it.description}</small></span><ArrowUpRight size={19}/></div>
          <IntentionArt i={i} cartes={vitrine}/>
        </button>;})}</div>}
        {questionProfil && <div className={"t-reponses t-reponses-"+questionProfil.choix.length} role="group" aria-label={questionProfil.question}>
          {questionProfil.choix.map((c,i)=>{const Icone=ICONES_REPONSES[c.id]??Compass, active=(choisie??draft.profilEntrepreneur[page])===c.id;return <button type="button" className="t-reponse" style={{"--i":i}} key={c.id} aria-pressed={active} onClick={()=>repondre(c.id)}>
            <span className={"t-icone t-teinte-"+i%4}><Icone size={26} strokeWidth={1.75}/></span><strong>{c.label}</strong>{active&&<Check className="t-coche" size={18}/>}
          </button>;})}
        </div>}
        {index===0&&questionProfil&&<MonIdee titre="J’ai déjà mon idée de SaaS" onClick={partirDeMonIdee}/>}
        {page==="idee"&&<div className="v7-goal v1-goal"><label className="v7-field">Mon idée de business<textarea rows={5} maxLength={600} value={draft.idea} onChange={e=>set("idea",e.target.value)} placeholder="Ex. Un outil de réservation pour les restaurants qui permet de réduire les absences…"/></label><small>{draft.idea.trim().length<15?"Encore "+(15-draft.idea.trim().length)+" caractères au moins : dis pour qui c’est et ce que ça règle.":draft.idea.length+"/600"}</small>
          {horsPerimetre(draft.idea).length>0&&<div className="t-limites-idee" role="status"><strong>Bingoo ne fait pas encore :</strong><ul>{horsPerimetre(draft.idea).map(x=><li key={x}>{x}</li>)}</ul><p>Le reste de ton idée peut être construit. Tu verras exactement ce que tu recevras avant de payer.</p></div>}
          <button className="v7-primary w-full" disabled={draft.idea.trim().length<15} onClick={()=>{setDraft(changerIdee(draft,ideeAvant.current));ideeAvant.current=draft.idea;aller("idee_resultats");}}>Voir ce que Bingoo me propose <ArrowRight size={17}/></button></div>}
        {["tendances","idee_resultats"].includes(page)&&<>
          {page==="idee_resultats"&&<div className="v1-dossier"><span className="v7-badge"><Rocket size={22}/></span><div><strong>Ton idée</strong><small>{draft.idea}</small></div></div>}
          {decouverte.error?<p className="v1-status" role="status">{decouverte.message||"Recherche indisponible."} <button className="v7-secondary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></p>:decouverte.key!==cleDecouverte||decouverte.cartes===null?<p className="v1-status" role="status">{page==="idee_resultats"?"Bingoo lit ton idée et cherche les SaaS qui existent déjà…":"Recherche dans le catalogue…"}</p>:<>
            {page==="idee_resultats"&&<CarteIdee idee={draft.idea} onAction={()=>{set("inspiration",null);aller(versOffres);}} onPreciser={()=>aller("idee")}/>}
            {page==="idee_resultats"&&<p className="v1-status">{decouverte.cartes.length?"Ils existent déjà et gagnent de l’argent sur le même besoin. Tu peux t’en inspirer. C’est un signal de marché, pas une garantie de réussite.":"Bingoo n’a pas trouvé de SaaS assez proche à te montrer : il crée donc le tien directement à partir de ton idée."}</p>}
            <div className="v1-real-list">{decouverte.cartes.map(c=><CarteSaas key={c.domaine} c={c} busy={busy} onAction={ouvrirProjet} raison={page==="idee_resultats"?expliquerCarte(c,{}):null} action={page==="idee_resultats"?"M’inspirer de ce SaaS":"Créer le mien"}/>)}</div>
            {page==="tendances"&&!decouverte.cartes.length&&<p className="v1-status">Aucune suggestion disponible pour le moment.</p>}
          </>}
          {page==="idee_resultats"?<>
            <div className="v1-dossier v1-project-summary"><div>
              <h2>Construire ton SaaS avec Bingoo Premium · 29,99 € / mois</h2>
              <div className="v1-comparison">
                <div className="v1-locked"><span className="v7-badge"><Code size={22}/></span><div><strong>Avec ton IA</strong><small>Construis ton produit avec ChatGPT ou Claude à partir de ton dossier de lancement.</small></div></div>
                <div className="v1-locked"><span className="v7-badge"><Rocket size={22}/></span><div><strong>Par Bingoo</strong><small>Confie la construction de ton produit à Bingoo : elle démarre toute seule après l’activation.</small></div></div>
              </div>
            </div></div>
            <div className="v1-dossier v1-project-summary"><div><h2>Ce que Bingoo prépare pour ton projet</h2>{[
              ["Analyse et amélioration de ton idée","Besoins du marché, forces, faiblesses et pistes d’amélioration."],
              ["Clientèle et fonctionnalités","Clients cibles, problèmes à résoudre et fonctionnalités prioritaires."],
              ["Positionnement et modèle économique","Proposition de valeur, offre et stratégie de revenus."],
              ["Dossier de construction","Cahier des charges, parcours utilisateur, écrans et étapes de développement."]
            ].map(([label,detail])=><Verrou key={label} label={label} detail={detail+" · Premium"}/>)}</div></div>
          </>:<div className="v1-dossier v1-project-summary"><div><h2>Les autres SaaS sont verrouillés</h2><p>Accède au reste du catalogue avec Bingoo Premium.</p><div className="v1-locked-grid">{Array.from({length:3},(_,i)=><Verrou key={i} label="SaaS à débloquer" detail="Fiche réservée aux abonnés"/>)}</div></div></div>}
          <button className="v7-primary w-full v1-next" onClick={()=>aller(page==="idee_resultats"?versOffres:"offres")}>{page==="idee_resultats"?"Construire mon SaaS":"Débloquer le catalogue"} <ArrowRight size={17}/></button>
          <p className="v7-source-note">Chaque chiffre vient d’une source publique : ce n’est ni un bénéfice, ni une prévision pour toi.</p>
        </>}
        {page === "ambition" && <div className="v7-goal v1-goal">
          {draft.intent === "validation" && <label className="v7-field">Ton idée<textarea rows={2} maxLength={600} value={draft.idea} onChange={e=>set("idea",e.target.value)} placeholder="Décris ton concept…"/></label>}
          <div className="v7-goal-head"><small>Ton objectif de chiffre d'affaires</small><output htmlFor="v1-goal">{format(draft.goal)} <small>€ / mois</small></output></div>
          <input id="v1-goal" type="range" min="0" max={OBJECTIFS.length-1} value={Math.max(0,OBJECTIFS.indexOf(draft.goal))} onChange={e=>set("goal",OBJECTIFS[Number(e.target.value)])} aria-label="Objectif mensuel" aria-valuetext={format(draft.goal)+" euros par mois"} style={{"--v7-fill":(Math.max(0,OBJECTIFS.indexOf(draft.goal))/(OBJECTIFS.length-1)*100)+"%"}}/>
          <div className="v7-range-labels"><span>500 €</span><span>1 000 000 €</span></div>
          <label className="v7-field">Prix mensuel de ton futur abonnement (€)<input type="number" min=".01" max="100000" step=".01" value={draft.price} onChange={e=>set("price",e.target.value === "" ? "" : Number(e.target.value))}/></label>
          <div className="v7-goal-insight"><span className="v7-badge"><BarChart3 size={23}/></span><div><strong>{nombreClients(draft.goal,draft.price) === null ? "—" : format(nombreClients(draft.goal,draft.price))+" clients"}</strong><p>Nombre indicatif d’abonnés nécessaires, avant charges. Aucun revenu garanti.</p></div></div>
          <button className="v7-primary w-full" disabled={nombreClients(draft.goal,draft.price)===null || draft.price<.01 || draft.price>100000} onClick={()=>aller("marche")}>Continuer <ArrowRight size={17}/></button>
        </div>}
        {page === "marche" && <>
          {draft.intent === "concurrents" && <label className="v7-field v1-market-input">Ton activité ou un concurrent à étudier<textarea rows={2} maxLength={600} value={draft.idea} onChange={e=>set("idea",e.target.value)}/></label>}
          <div className="t-secteurs" role="group" aria-label="Secteur">
            {["",...options].map(n=>{const Icone=iconeSecteur(n);return <button type="button" className="t-secteur" key={n||"tous"} onClick={()=>set("category",n)} aria-pressed={draft.category===n}><Icone size={20} strokeWidth={1.75}/><strong>{n||"Tous les domaines"}</strong>{draft.category===n&&<Check className="t-coche" size={16}/>}</button>;})}
          </div>
          <div className="t-bas"><button className="v7-primary w-full" onClick={()=>aller("opportunites")}>Découvrir mes opportunités <ArrowRight size={17}/></button></div>
          {creation&&<MonIdee titre="Partir plutôt de ma propre idée" onClick={partirDeMonIdee}/>}
        </>}
        {page === "opportunites" && <>
          {creation&&!currentSelection?.error&&(fouille||!resultSelection) ? <Recherche cartes={vitrine} criteres={["Ton objectif : "+format(draft.goal)+" € par mois","Ton secteur : "+(draft.category||"tous les domaines"),"Des revenus déjà prouvés"]}/> : <>
          <div className="v1-results-summary">
            {!creation&&<div><small>SaaS recensés dans ce marché</small><strong>{total===null?"—":format(total)}</strong>{total===0&&<p>Aucun résultat pour ces critères. Tu peux modifier ta recherche.</p>}</div>}
            {creation&&<div><small>Ton objectif</small><strong>{format(draft.goal)} € <span>/ mois</span></strong></div>}
          </div>
          {creation ? <>
            {currentSelection?.error ? <p role="status" className="v1-status">La sélection est indisponible. <button className="v7-secondary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></p> : <>
              {!correspond&&!choix.adaptees.length ? <div className="v1-status"><strong>Tu as déjà choisi une entreprise pour ton projet.</strong><p>Retrouve ta sélection, choisis un secteur précis, ou débloque le catalogue.</p><button className="v7-secondary" onClick={()=>setDraft(p=>({...p,goal:resultSelection.filtres.objectif??p.goal,category:resultSelection.filtres.categorie||"",strategy:resultSelection.filtres.jeune?"jeune":"prouve"}))}>Reprendre ma sélection</button><button className="v7-secondary" onClick={()=>aller("offres")}>Débloquer le catalogue</button></div> : <>
              <p className="v7-source-note">{choix.adaptees.length?(choix.cartes.length?"Les entreprises de ton secteur d’abord, puis des SaaS que Bingoo a imaginés pour lui.":"Des SaaS que Bingoo a imaginés pour ton secteur, à partir de besoins qui se vendent déjà."):"Ton secteur d’abord, puis ce qui se rapproche le plus de ton objectif."}</p>
              {status&&<p role="status" className="v1-status">{status}</p>}
              <div className="v1-real-list">{choix.cartes.map((c,i)=><CarteSaas key={c.domaine} c={c} onAction={ouvrirProjet} busy={busy} recommandee={i===0&&(!draft.category||c.categorie===draft.category)} raison={expliquerCarte(c,draft)}/>)}{choix.adaptees.map((x,i)=><CarteAdaptee key={x.titre} x={x} secteur={draft.category} workspaceId={workspaceId} onAction={partirDeMonIdee} recommandee={i===0&&!choix.cartes.length}/>)}</div>
              <MonIdee titre="Aucune ne me correspond : partir de ma propre idée" onClick={partirDeMonIdee}/>
              {choix.cartes.length+choix.adaptees.length===0&&<p className="v1-status">Aucun SaaS disponible pour ces critères. <button className="v7-secondary" onClick={()=>aller("marche")}>Modifier mes critères</button> <button className="v7-secondary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></p>}
              {correspond&&resultSelection.cartes.length===1&&!choix.adaptees.length&&<p className="v7-source-note">Un seul SaaS est disponible pour cet aperçu.</p>}
              {!correspond&&<button className="v7-secondary" onClick={()=>setDraft(p=>({...p,goal:resultSelection.filtres.objectif??p.goal,category:resultSelection.filtres.categorie||""}))}>Revoir ma première sélection</button>}
              {resultSelection.total!==null&&resultSelection.total>resultSelection.cartes.length&&<div className="v1-remaining">
                <Verrou label={(n=>format(n)+(n>1?" autres SaaS à débloquer":" autre SaaS à débloquer"))(resultSelection.total-resultSelection.cartes.length)} detail="Fiches, rapports détaillés et publicités réservés aux abonnés"/>
                <button className="v7-secondary" disabled={busy!==null} onClick={()=>aller("offres")}>Débloquer la sélection <ArrowRight size={17}/></button>
              </div>}
              <p className="v7-source-note">Deux aperçus maximum par recherche. Ta sélection est enregistrée quand tu choisis de créer ton business. Chaque chiffre vient d’une source publique : ce n’est ni un bénéfice, ni une prévision pour toi.</p></>}
            </>}
          </> : <>
            {currentPreview?.error?<p role="status" className="v1-status">La sélection en direct est momentanément indisponible. <button className="v7-secondary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></p>:total===null&&<p role="status" className="v1-status">Recherche dans Explorer…</p>}
            <div className="v1-locked-grid">
              {(draft.intent==="publicites"?["Annonces et créations","Publicités vidéo","Historique publicitaire"]:["Fiches des SaaS","Revenus et rapports","Publicités des concurrents"]).map(t=><Verrou key={t} label={t} detail="Réservé aux abonnés"/>)}
            </div>
          </>}
          {!creation&&<button className="v7-primary w-full v1-next" onClick={()=>aller("offres")}>{draft.intent==="publicites"?"Débloquer les publicités":"Débloquer mes données"} <ArrowRight size={17}/></button>}
          </>}
        </>}
        {page === "projet" && !paid && source && <>
          <Revelation draft={draft} source={source} objectif={!nouvelleDecouverte}/>
          <div className="t-inspire"><CompanyLogo name={source.nom} url={"https://"+source.domaine} className="h-11 w-11" pad="p-1"/><p>Inspiré de <strong>{source.nom}</strong><small>{source.categorie}</small></p><RevenuSaas c={source}/></div>
          <section className="t-reserve"><h2>Ce que Bingoo prépare avec Premium</h2><ul>
            {[["Son nom et son identité","Un produit original, à ton image."],["L’analyse de "+source.nom,"Ce qu’il fait, comment créer ta version, et les pistes pour faire mieux."],["Ton offre et ta clientèle","À qui vendre, à quel prix, avec quelle promesse."],["Ton dossier de lancement","Fonctionnalités, design, stratégie et cahier des charges."]].map(([t,d])=><li key={t}><Lock size={17}/><div><strong>{t}</strong><span>{d}</span></div></li>)}
          </ul></section>
          <div className="t-bas"><button className="v7-primary w-full" disabled={busy!==null} onClick={()=>{set("projectName",draft.projectName.trim()||proposerNomProjet(source)||"Mon nouveau SaaS");aller(versOffres);}}>Débloquer mon business <ArrowRight size={17}/></button></div>
        </>}
        {page === "projet" && (paid || !source) && <>
          <div className="v1-comparison">
            {source ? <article className="v1-compare-card"><small className="v1-demo-label">Business existant</small><h2 className="v1-compare-name">{source.nom}</h2><ApercuSaas key={source.domaine} c={source}/><RevenuSaas c={source}/><dl><dt>{paid&&!source.pour_qui&&cible?"Clientèle probable":"Clientèle"}</dt><dd>{(paid?cible:source.pour_qui)?<TexteSource t={paid?cible:source.pour_qui}/>:(paid&&analyseEnCours?"Analyse en cours…":"Clientèle à confirmer")}</dd><dt>Concept</dt><dd>{(paid&&analyse?.resume)||<TexteSource t={source.fait} vide="Concept à confirmer"/>}</dd></dl></article> : <article className="v1-compare-card"><small>Aucune entreprise choisie</small><button className="v7-secondary" onClick={()=>aller("opportunites")}>Revenir à ma sélection</button></article>}
            {paid ? <article className="v1-compare-card v1-own"><small className="v1-demo-label">Mon futur business</small><label className="v1-name"><input aria-label="Nom du projet" maxLength={100} value={draft.projectName} onChange={e=>set("projectName",e.target.value)} placeholder="Mon nouveau SaaS"/><PencilLine size={17} aria-hidden="true"/></label><small className="v1-name-hint">Nom proposé, modifiable</small><NouveauApercu source={source}/>{!nouvelleDecouverte&&<div className="v1-revenue"><small>Mon objectif mensuel</small><strong>{format(draft.goal)} €</strong></div>}<label className="v7-field v1-project-field">Ma clientèle<input maxLength={180} value={draft.clientele} readOnly={Boolean(source?.pour_qui)} onChange={e=>set("clientele",e.target.value)} placeholder={analyseEnCours?"Recherche de la clientèle…":"Clientèle à confirmer"}/></label><dl><dt>Mon concept</dt><dd>{concept||"Concept à confirmer"}</dd></dl><p className="v7-source-note">Un produit original à construire, pas une application déjà générée ni une promesse de revenus.</p></article> :
            <article className="v1-compare-card v1-own">
              <small className="v1-demo-label">Mon futur business</small>
              <div className="v1-teaser-name" aria-label="Nom réservé à Premium"><span aria-hidden="true">Ton nouveau SaaS</span><Lock size={18}/></div>
              <VisuelFutur draft={draft} source={source} compact/>
              {!nouvelleDecouverte&&<div className="v1-revenue"><small>Mon objectif mensuel</small><strong>{format(draft.goal)} €</strong></div>}
              <InfosPremium compact/>
              <p className="v7-source-note">Maquette indicative de ton futur produit. La construction commence avec Premium.</p>
            </article>}
          </div>
          <AnalyseProjet source={source} analyse={analyse} analyseEnCours={analyseEnCours} paid={paid}/>
          <div className="v1-dossier"><span className="v7-badge"><FileText size={22}/></span><div><strong>Ton dossier de lancement</strong><small>Fonctionnalités, design, clientèle, stratégie et cahier des charges.</small></div><Lock size={18}/></div>
          <div className="v1-project-actions v1-launch-actions">
            {!paid&&<div className="v1-launch-inclus">
              <span><Check size={16}/> Mon SaaS personnalisé</span>
              <span><Check size={16}/> Mon plan d’acquisition sur 30 jours</span>
              <span><Check size={16}/> Mes 3 vidéos UGC de lancement</span>
            </div>}
            <button className="v7-primary w-full" disabled={busy!==null} onClick={()=>{const nom=draft.projectName.trim()||proposerNomProjet(source)||"Mon nouveau SaaS";if(paid&&versOffres==="offres"){onFinish({...draft,projectName:nom});return;}set("projectName",nom);aller(versOffres);}}>{paid?"Choisir mon présentateur":"Débloquer mon business"} <ArrowRight size={17}/></button>
          </div>
        </>}
        {page === "presentateur" && <ChoixPresentateur workspaceId={workspaceId} choix={draft.avatarUgc??null} onChoix={a=>set("avatarUgc",a)} onSuite={()=>paid?onFinish(draft):aller("offres")}/>}
        {page === "apercu" && <ApercuFutur draft={draft} source={source} paid={paid} onSuite={()=>aller("offres")} onGratuit={()=>onFinish(draft)} busy={busy}/>}
        {page === "compte" && <CreerCompte draft={draft} onEnCours={setCreationCompte} onFini={()=>setCreationCompte(false)}/>}
        {page === "offres" && <>
          <PlanCards onChoose={choose} selected={draft.selectedPlan} busy={busy} status={status} paid={paid}/>
          <button className="v1-free-link" disabled={busy!==null} onClick={()=>onFinish(draft)}>{paid?"Accéder à mon bureau":initialPage==="offres"?"Retour à mon bureau":"Continuer avec Bingoo Gratuit"}</button>
        </>}
      </section>
      {["intention","ambition","marche","idee"].includes(page)&&<Reperes cartes={vitrine}/>}
    </main>
    </div>
  </div>;
}

// Un choix d'offre ne vaut jamais confirmation de paiement. La formule et son tarif
// doivent correspondre à un contrat actif provenant du serveur. Aucun ancien SKU n'est réutilisé.
export default function Bienvenue({ initialPage, initialDraft, onFinished }) {
  const {session,ws,create,reload}=useWs(), nav=useNavigate(), invite=estInvite(session);
  const [transfert]=useState(()=>initialDraft?null:lireTransfert());
  useEffect(()=>{if(transfert)oublierTransfert();},[]); // eslint-disable-line react-hooks/exhaustive-deps
  const id=useRef(null), lock=useRef(false), accord=useRef(null);
  const [workspaceId,setWorkspaceId]=useState(ws?.id), [error,setError]=useState(""), [retry,setRetry]=useState(0);
  useEffect(()=>{
    if(ws?.id){setWorkspaceId(ws.id);return;}
    if(!session?.user?.id)return;
    let active=true;
    const pending=id.current??=create("","");
    Promise.resolve(pending).then(value=>{if(active)setWorkspaceId(value)},()=>{if(active){id.current=null;setError("Impossible de préparer ton espace.");}});
    return()=>{active=false;};
  },[ws?.id,session?.user?.id,retry]);
  async function enregistrer(draft, terminer) {
    const workspace=await (id.current??ws?.id??create("",""));
    id.current=workspace;
    const propre=normaliserBrouillon(draft);
    const { data: current, error: lecture } = await supabase.from("workspaces").select("profile").eq("id",workspace).single();
    if(lecture)throw lecture;
    const profile={...current?.profile,invite:invite||undefined,mode:"explorer",type:current?.profile?.type||"saas",apparence:"ciel",onboarding_v1:avecLancementAuto(current?.profile?.onboarding_v1,propre),objectif:propre.intent==="concurrents"||propre.intent==="publicites"?"vendre":["validation","idee_personnelle"].includes(propre.intent)?"creer":"idee"};
    const {error:e}=await supabase.from("workspaces").update({profile,...(terminer?{onboarded:true}:{})}).eq("id",workspace).select("id").single();
    if(e)throw e;
    return workspace;
  }
  // Une sauvegarde à la fois, dans l'ordre : une réponse ancienne n'écrase jamais une plus récente, ni le choix final
  const file=useRef(Promise.resolve());
  const progresser=draft=>{const p=file.current.catch(()=>null).then(()=>lock.current?false:enregistrer(draft,false).then(()=>true));file.current=p;return p;};
  async function finir(draft,destination="/explorer/bureau"){
    if(lock.current)return;
    lock.current=true;setError("");
    try{await file.current.catch(()=>null);const{etape:_,...d}=draft;draft=d;await enregistrer(draft,true);await reload();nav(destination,{replace:true});onFinished?.(draft);}
    catch{lock.current=false;setError("Impossible d’enregistrer ton parcours. Réessaie.");}
  }
  async function choisirOffre(draft,key){
    if(APERCU_OFFRES_TEMPORAIRE){
      // Enregistre le choix comme intention dans le brouillon, jamais comme abonnement.
      await finir(draft);
      return "";
    }
    await file.current.catch(()=>null);
    const workspace=await enregistrer(draft,false);
    // Les nouveaux quotas ne sont pas encore implémentés côté serveur : ne pas les vendre.
    if (!OFFRES_COMMERCIALES_PRETES) return "Ton choix est enregistré. Ces nouvelles offres ne sont pas encore ouvertes au paiement.";
    let plans;
    try{plans=await fn("plans");}catch{return "Ton choix a été enregistré. La vérification du paiement est momentanément indisponible.";}
    if(!offreDisponible(plans,key))return "Ton choix est enregistré. Le paiement de cette nouvelle offre n’est pas encore ouvert.";
    const cleProjet=(draft.inspiration?.domaine||draft.idea||"-")+"|"+key;
    const r=await fn("billing-checkout",{workspace_id:workspace,plan:key,periode:"mois",retour:key==="bingoo_premium"?"/explorer/bienvenue-premium":"/explorer/bureau",accord:accord.current===cleProjet});
    // Version simplifiée : le membre lit ce qu'il recevra et confirme en cliquant de nouveau, avant tout paiement
    if(r?.accord_requis){accord.current=cleProjet;return r.texte+" Rien n’est débité. Clique de nouveau sur l’offre pour accepter et payer.";}
    if(r?.change){await finir(draft,key==="bingoo_premium"?"/explorer/bienvenue-premium?paiement=ok":"/explorer/bureau");return "Offre mise à jour.";}
    if(typeof r?.url!=="string"||!/^https:\/\//.test(r.url))throw new Error("Le lien de paiement n'est pas disponible.");
    await enregistrer(draft,true);
    window.location.assign(r.url);
    return "Ouverture du paiement…";
  }
  const paid=(planV1(ws) === "legacy" ? estPayant(ws) : ["pro","build"].includes(planV1(ws)));
  return <><ParcoursV1 initial={initialDraft??transfert??ws?.profile?.onboarding_v1} initialPage={initialPage??(transfert?"offres":undefined)} workspaceId={workspaceId} paid={paid} invite={invite} onAccueil={()=>nav("/")} onFinish={finir} onChoosePlan={choisirOffre} onProgres={ws?.onboarded||initialPage?null:progresser} onQuitter={ws?.onboarded||initialPage?null:()=>file.current.catch(()=>null).then(async()=>{if(invite)try{localStorage.setItem("bingoo-connexion","1");localStorage.removeItem(CLE_INSCRIPTION_V1);}catch{/* stockage indisponible */}await supabase.auth.signOut();if(invite)nav("/connexion?mode=login");})}/>{error&&<div role="alert" className="fixed bottom-4 left-4 z-[70] rounded-xl bg-white p-4 text-red-700">{error}{!workspaceId&&<button className="ml-3 underline" onClick={()=>{setError("");setRetry(n=>n+1);}}>Réessayer</button>}</div>}</>;
}

export function BureauApercuV1(){
  const {ws,session}=useWs(), nav=useNavigate(), [projetExplorer,setProjetExplorer]=useState(()=>["pro","build"].includes(planV1(ws))?null:lireTransfert()), [reprendre,setReprendre]=useState(projetExplorer?"offres":null);
  useEffect(()=>{oublierTransfert();},[]);
  const draft=normaliserBrouillon(ws?.profile?.onboarding_v1);
  // Offre choisie (mode test) ou abonnement actif : le bureau s'ouvre sur la construction du projet
  const construction=constructionOuverte(draft,planV1(ws))&&!!(draft.inspiration||draft.idea);
  // Mon bureau est le centre : on y arrive toujours, et il dit quelle est LA prochaine action
  const lieu=useLocation(), [moduleId,setModuleId]=useState(()=>lieu.state?.module==="build"&&construction?"build":null), [cibleBuild,setCibleBuild]=useState(null);
  // Téléphone : l'onglet ouvert reste visible dans le menu qui défile
  useEffect(()=>{document.querySelector('.v7-onboarding [aria-current="page"], nav [aria-current="page"]')?.scrollIntoView?.({inline:"center",block:"nearest"});},[moduleId]);
  const allerA=(c)=>{if(!c)return;if(c.module==="offres"){setReprendre("offres");return;}setCibleBuild(c.module==="build"?{...c,t:Date.now()}:null);setModuleId(c.module);};
  const regime=planV1(ws), abonne=regime==="pro"||regime==="build";
  const offreBureau=ws?.plan==="bingoo_premium"?"Bingoo Premium":regime==="pro"?"Bingoo Pro":regime==="build"?"Bingoo Build":"Bingoo Gratuit";
  if(reprendre)return <Bienvenue initialPage={reprendre} initialDraft={projetExplorer} onFinished={(d)=>{setReprendre(null);setProjetExplorer(null);setModuleId(null);}}/>;
  const email=session?.user?.email||"";
  const upsell=regime==="build"?null:{titre:"Passe à Bingoo Premium",texte:"Bingoo construit et lance ton SaaS · 29,99 € / mois"};
  return <div className="v7-onboarding v1-workspace v1-workspace-ciel"><CielNuit /><main className="v1-bureau">
    <aside className="v1-side">
    <div className="v1-side-logo"><Logo inverse height={42}/></div>
    <nav aria-label="Navigation principale" className="v1-bureau-nav">
      <button className="v1-bureau-home" aria-current={moduleId===null?"page":undefined} onClick={()=>setModuleId(null)}><Monitor size={18}/> Mon bureau</button>
      {MODULES_BINGOO.map(({id,label,Icon,actif})=><button key={id} aria-current={moduleId===id?"page":undefined} onClick={()=>setModuleId(id)}><Icon size={18}/><span>{label}</span>{actif?(id==="explorer"||(id==="build"&&construction)||(id==="studio"&&regime==="build")||(["publicite","analytics"].includes(id)&&abonne)?null:<Lock size={14}/>):<span className="v1-module-dot" title="En développement" aria-label="En développement"/>}</button>)}
    </nav>
    <div className="v1-side-bas">
      {upsell&&<button className="v1-side-upsell" onClick={()=>setReprendre("offres")}><Rocket size={18}/><span><strong>{upsell.titre}</strong><small>{upsell.texte}</small></span></button>}
      <details className="v1-side-compte"><summary><span className="v1-side-avatar">{(email[0]||"B").toUpperCase()}</span><span className="v1-side-id"><strong>{email||"Mon compte"}</strong><small>{offreBureau}</small></span><ChevronUp size={16}/></summary>
        <div className="v1-side-menu"><button onClick={()=>nav("/reglages")}>Mon compte</button>{ws?.stripe_customer&&<button onClick={()=>nav("/abonnement")}>Facturation</button>}<button onClick={()=>supabase.auth.signOut()}>Se déconnecter</button></div>
      </details>
    </div>
    </aside>
    <div className="v1-panneau">
    {moduleId==="explorer"&&abonne ? <ExplorerPro key={ws.id+":"+session?.user?.id} ws={ws} userId={session?.user?.id} draft={draft} onCreate={(project,page)=>{setProjetExplorer(project);setReprendre(page)}}/> : moduleId==="explorer" ? <ExplorerApercu key={ws.id+":"+session?.user?.id} ws={ws} userId={session?.user?.id} draft={draft} onOffers={()=>setReprendre("offres")} onResume={setReprendre} onCreate={(project,page)=>{setProjetExplorer(project);setReprendre(page)}}/> : moduleId==="studio" ? <StudioUgc workspaceId={ws?.id} regime={regime} onOffres={()=>setReprendre("offres")}/> : moduleId==="build"&&construction ? <ConstruireV1 draft={draft} workspaceId={ws?.id} regime={regime} cible={cibleBuild} onOffres={()=>setReprendre("offres")} onPubs={()=>{try{sessionStorage.setItem("bingoo-explorer-onglet","pubs")}catch{/* stockage indisponible */}setModuleId("explorer")}} onStudio={()=>setModuleId("studio")}/> : moduleId==="analytics" ? <AnalyticsV1 workspaceId={ws?.id} regime={regime} onBuild={()=>setModuleId("build")} onOffres={()=>setReprendre("offres")}/> : moduleId ? <ModuleBingoo module={MODULES_BINGOO.find(m=>m.id===moduleId)} free={!abonne} onOffers={()=>setReprendre("offres")} onExplorer={()=>{if(moduleId==="publicite"){try{sessionStorage.setItem("bingoo-explorer-onglet","pubs")}catch{/* stockage indisponible */}}setModuleId("explorer")}}/> : <section className="v1-bureau-main"><h1>Bienvenue dans ton bureau.</h1><p className="v7-lead">Bingoo suit ton projet à chaque étape et te dit quoi faire ensuite.</p>
      <BureauV1 workspaceId={ws?.id} apercu={!abonne} onAller={allerA}/>
      {abonne&&<QuotaBingoo workspaceId={ws?.id} fields={["fiches","rapports"]}/>}{construction&&<MesProjetsV1 onOuvrir={()=>setModuleId("build")} onNouveau={()=>setModuleId("explorer")}/>}{!abonne&&<div className="v1-locked-grid">{["Mon dossier","Mes publicités","Mes concurrents","Mon lancement"].map(t=><button className="v1-bureau-tile" key={t} onClick={()=>setReprendre("offres")}><Lock size={20}/><strong>{t}</strong></button>)}</div>}
      <button className="v7-secondary" onClick={()=>setReprendre("intention")}>Modifier mon parcours</button>
    </section>}
    </div>
  </main></div>;
}

