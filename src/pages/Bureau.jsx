import BureauDossiers from "./BureauDossiers";
import { demander } from "./Mingoo";
import DossierProjet from "../components/DossierProjet";
import TravailMingoo,{CompteurMission} from "../components/TravailMingoo";
import {useLocation} from "react-router-dom";
import {firstText, publicSite} from "../lib/premierDepart.js";
import {scopeFor} from "../lib/briefExplorer.js";
import {transfer,consume} from "../lib/transfertV3.js";
import {relevantLead} from "../lib/parcoursCommercial.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";
import { choisirProjet, lireProjetChoisi } from "../lib/projetChoisi";
import Logo from "../components/Logo";
import VoixStudio from "../components/studio/VoixStudio";

// Le bureau de Bingoo! (13 déc. 2026, demandes de Jean) : l'entreprise du membre, chaque matin, avec son associé IA.
// Trois colonnes : Mon entreprise | Mingoo (point d'entrée) | Centre de contrôle (À traiter · En cours · Terminé), et le dock.
// Règles : aucun chiffre inventé (tout vient des missions, des projets et des connecteurs réels), rien n'est envoyé sans accord,
// aucun bouton sans fonction. Le bureau s'adapte à l'objectif du membre (profil.objectif), qui peut le changer à tout moment.
const CIEL = "linear-gradient(160deg,rgba(230,242,255,.82),rgba(245,249,255,.95) 53%,rgba(196,221,255,.82)),url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg) center/cover, #E5F0FF";

function ApercuCapture({ src, hostname }) {
  const [etat, setEtat] = useState("chargement");
  const [tentative, setTentative] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setEtat((courant) => courant === "chargement" ? "lent" : courant), 12000);
    return () => window.clearTimeout(timer);
  }, [src, tentative]);
  return (
    <div className="relative min-h-40 border-y border-[#D9E1EC] bg-[#F3F4F6]">
      <img key={tentative} src={src} alt={"Aperçu de la page " + hostname} loading="eager" fetchPriority="high" referrerPolicy="no-referrer" onLoad={() => setEtat("ok")} onError={() => setEtat("erreur")} className="block max-h-[min(48vh,520px)] min-h-40 w-full object-cover object-top" />
      {etat !== "ok" && <div className="absolute inset-0 grid place-items-center bg-[#F3F4F6]/95 p-5 text-center" role="status" aria-live="polite">
        <div className="max-w-sm">
          <p className="text-sm font-medium text-slate-700">{etat === "chargement" ? "Capture du site en cours…" : etat === "lent" ? "La capture prend plus de temps que prévu." : "L’aperçu n’a pas pu être chargé."}</p>
          {etat !== "chargement" && <button type="button" onClick={() => { setEtat("chargement"); setTentative((n) => n + 1); }} className="mt-3 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Réessayer l’aperçu</button>}
        </div>
      </div>}
    </div>
  );
}

function ApercuSite({ texte, analyser, creerVersion, projetLie, modifierProjet, trouverClients, preparerPublicite }) {
  const brut = texte.match(/https?:\/\/[^\s<>"']+/i)?.[0];
  if (!brut) return null;
  let url;
  try {
    url = new URL(brut.replace(/[),.;!?]+$/, ""));
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    const h = url.hostname.toLowerCase();
    if (!h.includes(".") || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || /^[0-9.]+$/.test(h) || h.includes(":")) return null;
  } catch { return null; }

  // Les paramètres et fragments peuvent contenir des jetons privés : ils ne partent pas vers le service de capture.
  const cible = url.origin + url.pathname;
  const capture = "https://image.thum.io/get/width/1200/crop/720/" + cible;
  const projetExistant = projetLie(url);
  return (
    <section className="mx-3 mb-3 overflow-hidden rounded-2xl border border-[#D9E1EC] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <strong className="min-w-0 flex-1 truncate">{url.hostname}</strong>
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => analyser(url.href)} className="rounded-lg border border-[#D9E1EC] bg-white px-3 py-2 text-sm font-semibold text-[#0B1B33] hover:bg-slate-50">Analyser cette page</button>{projetExistant === undefined ? <button type="button" disabled className="rounded-lg bg-[#D9E1EC] px-3 py-2 text-sm font-semibold text-[#5B6B80]" aria-live="polite">Vérification du projet…</button> : projetExistant ? <button type="button" onClick={() => modifierProjet(url.href, projetExistant)} className="rounded-lg bg-[#1765E8] px-3 py-2 text-sm font-semibold text-white hover:bg-[#1256c9]">Modifier mon site dans le Studio</button> : <button type="button" onClick={() => creerVersion(url.href)} className="rounded-lg bg-[#1765E8] px-3 py-2 text-sm font-semibold text-white hover:bg-[#1256c9]">Créer ma version dans Bingoo</button>}</div>
          <a href={url.href} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-blue-700 underline">Ouvrir ↗</a>
        </div>
      </div>
      <ApercuCapture key={capture} src={capture} hostname={url.hostname} />
      <div className="flex flex-wrap items-center gap-2 border-t border-[#E6EBF2] px-3 py-2"><span className="mr-1 text-xs font-medium text-slate-500">Développer l’activité :</span><button type="button" onClick={() => trouverClients(url.href)} className="rounded-full border border-[#D9E1EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1B33] hover:bg-slate-50">Trouver des clients</button><button type="button" onClick={() => preparerPublicite(url.href)} className="rounded-full border border-[#D9E1EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1B33] hover:bg-slate-50">Préparer une publicité</button></div>
      <p className="px-3 py-2 text-xs text-slate-500">Aperçu d’une page publique. L’analyse porte sur cette page, pas sur tout le site ; les paramètres privés de l’URL ne sont pas transmis. Les campagnes restent en brouillon jusqu’à ton accord.</p>
    </section>
  );
}
const RACCOURCIS = {
  site: { titre: "Créer un site", debut: "Crée-moi un site pour " },
  saas: { titre: "Créer un SaaS", debut: "Crée-moi un SaaS pour " },
  video: { titre: "Créer une vidéo", debut: "Crée-moi une vidéo pour " },
  idee: { titre: "Trouver une idée", debut: "Aide-moi à trouver une idée d'activité. Mon budget : " },
  marche: { titre: "Analyser un marché", debut: "Analyse le marché de " },
  ameliorer: { titre: "Améliorer mon projet", debut: "Propose-moi 3 améliorations concrètes pour mon projet" },
  prospection: { titre: "Trouver des clients", mission: true, aide: "Ex. : 5 restaurants à Lyon qui n'ont pas de site" },
  fournisseurs: { titre: "Trouver des fournisseurs", mission: true, aide: "Ex. : 200 t-shirts brodés, budget 2 000 €" },
  publicites: { titre: "Préparer des publicités", mission: true, aide: "Ex. : 3 annonces Meta pour mon salon de coiffure" },
  opportunites: { titre: "Repérer des opportunités", mission: true, aide: "Ex. : services à lancer avec 3 000 €" },
  espion: { titre: "Surveiller mes concurrents", mission: true, aide: "Ex. : ce qui change chez mes concurrents suivis" },
};
// Le bureau selon l'objectif du membre : raccourcis sous la barre et applications du dock (9 au plus, le reste dans « Toutes »)
const OBJECTIFS = {
  idee: { titre: "Je cherche une idée", raccourcis: ["idee", "opportunites", "marche", "site"], dock: ["explorer", "opportunites", "modeles", "studio", "video", "mingoo", "activite", "valider", "toutes"] },
  creer: { titre: "Je crée", raccourcis: ["site", "saas", "video", "ameliorer"], dock: ["studio", "projets", "video", "modeles", "explorer", "publicites", "activite", "valider", "toutes"] },
  vendre: { titre: "Je vends", raccourcis: ["prospection", "publicites", "site", "espion"], dock: ["clients", "valider", "publicites", "veille", "projets", "studio", "impact", "activite", "toutes"] },
  diriger: { titre: "Je dirige une entreprise", raccourcis: ["fournisseurs", "prospection", "opportunites", "espion"], dock: ["activite", "valider", "fournisseurs", "clients", "opportunites", "veille", "impact", "integrations", "toutes"] },
};
const PAS = [1, 2, 4, 8, 12, 24, 48, 72, 168];
const duree = (h) => (h < 24 ? `${h} heure${h > 1 ? "s" : ""}` : h === 168 ? "1 semaine" : `${h / 24} jour${h > 24 ? "s" : ""}`);
const eur = (n) => `${Number(n ?? 0).toFixed(2).replace(".", ",")} €`;
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const ilya = (d) => { const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000); return s < 60 ? "à l'instant" : s < 3600 ? `il y a ${Math.round(s / 60)} min` : s < 86400 ? `il y a ${Math.round(s / 3600)} h` : `il y a ${Math.round(s / 86400)} j`; };
const pl = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
const VISITE = "bingoo-bureau-visite", EPINGLES = "bingoo-dock";
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.gif,.webp,.txt,.csv,.md,.json,.docx,.xlsx";
const TYPES_FICHIER = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", txt: "text/plain", csv: "text/csv", md: "text/markdown", json: "application/json",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
const typeDe = (f) => (Object.values(TYPES_FICHIER).includes(f.type) ? f.type : TYPES_FICHIER[String(f.name).split(".").pop().toLowerCase()] ?? f.type);

const P = {
  mingoo: "M5 6h14v9H9l-4 3z", explorer: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  studio: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  video: "M3 6h13v12H3zM16 10l5-3v10l-5-3", modeles: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z",
  clients: "M4 6h16v12H4zM4 7l8 6 8-6", fournisseurs: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01",
  publicites: "M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 0 1 0 6", opportunites: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  veille: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  impact: "M4 20V10M10 20V4M16 20v-7M22 20H2", integrations: "M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0zM12 16v5",
  projets: "M3 6h7l2 2h9v11H3z", valider: "M4 4h16v12H4zM8 10l3 3 5-5M8 20h8", activite: "M3 12h4l2.5-6 5 12 2.5-6H21",
  toutes: "M5 5h3v3H5zM10.5 5h3v3h-3zM16 5h3v3h-3zM5 10.5h3v3H5zM10.5 10.5h3v3h-3zM16 10.5h3v3h-3zM5 16h3v3H5zM10.5 16h3v3h-3zM16 16h3v3h-3z",
  trombone: "M21 11.5l-8.6 8.6a5 5 0 0 1-7-7l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9", image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01",
  lien: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
};
const Picto = ({ d, className = "h-6 w-6", w = 1.8 }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
function Tuile({ d, de, a, grand }) {
  return (
    <span className={`relative grid place-items-center overflow-hidden text-white ring-1 ring-black/5 transition-transform duration-200 ease-out ${grand ? "h-14 w-14 rounded-[16px]" : "h-[52px] w-[52px] rounded-[15px] group-hover:-translate-y-1.5 group-hover:scale-[1.14] group-focus-visible:scale-[1.14]"} shadow-[0_10px_18px_-10px_rgba(10,30,70,.75),0_2px_4px_-1px_rgba(10,30,70,.35)]`}
      style={{ background: `linear-gradient(155deg, ${de} 0%, ${a} 100%)` }}>
      <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-white/0" aria-hidden />
      <span className="absolute inset-x-2 bottom-0 h-px bg-black/10" aria-hidden />
      <span className="relative drop-shadow-[0_1px_1px_rgba(0,0,0,.35)]"><Picto d={d} className="h-[26px] w-[26px]" w={1.9} /></span>
    </span>
  );
}

function Bulle({ cible, texte, etape, total, suivant, fermer }) {
  const [pos, setPos] = useState(null);
  useEffect(() => {
    const placer = () => { const r = cible?.current?.getBoundingClientRect(); if (r) setPos({ top: Math.max(170, r.top - 12), left: Math.min(Math.max(12, r.left + r.width / 2 - 170), innerWidth - 352) }); };
    placer(); addEventListener("resize", placer); addEventListener("scroll", placer, true);
    return () => { removeEventListener("resize", placer); removeEventListener("scroll", placer, true); };
  }, [cible, etape]);
  if (!pos) return null;
  return (
    <div role="dialog" aria-label="Visite du bureau" className="fixed z-[80] w-[340px] -translate-y-full rounded-2xl border border-white/15 bg-[#0B1B33] p-5 text-white shadow-[0_24px_60px_-20px_rgba(0,20,60,.7)]" style={pos}>
      <button onClick={fermer} aria-label="Fermer la visite" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">✕</button>
      <p className="pr-6 text-[15px] font-semibold leading-snug">{texte}</p>
      <div className="mt-4 flex items-center justify-between">
        <button onClick={suivant} className="rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-[#0B1B33] hover:bg-white/90">{etape + 1 < total ? "Suivant →" : "Commencer"}</button>
        <span className="flex gap-1.5" aria-hidden>{Array.from({ length: total }, (_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === etape ? "bg-white" : "bg-white/35"}`} />)}</span>
      </div>
    </div>
  );
}

// Une carte du centre de contrôle
const Carte = ({ ton = "#0B1B33", etiquette, quand, children }) => (
  <article className="rounded-2xl border border-[#E3E8F0] bg-white p-3.5 shadow-[0_6px_18px_-14px_rgba(10,30,70,.5)] transition duration-200 [animation:entree_.35s_ease-out_both] hover:-translate-y-0.5 hover:border-[#C9D4E4] hover:shadow-[0_12px_24px_-16px_rgba(10,30,70,.5)]">
    <div className="flex items-center gap-2 text-[13.5px] font-semibold" style={{ color: ton }}><span className="h-2 w-2 rounded-full" style={{ background: ton }} aria-hidden />{etiquette}{quand && <span className="ml-auto font-medium text-[#8A96A8]">{quand}</span>}</div>
    <div className="mt-1.5">{children}</div>
  </article>
);

const RUBRIQUES_DIAGNOSTIC = [
  ["pointsForts", "Ce qui fonctionne"],
  ["priorites", "À améliorer en premier"],
  ["conversion", "Où les clients peuvent décrocher"],
  ["concurrents", "Concurrents à surveiller"],
  ["publicite", "Publicités à tester"],
];

const objectifs = { contacts: "Obtenir plus de demandes", demos: "Obtenir plus de démos", ventes: "Augmenter les ventes" };

const ETAPES_PARCOURS = [
  ["accueil", "La page s’ouvre sur mon téléphone", "Vérifier l’ouverture et le chargement de la page sur mobile."],
  ["action", "Je trouve le bouton qui correspond à mon objectif", "Rendre le bouton principal plus facile à repérer sur mobile."],
  ["destination", "Le bouton mène au bon formulaire ou à la bonne page", "Vérifier la destination du bouton et la rendre accessible sur mobile."],
];

function TestParcours({ url, objectif }) {
  const [ouvert, setOuvert] = useState(false);
  const [reponses, setReponses] = useState({});
  const parcours = ETAPES_PARCOURS.find(([id]) => reponses[id] !== "oui");
  const resultat = parcours && reponses[parcours[0]] === "non"
    ? parcours[2]
    : parcours ? "" : "Tu as confirmé les trois étapes jusqu’à la destination.";
  return <section className="mt-4 rounded-xl border border-slate-200 p-4">
    <button type="button" className="font-semibold text-blue-700 underline" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
      Tester mon parcours client
    </button>
    {ouvert && <div className="mt-3 space-y-3 text-sm">
      <p>Test guidé sur téléphone · {objectif}. Ouvre ton site et arrête-toi avant d’envoyer un formulaire ou de payer.</p>
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block font-semibold text-blue-700 underline">Ouvrir mon site</a>
      {ETAPES_PARCOURS.map(([id, libelle], index) => {
        if (index > 0 && reponses[ETAPES_PARCOURS[index - 1][0]] !== "oui") return null;
        return <label key={id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
          {libelle}
          <select className="rounded-lg border border-slate-300 bg-white p-2" value={reponses[id] ?? ""} onChange={(event) => {
            const valeur = event.target.value;
            setReponses((avant) => ({
              ...Object.fromEntries(ETAPES_PARCOURS.slice(0, index).map(([precedent]) => [precedent, avant[precedent]])),
              [id]: valeur,
            }));
          }}>
            <option value="">À vérifier</option><option value="oui">Oui</option><option value="non">Non</option>
          </select>
        </label>;
      })}
      {resultat && <p role="status" className="rounded-lg bg-slate-50 p-3"><strong>{parcours ? "Correction à examiner · " : "Résultat déclaré · "}</strong>{resultat}</p>}
    </div>}
  </section>;
}

function DiagnosticSite({ url, workspace, fond, fermer, clients, publicite }) {
  const [objectif, setObjectif] = useState("contacts");
  const [reel, setReel] = useState(false);
  const [diagnosticReel, setRapport] = useState(null);
  const [brouillonExemple, setBrouillonExemple] = useState(false);
  // Sans IA : un contrôle réel de la page (v/site-controle), jamais un exemple inventé (simulation du 13 déc.)
  const [controle, setControle] = useState(null), [erreurControle, setErreurControle] = useState("");
  useEffect(() => {
    if (reel || controle) return;
    let fini = false;
    fn("v/site-controle", { workspace_id: workspace, url }).then((c) => { if (!fini) setControle(c); }, (x) => { if (!fini) setErreurControle(x?.message ?? "La page n'a pas pu être lue."); });
    return () => { fini = true; };
  }, [reel, controle, url, workspace]);
  const rapport = reel ? diagnosticReel : controle && {
    resume: controle.resume,
    perimetre: `Contrôle automatique de la page, sans IA : ${controle.points} points vérifiés sur la vraie page.${controle.nonVerifies?.length ? ` Cette page s’affiche par JavaScript : ${controle.nonVerifies.join(", ")} n’ont pas pu être vérifiés.` : ""} Les concurrents et les publicités demandent l’analyse complète de Mingoo.`,
    priorites: controle.aCorriger, pointsForts: controle.ok, conversion: controle.conversion, concurrents: [], publicite: [],
  };
  const [erreur, setErreur] = useState("");
  const [essai, setEssai] = useState(0);
  const [budget, setBudget] = useState("");
  useEffect(() => {
    if (!reel) return;
    const controle = new AbortController();
    const texte = `Analyse mon site ${url}
Consulte d'abord cette URL publique avec lire_lien. Objectif du propriétaire : ${objectifs[objectif]}. Classe les priorités selon cet objectif. Pour chaque priorité indique aussi action (changement précis) et verification (critère de validation), avec l'URL de la page consultée comme source. Pour chaque concurrent indique un test original à mener et cite la page publique observée. Puis consulte les pages publiques pertinentes accessibles depuis celle-ci. Recherche des concurrents et tendances uniquement si des sources sont accessibles. Réponds uniquement en JSON avec les clés resume, perimetre, pointsForts, priorites, conversion, concurrents, publicite. resume et perimetre sont des chaînes courtes. Chaque autre clé est un tableau de zéro à trois objets {titre, detail, source}, source étant une URL publique pertinente ou null. Indique les pages réellement consultées dans perimetre. Si le site est inaccessible, explique-le et laisse vides les rubriques non vérifiées. Donne des corrections concrètes. Distingue les risques de conversion des pertes mesurées, qui exigent des données analytics. N'invente ni concurrence, ni tendance, ni performances, ni dépenses. Pour la publicité, propose des idées et indique que le budget reste à préciser. Ne lance aucune action externe.`;
    const minuterie = setTimeout(async () => {
      try {
        let reponse = "";
        let termine = false;
        await demander({workspace_id: workspace, text: texte}, (event) => {
          if (event.type === "delta") reponse += event.text;
          if (event.type === "done") termine = event.status !== "error";
          if (event.type === "error") termine = false;
        }, controle.signal);
        if (!termine) throw new Error("L’analyse a été interrompue.");
        const resultat = JSON.parse(reponse.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ""));
        if (typeof resultat?.resume !== "string" || !resultat.resume.trim()) throw new Error();
        if (!controle.signal.aborted) setRapport(resultat);
      } catch {
        if (!controle.signal.aborted) setErreur("Mingoo n’a pas pu terminer l’analyse. Tu peux réessayer.");
      }
    }, 0);
    return () => { clearTimeout(minuterie); controle.abort(); };
  }, [url, workspace, essai, objectif, reel]);
  const [onglet, setOnglet] = useState("Diagnostic");
  const [briefOuvert, setBriefOuvert] = useState(false);
  const [copie, setCopie] = useState("");
  const page = new URL(url);
  const priorite = rapport?.priorites?.find?.((ligne) => typeof ligne?.titre === "string" && publicSite(typeof ligne.source === "string" ? ligne.source : "") && new URL(ligne.source).hostname.replace(/^www\./, "") === page.hostname.replace(/^www\./, ""));
  const brief = priorite ? [
    ...(reel ? [] : ["Constat du contrôle automatique Bingoo! (sans IA)"]),
    "Objectif : " + objectifs[objectif],
    "Page : " + priorite.source,
    "Constat : " + (priorite.detail ?? ""),
    "Modification : " + (priorite.action || priorite.titre),
    "À vérifier : " + (priorite.verification || "Vérifier le rendu sur ordinateur et mobile, puis tester le parcours concerné."),
    "Préparer le changement pour relecture avant publication.",
  ].join("\n") : "";
  const afficherRubrique = ([cle, titre]) => {
    const lignes = Array.isArray(rapport?.[cle]) ? rapport[cle].filter((ligne) =>
      typeof ligne?.titre === "string" && typeof ligne.detail === "string").slice(0, 3) : [];
    return <article key={cle} className="border-b border-slate-200 py-5">
      <h2 className="font-semibold">{titre}</h2>
      {lignes.length ? <ul className="mt-2 space-y-3">{lignes.map((ligne, index) => {
        const source = typeof ligne.source === "string" ? publicSite(ligne.source) : "";
        return <li key={index} className="text-sm text-slate-700">
          <strong>{ligne.titre}</strong><p>{ligne.detail}</p>
          {source && <a className="text-blue-700 underline" href={source} target="_blank" rel="noopener noreferrer">Voir la source</a>}
        </li>;
      })}</ul> : <p className="mt-2 text-sm text-slate-600">{reel ? "Données insuffisantes." : ["concurrents", "publicite"].includes(cle) ? "Cette partie demande l’analyse complète par Mingoo." : "Rien à signaler sur ce point."}</p>}
    </article>;
  };
  return <section className="min-h-[75vh] rounded-[28px] p-3 sm:p-8" style={{ background: fond }}>
    <div className="mx-auto max-w-6xl rounded-3xl bg-white/95 p-5 text-[#0B1B33] sm:p-9">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3">
          <button type="button" onClick={fermer} className="text-blue-700 underline">Retour au Bureau</button>
          <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">{page.hostname}</a>
        </div>
        <label className="flex flex-wrap items-center gap-2">Objectif
          <select value={objectif} onChange={(event) => {
            setObjectif(event.target.value);
            setRapport(null);
            setErreur("");
            setBriefOuvert(false);
            setCopie("");
          }} className="rounded-lg border border-slate-300 bg-white p-2">
            {Object.entries(objectifs).map(([cle, label]) => <option key={cle} value={cle}>{label}</option>)}
          </select>
        </label>
      </header>
      <div className="mb-5 flex flex-wrap items-center gap-3 text-sm">
        <strong>{reel ? "Analyse complète par Mingoo" : "Contrôle automatique · sans IA"}</strong>
        <button type="button" className="text-blue-700 underline" onClick={() => {
          setReel(!reel); setRapport(null); setErreur(""); setBriefOuvert(false); setCopie(""); setBrouillonExemple(false);
        }}>{reel ? "Revenir au contrôle automatique" : "Analyse complète par Mingoo"}</button>
      </div>
      <div className="grid items-center gap-7 md:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-700">Mingoo · Diagnostic</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{priorite?.titre || "Diagnostic de ton site"}</h1>
          {rapport && <p className="mt-3 text-slate-700">{priorite?.detail || rapport.resume}</p>}
          {priorite && <div className="mt-5 flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => { setBriefOuvert(!briefOuvert); setCopie(""); }} aria-expanded={briefOuvert} className="rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white">Préparer la modification</button>
            <a href={priorite.source} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-700 underline">{reel ? "Voir le constat" : "Ouvrir la page"}</a>
          </div>}
          {!rapport && !reel && (erreurControle ? <p className="mt-5" role="alert">{erreurControle}</p> : <p className="mt-5" role="status">Bingoo! lit ta page et vérifie les points qui font venir des clients…</p>)}
          {!rapport && reel && (erreur ? <div className="mt-5"><p role="alert">{erreur}</p><button type="button" className="mt-2 font-semibold text-blue-700" onClick={() => { setErreur(""); setEssai((n) => n + 1); }}>Réessayer</button></div> :
            <p className="mt-5" role="status">Mingoo examine les pages publiques de ton site (une à deux minutes).</p>)}
        </div>
        <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <figcaption className="px-4 py-2 text-sm text-slate-600">Capture de la page publique</figcaption>
          <ApercuCapture key={url} src={"https://image.thum.io/get/width/1200/crop/720/" + page.origin + page.pathname} hostname={page.hostname} />
        </figure>
      </div>
      {briefOuvert && brief && <section className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
        <h2 className="font-semibold">Brief de modification</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{brief}</p>
        <button type="button" className="mt-3 font-semibold text-blue-700" onClick={async () => {
          try { await navigator.clipboard.writeText(brief); setCopie("Brief copié."); }
          catch { setCopie("Sélectionne le texte pour le copier."); }
        }}>Copier le brief</button>
        {copie && <span className="ml-3 text-sm" role="status">{copie}</span>}
      </section>}
      {(!rapport || onglet === "Diagnostic") && <TestParcours key={objectif} url={url} objectif={objectifs[objectif]} />}
      {rapport && <>
        <nav className="mt-8 flex flex-wrap gap-5 border-b border-slate-200" aria-label="Rubriques du diagnostic">
          {["Diagnostic", "Concurrents", "Publicités"].map((nom) => <button key={nom} type="button" aria-pressed={onglet === nom} onClick={() => setOnglet(nom)} className={onglet === nom ? "border-b-2 border-blue-700 pb-2 font-semibold text-blue-700" : "pb-2 text-slate-700"}>{nom}</button>)}
        </nav>
        {onglet === "Diagnostic" && <>
          {typeof rapport.perimetre === "string" && <p className="mt-4 text-sm text-slate-600">{rapport.perimetre}</p>}
          {RUBRIQUES_DIAGNOSTIC.slice(0, 3).map(afficherRubrique)}
          <button type="button" className="mt-4 font-semibold text-blue-700 underline" onClick={() => clients(url)}>Trouver des clients</button>
        </>}
        {onglet === "Concurrents" && afficherRubrique(RUBRIQUES_DIAGNOSTIC[3])}
        {onglet === "Publicités" && <>
          {afficherRubrique(RUBRIQUES_DIAGNOSTIC[4])}
          <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); publicite(url, budget); }}>
            <label className="flex flex-col gap-1 text-sm">Budget pub mensuel (€)
              <input type="number" min="1" value={budget} onChange={(event) => setBudget(event.target.value)} className="w-36 rounded-lg border border-slate-300 p-2" />
            </label>
            <button className="rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white">Préparer un brouillon publicitaire</button>
          </form>
        </>}
      </>}
    </div>
  </section>;
}

export default function Bureau() {
  const nav = useNavigate();
  const arrival = useLocation();
  const transferId = arrival.state?.transferId;
  const toast = useToast();
  const { ws, session, reload } = useWs();
  const owner=JSON.stringify([ws.id,session.user.id]);
  const seq=useRef(0);
  const [snapshot,record]=useState(null);
  const missions=useMemo(()=>snapshot?.owner===owner?snapshot.rows:[],[snapshot,owner]);
  const stale=snapshot?.owner===owner&&snapshot.failed;
  const [compteur, setCompteur] = useState(null), [projets, setProjets] = useState(null), [connecteurs, setConnecteurs] = useState(null);
  const [projetId, setProjetId] = useState(() => lireProjetChoisi(ws.id));
  const [outilsOuverts, setOutilsOuverts] = useState(false);
  const [conceptLens, setConceptLens] = useState("");
  // Business Lens (extension Chrome) : « En faire mon projet » arrive avec ?idee=…, « En parler avec Mingoo » avec ?mingoo=…
  useEffect(() => {
    const q = new URLSearchParams(arrival.search), idee = (q.get("idee") ?? "").trim(), parler = (q.get("mingoo") ?? "").trim();
    if (idee.length >= 12) {
      const s0 = idee.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      try { localStorage.setItem("bingoo-idee", JSON.stringify({ texte: idee.slice(0, 1000), type: /\b(logiciel|saas|appli|application|plateforme|outil)\b/.test(s0) ? "saas" : "site", at: Date.now(), source: "lens" })); } catch { /* stockage indisponible */ }
      // V7 : le projet Business Lens passe d'abord par le dossier commun (repris par Claude ou ChatGPT) ; « Continuer dans le Studio » mène à la page Idée
      setConceptLens(idee.slice(0, 8000));
      nav("/explorer/bureau", { replace: true });
    } else if (["espion", "fournisseurs"].includes(q.get("mission") ?? "") && (q.get("texte") ?? "").trim().length >= 5) {
      // « Surveiller ce concurrent » / « Demander des devis » : la mission est préparée dans la barre, le membre la lance lui-même
      setRaccourci(q.get("mission")); setTexte(String(q.get("texte")).trim().slice(0, 300));
      nav("/explorer/bureau", { replace: true });
    } else if (parler.length >= 5) {
      transfer(nav, toast, scopeFor(ws.id, session.user.id), "chat", { texte: parler.slice(0, 2000) }, true);
    }
  }, [arrival.search]); // eslint-disable-line react-hooks/exhaustive-deps
  const [diagnostic, setDiagnostic] = useState(() => {
    const premier = arrival.state?.premier;
    return premier?.ws === ws?.id && premier?.user === session?.user?.id ? publicSite(premier.site ?? "") : "";
  });
  const uni = ws?.profile?.apparence === "uni";
  const fond = uni ? "#102b53" : CIEL;
  const styleBureau = { background: fond, "--salut": uni ? "white" : "#0B1B33" };
  useEffect(()=>{
    if(arrival.state?.premier){
      const {premier,...rest}=arrival.state;
      nav(arrival.pathname+arrival.search,{replace:true,state:rest});
    }
  },[arrival,nav]);
  const [texte, setTexte] = useState(()=>firstText(arrival.state,ws?.id,session?.user?.id)), [raccourci, setRaccourci] = useState(null), [modeIdee, setModeIdee] = useState(false), [pas, setPas] = useState(2), [envoi, setEnvoi] = useState(false), [pj, setPj] = useState([]);
  const [onglet, setOnglet] = useState("traiter"), [occupe, setOccupe] = useState(false), [toutes, setToutes] = useState(false), [glisse, setGlisse] = useState(false);
  const [objectif, setObjectif] = useState(ws?.profile?.objectif ?? null);
  const [epingles, setEpingles] = useState(() => { try { return JSON.parse(localStorage.getItem(EPINGLES) ?? "null"); } catch { return null; } });
  const [visite, setVisite] = useState(() => { try { return localStorage.getItem(VISITE) ? -1 : 0; } catch { return -1; } });
  const [depuis] = useState(() => { try { return Number(localStorage.getItem("bingoo-bureau-derniere") || 0); } catch { return 0; } });
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem("bingoo-bureau-derniere", String(Date.now())); } catch { /* rien */ } }, 5000); return () => clearTimeout(t); }, []);
  const [petit, setPetit] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);
  // Écran peu haut (portable 13", fenêtre réduite) : le premier pas se resserre pour que le dock reste visible
  const [court, setCourt] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-height: 820px)").matches);
  useEffect(() => { const m = window.matchMedia("(max-height: 820px)"); const f = () => setCourt(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useEffect(() => { const m = window.matchMedia("(max-width: 767px)"); const f = () => setPetit(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useEffect(() => {
    try {
      const a=consume(sessionStorage,scopeFor(ws?.id,session?.user?.id),"bureau",transferId);
      if (a && Date.now() - a.at < 10 * 60 * 1000 && RACCOURCIS[a.raccourci]) { setVisite(-1); setRaccourci(a.raccourci); setTexte(String(a.texte ?? "").slice(0, 2000)); setTimeout(() => refZone.current?.focus(), 300); }
    } catch { /* rien */ }
  }, [transferId, ws?.id, session?.user?.id]);
  // L'idée tapée sur la page d'accueil (« Donne vie à tes ambitions ») : affichée en tête du bureau, avec deux suites claires
  const [ideeAccueil, setIdeeAccueil] = useState(() => {
    try {
      const x = JSON.parse(localStorage.getItem("bingoo-idee") ?? "null");
      const vue = Number(localStorage.getItem("bingoo-idee-vue") ?? 0);
      return x?.texte && Date.now() - (x.at ?? 0) < 7 * 864e5 && vue !== x.at ? x : null;
    } catch { return null; }
  });
  const refBarre = useRef(null), refDock = useRef(null), refPanneau = useRef(null), refZone = useRef(null), refFichier = useRef(null), refImage = useRef(null);

  const charger = useCallback(() => {
    const n=++seq.current;
    const failure=()=>{if(n===seq.current)record(old=>({...old,owner,rows:old?.owner===owner?old.rows:[],failed:true}))};
    supabase.from("mingoo_missions_v2").select("id, kind, objective, state, steps_done, max_steps, spent_eur, max_eur, next_at, journal, results, created_at, updated_at")
      .eq("workspace_id", ws.id).eq("user_id",session.user.id).eq("simulated",false).neq("state", "attente").order("updated_at", { ascending: false }).limit(30)
      .then(({data,error})=>{
        if(error||!Array.isArray(data))return failure();
        if(n===seq.current)record({owner,rows:data,failed:false,stamp:new Date().toISOString()});
      },failure);
    fn("v/compteur", { workspace_id: ws.id }).then(setCompteur, () => setCompteur(null));
  }, [ws.id,owner,session.user.id]);
  useEffect(() => { charger(); const t = setInterval(charger, 30000); return () => clearInterval(t); }, [charger]);
  useEffect(() => {
    supabase.from("saas_apps").select("id, slug, statut, at, domaine, domaine_statut, spec->nom, spec->type, spec->pitch, spec->site->metier").eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire)")
      .order("at", { ascending: false }).limit(12).then(({ data }) => setProjets(data ?? []), () => setProjets([]));
    fn("v/connecteurs", { workspace_id: ws.id }).then((x) => setConnecteurs(x.connecteurs ?? []), () => setConnecteurs([]));
  }, [ws.id]);

  const projet = projets === null ? undefined : (projets.find((p) => p.id === projetId) ?? projets[0] ?? null);
  const nomProjet = projet?.nom || projet?.metier || null;
  const enLigne = projet?.slug && ["pret", "ouvert"].includes(projet.statut);
  const adresse = projet ? (projet.domaine && projet.domaine_statut === "actif" ? projet.domaine : `bingoo.fr/s/${projet.slug}`) : null;
  const obj = OBJECTIFS[objectif] ?? null;

  const r = useMemo(() => {
    const tous = (k) => missions.flatMap((m) => (m.results?.[k] ?? []).map((x, i) => ({ ...x, m, i })));
    const recents = missions.filter((m) => new Date(m.updated_at).getTime() > depuis);
    const n = (liste, k, f = () => true) => liste.reduce((t, m) => t + (m.results?.[k] ?? []).filter(f).length, 0);
    const pistes = [...tous("opportunites").map((o) => ({ titre: o.titre, detail: o.score != null ? `${o.score}/100` : "", source: o.source, score: o.score ?? 0, m: o.m })),
      ...tous("signaux").map((s) => ({ titre: s.title, detail: [s.company, s.why].filter(Boolean).join(" · "), source: s.url, score: s.score ?? 0, m: s.m }))]
      .sort((a, b) => b.score - a.score);
    return {
      prospects: tous("prospects"), fournisseurs: tous("fournisseurs"), pistes,
      valider: tous("demandes").filter((d) => d.statut === "a_valider"), envoyes: tous("demandes").filter((d) => d.statut === "envoyee").length,
      enCours: missions.filter((m) => ["active", "pause"].includes(m.state)), finies: missions.filter((m) => ["terminee", "arretee", "echec"].includes(m.state)),
      absence: { prospects: n(recents, "prospects"), propositions: n(recents, "demandes", (d) => d.statut === "a_valider"), fournisseurs: n(recents, "fournisseurs"), pistes: n(recents, "opportunites") + n(recents, "signaux") },
    };
  }, [missions, depuis]);
  const max = compteur?.missions?.duree_max_heures || 72;
  const pasPossibles = PAS.filter((h) => h <= max);
  const heures = pasPossibles[Math.min(pas, pasPossibles.length - 1)] ?? 1;
  const comprises = compteur?.missions?.comprises !== false;
  const choix = raccourci ? { id: raccourci, ...RACCOURCIS[raccourci] } : null;
  const travaille = !stale && r.enCours.some((m) => m.state === "active");

  // Le bonjour : des phrases humaines, et seulement avec des faits réels
  const meta = session?.user?.user_metadata ?? {};
  const [prenomSaisi, setPrenomSaisi] = useState(null), [nomTape, setNomTape] = useState("");
  // Le prénom vient du compte (Google, ou saisi une fois ici) ; l'adresse e-mail ne sert que si elle ressemble à un prénom
  // Le prénom vient du compte (Google) ou de ce que le membre a saisi ; jamais deviné depuis l'e-mail (« Bonjour Khjiguvyu », 13 déc.)
  const prenom = String(prenomSaisi ?? meta.first_name ?? meta.prenom ?? meta.full_name ?? meta.name ?? "").trim().split(/\s+/)[0] || "";
  const enregistrerPrenom = async (e) => {
    e.preventDefault(); const x = nomTape.trim().split(/\s+/)[0]?.slice(0, 30);
    if (!x || x.length < 2) return;
    const joli = x[0].toUpperCase() + x.slice(1);
    setPrenomSaisi(joli);
    try { await supabase.auth.updateUser({ data: { first_name: joli } }); } catch { /* gardé pour cette visite */ }
  };
  const salut = new Date().getHours() < 18 ? "Bonjour" : "Bonsoir";
  const suggestion = relevantLead(r.pistes, projet);
  const visible = suggestion || r.pistes[0];
  const phrases = (() => {
    const a = r.absence, faits = [];
    if (a.prospects) faits.push(`trouvé ${pl(a.prospects, "prospect", "prospects")}${nomProjet ? ` pour ${nomProjet}` : " pour ton activité"}`);
    if (a.fournisseurs) faits.push(`comparé ${pl(a.fournisseurs, "fournisseur", "fournisseurs")}`);
    if (a.propositions) faits.push(`préparé ${pl(a.propositions, "proposition", "propositions")}`);
    const lignes = [];
    if (faits.length) lignes.push(`J'ai ${faits.length > 1 ? faits.slice(0, -1).join(", ") + " et " + faits.at(-1) : faits[0]} pendant ton absence.`);
    else if (r.enCours.length) lignes.push(stale?"Dernier relevé disponible.":travaille?"Tu peux suivre mes actions dans le journal.":"Tes missions sont en pause.");
    return lignes;
  })();
  const aDesResultats = phrases.length > 0 && (r.absence.prospects || r.absence.propositions || r.absence.fournisseurs || r.pistes.length);

  const versMingoo = (texte, pieces = []) => transfer(nav, toast, scopeFor(ws?.id, session?.user?.id), "chat", { texte, pieces });
  const trouverProjetPourUrl = (url) => {
    if (!Array.isArray(projets)) return undefined;
    return projets.find((p) => {
      if (p.domaine && p.domaine_statut === "actif") {
        try {
          const domaine = new URL(/^https?:\/\//i.test(p.domaine) ? p.domaine : "https://" + p.domaine);
          if (domaine.hostname.toLowerCase().replace(/^www\./, "") === url.hostname.toLowerCase().replace(/^www\./, "")) return true;
        } catch { /* domaine invalide : tester l'adresse Bingoo ci-dessous */ }
      }
      return Boolean(p.slug && ["bingoo.fr", "www.bingoo.fr"].includes(url.hostname.toLowerCase()) && url.pathname.replace(/\/$/, "") === "/s/" + p.slug);
    }) ?? null;
  };
  const modifierProjetSite = (url, p) => {
    try {
      choisirProjet(ws.id, p.id);
      sessionStorage.setItem("bingoo-demande", `Je veux améliorer le site ${p.nom || p.slug}, actuellement accessible à ${url}. Inspecte le projet dans le Studio et propose trois changements ciblés qui pourraient améliorer sa clarté, ses demandes de contact ou ses ventes. Ne modifie rien tout de suite : présente les constats et attends que je choisisse précisément ce que tu changes. Ne publie rien.`);
      nav("/explorer/atelier");
    } catch { toast("Impossible d’ouvrir ce projet dans le Studio.", "bad"); }
  };
  const trouverClientsSite = (url) => {
    versMingoo(`Je veux développer l'activité présentée sur ${url}. Lis d'abord cette page avec lire_lien et distingue les informations vérifiées de tes hypothèses. Prépare un plan concret pour trouver des clients pertinents : profil client, canal prioritaire, premières actions et, si cela demande une recherche de prospects, un plan de mission à me présenter avant tout lancement. Aucun message ne doit être envoyé sans mon accord.`);
  };
  const preparerPubliciteSite = (url, budget) => {
    versMingoo(`Prépare une campagne publicitaire pour l'activité présentée sur ${url}. Lis d'abord cette page avec lire_lien. Propose la cible, le canal adapté, deux variantes d'annonce, une page de destination et les mesures de suivi. ${Number(budget) > 0 ? `Le budget mensuel est de ${Number(budget)} €. Adapte les propositions à ce plafond.` : "Si tu suggères un budget, indique-le comme estimation avec ses hypothèses."} Ne lance aucune campagne, ne dépense rien et ne publie pas sans mon accord explicite.`);
  };
  const analyserSite = (url) => setDiagnostic(publicSite(new URL(url).origin + new URL(url).pathname));
  const creerVersionSite = (url) => {
    versMingoo(`Je possède ou gère cette page publique : ${url}. Je veux créer une nouvelle version originale et modifiable dans Bingoo Studio, en m’appuyant sur cette page comme référence. Commence impérativement par appeler lire_lien sur cette URL exacte. Si elle est inaccessible, explique-le et ne prépare pas de création. À partir du contenu réellement observé, appelle preparer_creation avec type « site » et une description complète de la nouvelle version. Conserve les informations factuelles visibles et la fonction du site ; propose une direction visuelle distincte. N’affirme pas que tu modifies le site externe. Ne lance pas la construction : affiche seulement le bouton du Studio pour que je puisse décider. Le site d’origine reste intact.`);
  };
  // « J'ai une idée » (simulation du 13 déc.) : l'idée part vers la page Idée, qui construit aussi sans IA,
  // au lieu du chat (bloqué quand l'IA est en pause). Le clic se voit : la barre change de consigne.
  const preparerIdee = () => {
    setRaccourci(null); setModeIdee(true);
    setTimeout(() => refZone.current?.focus(), 0);
  };
  const preparerAnalyseSite = () => {
    setRaccourci(null); setModeIdee(false);
    setTexte("Analyse mon site : ");
    setTimeout(() => {
      const z = refZone.current;
      if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); }
    }, 0);
  };
  const choisir = (id) => {
    const c = RACCOURCIS[id];
    setRaccourci(raccourci === id ? null : id);
    if (c?.debut && raccourci !== id && !texte.trim()) setTexte(c.debut);
    setTimeout(() => { const z = refZone.current; if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); } }, 0);
  };
  const ajouterFichiers = async (files) => {
    const liste = [...files].slice(0, Math.max(0, 4 - pj.length));
    if (files.length > liste.length) toast("4 fichiers au maximum", "bad");
    for (const f of liste) {
      const type = typeDe(f), cle = Math.random().toString(36).slice(2);
      setPj((x) => [...x, { cle, name: f.name, type, size: f.size, statut: "envoi" }]);
      const maj = (o) => setPj((x) => x.map((p) => (p.cle === cle ? { ...p, ...o } : p)));
      try {
        if (f.size > 10 * 1024 * 1024) throw new Error("10 Mo au maximum.");
        const a = await fn("a/pj", { workspace_id: ws.id, name: f.name, type, size: f.size });
        const { error } = await supabase.storage.from("mingoo-pj").uploadToSignedUrl(a.path, a.token, f, { contentType: type });
        if (error) throw new Error("Envoi du fichier impossible, réessaie.");
        maj({ statut: "ok", path: a.path });
      } catch (e) { maj({ statut: "erreur" }); toast(`${f.name} : ${e.message}`, "bad"); }
    }
  };
  const ajouterLien = () => {
    const u = window.prompt("Colle l'adresse d'un site ou d'une page de référence (https://…)");
    if (!u) return;
    if (!/^https?:\/\/\S+\.\S+/.test(u.trim())) { toast("Adresse invalide : elle doit commencer par https://", "bad"); return; }
    setTexte((s) => `${s.trim()}${s.trim() ? "\n" : ""}Référence : ${u.trim()}`.trimStart()); refZone.current?.focus();
  };
  const liens = [...new Set((texte.match(/https?:\/\/[^\s)]+/g) ?? []).map(hote).filter(Boolean))];
  const envoyer = async (e) => {
    e?.preventDefault();
    const t = texte.trim();
    if (pj.some((p) => p.statut === "envoi")) { toast("Fichier en cours d'envoi…", "bad"); return; }
    if (choix?.mission) {
      if (!comprises) { nav("/abonnement"); return; }
      if (t.length < 5) { toast("Dis à Mingoo ce qu'il doit chercher, en une phrase.", "bad"); refZone.current?.focus(); return; }
      setEnvoi(true);
      try {
        const x = await fn("v/lancer", { workspace_id: ws.id, kind: choix.id, objectif: t, heures });
        toast(`Mingoo se met au travail pour ${duree(x.heures)}. Suis-le dans « En cours ».`, "good");
        setTexte(""); setRaccourci(null); setOnglet("cours"); charger();
      } catch (x) { toast(x?.message ?? "Mission non lancée.", "bad"); }
      finally { setEnvoi(false); }
      return;
    }
    const pieces = pj.filter((p) => p.statut === "ok").map(({ path, name, type, size }) => ({ path, name, type, size }));
    if (!t && !pieces.length) { refZone.current?.focus(); return; }
    if (modeIdee && !pieces.length && !/^https?:\/\//i.test(t)) {
      if (t.length < 12) { toast("Décris ton idée en une phrase : ce que tu proposes, à qui, où.", "bad"); refZone.current?.focus(); return; }
      const s = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const type = /\b(video|pub video|clip|spot)\b/.test(s) ? "video" : /\b(logiciel|saas|appli|application|outil|plateforme|crm)\b/.test(s) ? "saas" : "site";
      try { localStorage.setItem("bingoo-idee", JSON.stringify({ texte: t.slice(0, 1000), type, at: Date.now() })); } catch { /* stockage indisponible */ }
      setModeIdee(false); setTexte("");
      nav("/explorer/idee");
      return;
    }
    versMingoo(t, pieces);
  };
  const agir = async (route, corps, ok) => {
    setOccupe(true);
    try { await fn(`v/${route}`, { workspace_id: ws.id, ...corps }); if (ok) toast(ok, "good"); charger(); }
    catch (x) { toast(x?.message ?? "Action impossible.", "bad"); }
    finally { setOccupe(false); }
  };
  const choisirObjectif = async (k) => {
    setObjectif(k);
    try { await supabase.from("workspaces").update({ profile: { ...(ws.profile ?? {}), objectif: k } }).eq("id", ws.id); reload?.(); }
    catch { /* le choix reste valable pour cette visite */ }
  };
  const changerProjet = (id) => { setProjetId(id); choisirProjet(ws.id, id); };
  const finirVisite = () => { try { localStorage.setItem(VISITE, "1"); } catch { /* rien */ } setVisite(-1); };

  // Toutes les applications (seulement ce que Bingoo! sait faire) ; le dock en montre 9 selon l'objectif ou les épingles
  const APPS = {
    mingoo: ["Mingoo", P.mingoo, "#4C8DFF", "#1752D6", () => nav("/explorer/mingoo")],
    explorer: ["Explorer", P.explorer, "#38BDF8", "#0369A1", () => nav("/explorer/decouvrir")],
    studio: ["Studio", P.studio, "#A78BFA", "#6D28D9", () => nav("/explorer/atelier")],
    video: ["Vidéo", P.video, "#FB7185", "#BE123C", () => nav("/explorer/motion")],
    modeles: ["Modèles", P.modeles, "#FBBF24", "#B45309", () => nav("/explorer/modeles")],
    clients: ["Clients", P.clients, "#22D3EE", "#0E7490", () => choisir("prospection")],
    fournisseurs: ["Fournisseurs", P.fournisseurs, "#2DD4BF", "#0F766E", () => choisir("fournisseurs")],
    publicites: ["Publicités", P.publicites, "#FDBA74", "#C2410C", () => choisir("publicites")],
    opportunites: ["Opportunités", P.opportunites, "#FDE047", "#CA8A04", () => choisir("opportunites")],
    veille: ["Veille", P.veille, "#94A3B8", "#334155", () => choisir("espion")],
    impact: ["Impact", P.impact, "#4ADE80", "#15803D", () => versMingoo("Bilan Impact sur 7 jours")],
    integrations: ["Intégrations", P.integrations, "#CBD5E1", "#475569", () => nav("/explorer/integrations")],
    projets: ["Projets", P.projets, "#60A5FA", "#1D4ED8", () => nav("/explorer/projets")],
    activite: ["Activité", P.activite, "#D6A15B", "#92400E", () => nav("/explorer/activite"), r.enCours.filter((m) => m.state === "active").length, "#1765E8"],
    valider: ["À valider", P.valider, "#818CF8", "#4338CA", () => setOnglet("traiter"), r.valider.length],
    toutes: ["Toutes", P.toutes, "#E2E8F0", "#64748B", () => setToutes(true)],
  };
  // Sans offre qui comprend les missions (ou compte encore vide), le dock montre ce qui s'utilise tout de suite
  const MISSIONS_DOCK = ["clients", "fournisseurs", "publicites", "opportunites", "veille", "valider", "activite", "impact"];
  const dockConseille = (comprises && !(projets?.length === 0 && missions.length === 0)) ? (obj?.dock ?? ["explorer", "studio", "video", "clients", "fournisseurs", "publicites", "activite", "valider"])
    : ["mingoo", "explorer", "studio", "video", "modeles", "projets", "integrations"];
  const dock = [...(epingles ?? dockConseille.filter((k) => comprises || !MISSIONS_DOCK.includes(k))).filter((k) => APPS[k] && k !== "toutes").slice(0, 8), "toutes"];
  const epingler = (k) => { const base = dock.filter((x) => x !== "toutes"); const suite = base.includes(k) ? base.filter((x) => x !== k) : [...base, k].slice(-8); setEpingles(suite); try { localStorage.setItem(EPINGLES, JSON.stringify(suite)); } catch { /* rien */ } };
  useEffect(() => { const f = (e) => { if (e.key === "Escape") setToutes(false); if ((e.metaKey || e.ctrlKey) && e.key === "/") { e.preventDefault(); refZone.current?.focus(); } }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);

  const ETAPES = [
    [refBarre, "Parle-moi ici : texte, voix, fichiers, images ou liens de référence. Les raccourcis préparent une création ou me mettent au travail pour une durée donnée. (Ctrl + / pour écrire)"],
    [refDock, "Tes applications. « Toutes » les montre toutes : épingle celles que tu utilises le plus."],
    [refPanneau, "Ton centre de contrôle : ce qui attend ton accord, ce qui est en cours, ce qui est terminé. Je n'envoie jamais rien sans toi."],
  ];

  // ----------------------------------------------------------------- Barre Mingoo
  const barre = (
    <form ref={refBarre} onSubmit={envoyer} onDragOver={(e) => { e.preventDefault(); setGlisse(true); }} onDragLeave={() => setGlisse(false)} onDrop={(e) => { e.preventDefault(); setGlisse(false); if (e.dataTransfer.files?.length) ajouterFichiers(e.dataTransfer.files); }}
      className={`relative rounded-[26px] bg-white p-3 shadow-[0_30px_70px_-28px_rgba(0,30,80,.7),0_0_0_1px_rgba(255,255,255,.6)] transition ${glisse ? "ring-4 ring-[#1765E8]/40" : ""}`}>
      {glisse && <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-[26px] bg-[#EAF2FF]/90 text-[16px] font-semibold text-[#1765E8]">Dépose tes fichiers ou images ici</div>}
      {(pj.length > 0 || liens.length > 0) && <div className="flex flex-wrap gap-1.5 px-2 pt-1">
        {pj.map((p) => (
          <span key={p.cle} className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[14px] ${p.statut === "erreur" ? "border-rose-300 text-rose-700" : "border-[#D9E1EC] text-[#0B1B33]"}`}>
            <Picto d={p.type.startsWith("image/") ? P.image : P.trombone} className="h-4 w-4" />{p.name.slice(0, 24)}{p.statut === "envoi" ? " …" : ""}
            <button type="button" onClick={() => setPj((x) => x.filter((y) => y.cle !== p.cle))} aria-label={`Retirer ${p.name}`} className="text-[#8A96A8] hover:text-[#0B1B33]">✕</button>
          </span>))}
        {liens.map((h) => <span key={h} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E1EC] px-2 py-1 text-[14px] text-[#0B1B33]"><Picto d={P.lien} className="h-4 w-4" />{h}</span>)}
      </div>}
      <label className="sr-only" htmlFor="bureau-texte">Message à Mingoo</label>
      <textarea id="bureau-texte" ref={refZone} value={texte} onChange={(e) => setTexte(e.target.value)} rows={texte.length > 100 ? (petit ? 6 : 5) : petit ? 2 : 3} maxLength={8000}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) envoyer(e); }}
        onPaste={(e) => { const f = [...(e.clipboardData?.files ?? [])]; if (f.length) { e.preventDefault(); ajouterFichiers(f); } }}
        placeholder={choix?.aide ?? (modeIdee ? "Ton idée en une phrase : ce que tu proposes, à qui, où. Ex. : un site pour mon salon de coiffure à Nantes avec la prise de rendez-vous" : petit ? "Demande à Mingoo…" : "Demande n'importe quoi à Mingoo : créer, chercher, trouver des clients… Glisse aussi des fichiers ou des images.")}
        className="block max-h-[240px] min-h-[72px] w-full resize-none border-0 bg-transparent px-3 py-2.5 text-[17.5px] leading-snug text-[#0B1B33] outline-none placeholder:text-slate-500" />
      <ApercuSite texte={texte} analyser={analyserSite} creerVersion={creerVersionSite} projetLie={trouverProjetPourUrl} modifierProjet={modifierProjetSite} trouverClients={trouverClientsSite} preparerPublicite={preparerPubliciteSite} />
      <div className="flex flex-wrap items-center gap-1.5 px-1">
        <input ref={refFichier} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => { if (e.target.files?.length) ajouterFichiers(e.target.files); e.target.value = ""; }} />
        <input ref={refImage} type="file" multiple accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.length) ajouterFichiers(e.target.files); e.target.value = ""; }} />
        <button type="button" onClick={() => refFichier.current?.click()} title="Joindre des fichiers (PDF, Word, Excel, texte)" aria-label="Joindre des fichiers" className="grid h-10 w-10 place-items-center rounded-full border border-[#D9E1EC] text-[#3A4A60] hover:bg-[#F2F6FC]"><Picto d={P.trombone} className="h-5 w-5" /></button>
        <button type="button" onClick={() => refImage.current?.click()} title="Image de référence (style, exemple, capture)" aria-label="Ajouter une image de référence" className="flex h-10 items-center gap-1.5 rounded-full border border-[#D9E1EC] px-2.5 text-[14px] font-medium text-[#3A4A60] hover:bg-[#F2F6FC]"><Picto d={P.image} className="h-5 w-5" /><span className="hidden sm:inline">Image</span></button>
        <button type="button" onClick={ajouterLien} title="Lien de référence (site, page, produit)" aria-label="Ajouter un lien de référence" className="flex h-10 items-center gap-1.5 rounded-full border border-[#D9E1EC] px-2.5 text-[14px] font-medium text-[#3A4A60] hover:bg-[#F2F6FC]"><Picto d={P.lien} className="h-5 w-5" /><span className="hidden sm:inline">Lien</span></button>
        <VoixStudio rond dernier={null} ajouter={(t) => setTexte((s) => (s ? s + " " : "") + t)} />
        <button type="submit" disabled={envoi} aria-label={choix?.mission ? "Lancer la mission" : "Envoyer à Mingoo"} className="ml-auto grid h-11 min-w-11 place-items-center rounded-full bg-[#0B1B33] px-3.5 text-[15px] font-semibold text-white transition hover:bg-[#1A2B45] active:scale-95 disabled:opacity-50">
          {choix?.mission ? (envoi ? "Lancement…" : comprises ? "Mettre Mingoo au travail" : "Voir les offres") : "↑"}
        </button>
      </div>
      {choix?.mission && !comprises && (
        <div className="mt-2 rounded-2xl bg-[#FFF7E6] px-4 py-3 text-[14.5px] text-[#0B1B33]">
          <b>{choix.titre}</b> est une mission : Mingoo travaille seul pendant plusieurs heures et te rapporte des résultats sourcés. Les missions font partie des offres payantes.
        </div>
      )}
      {choix?.mission && comprises && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-[#F2F6FC] px-4 py-3">
          <span className="text-[14.5px] text-[#0B1B33]">{choix.titre} · Mingoo travaille <strong>{duree(heures)}</strong></span>
          <input type="range" min={0} max={pasPossibles.length - 1} step={1} value={Math.min(pas, pasPossibles.length - 1)} onChange={(e) => setPas(Number(e.target.value))}
            aria-label="Durée du travail" aria-valuetext={duree(heures)} className="min-w-[140px] flex-1 accent-[#1765E8]" />
          <span className="text-[14.5px] text-[#3A4A60]">{compteur?.missions?.comprises ? `au plus ${eur(compteur.missions.plafond_par_mission_eur)} d'IA · ` : ""}rien n'est envoyé sans ton accord</span>
        </div>
      )}
    </form>
  );
  const baseRaccourcis = (obj?.raccourcis ?? ["site", "saas", "prospection", "fournisseurs"]).filter((k) => comprises || !RACCOURCIS[k].mission);
  const complets = [...baseRaccourcis, ...["site", "saas", "idee", "video", "marche"].filter((k) => !baseRaccourcis.includes(k))].slice(0, 4);
  const raccourcisVisibles = [...complets, ...(raccourci && !complets.includes(raccourci) ? [raccourci] : [])];
  const puces = (classe) => raccourcisVisibles.map((k) => (
    <button key={k} onClick={() => choisir(k)} aria-pressed={raccourci === k}
      className={`shrink-0 rounded-full px-3.5 py-2 text-[14px] font-semibold shadow-[0_8px_20px_-12px_rgba(0,20,60,.7)] backdrop-blur-md transition active:scale-95 ${raccourci === k ? "bg-white text-[#0B1B33]" : `${classe} text-white`}`}>{RACCOURCIS[k].titre}</button>
  ));

  // ----------------------------------------------------------------- Centre de contrôle
  const nbTraiter = r.valider.length + (r.prospects.length ? 1 : 0) + (r.pistes.length ? 1 : 0) + (r.fournisseurs.length ? 1 : 0);
  const controle = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex gap-1 rounded-xl bg-[#EEF2F7] p-1" role="tablist" aria-label="Centre de contrôle">
        {[["traiter", "À traiter", nbTraiter], ["cours", "En cours", r.enCours.length], ["termine", "Terminé", r.finies.length]].map(([k, l, n]) => (
          <button key={k} role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[14px] font-semibold transition ${onglet === k ? "bg-white text-[#0B1B33] shadow-sm" : "text-[#5B6B80] hover:text-[#0B1B33]"}`}>
            {l}{n > 0 && <span className={`rounded-full px-1.5 text-[12px] ${k === "traiter" ? "bg-[#F59E0B] text-white" : "bg-[#D9E1EC] text-[#0B1B33]"}`}>{n}</span>}
          </button>
        ))}
      </div>
      <div key={onglet} className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-0.5 [animation:entree_.25s_ease-out]" role="tabpanel">
        {onglet === "traiter" && <>
          {r.valider.map((d) => (
            <Carte key={`${d.m.id}-${d.i}`} ton="#D97706" etiquette={d.type === "prospection" ? "Proposition à valider" : "Demande de devis à valider"} quand={ilya(d.m.updated_at)}>
              <p className="text-[15px] font-semibold text-[#0B1B33]">{d.fournisseur}{!d.contact && <span className="ml-1.5 text-[14px] font-normal text-amber-700">· pas d'e-mail public</span>}</p>
              <p className="line-clamp-2 text-[14.5px] text-[#3A4A60]">{d.objet}</p>
              {d.m.state === "active" ? <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[14px] text-[#5B6B80]">Mingoo travaille encore : tu valideras à la fin ou en pause.</span>
                <button onClick={() => nav("/explorer/activite")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[14.5px] font-semibold text-[#0B1B33]">Lire</button>
              </div> : <div className="mt-2 flex flex-wrap gap-2">
                <button disabled={occupe} title={d.contact ? undefined : "Valide le texte seulement : rien n'est envoyé, faute d'e-mail public"} onClick={() => agir("demande", { mission_id: d.m.id, index: d.i, action: "valider", version: d.m.updated_at }, d.contact ? "Texte validé. Rien n'est parti : tu l'envoies quand tu veux." : "Texte validé, sans envoi : pas d'e-mail public, contacte-le par téléphone ou sur place.")} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[14.5px] font-semibold text-white active:scale-95 disabled:opacity-50">{d.contact ? "Valider" : "Valider le texte (sans envoi)"}</button>
                <button onClick={() => nav("/explorer/activite")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[14.5px] font-semibold text-[#0B1B33]">Lire et modifier</button>
                <button disabled={occupe} onClick={() => agir("demande", { mission_id: d.m.id, index: d.i, action: "refuser", version: d.m.updated_at }, "Refusé.")} className="rounded-lg px-2 py-1.5 text-[14.5px] font-semibold text-[#8A96A8] hover:text-[#0B1B33] disabled:opacity-50">Refuser</button>
              </div>}
            </Carte>
          ))}
          {visible && <Carte ton="#2563EB" etiquette={suggestion ? "Piste liée à ton activité" : "Résultat de mission"} quand={ilya(visible.m.updated_at)}>
            <p className="mb-1 text-[14px] text-[#5B6B80]">Trouvée par ta mission « {visible.m.objective} »</p>
            <p className="text-[15px] font-semibold text-[#0B1B33]">{visible.titre}</p>
            <p className="text-[14.5px] text-[#3A4A60]">{visible.detail}{visible.source && <> · <a href={visible.source} target="_blank" rel="noopener noreferrer" className="text-[#1765E8] underline">{hote(visible.source)}</a></>}</p>
            <div className="mt-2 flex gap-2"><button onClick={() => versMingoo(`Analyse cette opportunité pour moi et dis-moi comment la saisir : ${visible.titre}`)} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[14.5px] font-semibold text-white">Analyser avec Mingoo</button>
              {r.pistes.length > 1 && <button onClick={() => nav("/explorer/activite")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[14.5px] font-semibold text-[#0B1B33]">{pl(r.pistes.length - 1, "autre", "autres")}</button>}</div>
          </Carte>}
          {r.prospects.length > 0 && <Carte ton="#16A34A" etiquette={`${pl(r.prospects.length, "prospect identifié", "prospects identifiés")}`} quand={ilya(r.prospects[0].m.updated_at)}>
            <ul className="divide-y divide-[#EEF2F7]">{r.prospects.slice(0, 3).map((p) => <li key={`${p.m.id}-${p.i}`} className="flex items-baseline justify-between gap-2 py-1.5">
              <div className="min-w-0"><p className="truncate text-[14.5px] font-semibold text-[#0B1B33]">{p.nom}</p><p className="truncate text-[14px] text-[#5B6B80]">{[p.ville, p.besoin].filter(Boolean).join(" · ")}</p></div>
              {p.source && <a href={p.source} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[13.5px] text-[#1765E8] underline">source</a>}</li>)}</ul>
            <div className="mt-2 flex gap-2"><button onClick={() => versMingoo(`Démos mission ${r.prospects[0].m.id}`)} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[14.5px] font-semibold text-white">Préparer les démos</button>
              <button onClick={() => nav("/explorer/activite")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[14.5px] font-semibold text-[#0B1B33]">Tout voir</button></div>
          </Carte>}
          {r.fournisseurs.length > 0 && <Carte ton="#0D9488" etiquette={`${pl(r.fournisseurs.length, "fournisseur comparé", "fournisseurs comparés")}`} quand={ilya(r.fournisseurs[0].m.updated_at)}>
            <ul className="divide-y divide-[#EEF2F7]">{r.fournisseurs.slice(0, 3).map((f) => <li key={`${f.m.id}-${f.i}`} className="flex items-baseline justify-between gap-2 py-1.5">
              <div className="min-w-0"><p className="truncate text-[14.5px] font-semibold text-[#0B1B33]">{f.nom}</p><p className="truncate text-[14px] text-[#5B6B80]">{[f.pays, f.prix_unitaire ? `${f.prix_unitaire} €/u` : null, f.moq ? `min. ${f.moq}` : null].filter(Boolean).join(" · ")}</p></div>
              {f.source && <a href={f.source} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[13.5px] text-[#1765E8] underline">source</a>}</li>)}</ul>
          </Carte>}
          {!nbTraiter && <div className="rounded-2xl border border-dashed border-[#D9E1EC] p-4 text-[14.5px] text-[#3A4A60]">
            <p className="font-semibold text-[#0B1B33]">Rien n'attend ta décision.</p>
            <p className="mt-1">Donne-moi un travail et je te rapporte des résultats ici.</p>
            <div className="mt-3 flex flex-wrap gap-2">{comprises
              ? (obj?.raccourcis ?? ["prospection", "fournisseurs"]).filter((k) => RACCOURCIS[k].mission).slice(0, 2).map((k) => <button key={k} onClick={() => choisir(k)} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[14.5px] font-semibold text-white">{RACCOURCIS[k].titre}</button>)
              : <button onClick={() => choisir("site")} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[14.5px] font-semibold text-white">Créer un site</button>}</div>
          </div>}
        </>}
        {onglet === "cours" && (r.enCours.length ? r.enCours.map((m) => (
          <Carte key={m.id} ton={m.state === "pause" ? "#64748B" : "#1765E8"} etiquette={m.state === "pause" ? "En pause" : "En cours"} quand={ilya(m.updated_at)}>
            <p className="text-[15px] font-semibold leading-snug text-[#0B1B33]">{m.objective}</p>
            <CompteurMission mission={m}/>
            <p className="mt-1.5 line-clamp-2 text-[14px] text-[#5B6B80]">{eur(m.spent_eur)} sur {eur(m.max_eur)} · {m.journal?.at(-1)?.text ?? "démarrage au prochain passage (10 min au plus)"}</p>
            <div className="mt-2 flex gap-2">
              {m.state === "active" ? <button disabled={occupe} onClick={() => agir("piloter", { mission_id: m.id, op: "pause" }, "Mission en pause.")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[14.5px] font-semibold text-[#0B1B33] disabled:opacity-50">Pause</button>
                : <button disabled={occupe} onClick={() => agir("piloter", { mission_id: m.id, op: "reprendre" }, "Mission reprise.")} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[14.5px] font-semibold text-white disabled:opacity-50">Reprendre</button>}
              <button disabled={occupe} onClick={() => window.confirm("Arrêter définitivement cette mission ?") && agir("piloter", { mission_id: m.id, op: "arreter" }, "Mission arrêtée.")} className="rounded-lg px-2 py-1.5 text-[14.5px] font-semibold text-[#8A96A8] hover:text-[#0B1B33] disabled:opacity-50">Arrêter</button>
            </div>
          </Carte>)) : <div className="rounded-2xl border border-dashed border-[#D9E1EC] p-4 text-[14.5px] text-[#3A4A60]">Aucune mission en cours. Choisis « Trouver des clients » ou « Trouver des fournisseurs » sous la barre de Mingoo.</div>)}
        {onglet === "termine" && (r.finies.length ? r.finies.slice(0, 8).map((m) => {
          const res = m.results ?? {}, bilan = [res.prospects?.length && pl(res.prospects.length, "prospect", "prospects"), res.fournisseurs?.length && pl(res.fournisseurs.length, "fournisseur", "fournisseurs"), res.demandes?.length && pl(res.demandes.length, "message", "messages"), res.pubs?.length && pl(res.pubs.length, "publicité", "publicités")].filter(Boolean).join(" · ");
          return <Carte key={m.id} ton={m.state==="echec"?"#B45309":m.state === "arretee" ? "#64748B" : "#0F766E"} etiquette={m.state==="echec"?"En échec":m.state === "arretee" ? "Arrêtée" : "Terminée"} quand={ilya(m.updated_at)}>
            <p className="text-[15px] font-semibold leading-snug text-[#0B1B33]">{m.objective}</p>
            {bilan && <p className="text-[14.5px] text-[#3A4A60]">{bilan}</p>}
            <button onClick={() => nav("/explorer/activite")} className="mt-2 rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[14.5px] font-semibold text-[#0B1B33]">Voir le bilan</button>
          </Carte>; }) : <div className="rounded-2xl border border-dashed border-[#D9E1EC] p-4 text-[14.5px] text-[#3A4A60]">Les missions terminées et leurs bilans apparaîtront ici.</div>)}
      </div>
      {comprises && (compteur?.enveloppe_eur ?? 0) >= 1 && <div className="mt-3 border-t border-[#EEF2F7] pt-3">
        <div className="flex items-baseline justify-between text-[14.5px] text-[#3A4A60]"><span>IA du mois</span><span className="font-semibold text-[#0B1B33]">{compteur ? `${compteur.utilise_pct} % · ${eur(compteur.depense_eur)} sur ${eur(compteur.enveloppe_eur)}` : "…"}</span></div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E3E8F0]"><div className={`h-full rounded-full ${(compteur?.utilise_pct ?? 0) >= 90 ? "bg-[#E5484D]" : "bg-[#22C55E]"}`} style={{ width: `${compteur?.utilise_pct ?? 0}%` }} /></div>
      </div>}
    </div>
  );

  // ----------------------------------------------------------------- Choix de l'objectif (une fois, modifiable)
  const choixObjectif = !objectif && (
    <div className="rounded-[22px] bg-white/95 p-4 shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] backdrop-blur-md">
      <p className="text-[15.5px] font-semibold text-[#0B1B33]">Pour adapter ton bureau, où en es-tu ?</p>
      <div className="mt-3 grid grid-cols-2 gap-2">{Object.entries(OBJECTIFS).map(([k, o]) => <button key={k} onClick={() => choisirObjectif(k)} className="rounded-xl border border-[#D9E1EC] px-3 py-2.5 text-left text-[14px] font-semibold text-[#0B1B33] hover:border-[#1765E8] hover:bg-[#F2F6FC] active:scale-[.98]">{o.titre}</button>)}</div>
    </div>
  );

  const salutation = (classeTitre, classeTexte, boutonResultats = true) => <>
    <h1 className={classeTitre}>{salut}{prenom ? ` ${prenom}` : ""} <span aria-hidden>👋</span></h1>
    {phrases.length ? phrases.map((p, i) => <p key={i} className={classeTexte}>{p}</p>)
      : <p className={classeTexte}>{obj ? { idee: "Cherchons ensemble ce que tu pourrais lancer.", creer: nomProjet ? `On continue ${nomProjet} ?` : "Qu'est-ce qu'on crée aujourd'hui ?", vendre: "On va te trouver des clients.", diriger: "Voyons ce qui fait avancer ton entreprise aujourd'hui." }[objectif] : "Qu'est-ce qu'on fait aujourd'hui ?"}</p>}
    {demandePrenom}
    <TravailMingoo key={owner} missions={[...r.enCours.filter(m=>m.state==="active"),...r.enCours.filter(m=>m.state==="pause"),...r.finies]} refresh={charger} failed={stale} stamp={snapshot?.stamp} activity={()=>nav("/explorer/activite")}/>
    {boutonResultats && aDesResultats && <button onClick={() => { setOnglet("traiter"); refPanneau.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }} className="mt-2 rounded-full bg-white/90 px-4 py-1.5 text-[14px] font-semibold text-[#0B1B33] shadow-sm hover:bg-white">Voir mes résultats →</button>}
  </>;
  const logo = (taille) => (
    <span className="relative grid place-items-center" title={travaille ? "Mingoo travaille" : "Mingoo"}>
      {travaille && <span className="absolute inset-0 animate-ping rounded-[28px] bg-white/40 [animation-duration:2.4s]" aria-hidden />}
      <span className={`relative grid place-items-center rounded-[26px] bg-white/25 shadow-[0_20px_50px_-20px_rgba(0,30,80,.6)] ring-1 ring-white/50 backdrop-blur-md ${travaille ? "animate-[pulse_2.4s_ease-in-out_infinite]" : ""}`} style={{ width: taille, height: taille }}><Logo height={Math.round(taille * 0.72)} /></span>
      {travaille && (taille >= 64 ? <span className="absolute -bottom-1 -right-1 whitespace-nowrap rounded-full bg-[#22C55E] px-1.5 py-0.5 text-[10.5px] font-bold text-white ring-2 ring-white">au travail</span>
        : <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-[#22C55E] ring-2 ring-white" aria-label="Mingoo travaille" />)}
    </span>
  );

  const styles = <style>{"@keyframes entree{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}"}</style>;
  const demandePrenom = !prenom && (
    <form onSubmit={enregistrerPrenom} className="mt-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-2xl bg-white/95 p-2 sm:rounded-full sm:pl-4 shadow-sm [animation:entree_.3s_ease-out]">
      <label htmlFor="bureau-prenom" className="w-full pl-1 sm:w-auto text-[14px] font-medium text-[#0B1B33]">Comment je t'appelle ?</label>
      <input id="bureau-prenom" value={nomTape} onChange={(e) => setNomTape(e.target.value)} maxLength={30} placeholder="Ton prénom" className="min-w-0 flex-1 w-24 sm:w-32 text-base py-2 placeholder:text-slate-500 rounded-full border border-[#D9E1EC] px-3 outline-none focus:border-[#1765E8]" />
      <button className="rounded-full bg-[#0B1B33] px-4 py-2 text-[14px] font-semibold text-white">OK</button>
    </form>
  );

  const GENRES = { site: "ton site", saas: "ton logiciel", app: "ton application", outil: "ton outil", blog: "ton blog" };
  const carteIdee = ideeAccueil && (
    <div className="rounded-[22px] bg-white p-4 text-left shadow-[0_24px_60px_-26px_rgba(0,30,80,.7)] ring-2 ring-[#1765E8]/30 [animation:entree_.35s_ease-out]">
      <p className="text-[13.5px] font-semibold uppercase tracking-wide text-[#1765E8]">Ton idée</p>
      <p className="mt-1 text-[17px] font-semibold leading-snug text-[#0B1B33]">« {String(ideeAccueil.texte).slice(0, 220)} »</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => nav("/explorer/idee")} className="rounded-xl bg-[#1765E8] px-4 py-2.5 text-[15px] font-semibold text-white transition hover:brightness-110 active:scale-95">Construire {GENRES[ideeAccueil.type] ?? "mon projet"} →</button>
        <button onClick={() => versMingoo(`Voici mon idée : ${ideeAccueil.texte}. Aide-moi à la préciser avant de la construire.`)} className="rounded-xl border border-[#D9E1EC] px-4 py-2.5 text-[15px] font-semibold text-[#0B1B33] transition hover:bg-[#F2F6FC] active:scale-95">En parler avec Mingoo</button>
        <button onClick={() => { try { localStorage.setItem("bingoo-idee-vue", String(ideeAccueil.at)); } catch { /* rien */ } setIdeeAccueil(null); }} className="ml-auto rounded-xl px-3 py-2.5 text-[14.5px] font-medium text-[#5B6B80] hover:text-[#0B1B33]">Plus tard</button>
      </div>
    </div>
  );

  // ----------------------------------------------------------------- Premier pas (13 déc., Jean : « on comprend rien »)
  // Un compte sans projet ni mission ne voit que l'essentiel : qui est Mingoo, la barre, et trois choix expliqués.
  // Mon entreprise, Impact, Intégrations et le centre de contrôle apparaissent dès qu'il y a quelque chose à y montrer.
  const debutant = projets !== null && projets.length === 0 && missions.length === 0;
  const PREMIERS = [
    { t: "J’ai une idée", d: "Décris ton projet. Mingoo t’aide à le transformer en première réalisation.", f: preparerIdee },
    { t: "J’ai déjà un site", d: "Colle son adresse pour l’afficher et préparer une analyse utile.", f: preparerAnalyseSite },
    { t: "Je cherche une idée", d: "Explore des entreprises et des revenus vérifiés pour trouver une piste.", f: () => nav("/explorer/decouvrir") },
  ];
  const premierPas = (petitEcran) => (
    <div className={`mx-auto w-full ${petitEcran ? "" : "max-w-[760px]"}`}>
      <div className={`flex ${petitEcran ? "items-start gap-3" : "flex-col items-center text-center"}`}>
        {logo(petitEcran ? 48 : court ? 56 : 84)}
        <div className={petitEcran ? "min-w-0" : court ? "mt-3" : "mt-5"}>
          <h1 className={petitEcran ? "text-[22px] font-semibold leading-tight text-[color:var(--salut)]" : `${court ? "text-[30px]" : "text-[36px]"} font-semibold leading-tight tracking-[-.02em] text-[color:var(--salut)]`}>{salut}{prenom ? ` ${prenom}` : ""} <span aria-hidden>👋</span></h1>
          <p className={petitEcran ? "text-[15px] font-medium leading-snug text-[color:var(--salut)]" : "mx-auto mt-1.5 max-w-[600px] text-[18px] font-medium leading-snug text-[color:var(--salut)]"}>Je suis Mingoo, ton associé. Dis-moi ce que tu veux faire, ou choisis un point de départ.</p>
          {demandePrenom}
        </div>
      </div>
      {carteIdee && <div className={petitEcran ? "mt-3" : court ? "mt-4" : "mt-6"}>{carteIdee}</div>}
      <div className={petitEcran ? "mt-3" : court ? "mt-3" : "mt-6"}>{barre}</div>
      {!carteIdee && <div className={`mt-4 grid gap-2.5 ${petitEcran ? "" : "sm:grid-cols-3"}`}>
        {PREMIERS.map((x, i) => (
          <button key={x.t} onClick={x.f} className="group rounded-2xl border border-blue-100 bg-white p-4 text-left hover:border-blue-400 shadow-[0_18px_40px_-26px_rgba(0,30,80,.7)] transition duration-200 [animation:entree_.35s_ease-out_both] hover:-translate-y-0.5 hover:bg-white" style={{ animationDelay: `${i * 60}ms` }}>
            <span className="block text-[16.5px] font-semibold text-[#0B1B33] group-hover:text-[#1765E8]">{x.t}<span aria-hidden="true" className="ml-2 inline-block text-blue-600 transition-transform group-hover:translate-x-1">→</span></span>
            <span className="mt-1 block text-[14.5px] leading-snug text-[#3A4A60]">{x.d}</span>
          </button>))}
      </div>}
    </div>
  );

  const dockRendu = (
          <nav ref={refDock} aria-label="Applications" className={debutant ? "self-center" : "order-2 self-end lg:col-span-2 xl:order-none xl:col-span-3"}>
            <div className="mx-auto flex w-fit max-w-full items-end gap-1.5 rounded-[26px] bg-white/55 px-3.5 pb-2 pt-3.5 shadow-[0_16px_40px_-20px_rgba(0,30,80,.55)] ring-1 ring-white/60 backdrop-blur-xl">
              {dock.map((k) => { const a = APPS[k]; return (
                <button key={k} onClick={a[4]} title={a[0]} className="group relative flex w-[82px] shrink-0 flex-col items-center gap-1.5 rounded-xl px-0.5 py-0.5 outline-none">
                  <Tuile d={a[1]} de={a[2]} a={a[3]} />
                  <span className="text-center text-[12.5px] font-semibold text-[#0B1B33]">{a[0]}</span>
                  {!!a[5] && <span className="absolute right-3 top-[-6px] grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11.5px] font-bold text-white ring-2 ring-white" style={{ background: a[6] ?? "#E5484D" }}>{a[5]}</span>}
                </button>); })}
            </div>
          </nav>
  );

  if (conceptLens) return <div className="min-h-full overflow-y-auto px-4 py-8" style={{ background: fond }}><section className="mx-auto max-w-xl rounded-[22px] bg-white/95 p-6 text-[#0B1B33] shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)]">
    <h1 className="text-xl font-semibold">Mon projet Business Lens</h1>
    <label className="mt-3 block text-sm font-medium">Concept<textarea rows={5} maxLength={8000} className="mt-1 block w-full rounded-lg border p-2 font-normal" value={conceptLens} onChange={e => setConceptLens(e.target.value)} /></label>
    <DossierProjet workspace={ws.id} origine="lens" reference="Business Lens" concept={conceptLens} onSaved={id => { setConceptLens(""); nav("/explorer/connecteur?dossier=" + id); }} />
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#1765E8]"><button onClick={() => { setConceptLens(""); nav("/explorer/idee"); }}>Continuer dans le Studio</button><button onClick={() => setConceptLens("")}>Retour au Bureau</button></div>
  </section></div>;
  if (diagnostic) return <DiagnosticSite key={diagnostic} url={diagnostic} workspace={ws.id} fond={fond}
    fermer={() => setDiagnostic("")} clients={trouverClientsSite} publicite={preparerPubliciteSite} />;

  // 15 déc. 2026 (V7) : accueil sur le dossier actif ; « Parler à Mingoo · mes outils » ouvre le Bureau habituel
  if (!outilsOuverts && !raccourci && !texte.trim() && !arrival.state?.premier) return <BureauDossiers
    key={ws.id + ":" + session?.user?.id} workspace={ws.id} plan={ws.plan} fond={fond} debutant={debutant} projets={projets} projet={projet} changerProjet={changerProjet}
    outils={() => setOutilsOuverts(true)} ouvrirStudio={() => { choisirProjet(ws.id, projet.id); nav("/explorer/atelier"); }} />;
  // ----------------------------------------------------------------- Téléphone
  if (petit) return (
    <div className="relative z-0 flex w-full flex-col gap-3 pb-4 pt-2">{styles}<div aria-hidden className="pointer-events-none fixed inset-0 -z-10" style={{background:fond}}/>
      {debutant ? <section className="relative overflow-hidden rounded-[24px] p-4" style={styleBureau}><div className="absolute inset-0 bg-gradient-to-b from-transparent to-blue-500/5" aria-hidden /><div className="relative">{premierPas(true)}</div></section> : <>
      <section className="relative overflow-hidden rounded-[24px] p-4" style={styleBureau}>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-blue-500/5" aria-hidden />
        <div className="relative">
          <div className="flex items-start gap-3">{logo(48)}<div className="min-w-0">{salutation("text-[22px] font-semibold leading-tight text-[color:var(--salut)]", "text-[14px] font-medium leading-snug text-[color:var(--salut)]")}</div></div>
          <div className="mt-3">{barre}</div>
          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">{puces("bg-[#0B1B33]/85")}</div>
        </div>
      </section>
      {choixObjectif}
      <section ref={refPanneau} className="rounded-[22px] border border-[#E3E8F0] bg-white p-3">{controle}</section>
      <section className="flex items-center gap-3 rounded-[22px] border border-[#E3E8F0] bg-white p-4">
        <div className="min-w-0 flex-1"><p className="text-[14px] font-medium text-[#5B6B80]">Mon entreprise</p><p className="truncate text-[16px] font-semibold text-[#0B1B33]">{nomProjet ?? "Pas encore de projet"}</p>
          <p className="truncate text-[14.5px] text-[#3A4A60]">{enLigne ? `● En ligne · ${adresse}` : projet ? "Brouillon : pas encore en ligne" : "Décris ton idée à Mingoo pour commencer"}</p></div>
        {enLigne ? <a href={`/s/${projet.slug}`} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-xl border border-[#D9E1EC] px-3.5 py-2.5 text-[14px] font-semibold text-[#0B1B33]">Visiter</a>
          : <button onClick={() => nav(projet ? "/explorer/atelier" : "/explorer/idee")} className="shrink-0 rounded-xl bg-[#0B1B33] px-3.5 py-2.5 text-[14px] font-semibold text-white">{projet ? "Modifier" : "Créer"}</button>}
      </section>
      </>}
      {visite >= 0 && visite < 2 && <Bulle cible={[refBarre, refPanneau][visite]} texte={["Parle-moi ici, à l'écrit ou à la voix. Les raccourcis préparent une création ou me mettent au travail.", "Ton centre de contrôle : ce qui attend ton accord, ce qui est en cours, ce qui est terminé. En bas : Explorer, Mingoo, ton activité et le menu."][visite]} etape={visite} total={2} suivant={() => (visite + 1 < 2 ? setVisite(visite + 1) : finirVisite())} fermer={finirVisite} />}
    </div>
  );

  // ----------------------------------------------------------------- Ordinateur
  return (
    <div className="flex w-full flex-col py-3">{styles}
      <div className="relative z-0 flex min-h-[calc(100vh-24px)] flex-col overflow-hidden rounded-[28px] border border-white/40 shadow-[0_30px_80px_-50px_rgba(0,30,80,.6)]" style={styleBureau}>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-blue-500/5" aria-hidden />
        {debutant ? <div className={`relative flex flex-1 flex-col p-4 ${court ? "gap-3 sm:p-4" : "gap-5 sm:p-5"}`}>
          <div className={`flex flex-1 items-center ${court ? "py-1" : "py-6"}`}>{premierPas(false)}</div>
          {dockRendu}
        </div> :
        <div className="relative grid flex-1 gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_350px] xl:grid-cols-[260px_1fr_360px]">
          {/* Mon entreprise */}
          <div className="order-3 grid content-start items-start gap-3 lg:col-span-2 lg:grid-cols-3 xl:order-none xl:col-span-1 xl:grid-cols-1">
            <section className="overflow-hidden rounded-[22px] bg-white/95 shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] backdrop-blur-md">
              <div className="flex items-center justify-between gap-2 px-4 pt-3.5">
                <h2 className="text-[16px] font-semibold text-[#0B1B33]">Mon entreprise</h2>
                {projets?.length > 1 && <select value={projet?.id ?? ""} onChange={(e) => changerProjet(e.target.value)} aria-label="Choisir l'entreprise" className="max-w-[130px] truncate rounded-lg border border-[#D9E1EC] bg-white px-2 py-1 text-[14px] font-medium text-[#0B1B33]">
                  {projets.map((p) => <option key={p.id} value={p.id}>{p.nom || p.metier || p.slug}</option>)}</select>}
              </div>
              {projet ? <>
                <p className="px-4 text-[15px] font-semibold text-[#0B1B33]">{nomProjet}</p>
                <p className="flex min-w-0 items-center gap-1.5 px-4 text-[14px] text-[#3A4A60]"><span className={`h-2 w-2 shrink-0 rounded-full ${enLigne ? "bg-[#22C55E]" : "bg-[#F59E0B]"}`} aria-hidden /><span className="shrink-0 whitespace-nowrap">{enLigne ? "En ligne" : "Brouillon"} ·</span><span className="min-w-0 truncate">{adresse}</span></p>
                <a href={enLigne ? `/s/${projet.slug}` : undefined} target="_blank" rel="noopener noreferrer" aria-label={`Visiter ${nomProjet}`} className="relative mx-4 mt-2.5 block aspect-[4/3] overflow-hidden rounded-xl border border-[#E3E8F0] bg-[#F2F6FC]">
                  {projet.slug && <iframe title={`Aperçu de ${nomProjet}`} src={`${window.location.origin}/#/app/${projet.slug}`} loading="lazy" tabIndex={-1} aria-hidden className="pointer-events-none absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-[.25] border-0" />}
                </a>
                <div className="flex gap-2 p-4 pt-3">
                  <button onClick={() => { choisirProjet(ws.id, projet.id); nav("/explorer/atelier"); }} className="flex-1 rounded-lg bg-[#0B1B33] py-2 text-[14.5px] font-semibold text-white active:scale-95">Modifier</button>
                  {enLigne && <a href={`/s/${projet.slug}`} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-lg border border-[#D9E1EC] py-2 text-center text-[14.5px] font-semibold text-[#0B1B33]">Visiter ↗</a>}
                </div>
              </> : <p className="px-4 pb-4 pt-1.5 text-[14px] text-[#5B6B80]">{projets === null ? "…" : "Pas encore de projet. Décris ton idée à Mingoo : il crée ton site, ton SaaS ou ta vidéo."}</p>}
            </section>
          </div>

          {/* Mingoo */}
          <div className="flex min-w-0 flex-col">
            <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center py-6">
              <div className="mx-auto">{logo(84)}</div>
              <div className="mt-5 text-center">{salutation("text-[36px] font-semibold leading-tight tracking-[-.02em] text-[color:var(--salut)]", "mx-auto mt-1.5 max-w-[620px] text-[17px] font-medium leading-snug text-[color:var(--salut)]", false)}</div>
              <div className="mt-6">{barre}</div>
              <div className="mt-4 flex flex-wrap justify-center gap-2">{puces("bg-[#0B1B33]/85 hover:bg-[#0B1B33]")}</div>
              {choixObjectif && <div className="mx-auto mt-5 w-full max-w-[520px]">{choixObjectif}</div>}
            </div>
          </div>

          {/* Centre de contrôle */}
          <aside ref={refPanneau} className="flex max-h-[calc(100vh-200px)] min-h-[420px] flex-col rounded-[22px] bg-white/95 p-3.5 shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] backdrop-blur-md">
            <h2 className="mb-2.5 px-1 text-[17px] font-semibold text-[#0B1B33]">Centre de contrôle</h2>
            {controle}
          </aside>

          {dockRendu}
        </div>}
      </div>

      {toutes && <div className="fixed inset-0 z-[70] grid place-items-center bg-[#0B1B33]/40 p-4 backdrop-blur-sm" onClick={() => setToutes(false)}>
        <div role="dialog" aria-label="Toutes les applications" className="w-full max-w-[720px] rounded-[26px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between"><h2 className="text-[20px] font-semibold text-[#0B1B33]">Toutes les applications</h2><button onClick={() => setToutes(false)} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-full hover:bg-[#F2F6FC]">✕</button></div>
          <p className="mt-1 text-[14px] text-[#5B6B80]">Épingle jusqu'à 8 applications dans ton dock.</p>
          <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-5">{Object.entries(APPS).filter(([k]) => k !== "toutes").map(([k, a]) => { const dans = dock.includes(k); return (
            <div key={k} className="flex flex-col items-center gap-1.5">
              <button onClick={() => { setToutes(false); a[4](); }} className="group flex flex-col items-center gap-1.5"><Tuile d={a[1]} de={a[2]} a={a[3]} grand /><span className="text-[14px] font-semibold text-[#0B1B33]">{a[0]}</span></button>
              <button onClick={() => epingler(k)} className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${dans ? "bg-[#0B1B33] text-white" : "border border-[#D9E1EC] text-[#3A4A60]"}`}>{dans ? "Épinglée" : "Épingler"}</button>
            </div>); })}</div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#EEF2F7] pt-4 text-[14.5px] font-semibold text-[#1765E8]">
            <button onClick={() => { setToutes(false); setVisite(0); }}>Revoir comment ça marche</button>
            {obj && <button onClick={() => { setToutes(false); setObjectif(null); }}>Changer mon objectif ({obj.titre})</button>}
          </div>
          {epingles && <button onClick={() => { setEpingles(null); try { localStorage.removeItem(EPINGLES); } catch { /* rien */ } }} className="mt-5 text-[14.5px] font-semibold text-[#1765E8]">Revenir au dock conseillé pour mon objectif</button>}
        </div>
      </div>}
      {visite >= 0 && visite < ETAPES.length && <Bulle cible={ETAPES[visite][0]} texte={ETAPES[visite][1]} etape={visite} total={ETAPES.length} suivant={() => (visite + 1 < ETAPES.length ? setVisite(visite + 1) : finirVisite())} fermer={finirVisite} />}
    </div>
  );
}
