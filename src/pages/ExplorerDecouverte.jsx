import CatalogueSaas from "../components/CatalogueSaas";
import { ExplorerHeader, EXPLORER_GRID } from "../components/ExplorerWorkspace";
import { normaliserBrouillon, lireCompteurCatalogue } from "../lib/onboardingV1";
import { consommerEntreeV7, domaineV7, VERS_EXPLORER } from "../lib/entreeV7";
import {transfer} from "../lib/transfertV3.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { planV1 } from "../lib/bingooV1Access.js";
import { useToast } from "../components/ui";
import { lireProjetChoisi } from "../lib/projetChoisi";
import BriefExplorer from "../components/BriefExplorer";
import QuotaBingoo, { actualiserQuotas } from "../components/QuotaBingoo";
import { scopeFor } from "../lib/briefExplorer.js";

// Explorer (13 déc. 2026, refonte demandée par Jean) : une page de découverte qui s'ouvre pleine, sans IA à chaque visite.
// Accueil (v/explorer-accueil) : entreprises aux revenus VÉRIFIÉS (TrustMRR, revenus suspects exclus), miniatures et courbes 30 j réelles,
// « Sélectionné pour toi » (métier du projet), filtres, marchés qui montent. Fiche (v/explorer-fiche) avec trois actions :
// analyser (Mingoo), créer sa version (/explorer/lancer), trouver ses premiers clients (mission de prospection sur le bureau).
// Recherche (v/explorer) : idées, marchés, fournisseurs, tendances, sourcées, cache 7 jours. Récentes, favoris : sur cet appareil.
const TYPES = [
  { id: "idees", titre: "Idées", aide: "Ex. Une idée de service local", champ: "titre", detail: (x) => [x.pourquoi, x.investissement_eur != null ? `~${x.investissement_eur} €` : null, x.delai_semaines != null ? `${x.delai_semaines} sem.` : null] },
  { id: "marches", titre: "Marchés", aide: "Ex. Livraison de repas", champ: "marche", detail: (x) => [x.signal, x.tendance ? `tendance : ${x.tendance}` : null, Array.isArray(x.acteurs) && x.acteurs.length ? `acteurs : ${x.acteurs.slice(0, 4).join(", ")}` : null] },
  { id: "fournisseurs", titre: "Fournisseurs", aide: "Ex. Emballages sur mesure", champ: "nom", detail: (x) => [x.pays, x.prix_unitaire != null ? `${x.prix_unitaire} €/u` : null, x.moq != null ? `min. ${x.moq}` : null, x.delai_jours != null ? `${x.delai_jours} j` : null] },
  { id: "tendances", titre: "Tendances", aide: "Ex. Cosmétique naturelle", champ: "tendance", detail: (x) => [x.signal, x.depuis ? `depuis ${x.depuis}` : null] },
];
const BUDGETS = [500, 2000, 5000, 15000];
const SUGGESTIONS = {
  idee: [["idees", "Activité à lancer seul depuis chez soi"], ["tendances", "Ce qui monte chez les indépendants en France"], ["marches", "Services aux petites entreprises locales"]],
  creer: [["idees", "SaaS simple pour un métier précis"], ["tendances", "Outils IA que les PME adoptent"], ["marches", "Logiciels pour artisans du bâtiment"]],
  vendre: [["marches", "Qui achète des sites internet en France"], ["tendances", "Canaux d'acquisition qui marchent en 2026"], ["idees", "Offre récurrente à ajouter à mon activité"]],
  diriger: [["fournisseurs", "Fournitures de bureau en gros"], ["tendances", "Ce qui change pour les TPE en 2027"], ["marches", "Mon marché et ses concurrents"]],
};
const PAYS = { US: "États-Unis", FR: "France", GB: "Royaume-Uni", IN: "Inde", CA: "Canada", DE: "Allemagne", ES: "Espagne", AU: "Australie", BR: "Brésil", NL: "Pays-Bas", HK: "Hong Kong", PL: "Pologne", AE: "Émirats", IT: "Italie", RO: "Roumanie", CH: "Suisse", SG: "Singapour", EE: "Estonie", SE: "Suède", BE: "Belgique", PT: "Portugal", TR: "Turquie", BG: "Bulgarie", MX: "Mexique", LT: "Lituanie", CZ: "Tchéquie", VN: "Vietnam", UA: "Ukraine" };
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const dollars = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} M$` : n >= 1e4 ? `${Math.round(n / 1e3)} k$` : `${Math.round(n).toLocaleString("fr-FR")} $`);
const pct = (g) => `${g > 0 ? "+" : ""}${String(g).replace(".", ",")} %`;
const champ = "rounded-xl border border-[#D9E1EC] bg-white px-3 py-2.5 text-[15px] text-[#0B1B33] outline-none focus:border-[#1765E8]";

// Courbe des revenus jour par jour (30 jours, chiffres TrustMRR)
function Courbe({ v, h = 40, grand = false }) {
  const pts = (v ?? []).map(Number).filter(Number.isFinite);
  if (pts.length < 5 || !pts.some((x) => x > 0)) return grand ? <p className="text-[14px] text-[#52647B]">Pas de relevé jour par jour pour cette entreprise.</p> : <div style={{ height: h }} />;
  const max = Math.max(...pts), min = Math.min(...pts), W = 300, H = h, pas = W / (pts.length - 1);
  const y = (x) => H - 3 - ((x - min) / Math.max(1, max - min)) * (H - 6);
  const ligne = pts.map((x, i) => `${i ? "L" : "M"}${(i * pas).toFixed(1)},${y(x).toFixed(1)}`).join(" ");
  // Couleur neutre : la tendance est donnée par le badge (TrustMRR), pas déduite d'un dernier jour souvent incomplet
  const c = "#1765E8";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block w-full" style={{ height: h }} role="img" aria-label={`Revenus des ${pts.length} derniers jours, de ${dollars(min)} à ${dollars(max)} par jour`}>
      <path d={`${ligne} L${W},${H} L0,${H} Z`} fill={c} opacity=".08" />
      <path d={ligne} fill="none" stroke={c} strokeWidth={grand ? 2 : 1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

// Couleur stable tirée du nom : une entreprise sans logo ni capture garde une identité propre
const TEINTES = [["#1765E8", "#E8F0FE"], ["#0F766E", "#E6F6F3"], ["#7C3AED", "#F1EBFE"], ["#C2410C", "#FDEFE6"], ["#BE123C", "#FDE9EE"], ["#0369A1", "#E6F3FA"], ["#4D7C0F", "#EEF6E4"], ["#A16207", "#FBF3E0"]];
const teinte = (t) => TEINTES[[...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % TEINTES.length];
const initiale = (nom, domaine) => String(nom || domaine).replace(/^[^a-z0-9à-ÿ]+/i, "").charAt(0).toUpperCase() || "?";

function LogoSite({ domaine, nom, petit }) {
  const [ko, setKo] = useState(false);
  const [fort, doux] = teinte(domaine);
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-xl border border-[#E3E8F0] font-bold ${petit ? "h-9 w-9 text-[15px]" : "h-11 w-11 text-[18px]"}`} style={ko ? { background: doux, color: fort, borderColor: doux } : { background: "#fff" }}>
      {ko ? initiale(nom, domaine)
        : <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domaine)}&sz=64`} alt="" width={petit ? 22 : 28} height={petit ? 22 : 28} loading="lazy" onError={() => setKo(true)} onLoad={(e) => { if (e.currentTarget.naturalWidth <= 16) setKo(true); }} />}
    </span>
  );
}
function Vignette({ src, nom, domaine, fait, className = "" }) {
  const [ko, setKo] = useState(!src);
  if (ko) {
    const [fort, doux] = teinte(domaine ?? nom);
    return (
      <div className={`relative flex flex-col justify-end overflow-hidden p-4 ${className}`} style={{ background: `linear-gradient(135deg, ${doux} 0%, #fff 70%)` }}>
        <span className="absolute -right-4 -top-6 select-none text-[120px] font-black leading-none opacity-[.12]" style={{ color: fort }} aria-hidden>{initiale(nom, domaine)}</span>
        <p className="relative text-[18px] font-semibold leading-tight" style={{ color: fort }}>{nom}</p>
        {fait && <p className="relative mt-1 line-clamp-2 text-[14.5px] leading-snug text-[#3A4A60]">{fait}</p>}
      </div>
    );
  }
  return <img src={src} alt={`Page d'accueil de ${nom}`} loading="lazy" onError={() => setKo(true)} className={`object-cover object-top ${className}`} />;
}

function CarteEntreprise({ c, favori, basculer, ouvrir, compare, comparer, large, onCreate }) {
  return (
    <article className={`group flex shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[#E3E8F0] bg-white shadow-[0_10px_30px_-24px_rgba(0,30,80,.6)] transition duration-200 hover:-translate-y-1 hover:border-[#C9D4E4] hover:shadow-[0_18px_40px_-24px_rgba(0,30,80,.6)] ${large ? "w-full" : "w-[280px] sm:w-[300px]"}`}>
      <button onClick={() => ouvrir(c)} className="relative block overflow-hidden text-left" aria-label={`Ouvrir la fiche de ${c.nom}`}>
        <Vignette src={c.vignette} nom={c.nom} domaine={c.domaine} fait={c.fait} className="h-[132px] w-full border-b border-[#EEF2F7] transition duration-300 group-hover:scale-[1.03]" />
        {c.a_vendre && <span className="absolute left-2 top-2 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[12px] font-semibold text-[#92400E] shadow-sm">À vendre</span>}
      </button>
      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="flex items-start gap-3">
          <LogoSite domaine={c.domaine} nom={c.nom} petit />
          <button onClick={() => ouvrir(c)} className="min-w-0 flex-1 text-left">
            <h3 className="truncate text-[16px] font-semibold text-[#0B1B33] group-hover:text-[#1765E8]">{c.nom}</h3>
            <p className="truncate text-[14px] text-[#5B6B80]">{c.domaine}</p>
          </button>
          <button onClick={() => basculer(c)} aria-pressed={favori} aria-label={favori ? `Retirer ${c.nom} des favoris` : `Ajouter ${c.nom} aux favoris`} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[19px] transition active:scale-90 ${favori ? "text-[#F59E0B]" : "text-[#B8C2D1] hover:text-[#F59E0B]"}`}>{favori ? "★" : "☆"}</button>
        </div>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div><p className="text-[22px] font-bold leading-none text-[#0B1B33]">{dollars(c.revenu_30j)}</p><p className="mt-1 text-[14.5px] font-medium text-[#16A34A]">● vérifié · 30 derniers jours</p></div>
          {c.croissance != null && <span className={`rounded-full px-2 py-0.5 text-[14px] font-bold ${c.croissance > 0 ? "bg-[#DCFCE7] text-[#15803D]" : c.croissance < 0 ? "bg-[#FEE2E2] text-[#B91C1C]" : "bg-[#F1F5F9] text-[#475569]"}`}>{pct(c.croissance)}</span>}
        </div>
        <div className="mt-2"><Courbe v={c.jours} h={34} /></div>
        {c.fragile && <p className="mt-1 text-[14.5px] text-amber-700">Forte croissance sur un petit revenu : encore fragile.</p>}
        <p className="mt-2 line-clamp-2 min-h-[40px] text-[14px] leading-snug text-[#3A4A60]">{c.fait || c.pour_qui || c.categorie || "—"}</p>
        <div className="mt-2 flex gap-1.5 overflow-hidden whitespace-nowrap text-[14.5px] font-medium">
          {c.categorie && <span className="min-w-0 truncate rounded-full bg-[#F2F6FC] px-2 py-0.5 text-[#3A4A60]">{c.categorie}</span>}
          {c.fonde && <span className="shrink-0 rounded-full bg-[#F2F6FC] px-2 py-0.5 text-[#3A4A60]">depuis {new Date(c.fonde).getFullYear()}</span>}
          {c.pays && <span className="shrink-0 rounded-full bg-[#F2F6FC] px-2 py-0.5 text-[#3A4A60]">{c.pays}</span>}
        </div>
        <div className="mt-auto flex flex-col gap-2 pt-3">
          <button onClick={() => onCreate(c)} className="rounded-xl bg-[#1765E8] px-3 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1256c7]">Créer le mien →</button><div className="flex gap-2"><button onClick={() => ouvrir(c)} className="flex-1 rounded-lg border border-[#D9E1EC] bg-white px-3 py-2 text-[14px] font-semibold text-[#163252] hover:bg-[#F2F6FC]">Voir la fiche</button>
          <label className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[14.5px] font-semibold transition ${compare ? "border-[#1765E8] bg-[#EAF2FF] text-[#1765E8]" : "border-[#D9E1EC] text-[#3A4A60] hover:bg-[#F7F9FC]"}`}>
            <input type="checkbox" checked={compare} onChange={() => comparer(c)} className="accent-[#1765E8]" />Comparer
          </label></div>
        </div>
      </div>
    </article>
  );
}

// Une rangée qui défile, avec flèches sur ordinateur, fondu et « Tout voir »
function Rangee({ id, titre, aide, cartes, rendu }) {
  const ref = useRef(null);
  const [tout, setTout] = useState(false), [bords, setBords] = useState({ g: false, d: true });
  const maj = () => { const e = ref.current; if (e) setBords({ g: e.scrollLeft > 8, d: e.scrollLeft + e.clientWidth < e.scrollWidth - 8 }); };
  useEffect(() => { maj(); }, [cartes.length, tout]);
  const glisser = (s) => ref.current?.scrollBy({ left: s * Math.min(940, ref.current.clientWidth * 0.9), behavior: "smooth" });
  return (
    <section id={`rubrique-${id}`} className="mt-8 scroll-mt-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0"><h2 className="text-[20px] font-semibold text-[#0B1B33]">{titre}</h2><p className="text-[14px] text-[#5B6B80]">{aide}</p></div>
        <div className="flex shrink-0 items-center gap-1.5">
          {!tout && <>
            <button onClick={() => glisser(-1)} disabled={!bords.g} aria-label="Précédents" className="hidden h-9 w-9 place-items-center rounded-full border border-[#D9E1EC] bg-white text-[18px] text-[#0B1B33] transition hover:bg-[#F2F6FC] disabled:opacity-30 sm:grid">‹</button>
            <button onClick={() => glisser(1)} disabled={!bords.d} aria-label="Suivants" className="hidden h-9 w-9 place-items-center rounded-full border border-[#D9E1EC] bg-white text-[18px] text-[#0B1B33] transition hover:bg-[#F2F6FC] disabled:opacity-30 sm:grid">›</button>
          </>}
          <button onClick={() => setTout(!tout)} className="whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-semibold text-[#1765E8] hover:bg-[#EAF2FF]">{tout ? "Réduire" : `Tout voir (${cartes.length})`}</button>
        </div>
      </div>
      {tout ? <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{cartes.map((c) => rendu(c, true))}</div>
        : <div className="relative">
          <div ref={ref} onScroll={maj} className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:thin]">{cartes.map((c) => rendu(c, false))}</div>
          {bords.d && <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white/90 to-transparent" aria-hidden />}
          {bords.d && <p className="mt-1 text-[14px] text-[#52647B] sm:hidden">Fais glisser pour voir la suite →</p>}
        </div>}
    </section>
  );
}

function PublicitesV1({ ws, domaine, regime }) {
  const [pubs, setPubs] = useState(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const [offset, setOffset] = useState(0);
  const [suite, setSuite] = useState(false);
  async function lire() {
    setOccupe(true); setErreur("");
    try {
      const { data, error } = await supabase.rpc("bingoo_v1_publicites", { p_ws: ws.id, p_domaine: domaine, p_offset: offset });
      if (error) throw error;
      const cartes = Array.isArray(data?.pubs) ? data.pubs : [];
      setPubs(avant => [...(avant ?? []), ...cartes.filter(c => !(avant ?? []).some(a => a.ext_id === c.ext_id))]);
      setSuite(regime === "build" && cartes.length === 30);
      setOffset(n => n + 30);
      actualiserQuotas();
    } catch (e) { setErreur(e?.message || "Publicités indisponibles pour le moment."); }
    finally { setOccupe(false); }
  }
  return <section className="space-y-3 rounded-2xl border border-[#E3E8F0] bg-white p-4">
    <h3 className="text-[16px] font-semibold text-[#0B1B33]">Publicités de ce SaaS</h3>
    {regime === "pro" && <p className="text-sm text-[#52647B]">5 publicités par SaaS et 30 au total par mois. Une publicité déjà consultée ne compte pas deux fois.</p>}
    {regime === "build" && <p className="text-sm text-[#52647B]">150 publicités au total par mois. Une publicité déjà consultée ne compte pas deux fois.</p>}
    <QuotaBingoo workspaceId={ws.id} fields={["publicites"]}/>
    {pubs?.map((p) => <article key={p.ext_id} className="rounded-xl border border-[#E3E8F0] p-3">
      <p className="font-semibold">{p.titre || p.page_name || "Publicité Meta"}</p>
      {p.body && <p className="mt-1 whitespace-pre-line break-words text-sm text-[#52647B]">{p.body}</p>}
      {p.started && <p className="mt-2 text-xs text-[#52647B]">Depuis le {new Date(p.started).toLocaleDateString("fr-FR")}</p>}
      {/^[0-9]+$/.test(String(p.ext_id)) && <a className="mt-2 block text-sm font-semibold text-[#1765E8] underline" href={"https://www.facebook.com/ads/library/?id=" + encodeURIComponent(p.ext_id)} target="_blank" rel="noopener noreferrer">Voir dans la bibliothèque Meta</a>}
    </article>)}
    {pubs?.length === 0 && <p className="text-sm text-[#52647B]">Aucune publicité disponible pour ce SaaS ou limite atteinte.</p>}
    {erreur && <p role="alert" className="text-sm text-red-700">{erreur}</p>}
    {(pubs === null || suite) && <button type="button" disabled={occupe} onClick={lire} className="rounded-xl border border-[#D9E1EC] px-4 py-2.5 text-sm font-semibold text-[#1765E8] disabled:opacity-50">{occupe ? "Chargement…" : pubs === null ? "Voir les publicités" : "Voir plus de publicités"}</button>}
  </section>;
}

function Fiche({ versBureau,domaine, fermer, ws, favori, basculer, versMingoo, preparer }) {

  const [f, setF] = useState(undefined);
  const [introuvable, setIntrouvable] = useState(false);
  const regime = planV1(ws);
  const payantV1 = ["pro", "build"].includes(regime);
  const [rapport, setRapport] = useState(regime === "legacy");
  const [rapportOccupe, setRapportOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  async function ouvrirRapport() {
    setRapportOccupe(true); setErreur("");
    try {
      const complet = await fn("v/explorer-fiche", { workspace_id: ws.id, domaine });
      if (!complet) throw Error("Rapport indisponible.");
      setF(complet); setRapport(true); actualiserQuotas();
    } catch(e) { setErreur(e?.message || "Rapport indisponible."); }
    finally { setRapportOccupe(false); }
  }
  useEffect(() => {
    let vivant = true;
    setF(undefined); setIntrouvable(false);
    setErreur(""); setRapport(!payantV1);
    fn(payantV1 ? "v/explorer-detail" : "v/explorer-fiche", { workspace_id: ws.id, domaine }).then(d => { if (vivant) setF(d); if (payantV1 && d) actualiserQuotas(); }, e => {
      if (vivant) { setIntrouvable(e?.statut === 404); setErreur(e?.message || ""); setF(null); }
    });
    return () => { vivant = false; };
  }, [domaine, ws.id, payantV1]);
  useEffect(() => { const k = (e) => e.key === "Escape" && fermer(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [fermer]);
  const analyser = () => versMingoo(`Analyse l'entreprise ${f.nom} (${f.domaine}) pour moi, en t'appuyant sur ses pages publiques et des sources que tu cites.
Ce que Bingoo! sait déjà (revenus vérifiés TrustMRR) : ${dollars(f.revenu_30j)} encaissés sur 30 jours${f.g != null ? `, ${pct(f.g)} en 30 jours` : ""}. ${f.fait ?? f.description ?? ""}
Donne-moi :
1. Son modèle économique (comment elle gagne de l'argent, ses prix).
2. Ses clients cibles.
3. Ses principaux concurrents.
4. Ses points faibles (avis, manques, prix).
5. Le budget estimé pour lancer une alternative (marque-le clairement comme une estimation).
6. Mes possibilités de différenciation.
7. Un plan concret pour obtenir mes 10 premiers clients.
N'invente aucun chiffre : si tu ne sais pas, dis-le.`);
  const clients = () => {
    versBureau({ raccourci: "prospection", texte: `Trouve mes 5 premiers clients pour une alternative à ${f.nom} : ${f.pour_qui || f.persona || "les mêmes clients"}${f.fait ? `, qui ont besoin de : ${f.fait}` : ""}`.slice(0, 400), at: Date.now() });

  };
  return (
    <div className="fixed inset-0 z-[75] flex justify-end bg-[#0B1B33]/35 backdrop-blur-[2px] [animation:apparait_.2s_ease-out]" onClick={fermer}>
      <aside role="dialog" aria-modal="true" aria-label={f?.nom ? `Fiche de ${f.nom}` : "Fiche entreprise"} onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[640px] flex-col overflow-hidden bg-[#F7F9FC] shadow-2xl [animation:glisse_.25s_ease-out]">
        <div className="flex items-center justify-between gap-3 border-b border-[#E3E8F0] bg-white px-5 py-3">
          <p className="truncate text-[15px] font-semibold text-[#0B1B33]">{f?.nom ?? "Fiche entreprise"}</p>
          <div className="flex items-center gap-1">
            {f && <button onClick={() => basculer({ ...f, croissance: f.g ?? null, fragile: false, jours: (f.jours ?? []).map((j) => j.v) })} aria-pressed={favori} className={`rounded-full px-3 py-1.5 text-[14px] font-semibold ${favori ? "text-[#B45309]" : "text-[#3A4A60] hover:bg-[#F2F6FC]"}`}>{favori ? "★ Favori" : "☆ Favori"}</button>}
            <button onClick={fermer} aria-label="Fermer la fiche" className="grid h-9 w-9 place-items-center rounded-full text-[#3A4A60] hover:bg-[#F2F6FC]">✕</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto pb-[var(--bas-mobile,0px)]">
          {f === undefined && <div className="space-y-3 p-5">{[200, 90, 160, 120].map((h, i) => <div key={i} className="animate-pulse rounded-2xl bg-[#E9EEF5]" style={{ height: h }} />)}</div>}
          {f === null && <div className="m-5 rounded-2xl border border-[#E3E8F0] bg-white p-5">
            <h2 className="break-all text-lg font-semibold text-[#0B1B33]">{domaine}</h2>
            <p className="mt-2 text-[15px] text-[#52647B]">{introuvable ? "Ce SaaS n’est pas dans le catalogue des entreprises vérifiées. Aucun revenu vérifié n’est disponible ici." : erreur || "Fiche indisponible pour le moment. Tu peux réessayer plus tard."}</p>
            <button type="button" onClick={() => versMingoo(`Je souhaite étudier le concept de ${domaine} pour lancer ma propre version, avec une identité originale. Analyse les informations publiques disponibles, sans inventer de chiffres.`, true)} className="mt-4 rounded-xl bg-[#0B1B33] px-4 py-3 text-[15px] font-semibold text-white">Préparer l’analyse avec Mingoo</button>
          </div>}
          {f && <>
            {f.vignette && <Vignette src={f.vignette} nom={f.nom} domaine={f.domaine} fait={f.fait} className="h-[220px] w-full border-b border-[#E3E8F0] sm:h-[260px]" />}
            <div className="space-y-4 p-5">
              <div className="flex items-start gap-3">
                <LogoSite domaine={f.domaine} nom={f.nom} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[24px] font-semibold leading-tight text-[#0B1B33]">{f.nom}</h2>
                  <a href={`https://${f.domaine}`} target="_blank" rel="noopener noreferrer" className="text-[14px] text-[#1765E8] hover:underline">{f.domaine} ↗</a>
                  <p className="mt-1 text-[14px] text-[#3A4A60]">{[f.categorie, PAYS[f.pays] ?? f.pays, f.fonde ? `fondée en ${new Date(f.fonde).getFullYear()}` : null, f.equipe ? `équipe : ${f.equipe}` : null].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <button onClick={analyser} className="rounded-xl bg-[#0B1B33] px-3 py-3 text-[14.5px] font-semibold text-white transition hover:bg-[#1A2B45] active:scale-95">Analyser cette entreprise</button>
                <button onClick={() => preparer(f)} className="rounded-xl bg-[#1765E8] px-3 py-3 text-[14.5px] font-semibold text-white transition hover:brightness-110 active:scale-95">Créer le mien</button>
                <button onClick={clients} className="rounded-xl border border-[#D9E1EC] bg-white px-3 py-3 text-[14.5px] font-semibold text-[#0B1B33] transition hover:bg-[#F2F6FC] active:scale-95">Trouver mes premiers clients</button>
              </div>
              <p className="text-[14px] text-[#5B6B80]">« Analyser » : Mingoo étudie son modèle, ses clients, ses concurrents, ses faiblesses, le budget estimé d'une alternative, ta différenciation et un plan pour tes premiers clients, avec ses sources.</p>
              <section className="rounded-2xl border border-[#E3E8F0] bg-white p-4">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div><p className="text-[14.5px] font-medium text-[#5B6B80]">Encaissé sur 30 jours</p><p className="text-[28px] font-bold leading-tight text-[#0B1B33]">{dollars(f.revenu_30j)}</p></div>
                  {f.g != null && <span className={`rounded-full px-2.5 py-1 text-[14px] font-bold ${f.g > 0 ? "bg-[#DCFCE7] text-[#15803D]" : f.g < 0 ? "bg-[#FEE2E2] text-[#B91C1C]" : "bg-[#F1F5F9] text-[#475569]"}`}>{pct(f.g)} en 30 jours</span>}
                </div>
                {!!f.jours?.length && <div className="mt-3"><Courbe v={f.jours.map((j) => j.v)} h={110} grand /></div>}
                {f.jours?.length > 1 && <div className="mt-1 flex justify-between text-[14.5px] text-[#52647B]"><span>{new Date(f.jours[0].d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span><span>revenu par jour</span><span>{new Date(f.jours.at(-1).d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span></div>}
                <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[["Sur 12 mois", f.revenus?.m12 ? dollars(f.revenus.m12) : null], ["Depuis le début", f.revenus?.total ? dollars(f.revenus.total) : null], ["Abonnés", f.abonnements ? Number(f.abonnements).toLocaleString("fr-FR") : null], ["Visiteurs (30 j)", f.visiteurs_30j ? Number(f.visiteurs_30j).toLocaleString("fr-FR") : null], ["Financement", f.financement], ["Paiement", f.paiement ? String(f.paiement).replace(/\s*\(.*?\)\s*/g, " ").trim() : null]].filter(([, v]) => v).map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-[#F2F6FC] px-3 py-2"><dt className="text-[14.5px] text-[#5B6B80]">{l}</dt><dd className="truncate text-[15px] font-semibold text-[#0B1B33]">{v}</dd></div>))}
                </dl>
                <p className="mt-3 text-[14px] text-[#52647B]">Revenus vérifiés chez son outil de paiement via <a href={f.source} target="_blank" rel="noopener noreferrer" className="underline">TrustMRR</a>{f.verifie_at ? `, relevé du ${new Date(f.verifie_at).toLocaleDateString("fr-FR")}` : ""}. En dollars. Un revenu n'est pas un bénéfice.</p>
              </section>
              <section className="space-y-3 rounded-2xl border border-[#E3E8F0] bg-white p-4 text-[15px] leading-relaxed text-[#0B1B33]">
                {(f.fait || f.description) && <div><h3 className="text-[14px] font-semibold uppercase tracking-wide text-[#5B6B80]">Ce qu'elle fait</h3><p>{f.fait || f.description}</p></div>}
                {(f.persona || f.pour_qui) && <div><h3 className="text-[14px] font-semibold uppercase tracking-wide text-[#5B6B80]">Pour qui</h3><p>{f.pour_qui || f.persona}{f.audience ? ` (${f.audience})` : ""}</p></div>}
                {f.probleme && <div><h3 className="text-[14px] font-semibold uppercase tracking-wide text-[#5B6B80]">Le problème réglé</h3><p>{f.probleme}</p></div>}
                {f.prix && <div><h3 className="text-[14px] font-semibold uppercase tracking-wide text-[#5B6B80]">Prix affichés</h3><p>{f.prix}</p></div>}
                {Array.isArray(f.canaux) && f.canaux.length > 0 && <div><h3 className="text-[14px] font-semibold uppercase tracking-wide text-[#5B6B80]">Comment elle trouve ses clients</h3><p>{f.canaux.map((c) => (typeof c === "string" ? c : c?.nom ?? c?.canal ?? "")).filter(Boolean).join(", ")}</p></div>}
                <p className="text-[14px] text-[#52647B]">Ces descriptions viennent de ses pages publiques et de TrustMRR, parfois résumées en français.</p>
              </section>
              {payantV1 && !rapport && <section className="space-y-2 rounded-2xl border border-[#E3E8F0] bg-white p-4">
                <h3 className="font-semibold">Rapport complet</h3>
                <p className="text-sm text-[#52647B]">Historique et données détaillées disponibles.{regime === "pro" ? " 10 rapports par mois." : ""}</p>
                <button type="button" disabled={rapportOccupe} onClick={ouvrirRapport} className="rounded-xl bg-[#1765E8] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{rapportOccupe ? "Chargement…" : "Ouvrir le rapport"}</button>
                {erreur && <p role="alert" className="text-sm text-red-700">{erreur}</p>}
              </section>}
              {payantV1 && <PublicitesV1 key={ws.id + ":" + domaine} ws={ws} domaine={domaine} regime={regime} />}
              {f.captures?.length > 1 && <section><h3 className="mb-2 text-[15px] font-semibold text-[#0B1B33]">Ses écrans</h3><div className="grid grid-cols-2 gap-2">{f.captures.slice(0, 4).map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-[#E3E8F0]"><img src={u} alt={`Écran de ${f.nom}`} loading="lazy" className="h-[120px] w-full object-cover object-top" /></a>)}</div></section>}
            </div>
          </>}
        </div>
      </aside>
    </div>
  );
}

function Comparateur({ liste, ws, fermer, ouvrir }) {
  const [fiches, setFiches] = useState(null);
  useEffect(() => {
    let vivant = true;
    setFiches(null);
    Promise.all(liste.map(c => fn(planV1(ws) === "legacy" ? "v/explorer-fiche" : "v/explorer-detail", { workspace_id: ws.id, domaine: c.domaine })
      .then(f => f || { ...c, g: c.croissance }, () => ({ ...c, g: c.croissance }))))
      .then(fiches => { if (vivant) setFiches(fiches); });
    return () => { vivant = false; };
  }, [liste, ws.id, ws.plan, ws.plan_status]);
  const lignes = [
    ["Encaissé sur 30 jours", (f) => dollars(f.revenu_30j)], ["Croissance 30 jours", (f) => (f.g != null ? pct(f.g) : "—")], ["Courbe 30 jours", (f) => <Courbe v={(f.jours ?? []).map((j) => (typeof j === "number" ? j : j.v))} h={36} />],
    ["Sur 12 mois", (f) => (f.revenus?.m12 ? dollars(f.revenus.m12) : "—")], ["Catégorie", (f) => f.categorie ?? "—"], ["Pour qui", (f) => f.pour_qui || f.persona || "—"],
    ["Prix", (f) => f.prix ?? "—"], ["Pays", (f) => PAYS[f.pays] ?? f.pays ?? "—"], ["Fondée", (f) => (f.fonde ? new Date(f.fonde).getFullYear() : "—")], ["Équipe", (f) => f.equipe ?? "—"], ["À vendre", (f) => (f.a_vendre ? "Oui" : "Non")],
  ];
  return (
    <div className="fixed inset-0 z-[76] grid place-items-center bg-[#0B1B33]/40 p-3 backdrop-blur-sm [animation:apparait_.2s_ease-out]" onClick={fermer}>
      <div role="dialog" aria-modal="true" aria-label="Comparer des entreprises" onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-[980px] overflow-auto rounded-[24px] bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between"><h2 className="text-[20px] font-semibold text-[#0B1B33]">Comparer</h2><button onClick={fermer} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-full hover:bg-[#F2F6FC]">✕</button></div>
        {!fiches ? <div className="mt-4 h-[300px] animate-pulse rounded-2xl bg-[#E9EEF5]" /> : (
          <table className="mt-4 w-full min-w-[560px] border-separate border-spacing-0 text-left text-[14.5px]">
            <thead><tr><th className="w-[150px]" />{fiches.map((f) => <th key={f.domaine} className="px-3 pb-3 align-bottom"><button onClick={() => ouvrir(f)} className="flex items-center gap-2 text-left"><LogoSite domaine={f.domaine} nom={f.nom} petit /><span><span className="block text-[15.5px] font-semibold text-[#0B1B33] hover:text-[#1765E8]">{f.nom}</span><span className="block text-[14.5px] font-normal text-[#5B6B80]">{f.domaine}</span></span></button></th>)}</tr></thead>
            <tbody>{lignes.map(([l, val]) => <tr key={l}><th className="border-t border-[#EEF2F7] py-2.5 pr-3 align-top text-[14.5px] font-medium text-[#5B6B80]">{l}</th>{fiches.map((f) => <td key={f.domaine} className="border-t border-[#EEF2F7] px-3 py-2.5 align-top text-[#0B1B33]">{val(f)}</td>)}</tr>)}</tbody>
          </table>)}
        <p className="mt-3 text-[14px] text-[#52647B]">Revenus vérifiés via TrustMRR, en dollars. Un revenu n'est pas un bénéfice.</p>
      </div>
    </div>
  );
}

// Favoris, recherches et brouillons rangés par compte et par espace (#168, dev)
export default function ExplorerDecouverte() {
  const { ws, session } = useWs();
  const scope = scopeFor(ws?.id, session?.user?.id);
  return scope ? <ExplorerSession key={scope} scope={scope} ws={ws} user={session.user.id} /> : null;
}
function ExplorerSession({ scope, ws, user }) {
  const nav = useNavigate();
  const location = useLocation();
  const ficheV7 = location.state?.ficheV7;
  const entree = location.state?.decouverteV7;
  const decouverte = entree?.workspace === ws.id && entree?.user === user ? entree : null;
  const toast = useToast();
  const RECHERCHES = scope + "recherches", FAVORIS = scope + "favoris";
  const [brief, setBrief] = useState(() => domaineV7(decouverte?.item?.domaine) ? decouverte.item : null);
  const closeBrief = () => {
    setBrief(null);
    if (!decouverte?.item) return;
    const { decouverteV7, ...state } = location.state;
    nav(location.pathname + location.search, { replace: true, state });
  };
  const objectif = ws?.profile?.objectif ?? null;
  const draft=normaliserBrouillon(ws?.profile?.onboarding_v1);
  const hasGoal=["idee","validation"].includes(draft.intent);
  const legacy=planV1(ws)==="legacy";
  const [tab,setTab]=useState("pour_toi"),[catalogueText,setCatalogueText]=useState(""),[catalogueQuery,setCatalogueQuery]=useState(""),[count,setCount]=useState(null),[sort,setSort]=useState("pertinence");
  useEffect(()=>{let active=true;supabase.rpc("saas_compte_public").then(({data,error})=>{if(active&&!error)setCount(lireCompteurCatalogue(data))}).catch(()=>{});return()=>{active=false}},[]);
  const [type, setType] = useState("idees"), [q, setQ] = useState(""), [lieu, setLieu] = useState(""), [budget, setBudget] = useState("");
  const [res, setRes] = useState(null), [occupe, setOccupe] = useState(false);
  const [accueil, setAccueil] = useState(null), [filtres, setFiltres] = useState(() => ({ categorie: decouverte?.categorie || (hasGoal ? draft.category : "") || "", pays: "", anciennete: "", revenu_min: decouverte?.revenu_min ? String(decouverte.revenu_min) : "" }));
  const [projet, setProjet] = useState(undefined);
  const [recentes, setRecentes] = useState(() => lire(RECHERCHES, [])), [favoris, setFavoris] = useState(() => lire(FAVORIS, []));
  const [fiche, setFiche] = useState(null);
  const [aComparer, setAComparer] = useState(() => {
    const liste = Array.isArray(decouverte?.comparaison) ? decouverte.comparaison : [];
    const uniques = new Map();
    for (const carte of liste.slice(0, 3)) {
      const domaine = domaineV7(carte?.domaine);
      if (domaine) uniques.set(domaine, { domaine, nom: typeof carte.nom === "string" ? carte.nom.slice(0, 120) : domaine });
    }
    return [...uniques.values()];
  });
  const [comparaison, setComparaison] = useState(aComparer.length >= 2);
  const t = TYPES.find((x) => x.id === type);
  const actifs = Object.values(filtres).filter(Boolean).length;

  // Reprendre une adresse ou une recherche choisie sur l'accueil. La fiche est une
  // lecture du catalogue ; la recherche ne démarre qu'au clic explicite sur Chercher.
  useEffect(() => {
    try {
      const entree = consommerEntreeV7(localStorage, VERS_EXPLORER);
      if (entree?.type === "adresse") setFiche(entree.texte);
      else if (domaineV7(ficheV7)) setFiche(domaineV7(ficheV7));
      if (entree?.type === "inspiration") { setType("idees"); setQ(entree.texte); setCatalogueText(entree.texte); setCatalogueQuery(entree.texte); setTab("catalogue"); }
    } catch { /* stockage indisponible */ }
  }, [scope, ficheV7]);

  // Le projet choisi du membre sert à « Sélectionné pour toi » (son métier et son pitch, rien d'autre)
  useEffect(() => {
    supabase.from("saas_apps").select("id, spec->pitch, spec->site->metier").eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire)").order("at", { ascending: false }).limit(12)
      .then(({ data }) => { const l = data ?? []; setProjet(l.find((p) => p.id === lireProjetChoisi(ws.id)) ?? l[0] ?? null); }, () => setProjet(null));
  }, [ws.id]);
  useEffect(() => {
    if (projet === undefined) return;
    // Gardé 6 h sur l'appareil (les revenus ne bougent qu'une fois par jour) : affichage immédiat, puis mise à jour discrète
    const corps = { workspace_id: ws.id, objectif, metier: projet?.metier || draft.category || null, pitch: projet?.pitch || draft.idea || null, ...Object.fromEntries(Object.entries(filtres).map(([k, v]) => [k, v || null])) };
    const cle = scope + "accueil:" + JSON.stringify(corps);
    let garde = null; try { const x = JSON.parse(localStorage.getItem(cle) ?? "null"); if (x && Date.now() - x.at < 6 * 3600e3) garde = x.data; } catch { /* rien */ }
    if (garde) setAccueil(garde); else setAccueil((a) => (a ? { ...a, charge: true } : null));
    let vivant = true;
    fn("v/explorer-accueil", corps).then((d) => {
      if (!vivant) return; setAccueil(d);
      try { for (const k of Object.keys(localStorage)) if (k.startsWith(scope + "accueil:") && k !== cle) localStorage.removeItem(k); localStorage.setItem(cle, JSON.stringify({ at: Date.now(), data: d })); } catch { /* stockage plein */ }
    }, () => { if (vivant && !garde) setAccueil({ rubriques: [], marches: [], erreur: true }); });
    return () => { vivant = false; };
  }, [ws.id, objectif, projet, filtres, scope, draft.category, draft.idea]);

  const chercher = useCallback(async (d) => {
    if (d.q.trim().length < 3) { toast("Précise ce que tu cherches.", "bad"); return; }
    setType(d.type); setQ(d.q); setLieu(d.lieu ?? ""); setBudget(d.budget ?? "");
    setOccupe(true); setRes(null);
    setTimeout(() => document.getElementById("explorer-resultats")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    try {
      const r = await fn("v/explorer", { workspace_id: ws.id, type: d.type, q: d.q, lieu: d.lieu || null, budget: d.budget === "" || d.budget == null ? null : Number(d.budget) });
      setRes({ ...r, contexte: { q: d.q, lieu: d.lieu, budget: d.budget } });
      const suite = [{ type: d.type, q: d.q.trim(), lieu: d.lieu ?? "", budget: d.budget ?? "" }, ...recentes.filter((x) => !(x.type === d.type && x.q === d.q.trim()))].slice(0, 6);
      setRecentes(suite); ecrire(RECHERCHES, suite);
    } catch (x) { toast(x?.message ?? "Recherche impossible pour le moment.", "bad"); }
    finally { setOccupe(false); }
  }, [ws.id, recentes, toast]);
  const basculer = (c) => {
    const dans = favoris.some((f) => f.domaine === c.domaine);
    const suite = dans ? favoris.filter((f) => f.domaine !== c.domaine) : [c, ...favoris].slice(0, 30);
    setFavoris(suite); ecrire(FAVORIS, suite); toast(dans ? "Retiré des favoris." : "Ajouté aux favoris.", "good");
  };
  const comparer = (c) => setAComparer((l) => (l.some((x) => x.domaine === c.domaine) ? l.filter((x) => x.domaine !== c.domaine) : l.length >= 3 ? (toast("3 entreprises au maximum.", "bad"), l) : [...l, c]));
  const versMingoo = (texte, brouillon = false) => transfer(nav,toast,scope,"chat",{texte,brouillon});
  const versBureau = data => transfer(nav,toast,scope,"bureau",data);
  const ouvrir = (c) => { setComparaison(false); setFiche(c.domaine); };
  const create = c => setBrief({domaine:c.domaine,nom:c.nom,fait:c.fait});
  const rendu = (c, large) => <CarteEntreprise key={c.domaine} c={c} large={large} favori={favoris.some((f) => f.domaine === c.domaine)} basculer={basculer} ouvrir={ouvrir} compare={aComparer.some((x) => x.domaine === c.domaine)} comparer={comparer} onCreate={create} />;
  const tt = res ? TYPES.find((x) => x.id === res.type) ?? t : t;
  const rubriques=accueil?.rubriques??[];
  const tendances=rubriques.find(r=>r.id==="montent")?.cartes??[];
  const personnalise=rubriques.find(r=>r.id==="pour_toi");
  const autres=[...new Map(rubriques.flatMap(r=>r.cartes??[]).map(c=>[c.domaine,c])).values()];
  const selection=personnalise?.cartes??autres.slice().sort((a,b)=>hasGoal?Math.abs(a.revenu_30j-draft.goal)-Math.abs(b.revenu_30j-draft.goal):0).slice(0,12);
  const allCards=tab==="tendances"?tendances:tab==="favoris"?favoris:selection;
  const sorted=allCards.slice().sort((a,b)=>sort==="revenus"?(Number(b.revenu_30j)||0)-(Number(a.revenu_30j)||0):sort==="croissance"?(b.croissance??-Infinity)-(a.croissance??-Infinity):0);
  const changeTab=t=>{if(t!==tab){setFiltres({categorie:t==="pour_toi"&&hasGoal?draft.category:"",pays:"",anciennete:"",revenu_min:""});setTab(t);setSort("pertinence")}};

  return (
    <div className="mx-auto w-full max-w-[1600px] py-2 text-[#10243E]">
      <style>{"@keyframes apparait{from{opacity:0}to{opacity:1}}@keyframes glisse{from{transform:translateX(40px);opacity:.4}to{transform:none;opacity:1}}"}</style>
      <ExplorerHeader tab={tab} onTab={changeTab} query={catalogueText} onQuery={setCatalogueText} onSearch={()=>{setCatalogueQuery(catalogueText.trim());changeTab("catalogue")}} goal={hasGoal?draft.goal:null} category={hasGoal?draft.category:null} count={count}/>
      {!legacy && <QuotaBingoo workspaceId={ws.id} fields={["fiches", "rapports"]}/>}
      {legacy&&tab==="catalogue"&&<details className="mt-4 rounded-2xl border border-[#E0E9F4] bg-white p-3"><summary className="cursor-pointer text-sm font-semibold text-[#52647B]">Recherche d’idées et marchés avec Mingoo</summary>          <form onSubmit={(e) => { e.preventDefault(); chercher({ type, q, lieu, budget }); }} className="mt-3 rounded-[20px] bg-white p-3 shadow-[0_8px_24px_rgba(23,65,123,.09)] sm:mt-5 sm:p-4">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F2F6FC] p-1 sm:inline-grid sm:grid-flow-col sm:grid-cols-none sm:gap-1.5" role="radiogroup" aria-label="Que cherches-tu ?">
              {TYPES.map((x) => <button type="button" key={x.id} role="radio" aria-checked={type === x.id} onClick={() => setType(x.id)} className={`whitespace-nowrap rounded-lg px-3 py-2.5 text-[15px] font-semibold transition sm:px-4 sm:py-2 ${type === x.id ? "bg-[#0B1B33] text-white shadow-sm" : "text-[#0B1B33] hover:bg-white"}`}>{x.titre}</button>)}
            </div>
            <div className="mt-3 flex flex-col gap-2 lg:flex-row">
              <label className="sr-only" htmlFor="explorer-q">Ta recherche</label>
              <input id="explorer-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder={t.aide} className="placeholder:text-slate-500 min-w-0 flex-1 rounded-xl border border-[#D9E1EC] px-4 py-3 text-[16px] outline-none focus:border-[#1765E8]" />
              <div className="flex gap-2">
                <input value={lieu} onChange={(e) => setLieu(e.target.value)} maxLength={80} placeholder="Lieu" aria-label="Lieu (facultatif)" className="min-w-0 w-full rounded-xl border border-[#D9E1EC] px-2 py-3 text-base placeholder:text-slate-500 sm:px-3 outline-none focus:border-[#1765E8] lg:w-36" />
                <input value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="Budget €" aria-label="Budget en euros (facultatif)" className="min-w-0 w-full rounded-xl border border-[#D9E1EC] px-2 py-3 text-base placeholder:text-slate-500 sm:px-3 outline-none focus:border-[#1765E8] lg:w-32" />
                <button disabled={occupe} className="shrink-0 rounded-xl bg-[#0B1B33] px-3 sm:px-5 py-3 text-[15.5px] font-semibold text-white transition hover:brightness-110 active:scale-95 disabled:opacity-60">{occupe ? "Mingoo cherche…" : "Chercher"}</button>
              </div>
            </div>
          </form>
          {recentes.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
            <span className="shrink-0 py-1.5 text-[14.5px] font-semibold text-slate-700">Récentes :</span>
            {recentes.map((r) => <button key={`${r.type}|${r.q}`} onClick={() => chercher(r)} className="max-w-[260px] shrink-0 truncate rounded-full bg-[#0B1B33]/85 px-3 py-1.5 text-[14.5px] font-medium text-white backdrop-blur-md hover:bg-[#0B1B33]/75">{r.q}</button>)}
          </div>}
</details>}
      {legacy&&tab==="catalogue"&&(occupe || res) && <section id="explorer-resultats" className="mt-6 scroll-mt-4" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[20px] font-semibold text-[#0B1B33]">{tt.titre} · « {q} »</h2>
          {res && <button onClick={() => setRes(null)} className="text-[14px] font-semibold text-[#1765E8]">Fermer</button>}
        </div>
        {occupe && <div className="mt-3 grid gap-3 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[120px] animate-pulse rounded-2xl bg-[#E9EEF5]" />)}</div>}
        {res && <>
          {res.message && <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[14.5px] text-amber-900">{res.message}</p>}
          {res.actualise_le && <p className="mt-2 text-[14.5px] text-[#5B6B80]">Recherche du {new Date(res.actualise_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}{res.depuis_cache ? " (déjà faite récemment, sans coût)" : ""}{res.simule ? " · simulation" : ""}.</p>}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {(res.resultats ?? []).map((x, i) => (
              <article key={i} className="rounded-2xl border border-[#E3E8F0] bg-white p-4 [animation:apparait_.3s_ease-out]">
                <h3 className="text-[16px] font-semibold text-[#0B1B33]">{String(x[tt.champ] ?? "")}</h3>
                <p className="mt-1 text-[14.5px] leading-relaxed text-[#3A4A60]">{tt.detail(x).filter(Boolean).join(" · ")}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {x.source && <a href={x.source} target="_blank" rel="noopener noreferrer" className="text-[14.5px] font-medium text-[#1765E8] underline underline-offset-2">Source : {hote(x.source)}</a>}
                  {res.type === "idees" && <button onClick={() => setBrief({ ...x, ...res.contexte })} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[14.5px] font-semibold text-white">Lancer cette idée</button>}
                  {res.type === "fournisseurs" && <button onClick={() => { versBureau({ raccourci: "fournisseurs", texte: q, at: Date.now() });  }} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[14.5px] font-semibold text-[#0B1B33]">Demander des devis (mission)</button>}
                </div>
              </article>
            ))}
          </div>
          {!res.resultats?.length && !res.reussites?.length && <p className="mt-3 rounded-xl border border-dashed border-[#D9E1EC] p-5 text-[14.5px] text-[#5B6B80]">Aucun résultat vérifiable pour cette recherche. Reformule-la ou élargis le lieu.</p>}
          {!!res.reussites?.length && <Rangee id="reussites" titre="Ils l'ont déjà fait" aide="Revenus vérifiés chez leur outil de paiement." cartes={res.reussites.map((r) => ({ ...r, croissance: null, fragile: false }))} rendu={rendu} />}
        </>}
      </section>}

      {tab==="tendances"&&accueil?.marches?.length > 0 && <section className="mt-6 rounded-[22px] border border-[#E3E8F0] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-semibold text-[#0B1B33]">Les marchés qui montent</h2>
          <p className="text-[14.5px] text-[#5B6B80]">Part des entreprises en croissance de plus de 10 % sur 30 jours</p>
        </div>
        <ul className="mt-3 grid gap-x-8 gap-y-2 md:grid-cols-2">
          {accueil.marches.map((m) => (
            <li key={m.categorie}><button onClick={() => setFiltres((f) => ({ ...f, categorie: f.categorie === m.categorie ? "" : m.categorie }))} aria-pressed={filtres.categorie === m.categorie} className={`w-full rounded-xl px-2 py-1.5 text-left transition ${filtres.categorie === m.categorie ? "bg-[#EAF2FF]" : "hover:bg-[#F7F9FC]"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-[15px]"><span className="min-w-0 break-words font-semibold text-[#0B1B33]">{m.categorie}</span><span className="shrink-0 whitespace-nowrap text-[14px] text-[#5B6B80]">{m.en_croissance} sur {m.n} · <strong className="text-[#0B1B33]">{m.part_croissance} %</strong></span></div>
              <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-[#EEF2F7]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] transition-all duration-700" style={{ width: `${Math.min(100, m.part_croissance)}%` }} />
                <span className="absolute inset-y-0 left-1/2 w-px bg-white" aria-hidden />
              </div>
            </button></li>
          ))}
        </ul>
        <p className="mt-2 px-2 text-[14.5px] text-[#52647B]">Barre entière = 100 % ; le trait blanc marque 50 %. Clique sur un marché pour filtrer la page.</p>
      </section>}

      {tab!=="favoris"&&<section className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E0E9F4] bg-white p-3" aria-label="Filtres">
        <select value={filtres.categorie} onChange={(e) => setFiltres({ ...filtres, categorie: e.target.value })} aria-label="Secteur" className={champ}><option value="">Tous les secteurs</option>{(accueil?.filtres?.categories ?? []).map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select value={filtres.pays} onChange={(e) => setFiltres({ ...filtres, pays: e.target.value })} aria-label="Pays" className={champ}><option value="">Tous les pays</option>{(accueil?.filtres?.pays ?? []).map((p) => <option key={p} value={p}>{PAYS[p] ?? p}</option>)}</select>
        <select value={filtres.anciennete} onChange={(e) => setFiltres({ ...filtres, anciennete: e.target.value })} aria-label="Ancienneté" className={champ}><option value="">Toute ancienneté</option><option value="moins1">Moins d'un an</option><option value="1a3">1 à 3 ans</option><option value="plus3">Plus de 3 ans</option></select>
        <select value={filtres.revenu_min} onChange={(e) => setFiltres({ ...filtres, revenu_min: e.target.value })} aria-label="Revenu minimum" className={champ}><option value="">Tous revenus</option><option value="1000">1 000 $/mois et plus</option><option value="10000">10 000 $/mois et plus</option><option value="50000">50 000 $/mois et plus</option></select>
        {actifs > 0 && <button onClick={() => setFiltres({ categorie: "", pays: "", anciennete: "", revenu_min: "" })} className="rounded-full px-3 py-2 text-[14px] font-semibold text-[#1765E8] hover:bg-[#EAF2FF]">Tout effacer ({actifs})</button>}
        {accueil?.total != null && <span className="ml-auto text-[14.5px] text-[#5B6B80]">{accueil.total.toLocaleString("fr-FR")} entreprises</span>}
      </section>}

      {tab==="catalogue"&&<CatalogueSaas key={catalogueQuery} searchQuery={catalogueQuery} workspaceId={ws.id} categorie={filtres.categorie} pays={filtres.pays} anciennete={filtres.anciennete} revenuMin={filtres.revenu_min} onOpen={ouvrir} onLaunch={create}/>}
      {tab!=="catalogue"&&<section className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold tracking-tight text-[#0B1B33]">{tab==="tendances"?"Les SaaS qui décollent":tab==="favoris"?"Mes favoris":personnalise?"Sélectionné pour toi":"Des opportunités à explorer"}</h2><p className="mt-1 text-sm text-[#52647B]">{tab==="tendances"?"Croissance vérifiée sur 30 jours.":tab==="favoris"?"Sauvegardés sur cet appareil.":hasGoal?"Encaissements historiques à comparer à ton objectif, sans garantie de résultat.":"Découvre des entreprises aux encaissements vérifiés."}</p></div><select aria-label="Trier les SaaS" value={sort} onChange={e=>setSort(e.target.value)} className={champ}><option value="pertinence">Pertinence</option><option value="revenus">Revenus décroissants</option><option value="croissance">Croissance décroissante</option></select></div>
        {tab!=="favoris"&&accueil===null?<div className={EXPLORER_GRID} role="status" aria-label="Chargement">{Array.from({length:6},(_,i)=><div key={i} className="h-80 animate-pulse rounded-2xl bg-[#E4EBF5]"/>)}</div>:tab!=="favoris"&&accueil?.erreur?<p className="rounded-2xl border border-[#D9E1EC] bg-white p-5 text-sm text-[#52647B]">Les entreprises vérifiées sont indisponibles pour le moment. <button className="font-semibold text-blue-700" onClick={()=>changeTab("catalogue")}>Ouvrir le catalogue</button></p>:!sorted.length?<p className="rounded-2xl border border-[#D9E1EC] bg-white p-5 text-sm text-[#52647B]">{tab==="favoris"?"Tu n’as pas encore sauvegardé de SaaS.":"Aucun SaaS ne correspond à ces critères."} <button className="font-semibold text-blue-700" onClick={()=>changeTab(tab==="favoris"?"pour_toi":"catalogue")}>Explorer les SaaS</button></p>:<div className={EXPLORER_GRID+" "+(tab!=="favoris"&&accueil?.charge?"opacity-60":"")}>{sorted.map(c=>rendu(c,true))}</div>}
        {tab==="pour_toi"&&sorted.length>0&&<button onClick={()=>changeTab("catalogue")} className="mt-5 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700">Explorer tout le catalogue →</button>}
      </section>}
      {accueil?.verifie_le && <p className="mt-6 text-[14px] text-[#52647B]">Revenus vérifiés chez leur outil de paiement (via TrustMRR), en dollars ; revenus jugés suspects exclus. Dernière mise à jour : {new Date(accueil.verifie_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}. Un revenu n'est pas un bénéfice.</p>}

      {aComparer.length > 0 && <div className="fixed inset-x-3 bottom-[calc(var(--bas-mobile,0px)+12px)] z-[60] mx-auto flex max-w-[620px] items-center gap-2 rounded-2xl bg-[#0B1B33] p-2.5 pl-4 text-white shadow-2xl [animation:apparait_.2s_ease-out]">
        <span className="flex-1 truncate text-[14.5px]">{aComparer.map((c) => c.nom).join(" · ")}</span>
        <button onClick={() => setAComparer([])} className="rounded-lg px-2.5 py-2 text-[14px] text-white/80 hover:text-white">Vider</button>
        <button disabled={aComparer.length < 2} onClick={() => setComparaison(true)} className="rounded-xl bg-white px-4 py-2 text-[14.5px] font-semibold text-[#0B1B33] disabled:opacity-50">{aComparer.length < 2 ? "Choisis-en une autre" : `Comparer (${aComparer.length})`}</button>
      </div>}
      {comparaison && <Comparateur liste={aComparer} ws={ws} fermer={() => setComparaison(false)} ouvrir={ouvrir} />}
      {fiche && <Fiche key={ws.id + ":" + fiche} versBureau={versBureau} domaine={fiche} ws={ws} fermer={() => setFiche(null)} favori={favoris.some((f) => f.domaine === fiche)} basculer={basculer} versMingoo={versMingoo} preparer={(f) => { setFiche(null); setBrief(f); }} />}
      {brief && <BriefExplorer item={brief} scope={scope} workspace={ws.id} close={closeBrief} />}
    </div>
  );
}

