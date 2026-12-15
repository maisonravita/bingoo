import { useState } from "react";
import { fn } from "../lib/supabase";

// Mingoo Ads (lot D7, 13 déc. 2026) : ce que la mission « publicités » a trouvé et créé, et l'export vers le Gestionnaire
// de publicités de Meta (contrat : docs/contrat-missions-et-compteur.md, « Mingoo Ads »). Rien n'est diffusé par Bingoo! :
// le membre importe le fichier lui-même, et règle budget, audience et visuels dans le Gestionnaire.
const lien = (u) => { try { const x = new URL(String(u ?? "")); return ["http:", "https:"].includes(x.protocol) ? x.href : ""; } catch { return ""; } };
const jour = (d) => { const t = Date.parse(String(d ?? "")); return Number.isFinite(t) ? new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : ""; };

export default function MingooAds({ m, ws, erreur }) {
  const r = m.results ?? {};
  const vues = Array.isArray(r.pubs_vues) ? r.pubs_vues.filter((x) => x && typeof x === "object") : [];
  const pubs = Array.isArray(r.pubs) ? r.pubs.filter((x) => x?.accroche) : [];
  const [lienSite, setLienSite] = useState(ws?.profile?.site ?? "");
  const [pret, setPret] = useState(null), [busy, setBusy] = useState(false);
  const preparer = async () => {
    setBusy(true);
    try { setPret(await fn("v/export-pubs", { workspace_id: ws.id, mission_id: m.id, ...(/^https:\/\//.test(lienSite.trim()) ? { lien: lienSite.trim() } : {}) })); }
    catch (e) { erreur?.(e); }
    finally { setBusy(false); }
  };
  const telecharger = () => {
    const url = URL.createObjectURL(new Blob([pret.csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: pret.fichier }); a.click(); URL.revokeObjectURL(url);
  };
  if (!vues.length && !pubs.length) return null;
  return (
    <div className="mt-4 space-y-5">
      {m.simulated && <p className="rounded-xl bg-amber-400/15 px-4 py-2.5 text-[13.5px] text-amber-900">Simulation : ces publicités sont des exemples de test.</p>}
      {vues.length > 0 && <section>
        <h4 className="text-[14.5px] font-semibold">Ce que font tes concurrents</h4>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">{vues.slice(0, 6).map((v, i) => (
          <li key={i} className="rounded-xl border border-slate-200 p-3 text-[13.5px]">
            <p className="font-medium">{v.marque ?? v.page ?? "Annonceur"}</p>
            {(v.accroche ?? v.texte) && <p className="mt-1 text-slate-700">« {String(v.accroche ?? v.texte).slice(0, 160)} »</p>}
            <p className="mt-1.5 text-[12.5px] text-slate-600">{[v.format, v.plateforme, v.depuis && `diffusée depuis le ${jour(v.depuis)}`, v.portee && `portée ${v.portee}`].filter(Boolean).join(" · ")}</p>
            {lien(v.source ?? v.lien) && <a href={lien(v.source ?? v.lien)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[12.5px] text-blue-700 underline underline-offset-2">Voir la source</a>}
          </li>))}</ul>
      </section>}
      {pubs.length > 0 && <section>
        <h4 className="text-[14.5px] font-semibold">Tes {pubs.length} publicités</h4>
        <div className="mt-2 grid gap-3 lg:grid-cols-3">{pubs.map((p, i) => (
          <article key={i} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0B1B33] shadow-sm">
            <div className="flex items-center gap-2 px-3 pt-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#1765E8] text-[13px] font-bold text-white">{String(ws?.name ?? "B")[0].toUpperCase()}</span><div><p className="text-[13px] font-semibold leading-tight">{ws?.name ?? "Ta page"}</p><p className="text-[11.5px] text-slate-600">Sponsorisé</p></div></div>
            <p className="flex-1 px-3 pt-2 text-[14px] leading-snug">{p.texte}</p>
            <div className="mt-2 grid min-h-[144px] place-items-center bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100 px-4 py-5 text-center text-sm text-slate-600"><span><b className="mb-2 block text-blue-900">Idée de visuel</b>{p.visuel}</span></div>
            <div className="flex items-center justify-between gap-2 bg-[#F0F2F5] px-3 py-2.5"><p className="text-[14px] font-semibold leading-tight">{p.accroche}</p><span className="shrink-0 rounded-md bg-[#E4E6EB] px-2.5 py-1.5 text-[12.5px] font-semibold">{p.appel || "En savoir plus"}</span></div>
            {p.audience && <p className="px-3 py-2 text-[12px] text-slate-600">Audience proposée : {p.audience}</p>}
          </article>))}</div>
      </section>}
      {pubs.length > 0 && <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 sm:p-5">
        <h4 className="text-[14.5px] font-semibold">Les lancer sur Facebook et Instagram</h4>
        <p className="mt-1 text-[13.5px] text-slate-700">Bingoo! ne diffuse rien. Télécharge le fichier, puis dans ton Gestionnaire de publicités Meta : Importer/Exporter → Importer des publicités en masse. Budget, audience et visuels se règlent là-bas.</p>
        <label className="mt-3 block text-[13px] text-slate-600">Adresse où envoyer les visiteurs
          <input value={lienSite} onChange={(e) => { setLienSite(e.target.value); setPret(null); }} placeholder="https://ton-site.fr" className="mt-1 block w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-[#0B1B33] outline-none focus:border-blue-600" />
        </label>
        {!pret ? <button disabled={busy} onClick={preparer} className="mt-3 rounded-xl bg-[#0B1B33] px-4 py-3 text-[14px] font-semibold text-white hover:bg-blue-800 disabled:opacity-50">{busy ? "Préparation…" : "Préparer le fichier pour Meta"}</button> : <>
          {pret.avertissements?.length > 0 && <ul className="mt-3 space-y-1 rounded-lg bg-amber-400/10 p-3 text-[13px] text-amber-900">{pret.avertissements.map((a, i) => <li key={i}>• {a}</li>)}</ul>}
          <button onClick={telecharger} className="mt-3 rounded-xl bg-[#0B1B33] px-4 py-3 text-[14px] font-semibold text-white hover:bg-blue-800">Télécharger {pret.fichier}</button>
        </>}
      </section>}
    </div>
  );
}
