// Studio (10 déc. 2026) : le panneau Propriétés. Chaque réglage envoie la même opération du moteur central que le geste ou
// la phrase équivalente. En vue téléphone, un réglage ne vaut que pour le téléphone (règle « mobile ») ; sinon il vaut pour
// toutes les tailles d'écran.
import { useEffect, useRef, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, CaseUpper, Check, ChevronDown, Copy, Italic, Link2, Monitor, PenLine, Smartphone, Sparkles, Trash2 } from "lucide-react";

const cx = (...c) => c.filter(Boolean).join(" ");
const POIDS = [[400, "Normal"], [500, "Moyen"], [600, "Demi-gras"], [700, "Gras"], [800, "Très gras"]];
const hex = (v) => (/^#[0-9a-f]{6}$/i.test(String(v ?? "")) ? String(v).toUpperCase() : null);
const num = (v) => { const n = parseFloat(String(v ?? "")); return Number.isFinite(n) ? n : null; };

// ───── Contrôles : hauteur 28 px, coins 6 px, mêmes couleurs partout
const CHAMP = "h-7 rounded-md border border-[#26282E] bg-[#1C1D22] text-[12px] text-[#EDEEF0] outline-none transition-colors hover:border-[#33363D] focus-within:border-[#1765E8]";

function Nombre({ valeur, changer, min = 0, max = 400, unite = "px", libelle, vide = "–" }) {
  const [v, setV] = useState(valeur ?? "");
  useEffect(() => { setV(valeur ?? ""); }, [valeur]);
  const valider = () => { const n = num(v); if (n === null) { if (String(v).trim() === "" && valeur != null) changer(null); return; } const c = Math.max(min, Math.min(max, n)); if (c !== valeur) changer(c); };
  const pas = (d) => { const c = Math.max(min, Math.min(max, (num(v) ?? 0) + d)); setV(c); changer(c); };
  return (
    <label className={cx(CHAMP, "flex min-w-0 items-center gap-1 px-2")}>
      <input inputMode="decimal" value={v} placeholder={vide} onChange={(e) => setV(e.target.value)} onBlur={valider}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); pas((e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1)); } }}
        aria-label={libelle} className="min-w-0 flex-1 bg-transparent tabular-nums text-[#EDEEF0] outline-none placeholder:text-[#5C6069]" />
      {unite && <span className="shrink-0 text-[11px] text-[#6E727B]">{unite}</span>}
    </label>
  );
}

// Couleur : enregistrée quand on lâche le sélecteur ; sans réglage propre, la couleur réelle (du thème) est montrée
function Couleur({ valeur, changer, libelle, retirer, actuel }) {
  const base = hex(valeur) ?? hex(actuel) ?? "#111111";
  const [v, setV] = useState(base), minuterie = useRef(null);
  useEffect(() => { setV(base); }, [base]);
  const envoyer = (c) => { clearTimeout(minuterie.current); minuterie.current = setTimeout(() => { if (c.toUpperCase() !== hex(valeur)) changer(c); }, 450); };
  const propre = !!hex(valeur);
  return (
    <div className={cx(CHAMP, "flex min-w-0 items-center gap-2 pl-1 pr-1.5")}>
      <label className="relative h-5 w-5 shrink-0 cursor-pointer overflow-hidden rounded-[5px] shadow-[inset_0_0_0_1px_rgba(255,255,255,.14)]" style={{ background: propre || hex(actuel) ? v : "repeating-conic-gradient(#3A3D44 0 25%,#24262C 0 50%) 0/8px 8px" }}>
        <input type="color" value={v.toLowerCase()} onChange={(e) => { setV(e.target.value.toUpperCase()); envoyer(e.target.value); }} aria-label={libelle} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <span className={cx("min-w-0 flex-1 truncate tabular-nums", !propre && !hex(actuel) && "text-[#6E727B]")}>{propre || hex(actuel) ? v : "Aucun"}</span>
      {!propre && hex(actuel) && <span className="shrink-0 text-[10.5px] text-[#6E727B]">thème</span>}
      {propre && retirer && <button type="button" onClick={() => changer(null)} title="Revenir à la couleur du thème" aria-label="Revenir à la couleur du thème" className="shrink-0 rounded px-1 text-[13px] leading-none text-[#6E727B] hover:text-white">×</button>}
    </div>
  );
}

function Groupe({ titre, children, ouvertParDefaut = true }) {
  const [ouvert, setOuvert] = useState(ouvertParDefaut);
  return (
    <section className="border-b border-[#1F2126]">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} className="flex h-10 w-full items-center justify-between px-4 text-left text-[12.5px] font-semibold text-[#EDEEF0]">
        {titre}<ChevronDown size={14} strokeWidth={2} className={cx("text-[#6E727B] transition-transform duration-150", !ouvert && "-rotate-90")} />
      </button>
      <div className={cx("grid transition-[grid-template-rows] duration-200 ease-out", ouvert ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden"><div className="space-y-2 px-4 pb-4">{children}</div></div>
      </div>
    </section>
  );
}
const Ligne = ({ libelle, children }) => (
  <div className="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-2">
    <span className="truncate text-[12px] text-[#A3A6AD]" title={libelle}>{libelle}</span>
    <div className="min-w-0">{children}</div>
  </div>
);
function Segments({ options, valeur, changer }) {
  return (
    <div className="flex h-7 min-w-0 rounded-md border border-[#26282E] bg-[#16171B] p-0.5">
      {options.map(([v, l, t]) => <button key={String(v)} type="button" title={t ?? (typeof l === "string" ? l : undefined)} aria-label={t} aria-pressed={valeur === v} onClick={() => changer(v)}
        className={cx("grid min-w-0 flex-1 place-items-center whitespace-nowrap rounded-[5px] px-1.5 text-[11.5px] font-medium transition-colors", valeur === v ? "bg-[#2C2F37] text-white shadow-[0_1px_2px_rgba(0,0,0,.45)]" : "text-[#8B8F98] hover:text-[#EDEEF0]")}>{l}</button>)}
    </div>
  );
}
const Bascule = ({ actif, onClick, titre, children }) => (
  <button type="button" title={titre} aria-label={titre} aria-pressed={!!actif} onClick={onClick}
    className={cx("grid h-7 flex-1 place-items-center rounded-md border transition-colors", actif ? "border-[#1765E8] bg-[#1765E8]/20 text-white" : "border-[#26282E] bg-[#1C1D22] text-[#A3A6AD] hover:text-white")}>{children}</button>
);
const Action = ({ icone: I, children, onClick, danger, titre }) => (
  <button type="button" onClick={onClick} title={titre} className={cx("flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#26282E] bg-[#1C1D22] px-2 text-[12px] font-medium transition-colors", danger ? "text-[#F0A3A3] hover:border-[#5A2A2A] hover:bg-[#2A1A1C]" : "text-[#D6D8DC] hover:border-[#33363D] hover:bg-[#24262C] hover:text-white")}>
    {I && <I size={13} strokeWidth={1.9} />}{children}
  </button>
);

// Boîte d'espacement : marge autour, padding dedans, un champ par côté
function Case({ valeur, changer, min, libelle }) {
  const [v, setV] = useState(valeur ?? "");
  useEffect(() => { setV(valeur ?? ""); }, [valeur]);
  const valider = () => { const n = num(v); if (n === null) { if (String(v).trim() === "" && valeur != null) changer(null); return; } const c = Math.max(min, Math.min(400, n)); if (c !== valeur) changer(c); };
  return <input inputMode="decimal" value={v} placeholder="–" aria-label={libelle} onChange={(e) => setV(e.target.value)} onBlur={valider} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
    className="h-6 w-11 rounded-[5px] border border-transparent bg-transparent text-center text-[11.5px] tabular-nums text-[#EDEEF0] outline-none transition-colors placeholder:text-[#5C6069] hover:border-[#33363D] focus:border-[#1765E8] focus:bg-[#1C1D22]" />;
}
function Boite({ marges, padding, changerMarge, changerPadding }) {
  const C = (v, f, l, min = 0) => <Case valeur={v} min={min} libelle={l} changer={f} />;
  return (
    <div className="relative rounded-lg border border-dashed border-[#33363D] bg-[#16171B] px-1 pb-1 pt-1">
      <span className="absolute left-2 top-1.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#5C6069]">Marge</span>
      <div className="flex justify-center">{C(marges[0], (n) => changerMarge(0, n), "Marge en haut", -20)}</div>
      <div className="flex items-center gap-0.5">
        {C(marges[3], (n) => changerMarge(3, n), "Marge à gauche", -20)}
        <div className="relative my-0.5 min-w-0 flex-1 rounded-md border border-[#2E3138] bg-[#1C1D22] px-1 pb-0.5 pt-0.5">
          <span className="absolute left-1.5 top-1 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#5C6069]">Padding</span>
          <div className="flex justify-center">{C(padding[0], (n) => changerPadding(0, n), "Padding en haut")}</div>
          <div className="flex items-center gap-0.5">
            {C(padding[3], (n) => changerPadding(3, n), "Padding à gauche")}
            <div className="h-5 min-w-0 flex-1 rounded-[4px] bg-[#2A2D34]" />
            {C(padding[1], (n) => changerPadding(1, n), "Padding à droite")}
          </div>
          <div className="flex justify-center">{C(padding[2], (n) => changerPadding(2, n), "Padding en bas")}</div>
        </div>
        {C(marges[1], (n) => changerMarge(1, n), "Marge à droite", -20)}
      </div>
      <div className="flex justify-center">{C(marges[2], (n) => changerMarge(2, n), "Marge en bas", -20)}</div>
    </div>
  );
}

const ONGLETS = [["design", "Design"], ["contenu", "Contenu"], ["avance", "Avancé"]];
const TAILLES_BOUTON = { S: { taille: 14, padding: "8px 14px" }, M: { taille: 16, padding: "12px 22px" }, L: { taille: 18, padding: "16px 30px" } };
const NATURE = (el) => (/^(a|button)$/i.test(el.tag ?? "") ? "Bouton" : /^h[1-6]$/i.test(el.tag ?? "") ? "Titre" : el.image ? "Image" : /^section$/i.test(el.tag ?? "") ? "Section" : el.texte ? "Texte" : "Bloc");

export default function Inspecteur({ element, regle, regleMobile, regleOrdi, mobile, appliquer, actions, occupe, mascotte }) {
  const [lien, setLien] = useState(""), [onglet, setOnglet] = useState("design"), [copie, setCopie] = useState(false), champLien = useRef(null);
  useEffect(() => { setLien(""); }, [element?.bx]);
  useEffect(() => { const f = () => { setOnglet("contenu"); setTimeout(() => champLien.current?.focus(), 60); }; window.addEventListener("bingoo-studio-lien", f); return () => window.removeEventListener("bingoo-studio-lien", f); }, []);
  if (!element) return null;
  const r = mobile ? { ...regle, ...regleMobile } : regle ?? {};
  const set = (css) => appliquer(css, mobile ? "mobile" : "tout");
  const pad = String(r.padding ?? "").match(/\d+(\.\d)?/g)?.map(Number) ?? [];
  const padding4 = [pad[0], pad[1] ?? pad[0], pad[2] ?? pad[0], pad[3] ?? pad[1] ?? pad[0]];
  const bordure = String(r.bordure ?? ""), bordOn = !!bordure && bordure !== "aucune", [bordEp, bordCol] = bordOn ? [num(bordure), bordure.split(" ")[1]] : [2, element.couleur];
  const tailleBase = num(r.taille) ?? Math.round(element.taille || 16);
  const nature = NATURE(element), bouton = nature === "Bouton";
  const tailleBouton = Object.entries(TAILLES_BOUTON).find(([, v]) => v.padding === r.padding && Number(r.taille) === v.taille)?.[0] ?? null;
  return (
    <div className={cx("flex min-h-0 flex-1 flex-col transition-opacity", occupe && "pointer-events-none opacity-60")}>
      <div className="shrink-0 border-b border-[#1F2126] p-2">
        <div className="flex h-8 rounded-lg bg-[#1C1D22] p-0.5" role="tablist">
          {ONGLETS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)}
            className={cx("flex-1 rounded-md text-[12.5px] font-medium transition-colors", onglet === k ? "bg-[#1765E8] text-white shadow-[0_1px_3px_rgba(0,0,0,.4)]" : "text-[#8B8F98] hover:text-[#EDEEF0]")}>{l}</button>)}
        </div>
      </div>
      <div key={element.bx} className="studio-apparition min-h-0 flex-1 overflow-y-auto">
        <div className="border-b border-[#1F2126] px-4 pb-3.5 pt-3">
          <p className="text-[14px] font-semibold tracking-[-0.01em] text-white">{nature}</p>
          <p className="mt-0.5 truncate text-[12px] text-[#8B8F98]" title={element.description}>{element.description}</p>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(`[data-bx="${element.bx}"]`); setCopie(true); setTimeout(() => setCopie(false), 1200); }} title="Copier le sélecteur"
            className="mt-2 inline-flex h-6 max-w-full items-center gap-1.5 rounded-md border border-[#26282E] bg-[#1C1D22] px-2 font-mono text-[11px] text-[#A3A6AD] transition-colors hover:text-white"><span className="truncate">data-bx="{element.bx}"</span>{copie ? <Check size={11} className="shrink-0" /> : <Copy size={11} className="shrink-0" />}</button>
          {mobile && <p className="mt-2.5 flex items-center gap-1.5 rounded-md bg-[#1765E8]/15 px-2.5 py-1.5 text-[11.5px] text-[#B9CCF7]"><Smartphone size={12} strokeWidth={2} />Réglages pour le téléphone seulement</p>}
        </div>

        {onglet === "design" && <>
          {(element.texte || bouton) && <Groupe titre="Style">
            <Ligne libelle="Texte"><Couleur libelle="Couleur du texte" valeur={r.couleur} actuel={element.couleur} changer={(c) => set({ couleur: c })} retirer /></Ligne>
            <Ligne libelle="Fond"><Couleur libelle="Couleur de fond" valeur={r.fond} actuel={bouton ? element.fond : null} changer={(c) => set({ fond: c })} retirer /></Ligne>
            <Ligne libelle="Taille"><Nombre libelle="Taille du texte" valeur={tailleBase} min={8} max={160} changer={(n) => set({ taille: n })} /></Ligne>
            <Ligne libelle="Épaisseur">
              <div className={cx(CHAMP, "relative flex items-center")}>
                <select value={num(r.poids) ?? ""} onChange={(e) => set(e.target.value ? { poids: Number(e.target.value) } : { poids: null })} aria-label="Épaisseur" className="h-full w-full cursor-pointer appearance-none bg-transparent pl-2 pr-6 text-[12px] text-[#EDEEF0] outline-none">
                  <option value="">Du thème</option>{POIDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select><ChevronDown size={13} className="pointer-events-none absolute right-2 text-[#6E727B]" />
              </div>
            </Ligne>
            <Ligne libelle="Alignement"><Segments valeur={r.align ?? null} changer={(v) => set({ align: r.align === v ? null : v })} options={[["left", <AlignLeft key="l" size={14} />, "Aligner à gauche"], ["center", <AlignCenter key="c" size={14} />, "Centrer"], ["right", <AlignRight key="r" size={14} />, "Aligner à droite"]]} /></Ligne>
            <Ligne libelle="Format"><div className="flex gap-1.5"><Bascule titre="Italique" actif={r.italique} onClick={() => set({ italique: r.italique ? null : true })}><Italic size={14} /></Bascule><Bascule titre="Majuscules" actif={r.majuscules} onClick={() => set({ majuscules: r.majuscules ? null : true })}><CaseUpper size={15} /></Bascule></div></Ligne>
            {bouton && <Ligne libelle="Gabarit"><Segments valeur={tailleBouton} changer={(k) => set(TAILLES_BOUTON[k])} options={[["S", "S", "Petit bouton"], ["M", "M", "Bouton moyen"], ["L", "L", "Grand bouton"]]} /></Ligne>}
            {bouton && <Ligne libelle="Largeur"><Segments valeur={r.largeur === "100%" ? "pleine" : "auto"} changer={(v) => set({ largeur: v === "pleine" ? "100%" : null })} options={[["auto", "Auto"], ["pleine", "Pleine"]]} /></Ligne>}
          </Groupe>}
          {!element.texte && !bouton && !element.image && <Groupe titre="Style"><Ligne libelle="Fond"><Couleur libelle="Fond" valeur={r.fond} actuel={element.fond} changer={(c) => set({ fond: c })} retirer /></Ligne></Groupe>}
          <Groupe titre="Bordure et ombre">
            <Ligne libelle="Arrondi"><Nombre libelle="Arrondi des coins" valeur={num(r.arrondi)} min={0} max={200} changer={(n) => set({ arrondi: n })} /></Ligne>
            <Ligne libelle="Bordure"><Segments valeur={bordOn ? "oui" : "non"} changer={(v) => (v === "oui" ? !bordOn && set({ bordure: `2px ${hex(element.couleur) ?? "#111111"}` }) : bordOn && set({ bordure: "aucune" }))} options={[["non", "Aucune"], ["oui", "Pleine"]]} /></Ligne>
            {bordOn && <Ligne libelle="Trait"><div className="grid grid-cols-[64px_minmax(0,1fr)] gap-1.5"><Nombre libelle="Épaisseur de la bordure" valeur={bordEp} min={1} max={20} changer={(n) => set({ bordure: `${Math.round(n)}px ${hex(bordCol) ?? "#111111"}` })} /><Couleur libelle="Couleur de la bordure" valeur={bordCol} changer={(c) => set({ bordure: `${bordEp || 2}px ${c ?? "#111111"}` })} /></div></Ligne>}
            <Ligne libelle="Ombre"><Segments valeur={r.ombre && r.ombre !== "aucune" ? r.ombre : "aucune"} changer={(v) => set({ ombre: v === "aucune" ? (r.ombre ? "aucune" : null) : v })} options={[["aucune", "Aucune"], ["douce", "Douce"], ["forte", "Forte"]]} /></Ligne>
          </Groupe>
          <Groupe titre="Espacement">
            <Boite marges={[num(r.marge_haut), num(r.marge_droite), num(r.marge_bas), num(r.marge_gauche)]} padding={padding4}
              changerMarge={(k, n) => set({ [["marge_haut", "marge_droite", "marge_bas", "marge_gauche"][k]]: n })}
              changerPadding={(k, n) => { const q = padding4.map((v) => v ?? 0); q[k] = n ?? 0; set({ padding: q.map((v) => `${Math.round(v)}px`).join(" ") }); }} />
            {r.padding && <button type="button" onClick={() => set({ padding: null })} className="text-[11.5px] text-[#8B8F98] underline-offset-2 hover:text-white hover:underline">Revenir au padding du thème</button>}
          </Groupe>
          <Groupe titre="Affichage">
            <div className="grid grid-cols-2 gap-1.5">
              {[["ordi", Monitor, "Ordinateur", regleOrdi], ["mobile", Smartphone, "Mobile", regleMobile]].map(([m, I, l, rg]) => { const visible = !(rg?.cache || regle?.cache); return (
                <button key={m} type="button" aria-pressed={visible} onClick={() => appliquer({ cache: rg?.cache ? null : true }, m)} title={visible ? `Masquer sur ${l.toLowerCase()}` : `Afficher sur ${l.toLowerCase()}`}
                  className={cx("flex h-8 items-center justify-center gap-1.5 rounded-md border text-[12px] font-medium transition-colors", visible ? "border-[#1765E8]/70 bg-[#1765E8]/15 text-white" : "border-[#26282E] bg-[#1C1D22] text-[#6E727B] line-through")}><I size={13} strokeWidth={1.9} />{l}</button>); })}
            </div>
            {regle?.cache && <button type="button" onClick={() => appliquer({ cache: null }, "tout")} className="text-[11.5px] text-[#8B8F98] hover:text-white">Afficher partout</button>}
          </Groupe>
        </>}

        {onglet === "contenu" && <>
          {element.texte && <Groupe titre="Texte"><Action icone={PenLine} onClick={actions.editer}>Réécrire sur place</Action><p className="text-[11.5px] leading-relaxed text-[#6E727B]">Ou double-clic sur le texte dans le canevas.</p></Groupe>}
          <Groupe titre="Lien">
            <form onSubmit={(e) => { e.preventDefault(); const v = lien.trim(); if (v) { actions.lien(v); setLien(""); } }} className="flex gap-1.5">
              <label className={cx(CHAMP, "flex min-w-0 flex-1 items-center gap-1.5 px-2")}><Link2 size={13} className="shrink-0 text-[#6E727B]" />
                <input ref={champLien} value={lien} onChange={(e) => setLien(e.target.value)} placeholder="Page, lien, téléphone, e-mail" aria-label="Destination du lien" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#5C6069]" /></label>
              <button type="submit" disabled={!lien.trim()} className="h-7 shrink-0 rounded-md bg-[#1765E8] px-2.5 text-[12px] font-semibold text-white transition hover:bg-[#2B74F0] disabled:opacity-40">Relier</button>
            </form>
          </Groupe>
          <Groupe titre="Mingoo">
            <button type="button" onClick={actions.demander} className="flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[#1765E8] text-[12.5px] font-semibold text-white transition hover:bg-[#2B74F0]">{mascotte ? <img src={mascotte} alt="" className="h-4 w-auto" /> : <Sparkles size={14} />}Demander pour cet élément</button>
            <p className="text-[11.5px] leading-relaxed text-[#6E727B]">Mingoo sait ce qui est sélectionné : « rends-le plus visible », « même couleur que le bouton Réserver ».</p>
          </Groupe>
        </>}

        {onglet === "avance" && <>
          <Groupe titre="Dimensions">
            {[["largeur", "Largeur"], ["hauteur", "Hauteur"]].map(([k, l]) => { const v = String(r[k] ?? ""), unite = v.endsWith("%") ? "%" : "px"; return (
              <Ligne key={k} libelle={l}>
                <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-1.5">
                  <Nombre libelle={l} valeur={num(v)} max={unite === "%" ? 100 : 2000} unite={v ? unite : ""} vide="Auto" changer={(n) => set({ [k]: n === null ? null : `${n}${unite}` })} />
                  <Segments valeur={!v ? "auto" : unite} changer={(u) => set({ [k]: u === "auto" ? null : `${num(v) ?? (u === "%" ? 100 : 320)}${u}` })} options={[["px", "px"], ["%", "%"], ["auto", "Auto"]]} />
                </div>
              </Ligne>); })}
            <Ligne libelle="Interlettrage"><Nombre libelle="Espacement des lettres" valeur={num(r.espacement)} min={-5} max={30} changer={(n) => set({ espacement: n })} /></Ligne>
          </Groupe>
          <Groupe titre="Élément">
            <div className="grid grid-cols-2 gap-1.5">
              {element.voisinAvant && <Action icone={ArrowUp} onClick={actions.monter}>Monter</Action>}
              {element.voisinApres && <Action icone={ArrowDown} onClick={actions.descendre}>Descendre</Action>}
              <Action icone={Copy} onClick={actions.dupliquer}>Dupliquer</Action>
              <Action icone={Trash2} onClick={actions.supprimer} danger>Supprimer</Action>
            </div>
          </Groupe>
        </>}
      </div>
    </div>
  );
}

// Rien de sélectionné : les réglages de tout le site, chacun par l'opération que produit la phrase équivalente
export function ReglagesSite({ spec, geste, M, polices, occupe, choisir }) {
  const coul = spec?.design?.couleurs?.accent ?? spec?.design?.couleurs?.primary ?? spec?.couleur ?? null;
  const [titres, texte] = [spec?.police_titres ?? "", spec?.police ?? ""];
  const g = (ops, l, k) => geste(ops, l, k, { recharge: true });
  const police = (libelle, valeur, liste, f) => (
    <Ligne libelle={libelle}>
      <div className={cx(CHAMP, "relative flex items-center")}>
        <select value={valeur} onChange={(e) => e.target.value && f(e.target.value)} aria-label={`Police : ${libelle}`} className="h-full w-full cursor-pointer appearance-none truncate bg-transparent pl-2 pr-6 text-[12px] text-[#EDEEF0] outline-none">
          <option value="">{valeur || "Police du thème"}</option>{liste.filter((x) => x !== valeur).map((x) => <option key={x} value={x}>{x}</option>)}
        </select><ChevronDown size={13} className="pointer-events-none absolute right-2 text-[#6E727B]" />
      </div>
    </Ligne>
  );
  return (
    <div className={cx("flex min-h-0 flex-1 flex-col", occupe && "pointer-events-none opacity-60")}>
      <div className="studio-apparition min-h-0 flex-1 overflow-y-auto">
        <div className="border-b border-[#1F2126] px-4 pb-4 pt-4">
          <p className="text-[14px] font-semibold tracking-[-0.01em] text-white">Site</p>
          <p className="mt-1 text-[12px] leading-relaxed text-[#8B8F98]">Sélectionne un élément dans le canevas ou dans les calques pour le régler. Ici, ce qui vaut pour tout le site.</p>
          {choisir && <button type="button" onClick={choisir} className="mt-3 h-8 w-full rounded-md border border-[#26282E] bg-[#1C1D22] text-[12px] font-medium text-[#D6D8DC] hover:border-[#1765E8]">Activer la sélection</button>}
        </div>
        <Groupe titre="Couleurs">
          <Ligne libelle="Principale"><Couleur libelle="Couleur principale du site" valeur={coul} changer={(c) => c && g([M.opCouleurSite(c, coul)], `Couleur du site : ${c}`, "reglages")} /></Ligne>
        </Groupe>
        <Groupe titre="Typographie">
          {police("Titres", titres, polices.titres, (v) => g([M.opPolices(null, v)], `Police des titres : ${v}`, "reglages"))}
          {police("Texte", texte, polices.texte, (v) => g([M.opPolices(v, null)], `Police du texte : ${v}`, "reglages"))}
        </Groupe>
        <Groupe titre="Tous les boutons">
          <Ligne libelle="Fond"><Couleur libelle="Fond de tous les boutons" valeur={null} actuel={coul} changer={(c) => c && g([M.opStyleGlobal("boutons", { fond: c }, null, "tout")], `Tous les boutons en ${c}`, "boutons")} /></Ligne>
          <Ligne libelle="Forme"><Segments valeur={null} changer={(v) => g([M.opStyleGlobal("boutons", { arrondi: v }, null, "tout")], v === 0 ? "Tous les boutons carrés" : v === 999 ? "Tous les boutons en pilule" : "Tous les boutons arrondis", "boutons")} options={[[0, "Carrés"], [10, "Arrondis"], [999, "Pilule"]]} /></Ligne>
        </Groupe>
        <p className="px-4 py-4 text-[11.5px] leading-relaxed text-[#6E727B]">Tout se fait aussi en parlant à Mingoo : « mets la couleur du site en vert », « tous les boutons en pilule ».</p>
      </div>
    </div>
  );
}
