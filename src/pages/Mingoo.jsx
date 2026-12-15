import { consommerEntreeV7, VERS_IDEE } from "../lib/entreeV7";
import {consume} from "../lib/transfertV3.js";
import {useLocation} from "react-router-dom";
import {scopeFor} from "../lib/briefExplorer.js";
import ActionsMingoo from "../components/ActionsMingoo";
import { auditKey, storeIdea, resumeJob } from "../lib/repriseStudio";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";
import { ideeAGarder } from "./Landing";
import VoixStudio from "../components/studio/VoixStudio";
import Logo from "../components/Logo";

// Mingoo : la page d'accueil après connexion. Une seule conversation pour tout demander.
// Les conversations sont enregistrées côté serveur (reprise sur un autre appareil) ; la réponse arrive en streaming.
const SUGGESTIONS = [
  ["Lancer mon business", "J'aimerais lancer mon business. "],
  ["Créer un site", "Crée-moi un site pour "],
  ["Créer une application web", "Crée-moi une application web pour "],
  ["Trouver des clients", "Trouve-moi des clients pour "],
  ["Analyser un marché", "Analyse le marché de "],
  ["Créer une publicité", "Crée-moi une publicité pour "],
];
const TYPE = { site: "le site", saas: "le SaaS", outil: "l'app web", blog: "le blog", video: "la vidéo" };
// Pièces jointes : images, PDF, Word, Excel, texte (10 Mo, 4 par message). Envoyées dans un espace privé avant le message.
const PAR_EXTENSION = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", txt: "text/plain", csv: "text/csv", md: "text/markdown", json: "application/json", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
const typeDe = (f) => (Object.values(PAR_EXTENSION).includes(f.type) ? f.type : PAR_EXTENSION[String(f.name).split(".").pop().toLowerCase()] ?? f.type);
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.gif,.webp,.txt,.csv,.md,.json,.docx,.xlsx";
const icone = (t) => (String(t).startsWith("image/") ? "🖼" : t === "application/pdf" ? "PDF" : /word/.test(t) ? "W" : /sheet|csv/.test(t) ? "X" : "TXT");
function Pieces({ liste, retirer }) {
  if (!liste?.length) return null;
  return <div className="flex flex-wrap gap-1.5">{liste.map((p, i) => (
    <span key={p.path ?? p.name + i} className={`inline-flex max-w-[240px] items-center gap-1.5 rounded-lg border px-2 py-1 text-[12.5px] ${p.statut === "erreur" ? "border-[#F3C9C5] bg-[#FDF3F2] text-[#B42318]" : "border-[#E3E3E3] bg-white text-[#303030]"}`} title={p.erreur ?? p.name}>
      <span className="grid h-5 min-w-5 place-items-center rounded bg-[#EEF3FA] px-1 text-[9.5px] font-bold text-[#1765E8]">{icone(p.type)}</span>
      <span className="truncate">{p.name}</span>{p.statut === "envoi" && <span className="text-[#8A8A8A]">…</span>}
      {retirer && <button type="button" onClick={() => retirer(i)} aria-label={`Retirer ${p.name}`} className="ml-0.5 text-[#8A8A8A] hover:text-[#1A1A1A]">×</button>}
    </span>))}</div>;
}
export const majConversations = () => { try { window.dispatchEvent(new Event("bingoo-conversations")); } catch { /* ancien navigateur */ } };

// Mise en forme légère des réponses (gras, titres, listes, liens), sans HTML injecté
function enLigne(t) {
  return String(t).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).map((p, i) => {
    if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i} className="font-semibold text-[#1A1A1A]">{p.slice(2, -2)}</strong>;
    const l = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (l) return <a key={i} href={l[2]} target="_blank" rel="noopener noreferrer" className="font-medium text-[#1765E8] underline underline-offset-2">{l[1]}</a>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}
export function Texte({ texte }) {
  const blocs = []; let liste = null;
  for (const brut of String(texte ?? "").split("\n")) {
    const l = brut.trimEnd();
    const puce = l.match(/^\s*(?:[-•*]|(\d+)[.)])\s+(.*)$/);
    if (puce) { const ordre = !!puce[1]; if (!liste || liste.ordre !== ordre) { liste = { ordre, items: [] }; blocs.push(liste); } liste.items.push(puce[2]); continue; }
    liste = null;
    if (!l.trim()) continue;
    const titre = l.match(/^#{1,4}\s+(.*)$/);
    blocs.push(titre ? { titre: titre[1] } : { p: l });
  }
  return <div className="space-y-2.5 text-[15px] leading-relaxed text-[#303030]">{blocs.map((b, i) => b.items
    ? (b.ordre ? <ol key={i} className="list-decimal space-y-1 pl-5">{b.items.map((x, j) => <li key={j}>{enLigne(x)}</li>)}</ol>
      : <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((x, j) => <li key={j}>{enLigne(x)}</li>)}</ul>)
    : b.titre ? <p key={i} className="pt-1 text-[15.5px] font-bold text-[#1A1A1A]">{enLigne(b.titre)}</p>
      : <p key={i}>{enLigne(b.p)}</p>)}</div>;
}

/** Appelle Mingoo en streaming et transmet chaque événement (start, step, delta, done, error). */
export async function demander(body, onEvent, signal) {
  const { data: { session } } = await supabase.auth.getSession();
  const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/a/stream`, {
    method: "POST", signal,
    headers: { Authorization: `Bearer ${session?.access_token ?? ""}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok || !r.body) {
    const j = await r.json().catch(() => ({}));
    throw new Error(/^Limite du jour/.test(j.error ?? "") ? "Tu as utilisé toutes les conversations prévues par ta formule aujourd'hui. Tu peux continuer demain, ou passer à une formule plus grande dans Abonnement." : j.error || "Mingoo n'a pas pu répondre. Réessaie dans un instant.");
  }
  const lecteur = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let tampon = "";
  for (;;) {
    const { value, done } = await lecteur.read();
    if (done) break;
    tampon += value;
    let i;
    while ((i = tampon.indexOf("\n\n")) >= 0) {
      const brut = tampon.slice(0, i); tampon = tampon.slice(i + 2);
      const ligne = brut.split("\n").find((x) => x.startsWith("data:"));
      if (ligne) { try { onEvent(JSON.parse(ligne.slice(5))); } catch { /* événement illisible */ } }
    }
  }
}

// Conversation vocale : Mingoo écoute, répond à voix haute, puis réécoute, jusqu'à « Terminer ».
// Voix du navigateur (sans clé) ; la transcription peut passer par le service du navigateur, d'où l'accord demandé.
const sansMarkdown = (t) => String(t).replace(/\*\*|#{1,4}\s|\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/^\s*[-•*]\s+/gm, "").replace(/\n{2,}/g, ". ").replace(/\s+/g, " ").trim();
function ConversationVocale({ envoyer, occupe }) {
  const Recognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
  const [mode, setMode] = useState(null); // null | accord | ecoute | reflexion | parle
  const [entendu, setEntendu] = useState(""), [note, setNote] = useState("");
  const actif = useRef(false), micro = useRef(null);
  const arreter = () => { actif.current = false; try { micro.current?.abort(); } catch { /* déjà arrêté */ } synth?.cancel(); setMode(null); setEntendu(""); };
  useEffect(() => () => arreter(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = () => document.hidden && arreter(); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ecouter = () => {
    if (!actif.current) return;
    setMode("ecoute"); setEntendu(""); setNote("");
    let final = "";
    try {
      const m = new Recognition(); micro.current = m;
      m.lang = "fr-FR"; m.continuous = false; m.interimResults = true;
      m.onresult = (e) => { let t = ""; for (const r of e.results) { t += r[0].transcript; if (r.isFinal) final = t; } setEntendu(t); };
      m.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { setNote("Micro refusé : autorise-le dans ton navigateur."); arreter(); } };
      m.onend = async () => {
        if (!actif.current) return;
        const t = final.trim();
        if (!t) { ecouter(); return; }
        setMode("reflexion");
        const reponse = await envoyer(t);
        if (!actif.current) return;
        if (!reponse || !synth) { ecouter(); return; }
        setMode("parle");
        const texte = sansMarkdown(reponse);
        const u = new window.SpeechSynthesisUtterance(texte.length > 1200 ? texte.slice(0, 1200).replace(/[^.!?]*$/, "") + " Le détail est à l'écran." : texte);
        u.lang = "fr-FR"; u.onend = u.onerror = () => { if (actif.current) ecouter(); };
        synth.speak(u);
      };
      m.start();
    } catch { setNote("Micro indisponible sur ce navigateur."); arreter(); }
  };
  const demarrer = () => { let ok = false; try { ok = localStorage.getItem("bingoo-voix-accord") === "1"; } catch { /* rien */ } if (!ok) { setMode("accord"); return; } actif.current = true; ecouter(); };
  if (!Recognition) return null;
  const libelle = { ecoute: "Je t'écoute…", reflexion: "Mingoo réfléchit…", parle: "Mingoo parle…" }[mode];
  return <>
    {!mode && <button type="button" disabled={occupe} onClick={demarrer} title="Parler avec Mingoo : il écoute, répond à voix haute, puis réécoute" className="mb-1 shrink-0 rounded-full border border-[#E0E0E0] px-3 py-1.5 text-[12.5px] font-medium text-[#4A4A4A] hover:bg-[#F3F3F3] disabled:opacity-50">Parler</button>}
    {mode && <div className="fixed inset-x-3 bottom-28 z-40 mx-auto max-w-[620px] rounded-2xl border border-[#D6E4F5] bg-white/95 p-4 shadow-[0_18px_50px_-20px_rgba(0,20,60,.45)] backdrop-blur md:left-[280px]" role="status" aria-live="polite">
      {mode === "accord" ? <>
        <p className="text-[14px] text-[#303030]">En mode conversation, ton navigateur transcrit ta voix (il peut utiliser son propre service). Chaque phrase est envoyée à Mingoo, qui répond à voix haute. Mingoo demande toujours ton accord avant une action importante.</p>
        <div className="mt-3 flex gap-2"><button type="button" onClick={() => { try { localStorage.setItem("bingoo-voix-accord", "1"); } catch { /* rien */ } actif.current = true; ecouter(); }} className="rounded-full bg-[#1765E8] px-4 py-2 text-[13.5px] font-semibold text-white">Commencer à parler</button><button type="button" onClick={arreter} className="rounded-full px-4 py-2 text-[13.5px] font-semibold text-[#4A4A4A] hover:bg-[#F3F3F3]">Annuler</button></div>
      </> : <>
        <div className="flex items-center gap-3"><span className={`h-3 w-3 shrink-0 rounded-full ${mode === "ecoute" ? "animate-pulse bg-[#D92D20]" : mode === "parle" ? "animate-pulse bg-[#1765E8]" : "bg-[#8F8F8F]"}`} /><p className="flex-1 text-[14.5px] font-semibold text-[#0D0D0D]">{libelle}</p>
          {mode === "parle" && <button type="button" onClick={() => { synth?.cancel(); ecouter(); }} className="rounded-full border border-[#E0E0E0] px-3 py-1.5 text-[12.5px] font-semibold hover:bg-[#F3F3F3]">Interrompre</button>}
          <button type="button" onClick={arreter} className="rounded-full bg-[#0B1B33] px-3 py-1.5 text-[12.5px] font-semibold text-white">Terminer</button></div>
        {entendu && <p className="mt-2 text-[14px] italic text-[#5D5D5D]">« {entendu} »</p>}
      </>}
      {note && <p className="mt-2 text-[13px] text-[#B42318]">{note}</p>}
    </div>}
  </>;
}

export default function Mingoo() {
  const { ws, session } = useWs();
  const nav = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const convId = params.get("c");
  const [fil, setFil] = useState([]);
  const [chargement, setChargement] = useState(false);
  const [saisie, setSaisie] = useState("");
  const [repriseV7, setRepriseV7] = useState(false);
  const [busy, setBusy] = useState(false);
  const [edition, setEdition] = useState(null); // { id, texte }
  const [pj, setPj] = useState([]); // pièces jointes en préparation
  const [profonde, setProfonde] = useState(false); // recherche approfondie demandée explicitement
  const fichier = useRef(null);
  const arret = useRef(null), bas = useRef(null), zone = useRef(null), dejaCharge = useRef(null);

  // Charger une conversation (sauf celle qu'on vient de créer en direct)
  useEffect(() => {
    if (!convId) { setFil([]); dejaCharge.current = null; return; }
    if (dejaCharge.current === convId) return;
    let vivant = true; setChargement(true);
    supabase.from("mingoo_messages_v1").select("id, role, content, status, meta, created_at").eq("conversation_id", convId).order("created_at").limit(400)
      .then(({ data, error }) => {
        if (!vivant) return;
        setChargement(false);
        if (error) { toast("Conversation indisponible, réessaie dans un instant", "bad"); return; }
        dejaCharge.current = convId;
        setFil((data ?? []).map((m) => ({ id: m.id, role: m.role, text: m.content, statut: m.status, ...(m.meta ?? {}) })));
      });
    return () => { vivant = false; };
  }, [convId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { bas.current?.scrollIntoView({ block: "end" }); }, [fil.length, busy]);
  // Taille de la zone de saisie qui suit le texte
  useEffect(() => { const z = zone.current; if (z) { z.style.height = "auto"; z.style.height = Math.min(z.scrollHeight, 200) + "px"; } }, [saisie]);

  const lancerTour = useCallback(async (body, filAvant) => {
    const ctrl = new AbortController(); arret.current = ctrl;
    setBusy(true);
    const tmp = { id: "encours", role: "assistant", text: "", steps: [], encours: true };
    setFil([...filAvant, tmp]);
    const maj = (f) => setFil((x) => x.map((m) => (m.id === "encours" ? { ...m, ...f(m) } : m)));
    let nouvelle = null, reponse = "", ok = false;
    try {
      await demander({ workspace_id: ws.id, ...body }, (e) => {
        if (e.type === "start") {
          if (!body.conversation_id) { nouvelle = e.conversation_id; dejaCharge.current = e.conversation_id; setParams({ c: e.conversation_id }, { replace: true }); majConversations(); }
          if (e.user_message_id) setFil((x) => x.map((m) => (m.id === "moi-encours" ? { ...m, id: e.user_message_id } : m)));
        } else if (e.type === "step") maj((m) => ({ steps: [...(m.steps ?? []), { tool: e.tool, label: e.label }] }));
        else if (e.type === "delta") { reponse += e.text; maj((m) => ({ text: m.text + e.text })); }
        else if (e.type === "done") { ok = true; reponse = reponse || ""; } if (e.type === "done") maj(() => ({ id: e.message_id, encours: false, statut: e.status ?? "done", ...(e.meta ?? {}) }));
        else if (e.type === "error") maj((m) => ({ id: e.message_id ?? "erreur-" + Date.now(), encours: false, statut: "error", text: (m.text ? m.text + "\n\n" : "") + e.message }));
      }, ctrl.signal);
    } catch (e) {
      if (ctrl.signal.aborted) maj(() => ({ id: "arrete-" + Date.now(), encours: false, statut: "stopped" }));
      else maj((m) => ({ id: "erreur-" + Date.now(), encours: false, statut: "error", text: (m.text ? m.text + "\n\n" : "") + e.message }));
    } finally {
      setBusy(false); arret.current = null;
      if (!nouvelle) majConversations();
      setTimeout(() => zone.current?.focus(), 0);
    }
    return ok ? reponse : null;
  }, [ws.id, setParams]);

  const ajouterFichiers = async (files) => {
    const liste = [...files].slice(0, Math.max(0, 4 - pj.length));
    if (files.length > liste.length) toast("4 fichiers au maximum par message", "bad");
    for (const f of liste) {
      const type = typeDe(f), cle = Math.random().toString(36).slice(2);
      setPj((x) => [...x, { cle, name: f.name, type, size: f.size, statut: "envoi" }]);
      const maj = (o) => setPj((x) => x.map((p) => (p.cle === cle ? { ...p, ...o } : p)));
      try {
        if (f.size > 10 * 1024 * 1024) throw new Error("Fichier trop lourd : 10 Mo au maximum.");
        const a = await fn("a/pj", { workspace_id: ws.id, name: f.name, type, size: f.size });
        const { error } = await supabase.storage.from("mingoo-pj").uploadToSignedUrl(a.path, a.token, f, { contentType: type });
        if (error) throw new Error("Envoi du fichier impossible, réessaie.");
        maj({ statut: "ok", path: a.path });
      } catch (e) { maj({ statut: "erreur", erreur: e.message }); toast(`${f.name} : ${e.message}`, "bad"); }
    }
  };
  const envoyer = (texte = saisie) => {
    const t = String(texte).trim();
    const prets = pj.filter((p) => p.statut === "ok");
    if ((!t && !prets.length) || busy || pj.some((p) => p.statut === "envoi")) return Promise.resolve(null);
    setSaisie(""); setPj([]);
    const attachments = prets.map(({ path, name, type, size }) => ({ path, name, type, size }));
    const avant = [...fil.filter((m) => !String(m.id).startsWith("erreur-")), { id: "moi-encours", role: "user", text: t, attachments }];
    setProfonde(false);
    return lancerTour({ conversation_id: convId ?? undefined, text: t, attachments, profonde }, avant);
  };
  const modifier = (m) => {
    const t = edition?.texte?.trim();
    if (!t || busy || !convId) return;
    const i = fil.findIndex((x) => x.id === m.id);
    setEdition(null);
    lancerTour({ conversation_id: convId, text: t, edit_from: m.id }, [...fil.slice(0, i), { id: "moi-encours", role: "user", text: t }]);
  };
  const regenerer = () => {
    if (busy || !convId) return;
    const i = fil.map((m) => m.role).lastIndexOf("assistant");
    lancerTour({ conversation_id: convId, regenerate: true }, i >= 0 ? fil.slice(0, i) : fil);
  };
  const construire = (c) => {
    try {
      if (c.type === "video") { localStorage.setItem("bingoo-video-idee", c.idee); nav("/explorer/motion"); return; }
      const key = auditKey(c.auditId, ws?.id, session?.user?.id);
      if(resumeJob(localStorage,key,ws.id,c.idee)){nav("/explorer/revelation",{state:{auditKey:key}});return;}
      storeIdea(localStorage, ideeAGarder(c.idee, c.type, c.nom ? { nom: c.nom } : {}), key);
      nav("/explorer/idee", { state: { auditKey: key } });
    } catch { toast("Impossible de préparer le Studio. Vérifie ton espace et le stockage du navigateur.", "bad"); }
  };
  const copier = (t) => navigator.clipboard?.writeText(t).then(() => toast("Réponse copiée", "good"), () => toast("Copie impossible", "bad"));
  const dernierAssistant = [...fil].reverse().find((m) => m.role === "assistant" && !m.encours);
  const aLire = dernierAssistant && dernierAssistant.statut !== "error" ? dernierAssistant : null;
  const vide = !convId && !fil.length;
  // Entrée V7 : brouillon modifiable après inscription. Les anciens transferts explicites restent inchangés.
  const route=useLocation().state;
  const explorer=route?.explorer===true;
  const envoyerRef = useRef(envoyer); envoyerRef.current = envoyer;
  useEffect(() => {
    if (convId) return;
    try {
      const scope=scopeFor(ws?.id,session?.user?.id);
      if (!scope) return;
      if (!explorer && !route?.transferId) {
        const entree = consommerEntreeV7(localStorage, VERS_IDEE);
        if (entree) { setSaisie(entree.texte); setRepriseV7(true); return; }
      }
      const storage=explorer?sessionStorage:localStorage;
      const key=explorer?scope+"chat":"bingoo-mingoo-attente";
      const x=route?.transferId?consume(sessionStorage,scope,"chat",route.transferId):JSON.parse(storage.getItem(key)??"null");
      if(!route?.transferId)storage.removeItem(key);
      const pieces = Array.isArray(x?.pieces) ? x.pieces.filter((p) => p?.path).slice(0, 4) : [];
      if ((x?.texte || pieces.length) && Date.now() - Number(x.at ?? 0) < 2 * 864e5) {
        // Bureau (13 déc. 2026) : fichiers et images de référence déjà envoyés, joints au premier message
        if (x.brouillon === true && !pieces.length) { setSaisie(x.texte); setRepriseV7(true); }
        else if (pieces.length) { setPj(pieces.map((p) => ({ ...p, cle: p.path, statut: "ok" }))); setTimeout(() => envoyerRef.current(x.texte ?? ""), 60); }
        else envoyerRef.current(x.texte);
      }
    } catch { /* stockage indisponible */ }
  }, [route?.transferId, ws?.id, session?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const actionLock=useRef(false);
  async function runAction(text) {
    if (busy || actionLock.current || edition) return;
    actionLock.current=true;
    try {
      const previous=fil.filter(m=>!String(m.id).startsWith("erreur-"));
      await lancerTour({conversation_id:convId??undefined,text,attachments:[],profonde:false},
        [...previous,{id:"moi-encours",role:"user",text,attachments:[]}]);
    } finally { actionLock.current=false; }
  }
  const barre = (
    <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files?.length) ajouterFichiers(e.dataTransfer.files); }} onPaste={(e) => { const f = [...(e.clipboardData?.files ?? [])]; if (f.length) { e.preventDefault(); ajouterFichiers(f); } }} className="rounded-[22px] border border-[#D9D9D9] bg-white p-2 shadow-[0_2px_14px_rgba(15,23,42,.06)] focus-within:border-[#1765E8] focus-within:shadow-[0_0_0_3px_rgba(23,101,232,.12)]">
      {pj.length > 0 && <div className="px-2 pt-1"><Pieces liste={pj} retirer={(i) => setPj((x) => x.filter((_, j) => j !== i))} /></div>}
      <ActionsMingoo openStudio={construire} key={ws.id} workspace={ws.id} catalog={ws.catalog} busy={busy||!!edition} run={runAction}/>
      <textarea ref={zone} value={saisie} onChange={(e) => setSaisie(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); envoyer(); } }}
        rows={1} maxLength={8000} placeholder="Demandez n'importe quoi à Mingoo..." aria-label="Message à Mingoo" autoFocus
        className="block max-h-[200px] min-h-[48px] w-full resize-none border-0 bg-transparent px-3 py-3 text-[16px] leading-snug shadow-none outline-none ring-0 placeholder:text-[#9A9A9A] focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none" />
      <div className="flex flex-wrap items-end gap-2 px-1">
        <input ref={fichier} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => { if (e.target.files?.length) ajouterFichiers(e.target.files); e.target.value = ""; }} />
        <button type="button" onClick={() => fichier.current?.click()} aria-label="Joindre des fichiers (images, PDF, Word, Excel, texte)" title="Joindre des fichiers" className="mb-1 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#E0E0E0] text-[20px] leading-none text-[#3D3D3D] hover:bg-[#F3F3F3]">+</button>
        <button type="button" onClick={() => setProfonde(!profonde)} aria-pressed={profonde} aria-label="Recherche approfondie" title="Plusieurs sources croisées, chiffres datés, rapport structuré" className={`mb-1 shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition ${profonde ? "border-[#1765E8] bg-[#EEF4FF] text-[#1765E8]" : "border-[#E0E0E0] text-[#4A4A4A] hover:bg-[#F3F3F3]"}`}><span className="sm:hidden">Approfondir</span><span className="hidden sm:inline">Recherche approfondie</span></button>
        <ConversationVocale envoyer={(t) => envoyerRef.current(t)} occupe={busy} />
        <div className="min-w-[48px] flex-1"><VoixStudio dernier={aLire ? { reponse: aLire.text } : null} ajouter={(t) => setSaisie((s) => (s ? s + " " : "") + t)} /></div>
        {busy
          ? <button type="button" onClick={() => arret.current?.abort()} aria-label="Arrêter la génération" className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1A1A1A] text-white hover:bg-[#333]"><span className="h-3 w-3 rounded-[2px] bg-white" /></button>
          : <button type="submit" disabled={(!saisie.trim() && !pj.some((p) => p.statut === "ok")) || pj.some((p) => p.statut === "envoi")} aria-label="Envoyer" className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1A1A1A] text-white transition disabled:bg-[#D6D6D6]"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5 12l7-7 7 7" /></svg></button>}
      </div>
    </form>
  );

  // L'accueil dans le ciel de Bingoo! (mêmes nuages que la page d'accueil publique)
  if (vide) return (
    <div className="flex flex-1 flex-col py-3">
      <div className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-[22px] px-4 py-14 text-white sm:px-8" style={{ background: "linear-gradient(rgba(11,27,51,.34), rgba(11,27,51,.38)), url(/accueil/ciel-v7.webp) center 40% / cover, #1765A9" }}>
        <div className="mx-auto w-full max-w-[760px]">
          <h1 className="hero-in text-center text-[38px] font-medium leading-[1.04] tracking-[-.045em] sm:text-[60px]" style={{ fontFamily: "\"Plus Jakarta Sans\", Geist, system-ui, sans-serif" }}>
            <span className="block text-white">{repriseV7 ? "Reprenons" : "Donnez vie"}</span><span className="block text-[#D6ECFF]">{repriseV7 ? "ton projet." : "à vos ambitions."}</span>
          </h1>
          <p className="hero-in mx-auto mt-5 max-w-[560px] text-center text-[16px] leading-[1.5] text-white/90 sm:text-[18px]" style={{ animationDelay: ".1s" }}>{repriseV7 ? "Relis ou complète ton idée, puis envoie-la à Mingoo quand tu es prêt." : "Mingoo, votre partenaire IA pour créer, lancer et développer votre business."}</p>
          <div className="mt-8 text-left text-[#1A1A1A]">{barre}</div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map(([label, debut]) => (
              <button key={label} onClick={() => { setSaisie(debut); setTimeout(() => { const z = zone.current; if (z) { z.focus(); z.setSelectionRange(debut.length, debut.length); } }, 0); }}
                className="rounded-full bg-[#0B3F8F]/45 px-3.5 py-1.5 text-[13.5px] font-medium text-white shadow-[0_6px_18px_-10px_rgba(0,20,60,.6)] backdrop-blur-md transition hover:bg-[#0B3F8F]/65">{label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col">
      <div className="flex-1 space-y-6 pb-6 pt-6" aria-live="polite" aria-busy={busy}>
        {chargement && <p className="py-10 text-center text-[14px] text-[#8A8A8A]">Chargement de la conversation…</p>}
        {fil.map((m) => m.role === "user" ? (
          <div key={m.id} className="group flex flex-col items-end">
            {edition?.id === m.id ? (
              <div className="w-full max-w-[85%] rounded-2xl border border-[#D6D6D6] bg-white p-2">
                <textarea value={edition.texte} onChange={(e) => setEdition({ ...edition, texte: e.target.value })} rows={3} aria-label="Modifier le message" className="w-full resize-y bg-transparent px-2 py-1.5 text-[15px] outline-none" autoFocus />
                <div className="flex justify-end gap-2"><button onClick={() => setEdition(null)} className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-[#616161] hover:bg-[#F2F2F2]">Annuler</button><button onClick={() => modifier(m)} className="rounded-lg bg-[#1A1A1A] px-3 py-1.5 text-[13px] font-semibold text-white">Envoyer</button></div>
              </div>
            ) : <>{!!m.attachments?.length && <div className="mb-1.5 flex max-w-[85%] justify-end"><Pieces liste={m.attachments} /></div>}{m.text && <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#F3F3F3] px-4 py-2.5 text-[15px] leading-relaxed text-[#1A1A1A]">{m.text.includes("\nConsulte d\'abord cette URL publique avec lire_lien") ? m.text.split("\n")[0] : m.text}</p>}</>}
            {!busy && !m.text?.includes("\nConsulte d\'abord cette URL publique avec lire_lien") && edition?.id !== m.id && /^[0-9a-f-]{36}$/.test(m.id) && <button onClick={() => setEdition({ id: m.id, texte: m.text })} className="mt-1 text-[12px] text-[#8A8A8A] opacity-0 transition hover:text-[#1A1A1A] focus:opacity-100 group-hover:opacity-100">Modifier</button>}
          </div>
        ) : (
          <div key={m.id} className="flex gap-3">
            <Logo height={32} className="mt-0.5" />
            <div className="min-w-0 flex-1">
              {!!m.steps?.length && <p className="mb-1.5 text-[12.5px] text-[#8A8A8A]">{[...new Set(m.steps.map((s) => s.label))].join(" · ")}{m.encours ? "…" : ""}</p>}
              {m.encours && !m.text ? <p className="flex items-center gap-1.5 py-1 text-[14px] text-[#6B6B6B]" role="status"><span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#1A1A1A]" />Mingoo réfléchit</p>
                : m.statut === "error" ? <div className="rounded-xl border border-[#F3C9C5] bg-[#FDF3F2] px-3.5 py-2.5 text-[14.5px] text-[#B42318]"><Texte texte={m.text} /></div>
                  : <Texte texte={m.text} />}
              {m.statut === "stopped" && <p className="mt-1.5 text-[12.5px] italic text-[#8A8A8A]">Génération arrêtée.</p>}
              {!m.encours && m.statut === "done" && m.usage && <p className="mt-2 text-[12px] text-[#8A8A8A]">Usage IA · {new Intl.NumberFormat("fr-FR").format(Number(m.usage.input_tokens ?? 0))} jetons d’entrée · {new Intl.NumberFormat("fr-FR").format(Number(m.usage.output_tokens ?? 0))} jetons de sortie{Number(m.usage.web_search_requests ?? 0) > 0 ? ` · ${new Intl.NumberFormat("fr-FR").format(Number(m.usage.web_search_requests))} recherche${Number(m.usage.web_search_requests) > 1 ? "s" : ""} web` : ""}</p>}
              {!!m.sources?.length && <div className="mt-3"><p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Sources</p><div className="flex flex-wrap gap-1.5">{m.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" title={s.url} className="max-w-[260px] truncate rounded-md border border-[#E3E3E3] bg-white px-2 py-1 text-[12.5px] text-[#303030] hover:border-[#1A1A1A]/30">{s.title || new URL(s.url).hostname}</a>)}</div></div>}
              {m.missions && !m.encours && Array.isArray(m.missionActions) && m.missionActions.map((a,i)=>{
                const confirm=a.kind==="confirm" && /^[a-f0-9]{8}$/i.test(a.id);
                const demo=a.kind==="demos" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(a.id);
                if(!demo && !(confirm && dernierAssistant?.id===m.id))return null;
                return <button key={i} type="button" disabled={busy||!!edition} onClick={()=>runAction((confirm?"Confirmer mission ":"Démos mission ")+a.id)}
                  className="mt-3 mr-2 min-h-11 max-w-full break-words rounded-xl bg-[#1765E8] px-4 py-2 text-left text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{a.label}</button>;
              })}
              {!!m.creations?.length && m.creations.map((c, j) => (
                <div key={j} className="mt-3 rounded-xl border border-[#E3E3E3] bg-white p-3.5">
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Prêt à construire {TYPE[c.type]}</p>
                  <p className="mt-1 text-[14.5px] text-[#303030]">{c.nom ? <strong>{c.nom} — </strong> : null}{c.idee}</p>
                  <button onClick={() => construire(c)} className="mt-3 rounded-lg bg-[#1765E8] px-3.5 py-2 text-[14px] font-semibold text-white hover:brightness-110">Lancer la construction</button>
                </div>
              ))}
              {!!m.links?.length && <div className="mt-2.5 flex flex-wrap gap-2">{m.links.map((l) => <NavLink key={l.to} to={l.to} className="rounded-lg border border-[#E3E3E3] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1A1A1A] hover:border-[#1A1A1A]/40">{l.label} →</NavLink>)}</div>}
              {!m.encours && m.text && <div className="mt-2 flex gap-3 text-[12.5px] text-[#8A8A8A]">
                <button onClick={() => copier(m.text)} className="hover:text-[#1A1A1A]">Copier</button>
                {m === dernierAssistant && !busy && convId && <button onClick={regenerer} className="hover:text-[#1A1A1A]">Régénérer</button>}
              </div>}
            </div>
          </div>
        ))}
        <div ref={bas} />
      </div>
      <div className="sticky bottom-[var(--bas-mobile,0px)] -mx-1 px-1 pb-3 pt-4">
        {barre}
        <p className="mt-1.5 text-center text-[11.5px] text-[#5B6B80]">Mingoo peut se tromper : vérifie les informations importantes. Pour qu'il retienne une décision : « Je confirme le budget : 500 € ».</p>
      </div>
    </div>
  );
}
