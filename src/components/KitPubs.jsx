import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { kitDuMois, csvMeta } from "../lib/kitPubs";

// Kit Mingoo Ads du mois sur le Bureau (vision V7) : aperçus rendus pour de vrai, texte à copier, fichier pour Meta, vidéo.
export default function KitPubs({ spec, lien }) {
  const kit = useMemo(() => kitDuMois(spec), [spec]);
  const [tout, setTout] = useState(false), [copie, setCopie] = useState("");
  if (!kit.pubs.length) return null;
  const visibles = tout ? kit.pubs : kit.pubs.slice(0, 3);
  const copier = async (p) => { try { await navigator.clipboard.writeText(`${p.accroche}\n\n${p.texte}`); setCopie(p.id); setTimeout(() => setCopie(""), 2000); } catch { /* presse-papiers indisponible */ } };
  const telecharger = () => {
    const url = URL.createObjectURL(new Blob([csvMeta(kit, lien)], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${kit.titre.replace(/\s+/g, "-").toLowerCase()}.csv` }); a.click(); URL.revokeObjectURL(url);
  };
  return <div className="mt-6 border-t border-slate-200 pt-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="text-lg font-semibold">{kit.titre}</h3>
      <span className="text-sm text-slate-600">{kit.pubs.length} publicités · nouvelles chaque mois</span>
    </div>
    <ul className="mt-3 grid gap-4 md:grid-cols-3">{visibles.map((p) => <li key={p.id} className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className={"flex w-full flex-col justify-between gap-4 rounded-xl p-4 text-white " + (p.format.id === "story" ? "aspect-[9/16] max-h-80" : "aspect-square")} style={{ background: `linear-gradient(rgba(11,27,51,.42),rgba(11,27,51,.08)), linear-gradient(160deg, ${kit.couleur}, #0B1B33)` }} aria-label={`Aperçu de la publicité ${p.angle}`}>
        <span className="text-xs font-semibold uppercase tracking-wide">{kit.nom}</span>
        <p className="text-[19px] font-semibold leading-snug">{p.accroche}</p>
        <span className="self-start rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-[#0B1B33]">{p.cta}</span>
      </div>
      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[#1765E8]">{p.angle} · {p.format.nom}</p>
      <p className="mt-1 flex-1 whitespace-pre-wrap text-sm text-slate-700">{p.texte}</p>
      <button onClick={() => copier(p)} className="mt-2 self-start text-sm font-semibold text-[#1765E8] underline">{copie === p.id ? "Copié" : "Copier le texte"}</button>
    </li>)}</ul>
    <div className="mt-4 flex flex-wrap gap-3">
      {kit.pubs.length > 3 && <button onClick={() => setTout(!tout)} className="rounded-xl bg-white px-4 py-2 font-semibold text-[#0B1B33] ring-1 ring-slate-300">{tout ? "Voir moins" : `Voir les ${kit.pubs.length} publicités`}</button>}
      <button onClick={telecharger} className="rounded-xl bg-[#0B1B33] px-4 py-2 font-semibold text-white">Télécharger pour Meta (CSV)</button>
      <Link to="/explorer/video" className="rounded-xl bg-white px-4 py-2 font-semibold text-[#0B1B33] ring-1 ring-slate-300">Créer une vidéo</Link>
    </div>
    <p className="mt-3 text-sm text-slate-600">Tu importes le fichier dans le Gestionnaire de publicités de Meta, puis tu y règles ton budget et ton audience : Bingoo! ne diffuse rien à ta place. Les publicités qui marchent chez tes concurrents s'ajouteront au kit quand l'accès à la bibliothèque publicitaire de Meta sera ouvert.</p>
  </div>;
}
