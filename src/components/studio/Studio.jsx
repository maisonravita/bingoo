// Studio de Bingoo! (10 déc. 2026) : l'environnement de création des sites au moteur central. Barre du haut, rail, panneau
// de navigation (calques, pages, ajout, réglages, historique) avec Mingoo, canevas zoomable, propriétés contextuelles,
// historique en bandeau. Les panneaux se redimensionnent et se replient ; leurs tailles sont gardées sur l'appareil.
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Eye, FileText, History, Layers, Maximize2, Minimize2, Monitor, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Plus, Redo2, Settings2, Smartphone, Sparkles, Tablet, Undo2 } from "lucide-react";
import Canevas from "./Canevas.jsx";

const cx = (...c) => c.filter(Boolean).join(" ");
const CLE = "bingoo-studio-mise-en-page";
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) ?? "{}") ?? {}; } catch { return {}; } };
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// Le contenu repris de l'atelier (conversation, panneaux) passe aux couleurs du studio
export const STYLE_STUDIO = `
.studio{--st-app:#0E0F12;--st-panel:#141518;--st-raise:#1C1D22;--st-hover:#24262C;--st-line:#232529;--st-texte:#EDEEF0;--st-texte2:#A3A6AD;--st-texte3:#6E727B}
.studio .st-clair .bg-white{background:var(--st-raise)!important}
.studio .st-clair .text-ink{color:var(--st-texte)!important}
.studio .st-clair .text-ink-soft{color:var(--st-texte2)!important}
.studio .st-clair .text-ink-faint{color:var(--st-texte3)!important}
.studio .st-clair .border-line{border-color:var(--st-line)!important}
.studio .st-clair [class*="bg-[#F"],.studio .st-clair [class*="bg-[#E"]{background:var(--st-raise)!important}
.studio .st-clair textarea,.studio .st-clair input,.studio .st-clair select{color:var(--st-texte)!important;background-color:transparent}
.studio .st-clair select{background:var(--st-raise)!important}
.studio .st-clair,.studio .st-clair p,.studio .st-clair li{color:#DCDDE1}
.studio .st-clair .bg-ink{background:var(--st-texte)!important;color:#111!important}
.studio .st-clair .bg-ink svg{color:#111}
.studio .st-clair form{border-color:var(--st-line)!important}
.studio .st-clair textarea::placeholder,.studio .st-clair input::placeholder{color:#5C6069!important}
.studio ::-webkit-scrollbar{width:10px;height:10px}.studio ::-webkit-scrollbar-thumb{background:#2A2C32;border-radius:10px;border:3px solid transparent;background-clip:content-box}
.studio ::-webkit-scrollbar-track{background:transparent}
.studio .st-replie .st-fil{display:none!important}
.studio .st-clair .text-\\[\\#9A3412\\]{color:#B9CCF7!important}
.studio .st-clair [class*="bg-[#FFF1EA]"]{background:rgba(23,101,232,.16)!important}
.studio .st-clair [class*="text-[#2F7A4D]"]{color:#7FD3A0!important}
.studio .st-fil{padding:14px 14px!important}
.studio .st-fil button.rounded-full{border-radius:8px!important;text-align:left;font-size:12.5px!important;padding:6px 10px!important;line-height:1.35}
.studio .st-clair textarea{font-size:13.5px!important;line-height:1.5}
.studio .st-clair form{padding:10px!important}
@keyframes studioApparition{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}
.studio .studio-apparition{animation:studioApparition .18s ease-out both}

.studio .st-publier button[aria-expanded]{background:#D9F96B!important;color:#0E0F12!important;height:32px;padding:0 12px!important;border-radius:6px!important;font-size:12.5px!important}
.studio .st-publier button.bg-\\[\\#1765E8\\]{height:32px;padding:0 12px!important;border-radius:6px!important;font-size:12.5px!important}
button[aria-label="Ouvrir l'aide"],button[aria-label="Fermer l'aide"]{display:none!important}`;

function Poignee({ cote, onGlisse }) {
  const [actif, setActif] = useState(false);
  const debut = (e) => {
    e.preventDefault(); setActif(true); const x0 = e.clientX;
    const bouge = (m) => onGlisse(m.clientX - x0, false), fin = (m) => { onGlisse(m.clientX - x0, true); setActif(false); window.removeEventListener("mousemove", bouge); window.removeEventListener("mouseup", fin); document.body.style.cursor = ""; };
    window.addEventListener("mousemove", bouge); window.addEventListener("mouseup", fin); document.body.style.cursor = "col-resize";
  };
  return <div onMouseDown={debut} role="separator" aria-orientation="vertical" className={cx("group absolute top-0 z-20 h-full w-2 cursor-col-resize", cote === "droite" ? "-right-1" : "-left-1")}>
    <div className={cx("mx-auto h-full w-px transition-colors", actif ? "bg-[#1765E8]" : "bg-transparent group-hover:bg-[#1765E8]/70")} />
  </div>;
}

function IconeBouton({ titre, onClick, children, actif, disabled }) {
  return <button type="button" title={titre} aria-label={titre} aria-pressed={actif} onClick={onClick} disabled={disabled}
    className={cx("grid h-8 w-8 place-items-center rounded-md transition-colors disabled:opacity-35", actif ? "bg-[#24262C] text-white" : "text-[#9A9EA7] hover:bg-[#1F2126] hover:text-white")}>{children}</button>;
}

const RAIL = [["calques", Layers, "Calques"], ["nav", FileText, "Pages"], ["elements", Plus, "Ajouter"], ["reglages", Settings2, "Réglages"], ["historique", History, "Historique"]];

export default function Studio(p) {
  const prefs = useRef(lire());
  const [gauche, setGauche] = useState(prefs.current.gauche ?? 300), [droite, setDroite] = useState(prefs.current.droite ?? 300);
  const [gaucheOuvert, setGaucheOuvert] = useState(prefs.current.gaucheOuvert ?? true), [droiteOuvert, setDroiteOuvert] = useState(prefs.current.droiteOuvert ?? true);
  const [mingoo, setMingoo] = useState(prefs.current.mingoo ?? "moyen"); // "replie" | "moyen" | "plein"
  const [hMingoo, setHMingoo] = useState(prefs.current.hMingoo ?? 0.5);
  const colonne = useRef(null), gTemp = useRef(gauche), dTemp = useRef(droite);
  useEffect(() => { try { localStorage.setItem(CLE, JSON.stringify({ gauche, droite, gaucheOuvert, droiteOuvert, mingoo, hMingoo })); } catch { /* stockage indisponible */ } }, [gauche, droite, gaucheOuvert, droiteOuvert, mingoo, hMingoo]);
  // Mingoo grandit vers le haut : glisser la bordure, double-clic pour basculer plein / moyen
  const glisserMingoo = useCallback((e) => {
    e.preventDefault(); const col = colonne.current?.getBoundingClientRect(); if (!col) return;
    const bouge = (m) => { setMingoo("moyen"); setHMingoo(borne((col.bottom - m.clientY) / col.height, 0.22, 0.9)); };
    const fin = () => { window.removeEventListener("mousemove", bouge); window.removeEventListener("mouseup", fin); document.body.style.cursor = ""; };
    window.addEventListener("mousemove", bouge); window.addEventListener("mouseup", fin); document.body.style.cursor = "row-resize";
  }, []);
  useEffect(() => { if (p.focusMingoo && mingoo === "replie") setMingoo("moyen"); }, [p.focusMingoo]); // eslint-disable-line react-hooks/exhaustive-deps
  // ⌘ Z / ⌘ ⇧ Z : annuler, rétablir (hors des champs de saisie)
  useEffect(() => {
    const f = (e) => { if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return; const t = document.activeElement?.tagName ?? ""; if (/^(INPUT|TEXTAREA|SELECT)$/.test(t) || document.activeElement?.isContentEditable) return; e.preventDefault(); (e.shiftKey ? p.retablir : p.annuler)?.(); };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [p.annuler, p.retablir]);

  const navigation = { calques: p.calques, nav: p.pages, elements: p.ajouter, reglages: p.reglages, historique: p.historique }[p.panneau] ?? p.calques;
  const titrePanneau = RAIL.find(([k]) => k === p.panneau)?.[2] ?? "Calques";
  const hauteurMingoo = mingoo === "plein" ? "100%" : mingoo === "replie" ? "auto" : `${Math.round(hMingoo * 100)}%`;

  return (
    <div className="studio flex h-screen flex-col overflow-hidden bg-[#0E0F12] font-sans text-[#EDEEF0] antialiased">
      <style>{STYLE_STUDIO}</style>
      {/* ───── Barre du haut */}
      <header className="relative flex h-12 shrink-0 items-center gap-2 border-b border-[#1F2126] bg-[#0E0F12] px-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#1765E8]"><img src={p.mascotte} alt="Bingoo!" className="h-[18px] w-auto select-none" draggable={false} /></span>
          <span className="h-5 w-px bg-[#232529]" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold text-white" title={p.nom}>{p.nom}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-[#7C808A]"><span className={cx("h-1.5 w-1.5 rounded-full", p.occupe ? "bg-[#1765E8] animate-pulse" : "bg-[#3DD68C]")} />Studio · Site web · {p.occupe ? "Enregistrement…" : "Enregistré"}</p>
          </div>
        </div>
        <div className="ml-3 flex items-center gap-0.5">
          <IconeBouton titre={gaucheOuvert ? "Masquer le panneau de gauche" : "Afficher le panneau de gauche"} onClick={() => setGaucheOuvert((v) => !v)}>{gaucheOuvert ? <PanelLeftClose size={16} strokeWidth={1.8} /> : <PanelLeftOpen size={16} strokeWidth={1.8} />}</IconeBouton>
          <IconeBouton titre="Annuler (⌘ Z)" onClick={p.annuler} disabled={p.occupe}><Undo2 size={16} strokeWidth={1.8} /></IconeBouton>
          <IconeBouton titre="Rétablir (⌘ ⇧ Z)" onClick={p.retablir} disabled={p.occupe}><Redo2 size={16} strokeWidth={1.8} /></IconeBouton>
        </div>
        <div className="absolute left-1/2 flex -translate-x-1/2 items-center rounded-lg border border-[#232529] bg-[#141518] p-0.5" role="group" aria-label="Taille d'écran">
          {[["ordi", Monitor, "Ordinateur"], ["tab", Tablet, "Tablette"], ["tel", Smartphone, "Téléphone"]].map(([k, I, l]) => <button key={k} type="button" onClick={() => p.setVue(k)} title={l} aria-label={l} aria-pressed={p.vue === k}
            className={cx("grid h-7 w-10 place-items-center rounded-md transition-colors", p.vue === k ? "bg-[#24262C] text-white shadow-[0_1px_2px_rgba(0,0,0,.5)]" : "text-[#7C808A] hover:text-white")}><I size={15} strokeWidth={1.8} /></button>)}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" onClick={p.variantes} disabled={p.occupe || !p.fini} title="Explorer 3 directions de design avant de les appliquer" className="flex h-8 items-center gap-1.5 rounded-md border border-[#343741] bg-[#17191E] px-2.5 text-[12.5px] font-medium text-[#DDE4F5] transition hover:border-[#52617E] hover:bg-[#1D2027] disabled:opacity-35"><Sparkles size={14} strokeWidth={1.8} className="text-[#7FA8FF]" />Variantes</button>
          <IconeBouton titre={droiteOuvert ? "Masquer les propriétés" : "Afficher les propriétés"} onClick={() => setDroiteOuvert((v) => !v)}>{droiteOuvert ? <PanelRightClose size={16} strokeWidth={1.8} /> : <PanelRightOpen size={16} strokeWidth={1.8} />}</IconeBouton>
          <a href={p.lienOuvrir} target="_blank" rel="noreferrer" className="flex h-8 items-center gap-1.5 rounded-md border border-[#232529] px-2.5 text-[12.5px] font-medium text-[#D6D8DC] transition-colors hover:border-[#33363D] hover:text-white"><Eye size={14} strokeWidth={1.8} />Aperçu</a>
          <div className="st-publier">{p.partager}</div>
          <button type="button" onClick={p.quitter} className="h-8 rounded-md px-2.5 text-[12.5px] font-medium text-[#9A9EA7] transition-colors hover:bg-[#1F2126] hover:text-white">Quitter</button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ───── Rail */}
        <nav aria-label="Studio" className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-[#1F2126] bg-[#0E0F12] py-2.5">
          {RAIL.map(([k, I, l]) => { const actif = gaucheOuvert && mingoo !== "plein" && p.panneau === k; return (
            <button key={k} type="button" onClick={() => { setGaucheOuvert(true); if (mingoo === "plein") setMingoo("moyen"); p.setPanneau(k); }} title={l} aria-pressed={actif}
              className={cx("group flex w-12 flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-medium transition-colors", actif ? "bg-[#1765E8]/15 text-white" : "text-[#7C808A] hover:bg-[#17181C] hover:text-[#D6D8DC]")}>
              <I size={17} strokeWidth={1.8} className={actif ? "text-[#7FA8FF]" : ""} />{l}</button>); })}
        </nav>

        {/* ───── Navigation + Mingoo */}
        {gaucheOuvert && <aside ref={colonne} className="relative flex min-h-0 shrink-0 flex-col border-r border-[#1F2126] bg-[#141518]" style={{ width: gauche }}>
          {mingoo !== "plein" && <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#1F2126] px-3.5"><p className="text-[12.5px] font-semibold text-white">{titrePanneau}</p></div>
            <div className="st-clair flex min-h-0 flex-1 flex-col">{navigation}</div>
          </div>}
          <section className={cx("st-clair flex min-h-0 flex-col border-t border-[#232529] bg-[#111215] transition-[height] duration-200", mingoo === "replie" && "st-replie", mingoo === "plein" && "flex-1")} style={mingoo === "plein" ? undefined : { height: hauteurMingoo }} aria-label={p.nomMascotte}>
            <div onMouseDown={mingoo === "replie" ? undefined : glisserMingoo} onDoubleClick={() => setMingoo((m) => (m === "plein" ? "moyen" : "plein"))} className={cx("flex h-11 shrink-0 select-none items-center gap-2.5 border-b border-[#1F2126] px-3", mingoo !== "replie" && "cursor-row-resize")}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1765E8]"><img src={p.mascotte} alt="" className="h-[16px] w-auto select-none" draggable={false} /></span>
              <div className="min-w-0 flex-1"><p className="text-[13px] font-semibold text-white">{p.nomMascotte}</p>
                <p className="truncate text-[11px] text-[#7C808A]" title={p.contexte}>{p.contexte}</p></div>
              <IconeBouton titre={mingoo === "plein" ? "Réduire la conversation" : "Agrandir la conversation"} onClick={() => setMingoo((m) => (m === "plein" ? "moyen" : "plein"))}>{mingoo === "plein" ? <Minimize2 size={14} strokeWidth={1.8} /> : <Maximize2 size={14} strokeWidth={1.8} />}</IconeBouton>
              <IconeBouton titre={mingoo === "replie" ? "Déplier la conversation" : "Replier la conversation"} onClick={() => setMingoo((m) => (m === "replie" ? "moyen" : "replie"))}>{mingoo === "replie" ? <ChevronUp size={15} strokeWidth={1.8} /> : <ChevronDown size={15} strokeWidth={1.8} />}</IconeBouton>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">{p.conversation}</div>
          </section>
          <Poignee cote="droite" onGlisse={(dx, fin) => { const v = borne(gTemp.current + dx, 240, 460); setGauche(v); if (fin) gTemp.current = v; }} />
        </aside>}

        {/* ───── Canevas */}
        <main className="flex min-w-0 flex-1 flex-col bg-[#0B0C0F]">
          <Canevas vue={p.vue} iframe={p.iframe} calques={p.calquesCanevas} actif={p.fini} chargement={p.occupe} />
          <div className="st-clair flex h-12 shrink-0 items-center border-t border-[#1F2126] bg-[#0E0F12] px-3">{p.bandeau}</div>
        </main>

        {/* ───── Propriétés */}
        {droiteOuvert && <aside aria-label="Propriétés" className="relative flex min-h-0 shrink-0 flex-col border-l border-[#1F2126] bg-[#141518]" style={{ width: droite }}>
          <Poignee cote="gauche" onGlisse={(dx, fin) => { const v = borne(dTemp.current - dx, 270, 440); setDroite(v); if (fin) dTemp.current = v; }} />
          {p.inspecteur}
        </aside>}
      </div>
    </div>
  );
}
