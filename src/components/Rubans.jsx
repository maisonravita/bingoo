// Style « Rubans » (30 nov. 2026) : une boucle de motion design en 2D, sans IA et sans crédit. Le membre choisit ses mots
// (son nom, puis ce qu'il fait) et ses couleurs ; l'aperçu tourne aussitôt, l'export MP4 se fait dans son navigateur.
import { useEffect, useMemo, useRef, useState } from "react";
import { exporterVideo } from "../lib/videoPub";
import { AMBIANCES } from "../lib/musiqueVideo";
import { creerRubans, PALETTES_RUBANS } from "../lib/rubans";

// « Ma couleur » : les bandes et les rubans déclinés depuis la couleur principale du membre
const teinte = (hex, k) => { const n = parseInt(String(hex).slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); };
const maPalette = (c) => ({ fond: "#F3F3F1", encre: teinte(c, -0.65), bandes: [teinte(c, 0.7), teinte(c, -0.65), c, "#F2D22E"], rubans: ["#F2D22E", c, teinte(c, -0.65), teinte(c, 0.45), teinte(c, 0.75)] });

export default function Rubans({ app, ws, fermer }) {
  const s = app?.spec ?? {};
  const depart = [s.nom ?? ws?.name ?? "bingoo", s.site?.metier ?? s.cible_courte ?? "", s.slogan ?? ""].map((x) => String(x).toLowerCase().trim()).filter(Boolean).slice(0, 3);
  const [mots, setMots] = useState(depart.join("\n")), [pal, setPal] = useState("chaleur"), [musique, setMusique] = useState("douce"), [prog, setProg] = useState(null);
  const zone = useRef(null), V = useRef(null);
  const couleur = s.design?.couleurs?.primary ?? "#1765E8";
  const liste = useMemo(() => mots.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 6), [mots]);
  useEffect(() => {
    let vivant = true, raf = 0;
    const palette = pal === "moi" ? maPalette(couleur) : PALETTES_RUBANS[pal];
    const police = `'${s.design?.polices?.titres ?? "Plus Jakarta Sans"}', 'Plus Jakarta Sans', system-ui, sans-serif`;
    V.current = creerRubans({ mots: liste.length ? liste : ["bingoo"], palette, police, largeur: 1920, hauteur: 1080, boucles: Math.max(2, Math.ceil(liste.length / 2)) });
    const cv = V.current.canvas; cv.className = "block h-auto w-full rounded-xl"; zone.current?.replaceChildren(cv);
    const t0 = performance.now();
    const tour = () => { if (!vivant) return; if (!V.current.enExport) V.current.dessinerA(((performance.now() - t0) / 1000) % V.current.duree); raf = requestAnimationFrame(tour); };
    tour();
    return () => { vivant = false; cancelAnimationFrame(raf); };
  }, [liste.join("|"), pal]); // eslint-disable-line react-hooks/exhaustive-deps
  const telecharger = async () => {
    const v = V.current; if (!v) return; v.enExport = true; setProg(0);
    try {
      const { blob, ext } = await exporterVideo(v.canvas, (t) => v.dessinerA(t), setProg, musique === "aucune" ? null : musique, 0, v.duree);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${(liste[0] ?? "video").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")}-rubans.${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (x) { alert(x?.message ?? "Export impossible"); } finally { v.enExport = false; setProg(null); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Rubans" className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" onClick={(e) => { if (e.target === e.currentTarget && prog == null) fermer(); }}>
      <div className="w-full max-w-5xl rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-[12px] font-bold uppercase tracking-wide text-[#1765E8]">Nouveau · Rubans</p><h2 className="text-[20px] font-bold">Tes mots, en rubans de couleur</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-soft">Une arche, un point, des rubans qui jaillissent : une boucle animée pour tes réseaux. Sans crédit.</p></div>
          <button onClick={fermer} disabled={prog != null} className="rounded-lg border border-line px-2.5 py-1.5 text-[13px] font-semibold text-ink-soft hover:text-ink">Fermer</button>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_260px]">
          <div ref={zone} className="overflow-hidden rounded-xl bg-[#F3F3F1]" style={{ aspectRatio: "16/9" }} />
          <div className="space-y-3 text-[13.5px]">
            <label className="block"><span className="font-semibold">Tes mots (un par ligne)</span>
              <textarea value={mots} onChange={(e) => setMots(e.target.value.slice(0, 200))} rows={5} className="mt-1 w-full rounded-lg border border-line p-2 text-[14px]" /></label>
            <div><span className="font-semibold">Couleurs</span>
              <div className="mt-1 flex flex-wrap gap-1.5">{[["chaleur", "Chaleur"], ["bingoo", "Bleu"], ["moi", "Ma couleur"]].map(([k, l]) => <button key={k} type="button" aria-pressed={pal === k} onClick={() => setPal(k)} className={`rounded-full border px-3 py-1.5 font-semibold ${pal === k ? "border-ink bg-ink text-white" : "border-line"}`}>{l}</button>)}</div></div>
            <select value={musique} onChange={(e) => setMusique(e.target.value)} aria-label="Musique" className="w-full rounded-lg border border-line bg-white px-2.5 py-2">
              {Object.entries(AMBIANCES).map(([k, l]) => <option key={k} value={k}>Musique {l.toLowerCase()}</option>)}<option value="aucune">Sans musique</option></select>
            <button onClick={telecharger} disabled={prog != null} className="w-full rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-bold text-white disabled:opacity-60">{prog != null ? `Export… ${Math.round(prog * 100)} %` : "Télécharger (MP4, 1080p)"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
