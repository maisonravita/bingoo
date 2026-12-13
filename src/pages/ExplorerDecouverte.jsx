import BriefExplorer from "../components/BriefExplorer";
import {scopeFor} from "../lib/briefExplorer.js";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";

// Explorer (13 déc. 2026, refonte demandée par Jean) : une page de découverte qui s'ouvre pleine, sans IA à chaque visite.
// Accueil (v/explorer-accueil) : entreprises aux revenus VÉRIFIÉS (TrustMRR), marchés où la part d'entreprises en croissance est la plus forte,
// rubriques ordonnées selon l'objectif du membre. Recherche (v/explorer) : idées, marchés, fournisseurs, tendances, chaque résultat sourcé,
// cache 7 jours. Recherches récentes et favoris : sur cet appareil.
const TYPES = [
  { id: "idees", titre: "Idées", aide: "Ex. : activité à lancer avec 3 000 € à Lyon", champ: "titre", detail: (x) => [x.pourquoi, x.investissement_eur != null ? `~${x.investissement_eur} €` : null, x.delai_semaines != null ? `${x.delai_semaines} sem.` : null] },
  { id: "marches", titre: "Marchés", aide: "Ex. : la livraison de repas aux entreprises en France", champ: "marche", detail: (x) => [x.signal, x.tendance ? `tendance : ${x.tendance}` : null, Array.isArray(x.acteurs) && x.acteurs.length ? `acteurs : ${x.acteurs.slice(0, 4).join(", ")}` : null] },
  { id: "fournisseurs", titre: "Fournisseurs", aide: "Ex. : gobelets compostables personnalisés", champ: "nom", detail: (x) => [x.pays, x.prix_unitaire != null ? `${x.prix_unitaire} €/u` : null, x.moq != null ? `min. ${x.moq}` : null, x.delai_jours != null ? `${x.delai_jours} j` : null] },
  { id: "tendances", titre: "Tendances", aide: "Ex. : ce qui monte dans la cosmétique naturelle", champ: "tendance", detail: (x) => [x.signal, x.depuis ? `depuis ${x.depuis}` : null] },
];
const BUDGETS = [500, 2000, 5000, 15000];
const SUGGESTIONS = {
  idee: [["idees", "Activité à lancer seul depuis chez soi"], ["tendances", "Ce qui monte chez les indépendants en France"], ["marches", "Services aux petites entreprises locales"]],
  creer: [["idees", "SaaS simple pour un métier précis"], ["tendances", "Outils IA que les PME adoptent"], ["marches", "Logiciels pour artisans du bâtiment"]],
  vendre: [["marches", "Qui achète des sites internet en France"], ["tendances", "Canaux d'acquisition qui marchent en 2026"], ["idees", "Offre récurrente à ajouter à mon activité"]],
  diriger: [["fournisseurs", "Fournitures de bureau en gros"], ["tendances", "Ce qui change pour les TPE en 2027"], ["marches", "Mon marché et ses concurrents"]],
};

const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const dollars = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} M$` : n >= 1e4 ? `${Math.round(n / 1e3)} k$` : `${Math.round(n).toLocaleString("fr-FR")} $`);

function LogoSite({ domaine, nom }) {
  const [ko, setKo] = useState(false);
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#E3E8F0] bg-white text-[17px] font-bold text-[#3A4A60]">
      {ko ? String(nom || domaine)[0].toUpperCase()
        : <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domaine)}&sz=64`} alt="" width={28} height={28} loading="lazy" onError={() => setKo(true)} onLoad={(e) => { if (e.currentTarget.naturalWidth <= 16) setKo(true); }} />}
    </span>
  );
}

function CarteEntreprise({ c, favori, basculer, lancer }) {
  return (
    <article className="flex w-[290px] shrink-0 snap-start flex-col rounded-2xl border border-[#E3E8F0] bg-white p-4 shadow-[0_10px_30px_-24px_rgba(0,30,80,.6)] transition hover:-translate-y-0.5 hover:border-[#C9D4E4] sm:w-[300px]">
      <div className="flex items-start gap-3">
        <LogoSite domaine={c.domaine} nom={c.nom} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] font-semibold text-[#0B1B33]">{c.nom}</h3>
          <a href={`https://${c.domaine}`} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] text-[#5B6B80] hover:text-[#1765E8]">{c.domaine} ↗</a>
        </div>
        <button onClick={() => basculer(c)} aria-pressed={favori} aria-label={favori ? `Retirer ${c.nom} des favoris` : `Ajouter ${c.nom} aux favoris`} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[19px] transition active:scale-90 ${favori ? "text-[#F59E0B]" : "text-[#B8C2D1] hover:text-[#F59E0B]"}`}>{favori ? "★" : "☆"}</button>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <div><p className="text-[22px] font-bold leading-none text-[#0B1B33]">{dollars(c.revenu_30j)}</p><p className="mt-1 text-[12px] font-medium text-[#16A34A]">● vérifié · 30 derniers jours</p></div>
        {c.croissance != null && <span className={`rounded-full px-2 py-0.5 text-[13px] font-bold ${c.croissance > 0 ? "bg-[#DCFCE7] text-[#15803D]" : c.croissance < 0 ? "bg-[#FEE2E2] text-[#B91C1C]" : "bg-[#F1F5F9] text-[#475569]"}`}>{c.croissance > 0 ? "+" : ""}{String(c.croissance).replace(".", ",")} %</span>}
      </div>
      {c.fragile && <p className="mt-1.5 text-[12.5px] text-amber-700">Forte croissance sur un petit revenu : encore fragile.</p>}
      <p className="mt-2 line-clamp-2 min-h-[40px] text-[13.5px] leading-snug text-[#3A4A60]">{c.fait || c.pour_qui || c.categorie || "—"}</p>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-medium">
        {c.categorie && <span className="rounded-full bg-[#F2F6FC] px-2 py-0.5 text-[#3A4A60]">{c.categorie}</span>}
        {c.a_vendre && <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[#92400E]">À vendre</span>}
        {c.fonde && <span className="rounded-full bg-[#F2F6FC] px-2 py-0.5 text-[#3A4A60]">depuis {new Date(c.fonde).getFullYear()}</span>}
      </div>
      <button onClick={() => lancer(c)} className="mt-auto rounded-lg bg-[#0B1B33] px-3 py-2 text-[13.5px] font-semibold text-white transition active:scale-95 [margin-top:12px]">Lancer ma version avec Mingoo</button>
    </article>
  );
}

export default function ExplorerDecouverte() {
  const { ws,session } = useWs();
  const scope=scopeFor(ws?.id,session?.user?.id);
  return scope?<ExplorerSession key={scope} scope={scope} ws={ws} user={session.user.id}/>:null;
}
function ExplorerSession({scope,ws,user}){
  const nav = useNavigate();
  const toast = useToast();
  const RECHERCHES=scope+"recherches", FAVORIS=scope+"favoris";
  const [item,lancer]=useState(null);
  const objectif = ws?.profile?.objectif ?? null;
  const [type, setType] = useState("idees"), [q, setQ] = useState(""), [lieu, setLieu] = useState(""), [budget, setBudget] = useState("");
  const [res, setRes] = useState(null), [occupe, setOccupe] = useState(false);
  const [accueil, setAccueil] = useState(null), [categorie, setCategorie] = useState(null);
  const [recentes, setRecentes] = useState(() => lire(RECHERCHES, [])), [favoris, setFavoris] = useState(() => lire(FAVORIS, []));
  const t = TYPES.find((x) => x.id === type);

  useEffect(() => {
    setAccueil((a) => (a ? { ...a, charge: true } : null));
    fn("v/explorer-accueil", { workspace_id: ws.id, categorie, objectif }).then(setAccueil, () => setAccueil({ rubriques: [], marches: [], erreur: true }));
  }, [ws.id, categorie, objectif]);

  const chercher = useCallback(async (d) => {
    if (d.q.trim().length < 3) { toast("Précise ce que tu cherches.", "bad"); return; }
    setType(d.type); setQ(d.q); setLieu(d.lieu ?? ""); setBudget(d.budget ?? "");
    setOccupe(true); setRes(null);
    try {
      const r = await fn("v/explorer", { workspace_id: ws.id, type: d.type, q: d.q, lieu: d.lieu || null, budget: d.budget === "" || d.budget == null ? null : Number(d.budget) });
      setRes({...r,contexte:{q:d.q,lieu:d.lieu,budget:d.budget}});
      const suite = [{ type: d.type, q: d.q.trim(), lieu: d.lieu ?? "", budget: d.budget ?? "" }, ...recentes.filter((x) => !(x.type === d.type && x.q === d.q.trim()))].slice(0, 6);
      setRecentes(suite); ecrire(RECHERCHES, suite);
      setTimeout(() => document.getElementById("explorer-resultats")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (x) { toast(x?.message ?? "Recherche impossible pour le moment.", "bad"); }
    finally { setOccupe(false); }
  }, [ws.id, recentes, toast]);
  const basculer = (c) => {
    const dans = favoris.some((f) => f.domaine === c.domaine);
    const suite = dans ? favoris.filter((f) => f.domaine !== c.domaine) : [c, ...favoris].slice(0, 30);
    setFavoris(suite); ecrire(FAVORIS, suite); toast(dans ? "Retiré des favoris." : "Ajouté aux favoris.", "good");
  };
  const tt = res ? TYPES.find((x) => x.id === res.type) ?? t : t;
  const maxPart = Math.max(1, ...(accueil?.marches ?? []).map((m) => m.part_croissance));

  return (
    <div className="mx-auto w-full max-w-[1180px] py-2">
      {item&&<BriefExplorer item={item} scope={scope} user={user} workspace={ws.id} close={()=>lancer(null)}/>}
      {/* En-tête et recherche */}
      <section className="relative overflow-hidden rounded-[28px] p-5 sm:p-7" style={{ background: "url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg) center/cover, #3B82F6" }}>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B3F8F]/30 to-[#0B3F8F]/45" aria-hidden />
        <div className="relative">
          <h1 className="text-[30px] font-semibold leading-tight text-white drop-shadow-[0_2px_8px_rgba(0,30,80,.5)] sm:text-[36px]">Explorer</h1>
          <p className="mt-1 max-w-[640px] text-[15.5px] font-medium text-white/95 drop-shadow-[0_1px_4px_rgba(0,30,80,.5)]">Ce qui marche vraiment, chiffres vérifiés à l'appui. Et Mingoo cherche pour toi des idées, des marchés, des fournisseurs et des tendances.</p>
          <form onSubmit={(e) => { e.preventDefault(); chercher({ type, q, lieu, budget }); }} className="mt-5 rounded-[22px] bg-white p-3 shadow-[0_30px_70px_-28px_rgba(0,30,80,.7)] sm:p-4">
            <div className="flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Que cherches-tu ?">
              {TYPES.map((x) => <button type="button" key={x.id} role="radio" aria-checked={type === x.id} onClick={() => setType(x.id)} className={`shrink-0 rounded-full px-4 py-2 text-[14.5px] font-semibold transition ${type === x.id ? "bg-[#0B1B33] text-white" : "bg-[#F2F6FC] text-[#0B1B33] hover:bg-[#E6EEF9]"}`}>{x.titre}</button>)}
            </div>
            <div className="mt-3 flex flex-col gap-2 lg:flex-row">
              <label className="sr-only" htmlFor="explorer-q">Ta recherche</label>
              <input id="explorer-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder={t.aide} className="min-w-0 flex-1 rounded-xl border border-[#D9E1EC] px-4 py-3 text-[16px] outline-none focus:border-[#1765E8]" />
              <div className="flex gap-2">
                <input value={lieu} onChange={(e) => setLieu(e.target.value)} maxLength={80} placeholder="Lieu" aria-label="Lieu (facultatif)" className="w-full rounded-xl border border-[#D9E1EC] px-3 py-3 text-[15px] outline-none focus:border-[#1765E8] lg:w-36" />
                <input value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="Budget €" aria-label="Budget en euros (facultatif)" className="w-full rounded-xl border border-[#D9E1EC] px-3 py-3 text-[15px] outline-none focus:border-[#1765E8] lg:w-32" />
                <button disabled={occupe} className="shrink-0 rounded-xl bg-[#1765E8] px-6 py-3 text-[15.5px] font-semibold text-white transition hover:brightness-110 active:scale-95 disabled:opacity-60">{occupe ? "Mingoo cherche…" : "Chercher"}</button>
              </div>
            </div>
          </form>
          {recentes.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[13.5px] font-semibold text-white/90">Récentes :</span>
            {recentes.map((r) => <button key={`${r.type}|${r.q}`} onClick={() => chercher(r)} className="max-w-[260px] truncate rounded-full bg-[#0B1B33]/55 px-3 py-1.5 text-[13.5px] font-medium text-white backdrop-blur-md hover:bg-[#0B1B33]/75">{r.q}</button>)}
          </div>}
        </div>
      </section>

      {/* Résultats de recherche */}
      {(occupe || res) && <section id="explorer-resultats" className="mt-6 scroll-mt-4" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[20px] font-semibold text-[#0B1B33]">{tt.titre} · « {q} »</h2>
          {res && <button onClick={() => setRes(null)} className="text-[14px] font-semibold text-[#1765E8]">Fermer</button>}
        </div>
        {occupe && <div className="mt-3 grid gap-3 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[120px] animate-pulse rounded-2xl bg-[#E9EEF5]" />)}</div>}
        {res && <>
          {res.message && <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[14.5px] text-amber-900">{res.message}</p>}
          {res.actualise_le && <p className="mt-2 text-[13.5px] text-[#5B6B80]">Recherche du {new Date(res.actualise_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}{res.depuis_cache ? " (déjà faite récemment, sans coût)" : ""}{res.simule ? " · simulation" : ""}.</p>}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {(res.resultats ?? []).map((x, i) => (
              <article key={i} className="rounded-2xl border border-[#E3E8F0] bg-white p-4">
                <h3 className="text-[16px] font-semibold text-[#0B1B33]">{String(x[tt.champ] ?? "")}</h3>
                <p className="mt-1 text-[14.5px] leading-relaxed text-[#3A4A60]">{tt.detail(x).filter(Boolean).join(" · ")}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {x.source && <a href={x.source} target="_blank" rel="noopener noreferrer" className="text-[13.5px] font-medium text-[#1765E8] underline underline-offset-2">Source : {hote(x.source)}</a>}
                  {res.type === "idees" && <button onClick={() => lancer({...x,...res.contexte})} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[13.5px] font-semibold text-white">Lancer cette idée avec Mingoo</button>}
                  {res.type === "fournisseurs" && <button onClick={() => nav("/explorer/bureau")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[13.5px] font-semibold text-[#0B1B33]">Demander des devis (mission)</button>}
                </div>
              </article>
            ))}
          </div>
          {!res.resultats?.length && !res.reussites?.length && <p className="mt-3 rounded-xl border border-dashed border-[#D9E1EC] p-5 text-[14.5px] text-[#5B6B80]">Aucun résultat vérifiable pour cette recherche. Reformule-la ou élargis le lieu.</p>}
          {!!res.reussites?.length && <>
            <h3 className="mt-6 text-[17px] font-semibold text-[#0B1B33]">Ils l'ont déjà fait (revenus vérifiés)</h3>
            <div className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto px-1 pb-2">{res.reussites.map((r) => <CarteEntreprise key={r.domaine} c={{ ...r, croissance: null, fragile: false }} favori={favoris.some((f) => f.domaine === r.domaine)} basculer={basculer} lancer={lancer} />)}</div>
          </>}
        </>}
      </section>}

      {/* Idées et suggestions */}
      <section className="mt-6 grid gap-3 lg:grid-cols-2">
        <div className="rounded-[22px] border border-[#E3E8F0] bg-white p-4">
          <h2 className="text-[17px] font-semibold text-[#0B1B33]">Des idées selon ton budget</h2>
          <p className="text-[13.5px] text-[#5B6B80]">Mingoo cherche des activités réalistes pour ce montant, avec les pages qui le montrent.</p>
          <div className="mt-3 flex flex-wrap gap-2">{BUDGETS.map((b) => <button key={b} disabled={occupe} onClick={() => chercher({ type: "idees", q: "Activité rentable à lancer", lieu, budget: String(b) })} className="rounded-xl border border-[#D9E1EC] px-4 py-2.5 text-[15px] font-semibold text-[#0B1B33] transition hover:border-[#1765E8] hover:bg-[#F2F6FC] active:scale-95 disabled:opacity-50">{b.toLocaleString("fr-FR")} €</button>)}</div>
        </div>
        <div className="rounded-[22px] border border-[#E3E8F0] bg-white p-4">
          <h2 className="text-[17px] font-semibold text-[#0B1B33]">Mingoo te suggère</h2>
          <ul className="mt-2 divide-y divide-[#EEF2F7]">{(SUGGESTIONS[objectif] ?? SUGGESTIONS.idee).map(([ty, s]) => (
            <li key={s}><button disabled={occupe} onClick={() => chercher({ type: ty, q: s, lieu: "", budget: "" })} className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-[15px] text-[#0B1B33] hover:text-[#1765E8] disabled:opacity-50">
              <span>{s}</span><span className="shrink-0 rounded-full bg-[#F2F6FC] px-2 py-0.5 text-[12px] font-semibold text-[#3A4A60]">{TYPES.find((x) => x.id === ty).titre}</span></button></li>))}</ul>
        </div>
      </section>

      {/* Marchés qui montent */}
      {accueil?.marches?.length > 0 && <section className="mt-6 rounded-[22px] border border-[#E3E8F0] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-semibold text-[#0B1B33]">Les marchés qui montent</h2>
          <p className="text-[13px] text-[#5B6B80]">Part des entreprises du marché qui grandissent de plus de 10 % sur 30 jours</p>
        </div>
        <ul className="mt-3 grid gap-x-8 gap-y-2 md:grid-cols-2">
          {accueil.marches.map((m) => (
            <li key={m.categorie}><button onClick={() => setCategorie(categorie === m.categorie ? null : m.categorie)} aria-pressed={categorie === m.categorie} className={`group w-full rounded-xl px-2 py-1.5 text-left transition ${categorie === m.categorie ? "bg-[#EAF2FF]" : "hover:bg-[#F7F9FC]"}`}>
              <div className="flex items-baseline justify-between gap-2 text-[14.5px]"><span className="font-semibold text-[#0B1B33]">{m.categorie}</span><span className="text-[13px] text-[#5B6B80]">{m.en_croissance} sur {m.n} · <strong className="text-[#0B1B33]">{m.part_croissance} %</strong></span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#EEF2F7]"><div className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] transition-all duration-700" style={{ width: `${(m.part_croissance / maxPart) * 100}%` }} /></div>
            </button></li>
          ))}
        </ul>
      </section>}

      {/* Filtre actif */}
      {categorie && <div className="mt-6 flex items-center gap-2"><span className="text-[14.5px] text-[#3A4A60]">Filtré sur</span><button onClick={() => setCategorie(null)} className="rounded-full bg-[#0B1B33] px-3 py-1 text-[14px] font-semibold text-white">{categorie} ✕</button></div>}

      {/* Favoris */}
      {favoris.length > 0 && <section className="mt-6">
        <h2 className="text-[19px] font-semibold text-[#0B1B33]">Mes favoris</h2>
        <div className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto px-1 pb-2">{favoris.map((c) => <CarteEntreprise key={c.domaine} c={c} favori basculer={basculer} lancer={lancer} />)}</div>
      </section>}

      {/* Rubriques calculées */}
      {accueil === null && <div className="mt-6 space-y-3">{[0, 1].map((i) => <div key={i} className="h-[260px] animate-pulse rounded-[22px] bg-[#E9EEF5]" />)}</div>}
      {accueil?.erreur && <p className="mt-6 rounded-xl border border-dashed border-[#D9E1EC] p-5 text-[14.5px] text-[#5B6B80]">Les entreprises vérifiées ne sont pas disponibles pour le moment. La recherche reste utilisable.</p>}
      <div className={accueil?.charge ? "opacity-60 transition" : "transition"}>
        {(accueil?.rubriques ?? []).map((r) => (
          <section key={r.id} className="mt-7">
            <h2 className="text-[19px] font-semibold text-[#0B1B33]">{r.titre}</h2>
            <p className="text-[13.5px] text-[#5B6B80]">{r.aide}</p>
            <div className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto px-1 pb-2">{r.cartes.map((c) => <CarteEntreprise key={c.domaine} c={c} favori={favoris.some((f) => f.domaine === c.domaine)} basculer={basculer} lancer={lancer} />)}</div>
          </section>
        ))}
      </div>
      {accueil?.verifie_le && <p className="mt-6 text-[12.5px] text-[#8A96A8]">{accueil.total?.toLocaleString("fr-FR")} entreprises aux revenus vérifiés chez leur outil de paiement (via TrustMRR), en dollars. Dernière mise à jour : {new Date(accueil.verifie_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}. Un revenu n'est pas un bénéfice.</p>}
    </div>
  );
}
