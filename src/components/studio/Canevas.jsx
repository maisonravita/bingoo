// Studio : le canevas. Le site est rendu à la vraie largeur de l'écran choisi (1440, 834 ou 390 px), puis mis à l'échelle
// pour tenir dans la zone : zoom (Ctrl/⌘ + molette, + et −, raccourcis ⌘0 et ⌘1), déplacement (outil Main ou barre
// d'espace), ajustement à l'écran. Les calques posés sur le site (sélection, mini-barre) suivent l'échelle.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Hand, Maximize, Minus, MousePointer2, Plus } from "lucide-react";

export const LARGEURS = { ordi: 1440, tab: 834, tel: 390 };
const MARGE = 40, ZMIN = 0.1, ZMAX = 2;
const cx = (...c) => c.filter(Boolean).join(" ");

export default function Canevas({ vue, iframe, calques, actif, chargement }) {
  const zone = useRef(null);
  const [taille, setTaille] = useState({ w: 1000, h: 700 });
  const [zoom, setZoom] = useState(null); // null = ajusté à l'écran
  const [decal, setDecal] = useState({ x: 0, y: 0 });
  const [main, setMain] = useState(false), [espace, setEspace] = useState(false), glisse = useRef(null);
  const W = LARGEURS[vue] ?? 1440;
  const ajuste = Math.max(ZMIN, Math.min(1, (taille.w - MARGE * 2) / W));
  const z = zoom ?? ajuste;
  const H = Math.max(320, (taille.h - MARGE * 2) / z);

  useLayoutEffect(() => {
    const el = zone.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setTaille({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // Changer d'écran : on revient à l'ajustement, centré
  useEffect(() => { setZoom(null); setDecal({ x: 0, y: 0 }); }, [vue]);

  const zoomer = useCallback((f) => setZoom((v) => Math.max(ZMIN, Math.min(ZMAX, Math.round((v ?? ajuste) * f * 100) / 100))), [ajuste]);
  const ajuster = useCallback(() => { setZoom(null); setDecal({ x: 0, y: 0 }); }, []);
  const cent = useCallback(() => setZoom(1), []);

  // Zoom et raccourcis envoyés par le site (la molette et le clavier y arrivent quand la souris est dessus)
  useEffect(() => {
    const ecoute = (e) => {
      const d = e.data ?? {};
      if (d.type === "bingoo-atelier-zoom" && Number.isFinite(d.delta)) zoomer(d.delta > 0 ? 1 / 1.1 : 1.1);
      if (d.type === "bingoo-atelier-touche") { if (d.touche === "=" || d.touche === "+") zoomer(1.2); if (d.touche === "-") zoomer(1 / 1.2); if (d.touche === "0") cent(); if (d.touche === "1") ajuster(); }
    };
    window.addEventListener("message", ecoute); return () => window.removeEventListener("message", ecoute);
  }, [zoomer, cent, ajuster]);
  useEffect(() => {
    const bas = (e) => {
      const champ = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "") || document.activeElement?.isContentEditable;
      if (e.code === "Space" && !champ) { if (e.type === "keydown") { e.preventDefault(); setEspace(true); } else setEspace(false); return; }
      if (e.type !== "keydown" || !(e.metaKey || e.ctrlKey) || champ) return;
      if (e.key === "=" || e.key === "+") { e.preventDefault(); zoomer(1.2); } else if (e.key === "-") { e.preventDefault(); zoomer(1 / 1.2); } else if (e.key === "0") { e.preventDefault(); cent(); } else if (e.key === "1") { e.preventDefault(); ajuster(); }
    };
    window.addEventListener("keydown", bas); window.addEventListener("keyup", bas);
    return () => { window.removeEventListener("keydown", bas); window.removeEventListener("keyup", bas); };
  }, [zoomer, cent, ajuster]);
  const roue = (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomer(e.deltaY > 0 ? 1 / 1.1 : 1.1); } else if (zoom !== null) setDecal((d) => ({ x: d.x - e.deltaX, y: d.y - e.deltaY })); };
  useEffect(() => { const el = zone.current; if (!el) return; const f = (e) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }; el.addEventListener("wheel", f, { passive: false }); return () => el.removeEventListener("wheel", f); }, []);

  // Le site garde sa mini-barre et son étiquette à taille lisible, quel que soit le zoom
  useEffect(() => { const f = zone.current?.querySelector("iframe"); try { f?.contentWindow?.postMessage({ type: "bingoo-atelier-echelle", z }, "*"); } catch { /* aperçu pas prêt */ } }, [z, iframe]);
  useEffect(() => { const ecoute = (e) => { if (e.data?.type === "bingoo-atelier-pret") { const f = zone.current?.querySelector("iframe"); try { f?.contentWindow?.postMessage({ type: "bingoo-atelier-echelle", z }, "*"); } catch { /* rien */ } } }; window.addEventListener("message", ecoute); return () => window.removeEventListener("message", ecoute); }, [z]);
  const deplace = main || espace;
  const largeurVue = W * z, hauteurVue = H * z;
  const x0 = (taille.w - largeurVue) / 2 + decal.x, y0 = Math.max(MARGE / 2, (taille.h - hauteurVue) / 2) + decal.y;
  const telephone = vue === "tel";
  return (
    <div ref={zone} onWheel={roue} className="relative min-h-0 flex-1 overflow-hidden" style={{ background: "radial-gradient(circle, #1B1D22 1px, transparent 1.2px) 0 0/22px 22px, #0B0C0F" }}>
      <div className={cx("absolute origin-top-left", !glisse.current && "transition-[transform,width,height] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]")}
        style={{ left: 0, top: 0, width: W, height: H, transform: `translate(${x0}px, ${y0}px) scale(${z})` }}>
        <div className={cx("relative h-full w-full overflow-hidden bg-white", telephone ? "rounded-[36px] ring-[10px] ring-[#1A1B20]" : "rounded-[10px]", "shadow-[0_0_0_1px_rgba(255,255,255,.06),0_40px_120px_-30px_rgba(0,0,0,.9)]")}>
          {iframe}
        </div>
        {/* Nom de l'écran au-dessus du cadre, comme les plans d'un outil de design */}
        <p className="pointer-events-none absolute -top-7 left-0 origin-bottom-left whitespace-nowrap text-[12px] font-medium text-[#6E727B]" style={{ transform: `scale(${1 / z})` }}>{vue === "tel" ? "Téléphone" : vue === "tab" ? "Tablette" : "Ordinateur"} · {W} px</p>
      </div>
      {/* Les calques de l'atelier (barres, messages) restent à taille réelle, au-dessus du cadre */}
      <div className="pointer-events-none absolute inset-0 [&>*]:pointer-events-auto" style={{ left: Math.max(8, x0), top: Math.max(8, y0), width: Math.min(largeurVue, taille.w - 16), height: Math.min(hauteurVue, taille.h - 16) }}>{calques}</div>
      {deplace && <div className={cx("absolute inset-0 z-30", glisse.current ? "cursor-grabbing" : "cursor-grab")}
        onMouseDown={(e) => { glisse.current = { x: e.clientX, y: e.clientY, d: decal }; if (zoom === null) setZoom(ajuste); }}
        onMouseMove={(e) => { const g = glisse.current; if (g) setDecal({ x: g.d.x + e.clientX - g.x, y: g.d.y + e.clientY - g.y }); }}
        onMouseUp={() => { glisse.current = null; }} onMouseLeave={() => { glisse.current = null; }} />}
      {chargement && <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden bg-transparent"><div className="h-full w-1/3 animate-[barre_1.2s_ease-in-out_infinite] bg-[#1765E8]" /></div>}
      {/* Outils du canevas : sélection, main, zoom */}
      <div className="absolute bottom-3 right-3 z-30 flex items-center gap-0.5 rounded-[10px] border border-[#26282E] bg-[#15161A]/95 p-1 shadow-[0_8px_30px_rgba(0,0,0,.45)] backdrop-blur">
        <button type="button" onClick={() => setMain(false)} title="Sélectionner (V)" aria-label="Outil sélection" aria-pressed={!main} className={cx("grid h-7 w-7 place-items-center rounded-md transition", !main ? "bg-[#1765E8] text-white" : "text-[#A3A6AD] hover:bg-[#24262C] hover:text-white")}><MousePointer2 size={15} strokeWidth={1.8} /></button>
        <button type="button" onClick={() => setMain((m) => !m)} title="Déplacer le canevas (barre d'espace)" aria-label="Outil main" aria-pressed={main} className={cx("grid h-7 w-7 place-items-center rounded-md transition", main ? "bg-[#1765E8] text-white" : "text-[#A3A6AD] hover:bg-[#24262C] hover:text-white")}><Hand size={15} strokeWidth={1.8} /></button>
        <span className="mx-1 h-4 w-px bg-[#26282E]" />
        <button type="button" onClick={() => zoomer(1 / 1.2)} title="Dézoomer (⌘ −)" aria-label="Dézoomer" className="grid h-7 w-7 place-items-center rounded-md text-[#A3A6AD] transition hover:bg-[#24262C] hover:text-white"><Minus size={15} strokeWidth={1.8} /></button>
        <button type="button" onClick={cent} title="Taille réelle (⌘ 0)" className="h-7 min-w-[48px] rounded-md px-1.5 text-[12px] font-medium tabular-nums text-[#EDEEF0] transition hover:bg-[#24262C]">{Math.round(z * 100)} %</button>
        <button type="button" onClick={() => zoomer(1.2)} title="Zoomer (⌘ +)" aria-label="Zoomer" className="grid h-7 w-7 place-items-center rounded-md text-[#A3A6AD] transition hover:bg-[#24262C] hover:text-white"><Plus size={15} strokeWidth={1.8} /></button>
        <button type="button" onClick={ajuster} title="Ajuster à l'écran (⌘ 1)" aria-label="Ajuster à l'écran" className={cx("grid h-7 w-7 place-items-center rounded-md transition", zoom === null ? "text-[#1765E8]" : "text-[#A3A6AD] hover:bg-[#24262C] hover:text-white")}><Maximize size={14} strokeWidth={1.8} /></button>
      </div>
      {!actif && <div className="absolute inset-0 grid place-items-center"><div className="h-6 w-6 animate-spin rounded-full border-2 border-[#26282E] border-t-[#1765E8]" /></div>}
    </div>
  );
}
