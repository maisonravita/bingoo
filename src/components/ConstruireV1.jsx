import { refProjet } from "../../supabase/functions/_shared/faisabilite-regles.mjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, ExternalLink, Loader2, Plug, Rocket } from "lucide-react";
import { dossierLancement, demandeConnecteur, miseEnLigneOuverte, instructionsConstruction, IA_CONSTRUCTION, IAS } from "../lib/construireV1.js";
import { normaliserBrouillon } from "../lib/onboardingV1.js";
import { fn, supabase } from "../lib/supabase";
import { AssistantIA, Avis, Encaisser, Exporter, Legal, Prix, retourStripe, useReglage, utiliseIA } from "./MonSaasV1.jsx";
import LogoSaas from "./LogoSaas.jsx";
import { DEMANDE_TEST_CONNEXION } from "../lib/presse.js";
import ApercuSaasV1 from "./ApercuSaasV1.jsx";
import VerifRobot from "./VerifRobot.jsx";
import { auditStructure } from "../../supabase/functions/_shared/qualite-v1.mjs";
import { refusDeLivraison } from "../../supabase/functions/_shared/parcours.mjs";
import { etatLivraison, LIVRAISON } from "../../supabase/functions/_shared/livraison.mjs";
import { etatVerif } from "../lib/verifRobot.js";
import ScoreOpportunite from "./ScoreOpportunite.jsx";
import ApresMiseEnLigne from "./ApresMiseEnLigne.jsx";
import ImportZip from "./ImportZip.jsx";
import Lancement from "./Lancement.jsx";
import { messageMembre } from "../lib/messageMembre.js";
import { revelable } from "../lib/constructionDirecte.js";

const fr = (n) => new Intl.NumberFormat("fr-FR").format(n);
// www : bingoo.fr redirige, et une redirection casse les requêtes POST des IA
const BASE_MCP = "https://www.bingoo.fr/mcp";
const ONGLETS = [["apercu", "Aperçu"], ["fonctionnalites", "Fonctionnalités"], ["personnalisation", "Personnalisation"], ["paiements", "Paiements"], ["parametres", "Paramètres"]];
// Les étapes 1 à 4 de l'ancienne page (liens du bureau et des e-mails) mènent à l'onglet qui les remplace
const ETAPE_ONGLET = { 1: "fonctionnalites", 2: "parametres", 3: "apercu", 4: "apercu" }, REGLAGE_ONGLET = { encaisser: "paiements", prix: "paiements", legal: "parametres", ia: "parametres" };

// Copie synchrone d'abord (garde le clic de l'utilisateur, marche avant l'ouverture d'un onglet),
// puis l'API presse-papiers avec un délai maximal : elle peut rester bloquée selon le navigateur.
function copierSync(texte) {
  try {
    const t = document.createElement("textarea"); t.value = texte; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok;
  } catch { return false; }
}
async function copier(texte) {
  if (copierSync(texte)) return true;
  try {
    return await Promise.race([navigator.clipboard.writeText(texte).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 1500))]);
  } catch { return false; }
}

// Ce que le robot de Bingoo! a trouvé en ouvrant chaque écran de la version en ligne (saas_apps.verif), et la demande
// de correction à envoyer à l'IA du membre (elle lit le détail avec voir_saas, puis corrige avec ecrire_ecran)
// Offre gratuite : le SaaS est construit et visible par son créateur ; la mise en ligne passe par Bingoo Pro
function MettreEnLigne({ nom, onOffres }) {
  return <div className="mt-4 rounded-xl bg-[#0E2546] p-5 text-white">
    <p className="text-[13px] font-semibold uppercase tracking-wide text-[#9CC3FF]">Ton SaaS est prêt</p>
    <p className="mt-1 text-[20px] font-bold">Mets {nom} en ligne</p>
    <ul className="mt-3 space-y-1.5 text-[15px] text-[#D6E6FF]">
      {["Ton adresse publique à partager", "Ton Stripe connecté : tu encaisses tes abonnés", "Tes prix, tes chiffres et tes infos légales", "Ton plan pour tes 10 premiers clients"].map((t) => <li key={t} className="flex items-start gap-2"><Check size={17} className="mt-0.5 shrink-0 text-[#7FE0A8]"/>{t}</li>)}
    </ul>
    <button onClick={onOffres} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-[#0E2546]"><Rocket size={17}/> Mettre en ligne avec Bingoo Premium · 29,99 € / mois</button>
    <p className="mt-2 text-[13px] text-[#9CC3FF]">Ton SaaS et ses données restent tels quels : rien n'est à refaire.</p>
  </div>;
}

// Pro / Build : le SaaS est construit et testé ; son créateur le regarde en aperçu puis le publie (rien n'est public avant)
function RapportQualite({ app }) {
  const plan = app.qualite_dossier?.conception;
  const audit = !app.qualite_dossier?.offre && plan?.source === "ia" ? auditStructure(plan, app.spec) : null;
  const desktop = etatVerif(app), mobile = etatVerif(app, true);
  const libelle = (r) => r.etat === "ok" ? "Tous les écrans testés" : r.etat === "a_corriger" ? "Corrections nécessaires" : "En attente de résultats complets";
  return <div className="mt-3 rounded-xl border border-[#D7E4F2] bg-white p-4">
    <p className="font-bold text-[#10243E]">Contrôle qualité</p>
    <div className="mt-3 space-y-2 text-[14px] text-[#26476F]">
      {audit?.disponible && <p>Conception : <strong>{audit.ecrans.presents}/{audit.ecrans.total} écrans prévus présents</strong> · {audit.ok ? "structure conforme" : "éléments manquants"}</p>}
      <p>Robot (contrôle général) : <strong>{libelle(desktop)}</strong></p><p>Téléphone : <strong>{libelle(mobile)}</strong></p>
      {audit?.manquants?.length > 0 && <ul className="list-disc pl-5 text-[#A3321F]">{audit.manquants.map((m,i) => <li key={i}>{m}</li>)}</ul>}
      {plan?.ameliorations?.length > 0 && <details><summary>Améliorations prévues · à valider en aperçu</summary><ul className="list-disc pl-5">{plan.ameliorations.map((m,i) => <li key={i}>{m}</li>)}</ul></details>}
      <p className="text-[13px] text-[#52647B]">Les tests techniques ne garantissent pas la couverture de chaque parcours métier ni le fonctionnement des services externes.</p>
    </div>
  </div>;
}
// Ce que le robot a fait à la place des futurs clients (saas_apps.verif.parcours) : la mise en ligne s'ouvre quand tout passe
function ParcoursJoues({ app }) {
  const v = app.verif?.parcours, frais = v && Number(v.version) === Number(app.version), n = app.spec?.parcours?.length;
  if (!n) return null;
  const l = frais ? (v.liste ?? []).filter((x) => !/^envoi:/.test(x.id)) : [];
  return <div className="mt-3 rounded-xl border border-[#D7E4F2] bg-white p-4">
    <p className="font-bold text-[#10243E]">{!frais ? "Bingoo joue les parcours de tes futurs clients" : v.ok ? `${v.reussis} parcours sur ${v.total} réussis${v.limites?.length ? `, ${v.limites.length} à essayer toi-même` : ""}` : `${v.reussis} parcours sur ${v.total} réussis, le reste est en correction`}</p>
    <p className="mt-1 text-[14px] text-[#52647B]">{!frais ? "Inscription, création, partage, modification : chaque geste est essayé, puis relu après rechargement." : "Chaque geste a été fait par un robot sur des données fictives, puis relu après rechargement."}</p>
    {l.length > 0 && <details className="mt-2 text-[14px] text-[#26476F]" open={!v.ok}><summary className="cursor-pointer font-semibold">Voir le détail</summary><ul className="mt-2 space-y-1.5">{[...l].sort((a, b) => (a.ok === true) - (b.ok === true)).map((x) => <li key={x.id} className="flex items-start gap-2"><span aria-hidden="true" className={x.ok ? "text-[#167A3E]" : x.nature === "limite" ? "text-[#8A5A00]" : x.ok === false ? "text-[#B42318]" : "text-[#7A8AA0]"}>{x.ok ? "✓" : x.nature === "limite" ? "?" : x.ok === false ? "✗" : "–"}</span><span><strong>{x.titre}</strong>{x.nature === "limite" ? <span className="block text-[13px] text-[#8A5A00]">Le robot n'a pas su faire ce geste. L'écran le propose et le serveur l'accepte : essaie-le avant de publier.</span> : x.note ? <span className="block text-[13px] text-[#52647B]">{x.note}</span> : null}</span></li>)}</ul></details>}
    {frais && app.verif?.esthetiques?.length > 0 && <p className="mt-2 text-[13px] text-[#52647B]">{app.verif.esthetiques.length} détail{app.verif.esthetiques.length > 1 ? "s" : ""} d'affichage à peaufiner, sans effet sur le fonctionnement.</p>}
  </div>;
}
function ValiderPublication({ app, nom, workspaceId, onPublie }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const refus = refusDeLivraison(app);
  const publier = async () => {
    setBusy(true); setErr("");
    try { await fn("v/publier-v1", { workspace_id: workspaceId, app_id: app.id }); await onPublie?.(); }
    catch (e) { setErr(e?.message || "La mise en ligne n'a pas abouti. Réessaie."); }
    finally { setBusy(false); }
  };
  if (refus) return null; // le point restant est dit en haut de l'écran, jamais un bouton qui ne marche pas
  return <section id="publier" className="e-bloc" style={{ borderColor: "#6ea6ff" }}>
    <h2>Publier {nom}</h2>
    <p className="mt-1">Personne ne peut s'inscrire ni payer avant. Vérifie d'abord :</p>
    <ul className="mt-3 space-y-1.5 text-[15px] text-[#26476F]">{["Les écrans font ce que tu attends", "Les textes parlent à ta clientèle", "Les prix sont les bons"].map((t) => <li key={t} className="flex items-start gap-2"><Check size={17} className="mt-0.5 shrink-0 text-[#1765E8]"/>{t}</li>)}</ul>
    <button onClick={publier} disabled={busy} className="e-btn mt-4 w-full">{busy ? <Loader2 size={17} className="animate-spin"/> : <Rocket size={17}/>} Publier {nom}</button>
    {err && <p role="alert" className="mt-2 text-[14px] text-[#B42318]">{err}</p>}
  </section>;
}

// Le membre dit ce qu'il veut changer, avec ses mots ; Bingoo modifie, le robot rejoue les parcours, et la version d'avant reste à un clic
const EXEMPLES = ["Ajoute un champ « téléphone » aux clients", "Mets les rendez-vous du jour en premier", "Change la phrase d'accueil de ma page de vente"];
function DemanderModification({ app, nom, job, occupe, onDemander, onAnnuler }) {
  const [texte, setTexte] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const ici = job?.app_id === app.id && job?.modification, enCours = ici && job.statut === "en_cours", fin = ici ? (job.journal ?? []).findLast((x) => x.fin)?.fin : null;
  const enTest = ici && !enCours && !!app.verif?.atelier, retour = ici && !enTest && app.verif?.dernier_atelier?.annule && app.verif.dernier_atelier.titre === job.modification ? app.verif.dernier_atelier : null;
  const faire = async (f) => { setBusy(true); setErr(""); try { await f(); setTexte(""); } catch (e) { setErr(e?.message || "La demande n'est pas partie. Réessaie."); } finally { setBusy(false); } };
  return <section className="e-bloc" aria-label={`Modifier ${nom}`}>
    <h2>Demander une modification</h2>
    {enCours ? <p role="status" className="mt-2 flex items-start gap-2 text-[15px] text-[#26476F]"><Loader2 size={17} className="mt-0.5 shrink-0 animate-spin"/><span>« {job.modification} »<span className="block text-[14px] text-[#52647B]">{job.erreur ? "En pause quelques instants, rien n'est perdu" : job.etape}. Tu peux fermer la page.</span></span></p>
      : <form onSubmit={(e) => { e.preventDefault(); if (texte.trim()) faire(() => onDemander(texte.trim())); }}>
        <label htmlFor={`modif-${app.id}`} className="mt-1 block text-[14px] text-[#52647B]">Dis ce que tu veux changer, avec tes mots. Une demande à la fois donne le meilleur résultat.</label>
        <textarea id={`modif-${app.id}`} value={texte} onChange={(e) => setTexte(e.target.value.slice(0, 1000))} rows={3} placeholder={`Ex. : ${EXEMPLES[0]}`} className="mt-2 w-full resize-y rounded-xl border border-[#D5E3F2] bg-white p-3 text-[15px] leading-relaxed text-[#10243E] outline-none focus:border-[#1765E8]"/>
        <div className="mt-2 flex flex-wrap gap-2">{EXEMPLES.slice(1).map((x) => <button key={x} type="button" onClick={() => setTexte(x)} className="min-h-[40px] rounded-lg border border-[#D5E3F2] bg-white px-3 text-[14px] text-[#26476F]">{x}</button>)}</div>
        <button disabled={busy || occupe || enTest || !texte.trim()} className="mt-3 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1765E8] px-5 text-[15px] font-semibold text-white disabled:opacity-60">{busy && <Loader2 size={17} className="animate-spin"/>} Demander à Bingoo</button>
        {occupe && <p className="mt-2 text-[14px] text-[#52647B]">Bingoo travaille déjà sur un de tes projets : ta demande pourra partir juste après.</p>}
      </form>}
    {retour ? <p role="status" className="mt-3 rounded-xl bg-[#FFF4E5] p-3 text-[14px] text-[#7A4A00]">Cette modification cassait {(retour.casse ?? []).join(", ") || "une partie de ton SaaS"}. Bingoo a remis la version d'avant : tout marche comme avant. Reformule ta demande, ou découpe-la en deux.</p>
      : ici && !enCours && (job.statut === "fini" ? <div role="status" className="mt-3 rounded-xl bg-white p-3 text-[14px] text-[#26476F]"><p className="whitespace-pre-line"><strong>{job.annulee ? "Version précédente remise." : enTest ? "C'est écrit, Bingoo l'essaie." : "C'est fait."}</strong> {!job.annulee && fin}{enTest && !job.annulee && <span className="mt-1 block text-[#52647B]">Le robot rejoue chaque parcours. {app.attente_validation ? "" : "Tes clients gardent la version d'avant jusqu'à la fin du contrôle."}</span>}</p>{!job.annulee && <button type="button" disabled={busy} onClick={() => faire(() => onAnnuler(job.id))} className="mt-1 min-h-[40px] font-semibold text-[#1765E8] underline underline-offset-4">Revenir à la version d'avant</button>}</div>
      : job.erreur && <p role="status" className="mt-3 rounded-xl bg-[#FFF4E5] p-3 text-[14px] text-[#7A4A00]">{messageMembre(job.erreur, "La modification n'a pas abouti : ton SaaS n'a pas changé. Reformule ta demande, ou réessaie dans un instant.")}</p>)}
    {err && <p role="alert" className="mt-2 text-[14px] text-[#B42318]">{err}</p>}
  </section>;
}

/** Un volet : une ligne tant qu'on n'en a pas besoin, son contenu ensuite. */
function Volet({ id, titre, resume, ouvert = false, children }) {
  return <details id={id} className="e-volet scroll-mt-6" open={ouvert || undefined}><summary><span>{titre}{resume && <small>{resume}</small>}</span><ChevronDown size={20}/></summary><div className="e-sans-marge">{children}</div></details>;
}

function Bloc({ titre, items, texte, max = 4 }) {
  const [tout, setTout] = useState(false);
  const liste = items && !tout ? items.slice(0, max) : items;
  return <div className="rounded-xl border border-[#EEF2F7] bg-[#F8FAFD] p-4">
    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#7A8AA0]">{titre}</p>
    {texte && <p className="mt-1.5 text-[14px] leading-relaxed text-[#10243E]">{texte}</p>}
    {liste && <ul className="mt-2 space-y-1.5">{liste.map((x) => <li key={x} className="flex gap-2 text-[14px] leading-snug text-[#10243E]"><Check size={15} className="mt-0.5 shrink-0 text-[#1765E8]"/>{x}</li>)}</ul>}
    {items && items.length > max && <button onClick={() => setTout((v) => !v)} className="mt-2 text-[13px] font-semibold text-[#1765E8]">{tout ? "Voir moins" : `+ ${items.length - max} de plus`}</button>}
  </div>;
}

function Message({ ok, children }) {
  return <p role="status" className={`mt-3 rounded-xl px-4 py-3 text-[15px] leading-relaxed ${ok ? "bg-[#E6F6EC] text-[#14532D]" : "bg-[#FFF4E5] text-[#7A4A00]"}`}>{children}</p>;
}

// Texte d'analyse lisible : sans liens bruts, et jamais coupé au milieu d'un mot
const propre = (t) => {
  let x = String(t ?? "").replace(/\s*\(?https?:\/\/[^\s)]+\)?/g, "").replace(/\s+([,.;:])/g, "$1").replace(/\s{2,}/g, " ").trim();
  if (x.length > 200) x = x.slice(0, 200).replace(/[\s,;:«(]+\S*$/, "") + "…";
  else if (/«[^»]*$/.test(x)) x = x.replace(/[\s,;(]*(section\s*)?«[^»]*$/i, "") + "…";
  return x;
};

export default function ConstruireV1({ draft: raw, workspaceId, onAcquisition, onStudio, regime = "pro", onOffres, cible }) {
  const draft = normaliserBrouillon(raw);
  // Offre gratuite : construire et voir son SaaS est gratuit ; le mettre en ligne demande Bingoo Pro
  const gratuit = !miseEnLigneOuverte(regime);
  const dossier = dossierLancement(draft);
  // Bingoo Build : Bingoo construit lui-même (son IA, les mêmes outils que celle du membre)
  const build = regime === "build";
  // Ton offre, avec tes mots : ce que tu vends, à qui, à quel prix, ce que ton SaaS doit absolument faire
  const [offre, setOffre] = useState(draft.offre ?? ""), [offreEnregistree, setOffreEnregistree] = useState(draft.offre ?? ""), [busyOffre, setBusyOffre] = useState(false), [erreurOffre, setErreurOffre] = useState("");
  const enregistrerOffre = async () => {
    setBusyOffre(true); setErreurOffre("");
    try { const r = await fn("v/conception-v1", { workspace_id: workspaceId, offre }); setOffre(r?.offre ?? offre); setOffreEnregistree(r?.offre ?? offre); }
    catch (e) { setErreurOffre(e?.message || "Ton offre n'a pas pu être enregistrée. Réessaie."); }
    finally { setBusyOffre(false); }
  };

  // Étape 2 : l'adresse du connecteur (la clé n'est visible qu'au moment de sa création)
  const [cles, setCles] = useState(null), [adresse, setAdresse] = useState(null), [busyCle, setBusyCle] = useState(false), [erreurCle, setErreurCle] = useState("");
  const [ia, setIa] = useState("claude"), [adresseCopiee, setAdresseCopiee] = useState(false);
  // Test du connecteur : on attend un appel de l'IA du membre (dernier_usage de sa clé) après le clic
  const [test, setTest] = useState(null);
  // Étape 3 : le dossier partagé avec l'IA, puis la demande à lui envoyer
  const [dossierId, setDossierId] = useState(null), [erreurDossier, setErreurDossier] = useState(""), [envoye, setEnvoye] = useState(null);
  const [aLancer, setALancer] = useState(false); // rien n'est payé à l'ouverture : c'est le membre qui lance
  const [analyse, setAnalyse] = useState(null);
  const [conception, setConception] = useState(draft.conception ?? null), [busyConception, setBusyConception] = useState(false);
  const [secours, setSecours] = useState(false), [copieSecours, setCopieSecours] = useState(false);
  // Étape 4 : les SaaS construits par l'IA du membre, hébergés par Bingoo
  const [saas, setSaas] = useState(null), saasRef = useRef(null);
  const [onglet, setOnglet] = useState(() => retourStripe() ? "paiements" : ETAPE_ONGLET[cible?.etape] ?? "apercu"), [choixApp, setChoixApp] = useState(null);
  const aller = (o, ancre) => { setOnglet(o); setTimeout(() => ancre ? document.getElementById(ancre)?.scrollIntoView({ behavior: "smooth", block: "start" }) : document.querySelector(".v7-onboarding")?.scrollTo({ top: 0, behavior: "smooth" }), 60); };
  // Un réglage nommé ailleurs (liste de mise en ligne, bureau) ouvre l'onglet qui le contient
  const ouvrirReglage = (r) => aller(REGLAGE_ONGLET[r] ?? "apercu", r === "prix" ? "prix" : r === "legal" ? "legal" : null);

  const chargerCles = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await supabase.from("saas_api_cles").select("id, debut, appels, revoquee, created_at, dernier_usage").eq("workspace_id", workspaceId).order("created_at", { ascending: false });
    setCles((data ?? []).filter((k) => !k.revoquee));
  }, [workspaceId]);
  // Un membre peut avoir plusieurs projets : cette page ne montre que celui qui est ouvert (jamais le SaaS d'un autre)
  const reference = refProjet(draft);
  const autresProjets = useCallback(async () => { const { data } = await supabase.from("dossiers_projet").select("id, app_id, reference").eq("workspace_id", workspaceId).eq("origine", "explorer").neq("reference", reference); return data ?? []; }, [workspaceId, reference]);
  const chargerSaas = useCallback(async () => {
    if (!workspaceId) return;
    const ailleurs = (await autresProjets()).map((x) => x.app_id).filter(Boolean);
    // Suivi léger (quelques octets) toutes les 20 s ; la conception complète (spec, plusieurs dizaines de Ko) n'est
    // relue que si le SaaS a changé. Avant (ancien bureau), relire la spec en boucle coûtait ~350 Mo de trafic par jour.
    const { data: tous } = await supabase.from("saas_apps").select("id, statut, etape, maj, version, paiement, verif, attente_validation").eq("workspace_id", workspaceId).not("statut", "in", "(remplace,retire)").order("maj", { ascending: false }).limit(12);
    const legers = (tous ?? []).filter((x) => !ailleurs.includes(x.id)).slice(0, 5);
    const avant = saasRef.current ?? [];
    const changes = (legers ?? []).filter((l) => { const a = avant.find((x) => x.id === l.id); return !a || a.maj !== l.maj || a.version !== l.version || a.statut !== l.statut || a.attente_validation !== l.attente_validation; }).map((l) => l.id);
    let complets = [], dossiers = [];
    if (changes.length) {
      const [a, d] = await Promise.all([supabase.from("saas_apps").select("id, slug, spec, brouillon").in("id", changes), supabase.from("dossiers_projet").select("app_id, brouillon").eq("workspace_id", workspaceId).in("app_id", changes)]);
      complets = a.data ?? []; dossiers = d.data ?? [];
    }
    const suivant = (legers ?? []).map((l) => ({ ...(avant.find((x) => x.id === l.id) ?? {}), ...((complets ?? []).find((x) => x.id === l.id) ?? {}), ...(changes.includes(l.id) ? { qualite_dossier: dossiers.find(d => d.app_id === l.id)?.brouillon ?? null } : {}), ...l }));
    saasRef.current = suivant;
    setSaas(suivant);
  }, [workspaceId, autresProjets]);
  // Conception tranchée par Bingoo (qui paie, formules, écrans, données) et dossier partagé avec l'IA, préparés côté serveur
  const preparerDossier = useCallback(async (refaire = false, lancer = false) => {
    if (!workspaceId) return;
    setBusyConception(true); setErreurDossier("");
    try {
      const r = await fn("v/conception-v1", { workspace_id: workspaceId, refaire, lancer });
      setAnalyse(r?.analyse ?? null); setALancer(!!r?.a_lancer);
      setConception(r?.conception ?? null); setDossierId(r?.dossier_id ?? null);
    } catch (e) { setErreurDossier(e?.message || "Ta conception n'a pas pu être préparée. Recharge la page pour réessayer."); }
    finally { setBusyConception(false); }
  }, [workspaceId]);

  useEffect(() => { chargerCles(); chargerSaas(); preparerDossier(); }, [chargerCles, chargerSaas, preparerDossier]);
  // Bingoo Build : tant que l'original est analysé page par page, on revient voir toutes les 20 s
  useEffect(() => { if (!analyse) return; const t = setInterval(() => { if (!document.hidden) preparerDossier(); }, 20000); return () => clearInterval(t); }, [analyse, preparerDossier]);
  // Le SaaS se construit dans l'IA du membre : on rafraîchit son état toutes les 20 s
  // Onglet caché : pas de relecture (aucun trafic tant que le membre n'est pas sur la page)
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) chargerSaas(); }, 20000); return () => clearInterval(t); }, [chargerSaas]);

  const creerAdresse = async () => {
    setBusyCle(true); setErreurCle("");
    const { data, error } = await supabase.rpc("saas_api_cle_creer", { ws: workspaceId, p_nom: ia === "chatgpt" ? "ChatGPT" : ia === "lechat" ? "Le Chat" : "Claude" });
    setBusyCle(false);
    if (error || !data) { setErreurCle("L'adresse n'a pas pu être créée. Réessaie dans un instant."); return; }
    setAdresse(`${BASE_MCP}/${data}`); chargerCles();
  };
  const tester = async (cible) => {
    const t0 = Date.now();
    const sync = copierSync(DEMANDE_TEST_CONNEXION);
    window.open(cible.url, "_blank", "noopener,noreferrer");
    setTest({ t0, nom: cible.nom, copie: sync || await copier(DEMANDE_TEST_CONNEXION), etat: "attente" });
  };
  useEffect(() => {
    if (test?.etat !== "attente") return;
    const id = setInterval(async () => {
      const { data } = await supabase.from("saas_api_cles").select("dernier_usage").eq("workspace_id", workspaceId).eq("revoquee", false);
      if ((data ?? []).some((k) => k.dernier_usage && Date.parse(k.dernier_usage) >= test.t0 - 5000)) { setTest((t) => ({ ...t, etat: "ok" })); chargerCles(); }
      else if (Date.now() - test.t0 > 180000) setTest((t) => ({ ...t, etat: "rien" }));
    }, 4000);
    return () => clearInterval(id);
  }, [test, workspaceId, chargerCles]);
  const copierAdresse = async () => { if (adresse && await copier(adresse)) { setAdresseCopiee(true); setTimeout(() => setAdresseCopiee(false), 2500); } };

  const demande = dossierId ? demandeConnecteur(dossierId, { ...draft, offre: offreEnregistree }) : "";
  const lancer = async (cible) => {
    if (!demande) return;
    const sync = copierSync(demande);
    window.open(cible.url, "_blank", "noopener,noreferrer");
    setEnvoye({ nom: cible.nom, ok: sync || await copier(demande) });
  };
  const instructions = instructionsConstruction(draft);
  const copierSecours = async () => { const ok = await copier(instructions); setCopieSecours(ok); if (ok) setTimeout(() => setCopieSecours(false), 2500); };

  // Construction par Bingoo (Build) : état suivi toutes les 5 s pendant qu'elle tourne
  const [job, setJob] = useState(null), [etude, setEtude] = useState(false), [busyBuild, setBusyBuild] = useState(false), [erreurBuild, setErreurBuild] = useState("");
  const chargerJob = useCallback(async () => {
    if (!workspaceId || !build) return;
    const ailleurs = (await autresProjets()).map((x) => x.id);
    const { data: passes } = await supabase.from("build_v1_jobs").select("id, dossier_id, statut, tours, etape, app_id, erreur, cree, maj, journal, modification:plan->>modification, annulee:plan->annulee").eq("workspace_id", workspaceId).order("cree", { ascending: false }).limit(12);
    const data = (passes ?? []).find((x) => !ailleurs.includes(x.dossier_id));
    setJob(data ?? null);
    // Juste après le paiement, aucune construction n'existe encore : l'état réel du lancement dit si Bingoo étudie le projet
    if (data) return setEtude(false);
    const { data: w } = await supabase.from("workspaces").select("auto:profile->onboarding_v1->auto").eq("id", workspaceId).maybeSingle();
    setEtude(!!w?.auto?.demande && ["attente", "analyse"].includes(w.auto.etat));
  }, [workspaceId, build, autresProjets]);
  useEffect(() => { chargerJob(); }, [chargerJob, conception]);
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) { chargerJob(); if (job?.statut === "en_cours") chargerSaas(); } }, job?.statut === "en_cours" || etude ? 5000 : 20000);
    return () => clearInterval(t);
  }, [job?.statut, etude, chargerJob, chargerSaas]);
  const lancerBingoo = async (correction = null, appId = null) => {
    setBusyBuild(true); setErreurBuild("");
    try { await fn("v/build-v1", { workspace_id: workspaceId, dossier_id: dossierId, ...(correction ? { correction, app_id: appId } : {}) }); await chargerJob(); aller("apercu"); }
    catch (e) { setErreurBuild(e?.message || "La construction n'a pas pu démarrer. Réessaie dans un instant."); }
    finally { setBusyBuild(false); }
  };
  const arreterBingoo = async () => { try { await fn("v/build-v1", { workspace_id: workspaceId, action: "arreter" }); } finally { chargerJob(); } };
  const enCoursBingoo = job?.statut === "en_cours";
  const ecransEcrits = new Set((job?.journal ?? []).filter((x) => x.outil === "ecrire_ecran" && x.ok).map((x) => x.ecran)).size;

  // Plein écran : la construction en direct, puis la révélation, une seule fois par SaaS (rejouable ensuite)
  const appJob = (saas ?? []).find((x) => x.id === job?.app_id) ?? null, pretAVoir = build && !!appJob && !enCoursBingoo && revelable(appJob);
  const [scene, setScene] = useState(null);
  useEffect(() => { if (((enCoursBingoo || (build && job?.statut === "fini" && !!appJob && !pretAVoir && Date.now() - Date.parse(job.maj) < 2 * 36e5)) && !job?.modification) || etude) setScene((s) => s ?? "construction"); }, [enCoursBingoo, etude, job?.statut, !!appJob, pretAVoir]); // eslint-disable-line react-hooks/exhaustive-deps
  // La conception vient d'être écrite par le lancement automatique : on la relit (lecture seule)
  useEffect(() => { if (enCoursBingoo && !conception) preparerDossier(); }, [enCoursBingoo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!pretAVoir) return;
    // Un SaaS livré depuis longtemps n'est pas « révélé » par surprise à un membre qui le connaît déjà
    const cle = `bingoo-revele:${appJob.id}`; let vu = !!job.modification || Date.now() - Date.parse(job.cree) > 3 * 864e5;
    // Marqué « vu » seulement quand la révélation s'ouvre vraiment
    try { vu ||= !!localStorage.getItem(cle); if (!vu) localStorage.setItem(cle, "1"); } catch { /* stockage indisponible */ }
    setScene((s) => vu ? (s === "construction" ? "ferme" : s) : "revelation");
  }, [pretAVoir, appJob?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Entre la fin de l'écriture et la livraison, le robot essaie le logiciel : on suit de près
  const essaiEnCours = build && job?.statut === "fini" && !!appJob && !pretAVoir;
  useEffect(() => { if (!essaiEnCours) return; const t = setInterval(() => { if (!document.hidden) chargerSaas(); }, scene ? 5000 : 15000); return () => clearInterval(t); }, [essaiEnCours, scene, chargerSaas]);
  const agir = (id) => { setScene("ferme"); if (id === "videos") return onStudio?.(); if (id === "lien" && !appJob.attente_validation) return void window.open(`https://www.bingoo.fr/#/app/${appJob.slug}`, "_blank", "noopener"); if (id === "encaisser") return aller("paiements"); if (id === "plan") return onAcquisition?.(); aller("apercu", "publier"); };

  const aCle = !!adresse || (cles?.length ?? 0) > 0;
  const utilisee = (cles ?? []).some((k) => (k.appels ?? 0) > 0);
  const choixIa = IAS.find((x) => x.id === ia) ?? IAS[0];
  const app = (saas ?? []).find((x) => x.id === choixApp) ?? (saas ?? []).find((x) => x.statut === "pret") ?? saas?.[0] ?? null;
  const pret = app?.statut === "pret", l = etatLivraison(app, job), nom = (app?.spec ?? app?.brouillon)?.nom ?? dossier.nom;
  const reglage = useReglage(app, workspaceId);
  // Arrivée depuis Mon bureau : l'onglet de la prochaine action
  useEffect(() => { if (cible) { if (cible.onglet) (REGLAGE_ONGLET[cible.onglet] ? ouvrirReglage(cible.onglet) : aller(cible.onglet)); else if (cible.etape) aller(ETAPE_ONGLET[cible.etape] ?? "apercu"); } }, [cible?.t]); // eslint-disable-line react-hooks/exhaustive-deps
  const pas = l.id === "bloque" ? 1 : LIVRAISON.findIndex(([id]) => id === l.id), projetPret = saas !== null;
  const modifier = pret && build && <DemanderModification app={app} nom={nom} job={job} occupe={enCoursBingoo} onDemander={async (correction) => { await fn("v/build-v1", { workspace_id: workspaceId, app_id: app.id, correction }); await chargerJob(); }} onAnnuler={async (id) => { await fn("v/build-v1", { workspace_id: workspaceId, action: "annuler-modification", id }); await Promise.all([chargerJob(), chargerSaas()]); }}/>;
  const plusTard = <div className="e-bloc"><h2>Disponible quand ton SaaS est construit</h2><p className="mt-1">{l.titre}. {l.texte}</p><button className="e-btn e-btn-2 mt-4" onClick={() => aller("apercu")}>Voir où il en est</button></div>;

  const blocOffre = <>
      <div className="e-bloc">
        <label htmlFor="offre-membre" className="text-[15px] font-bold text-[#10243E]">Ton offre, avec tes mots</label>
        <p className="mt-1 text-[13px] leading-relaxed text-[#52647B]">Ce que tu vends, à qui, à quel prix, et ce que ton SaaS doit absolument faire. {build ? "Bingoo la suit en construisant" : "Ton IA la suit en construisant"} : si elle diffère de la conception, c'est ton offre qui compte.</p>
        <textarea id="offre-membre" value={offre} onChange={(e) => setOffre(e.target.value.slice(0, 1500))} rows={4} placeholder="Ex. : Un espace en ligne pour les coachs sportifs indépendants. Leurs clients réservent et paient leurs séances. 29 € par mois, 59 € avec les programmes vidéo. Indispensable : rappel par e-mail la veille." className="mt-3 w-full resize-y rounded-xl border border-[#D5E3F2] bg-white p-3 text-[14px] leading-relaxed text-[#10243E] outline-none focus:border-[#1765E8]"/>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] text-[#7A8AA0]">{offre.length} / 1 500</span>
          <button onClick={enregistrerOffre} disabled={busyOffre || offre.trim() === offreEnregistree.trim()} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-50">{busyOffre ? <Loader2 size={16} className="animate-spin"/> : offre.trim() && offre.trim() === offreEnregistree.trim() ? <Check size={16}/> : null}{offre.trim() && offre.trim() === offreEnregistree.trim() ? "Offre enregistrée" : "Enregistrer mon offre"}</button>
        </div>
        {erreurOffre && <Message ok={false}>{erreurOffre}</Message>}
      </div>
  </>;
  const blocConception = <>
      {analyse && !conception && <div className="e-bloc">
        <p className="flex items-center gap-2 text-[16px] font-bold text-[#10243E]"><Loader2 size={18} className="animate-spin text-[#1765E8]"/> {draft.inspiration ? `Bingoo analyse ${analyse.nom} page par page` : "Bingoo conçoit ton SaaS à partir de ton idée"}</p>
        <p className="mt-1 text-[14px] leading-relaxed text-[#52647B]">{analyse.pages ? `${analyse.pages} pages lues. ` : ""}{draft.inspiration ? "Bingoo lit l'accueil, les tarifs, les fonctionnalités, la documentation et l'aide, puis repère ce qu'il fait et ce qu'il fait mal. Ta conception part de cette analyse, pas d'un modèle type." : "Il décide qui paie, les formules, les écrans et les données, puis lance la construction."} Compte quelques minutes : cette page se met à jour toute seule.</p>
      </div>}
      {aLancer && !conception && !busyConception && <div className="e-bloc">
        <p className="text-[16px] font-bold text-[#10243E]">Ton SaaS n'est pas encore conçu</p>
        <p className="mt-1 text-[14px] leading-relaxed text-[#52647B]">{draft.inspiration ? "Bingoo étudie l'original, conçoit ta version puis la construit" : "Bingoo part de ton idée, conçoit ton SaaS puis le construit"}, sans rien te redemander.</p>
        <button onClick={() => preparerDossier(false, true)} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 text-[15px] font-semibold text-white"><Rocket size={18}/> Concevoir et construire mon SaaS</button>
      </div>}
      {busyConception && !conception && !analyse && <p className="flex items-center gap-2 text-[15px] text-[#52647B]"><Loader2 size={17} className="animate-spin"/> Bingoo conçoit ton SaaS…</p>}
      {conception && build && conception.source !== "ia" && <p className="mb-3 rounded-xl border border-[#F3D19C] bg-[#FFF8EC] px-4 py-3 text-[14px] leading-relaxed text-[#7A4B00]"><strong>Conception provisoire :</strong> elle part d'un modèle type, pas encore de l'original. Bingoo la refait automatiquement avant de construire.</p>}
      {erreurDossier && <Message ok={false}>{erreurDossier}</Message>}
  </>;
  const blocConstruction = <>
      {build && <div className="e-bloc">
        {enCoursBingoo ? <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-[16px] font-bold text-[#10243E]"><Loader2 size={18} className="animate-spin text-[#1765E8]"/> {job.modification ? "Bingoo modifie ton SaaS" : "Bingoo construit ton SaaS"}</p>
            <button onClick={arreterBingoo} className="text-[13px] font-semibold text-[#52647B] underline underline-offset-4">Arrêter</button>
          </div>
          <p className="mt-1 text-[14px] text-[#26476F]">{job.etape ?? "En cours"}{ecransEcrits ? ` · ${ecransEcrits} écran${ecransEcrits > 1 ? "s" : ""} écrit${ecransEcrits > 1 ? "s" : ""}` : ""}</p>
          {job.erreur ? <p className="mt-2 rounded-lg bg-[#FFF4E5] px-3 py-2 text-[13px] text-[#7A4A00]">Bingoo est en pause quelques instants : il reprend tout seul, sans rien perdre de ce qui est déjà fait.</p>
            : <p className="mt-2 text-[13px] text-[#52647B]">Tu peux fermer la page : {job.modification ? "la modification continue sans toi." : "la construction continue, et on t'envoie un e-mail dès que ton SaaS est prêt."}</p>}
        </> : <>
          <p className="text-[16px] font-bold text-[#10243E]">{job?.statut === "fini" ? "Ton SaaS est construit" : "Bingoo construit ton SaaS pour toi"}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-[#26476F]">{job?.statut === "fini" ? "Pour le reconstruire depuis ta conception, relance la construction." : offreEnregistree.trim() ? "Bingoo suit ton offre et ta conception : ses données, ses écrans, ses pages publiques et ses formules." : <>Bingoo suit ta conception. <button onClick={() => aller("personnalisation")} className="font-semibold text-[#1765E8] underline underline-offset-2">Écris d'abord ton offre</button> pour qu'il la respecte.</>}</p>
          {job?.statut === "erreur" && !job.modification && <Message ok={false}>{messageMembre(job.erreur, "La construction s'est arrêtée avant la fin. Ce qui est écrit est gardé.")} {/relance/i.test(job.erreur ?? "") ? "" : "Relance-la : Bingoo reprend où il s'est arrêté."}</Message>}
          <button onClick={() => lancerBingoo()} disabled={busyBuild || !dossierId} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 text-[15px] font-semibold text-white disabled:opacity-60">{busyBuild ? <Loader2 size={18} className="animate-spin"/> : <Rocket size={18}/>} {job ? "Relancer la construction" : "Lancer la construction par Bingoo"}</button>
          {!dossierId && <p className="mt-2 text-[13px] text-[#52647B]">Ta conception se prépare…</p>}
        </>}
        {erreurBuild && <Message ok={false}>{erreurBuild}</Message>}
      </div>}
  </>;
  const blocBranchement = <>
      <p className="mb-2 text-[14px] font-semibold text-[#26476F]">Quelle IA utilises-tu ?</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {IAS.filter((x) => ["claude", "chatgpt", "lechat"].includes(x.id)).map((x) => <button key={x.id} onClick={() => setIa(x.id)} aria-pressed={ia === x.id} className={`rounded-xl border px-4 py-2.5 text-left text-[14px] font-semibold ${ia === x.id ? "border-[#1765E8] bg-[#F5F9FF] text-[#10243E]" : "border-[#D5E3F2] bg-white text-[#52647B]"}`}>
          {x.nom}<span className="block text-[12px] font-medium text-[#7A8AA0]">{x.id === "lechat" ? "Gratuit, sans abonnement" : x.id === "claude" ? "Offre gratuite : 1 connecteur" : "Offre payante"}</span>
        </button>)}
      </div>
      {ia !== "lechat" && <p className="mb-4 rounded-xl bg-[#FFF9E8] px-4 py-2.5 text-[14px] text-[#6B4E00]">Pas d'IA payante, ou ton IA refuse le connecteur ? <button onClick={() => setIa("lechat")} className="font-semibold underline underline-offset-2">Prends Le Chat de Mistral</button> : il accepte Bingoo! gratuitement.</p>}
      {!adresse ? <div className="flex flex-wrap items-center gap-3">
        <button onClick={creerAdresse} disabled={busyCle || !workspaceId} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 font-semibold text-white disabled:opacity-60">
          {busyCle ? <Loader2 size={18} className="animate-spin"/> : <Plug size={18}/>} {aCle ? "Créer une nouvelle adresse" : "Créer mon adresse de connecteur"}
        </button>
        {aCle && <span className="text-[14px] text-[#52647B]">Adresse déjà créée ({cles[0].debut}…){utilisee ? " et utilisée par ton IA ✓" : ""}. Elle n'est affichée qu'une fois : crée-en une nouvelle si tu ne l'as plus.</span>}
      </div> : <div className="rounded-xl border border-[#BFD6F6] bg-[#F5F9FF] p-4">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-[#26476F]">Ton adresse personnelle — garde-la pour toi</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-[13px] text-[#10243E]">{adresse}</code>
          <button onClick={copierAdresse} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white">{adresseCopiee ? <><Check size={16}/> Copiée</> : <><Copy size={16}/> Copier</>}</button>
        </div>
      </div>}
      {erreurCle && <Message ok={false}>{erreurCle}</Message>}
      <ol className="mt-5 space-y-2">
        {choixIa.etapes.map((e, i) => <li key={e} className="flex gap-3 text-[15px] leading-snug text-[#10243E]"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#EAF2FF] text-[13px] font-bold text-[#1765E8]">{i + 1}</span>{e}</li>)}
      </ol>
      {aCle && <div className="mt-5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFD] p-4">
        <p className="text-[15px] font-semibold text-[#10243E]">Tester mon connecteur</p>
        <p className="mt-1 text-[13px] text-[#52647B]">Bingoo copie une phrase de test et ouvre ton IA : colle et envoie. Le résultat s'affiche ici.</p>
        <div className="mt-3 flex flex-wrap gap-2">{IA_CONSTRUCTION.map((x) => <button key={x.id} onClick={() => tester(x)} disabled={test?.etat === "attente"} className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] bg-white px-4 py-2 text-[14px] font-semibold text-[#164781] disabled:opacity-60">Tester avec {x.nom} <ExternalLink size={14}/></button>)}</div>
        {test?.etat === "attente" && <p className="mt-3 flex items-center gap-2 text-[14px] text-[#26476F]"><Loader2 size={15} className="animate-spin"/> {test.copie ? `C'est copié : dans ${test.nom}, active Bingoo! dans les outils, colle et envoie.` : `Dans ${test.nom}, active Bingoo! puis écris : « ${DEMANDE_TEST_CONNEXION} »`} En attente de ton IA…</p>}
        {test?.etat === "ok" && <Message ok>Ton IA voit Bingoo! : le connecteur marche. Tu peux lancer la construction.</Message>}
        {test?.etat === "rien" && <Message ok={false}>Bingoo n'a rien reçu de ton IA. Vérifie que le connecteur Bingoo! est ajouté avec ton adresse et activé dans les outils de la conversation, puis réessaie. Si ton offre n'accepte pas les connecteurs, prends Le Chat de Mistral (gratuit).</Message>}
      </div>}
      <p className="mt-3 text-[13px] text-[#7A8AA0]">{ia === "chatgpt" ? "ChatGPT : les connecteurs personnalisés dépendent de ton offre et du mode développeur." : ia === "lechat" ? "Le Chat : les connecteurs personnalisés sont inclus dans l'offre gratuite." : "Claude : l'offre gratuite accepte un connecteur personnalisé."} Si ça bloque, prends Le Chat de Mistral : il est gratuit.</p>
  </>;
  const blocLancerIa = <>
      <div className={`grid gap-3 sm:grid-cols-3 ${enCoursBingoo ? "hidden" : ""}`}>
        {IA_CONSTRUCTION.map((x) => <button key={x.id} onClick={() => lancer(x)} disabled={!demande} className="flex items-center justify-between gap-3 rounded-xl bg-[#1765E8] px-5 py-4 text-left font-semibold text-white hover:bg-[#1257cc] disabled:opacity-60">
          <span><span className="block text-[12px] font-medium uppercase tracking-wider text-[#CFE0FF]">Construire avec</span><span className="block text-[18px]">{x.nom}</span><span className="block text-[13px] font-medium text-[#CFE0FF]">{x.gratuit ? "Gratuit" : "Ton abonnement actuel"}</span></span>
          <ExternalLink size={19}/>
        </button>)}
      </div>
      {envoye && <Message ok={envoye.ok}>{envoye.ok
        ? <>C'est copié. Dans {envoye.nom}, vérifie que Bingoo! est activé dans les outils, colle (<strong>Ctrl + V</strong>, ou <strong>Cmd + V</strong> sur Mac) puis envoie.</>
        : <>La copie automatique a été bloquée par ton navigateur. Sélectionne et copie ta demande ci-dessous.</>}</Message>}
      {(envoye && !envoye.ok) && <textarea readOnly value={demande} rows={4} className="mt-3 w-full rounded-xl border border-[#D5E3F2] bg-[#F8FAFD] p-3 text-[13px] text-[#26476F]" onFocus={(e) => e.target.select()}/>}
      <button onClick={() => setSecours((v) => !v)} className="mt-4 text-[14px] font-semibold text-[#52647B] underline underline-offset-4">{secours ? "Masquer" : "Construire sans connecteur (non hébergé par Bingoo)"}</button>
      {secours && <div className="mt-3 rounded-xl bg-[#F8FAFD] p-4">
        <p className="text-[14px] leading-relaxed text-[#52647B]">Copie les instructions complètes et colle-les dans ton IA : elle construira ton SaaS dans la conversation. Sans connecteur, il ne sera pas hébergé par Bingoo.</p>
        <button onClick={copierSecours} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] bg-white px-4 py-2 text-[14px] font-semibold text-[#164781]">{copieSecours ? <><Check size={16}/> Copié</> : <><Copy size={16}/> Copier les instructions</>}</button>
      </div>}
  </>;

  return <div className="text-[#10243E]">
    {(scene === "revelation" || scene === "construction") && (pretAVoir || etude || (scene === "construction" && job && job.statut !== "erreur" && !/incomplet/.test(job.etape ?? ""))) && <Lancement revelation={pretAVoir} job={job} app={appJob} conception={conception} workspaceId={workspaceId} onFermer={() => setScene("ferme")} onAction={agir} onArreter={arreterBingoo}/>}
    <header className="e-tete">
      <div className="e-projet-id"><LogoSaas app={app} nom={nom}/><div className="min-w-0"><h1>{nom}</h1>{projetPret && <span className={"e-etat mt-1 e-etat-" + l.id}>{gratuit && pret ? "Prêt, visible par toi seul" : l.titre}</span>}</div></div>
      <div className="e-actions">
        {saas?.length > 1 && <select aria-label="SaaS affiché" className="min-h-[46px] rounded-xl border px-3 text-[15px]" value={app.id} onChange={(e) => setChoixApp(e.target.value)}>{saas.map((x) => <option key={x.id} value={x.id}>{(x.spec ?? x.brouillon)?.nom ?? "Mon SaaS"}</option>)}</select>}
        {build && (enCoursBingoo || etude || pretAVoir) && <button type="button" className="e-btn e-btn-2" onClick={() => setScene(pretAVoir ? "revelation" : "construction")}>{pretAVoir ? "Revoir la présentation" : "Voir la construction"}</button>}
        {pret && !gratuit && (l.id === "en_ligne" ? <a className="e-btn" href={`https://www.bingoo.fr/#/app/${app.slug}`} target="_blank" rel="noopener noreferrer">Ouvrir mon SaaS <ExternalLink size={16}/></a> : l.id === "pret" && <button className="e-btn" onClick={() => aller("apercu", "publier")}><Rocket size={17}/> Publier</button>)}
      </div>
    </header>
    <div className="e-onglets" role="tablist" aria-label="Mon SaaS" onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = (ONGLETS.findIndex(([id]) => id === onglet) + d + ONGLETS.length) % ONGLETS.length; setOnglet(ONGLETS[i][0]); e.currentTarget.children[i].focus(); }}>
      {ONGLETS.map(([id, label]) => <button key={id} id={"onglet-" + id} role="tab" aria-selected={onglet === id} aria-controls="panneau-saas" tabIndex={onglet === id ? 0 : -1} onClick={() => setOnglet(id)}>{label}</button>)}
    </div>
    <div id="panneau-saas" role="tabpanel" aria-labelledby={"onglet-" + onglet} className="e-pile">
    {!projetPret ? <p role="status" className="flex items-center gap-2 text-[15px] text-[#52647B]"><Loader2 size={17} className="animate-spin"/> Chargement de ton SaaS…</p>
    : onglet === "apercu" ? <>
      {pas >= 0 && !gratuit && <ol className="e-livraison !mb-0" aria-label="Livraison">{LIVRAISON.map(([id, t], i) => <li key={id} className={i < pas || l.id === "en_ligne" ? "fait" : i === pas ? "ici " + l.id : ""} aria-current={i === pas ? "step" : undefined}>{l.id === "bloque" && i === 1 ? "Contrôle bloquant" : t}</li>)}</ol>}
      {["bloque", "verification"].includes(l.id) && <div className="e-bande" role="status"><div><b>{l.titre}</b>{l.texte}</div><button className="e-btn e-btn-2" onClick={() => aller("fonctionnalites", "controles")}>Voir les contrôles</button></div>}
      {!pret && <>{build ? blocConstruction : null}{blocConception}{!build && <div className="e-bloc"><h2>Construis-le avec ton IA</h2><p className="mb-4 mt-1">Branche ton IA une seule fois dans Paramètres, puis lance la construction ici.</p>{blocLancerIa}</div>}</>}
      {pret && <div className="e-atelier"><ApercuSaasV1 key={app.id} app={app}/><div className="e-atelier-cote">{app.attente_validation && !gratuit && <ValiderPublication app={app} nom={nom} workspaceId={workspaceId} onPublie={chargerSaas}/>}{modifier}{gratuit && <MettreEnLigne nom={nom} onOffres={onOffres}/>}</div></div>}
      {pret && !gratuit && !app.attente_validation && <ApresMiseEnLigne app={app} onOnglet={ouvrirReglage} onClients={onAcquisition}/>}
    </> : onglet === "fonctionnalites" ? <>
      {pret && <Volet id="controles" titre="Contrôles" resume={l.id === "bloque" ? l.texte : l.id === "verification" ? "Le robot essaie la version actuelle" : etatVerif(app).etat === "a_corriger" ? "Des écrans sont à corriger" : "Ce que le robot a essayé à la place de tes clients"} ouvert={l.id === "bloque" || etatVerif(app).etat === "a_corriger"}>
        <div className="e-pile"><VerifRobot app={app} nom={nom} onBingoo={build ? (enCoursBingoo ? "encours" : () => lancerBingoo("robot", app.id)) : null}/><ParcoursJoues app={app}/><RapportQualite app={app}/></div></Volet>}
      {conception ? <><Volet titre="Ce que fait ton SaaS" resume={`${conception.ecrans.length} écrans, ${conception.formules.length} formule${conception.formules.length > 1 ? "s" : ""}`} ouvert><div className="grid gap-3 md:grid-cols-2">
        <Bloc titre="Qui paie" texte={conception.qui_paie}/>
        <Bloc titre="Formules" items={conception.formules.map((f) => `${f.nom} · ${fr(f.prix)} €/mois — ${f.pour}`)}/>
        <Bloc titre="Écrans" items={conception.ecrans.map((e) => `${e.titre} : ${e.but}`)}/>
        {conception.pages_publiques?.length > 0 && <Bloc titre="Pages publiques, sans compte" items={conception.pages_publiques.map((e) => `${e.titre} : ${e.but}`)}/>}
        {conception.donnees?.length > 0 && <Bloc titre="Données" items={conception.donnees.map((c) => `${c.label} : ${c.champs.map((x) => x.nom.replace(/_/g, " ")).join(", ")}`)}/>}
        <Bloc titre="Déjà fourni par Bingoo" items={conception.fourni_par_bingoo}/>
        {conception.hors_v1?.length > 0 && <Bloc titre="Pas dans la V1" items={conception.hors_v1}/>}
      </div></Volet>
      {conception.opportunite && <Volet titre="Score d'opportunité du marché" resume={`${conception.opportunite.global}/100. Il note le marché, pas la qualité de ton SaaS.`}><ScoreOpportunite score={conception.opportunite}/></Volet>}
      <Volet titre="Étude du marché" resume={dossier.inspiration ? `Ce que Bingoo a appris de ${dossier.inspiration.nom}` : "Clientèle, objectif et différences"}><div className="grid gap-3 md:grid-cols-2">
        {conception.lecture?.pages?.length > 0 && <Bloc titre={`Ce que Bingoo a lu chez ${dossier.inspiration?.nom ?? "l'original"} (${conception.lecture.pages.length} pages)`} items={conception.lecture.pages.map((x) => `${x.role ? x.role.charAt(0).toUpperCase() + x.role.slice(1) + " : " : ""}${propre(x.apprend || x.url)}`)}/>}
        {conception.lecture?.points_faibles?.length > 0 && <Bloc titre="Ses points faibles, que ton SaaS corrige" items={conception.lecture.points_faibles.map(propre)}/>}
        {conception.correspondance?.length > 0 && <Bloc titre={`Fidèle à ${dossier.inspiration?.nom ?? "l'original"}`} items={conception.correspondance.map((l) => `${l.original} → ${l.chez_nous}`)}/>}
        {conception.ameliorations?.length > 0 && <Bloc titre="Faire mieux que l'existant" items={conception.ameliorations}/>}
        {conception.canaux_origine?.length > 0 && <Bloc titre="Où l'original trouve ses clients" items={conception.canaux_origine}/>}
        <Bloc titre="Clientèle" texte={conception.clientele}/>
        <Bloc titre="Objectif" texte={dossier.objectif.clients ? `${fr(dossier.objectif.ca)} €/mois · ≈ ${fr(dossier.objectif.clients)} abonnés à ${fr(dossier.objectif.prix)} € (objectif, non garanti)` : "À définir"}/>
      </div></Volet></> : blocConception}
    </> : onglet === "personnalisation" ? <>
      {modifier}
      {blocOffre}
      {conception && <div className="flex flex-wrap items-center gap-3"><button onClick={() => preparerDossier(true)} disabled={busyConception} className="e-lien">{busyConception ? "Nouvelle conception…" : "Proposer une autre conception"}</button></div>}
      {conception && erreurDossier && <Message ok={false}>{erreurDossier}</Message>}
    </> : !pret && onglet === "paiements" ? plusTard : onglet === "paiements" ? (gratuit ? <MettreEnLigne nom={nom} onOffres={onOffres}/> : <>
      <section className="e-bloc"><h2 className="mb-3">Encaisser</h2><Encaisser key={app.id} app={app} reglage={reglage} onChange={chargerSaas}/></section>
      <section id="prix" className="e-bloc scroll-mt-6"><h2 className="mb-3">Tes prix</h2><Prix key={app.id} app={app} reglage={reglage} onChange={chargerSaas}/></section>
    </>) : <>
      {pret && !gratuit && <section id="legal" className="e-bloc scroll-mt-6"><h2 className="mb-1">Informations légales</h2><Legal key={app.id} app={app} reglage={reglage} onChange={chargerSaas}/></section>}
      {pret && !gratuit && utiliseIA(app) && <section className="e-bloc"><h2 className="mb-3">Assistant IA de ton SaaS</h2><AssistantIA reglage={reglage}/></section>}
      <Volet titre={build ? "Brancher ton IA (facultatif)" : "Brancher Bingoo à ton IA"} resume={build ? "Pour modifier ton SaaS aussi depuis Claude, ChatGPT ou Le Chat" : "Une seule fois : ton IA construit ton SaaS directement dans Bingoo"} ouvert={!build && !utilisee}>{blocBranchement}</Volet>
      <Volet titre={pret ? "Reconstruire ou importer" : "Construire ou importer"} resume="Repartir de ta conception, d'un fichier ZIP ou de ton IA"><div className="e-pile">{build && blocConstruction}{build && <ImportZip workspaceId={workspaceId} onLance={chargerJob}/>}<div>{build && !enCoursBingoo && <p className="mb-3 text-[15px] font-semibold">Ou construis-le toi-même avec ton IA :</p>}{blocLancerIa}</div></div></Volet>
      {pret && !gratuit && <Volet titre="Donner ton avis" resume="Trois questions, lues par l'équipe"><Avis workspaceId={workspaceId}/></Volet>}
      {pret && !gratuit && <Volet titre="Télécharger ton SaaS" resume="Il t'appartient : écrans, textes, formules et données en ZIP"><Exporter app={app} workspaceId={workspaceId}/></Volet>}
    </>}
    <p className="text-[14px] text-[#7A8AA0]">Bingoo t'accompagne pour lancer ton produit. Aucun revenu n'est garanti.</p>
    </div>
  </div>;
}
