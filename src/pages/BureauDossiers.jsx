// 15 déc. 2026 (vision V7) : le Bureau s'ouvre sur le dossier actif (enregistré depuis Explorer ou Business Lens),
// puis la prochaine action. Correctif proposé par ChatGPT, repris au style Bingoo! (ciel, cartes blanches).
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useWs } from "../lib/ws";
import { estPayant } from "../lib/formules";
import { planV1 } from "../lib/bingooV1Access.js";
import { normaliserBrouillon, resumeProjet } from "../lib/onboardingV1";
import DossierProjet from "../components/DossierProjet";
import { fn, supabase } from "../lib/supabase";
import { evTexte } from "../lib/evenements";
import KitPubs from "../components/KitPubs";

const action = "inline-flex items-center justify-center rounded-xl bg-[#0B1B33] px-5 py-3 text-[15px] font-semibold text-white";
const panneau = "rounded-[22px] bg-white p-4 text-[#0B1B33] border border-blue-100 shadow-sm [overflow-wrap:anywhere] sm:p-7";
const rubriques = { clientele: "Clientèle", fonctionnalites: "Fonctionnalités", ecrans: "Écrans", tarifs: "Tarifs", differenciation: "Différenciation" };

export default function BureauDossiers({ workspace, plan, fond, debutant, projets, projet, changerProjet, outils, ouvrirStudio }) {
  const nav = useNavigate();
  const { ws } = useWs();
  const draft = ws?.profile?.onboarding_v1?.version === 1 ? normaliserBrouillon(ws.profile.onboarding_v1) : null;
  const paid = (planV1(ws) === "legacy" ? estPayant(ws) : ["pro","build"].includes(planV1(ws)));
  const reprendre = paid && draft && ["idee", "validation","tendances","idee_personnelle"].includes(draft.intent);
  const [amplification,setAmplification]=useState(null), [amplifie,setAmplifie]=useState(false), [ampliErreur,setAmpliErreur]=useState("");
  const amplifier=async()=>{setAmplifie(true);setAmpliErreur("");try{const r=await fn("v/onboarding-amplifier",{workspace_id:workspace});if(!r?.concept||!r?.analyse)throw Error("Analyse incomplète.");setAmplification(r);}catch(e){setAmpliErreur(e?.message||"Analyse indisponible. Réessaie.");}finally{setAmplifie(false);}};
  const [droits, setDroits] = useState(null);
  const [droitsErreur, setDroitsErreur] = useState(false);
  useEffect(() => {
    let vivant = true;
    setDroits(null); setDroitsErreur(false);
    if (!["pro","build"].includes(planV1(ws))) return () => { vivant = false; };
    supabase.rpc("bingoo_v1_droits", { p_ws: workspace }).then(({ data, error }) => {
      if (vivant) { if (error) setDroitsErreur(true); else setDroits(data); }
    }).catch(() => { if (vivant) setDroitsErreur(true); });
    return () => { vivant = false; };
  }, [workspace, ws?.plan, ws?.plan_status]);
  const [rows, setRows] = useState(null);
  const [erreur, setErreur] = useState(false);
  const [essai, setEssai] = useState(0);
  const cle = "bingoo-dossier-actif:" + workspace;
  const [id, choisir] = useState(() => { try { return sessionStorage.getItem(cle); } catch { return null; } });
  useEffect(() => {
    let actif = true;
    (async () => {
      setErreur(false);
      try {
        const { data, error } = await supabase.from("dossiers_projet")
          .select("id,origine,reference,concept,clientele,fonctionnalites,ecrans,tarifs,differenciation,app_id,created_at,maj")
          .eq("workspace_id", workspace).order("created_at", { ascending: false }).limit(50);
        if (error) throw error;
        if (actif) setRows(data ?? []);
      } catch { if (actif) setErreur(true); }
    })();
    return () => { actif = false; };
  }, [workspace, essai]);
  // Compte tout neuf sans dossier : les premiers pas de Mingoo (Bureau habituel) restent l'accueil
  useEffect(() => { if (debutant && rows?.length === 0 && !reprendre) outils(); }, [debutant, rows, reprendre]); // eslint-disable-line react-hooks/exhaustive-deps
  const dossier = rows?.find(d => d.id === id) || rows?.[0];
  // Veille : ce qui a changé ces 30 derniers jours chez les concurrents suivis (relevés de la semaine, table saas_evenements)
  const [veille, setVeille] = useState(null);
  useEffect(() => {
    let actif = true;
    supabase.rpc("saas_mes_suivis", { ws: workspace, jours: 30 }).then(({ data, error }) => { if (actif) setVeille(error ? { erreur: true } : data ?? { saas: [], fil: [] }); });
    return () => { actif = false; };
  }, [workspace]);
  const gratuit = ["essai", undefined, null, ""].includes(plan);
  // Mémoire du projet (décisions notées par l'IA du membre ou par lui) et SaaS rattaché au dossier
  const [memoire, setMemoire] = useState({ pour: null, decisions: [], saas: null });
  const [note, setNote] = useState(""), [envoi, setEnvoi] = useState(false), [noteErreur, setNoteErreur] = useState(false);
  useEffect(() => {
    if (!dossier) return;
    let actif = true;
    (async () => {
      const [{ data: decisions }, { data: saas }] = await Promise.all([
        supabase.from("dossier_decisions").select("id,texte,auteur,created_at").eq("dossier_id", dossier.id).order("created_at", { ascending: false }).limit(30),
        dossier.app_id ? supabase.from("saas_apps").select("id,slug,statut,etape,spec,brouillon,domaine,domaine_statut").eq("workspace_id", workspace).eq("id", dossier.app_id).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      if (actif) setMemoire({ pour: dossier.id, decisions: decisions ?? [], saas: saas ?? null });
    })();
    return () => { actif = false; };
  }, [dossier?.id, dossier?.app_id, essai]); // eslint-disable-line react-hooks/exhaustive-deps
  const noter = async () => {
    const texte = note.trim(); if (texte.length < 3 || !dossier) return;
    setEnvoi(true); setNoteErreur(false);
    const { error } = await supabase.from("dossier_decisions").insert({ dossier_id: dossier.id, workspace_id: workspace, texte: texte.slice(0, 1000), auteur: "membre" });
    setEnvoi(false);
    if (error) return setNoteErreur(true);
    setNote(""); setEssai(e => e + 1);
  };
  const saas = memoire.pour === dossier?.id ? memoire.saas : null;
  const nomSaas = saas ? (saas.spec ?? saas.brouillon)?.nom || "Mon SaaS" : null;
  const lienSaas = saas ? (saas.domaine && saas.domaine_statut === "ok" ? `https://${saas.domaine}/` : `${window.location.origin}${window.location.pathname}#/app/${saas.slug}`) : null;
  const titre = d => d.reference || d.concept.slice(0, 60);
  return <div className="min-h-full overflow-y-auto px-4 py-6 sm:py-8" style={{ background: fond }}>
    <main className="mx-auto max-w-3xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 px-5 py-4 shadow-sm">
        <h1 className="text-[26px] font-semibold tracking-tight text-[#0B1B33]">Bureau Mingoo</h1>
        <button onClick={outils} className="rounded-xl bg-blue-50 hover:bg-blue-100 px-4 py-2 text-[14.5px] font-semibold text-[#0B1B33]">Parler à Mingoo · mes outils</button>
      </header>
      {droits && <section className={panneau} aria-label="Utilisation de mon abonnement">
        <h2 className="text-[17px] font-semibold">Bingoo {droits.plan === "pro" ? "Pro" : "Build"} · utilisation</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Fiches","fiches"],["Rapports","rapports"],["Publicités","publicites"],["Projets","projets"]].map(([label,cle]) => <div key={cle} className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-600">{label}</dt><dd className="mt-1 text-[19px] font-semibold">{droits.utilisation?.[cle] ?? 0}{droits.limites?.[cle] != null ? " / " + droits.limites[cle] : " · sans quota"}</dd>
          </div>)}
        </dl>
        <p className="mt-2 text-xs text-slate-600">Fiches, rapports et publicités : renouvellement le 1er du mois. Les projets sont plafonnés à tout moment.</p>
      </section>}
      {droitsErreur && <p role="status" className="text-sm text-slate-600">Compteurs indisponibles pour le moment.</p>}
      {reprendre && rows?.length === 0 && <section className={panneau}>
        <p className="text-sm font-semibold text-[#1765E8]">Ton projet préparé dans l'onboarding</p>
        <h2 className="mt-2 text-[23px] font-semibold">{draft.projectName || "Mon futur business"}</h2>
        {!["tendances","idee_personnelle"].includes(draft.intent)&&<p className="mt-1 text-[15px] text-slate-600">Objectif : {draft.goal.toLocaleString("fr-FR")} €/mois · {draft.category || "Tous les domaines"}</p>}
        {draft.intent==="idee_personnelle"&&<div className="my-4 space-y-3 rounded-xl bg-blue-50 p-4"><h3 className="font-semibold">Ton idée améliorée par Bingoo</h3><p className="text-sm">{draft.idea}</p>{amplification?<><p className="whitespace-pre-wrap">{amplification.analyse}</p><p className="font-semibold">{amplification.concept}</p></>:<button className={action} disabled={amplifie} onClick={amplifier}>{amplifie?"Analyse en cours…":"Améliorer mon idée avec Bingoo"}</button>}{ampliErreur&&<p role="alert">{ampliErreur}</p>}</div>}
        {(draft.intent!=="idee_personnelle"||amplification)&&<DossierProjet key={amplification?.concept||"initial"} initialDetails={amplification} workspace={workspace} origine="explorer" reference={draft.projectName || "Mon projet"} concept={amplification?resumeProjet(draft)+"\n\nConcept amélioré : "+amplification.concept+"\n"+amplification.analyse:resumeProjet(draft)}
          onSaved={dossierId => { try { sessionStorage.setItem(cle, dossierId); } catch { /* sélection facultative */ } nav("/explorer/connecteur?dossier=" + encodeURIComponent(dossierId)); }} />}
      </section>}
      {erreur ? <div role="alert" className={panneau}>Lecture des dossiers impossible. <button className="font-semibold underline" onClick={() => setEssai(essai + 1)}>Réessayer</button></div>
        : !rows ? <p role="status" className={panneau}>Chargement des dossiers…</p>
        : dossier && <section className={panneau}>
          {rows.length > 1 && <label className="block text-sm font-medium">Dossier actif <select className="ml-2 max-w-full rounded-lg border p-2" value={dossier.id} onChange={e => {
            choisir(e.target.value); try { sessionStorage.setItem(cle, e.target.value); } catch { /* sélection gardée pour la visite */ }
          }}>{rows.map(d => <option key={d.id} value={d.id}>{titre(d)}</option>)}</select></label>}
          <h2 className="mt-3 text-[22px] font-semibold">{titre(dossier)}</h2>
          <p className="text-sm text-slate-600">{dossier.origine === "lens" ? "Business Lens" : "Explorer"} · enregistré le {new Date(dossier.created_at).toLocaleDateString("fr-FR")}</p>
          <p className="my-4 whitespace-pre-wrap">{dossier.concept}</p>
          <dl className="mb-5 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">{Object.entries(rubriques).map(([k, label]) => <div key={k}><dt className="mb-1 text-sm font-medium text-slate-600">{label}</dt><dd className={"whitespace-pre-wrap " + (dossier[k] ? "" : "text-slate-500")}>{dossier[k] || "À préciser"}</dd></div>)}</dl>
          <div className="mb-5 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-4 sm:p-5">
            <p className="text-sm font-semibold uppercase tracking-wide text-[#1765E8]">Mon SaaS</p>
            {saas ? <>
              <p className="mt-1 text-[17px] font-semibold">{nomSaas} · {saas.statut === "pret" ? "en ligne" : "en construction"}</p>
              {saas.statut === "pret" ? <a className="text-[15px] font-semibold text-[#1765E8] underline" href={lienSaas} target="_blank" rel="noopener noreferrer">Ouvrir mon SaaS</a> : <p className="text-[15px] text-slate-600">{saas.etape || "Écriture des écrans en cours"}</p>}
            </> : <p className="mt-1 text-[15px] text-slate-700">Pas encore construit. Ton IA le crée à partir de ce dossier et il s'affichera ici.</p>}
            {saas && saas.id === dossier.app_id && <Resultats key={workspace + saas.id} workspace={workspace} id={saas.id} />}
          </div>
          <Link className={action} to={"/explorer/connecteur?dossier=" + encodeURIComponent(dossier.id)}>{saas ? "Continuer avec mon IA" : "Reprendre ce dossier avec mon IA"}</Link>
          {saas && <KitPubs spec={saas.spec ?? saas.brouillon} lien={saas.statut === "pret" ? lienSaas : null} />}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <h3 className="text-lg font-semibold">Décisions du projet</h3>
            <p className="text-sm text-slate-600">Ta mémoire de projet : Claude, ChatGPT ou toute autre IA la relit avant de continuer.</p>
            {memoire.pour === dossier.id && memoire.decisions.length > 0 ? <ul className="mt-3 space-y-2">{memoire.decisions.map(x => <li key={x.id} className="rounded-xl bg-slate-50 px-3 py-2 text-[15px]"><span className="whitespace-pre-wrap">{x.texte}</span><span className="block text-xs text-slate-500">{x.auteur === "ia" ? "Notée par ton IA" : "Notée par toi"} · {new Date(x.created_at).toLocaleDateString("fr-FR")}</span></li>)}</ul>
              : <p className="mt-3 text-[15px] text-slate-500">Aucune décision notée pour l'instant.</p>}
            <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={e => { e.preventDefault(); noter(); }}>
              <input value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder="Ex. : prix de lancement à 29 € par mois" aria-label="Nouvelle décision" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2" />
              <button disabled={envoi || note.trim().length < 3} className="rounded-xl bg-white px-4 py-2 font-semibold text-[#0B1B33] ring-1 ring-slate-300 disabled:opacity-50">{envoi ? "Enregistrement…" : "Noter"}</button>
            </form>
            {noteErreur && <p role="alert" className="mt-2 text-sm text-red-700">Décision non enregistrée. Réessaie.</p>}
          </div>

        </section>}
      <section className={panneau} aria-labelledby="veille-titre">
        <h2 id="veille-titre" className="text-xl font-semibold">Ce qui a changé chez tes concurrents</h2>
        {gratuit ? <><p className="mt-2 text-[15px] text-slate-700">Suivre des concurrents fait partie des offres payantes : chaque semaine, leurs prix, leurs offres gratuites, leurs recrutements et leurs nouveautés sont relevés pour toi.</p>
          <Link to="/abonnement" className={action + " mt-4"}>Voir les offres (dès 9,99 €)</Link></>
        : !veille ? <p role="status" className="mt-2 text-[15px] text-slate-500">Chargement de la veille…</p>
        : veille.erreur ? <p role="alert" className="mt-2 text-[15px]">Veille indisponible pour l'instant.</p>
        : !(veille.saas ?? []).length ? <><p className="mt-2 text-[15px] text-slate-700">Tu ne suis encore aucun concurrent. Choisis-les dans l'Explorer : leurs changements s'afficheront ici, avec leur date et leur source.</p>
          <Link to="/explorer/decouvrir" className={action + " mt-4"}>Choisir mes concurrents</Link></>
        : <>
          <p className="mt-1 text-sm text-slate-600">{veille.saas.length} concurrent{veille.saas.length > 1 ? "s" : ""} suivi{veille.saas.length > 1 ? "s" : ""} · relevés chaque semaine sur leurs pages publiques</p>
          {(veille.fil ?? []).length ? <ul className="mt-3 divide-y divide-slate-100">{veille.fil.slice(0, 8).map((e, i) => <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5 text-[15px]">
            <span className="w-24 shrink-0 text-sm text-slate-500">{new Date(e.at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
            <span className="min-w-0 flex-1"><b>{e.nom}</b> · {evTexte(e)}</span>
            <a className="text-sm font-semibold text-[#1765E8] underline" href={`https://${e.domaine}`} target="_blank" rel="noopener noreferrer">Source : {e.domaine}</a>
          </li>)}</ul>
            : <p className="mt-3 text-[15px] text-slate-500">Aucun changement ces 30 derniers jours. Chaque concurrent est relu une fois par semaine.</p>}
          <Link to="/explorer/suivis" className="mt-3 inline-block text-[15px] font-semibold text-[#1765E8] underline">Toute ma veille</Link>
        </>}
      </section>
      <section className={panneau}>
        <h2 className="mb-4 text-xl font-semibold">{rows?.length === 0 ? "Trouve ton premier business" : "Découvrir un autre business"}</h2>
        <Link to="/explorer/decouvrir" className={action}>Explorer les business</Link>
        <details className="mt-4"><summary className="cursor-pointer font-semibold">Analyser avec Business Lens</summary><p className="mt-2 text-[15px]">Ouvre le site à analyser dans Chrome, lance l’extension Business Lens et choisis « En faire mon projet » : son dossier se prépare ici.</p></details>
      </section>
      {projet && projets?.length > 0 && <section className={panneau}>
        <h2 className="text-xl font-semibold">Mes projets Studio</h2>
        {projets.length > 1 && <label className="my-3 block text-sm font-medium">Projet <select className="rounded-lg border p-2" value={projet.id} onChange={e => changerProjet(e.target.value)}>{projets.map(p => <option key={p.id} value={p.id}>{p.nom || p.metier || p.slug || "Projet"}</option>)}</select></label>}
        {projets.length === 1 && <p className="my-3">{projet.nom || projet.metier || projet.slug || "Projet"}</p>}
        <button onClick={ouvrirStudio} className={action}>Ouvrir dans le Studio</button>
      </section>}
      <Link className="inline-block text-[14.5px] font-semibold rounded-xl bg-white px-4 py-3 text-blue-800 underline underline-offset-4" to="/explorer/activite">Missions et résultats de mon espace</Link>
    </main>
  </div>;
}

function Resultats({ workspace, id }) {
  const [bilan, setBilan] = useState(null);
  const [essai, relire] = useState(0);
  useEffect(() => {
    let actif = true;
    setBilan(null);
    fn("r/saas-app-reglages", { workspace_id: workspace, app_id: id, quoi: "resultats-bureau" })
      .then(b => { if (actif) setBilan(b ?? { etat: "erreur" }); },
        () => { if (actif) setBilan({ etat: "erreur" }); });
    return () => { actif = false; };
  }, [workspace, id, essai]);
  const messages = {
    absente: "Source non connectée. Connecte Stripe dans les réglages du SaaS pour suivre tes résultats.",
    test: "Stripe est en mode test. Les paiements simulés sont exclus.",
    attente: "En attente de synchronisation avec Stripe.",
    incomplet: "Données Stripe incomplètes. Les résultats restent indisponibles."
  };
  return <div className="mt-4 border-t border-blue-200 pt-4" aria-live="polite">
    {!bilan ? <p>Lecture des résultats…</p> : bilan.etat === "ok" ? <>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt className="text-sm">{bilan.unique ? "Achats uniques des clients actifs" : "Revenu mensuel récurrent"}</dt>
          <dd className="text-xl font-semibold">{Number.isFinite(bilan.euros) ? bilan.euros.toLocaleString("fr-FR", { style: "currency", currency: "EUR" }) : "Indisponible"}</dd></div>
        <div><dt className="text-sm">Clients actifs</dt><dd className="text-xl font-semibold">{bilan.clients}</dd></div>
      </dl>
      <p className="mt-2 text-sm text-slate-600">Stripe · Dernière synchronisation le {new Date(bilan.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</p>
    </> : <p className="text-sm">{messages[bilan.etat] ?? "Résultats indisponibles."}
      {bilan.etat !== "absente" && bilan.etat !== "test" && <button className="ml-2 font-semibold underline" onClick={() => relire(n => n + 1)}>Réessayer</button>}</p>}
  </div>;
}

