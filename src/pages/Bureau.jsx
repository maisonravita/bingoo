import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";
import { lireProjetChoisi } from "../lib/projetChoisi";
import Logo from "../components/Logo";
import VoixStudio from "../components/studio/VoixStudio";

// Le bureau de Bingoo! (13 déc. 2026, demandes de Jean) : l'accueil de l'espace, dans le ciel de Bingoo!.
// - Au centre, Mingoo est le point d'entrée : une grande barre (texte, micro, fichiers, images de référence) ; des raccourcis
//   préparent une création ou mettent Mingoo au travail pour une durée plafonnée.
// - À droite, ce que Mingoo a trouvé : prospects, fournisseurs, messages à valider, opportunités, consultables tout de suite.
// - En bas, les applications (une seule ligne) : seulement ce que Bingoo! sait faire.
// Rien n'est envoyé sans l'accord du membre.
const CIEL = "url(https://fbsjbnnmzazylmquzryo.supabase.co/storage/v1/object/public/apps/gen/1c733c20-b282-410b-b2f3-73868a74d9ce.jpg) center/cover";
const RACCOURCIS = [
  { id: "site", titre: "Créer un site", debut: "Crée-moi un site pour " },
  { id: "saas", titre: "Créer un SaaS", debut: "Crée-moi un SaaS pour " },
  { id: "video", titre: "Créer une vidéo", debut: "Crée-moi une vidéo pour " },
  { id: "prospection", titre: "Trouver des clients", mission: true, aide: "Ex. : 5 restaurants à Lyon qui n'ont pas de site" },
  { id: "fournisseurs", titre: "Trouver des fournisseurs", mission: true, aide: "Ex. : 200 t-shirts brodés, budget 2 000 €" },
  { id: "publicites", titre: "Préparer des publicités", mission: true, aide: "Ex. : 3 annonces Meta pour mon salon de coiffure" },
  { id: "opportunites", titre: "Repérer des opportunités", mission: true, aide: "Ex. : services à lancer avec 3 000 €" },
  { id: "espion", titre: "Surveiller mes concurrents", mission: true, aide: "Ex. : ce qui change chez mes concurrents suivis" },
];
const PAS = [1, 2, 4, 8, 12, 24, 48, 72, 168];
const duree = (h) => (h < 24 ? `${h} heure${h > 1 ? "s" : ""}` : h === 168 ? "1 semaine" : `${h / 24} jour${h > 24 ? "s" : ""}`);
const eur = (n) => `${Number(n ?? 0).toFixed(2).replace(".", ",")} €`;
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const VISITE = "bingoo-bureau-visite";
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.gif,.webp,.txt,.csv,.md,.json,.docx,.xlsx";
const TYPES_FICHIER = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", txt: "text/plain", csv: "text/csv", md: "text/markdown", json: "application/json",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
const typeDe = (f) => (Object.values(TYPES_FICHIER).includes(f.type) ? f.type : TYPES_FICHIER[String(f.name).split(".").pop().toLowerCase()] ?? f.type);

// Pictogrammes au trait (grille 24)
const P = {
  mingoo: "M5 6h14v9H9l-4 3z", explorer: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  studio: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  video: "M3 6h13v12H3zM16 10l5-3v10l-5-3", modeles: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z",
  prospection: "M4 6h16v12H4zM4 7l8 6 8-6", fournisseurs: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01",
  publicites: "M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 0 1 0 6", opportunites: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  espion: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  impact: "M4 20V10M10 20V4M16 20v-7M22 20H2", integrations: "M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0zM12 16v5",
  projets: "M3 6h7l2 2h9v11H3z", valider: "M4 4h16v12H4zM8 10l3 3 5-5M8 20h8",
  trombone: "M21 11.5l-8.6 8.6a5 5 0 0 1-7-7l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9", image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01",
};
const Picto = ({ d, className = "h-6 w-6", w = 1.8 }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
// Icône d'application : dégradé à deux tons, reflet en haut, ombre portée, pictogramme blanc en relief
function Tuile({ d, de, a }) {
  return (
    <span className="relative grid h-[52px] w-[52px] place-items-center overflow-hidden rounded-[15px] text-white shadow-[0_10px_18px_-10px_rgba(10,30,70,.75),0_2px_4px_-1px_rgba(10,30,70,.35)] ring-1 ring-black/5 transition duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_16px_24px_-12px_rgba(10,30,70,.8)]"
      style={{ background: `linear-gradient(155deg, ${de} 0%, ${a} 100%)` }}>
      <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-white/0" aria-hidden />
      <span className="relative drop-shadow-[0_1px_1px_rgba(0,0,0,.35)]"><Picto d={d} className="h-[26px] w-[26px]" w={1.9} /></span>
    </span>
  );
}

function Bulle({ cible, texte, etape, total, suivant, fermer }) {
  const [pos, setPos] = useState(null);
  useEffect(() => {
    const placer = () => { const r = cible?.current?.getBoundingClientRect(); if (r) setPos({ top: Math.max(170, r.top - 12), left: Math.min(Math.max(12, r.left + r.width / 2 - 170), innerWidth - 352) }); };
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

// Une ligne de résultats du panneau : pastille, nombre, libellé ; s'ouvre sur les éléments eux-mêmes
function Ligne({ couleur, n, libelle, ouvert, basculer, children }) {
  if (!n) return null;
  return (
    <li className="rounded-xl border border-[#E3E8F0] bg-white">
      <button onClick={basculer} aria-expanded={ouvert} className="flex w-full items-center gap-3 px-3.5 py-3 text-left">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: couleur }} aria-hidden />
        <span className="text-[15px] text-[#0B1B33]"><strong className="font-semibold">{n}</strong> {libelle}</span>
        <span className={`ml-auto text-[#8A96A8] transition ${ouvert ? "rotate-180" : ""}`} aria-hidden>⌄</span>
      </button>
      {ouvert && <div className="border-t border-[#E3E8F0] px-3.5 py-2">{children}</div>}
    </li>
  );
}

export default function Bureau() {
  const nav = useNavigate();
  const toast = useToast();
  const { ws, session } = useWs();
  const [missions, setMissions] = useState([]), [compteur, setCompteur] = useState(null), [projet, setProjet] = useState(undefined), [connecteurs, setConnecteurs] = useState(null);
  const [texte, setTexte] = useState(""), [raccourci, setRaccourci] = useState(null), [pas, setPas] = useState(2), [envoi, setEnvoi] = useState(false), [pj, setPj] = useState([]);
  const [ouvert, setOuvert] = useState("valider"), [occupe, setOccupe] = useState(false);
  const [visite, setVisite] = useState(() => { try { return localStorage.getItem(VISITE) ? -1 : 0; } catch { return -1; } });
  // « Pendant ton absence » : ce qui a bougé depuis la dernière ouverture du bureau
  const [depuis] = useState(() => { try { return Number(localStorage.getItem("bingoo-bureau-derniere") || 0); } catch { return 0; } });
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem("bingoo-bureau-derniere", String(Date.now())); } catch { /* rien */ } }, 5000); return () => clearTimeout(t); }, []);
  const [petit, setPetit] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => { const m = window.matchMedia("(max-width: 767px)"); const f = () => setPetit(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  const refBarre = useRef(null), refDock = useRef(null), refPanneau = useRef(null), refZone = useRef(null), refFichier = useRef(null), refImage = useRef(null);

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
    fn("v/connecteurs", { workspace_id: ws.id }).then((x) => setConnecteurs(x.connecteurs ?? []), () => setConnecteurs([]));
  }, [ws.id]);

  const r = useMemo(() => {
    const tous = (k) => missions.flatMap((m) => (m.results?.[k] ?? []).map((x, i) => ({ ...x, m, i })));
    return {
      prospects: tous("prospects"), fournisseurs: tous("fournisseurs"),
      valider: tous("demandes").filter((d) => d.statut === "a_valider"),
      pistes: [...tous("opportunites").map((o) => ({ titre: o.titre, detail: o.score != null ? `${o.score}/100` : "", source: o.source })),
        ...tous("signaux").map((s) => ({ titre: s.title, detail: [s.company, s.why].filter(Boolean).join(" · "), source: s.url }))],
      enCours: missions.filter((m) => ["active", "pause"].includes(m.state)),
      absence: (() => { const recents = missions.filter((m) => new Date(m.updated_at).getTime() > depuis);
        const n = (k, f = () => true) => recents.reduce((t, m) => t + (m.results?.[k] ?? []).filter(f).length, 0);
        return { prospects: n("prospects"), fournisseurs: n("fournisseurs"), messages: n("demandes", (d) => d.statut === "a_valider"), pistes: n("opportunites") + n("signaux"), terminees: recents.filter((m) => m.state === "terminee").length }; })(),
      finies: missions.filter((m) => m.state === "terminee").length,
    };
  }, [missions, depuis]);
  const max = compteur?.missions?.duree_max_heures || 72;
  const pasPossibles = PAS.filter((h) => h <= max);
  const heures = pasPossibles[Math.min(pas, pasPossibles.length - 1)] ?? 1;
  const comprises = compteur?.missions?.comprises !== false;
  const choix = RACCOURCIS.find((x) => x.id === raccourci) ?? null;
  const nomProjet = projet?.nom || projet?.metier || null;
  const enLigne = projet?.slug && ["pret", "ouvert"].includes(projet.statut);

  const meta = session?.user?.user_metadata ?? {};
  const prenom = (() => { const n = String(meta.first_name ?? meta.prenom ?? meta.full_name ?? meta.name ?? "").trim().split(/\s+/)[0];
    if (n) return n; const e = String(session?.user?.email ?? "").split("@")[0].split(/[._-]/)[0]; return /^[a-zà-ÿ]{2,20}$/i.test(e) ? e[0].toUpperCase() + e.slice(1).toLowerCase() : ""; })();
  const resume = (() => { const a = r.absence, bouts = [];
    if (a.prospects) bouts.push(`${a.prospects} prospect${a.prospects > 1 ? "s" : ""} trouvé${a.prospects > 1 ? "s" : ""}`);
    if (a.fournisseurs) bouts.push(`${a.fournisseurs} fournisseur${a.fournisseurs > 1 ? "s" : ""} comparé${a.fournisseurs > 1 ? "s" : ""}`);
    if (a.pistes) bouts.push(`${a.pistes} opportunité${a.pistes > 1 ? "s" : ""}`);
    if (a.messages) bouts.push(`${a.messages} message${a.messages > 1 ? "s" : ""} à valider`);
    if (a.terminees) bouts.push(`${a.terminees} mission${a.terminees > 1 ? "s" : ""} terminée${a.terminees > 1 ? "s" : ""}`);
    return bouts.length ? `Pendant ton absence : ${bouts.join(", ")}.` : r.enCours.length ? `${r.enCours.length} mission${r.enCours.length > 1 ? "s" : ""} en cours : je te montre les résultats dès qu'ils arrivent.` : "Rien de neuf depuis ta dernière visite. Dis-moi ce qu'on fait aujourd'hui."; })();
  const salut = (() => { const h = new Date().getHours(); return h < 18 ? "Bonjour" : "Bonsoir"; })();
  const versMingoo = (t, pieces = []) => { try { localStorage.setItem("bingoo-mingoo-attente", JSON.stringify({ texte: t, pieces, at: Date.now() })); } catch { /* stockage indisponible */ } nav("/explorer/mingoo"); };
  const choisir = (id) => {
    const c = RACCOURCIS.find((x) => x.id === id);
    setRaccourci(raccourci === id ? null : id);
    if (c?.debut && raccourci !== id && !texte.trim()) setTexte(c.debut);
    setTimeout(() => { const z = refZone.current; if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); } }, 0);
  };
  const ajouterFichiers = async (files) => {
    const liste = [...files].slice(0, Math.max(0, 4 - pj.length));
    if (files.length > liste.length) toast("4 fichiers au maximum", "bad");
    for (const f of liste) {
      const type = typeDe(f), cle = Math.random().toString(36).slice(2);
      setPj((x) => [...x, { cle, name: f.name, type, size: f.size, statut: "envoi" }]);
      const maj = (o) => setPj((x) => x.map((p) => (p.cle === cle ? { ...p, ...o } : p)));
      try {
        if (f.size > 10 * 1024 * 1024) throw new Error("10 Mo au maximum.");
        const a = await fn("a/pj", { workspace_id: ws.id, name: f.name, type, size: f.size });
        const { error } = await supabase.storage.from("mingoo-pj").uploadToSignedUrl(a.path, a.token, f, { contentType: type });
        if (error) throw new Error("Envoi du fichier impossible, réessaie.");
        maj({ statut: "ok", path: a.path });
      } catch (e) { maj({ statut: "erreur" }); toast(`${f.name} : ${e.message}`, "bad"); }
    }
  };
  const envoyer = async (e) => {
    e?.preventDefault();
    const t = texte.trim();
    if (pj.some((p) => p.statut === "envoi")) { toast("Fichier en cours d'envoi…", "bad"); return; }
    if (choix?.mission) {
      if (!comprises) { nav("/abonnement"); return; }
      if (t.length < 5) { toast("Dis à Mingoo ce qu'il doit chercher, en une phrase.", "bad"); refZone.current?.focus(); return; }
      setEnvoi(true);
      try {
        const x = await fn("v/lancer", { workspace_id: ws.id, kind: choix.id, objectif: t, heures });
        toast(`Mingoo se met au travail pour ${duree(x.heures)}. Les résultats arrivent à droite.`, "good");
        setTexte(""); setRaccourci(null); charger();
      } catch (x) { toast(x?.message ?? "Mission non lancée.", "bad"); }
      finally { setEnvoi(false); }
      return;
    }
    const pieces = pj.filter((p) => p.statut === "ok").map(({ path, name, type, size }) => ({ path, name, type, size }));
    if (!t && !pieces.length) { refZone.current?.focus(); return; }
    versMingoo(t, pieces);
  };
  const decider = async (d, action) => {
    setOccupe(true);
    try { await fn("v/demande", { workspace_id: ws.id, mission_id: d.m.id, index: d.i, action }); toast(action === "valider" ? "Validé : tu peux l'envoyer depuis Mon activité." : "Refusé.", "good"); charger(); }
    catch (x) { toast(x?.message ?? "Action impossible.", "bad"); }
    finally { setOccupe(false); }
  };
  const finirVisite = () => { try { localStorage.setItem(VISITE, "1"); } catch { /* rien */ } setVisite(-1); };

  // Créer | Faire travailler Mingoo | Suivre (Mingoo, c'est la grande barre au centre) — seulement ce que Bingoo! sait faire
  const APPS = [
    ["Explorer", P.explorer, "#38BDF8", "#0369A1", () => nav("/explorer/decouvrir")],
    ["Studio", P.studio, "#A78BFA", "#6D28D9", () => nav("/explorer/atelier")],
    ["Vidéo", P.video, "#FB7185", "#BE123C", () => nav("/explorer/motion")],
    ["Modèles", P.modeles, "#FBBF24", "#B45309", () => nav("/explorer/modeles")],
    null,
    ["Clients", P.prospection, "#22D3EE", "#0E7490", () => choisir("prospection")],
    ["Fournisseurs", P.fournisseurs, "#2DD4BF", "#0F766E", () => choisir("fournisseurs")],
    ["Publicités", P.publicites, "#FDBA74", "#C2410C", () => choisir("publicites")],
    ["Opportunités", P.opportunites, "#FDE047", "#CA8A04", () => choisir("opportunites")],
    ["Veille", P.espion, "#94A3B8", "#334155", () => choisir("espion")],
    null,
    ["Impact", P.impact, "#4ADE80", "#15803D", () => versMingoo("Bilan Impact sur 7 jours")],
    ["Intégrations", P.integrations, "#CBD5E1", "#475569", () => nav("/explorer/connecteur")],
    ["Projets", P.projets, "#60A5FA", "#1D4ED8", () => nav("/explorer/projets")],
    ["À valider", P.valider, "#818CF8", "#4338CA", () => nav("/explorer/activite"), r.valider.length],
  ];
  const ETAPES_MOBILE = [
    [refBarre, "Parle-moi ici, à l'écrit ou à la voix. Les raccourcis préparent une création ou me mettent au travail."],
    [refPanneau, "Ce que j'ai trouvé et ce qui attend ton accord. Je n'envoie rien sans toi. En bas : Explorer, Mingoo, ton activité et le menu."],
  ];
  const ETAPES = [
    [refBarre, "Parle-moi ici : à l'écrit, à la voix, avec des fichiers ou des images de référence. Les raccourcis préparent une création ou me mettent au travail pour une durée donnée."],
    [refDock, "Mes applications : Explorer, Studio, Vidéo, Clients, Fournisseurs, Publicités, Veille, Impact… Chacune ouvre le bon outil."],
    [refPanneau, "Ici, ce que j'ai trouvé pour toi : prospects, fournisseurs, opportunités. Tout ce qui part en ton nom t'attend dans « à valider » : je n'envoie rien sans ton accord."],
  ];

  const barre = (
  <form ref={refBarre} onSubmit={envoyer} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files?.length) ajouterFichiers(e.dataTransfer.files); }}
    className="mt-6 rounded-[24px] bg-white p-2.5 shadow-[0_24px_60px_-24px_rgba(0,30,80,.65)]">
    {pj.length > 0 && <div className="flex flex-wrap gap-1.5 px-2 pt-1">{pj.map((p) => (
      <span key={p.cle} className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[13px] ${p.statut === "erreur" ? "border-rose-300 text-rose-700" : "border-[#D9E1EC] text-[#0B1B33]"}`}>
        {p.type.startsWith("image/") ? "Image" : "Fichier"} · {p.name.slice(0, 24)}{p.statut === "envoi" ? " …" : ""}
        <button type="button" onClick={() => setPj((x) => x.filter((y) => y.cle !== p.cle))} aria-label={`Retirer ${p.name}`} className="text-[#8A96A8] hover:text-[#0B1B33]">✕</button>
      </span>))}</div>}
    <label className="sr-only" htmlFor="bureau-texte">Message à Mingoo</label>
    <textarea id="bureau-texte" ref={refZone} value={texte} onChange={(e) => setTexte(e.target.value)} rows={2} maxLength={8000}
      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) envoyer(e); }}
      placeholder={choix?.aide ?? (petit ? "Demande à Mingoo…" : "Demande n'importe quoi à Mingoo : créer, chercher, trouver des clients…")}
      className="block max-h-[200px] min-h-[64px] w-full resize-none border-0 bg-transparent px-3 py-2.5 text-[17px] leading-snug text-[#0B1B33] outline-none placeholder:text-[#8A96A8]" />
    <div className="flex flex-wrap items-center gap-2 px-1">
      <input ref={refFichier} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => { if (e.target.files?.length) ajouterFichiers(e.target.files); e.target.value = ""; }} />
      <input ref={refImage} type="file" multiple accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.length) ajouterFichiers(e.target.files); e.target.value = ""; }} />
      <button type="button" onClick={() => refFichier.current?.click()} title="Joindre des fichiers (PDF, Word, Excel, texte)" aria-label="Joindre des fichiers" className="grid h-10 w-10 place-items-center rounded-full border border-[#D9E1EC] text-[#3A4A60] hover:bg-[#F2F6FC]"><Picto d={P.trombone} className="h-5 w-5" /></button>
      <button type="button" onClick={() => refImage.current?.click()} title="Ajouter une image de référence (style, exemple, capture)" className="flex h-10 items-center gap-1.5 rounded-full border border-[#D9E1EC] px-3 text-[14px] font-medium text-[#3A4A60] hover:bg-[#F2F6FC]"><Picto d={P.image} className="h-5 w-5" /><span className="hidden sm:inline">Référence visuelle</span></button>
      <VoixStudio dernier={null} ajouter={(t) => setTexte((s) => (s ? s + " " : "") + t)} />
      <button type="submit" disabled={envoi} aria-label={choix?.mission ? "Lancer la mission" : "Envoyer à Mingoo"} className="ml-auto grid h-11 min-w-11 place-items-center rounded-full bg-[#0B1B33] px-3 text-[15px] font-semibold text-white hover:bg-[#1A2B45] disabled:opacity-50">
        {choix?.mission ? (envoi ? "Lancement…" : comprises ? "Mettre Mingoo au travail" : "Choisir une offre") : "↑"}
      </button>
    </div>
    {choix?.mission && (
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-[#F2F6FC] px-4 py-3">
        <span className="text-[14.5px] text-[#0B1B33]">Mingoo travaille pendant <strong>{duree(heures)}</strong></span>
        <input type="range" min={0} max={pasPossibles.length - 1} step={1} value={Math.min(pas, pasPossibles.length - 1)} onChange={(e) => setPas(Number(e.target.value))}
          aria-label="Durée du travail" aria-valuetext={duree(heures)} className="min-w-[160px] flex-1 accent-[#1765E8]" />
        <span className="text-[13.5px] text-[#3A4A60]">{compteur?.missions?.comprises ? `au plus ${eur(compteur.missions.plafond_par_mission_eur)} d'IA · ` : ""}rien n'est envoyé sans ton accord</span>
      </div>
    )}
  </form>
  );
  const resultats = (
  <ul className="mt-3 space-y-2 overflow-y-auto">
    <Ligne couleur="#F59E0B" n={r.valider.length} libelle={`message${r.valider.length > 1 ? "s" : ""} à valider`} ouvert={ouvert === "valider"} basculer={() => setOuvert(ouvert === "valider" ? null : "valider")}>
      {r.valider.slice(0, 4).map((d) => (
        <div key={`${d.m.id}-${d.i}`} className="border-b border-[#EEF2F7] py-2.5 last:border-0">
          <p className="text-[14px] font-semibold text-[#0B1B33]">{d.fournisseur}{!d.contact && <span className="ml-1.5 font-normal text-amber-700">· pas d'e-mail public</span>}</p>
          <p className="line-clamp-2 text-[13.5px] text-[#3A4A60]">{d.objet}</p>
          <div className="mt-1.5 flex gap-2">
            <button disabled={occupe} onClick={() => decider(d, "valider")} className="rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50">Valider</button>
            <button disabled={occupe} onClick={() => decider(d, "refuser")} className="rounded-lg border border-[#D9E1EC] px-3 py-1.5 text-[13px] font-semibold text-[#0B1B33] disabled:opacity-50">Refuser</button>
            <button onClick={() => nav("/explorer/activite")} className="ml-auto text-[13px] font-medium text-[#1765E8]">Lire</button>
          </div>
        </div>
      ))}
    </Ligne>
    <Ligne couleur="#22C55E" n={r.prospects.length} libelle={`prospect${r.prospects.length > 1 ? "s" : ""} identifié${r.prospects.length > 1 ? "s" : ""}`} ouvert={ouvert === "prospects"} basculer={() => setOuvert(ouvert === "prospects" ? null : "prospects")}>
      {r.prospects.slice(0, 5).map((p) => <div key={`${p.m.id}-${p.i}`} className="flex items-baseline justify-between gap-2 border-b border-[#EEF2F7] py-2 last:border-0">
        <div className="min-w-0"><p className="text-[14px] font-semibold text-[#0B1B33]">{p.nom}</p><p className="text-[13px] text-[#5B6B80]">{[p.ville, p.besoin, p.tarif ? `${p.tarif.prix} € HT` : null].filter(Boolean).join(" · ")}</p></div>
        {p.source && <a href={p.source} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[12.5px] text-[#1765E8] underline">{hote(p.source)}</a>}
      </div>)}
    </Ligne>
    <Ligne couleur="#14B8A6" n={r.fournisseurs.length} libelle={`fournisseur${r.fournisseurs.length > 1 ? "s" : ""} comparé${r.fournisseurs.length > 1 ? "s" : ""}`} ouvert={ouvert === "fournisseurs"} basculer={() => setOuvert(ouvert === "fournisseurs" ? null : "fournisseurs")}>
      {r.fournisseurs.slice(0, 5).map((f) => <div key={`${f.m.id}-${f.i}`} className="flex items-baseline justify-between gap-2 border-b border-[#EEF2F7] py-2 last:border-0">
        <div className="min-w-0"><p className="text-[14px] font-semibold text-[#0B1B33]">{f.nom}</p><p className="text-[13px] text-[#5B6B80]">{[f.pays, f.prix_unitaire ? `${f.prix_unitaire} €/u` : null, f.moq ? `min. ${f.moq}` : null].filter(Boolean).join(" · ")}</p></div>
        {f.source && <a href={f.source} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[12.5px] text-[#1765E8] underline">{hote(f.source)}</a>}
      </div>)}
    </Ligne>
    <Ligne couleur="#3B82F6" n={r.pistes.length} libelle={`opportunité${r.pistes.length > 1 ? "s" : ""} détectée${r.pistes.length > 1 ? "s" : ""}`} ouvert={ouvert === "pistes"} basculer={() => setOuvert(ouvert === "pistes" ? null : "pistes")}>
      {r.pistes.slice(0, 5).map((o, i) => <div key={i} className="border-b border-[#EEF2F7] py-2 last:border-0">
        <p className="text-[14px] font-semibold text-[#0B1B33]">{o.titre}</p><p className="text-[13px] text-[#5B6B80]">{o.detail}{o.source && <> · <a href={o.source} target="_blank" rel="noopener noreferrer" className="text-[#1765E8] underline">{hote(o.source)}</a></>}</p>
      </div>)}
    </Ligne>
    <Ligne couleur="#94A3B8" n={r.enCours.length} libelle={`mission${r.enCours.length > 1 ? "s" : ""} en cours`} ouvert={ouvert === "cours"} basculer={() => setOuvert(ouvert === "cours" ? null : "cours")}>
      {r.enCours.map((m) => <button key={m.id} onClick={() => nav("/explorer/activite")} className="block w-full border-b border-[#EEF2F7] py-2 text-left last:border-0">
        <p className="text-[14px] font-semibold text-[#0B1B33]">{m.objective}</p><p className="line-clamp-2 text-[13px] text-[#5B6B80]">{m.state === "pause" ? "En pause · " : `Étape ${m.steps_done} sur ${m.max_steps} · `}{m.journal?.at(-1)?.text ?? "démarrage au prochain passage"}</p>
      </button>)}
    </Ligne>
    {!r.valider.length && !r.prospects.length && !r.fournisseurs.length && !r.pistes.length && !r.enCours.length &&
      <li className="rounded-xl border border-dashed border-[#D9E1EC] px-4 py-5 text-[14.5px] text-[#5B6B80]">Rien pour l'instant. Choisis « Trouver des clients » ou « Trouver des fournisseurs » : Mingoo travaille pendant ton absence et ses résultats arrivent ici.</li>}
  </ul>
  );

  // Téléphone (13 déc. 2026, Jean : « une expérience spécifiquement mobile ») : Mingoo d'abord, le résumé des résultats,
  // les validations prioritaires ; la navigation est dans la barre fixe du bas (Accueil · Explorer · Mingoo · Activité · Menu).
  if (petit) return (
    <div className="flex w-full flex-col gap-3 pb-4 pt-2">
      <section className="relative overflow-hidden rounded-[24px] p-4" style={{ background: CIEL }}>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B3F8F]/25 to-[#0B3F8F]/35" aria-hidden />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/25 ring-1 ring-white/50 backdrop-blur-md"><Logo height={36} /></span>
            <div className="min-w-0"><h1 className="text-[22px] font-semibold leading-tight text-white drop-shadow-[0_1px_6px_rgba(0,30,80,.5)]">{salut}{prenom ? ` ${prenom}` : ""}.</h1>
              <p className="text-[14px] font-medium leading-snug text-white/95 drop-shadow-[0_1px_4px_rgba(0,30,80,.5)]">{resume}</p></div>
          </div>
          <div className="mt-3">{barre}</div>
          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {RACCOURCIS.filter((c) => ["site", "saas", "prospection", "fournisseurs"].includes(c.id) || c.id === raccourci).map((c) => (
              <button key={c.id} onClick={() => choisir(c.id)} aria-pressed={raccourci === c.id}
                className={`shrink-0 rounded-full px-3.5 py-2 text-[14px] font-semibold backdrop-blur-md ${raccourci === c.id ? "bg-white text-[#0B1B33]" : "bg-[#0B1B33]/60 text-white"}`}>{c.titre}</button>
            ))}
          </div>
        </div>
      </section>
      <section ref={refPanneau} className="rounded-[22px] border border-[#E3E8F0] bg-white p-4">
        <h2 className="text-[17px] font-semibold text-[#0B1B33]">À traiter</h2>
        {resultats}
        <div className="mt-3 flex items-baseline justify-between text-[13.5px] text-[#3A4A60]"><span>IA du mois</span><span className="font-semibold text-[#0B1B33]">{compteur ? `${compteur.utilise_pct} %` : "…"}</span></div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E3E8F0]"><div className={`h-full rounded-full ${(compteur?.utilise_pct ?? 0) >= 90 ? "bg-[#E5484D]" : "bg-[#22C55E]"}`} style={{ width: `${compteur?.utilise_pct ?? 0}%` }} /></div>
      </section>
      <section className="flex items-center gap-3 rounded-[22px] border border-[#E3E8F0] bg-white p-4">
        <div className="min-w-0 flex-1"><p className="text-[13px] font-medium text-[#5B6B80]">Mon entreprise</p><p className="truncate text-[16px] font-semibold text-[#0B1B33]">{nomProjet ?? "Pas encore de projet"}</p>
          <p className="text-[13.5px] text-[#3A4A60]">{enLigne ? "● En ligne" : projet ? "Pas encore en ligne" : "Décris ton idée à Mingoo pour commencer"}</p></div>
        {enLigne ? <a href={`/s/${projet.slug}`} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-xl border border-[#D9E1EC] px-3.5 py-2.5 text-[14px] font-semibold text-[#0B1B33]">Voir</a>
          : <button onClick={() => nav(projet ? "/explorer/atelier" : "/explorer/idee")} className="shrink-0 rounded-xl bg-[#0B1B33] px-3.5 py-2.5 text-[14px] font-semibold text-white">{projet ? "Studio" : "Créer"}</button>}
      </section>
      {visite >= 0 && visite < ETAPES_MOBILE.length && <Bulle cible={ETAPES_MOBILE[visite][0]} texte={ETAPES_MOBILE[visite][1]} etape={visite} total={ETAPES_MOBILE.length} suivant={() => (visite + 1 < ETAPES_MOBILE.length ? setVisite(visite + 1) : finirVisite())} fermer={finirVisite} />}
    </div>
  );

  return (
    <div className="flex w-full flex-col gap-4 py-3">
      <div className="relative overflow-hidden rounded-[28px] border border-white/40 shadow-[0_30px_80px_-50px_rgba(0,30,80,.6)]" style={{ background: CIEL }}>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B3F8F]/20 via-transparent to-[#0B3F8F]/30" aria-hidden />
        <div className="relative grid gap-5 p-4 sm:p-6 lg:grid-cols-[1fr_340px] xl:grid-cols-[250px_1fr_340px]">
          {/* Mon entreprise : le projet en ligne, les intégrations, l'impact */}
          <div className="order-3 grid content-start items-start gap-3 lg:col-span-2 lg:grid-cols-3 xl:order-none xl:col-span-1 xl:grid-cols-1">
            <section className="overflow-hidden rounded-[22px] bg-white/95 shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] backdrop-blur-md">
              <div className="flex items-center justify-between px-4 pt-3.5"><h2 className="text-[16px] font-semibold text-[#0B1B33]">Mon entreprise</h2>
                <button onClick={() => nav(projet ? "/explorer/atelier" : "/explorer/idee")} className="text-[13.5px] font-semibold text-[#1765E8]">{projet ? "Studio" : "Créer"}</button></div>
              <p className="px-4 text-[14px] font-medium text-[#3A4A60]">{nomProjet ?? "Pas encore de projet"}</p>
              {enLigne ? <a href={`/s/${projet.slug}`} target="_blank" rel="noopener noreferrer" className="relative mx-4 mb-4 mt-2.5 block aspect-[4/3] overflow-hidden rounded-xl border border-[#E3E8F0] bg-[#F2F6FC]">
                <iframe title={`Aperçu de ${nomProjet}`} src={`${window.location.origin}/#/app/${projet.slug}`} loading="lazy" tabIndex={-1} aria-hidden className="pointer-events-none absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-[.25] border-0" />
                <span className="absolute bottom-2 left-1/2 max-w-[92%] -translate-x-1/2 truncate rounded-full bg-[#0B1B33] px-2.5 py-1 text-[12.5px] font-semibold text-white">● en ligne</span>
              </a> : <p className="px-4 pb-4 pt-1.5 text-[14px] text-[#5B6B80]">{projet ? "Pas encore en ligne : termine-le dans le Studio." : "Décris ton idée à Mingoo : il crée ton site, ton SaaS ou ta vidéo."}</p>}
            </section>
            <section className="rounded-[22px] bg-white/95 p-4 shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] backdrop-blur-md">
              <div className="flex items-center justify-between"><h2 className="text-[16px] font-semibold text-[#0B1B33]">Intégrations</h2><button onClick={() => nav("/explorer/connecteur")} className="text-[13.5px] font-semibold text-[#1765E8]">Gérer</button></div>
              <p className="mt-1.5 text-[14px] text-[#3A4A60]">{connecteurs === null ? "…" : (() => { const c = connecteurs.filter((x) => x.connecte); return c.length ? `Connecté : ${c.map((x) => x.nom ?? x.id).join(", ")}` : "Aucune boîte mail connectée : connecte-la pour envoyer tes messages validés."; })()}</p>
            </section>
            <section className="rounded-[22px] bg-white/95 p-4 shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] backdrop-blur-md">
              <h2 className="text-[16px] font-semibold text-[#0B1B33]">Impact</h2>
              <p className="mt-1.5 text-[14px] text-[#3A4A60]">Ce que tes actions ont rapporté cette semaine.</p>
              <button onClick={() => versMingoo("Bilan Impact sur 7 jours")} className="mt-2.5 rounded-lg bg-[#0B1B33] px-3 py-1.5 text-[13.5px] font-semibold text-white">Voir le bilan</button>
            </section>
          </div>

          {/* Mingoo, point d'entrée */}
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between">
              <button onClick={() => setVisite(0)} className="rounded-full bg-[#0B1B33]/55 px-3.5 py-1.5 text-[14px] font-semibold text-white backdrop-blur-md hover:bg-[#0B1B33]/70">Comment ça marche</button>
              <span className="rounded-full bg-[#0B1B33]/55 px-3 py-1.5 text-[14px] font-medium text-white backdrop-blur-md">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</span>
            </div>
            <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center py-8">
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-[26px] bg-white/25 shadow-[0_20px_50px_-20px_rgba(0,30,80,.6)] ring-1 ring-white/50 backdrop-blur-md"><Logo height={60} /></div>
              <h1 className="mt-5 text-center text-[30px] font-semibold leading-tight tracking-[-.02em] text-white drop-shadow-[0_2px_10px_rgba(0,30,80,.45)] sm:text-[38px]">{salut}{prenom ? ` ${prenom}` : ""}.</h1>
              <p className="mx-auto mt-2 max-w-[560px] text-center text-[16.5px] font-medium leading-snug text-white drop-shadow-[0_1px_6px_rgba(0,30,80,.5)]">{resume}</p>
              {barre}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {RACCOURCIS.filter((c) => ["site", "saas", "prospection", "fournisseurs"].includes(c.id) || c.id === raccourci).map((c) => (
                  <button key={c.id} onClick={() => choisir(c.id)} aria-pressed={raccourci === c.id}
                    className={`rounded-full px-3.5 py-2 text-[14px] font-semibold shadow-[0_8px_20px_-12px_rgba(0,20,60,.7)] backdrop-blur-md transition ${raccourci === c.id ? "bg-white text-[#0B1B33]" : "bg-[#0B1B33]/55 text-white hover:bg-[#0B1B33]/75"}`}>{c.titre}</button>
                ))}
              </div>
            </div>
          </div>

          {/* Ce que Mingoo a trouvé : le cœur de la valeur */}
          <aside ref={refPanneau} className="flex min-h-0 flex-col rounded-[22px] bg-white/95 p-4 shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] backdrop-blur-md">
            <h2 className="text-[18px] font-semibold text-[#0B1B33]">Ce que Mingoo a trouvé</h2>
            <p className="text-[13.5px] text-[#5B6B80]">{r.enCours.length ? `${r.enCours.length} mission${r.enCours.length > 1 ? "s" : ""} en cours · ` : ""}{r.finies} terminée{r.finies > 1 ? "s" : ""}</p>
            {resultats}
            <div className="mt-auto pt-4">
              <div className="flex items-baseline justify-between text-[13.5px] text-[#3A4A60]"><span>IA du mois</span><span className="font-semibold text-[#0B1B33]">{compteur ? `${compteur.utilise_pct} % · ${eur(compteur.depense_eur)} sur ${eur(compteur.enveloppe_eur)}` : "…"}</span></div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E3E8F0]"><div className={`h-full rounded-full ${(compteur?.utilise_pct ?? 0) >= 90 ? "bg-[#E5484D]" : "bg-[#22C55E]"}`} style={{ width: `${compteur?.utilise_pct ?? 0}%` }} /></div>
            </div>
          </aside>

          {/* Applications : une seule ligne */}
          <nav ref={refDock} aria-label="Applications" className="order-2 lg:col-span-2 xl:order-none xl:col-span-3">
            <div className="mx-auto flex w-fit max-w-full items-end gap-1 overflow-x-auto rounded-[24px] bg-white/55 px-3 pb-2 pt-3 shadow-[0_16px_40px_-20px_rgba(0,30,80,.55)] ring-1 ring-white/60 backdrop-blur-xl">
              {APPS.map((a, i) => a === null ? <span key={i} className="mx-1 mb-6 h-9 w-px shrink-0 self-center bg-[#0B1B33]/15" aria-hidden /> : (
                <button key={a[0]} onClick={a[4]} className="group relative flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-xl px-0.5 py-0.5">
                  <Tuile d={a[1]} de={a[2]} a={a[3]} />
                  <span className="max-w-full truncate text-center text-[11.5px] font-semibold text-[#0B1B33]">{a[0]}</span>
                  {!!a[5] && <span className="absolute right-1 top-[-4px] grid h-5 min-w-5 place-items-center rounded-full bg-[#E5484D] px-1 text-[11.5px] font-bold text-white ring-2 ring-white">{a[5]}</span>}
                </button>
              ))}
            </div>
          </nav>
        </div>
      </div>

      {visite >= 0 && visite < ETAPES.length && <Bulle cible={ETAPES[visite][0]} texte={ETAPES[visite][1]} etape={visite} total={ETAPES.length} suivant={() => (visite + 1 < ETAPES.length ? setVisite(visite + 1) : finirVisite())} fermer={finirVisite} />}
    </div>
  );
}
