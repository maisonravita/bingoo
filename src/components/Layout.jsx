import { scopeFor } from "../lib/briefExplorer.js";
import { transfer } from "../lib/transfertV3.js";
import { LANGUES, langueActuelle, choisirLangue, chargerTraducteur } from "../lib/langue";
import { CompteModal, MotDePasseManquant, demanderCompte, estInvite, deconnecter } from "../lib/invite";
import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { cx } from "../lib/utils";
import { LegalLinks } from "../pages/Legal";
import Logo from "./Logo";
import { MODULES_BINGOO } from "./ModulesBingoo";
import { useToast } from "./ui";
import Feedback from "./Feedback";
import Assistance from "./Assistance";

const ICONS = {
  rocket: <><path d="M12 16l-4-4c1-5 5-9 12-9 0 7-4 11-8 13z"/><path d="M8 12H4l-1 5 5-1M12 16v4l5-1 1-5"/><circle cx="15.5" cy="8.5" r="1.5"/></>,
  shop: <><rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></>,
  today: <path d="M4 12h3l3-7 4 14 3-7h3" />,
  phone: <><rect x="6.5" y="3" width="11" height="18" rx="2.5" /><path d="M11 17.5h2" /></>,
  heart: <path d="M12 20s-7-4.4-8.7-8.7C2.1 8.1 4.2 5 7.3 5c1.9 0 3.4 1 4.7 2.8C13.3 6 14.8 5 16.7 5c3.1 0 5.2 3.1 4 6.3C19 15.6 12 20 12 20z" />,
  shield: <><path d="M12 3 5 6v5.5c0 4.2 2.9 7.6 7 9.5 4.1-1.9 7-5.3 7-9.5V6z" /><path d="m9 12 2 2 4-4" /></>,
  check: <><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  inbox: <><path d="M3.5 13.5 6 5h12l2.5 8.5V19H3.5z" /><path d="M3.5 13.5H9l1 2h4l1-2h5.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  home: <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />,
  pulse: <path d="M3 12h4l2.5-6 5 12 2.5-6H21" />,
  list: <><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  li: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 10.5V16M8 7.8v.01M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.4-2.6s2.1 1 2.1 2.6V16" /></>,
  cal: <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  doc: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 13h6M9 17h6" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12" /><circle cx="12" cy="12" r="3" /></>,
  cog: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></>,
  bot: <><rect x="4" y="7" width="16" height="12" rx="3" /><path d="M12 3v4M9 12v1.5M15 12v1.5M2 13h2M20 13h2" /></>,
  share: <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  plug: <><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0z" /><path d="M12 17v4" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><circle cx="17" cy="9" r="2.5" /><path d="M16 14.2a5 5 0 0 1 5.5 5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  card: <><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6 15h4" /></>,
  niche: <path d="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11a1 1 0 1 0 1 1M13 11l7-7M17 4h3v3" />,
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />,
  flag: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  send: <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />,
  mega: <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3 3 0 0 1 0 6" />,
  funnel: <path d="M3 4h18l-7 8v6l-4 2v-8z" />,
  radar: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><path d="M12 12l6-6" /></>,
  town: <><path d="M3 21h18" /><path d="M5 21V10l4-3 4 3v11" /><path d="M13 21V6l3-2 3 2v15" /><path d="M8 13h2M8 17h2M15.5 10h1M15.5 14h1" /></>,
  tiktok: <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.6" />,
  side: <><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="M9.5 4.5v15" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  video: <><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="m16 10.5 5-3v9l-5-3" /></>,
  coins: <><ellipse cx="9" cy="7" rx="5.5" ry="2.5" /><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V7" /><path d="M9.5 16.4c.9.6 2.4 1.1 4.5 1.1 3 0 5.5-1.1 5.5-2.5v-4c0-1.2-1.6-2.1-3.9-2.4" /></>,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8v.01" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  logout: <><path d="M10 4H5v16h5" /><path d="m14 8 4 4-4 4M18 12H9" /></>,
  more: <><circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" /></>,
};
export const Icon = ({ name, className = "w-5 h-5" }) => <svg viewBox="0 0 24 24" className={cx(className, "shrink-0")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONS[name]}</svg>;

function WsSwitch({ ws, list, select, className }) {
  if (!list || list.length < 2) return null;
  return (
    <label className={cx("block", className)}>
      <span className="sr-only">Changer d'espace</span>
      <select value={ws.id} onChange={(e) => { select(e.target.value); window.scrollTo(0, 0); }}
        className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold text-ink truncate">
        {list.map((w) => <option key={w.id} value={w.id}>{w.profile?.nom && w.name !== w.profile.nom ? `${w.name} · ${w.profile.nom}` : w.name || w.profile?.nom || "Mon entreprise"}</option>)}
      </select>
    </label>
  );
}

// ---------------------------------------------------------------- Bingoo! : barre latérale fixe + barre du haut (nouveau projet, compte et crédits)
const FORMULE = { site: "Site", explorer_pro: "Essentiel", lancer_pro: "Pro", video: "Vidéo", business: "Lancer à plusieurs", fondateur: "Fondateur", explorer: "Trouver", essai: "Free", student: "Student Entrepreneur", entrepreneur: "Entrepreneur", biz: "Business", max: "Max" };
const DUREE_F = { mois: "1 mois", trimestre: "3 mois", an: "12 mois" };
function useCredits(ws, invite) {
  const loc = useLocation();
  const [c, setC] = useState(null);
  const [maj, setMaj] = useState(0);
  // Une dépense de crédits (vidéo, modification…) prévient la barre latérale pour que le solde affiché suive
  useEffect(() => { const f = () => setMaj((n) => n + 1); window.addEventListener("bingoo-credits", f); return () => window.removeEventListener("bingoo-credits", f); }, []);
  useEffect(() => { if (!invite) Promise.all([fn("r/credits", { workspace_id: ws.id }), fn("r/limites", { workspace_id: ws.id }).catch(() => null)]).then(([cr, li]) => setC({ ...cr, limites: li })).catch(() => {}); }, [ws.id, invite, loc.pathname, maj]);
  return c;
}
// Ce mois-ci, toujours sous les yeux : projets, modifications par l'IA, vidéos et crédits. Au bout d'une limite, le bouton
// pour passer à l'offre du dessus (ou recharger des crédits quand on est déjà sur Pro).
const NOM_OFFRE = { essai: "Free", explorer_pro: "Essentiel", lancer_pro: "Pro", fondateur: "Fondateur", business: "Lancer à plusieurs", site: "Site", video: "Vidéo", explorer: "Trouver", student: "Student Entrepreneur", entrepreneur: "Entrepreneur", biz: "Business", max: "Max" };
function Compteurs({ credits, plan }) {
  const li = credits?.limites;
  const lignes = li ? [["Projets", li.projets], ["Modifications par Bingoo!", li.mois?.modifier], ["Vidéos", li.mois?.videos]].filter(([, x]) => x && x.max > 0) : [];
  const plein = lignes.some(([, x]) => x.utilise >= x.max);
  const haut = ["lancer_pro", "fondateur", "business", "max"].includes(plan ?? "");
  return (
    <div className="mb-2 rounded-xl bg-white px-3 py-2.5 shadow-[0_1px_0_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.04)]">
      <div className="flex items-center justify-between text-[12px]"><span className="font-semibold text-[#1A1A1A]">Ce mois-ci</span><span className="rounded-full bg-[#F1F1F1] px-1.5 py-px text-[11px] font-semibold text-[#616161]">{NOM_OFFRE[plan ?? "essai"] ?? "Offre"}</span></div>
      {lignes.map(([l, x]) => (
        <div key={l} className="mt-1.5">
          <div className="flex justify-between text-[11.5px] text-[#616161]"><span>{l}</span><span className={cx("tnum font-semibold", x.utilise >= x.max ? "text-[#B42318]" : "text-[#1A1A1A]")}>{x.utilise} sur {x.max}</span></div>
          <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-[#EBEBEB]"><div className={cx("h-full rounded-full transition-all duration-700", x.utilise >= x.max ? "bg-[#B42318]" : "bg-[#1765E8]")} style={{ width: `${Math.min(100, Math.round((x.utilise / Math.max(1, x.max)) * 100))}%` }} /></div>
        </div>
      ))}
      <NavLink to="/abonnement#credits" className="mt-1.5 flex justify-between text-[11.5px] text-[#616161] hover:text-[#1A1A1A]"><span>Crédits</span><span className="tnum font-semibold text-[#1A1A1A]">{credits ? credits.solde : "…"}</span></NavLink>
      {(plein || (plan ?? "essai") === "essai") && (haut
        ? <NavLink to="/abonnement#credits" className="mt-2 block rounded-lg bg-[#1A1A1A] py-1.5 text-center text-[12.5px] font-semibold text-white hover:bg-[#333]">Acheter des crédits</NavLink>
        : <NavLink to="/abonnement" className="mt-2 block rounded-lg bg-[#1765E8] py-1.5 text-center text-[12.5px] font-semibold text-white hover:brightness-110">{(plan ?? "essai") === "essai" ? "Voir les offres" : "Passer à l'offre du dessus"}</NavLink>)}
    </div>
  );
}
// L'avatar entouré de l'anneau des crédits restants
function Anneau({ pct, lettre, size = 42 }) {
  const r = 19, L = 2 * Math.PI * r;
  return (
    <span className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="22" cy="22" r={r} fill="none" stroke="#E7E5E0" strokeWidth="3" />
        {pct != null && <circle cx="22" cy="22" r={r} fill="none" stroke={pct < 15 ? "#DC2626" : "#1765E8"} strokeWidth="3" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - Math.max(0.02, pct / 100))} className="transition-all duration-700" />}
      </svg>
      <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-ink text-[13px] font-bold text-white">{lettre}</span>
    </span>
  );
}
function MenuCompte({ ws, list, select, credits, invite, isAdmin, onAvis, onClose, place = "haut" }) {
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const k = (e) => e.key === "Escape" && onClose();
    setTimeout(() => document.addEventListener("pointerdown", h)); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("pointerdown", h); document.removeEventListener("keydown", k); };
  }, [onClose]);
  const L = ({ to, children }) => <NavLink to={to} onClick={onClose} className="block rounded-lg px-3 py-2 text-[14.5px] hover:bg-paper">{children}</NavLink>;
  return (
    <div ref={ref} className={cx("absolute z-50 w-[330px] max-w-[calc(100vw-24px)]", place === "bas" ? "bottom-[calc(100%+8px)] left-0" : "right-0 top-[calc(100%+10px)]")} data-menu-compte><div className="rounded-2xl border border-line bg-white p-2 shadow-[0_24px_60px_-20px_rgba(15,23,42,.35)] rise">
      {!invite && (
        <div className="rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-semibold"><Icon name="coins" className="w-[18px] h-[18px]" />Solde</p>
            <NavLink to="/abonnement#credits" onClick={onClose} className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-ink/85">Recharger</NavLink>
          </div>
          <div className="mt-2.5 space-y-1 text-[14px]">
            <p className="flex justify-between text-ink-soft"><span>Total</span><b className="text-ink tnum">{credits ? `${credits.total ?? 0} crédits` : "…"}</b></p>
            <p className="flex justify-between text-ink-soft"><span>Restant</span><b className="text-ink tnum">{credits ? credits.solde : "…"}</b></p>
          </div>
        </div>
      )}
      <div className="mt-2 rounded-xl border border-line p-3.5">
        <p className="text-[12.5px] text-ink-faint">Espace actuel</p>
        {list?.length > 1 ? <WsSwitch ws={ws} list={list} select={select} className="mt-1" /> : <p className="mt-0.5 font-semibold truncate">{ws.profile?.nom || ws.name || "Mon espace"}</p>}
        <p className="text-[13px] text-ink-soft">{invite ? "Sans compte" : `Formule ${FORMULE[ws.plan] ?? ws.plan}${(ws.plan === "explorer_pro" || ws.plan === "lancer_pro") && ws.periode ? ` · ${DUREE_F[ws.periode] ?? ""}` : ""}`}</p>
      </div>
      <div className="mt-1.5 py-1">
        {!invite && <><L to="/explorer/reglages-saas">Réglages du projet</L><L to="/reglages">Paramètres</L><L to="/abonnement">Abonnement</L><L to="/abonnement#credits">Acheter des crédits</L>
          {["business", "fondateur", "biz", "max"].includes(ws.plan) && <L to="/equipe">Équipe</L>}{isAdmin && <L to="/admin">Administration</L>}</>}
        <label className="flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-[14.5px] hover:bg-paper">Langue
          <select aria-label="Langue du site" value={langueActuelle()} onChange={(e) => choisirLangue(e.target.value)} className="rounded-md border border-line bg-white px-2 py-1 text-[13px]">{LANGUES.map(([code, nom]) => <option key={code} value={code}>{nom}</option>)}</select>
        </label>
      </div>
      <div className="border-t border-line py-1.5">
        <L to="/aide">Aide</L>
        <button onClick={() => { onClose(); onAvis(); }} className="block w-full rounded-lg px-3 py-2 text-left text-[14.5px] hover:bg-paper">Donner mon avis</button>
        <L to="/conditions">Conditions et confidentialité</L>
      </div>
      <div className="border-t border-line pt-1.5">
        {invite
          ? <button onClick={() => { onClose(); demanderCompte("Garde tes résultats et reviens quand tu veux."); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14.5px] font-semibold text-accent-dark hover:bg-paper">Créer mon compte</button>
          : <button onClick={deconnecter} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14.5px] hover:bg-paper"><Icon name="logout" className="w-[18px] h-[18px]" />Se déconnecter</button>}
      </div>
    </div></div>
  );
}

// Conversations récentes avec Mingoo, dans la barre latérale (comme « Récents » dans ChatGPT).
// Lu directement en base (RLS : seulement les conversations du membre dans cet espace).
function Recents({ ws, onNav }) {
  const loc = useLocation(), nav = useNavigate();
  const [liste, setListe] = useState(null), [archives, setArchives] = useState(false), [menu, setMenu] = useState(null), [renomme, setRenomme] = useState(null);
  const actuelle = new URLSearchParams(loc.search).get("c");
  const charger = useCallback(() => {
    supabase.from("mingoo_conversations_v1").select("id, title, updated_at, archived").eq("workspace_id", ws.id).eq("archived", archives).order("updated_at", { ascending: false }).limit(60)
      .then(({ data, error }) => setListe(error ? [] : data ?? []));
  }, [ws.id, archives]);
  useEffect(() => { charger(); const f = () => charger(); window.addEventListener("bingoo-conversations", f); return () => window.removeEventListener("bingoo-conversations", f); }, [charger]);
  useEffect(() => { if (!menu) return; const f = (e) => { if (!e.target.closest?.("[data-menu-conv]")) setMenu(null); }; document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f); }, [menu]);
  const action = async (c, quoi) => {
    setMenu(null);
    if (quoi === "archiver") await supabase.from("mingoo_conversations_v1").update({ archived: !c.archived }).eq("id", c.id);
    if (quoi === "supprimer") await supabase.from("mingoo_conversations_v1").delete().eq("id", c.id);
    if (actuelle === c.id) nav("/explorer/mingoo");
    charger();
  };
  const renommer = async (c, t) => { setRenomme(null); const v = t.trim().slice(0, 120); if (v && v !== c.title) { await supabase.from("mingoo_conversations_v1").update({ title: v }).eq("id", c.id); charger(); } };
  return (
    <div className="mt-5">
      <div className="mb-1 flex items-center justify-between px-2.5"><p className="text-[13px] font-medium text-[#8F8F8F]">{archives ? "Archives" : "Récents"}</p>
        <button onClick={() => setArchives(!archives)} className="text-[12px] text-[#8F8F8F] hover:text-[#0D0D0D]">{archives ? "Récents" : "Archives"}</button></div>
      {liste === null ? null : !liste.length ? <p className="px-2.5 py-1 text-[13px] text-[#8F8F8F]">{archives ? "Aucune archive" : "Tes conversations apparaîtront ici"}</p>
        : <div className="flex flex-col">{liste.map((c) => (
          <div key={c.id} className={cx("group relative flex items-center rounded-lg", actuelle === c.id ? "bg-[#E3ECF8]" : "hover:bg-[#E6EEF8]")}>
            {renomme === c.id
              ? <input autoFocus defaultValue={c.title} aria-label="Nom de la conversation" onBlur={(e) => renommer(c, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setRenomme(null); }} className="m-1 min-w-0 flex-1 rounded-md border border-[#D0D0D0] bg-white px-2 py-1 text-[14px] outline-none" />
              : <NavLink to={`/explorer/mingoo?c=${c.id}`} onClick={onNav} title={c.title} className="min-w-0 flex-1 truncate px-2.5 py-2 text-[14px] text-[#0D0D0D]">{c.title}</NavLink>}
            {renomme !== c.id && <button data-menu-conv onClick={() => setMenu(menu === c.id ? null : c.id)} aria-label={`Options de ${c.title}`} className={cx("mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-md text-[#5D5D5D] hover:bg-[#DDDDDD] focus:opacity-100", menu === c.id ? "opacity-100" : "opacity-0 group-hover:opacity-100")}><Icon name="more" className="h-4 w-4" /></button>}
            {menu === c.id && <div data-menu-conv className="absolute right-0 top-9 z-50 w-44 rounded-xl border border-[#E5E5E5] bg-white p-1.5 text-[14px] shadow-[0_12px_32px_-8px_rgba(0,0,0,.18)]">
              <button onClick={() => { setMenu(null); setRenomme(c.id); }} className="block w-full rounded-lg px-2.5 py-2 text-left hover:bg-[#F3F3F3]">Renommer</button>
              <button onClick={() => action(c, "archiver")} className="block w-full rounded-lg px-2.5 py-2 text-left hover:bg-[#F3F3F3]">{c.archived ? "Désarchiver" : "Archiver"}</button>
              <button onClick={() => action(c, "supprimer")} className="block w-full rounded-lg px-2.5 py-2 text-left text-[#D92D20] hover:bg-[#FEF3F2]">Supprimer</button>
            </div>}
          </div>
        ))}</div>}
    </div>
  );
}

// Ctrl/Cmd + K (13 déc. 2026) : ouvrir n'importe quel écran, demander à Mingoo, ou retrouver une conversation (titres et messages).
// Clavier : flèches pour choisir, Entrée pour ouvrir, Échap pour fermer.
const ECRANS = [
  ...MODULES_BINGOO.map(m=>[m.label,m.to,m.icon,m.description]),
  ["Bureau", "/explorer/bureau", "home", "accueil mon entreprise centre de controle"], ["Mingoo", "/explorer/mingoo", "chat", "conversation discuter"],
  ["Mes projets", "/explorer/projets", "home", "sites saas apps blogs"], ["Vidéo", "/explorer/motion", "plus", "motion design film"],
  ["Modèles", "/explorer/modeles", "plus", "maquettes themes"], ["Mon activité", "/explorer/activite", "pulse", "missions prospects bilan"],
  ["Intégrations", "/explorer/integrations", "plus", "gmail outlook boite mail connecteurs zapier slack"], ["Abonnement", "/abonnement", "plus", "offre prix credits"],
  ["Réglages", "/reglages", "plus", "compte profil mot de passe"],
];
const sansAccent = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function Recherche({ ws, onClose }) {
  const { session } = useWs();
  const toast = useToast();
  const nav = useNavigate();
  const [q, setQ] = useState(""), [res, setRes] = useState(null), [sel, setSel] = useState(0);
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => {
    const t = q.trim(); setSel(0); if (t.length < 2) { setRes(null); return; }
    const h = setTimeout(() => supabase.rpc("mingoo_search_v1", { ws: ws.id, q: t }).then(({ data }) => setRes(data ?? [])), 220);
    return () => clearTimeout(h);
  }, [q, ws.id]);
  const ouvrir = (to) => { onClose(); nav(to); };
  const t = sansAccent(q.trim());
  const ecrans = ECRANS.filter(([n, , , mots]) => !t || sansAccent(`${n} ${mots}`).includes(t));
  const items = [
    ...ecrans.map(([n, to, ic]) => ({ cle: to, icone: ic, titre: n, sous: "Écran", aller: () => ouvrir(to) })),
    ...(q.trim().length >= 3 ? [{ cle: "mingoo", icone: "chat", titre: `Demander à Mingoo : « ${q.trim().slice(0, 80)} »`, aller: () => { if (transfer(nav, toast, scopeFor(ws.id, session?.user?.id), "chat", { texte: q.trim() })) onClose(); } }] : []),
    ...(!t ? [{ cle: "nouvelle", icone: "plus", titre: "Nouvelle conversation", aller: () => ouvrir("/explorer/mingoo") }] : []),
    ...(res ?? []).map((c) => ({ cle: c.id, icone: "chat", titre: c.title, sous: c.extrait, aller: () => ouvrir(`/explorer/mingoo?c=${c.id}`) })),
  ];
  const clavier = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((x) => Math.min(items.length - 1, x + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((x) => Math.max(0, x - 1)); }
    else if (e.key === "Enter" && items[sel]) { e.preventDefault(); items[sel].aller(); }
  };
  return (
    <div className="fixed inset-0 z-[60] grid place-items-start justify-center bg-black/20 px-3 pt-[12vh]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label="Rechercher et ouvrir" className="w-full max-w-[640px] overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white shadow-[0_24px_64px_-12px_rgba(0,0,0,.25)]">
        <div className="flex items-center gap-2 border-b border-[#EDEDED] px-4"><Icon name="search" className="h-5 w-5 text-[#8F8F8F]" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={clavier} placeholder="Ouvrir un écran, demander à Mingoo, retrouver une conversation…" aria-label="Rechercher" className="h-14 flex-1 bg-transparent text-[16px] outline-none focus-visible:outline-none" />
          <kbd className="hidden rounded-md border border-[#E5E5E5] px-1.5 py-0.5 text-[12px] text-[#8F8F8F] sm:block">Échap</kbd>
          <button onClick={onClose} aria-label="Fermer" className="grid h-8 w-8 place-items-center rounded-lg text-[#5D5D5D] hover:bg-[#F3F3F3]">✕</button></div>
        <div className="max-h-[56vh] overflow-y-auto p-2" role="listbox">
          {items.map((it, k) => (
            <button key={it.cle} role="option" aria-selected={k === sel} onMouseEnter={() => setSel(k)} onClick={it.aller} className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ${k === sel ? "bg-[#F0F4FA]" : "hover:bg-[#F3F3F3]"}`}>
              <Icon name={it.icone} className="mt-0.5 h-[18px] w-[18px] text-[#5D5D5D]" />
              <span className="min-w-0 flex-1"><span className="block truncate text-[15px] text-[#0D0D0D]">{it.titre}</span>{it.sous && <span className="block truncate text-[13.5px] text-[#8F8F8F]">{it.sous}</span>}</span>
              {k === sel && <span className="hidden text-[12px] text-[#8F8F8F] sm:block">Entrée ↵</span>}
            </button>
          ))}
          {res && !res.length && !ecrans.length && <p className="px-3 py-4 text-[14px] text-[#8F8F8F]">Aucun résultat pour « {q.trim()} »</p>}
        </div>
      </div>
    </div>
  );
}

// 12 déc. 2026 (Jean) : l'espace membre ressemble à ChatGPT. Une seule barre latérale à gauche (Mingoo, Studio et outils,
// conversations récentes, compte en bas), la conversation au centre. Plus de barre du haut ni de cadre façon Shopify.
function AppShell({ ws, list, select, invite, sections, bas, bandeau, extra, onAvis, children, isAdmin }) {
  const loc = useLocation();
  const credits = useCredits(ws, invite);
  const [replie, setReplie] = useState(() => { try { return localStorage.getItem("bingoo-menu") === "1"; } catch { return false; } });
  const [mobile, setMobile] = useState(false), [compte, setCompte] = useState(false), [cherche, setCherche] = useState(false);
  useEffect(() => { try { localStorage.setItem("bingoo-menu", replie ? "1" : "0"); } catch { /* sans effet */ } }, [replie]);
  useEffect(() => { setCompte(false); setMobile(false); }, [loc.pathname, loc.search]);
  useEffect(() => { const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCherche(true); } }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, []);
  const actif = (n) => n.nouvelle ? loc.pathname === n.to && !loc.search.includes("c=") : (loc.pathname === n.to.split("#")[0]) || (n.also ?? []).includes(loc.pathname);
  const nom = (ws.profile?.nom || ws.name || "").trim() || "Mon espace";
  // Pleine largeur : la conversation et le bureau (13 déc. 2026)
  const estMingoo = loc.pathname === "/explorer/mingoo" || loc.pathname === "/explorer/bureau";
  const explorerActif=loc.pathname==="/explorer/decouvrir";
  const lien = (n) => (
    <NavLink key={n.label} to={n.to} end title={replie ? n.label : undefined}
      className={cx("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[14px] transition", replie && "justify-center px-0", explorerActif ? (actif(n)?"bg-[#225AC7] text-white":"text-[#D9E7FA] hover:bg-[#1B365A]") : cx("text-[#0D0D0D]",actif(n) ? "bg-[#E3ECF8]" : "hover:bg-[#E6EEF8]"))}>
      <Icon name={n.icon} className={cx("h-[18px] w-[18px]",explorerActif?"text-[#D9E7FA]":"text-[#3D3D3D]")} />{!replie && <span className="flex-1 truncate">{n.label}</span>}{!replie && n.actif === false && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#9CAEC1]" title="En développement" aria-label="En développement"/>}
    </NavLink>
  );
  const barre = (etroite, surMobile = false) => (
    <div className="flex h-full flex-col">
      <div className={cx("flex h-14 shrink-0 items-center gap-1 px-2", etroite && "flex-col justify-center gap-2 h-auto py-3")}>
        <NavLink to="/explorer/mingoo" aria-label="Bingoo!, nouvelle conversation" className={cx("flex items-center gap-2 rounded-lg px-1.5 py-1",explorerActif?"hover:bg-[#1B365A]":"hover:bg-[#E6EEF8]")}><Logo height={28} />{!etroite && <span className={cx("text-[17px] font-bold tracking-tight",explorerActif?"text-white":"text-[#0D0D0D]")}>Bingoo!</span>}</NavLink>
        {!etroite && <div className="flex-1" />}
        <button onClick={() => setCherche(true)} aria-label="Rechercher et ouvrir (Ctrl K)" title="Rechercher" className={cx("grid h-9 w-9 place-items-center rounded-lg",explorerActif?"text-[#D9E7FA] hover:bg-[#1B365A]":"text-[#5D5D5D] hover:bg-[#E6EEF8]")}><Icon name="search" className="h-[19px] w-[19px]" /></button>
        <button onClick={() => (window.matchMedia("(min-width: 768px)").matches ? setReplie(!replie) : setMobile(false))} aria-label={replie ? "Déplier la barre latérale" : "Replier la barre latérale"} title={replie ? "Déplier" : "Replier"} className="grid h-9 w-9 place-items-center rounded-lg text-[#5D5D5D] hover:bg-[#E6EEF8]"><Icon name="side" className="h-[19px] w-[19px]" /></button>
      </div>
      <nav aria-label="Navigation principale" className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {sections.map((sec, i) => (
          <div key={sec.titre ?? i} className={cx(i > 0 && "mt-5")}>
            {sec.titre && !etroite && <p className="mb-1 px-2.5 text-[13px] font-medium text-[#8F8F8F]">{sec.titre}</p>}
            <div className="flex flex-col gap-px">{sec.items.map(lien)}</div>
          </div>
        ))}
        {/* Téléphone : le Menu regroupe les applications du bureau et l'aide (la barre du bas garde l'essentiel) */}
        {surMobile && !invite && <div className="mt-5">
          <p className="mb-1 px-2.5 text-[13px] font-medium text-[#8F8F8F]">Applications</p>
          <div className="flex flex-col gap-px">{[
            { to: "/explorer/projets", label: "Mes projets", icon: "side" },
            { to: "/explorer/motion", label: "Vidéos", icon: "video" }, { to: "/explorer/modeles", label: "Modèles", icon: "eye" },
            { to: "/explorer/integrations", label: "Intégrations", icon: "plus" }, { to: "/abonnement", label: "Abonnement", icon: "card" }, { to: "/aide", label: "Aide", icon: "chat" },
          ].map(lien)}</div>
        </div>}
        {!invite && !etroite && !explorerActif && <Recents ws={ws} onNav={() => setMobile(false)} />}
      </nav>
      {!invite && (
        <div className={cx("relative shrink-0 border-t p-2",explorerActif?"border-[#2A4160]":"border-[#E5E5E5]")}>
          {!etroite && bas.length > 0 && <div className="mb-1 flex flex-col gap-px">{bas.map(lien)}</div>}
          <button onClick={() => setCompte(!compte)} aria-label="Mon compte et mes crédits" aria-expanded={compte} className={cx("flex w-full items-center gap-2.5 rounded-lg p-2 text-left",explorerActif?"hover:bg-[#1B365A]":"hover:bg-[#E6EEF8]", etroite && "justify-center")}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#1765E8] text-[13px] font-bold text-white">{nom.trim().charAt(0).toUpperCase()}</span>
            {!etroite && <span className="min-w-0 flex-1"><span className={cx("block truncate text-[14px] font-medium",explorerActif?"text-white":"text-[#0D0D0D]")}>{nom}</span><span className={cx("block truncate text-[12.5px]",explorerActif?"text-[#A7BFDE]":"text-[#8F8F8F]")}>{NOM_OFFRE[ws.plan ?? "essai"] ?? "Offre"}{credits ? ` · ${credits.solde} crédits` : ""}</span></span>}
          </button>
          {compte && <MenuCompte place="bas" ws={ws} list={list} select={select} credits={credits} invite={invite} isAdmin={isAdmin} onAvis={onAvis} onClose={() => setCompte(false)} />}
        </div>
      )}
    </div>
  );
  return (
    <div className={cx("min-h-screen", loc.pathname === "/explorer/bureau" ? "bg-[#EEF5FC]" : explorerActif?"bg-[#F4F7FC]":"bg-white", !invite && "[--bas-mobile:76px] md:[--bas-mobile:0px]")} style={loc.pathname === "/explorer/bureau" ? { background: "linear-gradient(rgba(246,250,255,.48), rgba(246,250,255,.48)), url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/d180de3f-3a4f-42c4-8aaf-733e5a253045.jpg) center / cover no-repeat fixed, #EEF5FC" } : undefined}>
      {extra}
      <aside className={cx("fixed inset-y-0 left-0 z-30 hidden border-r transition-[width] duration-200 md:block", explorerActif?"border-[#0B1830] bg-[#0B1830]":"border-[#E3ECF7] bg-[#F5F9FE]", loc.pathname === "/explorer/bureau" && "bg-[#F5F9FE]/80 backdrop-blur-md", replie ? "w-[64px]" : "w-[260px]")}>{barre(replie)}</aside>
      {mobile && <div className="fixed inset-0 z-50 bg-black/30 md:hidden" onClick={() => setMobile(false)}><aside className={cx("h-full w-[290px] max-w-[85vw] shadow-2xl",explorerActif?"bg-[#0B1830]":"bg-[#F5F9FE]")} onClick={(e) => e.stopPropagation()}>{barre(false, true)}</aside></div>}
      <div className={cx("flex min-h-screen flex-col transition-[padding] duration-200", replie ? "md:pl-[64px]" : "md:pl-[260px]")}>
        <div className={cx("sticky top-0 z-20 flex h-14 items-center gap-2 px-2 backdrop-blur md:hidden", loc.pathname === "/explorer/bureau" ? "bg-white/75" : "bg-white/90")}>
          <button onClick={() => setMobile(true)} aria-label="Ouvrir le menu" className="grid h-10 w-10 place-items-center rounded-lg text-[#3D3D3D] hover:bg-[#F3F3F3]"><Icon name="side" className="h-5 w-5" /></button>
          <span className="flex-1 text-[16px] font-semibold text-[#0D0D0D]">Bingoo!</span>
          <NavLink to="/explorer/mingoo" aria-label="Nouvelle conversation" className="grid h-10 w-10 place-items-center rounded-lg text-[#3D3D3D] hover:bg-[#F3F3F3]"><Icon name="plus" className="h-5 w-5" /></NavLink>
        </div>
        {bandeau}
        {estMingoo
          ? <main className={cx("flex min-w-0 flex-1 flex-col px-3 md:px-4", loc.pathname === "/explorer/bureau" && "pb-24 md:pb-0")} style={{ background: "linear-gradient(rgba(246,250,255,.5), rgba(246,250,255,.5)), url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/d180de3f-3a4f-42c4-8aaf-733e5a253045.jpg) center / cover no-repeat fixed, #EEF5FC" }}>{children}</main>
          : <main className={cx("shopi mx-auto w-full min-w-0 px-4 pb-28 pt-4 md:px-8 md:pb-16 md:pt-8",explorerActif?"max-w-[1640px]":"max-w-[1080px]")}>{children}</main>}
      </div>
      {cherche && !invite && <Recherche ws={ws} onClose={() => setCherche(false)} />}
      {/* Téléphone (13 déc. 2026, Jean) : barre fixe en bas — Accueil · Explorer · Mingoo · Activité · Menu */}
      {!invite && <nav aria-label="Navigation" className={cx("fixed inset-x-0 bottom-0 z-40 border-t border-[#E3E8F0] pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden", loc.pathname === "/explorer/bureau" ? "bg-white/85" : "bg-white/95")}>
        <div className="grid grid-cols-5 items-end">
          {[["/explorer/bureau", "Accueil", "home"], ["/explorer/decouvrir", "Explorer", "search"], ["/explorer/mingoo", "Mingoo", "mingoo"], ["/explorer/activite", "Activité", "pulse"]].map(([to, l, ic]) => (
            <NavLink key={to} to={to} className={({ isActive }) => cx("flex flex-col items-center gap-0.5 pb-2 pt-2 text-[11.5px] font-semibold", isActive ? "text-[#1765E8]" : "text-[#5B6B80]")}>
              {ic === "mingoo" ? <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-[#1765E8] text-white shadow-[0_8px_20px_-8px_rgba(23,101,232,.8)] ring-4 ring-white"><Icon name="chat" className="h-6 w-6" /></span> : <Icon name={ic} className="h-6 w-6" />}{l}
            </NavLink>
          ))}
          <button onClick={() => setMobile(true)} className="flex flex-col items-center gap-0.5 pb-2 pt-2 text-[11.5px] font-semibold text-[#5B6B80]"><Icon name="side" className="h-6 w-6" />Menu</button>
        </div>
      </nav>}
    </div>
  );
}

// Les rubriques : son SaaS d'abord, puis trouver une idée. Le compte (crédits, abonnement, paramètres, aide) est dans le menu du nom, en haut.
// projet : { type } quand l'espace a un projet construit ou en cours, null sinon. Atelier, clients, vidéo du projet et dossier
// n'ont rien à montrer sans projet ; un outil ou un jeu n'a pas de clients à démarcher.
function rubriques(ws, invite, projet) { // eslint-disable-line no-unused-vars
  if (invite) return { sections: [{ items: [{ to: "/explorer/idee", label: "Créer", icon: "plus" }, { to: "/explorer/modeles", label: "Partir d'un modèle", icon: "spark" }] }], bas: [] };
  // 12 déc. 2026 (Jean) : comme ChatGPT. Mingoo d'abord, le Studio et les outils ensuite, les conversations récentes dessous.
  return {
    sections: [
      { items: [
        { to: "/explorer/bureau", label: "Mon bureau", icon: "home" },
        ...MODULES_BINGOO.map(({to,label,icon,actif})=>({to,label,icon,actif})),
      ] },
      { titre: "Mingoo", items: [
        { to: "/explorer/mingoo", label: "Nouvelle conversation", icon: "plus", nouvelle: true },
      ] },
    ],
    bas: [],
  };
}

export const PAGE_AVANT_PAIEMENT = "bingoo-page-avant-paiement";
export default function Layout({ children }) {
  const { ws, list, select, session, reload } = useWs();
  const invite = estInvite(session);
  const loc = useLocation();
  const navRetour = useNavigate();
  const toastRetour = useToast();
  // 4 déc. 2026 (Jean) : après le paiement, le client revient là où il était (pas sur une idée de Bingoo!)
  useEffect(() => {
    if (!loc.pathname.startsWith("/abonnement")) { try { sessionStorage.setItem(PAGE_AVANT_PAIEMENT, loc.pathname); } catch { /* navigation privée */ } }
    const q = new URLSearchParams(loc.search);
    if (q.get("paiement") !== "ok") return;
    // Retour Stripe : même dans le Studio, confirmer tout de suite puis resynchroniser abonnement + compteurs.
    // Le webhook peut mettre quelques secondes : plusieurs lectures courtes évitent le faux « paiement fait mais quota toujours bloqué ».
    toastRetour("Paiement confirmé, merci ! Je réactive ton espace…", "good");
    [800, 2500, 5000, 9000].forEach((ms) => setTimeout(() => {
      reload?.();
      try { window.dispatchEvent(new Event("bingoo-credits")); } catch { /* ancien navigateur */ }
    }, ms));
    const propre = new URLSearchParams(loc.search); propre.delete("paiement");
    navRetour({ pathname: loc.pathname, search: propre.toString() ? `?${propre.toString()}` : "" }, { replace: true });
  }, [loc.pathname, loc.search]); // eslint-disable-line react-hooks/exhaustive-deps
  const [more, setMore] = useState(false);
  const [fb, setFb] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  // Temps passé : une minute comptée seulement si l'onglet est visible et utilisé
  useEffect(() => {
    let last = Date.now();
    const seen = () => { last = Date.now(); };
    const evs = ["pointerdown", "keydown", "scroll", "pointermove"];
    evs.forEach((e) => window.addEventListener(e, seen, { passive: true }));
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - last < 120000) supabase.rpc("track_usage", { ws: ws.id }).then(() => {});
    }, 60000);
    return () => { clearInterval(t); evs.forEach((e) => window.removeEventListener(e, seen)); };
  }, [ws.id]);
  useEffect(() => setMore(false), [loc.pathname]);
  useEffect(() => { supabase.rpc("is_admin").then(({ data }) => setIsAdmin(!!data)); }, []);
  // Le projet de l'espace (le plus récent, hors projets remplacés ou retirés) décide des entrées du menu
  const [projet, setProjet] = useState(null);
  useEffect(() => {
    if (invite || !ws?.id) { setProjet(null); return; }
    let vivant = true;
    supabase.from("saas_apps").select("type:spec->>type").eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire,erreur)").order("at", { ascending: false }).limit(1)
      .then(({ data }) => { if (vivant) setProjet(data?.[0] ? { type: data[0].type || "saas" } : null); });
    return () => { vivant = false; };
  }, [ws?.id, invite, loc.pathname === "/explorer/mon-saas"]); // eslint-disable-line react-hooks/exhaustive-deps
  const { sections, bas } = rubriques(ws, invite, projet);
  const isOn = (n) => loc.pathname === n.to.split("#")[0] || (n.also ?? []).includes(loc.pathname);

  // Téléphone : un bouton « 3 traits » qui ouvre le menu (mêmes rubriques que sur ordinateur)
  const menu = (
    <>
      <button onClick={() => setMore(true)} aria-label="Ouvrir le menu" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      {more && (
        <div className="fixed inset-0 z-50" onClick={() => setMore(false)}>
          <div className="absolute inset-0 bg-ink/35" />
          <aside className="absolute left-0 top-0 h-full w-[290px] max-w-[85vw] overflow-y-auto bg-[#E9F0FA] p-3 shadow-2xl rise" onClick={(e) => e.stopPropagation()} aria-label="Menu">
            <div className="mb-3 flex items-center justify-between px-1"><Logo height={26} /><button onClick={() => setMore(false)} aria-label="Fermer le menu" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white text-[18px]">✕</button></div>
            {[...sections, { titre: " ", items: bas }].map((sec, i) => (
              <div key={i} className={cx(i > 0 && "mt-4")}>
                {sec.titre && sec.titre.trim() && <p className="mb-1 px-2 text-[12px] font-semibold text-[#616161]">{sec.titre}</p>}
                {sec.items.map((n) => (
                  <NavLink key={n.label} to={n.to} onClick={() => setMore(false)} className={cx("flex h-9 items-center gap-2.5 rounded-lg px-2 text-[14px] font-semibold", isOn(n) ? "bg-white text-[#1A1A1A]" : "text-[#303030]")}>
                    <Icon name={n.icon} className="h-[18px] w-[18px]" />{n.label}
                  </NavLink>
                ))}
              </div>
            ))}
            <div className="mt-4 border-t border-[#D4D4D4] px-2 pt-3 text-[13.5px] text-[#303030] flex flex-col gap-2">
              {list?.length > 1 && <WsSwitch ws={ws} list={list} select={select} />}
              <label className="flex items-center gap-2"><select aria-label="Langue du site" value={langueActuelle()} onChange={(e) => choisirLangue(e.target.value)} className="flex-1 min-w-0 rounded-lg border border-line bg-white px-2 py-1 text-[13px]">{LANGUES.map(([code, nom]) => <option key={code} value={code}>{nom}</option>)}</select></label>
              <button className="text-left" onClick={() => { setMore(false); setFb(true); }}>Donner mon avis</button>
              {invite
                ? <button className="text-left font-semibold text-accent-dark" onClick={() => { setMore(false); demanderCompte("Garde tes résultats et reviens quand tu veux."); }}>Créer mon compte</button>
                : <button className="text-left font-semibold" onClick={deconnecter}>Se déconnecter</button>}
              <LegalLinks className="mt-1" />
            </div>
          </aside>
        </div>
      )}
    </>
  );

  const extra = <><CompteModal /><MotDePasseManquant /></>;
  // Paiement refusé (Stripe réessaie pendant environ 2 semaines) ou abonnement arrêté : prévenir partout, avec la solution
  // 5 jours après un impayé (ou la fin d'un abonnement arrêté) : Bingoo! et le SaaS du créateur sont bloqués jusqu'au paiement
  const jour = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  const impaye = !invite && ws.plan !== "fondateur" && ["past_due", "unpaid"].includes(ws.plan_status);
  const limiteImpaye = impaye ? new Date(new Date(ws.impaye_depuis ?? Date.now()).getTime() + 5 * 864e5) : null;
  const bloque = impaye && limiteImpaye < new Date();
  const finAcces = ws.period_end ? jour(new Date(ws.period_end).getTime() + 5 * 864e5) : null;
  const alertePaiement = !invite && ws.plan !== "fondateur" && (impaye
    ? ["Ton dernier paiement n'est pas passé.", `Mets à jour ta carte avant le ${jour(limiteImpaye)} : sinon Bingoo! et ton SaaS seront bloqués.`, "Mettre à jour ma carte"]
    : ws.plan_status === "canceled" && ws.stripe_customer
      ? ["Ton abonnement est arrêté.", finAcces && new Date(ws.period_end).getTime() + 5 * 864e5 > Date.now() ? `Ton SaaS reste en ligne jusqu'au ${finAcces}, puis il est mis en pause (rien n'est effacé).` : "Ton SaaS est en pause, rien n'est effacé.", "Me réabonner"]
      : null);
  const bandeauPaiement = alertePaiement && (
    <div className="bg-[#B42318] text-white text-[13.5px]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center">
        <span><b>{alertePaiement[0]}</b> <span className="text-white/85">{alertePaiement[1]}</span></span>
        <NavLink to="/abonnement" className="rounded-lg bg-white px-3 py-1 font-semibold text-[#B42318] hover:bg-white/90">{alertePaiement[2]}</NavLink>
      </div>
    </div>
  );
  const bandeau = bandeauPaiement || invite && (
    <div className="bg-ink text-white text-[13.5px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span className="text-white/80">Tu explores Bingoo! sans compte.</span>
        <button onClick={() => demanderCompte("Garde tes résultats et reviens quand tu veux.")} className="font-semibold text-[#D9F96B] hover:underline">Créer mon compte</button>
      </div>
    </div>
  );
  const basMobile = (
    <nav aria-label="Navigation mobile" hidden={invite} className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-4">
        {[["/explorer/mingoo", "Mingoo", "chat"], ["/explorer/projets", "Projets", "side"], ["/explorer/decouvrir", "Explorer", "search"], ["/abonnement", "Abonnement", "card"]].map(([to, l, ic]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => cx("relative flex flex-col items-center gap-0.5 py-2.5 text-[11.5px] font-semibold", isActive ? "text-[#1765E8]" : "text-ink-soft")}><Icon name={ic} />{l}</NavLink>
        ))}
      </div>
    </nav>
  );
  // Avant le paiement : le parcours seul (questions, SaaS floutés, paiement), sans le menu de l'application.
  // Après le paiement : la révélation et l'atelier en plein écran, sinon l'interface complète.
  if (bloque && !["/abonnement", "/aide", "/reglages"].includes(loc.pathname)) return (
    <div className="min-h-screen grid place-items-center bg-[#F1F1F1] p-6">
      {extra}
      <div className="w-full max-w-[460px] rounded-2xl bg-white p-7 text-center shadow-[0_1px_0_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.06)]">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#FEE4E2] text-[22px]">🔒</div>
        <h1 className="text-[20px] font-bold text-[#1A1A1A]">Ton accès est bloqué</h1>
        <p className="mt-2 text-[14px] text-[#616161]">Ton paiement n'est pas passé depuis le {jour(ws.impaye_depuis)}. Bingoo! et ton SaaS sont en pause. Rien n'est effacé : mets à jour ta carte et tout revient tout de suite.</p>
        <NavLink to="/abonnement" className="mt-5 inline-flex w-full justify-center rounded-lg bg-[#303030] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1A1A1A]">Mettre à jour ma carte</NavLink>
        <div className="mt-3 flex justify-center gap-4 text-[13px] text-[#616161]"><NavLink to="/aide" className="hover:underline">Aide</NavLink><button onClick={deconnecter} className="hover:underline">Se déconnecter</button></div>
      </div>
    </div>
  );
  if (loc.pathname.startsWith("/explorer/revelation") || loc.pathname.startsWith("/explorer/atelier")) return <>{extra}{children}{fb && <Feedback onClose={() => setFb(false)} />}<Assistance haut /></>;
  // 30 nov. 2026 : gratuit ou payant, même espace avec le menu de gauche ; seul le visiteur sans compte garde la barre simple
  if (invite) return (
    <div className="min-h-full">
      {extra}
      {bandeauPaiement}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <NavLink to={invite ? "/accueil" : "/explorer/espace"}><Logo /></NavLink>
          {/* Même parcours que l'accueil : une idée (ou une adresse), les SaaS qui marchent, les modèles */}
          <nav className="ml-4 hidden md:flex items-center gap-1 whitespace-nowrap text-[14px] font-medium">
            {[...(invite ? [["/accueil", "Nouvelle idée"]] : [["/explorer/espace", "Mon espace"]]), ["/explorer/modeles", "Modèles"]].map(([to, l]) => invite && to === "/explorer"
              ? <button key={to} onClick={() => demanderCompte("Crée ton compte gratuit pour explorer les SaaS qui marchent.")} className="rounded-xl px-3 py-2 text-ink-soft hover:text-ink">{l}</button>
              : <NavLink key={to} to={to} end className={({ isActive }) => cx("rounded-xl px-3 py-2", isActive ? "text-ink" : "text-ink-soft hover:text-ink")}>{l}</NavLink>)}
          </nav>
          <div className="flex-1" />
          <NavLink to="/aide" className="hidden sm:block rounded-xl px-3 py-2 text-[14px] font-medium text-ink-soft hover:text-ink">Aide</NavLink>
          {invite ? <>
            <button onClick={() => { try { localStorage.setItem("bingoo-connexion", "1"); } catch { /* stockage indisponible */ } supabase.auth.signOut().finally(() => { window.location.hash = "#/connexion?mode=login"; }); }} className="whitespace-nowrap rounded-xl border border-line px-3.5 py-2 text-[14px] font-medium hover:bg-paper">Se connecter</button>
            <button onClick={() => demanderCompte("Garde tes résultats et reviens quand tu veux.")} className="hidden sm:block whitespace-nowrap rounded-xl bg-ink px-4 py-2 text-[14px] font-semibold text-white hover:bg-ink/85">Créer mon compte</button>
          </> : <>
            <span className="hidden sm:block max-w-[200px] truncate text-[13.5px] text-ink-soft">{session?.user?.email}</span>
            <button onClick={() => { try { localStorage.setItem("bingoo-connexion", "1"); } catch { /* stockage indisponible */ } supabase.auth.signOut().finally(() => { window.location.hash = "#/connexion?mode=login"; }); }} className="whitespace-nowrap rounded-xl border border-line px-3.5 py-2 text-[14px] font-medium hover:bg-paper">Se déconnecter</button>
          </>}
        </div>
      </header>
      <main className="min-w-0 pb-16">{children}</main>
      {fb && <Feedback onClose={() => setFb(false)} />}<Assistance mobileHaut={!invite} />
    </div>
  );
  return (
    <>
      <AppShell ws={ws} list={list} select={select} invite={invite} isAdmin={isAdmin} sections={sections} bas={bas} bandeau={bandeau} extra={extra} onAvis={() => setFb(true)}>
        {children}
      </AppShell>
      {fb && <Feedback onClose={() => setFb(false)} />}{loc.pathname !== "/explorer/mingoo" && <div className={invite ? "" : "hidden md:block"}><Assistance mobileHaut={!invite} /></div>}
    </>
  );
}
