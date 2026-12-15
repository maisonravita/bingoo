// Le chantier en direct (2 déc. 2026, idée de Jean) : pendant la construction, une équipe d'agents travaille sur l'aperçu.
// Les curseurs nommés réagissent aux vraies étapes : une section ou un écran qui arrive, la phase de test. Le reste de
// l'essaim donne le rythme. Rien ne bloque la page en dessous (pointer-events: none).
import { useEffect, useRef, useState } from "react";

const NOMMES = [
  { nom: "Designer", c: "#7C5CFF" }, { nom: "Rédactrice", c: "#FF6B2C" }, { nom: "Photographe", c: "#12B886" },
  { nom: "Intégrateur", c: "#1765E8" }, { nom: "Testeuse", c: "#E64980" }, { nom: "SEO", c: "#F59F00" },
];
const ESSAIM = ["#7C5CFF", "#FF6B2C", "#12B886", "#1765E8", "#E64980", "#F59F00", "#15AABF", "#94D82D"];
const N_ESSAIM = 14;
const hasard = (a, b) => a + Math.random() * (b - a);

function Curseur({ x, y, c, nom, duree, clic }) {
  return (
    <div className="absolute left-0 top-0" style={{ transform: `translate(${x}%, ${y}%)`, width: "100%", height: "100%", transition: `transform ${duree}s cubic-bezier(.45,.05,.25,1)` }}>
      <div className="absolute left-0 top-0">
        <svg width={nom ? 18 : 13} height={nom ? 18 : 13} viewBox="0 0 24 24" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.25))" }}><path d="M3 2l18 8.5-7.6 2.1L10 21z" fill={c} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
        {nom && <span className="absolute left-4 top-4 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow" style={{ background: c }}>{nom}</span>}
        {clic && <span key={clic} className="absolute -left-2 -top-2 h-5 w-5 rounded-full" style={{ border: `2px solid ${c}`, animation: "cvClic .6s ease-out forwards" }} />}
      </div>
    </div>
  );
}

/** fait : nombre d'étapes faites ; total : nombre d'étapes ; quoi : "site" | "saas" ; neuf : titre de ce qui vient d'arriver ;
 *  test : phase de test ; zone : partie de l'aperçu où se trouve le travail ("haut" | "bas") */
export default function ChantierVivant({ fait = 0, total = 0, quoi = "site", neuf = null, test = false, zone = "bas", essaim = true }) {
  const reduit = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cible = (focus) => {
    const [y0, y1] = focus ? (zone === "haut" ? [15, 45] : [50, 82]) : [8, 88];
    return { x: hasard(6, 90), y: hasard(y0, y1) };
  };
  const [pts, setPts] = useState(() => [...NOMMES, ...Array.from({ length: N_ESSAIM }, (_, i) => ({ c: ESSAIM[i % ESSAIM.length] }))].map((a) => ({ ...a, ...cible(false), duree: 1.6, clic: 0 })));
  const [bulle, setBulle] = useState(null);
  const focus = useRef(0);
  // Une vraie étape arrive : l'essaim converge vers la zone de travail, la personne concernée le dit
  useEffect(() => {
    if (!neuf) return;
    focus.current = Date.now() + 3500;
    const qui = test ? "Testeuse" : quoi === "saas" ? "Intégrateur" : /photo|galerie|image/i.test(neuf) ? "Photographe" : "Rédactrice";
    setBulle({ t: test ? `${qui} vérifie « ${neuf} »` : quoi === "saas" ? `${qui} a monté l'écran « ${neuf} »` : qui === "Photographe" ? `${qui} a posé les photos de « ${neuf} »` : `${qui} a écrit « ${neuf} »`, c: NOMMES.find((a) => a.nom === qui)?.c ?? "#1765E8", k: Date.now() });
    const t = setTimeout(() => setBulle(null), 3200);
    return () => clearTimeout(t);
  }, [neuf]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (reduit) return;
    const id = setInterval(() => {
      const f = Date.now() < focus.current;
      setPts((l) => l.map((a, i) => (Math.random() < (a.nom ? 0.45 : 0.6)
        ? { ...a, ...cible(f || (a.nom && Math.random() < 0.3)), duree: hasard(0.9, 2.2), clic: (test || f) && Math.random() < 0.35 ? Date.now() + i : a.clic }
        : a)));
    }, 900);
    return () => clearInterval(id);
  }, [reduit, test, zone]); // eslint-disable-line react-hooks/exhaustive-deps
  const agents = NOMMES.length + N_ESSAIM;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
      <style>{"@keyframes cvClic{from{transform:scale(.3);opacity:1}to{transform:scale(2.2);opacity:0}}@keyframes cvBulle{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}"}</style>
      {essaim && !reduit && pts.map((a, i) => <Curseur key={i} {...a} />)}
      {bulle && <div key={bulle.k} className="absolute right-4 top-4 max-w-[70%] rounded-xl bg-white/95 px-3 py-2 text-[12.5px] font-semibold text-ink shadow-xl ring-1 ring-black/5" style={{ animation: "cvBulle .3s ease-out" }}><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: bulle.c }} />{bulle.t}</div>}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full bg-ink/90 px-4 py-2 text-[12.5px] font-semibold text-white shadow-xl">
        <span className="flex -space-x-1">{NOMMES.slice(0, 4).map((a) => <span key={a.nom} className="h-3 w-3 rounded-full ring-2 ring-ink" style={{ background: a.c }} />)}</span>
        <span>{essaim ? `${agents} agents au travail` : "L'équipe construit"}</span>
        <span className="text-white/45">·</span>
        <span className="tabular-nums">{test ? "tests en cours" : total ? `${fait}/${total} ${quoi === "saas" ? "écrans" : "sections"}` : "plan en cours"}</span>
        {total > 0 && !test && <span className="h-1 w-16 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-[#D9F96B] transition-all duration-700" style={{ width: `${Math.round((100 * fait) / total)}%` }} /></span>}
      </div>
    </div>
  );
}
