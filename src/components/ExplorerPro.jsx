import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Bookmark, ChevronLeft, ChevronRight, Clock, Database, ExternalLink, FileText, Flame, Lock, Megaphone, ShieldCheck, TrendingUp, X } from "lucide-react";
import { IA_CONSTRUCTION } from "../lib/construireV1.js";
import { copierEtOuvrir, demandeAdapterPub, joursDiffusion } from "../lib/presse.js";
import CompanyLogo from "./CompanyLogo";
import QuotaBingoo, { actualiserQuotas } from "./QuotaBingoo";
import BibliothequesPubs from "./BibliothequesPubs.jsx";
import { Niveau, useNiveau } from "./Niveau.jsx";
import ScoreOpportunite from "./ScoreOpportunite.jsx";
import { REVENUS, paramsRevenu } from "../lib/filtresExplorer.js";
import { ExplorerHeader, EXPLORER_GRID } from "./ExplorerWorkspace";
import { fn, supabase } from "../lib/supabase";
import { estAnglais, lireCartesDecouverte, normaliserBrouillon, preparerProjet } from "../lib/onboardingV1";

// Explorer des abonnés Pro / Build : tout le catalogue (recherche, filtres, pages), fiches et rapports complets,
// publicités, favoris, et « Créer le mien » qui relance la conception dans Build.
// Les quotas sont tenus côté serveur (bingoo_v1_reserver) : une fiche ou un rapport déjà ouverts ce mois-ci ne recomptent pas.
const montant = (n) => Number(n).toLocaleString("fr-FR");
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1256c7] disabled:opacity-50";
const outline = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#D7E2EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#163252] hover:bg-[#EEF5FF] disabled:opacity-50";
const select = "min-h-10 rounded-xl border border-[#D7E2EE] bg-white px-3 text-sm text-[#163252]";
const PAYS = [["", "Tous les pays"], ["FR", "France"], ["US", "États-Unis"], ["GB", "Royaume-Uni"], ["DE", "Allemagne"], ["ES", "Espagne"], ["IT", "Italie"], ["NL", "Pays-Bas"], ["CA", "Canada"], ["IN", "Inde"], ["AU", "Australie"]];
const ANCIENNETE = [["", "Toutes les dates"], ["moins1", "Moins d'un an"], ["1a3", "1 à 3 ans"], ["plus3", "Plus de 3 ans"]];
const croissance = (c) => { const m = /^([+-]?\d+(?:\.\d+)?)%$/.exec(String(c?.croissance_30j ?? "")); return Number.isFinite(c?.g) ? c.g : m ? Number(m[1]) : null; };
const TABS = [["catalogue", "Catalogue", Database], ["pubs", "Pubs qui marchent", Flame], ["tendances", "Tendances", TrendingUp], ["favoris", "Favoris", Bookmark]];

function Texte({ t }) {
  if (!t) return null;
  return estAnglais(t) ? <><span lang="en">{t}</span> <span className="ml-1 whitespace-nowrap rounded-full bg-[#EEF2F7] px-2 py-0.5 text-[11px] font-semibold text-[#52647B]">Texte d’origine, en anglais</span></> : t;
}
function Vignette({ c }) {
  const [ko, setKo] = useState(false);
  return c.vignette && !ko ? <img src={c.vignette} alt={"Aperçu de " + c.nom} loading="lazy" onError={() => setKo(true)} className="h-36 w-full object-cover object-top"/> :
    <div className="grid h-36 place-items-center bg-gradient-to-br from-[#E5F0FF] to-[#F8FAFE]"><CompanyLogo name={c.nom} url={"https://" + c.domaine} className="h-16 w-16 rounded-2xl" pad="p-1"/></div>;
}
function Revenu({ c }) {
  const g = croissance(c);
  if (!c.verifie || !(Number(c.revenu_30j) > 0)) return <div className="rounded-xl bg-[#F4F6FA] p-3 text-xs text-[#52647B]">Revenus non vérifiés pour ce SaaS</div>;
  return <div className="rounded-xl bg-[#F0F6FE] p-3"><div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs text-[#52647B]">Encaissements sur 30 jours</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-[#10243E]">{montant(c.revenu_30j)} $</p></div>{g !== null && <span className={"rounded-md px-2 py-1 text-xs font-bold " + (g > 0 ? "bg-[#DCFCE7] text-[#15803D]" : g < 0 ? "bg-red-50 text-red-700" : "bg-white text-slate-600")}>{g > 0 ? "+" : ""}{montant(g)} %</span>}</div><p className="mt-2 flex items-center gap-1 text-xs text-[#0E7866]"><ShieldCheck size={14}/> Revenus vérifiés</p></div>;
}
function Carte({ c, favori, onFavori, onFiche, onCreer, busy }) {
  const n = useNiveau(c.domaine), non = n?.niveau === "non_constructible";
  return <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#DFE8F3] bg-white shadow-sm">
    <button type="button" onClick={() => onFiche(c)} aria-label={"Voir la fiche de " + c.nom} className="block w-full overflow-hidden text-left"><Vignette c={c}/></button>
    <div className="flex flex-1 flex-col gap-3 p-4">
      <div className="flex items-center gap-2"><CompanyLogo name={c.nom} url={"https://" + c.domaine} className="h-10 w-10 shrink-0 rounded-xl" pad="p-0.5"/><div className="min-w-0 flex-1"><h3 className="truncate text-base font-bold text-[#10243E]">{c.nom}</h3><span className="block truncate text-xs text-[#52647B]">{c.domaine}</span></div>
        <button type="button" title={favori ? "Retirer des favoris" : "Ajouter aux favoris"} aria-pressed={favori} onClick={() => onFavori(c)} className="grid h-9 w-9 place-items-center rounded-lg border border-[#E1E9F3] text-[#1765E8]"><Bookmark size={18} fill={favori ? "currentColor" : "none"}/></button></div>
      <div className="flex flex-wrap gap-1.5">{[c.categorie, c.pays].filter(Boolean).map((t) => <span key={t} className="rounded-md bg-[#EFF4FB] px-2 py-1 text-xs text-[#426082]">{t}</span>)}<Niveau n={n}/></div>
      <Revenu c={c}/>
      {c.fait && <p className="line-clamp-3 text-sm leading-relaxed text-[#52647B]"><Texte t={c.fait}/></p>}
      <div className="mt-auto grid gap-2 pt-2">{non ? <p className="rounded-xl bg-[#F4F6FA] px-3 py-2 text-center text-xs text-[#52647B]">À étudier : Bingoo ne sait pas en livrer une bonne version</p> : c.verifie !== false ? <button type="button" onClick={() => onCreer(c)} disabled={busy} className={primary}>Créer le mien <ArrowRight size={16}/></button> : <p className="rounded-xl bg-[#F4F6FA] px-3 py-2 text-center text-xs text-[#52647B]">« Créer le mien » : réservé aux revenus vérifiés</p>}<button type="button" onClick={() => onFiche(c)} className={outline}>Voir la fiche</button></div>
    </div>
  </article>;
}

// En attendant les pubs relevées par Bingoo : les pubs en cours de n'importe quel SaaS (celui du projet d'abord),
// ouvertes dans les bibliothèques publiques de Meta, TikTok et Google
function PubsEnDirect({ draft }) {
  const insp = normaliserBrouillon(draft).inspiration;
  const [nom, setNom] = useState(insp?.nom ?? ""), [domaine, setDomaine] = useState(insp?.domaine ?? "");
  return <div className="space-y-3 rounded-2xl border border-[#DFE8F3] bg-white p-5">
    <p className="text-sm text-[#26476F]">Bingoo commence tout juste à relever les publicités des SaaS. En attendant, ouvre les pubs en cours d’un SaaS dans les bibliothèques publiques des réseaux.</p>
    <div className="flex flex-wrap gap-2">
      <input aria-label="Nom du SaaS" className="min-w-[180px] flex-1 rounded-xl border border-[#D5E3F2] px-3 py-2 text-sm" placeholder="Nom du SaaS (ex. Postiz)" value={nom} onChange={(e) => { setNom(e.target.value); setDomaine(""); }}/>
      <input aria-label="Site du SaaS" className="min-w-[160px] flex-1 rounded-xl border border-[#D5E3F2] px-3 py-2 text-sm" placeholder="Son site (ex. postiz.com)" value={domaine} onChange={(e) => setDomaine(e.target.value)}/>
    </div>
    {(nom.trim() || domaine.trim()) && <BibliothequesPubs saas={{ nom: nom.trim(), domaine: domaine.trim() }}/>}
  </div>;
}

// Une publicité Meta d'un SaaS qui marche : la durée de diffusion est le seul indice public de rentabilité
export function CartePub({ p, projet, avecSaas = false }) {
  const [copie, setCopie] = useState(null);
  const jours = Number.isFinite(Number(p.jours)) ? Number(p.jours) : joursDiffusion(p);
  const adapter = async (ia) => setCopie({ nom: ia.nom, ok: await copierEtOuvrir(demandeAdapterPub(p.ext_id, projet), ia.url) });
  return <article className="flex min-w-0 flex-col gap-2 rounded-2xl border border-[#DFE8F3] bg-white p-4 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="truncate text-sm text-[#10243E]">{p.page_name || p.nom}</strong>
      {jours !== null && <span className={"inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold " + (jours >= 30 ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#EEF2F7] text-[#52647B]")}><Clock size={13}/> {(p.active ?? !p.stopped) ? "Tourne depuis" : "A tourné"} {jours} jour{jours > 1 ? "s" : ""}</span>}
    </div>
    {avecSaas && <p className="text-xs text-[#52647B]">{p.nom}{p.categorie ? ` · ${p.categorie}` : ""}{Number(p.revenu_30j) > 0 ? ` · ${montant(p.revenu_30j)} $ encaissés sur 30 j` : ""}</p>}
    {p.titre && <p className="text-sm font-semibold text-[#10243E]">{p.titre}</p>}
    {p.body && <p className="line-clamp-6 whitespace-pre-line text-sm leading-relaxed text-[#26476F]"><Texte t={p.body}/></p>}
    <div className="flex flex-wrap items-center gap-3 text-xs text-[#52647B]">{(p.plateformes ?? []).join(", ")}{p.reach ? <span>{montant(p.reach)} personnes touchées (UE)</span> : null}{p.snapshot_url && <a className="font-semibold text-[#1765E8]" href={p.snapshot_url} target="_blank" rel="noopener noreferrer">Voir la publicité</a>}</div>
    <div className="mt-auto border-t border-[#EEF2F7] pt-3">
      <p className="mb-2 text-xs font-semibold text-[#26476F]">Adapter pour mon SaaS avec mon IA</p>
      <div className="flex flex-wrap gap-2">{IA_CONSTRUCTION.map((ia) => <button key={ia.id} type="button" onClick={() => adapter(ia)} className={outline + " min-h-9 px-3 py-2 text-xs"}>{ia.nom} <ExternalLink size={13}/></button>)}</div>
      {copie && <p className={"mt-2 rounded-lg px-2.5 py-2 text-xs " + (copie.ok ? "bg-[#E6F6EC] text-[#167A3E]" : "bg-amber-50 text-amber-800")}>{copie.ok ? `C'est copié : dans ${copie.nom}, active Bingoo! dans les outils, colle et envoie.` : `Copie bloquée par ton navigateur : demande à ${copie.nom} « ${demandeAdapterPub(p.ext_id, projet)} »`}</p>}
      <p className="mt-1 text-[11px] text-[#7A8AA0]">Réf. {p.ext_id}</p>
    </div>
  </article>;
}

function Ligne({ label, children }) {
  if (children == null || children === "" || (Array.isArray(children) && !children.length)) return null;
  return <div className="grid gap-1 border-b border-[#EEF2F7] py-2.5 sm:grid-cols-[180px_1fr]"><dt className="text-sm font-semibold text-[#52647B]">{label}</dt><dd className="text-sm text-[#10243E]">{children}</dd></div>;
}
function Courbe({ jours, revenus }) {
  const pts = Array.isArray(revenus) ? revenus.map(Number).filter(Number.isFinite) : [];
  if (pts.length < 2) return null;
  const max = Math.max(...pts, 1);
  return <div className="mt-3"><p className="text-xs font-semibold text-[#52647B]">Encaissements jour par jour</p>
    <div className="mt-2 flex h-20 items-end gap-[2px]">{pts.map((v, i) => <div key={i} title={`${Array.isArray(jours) ? jours[i] ?? "" : ""} : ${montant(v)} $`} className="flex-1 rounded-t bg-[#1765E8]" style={{ height: `${Math.max(2, (v / max) * 100)}%`, opacity: v ? 1 : 0.2 }}/>)}</div></div>;
}

function Fiche({ c, ws, onClose, onCreer, busy, projet }) {
  const [vue, setVue] = useState("fiche"), n = useNiveau(c.domaine), non = n?.niveau === "non_constructible";
  const [fiche, setFiche] = useState(null), [rapport, setRapport] = useState(null), [pubs, setPubs] = useState(null);
  const [erreur, setErreur] = useState(""), [charge, setCharge] = useState(""), [score, setScore] = useState(null);
  useEffect(() => { if (c.verifie === false) return; let vivant = true; fn("v/opportunite-v1", { workspace_id: ws.id, domaine: c.domaine }).then((r) => vivant && setScore(r)).catch(() => null); return () => { vivant = false; }; }, [ws.id, c.domaine, c.verifie]);
  useEffect(() => { const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const appel = useCallback(async (quoi, f) => {
    setCharge(quoi); setErreur("");
    try { await f(); actualiserQuotas(); }
    catch (e) { setErreur(e?.message || "Indisponible pour le moment."); }
    finally { setCharge(""); }
  }, []);
  // SaaS sans revenus vérifiés : pas de fiche serveur ni de rapport (rien à décompter), on montre ce que le catalogue connaît
  const nonVerifie = c.verifie === false;
  useEffect(() => { if (nonVerifie) { setFiche({}); return; } appel("fiche", async () => setFiche(await fn("v/explorer-detail", { workspace_id: ws.id, domaine: c.domaine }))); }, [appel, ws.id, c.domaine, nonVerifie]);
  const ouvrirRapport = () => { setVue("rapport"); if (nonVerifie) return; if (!rapport) appel("rapport", async () => setRapport(await fn("v/explorer-fiche", { workspace_id: ws.id, domaine: c.domaine }))); };
  const ouvrirPubs = () => { setVue("pubs"); if (!pubs) appel("pubs", async () => { const { data, error } = await supabase.rpc("bingoo_v1_publicites", { p_ws: ws.id, p_domaine: c.domaine, p_offset: 0 }); if (error) throw error; setPubs(Array.isArray(data?.pubs) ? data.pubs : []); }); };
  const f = { ...c, ...(fiche ?? {}), ...(rapport ?? {}) };
  const onglet = (id) => `inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${vue === id ? "bg-white text-[#1765E8] shadow-sm" : "text-[#52647B]"}`;
  return <div className="fixed inset-0 z-[85] grid place-items-center bg-[#0B1B33]/50 p-3" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label={"Fiche de " + c.nom} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-[760px] overflow-auto rounded-2xl bg-white p-5 text-[#10243E] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3"><CompanyLogo name={c.nom} url={"https://" + c.domaine} className="h-12 w-12 rounded-xl" pad="p-0.5"/><div><h2 className="text-xl font-bold">{f.nom}</h2><a href={"https://" + c.domaine} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-[#1765E8]">{c.domaine} <ExternalLink size={13}/></a></div></div>
        <button className={outline} onClick={onClose} aria-label="Fermer la fiche"><X size={16}/></button>
      </div>
      <Niveau n={n} detail/>
      <div className="mt-4 flex flex-wrap gap-1 rounded-xl bg-[#EEF2F7] p-1">
        <button className={onglet("fiche")} onClick={() => setVue("fiche")}><Database size={16}/> Fiche</button>
        <button className={onglet("rapport")} onClick={ouvrirRapport}><FileText size={16}/> Rapport complet</button>
        <button className={onglet("pubs")} onClick={ouvrirPubs}><Megaphone size={16}/> Publicités</button>
      </div>
      {!nonVerifie && <QuotaBingoo workspaceId={ws.id} fields={vue === "pubs" ? ["publicites"] : ["fiches", "rapports"]}/>}
      {erreur && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{erreur}</p>}
      {charge && <p className="py-6 text-center text-sm text-[#52647B]">Chargement…</p>}

      {vue === "fiche" && !charge && fiche && <>
        <div className="mt-2 overflow-hidden rounded-xl"><Vignette c={f}/></div>
        <div className="mt-4"><Revenu c={{ ...f, verifie: !nonVerifie }}/></div>
        {f.verifie_at && !nonVerifie && <p className="mt-1 text-xs text-[#52647B]">Relevé du {new Date(f.verifie_at).toLocaleDateString("fr-FR")}</p>}
        <dl className="mt-3">
          <Ligne label="Ce qu’il fait"><Texte t={f.fait}/></Ligne>
          <Ligne label="Pour qui"><Texte t={f.pour_qui}/></Ligne>
          <Ligne label="Prix"><Texte t={f.prix}/></Ligne>
          <Ligne label="Catégorie">{f.categorie}</Ligne>
          <Ligne label="Pays">{f.pays}</Ligne>
          <Ligne label="Lancé le">{f.fonde ? new Date(f.fonde).toLocaleDateString("fr-FR") : null}</Ligne>
          <Ligne label="Équipe">{f.equipe}</Ligne>
        </dl>
        {nonVerifie ? <p className="mt-4 rounded-xl bg-[#FFF6E5] p-3 text-sm text-[#8A5A00]">Revenus non vérifiés : ce SaaS est au catalogue, mais Bingoo n’a pas accès à ses encaissements. Pour lancer ta version, choisis plutôt un SaaS aux revenus vérifiés.</p> :
        <p className="mt-4 rounded-xl bg-[#F0F6FE] p-3 text-sm text-[#26476F]">Le rapport complet ajoute la clientèle détaillée, le problème résolu, l’offre, les abonnés, l’historique des encaissements et les canaux d’acquisition (1 rapport sur ton quota du mois).</p>}
      </>}

      {vue === "rapport" && nonVerifie && <p className="mt-3 rounded-xl bg-[#F4F6FA] p-4 text-sm text-[#52647B]">Pas de rapport pour ce SaaS : ses revenus ne sont pas vérifiés, Bingoo n’a donc ni ses encaissements, ni ses abonnés, ni son historique. Rien n’est décompté de ton quota.</p>}
      {vue === "rapport" && !charge && rapport && <>
        <dl className="mt-2">
          <Ligne label="Proposition"><Texte t={f.proposition || f.description}/></Ligne>
          <Ligne label="Problème résolu"><Texte t={f.probleme}/></Ligne>
          <Ligne label="Clientèle"><Texte t={f.pour_qui || f.persona}/></Ligne>
          <Ligne label="Type de clients">{f.audience}</Ligne>
          <Ligne label="Prix"><Texte t={f.prix}/></Ligne>
          <Ligne label="Abonnés">{Number.isFinite(Number(f.abonnements)) && f.abonnements !== null ? montant(f.abonnements) : null}</Ligne>
          <Ligne label="Visiteurs (30 j)">{f.visiteurs_30j ? montant(f.visiteurs_30j) : null}</Ligne>
          <Ligne label="Croissance (30 j)">{f.croissance_30j}</Ligne>
          <Ligne label="Paiement">{f.paiement}</Ligne>
          <Ligne label="Canaux d’acquisition">{Array.isArray(f.canaux) && f.canaux.length ? f.canaux.map((x) => typeof x === "string" ? x : x?.nom ?? "").filter(Boolean).join(", ") : null}</Ligne>
          <Ligne label="Financement">{f.financement}</Ligne>
          <Ligne label="À vendre">{f.a_vendre ? "Oui, ce SaaS est à vendre" : null}</Ligne>
          <Ligne label="Source">{f.source ? <a className="text-[#1765E8] underline" href={f.source} target="_blank" rel="noopener noreferrer">Revenus vérifiés (source)</a> : null}</Ligne>
        </dl>
        <Courbe jours={f.jours} revenus={f.revenus}/>
        {Array.isArray(f.captures) && f.captures.length > 0 && <div className="mt-4 grid grid-cols-2 gap-2">{f.captures.slice(0, 4).map((x, i) => { const u = typeof x === "string" ? x : x?.url; return u ? <img key={i} src={u} alt={`Capture ${i + 1} de ${f.nom}`} loading="lazy" className="w-full rounded-lg border border-[#E3E8F0]"/> : null; })}</div>}
        {f.suspect && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Attention : ces revenus présentent une anomalie. Vérifie-les avant de t’en servir.</p>}
        {score && <div className="mt-4"><ScoreOpportunite score={score}/></div>}
      </>}

      {vue === "pubs" && !charge && pubs && (pubs.length ? <div className="mt-2 space-y-3">{pubs.map((p) => <CartePub key={p.ext_id} p={p} projet={projet}/>)}</div>
        : <p className="mt-3 rounded-xl bg-[#F4F6FA] p-4 text-sm text-[#52647B]">Bingoo n’a pas encore relevé de publicité de ce SaaS. En attendant, ouvre ses pubs en cours ci-dessous.</p>)}
      {vue === "pubs" && !charge && <div className="mt-3"><BibliothequesPubs saas={c}/></div>}

      <button className={primary + " mt-5 w-full"} disabled={busy || nonVerifie || non} title={non ? "Bingoo ne sait pas en livrer une bonne version" : nonVerifie ? "Réservé aux SaaS aux revenus vérifiés" : undefined} onClick={() => onCreer(f)}>Créer le mien <ArrowRight size={16}/></button>
    </section>
  </div>;
}

export default function ExplorerPro({ ws, userId, draft: initial, onCreate }) {
  const draft = normaliserBrouillon(initial);
  const [tab, setTab] = useState(() => { try { const t = sessionStorage.getItem("bingoo-explorer-onglet"); sessionStorage.removeItem("bingoo-explorer-onglet"); return TABS.some(([id]) => id === t) ? t : "catalogue"; } catch { return "catalogue"; } });
  const [query, setQuery] = useState(""), [filtres, setFiltres] = useState({ q: "", categorie: "", pays: "", revenu: "", verifies: "", anciennete: "" });
  const [page, setPage] = useState(0), [res, setRes] = useState(null), [count, setCount] = useState(null), [categories, setCategories] = useState([]);
  const [pubs, setPubs] = useState(null), [pubsCat, setPubsCat] = useState(""), [pubsPage, setPubsPage] = useState(0);
  const [tendances, setTendances] = useState(null), [fiche, setFiche] = useState(null), [busy, setBusy] = useState(false), [erreur, setErreur] = useState("");
  const cle = "bingoo-explorer-pro-favoris:" + userId + ":" + ws.id;
  const [favoris, setFavoris] = useState(() => { try { const v = JSON.parse(localStorage.getItem(cle) || "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.domaine === "string").slice(0, 60) : []; } catch { return []; } });
  useEffect(() => {
    if (tab !== "catalogue") return;
    let a = true; setRes(null);
    const { revenu, verifies, ...autres } = filtres;
    const p = Object.fromEntries(Object.entries({ ...autres, ...paramsRevenu(revenu, verifies), offset: String(page * 12) }).filter(([, v]) => v !== ""));
    supabase.rpc("explorer_catalogue_v7", { ws: ws.id, p }).then(({ data, error }) => {
      if (!a) return;
      if (error) { setRes({ erreur: error.message || "Catalogue indisponible." }); return; }
      setRes(data);
      // Compteur d'en-tête : ce que l'abonné peut réellement parcourir (le chiffre public compte aussi les fiches non vérifiées masquées)
      if (!Object.values(filtres).some(Boolean) && Number.isFinite(Number(data?.total))) setCount(Number(data.total));
      if (Array.isArray(data?.categories) && data.categories.length) setCategories(data.categories);
    });
    return () => { a = false; };
  }, [tab, ws.id, filtres, page]);
  // Secteurs du filtre des pubs, si l'abonné arrive directement sur cet onglet
  useEffect(() => {
    if (tab !== "pubs" || categories.length) return;
    supabase.rpc("explorer_catalogue_v7", { ws: ws.id, p: {} }).then(({ data }) => { if (Array.isArray(data?.categories)) setCategories(data.categories); });
  }, [tab, ws.id, categories.length]);
  useEffect(() => {
    if (tab !== "pubs") return;
    let a = true; setPubs(null);
    supabase.rpc("bingoo_v1_pubs_marche", { p_ws: ws.id, p_categorie: pubsCat || null, p_offset: pubsPage * 12 }).then(({ data, error }) => {
      if (!a) return;
      setPubs(error ? { erreur: error.message || "Publicités indisponibles." } : { liste: Array.isArray(data?.pubs) ? data.pubs : [], total: Number(data?.total) || 0 });
      actualiserQuotas();
    });
    return () => { a = false; };
  }, [tab, ws.id, pubsCat, pubsPage]);
  useEffect(() => {
    if (tab !== "tendances" || tendances !== null) return;
    let a = true; fn("v/onboarding-decouverte", { workspace_id: ws.id, mode: "tendances" }).then((r) => { if (a) setTendances({ cartes: lireCartesDecouverte(r, "tendances").map((c) => ({ ...c, verifie: true })) }); }).catch(() => { if (a) setTendances({ erreur: true }); });
    return () => { a = false; };
  }, [tab, ws.id, tendances]);
  const changer = (k, v) => { setPage(0); setFiltres((f) => ({ ...f, [k]: v })); };
  const basculer = (c) => setFavoris((prev) => {
    const deja = prev.some((x) => x.domaine === c.domaine);
    const garde = { domaine: c.domaine, nom: c.nom, categorie: c.categorie, pays: c.pays, fait: c.fait, revenu_30j: c.revenu_30j, croissance_30j: c.croissance_30j, g: c.g ?? null, verifie: c.verifie !== false, vignette: c.vignette, verifie_at: c.verifie_at };
    const next = deja ? prev.filter((x) => x.domaine !== c.domaine) : [garde, ...prev].slice(0, 60);
    try { localStorage.setItem(cle, JSON.stringify(next)); } catch { /* stockage indisponible */ }
    return next;
  });
  const creer = (c) => {
    if (busy) return; setErreur("");
    const carte = { ...c, g: croissance(c), verifie_at: c.verifie_at || new Date().toISOString(), revenu_30j: Number(c.revenu_30j) || 0 };
    const projet = preparerProjet({ ...draft, intent: draft.intent || "idee" }, carte);
    if (projet.inspiration?.domaine !== c.domaine) { setErreur("Ce SaaS n’a pas de revenus vérifiés : choisis-en un avec le badge « Revenus vérifiés » pour lancer ta version."); setFiche(null); return; }
    setBusy(true); onCreate(projet, "projet");
  };
  const cartes = useMemo(() => tab === "catalogue" ? (Array.isArray(res?.cartes) ? res.cartes.filter((c) => !c.verrouille) : []) : tab === "tendances" ? tendances?.cartes ?? [] : favoris, [tab, res, tendances, favoris]);
  const total = Number(res?.total) || 0, pages = Math.max(1, Math.ceil(total / 12));
  const chargement = tab === "catalogue" ? res === null : tab === "tendances" ? tendances === null : false;
  return <section className="min-w-0 space-y-5 text-[#10243E]">
    <div className="space-y-4 rounded-2xl border border-[#DFE8F3] bg-white p-4 sm:p-5">
    <ExplorerHeader onglets={false} tab={null} onTab={() => {}} query={query} onQuery={setQuery} onSearch={() => { setTab("catalogue"); changer("q", query.trim()); }} count={count} countLabel="SaaS que tu peux explorer"/>
    <div className="flex flex-wrap gap-1 border-b border-[#DAE4F0]" role="group" aria-label="Rubriques Explorer">
      {TABS.map(([id, label, Icon]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)} className={"inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold sm:px-4 " + (tab === id ? "border-[#1765E8] text-[#1765E8]" : "border-transparent text-[#52647B] hover:text-[#1765E8]")}><Icon size={17}/>{label}{id === "favoris" && favoris.length ? ` (${favoris.length})` : ""}</button>)}
    </div>
    <QuotaBingoo workspaceId={ws.id} fields={["fiches", "rapports", "publicites"]}/>
    {tab === "catalogue" && <div className="flex flex-wrap gap-2">
      <select aria-label="Secteur" className={select} value={filtres.categorie} onChange={(e) => changer("categorie", e.target.value)}><option value="">Tous les secteurs</option>{categories.map((x) => <option key={x} value={x}>{x}</option>)}</select>
      <select aria-label="Encaissements sur 30 jours" className={select} value={filtres.revenu} onChange={(e) => changer("revenu", e.target.value)}>{REVENUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <select aria-label="Pays" className={select} value={filtres.pays} onChange={(e) => changer("pays", e.target.value)}>{PAYS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <select aria-label="Ancienneté" className={select} value={filtres.anciennete} onChange={(e) => changer("anciennete", e.target.value)}>{ANCIENNETE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      {(filtres.q || filtres.categorie || filtres.pays || filtres.revenu || filtres.verifies || filtres.anciennete) && <button className={outline} onClick={() => { setQuery(""); setPage(0); setFiltres({ q: "", categorie: "", pays: "", revenu: "", verifies: "", anciennete: "" }); }}>Effacer les filtres</button>}
    </div>}
    {erreur && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{erreur}</p>}
    {tab === "catalogue" && res && !res.erreur && <p className="text-sm text-[#52647B]"><strong className="text-[#10243E]">{montant(total)}</strong> résultat{total > 1 ? "s" : ""}{filtres.q ? ` pour « ${filtres.q} »` : ""} · les revenus vérifiés d’abord</p>
    }{tab === "catalogue" && res && !res.erreur && <label className="flex items-center gap-2 text-sm text-[#26476F]"><input type="checkbox" checked={!!filtres.verifies || !!filtres.revenu} disabled={!!filtres.revenu} onChange={(e) => changer("verifies", e.target.checked ? "1" : "")}/> Seulement les revenus vérifiés</label>}
    </div>
    {res?.erreur && tab === "catalogue" && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{res.erreur}</p>}
    {tendances?.erreur && tab === "tendances" && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Tendances indisponibles pour le moment. <button className="underline" onClick={() => setTendances(null)}>Réessayer</button></p>}
    {tab === "pubs" && <section className="space-y-4">
      <div className="rounded-2xl border border-[#DFE8F3] bg-white p-4 text-sm leading-relaxed text-[#26476F]">Les publicités Meta des SaaS aux revenus vérifiés, <strong>les plus durables d’abord</strong> : une pub qui tourne depuis longtemps rapporte en général plus qu’elle ne coûte, sinon l’annonceur l’aurait coupée. Meta ne publie ni le budget ni les résultats des pubs commerciales. Chaque pub affichée compte dans ton quota du mois.</div>
      <div className="flex flex-wrap items-center gap-2"><select aria-label="Secteur des publicités" className={select} value={pubsCat} onChange={(e) => { setPubsPage(0); setPubsCat(e.target.value); }}><option value="">Tous les secteurs</option>{categories.map((x) => <option key={x} value={x}>{x}</option>)}</select>{pubs?.total > 0 && <span className="text-sm text-[#52647B]">{montant(pubs.total)} publicités relevées</span>}</div>
      {pubs === null ? <div role="status" aria-label="Chargement" className={EXPLORER_GRID}>{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-64 animate-pulse rounded-2xl bg-[#E4EBF5]"/>)}</div>
        : pubs.erreur ? <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{pubs.erreur}</p>
        : !pubs.liste.length ? (pubs.total > 0 ? <div className="rounded-2xl border border-[#DFE8F3] bg-white p-5 text-sm text-[#52647B]">Tu as utilisé les publicités de ton offre ce mois-ci (ou les 5 de ces SaaS) : elles reviennent le 1er du mois prochain.</div> : <PubsEnDirect draft={draft}/>)
        : <div className={EXPLORER_GRID}>{pubs.liste.map((p) => <CartePub key={p.ext_id} p={p} projet={draft.projectName} avecSaas/>)}</div>}
      {pubs?.total > 12 && <div className="flex items-center justify-center gap-3"><button className={outline} disabled={pubsPage === 0} onClick={() => setPubsPage((p) => p - 1)} aria-label="Page précédente"><ChevronLeft size={16}/></button><span className="text-sm text-[#52647B]">Page {pubsPage + 1} sur {montant(Math.ceil(pubs.total / 12))}</span><button className={outline} disabled={(pubsPage + 1) * 12 >= pubs.total} onClick={() => setPubsPage((p) => p + 1)} aria-label="Page suivante"><ChevronRight size={16}/></button></div>}
    </section>}
    {tab === "pubs" ? null : chargement ? <div role="status" aria-label="Chargement" className={EXPLORER_GRID}>{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-[#E4EBF5]"/>)}</div>
      : !cartes.length ? <div className="rounded-2xl border border-[#DFE8F3] bg-white p-5 text-sm text-[#52647B]">{tab === "favoris" ? "Pas encore de favori : clique sur le marque-page d’un SaaS pour le retrouver ici." : "Aucun SaaS ne correspond à ces critères. Essaie d’élargir ta recherche."}</div>
      : <div className={EXPLORER_GRID}>{cartes.map((c) => <Carte key={c.domaine} c={c} favori={favoris.some((x) => x.domaine === c.domaine)} onFavori={basculer} onFiche={setFiche} onCreer={creer} busy={busy}/>)}</div>}
    {tab === "catalogue" && res && !res.erreur && pages > 1 && <div className="flex items-center justify-center gap-3">
      <button className={outline} disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Page précédente"><ChevronLeft size={16}/></button>
      <span className="text-sm text-[#52647B]">Page {page + 1} sur {montant(pages)}</span>
      <button className={outline} disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Page suivante"><ChevronRight size={16}/></button>
    </div>}
    {tab === "catalogue" && Array.isArray(res?.cartes) && res.cartes.some((c) => c.verrouille) && <p className="flex items-center gap-2 text-xs text-[#52647B]"><Lock size={14}/> Certains SaaS sans revenus vérifiés sont masqués.</p>}
    <p className="text-xs text-[#52647B]">Les encaissements historiques ne sont ni des bénéfices ni des prévisions. Ouvrir une fiche utilise 1 fiche de ton quota du mois, un rapport 1 rapport (une fiche déjà ouverte ce mois-ci ne recompte pas).</p>
    {fiche && <Fiche c={fiche} ws={ws} onClose={() => setFiche(null)} onCreer={creer} busy={busy} projet={draft.projectName}/>}
  </section>;
}
