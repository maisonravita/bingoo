import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";

// Explorer (13 déc. 2026) : découvrir des idées, des marchés, des fournisseurs et des tendances, chaque résultat avec la page lue.
// Serveur : v/explorer (cache 7 jours, revenus vérifiés TrustMRR, rien d'inventé ; IA indisponible → ancien résultat daté).
const TYPES = [
  { id: "idees", titre: "Idées", aide: "Ex. : activité à lancer avec 3 000 € à Lyon", champ: "titre", detail: (x) => [x.pourquoi, x.investissement_eur != null ? `~${x.investissement_eur} €` : null, x.delai_semaines != null ? `${x.delai_semaines} sem.` : null] },
  { id: "marches", titre: "Marchés", aide: "Ex. : la livraison de repas aux entreprises en France", champ: "marche", detail: (x) => [x.signal, x.tendance ? `tendance : ${x.tendance}` : null, Array.isArray(x.acteurs) && x.acteurs.length ? `acteurs : ${x.acteurs.slice(0, 4).join(", ")}` : null] },
  { id: "fournisseurs", titre: "Fournisseurs", aide: "Ex. : gobelets compostables personnalisés", champ: "nom", detail: (x) => [x.pays, x.prix_unitaire != null ? `${x.prix_unitaire} €/u` : null, x.moq != null ? `min. ${x.moq}` : null, x.delai_jours != null ? `${x.delai_jours} j` : null] },
  { id: "tendances", titre: "Tendances", aide: "Ex. : ce qui monte dans la cosmétique naturelle", champ: "tendance", detail: (x) => [x.signal, x.depuis ? `depuis ${x.depuis}` : null] },
];
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

export default function ExplorerDecouverte() {
  const nav = useNavigate();
  const toast = useToast();
  const { ws } = useWs();
  const [type, setType] = useState("idees"), [q, setQ] = useState(""), [lieu, setLieu] = useState(""), [budget, setBudget] = useState("");
  const [res, setRes] = useState(null), [occupe, setOccupe] = useState(false);
  const t = TYPES.find((x) => x.id === type);
  const chercher = async (e) => {
    e?.preventDefault();
    if (q.trim().length < 3) { toast("Précise ce que tu cherches.", "bad"); return; }
    setOccupe(true);
    try { setRes(await fn("v/explorer", { workspace_id: ws.id, type, q, lieu: lieu || null, budget: budget === "" ? null : Number(budget) })); }
    catch (x) { toast(x?.message ?? "Recherche impossible pour le moment.", "bad"); }
    finally { setOccupe(false); }
  };
  const tt = res ? TYPES.find((x) => x.id === res.type) ?? t : t;
  return (
    <div className="mx-auto w-full max-w-[1000px] py-2">
      <h1 className="text-[30px] font-bold leading-tight text-[#0B1B33]">Explorer</h1>
      <p className="mt-1 text-[15.5px] text-[#3A4A60]">Des idées, des marchés, des fournisseurs et des tendances, chacun avec la page d'où il vient.</p>
      <form onSubmit={chercher} className="mt-5 rounded-[22px] border border-[#E3E8F0] bg-white p-4 shadow-[0_12px_40px_-28px_rgba(0,30,80,.5)] sm:p-5">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Que cherches-tu ?">
          {TYPES.map((x) => <button type="button" key={x.id} role="radio" aria-checked={type === x.id} onClick={() => setType(x.id)} className={`rounded-full px-4 py-2 text-[14.5px] font-semibold ${type === x.id ? "bg-[#0B1B33] text-white" : "bg-[#F2F6FC] text-[#0B1B33] hover:bg-[#E6EEF9]"}`}>{x.titre}</button>)}
        </div>
        <label className="sr-only" htmlFor="explorer-q">Ta recherche</label>
        <input id="explorer-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder={t.aide} className="mt-4 w-full rounded-xl border border-[#D9E1EC] px-4 py-3 text-[16px] outline-none focus:border-[#1765E8]" />
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-[13.5px] text-[#5B6B80]">Lieu (facultatif)<input value={lieu} onChange={(e) => setLieu(e.target.value)} maxLength={80} placeholder="Lyon, France…" className="mt-1 block w-48 rounded-lg border border-[#D9E1EC] px-3 py-2 text-[15px] text-[#0B1B33] outline-none focus:border-[#1765E8]" /></label>
          <label className="text-[13.5px] text-[#5B6B80]">Budget en € (facultatif)<input value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="3000" className="mt-1 block w-36 rounded-lg border border-[#D9E1EC] px-3 py-2 text-[15px] text-[#0B1B33] outline-none focus:border-[#1765E8]" /></label>
          <button disabled={occupe} className="ml-auto rounded-full bg-[#1765E8] px-6 py-3 text-[15.5px] font-semibold text-white hover:brightness-110 disabled:opacity-60">{occupe ? "Recherche…" : "Chercher"}</button>
        </div>
      </form>

      {res && <section className="mt-6" aria-live="polite">
        {res.message && <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[14.5px] text-amber-900">{res.message}</p>}
        {res.actualise_le && <p className="mb-3 text-[13.5px] text-[#5B6B80]">Recherche du {new Date(res.actualise_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}{res.depuis_cache ? " (déjà faite récemment, sans coût)" : ""}{res.simule ? " · simulation" : ""}.</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {(res.resultats ?? []).map((x, i) => (
            <article key={i} className="rounded-2xl border border-[#E3E8F0] bg-white p-4">
              <h3 className="text-[16px] font-semibold text-[#0B1B33]">{String(x[tt.champ] ?? "")}</h3>
              <p className="mt-1 text-[14.5px] leading-relaxed text-[#3A4A60]">{tt.detail(x).filter(Boolean).join(" · ")}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a href={x.source} target="_blank" rel="noopener noreferrer" className="text-[13.5px] font-medium text-[#1765E8] underline underline-offset-2">Source : {hote(x.source)}</a>
                {res.type === "idees" && <button onClick={() => { try { localStorage.setItem("bingoo-mingoo-attente", JSON.stringify({ texte: `J'aimerais lancer cette idée : ${x.titre}. ${x.pourquoi ?? ""}`, at: Date.now() })); } catch { /* rien */ } nav("/explorer/mingoo"); }} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[13.5px] font-semibold text-white">Lancer cette idée avec Mingoo</button>}
                {res.type === "fournisseurs" && <button onClick={() => nav("/explorer/bureau")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[13.5px] font-semibold text-[#0B1B33]">Demander des devis (mission)</button>}
              </div>
            </article>
          ))}
        </div>
        {!res.resultats?.length && !res.reussites?.length && <p className="rounded-xl border border-dashed border-[#D9E1EC] p-5 text-[14.5px] text-[#5B6B80]">Aucun résultat vérifiable pour cette recherche. Reformule-la ou élargis le lieu.</p>}
        {!!res.reussites?.length && <>
          <h2 className="mt-8 text-[19px] font-semibold text-[#0B1B33]">Ils l'ont déjà fait (revenus vérifiés)</h2>
          <ul className="mt-3 divide-y divide-[#E3E8F0] rounded-2xl border border-[#E3E8F0] bg-white">
            {res.reussites.map((r) => (
              <li key={r.domaine} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
                <div className="min-w-0"><p className="text-[15px] font-semibold text-[#0B1B33]">{r.nom} <span className="font-normal text-[#5B6B80]">· {r.domaine}</span></p><p className="text-[13.5px] text-[#5B6B80]">{[r.categorie, r.fait].filter(Boolean).join(" · ")}</p></div>
                {r.revenu_30j != null && <p className="text-[14px] font-semibold text-[#0B1B33]">{Math.round(r.revenu_30j).toLocaleString("fr-FR")} $ / 30 j</p>}
              </li>
            ))}
          </ul>
        </>}
      </section>}
    </div>
  );
}
