import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { fn, supabase } from "../lib/supabase";
import { etatLivraison, etatPaiement } from "../../supabase/functions/_shared/livraison.mjs";
import { Diagnostic, useReglage } from "./MonSaasV1.jsx";

// Analytics : les vrais chiffres du SaaS choisi. Un tiret veut dire « pas de donnée », un zéro veut dire « mesuré, et c'est zéro ».
const eur = (n) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(Number(n) || 0);
const pct = (n) => `${(Math.round(n * 1000) / 10).toLocaleString("fr-FR")} %`;
const jour = (d) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

function Cartes({ valeurs }) {
  return <dl className="e-chiffres">{valeurs.map(([t, v, s]) => <div key={t}><dt>{t}</dt><dd>{v ?? <span aria-label="Non disponible">—</span>}</dd><small>{s}</small></div>)}</dl>;
}
const VIDES = ["Revenus mensuels", "Clients payants", "Visites", "Conversion"];

// Où les visiteurs s'arrêtent : chaque barre est comparée à l'étape d'avant. Sous 30 personnes, on montre sans conclure.
function Entonnoir({ d, periode }) {
  if (!d?.etapes?.some((e) => e.n)) return null;
  const max = Math.max(...d.etapes.map((e) => e.n));
  return <section className="e-bloc">
    <h2>De la visite à l'abonnement, {periode} derniers jours</h2>
    <ol className="mt-4 grid gap-3">{d.etapes.map((e) => <li key={e.etape} className="grid items-center gap-x-3 gap-y-1 text-[15px] sm:grid-cols-[160px_minmax(0,1fr)_120px]">
      <span className="text-[#26476F]">{e.label}</span>
      <span className="block h-5 rounded-md bg-[#1765E8]" style={{ width: `${Math.max(1, (e.n / max) * 100)}%`, opacity: e.n ? 1 : 0.15 }}/>
      <span className="tabular-nums"><b>{e.n}</b>{e.taux !== null && <span className="ml-2 text-[#52647B]">{String(e.taux).replace(".", ",")} %</span>}</span></li>)}</ol>
    <p className="mt-4">{d.frein ? <><b>À travailler : {d.frein.label.toLowerCase()}.</b> {d.frein.conseil}</> : `Moins de ${d.minimum} personnes par étape : trop tôt pour conclure.`}</p>
  </section>;
}

const MESURES = [["visiteurs", "Visites"], ["inscriptions", "Inscriptions"], ["paiements", "Nouveaux abonnements"]];
function Evolution({ c, periode }) {
  const [mesure, setMesure] = useState("visiteurs");
  // Les visites sont relevées chaque jour ; les inscriptions et les abonnements, par semaine
  const points = mesure === "visiteurs" ? (c.jours ?? []).slice(-periode).map((j) => [j.jour, j.vues]) : (c.semaines ?? []).map((w) => [w.debut, w[mesure]]);
  const max = Math.max(1, ...points.map(([, n]) => n)), total = points.reduce((a, [, n]) => a + n, 0), nom = MESURES.find(([id]) => id === mesure)[1];
  return <section className="e-bloc">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2>Évolution</h2><div className="e-segment flex-wrap" role="group" aria-label="Mesure affichée">{MESURES.map(([id, t]) => <button key={id} aria-pressed={mesure === id} onClick={() => setMesure(id)}>{t}</button>)}</div></div>
    <p className="mt-2">{nom} : <b className="text-[#10243E]">{total}</b> {mesure === "visiteurs" ? `sur ${periode} jours` : `sur ${points.length} semaines`}{total ? "" : ". Mesuré, et rien pour l'instant."}</p>
    {points.length > 0 && <><div className="mt-5 flex h-44 items-end gap-[3px]" role="img" aria-label={`${nom} : ${points.map(([d, n]) => `${jour(d)}, ${n}`).join(" ; ")}`}>{points.map(([d, n]) => <div key={d} title={`${mesure === "visiteurs" ? "" : "Semaine du "}${jour(d)} : ${n}`} className="flex h-full flex-1 items-end rounded-t"><i className="block w-full rounded-t bg-[#1765E8]" style={{ height: n ? `${Math.max(4, (n / max) * 100)}%` : 2, opacity: n ? 1 : 0.35 }}/></div>)}</div>
      <div className="mt-2 flex justify-between text-[13px] text-[#52647B]" aria-hidden="true"><span>{jour(points[0][0])}</span><span>Maximum : {max}</span><span>{jour(points.at(-1)[0])}</span></div></>}
    {mesure === "visiteurs" && !!c.sources?.length && <p className="mt-4">D'où elles viennent, sur 30 jours : {c.sources.map((s) => `${s.source} (${s.vues})`).join(", ")}.</p>}
    <p className="mt-3 !text-[14px]">Bingoo garde le revenu du moment, pas encore son historique jour par jour.</p>
  </section>;
}

function EnLigne({ app, workspaceId, periode, onAller }) {
  const reglage = useReglage(app, workspaceId), pay = etatPaiement(app);
  const [c, setC] = useState(null), [d, setD] = useState(null), [err, setErr] = useState("");
  useEffect(() => { let vivant = true; reglage("chiffres").then((r) => vivant && setC(r), (e) => vivant && setErr(e?.message ?? "Tes chiffres n'ont pas pu être chargés.")); return () => { vivant = false; }; }, [reglage]);
  useEffect(() => { let vivant = true; reglage("entonnoir", { jours: periode }).then((r) => vivant && setD(r), () => vivant && setD(false)); return () => { vivant = false; }; }, [reglage, periode]);
  if (err) return <p role="alert" className="e-bande">{err}</p>;
  if (!c) return <p role="status" className="flex items-center gap-2 text-[15px] text-[#52647B]"><Loader2 size={16} className="animate-spin"/> Chargement de tes chiffres…</p>;
  const visites = (c.jours ?? []).slice(-periode).reduce((a, j) => a + j.vues, 0), n = (id) => d?.etapes?.find((e) => e.etape === id)?.n ?? 0, vues = n("visite");
  const vide = !c.visites_30j && !c.comptes;
  return <>
    {pay.id !== "reel" && <div className="e-bande"><div><b>{pay.titre}</b>{pay.id === "test" ? `${c.test?.abonnes ? `${c.test.abonnes} abonnement${c.test.abonnes > 1 ? "s" : ""} de test (${eur(c.test.mrr)} par mois). ` : ""}Aucun argent n'est encaissé et rien n'est compté dans ton revenu.` : "Ton revenu reste à zéro tant que tes clients ne peuvent pas payer."}</div><button className="e-btn e-btn-2" onClick={() => onAller({ module: "build", onglet: "encaisser" })}>Ouvrir les paiements</button></div>}
    {vide && <div className="e-bande"><div><b>En ligne, pas encore de visite mesurée</b>Partage l'adresse de ton SaaS : la première visite apparaîtra ici.</div><button className="e-btn e-btn-2" onClick={() => onAller({ module: "publicite" })}>Voir mon plan d'acquisition</button></div>}
    <Cartes valeurs={[
      ["Revenus mensuels", eur(c.mrr), "Récurrent, abonnements actifs"],
      ["Clients payants", c.abonnes, `${c.essais} en essai, ${c.comptes} compte${c.comptes > 1 ? "s" : ""}`],
      ["Visites", visites, `Sur ${periode} jours`],
      ["Conversion", vues ? pct(n("abonnement") / vues) : null, vues ? "De la visite à l'abonnement" : "Aucune visite sur la période"],
    ]}/>
    <Evolution c={c} periode={periode}/>
    <Diagnostic reglage={reglage} onOnglet={(o) => onAller(o === "acquisition" ? { module: "publicite" } : { module: "build", onglet: o })}/>
    <Entonnoir d={d} periode={periode}/>
    <p className="text-[14px] text-[#52647B]">Les remboursements ne sont pas suivis ici : ils se lisent dans ton compte Stripe.</p>
  </>;
}

export default function AnalyticsV1({ workspaceId, regime, onAller, onOffres }) {
  const [apps, setApps] = useState(null), [err, setErr] = useState(""), [choix, setChoix] = useState(null), [periode, setPeriode] = useState(30);
  const abonne = ["pro", "build"].includes(regime);
  const charger = useCallback(() => {
    if (!workspaceId || !abonne) return; setErr("");
    supabase.from("saas_apps").select("id, slug, statut, version, paiement, verif, spec, brouillon, attente_validation").eq("workspace_id", workspaceId).not("statut", "in", "(remplace,retire)").order("maj", { ascending: false }).limit(6)
      .then(({ data, error }) => error ? setErr("Tes chiffres n'ont pas pu être chargés.") : setApps(data ?? []));
  }, [workspaceId, abonne]);
  useEffect(() => { charger(); }, [charger]);
  const enLigne = (a) => a.statut === "pret" && !a.attente_validation, app = (apps ?? []).find((a) => a.id === choix) ?? (apps ?? []).find(enLigne) ?? apps?.[0], ligne = app && enLigne(app), l = etatLivraison(app);
  const nom = (a) => (a.spec ?? a.brouillon)?.nom ?? "Mon SaaS";
  return <section>
    <header className="e-tete"><div><h1>Analytics</h1><p>{ligne ? `Les vrais résultats de ${nom(app)}.` : "Tes revenus, tes clients et tes visites, dès que ton SaaS est en ligne."}</p></div>
      <div className="e-actions">{apps?.length > 1 && <select aria-label="Projet" className="min-h-[46px] rounded-xl border px-3 text-[15px]" value={app.id} onChange={(e) => setChoix(e.target.value)}>{apps.map((a) => <option key={a.id} value={a.id}>{nom(a)}</option>)}</select>}
        {ligne && <div className="e-segment" role="group" aria-label="Période">{[7, 30].map((n) => <button key={n} aria-pressed={periode === n} onClick={() => setPeriode(n)}>{n} jours</button>)}</div>}</div></header>
    <div className="e-pile">
    {err ? <p role="alert" className="e-bande">{err} <button className="e-lien" onClick={charger}>Réessayer</button></p>
      : abonne && apps === null ? <p role="status" className="flex items-center gap-2 text-[15px] text-[#52647B]"><Loader2 size={16} className="animate-spin"/> Chargement…</p>
      : ligne ? <EnLigne key={app.id} app={app} workspaceId={workspaceId} periode={periode} onAller={onAller}/>
      : <><Cartes valeurs={VIDES.map((t) => [t, null, "Après la publication"])}/>
        <div className="e-suite"><div><h2>{!abonne ? "Compris dans Bingoo Premium" : app ? `${nom(app)} n'est pas encore en ligne` : "Pas encore de SaaS"}</h2><p>{!abonne ? "Le suivi commence quand ton SaaS est en ligne." : app ? `${l.titre}. La mesure commence à la publication.` : "Choisis une opportunité, Bingoo construit ton SaaS, puis tes résultats s'affichent ici."}</p></div>
          {!abonne ? <button className="e-btn" onClick={onOffres}>Voir Bingoo Premium <ArrowRight size={17}/></button> : <button className="e-btn" onClick={() => onAller({ module: app ? "build" : "explorer" })}>{app ? (l.id === "construction" ? "Voir mon SaaS" : "Finaliser mon SaaS") : "Trouver mon business"} <ArrowRight size={17}/></button>}</div>
        <div className="grid gap-[18px] lg:grid-cols-2"><section className="e-bloc"><h2>Évolution</h2><div className="mt-5 grid h-36 place-items-center rounded-xl border-2 border-dashed border-[#D5E3F2] px-4 text-center text-[15px] text-[#52647B]">Le graphique commence le jour de ta publication.</div></section>
          <section className="e-bloc"><h2>De la visite à l'abonnement</h2><ol className="mt-5 grid gap-4">{["Visites", "Inscriptions", "Abonnements"].map((t) => <li key={t} className="grid grid-cols-[120px_minmax(0,1fr)_24px] items-center gap-3 text-[15px] text-[#26476F]">{t}<span className="h-5 rounded-md bg-[#EEF2F7]"/><span aria-label="Non disponible">—</span></li>)}</ol></section></div></>}
    </div>
  </section>;
}
