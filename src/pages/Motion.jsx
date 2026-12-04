// Vidéo en motion design (produit ouvert à tous, façon Bolt) : une phrase → Bingoo! écrit le scénario et choisit un style
// → la vidéo joue aussitôt à droite → on la retouche en discutant à gauche → export MP4/WebM dans le navigateur.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { envoyerLogo, lireLogoEspace, poserLogoEspace } from "../lib/logo";
import { fn, supabase } from "../lib/supabase";
import AppCadre from "../components/AppCadre";
import { lazy, Suspense } from "react";
const Vitrine3D = lazy(() => import("../components/Vitrine3D"));
const Promo = lazy(() => import("../components/Promo"));
const FilmSite = lazy(() => import("../components/FilmSite"));
import { useWs } from "../lib/ws";
import { garderVideo } from "../lib/garderVideo";
import { cx } from "../lib/utils";
import { DUREE, FORMATS, dessiner, exporterVideo, graineDe, preparerPolice } from "../lib/videoPub";
import { AMBIANCES, ecouterMusique, tempoMusique } from "../lib/musiqueVideo";
import { caleSurTempo, coupesScenes, dessinerScenes, dureeTotale, policeMotion, sousInstants } from "../lib/motion";

// La galerie des modèles (les vidéos de l'accueil) : un clic sur « Reproduire » refait la même vidéo au nom du membre.
// genre : "site" (filme son site construit par Bingoo!), "script" (scénario gardé : même vidéo, textes réécrits), "style" (même allure)
const MODELES_MOTION = [
  // Les 16 styles tirés des vidéos de référence de Jean (4 déc. 2026) : « Reproduire » refait la même construction pour son activité
  { f: "ref-menthe", nom: "Menthe", quoi: "Appli, finance · vert lumineux", genre: "style", look: "menthe" },
  { f: "ref-affiche", nom: "Affiche", quoi: "Événement · capitales géantes", genre: "style", look: "affiche" },
  { f: "ref-horizon", nom: "Horizon", quoi: "Marque audacieuse · ciel et citron", genre: "style", look: "horizon" },
  { f: "ref-ile", nom: "Île", quoi: "Bien-être · cercles doux", genre: "style", look: "ile" },
  { f: "ref-reflet", nom: "Reflet", quoi: "Studio, agence · écran dans le noir", genre: "style", look: "reflet" },
  { f: "ref-manchette", nom: "Manchette", quoi: "Plateforme · noir, blanc, rouge", genre: "style", look: "manchette" },
  { f: "ref-orbite", nom: "Orbite", quoi: "Appli · icônes néon", genre: "style", look: "orbite" },
  { f: "ref-corail", nom: "Corail", quoi: "Studio, marque · rose et bordeaux", genre: "style", look: "corail" },
  { f: "ref-onde", nom: "Onde", quoi: "Conseil, B2B · rouge et gris", genre: "style", look: "onde" },
  { f: "ref-braise", nom: "Braise", quoi: "Coaching · orange chaud", genre: "style", look: "braise" },
  { f: "ref-emeraude", nom: "Émeraude", quoi: "Logiciel B2B · or puis vert", genre: "style", look: "emeraude" },
  { f: "ref-chapitres", nom: "Chapitres", quoi: "Appli, tutoriel · cadre néon", genre: "style", look: "chapitres" },
  { f: "ref-bandes", nom: "Bandes", quoi: "Appli grand public · violet", genre: "style", look: "bandes" },
  { f: "ref-fenetres", nom: "Fenêtres", quoi: "Jeune, fun · recherche et éclats", genre: "style", look: "fenetres" },
  { f: "ref-bonbon", nom: "Bonbon", quoi: "Assurance, service · rose vif", genre: "style", look: "bonbon" },
  { f: "ref-rebus", nom: "Rébus", quoi: "Conseil premium · bleu roi", genre: "style", look: "rebus" },
  { f: "atelio", nom: "Atelio", quoi: "Assistant IA · style Lueur", genre: "script", look: "lueur" },
  { f: "trame-film", nom: "Trame", quoi: "Logiciel d'artisans · style Film", genre: "script", look: "film" },
  { f: "lancement-bingoo", nom: "Lancement", quoi: "Ton site qui se construit · 30 s", genre: "site", k: "lancement" },
  { f: "showreel-bingoo", nom: "Showreel", quoi: "Tes pages en bande démo · 18 s", genre: "site", k: "showreel" },
  { f: "typo-bingoo", nom: "Typo cinétique", quoi: "Ton nom en géant · 20 s", genre: "site", k: "typo" },
  { f: "vitrine3d-comptoir", nom: "Vitrine 3D", quoi: "Ton site survolé en 3D", genre: "site", k: "vitrine3d", paysage: true },
  { f: "promo-comptoir", nom: "Promo", quoi: "La pub de ton jeu concours · 25 s", genre: "site", k: "promo" },
  { f: "atelier-meche", nom: "Atelier Mèche", quoi: "Salon de coiffure · style Nuit", genre: "style", look: "nuit" },
  { f: "kalia", nom: "Kalia", quoi: "Assistant pour restaurants · style Nuit", genre: "style", look: "nuit" },
  { f: "bingoo-prisme", nom: "Prisme", quoi: "Doux et irisé", genre: "style", look: "prisme" },
  { f: "bingoo-declic", nom: "Déclic", quoi: "Du chaos à l'ordre", genre: "style", look: "declic" },
  { f: "bingoo-ere", nom: "Film produit", quoi: "Une nouvelle ère · style Clair", genre: "style", look: "clair" },
];
function TuileModele({ m, choisir, actif }) {
  const ref = useRef(null), src = m.paysage ? `/videos/paysage/${m.f}` : `/videos/${m.f}`;
  return (
    <div className={cx("overflow-hidden rounded-2xl bg-white/[.06] text-white ring-1", actif ? "ring-2 ring-[#D9F96B]" : "ring-white/10")} onMouseEnter={() => ref.current?.play().catch(() => {})} onMouseLeave={() => ref.current?.pause()}>
      <video ref={ref} src={`${src}.mp4`} poster={`${src}.jpg`} muted loop playsInline preload="none" className="block aspect-[9/14] w-full bg-black object-cover" aria-label={`Modèle ${m.nom}`} />
      <div className="p-2.5">
        <p className="text-[13px] font-bold leading-tight">{m.nom}</p>
        <p className="mt-0.5 text-[11.5px] leading-snug text-white/55">{m.quoi}</p>
        <button type="button" onClick={() => choisir(m)} className={cx("mt-2 w-full rounded-lg py-1.5 text-[12.5px] font-semibold", actif ? "bg-[#D9F96B] text-[#0B1B33]" : "bg-white text-[#0B1B33] hover:bg-white/85")}>{actif ? "Choisi : écris ton activité" : "Reproduire"}</button>
      </div>
    </div>
  );
}
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
const IDEES = ["Ajoute mon logo", "Plus dynamique", "Fond blanc", "Accroche plus forte", "Ajoute un mot géant qui claque", "Mets-la en bleu marine", "Termine par mon site"];
const EXEMPLES = ["Une vidéo pour présenter mon salon de barbier à Lyon", "Le teaser de l'ouverture de ma boulangerie le 3 décembre", "Une pub pour mon coaching sportif en ligne"];

// La vidéo montre les écrans du SaaS du membre seulement si la demande parle de lui (son nom ou son sujet) :
// une pub pour un barbier ne doit pas montrer les écrans d'un logiciel de rendez-vous de thérapeutes
const motsForts = (t) => new Set(String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]{5,}/g)?.filter((m) => !["video", "presente", "presenter", "pour", "notre", "votre", "application", "logiciel", "outil", "mon", "plus", "avec", "faire"].includes(m)) ?? []);
function parleDe(texte, app) {
  if (!app || !String(texte ?? "").trim()) return false;
  const t = motsForts(texte), nom = String(app.spec?.nom ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (nom.length >= 3 && String(texte).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(nom)) return true;
  if (/\b(mon|ma|notre)\s+(saas|logiciel|appli|application|outil)\b/i.test(texte)) return true;
  const sujet = motsForts([app.spec?.pitch, app.spec?.slogan, app.spec?.cible_courte, app.spec?.cible].filter(Boolean).join(" "));
  return [...t].filter((m) => sujet.has(m)).length >= 2;
}
export default function Motion() {
  const { ws } = useWs();
  // « Fait avec Bingoo! » sur les vidéos, sauf pour l'offre Lancer Pro (marque blanche)
  const sansFiligrane = ["lancer_pro", "business", "fondateur"].includes(ws?.plan) && ["active", "trialing", "past_due"].includes(ws?.plan_status);
  const nav = useNavigate();
  const [videos, setVideos] = useState(null);
  const [sel, setSel] = useState(null);
  const [fil, setFil] = useState([]); // échanges : { moi, etat: encours|ok|ko, note, erreur }
  // Idée de vidéo gardée pendant le passage à une formule (le gratuit ne comprend pas de vidéo)
  const [saisie, setSaisie] = useState(() => { try { const x = localStorage.getItem("bingoo-video-idee") ?? ""; localStorage.removeItem("bingoo-video-idee"); return x; } catch { return ""; } });
  const [busy, setBusy] = useState(false);
  const [format, setFormat] = useState("vertical");
  const [lecture, setLecture] = useState(true);
  // Voix off (ElevenLabs) : le texte, la voix choisie, et le son prêt à poser sur la vidéo
  const [voixOuverte, setVoixOuverte] = useState(false), [voixTexte, setVoixTexte] = useState(""), [voixNom, setVoixNom] = useState("femme"), [voixSon, setVoixSon] = useState(null), [voixEtat, setVoixEtat] = useState(null);
  const creerVoix = async () => {
    setVoixEtat("…");
    try {
      const r = await fn("r/video-voix", { workspace_id: ws.id, texte: voixTexte, voix: voixNom });
      const bin = atob(r.audio), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      setVoixSon(u.buffer); setVoixEtat(null);
      new Audio(URL.createObjectURL(new Blob([u], { type: r.type }))).play().catch(() => {});
    } catch (e) { setVoixEtat(e.message); }
  };
  const [musique, setMusique] = useState("energique"), [vitrine3d, setVitrine3d] = useState(false), [promo, setPromo] = useState(false), [film, setFilm] = useState(null);
  const [export_, setExport] = useState(null);
  const [ecoute, setEcoute] = useState(null);
  const canvas = useRef(null), t0 = useRef(performance.now()), bas = useRef(null), lance = useRef(false), fichier = useRef(null);
  const [logoImg, setLogoImg] = useState(null), [envoiLogo, setEnvoiLogo] = useState(false);
  // Son SaaS ou son site construit par Bingoo! : ses vrais écrans peuvent entrer dans la vidéo
  const [monApp, setMonApp] = useState(undefined), [avecProduit, setAvecProduit] = useState(null); // undefined : pas encore chargé ; null : Bingoo! décide
  useEffect(() => {
    if (!ws?.id) return;
    supabase.from("saas_apps").select("id, slug, spec, version").eq("workspace_id", ws.id).eq("statut", "pret").order("at", { ascending: false }).limit(1)
      .then(({ data }) => setMonApp(data?.[0] && (data[0].spec?.ecrans ?? []).some((e) => e.code) ? data[0] : null), () => setMonApp(null));
  }, [ws?.id]);

  // Les vidéos de l'espace ; une idée venue de l'accueil (type « vidéo ») est lancée tout de suite
  useEffect(() => {
    if (!ws?.id) return;
    fn("r/videos-libres", { workspace_id: ws.id }).then((r) => { setVideos(r.videos ?? []); setSel((s) => s ?? r.videos?.[0] ?? null); }, () => setVideos([]));
    const i = lire("bingoo-idee");
    if (monApp === undefined) return; // on attend de savoir s'il a un SaaS (ses écrans entrent dans la vidéo)
    if (!lance.current && i?.type === "video" && i.texte && Date.now() - Number(i.at ?? 0) < 2 * 864e5) {
      lance.current = true;
      try { localStorage.removeItem("bingoo-idee"); } catch { /* stockage indisponible */ }
      envoyer(i.texte, true);
    }
  }, [ws?.id, monApp === undefined]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => ecoute?.(), [ecoute]);
  useEffect(() => { bas.current?.scrollTo({ top: bas.current.scrollHeight, behavior: "smooth" }); }, [fil.length, busy]);

  // Les scènes sont calées sur le tempo de la musique choisie : chaque changement tombe sur un temps
  const script = useMemo(() => caleSurTempo(sel?.script, musique === "aucune" ? 0 : tempoMusique(musique, graineDe(sel?.script?.nom ?? sel?.id))), [sel?.script, sel?.id, musique]);
  // Le logo de la vidéo, chargé en image autorisée (sinon l'export serait bloqué par le navigateur)
  useEffect(() => {
    if (!script?.logo) { setLogoImg(null); return; }
    const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => setLogoImg(im); im.onerror = () => setLogoImg(null); im.src = script.logo;
  }, [script?.logo]);
  // Captures de ses écrans (avec les données d'exemple), une fois, dans un cadre caché ; rangées par titre
  const [captures, setCaptures] = useState({});
  const produit = script?.produit && monApp && script.produit.app_id === monApp.id ? monApp : null;
  const titresVoulus = produit ? [...new Set((script.scenes ?? []).flatMap((e) => [e.ecran, ...(e.ecrans ?? [])]).filter(Boolean))] : [];
  const normT = (x) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const ecransApp = produit ? (produit.spec?.ecrans ?? []).filter((e) => e.code) : [];
  const idsVoulus = produit ? [...new Set([...titresVoulus.map((ti) => ecransApp.find((e) => normT(e.titre) === normT(ti))?.id), ...ecransApp.filter((e) => !e.public).slice(0, 4).map((e) => e.id)].filter(Boolean))] : [];
  const aCapturer = idsVoulus.filter((id) => !(id in captures));
  useEffect(() => {
    if (!produit) return;
    const ecoute = (ev) => {
      const d = ev.data; if (d?.slug !== produit.slug || d?.type !== "bingoo-capture") return;
      if (!d.png) { setCaptures((m) => ({ ...m, [d.id]: null })); return; }
      const im = new Image(); im.onload = () => { const cv = document.createElement("canvas"); cv.width = im.width || 1280; cv.height = im.height || 800; try { cv.getContext("2d").drawImage(im, 0, 0); setCaptures((m) => ({ ...m, [d.id]: cv })); } catch { setCaptures((m) => ({ ...m, [d.id]: null })); } };
      im.onerror = () => setCaptures((m) => ({ ...m, [d.id]: null })); im.src = d.png;
    };
    window.addEventListener("message", ecoute); return () => window.removeEventListener("message", ecoute);
  }, [produit?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const ecransVideo = produit ? Object.fromEntries(ecransApp.filter((e) => captures[e.id]).map((e) => [e.titre, captures[e.id]])) : null;
  const police = policeMotion(script);
  useEffect(() => { preparerPolice(police); }, [police]);
  // La police des vidéos à scènes : Inter Tight, de 600 à 900 (chargée une fois)
  useEffect(() => {
    if (document.getElementById("police-motion")) return;
    const l = document.createElement("link"); l.id = "police-motion"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;700;800;900&display=swap"; document.head.appendChild(l);
    Promise.all(["600", "700", "800", "900"].map((p) => document.fonts.load(`${p} 80px "Inter Tight"`))).catch(() => {});
  }, []);
  const graine = graineDe(script?.nom ?? sel?.id);
  const style = script?.style === "sobre" ? "sobre" : "percutant";
  const [W, H] = FORMATS[format];
  const opts = { nom: script?.nom ?? "", couleur: script?.couleur ?? "#1765E8", lien: script?.lien ?? "", images: [], style, police, graine };
  // Nouvelles vidéos : suite de scènes (moteur « pub premium ») ; anciennes : gabarit fixe de 21 s
  const scenes = !!script?.scenes?.length, duree = scenes ? dureeTotale(script) : DUREE;
  // Les images de la vidéo (photos du membre ou images créées) : chargées une fois, puis dessinées par le moteur
  const [imagesVideo, setImagesVideo] = useState(null);
  useEffect(() => {
    const liste = Object.entries(script?.images ?? {}).filter(([, v]) => /^https:\/\//.test(v?.url ?? "")); let vivant = true;
    if (!liste.length) { setImagesVideo(null); return; }
    Promise.all(liste.map(([k, v]) => new Promise((ok) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok([k, i]); i.onerror = () => ok(null); i.src = v.url; })))
      .then((l) => { if (vivant) setImagesVideo(Object.fromEntries(l.filter(Boolean))); });
    return () => { vivant = false; };
  }, [sel?.id, JSON.stringify(Object.keys(script?.images ?? {}))]); // eslint-disable-line react-hooks/exhaustive-deps
  // Les clips animés (l'objet bouge vraiment) : tant qu'un clip est en création, on revient voir toutes les 8 s ;
  // prêt, il remplace l'image fixe de son plan. Chaque clip est une vidéo muette calée sur le temps de son plan.
  const attenteClips = Object.values(sel?.script?.images ?? {}).some((x) => x?.attente);
  useEffect(() => {
    if (!attenteClips || !ws?.id || !sel?.id) return;
    const id = setInterval(() => fn("r/video-clips", { workspace_id: ws.id, video_id: sel.id }).then((r) => {
      if (!r?.script) return;
      setSel((s) => (s?.id === sel.id ? { ...s, script: r.script } : s)); setVideos((l) => (l ?? []).map((v) => (v.id === sel.id ? { ...v, script: r.script } : v)));
    }, () => null), 8000);
    return () => clearInterval(id);
  }, [attenteClips, ws?.id, sel?.id]);
  const [clipsVideo, setClipsVideo] = useState({});
  const clesClips = Object.entries(script?.images ?? {}).filter(([, v]) => /^https:\/\//.test(v?.clip ?? "")).map(([k, v]) => `${k}=${v.clip}`).join("|");
  useEffect(() => {
    if (!clesClips) { setClipsVideo({}); return; }
    let vivant = true; const faits = [];
    clesClips.split("|").forEach((x) => { const [k, url] = [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)]; const v = document.createElement("video"); v.crossOrigin = "anonymous"; v.muted = true; v.playsInline = true; v.preload = "auto"; v.onloadeddata = () => { if (vivant) setClipsVideo((c) => ({ ...c, [k]: v })); }; v.src = url; faits.push(v); });
    return () => { vivant = false; faits.forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); }); setClipsVideo({}); };
  }, [sel?.id, clesClips]);
  // Où chaque clip doit en être à l'instant t de la vidéo (null : son plan n'est pas à l'écran)
  const instantClip = (k, t) => { const c = scenes ? coupesScenes(script) : []; const i = (script?.scenes ?? []).findIndex((e) => e.image === k); if (i < 0 || !c[i]) return null; const fin = c[i + 1]?.t ?? duree, l = t - c[i].t; return l >= 0 && t < fin ? l : null; };
  const calerClips = (t, strict) => Promise.all(Object.entries(clipsVideo).map(([k, v]) => {
    const l = instantClip(k, t);
    if (l == null) { if (!v.paused) v.pause(); return null; }
    const cible = Math.min(l, Math.max(0, (v.duration || 5) - 0.08));
    if (!strict) { if (Math.abs(v.currentTime - cible) > 0.35) v.currentTime = cible; if (v.paused) v.play().catch(() => null); return null; }
    v.pause(); if (Math.abs(v.currentTime - cible) < 0.012) return null;
    return new Promise((ok) => { const fini = () => { v.removeEventListener("seeked", fini); ok(); }; v.addEventListener("seeked", fini); setTimeout(fini, 1500); v.currentTime = cible; });
  }));
  const imagesEtClips = useMemo(() => ({ ...(imagesVideo ?? {}), ...clipsVideo }), [imagesVideo, clipsVideo]);
  const dessinerA = (t) => { const c = canvas.current; if (!c || !script) return; if (scenes) dessinerScenes(c.getContext("2d"), W, H, t, script, { logo: logoImg, ecrans: ecransVideo, images: imagesEtClips, filigrane: !sansFiligrane }); else dessiner(c.getContext("2d"), W, H, t, script, opts); };

  // Lecture en boucle
  useEffect(() => {
    if (!script || export_ != null || !lecture) return;
    let id; t0.current = performance.now();
    const image = () => { const t = ((performance.now() - t0.current) / 1000) % duree; calerClips(t, false); dessinerA(t); id = requestAnimationFrame(image); };
    id = requestAnimationFrame(image);
    return () => cancelAnimationFrame(id);
  }, [sel?.id, format, export_, lecture, logoImg, imagesVideo, clipsVideo, Object.keys(captures).length, musique]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le logo : réduit dans le navigateur (transparence gardée), sa couleur dominante relevée, puis posé dans la vidéo
  // Le logo de l'espace d'abord, sinon celui gardé dans ce navigateur
  const [logoEsp, setLogoEsp] = useState(null);
  useEffect(() => { if (ws?.id) lireLogoEspace(ws).then(setLogoEsp); }, [ws?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const memoLogo = () => { if (logoEsp?.url) return logoEsp; try { return JSON.parse(localStorage.getItem("bingoo-motion-logo") ?? "null"); } catch { return null; } };
  async function poserLogo(v, l) {
    const n = await fn("r/video-logo", { workspace_id: ws.id, video_id: v.id, logo: l.url, couleur: l.couleur });
    setVideos((x) => [n, ...(x ?? [])]); setSel(n); setLecture(true); return n;
  }
  async function choisirLogo(f) {
    setEnvoiLogo(true);
    const n = fil.length; setFil((l) => [...l, { moi: "Mon logo", logo: true, etat: "encours" }]);
    try {
      const l = await envoyerLogo(ws, f);
      try { localStorage.setItem("bingoo-motion-logo", JSON.stringify(l)); } catch { /* stockage indisponible */ }
      // Il devient le logo de tout l'espace (son SaaS ou son site sans logo le reçoit aussi)
      await poserLogoEspace(ws, l, { appliquer: true }).catch(() => null); setLogoEsp(l);
      if (sel) await poserLogo(sel, l);
      setFil((x) => x.map((y, k2) => (k2 === n ? { ...y, etat: "ok", texte: (sel ? "Ton logo est dans la vidéo : en petit en haut, et en grand à la fin." : "Ton logo est prêt : il sera dans ta vidéo dès qu'elle est créée.") + " C'est aussi le logo de ton espace : tes prochaines vidéos, ton site et ton SaaS le reprennent." } : y)));
    } catch (e) { setFil((x) => x.map((y, k2) => (k2 === n ? { ...y, etat: "ko", erreur: e.message } : y))); }
    finally { setEnvoiLogo(false); }
  }

  // Ses propres photos et vidéos (3 au plus) : elles passent en plein écran dans la prochaine vidéo créée, jamais retouchées.
  // Une photo est réduite ici avant l'envoi ; une vidéo part directement dans le dossier de son espace.
  const [modele, setModele] = useState(null), [besoinSite, setBesoinSite] = useState(null), saisieRef = useRef(null);
  const reproduire = (m) => {
    if (m.genre === "site") {
      if (!monApp?.spec?.site?.page) { setBesoinSite(m); return; }
      if (m.k === "vitrine3d") setVitrine3d(true); else if (m.k === "promo") setPromo(true); else setFilm(m.k);
      return;
    }
    setBesoinSite(null); setModele(m); setStyleVideo(m.look ?? "");
    setTimeout(() => saisieRef.current?.focus(), 50);
  };
  const [styleVideo, setStyleVideo] = useState(() => { // le style du modèle choisi sur l'accueil, s'il a été cliqué il y a moins de 30 minutes
    try { const x = JSON.parse(localStorage.getItem("bingoo-style-video") ?? "null"); return x?.look && Date.now() - Number(x.at ?? 0) < 30 * 6e4 ? String(x.look) : ""; } catch { return ""; } }), [medias, setMedias] = useState([]), [envoiMedia, setEnvoiMedia] = useState(false), fichiersMedia = useRef(null);
  async function ajouterMedias(liste) {
    const fs = [...(liste ?? [])].slice(0, 3 - medias.length); if (!fs.length || !ws?.id) return;
    setEnvoiMedia(true);
    try {
      for (const f of fs) {
        if (/^video\/(mp4|webm)$/.test(f.type)) {
          if (f.size > 45e6) throw new Error("Vidéo trop lourde : 45 Mo au plus (quelques secondes suffisent).");
          const r = await fn("r/video-media", { workspace_id: ws.id, quoi: "video", type: f.type.slice(6) });
          const { error } = await supabase.storage.from("apps").uploadToSignedUrl(r.chemin, r.jeton, f, { contentType: f.type });
          if (error) throw new Error("La vidéo n'a pas pu être envoyée, réessaie.");
          setMedias((l) => [...l, { type: "video", url: r.url, nom: f.name }]);
        } else if (/^image\/(jpeg|png|webp)$/.test(f.type)) {
          const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error("Photo illisible.")); i.src = URL.createObjectURL(f); });
          const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          const r = await fn("r/video-media", { workspace_id: ws.id, quoi: "photo", image: c.toDataURL("image/jpeg", 0.86) });
          setMedias((l) => [...l, { type: "photo", url: r.url, nom: f.name }]);
        } else throw new Error("Photos en JPG, PNG ou WebP ; vidéos en MP4 ou WebM.");
      }
    } catch (e) { alert(e.message); } finally { setEnvoiMedia(false); }
  }

  // Une phrase : la première crée la vidéo, les suivantes la retouchent
  async function envoyer(texte, nouvelle = false) {
    const t = String(texte ?? saisie).trim();
    if (t.length < 3 || busy || !ws?.id) return;
    // « Ajoute mon logo » : il faut le fichier, on ouvre le choix d'image
    if (/\blogo\b/i.test(t) && t.length < 60 && !/(enl[eè]ve|retire|supprime|sans)/i.test(t)) { setSaisie(""); fichier.current?.click(); return; }
    const creer = nouvelle || !sel;
    // Sans formule : on garde l'idée et on amène aux formules (Essentiel : 5 vidéos par mois)
    if (creer && (!ws.plan || ws.plan === "essai")) { try { localStorage.setItem("bingoo-video-idee", t); } catch { /* stockage indisponible */ } nav("/abonnement"); return; }
    const n = fil.length;
    setFil((l) => [...l, { moi: t, etat: "encours", creer }]); setSaisie(""); setBusy(true);
    try {
      const v = creer ? await fn("r/video-creer", { workspace_id: ws.id, texte: t, format, ...(monApp && (avecProduit ?? parleDe(t, monApp)) ? { app_id: monApp.id } : {}), ...(styleVideo ? { look: styleVideo } : {}), ...(modele?.genre === "script" ? { modele: modele.f } : {}), photos: medias.filter((m) => m.type === "photo").map((m) => m.url), videos: medias.filter((m) => m.type === "video").map((m) => m.url) }) : await fn("r/video-retouche", { workspace_id: ws.id, video_id: sel.id, demande: t, format });
      setVideos((l) => [v, ...(l ?? [])]); setSel(v); setLecture(true); if (creer) { setMedias([]); setModele(null); try { localStorage.removeItem("bingoo-style-video"); } catch { /* stockage indisponible */ } }
      const lm = creer ? memoLogo() : null; if (lm?.url) await poserLogo(v, lm).catch(() => null);
      setFil((l) => l.map((x, k) => (k === n ? { ...x, etat: "ok", note: v.script?.note } : x)));
    } catch (e) {
      setFil((l) => l.map((x, k) => (k === n ? { ...x, etat: "ko", erreur: e.message } : x)));
    } finally { setBusy(false); }
  }

  const ecouter = () => { if (ecoute) { ecoute(); setEcoute(null); return; } if (musique === "aucune") return; const stop = ecouterMusique(musique, duree, graine, scenes ? coupesScenes(script) : []); setEcoute(() => stop); setTimeout(() => setEcoute(null), duree * 1000); };
  const telecharger = async () => {
    setExport(0);
    try {
      const { blob, ext } = await exporterVideo(canvas.current, dessinerA, setExport, musique === "aucune" ? null : musique, graine, duree, { ...(scenes ? { instants: (t) => sousInstants(script, t), coupes: coupesScenes(script), ...(Object.keys(clipsVideo).length ? { avant: (t) => calerClips(t, true) } : {}) } : {}), ...(voixSon ? { voix: voixSon } : {}) });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `${String(script?.nom ?? "video").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")}-${format}.${ext}`; a.click();
      garderVideo(ws, blob, script?.nom ? `${script.nom}` : "Ma vidéo", format);
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { alert(e.message); } finally { setExport(null); }
  };

  return (
    <div className="flex h-[calc(100vh-112px)] min-h-[560px] overflow-hidden rounded-2xl border border-line flex-col lg:flex-row bg-[#FAF9F6]">
      {/* La discussion */}
      <section className="flex min-h-0 w-full shrink-0 flex-col border-r border-line bg-white lg:w-[460px]">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div><p className="text-[12px] font-bold uppercase tracking-wide text-[#1765E8]">Vidéo motion design</p><p className="text-[15px] font-bold">{script?.nom ?? "Ta vidéo"}</p></div>
          {sel && <button onClick={() => { setSel(null); setFil([]); }} disabled={busy} className="rounded-lg border border-line px-2.5 py-1.5 text-[12.5px] font-semibold text-ink-soft hover:text-ink">Nouvelle vidéo</button>}
        </div>
        <div ref={bas} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-[14px]">
          {(!ws?.plan || ws.plan === "essai") && <div className="rounded-xl border border-[#1765E8]/30 bg-[#FFF4EE] p-3 text-[13px]"><b>Les vidéos sont dans les formules.</b> Essentiel : 5 vidéos par mois. Pro : 20 par mois. <button onClick={() => nav("/abonnement")} className="font-semibold text-[#1765E8] underline">Voir les formules</button></div>}
          {!sel && !fil.length && <div>
            <p className="font-semibold">Choisis un modèle à droite et clique « Reproduire »</p>
            <p className="mt-0.5 text-[12.5px] text-ink-soft">Bingoo! refait la même vidéo avec ton nom et ton activité.</p>
            {besoinSite && <div className="mt-2 rounded-xl border border-[#1765E8]/30 bg-[#F3F7FF] p-3 text-[13px]"><b>{besoinSite.nom}</b> filme ton site construit par Bingoo! : crée d'abord ton site, puis reviens ici. <button onClick={() => nav("/explorer/nouveau")} className="font-semibold text-[#1765E8] underline">Créer mon site</button></div>}
          </div>}
          {film && monApp && <Suspense fallback={null}><FilmSite ws={ws} app={monApp} style={film} fermer={() => setFilm(null)} /></Suspense>}
          {promo && monApp && <Suspense fallback={null}><Promo ws={ws} app={monApp} fermer={() => setPromo(false)} /></Suspense>}
          {vitrine3d && monApp && <Suspense fallback={null}><Vitrine3D ws={ws} app={monApp} fermer={() => setVitrine3d(false)} /></Suspense>}
          {!sel && !fil.length && <div className="rounded-2xl bg-[#F7F5F1] p-4">
            <p className="font-semibold">Ou décris ta vidéo en une phrase.</p>
            <p className="mt-1 text-ink-soft">Pour quoi, pour qui : Bingoo! écrit le scénario, choisit les couleurs et l'anime tout de suite. 20 secondes, en vertical, carré ou paysage, avec une musique libre de droits.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{EXEMPLES.map((x) => <button key={x} onClick={() => setSaisie(x)} className="rounded-full border border-line bg-white px-3 py-1.5 text-left text-[12.5px] hover:border-ink/30">{x}</button>)}</div>
          </div>}
          {fil.map((x, i) => <div key={i} className="space-y-2">
            <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-[#F1EFEA] px-3.5 py-2">{x.moi}</p>
            <div className="flex gap-2.5"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1765E8] text-[12px] font-black text-white">B</span>
              <div className="pt-1">{x.etat === "encours" ? <p className="text-ink-soft">{x.logo ? "Je pose ton logo et je reprends sa couleur…" : x.creer ? "J'écris le scénario et je choisis le style…" : "Je retouche ta vidéo…"}</p>
                : x.etat === "ok" && x.texte ? <p>{x.texte}</p>
                : x.etat === "ok" ? <p>{x.creer ? "Ta vidéo est prête, elle joue à droite." : "C'est fait, regarde la nouvelle version."}{x.note ? <span className="mt-1 block text-ink-soft">Remarque : {x.note}</span> : null}</p>
                : <p className="text-bad">{x.erreur}</p>}</div></div>
          </div>)}
          {sel && !fil.length && <p className="text-ink-soft">Dis-moi ce que tu veux changer : le ton, les textes, les couleurs, le fond clair ou sombre.</p>}
          {script && scenes && <details className="rounded-xl border border-line p-3 text-[13px]"><summary className="cursor-pointer font-semibold">Le scénario · {script.scenes.length} scènes · {Math.round(duree)} s</summary>
            <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-ink-soft">{script.scenes.map((e, i) => <li key={i}>{e.texte || e.barre || (e.items ?? []).map((x) => x.texte ?? x).join(" · ") || e.valeur || script.nom}</li>)}</ol></details>}
          {script && !scenes && <details className="rounded-xl border border-line p-3 text-[13px]"><summary className="cursor-pointer font-semibold">Le scénario</summary>
            <div className="mt-2 space-y-1"><p><b>{script.accroche}</b></p>{script.probleme && <p className="text-ink-soft">{script.probleme}</p>}<p className="text-ink-soft">{script.presentation}</p>
              <p className="text-ink-faint">{(script.ecrans ?? []).map((e) => e.titre).join(" · ")}</p><p className="text-ink-faint">{(script.benefices ?? []).join(" · ")}</p><p className="font-semibold text-[#1765E8]">{script.appel}</p></div></details>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} className="border-t border-line p-3">
          {modele && !sel && <div className="mb-1.5 flex items-center gap-2 rounded-xl bg-[#EEF4FF] px-3 py-2 text-[13px]"><span className="min-w-0 flex-1">Tu pars du modèle <b>{modele.nom}</b>. Écris ci-dessous le nom de ton entreprise et ce qu'elle fait : Bingoo! refait cette vidéo avec tes infos.</span><button type="button" onClick={() => { setModele(null); setStyleVideo(""); }} aria-label="Retirer le modèle" className="text-ink-soft hover:text-ink">×</button></div>}
          {sel && !busy && !saisie && <div className="mb-1.5 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">{IDEES.map((x) => <button key={x} type="button" onClick={() => setSaisie(x)} className="shrink-0 rounded-full border border-line bg-white px-3 py-1 text-[12px] font-medium text-ink-soft hover:text-ink">{x}</button>)}</div>}
          {monApp && !sel && <label className="mb-1.5 flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-[#FCFBF9] px-3 py-2 text-[13px]">
            <input type="checkbox" checked={avecProduit ?? parleDe(saisie, monApp)} onChange={(e) => setAvecProduit(e.target.checked)} className="h-4 w-4 accent-[#1765E8]" />
            <span>Mettre les écrans de mon projet <b>{monApp.spec?.nom ?? "mon SaaS"}</b> dans la vidéo</span>
          </label>}
          <div className="rounded-2xl border border-line bg-[#FCFBF9] p-2 focus-within:border-ink/30">
            {medias.length > 0 && <div className="mb-1.5 flex flex-wrap gap-1.5 px-1">
              {medias.map((m, i) => <span key={m.url} className="flex items-center gap-1 rounded-full bg-[#F1EFEA] py-0.5 pl-2.5 pr-1 text-[12px] font-semibold text-ink">{m.type === "video" ? "Vidéo" : "Photo"} · <span className="max-w-[110px] truncate font-normal">{m.nom}</span><button type="button" aria-label="Retirer" onClick={() => setMedias((l) => l.filter((_, k) => k !== i))} className="grid h-5 w-5 place-items-center rounded-full hover:bg-black/10">×</button></span>)}
              <span className="self-center text-[11.5px] text-ink-faint">{sel ? "Pour ta prochaine vidéo : clique « Nouvelle vidéo »" : "Elles passeront en plein écran dans ta vidéo"}</span>
            </div>}
            <textarea value={saisie} onChange={(e) => setSaisie(e.target.value)} rows={4} disabled={busy} maxLength={800}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); envoyer(); } }}
              ref={saisieRef} placeholder={sel ? "Demande un changement (ex. : fond blanc, plus court, change l'accroche)…" : modele ? `Ex. : Kiosque, l'appli de réservation de mon food truck à Lille` : "Ex. : une vidéo pour présenter mon salon de barbier"} className="block min-h-[96px] w-full resize-y bg-transparent px-1.5 py-1 text-[15px] leading-relaxed outline-none placeholder:text-ink-faint" />
            {/* 3 déc. 2026 (test de Jean : « trop petit, pas compréhensible ») : boutons sur une ligne qui passe à la ligne, style en dessous */}
            <div className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-2">
              <input ref={fichier} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { choisirLogo(e.target.files?.[0]); e.target.value = ""; }} />
              <button type="button" onClick={() => fichier.current?.click()} disabled={busy || envoiLogo} className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-ink-soft hover:border-ink/30 hover:text-ink disabled:opacity-40">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.5l-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.4-8.4" /></svg>{envoiLogo ? "Envoi du logo…" : script?.logo ? "Changer mon logo" : "+ Mon logo"}</button>
              <input ref={fichiersMedia} type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="hidden" onChange={(e) => { ajouterMedias(e.target.files); e.target.value = ""; }} />
              <button type="button" onClick={() => fichiersMedia.current?.click()} disabled={busy || envoiMedia || medias.length >= 3} className="mr-auto flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-ink-soft hover:border-ink/30 hover:text-ink disabled:opacity-40">{envoiMedia ? "Envoi…" : medias.length ? `+ Photos et vidéos (${medias.length}/3)` : "+ Photos et vidéos"}</button>
              {!sel && <select value={styleVideo} onChange={(e) => setStyleVideo(e.target.value)} disabled={busy} aria-label="Style de la vidéo" className="order-last w-full rounded-xl border border-line bg-white px-3 py-2 text-[13px] font-semibold text-ink-soft">
                <option value="">Style de la vidéo : au choix de Bingoo!</option><option value="nuit">Nuit</option><option value="pop">Deux tons</option><option value="editorial">Éditorial</option><option value="minimal">Minimal</option><option value="clair">Clair</option><option value="aura">Aura (dégradé)</option><option value="film">Film (avec bruitages)</option><option value="verre">Interface (verre)</option><option value="lueur">Lueur (IA, violet)</option><option value="prisme">Prisme (doux, irisé)</option><option value="declic">Déclic (outil, net)</option><option value="relief">Relief (3D, blocs)</option><optgroup label="Nouveaux styles"><option value="menthe">Menthe</option><option value="affiche">Affiche</option><option value="horizon">Horizon</option><option value="ile">Île</option><option value="reflet">Reflet</option><option value="manchette">Manchette</option><option value="orbite">Orbite</option><option value="corail">Corail</option><option value="onde">Onde</option><option value="braise">Braise</option><option value="emeraude">Émeraude</option><option value="chapitres">Chapitres</option><option value="bandes">Bandes</option><option value="fenetres">Fenêtres</option><option value="bonbon">Bonbon</option><option value="rebus">Rébus</option></optgroup>
              </select>}
              <button type="submit" disabled={busy || saisie.trim().length < 3} aria-label="Créer la vidéo" className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-4 text-[13.5px] font-bold text-white disabled:opacity-30">{sel ? "Envoyer" : "Créer"}
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></button>
            </div>
          </div>
        </form>
      </section>

      {/* La vidéo */}
      <section className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-auto bg-[#111114] p-4 text-white">
        {!sel && !fil.length && !busy && <div className="absolute inset-0 z-10 overflow-y-auto bg-[#111114] p-5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-white/50">Les modèles</p>
          <p className="mt-1 text-[18px] font-bold">Choisis une vidéo, Bingoo! la refait à ton nom</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{MODELES_MOTION.map((m) => <TuileModele key={m.f} m={m} choisir={reproduire} actif={modele?.f === m.f} />)}</div>
        </div>}
        <div className={cx("relative overflow-hidden rounded-2xl bg-black shadow-[0_40px_120px_-40px_rgba(0,0,0,.8)] ring-1 ring-white/10", format === "vertical" ? "h-[min(68vh,640px)] aspect-[9/16]" : format === "carre" ? "h-[min(60vh,560px)] aspect-square" : "w-[min(100%,900px)] aspect-video")}>
          {produit && aCapturer.length > 0 && <AppCadre slug={produit.slug} spec={produit.spec} version={produit.version ?? 1} capture={aCapturer} className="fixed -left-[9999px] top-0 w-[1280px] h-[800px] pointer-events-none" />}
          {script ? <canvas ref={canvas} width={W} height={H} className="h-full w-full" /> : <div className="grid h-full w-full place-items-center p-6 text-center text-[13.5px] text-white/45">{busy ? "Bingoo! écrit ta vidéo…" : videos == null ? "Chargement…" : "Ta vidéo apparaîtra ici."}</div>}
          {busy && <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-white/10"><div className="h-full w-1/3 animate-[barre_1.2s_ease-in-out_infinite] bg-[#1765E8]" /></div>}
          {attenteClips && export_ == null && <div className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1.5 text-[12px] font-semibold text-white">Les images s'animent… une à deux minutes</div>}
          {export_ != null && <div className="absolute inset-x-0 bottom-0 bg-black/75 px-4 py-3 text-[12.5px]"><p className="font-semibold">Enregistrement… {Math.round(export_ * 100)} %</p><p className="text-white/55">Garde cet onglet ouvert ({Math.round(duree)} secondes).</p></div>}
        </div>
        {script && <div className="flex flex-wrap items-center justify-center gap-2 text-[13px] font-semibold">
          <div className="flex gap-1 rounded-xl bg-white/10 p-1">{[["vertical", "9:16"], ["carre", "1:1"], ["paysage", "16:9"]].map(([k, l]) => <button key={k} disabled={export_ != null} onClick={() => setFormat(k)} className={cx("rounded-lg px-3 py-1.5", format === k ? "bg-white text-ink" : "text-white/70 hover:text-white")}>{l}</button>)}</div>
          <button onClick={() => setLecture(!lecture)} disabled={export_ != null} className="rounded-xl bg-white/10 px-3.5 py-2 hover:bg-white/20">{lecture ? "Pause" : "Lecture"}</button>
          <select value={musique} onChange={(e) => { ecoute?.(); setEcoute(null); setMusique(e.target.value); }} disabled={export_ != null} className="rounded-xl bg-white/10 px-3 py-2 text-white outline-none">
            {[...Object.entries(AMBIANCES), ["aucune", "Sans musique"]].map(([k, l]) => <option key={k} value={k} className="text-ink">{k === "aucune" ? l : `Musique : ${l}`}</option>)}
          </select>
          {musique !== "aucune" && <button onClick={ecouter} disabled={export_ != null} className="rounded-xl px-2 py-2 text-[#D9F96B] hover:underline">{ecoute ? "■ Arrêter" : "▶ Écouter"}</button>}
          <button onClick={() => { setVoixOuverte(!voixOuverte); if (!voixTexte && script?.nom) setVoixTexte(`${script.nom}. `); }} disabled={export_ != null} className={cx("rounded-xl px-3 py-2 hover:bg-white/20", voixSon ? "bg-[#D9F96B] text-[#0B1B33]" : "bg-white/10")}>{voixSon ? "✓ Voix off" : "+ Voix off"}</button>
          <button onClick={telecharger} disabled={export_ != null} className="rounded-xl bg-[#1765E8] px-5 py-2 font-bold hover:brightness-110 disabled:opacity-60">{export_ != null ? "Enregistrement…" : "Télécharger"}</button>
        </div>}
        {script && voixOuverte && <div className="w-full max-w-[560px] rounded-2xl bg-white/10 p-3 text-[13px]">
          <p className="font-semibold">Voix off <span className="font-normal text-white/50">· la voix lit ton texte par-dessus la musique</span></p>
          <textarea value={voixTexte} onChange={(e) => setVoixTexte(e.target.value)} maxLength={600} rows={3} placeholder="Ce que la voix dit, en une ou deux phrases" className="mt-2 w-full resize-none rounded-xl bg-white/10 px-3 py-2 text-white outline-none placeholder:text-white/40" />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select value={voixNom} onChange={(e) => setVoixNom(e.target.value)} className="rounded-xl bg-white/10 px-3 py-2 text-white outline-none">{[["femme", "Voix de femme"], ["homme", "Voix d'homme"], ["jeune", "Voix jeune"], ["grave", "Voix grave"]].map(([k, l]) => <option key={k} value={k} className="text-ink">{l}</option>)}</select>
            <button onClick={creerVoix} disabled={voixTexte.trim().length < 3 || voixEtat === "…"} className="rounded-xl bg-[#D9F96B] px-4 py-2 font-semibold text-[#0B1B33] disabled:opacity-50">{voixEtat === "…" ? "Création…" : voixSon ? "Refaire la voix" : "Créer la voix"}</button>
            {voixSon && <button onClick={() => setVoixSon(null)} className="px-2 py-2 text-white/60 hover:text-white">Retirer</button>}
          </div>
          {voixEtat && voixEtat !== "…" && <p className="mt-2 text-white/70">{voixEtat}</p>}
        </div>}
        {videos?.length > 1 && <div className="flex max-w-full flex-wrap justify-center gap-1.5">{videos.slice(0, 8).map((v, i) => <button key={v.id} onClick={() => setSel(v)} className={cx("rounded-lg px-2.5 py-1 text-[12px] font-semibold", sel?.id === v.id ? "bg-white text-ink" : "bg-white/10 text-white/70 hover:bg-white/20")}>{v.script?.nom ?? "Vidéo"} · v{videos.length - i}</button>)}</div>}
        <p className="text-[11.5px] text-white/35">Musique composée par Bingoo! : libre de droits, publiable partout.</p>
      </section>
    </div>
  );
}
