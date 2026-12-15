// Studio : l'arborescence des calques de la page affichée (sections, puis chaque élément identifié du site), comme dans
// Figma ou Webflow. Survol = l'élément s'éclaire dans le canevas ; clic = sélection ; la sélection faite dans le canevas
// déplie et met en évidence son calque.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Eye, EyeOff, Heading1, Image as Img, List, MousePointerClick, PanelBottom, PanelTop, RectangleHorizontal, Square, TextCursorInput, Type, LayoutPanelTop, FileText } from "lucide-react";

const cx = (...c) => c.filter(Boolean).join(" ");
const ICONES = { titre: Heading1, texte: Type, bouton: MousePointerClick, image: Img, liste: List, champ: TextCursorInput, formulaire: RectangleHorizontal, menu: PanelTop, section: LayoutPanelTop, bloc: Square };
const NATURES = { titre: "Titre", texte: "Texte", bouton: "Bouton", image: "Image", liste: "Liste", champ: "Champ", formulaire: "Formulaire", menu: "Menu", section: "Section", bloc: "Bloc" };

function chemin(noeuds, bx, acc = []) {
  for (const n of noeuds ?? []) { if (n.bx === bx) return [...acc, n.bx]; const r = chemin(n.enfants, bx, [...acc, n.bx]); if (r) return r; }
  return null;
}

export default function Calques({ arbre, selection, choisir, survoler, masquerSection, cachees = [], pages, pageActive, allerPage, occupe }) {
  const [ouverts, setOuverts] = useState(() => new Set());
  const lignes = useRef(new Map());
  // La sélection faite dans le canevas déplie son chemin dans l'arbre et devient visible
  useEffect(() => {
    if (!selection || !arbre) return;
    for (const s of arbre) { const c = chemin(s.enfants, selection); if (c) { setOuverts((o) => new Set([...o, `s:${s.id}`, ...c.slice(0, -1)])); break; } }
    const t = setTimeout(() => lignes.current.get(selection)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60); return () => clearTimeout(t);
  }, [selection, arbre]);
  const basculer = (k) => setOuverts((o) => { const n = new Set(o); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const page = useMemo(() => [{ slug: "accueil", titre: "Accueil" }, ...(pages ?? [])], [pages]);

  const Ligne = ({ n, prof }) => {
    const I = ICONES[n.nature] ?? Square, ouvert = ouverts.has(n.bx), enfants = n.enfants?.length > 0, choisi = selection === n.bx;
    const nom = n.nom || NATURES[n.nature] || n.tag;
    return (
      <>
        <div ref={(el) => el && lignes.current.set(n.bx, el)} role="treeitem" aria-selected={choisi} aria-expanded={enfants ? ouvert : undefined}
          onMouseEnter={() => survoler(n.bx)} onMouseLeave={() => survoler(null)} onClick={() => choisir(n.bx)}
          className={cx("group flex h-7 cursor-default select-none items-center gap-1.5 rounded-md pr-2 text-[12.5px] transition-colors", choisi ? "bg-[#1765E8]/20 text-white" : "text-[#C9CBD0] hover:bg-[#1F2126]", n.cache && "opacity-45")}
          style={{ paddingLeft: 6 + prof * 14 }}>
          <button type="button" tabIndex={-1} onClick={(e) => { e.stopPropagation(); if (enfants) basculer(n.bx); }} className={cx("grid h-4 w-4 shrink-0 place-items-center rounded text-[#6E727B]", !enfants && "invisible")} aria-label={ouvert ? "Replier" : "Déplier"}>
            <ChevronRight size={12} strokeWidth={2} className={cx("transition-transform duration-150", ouvert && "rotate-90")} />
          </button>
          <I size={13} strokeWidth={1.8} className={cx("shrink-0", choisi ? "text-[#7FA8FF]" : "text-[#7C808A]")} />
          <span className="min-w-0 flex-1 truncate" title={nom}>{nom}</span>
          <span className={cx("shrink-0 text-[10.5px] text-[#5C6069]", !choisi && "opacity-0 group-hover:opacity-100")}>{NATURES[n.nature]}</span>
        </div>
        {enfants && ouvert && n.enfants.map((c) => <Ligne key={c.bx} n={c} prof={prof + 1} />)}
      </>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 px-3 pb-2 pt-3">
        <FileText size={14} strokeWidth={1.8} className="shrink-0 text-[#7C808A]" />
        <select value={pageActive} onChange={(e) => allerPage(e.target.value)} aria-label="Page affichée"
          className="h-7 min-w-0 flex-1 cursor-pointer rounded-md border border-[#26282E] bg-[#1C1D22] px-2 text-[12.5px] font-medium text-[#EDEEF0] outline-none transition hover:border-[#33363D] focus:border-[#1765E8]">
          {page.map((p) => <option key={p.slug} value={p.slug}>{p.titre || p.slug}</option>)}
        </select>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3" role="tree" aria-label="Calques">
        {!arbre && <div className="space-y-1.5 px-2 pt-1">{[70, 55, 82, 48, 66].map((w, i) => <div key={i} className="h-5 animate-pulse rounded bg-[#1C1D22]" style={{ width: `${w}%` }} />)}</div>}
        {arbre?.map((s) => {
          const k = `s:${s.id}`, ouvert = ouverts.has(k), I = s.tete ? PanelTop : s.pied ? PanelBottom : LayoutPanelTop, cache = false;
          return (
            <div key={s.id} className="mb-0.5">
              <div onClick={() => basculer(k)} onMouseEnter={() => survoler(s.enfants?.[0]?.bx ?? null)} onMouseLeave={() => survoler(null)}
                className="group flex h-7 cursor-default select-none items-center gap-1.5 rounded-md pl-1.5 pr-1 text-[12.5px] font-medium text-[#EDEEF0] transition-colors hover:bg-[#1F2126]">
                <ChevronRight size={12} strokeWidth={2} className={cx("shrink-0 text-[#6E727B] transition-transform duration-150", ouvert && "rotate-90")} />
                <I size={13} strokeWidth={1.8} className="shrink-0 text-[#9A9EA7]" />
                <span className="min-w-0 flex-1 truncate" title={s.nom}>{s.nom}</span>
                {!s.tete && !s.pied && masquerSection && <button type="button" disabled={occupe} onClick={(e) => { e.stopPropagation(); masquerSection(s.id, !cache); }} title={cache ? "Afficher la section" : "Masquer la section"} aria-label={cache ? `Afficher ${s.nom}` : `Masquer ${s.nom}`}
                  className="grid h-6 w-6 shrink-0 place-items-center rounded text-[#6E727B] opacity-0 transition hover:bg-[#2A2C32] hover:text-white group-hover:opacity-100 disabled:opacity-30">{cache ? <EyeOff size={13} strokeWidth={1.8} /> : <Eye size={13} strokeWidth={1.8} />}</button>}
              </div>
              {ouvert && s.enfants?.map((n) => <Ligne key={n.bx} n={n} prof={1} />)}
            </div>
          );
        })}
        {arbre && cachees.filter((c) => !arbre.some((s) => s.id === c.id)).map((c) => (
          <div key={c.id} className="group flex h-7 items-center gap-1.5 rounded-md pl-1.5 pr-1 text-[12.5px] text-[#6E727B] hover:bg-[#1F2126]">
            <span className="w-3" /><LayoutPanelTop size={13} strokeWidth={1.8} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate italic" title={`${c.nom} (masquée)`}>{c.nom}</span><span className="text-[10.5px]">masquée</span>
            <button type="button" disabled={occupe} onClick={() => masquerSection(c.id, false)} title="Afficher la section" aria-label={`Afficher ${c.nom}`} className="grid h-6 w-6 shrink-0 place-items-center rounded hover:bg-[#2A2C32] hover:text-white disabled:opacity-30"><EyeOff size={13} strokeWidth={1.8} /></button>
          </div>))}
      </div>
    </div>
  );
}
