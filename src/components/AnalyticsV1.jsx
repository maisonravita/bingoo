import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BarChart3, Loader2 } from "lucide-react";
import { fn, supabase } from "../lib/supabase";
import { Chiffres } from "./MonSaasV1.jsx";

// Où les visiteurs s'arrêtent : chaque barre est comparée à l'étape d'avant. Sous 30 personnes, on montre sans conclure.
function Entonnoir({ reglage }) {
  const [d, setD] = useState(null);
  useEffect(() => { reglage("entonnoir").then(setD, () => setD(false)); }, [reglage]);
  if (!d?.etapes?.some((e) => e.n)) return null;
  const max = Math.max(...d.etapes.map((e) => e.n));
  return <div className="mt-4 rounded-2xl border border-[#E3E8F0] bg-white p-4 sm:p-5">
    <p className="text-[16px] font-bold text-[#10243E]">De la visite à l'abonnement, 30 derniers jours</p>
    <ol className="mt-3 grid gap-2">{d.etapes.map((e) => <li key={e.etape} className="grid items-center gap-x-3 gap-y-1 text-[14px] sm:grid-cols-[140px_minmax(0,1fr)_110px]">
      <span className="font-medium text-[#26476F]">{e.label}</span>
      <span className="block h-6 rounded-md bg-[#1765E8]" style={{ width: `${Math.max(1, (e.n / max) * 100)}%`, opacity: e.n ? 1 : 0.15 }}/>
      <span className="tabular-nums text-[#10243E]"><b>{e.n}</b>{e.taux !== null && <span className="ml-2 text-[#52647B]">{String(e.taux).replace(".", ",")} %</span>}</span></li>)}</ol>
    <p className="mt-3 text-[14px] leading-relaxed text-[#26476F]">{d.frein ? <><b>À travailler : {d.frein.label.toLowerCase()}.</b> {d.frein.conseil}</> : `Moins de ${d.minimum} personnes par étape : trop tôt pour conclure.`}</p>
  </div>;
}

// Bingoo Analytics : les chiffres de tous les SaaS en ligne du membre au même endroit (visiteurs, inscriptions, paiements,
// revenu mensuel, semaine par semaine). Mêmes données que l'onglet « Tableau de bord » de chaque SaaS.
function UnSaas({ app, workspaceId }) {
  const reglage = useCallback((quoi, extra = {}) => fn("r/saas-app-reglages", { workspace_id: workspaceId, app_id: app.id, quoi, ...extra }), [workspaceId, app.id]);
  const nom = (app.spec ?? app.brouillon)?.nom ?? "Mon SaaS";
  return <div className="rounded-2xl border border-[#E3E8F0] bg-[#F8FAFD] p-4 sm:p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-[18px] font-bold text-[#10243E]">{nom}</p>
      <a href={`https://www.bingoo.fr/#/app/${app.slug}`} target="_blank" rel="noopener noreferrer" className="text-[14px] font-semibold text-[#1765E8]">Ouvrir le SaaS →</a>
    </div>
    <Chiffres app={app} reglage={reglage}/>
    <Entonnoir reglage={reglage}/>
  </div>;
}

export default function AnalyticsV1({ workspaceId, regime, onBuild, onOffres }) {
  const [apps, setApps] = useState(null), [err, setErr] = useState("");
  useEffect(() => {
    if (!workspaceId || !["pro", "build"].includes(regime)) return;
    supabase.from("saas_apps").select("id, slug, statut, paiement, spec, attente_validation").eq("workspace_id", workspaceId).eq("statut", "pret").order("maj", { ascending: false }).limit(6)
      .then(({ data, error }) => error ? setErr("Tes chiffres n'ont pas pu être chargés.") : setApps((data ?? []).filter((a) => !a.attente_validation)));
  }, [workspaceId, regime]);
  return <section className="space-y-4 text-[#10243E]">
    <div className="rounded-2xl bg-[#0E2546] p-6 text-white sm:p-7">
      <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CC3FF]">Bingoo Analytics</p>
      <h1 className="mt-1 text-[28px] font-bold tracking-tight sm:text-[34px]">Tes chiffres</h1>
      <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-[#D6E6FF]">Visiteurs, inscriptions, paiements et revenu de tes SaaS en ligne, semaine par semaine. Compare-les à ton calendrier de tests pour garder le message et le canal qui marchent.</p>
    </div>
    {!["pro", "build"].includes(regime) ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D5E3F2] bg-white p-5">
      <p className="text-[15px] text-[#26476F]">Le suivi de tes chiffres commence quand ton SaaS est en ligne, avec Bingoo Premium.</p>
      <button onClick={onOffres} className="rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white">Voir les offres</button>
    </div> : err ? <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{err}</p>
      : apps === null ? <p className="flex items-center gap-2 text-[14px] text-[#52647B]"><Loader2 size={16} className="animate-spin"/> Chargement…</p>
      : !apps.length ? <div className="rounded-2xl border border-[#E3E8F0] bg-white p-6 text-center">
        <BarChart3 size={28} className="mx-auto text-[#1765E8]"/>
        <p className="mt-2 text-[16px] font-semibold">Pas encore de SaaS en ligne</p>
        <p className="mt-1 text-[14px] text-[#52647B]">Tes chiffres apparaissent ici dès que ton SaaS est publié.</p>
        <button onClick={onBuild} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 text-[15px] font-semibold text-white">Aller à la construction <ArrowRight size={17}/></button>
      </div>
      : apps.map((a) => <UnSaas key={a.id} app={a} workspaceId={workspaceId}/>)}
  </section>;
}
