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
function Couleur({ valeur, changer, libelle, retirer, actuel }) {
  const base = hex(valeur) ?? hex(actuel) ?? "#111111";
  const [v, setV] = useState(base), minuterie = useRef(null);
  useEffect(() => { setV(base); }, [base]);
  const envoyer = (c) => { clearTimeout(minuterie.current); minuterie.current = setTimeout(() => { if (c !== valeur) changer(c); }, 450); };
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-2 py-1.5">
      <label className="relative h-5 w-5 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-black/15" style={{ background: hex(valeur) || hex(actuel) ? v : "repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0/8px 8px" }}>
        <input type="color" value={v} onChange={(e) => { setV(e.target.value); envoyer(e.target.value); }} aria-label={libelle} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <span className="flex-1 text-[12px] text-ink-soft">{libelle}</span>
      <span className="text-[11.5px] uppercase tabular-nums text-ink-faint" title={hex(valeur) ? "Réglée sur cet élément" : "Couleur du thème"}>{hex(valeur) ? v : hex(actuel) ? <>{v}<span className="ml-1 normal-case">· thème</span></> : "auto"}</span>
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

// Boîte d'espacement (marges autour, espace intérieur dedans), un champ par côté, comme dans les outils de design
function Case({ valeur, changer, min, libelle }) {
  const [v, setV] = useState(valeur ?? "");
  useEffect(() => { setV(valeur ?? ""); }, [valeur]);
  const valider = () => { const n = num(v); if (n === null) { if (String(v).trim() === "" && valeur != null) changer(null); return; } const c = Math.max(min, Math.min(400, n)); if (c !== valeur) changer(c); };
  return <input inputMode="decimal" value={v} placeholder="–" aria-label={libelle} onChange={(e) => setV(e.target.value)} onBlur={valider} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
    className="h-7 w-full min-w-0 rounded-md border border-line bg-white text-center text-[12px] tabular-nums text-ink outline-none focus:border-[#1765E8]" />;
}
function Boite({ titre, valeurs, changer, min = 0 }) {
  const [h, d, b, g] = valeurs, C = (v, k, l) => <Case valeur={v} min={min} libelle={`${titre} ${l}`} changer={(n) => changer(k, n)} />;
  return (
    <div>
      <p className="mb-1 text-[11px] text-ink-faint">{titre}</p>
      <div className="grid grid-cols-3 items-center gap-1.5 rounded-lg border border-dashed border-line p-1.5">
        <span />{C(h, 0, "haut")}<span />
        {C(g, 3, "gauche")}<span className="text-center text-[10.5px] text-ink-faint">px</span>{C(d, 1, "droite")}
        <span />{C(b, 2, "bas")}<span />
      </div>
    </div>
  );
}

const ONGLETS = [["design", "Design"], ["contenu", "Contenu"], ["avance", "Avancé"]];
const TAILLES_BOUTON = { S: { taille: 14, padding: "8px 14px" }, M: { taille: 16, padding: "12px 22px" }, L: { taille: 18, padding: "16px 30px" } };

export default function Inspecteur({ element, regle, regleMobile, regleOrdi, mobile, appliquer, actions, occupe, mascotte }) {
  const [lien, setLien] = useState(""), [onglet, setOnglet] = useState("design"), champLien = useRef(null);
  useEffect(() => { setLien(""); }, [element?.bx]);
  useEffect(() => { const f = () => { setOnglet("contenu"); setTimeout(() => champLien.current?.focus(), 60); }; window.addEventListener("bingoo-studio-lien", f); return () => window.removeEventListener("bingoo-studio-lien", f); }, []);
  if (!element) return null;
  // Valeur affichée : la règle du téléphone si on est en vue téléphone, sinon la règle générale
  const r = mobile ? { ...regle, ...regleMobile } : regle ?? {};
  const set = (css) => appliquer(css, mobile ? "mobile" : "tout");
  const pad = String(r.padding ?? "").match(/\d+(\.\d)?/g)?.map(Number) ?? [];
  const padding4 = [pad[0], pad[1] ?? pad[0], pad[2] ?? pad[0], pad[3] ?? pad[1] ?? pad[0]];
  const bordure = String(r.bordure ?? ""), bordOn = bordure && bordure !== "aucune", [bordEp, bordCol] = bordOn ? [num(bordure), bordure.split(" ")[1]] : [2, element.couleur];
  const tailleBase = num(r.taille) ?? Math.round(element.taille || 16);
  const bouton = /^(a|button)$/i.test(element.tag ?? "");
  const nature = bouton ? "Bouton" : /^h[1-6]$/i.test(element.tag ?? "") ? "Titre" : element.image ? "Image" : element.texte ? "Texte" : /^section$/i.test(element.tag ?? "") ? "Section" : "Bloc";
  const tailleBouton = Object.entries(TAILLES_BOUTON).find(([, v]) => v.padding === r.padding && Number(r.taille) === v.taille)?.[0] ?? null;
  return (
    <div className={cx("flex min-h-0 flex-1 flex-col", occupe && "pointer-events-none opacity-60")}>
      <div className="flex shrink-0 gap-1 border-b border-line p-2" role="tablist">
        {ONGLETS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)} className={cx("flex-1 rounded-lg py-1.5 text-[12.5px] font-semibold transition", onglet === k ? "bg-[#1765E8]/15 text-ink ring-1 ring-[#1765E8]/50" : "text-ink-faint hover:text-ink")}>{l}</button>)}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="border-b border-line px-4 py-3">
        <p className="text-[14px] font-semibold text-ink">{nature}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-ink-faint" title={element.description}>{element.description}</p>
        {mobile && <p className="mt-2 rounded-lg bg-[#1765E8]/12 px-2.5 py-1.5 text-[11.5px] text-ink-soft">Vue téléphone : ces réglages ne changent que l'affichage sur téléphone.</p>}
      </div>

      {onglet === "design" && <>
        {(element.texte || bouton) && <Groupe titre="Style">
          <Couleur libelle="Couleur du texte" valeur={r.couleur} actuel={element.couleur} changer={(c) => set({ couleur: c })} retirer />
          <Couleur libelle={bouton ? "Couleur de fond" : "Fond"} valeur={r.fond} actuel={element.fond} changer={(c) => set({ fond: c })} retirer />
          <div className="grid grid-cols-2 gap-2">
            <Nombre libelle="Taille" valeur={tailleBase} min={8} max={160} changer={(n) => set({ taille: n })} />
            <select value={num(r.poids) ?? ""} onChange={(e) => set(e.target.value ? { poids: Number(e.target.value) } : { poids: null })} aria-label="Épaisseur"
              className="min-w-0 rounded-lg border border-line bg-white px-2 py-1.5 text-[12.5px] text-ink outline-none">
              <option value="">Épaisseur auto</option>
              {POIDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          {bouton && <div className="flex items-center gap-1.5"><span className="w-[70px] text-[11.5px] text-ink-faint">Format</span>{Object.keys(TAILLES_BOUTON).map((k) => <Bascule key={k} titre={`Bouton ${k}`} actif={tailleBouton === k} onClick={() => set(TAILLES_BOUTON[k])}>{k}</Bascule>)}</div>}
          {bouton && <div className="flex items-center gap-1.5"><span className="w-[70px] text-[11.5px] text-ink-faint">Largeur</span><Bascule actif={!r.largeur} onClick={() => r.largeur && set({ largeur: null })}>Auto</Bascule><Bascule actif={r.largeur === "100%"} onClick={() => set({ largeur: "100%" })}>Pleine</Bascule></div>}
          <div className="flex gap-1.5">
            <Bascule titre="Italique" actif={r.italique} onClick={() => set({ italique: r.italique ? null : true })}><i>I</i></Bascule>
            <Bascule titre="Majuscules" actif={r.majuscules} onClick={() => set({ majuscules: r.majuscules ? null : true })}>AA</Bascule>
            {[["left", "⇤", "À gauche"], ["center", "≡", "Centré"], ["right", "⇥", "À droite"]].map(([v, t, ti]) => <Bascule key={v} titre={ti} actif={r.align === v} onClick={() => set({ align: r.align === v ? null : v })}>{t}</Bascule>)}
          </div>
        </Groupe>}
        {!element.texte && !bouton && <Groupe titre="Style"><Couleur libelle="Fond" valeur={r.fond} changer={(c) => set({ fond: c })} retirer /></Groupe>}
        <Groupe titre="Bordure et ombre">
          <div className="grid grid-cols-2 gap-2">
            <Nombre libelle="Arrondi" valeur={num(r.arrondi)} min={0} max={200} changer={(n) => set({ arrondi: n })} />
            <select value={(r.ombre ?? "aucune")} onChange={(e) => set({ ombre: e.target.value === "aucune" ? (r.ombre ? "aucune" : null) : e.target.value })} aria-label="Ombre" className="min-w-0 rounded-lg border border-line bg-white px-2 py-1.5 text-[12.5px] text-ink outline-none">
              <option value="aucune">Sans ombre</option><option value="douce">Ombre douce</option><option value="forte">Ombre forte</option>
            </select>
          </div>
          <div className="flex gap-1.5">
            <Bascule actif={!bordOn} onClick={() => bordOn && set({ bordure: "aucune" })}>Sans bordure</Bascule>
            <Bascule actif={bordOn} onClick={() => !bordOn && set({ bordure: `2px ${hex(element.couleur) ?? "#111111"}` })}>Bordure</Bascule>
          </div>
          {bordOn && <div className="grid grid-cols-[1fr_1.4fr] gap-2">
            <Nombre libelle="Épaisseur" valeur={bordEp} min={1} max={20} changer={(n) => set({ bordure: `${Math.round(n)}px ${hex(bordCol) ?? "#111111"}` })} />
            <Couleur libelle="Couleur" valeur={bordCol} changer={(c) => set({ bordure: `${bordEp || 2}px ${c ?? "#111111"}` })} />
          </div>}
        </Groupe>
        <Groupe titre="Espacement">
          <Boite titre="Marges" min={-20} valeurs={[num(r.marge_haut), num(r.marge_droite), num(r.marge_bas), num(r.marge_gauche)]} changer={(k, n) => set({ [["marge_haut", "marge_droite", "marge_bas", "marge_gauche"][k]]: n })} />
          <Boite titre="Espace intérieur (padding)" valeurs={padding4} changer={(k, n) => { const q = padding4.map((v) => v ?? 0); q[k] = n ?? 0; set({ padding: q.map((v) => `${Math.round(v)}px`).join(" ") }); }} />
          {r.padding && <button type="button" onClick={() => set({ padding: null })} className="text-[11.5px] text-ink-faint underline hover:text-ink">Espace intérieur du thème</button>}
        </Groupe>
        <Groupe titre="Affichage">
          <div className="flex gap-1.5">
            <Bascule titre="Visible sur ordinateur" actif={!(regleOrdi?.cache || regle?.cache)} onClick={() => appliquer({ cache: regleOrdi?.cache ? null : true }, "ordi")}>🖥 Ordinateur</Bascule>
            <Bascule titre="Visible sur téléphone" actif={!(regleMobile?.cache || regle?.cache)} onClick={() => appliquer({ cache: regleMobile?.cache ? null : true }, "mobile")}>📱 Mobile</Bascule>
          </div>
          {regle?.cache && <button type="button" onClick={() => appliquer({ cache: null }, "tout")} className="text-[11.5px] text-ink-faint underline hover:text-ink">Afficher partout</button>}
        </Groupe>
      </>}

      {onglet === "contenu" && <>
        {element.texte && <Groupe titre="Texte"><Bascule onClick={actions.editer}>✎ Réécrire ce texte sur place</Bascule><p className="text-[11.5px] text-ink-faint">Astuce : double-clic sur un texte dans le canevas.</p></Groupe>}
        <Groupe titre="Lien">
          <form onSubmit={(e) => { e.preventDefault(); const v = lien.trim(); if (v) { actions.lien(v); setLien(""); } }} className="flex gap-1.5">
            <input ref={champLien} value={lien} onChange={(e) => setLien(e.target.value)} placeholder="page, lien, téléphone ou e-mail" aria-label="Destination du lien"
              className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1.5 text-[12.5px] text-ink outline-none placeholder:text-ink-faint" />
            <button type="submit" disabled={!lien.trim()} className="rounded-lg bg-[#1765E8] px-2.5 text-[12px] font-semibold text-white disabled:opacity-40">Relier</button>
          </form>
        </Groupe>
        <Groupe titre="Avec Mingoo">
          <button type="button" onClick={actions.demander} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1765E8] py-2 text-[12.5px] font-semibold text-white hover:brightness-110">{mascotte && <img src={mascotte} alt="" className="h-4 w-auto" />}Demander à Mingoo pour cet élément</button>
          <p className="text-[11.5px] text-ink-faint">Mingoo sait ce qui est sélectionné : « rends-le plus visible », « même couleur que le bouton Réserver ».</p>
        </Groupe>
      </>}

      {onglet === "avance" && <>
        <Groupe titre="Élément">
          <div className="flex items-center justify-between rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px]"><span className="text-ink-faint">Identifiant</span><code className="text-ink-soft">data-bx="{element.bx}"</code></div>
          <div className="grid grid-cols-2 gap-1.5">
            {element.voisinAvant && <Bascule onClick={actions.monter}>↑ Monter</Bascule>}
            {element.voisinApres && <Bascule onClick={actions.descendre}>↓ Descendre</Bascule>}
            <Bascule onClick={actions.dupliquer}>⧉ Dupliquer</Bascule>
            <Bascule onClick={actions.supprimer}>🗑 Supprimer</Bascule>
          </div>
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
          <Nombre libelle="Espacement des lettres" valeur={num(r.espacement)} min={-5} max={30} changer={(n) => set({ espacement: n })} />
        </Groupe>
      </>}
      </div>
    </div>
  );
}

// Rien de sélectionné : les réglages de tout le site (couleur principale, polices, tous les boutons), chacun par l'opération
// que produit la phrase équivalente (« mets la couleur du site en bleu », « mets la police Montserrat », « tous les boutons… »)
export function ReglagesSite({ spec, geste, M, polices, occupe, choisir }) {
  const coul = spec?.design?.couleurs?.accent ?? spec?.design?.couleurs?.primary ?? spec?.couleur ?? null;
  const [titres, texte] = [spec?.police_titres ?? "", spec?.police ?? ""];
  const g = (ops, l, k) => geste(ops, l, k, { recharge: true });
  return (
    <div className={cx("min-h-0 flex-1 overflow-y-auto", occupe && "pointer-events-none opacity-60")}>
      <div className="border-b border-line px-4 py-3">
        <p className="text-[14px] font-semibold text-ink">Site</p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-faint">Clique sur un élément du canevas pour le régler. Ici, ce qui vaut pour tout le site.</p>
        {choisir && <button type="button" onClick={choisir} className="mt-2.5 w-full rounded-lg border border-line bg-white py-1.5 text-[12px] font-semibold text-ink-soft hover:border-[#1765E8] hover:text-ink">◎ Activer la sélection</button>}
      </div>
      <Groupe titre="Couleur principale">
        <Couleur libelle="Couleur du site" valeur={coul} changer={(c) => c && g([M.opCouleurSite(c, coul)], `Couleur du site : ${c}`, "reglages")} />
      </Groupe>
      <Groupe titre="Polices">
        {[["Titres", titres, polices.titres, (v) => g([M.opPolices(null, v)], `Police des titres : ${v}`, "reglages")], ["Texte", texte, polices.texte, (v) => g([M.opPolices(v, null)], `Police du texte : ${v}`, "reglages")]].map(([l, v, liste, f]) => (
          <label key={l} className="flex items-center gap-2 rounded-lg border border-line bg-white px-2 py-1.5">
            <span className="w-12 shrink-0 text-[11.5px] text-ink-faint">{l}</span>
            <select value={v} onChange={(e) => e.target.value && f(e.target.value)} className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink outline-none" style={v ? { fontFamily: `"${v}", system-ui` } : undefined}>
              <option value="">{v || "Police du thème"}</option>
              {liste.filter((x) => x !== v).map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>))}
      </Groupe>
      <Groupe titre="Tous les boutons">
        <Couleur libelle="Fond des boutons" valeur={null} actuel={coul} changer={(c) => c && g([M.opStyleGlobal("boutons", { fond: c }, null, "tout")], `Tous les boutons en ${c}`, "boutons")} />
        <div className="flex gap-1.5">
          <Bascule onClick={() => g([M.opStyleGlobal("boutons", { arrondi: 0 }, null, "tout")], "Tous les boutons carrés", "boutons")}>Carrés</Bascule>
          <Bascule onClick={() => g([M.opStyleGlobal("boutons", { arrondi: 10 }, null, "tout")], "Tous les boutons légèrement arrondis", "boutons")}>Arrondis</Bascule>
          <Bascule onClick={() => g([M.opStyleGlobal("boutons", { arrondi: 999 }, null, "tout")], "Tous les boutons en pilule", "boutons")}>Pilule</Bascule>
        </div>
      </Groupe>
      <div className="px-4 py-3.5 text-[11.5px] leading-relaxed text-ink-faint">Tout se fait aussi en parlant à Mingoo : « mets la couleur du site en vert », « tous les boutons en pilule ».</div>
    </div>
  );
}
