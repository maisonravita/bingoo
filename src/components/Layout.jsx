import { LANGUES, langueActuelle, choisirLangue, chargerTraducteur } from "../lib/langue";
import { CompteModal, MotDePasseManquant, demanderCompte, estInvite, deconnecter } from "../lib/invite";
import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { cx } from "../lib/utils";
import { LegalLinks } from "../pages/Legal";
import Logo from "./Logo";
import { useToast } from "./ui";
import Feedback from "./Feedback";
import Assistance from "./Assistance";

const ICONS = {
  today: <path d="M4 12h3l3-7 4 14 3-7h3" />,
  phone: <><rect x="6.5" y="3" width="11" height="18" rx="2.5" /><path d="M11 17.5h2" /></>,
  heart: <path d="M12 20s-7-4.4-8.7-8.7C2.1 8.1 4.2 5 7.3 5c1.9 0 3.4 1 4.7 2.8C13.3 6 14.8 5 16.7 5c3.1 0 5.2 3.1 4 6.3C19 15.6 12 20 12 20z" />,
  shield: <><path d="M12 3 5 6v5.5c0 4.2 2.9 7.6 7 9.5 4.1-1.9 7-5.3 7-9.5V6z" /><path d="m9 12 2 2 4-4" /></>,
  check: <><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  inbox: <><path d="M3.5 13.5 6 5h12l2.5 8.5V19H3.5z" /><path d="M3.5 13.5H9l1 2h4l1-2h5.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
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
const FORMULE = { site: "Site", explorer_pro: "Essentiel", lancer_pro: "Pro", video: "Vidéo", business: "Business", fondateur: "Fondateur", explorer: "Trouver", essai: "Sans formule" };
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
const NOM_OFFRE = { essai: "Gratuit", explorer_pro: "Essentiel", lancer_pro: "Pro", fondateur: "Fondateur", business: "Lancer à plusieurs", site: "Site", video: "Vidéo", explorer: "Trouver" };
function Compteurs({ credits, plan }) {
  const li = credits?.limites;
  const lignes = li ? [["Projets", li.projets], ["Modifications par Bingoo!", li.mois?.modifier], ["Vidéos", li.mois?.videos]].filter(([, x]) => x && x.max > 0) : [];
  const plein = lignes.some(([, x]) => x.utilise >= x.max);
  const haut = ["lancer_pro", "fondateur", "business"].includes(plan ?? "");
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
        : <NavLink to="/abonnement" className="mt-2 block rounded-lg bg-[#1765E8] py-1.5 text-center text-[12.5px] font-semibold text-white hover:brightness-110">{(plan ?? "essai") === "essai" ? "Passer à Essentiel ou Pro" : "Passer à Pro"}</NavLink>)}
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
function MenuCompte({ ws, list, select, credits, invite, isAdmin, onAvis, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const k = (e) => e.key === "Escape" && onClose();
    setTimeout(() => document.addEventListener("pointerdown", h)); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("pointerdown", h); document.removeEventListener("keydown", k); };
  }, [onClose]);
  const L = ({ to, children }) => <NavLink to={to} onClick={onClose} className="block rounded-lg px-3 py-2 text-[14.5px] hover:bg-paper">{children}</NavLink>;
  return (
    <div ref={ref} className="absolute right-0 top-[calc(100%+10px)] z-50 w-[330px] rounded-2xl border border-line bg-white p-2 shadow-[0_24px_60px_-20px_rgba(15,23,42,.35)] rise">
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
          {["business", "fondateur"].includes(ws.plan) && <L to="/equipe">Équipe</L>}{isAdmin && <L to="/admin">Administration</L>}</>}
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
    </div>
  );
}

// Historique des conversations avec Mingoo : recherche, reprise, renommage, archivage et suppression.
// Lu directement en base (RLS : seulement les conversations du membre dans cet espace).
function Historique({ ws }) {
  const loc = useLocation(), nav = useNavigate();
  const [liste, setListe] = useState(null), [q, setQ] = useState(""), [trouve, setTrouve] = useState(null), [archives, setArchives] = useState(false), [menu, setMenu] = useState(null);
  const actuelle = new URLSearchParams(loc.search).get("c");
  const charger = useCallback(() => {
    supabase.from("mingoo_conversations_v1").select("id, title, updated_at, archived").eq("workspace_id", ws.id).eq("archived", archives).order("updated_at", { ascending: false }).limit(50)
      .then(({ data, error }) => setListe(error ? [] : data ?? []));
  }, [ws.id, archives]);
  useEffect(() => { charger(); const f = () => charger(); window.addEventListener("bingoo-conversations", f); return () => window.removeEventListener("bingoo-conversations", f); }, [charger]);
  useEffect(() => {
    const t = q.trim(); if (t.length < 2) { setTrouve(null); return; }
    const h = setTimeout(() => supabase.rpc("mingoo_search_v1", { ws: ws.id, q: t }).then(({ data }) => setTrouve(data ?? [])), 250);
    return () => clearTimeout(h);
  }, [q, ws.id]);
  const action = async (c, quoi) => {
    setMenu(null);
    if (quoi === "renommer") { const t = window.prompt("Nouveau nom de la conversation", c.title)?.trim(); if (!t) return; await supabase.from("mingoo_conversations_v1").update({ title: t.slice(0, 120) }).eq("id", c.id); }
    if (quoi === "archiver") await supabase.from("mingoo_conversations_v1").update({ archived: !c.archived }).eq("id", c.id);
    if (quoi === "supprimer") { if (!window.confirm("Supprimer définitivement cette conversation ?")) return; await supabase.from("mingoo_conversations_v1").delete().eq("id", c.id); }
    if (quoi !== "renommer" && actuelle === c.id) nav("/explorer/mingoo");
    charger();
  };
  const items = trouve ?? liste ?? [];
  return (
    <div className="mt-4">
      <div className="mb-1 flex items-center justify-between px-2"><p className="text-[12px] font-semibold text-[#616161]">{archives ? "Archives" : "Historique"}</p>
        <button onClick={() => setArchives(!archives)} className="text-[11.5px] text-[#616161] hover:text-[#1A1A1A]">{archives ? "Récentes" : "Archives"}</button></div>
      <label className="mx-1 mb-1.5 flex items-center gap-1.5 rounded-lg bg-white/70 px-2 py-1.5 focus-within:bg-white"><Icon name="search" className="h-4 w-4 text-[#616161]" />
        <input id="recherche-conversations" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher dans les conversations" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#8A8A8A]" /></label>
      {liste === null ? <p className="px-2 py-1 text-[12.5px] text-[#8A8A8A]">…</p>
        : !items.length ? <p className="px-2 py-1 text-[12.5px] text-[#8A8A8A]">{trouve ? "Aucun résultat" : archives ? "Aucune archive" : "Tes conversations apparaîtront ici"}</p>
        : <div className="flex flex-col gap-px">{items.map((c) => (
          <div key={c.id} className={cx("group relative flex items-center rounded-lg", actuelle === c.id ? "bg-white shadow-[0_1px_0_rgba(0,0,0,.08)]" : "hover:bg-[#E3E3E3]")}>
            <NavLink to={`/explorer/mingoo?c=${c.id}`} title={c.title} className="min-w-0 flex-1 truncate px-2 py-1.5 text-[13px] text-[#303030]">{c.title}{c.extrait ? <span className="block truncate text-[11.5px] text-[#8A8A8A]">{c.extrait}</span> : null}</NavLink>
            <button onClick={() => setMenu(menu === c.id ? null : c.id)} aria-label={`Options de ${c.title}`} className="mr-1 grid h-6 w-6 shrink-0 place-items-center rounded text-[#616161] opacity-0 hover:bg-white focus:opacity-100 group-hover:opacity-100"><Icon name="more" className="h-4 w-4" /></button>
            {menu === c.id && <div className="absolute right-0 top-8 z-50 w-40 rounded-lg border border-[#E3E3E3] bg-white p-1 text-[13px] shadow-lg">
              {[["renommer", "Renommer"], ["archiver", c.archived ? "Désarchiver" : "Archiver"], ["supprimer", "Supprimer"]].map(([k, l]) => <button key={k} onClick={() => action(c, k)} className={cx("block w-full rounded px-2 py-1.5 text-left hover:bg-[#F2F2F2]", k === "supprimer" && "text-[#B42318]")}>{l}</button>)}
            </div>}
          </div>
        ))}</div>}
    </div>
  );
}

// L'interface après paiement, dans l'esprit de l'administration Shopify : barre noire en haut, menu gris clair, fond gris doux, cartes blanches.
function AppShell({ ws, list, select, invite, sections, bas, bandeau, extra, menuMobile, onAvis, children , isAdmin }) {
  const loc = useLocation();
  const nav = useNavigate();
  const credits = useCredits(ws, invite);
  const [replie, setReplie] = useState(() => { try { return localStorage.getItem("bingoo-menu") === "1"; } catch { return false; } });
  const [compte, setCompte] = useState(false);
  const [saas, setSaas] = useState(null);
  useEffect(() => { try { localStorage.setItem("bingoo-menu", replie ? "1" : "0"); } catch { /* sans effet */ } }, [replie]);
  useEffect(() => setCompte(false), [loc.pathname]);
  // Le SaaS du créateur : son nom et sa couleur en haut à droite, comme la boutique sur Shopify
  useEffect(() => { if (!invite) supabase.from("saas_apps").select("spec->nom, spec->couleur").eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire)").order("at", { ascending: false }).limit(1).then(({ data }) => setSaas(data?.[0] ?? null)); }, [ws.id, invite]);
  const actif = (n) => n.nouvelle ? loc.pathname === n.to && !loc.search.includes("c=") : (n.to.includes("#") ? loc.pathname === n.to.split("#")[0] && loc.hash.includes(n.to.split("#")[1]) : loc.pathname === n.to && !(n.to === "/abonnement" && loc.hash.includes("credits"))) || (n.also ?? []).includes(loc.pathname);
  const nomSaas = saas?.nom ?? ws.profile?.nom ?? ws.name ?? "Mon espace";
  const couleur = saas?.couleur ?? "#1765E8";
  const lien = (n) => (
    <NavLink key={n.label} to={n.to} end title={replie ? n.label : undefined}
      className={cx("flex h-8 items-center gap-2.5 rounded-lg px-2 text-[13.5px] font-semibold transition", replie && "justify-center px-0", actif(n) ? "bg-white text-[#1A1A1A] shadow-[0_1px_0_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.04)]" : "text-[#303030] hover:bg-[#E3E3E3]")}>
      <Icon name={n.icon} className={cx("h-[18px] w-[18px]", actif(n) ? "text-[#1A1A1A]" : "text-[#4A4A4A]")} />{!replie && <span className="flex-1 truncate">{n.label}</span>}
    </NavLink>
  );
  return (
    <div className="min-h-screen bg-[#F3F7FC]">
      {extra}
      {/* Barre du haut, noire, comme Shopify */}
      <header className="fixed inset-x-0 top-0 z-40 hidden h-14 items-center gap-3 bg-[#0B1B33] px-3 text-white md:flex">
        <div className={cx("flex items-center gap-2", replie ? "w-[52px]" : "w-[228px]")}>
          <button onClick={() => setReplie(!replie)} aria-label={replie ? "Déplier le menu" : "Replier le menu"} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"><Icon name="side" className="h-[18px] w-[18px]" /></button>
          {!replie && <NavLink to="/explorer/mingoo" className="flex items-center"><Logo inverse height={24} /></NavLink>}
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
{!invite && <NavLink to="/explorer/nouveau" className="hidden sm:flex items-center gap-1.5 rounded-lg bg-[#D9F96B] px-3 py-1.5 text-[13px] font-semibold text-[#0B1B33] hover:bg-[#E6FB92]"><Icon name="plus" className="h-4 w-4" />Nouveau projet</NavLink>}
          {invite ? <>
            <button onClick={() => { try { localStorage.setItem("bingoo-connexion", "1"); } catch { /* stockage indisponible */ } supabase.auth.signOut().finally(() => { window.location.hash = "#/connexion?mode=login"; }); }} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold text-white/85 hover:bg-white/10">Se connecter</button>
            <button onClick={() => demanderCompte("Garde tes résultats et reviens quand tu veux.")} className="whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1A1A1A] hover:bg-white/90">Créer mon compte</button>
          </> : (
            <div className="relative">
              <button onClick={() => setCompte(!compte)} aria-label="Mon compte et mes crédits" aria-expanded={compte} className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2.5 hover:bg-white/10">
                <span className="grid h-7 w-7 place-items-center rounded-md text-[12.5px] font-black text-white" style={{ background: couleur }}>{nomSaas.trim().charAt(0).toUpperCase()}</span>
                <span className="hidden max-w-[160px] truncate text-[13px] font-semibold lg:block">{nomSaas}</span>
              </button>
              {compte && <div className="text-ink"><MenuCompte ws={ws} list={list} select={select} credits={credits} invite={invite} isAdmin={isAdmin} onAvis={onAvis} onClose={() => setCompte(false)} /></div>}
            </div>
          )}
        </div>
      </header>

      {/* Menu */}
      <aside className={cx("fixed bottom-0 left-0 top-14 z-30 hidden flex-col bg-[#E9F0FA] px-2 pb-2 pt-3 transition-[width] duration-200 md:flex", replie ? "w-[64px]" : "w-[240px]")}>
        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto">
          {sections.map((sec, i) => (
            <div key={sec.titre ?? i} className={cx(i > 0 && "mt-4")}>
              {sec.titre && (!replie ? <p className="mb-1 flex items-center px-2 text-[12px] font-semibold text-[#616161]">{sec.titre}</p> : <div className="mx-2 mb-2 border-t border-[#D4D4D4]" />)}
              <div className="flex flex-col gap-px">{sec.items.map(lien)}</div>
            </div>
          ))}
          {!invite && !replie && <Historique ws={ws} />}
        </nav>
        {invite && !replie && (
          <div className="mb-2 rounded-xl bg-white p-3 shadow-[0_1px_0_rgba(0,0,0,.08)]">
            <p className="text-[13px] font-semibold">Garde tes résultats</p>
            <p className="mt-0.5 text-[12px] text-[#616161]">Ton compte garde tes réponses et tes SaaS.</p>
            <button onClick={() => demanderCompte("Garde tes résultats et reviens quand tu veux.")} className="mt-2 w-full rounded-full bg-[#0B1B33] py-1.5 text-[12.5px] font-semibold text-white">Créer mon compte</button>
          </div>
        )}
        {!invite && !replie && <Compteurs credits={credits} plan={ws.plan} />}
        {bas.length > 0 && <div className="flex flex-col gap-px border-t border-[#D4D4D4] pt-2">{bas.map(lien)}</div>}
      </aside>

      <div className={cx("md:pt-14 transition-[padding] duration-200", replie ? "md:pl-[64px]" : "md:pl-[240px]")}>
        {bandeau}
        <div className="md:hidden sticky top-0 z-40 flex h-14 items-center gap-3 bg-[#0B1B33] px-3 text-white">{menuMobile}<Logo inverse height={26} className="!self-center" /></div>
        <main className="shopi mx-auto min-w-0 max-w-[1080px] px-4 pb-28 pt-4 md:px-8 md:pb-16 md:pt-6">{children}</main>
      </div>
    </div>
  );
}

// Les rubriques : son SaaS d'abord, puis trouver une idée. Le compte (crédits, abonnement, paramètres, aide) est dans le menu du nom, en haut.
// projet : { type } quand l'espace a un projet construit ou en cours, null sinon. Atelier, clients, vidéo du projet et dossier
// n'ont rien à montrer sans projet ; un outil ou un jeu n'a pas de clients à démarcher.
function rubriques(ws, invite, projet) { // eslint-disable-line no-unused-vars
  if (invite) return { sections: [{ items: [{ to: "/explorer/idee", label: "Créer", icon: "plus" }, { to: "/explorer/modeles", label: "Partir d'un modèle", icon: "spark" }] }], bas: [] };
  // 12 déc. 2026 (prompt master) : Mingoo est le produit. La conversation d'abord, les outils spécialisés ensuite.
  return {
    sections: [
      { items: [
        { to: "/explorer/mingoo", label: "Nouvelle conversation", icon: "plus", nouvelle: true },
        { to: "/explorer/projets", label: "Mes projets", icon: "side", also: ["/explorer/mon-saas", "/explorer/reglages-saas", "/explorer/clients", "/explorer/methodes", "/explorer/video", "/explorer/tiktok", "/explorer/dossier", "/explorer/lancer", "/explorer/espace"] },
      ] },
      { titre: "Outils", items: [
        { to: "/explorer/atelier", label: "Studio", icon: "chat" },
        { to: "/explorer/nouveau", label: "Créer", icon: "spark", also: ["/explorer/idee", "/explorer/copie", "/explorer/connecteur"] },
        { to: "/explorer/modeles", label: "Modèles", icon: "eye" },
        { to: "/explorer/motion", label: "Vidéo motion design", icon: "video" },
      ] },
    ],
    bas: [
      { to: "/reglages", label: "Paramètres", icon: "cog", also: ["/equipe"] },
      { to: "/abonnement", label: "Mon abonnement", icon: "card" },
    ],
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
        {[["/explorer/mingoo", "Mingoo", "chat"], ["/explorer/projets", "Projets", "side"], ["/explorer/atelier", "Studio", "spark"], ["/abonnement", "Abonnement", "card"]].map(([to, l, ic]) => (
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
      <AppShell ws={ws} list={list} select={select} invite={invite} isAdmin={isAdmin} sections={sections} bas={bas} bandeau={bandeau} extra={extra} menuMobile={menu} onAvis={() => setFb(true)}>
        {children}
      </AppShell>
      {basMobile}
      {fb && <Feedback onClose={() => setFb(false)} />}<Assistance mobileHaut={!invite} />
    </>
  );
}
