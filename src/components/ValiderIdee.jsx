import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "./ui";
import { cx } from "../lib/utils";
import { scopeFor } from "../lib/briefExplorer";
import { transfer } from "../lib/transfertV3";
import { consommerEntreeV7, domaineV7, VERS_ANALYSE } from "../lib/entreeV7";
import { normaliserMarche, noter, pistesIdee, versionResserree, demandeApprofondie, formatsMarche } from "../lib/analyseIdee";
import Favori from "./Favori";

export { noter } from "../lib/analyseIdee";
const { dollar, euro, percent } = formatsMarche;
const EXEMPLES = ["Un outil de facturation pour les freelances", "Un logiciel de réservation pour les coiffeurs à domicile", "Une application pour gérer le stock des artisans"];
const CTA = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0B1B33] px-4 py-3 text-[15px] font-semibold text-white transition hover:bg-[#243D5E] disabled:opacity-50";
const SECONDAIRE = "inline-flex min-h-11 items-center justify-center rounded-xl border border-[#CBD9E8] bg-white px-4 py-3 text-[15px] font-semibold text-[#0B1B33] hover:bg-[#EEF5FC] disabled:opacity-50";
const CARTE = "rounded-[23px] border border-[#E3EAF3] bg-white p-4 shadow-[0_14px_38px_-30px_rgba(11,27,51,.4)] sm:p-6";
const nombre = n => n == null ? "Non renseigné" : n.toLocaleString("fr-FR");
const INFO = { revenus: ["Des revenus sont déjà observés", "Des références trouvées encaissent ou figurent dans les classements de recettes. Reste à vérifier qu’elles répondent au même besoin.", "bg-[#DCFCE7] text-[#166534]"], references: ["Un marché à préciser", "Des références ressortent, mais les résultats ne suffisent pas à établir une demande payante.", "bg-[#FEF3C7] text-[#92400E]"], inconnu: ["Marché non confirmé", "Les résultats ne permettent pas de conclure. Cela ne veut pas dire que l’idée est mauvaise ou que le marché n’existe pas.", "bg-[#EEF3F9] text-[#43546C]"] };
const texteRecherche = t => t.trim().slice(0, 500);

function lienAppli({url}) {
  try { const u = new URL(url); return u.protocol === "https:" && ["apps.apple.com", "itunes.apple.com"].includes(u.hostname) ? u.href : null; } catch { return null; }
}

export default function ValiderIdee() {
  const { ws, session } = useWs();
  const scope = scopeFor(ws?.id, session?.user?.id);
  return scope ? <AnalyseSession key={scope} scope={scope} /> : null;
}

function AnalyseSession({ scope }) {
  const nav = useNavigate(), toast = useToast(), lock = useRef(false), vivant = useRef(true);
  const cle = scope + "validation-idee-v7";
  const [sauve] = useState(() => { try { const x = JSON.parse(sessionStorage.getItem(cle) ?? "null"); return x && Number.isFinite(x.at) && Date.now() - x.at >= 0 && Date.now() - x.at < 2 * 864e5 ? x : {}; } catch { return {}; } });
  const [texte, setTexte] = useState(() => typeof sauve.texte === "string" ? sauve.texte.slice(0, 8000) : "");
  const [requete, setRequete] = useState(() => typeof sauve.requete === "string" ? sauve.requete.slice(0, 500) : "");
  const [affiner, setAffiner] = useState(() => typeof sauve.requete === "string" && sauve.requete !== texteRecherche(typeof sauve.texte === "string" ? sauve.texte : ""));
  const [busy, setBusy] = useState(false), [erreur, setErreur] = useState("");
  const [resultat, setResultat] = useState(null);
  const [optimisee, setOptimisee] = useState(() => typeof sauve.optimisee === "string" ? sauve.optimisee.slice(0, 8000) : "");
  useEffect(() => {
    vivant.current = true;
    try {
      const entree = consommerEntreeV7(localStorage, VERS_ANALYSE);
      if (entree) { setTexte(entree.texte); setRequete(texteRecherche(entree.texte)); setOptimisee(""); setAffiner(false); }
    } catch { /* stockage indisponible */ }
    return () => { vivant.current = false; };
  }, [scope]);

  // Le brouillon reste dans cet onglet (compte + espace), y compris au retour d'une fiche.
  // Les chiffres ne sont pas mémorisés : ils seront relus avec les droits du compte courant.
  useEffect(() => {
    try { if (texte) sessionStorage.setItem(cle, JSON.stringify({ texte, requete, optimisee, at: Date.now() })); else sessionStorage.removeItem(cle); } catch { /* stockage indisponible */ }
  }, [cle, texte, requete, optimisee]);
  const editer = t => { setTexte(t); setRequete(texteRecherche(t)); setResultat(null); setOptimisee(""); setErreur(""); };
  const changerRecherche = t => { setRequete(t); setResultat(null); setOptimisee(""); setErreur(""); };
  const lancer = async e => {
    e.preventDefault();
    if (lock.current || texte.trim().length < 6 || requete.trim().length < 3) return;
    lock.current = true; setBusy(true); setErreur(""); setResultat(null);
    const idee = texte.trim(), q = requete.trim();
    try {
      const { data, error } = await supabase.rpc("saas_valider_idee", { p_texte: q });
      const marche = !error && normaliserMarche(data);
      if (!marche) throw new Error();
      if (!vivant.current) return;
      const pistes = pistesIdee(idee, marche);
      setResultat({ idee, q, marche, pistes }); setOptimisee(v => v || versionResserree(idee, pistes));
    } catch { if (vivant.current) setErreur("Le catalogue n’a pas pu être interrogé. Réessaie ou poursuis avec ton idée originale."); }
    finally { lock.current = false; if (vivant.current) setBusy(false); }
  };
  const reprendre = t => {
    if (!t.trim() || t.length > 8000 || busy) return;
    transfer(nav, toast, scope, "chat", { texte: t.trim(), brouillon: true });
  };
  const approfondir = () => {
    const { idee, q, marche } = resultat;
    const prompt = demandeApprofondie(idee, q, marche);
    if (prompt.length > 8000) { toast("Ton idée est trop longue pour ajouter les consignes. Reprends-la dans Mingoo puis demande une analyse.", "bad"); return; }
    reprendre(prompt);
  };
  const r = resultat?.marche, n = r ? noter(r) : null, info = n && INFO[n.etat];

  return (
    <div className="mx-auto w-full max-w-[1080px] px-1 pb-8 pt-2 sm:px-4">
      <section className="overflow-hidden rounded-[26px] p-4 text-white sm:p-8" style={{ background: "linear-gradient(rgba(11,27,51,.42),rgba(11,27,51,.44)), url(/accueil/ciel-v7.webp) center 40% / cover, #1765A9" }}>
        <h1 className="text-[30px] font-semibold leading-tight tracking-tight sm:text-[42px]">Ton idée, face au marché.</h1>
        <p className="mt-2 max-w-[700px] text-[15px] leading-relaxed text-white sm:text-[17px]">Compare ton idée aux références du catalogue, puis choisis la version à développer.</p>
        <form onSubmit={lancer} className="mt-5 rounded-[22px] bg-white p-4 text-[#0B1B33] sm:p-5">
          <label htmlFor="validation-idee" className="block text-[15px] font-semibold">Ton idée originale</label>
          <textarea id="validation-idee" value={texte} onChange={e => editer(e.target.value)} disabled={busy} rows={3} maxLength={8000} placeholder="Décris ton idée, le besoin et les personnes auxquelles elle s’adresse…" className="mt-2 block w-full resize-y rounded-xl border border-[#D9E1EC] px-3 py-3 text-[16px] leading-relaxed outline-none focus:border-[#1765A9]" />
          {texte.length <= 500 && <button type="button" aria-expanded={affiner} onClick={() => setAffiner(x => !x)} className="mt-2 text-[13px] font-semibold text-[#0B579B] underline underline-offset-2">{affiner ? "Masquer les mots-clés" : "Affiner les mots-clés du catalogue"}</button>}
          {(affiner || texte.length > 500) && <div>
            <label htmlFor="validation-recherche" className="mt-3 block text-[13px] font-semibold text-[#43546C]">Recherche dans le catalogue <span className="font-normal">(500 caractères max.)</span></label>
            <input id="validation-recherche" value={requete} onChange={e => changerRecherche(e.target.value)} disabled={busy} maxLength={500} placeholder="Ex. réservation, coiffeur, agenda" className="mt-1 w-full rounded-xl border border-[#D9E1EC] px-3 py-2.5 text-[16px] outline-none focus:border-[#1765A9]" />
            {texte.length > 500 && <p className="mt-1 text-[13px] text-[#52647B]">La recherche est limitée à 500 caractères ; ton idée originale reste entière.</p>}
          </div>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="submit" className={CTA + " w-full sm:w-auto"} disabled={busy || texte.trim().length < 6 || requete.trim().length < 3}>{busy ? "Recherche dans le catalogue…" : "Analyser mon idée"}</button>
            <button type="button" className={SECONDAIRE + " w-full sm:w-auto"} disabled={busy || texte.trim().length < 6} onClick={() => reprendre(texte)}>Continuer sans analyser</button>
            <p className="text-[13px] text-[#52647B] sm:ml-auto">Sans crédit IA</p>
          </div>
          {!texte && <div className="mt-3 flex flex-wrap gap-2">{EXEMPLES.map(e => <button key={e} type="button" onClick={() => editer(e)} className="rounded-full bg-[#F0F5FB] px-3 py-2 text-[13px] font-medium text-[#43546C] hover:bg-[#E1EDFA]">{e}</button>)}</div>}
        </form>
      </section>
      {erreur && <p role="alert" className="mt-4 rounded-xl border border-[#F3C9C5] bg-white p-4 text-[#9A3412]">{erreur}</p>}
      {busy && <div role="status" className={CARTE + " mt-4"}>Recherche des références disponibles…</div>}
      {r && <div className="mt-5 space-y-4" aria-live="polite">
        <section className={CARTE}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-[740px]">
              <h2 className="text-[23px] font-semibold tracking-tight">Les indices de marché</h2>
              <p className="mt-2"><span className={cx("inline-block rounded-full px-3 py-1 text-[13px] font-semibold", info[2])}>{info[0]}</span></p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#43546C]">{info[1]}</p>
            </div>
            {n.score != null && <div className="rounded-2xl bg-[#F0F5FB] px-4 py-3 text-center"><p className="text-[28px] font-semibold tabular-nums">{n.score}/100</p><p className="text-[12px] text-[#52647B]">Indice indicatif</p></div>}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[["Références SaaS", nombre(r.concurrents)], ["Revenus vérifiés", nombre(r.avec_revenu)], ["Revenu mensuel médian", dollar(r.mrr_median)], ["Prix d'entrée médian/mois", euro(r.prix_median)], ["Applis mobiles", nombre(r.applis)], ["Applis classées en recettes", nombre(r.applis_recettes)], ["Croissance médiane (30 j)", percent(r.croissance_mediane)], ["Simplicité des références", r.facile_median == null ? "Non renseignée" : r.facile_median + "/100"]].map(([label, valeur]) => <div key={label} className="min-w-0 rounded-xl bg-[#F0F5FB] p-3"><p className="break-words text-[17px] font-semibold tabular-nums">{valeur}</p><p className="mt-1 text-[12.5px] leading-snug text-[#52647B]">{label}</p></div>)}
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-[#52647B]">Source : recherche par mots-clés dans le catalogue Bingoo! (SaaS et App Store). {n.score == null ? "Données insuffisantes pour calculer l'indice." : "L’indice reprend cinq critères pondérés."} Ce n’est ni une étude exhaustive ni une garantie de rentabilité.</p>
          <details className="mt-3 text-[14px]">
            <summary className="cursor-pointer font-semibold text-[#0B579B]">Détail des critères</summary>
            <ul className="mt-3 space-y-2">{n.lignes.map(([pts,max,t]) => <li key={t} className="flex gap-3"><span className="w-16 shrink-0 font-semibold tabular-nums">{pts == null ? "—" : pts + "/" + max}</span><span className="text-[#43546C]">{t}</span></li>)}</ul>
            <p className="mt-3 text-[#52647B]">Mots cherchés : {r.mots.map(m => m.replace(/[()]|:\*/g, "")).join(", ") || resultat.q}.</p>
          </details>
        </section>
        {(r.top.length > 0 || r.top_applis.length > 0) && <section className={CARTE}>
          <h2 className="text-[20px] font-semibold">Les références à comparer</h2>
          <p className="mt-1 text-[14px] text-[#52647B]">Des résultats proches par mots-clés, à vérifier avant de parler de concurrents directs.</p>
          <div className="mt-3 divide-y divide-[#E3EAF3]">
            {r.top.map((x, i) => { const domaine = domaineV7(x.domaine); return <div key={domaine ?? i} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1"><p className="font-semibold">{x.nom}</p>{typeof x.description === "string" && <p className="mt-0.5 line-clamp-2 text-[13px] text-[#52647B]">{x.description}</p>}
              {domaine && <button type="button" onClick={() => nav("/explorer/decouvrir", { state: { ficheV7: domaine } })} className="mt-1 text-[13px] font-semibold text-[#0B579B] underline">Voir la fiche</button>}</div>
              <Favori id={x.id} nom={x.nom} />
              <span className="text-[13px] font-medium text-[#43546C]">{r.verrouille ? "Revenu individuel réservé aux abonnés" : Number.isFinite(Number(x.mrr)) && Number(x.mrr) > 0 ? dollar(Number(x.mrr)) + "/mois" : "Revenu non renseigné"}</span>
            </div>; })}
            {r.top_applis.map((x, i) => { const url = lienAppli(x); return <div className="flex flex-wrap items-center gap-3 py-3" key={x.id ?? i}><div className="min-w-0 flex-1"><p className="font-semibold">{x.nom}</p><p className="text-[13px] text-[#52647B]">Application mobile{typeof x.note === "number" && Number.isFinite(x.note) ? " · " + x.note.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " ★" : ""}{typeof x.avis === "number" && Number.isFinite(x.avis) && x.avis >= 0 ? " · " + x.avis.toLocaleString("fr-FR") + " avis" : ""}{Number(x.rang_revenus) > 0 ? " · classée dans les recettes" : ""}</p>{url && <a className="text-[13px] font-semibold text-[#0B579B] underline" href={url} target="_blank" rel="noopener noreferrer">Voir sur l'App Store</a>}</div><Favori type="appli" id={x.id} nom={x.nom} /></div>; })}
          </div>
        </section>}
        <section className={CARTE}>
          <h2 className="text-[23px] font-semibold tracking-tight">Comment renforcer ton idée</h2>
          <p className="mt-1 text-[14px] text-[#52647B]">Pistes à tester, proposées à partir de ton texte et des indices trouvés. Elles ne constituent pas une validation commerciale.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {[["Clientèle et différenciation", resultat.pistes.niche], ["Première version", resultat.pistes.essentiel], ["Modèle économique", resultat.pistes.prix]].map(([titre, contenu]) => <article key={titre} className="rounded-2xl bg-[#F0F5FB] p-4"><h3 className="font-semibold">{titre}</h3><p className="mt-2 text-[14px] leading-relaxed text-[#43546C]">{contenu}</p></article>)}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <article className="flex min-w-0 flex-col rounded-2xl border border-[#D9E1EC] p-4">
              <h3 className="font-semibold">Ton idée originale</h3>
              <p className="mt-2 max-h-56 flex-1 overflow-y-auto whitespace-pre-wrap break-words text-[15px] text-[#43546C]">{resultat.idee}</p>
              <button type="button" className={SECONDAIRE + " mt-4"} onClick={() => reprendre(resultat.idee)}>Garder mon idée</button>
            </article>
            <article className="flex min-w-0 flex-col rounded-2xl border border-[#ADCAE6] bg-[#F6FAFF] p-4">
              <label htmlFor="version-optimisee" className="font-semibold">Version resserrée, modifiable</label>
              <textarea id="version-optimisee" value={optimisee} onChange={e => setOptimisee(e.target.value)} rows={9} maxLength={8000} className="mt-2 block w-full flex-1 resize-y rounded-xl border border-[#CBD9E8] bg-white p-3 text-[15px] leading-relaxed text-[#0B1B33] outline-none focus:border-[#1765A9]" />
              {optimisee === resultat.idee && <p className="mt-1 text-[13px] text-[#52647B]">Ton idée reste entière. Intègre les pistes qui te conviennent.</p>}
              <button type="button" className={CTA + " mt-4"} disabled={optimisee.trim().length < 6} onClick={() => reprendre(optimisee)}>Retenir cette version</button>
            </article>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#E3EAF3] pt-4">
            <button type="button" className={SECONDAIRE} onClick={approfondir}>Approfondir avec Mingoo</button>
            <p className="flex-1 text-[13px] text-[#52647B]">Prépare un message modifiable. L’analyse IA ne démarre qu’après ton envoi.</p>
          </div>
        </section>
      </div>}
    </div>
  );
}
