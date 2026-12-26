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
  ChevronUp, CreditCard, Volume2, VolumeX, Palette, Server,
} from "lucide-react";
import {
  INTENTIONS, INTENTIONS_ACCUEIL, lireCartesDecouverte, expliquerCarte, QUESTIONS_PROFIL, OFFRES_V1, OFFRE_GRATUITE, SECTEURS_DEFAUT, STRATEGIES,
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
import ChoixPresentateur, { chargerPresentateurs, visage } from "../components/ChoixPresentateur";
import CreerCompte, { lireTransfert, oublierTransfert } from "../components/CreerCompte";
import { deconnecter, estInvite } from "../lib/invite";
import { CLE_INSCRIPTION_V1 } from "../lib/entreeV7";
import { ICONES_REPONSES, iconeSecteur, modeleProche, nomPays } from "../lib/tunnel.js";
import CompanyLogo from "../components/CompanyLogo";
import { encouragement } from "../lib/encouragements.js";
import { BadgePreuve, CarteOpportunite, Compteur, JaugeRevenu, LienPreuve } from "../components/Jauges";
import { calme, reglerSons, reveillerSons, sonChoix, sonDuClic, sonGoutte, sonsCoupes, sonSuite, vibrer } from "../lib/sons.js";
import { propositions, creerDepuisIdee, BRIQUES, ADAPTATIONS } from "../lib/adaptations.js";
import { horsPerimetre, enPhrase } from "../../supabase/functions/_shared/cibles-metier.mjs";
import "./Bienvenue.css";
import "./Tunnel.css";
import "./Espace.css";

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
  ambition: ["Ton ambition", "Combien aimerais-tu gagner chaque mois ?", "Un objectif personnel : ni une prévision, ni une garantie."],
  marche: ["Ton domaine", "Dans quel domaine veux-tu te lancer ?", "Choisis ce qui t’intéresse : Bingoo cherche les opportunités de ce domaine."],
  opportunites: ["Tes opportunités", "Tes opportunités de business", "Des modèles économiques existants, sélectionnés selon ton profil et tes ambitions."],
  projet: ["Ton futur business", "Ton futur business", "Un modèle économique existant, adapté à ta propre marque."],
  apercu: ["Ton aperçu", "Voici à quoi pourrait ressembler ton SaaS", "Une prévisualisation de ton futur produit, à partir de ton concept. Il n'est pas encore construit."],
  presentateur: ["Tes vidéos", "Qui présentera ton SaaS ?", "Ce présentateur apparaîtra dans tes trois vidéos de lancement. Bingoo écrit le texte et montre les vrais écrans de ton produit."],
  compte: ["Ton espace", "Ton prochain chapitre commence ici.", "Crée ton espace pour retrouver ton futur business."],
  offres: ["Ton lancement", "Ton business commence maintenant.", "Bingoo s’occupe de la construction."],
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
      <BadgePreuve c={c}/>
      <LienPreuve c={c}/>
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
      {modele&&<div className="t-modele"><p>Même besoin, déjà vendu par <a href={"https://"+modele.domaine} target="_blank" rel="noopener noreferrer">{modele.nom} ↗</a>{modele.pour_qui?` (${enPhrase(modele.pour_qui)})`:""}</p><BadgePreuve c={modele}/><LienPreuve c={modele}/></div>}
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
// La lumière suit le pointeur sur les réponses
const suivreLumiere = (e) => { if (e.pointerType === "touch") return; for (const b of e.currentTarget.children) { const z = b.getBoundingClientRect(); b.style.setProperty("--x", e.clientX - z.left + "px"); b.style.setProperty("--y", e.clientY - z.top + "px"); } };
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
// Ce que le membre reçoit, en vrai : un écran rendu par Bingoo pour son métier (flouté jusqu'au paiement) et le présentateur qu'il a choisi.
const PRESENTATEUR_EXEMPLE = "groupe:e2070f3fe74a4de4847a0338dc47047c";
function SceneLancement({ source, avatar }) {
  const m = modeleProche(source), photo = visage(avatar ?? { id: PRESENTATEUR_EXEMPLE });
  return <figure className="t-lancer-scene">
    <div className="t-lancer-ecran"><img src={`/modeles/${m}-1.webp`} alt="" width="1280" height="800"/><p><Lock size={15} aria-hidden="true"/> Dévoilé après ton paiement</p></div>
    <div className="t-lancer-videos" aria-hidden="true">{["Le problème","Le gain de temps","Ton client final"].map((angle,i)=><div key={angle} style={{"--i":i}}><img src={photo} alt=""/><span>{angle}</span></div>)}</div>
    <figcaption>{avatar ? `Ton SaaS et tes 3 vidéos, présentées par ${avatar.nom}.` : "Ton SaaS et tes 3 vidéos. Présentateur donné en exemple."}</figcaption>
  </figure>;
}
function PlanCards({ onChoose, busy, status, paid, draft }) {
  const [jour, setJour] = useState(() => calme() ? 1 : 9);
  useEffect(() => { const t = setTimeout(() => setJour(1), 450); return () => clearTimeout(t); }, []);
  return <>
    {!OFFRES_COMMERCIALES_PRETES && <p className="v1-status" role="status">{APERCU_OFFRES_TEMPORAIRE && !paid ? "Mode test gratuit : choisis n’importe quelle offre pour ouvrir ton bureau en aperçu, sans paiement. " : ""}Les nouvelles fonctionnalités et quotas ci-dessous sont prévus pour le lancement, pas encore activés.</p>}
    {OFFRES_V1.map(offer => <div key={offer.key}>
      <div className="t-lancer">
        <article className="t-lancer-prix">
          <h2>{offer.label}</h2>
          <p className="t-jour"><span className="sr-only">1 € par jour environ</span><strong aria-hidden="true"><Compteur valeur={jour}/> €</strong><span aria-hidden="true">par jour environ</span></p>
          <p className="t-mensuel">{eur(offer.price)} facturés chaque mois, sans engagement</p>
          {status && <p className="t-message" role="status">{status}</p>}
          {!paid && <button className="v7-primary t-cta" onClick={() => onChoose(offer.key)} disabled={busy !== null}>{busy === offer.key ? "Vérification de l’offre…" : "Lancer mon business"} <ArrowRight size={19}/></button>}
          <p className="t-lancer-suite">Ton paiement lance la construction. Tu suis tout depuis ton bureau.</p>
        </article>
        <SceneLancement source={draft.inspiration ?? { categorie: draft.category }} avatar={draft.avatarUgc}/>
      </div>
      <section className="t-recois"><h2>Tout ce que tu reçois</h2><ul>{[
        [Monitor,"Ton propre SaaS fonctionnel","Construit par Bingoo dès ton paiement, puis vérifié avant de t’être remis."],
        [Palette,"Ton logo et ton identité visuelle","Un nom, des couleurs et un style à toi."],
        [Globe2,"Ta page de vente professionnelle","Celle que tes futurs clients verront."],
        [CreditCard,"Ton système d’abonnement","Tes clients te paient directement sur ton compte Stripe."],
        [Video,"Tes 3 vidéos promotionnelles par mois","Avec le même présentateur et les vrais écrans de ton SaaS."],
        [TrendingUp,"Ton plan d’acquisition","30 jours pour savoir quoi faire et à qui vendre."],
        [Server,"L’hébergement et les modifications par IA","Tu écris ce que tu veux changer, Bingoo s’en occupe."],
      ].map(([Icone,titre,detail],i)=><li key={titre} style={{"--i":i}}><span><Icone size={22} aria-hidden="true"/></span><div><strong>{titre}</strong><p>{detail}</p></div></li>)}</ul>
        {offer.limites && <p className="t-limites">{offer.limites}</p>}
      </section>
    </div>)}
    <section className="t-gratuit"><h2>{OFFRE_GRATUITE.label} <span>0 €, ton offre actuelle</span></h2><ul>{OFFRE_GRATUITE.points.map(p => <li key={p}><Check size={16} aria-hidden="true"/> {p}</li>)}</ul></section>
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
  const heading = useRef(null), scroll = useRef(null), choosing = useRef(false);
  const stages = parcoursPour(draft.intent);
  const index = Math.max(0, stages.indexOf(etape));
  // Le compte se crée entre le présentateur et l'offre : il compte comme une étape, avant comme après son passage
  const affichees = stages.at(-1)==="offres" && stages.includes("presentateur") ? [...stages.slice(0,-1),"compte","offres"] : stages, rang = Math.max(0, affichees.indexOf(page));
  const questionProfil = QUESTIONS_PROFIL.find(q=>q.id===page);
  const info = questionProfil ? [questionProfil.titre,questionProfil.question,questionProfil.aide] : (TITRES[page] || TITRES.intention);
  const nouvelleDecouverte=draft.intent==="tendances"||draft.intent==="idee_personnelle";
  const creation = isCreation(draft.intent);
  const seuil = 80, versOffres = stages.includes("presentateur") ? "presentateur" : "offres";
  const set = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));
  const [touche, setTouche] = useState(""); // écran où il vient de régler la jauge ou de choisir un domaine
  const [muet, setMuet] = useState(sonsCoupes);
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
  const aller = next => { setStatus(""); if(next==="tendances")setDecouverte({key:"",cartes:null,error:false}); setPage(next); };
  // La réponse se colore avant le changement d'écran : le membre voit ce qu'il vient de choisir.
  const repondre = id => {
    if(choisie)return;
    setChoisie(id);
    setDraft(prev=>({...prev,profilEntrepreneur:{...prev.profilEntrepreneur,[page]:id}}));
    setTimeout(()=>{setChoisie(null);aller(stages[index+1]);},calme()?0:460);
  };
  // La sélection reste masquée le temps de voir la recherche (2,2 s au plus, jamais si les animations sont coupées)
  useEffect(()=>{
    if(page!=="opportunites"||!creation||calme()){setFouille(false);return;}
    setFouille(true);const t=setTimeout(()=>setFouille(false),2200);return()=>clearTimeout(t);
  },[page]);
  const ouvrirProjet = async c => {
    if(choosing.current||busy!==null||!workspaceId)return;
    if(nouvelleDecouverte){setDraft(prev=>preparerProjet(prev,c));aller(draft.intent==="tendances"?"projet":versOffres);return;}
    reveillerSons();
    choosing.current=true;setBusy(c.domaine);setStatus("");
    try{
      const data=await fn("v/onboarding-decouverte",{workspace_id:workspaceId,mode:"selection",profil:JSON.parse(cleSelection),choix:c.domaine});
      const saved=lireSelection(data);
      setSelection({key:cleSelection,data:saved,error:false});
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
  const cleSelection = JSON.stringify({categorie:draft.category||null,objectif:draft.goal,reponses:draft.profilEntrepreneur}); // ce que le score lit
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
        const data=lireSelection(await fn("v/onboarding-decouverte",{workspace_id:workspaceId,mode:"selection",profil:JSON.parse(cleSelection)}));
        if(active)setSelection({key:cleSelection,data,error:false});
      }catch(error){console.warn("Sélection onboarding indisponible",error?.code||"unknown");if(active)setSelection({key:cleSelection,data:null,error:true});}
    })();
    return()=>{active=false;};
  },[workspaceId,creation,page,cleSelection,retry]);
  const currentPreview = preview.key === previewKey ? preview : null;
  const currentSelection = selection.key===cleSelection?selection:null;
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

  const total = creation&&page==="opportunites" ? (resultSelection?.total??null) : currentPreview?.data?.total ?? null;
  const choix = propositions(draft.category, resultSelection?.cartes ?? []);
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
  const mot = creation && !paid ? encouragement(page, draft, touche === page) : null;
  // Un son par geste, posé une fois pour tous les boutons du parcours
  const bruiter = (e) => { const s = sonDuClic(e.target); if (!s) return; if (s === "suite") sonSuite(); else if (s === "choix") sonChoix(rang); else sonGoutte(); vibrer(); };
  const question = !creation && page === "marche" ? "Quel marché veux-tu étudier ?" :
    !creation && page === "opportunites" ? (draft.intent === "publicites" ? "Les publicités de ton marché." : "Les entreprises de ton marché.") :
    !creation && page === "offres" ? (draft.intent === "publicites" ? "Débloque les publicités des SaaS." : "Débloque les données de ton marché.") : info[1];
  return <div className={"v7-onboarding v1-onboarding bingoo-night-page v1-tunnel t-page-"+page} onClickCapture={bruiter} style={{"--alt":stages.length>1?index/(stages.length-1):0}}>
    <CielNuit />
    <header className="t-tete">
      <Logo inverse height={40}/>
      <div className="t-progres">
        <p><span>{info[0]}{garde&&<small className={"t-garde"+(/non/.test(garde)?" t-garde-ko":"")} role="status">{garde}</small>}</span><span>{rang + 1} sur {affichees.length}</span></p>
        <div role="progressbar" aria-label="Progression" aria-valuenow={rang+1} aria-valuemin={1} aria-valuemax={affichees.length}>{affichees.map((x,i)=><i key={x} className={i<rang?"fait":i===rang?"ici":""}/>)}</div>
      </div>
      <div className="t-outils"><button type="button" className="t-son" aria-pressed={!muet} aria-label={muet?"Activer les sons":"Couper les sons"} title={muet?"Activer les sons":"Couper les sons"} onClick={()=>{reglerSons(muet);setMuet(!muet);if(muet)sonChoix(rang);}}>{muet?<VolumeX size={19}/>:<Volume2 size={19}/>}</button>
      {onQuitter&&<button type="button" className="t-quitter" onClick={onQuitter}>{invite?"Se connecter":"Se déconnecter"}</button>}</div>
    </header>
    <div className="t-scene" ref={scroll}>
    <main className="t-main">
      <section key={page} className="min-w-0 v7-main-section t-entree">
        <button className="t-retour" onClick={retour} disabled={busy !== null}>{index ? <><ArrowLeft size={16}/> Retour</> : invite ? <><ArrowLeft size={16}/> Accueil</> : "Passer au bureau"}</button>
        <h1 tabIndex={-1} ref={heading}>{question.split(/(\S+-tu)/).map((x,i)=>i%2?<span key={i}>{x}</span>:x)}</h1>{/* « peux-tu » ne se coupe pas en deux */}
        <p className="v7-lead">{!creation && page === "offres" ? "Accède aux données correspondant à ton marché avec l’offre adaptée." : !creation && page === "opportunites" ? "Les résultats détaillés et les créations publicitaires sont réservés aux abonnés." : info[2]}</p>
        {mot&&<div className="t-mot" aria-live="polite"><Logo inverse height={34}/><p key={mot}>{mot}</p></div>}
        {page === "intention" && <div className="v7-grid v7-intents">{INTENTIONS_ACCUEIL.map((it,i) => {const Icon=icons[i];return <button className="v7-tile" key={it.id} onClick={() => {setDraft(p => normaliserBrouillon({...p,intent:it.id,idea:it.id===p.intent?p.idea:"",inspiration:it.id===p.intent?p.inspiration:null,projectName:it.id===p.intent?p.projectName:"",miniAnalyse:it.id===p.intent?p.miniAnalyse:null,clientele:it.id===p.intent?p.clientele:""})); const chemin=parcoursPour(it.id); aller(chemin[0]==="intention"?chemin[1]:chemin[0]);}}>
          <div className="v7-tile-label"><span className="v7-badge"><Icon size={22}/></span><span><strong>{it.titre}</strong><small>{it.description}</small></span><ArrowUpRight size={19}/></div>
          <IntentionArt i={i} cartes={vitrine}/>
        </button>;})}</div>}
        {questionProfil && <div className={"t-choix-liste"+(choisie?" t-choix-fait":"")} role="group" aria-label={questionProfil.question} onPointerMove={suivreLumiere}>
          {questionProfil.choix.map((c,i,{length})=>{const Icone=ICONES_REPONSES[c.id]??Compass, active=(choisie??draft.profilEntrepreneur[page])===c.id, jauge=["disponibilite","technique"].includes(page);return <button type="button" className={"t-ligne"+(choisie===c.id?" t-ligne-prise":"")} style={{"--i":i,"--part":(i+1)/length}} key={c.id} aria-pressed={active} onClick={()=>repondre(c.id)}>
            {jauge&&<i className="t-ligne-jauge" aria-hidden="true"/>}<span className={"t-ligne-icone t-teinte-"+i%4}><Icone size={24} strokeWidth={1.75} aria-hidden="true"/></span><strong>{c.label}</strong><span className="t-ligne-fin" aria-hidden="true">{active?<Check size={20}/>:<ArrowRight size={20}/>}</span>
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
        {page === "ambition" && <div className="t-ambition-page">
          {draft.intent === "validation" && <label className="v7-field">Ton idée<textarea rows={2} maxLength={600} value={draft.idea} onChange={e=>set("idea",e.target.value)} placeholder="Décris ton concept…"/></label>}
          <JaugeRevenu valeur={draft.goal} onChange={n=>{setTouche(page);set("goal",n);}}/>
          <button className="v7-primary w-full" onClick={()=>aller("marche")}>Continuer <ArrowRight size={17}/></button>
        </div>}
        {page === "marche" && <>
          {draft.intent === "concurrents" && <label className="v7-field v1-market-input">Ton activité ou un concurrent à étudier<textarea rows={2} maxLength={600} value={draft.idea} onChange={e=>set("idea",e.target.value)}/></label>}
          <div className="t-nuage" role="group" aria-label="Domaine" onPointerMove={suivreLumiere}>
            {["",...options].map((n,i)=>{const Icone=iconeSecteur(n), pris=draft.category===n;return <button type="button" className="t-pastille" style={{"--i":i}} key={n||"tous"} onClick={()=>{setTouche(page);set("category",n);}} aria-pressed={pris}><Icone size={19} strokeWidth={1.75} aria-hidden="true"/>{n||"Tous les domaines"}</button>;})}
          </div>
          <div className="t-bas"><button className="v7-primary w-full" onClick={()=>aller("opportunites")}>Découvrir mes opportunités <ArrowRight size={17}/></button></div>
          {creation&&<MonIdee titre="Partir plutôt de ma propre idée" onClick={partirDeMonIdee}/>}
        </>}
        {page === "opportunites" && <>
          {creation&&!currentSelection?.error&&(fouille||!resultSelection) ? <Recherche cartes={vitrine} criteres={["Ton objectif : "+format(draft.goal)+" € par mois","Ton domaine : "+(draft.category||"tous les domaines"),"Ton temps, ton niveau et ce qui te motive","Des revenus déjà prouvés"]}/> : <>
          {!creation&&<div className="v1-results-summary">
            <div><small>SaaS recensés dans ce marché</small><strong>{total===null?"—":format(total)}</strong>{total===0&&<p>Aucun résultat pour ces critères. Tu peux modifier ta recherche.</p>}</div>
          </div>}
          {creation ? <>
            {currentSelection?.error ? <p role="status" className="v1-status">La sélection est indisponible. <button className="v7-secondary" onClick={()=>setRetry(x=>x+1)}>Réessayer</button></p> : <>
              {status&&<p role="status" className="v1-status">{status}</p>}
              {resultSelection.sous_seuil&&<p className="t-franc" role="status"><strong>Aucune opportunité n’atteint {seuil}/100 dans {draft.category||"cette recherche"}.</strong> Voici la plus proche, avec sa vraie note.{draft.category&&<> <button type="button" onClick={()=>set("category","")}>Chercher dans tous les domaines</button></>}</p>}
              <div className="t-opportunites">{choix.cartes.map((c,i)=><CarteOpportunite key={c.domaine} c={c} rang={i} premier={i===0&&!resultSelection.sous_seuil} onAction={ouvrirProjet} busy={busy}/>)}</div>
              {choix.adaptees.length>0&&<section className="t-imagines"><h2>Imaginés par Bingoo pour {draft.category}</h2><p>{choix.cartes.length?"D’autres versions à créer dans ton domaine.":"Notre catalogue n’a pas encore d’entreprise aux revenus prouvés dans ce domaine."} Sans entreprise de référence, Bingoo ne leur donne pas de score.</p>
                <div className="v1-real-list">{choix.adaptees.map(x=><CarteAdaptee key={x.titre} x={x} secteur={draft.category} workspaceId={workspaceId} onAction={partirDeMonIdee}/>)}</div></section>}
              {choix.cartes.length+choix.adaptees.length===0&&<p className="v1-status">Aucune opportunité pour ces critères. <button className="v7-secondary" onClick={()=>set("category","")}>Chercher dans tous les domaines</button> <button className="v7-secondary" onClick={()=>aller("marche")}>Changer de domaine</button></p>}
              <MonIdee titre="Aucune ne me correspond : partir de ma propre idée" onClick={partirDeMonIdee}/>
              <button type="button" className="t-autres" disabled={busy!==null} onClick={()=>aller(versOffres)}><Lock size={17} aria-hidden="true"/> Débloque d’autres SaaS avec Bingoo Premium</button>
              <p className="v7-source-note">Le score mesure la pertinence d’un modèle pour toi. Ce n’est ni une chance de réussir, ni une prévision de revenus. Les revenus vérifiés sont ceux de l’entreprise de référence, pas ceux de ton futur SaaS.</p>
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
          <div className="t-modele-prouve"><BadgePreuve c={source} phrase/><LienPreuve c={source}/><p className="t-identite">Ton identité. Ton logiciel. Ton entreprise.</p></div>
          <section className="t-reserve"><h2>Ce que Bingoo prépare avec Premium</h2><ul>
            {[["Son nom et son identité","Un produit original, à ton image."],["L’analyse du modèle de référence","Ce qu’il fait, ce qui lui manque et comment faire mieux."],["Ton offre et ta clientèle","À qui vendre, à quel prix, avec quelle promesse."],["Ton dossier de lancement","Fonctionnalités, design, stratégie et cahier des charges."]].map(([t,d])=><li key={t}><Lock size={17}/><div><strong>{t}</strong><span>{d}</span></div></li>)}
          </ul></section>
          <div className="t-bas"><button className="v7-primary w-full" disabled={busy!==null} onClick={()=>{set("projectName",draft.projectName.trim()||proposerNomProjet(source)||"Mon nouveau SaaS");aller(versOffres);}}>Construire mon business <ArrowRight size={17}/></button></div>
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
        {page === "compte" && <CreerCompte draft={draft} objectif={creation&&!nouvelleDecouverte} onEnCours={setCreationCompte} onFini={()=>setCreationCompte(false)}/>}
        {page === "offres" && <>
          <PlanCards draft={draft} onChoose={choose} busy={busy} status={status} paid={paid}/>
          <button className="v1-free-link" disabled={busy!==null} onClick={()=>onFinish(draft)}>{paid?"Accéder à mon bureau":initialPage==="offres"?"Retour à mon bureau":"Continuer avec Bingoo Gratuit"}</button>
        </>}
      </section>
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
    // Visite sans compte : un autre onglet de Bingoo peut l'avoir marquée terminée, le questionnaire en cours fait foi
    const {error:e}=await supabase.from("workspaces").update({profile,...(terminer?{onboarded:true}:invite?{onboarded:false}:{})}).eq("id",workspace).select("id").single();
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
  return <><ParcoursV1 initial={initialDraft??transfert??ws?.profile?.onboarding_v1} initialPage={initialPage??(transfert?"offres":undefined)} workspaceId={workspaceId} paid={paid} invite={invite} onAccueil={()=>nav("/")} onFinish={finir} onChoosePlan={choisirOffre} onProgres={(ws?.onboarded&&!invite)||initialPage?null:progresser} onQuitter={ws?.onboarded||initialPage?null:()=>file.current.catch(()=>null).then(async()=>{if(invite)try{localStorage.setItem("bingoo-connexion","1");localStorage.removeItem(CLE_INSCRIPTION_V1);}catch{/* stockage indisponible */}if(!invite)return deconnecter();await supabase.auth.signOut();nav("/connexion?mode=login");})}/>{error&&<div role="alert" className="fixed bottom-4 left-4 z-[70] rounded-xl bg-white p-4 text-red-700">{error}{!workspaceId&&<button className="ml-3 underline" onClick={()=>{setError("");setRetry(n=>n+1);}}>Réessayer</button>}</div>}</>;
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
  const allerA=(c)=>{if(!c)return;if(c.module==="offres"){setReprendre("offres");return;}if(c.module==="build"&&c.etape===5){setModuleId("publicite");return;}setCibleBuild(c.module==="build"?{...c,t:Date.now()}:null);setModuleId(c.module);};
  const regime=planV1(ws), abonne=regime==="pro"||regime==="build";
  const offreBureau=ws?.plan==="bingoo_premium"?"Bingoo Premium":regime==="pro"?"Bingoo Pro":regime==="build"?"Bingoo Build":"Bingoo Gratuit";
  if(reprendre)return <Bienvenue initialPage={reprendre} initialDraft={projetExplorer} onFinished={(d)=>{setReprendre(null);setProjetExplorer(null);setModuleId(null);}}/>;
  const email=session?.user?.email||"", nomMembre=String(ws?.profile?.nom||ws?.name||"").trim()||email||"Mon compte";
  const versPubs=()=>{try{sessionStorage.setItem("bingoo-explorer-onglet","pubs")}catch{/* stockage indisponible */}setModuleId("explorer")};
  const upsell=regime==="build"?null:{titre:"Passe à Bingoo Premium",texte:"Bingoo construit et lance ton SaaS · 29,99 € / mois"};
  return <div className="v7-onboarding v1-workspace v1-workspace-ciel"><CielNuit /><main className="v1-bureau">
    <aside className="v1-side">
    <div className="v1-side-logo"><Logo inverse height={42}/></div>
    <nav aria-label="Navigation principale" className="v1-bureau-nav">
      <button className="v1-bureau-home" aria-current={moduleId===null?"page":undefined} onClick={()=>setModuleId(null)}><Monitor size={18}/> Mon bureau</button>
      {MODULES_BINGOO.map(({id,label,Icon,actif})=><button key={id} aria-current={moduleId===id?"page":undefined} onClick={()=>setModuleId(id)}><Icon size={18}/><span>{label}</span>{actif?(id==="explorer"||(id==="build"&&(construction||abonne))||(id==="studio"&&regime==="build")||(["publicite","analytics"].includes(id)&&abonne)?null:<Lock size={14}/>):<span className="v1-module-dot" title="En développement" aria-label="En développement"/>}</button>)}
    </nav>
    <div className="v1-side-bas">
      {upsell&&<button className="v1-side-upsell" onClick={()=>setReprendre("offres")}><Rocket size={18}/><span><strong>{upsell.titre}</strong><small>{upsell.texte}</small></span></button>}
      <details className="v1-side-compte"><summary><span className="v1-side-avatar">{nomMembre[0].toUpperCase()}</span><span className="v1-side-id"><strong>{nomMembre}</strong><small>{offreBureau}</small></span><ChevronUp size={16}/></summary>
        <div className="v1-side-menu"><button onClick={()=>nav("/reglages")}>Paramètres</button>{ws?.stripe_customer&&<button onClick={()=>nav("/abonnement")}>Facturation</button>}<button onClick={deconnecter}>Se déconnecter</button></div>
      </details>
    </div>
    </aside>
    <div className="v1-panneau esp"><div key={moduleId??"bureau"}>
    {moduleId==="explorer"&&abonne ? <ExplorerPro key={ws.id+":"+session?.user?.id} ws={ws} userId={session?.user?.id} draft={draft} onCreate={(project,page)=>{setProjetExplorer(project);setReprendre(page)}}/> : moduleId==="explorer" ? <ExplorerApercu key={ws.id+":"+session?.user?.id} ws={ws} userId={session?.user?.id} draft={draft} onOffers={()=>setReprendre("offres")} onResume={setReprendre} onCreate={(project,page)=>{setProjetExplorer(project);setReprendre(page)}}/> : moduleId==="studio" ? <StudioUgc workspaceId={ws?.id} regime={regime} onOffres={()=>setReprendre("offres")} onSaas={()=>setModuleId("build")}/> : moduleId==="build"&&construction ? <ConstruireV1 draft={draft} workspaceId={ws?.id} regime={regime} cible={cibleBuild} onOffres={()=>setReprendre("offres")} onAcquisition={()=>setModuleId("publicite")} onStudio={()=>setModuleId("studio")}/> : moduleId==="analytics" ? <AnalyticsV1 workspaceId={ws?.id} regime={regime} onAller={allerA} onOffres={()=>setReprendre("offres")}/> : moduleId ? <ModuleBingoo module={MODULES_BINGOO.find(m=>m.id===moduleId)} free={!abonne} projet={construction} onOffers={()=>setReprendre("offres")} onExplorer={moduleId==="publicite"?versPubs:()=>setModuleId("explorer")} onStudio={regime==="build"?()=>setModuleId("studio"):null}/> : <>
      <BureauV1 workspaceId={ws?.id} gratuit={!abonne} onAller={allerA}/>
      <div className="e-pile mt-[18px]">{construction&&<MesProjetsV1 onOuvrir={()=>setModuleId("build")} onNouveau={()=>setModuleId("explorer")}/>}
      {abonne&&<details className="e-plus"><summary>Mon abonnement ce mois-ci</summary><QuotaBingoo workspaceId={ws?.id} fields={["fiches","rapports","publicites","projets"]}/></details>}
      <div><button className="e-lien" onClick={()=>setReprendre("intention")}>Modifier mon parcours</button></div></div>
    </>}
    </div></div>
  </main></div>;
}

