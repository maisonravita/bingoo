// Panneaux de l'atelier pour les sites au moteur central (9 déc. 2026) : « Pages et parties » (tous les gestes de structure,
// du formulaire et des réglages d'ensemble) et « Historique » (chaque action, annulable seule). Chaque bouton envoie les
// opérations du moteur central (src/lib/operationsManuelles.js) : exactement ce que produit la phrase équivalente dans le chat.
import { useEffect, useState } from "react";
import * as M from "../lib/operationsManuelles.js";

const cx = (...c) => c.filter(Boolean).join(" ");
const NOMS_SECTIONS = { reserver: "Réservation", reservation: "Réservation", contact: "Contact", apropos: "À propos", faq: "Questions", avis: "Avis", tarifs: "Tarifs", services: "Services", galerie: "Galerie", equipe: "Équipe", infos: "Infos pratiques", carte: "La carte", menu: "La carte", hero: "Héro" };
const titreDe = (html, id) => (String(html ?? "").replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, " ").match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i)?.[1] ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 48) || NOMS_SECTIONS[id] || String(id ?? "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
const btn = "rounded-md border border-line bg-white px-2 py-1 text-[12px] font-medium text-ink-soft hover:border-ink-faint hover:text-ink disabled:opacity-40";
const titre = "mb-2 mt-5 text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint first:mt-0";
const champ = "w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-[13px] outline-none focus:border-ink-faint";
const GENRES = [["contact", "Contact"], ["faq", "Questions"], ["apropos", "À propos"], ["services", "Services"], ["tarifs", "Tarifs"], ["equipe", "Équipe"], ["avis", "Avis"], ["chiffres", "Chiffres"], ["infos", "Infos pratiques"], ["galerie", "Galerie"]];

export function PanneauStructure({ spec, geste, inventaire, contexteSite, occupe }) {
  const s = spec?.site ?? {}, sections = s.page?.sections ?? [], pages = s.pages ?? [], F = s.formulaire ?? {};
  const [genre, setGenre] = useState("contact"), [nouvellePage, setNouvellePage] = useState(""), [renomme, setRenomme] = useState({});
  const [q, setQ] = useState(""), [r, setR] = useState(""), [dest, setDest] = useState(F.destinataire ?? ""), [merci, setMerci] = useState(F.merci ?? "");
  const [boutons, setBoutons] = useState("#111111");
  useEffect(() => { setDest(F.destinataire ?? ""); setMerci(F.merci ?? ""); }, [F.destinataire, F.merci]);
  const tete = (x) => x.id === "nav" || /^\s*<header\b/i.test(x.html ?? ""), pied = (x) => /^\s*<footer\b/i.test(x.html ?? "");
  const parties = sections.filter((x) => !tete(x) && !pied(x)), faq = sections.find((x) => /<details\b|class="[^"]*faq/i.test(x.html ?? "") || /faq|question/i.test(x.id));
  const ordre = sections.map((x) => x.id);
  const bouger = (id, d) => { const i = ordre.indexOf(id), j = i + d; if (j < 0 || j >= ordre.length || tete(sections[j]) || pied(sections[j])) return; const a = [...ordre]; a.splice(i, 1); a.splice(j, 0, id); const ops = M.opsOrdre(ordre, a); if (ops?.length) geste(ops, `Partie « ${titreDe(sections[i].html, id)} » ${d < 0 ? "montée" : "descendue"}`, "ordre", { recharge: true }); };
  const auMenu = (id) => (sections.find(tete)?.html ?? "").includes(`href="#${id}"`);
  return (
    <div className="space-y-1">
      <p className={titre}>Parties de l'accueil</p>
      <ul className="space-y-1.5">
        {parties.map((x) => { const t = titreDe(x.html, x.id); return (
          <li key={x.id} className={cx("rounded-lg border border-line px-2.5 py-2", x.cache && "opacity-60")}>
            <p className="truncate text-[13px] font-semibold text-ink">{t}{x.cache ? " (masquée)" : ""}</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              <button type="button" className={btn} disabled={occupe} onClick={() => bouger(x.id, -1)} title="Monter">↑</button>
              <button type="button" className={btn} disabled={occupe} onClick={() => bouger(x.id, 1)} title="Descendre">↓</button>
              <button type="button" className={btn} disabled={occupe} onClick={() => geste([M.opPartie(x.cache ? "afficher" : "masquer", x.id)], `Partie « ${t} » ${x.cache ? "affichée" : "masquée"}`, x.id, { recharge: true })}>{x.cache ? "Afficher" : "Masquer"}</button>
              <button type="button" className={btn} disabled={occupe} onClick={() => geste([M.opPartie("dupliquer", x.id)], `Partie « ${t} » dupliquée`, x.id, { recharge: true })}>Dupliquer</button>
              {!auMenu(x.id) && <button type="button" className={btn} disabled={occupe} onClick={() => geste([M.opMenuAjouterPartie(x.id, t)], `« ${t} » ajoutée au menu`, x.id, { recharge: true })}>+ Menu</button>}
              <button type="button" className={btn} disabled={occupe} onClick={() => { if (window.confirm(`Supprimer la partie « ${t} » ? Tu pourras l'annuler depuis l'historique.`)) geste([M.opPartie("supprimer", x.id)], `Partie « ${t} » supprimée`, x.id, { recharge: true }); }}>Supprimer</button>
            </div>
          </li>); })}
      </ul>
      <div className="mt-2 flex gap-1.5">
        <select value={genre} onChange={(e) => setGenre(e.target.value)} className={champ} aria-label="Partie à ajouter">{GENRES.map(([g, l]) => <option key={g} value={g}>{l}</option>)}</select>
        <button type="button" className={cx(btn, "shrink-0")} disabled={occupe} onClick={async () => { const inv = await inventaire("accueil"); const op = M.opAjouterPartie(genre, { inv: inv ?? { page: "accueil", theme: null, images: [] }, site: contexteSite() }); if (op) geste([op], `Partie « ${GENRES.find((x) => x[0] === genre)[1]} » ajoutée`, genre, { recharge: true }); }}>Ajouter</button>
      </div>

      {faq && <>
        <p className={titre}>Ajouter une question</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="La question" className={champ} aria-label="Question" />
        <textarea value={r} onChange={(e) => setR(e.target.value)} placeholder="La réponse" rows={2} className={cx(champ, "mt-1.5")} aria-label="Réponse" />
        <button type="button" className={cx(btn, "mt-1.5")} disabled={occupe || !q.trim() || !r.trim()} onClick={() => { geste([M.opQuestion("accueil", faq.id, q.trim(), r.trim(), null)], `Question « ${q.trim().slice(0, 40)} » ajoutée`, faq.id, { recharge: true }); setQ(""); setR(""); }}>Ajouter la question</button>
      </>}

      <p className={titre}>Pages</p>
      <ul className="space-y-1.5">
        {pages.map((p, i) => (
          <li key={p.slug} className="rounded-lg border border-line px-2.5 py-2">
            <div className="flex gap-1.5"><input value={renomme[p.slug] ?? p.titre} onChange={(e) => setRenomme({ ...renomme, [p.slug]: e.target.value })} className={champ} aria-label={`Titre de la page ${p.titre}`} />
              {(renomme[p.slug] ?? p.titre).trim() !== p.titre && <button type="button" className={cx(btn, "shrink-0")} disabled={occupe} onClick={() => geste([M.opPageRenommer(p.slug, renomme[p.slug].trim())], `Page « ${p.titre} » renommée`, p.slug, { recharge: true })}>OK</button>}</div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              <button type="button" className={btn} disabled={occupe || i === 0} onClick={() => geste([M.opPageDeplacer(p.slug, pages[i - 1].slug, "avant")], `Page « ${p.titre} » montée`, p.slug, { recharge: true })}>↑</button>
              <button type="button" className={btn} disabled={occupe || i === pages.length - 1} onClick={() => geste([M.opPageDeplacer(p.slug, pages[i + 1].slug, "apres")], `Page « ${p.titre} » descendue`, p.slug, { recharge: true })}>↓</button>
              <button type="button" className={btn} disabled={occupe} onClick={() => geste([p.menu === false ? M.opMenuAjouterPage(p.slug) : M.opMenuRetirer(p.slug)], `Page « ${p.titre} » ${p.menu === false ? "ajoutée au" : "retirée du"} menu`, p.slug, { recharge: true })}>{p.menu === false ? "+ Menu" : "Retirer du menu"}</button>
              <button type="button" className={btn} disabled={occupe} onClick={() => geste([M.opPageDupliquer(p.slug)], `Page « ${p.titre} » dupliquée`, p.slug, { recharge: true })}>Dupliquer</button>
              <button type="button" className={btn} disabled={occupe} onClick={() => { if (window.confirm(`Supprimer la page « ${p.titre} » ? Les liens qui y mènent seront retirés. Tu pourras l'annuler depuis l'historique.`)) geste([{ ...M.opPageSupprimer(p.slug), liens: "retirer" }], `Page « ${p.titre} » supprimée`, p.slug, { recharge: true }); }}>Supprimer</button>
            </div>
          </li>))}
      </ul>
      <div className="mt-2 flex gap-1.5"><input value={nouvellePage} onChange={(e) => setNouvellePage(e.target.value)} placeholder="Nouvelle page (ex. Tarifs)" className={champ} aria-label="Titre de la nouvelle page" />
        <button type="button" className={cx(btn, "shrink-0")} disabled={occupe || nouvellePage.trim().length < 2} onClick={() => { geste([M.opPageAjouter(nouvellePage.trim(), true)], `Page « ${nouvellePage.trim()} » ajoutée`, "page", { recharge: true }); setNouvellePage(""); }}>Ajouter</button></div>

      <p className={titre}>Formulaire de contact</p>
      <label className="flex items-center gap-2 text-[13px] text-ink-soft"><input type="checkbox" checked={!(F.sans ?? []).includes("telephone")} disabled={occupe}
        onChange={(e) => geste([M.opFormulaire(e.target.checked ? { avec: ["telephone"] } : { sans: ["telephone"] })], e.target.checked ? "Champ téléphone remis" : "Champ téléphone retiré", "formulaire", { recharge: true })} />Demander le téléphone</label>
      <div className="mt-1.5 flex gap-1.5"><input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="Adresse qui reçoit les demandes" className={champ} aria-label="Adresse e-mail qui reçoit les demandes" />
        {dest.trim() !== (F.destinataire ?? "") && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dest.trim()) && <button type="button" className={cx(btn, "shrink-0")} disabled={occupe} onClick={() => geste([M.opFormulaire({ destinataire: dest.trim().toLowerCase() })], `Demandes envoyées à ${dest.trim()}`, "formulaire", { recharge: true })}>OK</button>}</div>
      <div className="mt-1.5 flex gap-1.5"><input value={merci} onChange={(e) => setMerci(e.target.value)} placeholder="Message après l'envoi" className={champ} aria-label="Message affiché après l'envoi" />
        {merci.trim() !== (F.merci ?? "") && merci.trim() && <button type="button" className={cx(btn, "shrink-0")} disabled={occupe} onClick={() => geste([M.opFormulaire({ merci: merci.trim().slice(0, 240) })], "Message après l'envoi changé", "formulaire", { recharge: true })}>OK</button>}</div>

      <p className={titre}>Tous les boutons</p>
      <div className="flex items-center gap-1.5">
        <input type="color" value={boutons} onChange={(e) => setBoutons(e.target.value)} aria-label="Couleur de fond de tous les boutons" className="h-8 w-10 rounded border border-line" />
        <button type="button" className={btn} disabled={occupe} onClick={() => geste([M.opStyleGlobal("boutons", { fond: boutons }, null, "tout")], `Tous les boutons en ${boutons}`, "boutons", { recharge: true })}>Appliquer le fond</button>
        <button type="button" className={btn} disabled={occupe} onClick={() => geste([M.opStyleGlobal("boutons", { arrondi: 999 }, null, "tout")], "Tous les boutons arrondis", "boutons", { recharge: true })}>Arrondis</button>
        <button type="button" className={btn} disabled={occupe} onClick={() => geste([M.opStyleGlobal("boutons", { arrondi: 0 }, null, "tout")], "Tous les boutons carrés", "boutons", { recharge: true })}>Carrés</button>
      </div>
    </div>
  );
}

const quand = (at) => { try { const d = new Date(at), h = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); return d.toDateString() === new Date().toDateString() ? h : `${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} ${h}`; } catch (_) { return ""; } };

/** L'historique du site : chaque action, la plus récente en haut, avec « Annuler » (ou « Rétablir » pour une annulation) */
export function PanneauHistorique({ supabase, appId, version, annulerOperation, occupe }) {
  const [L, setL] = useState(null), [msg, setMsg] = useState(null);
  useEffect(() => { let vivant = true; supabase.from("saas_app_operations").select("id, resume, auteur, at, annule").eq("app_id", appId).order("id", { ascending: false }).limit(60)
    .then(({ data, error }) => { if (vivant) setL(error ? [] : data ?? []); }); return () => { vivant = false; }; }, [supabase, appId, version]);
  if (L === null) return <p className="text-[13px] text-ink-faint">Chargement de l'historique…</p>;
  if (!L.length) return <p className="text-[13px] text-ink-faint">Aucune action pour l'instant. Chaque modification, faite à la main ou avec Mingoo, apparaîtra ici et pourra être annulée seule.</p>;
  const annulees = new Set(L.filter((x) => x.annule).map((x) => x.annule));
  return (
    <div>
      {msg && <div className="mb-3 rounded-lg border border-[#E7C98B] bg-[#FFF8E8] px-3 py-2 text-[12.5px] text-[#7A5600]">{msg.texte}
        {msg.suivantes?.length > 0 && <ul className="mt-1.5 list-disc pl-4">{msg.suivantes.map((x) => <li key={x.id}>{x.resume}</li>)}</ul>}</div>}
      <ul className="space-y-1.5">
        {L.map((x) => { const faite = annulees.has(x.id); return (
          <li key={x.id} className={cx("flex items-start gap-2 rounded-lg border border-line px-2.5 py-2", faite && "opacity-55")}>
            <div className="min-w-0 flex-1">
              <p className={cx("text-[13px] text-ink", faite && "line-through")}>{x.resume}</p>
              <p className="text-[11.5px] text-ink-faint">{x.auteur === "mingoo" ? "Mingoo" : "Toi"} · {quand(x.at)}{faite ? " · annulée" : ""}</p>
            </div>
            {!faite && <button type="button" className={btn} disabled={occupe} onClick={async () => { setMsg(null); const r = await annulerOperation(x.id); if (r?.conflit) setMsg({ texte: r.message, suivantes: r.suivantes }); }}>{x.annule ? "Rétablir" : "Annuler"}</button>}
          </li>); })}
      </ul>
    </div>
  );
}

/** Studio (10 déc. 2026) : pages du site et sections de la page affichée, comme les calques d'un outil de design.
 *  Un clic sur une page l'affiche dans le canevas ; un clic sur une section la sélectionne ; l'œil la masque ou l'affiche. */
const IC = {
  maison: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", page: "M6 3h8l4 4v14H6zM14 3v4h4", tete: "M3 5h18v5H3zM3 14h18M3 18h12",
  pied: "M3 19h18v-5H3zM3 6h18M3 10h12", bloc: "M4 4h16v16H4zM4 10h16M10 10v10", oeil: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  oeilFerme: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6", plus: "M12 5v14M5 12h14",
};
const Ic = ({ d, className = "h-[15px] w-[15px]" }) => <svg viewBox="0 0 24 24" className={cx("shrink-0", className)} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const ligne = (actif) => cx("group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-left text-[13px] transition", actif ? "bg-[#1765E8]/15 text-ink ring-1 ring-[#1765E8]/60" : "text-ink-soft hover:bg-black/[.04] hover:text-ink");

export function PanneauNavigation({ spec, geste, inventaire, contexteSite, occupe, pageActive, allerPage, choisirSection, sectionChoisie }) {
  const s = spec?.site ?? {}, pages = (s.pages ?? []).filter((p) => p?.slug);
  const [ajoutPage, setAjoutPage] = useState(null), [ajoutSection, setAjoutSection] = useState(false);
  const page = pages.find((p) => p.slug === pageActive), accueil = !page;
  const sections = accueil ? s.page?.sections ?? [] : [...(s.page?.sections ?? []).filter((x) => x.id === "nav"), ...(page.sections ?? []), ...(s.page?.sections ?? []).filter((x) => /^\s*<footer\b/i.test(x.html ?? ""))];
  const tete = (x) => x.id === "nav" || /^\s*<header\b/i.test(x.html ?? ""), pied = (x) => /^\s*<footer\b/i.test(x.html ?? "");
  const nomSection = (x) => (tete(x) ? "En-tête" : pied(x) ? "Pied de page" : titreDe(x.html, x.id));
  const slugPage = accueil ? "accueil" : page.slug;
  return (
    <div className="pb-2">
      <p className="mb-1.5 px-1 text-[12.5px] font-semibold text-ink">Pages du site</p>
      <div className="space-y-0.5">
        <button type="button" onClick={() => allerPage("accueil")} className={ligne(accueil)}><Ic d={IC.maison} /><span className="flex-1 truncate">Accueil</span></button>
        {pages.map((p) => <button key={p.slug} type="button" onClick={() => allerPage(p.slug)} className={ligne(p.slug === pageActive)}><Ic d={IC.page} /><span className="flex-1 truncate">{p.titre || p.slug}</span>{p.menu === false && <span className="text-[10.5px] text-ink-faint">hors menu</span>}</button>)}
      </div>
      {ajoutPage === null
        ? <button type="button" disabled={occupe} onClick={() => setAjoutPage("")} className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white py-2 text-[12.5px] font-semibold text-ink-soft hover:text-ink disabled:opacity-40"><Ic d={IC.plus} className="h-3.5 w-3.5" />Ajouter une page</button>
        : <form className="mt-1.5 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); const t = ajoutPage.trim(); if (t) geste([M.opPageAjouter(t)], `Page « ${t} » ajoutée`, "pages", { recharge: true }); setAjoutPage(null); }}>
            <input autoFocus value={ajoutPage} onChange={(e) => setAjoutPage(e.target.value)} placeholder="Nom de la page" className={champ} />
            <button type="submit" className={cx(btn, "shrink-0")}>OK</button><button type="button" onClick={() => setAjoutPage(null)} className={cx(btn, "shrink-0")}>×</button></form>}

      <p className="mb-1.5 mt-5 px-1 text-[12.5px] font-semibold text-ink">Sections de la page</p>
      <div className="space-y-0.5">
        {sections.map((x) => { const bord = tete(x) || pied(x), t = nomSection(x); return (
          <div key={x.id} className={cx(ligne(sectionChoisie === x.id), x.cache && "opacity-50")}>
            <button type="button" onClick={() => choisirSection(x.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left"><Ic d={tete(x) ? IC.tete : pied(x) ? IC.pied : IC.bloc} /><span className="truncate">{t}</span></button>
            {!bord && <button type="button" disabled={occupe} title={x.cache ? "Afficher la section" : "Masquer la section"} aria-label={x.cache ? `Afficher ${t}` : `Masquer ${t}`}
              onClick={() => geste([M.opPartie(x.cache ? "afficher" : "masquer", x.id, slugPage)], `Section « ${t} » ${x.cache ? "affichée" : "masquée"}`, x.id, { recharge: true })}
              className="grid h-6 w-6 place-items-center rounded-md text-ink-faint hover:text-ink disabled:opacity-40"><Ic d={x.cache ? IC.oeilFerme : IC.oeil} /></button>}
          </div>); })}
      </div>
      {!ajoutSection
        ? <button type="button" disabled={occupe} onClick={() => setAjoutSection(true)} className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white py-2 text-[12.5px] font-semibold text-ink-soft hover:text-ink disabled:opacity-40"><Ic d={IC.plus} className="h-3.5 w-3.5" />Ajouter une section</button>
        : <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {GENRES.map(([g, l]) => <button key={g} type="button" disabled={occupe} className={btn} onClick={async () => { setAjoutSection(false); const inv = await inventaire(slugPage); const op = M.opAjouterPartie(g, { inv: inv ?? { page: slugPage, theme: null, images: [] }, site: contexteSite() }); if (op) geste([op], `Section « ${l} » ajoutée`, g, { recharge: true }); }}>{l}</button>)}
            <button type="button" onClick={() => setAjoutSection(false)} className={cx(btn, "col-span-2")}>Annuler</button>
          </div>}
    </div>
  );
}

/** Studio : l'historique en bandeau sous le canevas, les actions les plus récentes à gauche */
export function BandeauHistorique({ supabase, appId, version, annulerOperation, occupe, ouvrir }) {
  const [L, setL] = useState([]), [msg, setMsg] = useState(null);
  useEffect(() => { let vivant = true; supabase.from("saas_app_operations").select("id, resume, auteur, at, annule").eq("app_id", appId).order("id", { ascending: false }).limit(12)
    .then(({ data }) => { if (vivant) setL(data ?? []); }); return () => { vivant = false; }; }, [supabase, appId, version]);
  const annulees = new Set(L.filter((x) => x.annule).map((x) => x.annule));
  return (
    <div className="flex min-w-0 items-center gap-2">
      <button type="button" onClick={ouvrir} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] font-semibold text-ink"><Ic d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2" className="h-3.5 w-3.5" />Historique</button>
      {msg && <p className="shrink-0 rounded-md bg-[#FFF8E8] px-2 py-1 text-[11.5px] text-[#7A5600]">{msg}</p>}
      <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {!L.length && <p className="px-2 text-[12px] text-ink-faint">Chaque modification apparaîtra ici, annulable seule.</p>}
        {L.map((x) => { const faite = annulees.has(x.id); return (
          <div key={x.id} className={cx("group flex max-w-[260px] shrink-0 items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5", faite && "opacity-50")}>
            <span className={cx("h-2 w-2 shrink-0 rounded-full", x.auteur === "mingoo" ? "bg-[#1765E8]" : "bg-[#D9F96B]")} />
            <div className="min-w-0"><p className={cx("truncate text-[12px] text-ink", faite && "line-through")}>{x.resume}</p><p className="text-[10.5px] text-ink-faint">{quand(x.at)} · {x.auteur === "mingoo" ? "par Mingoo" : "par toi"}</p></div>
            {!faite && <button type="button" disabled={occupe} onClick={async () => { setMsg(null); const r = await annulerOperation(x.id); if (r?.conflit) setMsg("Une action plus récente touche le même élément : ouvre l'historique."); }}
              className="hidden shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-ink-soft hover:bg-black/5 hover:text-ink group-hover:block disabled:opacity-40">{x.annule ? "Rétablir" : "Annuler"}</button>}
          </div>); })}
      </div>
    </div>
  );
}
