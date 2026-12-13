import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";
import { lireProjetChoisi } from "../lib/projetChoisi";
import Logo from "../components/Logo";

// Le bureau de Bingoo! (13 déc. 2026, demande de Jean) : tout sur un seul écran, dans le ciel de Bingoo!.
// Au centre, « Travailler pendant… » met Mingoo au travail (mission plafonnée en durée et en budget) ; en bas, les applications ;
// à droite, ce que Mingoo fait et ce qu'il propose ; dessous, le projet, ce qui attend une validation et l'IA du mois.
// Rien n'est envoyé sans l'accord du membre : les messages préparés attendent dans « À valider ».
const CIEL = "url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg) center/cover";
const TRAVAUX = [
  { kind: "prospection", titre: "Trouver des clients", aide: "Ex. : 5 restaurants à Lyon qui n'ont pas de site" },
  { kind: "fournisseurs", titre: "Trouver des fournisseurs", aide: "Ex. : 200 t-shirts brodés, budget 2 000 €" },
  { kind: "opportunites", titre: "Repérer des opportunités", aide: "Ex. : idées de services à lancer avec 3 000 €" },
  { kind: "espion", titre: "Surveiller mes concurrents", aide: "Ex. : ce qui change chez mes concurrents suivis" },
  { kind: "radar", titre: "Appels d'offres", aide: "Ex. : marchés de nettoyage en Île-de-France" },
  { kind: "publicites", titre: "Préparer des publicités", aide: "Ex. : 3 annonces Meta pour mon salon de coiffure" },
];
// Ce que Bingoo! sait créer aujourd'hui (rien d'autre : pas de logo, de document ni de présentation tant qu'ils n'existent pas)
const CREATIONS = [
  { type: "site", titre: "Site web", debut: "Crée-moi un site pour ", aide: "Ex. : mon salon de coiffure à Lyon, avec prise de rendez-vous" },
  { type: "saas", titre: "SaaS", debut: "Crée-moi un SaaS pour ", aide: "Ex. : gérer les devis des artisans du bâtiment" },
  { type: "outil", titre: "App web", debut: "Crée-moi une application web pour ", aide: "Ex. : calculer le prix d'un déménagement" },
  { type: "blog", titre: "Blog", debut: "Crée-moi un blog sur ", aide: "Ex. : la cuisine végétarienne facile" },
  { type: "video", titre: "Vidéo", debut: "Crée-moi une vidéo pour ", aide: "Ex. : présenter ma boutique en 20 secondes" },
];
const PAS = [1, 2, 4, 8, 12, 24, 48, 72, 168];
const duree = (h) => (h < 24 ? `${h} heure${h > 1 ? "s" : ""}` : h === 168 ? "1 semaine" : `${h / 24} jour${h > 24 ? "s" : ""}`);
const VISITE = "bingoo-bureau-visite";

// Pictogrammes au trait (grille 24), dans le style de la barre de gauche
const P = {
  mingoo: "M5 6h14v9H9l-4 3z", studio: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  idees: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z",
  prospection: "M4 6h16v12H4zM4 7l8 6 8-6", fournisseurs: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01",
  espion: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", radar: "M12 12l6-6M21 12a9 9 0 1 1-9-9M16 12a4 4 0 1 1-4-4",
  publicites: "M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 0 1 0 6", videos: "M3 6h13v12H3zM16 10l5-3v10l-5-3",
  projets: "M3 6h7l2 2h9v11H3z", site: "M3 5h18v14H3zM3 9h18M6 7h.01M8.5 7h.01", saas: "M4 4h16v12H4zM8 20h8M12 16v4M8 12V9M12 12V7M16 12v-2",
  modeles: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", activite: "M3 12h4l2.5-6 5 12 2.5-6H21", valider: "M4 4h16v12H4zM8 10l3 3 5-5M8 20h8",
  reglages: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
};
const Picto = ({ d, className = "h-6 w-6" }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

function Bulle({ cible, texte, etape, total, suivant, fermer }) {
  const [pos, setPos] = useState(null);
  useEffect(() => {
    const placer = () => { const r = cible?.current?.getBoundingClientRect(); if (r) setPos({ top: Math.max(12, r.top - 12), left: Math.min(Math.max(12, r.left + r.width / 2 - 170), innerWidth - 352) }); };
    placer(); addEventListener("resize", placer); addEventListener("scroll", placer, true);
    return () => { removeEventListener("resize", placer); removeEventListener("scroll", placer, true); };
  }, [cible, etape]);
  if (!pos) return null;
  return (
    <div role="dialog" aria-label="Visite du bureau" className="fixed z-[80] w-[340px] -translate-y-full rounded-2xl border border-white/15 bg-[#0B1B33] p-5 text-white shadow-[0_24px_60px_-20px_rgba(0,20,60,.7)]" style={pos}>
      <button onClick={fermer} aria-label="Fermer la visite" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">✕</button>
      <p className="pr-6 text-[15px] font-semibold leading-snug">{texte}</p>
      <div className="mt-4 flex items-center justify-between">
        <button onClick={suivant} className="rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-[#0B1B33] hover:bg-white/90">{etape + 1 < total ? "Suivant →" : "Commencer"}</button>
        <span className="flex gap-1.5" aria-hidden>{Array.from({ length: total }, (_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === etape ? "bg-white" : "bg-white/35"}`} />)}</span>
      </div>
    </div>
  );
}

export default function Bureau() {
  const nav = useNavigate();
  const toast = useToast();
  const { ws } = useWs();
  const [missions, setMissions] = useState([]), [compteur, setCompteur] = useState(null), [projet, setProjet] = useState(undefined);
  const [travail, setTravail] = useState("prospection"), [objectif, setObjectif] = useState(""), [pas, setPas] = useState(0), [envoi, setEnvoi] = useState(false);
  const [onglet, setOnglet] = useState("activite"), [message, setMessage] = useState("");
  const [mode, setMode] = useState("creer"), [creation, setCreation] = useState("site"), [idee, setIdee] = useState("");
  const [visite, setVisite] = useState(() => { try { return localStorage.getItem(VISITE) ? -1 : 0; } catch { return -1; } });
  const refLanceur = useRef(null), refDock = useRef(null), refPanneau = useRef(null), refValider = useRef(null), refObjectif = useRef(null);

  const charger = useCallback(() => {
    supabase.from("mingoo_missions_v2").select("id, kind, objective, state, steps_done, max_steps, journal, results, created_at, updated_at")
      .eq("workspace_id", ws.id).neq("state", "attente").order("updated_at", { ascending: false }).limit(20)
      .then(({ data }) => setMissions(data ?? []), () => {});
    fn("v/compteur", { workspace_id: ws.id }).then(setCompteur, () => setCompteur(null));
  }, [ws.id]);
  useEffect(() => { charger(); const t = setInterval(charger, 60000); return () => clearInterval(t); }, [charger]);
  useEffect(() => {
    const choisi = lireProjetChoisi(ws.id);
    let q = supabase.from("saas_apps").select("id, slug, statut, spec->nom, spec->type, spec->pitch, spec->site->metier").eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire)");
    q = choisi ? q.eq("id", choisi) : q.order("at", { ascending: false });
    q.limit(1).then(({ data }) => setProjet(data?.[0] ?? null), () => setProjet(null));
  }, [ws.id]);

  const max = compteur?.missions?.duree_max_heures || 72;
  const pasPossibles = PAS.filter((h) => h <= max);
  const heures = pasPossibles[Math.min(pas, pasPossibles.length - 1)] ?? 1;
  const comprises = compteur?.missions?.comprises !== false;
  const aValider = useMemo(() => missions.flatMap((m) => (m.results?.demandes ?? []).map((d, i) => ({ ...d, m, i })).filter((d) => d.statut === "a_valider")), [missions]);
  const enCours = missions.filter((m) => ["active", "pause"].includes(m.state)), finies = missions.filter((m) => !["active", "pause"].includes(m.state));
  const choix = TRAVAUX.find((t) => t.kind === travail) ?? TRAVAUX[0];
  const nomProjet = projet?.nom || projet?.metier || null;

  const versMingoo = (texte) => { try { localStorage.setItem("bingoo-mingoo-attente", JSON.stringify({ texte, at: Date.now() })); } catch { /* stockage indisponible */ } nav("/explorer/mingoo"); };
  const choixCreation = CREATIONS.find((c) => c.type === creation) ?? CREATIONS[0];
  const creer = () => { if (idee.trim().length < 5) { toast("Décris ton idée en une phrase.", "bad"); refObjectif.current?.focus(); return; } versMingoo(choixCreation.debut + idee.trim()); };
  const choisirCreation = (type) => { setMode("creer"); setCreation(type); refLanceur.current?.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => refObjectif.current?.focus(), 300); };
  const choisirTravail = (kind, texte = "") => { setMode("travail"); setTravail(kind); if (texte) setObjectif(texte); refLanceur.current?.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => refObjectif.current?.focus(), 300); };
  const lancer = async () => {
    if (!comprises) { nav("/abonnement"); return; }
    if (objectif.trim().length < 5) { toast("Dis à Mingoo ce qu'il doit chercher, en une phrase.", "bad"); refObjectif.current?.focus(); return; }
    setEnvoi(true);
    try {
      const r = await fn("v/lancer", { workspace_id: ws.id, kind: travail, objectif, heures });
      toast(`Mingoo se met au travail pour ${duree(r.heures)}. Tu le suis à droite.`, "good");
      setObjectif(""); setOnglet("activite"); charger();
    } catch (e) { toast(e?.message ?? "Mission non lancée.", "bad"); }
    finally { setEnvoi(false); }
  };
  const ecrire = (e) => {
    e.preventDefault(); const t = message.trim(); if (!t) return; versMingoo(t);
  };
  const finirVisite = () => { try { localStorage.setItem(VISITE, "1"); } catch { /* rien */ } setVisite(-1); };

  // Rangée d'applications, rangée comme Bingoo! : Mingoo | Créer | Faire travailler Mingoo | Suivre
  const APPS = [
    ["Mingoo", P.mingoo, "#1765E8", () => nav("/explorer/mingoo")],
    null,
    ["Site web", P.site, "#7C4DFF", () => choisirCreation("site")],
    ["SaaS", P.saas, "#9333EA", () => choisirCreation("saas")],
    ["Vidéo", P.videos, "#EF4444", () => choisirCreation("video")],
    ["Studio", P.studio, "#6D28D9", () => nav("/explorer/atelier")],
    ["Modèles", P.modeles, "#F59E0B", () => nav("/explorer/modeles")],
    null,
    ["Clients", P.prospection, "#0EA5E9", () => choisirTravail("prospection")],
    ["Fournisseurs", P.fournisseurs, "#14B8A6", () => choisirTravail("fournisseurs")],
    ["Publicités", P.publicites, "#F97316", () => choisirTravail("publicites")],
    ["Veille", P.espion, "#64748B", () => choisirTravail("espion")],
    null,
    ["Projets", P.projets, "#3B82F6", () => nav("/explorer/projets")],
    ["Activité", P.activite, "#A16207", () => nav("/explorer/activite")],
    ["À valider", P.valider, "#6366F1", () => nav("/explorer/activite"), aValider.length],
  ];
  const ETAPES = [
    [refLanceur, "Voici mon poste de travail. Décris ce que tu veux créer, ou dis-moi quoi faire et combien de temps : je travaille pendant ton absence, sans dépasser le budget de ton offre."],
    [refDock, "Mes applications : créer (site, SaaS, vidéo, Studio), me faire travailler (clients, fournisseurs, publicités, veille) et suivre (projets, activité, à valider)."],
    [refPanneau, "Ici, tu vois ce que je fais en direct, ce que j'ai terminé et ce que je te propose ensuite."],
    [refValider, "Tout ce qui part en ton nom t'attend ici. Je n'envoie jamais rien sans ton accord."],
  ];
  const suggestions = [
    nomProjet ? [`Trouver 5 clients pour ${nomProjet}`, "prospection", `5 clients pour ${nomProjet}${projet?.metier ? ` (${projet.metier})` : ""}`] : ["Trouver mes 5 premiers clients", "prospection", "5 premiers clients pour mon activité"],
    ["Comparer 3 fournisseurs", "fournisseurs", ""],
    ...(projet === null ? [] : [["Créer la vidéo de présentation", "video", ""]]),
    ["Surveiller mes concurrents cette semaine", "espion", "ce qui change chez mes concurrents cette semaine"],
  ];

  return (
    <div className="flex w-full flex-col gap-4 py-3 lg:flex-row">
      {/* Le bureau */}
      <div className="relative min-w-0 flex-1 overflow-hidden rounded-[26px] border border-white/40 shadow-[0_30px_80px_-50px_rgba(0,30,80,.6)]" style={{ background: CIEL }}>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B3F8F]/10 via-transparent to-[#0B3F8F]/25" aria-hidden />
        <div className="relative flex min-h-[640px] flex-col p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <button onClick={() => setVisite(0)} className="rounded-full bg-white/70 px-3.5 py-1.5 text-[13.5px] font-semibold text-[#0B3F8F] backdrop-blur-md hover:bg-white/90">Comment ça marche</button>
            <span className="rounded-full bg-white/60 px-3 py-1 text-[13px] text-[#0B1B33] backdrop-blur-md">{new Date().toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}</span>
          </div>

          <div className="mt-5 grid flex-1 items-start gap-5 xl:grid-cols-[240px_1fr]">
            {/* Le projet */}
            {projet ? (
              <div className="rounded-2xl bg-white/85 p-4 text-[#0B1B33] shadow-[0_12px_40px_-24px_rgba(0,30,80,.5)] backdrop-blur-md">
                <p className="text-[12.5px] font-semibold uppercase tracking-wide text-[#5B6B80]">Mon projet</p>
                <p className="mt-1 text-[17px] font-semibold leading-snug">{nomProjet}</p>
                {projet.pitch && <p className="mt-2 line-clamp-5 text-[14px] leading-relaxed text-[#3A4A60]">{projet.pitch}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => nav("/explorer/atelier")} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[13px] font-semibold text-white">Ouvrir dans le Studio</button>
                  {projet.slug && ["pret", "ouvert"].includes(projet.statut) && <a href={`/s/${projet.slug}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-[#0B1B33]/15 px-3 py-1.5 text-[13px] font-semibold">Voir en ligne ↗</a>}
                </div>
              </div>
            ) : projet === null ? (
              <button onClick={() => nav("/explorer/idee")} className="rounded-2xl bg-white/85 p-4 text-left text-[#0B1B33] backdrop-blur-md hover:bg-white">
                <p className="text-[12.5px] font-semibold uppercase tracking-wide text-[#5B6B80]">Mon projet</p>
                <p className="mt-1 text-[16px] font-semibold">Pas encore de projet</p>
                <p className="mt-1 text-[14px] text-[#3A4A60]">Décris ton idée : Mingoo crée ton site, ton logo et ton plan.</p>
              </button>
            ) : <div className="h-40 animate-pulse rounded-2xl bg-white/50" />}

            {/* Mettre Mingoo au travail */}
            <div ref={refLanceur} className="mx-auto w-full max-w-[520px] rounded-[24px] bg-[#0B1B33]/90 p-5 text-white shadow-[0_30px_70px_-30px_rgba(0,20,60,.8)] backdrop-blur-md sm:p-6">
              <div className="flex justify-center"><Logo height={44} /></div>
              <div className="mx-auto mt-4 grid max-w-[340px] grid-cols-2 rounded-full bg-white/10 p-1" role="tablist" aria-label="Que faire ?">
                {[["creer", "Créer"], ["travail", "Faire travailler Mingoo"]].map(([k, l]) => (
                  <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`rounded-full px-3 py-2 text-[14px] font-semibold transition ${mode === k ? "bg-white text-[#0B1B33]" : "text-white/80 hover:text-white"}`}>{l}</button>
                ))}
              </div>
              {mode === "creer" ? <>
                <p className="mt-4 text-center text-[14px] text-white/75">Qu'est-ce qu'on crée ?</p>
                <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible" role="radiogroup" aria-label="Type de création">
                  {CREATIONS.map((c) => (
                    <button key={c.type} role="radio" aria-checked={creation === c.type} onClick={() => setCreation(c.type)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition ${creation === c.type ? "bg-white text-[#0B1B33]" : "bg-white/10 text-white hover:bg-white/20"}`}>{c.titre}</button>
                  ))}
                </div>
                <label className="sr-only" htmlFor="bureau-idee">Décris ton idée</label>
                <textarea id="bureau-idee" ref={refObjectif} value={idee} onChange={(e) => setIdee(e.target.value)} rows={3} maxLength={600} placeholder={choixCreation.aide}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); creer(); } }}
                  className="mt-4 w-full resize-none rounded-xl border border-white/15 bg-white/[.06] px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/45 focus:border-white/40 focus:outline-none" />
                <button onClick={creer} className="mt-4 w-full rounded-full bg-white py-3.5 text-[16px] font-semibold text-[#0B1B33] transition hover:bg-white/90">Créer avec Mingoo</button>
                <p className="mt-3 text-center text-[13px] text-white/65">Mingoo te pose les questions utiles, puis construit {choixCreation.type === "video" ? "ta vidéo" : `ton ${choixCreation.titre.toLowerCase()}`} dans le Studio.</p>
              </> : <>
              <p className="mt-4 text-center text-[14px] text-white/75">Que dois-je faire pour toi ?</p>
              <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible" role="radiogroup" aria-label="Type de travail">
                {TRAVAUX.map((t) => (
                  <button key={t.kind} role="radio" aria-checked={travail === t.kind} onClick={() => setTravail(t.kind)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition ${travail === t.kind ? "bg-white text-[#0B1B33]" : "bg-white/10 text-white hover:bg-white/20"}`}>{t.titre}</button>
                ))}
              </div>
              <label className="sr-only" htmlFor="bureau-objectif">Précise en une phrase</label>
              <textarea id="bureau-objectif" ref={mode === "travail" ? refObjectif : undefined} value={objectif} onChange={(e) => setObjectif(e.target.value)} rows={2} maxLength={300} placeholder={choix.aide}
                className="mt-4 w-full resize-none rounded-xl border border-white/15 bg-white/[.06] px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/45 focus:border-white/40 focus:outline-none" />
              <p className="mt-4 text-center text-[14px] text-white/75">Travailler pendant</p>
              <p className="text-center text-[34px] font-bold leading-tight">{duree(heures)}</p>
              <input type="range" min={0} max={pasPossibles.length - 1} step={1} value={Math.min(pas, pasPossibles.length - 1)} onChange={(e) => setPas(Number(e.target.value))}
                aria-label="Durée du travail" aria-valuetext={duree(heures)} className="mt-3 w-full accent-white" />
              <button onClick={lancer} disabled={envoi} className="mt-4 w-full rounded-full bg-white py-3.5 text-[16px] font-semibold text-[#0B1B33] transition hover:bg-white/90 disabled:opacity-60">
                {!comprises ? "Choisir une offre pour lancer Mingoo" : envoi ? "Lancement…" : "Mettre Mingoo au travail"}
              </button>
              <p className="mt-3 text-center text-[13px] text-white/65">{comprises && compteur?.missions ? `Au plus ${String(compteur.missions.plafond_par_mission_eur.toFixed(2)).replace(".", ",")} € d'IA pour cette mission · ` : ""}Je te demande toujours avant d'envoyer quoi que ce soit.</p>
              </>}
            </div>
          </div>

          {/* Les applications */}
          <div ref={refDock} className="mx-auto mt-6 flex max-w-full flex-wrap items-end justify-center gap-x-1 gap-y-2 rounded-[22px] bg-white/60 px-3 py-2.5 shadow-[0_12px_40px_-20px_rgba(0,30,80,.5)] backdrop-blur-xl">
            {APPS.map((a, i) => a === null ? <span key={i} className="mx-0.5 hidden h-10 w-px shrink-0 self-center bg-[#0B1B33]/15 sm:block" aria-hidden /> : (
              <button key={a[0]} ref={a[0] === "À valider" ? refValider : undefined} onClick={a[3]} className="group relative flex w-[68px] shrink-0 flex-col items-center gap-1.5 rounded-xl px-1 py-1 hover:bg-white/50">
                <span className="grid h-12 w-12 place-items-center rounded-[14px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_6px_14px_-6px_rgba(0,0,0,.45)] transition group-hover:-translate-y-0.5" style={{ background: `linear-gradient(160deg, ${a[2]}, ${a[2]}CC)` }}><Picto d={a[1]} /></span>
                <span className="text-center text-[12px] font-medium leading-tight text-[#0B1B33]">{a[0]}</span>
                {!!a[4] && <span className="absolute right-2 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-[#E5484D] px-1 text-[11px] font-bold text-white">{a[4]}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ce que Mingoo fait */}
      <aside ref={refPanneau} className="flex w-full shrink-0 flex-col rounded-[26px] border border-[#E3E8F0] bg-white p-5 lg:w-[340px]">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-[#5B6B80]">Tâches suggérées</p>
        <div className="mt-2 space-y-1">
          {suggestions.map(([titre, kind, texte]) => (
            <button key={titre} onClick={() => (CREATIONS.some((c) => c.type === kind) ? choisirCreation(kind) : choisirTravail(kind, texte))} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-[14.5px] text-[#0B1B33] hover:bg-[#F2F6FC]">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#E3E8F0] text-[#1765E8]"><Picto d={P[kind] ?? P.videos} className="h-4 w-4" /></span>{titre}
            </button>
          ))}
        </div>
        <div className="mt-5 flex gap-5 border-b border-[#E3E8F0]" role="tablist">
          {[["activite", `Activité${enCours.length ? ` (${enCours.length})` : ""}`], ["termine", "Terminé"]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)} className={`-mb-px border-b-2 pb-2 text-[15px] font-semibold ${onglet === k ? "border-[#0B1B33] text-[#0B1B33]" : "border-transparent text-[#8A96A8]"}`}>{l}</button>
          ))}
        </div>
        <ul className="mt-3 flex-1 space-y-3 overflow-y-auto">
          {(onglet === "activite" ? enCours : finies).slice(0, 6).map((m) => (
            <li key={m.id}>
              <button onClick={() => nav("/explorer/activite")} className="w-full rounded-xl px-2 py-2 text-left hover:bg-[#F2F6FC]">
                <p className="text-[14.5px] font-medium leading-snug text-[#0B1B33]">{m.objective}</p>
                <p className="mt-0.5 line-clamp-2 text-[13px] text-[#5B6B80]">{m.state === "pause" ? "En pause · " : ""}{m.journal?.at(-1)?.text ?? "Démarrage au prochain passage (10 min au plus)."}</p>
              </button>
            </li>
          ))}
          {!(onglet === "activite" ? enCours : finies).length && <li className="px-2 py-3 text-[14px] text-[#8A96A8]">{onglet === "activite" ? "Rien en cours. Choisis un travail et une durée pour mettre Mingoo au travail." : "Les missions terminées apparaîtront ici."}</li>}
        </ul>
        <form onSubmit={ecrire} className="mt-4 rounded-2xl border border-[#E3E8F0] bg-[#F7F9FC] p-2">
          <label className="sr-only" htmlFor="bureau-message">Écrire à Mingoo</label>
          <textarea id="bureau-message" value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) ecrire(e); }} rows={2} placeholder="Écrire à Mingoo…"
            className="block w-full resize-none border-0 bg-transparent px-2 py-1.5 text-[15px] outline-none placeholder:text-[#8A96A8]" />
          <div className="flex justify-end"><button type="submit" aria-label="Envoyer à Mingoo" disabled={!message.trim()} className="grid h-9 w-9 place-items-center rounded-full bg-[#0B1B33] text-white disabled:opacity-40">↑</button></div>
        </form>
      </aside>

      {visite >= 0 && visite < ETAPES.length && <Bulle cible={ETAPES[visite][0]} texte={ETAPES[visite][1]} etape={visite} total={ETAPES.length} suivant={() => (visite + 1 < ETAPES.length ? setVisite(visite + 1) : finirVisite())} fermer={finirVisite} />}
    </div>
  );
}

export function BureauBas() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [c, setC] = useState(null), [n, setN] = useState(0);
  useEffect(() => {
    fn("v/compteur", { workspace_id: ws.id }).then(setC, () => setC(null));
    supabase.from("mingoo_missions_v2").select("results").eq("workspace_id", ws.id).in("state", ["active", "pause", "terminee"]).limit(30)
      .then(({ data }) => setN((data ?? []).reduce((k, m) => k + (m.results?.demandes ?? []).filter((d) => d.statut === "a_valider").length, 0)), () => {});
  }, [ws.id]);
  return (
    <div className="grid gap-4 pb-6 md:grid-cols-2">
      <button onClick={() => nav("/explorer/activite")} className="rounded-[22px] border border-[#E3E8F0] bg-white p-5 text-left hover:border-[#C9D4E4]">
        <p className="text-[17px] font-semibold text-[#0B1B33]">À valider</p>
        <p className="mt-2 text-[34px] font-bold text-[#0B1B33]">{n}</p>
        <p className="text-[14px] text-[#5B6B80]">{n ? "message(s) préparé(s) par Mingoo attendent ton accord." : "Rien n'attend ton accord."}</p>
      </button>
      <div className="rounded-[22px] border border-[#E3E8F0] bg-white p-5">
        <p className="text-[17px] font-semibold text-[#0B1B33]">IA du mois</p>
        <p className="mt-2 text-[34px] font-bold text-[#0B1B33]">{c ? `${c.utilise_pct} %` : "—"}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E3E8F0]"><div className={`h-full rounded-full ${(c?.utilise_pct ?? 0) >= 90 ? "bg-[#E5484D]" : "bg-[#22C55E]"}`} style={{ width: `${c?.utilise_pct ?? 0}%` }} /></div>
        {c && <p className="mt-2 text-[14px] text-[#5B6B80]">{String(c.depense_eur.toFixed(2)).replace(".", ",")} € sur {String(c.enveloppe_eur.toFixed(2)).replace(".", ",")} € · repart le {new Date(c.repart_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>}
      </div>
    </div>
  );
}
