// Studio (10 déc. 2026) : le panneau Propriétés, à droite de l'aperçu, pour l'élément sélectionné. Chaque réglage envoie la
// même opération que le geste ou la phrase équivalente (moteur central). En vue téléphone, le réglage ne vaut que pour le
// téléphone (règle « mobile » du moteur) ; sinon il vaut pour toutes les tailles d'écran.
import { useEffect, useRef, useState } from "react";
import { cx } from "../lib/utils";

const POIDS = [[400, "Normal"], [500, "Moyen"], [600, "Demi-gras"], [700, "Gras"], [800, "Très gras"]];
const hex = (v) => (/^#[0-9a-f]{6}$/i.test(String(v ?? "")) ? String(v) : null);
const num = (v) => { const n = parseFloat(String(v ?? "")); return Number.isFinite(n) ? n : null; };

// Champ nombre : enregistré à la validation (Entrée ou sortie du champ), jamais à chaque frappe
function Nombre({ valeur, changer, min = 0, max = 400, unite = "px", libelle, vide = "—" }) {
  const [v, setV] = useState(valeur ?? "");
  useEffect(() => { setV(valeur ?? ""); }, [valeur]);
  const valider = () => { const n = num(v); if (n === null) { if (String(v).trim() === "" && valeur != null) changer(null); return; } const c = Math.max(min, Math.min(max, n)); if (c !== valeur) changer(c); };
  return (
    <label className="flex min-w-0 items-center gap-1.5 rounded-lg border border-line bg-white px-2 py-1.5">
      <span className="shrink-0 text-[11px] text-ink-faint">{libelle}</span>
      <input inputMode="decimal" value={v} placeholder={vide} onChange={(e) => setV(e.target.value)} onBlur={valider} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        aria-label={libelle} className="min-w-0 flex-1 bg-transparent text-right text-[12.5px] tabular-nums text-ink outline-none" />
      <span className="shrink-0 text-[11px] text-ink-faint">{unite}</span>
    </label>
  );
}

// Couleur : enregistrée quand on lâche le sélecteur (pas une opération par mouvement de souris)
function Couleur({ valeur, changer, libelle, retirer }) {
  const [v, setV] = useState(hex(valeur) ?? "#111111"), minuterie = useRef(null);
  useEffect(() => { setV(hex(valeur) ?? "#111111"); }, [valeur]);
  const envoyer = (c) => { clearTimeout(minuterie.current); minuterie.current = setTimeout(() => { if (c !== valeur) changer(c); }, 450); };
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-2 py-1.5">
      <label className="relative h-5 w-5 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-black/15" style={{ background: hex(valeur) ? v : "repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0/8px 8px" }}>
        <input type="color" value={v} onChange={(e) => { setV(e.target.value); envoyer(e.target.value); }} aria-label={libelle} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <span className="flex-1 text-[12px] text-ink-soft">{libelle}</span>
      <span className="text-[11.5px] uppercase tabular-nums text-ink-faint">{hex(valeur) ? v : "auto"}</span>
      {hex(valeur) && retirer && <button type="button" onClick={() => changer(null)} title="Revenir à la couleur du thème" className="px-1 text-[13px] text-ink-faint hover:text-ink">×</button>}
    </div>
  );
}

const Groupe = ({ titre, children }) => (
  <div className="border-b border-line px-4 py-3.5">
    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{titre}</p>
    <div className="space-y-2">{children}</div>
  </div>
);
const Bascule = ({ actif, onClick, children, titre }) => (
  <button type="button" onClick={onClick} title={titre} aria-pressed={!!actif}
    className={cx("grid h-8 min-w-8 flex-1 place-items-center rounded-lg border px-2 text-[12.5px] font-semibold transition", actif ? "border-[#1765E8] bg-[#1765E8]/15 text-ink" : "border-line bg-white text-ink-soft hover:text-ink")}>{children}</button>
);

export default function Inspecteur({ element, regle, regleMobile, mobile, appliquer, actions, occupe }) {
  const [lien, setLien] = useState("");
  useEffect(() => { setLien(""); }, [element?.bx]);
  if (!element) return null;
  // Valeur affichée : la règle du téléphone si on est en vue téléphone, sinon la règle générale
  const r = mobile ? { ...regle, ...regleMobile } : regle ?? {};
  const set = (css) => appliquer(css, mobile ? "mobile" : "tout");
  const [padV, padH] = String(r.padding ?? "").match(/\d+(\.\d)?/g)?.map(Number) ?? [];
  const bordure = String(r.bordure ?? ""), bordOn = bordure && bordure !== "aucune", [bordEp, bordCol] = bordOn ? [num(bordure), bordure.split(" ")[1]] : [2, element.couleur];
  const tailleBase = num(r.taille) ?? Math.round(element.taille || 16);
  return (
    <div className={cx("min-h-0 flex-1 overflow-y-auto", occupe && "pointer-events-none opacity-60")}>
      <div className="border-b border-line px-4 py-3">
        <p className="truncate text-[13.5px] font-semibold text-ink" title={element.description}>{element.description || "Élément"}</p>
        <p className="mt-0.5 text-[11.5px] text-ink-faint">&lt;{element.tag ?? "div"}&gt;{element.section ? ` · partie ${element.section}` : ""}{element.page && element.page !== "accueil" ? ` · page ${element.page}` : ""}</p>
        {mobile && <p className="mt-2 rounded-lg bg-[#1765E8]/12 px-2.5 py-1.5 text-[11.5px] text-ink-soft">Vue téléphone : ces réglages ne changent que l'affichage sur téléphone.</p>}
      </div>

      {element.texte && <Groupe titre="Texte">
        <Couleur libelle="Couleur du texte" valeur={r.couleur} changer={(c) => set({ couleur: c })} retirer />
        <div className="grid grid-cols-2 gap-2">
          <Nombre libelle="Taille" valeur={tailleBase} min={8} max={160} changer={(n) => set({ taille: n })} />
          <select value={num(r.poids) ?? ""} onChange={(e) => set(e.target.value ? { poids: Number(e.target.value) } : { poids: null })} aria-label="Épaisseur"
            className="min-w-0 rounded-lg border border-line bg-white px-2 py-1.5 text-[12.5px] text-ink outline-none">
            <option value="">Épaisseur du thème</option>
            {POIDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="flex gap-1.5">
          <Bascule titre="Italique" actif={r.italique} onClick={() => set({ italique: r.italique ? null : true })}><i>I</i></Bascule>
          <Bascule titre="Majuscules" actif={r.majuscules} onClick={() => set({ majuscules: r.majuscules ? null : true })}>AA</Bascule>
          {[["left", "⇤", "À gauche"], ["center", "≡", "Centré"], ["right", "⇥", "À droite"]].map(([v, t, ti]) => <Bascule key={v} titre={ti} actif={r.align === v} onClick={() => set({ align: r.align === v ? null : v })}>{t}</Bascule>)}
        </div>
        <Nombre libelle="Espacement des lettres" valeur={num(r.espacement)} min={-5} max={30} changer={(n) => set({ espacement: n })} />
      </Groupe>}

      <Groupe titre="Bloc">
        <Couleur libelle="Fond" valeur={r.fond} changer={(c) => set({ fond: c })} retirer />
        <Nombre libelle="Arrondi des coins" valeur={num(r.arrondi)} min={0} max={200} changer={(n) => set({ arrondi: n })} />
        <div className="flex gap-1.5">
          <Bascule titre="Sans bordure" actif={!bordOn} onClick={() => bordOn && set({ bordure: "aucune" })}>Sans bordure</Bascule>
          <Bascule titre="Bordure" actif={bordOn} onClick={() => !bordOn && set({ bordure: `2px ${hex(element.couleur) ?? "#111111"}` })}>Bordure</Bascule>
        </div>
        {bordOn && <div className="grid grid-cols-[1fr_1.4fr] gap-2">
          <Nombre libelle="Épaisseur" valeur={bordEp} min={1} max={20} changer={(n) => set({ bordure: `${Math.round(n)}px ${hex(bordCol) ?? "#111111"}` })} />
          <Couleur libelle="Couleur" valeur={bordCol} changer={(c) => set({ bordure: `${bordEp || 2}px ${c ?? "#111111"}` })} />
        </div>}
        <div className="flex gap-1.5">
          {[["aucune", "Sans ombre"], ["douce", "Ombre douce"], ["forte", "Ombre forte"]].map(([v, l]) => <Bascule key={v} titre={l} actif={(r.ombre ?? "aucune") === v} onClick={() => set({ ombre: v === "aucune" ? (r.ombre ? "aucune" : null) : v })}>{l}</Bascule>)}
        </div>
      </Groupe>

      <Groupe titre="Espacements">
        <div className="grid grid-cols-2 gap-2">
          <Nombre libelle="Intérieur ↕" valeur={padV} max={200} changer={(n) => set({ padding: `${n}px ${padH ?? n}px` })} />
          <Nombre libelle="Intérieur ↔" valeur={padH} max={200} changer={(n) => set({ padding: `${padV ?? n}px ${n}px` })} />
          <Nombre libelle="Marge haut" valeur={num(r.marge_haut)} min={-20} max={400} changer={(n) => set({ marge_haut: n })} />
          <Nombre libelle="Marge bas" valeur={num(r.marge_bas)} min={-20} max={400} changer={(n) => set({ marge_bas: n })} />
        </div>
        {r.padding && <button type="button" onClick={() => set({ padding: null })} className="text-[11.5px] text-ink-faint underline hover:text-ink">Espacement intérieur du thème</button>}
      </Groupe>

      <Groupe titre="Dimensions">
        <div className="grid grid-cols-2 gap-2">
          {[["largeur", "Largeur"], ["hauteur", "Hauteur"]].map(([k, l]) => {
            const v = String(r[k] ?? ""), unite = v.endsWith("%") ? "%" : "px";
            return <div key={k} className="space-y-1">
              <Nombre libelle={l} valeur={num(v)} max={unite === "%" ? 100 : 2000} unite={unite} vide="auto" changer={(n) => set({ [k]: n === null ? null : `${n}${unite}` })} />
              <div className="flex gap-1 text-[11px]">
                {["px", "%", "auto"].map((u) => <button key={u} type="button" onClick={() => set({ [k]: u === "auto" ? null : `${num(v) ?? (u === "%" ? 100 : 320)}${u}` })} className={cx("flex-1 rounded-md border px-1 py-0.5", (u === "auto" ? !v : v && unite === u) ? "border-[#1765E8] text-ink" : "border-line text-ink-faint")}>{u}</button>)}
              </div>
            </div>;
          })}
        </div>
      </Groupe>

      <Groupe titre="Lien">
        <form onSubmit={(e) => { e.preventDefault(); const v = lien.trim(); if (v) { actions.lien(v); setLien(""); } }} className="flex gap-1.5">
          <input value={lien} onChange={(e) => setLien(e.target.value)} placeholder="page, lien, téléphone ou e-mail" aria-label="Destination du lien"
            className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1.5 text-[12.5px] text-ink outline-none placeholder:text-ink-faint" />
          <button type="submit" disabled={!lien.trim()} className="rounded-lg bg-[#1765E8] px-2.5 text-[12px] font-semibold text-white disabled:opacity-40">Relier</button>
        </form>
      </Groupe>

      <Groupe titre="Élément">
        <div className="grid grid-cols-2 gap-1.5">
          {element.texte && <Bascule onClick={actions.editer}>✎ Réécrire</Bascule>}
          <Bascule actif={r.cache} onClick={() => set({ cache: r.cache ? null : true })}>{r.cache ? "Afficher" : "Masquer"}{mobile ? " (tél.)" : ""}</Bascule>
          {element.voisinAvant && <Bascule onClick={actions.monter}>↑ Monter</Bascule>}
          {element.voisinApres && <Bascule onClick={actions.descendre}>↓ Descendre</Bascule>}
          <Bascule onClick={actions.dupliquer}>⧉ Dupliquer</Bascule>
          <Bascule onClick={actions.supprimer}>🗑 Supprimer</Bascule>
        </div>
        <button type="button" onClick={actions.demander} className="mt-1 w-full rounded-lg bg-[#1765E8] py-2 text-[12.5px] font-semibold text-white hover:brightness-110">Demander à Mingoo</button>
      </Groupe>
    </div>
  );
}
