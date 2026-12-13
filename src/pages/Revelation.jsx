import { ownsKey, slot, prepareOnce } from "../lib/repriseStudio";
import VoixStudio from "../components/studio/VoixStudio.jsx";
import { intentionMemoire, fileMemoire } from "../lib/studioMemoire.js";
// Après le paiement : le flou disparaît, le SaaS choisi apparaît en grand, puis Bingoo! construit sa version en plein écran.
// Une fois en ligne, le créateur entre dans l'interface complète de Bingoo!.
import { opTexte, opsOrdre, opStyle, opLien, opDupliquer, opSupprimer } from "../lib/operationsManuelles.js";
import { PanneauStructure, PanneauHistorique, PanneauNavigation, BandeauHistorique } from "../components/AtelierPanneaux.jsx";
import Inspecteur, { ReglagesSite } from "../components/Inspecteur.jsx";
import { moteurCentral } from "../lib/atelierIds.js";
import Studio from "../components/studio/Studio.jsx";
import { briefVariantes } from "../lib/designDirector.js";
import Calques from "../components/studio/Calques.jsx";
import * as OpsM from "../lib/operationsManuelles.js";
import { useEffect, useMemo, useRef, useState } from "react";
import ChantierVivant from "../components/ChantierVivant";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { fn, supabase, fnAtelier } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { cx } from "../lib/utils";
import { useToast } from "../components/ui";
import { resumeFr } from "../lib/angle";
import CompanyLogo from "../components/CompanyLogo";
import Logo from "../components/Logo";
import mascotte from "../assets/mascotte-blanche.png";
import { NOM_MASCOTTE } from "../lib/mascotte";
import AppCadre, { lienApp } from "../components/AppCadre";
import AppTelephone from "../components/AppTelephone";
import { indexChoisi } from "../lib/choix";
import { EXEMPLES } from "../lib/commandes";
import { comprendre } from "../lib/conversation";
import { verifierVideo } from "../lib/videoChat";
import { lireLogoEspace } from "../lib/logo";
// « aujourd'hui à 10:12 », « hier à 18:04 », « le 27 nov. à 09:30 » : pour revenir à une version sans chercher
import { choisirProjet, lireProjetChoisi } from "../lib/projetChoisi";
import { memoriserMingoo, parcoursMingoo, retenirDecisionMingoo } from "../lib/invite";
const quandVersion = (at) => {
  const d = new Date(at), j = new Date(); j.setHours(0, 0, 0, 0);
  const h = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const ecart = Math.round((j - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return ecart <= 0 ? `aujourd'hui à ${h}` : ecart === 1 ? `hier à ${h}` : `le ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} à ${h}`;
};
// Polices proposées à l'atelier : la liste acceptée par la coque des apps (src/lib/appShell.js, POLICES), titres en premier choix
const POLICES_TITRES = ["Cormorant Garamond", "Playfair Display", "DM Serif Display", "Fraunces", "Lora", "Merriweather", "Bebas Neue", "Oswald", "Barlow Condensed", "Space Grotesk", "Sora", "Outfit", "Poppins", "Montserrat", "Plus Jakarta Sans", "Archivo", "Urbanist", "Raleway"];
const POLICES_TEXTE = ["Inter", "DM Sans", "Manrope", "Plus Jakarta Sans", "Work Sans", "Lato", "Open Sans", "Roboto", "Nunito", "Rubik", "Lexend", "Barlow", "Quicksand", "Outfit", "Lora", "Merriweather"];

const HF = { fontFamily: "var(--font-titre)" };
const CLE_CHOIX = "bingoo-choix";
const CLE_CHANTIER = "bingoo-chantier";
const dollar = (n) => n == null ? "—" : n >= 1e4 ? `${Math.round(n / 1e3)} k$` : `${Math.round(n).toLocaleString("fr-FR")} $`;
const paye = (ws) => ws?.plan === "fondateur" || (["explorer", "explorer_pro", "lancer_pro", "business", "solo", "pro", "site", "student", "entrepreneur", "biz", "max"].includes(ws?.plan) && ["active", "trialing", "past_due"].includes(ws?.plan_status));
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
const ecrire = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
// Le chantier en cours appartient à un espace : celui d'un autre compte (même navigateur) est ignoré
const chantierDe = (ws,key) => { const c = lire(slot(CLE_CHANTIER,key)); return c && (!c.ws || c.ws === ws?.id) && !(c.projet && !c.ws) ? c : null; };


/** Sous une modification mise en ligne : le résultat du robot de l'atelier (en cours, testée, ou annulée et rendue). */
function TestAtelier({ x, verif, apercu }) {
  if (x.publieA == null || !verif) return null;
  const d = verif.dernier_atelier;
  const enTest = apercu?._test?.phase === "en_cours";
  const conclu = d && !enTest && !verif.atelier && String(d.at ?? "") >= x.publieA;
  if (!conclu) {
    if (enTest) return <p className="mt-1.5 ml-8 flex items-center gap-2 text-[13px] text-ink-soft"><span className="h-1.5 w-1.5 rounded-full bg-[#1765E8] pulse-dot" />{(apercu._test.en_reparation ?? []).length ? "Un écran a un souci sur la version d'aperçu : je le corrige avant de publier (offert)…" : "Je la teste sur une version d'aperçu, écran par écran. Elle ne sera mise en ligne que si tout fonctionne…"}</p>;
    return verif.atelier ? <p className="mt-1.5 ml-8 flex items-center gap-2 text-[13px] text-ink-soft"><span className="h-1.5 w-1.5 rounded-full bg-[#1765E8] pulse-dot" />Je teste la modification écran par écran, comme un vrai utilisateur…</p> : null;
  }
  if (!d.annule) return <p className="mt-1.5 ml-8 text-[13px] text-good">{d.avant_publication ? "Testée sur la version d'aperçu : tous les écrans fonctionnent. Elle est en ligne, regarde l'aperçu." : "Testée : tous les écrans fonctionnent. Elle reste en ligne."}</p>;
  const msg = [...(verif.journal ?? [])].reverse().find((j) => j.type === "probleme" && /version d'avant|pas mise en ligne/.test(j.t))?.t;
  return <p className="mt-1.5 ml-8 rounded-lg bg-[#FFF7F0] px-3 py-2 text-[13px] text-[#9A3412]">{msg ?? "Cette modification cassait un écran : elle n'a pas été mise en ligne, et elle t'est rendue."}</p>;
}

// « C'est publié » : l'adresse en ligne, à copier ou à envoyer (WhatsApp, e-mail). Affichée à la fin de la construction
// et derrière le bouton « Partager » de l'atelier.
function CartePublie({ lien, nom, estSite, compact = false }) {
  const [copie, setCopie] = useState(false);
  if (!lien) return null;
  const msg = `${estSite ? "Mon site est en ligne" : "Mon application est en ligne"} : ${nom} ${lien}`;
  const copier = () => { navigator.clipboard?.writeText(lien).then(() => { setCopie(true); setTimeout(() => setCopie(false), 2000); }, () => window.prompt("Copie ce lien :", lien)); };
  const b = "rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink hover:border-ink-faint";
  return (
    <div className={cx("rounded-xl border border-[#2F7A4D]/25 bg-[#EEF7F1] p-3", compact ? "" : "mt-3")}>
      <p className="flex items-center gap-2 text-[13px] font-bold text-[#1E3A2A]"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#2F7A4D]" />Publié : tout le monde peut l'ouvrir à cette adresse</p>
      <p className="mt-1.5 truncate rounded-lg bg-white px-2.5 py-1.5 font-mono text-[12.5px] text-ink">{lien.replace(/^https?:\/\//, "")}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" onClick={copier} className={b}>{copie ? "Lien copié ✓" : "Copier le lien"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className={b}>Envoyer par WhatsApp</a>
        <a href={`mailto:?subject=${encodeURIComponent(nom)}&body=${encodeURIComponent(msg)}`} className={b}>Envoyer par e-mail</a>
        <a href={lien} target="_blank" rel="noreferrer" className={b}>Ouvrir ↗</a>
      </div>
    </div>
  );
}
function BoutonPartager({ lien, nom, estSite, app, action }) {
  const [o, setO] = useState(false), [busy, setBusy] = useState(false);
  // Mode brouillon : « publie » est la version que voient les visiteurs ; l'atelier travaille sur « spec »
  const brouillon = app?.publie != null;
  const attente = useMemo(() => brouillon && JSON.stringify(app.spec) !== JSON.stringify(app.publie), [brouillon, app?.spec, app?.publie]);
  const faire = async (corps) => { if (busy) return; setBusy(true); try { await action(corps); } finally { setBusy(false); } };
  return (
    <div className="relative flex items-center gap-2">
      {brouillon && <button type="button" disabled={!attente || busy} onClick={() => faire({ quoi: "publier" })} className="rounded-lg bg-[#1765E8] px-3 py-1.5 text-[13.5px] font-semibold text-white hover:brightness-110 disabled:opacity-50">{busy ? "Un instant…" : attente ? "Publier mes changements" : "Tout est publié"}</button>}
      <button type="button" onClick={() => setO(!o)} aria-expanded={o} title={brouillon && attente ? "Partage la dernière version publiée, pas les changements encore en brouillon" : undefined} className="rounded-lg bg-[#2F7A4D] px-3 py-1.5 text-[13.5px] font-semibold text-white hover:brightness-110">{brouillon ? (attente ? "Partager la version en ligne" : "Publié · Partager") : "Publié · Partager"}</button>
      {o && <div className="absolute right-0 top-full z-30 mt-2 w-[min(380px,calc(100vw-32px))] rounded-xl bg-white p-1 shadow-2xl">
        {brouillon && attente && <p className="px-3 pt-2 text-[12.5px] text-ink-soft">Tes changements actuels sont encore en brouillon. Le lien ci-dessous ouvre la dernière version publiée.</p>}
        <CartePublie lien={lien} nom={nom} estSite={estSite} compact />
        {action && <div className="border-t border-line p-3 text-ink">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input type="checkbox" className="mt-1" checked={brouillon} disabled={busy} onChange={(e) => faire({ quoi: "brouillon", actif: e.target.checked })} />
            <span><span className="block text-[13.5px] font-semibold">Mode brouillon</span><span className="block text-[12.5px] text-ink-soft">{brouillon ? "Tes visiteurs voient la dernière version publiée. Tes modifications restent ici jusqu'à ce que tu cliques sur « Publier mes changements »." : "Aujourd'hui, chaque modification part en ligne tout de suite. Coche pour travailler tranquillement et publier quand tu es prêt."}</span></span>
          </label>
          {attente && <button type="button" disabled={busy} onClick={() => faire({ quoi: "abandonner" })} className="mt-2.5 text-[12.5px] font-semibold text-ink-soft underline">Abandonner mes changements et revenir à la version en ligne</button>}
        </div>}
      </div>}
    </div>
  );
}

// Panneau de l'outil Police : deux listes (titres, texte), chaque nom écrit dans sa propre police
// Couleurs proposées pour la couleur principale (toutes assez soutenues pour porter un texte de bouton)
const COULEURS_ATELIER = ["#1765E8", "#B91C1C", "#BE185D", "#7E22CE", "#4338CA", "#1D4ED8", "#0E7490", "#15803D", "#A16207", "#1E293B", "#111111", "#C9A227"];
// Réglages globaux en un seul endroit (plan partie 6) : logo et coordonnées, à côté des polices et de la couleur.
// Gratuits, sans IA ; l'aperçu se recharge après chaque enregistrement
function ReglagesGlobaux({ app, ws, apres }) {
  const toast = useToast();
  const site = app?.spec?.type === "site";
  const [co, setCo] = useState(null), [busy, setBusy] = useState("");
  useEffect(() => { if (site && app?.id) fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "coordonnees" }).then((r) => setCo(r.coordonnees), () => setCo({})); }, [app?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const logo = async (f) => {
    if (!f) return; setBusy("logo");
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error("Image illisible")); i.src = URL.createObjectURL(f); });
      const k = Math.min(1, 512 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "identite", logo: c.toDataURL("image/png") });
      toast("Logo enregistré"); apres?.();
    } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); }
  };
  const garderCo = async () => { setBusy("co"); try { const r = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "coordonnees", valeurs: co }); setCo(r.coordonnees); toast("Coordonnées enregistrées"); apres?.(); } catch (x) { toast(x.message, "bad"); } finally { setBusy(""); } };
  const champ = (k, l, ph) => <label key={k} className="block text-[11.5px] font-semibold text-white/70">{l}<input value={co?.[k] ?? ""} onChange={(e) => setCo({ ...co, [k]: e.target.value })} placeholder={ph} className="mt-0.5 w-full rounded-md bg-white/10 px-2 py-1.5 text-[13px] font-normal text-white placeholder:text-white/30 outline-none focus:bg-white/15" /></label>;
  return (
    <div className="mt-3 border-t border-white/10 pt-3">
      <div className="flex flex-wrap items-center gap-2 px-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Logo</p>
        {app?.spec?.logo && <img src={app.spec.logo} alt="" className="h-7 w-auto rounded bg-white/90 p-0.5" />}
        <label className={cx("cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-white/15", busy === "logo" && "opacity-50")}>{busy === "logo" ? "Envoi…" : app?.spec?.logo ? "Changer" : "Ajouter mon logo"}<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => logo(e.target.files?.[0])} /></label>
      </div>
      {site && co && (
        <div className="mt-3 px-1">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">Coordonnées <span className="normal-case tracking-normal text-white/40">· partout sur le site et dans le formulaire</span></p>
          <div className="grid grid-cols-2 gap-2">{champ("telephone", "Téléphone", "06 12 34 56 78")}{champ("email", "E-mail", "contact@…")}{champ("adresse", "Adresse", "12 rue …, Lyon")}{champ("zone", "Zone desservie", "Lyon et environs")}</div>
          <div className="mt-2">{champ("instagram", "Instagram", "https://instagram.com/…")}</div>
          <button type="button" onClick={garderCo} disabled={busy === "co"} className="mt-2 rounded-lg bg-white/15 px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-white/20 disabled:opacity-40">{busy === "co" ? "Enregistrement…" : "Enregistrer les coordonnées (gratuit)"}</button>
        </div>
      )}
    </div>
  );
}

function PanneauPolices({ polices, essayer, enregistrer, annuler, couleur, couleurActuelle, essayerCouleur, app, ws, apres }) {
  const [t, setT] = useState(polices?.titres ?? null), [x, setX] = useState(polices?.texte ?? null);
  useEffect(() => {
    if (document.getElementById("polices-atelier")) return;
    const l = document.createElement("link"); l.id = "polices-atelier"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?" + [...new Set([...POLICES_TITRES, ...POLICES_TEXTE])].map((p) => "family=" + p.replace(/ /g, "+")).join("&") + "&display=swap";
    document.head.appendChild(l);
  }, []);
  const choisir = (nt, nx) => { setT(nt); setX(nx); if (nt && nx) essayer({ titres: nt, texte: nx }); else if (nt || nx) essayer({ titres: nt ?? nx, texte: nx ?? "Inter" }); };
  const liste = (titre, l, val, f) => (
    <div className="min-w-0 flex-1">
      <p className="mb-1 px-1 text-[11px] font-semibold uppercase tracking-wider text-white/60">{titre}</p>
      <div className="flex max-h-[180px] flex-col gap-0.5 overflow-y-auto pr-1">
        {l.map((p) => <button key={p} type="button" onClick={() => f(p)} className={cx("rounded-lg px-2.5 py-1.5 text-left text-[16px] text-white", val === p ? "bg-[#1765E8]" : "hover:bg-white/10")} style={{ fontFamily: `"${p}", system-ui` }}>{p}</button>)}
      </div>
    </div>
  );
  return (
    <div className="absolute left-1/2 top-3 z-20 max-h-[calc(100%-24px)] w-[min(560px,calc(100%-24px))] -translate-x-1/2 overflow-y-auto rounded-xl bg-ink/95 p-3 shadow-2xl">
      <div className="flex gap-3">{liste("Titres", POLICES_TITRES, t, (p) => choisir(p, x ?? "Inter"))}{liste("Texte", POLICES_TEXTE, x, (p) => choisir(t ?? p, p))}</div>
      <div className="mt-3 border-t border-white/10 pt-3">
        <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-white/60">Couleur principale <span className="normal-case tracking-normal text-white/40">· boutons, liens, accents de tout le projet</span></p>
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          {COULEURS_ATELIER.map((c) => <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={(couleur ?? couleurActuelle)?.toLowerCase() === c.toLowerCase()} onClick={() => essayerCouleur(c)} className={cx("h-7 w-7 rounded-full border-2 transition", (couleur ?? couleurActuelle)?.toLowerCase() === c.toLowerCase() ? "border-white scale-110" : "border-white/20 hover:border-white/60")} style={{ background: c }} />)}
          <label className="ml-1 flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/10 px-2 py-1 text-[12px] font-semibold text-white">Autre<input type="color" value={couleur ?? couleurActuelle ?? "#1765E8"} onChange={(e) => essayerCouleur(e.target.value)} className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0" /></label>
        </div>
      </div>
      {app && <ReglagesGlobaux app={app} ws={ws} apres={apres} />}
      <div className="mt-3 flex items-center justify-end gap-2">
        <button type="button" onClick={annuler} className="rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-white/70 hover:text-white">Annuler</button>
        <button type="button" onClick={enregistrer} disabled={!polices && !couleur} className="rounded-lg bg-[#1765E8] px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-40">Garder ce style (gratuit)</button>
      </div>
    </div>
  );
}

// Limite du jour OU du mois (constructions) : « Relancer » ne servirait à rien, on montre les formules
const LIMITE_JOUR = /prévues par ta formule aujourd'hui|constructions du mois/;
export default function Revelation({ paramsDe }) {
  const { ws, session }=useWs();
  const reportKey=useLocation().state?.auditKey;
  if(reportKey){
    if(!ws||!session)return null;
    if(!ownsKey(reportKey,ws.id,session.user?.id)||!chantierDe(ws,reportKey))return <Navigate to="/explorer/projets" replace />;
  }
  return <RevelationCourante key={reportKey} paramsDe={paramsDe} reportKey={reportKey} />;
}
function RevelationCourante({paramsDe,reportKey}) {
  const { ws, reload } = useWs();
  const nav = useNavigate();
  const chantier0 = chantierDe(ws,reportKey);
  const [phase, setPhase] = useState(chantier0 ? "construction" : "attente");
  const [liste, setListe] = useState(null);
  const [choix, setChoix] = useState(0);
  const [visible, setVisible] = useState(false);
  const [lent, setLent] = useState(false);

  // 1. Le paiement s'active (quelques secondes après le retour de Stripe)
  useEffect(() => {
    if (phase !== "attente") return;
    if (paye(ws)) { setPhase("chargement"); return; }
    let vivant = true;
    (async () => { for (let i = 0; i < 40 && vivant; i++) { await attendre(2500); await reload?.(); } if (vivant) setLent(true); })();
    return () => { vivant = false; };
  }, [phase, ws?.plan_status]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2. Les SaaS, cette fois avec leur nom
  useEffect(() => {
    if (phase !== "chargement") return;
    const r = lire("bingoo-parcours2") ?? {};
    supabase.rpc("saas_pour_moi3", { p: paramsDe({ canaux: [], refus: [], secteurs: [], ...r }) }).then(({ data }) => {
      // Le SaaS choisi passe en premier (retrouvé par sa référence, même s'il était au-delà des 9 premiers)
      const tous = data ?? [];
      const k = indexChoisi(tous);
      const l = (k >= 0 ? [tous[k], ...tous.filter((_, i) => i !== k)] : tous).slice(0, 9);
      setChoix(0);
      setListe(l); setPhase("revele");
      setTimeout(() => setVisible(true), 900);
    });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const construire = (s) => {
    const c = { domaine: s.domaine, nom: s.nom, categorie: s.categorie, ws: ws.id };
    ecrire(CLE_CHANTIER, c); ecrire("bingoo-mon-saas-modele", s); localStorage.removeItem(CLE_CHOIX);
    setPhase("construction");
  };

  if (!ws) return null;
  if (phase === "construction") return <Chantier ws={ws} nav={nav} reportKey={reportKey} />;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Decor />
      <div className="relative z-[1] px-5 pt-5 sm:px-8"><Logo /></div>
      <div className="relative z-[1] mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
        {phase === "attente" || phase === "chargement" ? (
          <div className="grid place-items-center py-24 text-center">
            <span className="relative grid h-16 w-16 place-items-center">
              <span className="absolute inset-0 rounded-full border-4 border-line" />
              <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-[#1765E8]" />
            </span>
            <h1 className="mt-6 text-[30px] sm:text-[40px] font-black leading-tight" style={HF}>Paiement reçu, merci.</h1>
            <p className="mt-2 text-[16px] text-ink-soft">Bingoo! retire le flou de tes SaaS à succès…</p>
            {lent && <p className="mt-6 max-w-md text-[14px] text-ink-soft">C'est plus long que d'habitude. Recharge la page dans une minute ; si rien ne change, écris-nous à bingoo@maisonravita.fr.</p>}
          </div>
        ) : !liste?.length ? (
          <Navigate to="/explorer/projets" replace />
        ) : (
          <>
            <div className="text-center">
              <p className={cx("text-[13px] font-bold uppercase tracking-[.14em] text-accent-dark transition-opacity duration-700", visible ? "opacity-100" : "opacity-0")}>Le flou est levé</p>
              <h1 className="mt-2 text-[34px] sm:text-[52px] font-black leading-[1.02]" style={HF}>
                {visible ? <>Voici ton SaaS : <span className="fx-texte">{liste[choix].nom}</span></> : "Tes SaaS à succès…"}
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-[16px] text-ink-soft">Son nom, ses chiffres, ce qu'il fait. Bingoo! va construire ta version, à ton nom, avec ton design.</p>
            </div>
            <Vedette s={liste[choix]} visible={visible} onConstruire={() => construire(liste[choix])} />
            {liste.length > 1 && (
              <div className="mt-12">
                <p className="text-center text-[14px] font-semibold text-ink-soft">Tu préfères un autre ? Clique dessus.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {liste.map((s, i) => i === choix ? null : (
                    <button key={s.domaine} onClick={() => setChoix(i)} className="fx-spot rounded-2xl border border-line bg-white p-4 text-left transition-all duration-700 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(21,23,42,.45)]"
                      style={{ filter: visible ? "blur(0)" : "blur(9px)", transitionDelay: `${300 + i * 140}ms` }}>
                      <div className="flex items-center gap-2.5">
                        <CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="h-9 w-9" />
                        <div className="min-w-0"><p className="truncate font-bold text-[14.5px]">{s.nom}</p><p className="truncate text-[12px] text-ink-faint">{s.categorie}</p></div>
                      </div>
                      <p className="mt-2.5 text-[13px] text-ink-soft"><b className="text-ink tnum">{dollar(s.mrr)}</b> par mois, vérifié</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Decor() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden style={{ WebkitMaskImage: "radial-gradient(ellipse at 50% 30%, #000 30%, transparent 75%)", maskImage: "radial-gradient(ellipse at 50% 30%, #000 30%, transparent 75%)" }}>
      <div className="fx-grille" />
      <span className="fx-aurore h-[320px] w-[320px] bg-[#D9F96B] left-[12%] top-10" />
      <span className="fx-aurore h-[300px] w-[300px] bg-[#9B6BFF] right-[10%] top-40" style={{ animationDelay: "-6s" }} />
    </div>
  );
}

// Le SaaS choisi, en grand : il sort du flou
function Vedette({ s, visible, onConstruire }) {
  return (
    <div className="mx-auto mt-10 max-w-3xl fx-halo rounded-[28px]">
      <div className="rounded-[28px] bg-white p-6 sm:p-8 transition-all duration-[1400ms] ease-out" style={{ filter: visible ? "blur(0)" : "blur(14px)", transform: visible ? "scale(1)" : "scale(.97)" }}>
        <div className="flex flex-wrap items-start gap-4">
          <CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="h-16 w-16" pad="p-2" />
          <div className="min-w-0 flex-1">
            <p className="text-[28px] sm:text-[34px] font-black leading-tight" style={HF}>{s.nom}</p>
            <p className="text-[14px] text-ink-faint">{s.categorie} · <a href={`https://${s.domaine}`} target="_blank" rel="noreferrer" className="hover:underline">{s.domaine}</a></p>
          </div>
          <div className="text-right">
            <p className="text-[30px] font-black leading-none tnum" style={HF}>{dollar(s.mrr)}</p>
            <p className="mt-1 text-[12.5px] text-ink-faint">par mois, revenu vérifié</p>
          </div>
        </div>
        <p className="mt-5 text-[16px] leading-relaxed text-ink-soft">{resumeFr(s)}</p>
        {s.pourquoi?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">{s.pourquoi.slice(0, 3).map((p) => <span key={p} className="rounded-full bg-paper px-3 py-1.5 text-[13px] font-semibold text-ink-soft">{p}</span>)}</div>
        )}
        <button onClick={onConstruire} disabled={!visible} className="fx-brille mt-7 w-full rounded-2xl bg-accent py-4 text-[17px] font-bold text-white hover:bg-accent-dark disabled:opacity-60">Construire ma version de {s.nom}</button>
        <p className="mt-3 text-center text-[12.5px] text-ink-faint">Les mêmes fonctionnalités, avec ton nom, tes mots et ton design. Jamais sa marque ni ses textes.</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- L'atelier, comme Lovable : la conversation à gauche, le SaaS qui se construit à droite.
// Une fois en ligne, le créateur demande ses changements dans la conversation et les voit apparaître dans l'aperçu.
const LECTURE = (nom) => [`Analyse des pages publiques de ${nom}`, "Lecture des sources et préparation de la fiche produit"];
// Ce que Bingoo! a réellement décidé pour ta version, présenté comme sa réflexion (questions qu'il se pose, puis sa réponse)
function penseDe(p) {
  if (!p || p.type === "site") return null;
  const l = [];
  if (p.cible) l.push({ q: "Qui paie déjà pour ce genre d'outil ?", r: [p.cible] });
  if (p.probleme) l.push({ q: "Quel problème il règle vraiment ?", r: [p.probleme] });
  const eq = (p.equivalences ?? []).slice(0, 4).map((x) => x.chez_toi).filter(Boolean);
  if (eq.length) l.push({ q: "Qu'est-ce que ta version doit savoir faire ?", r: eq });
  const di = (p.differences ?? []).slice(0, 3).map((x) => x.angle).filter(Boolean);
  if (di.length) l.push({ q: "Comment tu te démarques ?", r: di });
  const fo = (p.formules ?? []).slice(0, 3).filter((x) => x?.nom).map((x) => `${x.nom}${x.prix ? ` · ${x.prix} €/mois` : ""}`);
  if (fo.length) l.push({ q: "À quel prix le vendre ?", r: fo });
  const mv = (p.mvp ?? []).slice(0, 3).map((x) => x.fonction).filter(Boolean);
  if (mv.length) l.push({ q: "Par quoi je commence ?", r: mv });
  return l.length ? l : null;
}
function Reflexion({ pense, enCours }) {
  const [n, setN] = useState(enCours ? 1 : pense.length);
  useEffect(() => { if (n >= pense.length) return; const t = setTimeout(() => setN((x) => x + 1), 2200); return () => clearTimeout(t); }, [n, pense.length]);
  return (
    <div className="mt-3 space-y-3 border-l-2 border-[#F3D3C2] pl-3.5">
      {pense.slice(0, n).map((x, i) => (
        <div key={i} className="rise">
          <p className="text-[13px] font-semibold text-ink">{x.q}</p>
          <ul className="mt-1 space-y-0.5 text-[13px] text-ink-soft">{x.r.map((t, k) => <li key={k} className="flex gap-1.5"><span className="text-[#1765E8]">→</span><span>{t}</span></li>)}</ul>
        </div>
      ))}
      {n < pense.length && <p className="flex items-center gap-2 text-[12.5px] text-ink-faint"><span className="h-1.5 w-1.5 rounded-full bg-[#1765E8] pulse-dot" />Je réfléchis…</p>}
    </div>
  );
}
const IDEES_SAAS = ["Ajoute une page de tarifs", "Ajoute un tableau de bord de mes ventes", "Ajoute une page d'aide pour mes clients", "Ajoute un export CSV", "Change les couleurs"];
// 4 déc. 2026 (Jean : « l'atelier fort inspiré d'Elementor ») : panneau d'éléments ; un clic prépare la demande
// d'ajout (rien n'est envoyé sans le bouton, une modification n'est jamais dépensée par erreur)
const ELEMENTS = [
  ["Titre", "M5 5h14M12 5v14", "Ajoute un grand titre"], ["Texte", "M5 7h14M5 12h14M5 17h9", "Ajoute un paragraphe de texte"],
  ["Bouton", "M4 9h16v6H4zM9 12h6", "Ajoute un bouton"], ["Image", "M4 5h16v14H4zM4 15l5-5 5 5 3-3 3 3", "Ajoute une image"],
  ["À propos", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6", "Ajoute une section à propos"], ["Services", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", "Ajoute une section de services"],
  ["Tarifs", "M12 3v18M16 7H10a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H7", "Ajoute une section de tarifs"], ["Questions", "M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 1.7M12 17h.01", "Ajoute une section de questions fréquentes"],
  ["Avis clients", "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z", "Ajoute une section d'avis clients"], ["Chiffres", "M4 20V10M10 20V4M16 20v-7M22 20H2", "Ajoute une section de chiffres clés"],
  ["Galerie", "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z", "Ajoute une galerie"], ["Équipe", "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a3 3 0 1 0 0-6M3 20c1-3.5 3.5-5 6-5s5 1.5 6 5M15 15c2.5 0 5 1.5 6 5", "Ajoute une section équipe"],
  ["Horaires", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2", "Ajoute les horaires d'ouverture"], ["Contact", "M4 6h16v12H4zM4 7l8 6 8-6", "Ajoute une section contact"],
  ["Carte", "M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "Ajoute une carte avec notre adresse"], ["Nouvelle page", "M6 3h9l5 5v13H6zM14 3v6h6M12 12v6M9 15h6", "Ajoute une nouvelle page "],
];
const STYLE_SOMBRE = `.atelier-sombre{background:#1C1D20!important}
.atelier-sombre .at-panneau{background:#26282C!important;border-color:#34373C!important}
.atelier-sombre .at-panneau .bg-white,.atelier-sombre .at-barre .bg-white{background:#2F3236!important}
.atelier-sombre .at-panneau .text-ink,.atelier-sombre .at-barre .text-ink{color:#ECECEC!important}
.atelier-sombre .at-panneau .text-ink-soft,.atelier-sombre .at-barre .text-ink-soft{color:#B9BCC2!important}
.atelier-sombre .at-panneau .text-ink-faint,.atelier-sombre .at-barre .text-ink-faint{color:#8B8F96!important}
.atelier-sombre .at-panneau .border-line,.atelier-sombre .at-barre .border-line{border-color:#3A3D42!important}
.atelier-sombre .at-panneau [class*="bg-[#F"],.atelier-sombre .at-panneau [class*="bg-[#E"],.atelier-sombre .at-barre [class*="bg-[#F"]{background:#34373C!important}
.atelier-sombre .at-panneau textarea,.atelier-sombre .at-panneau select,.atelier-sombre .at-panneau input{color:#ECECEC!important;background-color:transparent}
.atelier-sombre .at-panneau select{background:#2F3236!important}
.atelier-sombre .at-panneau,.atelier-sombre .at-panneau p,.atelier-sombre .at-panneau li,.atelier-sombre .at-panneau span{color:#E2E3E6}
.atelier-sombre .at-panneau .bg-ink{background:#ECECEC!important;color:#1C1D20!important}
.atelier-sombre .at-panneau .bg-ink svg{color:#1C1D20}
.atelier-sombre .at-cadre{border-color:#34373C!important;box-shadow:0 30px 80px -40px rgba(0,0,0,.8)!important}`;
const IDEES_SITE = ["Change la couleur du site", "Rends l'accroche plus chaleureuse", "Ajoute une question sur les délais", "Mets mes tarifs à jour", "Ajoute une section à propos"];
// Un vrai problème trouvé par le robot (journal de vérification) : pastille orange, pas une coche verte
const Alerte = () => <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[#FDECD8] text-[11px] font-black text-[#0F4FC0]">!</span>;
const Coche = ({ ok }) => ok
  ? <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-good/15 text-good"><svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>
  : <span className="h-[18px] w-[18px] shrink-0 animate-spin rounded-full border-2 border-line border-t-[#1765E8]" />;

export function Chantier({ ws, nav, init, atelier = false, reportKey }) {
  const chantierSlot=slot(CLE_CHANTIER,reportKey);
  const c = init ?? chantierDe(ws,reportKey) ?? {};
  // En mode Atelier, l'état transmis par Mon SaaS est la source de vérité.
  // Ne jamais réutiliser un ancien chantier stocké localement : il provoquait un flash
  // de l'ancien projet (ex. immobilier) avant l'ouverture du nouveau site.
  const appInitiale = atelier ? (init?.app ?? c.app) : c.app;
  const projetInitial = atelier ? (init?.projet ?? c.projet) : c.projet;
  const pretDeja = atelier && appInitiale?.statut === "pret" && appInitiale?.spec?.ecrans?.length > 0;
  const [etape, setEtape] = useState(pretDeja ? 5 : 0);
  const [projet, setProjet] = useState(projetInitial ?? null);
  const [app, setApp] = useState(pretDeja ? appInitiale : null);
  // Atelier : l'état complet de l'app (dont la modification en attente de test) est relu à l'ouverture ;
  // sans ça, une modification validée restait « en test » pour toujours (le robot de vérification ne démarrait pas)
  useEffect(() => {
    if (!atelier || !c.app?.id) return;
    supabase.from("saas_apps").select("id, slug, statut, etape, erreur, spec, brouillon, domaine, domaine_statut, version, verif, publie, publie_at").eq("id", c.app.id).maybeSingle().then(({ data }) => { if (data) setApp((x) => ({ ...(x ?? {}), ...data })); });
  }, [atelier, c.app?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [erreur, setErreur] = useState(null);
  const [essai, setEssai] = useState(0);
  const [envoyerMemoire] = useState(fileMemoire);
  const [echanges, setEchanges] = useState([]); // modifications demandées après la mise en ligne
  const parcours = useMemo(() => parcoursMingoo(), []);
  const [relaisMingoo, setRelaisMingoo] = useState(() => parcours?.idee ? parcours : null);
  const arriveeFraiche = !atelier || (parcours?.etape === "studio-pret" && parcours?.app_id === c.app?.id);
  const contexteProjetMingoo = useMemo(() => {
    if (!relaisMingoo?.idee) return null;
    const reponses = Array.isArray(relaisMingoo.reponses) ? relaisMingoo.reponses.slice(0, 8).map((x) => ({ q: String(x?.q ?? "").slice(0, 120), r: String(x?.r ?? "").slice(0, 240) })).filter((x) => x.r) : [];
    const decisions = (Array.isArray(relaisMingoo.decisions) ? relaisMingoo.decisions : []).slice(-5).map((x) => ({ demande: String(x?.demande ?? "").slice(0, 300), resultat: String(x?.resultat ?? "").slice(0, 500), type: String(x?.type ?? "modification"), ecran: String(x?.ecran ?? "").slice(0, 80), version: Number.isInteger(x?.version) ? x.version : null, versionAvant: Number.isInteger(x?.versionAvant) ? x.versionAvant : null, direction: x?.direction === true })).filter((x) => x.demande || x.resultat);
    const preferencesVisuelles = (Array.isArray(relaisMingoo.preferencesVisuelles) ? relaisMingoo.preferencesVisuelles : []).map(String).slice(-6);
    return { idee: String(relaisMingoo.idee).slice(0, 600), type: String(relaisMingoo.type ?? "").slice(0, 40), nom: String(relaisMingoo.nom ?? "").slice(0, 100), reponses, decisions, preferencesVisuelles };
  }, [relaisMingoo]);
  // Demande préparée ailleurs (la mise à jour du mois, page Mon site) : pré-remplie une fois, jamais envoyée sans le membre
  const [demande, setDemande] = useState(() => { try { const t = sessionStorage.getItem("bingoo-demande") ?? ""; sessionStorage.removeItem("bingoo-demande"); return t; } catch { return ""; } });
  const [ecran, setEcran] = useState("");
  const [occupe, setOccupe] = useState(false), [modifEtape, setModifEtape] = useState("");
  // Un seul onglet écrit à la fois : un geste fait pendant qu'une demande à Mingoo s'applique attend qu'elle finisse, puis part
  // de la version qu'elle a produite (sinon le moteur le refuserait comme s'il venait d'un autre onglet)
  const occupeRef = useRef(false), versionRef = useRef(null), fileGestes = useRef(Promise.resolve());
  useEffect(() => { occupeRef.current = occupe; }, [occupe]);
  useEffect(() => { if (Number.isInteger(app?.version)) versionRef.current = app.version; }, [app?.version]);
  const attendreLibre = async () => { for (let k = 0; k < 240 && occupeRef.current; k++) await new Promise((r) => setTimeout(r, 250)); };
  const enFile = (f) => { const p = fileGestes.current.then(async () => { await attendreLibre(); return f(); }); fileGestes.current = p.catch(() => null); return p; };
  const [vue, setVue] = useState("ordi");
  const [panneau, setPanneau] = useState("chat"); // atelier : "chat" | "elements"
  const [chercheEl, setChercheEl] = useState("");
  const [cle, setCle] = useState(0);
  // Outils de l'atelier : modifier un texte en cliquant dessus, pointer un élément, joindre des images, revenir en arrière
  const [outil, setOutil] = useState(null); // null | "texte" | "pointer" | "commenter" | "sections" | "image" | "police"
  const imageVisee = useRef(null), fichierImage = useRef(null), echangeRef = useRef(null);
  const [echangeDe, setEchangeDe] = useState(null); // { src, description } : l'image à échanger, en attente de la seconde
  const [imageCible, setImageCible] = useState(null);
  const [polices, setPolices] = useState(null); // { titres, texte } en cours d'essai
  const [couleurEssai, setCouleurEssai] = useState(null); // couleur principale en cours d'essai (#rrggbb)
  const [element, setElement] = useState(null); // { description, ecran }
  const [jointes, setJointes] = useState([]); // [{ url, nom }]
  const [envoiImage, setEnvoiImage] = useState(false);
  const [versions, setVersions] = useState(null);
  // File de demandes : écrites pendant que Mingoo travaille, lancées une par une dès qu'il est libre
  const [file, setFile] = useState([]);
  const [modePlan, setModePlan] = useState(false);
  const [commentaires, setCommentaires] = useState([]); // remarques épinglées sur l'aperçu
  const [remarque, setRemarque] = useState(""); // mode plan : Bingoo! montre son plan avant de toucher au SaaS
  const sauverRetouche = useRef(0);
  const cadreRef = useRef(null), fichierRef = useRef(null), saisieRef = useRef(null), selectionRef = useRef(null);
  // Commandes sans IA : la dernière cible (pour « mets-le aussi en gras »), et l'historique annuler / rétablir de l'atelier
  const derniereCible = useRef(null), pileAnnuler = useRef([]), pileRetablir = useRef([]), coordRef = useRef({}), attenteRef = useRef(null), sujetRef = useRef(null), videoMemoRef = useRef({}), logoEspaceRef = useRef(undefined), saasMemoRef = useRef(null), relaisRef = useRef(null);
  // Ce que le membre a consommé : modifications du mois, crédits, part de son IA du mois
  const [conso, setConso] = useState(null);
  const majConso = () => { if (!ws?.id) return; Promise.all([fn("r/limites", { workspace_id: ws.id }), fn("r/credits", { workspace_id: ws.id })]).then(([l, c]) => setConso({ mod: l?.mois?.modifier, retouches: l?.mois?.retouches, ia: l?.ia?.pct ?? 0, repart: l?.repart, credits: c?.solde ?? 0 })).catch(() => {}); };
  useEffect(() => { majConso(); }, [ws?.id, echanges.length, occupe]); // eslint-disable-line react-hooks/exhaustive-deps
  const lance = useRef(false);
  const parCredits = useRef(false); // l'utilisateur a accepté de payer ce SaaS supplémentaire en crédits
  // 3 questions avant de construire (facultatives) : le SaaS devient le sien, pas un SaaS généré
  // Idée libre : le nom et la cible viennent déjà de l'aperçu validé, pas de questions en plus
  const [questions, setQuestions] = useState(() => !(atelier || pretDeja || c.projet?.id || c.idee));
  // Réponses gardées dans le navigateur : elles survivent à un rechargement ou à un retour de paiement
  const cleRep = slot("bingoo-reponses-" + (c.domaine ?? ""),reportKey);
  // L'idée écrite sur la page d'accueil devient « ce que je veux faire mieux » (modifiable)
  const [rep, setRepEtat] = useState(() => ({ nom: "", clients: "", mieux: (lire(slot("bingoo-idee",reportKey))?.texte ?? "").slice(0, 300), ...(lire(cleRep) ?? {}) }));
  const setRep = (x) => { setRepEtat(x); ecrire(cleRep, x); };
  const angle = useRef((() => { const r0 = lire("bingoo-reponses-" + (c.domaine ?? "")); return r0?.angle ?? null; })());
  const fil = useRef(null);

  useEffect(() => {
    if (questions) return;
    if (lance.current) return; lance.current = true;
    let vivant = true;
    if (pretDeja) return () => { vivant = false; lance.current = false; };
    (async () => {
      try {
        let p = projet;
        if (atelier && !p?.id) throw new Error("Ton SaaS est introuvable.");
        if (!p?.id) {
          const { data: deja } = c.idee ? {data:null} : await supabase.from("saas_projets").select("id, data, statut").eq("workspace_id", ws.id).eq("data->inspire->>domaine", c.domaine).eq("statut", "pret").order("at", { ascending: false }).limit(1);
          // Un projet déjà prêt n'est repris que s'il porte le nom choisi (sinon on prépare celui que le membre vient de nommer)
          const voulu = (rep.nom ?? "").trim();
          if (!c.idee && deja?.[0] && (!voulu || deja[0].data?.nom === voulu)) p = { id: deja[0].id, ...deja[0].data };
          else {
            // Idée libre (page d'accueil) : le projet part de l'idée et de l'aperçu validé, sans SaaS d'origine
            const lance0 = c.idee
              ? await prepareOnce(localStorage,reportKey,ws.id,c.ideeTexte,()=>fn("r/saas-lancer-idee", { workspace_id: ws.id, texte: c.ideeTexte, type: c.type ?? "saas", reponses: c.reponses ?? [], apercu: c.apercu, nom: (rep.nom ?? "").trim() || c.apercu?.nom || null, source: c.source ?? null }))
              : await fn("r/saas-lancer", { workspace_id: ws.id, domaine: c.domaine, angle: angle.current, nom: (rep.nom ?? "").trim() || null, modele: c.modele ?? null, couleur: c.couleur ?? null, allure: c.allure ?? null, source: c.source ?? null });
            if(!vivant)return;
            // Mode secours (IA en panne) : le site est déjà construit à partir de son modèle, on ouvre l'atelier
            if (lance0?.direct && lance0.app_id) { localStorage.removeItem(chantierSlot); try { localStorage.setItem("bingoo-rejouer-" + lance0.slug, String(Date.now())); } catch { /* stockage indisponible */ } choisirProjet(ws.id, lance0.app_id); nav("/explorer/atelier"); return; }
            const { id } = lance0;
            setEtape(0);
            const finPreparation = Date.now() + 38 * 60_000;
            let intervalle = 3500;
            while (Date.now() < finPreparation && vivant) {
              await attendre(intervalle);
              if (!vivant) return;
              const { data, error: lectureProjet } = await supabase.from("saas_projets").select("data, statut, erreur").eq("workspace_id",ws.id).eq("id", id).maybeSingle();
              if(!vivant)return;
              if(lectureProjet)throw new Error("Suivi momentanément indisponible. Relance le suivi pour retrouver le même projet.");
              if (data?.statut === "pret") { p = { ...data.data, id }; break; }
              if (data?.statut === "en_cours") setEtape(1);
              intervalle = data?.statut === "attente_analyse" ? 12_000 : 3500;
              if (data?.statut === "erreur") {
                // Une erreur confirmée est terminale. Une absence de réponse ne l'est pas.
                const current=lire(chantierSlot);
                if(reportKey&&current?.preparationId===id&&!current.projet?.id)ecrire(chantierSlot,{...current,preparationId:null});
                throw new Error(data.erreur || "La préparation a échoué.");
              }
            }
            if (!p) throw new Error("La préparation prend plus de temps que prévu. Tu peux revenir la consulter.");
          }
          if (!vivant) return;
          const garde = { id: p.id, nom: p.nom, pitch: p.pitch, cible: p.cible, pense: penseDe(p) };
          setProjet(garde); if (!atelier) ecrire(chantierSlot, { ...c, ws: ws.id, projet: garde });
        }
        setEtape(2);
        const { data: ex, error: lectureApp } = await supabase.from("saas_apps").select("statut").eq("projet_id", p.id).maybeSingle();
        if(!vivant)return;
        if(lectureApp)throw new Error("Impossible de vérifier la construction existante. Réessaie dans un instant.");
        if (!atelier && (!ex || ex.statut === "erreur")) await fn("r/saas-construire", { workspace_id: ws.id, projet_id: p.id, ...(parCredits.current ? { credits: true } : {}) });
        // La construction finie, Bingoo! teste et corrige avant de dire « prêt » (boucle de vérification, 20 minutes au plus ici ;
        // au-delà, elle continue côté serveur et le SaaS reste en ligne)
        let debutVerif = null;
        for (let i = 0; i < 640 && vivant; i++) {
          await attendre(3000);
          const { data } = await supabase.from("saas_apps").select("id, slug, statut, etape, erreur, spec, brouillon, domaine, domaine_statut, version, verif, publie, publie_at, maj").eq("projet_id", p.id).maybeSingle();
          if (!data) continue;
          setApp(data);
          // Le projet qu'on vient de construire devient celui de l'atelier et de « Mes projets » (même s'il en existe d'autres)
          if (!atelier && lireProjetChoisi(ws.id) !== data.id) choisirProjet(ws.id, data.id);
          if (/Vérif/i.test(data.etape ?? "")) setEtape(3);
          if (data.statut === "pret" && data.spec?.ecrans?.length) {
            // Mise en ligne toute fraîche, vérification pas encore posée : on attend un peu (jamais « prêt » sans test)
            if (!data.verif?.phase && Date.now() - new Date(data.maj ?? 0).getTime() < 90_000) continue;
            if (data.verif?.phase === "en_cours") { debutVerif ??= Date.now(); if (Date.now() - debutVerif < 20 * 60e3) { setEtape(3); continue; } }
            memoriserMingoo({ idee: c.ideeTexte ?? parcours?.idee, type: data.spec?.type ?? c.type ?? parcours?.type, nom: data.spec?.nom ?? c.apercu?.nom ?? parcours?.nom, app_id: data.id, etape: "studio-pret", prochaine: "améliorer le projet avec l'utilisateur" });
            setRelaisMingoo(parcoursMingoo());
            setEtape(5); return;
          }
          if (data.statut === "erreur") throw new Error(data.erreur || "La construction a échoué.");
        }
        if (vivant) throw new Error("C'est plus long que prévu.");
      } catch (e) {
        // Projet d'un autre espace (ancien chantier resté dans le navigateur) : on le prépare de nouveau pour ce compte
        if (vivant && !atelier && /Projet introuvable/i.test(e.message ?? "") && projet?.id) { ecrire(chantierSlot, { ...c, ws: ws.id, projet: null }); setProjet(null); lance.current = false; setEssai((x) => x + 1); return; }
        if (vivant) setErreur(e.message);
      }
    })();
    return () => { vivant = false; lance.current = false; };
  }, [essai, questions]); // eslint-disable-line react-hooks/exhaustive-deps

  const spec = app?.spec?.ecrans?.length ? app.spec : app?.brouillon;
  const estSite = spec?.type === "site" || c.type === "site";
  // Moteur central : actif seulement sur les sites marqués (activation par projet avant la mise en production)
  const central = estSite && moteurCentral(spec);
  // 3 déc. 2026 : l'atelier disait « Je modifie ton SaaS » pour un site ; chaque texte suit le type du projet
  const quoiProjet = estSite ? "ton site" : ({ outil: "ton outil", app: "ton app", blog: "ton blog" })[spec?.type ?? c.type] ?? "ton SaaS";
  // 29 nov. 2026 : le temps de construction réel (construction + tests), médiane des 30 derniers jours, par type
  const [durees, setDurees] = useState(null);
  useEffect(() => { supabase.rpc("duree_construction").then(({ data }) => setDurees(data ?? null), () => {}); }, []);
  const typeProjet = spec?.type ?? c.type ?? "saas";
  const duree = durees?.[typeProjet]?.mediane_s;
  const dureeTexte = duree == null ? null : duree < 90 ? `≈ ${Math.max(1, Math.round(duree / 60)) === 1 && duree < 60 ? "moins d'1 min" : "1 min"}` : `≈ ${Math.round(duree / 60)} min`;
  const estApp = !!spec?.mobile || c.type === "app";
  // App mobile : l'aperçu s'ouvre sur la vue téléphone
  useEffect(() => { if (estApp) setVue("tel"); }, [estApp]); // eslint-disable-line react-hooks/exhaustive-deps
  const ecrans = (spec?.ecrans ?? []).filter((e) => !e.public);
  const ecrits = (() => { const m = /\((\d+)\/(\d+)\)/.exec(app?.etape ?? ""); return m ? Number(m[1]) : etape >= 3 ? ecrans.length : 0; })();
  const couleur = spec?.couleur ?? "#1765E8";
  const nom = projet?.nom ?? spec?.nom ?? null;
  const fini = etape >= 5;
  // Studio (10 déc. 2026) : la mise en page pro (navigation à gauche avec Mingoo, canevas, propriétés à droite, historique
  // en bandeau) pour les sites au moteur central, sur grand écran. Ailleurs, l'atelier reste celui d'avant.
  const [grandEcran, setGrandEcran] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(min-width: 1024px)").matches);
  useEffect(() => { const m = window.matchMedia?.("(min-width: 1024px)"); if (!m) return; const f = () => setGrandEcran(m.matches); m.addEventListener?.("change", f); return () => m.removeEventListener?.("change", f); }, []);
  // Une seule interface : le Studio reste la coque du site pendant la construction puis l'édition.
  // Les outils restent verrouillés par « fini », mais l'ancien Atelier ne doit jamais réapparaître entre les deux.
  const studio = atelier && !!app && grandEcran;
  const [pageActive, setPageActive] = useState("accueil");
  const [arbre, setArbre] = useState(null);
  const actionsStudio = useRef({});
  const lien = app?.slug ? lienApp(app.slug, app.domaine_statut === "ok" ? app.domaine : null) : "";
  // L'aperçu passe toujours par Bingoo! (même avec un nom de domaine) : les outils de l'atelier ne parlent qu'à Bingoo!
  const lienApercu = app?.slug ? lienApp(app.slug, null) : "";
  const pct = fini ? 100 : Math.min(96, [8, 24, 40, 86, 94][etape] + (etape === 2 && ecrans.length ? (ecrits / ecrans.length) * 44 : 0));
  useEffect(() => { fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: "smooth" }); });

  // L'aperçu reçoit l'outil choisi (à chaque changement et à chaque rechargement), et les remarques épinglées
  const pousserEpingles = (l = commentaires) => { try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-epingles", liste: l.map((c, i) => ({ n: i + 1, chemin: c.chemin, ecran: c.ecran, texte: c.texte })) }, "*"); } catch (_) { /* aperçu pas prêt */ } };
  const pousserOutil = (m = outil) => { try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-mode", mode: m === "police" ? null : m, studio }, "*"); } catch (_) { /* aperçu pas prêt */ } pousserEpingles(); };
  useEffect(() => { if (fini && app?.id) fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "commentaires" }).then((l) => setCommentaires(Array.isArray(l) ? l : []), () => null); }, [fini, app?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { pousserEpingles(); }, [commentaires]); // eslint-disable-line react-hooks/exhaustive-deps
  // Les remarques s'enregistrent une par une (jamais deux écritures en même temps, sinon l'une effacerait l'autre)
  const chaineRemarques = useRef(Promise.resolve());
  const [remarqueEnvoi, setRemarqueEnvoi] = useState(0);
  const enSerie = (f) => { setRemarqueEnvoi((n) => n + 1); const p = chaineRemarques.current.then(f).finally(() => setRemarqueEnvoi((n) => n - 1)); chaineRemarques.current = p.catch(() => null); return p; };
  const epingler = () => {
    const t = remarque.trim(); if (t.length < 2 || !element?.chemin) return;
    const c = { texte: t, chemin: element.chemin, ecran: element.ecran, signe: element.signe, element: element.description };
    // Affichée tout de suite (pastille comprise), enregistrée derrière
    setCommentaires((l) => [...l, { ...c, id: "tmp" + Date.now() }]); setRemarque(""); deselectionner();
    enSerie(async () => { try { setCommentaires(await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "commentaires", action: "ajouter", commentaire: c })); } catch (x) { setEchanges((l) => [...l, { moi: "Épingler une remarque", etat: "ko", erreur: x.message }]); } });
  };
  const retirerRemarques = (ids) => enSerie(async () => { try { setCommentaires(await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "commentaires", action: "retirer", ids })); } catch (_) { /* rien */ } });
  // Toutes les remarques en une seule demande : Bingoo! les traite une par une, puis elles sont décrochées
  const traiterRemarques = () => {
    if (!commentaires.length || remarqueEnvoi > 0) return;
    const t = `Traite ces remarques que j'ai épinglées sur la page, une par une :\n${commentaires.map((c, i) => `${i + 1}. Sur ${c.element || "l'élément épinglé"} : ${c.texte}`).join("\n")}`;
    const ecr = [...new Set(commentaires.map((c) => c.ecran))]; const seul = ecr.length === 1 && !ecr[0].startsWith("_") ? ecr[0] : "";
    envoyer(t, seul); retirerRemarques(commentaires.map((c) => c.id));
  };
  useEffect(() => { pousserOutil(); }, [outil, cle]); // eslint-disable-line react-hooks/exhaustive-deps
  // Sortie de l'outil Police sans garder : l'essai est retiré de l'aperçu
  useEffect(() => { if (outil !== "police" && (polices || couleurEssai)) { setPolices(null); setCouleurEssai(null); setCle((k) => k + 1); } }, [outil]); // eslint-disable-line react-hooks/exhaustive-deps
  const recharger = async () => {
    // Un refresh de l'aperçu ne doit pas faire perdre le contexte de travail.
    if (element?.bx) { selectionRef.current = element.bx; aReselectionner.current = element.bx; }
    const { data } = await supabase.from("saas_apps").select("id, slug, statut, etape, erreur, spec, brouillon, domaine, domaine_statut, version, verif, publie, publie_at").eq("id", app.id).maybeSingle();
    if (data) setApp(data); setCle((k) => k + 1);
  };
  // Messages de l'aperçu : un texte modifié sur place, ou un élément pointé
  useEffect(() => {
    // Geste manuel sur un site : les opérations du moteur central, envoyées comme celles du chat (même historique, même
    // annulation, même contrôle de version) ; seul le décompte reste celui d'une retouche
    const gesteManuel = (ops, libelle, n, versionAvant, cleGeste) => enFile(async () => {
      setEchanges((l) => l.map((x, k) => (k === n ? { ...x, etat: "encours-sansia" } : x)));
      try {
        const res = await fnAtelier({ workspace_id: ws.id, app_id: app.id, quoi: "commandes", ops, source: "manuel", cle_geste: String(cleGeste ?? "").slice(0, 40), version_attendue: versionRef.current ?? app.version ?? 0 }, { attente: (x) => setEchanges((l) => l.map((y, k) => (k === n ? { ...y, etat: "encours-sansia", info: x ? "Connexion perdue : ta modification est gardée et repart dès que le réseau revient." : undefined } : y))) });
        const faits = res.faits?.length ? res.faits : [libelle];
        if (Number.isInteger(res.version)) versionRef.current = res.version;
        pileAnnuler.current.push({ avant: res.version_avant, apres: res.version, version_avant: res.version_avant, faits, texte: libelle, ops, cle: null, candidats: [], operation: res.operation ?? null }); pileRetablir.current = [];
        setEchanges((l) => l.map((x, k) => (k === n ? { ...x, etat: "ok", faits, versionAvant: res.version_avant ?? versionAvant, sansIA: true, annulable: true } : x))); majConso(); await recharger();
      } catch (x) { setEchanges((l) => l.map((y, k) => (k === n ? { ...y, etat: "ko", erreur: x.message } : y))); setCle((k) => k + 1); }
    });
    const ecoute = async (e) => {
      if (e.source !== cadreRef.current?.contentWindow) return;
      const d = e.data ?? {};
      if (d.type === "bingoo-atelier-pret") { pousserOutil(); if (!aReselectionner.current && selectionRef.current) aReselectionner.current = selectionRef.current; if (aReselectionner.current) { const bx = aReselectionner.current; aReselectionner.current = null; setTimeout(() => { try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-choisir", bx }, "*"); } catch (_) { /* aperçu fermé */ } }, 150); } return; }
      if (d.type === "bingoo-atelier-element") {
        // Site construit par Bingoo! et élément identifié : ses réglages viennent des règles du moteur central (et d'une
        // ancienne retouche par chemin s'il en a une, qui sera retirée à la prochaine retouche)
        const bx = central && typeof d.bx === "string" && /^[a-z0-9]{1,20}$/.test(d.bx) ? d.bx : null, ancienne = d.retouche && Object.keys(d.retouche).length ? d.retouche : null;
        const regle = bx && central ? (spec?.site?.styles ?? []).find((x) => x?.bx === bx && (x.media ?? "tout") === "tout")?.css ?? {} : null;
        const depuisRegle = regle ? { ...(regle.couleur ? { couleur: regle.couleur } : {}), ...(regle.fond ? { fond: regle.fond } : {}), ...(Number(regle.poids) >= 700 ? { gras: true } : {}), ...(regle.cache ? { cache: true } : {}), ...(regle.cadrage ? { cadre: regle.cadrage } : {}) } : null;
        const pageSelection = d.page ?? "accueil";
        const sectionsSelection = pageSelection === "accueil" ? spec?.site?.page?.sections ?? [] : (spec?.site?.pages ?? []).find((x) => x.slug === pageSelection)?.sections ?? [];
        const sectionIndex = d.section ? sectionsSelection.findIndex((x) => x.id === d.section) : -1;
        selectionRef.current = d.bx ?? selectionRef.current; setElement({ description: String(d.description ?? "").slice(0, 300), ecran: String(d.ecran ?? ""), chemin: String(d.chemin ?? ""), signe: String(d.signe ?? ""), texte: !!d.texte, image: !!d.image, voisins: Number(d.voisins) || 1, couleur: d.couleur, fond: d.fond,
          bx, section: d.section ?? null, sectionIndex, sectionsOrdre: sectionsSelection.map((x) => String(x.id)).slice(0, 40), tag: d.tag ?? null, page: pageSelection, taille: Number(d.taille) || 16, regle: regle ?? {}, voisinAvant: d.voisinAvant ?? null, voisinApres: d.voisinApres ?? null, ancienne: !!(bx && central && ancienne),
          retouche: bx && central ? { ...(ancienne ?? {}), ...depuisRegle } : d.retouche ?? {} });
        return;
      }
      if (d.type === "bingoo-atelier-ordre" && app && Array.isArray(d.ordre)) {
        const n = echanges.length;
        setEchanges((l) => [...l, { moi: "Sections réordonnées", etat: "encours" }]);
        const avantOrdre = (spec?.site?.page?.sections ?? []).map((x) => x.id), opsO = central && avantOrdre.length ? opsOrdre(avantOrdre, d.ordre.map(String), "accueil", Object.fromEntries((spec?.site?.page?.sections ?? []).map((x) => [x.id, x.id]))) : null;
        if (opsO?.length) { await gesteManuel(opsO, "Sections réordonnées", n, app.version, "ordre"); return; }
        try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "sections-ordre", ordre: d.ordre.map(String).slice(0, 40) }); setEchanges((l) => l.map((x, k) => (k === n ? { ...x, etat: "ok", faits: ["ordre des sections enregistré"] } : x))); }
        catch (x) { setEchanges((l) => l.map((y, k) => (k === n ? { ...y, etat: "ko", erreur: x.message } : y))); setCle((k) => k + 1); }
        return;
      }
      // Image cliquée : un bandeau propose de choisir la photo (le navigateur n'ouvre le choix de fichier que sur un vrai clic)
      if (d.type === "bingoo-atelier-image" && app && d.src && echangeRef.current) { const a = echangeRef.current; if (String(d.src) !== a.src) { echangeRef.current = null; setEchangeDe(null); echangerImages(a.src, String(d.src)); } return; }
      if (d.type === "bingoo-atelier-image" && app && d.src) { imageVisee.current = String(d.src); setImageCible(String(d.description ?? "cette image").slice(0, 80)); if (d.double) setOutil("image"); return; }
      if (d.type === "bingoo-atelier-texte" && app) {
        const avant = String(d.avant ?? ""), apres = String(d.apres ?? "");
        const n = echanges.length, versionAvant = app.version;
        setEchanges((l) => [...l, { moi: `Texte : « ${avant.slice(0, 60)} » → « ${apres.slice(0, 60)} »`, etat: "encours" }]);
        // Site construit par Bingoo! : le texte modifié passe par le moteur central (même opération que « remplace … par … »)
        const opT = central && d.bx ? opTexte({ page: d.page, section: d.section, tag: d.tag, bx: d.bx, avant, apres }) : null;
        if (opT) { await gesteManuel([opT], `Texte : « ${avant.slice(0, 60)} » → « ${apres.slice(0, 60)} »`, n, versionAvant, d.bx); return; }
        try {
          const r = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "texte", avant, apres, ecran: d.ecran });
          if (r?.ok && r.n) { setEchanges((l) => l.map((x, k) => (k === n ? { ...x, etat: "ok", faits: ["texte modifié"], versionAvant } : x))); majConso(); await recharger(); }
          else { setEchanges((l) => l.filter((_, k) => k !== n)); envoyer(`Remplace le texte « ${avant} » par « ${apres} »`, String(d.ecran ?? "").startsWith("_") ? "" : d.ecran); }
        } catch (x) { setEchanges((l) => l.map((y, k) => (k === n ? { ...y, etat: "ko", erreur: x.message } : y))); }
      }
    };
    addEventListener("message", ecoute);
    return () => removeEventListener("message", ecoute);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // Revenir à la version d'avant une modification (ou à une version de l'historique)
  const restaurer = async (version) => {
    if (!app || occupe) return;
    setOccupe(true);
    try {
      const r = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "restaurer", version }); setVersions(null);
      const rendu = r?.rendue ? [r.rendue.credits ? `${r.rendue.credits} crédit${r.rendue.credits > 1 ? "s" : ""} rendu${r.rendue.credits > 1 ? "s" : ""}` : "", r.rendue.modifications ? `${r.rendue.modifications} modification${r.rendue.modifications > 1 ? "s" : ""} du mois rendue${r.rendue.modifications > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ") : "";
      setEchanges((l) => [...l, { moi: `Revenir à la version ${version}`, etat: "ok", faits: [`version ${version} remise en ligne`, ...(rendu ? [`${rendu} : tu ne paies jamais un résultat qui ne te convient pas`] : [])] }]);
      await recharger(); majConso();
    }
    catch (x) { setEchanges((l) => [...l, { moi: `Revenir à la version ${version}`, etat: "ko", erreur: x.message }]); }
    finally { setOccupe(false); }
  };
  // Nouveau design de Bingoo! (au clic, jamais sans prévenir) : l'ancien est gardé, « Revenir au design précédent » le rend
  const nouveauDesign = async () => {
    if (!app || occupe) return;
    setOccupe(true);
    try { const r = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "design-nouveau" }); setVersions(null); setEchanges((l) => [...l, { moi: "Appliquer le nouveau design", etat: "ok", faits: [r.saas ? "nouvel intérieur appliqué ; la page de présentation s'écrit (environ une minute), l'aperçu se met à jour tout seul. L'ancien design est gardé : Historique → Revenir au design précédent" : `nouveau design « ${r.style ?? ""} » (l'ancien est gardé : Historique → Revenir au design précédent)`] }]); await recharger(); if (r.saas) [60000, 120000].forEach((t) => setTimeout(() => recharger(), t)); }
    catch (x) { setEchanges((l) => [...l, { moi: "Appliquer le nouveau design", etat: "ko", erreur: x.message }]); }
    finally { setOccupe(false); }
  };
  // Retour au design précédent : l'apparence seule, les textes et prix modifiés depuis restent (un second clic annule)
  const revenirDesign = async () => {
    if (!app || occupe) return;
    setOccupe(true);
    try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "design-revenir" }); setVersions(null); setEchanges((l) => [...l, { moi: "Revenir au design précédent", etat: "ok", faits: ["design précédent remis en ligne (textes et prix inchangés)"] }]); await recharger(); }
    catch (x) { setEchanges((l) => [...l, { moi: "Revenir au design précédent", etat: "ko", erreur: x.message }]); }
    finally { setOccupe(false); }
  };
  const ouvrirHistorique = async () => { if (versions) { setVersions(null); return; } try { setVersions(await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "versions" })); } catch (_) { setVersions([]); } };

  // Outil Image : la photo choisie remplace celle cliquée dans l'aperçu (réduite à 2000 px)
  const remplacerImage = async (f) => {
    const avant = imageVisee.current; imageVisee.current = null;
    if (!f || !avant || !app) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { alert("Image PNG, JPG ou WebP seulement."); return; }
    const n = echanges.length;
    setEchanges((l) => [...l, { moi: `Image remplacée par « ${f.name.slice(0, 40)} »`, etat: "encours" }]);
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(f); });
      const k = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const { url } = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "image", image: c.toDataURL(f.type === "image/png" ? "image/png" : "image/jpeg", 0.88) });
      await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "image-remplacer", avant, url });
      setEchanges((l) => l.map((x, k2) => (k2 === n ? { ...x, etat: "ok", faits: ["image remplacée"] } : x))); majConso();
      await recharger(); setCle((k2) => k2 + 1);
    } catch (x) { setEchanges((l) => l.map((y, k2) => (k2 === n ? { ...y, etat: "ko", erreur: x.message } : y))); }
  };
  // Échanger deux images de la page : la première choisie, puis un clic sur la seconde
  const echangerImages = async (a, b) => {
    if (!app) return; const n = echanges.length;
    setEchanges((l) => [...l, { moi: "Échanger deux images", etat: "encours" }]);
    try {
      await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "image-echanger", a, b });
      setEchanges((l) => l.map((x, k) => (k === n ? { ...x, etat: "ok", faits: ["images échangées"] } : x))); majConso();
      await recharger(); setCle((k) => k + 1);
    } catch (x) { setEchanges((l) => l.map((y, k) => (k === n ? { ...y, etat: "ko", erreur: x.message } : y))); }
  };
  // Outil Police : essai en direct dans l'aperçu, puis enregistrement
  const essayerPolice = (p) => { setPolices(p); try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-police", ...p }, "*"); } catch (_) { /* aperçu pas prêt */ } };
  const essayerCouleur = (c) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return; setCouleurEssai(c); try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-couleur", couleur: c }, "*"); } catch (_) { /* aperçu pas prêt */ } };
  const enregistrerPolice = async () => {
    if ((!polices && !couleurEssai) || !app) return;
    const n = echanges.length;
    const dit = [polices && `Polices : ${polices.titres} pour les titres, ${polices.texte} pour le texte`, couleurEssai && `Couleur principale : ${couleurEssai}`].filter(Boolean).join(" · ");
    setEchanges((l) => [...l, { moi: dit, etat: "encours" }]);
    try {
      if (polices) await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "police", ...polices });
      if (couleurEssai) await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "couleur", couleur: couleurEssai });
      setEchanges((l) => l.map((x, k) => (k === n ? { ...x, etat: "ok", faits: ["style enregistré"] } : x))); majConso(); setPolices(null); setCouleurEssai(null); setOutil(null); await recharger(); setCle((k) => k + 1);
    } catch (x) { setEchanges((l) => l.map((y, k) => (k === n ? { ...y, etat: "ko", erreur: x.message } : y))); }
  };
  // Image jointe : réduite dans le navigateur (1600 px au plus), puis déposée chez Bingoo!
  const joindre = async (fichiers) => {
    for (const f of [...(fichiers ?? [])].slice(0, 4 - jointes.length)) {
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { alert("Image PNG, JPG ou WebP seulement."); continue; }
      setEnvoiImage(true);
      try {
        const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(f); });
        const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL(f.type === "image/png" ? "image/png" : "image/jpeg", 0.88);
        const r = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "image", image: data });
        setJointes((l) => [...l, { url: r.url, nom: f.name }]);
      } catch (x) { alert(x.message ?? "Image non envoyée"); } finally { setEnvoiImage(false); }
    }
  };

  // Une modification demandée dans la conversation : écrite, puis mise en ligne, puis l'aperçu se recharge
  // L'inventaire de ce que l'aperçu affiche (éléments, parties, styles calculés), demandé à la page elle-même
  const inventaireRef = useRef({ page: null, at: 0, data: null });
  const inventaireApercu = (page, frais = false) => {
    const p = page ?? pageActive ?? "accueil", memo = inventaireRef.current;
    // Mingoo enchaîne souvent plusieurs commandes sur la même vue : l'arbre du canevas est stable entre deux écritures.
    if (!frais && memo.data && memo.page === p && Date.now() - memo.at < 5000) return Promise.resolve(memo.data);
    return new Promise((res) => {
      const id = Math.random().toString(36).slice(2), fin = setTimeout(() => { removeEventListener("message", ecoute); res(null); }, 1200);
      function ecoute(e) { if (e.source === cadreRef.current?.contentWindow && e.data?.type === "bingoo-atelier-inventaire" && e.data.id === id) { clearTimeout(fin); removeEventListener("message", ecoute); inventaireRef.current = { page: e.data.page ?? p, at: Date.now(), data: e.data }; res(e.data); } }
      addEventListener("message", ecoute);
      try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-inventaire", id, page: p }, "*"); } catch (_) { clearTimeout(fin); removeEventListener("message", ecoute); res(null); }
    });
  };
  // Atelier sans IA : la demande est comprise et faite par le moteur de commandes (aucun appel d'IA, aucun crédit).
  // Rend true si la demande a été prise en charge (faite, question posée, refus expliqué), false pour la laisser à l'IA.
  // Vérifie dans l'aperçu rechargé que ce qui a été enregistré se voit vraiment (avant d'annoncer « fait »)
  const verifierApercu = async (ops) => {
    let inv = null; for (let k = 0; k < 3 && !inv; k++) { inv = await inventaireApercu(undefined, true); if (!inv) await attendre(350); }
    if (!inv) return null;
    const tx = (inv.elements ?? []).map((e) => e.texte).join(" \n ");
    for (const o of ops) if (o.op === "texte" && (!o.page || o.page === inv.page) && o.apres && !(o.exclure ?? []).includes(inv.page) && !tx.includes(String(o.apres).trim().slice(0, 40))) return false;
    return true;
  };
  // Les faits du projet (paiement, demandes, connexions, visites, versions) : lus au besoin, gardés une minute
  const faitsRef = useRef({});
  const faitsProjet = async (frais = false) => {
    if (!frais && faitsRef.current.app === app.id && Date.now() - faitsRef.current.at < 60e3) return faitsRef.current.f;
    try { const f = (await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "faits" }))?.faits ?? null; faitsRef.current = { app: app.id, at: Date.now(), f }; return f; } catch (_) { return null; }
  };
  // Une vidéo créée ou retouchée depuis le chat, sans IA : le serveur la garde comme nouvelle version, puis on relit ce
  // qui a été enregistré avant de dire « Fait » (prix, durée, format, musique, textes, ordre, transitions)
  const executerVideo = async (r, ajouter, n) => {
    ajouter({ etat: "encours-sansia" }); setOccupe(true);
    const maj = (o) => setEchanges((l) => l.map((x, k) => (k === n ? { ...x, ...o } : x)));
    try {
      const v = r.video.action === "creer"
        ? await fn("r/video-creer", { workspace_id: ws.id, sans_ia: true, texte: r.video.texte ?? `Vidéo pour ${app?.spec?.nom ?? "mon activité"}`, format: r.video.format ?? "vertical", ...(r.video.look ? { look: r.video.look } : {}), ...(r.video.modele ? { modele: r.video.modele } : {}), ...(r.video.app_id ? { app_id: r.video.app_id } : {}), extras: r.video.extras ?? {}, marque: r.video.marque ?? {} })
        : await fn("r/video-modifier-direct", { workspace_id: ws.id, video_id: r.video.video_id, script: r.video.script, format: r.video.format, demande: r.faits?.join(" ; ") ?? "", ...(r.intention === "annuler" ? { annuler: true } : {}) });
      majConso();
      faitsRef.current = {}; videoMemoRef.current = { ...videoMemoRef.current, ...(r.video.action === "modifier" ? { avant: r.video.video_id } : {}) };
      const ecart = verifierVideo(r.video, v);
      maj({ etat: "ok", sansIA: true, faits: r.faits, video: v, ...(ecart ? { avertissement: `Enregistré, mais ${ecart}.` } : {}) });
    } catch (e) { maj({ etat: "ko", erreur: e.message }); } finally { setOccupe(false); }
    return true;
  };
  // Un changement d'un logiciel (statut, champ, règle, archivage) sans IA : exécuté par le serveur, puis relu
  const executerSaas = async (r, ajouter, n) => {
    ajouter({ etat: "encours-sansia" }); setOccupe(true);
    const maj = (o) => setEchanges((l) => l.map((x, k) => (k === n ? { ...x, ...o } : x)));
    try {
      const res = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "saas-ops", ops: r.saas.ops }); majConso();
      faitsRef.current = {}; await recharger();
      maj({ etat: "ok", sansIA: true, faits: [...(r.faits ?? []), ...(res?.constats ?? [])], ...(res?.ecart ? { avertissement: res.ecart } : {}) });
    } catch (e) { maj({ etat: "ko", erreur: e.message }); } finally { setOccupe(false); }
    return true;
  };
  const exporterVideoChat = async (videoId) => {
    const f = await faitsProjet(true), v = (f?.videos ?? []).find((x) => x.id === videoId) ?? f?.videos?.[0];
    if (!v) { setEchanges((l) => [...l, { etat: "info", info: "Je ne trouve pas la vidéo à exporter." }]); return; }
    const n = echanges.length; setEchanges((l) => [...l, { moi: "Exporter le MP4", etat: "info", info: "Export en cours dans ton navigateur… 0 %" }]); setOccupe(true);
    const maj = (o) => setEchanges((l) => l.map((x, k) => (k === n ? { ...x, ...o } : x)));
    try {
      const sansFiligrane = ["lancer_pro", "business", "fondateur", "entrepreneur", "biz", "max"].includes(ws?.plan) && ["active", "trialing", "past_due"].includes(ws?.plan_status);
      const { exporterScript } = await import("../lib/videoExport");
      const x = await exporterScript(v, { filigrane: !sansFiligrane, onProgres: (p) => maj({ info: `Export en cours dans ton navigateur… ${Math.round(p * 100)} %` }) });
      const a = document.createElement("a"); a.href = URL.createObjectURL(x.blob); a.download = `${String(v.script?.nom ?? "video").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}-${v.format}.${x.ext}`; a.click();
      import("../lib/garderVideo").then((m) => m.garderVideo(ws, x.blob, v.script?.nom ?? "Ma vidéo", v.format)).catch(() => null);
      maj({ etat: "ok", sansIA: true, faits: [`fichier ${x.ext.toUpperCase()} téléchargé : ${x.largeur}×${x.hauteur}, ${String(x.duree).replace(".", ",")} s${v.script?.musique === "aucune" ? ", sans musique" : ""}`] });
    } catch (e) { maj({ etat: "ko", erreur: `L'export a échoué : ${e.message}. Ta vidéo, elle, est toujours enregistrée.` }); } finally { setOccupe(false); }
  };
  const sansIAEnCours = useRef(false);
  const commandeSansIA = async (t, el, imgs, opts = {}) => {
    const sp = app?.spec;
    // Logiciels et applis : réponse précise sans IA (ou ce qui manque, dit clairement) ; jamais d'appel automatique à l'IA
    if (sp && sp.type !== "site" && sp.type !== "outil") {
      setDemande(""); setJointes([]);
      if (logoEspaceRef.current === undefined) logoEspaceRef.current = (await lireLogoEspace(ws).catch(() => null))?.url ?? null;
      const r = comprendre(t, { spec: sp, faits: await faitsProjet(), sujet: sujetRef.current, videoMemo: videoMemoRef.current, saasMemo: saasMemoRef.current, site: { nom: sp.nom ?? "", couleur: sp.design?.couleurs?.accent ?? sp.couleur ?? null, logo: sp.logo ?? logoEspaceRef.current ?? null } });
      sujetRef.current = r.sujet ?? null; if (r.videoMemo) videoMemoRef.current = r.videoMemo; saasMemoRef.current = r.saasMemo ?? null;
      const n = echanges.length, ajouter = (o) => setEchanges((l) => [...l, { moi: opts.affiche ?? t, element: el?.description, sansIA: true, ...o }]);
      if (r.video) return executerVideo(r, ajouter, n);
      if (r.saas) return executerSaas(r, ajouter, n);
      // Ce que le chat ne sait pas faire seul part vers l'IA quand elle est disponible (sans clic sur « Confier à Bingoo! »)
      if ((r.manque || r.inconnu || (!r.reponse && !r.question)) && r.sujet !== "video" && (await faitsProjet())?.ia_disponible) { relaisRef.current = { texte: t, reponse: r.reponse, choix: r.choix }; return false; }
      if (r.erreur) { ajouter({ etat: "info", info: r.erreur }); return true; }
      if (r.question && !r.reponse) { ajouter({ etat: "choix", question: r.question, choix: r.choix ?? [], images: imgs, el }); return true; }
      setEchanges((l) => [...l, r.reponse ? { moi: opts.affiche ?? t, element: el?.description, sansIA: true, etat: "reponse", reponse: r.reponse, choix: (r.choix ?? []).filter((c) => !c.ia || faitsRef.current.f?.ia_disponible), images: imgs, el } : { moi: opts.affiche ?? t, element: el?.description, sansIA: true, etat: "inconnu", morceau: "", idees: [], images: imgs, el }]);
      return true;
    }
    if (sp?.type !== "site" || !sp?.site?.page?.sections) return false;
    setDemande(""); // la phrase quitte la zone de saisie tout de suite (pas de double envoi pendant la lecture de l'aperçu)
    // L'aperçu peut être en train de se recharger : on réessaie quelques secondes ; jamais de bascule vers l'IA
    let inv = null; for (let k = 0; k < 3 && !inv; k++) { inv = await inventaireApercu(opts.page); if (!inv) await attendre(400); }
    if (!inv) { setEchanges((l) => [...l, { moi: opts.affiche ?? t, element: el?.description, etat: "inconnu", morceau: "", info: "", images: imgs, el, apercu: true }]); setDemande(""); return true; }
    const pages = (sp.site.pages ?? []).map((p) => ({ slug: p.slug, titre: p.titre, menu: p.menu !== false }));
    const cachees = (sp.site.page.sections ?? []).filter((s) => s.cache).map((s) => ({ id: s.id, titre: s.id }));
    // Les informations du site (nom, métier, coordonnées) : pour remplir une partie ajoutée avec SES informations
    if (coordRef.current.app !== app.id) { coordRef.current = { app: app.id, co: {} }; try { coordRef.current.co = (await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "coordonnees" }))?.coordonnees ?? {}; } catch (_) { /* sans coordonnées */ } }
    const ctx = { spec: sp, site: { nom: sp.nom ?? "", metier: sp.site?.metier ?? "", coordonnees: coordRef.current.co, integrations: sp.site?.integrations ?? {} }, inv, pages, cachees,
      selection: el?.chemin ? { cle: el.chemin } : null, derniere: derniereCible.current, force: opts.force ?? null, confirmeLiens: !!opts.confirmeLiens, jointes: imgs.map((x) => x.url),
      historique: pileAnnuler.current.slice(-8), decisions: (relaisMingoo?.decisions ?? []).slice(-5), attente: opts.sansAttente ? null : attenteRef.current, publie: app?.publie ?? null, faits: await faitsProjet(), sujet: sujetRef.current, videoMemo: videoMemoRef.current };
    // Les vidéos : la couleur et le logo du site entrent dans la vidéo ; un « texte coupé dans le MP4 » se mesure ici, au format d'export
    if (logoEspaceRef.current === undefined) logoEspaceRef.current = (await lireLogoEspace(ws).catch(() => null))?.url ?? null;
    ctx.site = { ...ctx.site, couleur: sp.design?.couleurs?.accent ?? sp.design?.couleurs?.primary ?? sp.couleur ?? null, logo: sp.logo ?? logoEspaceRef.current ?? null };
    if (/\bmp4\b|export/i.test(t) && /coup|d[ée]passe|tronqu/i.test(t) && ctx.faits?.videos?.[0]) ctx.mesureVideo = await import("../lib/videoExport").then((m) => m.mesurerVideo(ctx.faits.videos[0])).catch(() => null);
    const r = comprendre(t, ctx); sujetRef.current = r.sujet ?? null; if (r.videoMemo) videoMemoRef.current = r.videoMemo;
    // Studio : en vue téléphone, un réglage d'apparence sans écran précisé ne vaut que pour le téléphone (comme le panneau
    // Propriétés) ; « partout » ou « sur ordinateur » dans la phrase garde l'écran demandé
    if (studio && vue === "tel" && Array.isArray(r.ops) && !/\b(partout|tous les ecrans|toutes les tailles|ordinateur|ordi|desktop|pc|mobile|telephone|portable|smartphone)\b/.test(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) {
      let change = false;
      r.ops = r.ops.map((o) => ((o?.op === "style" || o?.op === "style-global") && (o.media ?? "tout") === "tout" ? ((change = true), { ...o, media: "mobile", fait: `${o.fait ?? "modifié"} (téléphone seulement)` }) : o));
      if (change && Array.isArray(r.faits)) r.faits = r.faits.map((f) => `${f} (téléphone seulement)`);
    }
    // Ce que le moteur sans IA ne comprend pas, ou ne sait pas faire, part vers l'IA quand elle est disponible ; sinon il le dit
    if ((r.inconnu || r.manque) && r.sujet !== "video" && ctx.faits?.ia_disponible) {
      attenteRef.current = null;
      const designCtx = r.contexteDesign ? `\n\nCONTEXTE À CONSERVER : la demande précédente était « ${r.contexteDesign.demande ?? ""} ». ${r.contexteDesign.faits?.length ? `Le dernier résultat a fait : ${r.contexteDesign.faits.join(" ; ")}.` : ""} L'utilisateur réagit à CE résultat : ne lui demande pas de reformuler et ne repars pas de zéro.` : "";
      const prefs = (relaisMingoo?.preferencesVisuelles ?? []).length ? `\n\nGOÛTS VISUELS DÉJÀ CONFIRMÉS PAR L'UTILISATEUR : ${relaisMingoo.preferencesVisuelles.join(", ")}. Utilise-les comme direction par défaut, sans les imposer si la demande actuelle dit autre chose.` : "";
      const diagnostic = r.intention === "diagnostic-design" ? `\n\nMODE DIRECTEUR ARTISTIQUE : la critique est volontairement vague. Ne demande pas à l'utilisateur de choisir des détails de design. Inspecte la hiérarchie, la lisibilité, les espacements, la densité, la cohérence, la typographie, les contrastes, les composants et la finition. Conserve le contenu, les fonctions et les éléments protégés ; corrige toi-même les faiblesses les plus visibles et produis une direction nettement plus professionnelle.` : "";
      const multiEcrans = r.intention === "design-multi-ecrans" ? `\n\nMODE MULTI-ÉCRANS : applique la direction demandée à toutes les pages réelles du projet (${(r.contexteDesign?.pages ?? []).map((p) => p.titre).join(", ")}), ainsi qu'au responsive mobile. Préserve les fonctions, contenus métier et éléments protégés. Harmonise les invariants de marque (typo, rayons, couleurs, rythme, composants), mais varie les compositions selon le rôle de chaque écran : ne transforme pas le produit en clones de la même page.` : "";
      relaisRef.current = { texte: t + designCtx + prefs + diagnostic + multiEcrans, reponse: r.reponse, choix: r.choix, depuis: r.intention === "alternative" ? r.contexteDesign?.version_avant ?? null : null, alternative: r.intention === "alternative" };
      return false;
    }
    const n = echanges.length, ajouter = (o) => setEchanges((l) => [...l, { moi: opts.affiche ?? t, element: el?.description, sansIA: true, ...o }]);
    setDemande(""); setJointes([]);
    // Une suite (« celui du bas », « pareil sur la page Tarifs », « finalement sur mobile seulement ») : la demande est rejouée
    if (r.rejouer) {
      attenteRef.current = null;
      if (!opts.affiche) setEchanges((l) => [...l, { moi: t, element: el?.description, sansIA: true, etat: "info", info: r.intention === "correction" ? "Je reprends la dernière modification avec cette correction…" : "Je reprends la demande…" }]);
      if (r.apercu === "mobile") { setVue("tel"); await attendre(1500); }
      return commandeSansIA(r.rejouer.texte ?? t, el, imgs, { force: r.rejouer.force, page: r.rejouer.page, depuis: r.rejouer.depuis, confirmeLiens: !!r.rejouer.confirmeLiens, affiche: opts.affiche ?? t, sansAttente: true, remplace: r.intention === "correction" });
    }
    // L'aperçu passe sur l'écran visé (téléphone ou ordinateur) puis la demande est relue avec les mesures de cet écran (une seule fois)
    if (r.apercu && r.remesurer && !opts.apercuFait && (r.apercu === "mobile") !== (vue === "tel")) { setVue(r.apercu === "mobile" ? "tel" : "ordi"); await attendre(1800); return commandeSansIA(t, el, imgs, { ...opts, sansAttente: true, apercuFait: true }); }
    if (r.apercu && !r.remesurer && (r.question || r.choix || r.reponse) && !r.ops?.length) setVue(r.apercu === "mobile" ? "tel" : "ordi");
    if (Number.isInteger(r.restaurerVersion)) {
      setOccupe(true);
      try {
        await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "restaurer", version: r.restaurerVersion });
        const faitHistorique = `direction créative de la version ${r.restaurerVersion} restaurée`;
        ajouter({ etat: "ok", faits: [faitHistorique], sansIA: true });
        const mem = retenirDecisionMingoo({ demande: t, resultat: faitHistorique, type: "preference", ecran: pageActive ?? "", version: r.restaurerVersion, direction: true });
        setRelaisMingoo(mem);
        await recharger(); majConso();
      } catch (e) { ajouter({ etat: "ko", erreur: e.message }); } finally { setOccupe(false); }
      return true;
    }
    if (r.annuler || r.retablir) {
      const pile = r.annuler ? pileAnnuler.current : pileRetablir.current, x = pile.pop();
      const v = x ? (r.annuler ? x.avant : x.apres) : r.annuler ? [...echanges].reverse().find((y) => y.versionAvant)?.versionAvant : null;
      if (!v) {
        // Après un rechargement les piles rapides sont vides, mais l'historique central est persistant.
        // « annule » / « rétablis » doivent donc continuer à fonctionner sans obliger le membre à ouvrir le panneau Historique.
        if (central && app?.id) {
          const { data: ops } = await supabase.from("saas_app_operations").select("id, resume, annule").eq("app_id", app.id).order("id", { ascending: false }).limit(30);
          const annulees = new Set((ops ?? []).filter((o) => o.annule).map((o) => o.annule));
          const cible = r.annuler
            ? (ops ?? []).find((o) => !o.annule && !annulees.has(o.id))
            : (ops ?? []).find((o) => !!o.annule && !annulees.has(o.id));
          if (cible) {
            const res = await annulerOperation(cible.id);
            if (res?.conflit) ajouter({ etat: "info", info: res.message ?? "Une action plus récente touche le même élément : ouvre l'historique pour choisir." });
            else ajouter({ etat: "ok", faits: [r.annuler ? `annulé : ${cible.resume ?? "dernière modification"}` : `rétabli : ${cible.resume ?? "dernière annulation"}`], sansIA: true });
            return true;
          }
        }
        ajouter({ etat: "info", info: r.annuler ? "Rien à annuler pour l'instant." : "Rien à rétablir." }); return true;
      }
      setOccupe(true);
      try {
        // Moteur central : l'annulation passe par l'historique (une opération annulée seule, visible dans l'historique) ;
        // rétablir = annuler cette annulation
        const opId = central && x ? (r.annuler ? x.operation : x.annulation) : null;
        if (opId) {
          const res = await fnAtelier({ workspace_id: ws.id, app_id: app.id, quoi: "operation-annuler", operation: opId });
          if (res?.conflit) { if (x) pile.push(x); ajouter({ etat: "info", info: res.message ?? "Une action plus récente touche le même élément : ouvre l'historique pour choisir." }); return true; }
          if (Number.isInteger(res?.version)) versionRef.current = res.version;
          (r.annuler ? pileRetablir : pileAnnuler).current.push(r.annuler ? { ...x, annulation: res?.operation ?? null } : { ...x, operation: res?.operation ?? x.operation });
          const faitHistorique = r.annuler ? `annulé : ${x?.faits?.join(", ") || "dernière modification"}` : `rétabli : ${x?.faits?.join(", ") || "dernière modification"}`;
          ajouter({ etat: "ok", faits: [faitHistorique], sansIA: true });
          const mem = retenirDecisionMingoo({ demande: t, resultat: faitHistorique, type: r.annuler ? "undo" : "redo", ecran: pageActive ?? "", version: res?.version });
          setRelaisMingoo(mem);
          await recharger();
          return true;
        }
        await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "restaurer", version: v });
        if (x) (r.annuler ? pileRetablir : pileAnnuler).current.push(x);
        const faitHistorique = r.annuler ? `annulé : ${x?.faits?.join(", ") || "dernière modification"}` : `rétabli : ${x?.faits?.join(", ") || "dernière modification"}`;
        ajouter({ etat: "ok", faits: [faitHistorique] });
        const mem = retenirDecisionMingoo({ demande: t, resultat: faitHistorique, type: r.annuler ? "undo" : "redo", ecran: pageActive ?? "", version: Number(v) || null });
        setRelaisMingoo(mem);
        await recharger();
      } catch (e) { ajouter({ etat: "ko", erreur: e.message }); } finally { setOccupe(false); }
      return true;
    }
    // Une question : la réponse vient des faits du projet, rien n'est modifié
    if (r.reponse && !r.ops) { attenteRef.current = r.choix?.length ? { texte: t, candidats: r.choix.map((c) => c.cle && (inv.elements ?? []).find((e) => e.cle === c.cle)).filter(Boolean), choix: r.choix } : null; ajouter({ etat: "reponse", reponse: r.reponse, choix: (r.choix ?? []).filter((c) => !c.ia || faitsRef.current.f?.ia_disponible), images: imgs, el }); return true; }
    if (r.choix || r.question) {
      // La demande reste en attente : la prochaine réponse (« celui du bas, juste sur mobile ») la reprend
      const cand = (r.choix ?? []).map((c) => c.cle && (inv.elements ?? []).find((e) => e.cle === c.cle)).filter(Boolean);
      attenteRef.current = cand.length || r.choix?.length ? { texte: r.demande ?? t, candidats: cand, choix: r.choix ?? [] } : null;
      ajouter({ etat: "choix", question: r.question ?? "Lequel ?", choix: r.choix ?? [], images: imgs, el }); return true;
    }
    attenteRef.current = null;
    if (r.erreur) { ajouter({ etat: "info", info: r.erreur }); return true; }
    if (r.inconnu) { ajouter({ etat: "inconnu", morceau: r.morceau, idees: r.idees ?? [], images: imgs, el }); return true; }
    if (r.video) return executerVideo(r, ajouter, n);
    if (!r.ops?.length && r.apercu) { setVue(r.apercu === "mobile" ? "tel" : "ordi"); ajouter({ etat: "info", info: `Voici le résultat sur ${r.apercu === "mobile" ? "téléphone" : "ordinateur"} (rien n'est publié).` }); return true; }
    if (!r.ops?.length) { ajouter({ etat: "info", info: "C'est déjà le cas : rien à changer." }); return true; }
    ajouter({ etat: "encours-sansia" }); setOccupe(true);
    const maj = (o) => setEchanges((l) => l.map((x, k) => (k === n ? { ...x, ...o } : x)));
    try {
      const res = await fnAtelier({ workspace_id: ws.id, app_id: app.id, quoi: "commandes", ops: r.ops, version_attendue: app.version ?? 0, ...(opts.depuis ? { depuis: opts.depuis } : {}) }, { attente: (x) => maj(x ? { etat: "encours-sansia", info: "Connexion perdue : ta modification est gardée et repart dès que le réseau revient." } : { info: undefined }) }); majConso();
      if (res.publie && !res.version) { maj({ etat: "ok", faits: r.faits, sansIA: true }); await recharger(); faitsRef.current = {}; return true; }
      faitsRef.current = {};
      if (res.liens) { attenteRef.current = { texte: t, candidats: [], liens: true, choix: [{ label: "Supprimer quand même", texte: t, confirmeLiens: true }, { label: "Plutôt la retirer du menu", texte: t.replace(/\b(supprime|efface|enl[eè]ve|vire)\b/i, "retire") + " du menu" }] }; maj({ etat: "choix", question: `Cette page est reliée depuis ${res.liens.length} endroit${res.liens.length > 1 ? "s" : ""} du site (${res.liens.slice(0, 3).join(", ")}). Si je la supprime, ces liens mèneront à l'accueil.`, choix: [{ label: "Supprimer quand même", texte: t, confirmeLiens: true }, { label: "Plutôt la retirer du menu", texte: t.replace(/\b(supprime|efface|enl[eè]ve|vire)\b/i, "retire") + " du menu" }] }); return true; }
      // L'historique de l'atelier : une entrée par demande (même composée), avec ce qu'il faut pour « pourquoi », « annule juste… », « l'autre »
      const cible = r.ops.find((o) => o.cible)?.cible, elCible = cible ? (inv.elements ?? []).find((e) => e.section === cible.section && e.tag === cible.tag && e.index === cible.index) : null;
      if (opts.remplace && pileAnnuler.current.length) pileAnnuler.current.pop();
      pileAnnuler.current.push({ avant: opts.depuis ?? res.version_avant, apres: res.version, version_avant: opts.depuis ?? res.version_avant, faits: r.faits, texte: t, ops: r.ops, cle: elCible?.cle ?? null, candidats: opts.candidats ?? [] , operation: res.operation ?? null}); pileRetablir.current = [];
      if (elCible) derniereCible.current = { el: elCible };
      inventaireRef.current = { page: null, at: 0, data: null };
      maj({ etat: "ok", faits: r.faits, sansIA: true, annulable: true });
      if (r.faits?.length) {
        const mem = retenirDecisionMingoo({ demande: opts.affiche ?? t, resultat: r.faits.join(" ; "), ecran: opts.page ?? pageActive ?? "", version: res.version });
        setRelaisMingoo(mem);
      }
      // L'enregistrement est confirmé par le moteur central : on ne bloque plus la réponse utilisateur sur la vérification visuelle.
      // Le contrôle du canevas continue derrière et ne remonte qu'un écart réel.
      await recharger();
      if (r.apercu) setVue(r.apercu === "mobile" ? "tel" : "ordi");
      verifierApercu(r.ops).then((vu) => { if (vu === false) maj({ avertissement: "C'est enregistré, mais je ne le vois pas encore dans l'aperçu : recharge-le pour vérifier." }); }).catch(() => null);
    } catch (e) { maj({ etat: "ko", erreur: e.message }); } finally { setOccupe(false); }
    return true;
  };
  const envoyer = async (texte, ecranForce, attendue, opts = {}) => {
    const t = (texte ?? demande).trim();
    if (t.length < 3 && !/^(annule|r[ée]tablis)/i.test(t) || !app) return;
    const imgs = attendue ? attendue.images : jointes, el = attendue ? attendue.element : (opts.el ?? element);
    if (attendue?.projetMemoire && (attendue.projetMemoire !== app.id || attendue.espaceMemoire !== ws.id)) {
      setEchanges(l => [...l, { moi: t, etat: "ko", erreur: "Projet différent. Redemande le plan." }]);
      return;
    }
    const intention = !attendue && intentionMemoire(t);
    if (intention) {
      if (imgs.length || !fini || (intention === "plan" && (occupe || testEnCours))) {
        const reponse = imgs.length ? "Retire les pièces jointes pour utiliser la mémoire." : "Attends la fin de la construction avant de réessayer.";
        setEchanges(l => [...l, { moi: t, etat: "reponse", reponse }]);
        return;
      }
      const idMemoire = crypto.randomUUID();
      setDemande("");
      setEchanges(l => [...l, { moi: t, idMemoire, etat: "reponse", reponse: intention === "plan" ? "Je prépare le plan…" : "Je consulte la mémoire…" }]);
      const terminer = resultat => setEchanges(l => l.map(x => x.idMemoire === idMemoire ? { moi: t, ...resultat } : x));
      try { terminer(await envoyerMemoire(fn, ws.id, app.id, t, ecranForce ?? ecran)); }
      catch (err) { terminer({ etat: "reponse", reponse: err.message || "Mémoire indisponible." }); }
      return;
    }
    const relaisDesign = relaisRef.current?.texte === t ? relaisRef.current : null;
    // D'abord le moteur de commandes, sans IA ; l'IA seulement si le membre la demande (bouton « Confier à l'IA »)
    // (une demande mise en file pendant qu'une autre s'appliquait passe aussi d'abord par le moteur)
    if (!opts.ia && !attendue?.ia && fini && !occupe && !testEnCours) {
      if (sansIAEnCours.current) return; sansIAEnCours.current = true;
      let fait = false; try { fait = await commandeSansIA(t, el, imgs, opts); } finally { sansIAEnCours.current = false; }
      if (fait) { setElement(null); return; }
    }
    // Bingoo! est occupé (ou construit encore) : la demande attend son tour dans la file
    // Mode plan : d'abord le plan (gratuit, rien n'est modifié), le membre valide ensuite
    if (!attendue && modePlan && fini) {
      const n = echanges.length, ecr = ecranForce ?? ecran;
      setEchanges((l) => [...l, { moi: t, images: imgs, element: el?.description, etat: "plan-encours" }]); setDemande(""); setJointes([]); setElement(null); setOutil(null);
      try {
        const p = await fn("r/saas-app-plan", { workspace_id: ws.id, app_id: app.id, demande: t, ecran: ecr || null, element: el?.description ? [el.description, el.section ? `section=${el.section}` : "", Number.isInteger(el.sectionIndex) && el.sectionIndex >= 0 ? `ordre=${el.sectionIndex + 1}/${el.sectionsOrdre?.length ?? "?"}` : "", el.sectionsOrdre?.length ? `sections=${el.sectionsOrdre.join(">")}` : ""].filter(Boolean).join(" | ") : null, contexte_projet: contexteProjetMingoo, ...(relaisDesign?.depuis ? { depuis: relaisDesign.depuis } : {}), alternative: !!relaisDesign?.alternative });
        setEchanges((l) => l.map((x, k) => (k === n ? { ...x, etat: "plan", plan: p, attente: { texte: t, ecran: ecr, images: imgs, element: el } } : x)));
      } catch (x) { setEchanges((l) => l.map((y, k) => (k === n ? { ...y, etat: "ko", erreur: x.message } : y))); }
      return;
    }
    if (attendue && occupe) { setFile((f) => [...f, attendue]); return; }
    if (!attendue && (occupe || !fini || testEnCours)) {
      setFile((f) => [...f, { texte: t, ecran: ecranForce ?? ecran, images: imgs, element: el, ia: !!opts.ia }]); setDemande(""); setJointes([]); setElement(null); setOutil(null);
      return;
    }
    if (occupe) return;
    const n = echanges.length, versionAvant = app.version;
    setEchanges((l) => [...l, { moi: t, images: imgs, element: el?.description, etat: "encours" }]); setDemande(""); setJointes([]); setElement(null); setOutil(null); setOccupe(true);
    const maj = (o) => setEchanges((l) => l.map((x, k) => (k === n ? { ...x, ...o } : x)));
    try {
      const cibleEcran = ecranForce ?? (el?.ecran && el.ecran !== "_site" && !el.ecran.startsWith("_") ? el.ecran : ecran) ?? "";
      const r = await fn("r/saas-app-modifier", { workspace_id: ws.id, app_id: app.id, ecran: cibleEcran || "nouveau", demande: t, images: imgs.map((x) => x.url), element: el?.description ? [el.description, el.section ? `section=${el.section}` : "", Number.isInteger(el.sectionIndex) && el.sectionIndex >= 0 ? `ordre=${el.sectionIndex + 1}/${el.sectionsOrdre?.length ?? "?"}` : "", el.sectionsOrdre?.length ? `sections=${el.sectionsOrdre.join(">")}` : ""].filter(Boolean).join(" | ") : null, contexte_projet: contexteProjetMingoo });
      for (let i = 0; i < 80; i++) {
        await attendre(3000);
        const { data } = await supabase.from("saas_apps").select("id, slug, statut, etape, erreur, spec, brouillon, domaine, domaine_statut, version, verif, publie, publie_at").eq("id", app.id).maybeSingle();
        if (data?.etape) setModifEtape(data.etape);
        if (data && data.statut !== "en_cours") {
          if (data.erreur) throw new Error(data.erreur);
          const fait = data.brouillon?._modif ?? null;
          if (data.brouillon?._modif) await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "brouillon-valider" });
          const { data: frais } = await supabase.from("saas_apps").select("id, slug, statut, etape, erreur, spec, brouillon, domaine, domaine_statut, version, verif, publie, publie_at").eq("id", app.id).maybeSingle();
          setApp(frais ?? data); setCle((k) => k + 1);
          // Le brouillon vient seulement d'être confié au robot : ne jamais dire « terminé » avant son verdict.
          // Le robot teste le rendu, répare jusqu'à 2 fois si nécessaire, puis publie ou refuse sans exposer une version cassée.
          maj({ etat: frais?.brouillon?._test?.phase === "en_cours" ? "verification" : "ok", credit: r?.credit, faits: fait?.faits ?? [], rates: fait?.rates ?? [], versionAvant, verificationAt: Date.now(), publieA: fait ? new Date(Date.now() - 5000).toISOString() : null });
          if (fait?.faits?.length) maj({ decisionEnAttente: { demande: t, resultat: fait.faits.join(" ; "), ecran: cibleEcran, version: frais?.version ?? data?.version, versionAvant, direction: /design|premium|moderne|elegant|élégant|minimal|sobre|impact|haut de gamme|refais|retravaille|waw|wow|style|direction/i.test(t) } });
          return;
        }
      }
      throw new Error("C'est plus long que prévu : l'aperçu se mettra à jour tout seul.");
    } catch (e) {
      // L'IA s'est révélée indisponible pendant un relais automatique : on donne la réponse du chat sans IA à la place
      const rel = relaisRef.current; relaisRef.current = null;
      if (rel && rel.texte === t && /pause|indisponible|ne r[ée]pond pas|surcharg/i.test(String(e.message))) { faitsRef.current = {}; maj({ etat: "reponse", sansIA: true, reponse: rel.reponse ?? "Je ne sais pas faire ça seul pour l'instant, et Bingoo! est momentanément indisponible : réessaie dans quelques minutes.", choix: (rel.choix ?? []).filter((c) => !c.ia), el }); }
      else maj({ etat: "ko", erreur: e.message });
    } finally { setOccupe(false); setModifEtape(""); }
  };

  // Robot de l'atelier : pendant le test d'une modification, l'état est relu toutes les 4 s ; si la modification est
  // annulée (elle cassait un écran), l'aperçu se recharge sur la version remise.
  const testEnCours = (!!app?.verif?.atelier && app?.verif?.phase === "en_cours") || app?.brouillon?._test?.phase === "en_cours";
  useEffect(() => {
    if (!testEnCours || !app?.id) return;
    const t = setInterval(async () => {
      const { data } = await supabase.from("saas_apps").select("id, slug, statut, etape, erreur, spec, brouillon, domaine, domaine_statut, version, verif, publie, publie_at").eq("id", app.id).maybeSingle();
      if (!data) return;
      setApp(data);
      // Fin du test : publiée (nouvelle version) ou annulée après publication → l'aperçu se recharge
      if (!data.brouillon?._test && !data.verif?.atelier) setCle((k) => k + 1);
    }, 4000);
    return () => clearInterval(t);
  }, [testEnCours, app?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mingoo n'annonce « terminé » qu'après le verdict du robot de pré-publication.
  // Si le robot refuse malgré ses réparations, le membre voit une explication simple ; la version cassée n'a jamais été publiée.
  useEffect(() => {
    if (testEnCours) return;
    const dernier = app?.verif?.dernier_atelier;
    if (!dernier?.at) return;
    const at = new Date(dernier.at).getTime();
    setEchanges((l) => l.map((x) => {
      if (x.etat !== "verification" || !x.verificationAt || at + 2000 < x.verificationAt) return x;
      if (dernier.annule) {
        const erreurs = (dernier.erreurs ?? []).map((e) => String(e?.erreur ?? "")).filter(Boolean);
        return { ...x, etat: "verification-refusee", erreur: erreurs[0] ? `J'ai détecté un problème après la modification : ${erreurs[0]}` : "J'ai détecté un problème après la modification. Je ne l'ai pas mise en ligne.", faits: [], decisionEnAttente: null };
      }
      if (x.decisionEnAttente?.demande || x.decisionEnAttente?.resultat) { const mem = retenirDecisionMingoo(x.decisionEnAttente); setRelaisMingoo(mem); }
      return { ...x, etat: "ok", verificationOk: true, decisionEnAttente: null };
    }));
  }, [testEnCours, app?.verif?.dernier_atelier?.at]); // eslint-disable-line react-hooks/exhaustive-deps

  // La file avance toute seule : dès que Bingoo! est libre (construction finie, rien en test), la demande suivante part
  useEffect(() => {
    if (!file.length || occupe || !fini || testEnCours || !app) return;
    const [x, ...reste] = file; setFile(reste);
    const ecr = x.ecran && !String(x.ecran).startsWith("_") ? x.ecran : (x.element?.ecran && !x.element.ecran.startsWith("_") ? x.element.ecran : "");
    envoyer(x.texte, ecr, x);
  }, [file, occupe, fini, testEnCours, app?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Outil Sélectionner : retouche directe de l'élément choisi, visible tout de suite, enregistrée sans IA
  // Outil Sélectionner sur un site construit par Bingoo! : même moteur que le chat (règles de style par identifiant, déplacement
  // réel dans le HTML), même historique, même annulation, même contrôle de version. L'aperçu montre la retouche tout de suite.
  const aReselectionner = useRef(null);
  const geste = (ops, libelle, cleGeste, { recharge = false, optimiste = false } = {}) => enFile(async () => {
    try {
      const res = await fnAtelier({ workspace_id: ws.id, app_id: app.id, quoi: "commandes", ops, source: "manuel", cle_geste: String(cleGeste ?? "").slice(0, 40), version_attendue: versionRef.current ?? app.version ?? 0 });
      if (Number.isInteger(res?.version)) { versionRef.current = res.version; setApp((a) => (a ? { ...a, version: res.version } : a)); }
      pileAnnuler.current.push({ avant: res.version_avant, apres: res.version, version_avant: res.version_avant, faits: res.faits?.length ? res.faits : [libelle], texte: libelle, ops, cle: null, candidats: [], operation: res.operation ?? null }); pileRetablir.current = [];
      majConso();
      if (recharge) { if (element?.bx) aReselectionner.current = element.bx; await recharger(); }
    } catch (x) { setEchanges((l) => [...l, { moi: libelle, etat: "ko", erreur: x.message }]); if (optimiste || /modifié ailleurs/.test(x.message)) { await recharger(); setCle((k) => k + 1); } }
  });
  // Les autres gestes de l'outil Sélectionner (italique, majuscules, alignement, coins, bordure, ombre, lien, dupliquer,
  // supprimer) : chacun est l'opération du moteur central que produit la phrase équivalente dans le chat
  const gesteElement = (genre, valeur, media = "tout") => {
    if (!central || !element?.bx) return;
    const el = { bx: element.bx, page: element.page, section: element.section, tag: element.tag, texte: "" };
    const L = { italique: "Italique", majuscules: "Majuscules", align: "Alignement", arrondi: "Coins", bordure: "Bordure", ombre: "Ombre", couleur: "Couleur", fond: "Fond", taille: "Taille", poids: "Épaisseur", espacement: "Espacement des lettres", padding: "Espacement intérieur", marge_haut: "Marge", marge_bas: "Marge", largeur: "Largeur", hauteur: "Hauteur", cache: "Affichage" };
    if (genre === "style") {
      const k = Object.keys(valeur)[0], op = opStyle(el, valeur, media); if (!op) return;
      // Réponse immédiate dans le canevas, puis sauvegarde en arrière-plan.
      // En mobile, l'iframe affiche déjà la vue mobile : l'aperçu optimiste s'applique à cette vue seulement.
      try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-studio-style-apercu", bx: element.bx, media, css: valeur }, "*"); } catch (_) { /* aperçu pas prêt */ }
      setApp((a) => {
        if (!a?.spec?.site) return a;
        const spec2 = structuredClone(a.spec), styles = Array.isArray(spec2.site.styles) ? spec2.site.styles : (spec2.site.styles = []);
        const m = media ?? "tout", i = styles.findIndex((x) => x?.bx === element.bx && (x.media ?? "tout") === m);
        const avant = i >= 0 ? styles[i] : { bx: element.bx, media: m, css: {} };
        const css = { ...(avant.css ?? {}), ...valeur }; for (const c of Object.keys(css)) if (css[c] == null) delete css[c];
        if (Object.keys(css).length) { const ligne = { ...avant, bx: element.bx, media: m, css }; if (i >= 0) styles[i] = ligne; else styles.push(ligne); }
        else if (i >= 0) styles.splice(i, 1);
        return { ...a, spec: spec2 };
      });
      geste([op], `${L[k] ?? "Style"}${media === "mobile" ? " (téléphone)" : ""} : ${element.description?.slice(0, 40) || "élément"}`, element.bx, { recharge: false, optimiste: true });
    }
    else if (genre === "lien") geste([opLien(el, valeur)], `Lien : ${element.description?.slice(0, 40) || "élément"} → ${String(valeur).slice(0, 40)}`, element.bx, { recharge: true });
    else if (genre === "dupliquer") geste([opDupliquer(el)], `Dupliqué : ${element.description?.slice(0, 40) || "élément"}`, element.bx, { recharge: true });
    else if (genre === "supprimer") { const bx = element.bx; deselectionner(); aReselectionner.current = null; geste([opSupprimer({ ...el, bx })], `Supprimé : ${element.description?.slice(0, 40) || "élément"}`, bx, { recharge: true }).then(() => { aReselectionner.current = null; }); }
  };
  // Annuler UNE action de l'historique (ou rétablir une annulation) : gratuit, le reste est gardé
  const annulerOperation = async (operation) => {
    try {
      const r = await fnAtelier({ workspace_id: ws.id, app_id: app.id, quoi: "operation-annuler", operation });
      if (r?.conflit) return r;
      if (Number.isInteger(r?.version)) setApp((a) => (a ? { ...a, version: r.version } : a));
      setEchanges((l) => [...l, { moi: "Annuler depuis l'historique", etat: "ok", faits: r?.faits ?? ["annulé"], sansIA: true }]); await recharger(); return r;
    } catch (x) { setEchanges((l) => [...l, { moi: "Annuler depuis l'historique", etat: "ko", erreur: x.message }]); return null; }
  };
  const retoucher = (patch) => {
    if (!element?.chemin || !app) return;
    if (central && element.bx && patch && "deplace" in patch) {
      // Monter / descendre : l'élément change vraiment de place dans la page, à côté de son voisin
      const monte = (patch.deplace ?? 0) < (element.retouche?.deplace ?? 0), voisin = monte ? element.voisinAvant : element.voisinApres;
      if (!voisin) { setEchanges((l) => [...l, { moi: "Déplacer l'élément", etat: "ko", erreur: monte ? "Cet élément est déjà le premier de son bloc." : "Cet élément est déjà le dernier de son bloc." }]); return; }
      geste([{ op: "element-deplacer", cible: { page: element.page, section: element.section ?? "", tag: element.tag ?? "div", index: 0, bx: element.bx }, vers: { cible: { page: element.page, section: element.section ?? "", tag: "div", index: 0, bx: voisin }, ou: monte ? "avant" : "apres" }, fait: monte ? "élément monté" : "élément descendu" }], monte ? "Élément monté" : "Élément descendu", element.bx, { recharge: true });
      return;
    }
    const css = { ...(element.retouche ?? {}), ...patch };
    for (const k of Object.keys(css)) if (css[k] == null || css[k] === false || (k === "echelle" && Math.abs(css[k] - 1) < 0.01)) delete css[k];
    const el = { ...element, retouche: patch === null ? {} : css };
    setElement(el);
    const msg = { type: "bingoo-atelier-retouche", chemin: el.chemin, ecran: el.ecran || "_site", signe: el.signe, css: el.retouche };
    try { cadreRef.current?.contentWindow?.postMessage(msg, "*"); } catch (_) { /* aperçu pas prêt */ }
    clearTimeout(sauverRetouche.current);
    if (central && el.bx) {
      sauverRetouche.current = setTimeout(() => {
        const r = el.retouche ?? {}, ech = r.echelle ?? 1;
        const op = opStyle({ bx: el.bx, page: el.page, section: el.section, tag: el.tag }, { couleur: r.couleur ?? null, fond: r.fond ?? null, taille: Math.abs(ech - 1) < 0.01 ? null : Math.round((el.taille || 16) * ech * 10) / 10, gras: r.gras === true ? true : null, cache: r.cache === true ? true : null, cadrage: r.cadre ?? null });
        const ops = [op, ...(el.ancienne ? [{ op: "retouche-retirer", chemin: el.chemin, ecran: el.ecran || "_site" }] : [])].filter(Boolean);
        if (el.ancienne) setElement((x) => (x && x.bx === el.bx ? { ...x, ancienne: false } : x));
        geste(ops, `Retouche : ${el.description?.slice(0, 50) || "élément"}`, el.bx);
      }, 700);
      return;
    }
    sauverRetouche.current = setTimeout(async () => {
      try { const rr = await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "retouche", chemin: msg.chemin, ecran: msg.ecran, signe: msg.signe, css: msg.css }); if (Number.isInteger(rr?.version)) setApp((a) => (a ? { ...a, version: rr.version } : a)); }
      catch (x) { setEchanges((l) => [...l, { moi: "Retouche de l'élément", etat: "ko", erreur: x.message }]); }
    }, 700);
  };
  const deselectionner = () => { selectionRef.current = null; aReselectionner.current = null; setElement(null); try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-deselect" }, "*"); } catch (_) { /* rien */ } };
  // Studio : chaque bouton de la mini-barre posée sur l'élément fait le même geste que le panneau Propriétés
  const allerPage = (slug) => { setPageActive(slug || "accueil"); deselectionner(); try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-page", page: slug || "accueil" }, "*"); } catch (_) { /* aperçu pas prêt */ } };
  const choisirSection = (id) => { try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-choisir", section: id }, "*"); } catch (_) { /* aperçu pas prêt */ } };
  const demanderMingoo = () => { setTimeout(() => saisieRef.current?.focus(), 30); };
  actionsStudio.current = {
    dupliquer: () => gesteElement("dupliquer"),
    supprimer: () => { if (window.confirm("Supprimer cet élément ? Tu pourras l'annuler depuis l'historique.")) gesteElement("supprimer"); },
    lien: () => window.dispatchEvent(new CustomEvent("bingoo-studio-lien")),
    monter: () => retoucher({ deplace: (element?.retouche?.deplace ?? 0) - 1 }),
    descendre: () => retoucher({ deplace: (element?.retouche?.deplace ?? 0) + 1 }),
    mingoo: demanderMingoo,
  };

  // Le robot de Bingoo! : il ouvre chaque écran en coulisses, clique comme un utilisateur, et envoie le résultat.
  // Une seule fois par version et par passage ; il repasse dès qu'une correction arrive.
  const robotFait = useRef(new Set());
  // Une modification de l'atelier en test sur sa version d'aperçu passe avant tout : le robot teste l'aperçu, pas la version en ligne
  const testApercu = app?.brouillon?._test;
  const apercuEnTest = testApercu?.phase === "en_cours" && !(testApercu.en_reparation ?? []).length;
  const specApercu = useMemo(() => { if (!app?.brouillon?._test) return null; const { _modif, _test, ...sp } = app.brouillon; return sp; }, [app?.brouillon]); // eslint-disable-line no-unused-vars
  const cleRobot = apercuEnTest ? `apercu-${testApercu.debut}-${testApercu.passages ?? 0}` : app?.statut === "pret" && !testApercu && app?.verif?.phase === "en_cours" && !(app.verif.en_reparation ?? []).length ? `${app.version}-${app.verif.passages ?? 0}` : null;
  const robotActif = cleRobot && !robotFait.current.has(cleRobot) ? cleRobot : null;
  useEffect(() => {
    if (!robotActif || !app) return;
    const ecoute = async (e) => {
      if (e.data?.type !== "bingoo-verif" || e.data.slug !== app.slug || robotFait.current.has(robotActif)) return;
      robotFait.current.add(robotActif);
      try {
        // En plus des clics/erreurs, le robot transmet des signaux visuels mesurables quand le cadre les fournit.
        // Le serveur peut ainsi refuser/réparer une version fonctionnelle mais visuellement cassée.
        const visuel = e.data.visuel ?? {
          debordements: e.data.resultats?.filter?.((x) => x?.type === "overflow" || x?.type === "debordement") ?? [],
          collisions: e.data.resultats?.filter?.((x) => x?.type === "collision") ?? [],
          textesCoupes: e.data.resultats?.filter?.((x) => x?.type === "texte-coupe") ?? [],
          contrastes: e.data.resultats?.filter?.((x) => x?.type === "contraste") ?? [],
        };
        if (robotActif.startsWith("apercu-")) await fn("r/saas-app-verif-brouillon", { workspace_id: ws.id, app_id: app.id, passage: testApercu?.passages ?? 0, resultats: e.data.resultats, visuel });
        else await fn("r/saas-app-verif", { workspace_id: ws.id, app_id: app.id, version: app.version, resultats: e.data.resultats, visuel });
      } catch { /* le robot du serveur repasse dans les 10 minutes */ }
    };
    window.addEventListener("message", ecoute);
    return () => window.removeEventListener("message", ecoute);
  }, [robotActif]);
  // Studio : page affichée dans le canevas, mini-barre d'actions posée sur l'élément sélectionné
  useEffect(() => {
    const ecoute = (e) => {
      if (e.source !== cadreRef.current?.contentWindow) return;
      const d = e.data ?? {};
      if (d.type === "bingoo-atelier-page-active" && typeof d.page === "string") setPageActive(d.page);
      if (d.type === "bingoo-atelier-arbre" && Array.isArray(d.sections)) setArbre(d.sections);
      if (d.type === "bingoo-atelier-pret" || d.type === "bingoo-atelier-page-active") setTimeout(() => { try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-arbre" }, "*"); } catch (_) { /* aperçu fermé */ } }, 350);
      if (d.type === "bingoo-atelier-action") actionsStudio.current[d.action]?.();
    };
    window.addEventListener("message", ecoute);
    return () => window.removeEventListener("message", ecoute);
  }, []);
  useEffect(() => { if (studio) { if (!outil) setOutil("pointer"); if (["chat", "structure"].includes(panneau)) setPanneau("calques"); } else if (["nav", "reglages", "calques"].includes(panneau)) setPanneau("chat"); }, [studio]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { pousserOutil(); }, [studio]); // eslint-disable-line react-hooks/exhaustive-deps
  // Studio : la sélection reste toujours active (l'ancien atelier quittait l'outil après chaque modification)
  useEffect(() => { if (studio && !outil) setOutil("pointer"); }, [studio, outil]); // eslint-disable-line react-hooks/exhaustive-deps
  // Dans l'atelier, le SaaS existe déjà : pas besoin du SaaS d'origine (un SaaS lancé depuis une idée n'en a pas)
  if (!c.domaine && !(atelier && c.app)) return <Navigate to="/explorer/projets" replace />;
  // Lignes de préparation : jamais « analyse des pages de… » pour une idée (il n'y a pas de SaaS d'origine)
  const lect = c.idee && c.type === "outil" ? ["Lecture de ton idée et de ton aperçu", "Choix de l'allure : fond, couleurs, typographie"] : c.idee && c.type === "site" ? ["Lecture de ton idée et de ton aperçu", "Écriture des textes de ton site : accroche, services, prix, horaires"] : c.idee ? ["Lecture de ton idée et de ton aperçu", "Préparation du plan : écrans, données, formules"] : LECTURE(c.nom);
  const lignes = [
    ...lect.slice(0, etape >= 1 ? lect.length : 1).map((t, i) => ({ k: `l${i}`, t, ok: etape > i })),
    ...(etape >= 2 ? ecrans.map((e, i) => ({ k: `e${e.id}`, t: i < ecrits ? <>Écran « {e.titre} » écrit</> : <>J'écris l'écran « {e.titre} »</>, ok: i < ecrits })).filter((x, i) => i <= ecrits) : []),
    // Vérification : uniquement les vrais événements du robot et des corrections (jamais une animation scénarisée)
    ...(etape >= 3 && app?.verif?.phase ? (app.verif.journal ?? []).map((j, i, L) => ({ k: `j${i}`, t: j.t, ok: j.type === "ok" || j.type === "correction" && i < L.length - 1 || app.verif.phase === "fini" && j.type !== "probleme" && j.type !== "reste", alerte: j.type === "probleme" || j.type === "reste", long: true })) : []),
    ...(etape >= 3 && app?.verif?.phase === "en_cours" && (app.verif.journal ?? []).at(-1)?.type !== "info" ? [{ k: "attente", t: (app.verif.en_reparation ?? []).length ? "Correction en cours…" : "Je teste tous les écrans…", ok: false, long: true }] : []),
  ];
  const verifTxt = app?.verif?.phase === "fini" ? ((app.verif.reste ?? []).length ? `Terminé : ${ecrans.length} écrans écrits et testés, ${(app.verif.reste ?? []).length} encore à corriger` : `Terminé : ${ecrans.length} écrans écrits et testés, tout fonctionne`) : app?.verif?.phase === "en_cours" ? `En ligne : ${ecrans.length} écrans écrits, les tests continuent en arrière-plan` : `Terminé : ${ecrans.length} écrans écrits`;

  // Blocs partagés par l'atelier et le studio : la conversation avec Mingoo et l'intérieur du canevas
  const conversation = (<>
          <div ref={fil} hidden={atelier && !studio && panneau !== "chat"} className="st-fil min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5">
            {atelier ? (
              <Bingoo>
                <p>{studio ? <>{relaisMingoo?.idee ? <>On continue sur <b>{relaisMingoo.nom || nom || quoiProjet}</b>. J'ai gardé ton idée en tête. </> : null}{arriveeFraiche ? "J'ai terminé la construction et mes vérifications. " : "Ton projet est prêt. "}Sélectionne un élément ou dis-moi simplement ce que tu veux améliorer, je m'en occupe.</> : <>Bienvenue dans l'atelier de <b>{nom || quoiProjet}</b>. {fini ? "Essaie-le à droite, puis dis-moi ce que tu veux changer, en une phrase." : "J'ouvre ton SaaS…"}</>}</p>
                {fini && estSite && Array.isArray(spec?.site?.a_renseigner) && spec.site.a_renseigner.length > 0 && <div className="mt-3 space-y-1.5">{spec.site.a_renseigner.map((x) => <button key={x.id} type="button" onClick={() => { setDemande(x.phrase); setPanneau("chat"); setTimeout(() => { saisieRef.current?.focus(); const n = x.phrase.length; saisieRef.current?.setSelectionRange?.(n, n); }, 30); }} className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#E7C98B] bg-[#FFF8E8] px-3 py-2 text-left text-[13px] font-medium text-[#7A5600] hover:border-[#C9A24D]"><span>À faire : {x.texte}</span><span className="shrink-0 underline">Renseigner</span></button>)}</div>}
                {fini && <div className="mt-3 flex flex-wrap gap-1.5">{(estSite ? IDEES_SITE : IDEES_SAAS).slice(0, studio ? 3 : 99).map((x) => <button key={x} onClick={() => { setEcran(""); envoyer(x); }} disabled={occupe} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium hover:border-ink-faint disabled:opacity-50">{x}</button>)}</div>}
              </Bingoo>
            ) : <>
            {questions ? (
              <Bingoo>
                <p>Avant de construire ta version de {c.nom}, trois questions pour qu'elle soit vraiment <b>la tienne</b>. Tout est facultatif.</p>
                <div className="mt-3 space-y-2.5">
                  {[["nom", "Comment veux-tu l'appeler ?", "Laisse vide : Bingoo! propose un nom", 40], ["clients", "Qui sont tes clients, exactement ?", "Ex. les salons de coiffure à Lyon", 160], ["mieux", "Qu'est-ce que tu veux faire mieux que " + c.nom + " ?", "Ex. plus simple, moins cher, en français", 200]].map(([k, q, ph, n]) => (
                    <label key={k} className="block"><span className="text-[13px] font-semibold">{q}</span>
                      <input value={rep[k]} maxLength={n} onChange={(e) => setRep({ ...rep, [k]: e.target.value })} placeholder={ph} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-[13.5px] outline-none focus:border-[#1765E8]" /></label>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => { const t = [rep.nom.trim() && `Nom souhaité, à utiliser tel quel : ${rep.nom.trim()}`, rep.clients.trim() && `Clients visés : ${rep.clients.trim()}`, rep.mieux.trim() && `Ce que je veux faire mieux : ${rep.mieux.trim()}`].filter(Boolean).join(". "); angle.current = t || null; setRep({ ...rep, angle: t || null }); setQuestions(false); }} className="rounded-lg bg-[#1765E8] px-4 py-2 text-[13px] font-semibold text-white">Construire ma version</button>
                  <button onClick={() => { angle.current = null; setQuestions(false); }} className="rounded-lg px-3 py-2 text-[13px] font-semibold text-ink-soft hover:text-ink">Passer</button>
                </div>
              </Bingoo>
            ) : <>
            <Moi>{c.idee ? <>Construis mon idée : {c.ideeTexte}</> : <>Construis ma version de {c.nom}</>}</Moi>
            <Bingoo>
              <p>{c.idee && c.type === "outil" ? <>C'est parti : j'écris {c.apercu?.nom ?? "ton projet"} en une page, avec un design fait pour ton idée. Ensuite je l'ouvre et je l'essaie clic par clic avant de le mettre en ligne.</> : c.idee && c.type === "site" ? <>C'est parti : j'écris les textes de {c.apercu?.nom ?? "ton site"}, je le mets en ligne, puis je teste ton espace gérant (demandes, services, horaires). Ensuite, vérifie tes prix : ils sont proposés, à toi de mettre les vrais.</> : c.idee ? <>C'est parti : je construis {c.apercu?.nom ?? "ton idée"}, avec les {c.apercu?.ecrans?.length ?? ""} écrans de ton aperçu, puis je les teste un par un.</> : <>C'est parti. {c.nom} gagne déjà de l'argent : je construis ta version, avec ton nom, tes mots et ton design.</>}</p>
              <div className="mt-3 rounded-xl border border-line bg-[#FCFBF9] p-3">
                <div className="mb-2 flex items-center justify-between text-[12.5px] text-ink-soft"><span className="font-semibold text-ink">Construction</span><span className="tnum">{Math.round(pct)} %</span></div>
                <div className="mb-3 h-1 overflow-hidden rounded-full bg-[#ECEAE4]"><div className="h-full rounded-full bg-[#1765E8] transition-all duration-[1500ms]" style={{ width: `${pct}%` }} /></div>
                {fini ? (
                  <details className="text-[13.5px]"><summary className="flex cursor-pointer list-none items-center gap-2.5"><Coche ok /><span>{verifTxt}</span><span className="ml-auto text-[12px] text-ink-faint">Détails</span></summary>
                    <ul className="mt-2 space-y-1.5">{lignes.map((l) => <li key={l.k} className={cx("flex gap-2.5", l.long ? "items-start" : "items-center")}>{l.alerte ? <Alerte /> : <Coche ok />}<span className={cx("min-w-0", !l.long && "truncate")}>{l.t}</span></li>)}</ul></details>
                ) : <ul className="space-y-1.5">{lignes.map((l) => <li key={l.k} className={cx("rise flex gap-2.5 text-[13.5px]", l.long ? "items-start" : "items-center")}>{l.alerte ? <Alerte /> : <Coche ok={l.ok} />}<span className={cx("min-w-0", !l.long && "truncate", !l.ok && !l.alerte && "text-ink-soft")}>{l.t}</span></li>)}</ul>}
                {fini && (app?.verif?.reste ?? []).length > 0 && !occupe && (
                  <div className="mt-3 flex flex-wrap gap-2">{app.verif.reste.map((id) => { const e = (app.spec?.ecrans ?? []).find((x) => x.id === id); const err = (app.verif.resultats ?? []).find((r) => r.id === id)?.erreur ?? ""; if (!e) return null;
                    // Écran fait main : l'IA ne le réécrit pas, l'équipe est prévenue (alerte admin) : pas de bouton qui ne ferait rien
                    if (e.modele) return <span key={id} className="rounded-lg bg-paper px-3 py-1.5 text-[12.5px] text-ink-soft">« {e.titre} » : signalé à l'équipe Bingoo!, corrigé sous 24 h</span>;
                    if ((app.verif.offerts?.[id] ?? 0) >= 2) return <span key={id} className="rounded-lg bg-paper px-3 py-1.5 text-[12.5px] text-ink-soft">« {e.titre} » : décris le souci dans l'atelier</span>;
                    return <button key={id} onClick={() => envoyer(`Corrige l'écran « ${e.titre} » : ${String(err).slice(0, 300) || "il ne fonctionne pas correctement"}`, id)} className="rounded-lg border border-[#F5C9A8] bg-[#FFF7F0] px-3 py-1.5 text-[12.5px] font-semibold text-[#0F4FC0] hover:bg-[#FDECD8]">Corriger « {e.titre} » · offert</button>;
                  })}</div>
                )}
              </div>
            </Bingoo>
            {projet?.nom && (
              <Bingoo>
                <p>Ta version s'appelle <b>{projet.nom}</b>.{projet.pitch ? ` ${projet.pitch}` : ""}</p>
                {projet.pense ? <Reflexion pense={projet.pense} enCours={!fini} /> : projet.cible && <p className="mt-1.5 text-ink-soft">Pour : {projet.cible}</p>}
              </Bingoo>
            )}
            </>}
            </>}
            {fini && !atelier && (
              <Bingoo>
                {estApp && <div className="mb-3"><p className="mb-2"><b>{nom} est prête.</b> Essaie-la sur ton téléphone :</p><AppTelephone app={app} wsId={ws.id} /></div>}
                <p>{estSite ? <><b>{nom} est en ligne.</b> C'est ton vrai site, à droite. En bas de page, « Espace gérant » : crée ton accès avec l'adresse e-mail de ton compte, puis vérifie tes prix et ajoute ton téléphone. Les demandes de tes visiteurs t'arrivent par e-mail.</> : <><b>{nom} est en ligne.</b> Essaie-le à droite : crée un compte, ajoute des données, clique partout. C'est ton vrai SaaS.</>}</p>
                <CartePublie lien={lien} nom={nom} estSite={estSite} />
                {/* Idée hors modèle : construite sur le logiciel le plus proche ; ce qui n'est pas couvert est dit franchement */}
                {app?.spec?.couverture && <div className="mt-3 rounded-xl border border-black/10 bg-white p-3.5 text-[13.5px] text-[#1A1A1A]">
                  <p><b>Construit sur un logiciel déjà testé</b>{app.spec.couverture.ajoutes?.length ? <>, avec {app.spec.couverture.ajoutes.length} écran{app.spec.couverture.ajoutes.length > 1 ? "s" : ""} en plus pour ton idée : {app.spec.couverture.ajoutes.join(", ")}</> : ""}.</p>
                  {app.spec.couverture.non_couvert?.length > 0
                    ? <><p className="mt-2 font-semibold">Pas encore dans cette version :</p><ul className="mt-1 list-disc pl-5">{app.spec.couverture.non_couvert.map((x) => <li key={x}>{x}</li>)}</ul><p className="mt-1.5 opacity-70">Demande-les dans l'Atelier, une par une : Bingoo! les ajoute et les teste.</p></>
                    : <p className="mt-1.5 opacity-70">Tout ce que tu as décrit est couvert.</p>}
                </div>}
                {ws?.plan === "essai" && <div className="mt-3 rounded-xl border-2 border-[#1765E8]/40 bg-[#FFF4EE] p-3.5 text-[13.5px]">
                  <p><b>Il est à toi, offert.</b> Pour le faire évoluer en discutant avec moi : <b>Student, 9,99 € par mois</b> avec l'e-mail de ton école, ou <b>Entrepreneur, 19,99 € par mois</b> (ton nom de domaine, sans le badge). Sans engagement.</p>
                  <button onClick={() => nav("/abonnement")} className="mt-2.5 rounded-lg bg-[#1765E8] px-3.5 py-2 text-[13px] font-bold text-white">Voir les offres</button>
                </div>}
                <p className="mt-1.5">Dis-moi ce que tu veux changer, en une phrase.</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{(estSite ? IDEES_SITE : IDEES_SAAS).map((x) => <button key={x} onClick={() => { setEcran(""); envoyer(x); }} disabled={occupe} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium hover:border-ink-faint disabled:opacity-50">{x}</button>)}</div>
              </Bingoo>
            )}
            {!echanges.length && app?.verif && (app.verif.atelier || app.brouillon?._test || (app.verif.dernier_atelier?.annule && Date.now() - new Date(app.verif.dernier_atelier.at ?? 0).getTime() < 24 * 3600e3)) && (
              <Bingoo><p className="font-semibold">Ta dernière modification</p><TestAtelier x={{ publieA: app.verif.atelier || app.brouillon?._test ? "" : String(app.verif.dernier_atelier?.at ?? "") }} verif={app.verif} apercu={app.brouillon} /></Bingoo>
            )}
            {echanges.map((x, i) => (
              <div key={i} className="space-y-5">
                <Moi>{x.element && <span className="mb-1 block text-[12px] text-ink-soft">◎ {x.element}</span>}{x.moi.split("\n\nPlan validé")[0]}{x.moi.includes("\n\nPlan validé") && <span className="mt-1 block text-[12px] text-ink-soft">selon le plan validé</span>}{x.images?.length > 0 && <span className="mt-1.5 flex gap-1.5">{x.images.map((m) => <img key={m.url} src={m.url} alt="" className="h-12 w-12 rounded-lg object-cover" />)}</span>}</Moi>
                <Bingoo>
                  {x.etat === "variantes-encours" ? <p className="flex items-center gap-2.5 text-ink-soft"><Coche ok={false} />J'explore trois directions, sans toucher à ton site…</p>
                    : x.etat === "variantes" ? <div>
                      <div className="mb-3"><p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">Design Director · 3 directions</p><p className="mt-1 text-[13.5px] text-ink-soft">{x.plan?.resume}</p></div>
                      <div className="grid gap-2.5">
                        {(x.plan?.variantes ?? []).map((v, vk) => <div key={v.id ?? vk} className="rounded-xl border border-line bg-[#FCFBF9] p-3.5 transition hover:border-[#9DB7EA]">
                          <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{v.nom}</p><p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-soft">{v.promesse}</p></div><span className="rounded-full bg-white px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-ink-faint">{vk + 1}/3</span></div>
                          <ul className="mt-2.5 space-y-1 text-[12.5px] text-ink-soft">{(v.etapes ?? []).map((e, k) => <li key={k} className="flex gap-2"><span className="text-[#1765E8]">•</span><span>{e}</span></li>)}</ul>
                          {v.mobile && <p className="mt-2 border-t border-line pt-2 text-[11.5px] text-ink-faint"><b className="text-ink-soft">Téléphone :</b> {v.mobile}</p>}
                          <button disabled={occupe} onClick={() => { const a = x.attente; setEchanges((l) => l.map((y, j) => j === i ? { ...y, etat: "variantes-lance", varianteChoisie: v.nom } : y)); envoyer(`Applique la direction « ${v.nom} » choisie dans l'exploration de design. ${v.consigne}\n\nExigence : conserve tous les faits, liens et fonctionnalités. Le résultat doit être cohérent sur ordinateur et téléphone.`, a?.ecran || "", { texte: v.consigne, ecran: a?.ecran, images: [], element: a?.element, ia: true }); }} className="mt-3 rounded-lg bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-40">Construire cette direction</button>
                        </div>)}
                      </div>
                      <p className="mt-2.5 text-[11.5px] text-ink-faint">Aucune proposition n'a encore modifié le projet.</p>
                    </div>
                    : x.etat === "variantes-lance" ? <p className="text-[13px] text-ink-soft">Direction <b>{x.varianteChoisie}</b> choisie · construction lancée ↓</p>
                    : x.etat === "plan-encours" ? <p className="flex items-center gap-2.5 text-ink-soft"><Coche ok={false} />J'écris mon plan, sans rien toucher…</p>
                    : x.etat === "plan" || x.etat === "plan-lance" ? <div className="rounded-xl border border-line bg-[#FCFBF9] p-3.5">
                      <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">Mon plan</p>
                      <p className="mt-1 font-medium">{x.plan.resume}</p>
                      <ol className="mt-2 space-y-1 text-[13.5px] text-ink-soft">{x.plan.etapes.map((e, k) => <li key={k} className="flex gap-2"><span className="tabular-nums text-ink-faint">{k + 1}.</span><span>{e}</span></li>)}</ol>
                      {x.plan.ecrans?.length > 0 && <p className="mt-2 text-[12.5px] text-ink-faint">Touché : {x.plan.ecrans.join(", ")}</p>}
                      {x.plan.question && <p className="mt-2 text-[13.5px] text-[#9A3412]">{x.plan.question}</p>}
                      {x.etat === "plan" ? <div className="mt-3 flex flex-wrap gap-2">
                        <button disabled={!!x.attente?.projetMemoire && (occupe || testEnCours || !fini || echanges.some(y => y.idMemoire))} onClick={() => { setEchanges((l) => l.map((y, k) => (k === i ? { ...y, etat: "plan-lance" } : y))); const a = x.attente; envoyer(`${a.texte}\n\nPlan validé par le membre, à suivre :\n${x.plan.etapes.map((e, k) => `${k + 1}. ${e}`).join("\n")}`, a.ecran || "", { ...a, ia: true }); }} className="rounded-lg bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-white">Construire ce plan</button>
                        <button onClick={() => { setEchanges((l) => l.filter((_, k) => k !== i)); setDemande(x.attente.texte); saisieRef.current?.focus(); }} className="rounded-lg border border-line bg-white px-3.5 py-1.5 text-[13px] font-semibold">Changer ma demande</button>
                      </div> : <p className="mt-2 text-[12.5px] text-ink-faint">Plan lancé ↓</p>}
                    </div>
                    : x.etat === "encours-sansia" ? <p className="flex items-center gap-2.5 text-ink-soft"><Coche ok={false} />{x.info || "J'applique…"}</p>
                    : x.etat === "reponse" ? <div className="text-[13.5px]"><p className="whitespace-pre-line">{x.reponse}</p>{x.choix?.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{x.choix.map((c, k) => <button key={k} disabled={occupe} onClick={async () => { if (c.remplir) { setDemande(c.remplir); saisieRef.current?.focus(); return; }
                      if (c.action === "ouvrir") { window.open(lien, "_blank", "noopener"); return; }
                      if (c.action === "videos") { location.hash = "#/explorer/motion"; return; }
                      if (c.action === "paiements") { location.hash = "#/explorer/mon-saas"; return; }
                      if (c.action === "exporter-video") { exporterVideoChat(c.video_id); return; }
                      if (c.action === "brouillon") { try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, quoi: "brouillon", actif: true }); await recharger(); faitsRef.current = {}; setEchanges((l) => [...l, { etat: "info", info: "Mode brouillon activé : les visiteurs gardent la version actuelle jusqu'à ce que tu publies.", sansIA: true }]); } catch (e) { setEchanges((l) => [...l, { etat: "ko", erreur: e.message, sansIA: true }]); } return; }
                      envoyer(c.texte, undefined, undefined, { force: c.cle, el: x.el, affiche: c.label, ia: !!c.ia }); }} className="rounded-full border border-line bg-white px-3 py-1 text-[12.5px] font-semibold hover:border-[#1765E8] hover:text-[#1765E8] disabled:opacity-40">{c.label}</button>)}</div>}</div>
                    : x.etat === "info" ? <p className="text-[13.5px] text-ink-soft">{x.info}</p>
                    : x.etat === "choix" ? <div><p className="text-[13.5px]">{x.question}</p><div className="mt-2 flex flex-wrap gap-1.5">{x.choix.map((c, k) => <button key={k} disabled={occupe} onClick={() => { setEchanges((l) => l.map((y, j) => (j === i ? { ...y, etat: "info", info: `${x.question} → ${c.label}` } : y))); if (c.remplir) { setDemande(c.remplir); saisieRef.current?.focus(); return; } envoyer(c.texte, undefined, undefined, { force: c.cle, confirmeLiens: c.confirmeLiens, el: x.el, affiche: c.label }); }} className="rounded-full border border-line bg-white px-3 py-1 text-[12.5px] font-semibold hover:border-[#1765E8] hover:text-[#1765E8] disabled:opacity-40">{c.label}</button>)}</div></div>
                    : x.etat === "inconnu" ? <div className="text-[13.5px]"><p>{x.apercu ? "L'aperçu ne répond pas encore (il se recharge) : rien n'a été modifié. Renvoie ta demande dans un instant." : <>Je n'ai pas compris{x.morceau && x.morceau !== x.moi ? ` « ${x.morceau} »` : ""} : rien n'a été modifié. Tu voulais peut-être :</>}</p><div className="mt-2 flex flex-wrap gap-1.5">{(x.idees?.length ? x.idees : EXEMPLES.slice(0, 4).map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), texte: t }))).map((c) => <button key={c.label} disabled={occupe} onClick={() => {
                      setEchanges((l) => l.map((y, j) => (j === i ? { ...y, etat: "info", info: `→ ${c.label}` } : y)));
                      if (c.action === "photo") { if (c.src) { imageVisee.current = c.src; fichierImage.current?.click(); } else setOutil("image"); return; }
                      if (c.action === "selectionner") { setOutil("pointer"); return; }
                      if (c.action === "exporter-video") { exporterVideoChat(c.video_id); return; }
                      if (/«\s*(ancien|nouveau)/.test(c.texte ?? "")) { setDemande(c.texte); saisieRef.current?.focus(); return; }
                      envoyer(c.texte, undefined, undefined, { el: x.el, force: c.cle, ia: !!c.ia, affiche: c.label }); }} className={cx("rounded-full border px-3 py-1 text-[12.5px] font-semibold disabled:opacity-40", c.ia ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-[#1765E8] hover:text-[#1765E8]")}>{c.label}</button>)}<button disabled={occupe} onClick={() => { setEchanges((l) => l.map((y, j) => (j === i ? { ...y, etat: "info", info: "Confié à Bingoo! ↓" } : y))); envoyer(x.moi, undefined, undefined, { ia: true, el: x.el }); }} className="rounded-full bg-ink px-3 py-1 text-[12.5px] font-semibold text-white disabled:opacity-40">Confier à Bingoo! (compte comme une modification)</button><button onClick={() => { setDemande(x.moi); saisieRef.current?.focus(); }} className="rounded-full border border-line bg-white px-3 py-1 text-[12.5px] font-semibold">Reformuler</button></div></div>
                    : x.etat === "ok" && x.sansIA ? <div><p className="flex items-center gap-2.5"><Coche ok />{app?.publie != null && !x.video ? "Fait, dans ton brouillon." : "Fait."}</p>{x.faits?.length > 0 && <ul className="mt-1.5 ml-8 list-disc text-[13.5px] text-ink-soft">{x.faits.map((f) => <li key={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</li>)}</ul>}{x.avertissement && <p className="mt-1.5 ml-8 text-[12.5px] text-amber-700">{x.avertissement}</p>}{x.video && <div className="mt-2 ml-8 flex flex-wrap gap-1.5"><button onClick={() => { try { localStorage.setItem("bingoo-video-choisie", x.video.id); } catch { /* stockage indisponible */ } location.hash = "#/explorer/motion"; }} className="rounded-full border border-line bg-white px-3 py-1 text-[12.5px] font-semibold hover:border-[#1765E8] hover:text-[#1765E8]">Voir la vidéo</button><button disabled={occupe} onClick={() => exporterVideoChat(x.video.id)} className="rounded-full border border-line bg-white px-3 py-1 text-[12.5px] font-semibold hover:border-[#1765E8] hover:text-[#1765E8] disabled:opacity-40">Exporter le MP4</button></div>}{x.annulable && <button onClick={() => envoyer("annule ça")} disabled={occupe} className="mt-1.5 ml-8 text-[12.5px] font-semibold text-ink-soft underline-offset-2 hover:underline disabled:opacity-40">↶ Annuler</button>}</div>
                    : x.etat === "encours" ? <div><p className="flex items-center gap-2.5 text-ink-soft"><Coche ok={false} />Je modifie {quoiProjet}…</p><p className="mt-1 ml-8 text-[12.5px] text-ink-faint">{modifEtape ? `${modifEtape}. L'aperçu se met à jour tout seul.` : "Ta demande est bien gardée. L'aperçu se met à jour tout seul dès que la nouvelle version est prête."}</p></div>
                    : x.etat === "verification" ? <div><p className="flex items-center gap-2.5 text-ink-soft"><Coche ok={false} />J'ai fini la modification. Je vérifie le rendu et je corrige tout seul si quelque chose ne va pas…</p>{x.faits?.length > 0 && <ul className="mt-1.5 ml-8 list-disc text-[13px] text-ink-faint">{x.faits.map((f) => <li key={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</li>)}</ul>}</div>
                    : x.etat === "verification-refusee" ? <div><p className="text-[#B42318]">{x.erreur}</p><p className="mt-1 text-[12.5px] text-ink-soft">Je n'ai rien publié de cassé. Tu peux me le demander autrement.</p></div>
                    : x.etat === "ok" ? <div><p className="flex items-center gap-2.5"><Coche ok />{x.verificationOk ? "C'est fait. J'ai vérifié le résultat avant de le mettre en ligne." : x.publieA ? "Modification écrite." : app?.publie != null ? "C'est dans ton brouillon, regarde l'aperçu. Clique sur « Publier mes changements » pour le mettre en ligne." : "C'est en ligne, regarde l'aperçu."}{x.credit ? " (25 crédits utilisés)" : ""}</p><TestAtelier x={x} verif={app?.verif} apercu={app?.brouillon} />{x.faits?.length > 0 && <ul className="mt-1.5 ml-8 list-disc text-[13.5px] text-ink-soft">{x.faits.map((f) => <li key={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</li>)}</ul>}{x.rates?.length > 0 && <p className="mt-1 ml-8 text-[13px] text-[#9A3412]">{x.rates.join(" ; ")}</p>}{x.versionAvant && <button onClick={() => restaurer(x.versionAvant)} disabled={occupe} title="Annuler dans les 48 h : la modification (ou le crédit) t'est rendue" className="mt-1.5 ml-8 text-[12.5px] font-semibold text-ink-soft underline-offset-2 hover:underline disabled:opacity-40">↶ Pas ce que tu voulais ? Annule, elle t'est rendue</button>}</div>
                      : estErreurQuota(x.erreur) ? <QuotaAtteint plan={ws?.plan} nav={nav} erreur={x.erreur} />
                      : <p className="text-[#B42318]">{x.erreur}</p>}
                </Bingoo>
              </div>
            ))}
            {/* Le robot de Bingoo! (construction ET atelier) : toujours monté, hors de tout message, pour tester chaque version */}
            {robotActif && app && <AppCadre key={robotActif} slug={app.slug} spec={robotActif.startsWith("apercu-") && specApercu ? specApercu : app.spec} version={app.version} verif className="pointer-events-none absolute -left-[9999px] top-0 h-[800px] w-[1200px]" />}
            {erreur && (
              <Bingoo>
                {/Un autre (SaaS|site) coûte/.test(erreur) ? <>
                  <p>{erreur}</p>
                  {/il te manque/.test(erreur)
                    ? <button onClick={() => nav("/abonnement")} className="mt-2.5 rounded-lg bg-ink px-4 py-2 text-[13px] font-semibold text-white">Recharger mes crédits</button>
                    : <button onClick={() => { parCredits.current = true; setErreur(null); setEssai((e) => e + 1); }} className="mt-2.5 rounded-lg bg-ink px-4 py-2 text-[13px] font-semibold text-white">Construire avec mes crédits</button>}
                </> : LIMITE_JOUR.test(erreur) ? <>
                  {/* Limite du jour : « Relancer » ne servirait à rien, on montre l'abonnement */}
                  <p>{erreur} Rien n'est perdu : ton projet t'attend ici.</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button onClick={() => nav("/abonnement")} className="rounded-lg bg-ink px-4 py-2 text-[13px] font-semibold text-white">Voir les formules</button>
                    <button onClick={() => nav("/explorer/projets")} className="rounded-lg border border-line px-4 py-2 text-[13px] font-semibold">Retour à mes projets</button>
                  </div>
                </> : <>
                  <p>Petit contretemps : {erreur} Rien n'est perdu, je reprends là où je me suis arrêté.</p>
                  <button onClick={() => { setErreur(null); setEssai((e) => e + 1); }} className="mt-2.5 rounded-lg bg-ink px-4 py-2 text-[13px] font-semibold text-white">Relancer</button>
                </>}
              </Bingoo>
            )}
          </div>
          {/* Photos d'exemple du modèle encore sur le site (3 déc. 2026) : on les fait remplacer, en un clic */}
          {fini && (() => { const n = Object.values(app?.spec?.site?.page?.images ?? {}).filter((x) => x?.exemple).length; return n > 0 && (
            <div className="mx-3 mb-0 mt-2 flex items-center gap-3 rounded-xl border border-[#F5C9A8] bg-[#FFF6EF] px-3 py-2.5 text-[13px] text-[#7C2D12]">
              <span className="flex-1"><b>{n} photo{n > 1 ? "s" : ""} d'exemple</b> sur ton site, pour donner envie. Remplace-{n > 1 ? "les" : "la"} par les tiennes : clique sur une photo dans l'aperçu.</span>
              <button type="button" onClick={() => setOutil("image")} className="shrink-0 rounded-lg bg-[#C2410C] px-3 py-1.5 text-[12.5px] font-semibold text-white">Mettre mes photos</button>
            </div>); })()}
          {/* La zone de saisie */}
          <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} className="shrink-0 border-t border-line p-3">
            <div className={cx("rounded-2xl border bg-white p-2.5 transition", fini ? "border-line focus-within:border-ink-faint focus-within:shadow-[0_8px_30px_-18px_rgba(21,23,42,.4)]" : "border-line opacity-60")}>
              {commentaires.length > 0 && <div className="mb-2 space-y-1 border-b border-line px-1 pb-2">
                <div className="flex items-center justify-between"><p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">Remarques épinglées · {commentaires.length}</p>
                  <button type="button" onClick={traiterRemarques} disabled={!fini || remarqueEnvoi > 0} className="rounded-md bg-[#1765E8] px-2.5 py-1 text-[12px] font-semibold text-white disabled:opacity-40">Faire traiter par Bingoo!</button></div>
                {commentaires.map((c, i) => <div key={c.id} className="flex items-center gap-2 text-[13px]"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full rounded-bl-sm bg-[#1765E8] text-[11px] font-bold text-white">{i + 1}</span><span className="min-w-0 flex-1 truncate" title={c.element}>{c.texte}</span><button type="button" aria-label="Retirer la remarque" onClick={() => retirerRemarques([c.id])} className="text-ink-faint hover:text-ink">×</button></div>)}
              </div>}
              {file.length > 0 && <div className="mb-2 space-y-1 border-b border-line px-1 pb-2">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">En attente · {file.length}</p>
                {file.map((x, i) => <div key={i} className="flex items-center gap-2 text-[13px]"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#F1EFEA] text-[11px] font-bold tabular-nums text-ink-soft">{i + 1}</span><span className="min-w-0 flex-1 truncate">{x.texte}</span><button type="button" aria-label="Retirer de la file" onClick={() => setFile((f) => f.filter((_, k) => k !== i))} className="text-ink-faint hover:text-ink">×</button></div>)}
              </div>}
              {(element || jointes.length > 0 || envoiImage) && <div className="mb-1.5 flex flex-wrap items-center gap-1.5 px-1">
                {element && <span className="flex max-w-full items-center gap-1.5 rounded-lg bg-[#FFF1EA] px-2 py-1 text-[12px] text-[#9A3412]"><span className="truncate">◎ {element.description}</span><button type="button" aria-label="Retirer l'élément" onClick={deselectionner} className="font-bold">×</button></span>}
                {jointes.map((m) => <span key={m.url} className="relative"><img src={m.url} alt={m.nom} className="h-10 w-10 rounded-lg object-cover ring-1 ring-line" /><button type="button" aria-label="Retirer l'image" onClick={() => setJointes((l) => l.filter((y) => y.url !== m.url))} className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-ink text-[10px] text-white">×</button></span>)}
                {envoiImage && <span className="text-[12px] text-ink-faint">Image en cours d'envoi…</span>}
              </div>}
              {fini && !occupe && !demande && echanges.length > 0 && <div className="mb-1.5 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">{(estSite ? IDEES_SITE : IDEES_SAAS).map((x) => <button key={x} type="button" onClick={() => { setDemande(x); saisieRef.current?.focus(); }} className="shrink-0 rounded-full border border-line bg-white px-3 py-1 text-[12px] font-medium text-ink-soft hover:border-ink/30 hover:text-ink">{x}</button>)}</div>}
              {app && <VoixStudio key={ws.id + ":" + app.id} dernier={echanges.at(-1)} ajouter={texte => { setDemande(val => val.trim() ? val.trimEnd() + " " + texte : texte); saisieRef.current?.focus(); }} />}
              <textarea ref={saisieRef} value={demande} onChange={(e) => setDemande(e.target.value)} disabled={!app} rows={2}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); envoyer(); } }}
                placeholder={!fini ? `Écris déjà ta première demande : ${NOM_MASCOTTE} la lance dès que la construction est finie` : occupe ? "Écris la suivante : elle attend son tour" : element ? "Que veux-tu changer sur cet élément ?" : `Demande un changement à ${NOM_MASCOTTE}…`}
                className="block w-full resize-none bg-transparent px-1.5 text-[14.5px] outline-none placeholder:text-ink-faint" />
              <div className="mt-1.5 flex items-center gap-2">
                <select value={ecran} onChange={(e) => setEcran(e.target.value)} disabled={!fini} className={cx("min-w-0 max-w-[60%] truncate rounded-lg border border-line bg-[#FCFBF9] px-2 py-1 text-[12.5px] text-ink-soft", studio && "hidden")}>
                  <option value="">Où : {NOM_MASCOTTE} choisit</option>
                  {ecrans.map((e) => <option key={e.id} value={e.id}>Où : {e.titre}</option>)}
                </select>
                <input ref={fichierRef} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" onChange={(e) => { joindre(e.target.files); e.target.value = ""; }} />
                <button type="button" onClick={() => fichierRef.current?.click()} disabled={!fini || occupe || jointes.length >= 4} title="Joindre une image : ton logo, une photo, ou une capture d'un site à imiter" aria-label="Joindre une image" className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-[#F1EFEA] disabled:opacity-30">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.5l-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.4-8.4" /></svg>
                </button>
                <button type="button" onClick={() => setModePlan((v) => !v)} disabled={!fini} title="Mode plan : Bingoo! te montre ce qu'il va faire avant de toucher à ton SaaS (gratuit)" className={cx("rounded-lg px-2.5 py-1 text-[12.5px] font-semibold disabled:opacity-30", modePlan ? "bg-[#1765E8] text-white" : "text-ink-soft hover:bg-[#F1EFEA]")}>{studio ? "Plan" : "Plan d'abord"}</button>
                <div className="flex-1" />
                <button type="submit" disabled={!app || demande.trim().length < 3} aria-label={occupe || !fini ? "Ajouter à la file" : "Envoyer"} title={occupe || !fini ? "Ajouter à la file : Bingoo! la lance dès qu'il est libre" : "Envoyer"} className="grid h-8 w-8 place-items-center rounded-full bg-ink text-white disabled:opacity-30">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </button>
              </div>
            </div>
            {/* Une seule ligne : ce qu'il reste. Le détail (crédits, retouches, remise à zéro) au survol, et en clair seulement quand il ne reste plus rien */}
            {conso && (() => {
              const max = conso.mod?.max ?? 30, reste = Math.max(0, max - (conso.mod?.utilise ?? 0));
              const d = conso.repart ? new Date(conso.repart) : null;
              const repart = d ? (d.getDate() === 1 ? "1er" : d.getDate()) + " " + d.toLocaleDateString("fr-FR", { month: "long" }) : null;
              const detail = [`Modifications : ${max - reste} sur ${max} ce mois`, `Crédits : ${conso.credits} (25 par modification en plus)`, repart && `Nouvelles modifications le ${repart}`, conso.retouches && `Double-clic sur l'aperçu, outils Image et Style : ${conso.retouches.utilise} sur ${conso.retouches.max} retouches ce mois`, "Un défaut trouvé par notre test est corrigé gratuitement, une modification annulée t'est rendue"].filter(Boolean).join("\n");
              return <p title={detail} className="mt-1.5 cursor-help px-1 text-[11.5px] text-ink-faint">
                {reste > 0 ? <><b className="font-semibold text-ink-soft tabular-nums">{reste}</b> modification{reste > 1 ? "s" : ""} restante{reste > 1 ? "s" : ""} ce mois</>
                  : conso.credits > 0 ? <>Modifications du mois utilisées : 25 crédits par demande ({conso.credits} restant{conso.credits > 1 ? "s" : ""})</>
                  : <>Modifications du mois utilisées · {ws?.plan === "explorer_pro" ? <button type="button" onClick={() => nav("/abonnement#lancer-pro")} className="font-semibold text-[#1765E8] underline">passer à Pro (100 par mois)</button> : <button type="button" onClick={() => nav("/abonnement")} className="font-semibold text-ink-soft underline">{GRATUITS.includes(ws?.plan) ? "prendre un abonnement" : "recharger des crédits"}</button>}{repart ? <> ou attendre le {repart}</> : null}</>}
                <span className="text-[#2F7A4D]"> · Tu ne paies jamais nos erreurs</span>
              </p>;
            })()}
          </form>
  </>);
  const iframeApercu = (<>
            {fini ? <iframe ref={cadreRef} key={cle} title={`Aperçu de ${nom}`} src={lienApercu} onLoad={() => pousserOutil()} className={cx("absolute inset-0 h-full w-full border-0", outil && !studio && "ring-2 ring-inset ring-[#1765E8]")} />
              : specEnDirect(app?.brouillon ?? (app?.statut === "pret" ? app?.spec : null)) ? <EnDirect app={app} etape={etape} /> : <Assemblage nom={nom} couleur={couleur} ecrans={ecrans} ecrits={ecrits} etape={etape} enPause={LIMITE_JOUR.test(erreur ?? "")} />}
  </>);
  const calquesApercu = (<>
            <input ref={fichierImage} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; remplacerImage(f); }} />
            {fini && echangeDe && <div className="absolute left-1/2 top-3 z-20 flex w-[min(560px,calc(100%-24px))] -translate-x-1/2 items-center gap-2 rounded-xl bg-ink/95 p-1.5 shadow-2xl">
              <span className="min-w-0 flex-1 truncate px-2 text-[13px] text-white/85">Clique sur l'autre image à échanger avec {echangeDe.description}</span>
              <button type="button" onClick={() => { echangeRef.current = null; setEchangeDe(null); }} className="shrink-0 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white/70 hover:text-white">Annuler</button>
            </div>}
            {fini && outil === "image" && imageCible && <div className="absolute left-1/2 top-3 z-20 flex w-[min(560px,calc(100%-24px))] -translate-x-1/2 items-center gap-2 rounded-xl bg-ink/95 p-1.5 shadow-2xl">
              <span className="min-w-0 flex-1 truncate px-2 text-[13px] text-white/80">Remplacer {imageCible}</span>
              <button type="button" onClick={() => { fichierImage.current?.click(); setImageCible(null); }} className="shrink-0 rounded-lg bg-[#1765E8] px-3 py-1.5 text-[12.5px] font-semibold text-white">Choisir ma photo</button>
              <button type="button" onClick={() => { const e = { src: imageVisee.current, description: imageCible }; echangeRef.current = e; setEchangeDe(e); setImageCible(null); setOutil("image"); }} className="shrink-0 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-white/85 hover:bg-white/10" title="Échanger la place de cette image avec une autre image de la page">⇄ Échanger</button>
              <button type="button" onClick={() => { setImageCible(null); imageVisee.current = null; }} aria-label="Annuler" className="shrink-0 px-2 text-white/70 hover:text-white">×</button>
            </div>}
            {fini && outil === "police" && <PanneauPolices polices={polices} essayer={essayerPolice} enregistrer={enregistrerPolice} couleur={couleurEssai} couleurActuelle={app?.spec?.design?.couleurs?.primary ?? app?.spec?.couleur} essayerCouleur={essayerCouleur} annuler={() => { setPolices(null); setCouleurEssai(null); setOutil(null); setCle((k) => k + 1); }} app={app} ws={ws} apres={() => { reload?.(); setCle((k) => k + 1); }} />}
            {fini && element?.chemin && outil === "commenter" && <div className="absolute left-1/2 top-3 z-20 flex w-[min(560px,calc(100%-24px))] -translate-x-1/2 items-center gap-2 rounded-xl bg-ink/95 p-1.5 shadow-2xl">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1765E8] text-[12px] font-bold text-white">{commentaires.length + 1}</span>
              <input autoFocus value={remarque} onChange={(e) => setRemarque(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") epingler(); if (e.key === "Escape") deselectionner(); }} placeholder={`Ta remarque sur ${element.description.slice(0, 40)}…`} className="min-w-0 flex-1 bg-transparent px-1 text-[13.5px] text-white outline-none placeholder:text-white/45" />
              <button type="button" onClick={epingler} disabled={remarque.trim().length < 2} className="shrink-0 rounded-lg bg-[#1765E8] px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-40">Épingler</button>
              <button type="button" onClick={deselectionner} aria-label="Annuler" className="shrink-0 px-2 text-white/70 hover:text-white">×</button>
            </div>}
            {fini && element?.chemin && outil !== "commenter" && <BarreSelection element={element} retoucher={retoucher} fermer={deselectionner} avance={central && !!element?.bx} gesteElement={gesteElement} studio={central && !!element?.bx}
              editer={() => { try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-editer" }, "*"); } catch (_) { /* rien */ } }}
              demander={() => saisieRef.current?.focus()} />}
            {occupe && <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-[#ECEAE4]"><div className="h-full w-1/3 animate-[barre_1.2s_ease-in-out_infinite] bg-[#1765E8]" /></div>}
            {occupe && fini && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-white/45 backdrop-blur-[1.5px]">
              <div className="flex max-w-[86%] items-center gap-3 rounded-2xl bg-ink/90 px-5 py-3.5 text-white shadow-2xl">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#1765E8] pulse-dot" />
                <div className="min-w-0"><p className="text-[14px] font-semibold">{NOM_MASCOTTE} applique ta demande</p><p className="truncate text-[12.5px] text-white/65">{modifEtape || "Je lis ta demande…"} · l'aperçu se met à jour tout seul</p></div>
              </div>
            </div>}
  </>);
  if (studio) {
    const sectionsPage = pageActive === "accueil" ? spec?.site?.page?.sections ?? [] : (spec?.site?.pages ?? []).find((x) => x.slug === pageActive)?.sections ?? [];
    const envoyerCadre = (m) => { try { cadreRef.current?.contentWindow?.postMessage(m, "*"); } catch (_) { /* aperçu pas prêt */ } };
    const contexteMingoo = element?.description ? `Sélection : ${element.description}` : `Page ${pageActive === "accueil" ? "d'accueil" : `« ${(spec?.site?.pages ?? []).find((x) => x.slug === pageActive)?.titre ?? pageActive} »`}`;
    const enveloppe = (n) => <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">{n}</div>;
    return (
      <Studio nom={nom ?? spec?.nom ?? ""} mascotte={mascotte} nomMascotte={NOM_MASCOTTE} occupe={occupe} fini={fini}
        vue={vue} setVue={setVue} annuler={() => envoyer("annule")} retablir={() => envoyer("rétablis")} lienOuvrir={lien}
        partager={<BoutonPartager lien={lien} nom={nom} estSite={estSite} app={app} action={async (corps) => { try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, ...corps }); await recharger(); if (corps.quoi === "abandonner") setCle((k) => k + 1); } catch (x) { setEchanges((l) => [...l, { moi: corps.quoi === "publier" ? "Publier mes changements" : "Mode brouillon", etat: "ko", erreur: x.message }]); } }} />}
        quitter={() => nav("/explorer/projets")}
        variantes={async () => {
          if (occupe || !fini) return;
          const texte = briefVariantes({ page: pageActive, element: element?.description ?? null, nombre: 3 });
          const n = echanges.length, el0 = element;
          const elementContexte = el0?.description ? [el0.description, el0.section ? `section=${el0.section}` : "", Number.isInteger(el0.sectionIndex) && el0.sectionIndex >= 0 ? `ordre=${el0.sectionIndex + 1}/${el0.sectionsOrdre?.length ?? "?"}` : "", el0.sectionsOrdre?.length ? `sections=${el0.sectionsOrdre.join(">")}` : ""].filter(Boolean).join(" | ") : null;
          setPanneau("chat");
          setEchanges((l) => [...l, { moi: "Propose-moi 3 variantes de design", element: el0?.description, etat: "variantes-encours" }]);
          try {
            const p = await fn("r/saas-app-plan", { workspace_id: ws.id, app_id: app.id, demande: texte, ecran: pageActive || null, element: elementContexte, variantes: true, contexte_projet: contexteProjetMingoo });
            setEchanges((l) => l.map((x, k) => k === n ? { ...x, etat: "variantes", plan: p, attente: { texte, ecran: pageActive, images: [], element: el0 } } : x));
          } catch (x) { setEchanges((l) => l.map((y, k) => k === n ? { ...y, etat: "ko", erreur: x.message } : y)); }
        }}
        panneau={panneau} setPanneau={setPanneau} focusMingoo={demande}
        contexte={`${contexteMingoo}${vue === "tel" ? " · vue téléphone" : vue === "tab" ? " · vue tablette" : ""}`}
        calques={<Calques arbre={arbre} selection={element?.bx ?? null} occupe={occupe} pages={spec?.site?.pages ?? []} pageActive={pageActive} allerPage={allerPage}
          choisir={(bx) => envoyerCadre({ type: "bingoo-atelier-choisir", bx })} survoler={(bx) => envoyerCadre({ type: "bingoo-atelier-survol", bx })}
          cachees={sectionsPage.filter((x) => x.cache).map((x) => ({ id: x.id, nom: x.id }))}
          masquerSection={(id, masquer) => geste([OpsM.opPartie(masquer ? "masquer" : "afficher", id, pageActive)], `Section ${masquer ? "masquée" : "affichée"}`, id, { recharge: true })} />}
        pages={enveloppe(<PanneauNavigation spec={spec} geste={geste} inventaire={inventaireApercu} occupe={occupe} pageActive={pageActive} allerPage={allerPage} choisirSection={choisirSection} sectionChoisie={element?.section ?? null} contexteSite={() => ({ nom: spec?.nom ?? "", metier: spec?.site?.metier ?? "", coordonnees: coordRef.current?.co ?? {} })} />)}
        ajouter={enveloppe(<div className="grid grid-cols-2 gap-1.5">{ELEMENTS.map(([l, d, phrase]) => <button key={l} type="button" disabled={occupe} onClick={() => { setDemande(phrase); setTimeout(() => { saisieRef.current?.focus(); const n = phrase.length; saisieRef.current?.setSelectionRange?.(n, n); }, 30); }}
          className="flex h-[76px] flex-col items-center justify-center gap-2 rounded-lg border border-line bg-white text-[12px] text-ink-soft transition hover:border-[#1765E8] hover:text-ink disabled:opacity-40"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{l}</button>)}
          <p className="col-span-2 mt-2 text-[11.5px] leading-relaxed text-ink-faint">Un clic prépare la demande pour Mingoo : précise-la si tu veux, puis envoie.</p></div>)}
        reglages={enveloppe(<PanneauStructure spec={spec} geste={geste} inventaire={inventaireApercu} occupe={occupe} contexteSite={() => ({ nom: spec?.nom ?? "", metier: spec?.site?.metier ?? "", coordonnees: coordRef.current?.co ?? {} })} />)}
        historique={enveloppe(<PanneauHistorique supabase={supabase} appId={app?.id} version={app?.version} occupe={occupe} annulerOperation={annulerOperation} />)}
        conversation={conversation}
        iframe={iframeApercu} calquesCanevas={calquesApercu}
        bandeau={<BandeauHistorique supabase={supabase} appId={app?.id} version={app?.version} occupe={occupe} annulerOperation={annulerOperation} ouvrir={() => setPanneau("historique")} />}
        inspecteur={element?.bx && outil !== "commenter" ? <Inspecteur element={element} occupe={occupe} mobile={vue === "tel"} mascotte={mascotte}
            regle={(spec?.site?.styles ?? []).find((x) => x?.bx === element.bx && (x.media ?? "tout") === "tout")?.css ?? {}}
            regleMobile={(spec?.site?.styles ?? []).find((x) => x?.bx === element.bx && x.media === "mobile")?.css ?? {}}
            regleOrdi={(spec?.site?.styles ?? []).find((x) => x?.bx === element.bx && x.media === "ordi")?.css ?? {}}
            appliquer={(css, media) => gesteElement("style", css, media)}
            actions={{ ...actionsStudio.current, lien: (v) => { const t = v.toLowerCase().replace(/^\/+/, "").trim(), pg = (spec?.site?.pages ?? []).find((x) => x?.slug === t || String(x?.titre ?? "").toLowerCase() === t); const href = pg ? `#page:${pg.slug}` : /^(https?:|mailto:|tel:|#)/.test(v) ? v : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? `mailto:${v}` : /^\+?[\d .-]{9,}$/.test(v) ? `tel:${v.replace(/[^\d+]/g, "")}` : `https://${v.replace(/^\/+/, "")}`; gesteElement("lien", href); },
              editer: () => envoyerCadre({ type: "bingoo-atelier-editer" }), demander: () => saisieRef.current?.focus() }} />
          : <ReglagesSite spec={spec} geste={geste} M={OpsM} occupe={occupe} polices={{ titres: POLICES_TITRES, texte: POLICES_TEXTE }} choisir={outil !== "pointer" ? () => setOutil("pointer") : null} />} />
    );
  }
  return (
    <div className={cx("flex h-screen flex-col bg-[#FAF9F6]", atelier && "atelier-sombre")}>
      {atelier && <style>{STYLE_SOMBRE}</style>}
      {studio && <style>{`button[aria-label="Ouvrir l'aide"],button[aria-label="Fermer l'aide"]{display:none!important}`}</style>}
      {/* Barre du haut */}
      <header className={cx("flex h-14 shrink-0 items-center gap-2 sm:gap-3 px-3 sm:px-4 text-white", atelier ? "bg-[#26282C] border-b border-[#34373C]" : "bg-[#0B1B33]")}>
        <span className="flex items-center"><Logo inverse height={24} /></span>
        <span className="mx-1 hidden sm:block h-5 w-px bg-white/20" />
        <span className="grid h-7 w-7 place-items-center rounded-lg text-[13px] font-black text-white transition-colors duration-700" style={{ background: couleur }}>{(nom ?? c.nom ?? "?").charAt(0).toUpperCase()}</span>
        <p className="min-w-0 truncate font-semibold">{nom ?? `Ta version de ${c.nom}`}</p>
        <span className={cx("hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold", fini ? "bg-good/10 text-good" : "bg-accent-soft text-accent-dark")}>
          <span className={cx("h-1.5 w-1.5 rounded-full pulse-dot", fini ? "bg-good" : "bg-[#1765E8]")} />{fini ? (occupe ? "Modification…" : app?.verif?.phase === "en_cours" ? "En ligne · tests en cours" : "En ligne") : etape === 3 && app?.verif?.phase === "en_cours" ? ((app.verif.en_reparation ?? []).length ? "Bingoo! corrige" : "Bingoo! teste") : LIMITE_JOUR.test(erreur ?? "") ? "En pause" : `Construction · ${Math.round(pct)} %`}
        </span>
        {!fini && dureeTexte && <span title="Temps réel médian, construction et tests compris, sur les 30 derniers jours" className="hidden md:inline text-[12px] text-white/55">{dureeTexte} en général</span>}
        <div className="flex-1" />
        {atelier && fini && <div className="hidden md:flex items-center gap-1 rounded-lg px-1" role="group" aria-label="Taille de l'aperçu">
          {[["ordi", "Ordinateur", "M3 5h18v11H3zM8 20h8M12 16v4"], ["tab", "Tablette", "M6 3h12v18H6zM11 18h2"], ["tel", "Téléphone", "M8 3h8v18H8zM11 18h2"]].map(([k, l, d]) => <button key={k} type="button" onClick={() => setVue(k)} title={l} aria-label={l} aria-pressed={vue === k}
            className={cx("grid h-9 w-10 place-items-center rounded-md border-b-2 transition", vue === k ? "border-white text-white" : "border-transparent text-white/55 hover:text-white")}><svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d={d} /></svg></button>)}
        </div>}
        {studio && <div className="flex items-center gap-1">
          {[["annule", "Annuler la dernière modification", "M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"], ["rétablis", "Rétablir", "M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13"]].map(([t, l, d]) => <button key={t} type="button" disabled={occupe} onClick={() => envoyer(t)} title={l} aria-label={l}
            className="grid h-9 w-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-40"><svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg></button>)}
          <span className="ml-1 hidden xl:inline-flex items-center gap-1.5 text-[12px] text-white/55"><span className={cx("h-1.5 w-1.5 rounded-full", occupe ? "bg-[#1765E8] pulse-dot" : "bg-[#D9F96B]")} />{occupe ? "Enregistrement…" : "Enregistré"}</span>
        </div>}
        {atelier && fini && <div className="flex-1 hidden md:block" />}
        {fini && <a href={lien} target="_blank" rel="noreferrer" className="hidden sm:inline-flex rounded-full border border-white/25 px-3 py-1.5 text-[13.5px] font-semibold hover:bg-white/10">Ouvrir ↗</a>}
        {fini && <BoutonPartager lien={lien} nom={nom} estSite={estSite} app={app} action={async (corps) => { try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: app.id, ...corps }); await recharger(); if (corps.quoi === "abandonner") setCle((k) => k + 1); } catch (x) { setEchanges((l) => [...l, { moi: corps.quoi === "publier" ? "Publier mes changements" : "Mode brouillon", etat: "ko", erreur: x.message }]); } }} />}
        <button onClick={() => { if (!atelier) ecrire(chantierSlot, null); nav("/explorer/projets"); }} disabled={!fini && !atelier}
          className="shrink-0 rounded-full bg-[#D9F96B] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#0B1B33] hover:bg-[#E6FB92] disabled:opacity-40">{atelier ? <>Quitter<span className="hidden sm:inline"> l'atelier</span></> : "Aller à mes projets"}</button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* La conversation */}
        <section className={studio ? "at-panneau flex min-h-0 w-[392px] shrink-0 flex-row border-r border-line bg-white" : "at-panneau flex min-h-0 flex-col border-line bg-white lg:w-[440px] lg:shrink-0 lg:border-r max-lg:h-[46vh] max-lg:border-b"}>
          {studio && <nav className="flex w-[64px] shrink-0 flex-col items-center gap-1 border-r border-line py-3" aria-label="Studio">
            {[["nav", "Pages", "M4 5h16M4 12h16M4 19h10"], ["elements", "Ajouter", "M12 5v14M5 12h14"], ["reglages", "Réglages", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"], ["historique", "Historique", "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"]].map(([k, l, d]) => <button key={k} type="button" onClick={() => setPanneau(k)} aria-pressed={panneau === k}
              className={cx("flex w-[54px] flex-col items-center gap-1 rounded-lg py-2 text-[10.5px] font-semibold transition", panneau === k ? "bg-[#1765E8]/15 text-ink" : "text-ink-faint hover:text-ink")}>
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{l}</button>)}
          </nav>}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {atelier && !studio && <div className="flex shrink-0 border-b border-line text-[13px] font-semibold" role="tablist">
            {[["chat", "Discuter"], ["elements", "Éléments"], ...(central ? [["structure", "Pages"], ["historique", "Historique"]] : [])].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={panneau === k} onClick={() => setPanneau(k)} className={cx("flex-1 border-b-2 py-3 transition", panneau === k ? "border-[#ECECEC] text-ink" : "border-transparent text-ink-faint hover:text-ink-soft")}>{l}</button>)}
          </div>}
          {atelier && panneau === "elements" && <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <input value={chercheEl} onChange={(e) => setChercheEl(e.target.value)} placeholder="Chercher un élément…" className="w-full rounded-md border border-line bg-white px-3 py-2 text-[13px] outline-none" />
            <p className="mt-4 mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">▾ Éléments Bingoo!</p>
            <div className="grid grid-cols-2 gap-2">
              {ELEMENTS.filter(([l]) => !chercheEl.trim() || l.toLowerCase().includes(chercheEl.trim().toLowerCase())).map(([l, d, phrase]) => <button key={l} type="button" disabled={!fini}
                onClick={() => { setDemande(phrase); setPanneau("chat"); setTimeout(() => { saisieRef.current?.focus(); const n = phrase.length; saisieRef.current?.setSelectionRange?.(n, n); }, 30); }}
                className="flex aspect-[1.15] flex-col items-center justify-center gap-2.5 rounded-md border border-line bg-white text-[12.5px] text-ink-soft transition hover:border-ink-faint hover:text-ink disabled:opacity-40">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{l}</button>)}
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-ink-faint">Un clic prépare la demande dans « Discuter » : précise-la si tu veux, puis envoie. Rien n'est utilisé avant l'envoi.</p>
          </div>}
          {studio && panneau === "nav" && <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3"><PanneauNavigation spec={spec} geste={geste} inventaire={inventaireApercu} occupe={occupe} pageActive={pageActive} allerPage={allerPage} choisirSection={choisirSection} sectionChoisie={element?.section ?? null} contexteSite={() => ({ nom: spec?.nom ?? "", metier: spec?.site?.metier ?? "", coordonnees: coordRef.current?.co ?? {} })} /></div>}
          {atelier && central && (panneau === "structure" || (studio && panneau === "reglages")) && <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4"><PanneauStructure spec={spec} geste={geste} inventaire={inventaireApercu} occupe={occupe} contexteSite={() => ({ nom: spec?.nom ?? "", metier: spec?.site?.metier ?? "", coordonnees: coordRef.current?.co ?? {} })} /></div>}
          {atelier && central && panneau === "historique" && <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4"><PanneauHistorique supabase={supabase} appId={app?.id} version={app?.version} occupe={occupe} annulerOperation={annulerOperation} /></div>}
          {studio && <div className="flex shrink-0 items-center gap-2.5 border-y border-line px-3 py-2.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1765E8]"><img src={mascotte} alt="" className="h-[17px] w-auto select-none" draggable={false} /></span>
            <div className="min-w-0 flex-1"><p className="text-[13.5px] font-semibold text-ink">{NOM_MASCOTTE}</p>
              <p className="truncate text-[11.5px] text-ink-faint" title={element?.description}>{element?.description ? `Sélection : ${element.description}` : `Page ${pageActive === "accueil" ? "d'accueil" : `« ${(spec?.site?.pages ?? []).find((x) => x.slug === pageActive)?.titre ?? pageActive} »`}`}{vue === "tel" ? " · vue téléphone" : vue === "tab" ? " · vue tablette" : ""}</p></div>
          </div>}
          {conversation}
          </div>
        </section>

        {/* L'aperçu */}
        <section className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
          <div className={cx("at-barre mb-2.5 flex flex-wrap items-center gap-2", !fini && "hidden")}>
            <div className={cx("flex rounded-lg border border-line bg-white p-0.5 text-[12.5px] font-semibold", atelier && fini && "md:hidden", studio && "hidden")}>
              {[["ordi", "Ordinateur"], ["tel", "Téléphone"]].map(([k, l]) => <button key={k} onClick={() => setVue(k)} className={cx("rounded-md px-2.5 py-1", vue === k ? "bg-ink text-white" : "text-ink-soft")}>{l}</button>)}
            </div>
            <div className={cx("flex rounded-lg border border-line bg-white p-0.5 text-[12.5px] font-semibold", studio && "hidden")}>
              {[["texte", "✎ Modifier un texte", "Clique sur un texte de l'aperçu pour le réécrire sur place. Astuce : un double-clic sur un texte marche aussi"], ["pointer", "◎ Sélectionner", "Clique sur un élément de l'aperçu : change sa couleur, sa taille, son texte, ou demande à Mingoo"], ["commenter", "💬 Commenter", "Épingle une remarque sur un élément ; Mingoo les traite toutes d'un coup"], ...(app?.spec?.site?.page?.sections?.length > 1 ? [["sections", "⠿ Sections", "Fais glisser les sections de la page pour changer leur ordre"]] : []), ["image", "▣ Image", "Clique sur une image de l'aperçu pour la remplacer par la tienne"], ["police", "Aa Style et coordonnées", "Polices, couleur, logo et coordonnées de tout le projet, au même endroit"]].map(([k, l, t]) => <button key={k} title={t} disabled={!fini} onClick={() => { setOutil((o) => (o === k ? null : k)); if (outil === k) deselectionner(); }} className={cx("rounded-md px-2.5 py-1 disabled:opacity-40", outil === k ? "bg-[#1765E8] text-white" : "text-ink-soft hover:text-ink")}>{l}</button>)}
            </div>
            <div className="relative">
              <button onClick={ouvrirHistorique} disabled={!fini} className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] font-semibold text-ink-soft hover:text-ink disabled:opacity-40">↺ Versions</button>
              {versions && <div className="absolute right-0 top-10 z-20 max-h-[70vh] w-72 overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-xl">
                {(app?.spec?.type === "site" || !app?.spec?.gabarit_app) && !app?.spec?.mobile && <button onClick={nouveauDesign} disabled={occupe} className="mb-1 flex w-full items-center rounded-lg px-2.5 py-2 text-left text-[12.5px] font-semibold hover:bg-[#F7F5F1]">Appliquer le nouveau design</button>}
                {app?.spec?.designs_precedents?.length > 0 && <button onClick={revenirDesign} disabled={occupe} className="mb-1 flex w-full items-center justify-between rounded-lg border-b border-line px-2.5 py-2 text-left text-[12.5px] font-semibold hover:bg-[#F7F5F1]"><span>Revenir au design précédent</span><span className="font-normal text-ink-faint">{new Date(app.spec.designs_precedents[0].at).toLocaleString("fr-FR", { day: "numeric", month: "short" })}</span></button>}
                {versions.length ? <><p className="px-2.5 pb-1 pt-1.5 text-[11.5px] text-ink-faint">Ton projet tel qu'il était à ce moment-là. Un clic pour y revenir (la version actuelle reste dans la liste).</p>{versions.map((v) => <button key={v.version} onClick={() => { if (window.confirm(`Revenir à ton projet tel qu'il était ${quandVersion(v.at)} ?`)) restaurer(v.version); }} disabled={occupe} className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] hover:bg-[#F7F5F1]"><span className="font-medium">{quandVersion(v.at).replace(/^./, (c) => c.toUpperCase())}</span><span className="shrink-0 text-[11.5px] font-semibold text-[#1765E8]">Revenir ici</span></button>)}</> : <p className="px-2.5 py-2 text-[12.5px] text-ink-faint">Pas encore d'ancienne version.</p>}
              </div>}
            </div>
            <div className={cx("min-w-[160px] flex-1 truncate rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink-faint", studio && "!hidden")}>{outil === "texte" ? "Clique sur un texte de l'aperçu pour le modifier" : outil === "pointer" ? "Clique sur un élément de l'aperçu pour le sélectionner" : outil === "commenter" ? "Clique sur un élément pour y épingler une remarque" : outil === "sections" ? "Attrape « ⠿ Glisser » et dépose la section où tu veux (ou ↑ ↓)" : outil === "image" ? "Clique sur une image de l'aperçu pour la remplacer par la tienne" : outil === "police" ? "Choisis tes polices et ta couleur : l'aperçu change tout de suite" : fini ? lien.replace(/^https?:\/\//, "") : "Aperçu en construction…"}</div>
            <button onClick={() => setCle((k) => k + 1)} disabled={!fini} aria-label="Recharger l'aperçu" className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-ink-soft hover:text-ink disabled:opacity-40">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
            </button>
          </div>
          <div className={cx("at-cadre relative mx-auto min-h-0 w-full flex-1 overflow-hidden rounded-xl border border-line bg-white shadow-[0_30px_80px_-50px_rgba(21,23,42,.5)] transition-[max-width] duration-500", vue === "tel" ? "max-w-[390px]" : vue === "tab" ? "max-w-[820px]" : "max-w-none")}>
            {iframeApercu}{calquesApercu}
          </div>
          {studio && <div className="mt-2.5 shrink-0"><BandeauHistorique supabase={supabase} appId={app?.id} version={app?.version} occupe={occupe} annulerOperation={annulerOperation} ouvrir={() => setPanneau("historique")} /></div>}
        </section>

        {/* Studio : propriétés de l'élément sélectionné (moteur central, grand écran) */}
        {studio && <aside className="at-panneau flex min-h-0 w-[320px] shrink-0 flex-col border-l border-line bg-white" aria-label="Propriétés">
                    {element?.bx && outil !== "commenter" ? <Inspecteur element={element} occupe={occupe} mobile={vue === "tel"}
            regle={(spec?.site?.styles ?? []).find((x) => x?.bx === element.bx && (x.media ?? "tout") === "tout")?.css ?? {}}
            regleMobile={(spec?.site?.styles ?? []).find((x) => x?.bx === element.bx && x.media === "mobile")?.css ?? {}}
            regleOrdi={(spec?.site?.styles ?? []).find((x) => x?.bx === element.bx && x.media === "ordi")?.css ?? {}} mascotte={mascotte}
            appliquer={(css, media) => gesteElement("style", css, media)}
            actions={{
              lien: (v) => { const t = v.toLowerCase().replace(/^\/+/, "").trim(), pg = (spec?.site?.pages ?? []).find((p) => p?.slug === t || String(p?.titre ?? "").toLowerCase() === t); const href = pg ? `#page:${pg.slug}` : /^(https?:|mailto:|tel:|#)/.test(v) ? v : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? `mailto:${v}` : /^\+?[\d .-]{9,}$/.test(v) ? `tel:${v.replace(/[^\d+]/g, "")}` : `https://${v.replace(/^\/+/, "")}`; gesteElement("lien", href); },
              dupliquer: () => gesteElement("dupliquer"),
              supprimer: () => { if (window.confirm("Supprimer cet élément ? Tu pourras l'annuler depuis l'historique.")) gesteElement("supprimer"); },
              monter: () => retoucher({ deplace: (element.retouche?.deplace ?? 0) - 1 }),
              descendre: () => retoucher({ deplace: (element.retouche?.deplace ?? 0) + 1 }),
              editer: () => { try { cadreRef.current?.contentWindow?.postMessage({ type: "bingoo-atelier-editer" }, "*"); } catch (_) { /* rien */ } },
              demander: () => { if (!studio) setPanneau("chat"); saisieRef.current?.focus(); },
            }} />
            : <ReglagesSite spec={spec} geste={geste} M={OpsM} occupe={occupe} polices={{ titres: POLICES_TITRES, texte: POLICES_TEXTE }} choisir={outil !== "pointer" ? () => setOutil("pointer") : null} />}
        </aside>}
      </div>
    </div>
  );
}
// Barre de l'outil Sélectionner, au-dessus de l'aperçu : retouches directes ou demande à Mingoo
function BarreSelection({ element, retoucher, fermer, editer, demander, avance, gesteElement, studio }) {
  const r = element.retouche ?? {}, ech = r.echelle ?? 1, g = element.regle ?? {};
  const [lien, setLien] = useState(null);
  const btn = "grid h-8 min-w-8 shrink-0 place-items-center whitespace-nowrap rounded-lg px-2 text-[12.5px] font-semibold text-white/85 hover:bg-white/10 hover:text-white";
  return (
    <div className={cx("absolute left-1/2 top-3 z-20 flex max-w-[calc(100%-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-0.5 whitespace-nowrap rounded-xl bg-ink/95 p-1 text-white shadow-2xl ring-1 ring-black/10 [scrollbar-width:none]", studio && "lg:hidden")}>
      <span className="hidden max-w-[160px] shrink truncate px-2 text-[12px] text-white/55 2xl:block">{element.description}</span>
      {element.texte && <button type="button" onClick={editer} className={btn} title="Réécrire ce texte sur place">✎ Texte</button>}
      <label className={cx(btn, "cursor-pointer gap-1.5 !flex items-center")} title="Couleur du texte">
        <span className="h-4 w-4 rounded-full ring-2 ring-white/30" style={{ background: r.couleur ?? element.couleur }} />Couleur
        <input type="color" value={r.couleur ?? element.couleur ?? "#111111"} onChange={(e) => retoucher({ couleur: e.target.value })} className="sr-only" />
      </label>
      <label className={cx(btn, "cursor-pointer gap-1.5 !flex items-center")} title="Couleur du fond">
        <span className="h-4 w-4 rounded ring-2 ring-white/30" style={{ background: r.fond ?? element.fond }} />Fond
        <input type="color" value={r.fond ?? element.fond ?? "#ffffff"} onChange={(e) => retoucher({ fond: e.target.value })} className="sr-only" />
      </label>
      <span className="mx-0.5 h-5 w-px bg-white/15" />
      <button type="button" onClick={() => retoucher({ echelle: Math.max(0.5, Math.round((ech - 0.1) * 100) / 100) })} className={btn} title="Plus petit">A−</button>
      <span className="w-11 shrink-0 text-center text-[11.5px] tabular-nums text-white/60">{element.bx ? `${Math.round((element.taille || 16) * ech)} px` : `${Math.round(ech * 100)} %`}</span>
      <button type="button" onClick={() => retoucher({ echelle: Math.min(3, Math.round((ech + 0.1) * 100) / 100) })} className={btn} title="Plus grand">A+</button>
      <button type="button" onClick={() => retoucher({ gras: !r.gras })} className={cx(btn, r.gras && "bg-white/15")} title="Gras"><b>G</b></button>
      <button type="button" onClick={() => retoucher({ cache: !r.cache })} className={cx(btn, r.cache && "bg-white/15")} title="Masquer cet élément">{r.cache ? "Afficher" : "Masquer"}</button>
      {element.voisins > 1 && <>
        <span className="mx-0.5 h-5 w-px bg-white/15" />
        <button type="button" onClick={() => retoucher({ deplace: (r.deplace ?? 0) - 1 || undefined })} className={btn} title="Monter cet élément (avant son voisin)">↑ Monter</button>
        <button type="button" onClick={() => retoucher({ deplace: (r.deplace ?? 0) + 1 || undefined })} className={btn} title="Descendre cet élément (après son voisin)">↓ Descendre</button>
      </>}
      {element.image && <Cadrage valeur={r.cadre} changer={(cadre) => retoucher({ cadre })} btn={btn} />}
      {avance && <>
        <span className="mx-0.5 h-5 w-px bg-white/15" />
        <button type="button" onClick={() => gesteElement("style", { italique: g.italique ? null : true })} className={cx(btn, g.italique && "bg-white/15")} title="Italique"><i>I</i></button>
        <button type="button" onClick={() => gesteElement("style", { majuscules: g.majuscules ? null : true })} className={cx(btn, g.majuscules && "bg-white/15")} title="Majuscules">Aa</button>
        {[["left", "⇤", "Aligner à gauche"], ["center", "≡", "Centrer"], ["right", "⇥", "Aligner à droite"]].map(([v, t, ti]) => <button key={v} type="button" onClick={() => gesteElement("style", { align: g.align === v ? null : v })} className={cx(btn, g.align === v && "bg-white/15")} title={ti}>{t}</button>)}
        <button type="button" onClick={() => gesteElement("style", { arrondi: Math.max(0, Math.round((Number(g.arrondi) || 0) - 4)) })} className={btn} title="Coins moins arrondis">◻</button>
        <button type="button" onClick={() => gesteElement("style", { arrondi: Math.round((Number(g.arrondi) || 0) + 6) })} className={btn} title="Coins plus arrondis">◯</button>
        <button type="button" onClick={() => gesteElement("style", { bordure: g.bordure && g.bordure !== "aucune" ? "aucune" : `2px ${element.couleur || "#111111"}` })} className={cx(btn, g.bordure && g.bordure !== "aucune" && "bg-white/15")} title="Bordure">▭</button>
        <button type="button" onClick={() => gesteElement("style", { ombre: g.ombre && g.ombre !== "aucune" ? "aucune" : "douce" })} className={cx(btn, g.ombre && g.ombre !== "aucune" && "bg-white/15")} title="Ombre">◪</button>
        {lien === null ? <button type="button" onClick={() => setLien("")} className={btn} title="Relier à une page, un numéro, une adresse e-mail ou un lien">🔗 Lien</button>
          : <form onSubmit={(e) => { e.preventDefault(); const v = lien.trim(); if (!v) return; const href = /^(https?:|mailto:|tel:|#)/.test(v) ? v : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? `mailto:${v}` : /^\+?[\d .-]{9,}$/.test(v) ? `tel:${v.replace(/[^\d+]/g, "")}` : `https://${v.replace(/^\/+/, "")}`; gesteElement("lien", href); setLien(null); }} className="flex items-center gap-1">
              <input autoFocus value={lien} onChange={(e) => setLien(e.target.value)} placeholder="lien, téléphone ou e-mail" aria-label="Destination du lien" className="h-8 w-44 rounded-lg bg-white/10 px-2 text-[12.5px] text-white outline-none placeholder:text-white/40" />
              <button type="submit" className={btn}>OK</button><button type="button" onClick={() => setLien(null)} className={btn} aria-label="Annuler">×</button></form>}
        <button type="button" onClick={() => gesteElement("dupliquer")} className={btn} title="Dupliquer cet élément">⧉</button>
        <button type="button" onClick={() => { if (window.confirm("Supprimer cet élément ? Tu pourras l'annuler depuis l'historique.")) gesteElement("supprimer"); }} className={btn} title="Supprimer cet élément">🗑</button>
      </>}
      {Object.keys(r).length > 0 && <button type="button" onClick={() => retoucher(null)} className={btn} title="Annuler les retouches de cet élément">↺</button>}
      <span className="mx-0.5 h-5 w-px bg-white/15" />
      <button type="button" onClick={demander} className="shrink-0 whitespace-nowrap rounded-lg bg-[#1765E8] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:brightness-110">Modifier avec Mingoo</button>
      <button type="button" onClick={fermer} aria-label="Fermer la sélection" className={btn}>×</button>
    </div>
  );
}
// Cadrage d'une photo : quelle partie se voit dans son cadre (gauche-droite, haut-bas), sans IA
function Cadrage({ valeur, changer, btn }) {
  const [ouvert, setOuvert] = useState(false);
  const [x, y] = String(valeur ?? "50% 50%").split(" ").map((v) => parseInt(v, 10) || 50);
  return (
    <span className="inline-flex shrink-0 items-center">
      <button type="button" onClick={() => setOuvert(!ouvert)} className={cx(btn, ouvert && "bg-white/15")} title="Choisir la partie visible de la photo">⛶ Cadrer</button>
      {ouvert && <span className="inline-flex items-center gap-1.5 px-1 text-[11.5px] text-white/70">
        ↔<input type="range" min="0" max="100" value={x} onChange={(e) => changer(`${e.target.value}% ${y}%`)} aria-label="Cadrage gauche-droite" className="w-20 accent-[#D9F96B]" />
        ↕<input type="range" min="0" max="100" value={y} onChange={(e) => changer(`${x}% ${e.target.value}%`)} aria-label="Cadrage haut-bas" className="w-20 accent-[#D9F96B]" />
      </span>}
    </span>
  );
}
// Modifications du mois utilisées : on propose la formule supérieure (Lancer Pro), sinon des crédits
// 4 déc. 2026 (Jean) : un compte gratuit est envoyé vers un abonnement, pas vers des crédits
const GRATUITS = ["essai", "explorer", "", null, undefined];
function QuotaAtteint({ plan, nav, erreur }) {
  const pro = ["lancer_pro", "business", "fondateur", "entrepreneur", "biz", "max"].includes(plan);
  if (GRATUITS.includes(plan)) return (
    <div className="rounded-xl border border-[#1765E8]/30 bg-[#F1F6FF] p-3">
      <p className="font-semibold">Les modifications gratuites sont terminées.</p>
      <p className="mt-1 text-[13.5px] text-ink-soft">Avec une offre payante, Mingoo modifie ton site pour toi chaque mois : <b>30 modifications et 5 vidéos avec Student</b> (9,99 €), <b>60 et 10 avec Entrepreneur</b> (19,99 €). Prix TTC, sans engagement.</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button onClick={() => nav("/abonnement")} className="rounded-lg bg-[#1765E8] px-3.5 py-2 text-[13px] font-semibold text-white">Prendre un abonnement</button>
      </div>
    </div>
  );
  return (
    <div className="rounded-xl border border-[#1765E8]/30 bg-[#FFF6F1] p-3">
      <p className="font-semibold">{/crédit/.test(erreur) && !/modifications/.test(erreur) ? "Plus de modifications ni de crédits ce mois-ci." : "Tu as utilisé toutes tes modifications du mois."}</p>
      {pro ? <p className="mt-1 text-[13.5px] text-ink-soft">Continue tout de suite avec des crédits (25 crédits par modification), ou attends le 1er du mois.</p>
        : <p className="mt-1 text-[13.5px] text-ink-soft">Passe à l'offre du dessus : <b>60 modifications par mois avec Entrepreneur</b> (19,99 €), 120 avec Business (39,99 €). Tu gardes ton projet, la différence est facturée au prorata. Ou continue avec des crédits.</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {!pro && <button onClick={() => nav("/abonnement")} className="rounded-lg bg-[#1765E8] px-3.5 py-2 text-[13px] font-semibold text-white">Voir les offres</button>}
        <button onClick={() => nav("/abonnement")} className="rounded-lg border border-line bg-white px-3.5 py-2 text-[13px] font-semibold">Recharger des crédits</button>
      </div>
    </div>
  );
}
const estErreurQuota = (e) => /modifications (du|de ton) mois|Il te faut [\d  ]+ crédit|offre gratuite|choisis? (?:la )?formule|formules Essentiel et Pro|offres payantes|choisis une offre|construise ou modifie|comprise dans les formules/i.test(String(e ?? ""));
const Moi = ({ children }) => <div className="ml-10 flex justify-end"><p className="rounded-2xl rounded-br-md bg-[#F1EFEA] px-3.5 py-2.5 text-[14.5px] leading-snug">{children}</p></div>;
const Bingoo = ({ children }) => (
  <div className="rise flex gap-2.5">
    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1765E8]"><img src={mascotte} alt="" className="h-[17px] w-auto select-none" draggable={false} /></span>
    <div className="min-w-0 flex-1 text-[14.5px] leading-relaxed"><p className="mb-0.5 text-[12px] font-semibold text-ink-faint">{NOM_MASCOTTE}</p>{children}</div>
  </div>
);

// Pendant la construction : l'application s'assemble (sa couleur, son nom, chaque écran qui apparaît)
// Construction en direct (façon Bolt) : la page se remplit section par section pendant que Bingoo! l'écrit.
// Site : sections déjà écrites par le moteur + emplacements « en cours d'écriture » ; avant le plan, le brouillon dans le gabarit éditorial.
// SaaS : l'application avec ses données d'exemple, limitée aux écrans déjà écrits, ouverte sur le dernier.
const echap = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Section pas encore écrite : son plan tracé en pointillés (le designer la dessine, les textes et les photos arrivent ensuite)
const enAttente = (a) => `<section id="${echap(a.id)}" style="padding:72px 24px;border-top:1px dashed rgba(23,101,232,.25)"><style>@keyframes bgTrace{0%{background-position:-400px 0}100%{background-position:400px 0}}.bg-trace{background:linear-gradient(90deg,#eeede8 0,#f8f7f3 40%,#eeede8 80%);background-size:800px 100%;animation:bgTrace 1.6s linear infinite}</style><div style="max-width:1100px;margin:0 auto"><p style="font:600 12px/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#7C5CFF">● Le designer trace cette section</p><p style="margin-top:14px;font:400 22px/1.45 system-ui,sans-serif;color:#9a9eae;max-width:52ch">${echap(a.attente)}</p><div style="margin-top:26px;display:grid;grid-template-columns:1.2fr 1fr;gap:20px"><div style="border:1.5px dashed rgba(124,92,255,.45);border-radius:14px;padding:22px;display:grid;gap:12px"><div class="bg-trace" style="height:22px;width:70%;border-radius:8px"></div><div class="bg-trace" style="height:12px;width:92%;border-radius:6px"></div><div class="bg-trace" style="height:12px;width:80%;border-radius:6px"></div><div class="bg-trace" style="height:36px;width:38%;border-radius:10px;margin-top:8px"></div></div><div style="border:1.5px dashed rgba(18,184,134,.5);border-radius:14px;min-height:170px;display:grid;place-items:center;font:600 12px/1 system-ui,sans-serif;color:#12B886">image</div></div></div></section>`;
export function specEnDirect(b) {
  if (!b?.nom) return null;
  const { _modif, _test, ...sp } = b; // eslint-disable-line no-unused-vars
  if (sp.type === "site") {
    const live = sp.site?.page_live;
    if (live?.sections?.some((x) => x.html)) return { spec: { ...sp, site: { ...sp.site, page_live: undefined, page: { sections: live.sections.map((x) => ({ id: x.id, html: x.html || enAttente(x) })), images: live.images ?? {}, nav: live.nav ?? [] } } }, cle: "p" + live.sections.filter((x) => x.html).length, quoi: "site" };
    if ((sp.site?.page?.sections ?? []).length) return { spec: sp, cle: "fin", quoi: "site" };
    return { spec: { ...sp, site: { ...sp.site, gabarit: sp.site?.modele === "portfolio" ? sp.site?.gabarit : "editorial", page: undefined } }, cle: "g", quoi: "site" };
  }
  const faits = (sp.ecrans ?? []).filter((e) => e.code);
  if (!faits.some((e) => !e.public)) return null;
  return { spec: { ...sp, ecrans: faits }, cle: "e" + faits.length, quoi: "saas", ecran: faits.filter((e) => !e.public).at(-1)?.id };
}
const NOMS_SECTIONS = { hero: "Premier écran", nav: "Menu", faq: "Questions", prix: "Tarifs", tarifs: "Tarifs", contact: "Contact", avis: "Avis", galerie: "Galerie", equipe: "Équipe", apropos: "À propos", infos: "Infos pratiques" };
const nomSection = (id) => NOMS_SECTIONS[id] ?? String(id ?? "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
function EnDirect({ app, etape }) {
  const src = app?.brouillon ?? (app?.statut === "pret" ? app?.spec : null);
  // Les sections qui viennent d'arriver : elles se construisent sous les yeux du membre dans l'aperçu (texte tapé, photos dévoilées)
  const vues = useRef(new Set()), [neuf, setNeuf] = useState(null), ecransVus = useRef(0);
  const neuves = useMemo(() => {
    // Page écrite d'un seul bloc (site copié d'un modèle) : elle arrive entière, et se construit alors partie par partie
    const live = (src?.site?.page_live?.sections ?? []).filter((x) => x.html).map((x) => x.id);
    const ecrites = live.length ? live : (src?.site?.page?.sections ?? []).filter((x) => x.html).map((x) => x.id);
    const n = ecrites.filter((id) => !vues.current.has(id) && id !== "nav");
    ecrites.forEach((id) => vues.current.add(id));
    return n;
  }, [src]);
  const d = useMemo(() => { const x = specEnDirect(src); return x && neuves.length ? { ...x, spec: { ...x.spec, _chantier: { neuves } } } : x; }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  const ancre = neuves.length === 1 && neuves[0] !== "hero" ? neuves[0] : null; // plusieurs parties : l'aperçu défile tout seul pendant leur construction
  useEffect(() => { if (neuves.length) setNeuf({ t: nomSection(neuves[0]), haut: neuves[0] === "hero" }); }, [neuves]);
  // SaaS : le dernier écran monté
  useEffect(() => {
    const faits = (src?.ecrans ?? []).filter((e) => e.code && !e.public);
    if (src?.type !== "site" && faits.length > ecransVus.current) { ecransVus.current = faits.length; setNeuf({ t: faits.at(-1)?.titre ?? "Écran", haut: true }); }
  }, [src]);
  if (!d) return null;
  const n = (() => { const m = /\((\d+)\/(\d+)\)/.exec(app?.etape ?? ""); return m ? [Number(m[1]), Number(m[2])] : null; })();
  return (
    <div className="absolute inset-0">
      <AppCadre key={d.cle} slug={app.slug} spec={d.spec} version={d.cle} apercu essai={d.quoi === "saas"} ecran={d.ecran} ancre={d.quoi === "site" && d.cle.startsWith("p") ? ancre : null} className="absolute inset-0 h-full w-full border-0" />
      <ChantierVivant quoi={d.quoi} fait={n?.[0] ?? 0} total={n?.[1] ?? 0} test={etape >= 3} neuf={neuf?.t ?? null} zone="haut" essaim={false} />
    </div>
  );
}

// Avant que la première version ne s'affiche : un simple état, sans fausse interface dessinée
function Assemblage({ nom, etape, enPause }) {
  if (!enPause) return (
    <div className="absolute inset-0 grid place-items-center bg-[#FAF9F6] p-6 text-center">
      <div>
        <p className="text-[16px] font-semibold">{etape < 1 ? "L'équipe lit ton idée…" : `L'équipe prépare ${nom ?? "ta version"}…`}</p>
        <p className="mt-1 text-[13.5px] text-ink-faint">Le plan se dessine ici, puis chaque partie s'écrit sous tes yeux.</p>
      </div>
      <ChantierVivant fait={0} total={0} essaim={false} />
    </div>
  );
  if (enPause) return <div className="absolute inset-0 grid place-items-center bg-[#FAF9F6] p-6 text-center"><div><p className="text-[16px] font-semibold">{nom ?? "Ta version"} est en pause</p><p className="mt-1 text-[13.5px] text-ink-faint">La construction reprend dès que tu la relances, demain matin ou avec une formule plus grande.</p></div></div>;
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#FAF9F6] p-6 text-center">
      <div>
        <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-[3px] border-[#ECEAE4] border-t-[#1765E8]" />
        <p className="mt-4 text-[16px] font-semibold">{etape < 1 ? `${NOM_MASCOTTE} lit ton idée…` : `${NOM_MASCOTTE} écrit ${nom ?? "ta version"}…`}</p>
        <p className="mt-1 text-[13.5px] text-ink-faint">Ta page s'affiche ici dès que les premiers textes sont écrits.</p>
      </div>
    </div>
  );
}
