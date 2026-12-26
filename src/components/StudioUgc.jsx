import { visage } from "./ChoixPresentateur";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Clapperboard, Copy, Download, Loader2, Play, UserRound, X } from "lucide-react";
import { fn } from "../lib/supabase";

const copier = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };

const RETENUE = (v) => !v.montage_erreur ? "Montage avec ton vrai logiciel, puis contrôle. Quelques minutes." : /^À refaire/.test(v.montage_erreur) && !v.reprises ? "Le contrôle a retenu cette vidéo : Bingoo la refait." : "Cette vidéo n'a pas passé le contrôle : Bingoo ne te la livre pas. L'équipe est prévenue.";
/** Une vidéo dans la galerie : sa vraie image, lue sur place. Seule la première image est chargée tant qu'on ne lance pas la lecture. */
function CarteVideo({ v, ouverte, onOuvrir }) {
  const s = v.script ?? {}, [lecture, setLecture] = useState(false), [copie, setCopie] = useState(null);
  const livree = v.statut === "pret" && v.montage_url, enCours = v.statut === "rendu_en_cours" || (v.statut === "pret" && !v.montage_url && !(v.montage_erreur && v.reprises));
  const etat = livree ? "Prête à publier" : v.statut === "rendu_en_cours" ? "Tournage en cours" : v.statut === "pret" ? (enCours ? "Montage et contrôle" : "Retenue au contrôle") : v.statut === "erreur" ? "Tournage échoué" : "Script prêt";
  return <article className="e-video">
    <div className="e-video-cadre">{livree ? lecture ? <video src={v.montage_url} controls autoPlay playsInline/> : <><video src={v.montage_url + "#t=0.6"} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true"/><button type="button" className="e-lire" onClick={() => setLecture(true)} aria-label={`Lire « ${s.titre ?? "Vidéo UGC"} »`}><i><Play size={27} fill="currentColor"/></i></button></>
      : <div className="e-attente" role="status">{enCours ? <Loader2 size={26} className="animate-spin"/> : <Clapperboard size={26}/>}<span>{v.statut === "pret" ? RETENUE(v) : v.statut === "rendu_en_cours" ? "Ton présentateur tourne la vidéo." : v.statut === "erreur" ? "Le tournage n'a pas abouti." : "Le texte est écrit, la vidéo n'est pas tournée."}</span></div>}</div>
    <h3>{s.titre ?? "Vidéo UGC"}</h3>
    <p className="e-video-etat">{etat}{s.presentateur?.nom ? `, avec ${s.presentateur.nom}` : ""}</p>
    <div className="e-actions">
      {livree && <a href={v.montage_url} download className="e-btn e-btn-large"><Download size={16}/> Télécharger</a>}
      {s.legende && <button className="e-btn e-btn-2" onClick={async () => { setCopie(await copier(`${s.legende} ${(s.hashtags ?? []).join(" ")}`)); setTimeout(() => setCopie(null), 2500); }}>{copie ? <Check size={16}/> : <Copy size={16}/>} {copie === null ? "Légende" : copie ? "Copiée" : "Copie bloquée"}</button>}
      <button className="e-btn e-btn-2" aria-expanded={ouverte} onClick={onOuvrir}>Script</button>
    </div>
  </article>;
}
/** Le script d'une vidéo, sous la galerie, et le tournage par un présentateur quand elle n'est pas encore tournée. */
function Script({ v, avatarDispo, avatars, onAvatar, onFermer }) {
  const s = v.script ?? {}, titre = useRef(null);
  const [copie, setCopie] = useState(null), [busy, setBusy] = useState(false), [erreur, setErreur] = useState("");
  const [choisir, setChoisir] = useState(false), [choix, setChoix] = useState(null);
  const avatar = async () => { setBusy(true); setErreur(""); try { await onAvatar(v.id, choix); setChoisir(false); } catch (e) { setErreur(e?.message || "Réessaie dans un instant."); } finally { setBusy(false); } };
  useEffect(() => { titre.current?.focus(); titre.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, []);
  return <section className="e-bloc text-[15px] text-[#10243E]" aria-label={`Script de « ${s.titre} »`}>
      <div className="mb-4 flex items-start justify-between gap-3"><h2 ref={titre} tabIndex={-1} className="outline-none">{s.titre ?? "Vidéo UGC"}</h2><button className="e-btn e-btn-2" onClick={onFermer} aria-label="Fermer le script"><X size={17}/></button></div>
      {v.montage_url && <p className="mb-4 !text-[14px]">Avec ton vrai logiciel{v.controle?.ok ? `, contrôlée sur ${v.controle.controles.length} points` : ""}. <a href={v.video_url} download className="underline">Télécharger la version sans montage</a></p>}
      <p className="text-[14px] font-semibold text-[#7A8AA0]">Angle</p>
      <p className="mt-1">{s.angle}</p>
      <p className="mt-4 text-[14px] font-semibold text-[#7A8AA0]">Plan par plan</p>
      <ol className="mt-2 space-y-2">{(s.plans ?? []).map((p, i) => <li key={i} className="grid gap-1 rounded-xl bg-[#F8FAFD] p-3 sm:grid-cols-[70px_1fr]">
        <span className="text-[13px] font-bold text-[#1765E8]">{p.temps}</span>
        <span><span className="block">« {p.a_dire} »</span><span className="mt-0.5 block text-[13px] text-[#52647B]">À l'image : {p.a_montrer}</span></span>
      </li>)}</ol>
      {s.tournage && <><p className="mt-4 text-[14px] font-semibold text-[#7A8AA0]">Tournage</p>
        <ul className="mt-1 space-y-0.5 text-[13px] text-[#26476F]">{["lieu", "cadrage", "lumiere", "materiel"].filter((k) => s.tournage[k]).map((k) => <li key={k}><strong>{({ lieu: "Lieu", cadrage: "Cadrage", lumiere: "Lumière", materiel: "Matériel" })[k]} :</strong> {s.tournage[k]}</li>)}</ul></>}
      <p className="mt-4 text-[14px] font-semibold text-[#7A8AA0]">Légende</p>
      <p className="mt-1">{s.legende} <span className="text-[#1765E8]">{(s.hashtags ?? []).join(" ")}</span></p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={async () => { setCopie(await copier(`${s.texte_complet}\n\n${s.legende} ${(s.hashtags ?? []).join(" ")}`)); setTimeout(() => setCopie(null), 2500); }} className="e-btn e-btn-2">{copie ? <Check size={16}/> : <Copy size={16}/>} {copie === null ? "Copier le texte et la légende" : copie ? "Copié" : "Copie bloquée par ton navigateur"}</button>
        {v.statut !== "pret" && v.statut !== "rendu_en_cours" && !choisir && <button onClick={() => avatars?.length ? setChoisir(true) : avatar()} disabled={busy || !avatarDispo} className="e-btn">{busy ? <Loader2 size={16} className="animate-spin"/> : <UserRound size={16}/>} {avatarDispo ? "Faire jouer par un présentateur" : "Présentateur : bientôt"}</button>}
      </div>
      {choisir && <div className="mt-4 rounded-xl border border-[#D5E3F2] bg-[#F8FAFD] p-4">
        <p className="text-[14px] font-semibold">Choisis ton présentateur</p>
        <p className="mt-0.5 text-[13px] text-[#52647B]">Prends quelqu'un qui ressemble à ta clientèle : la voix française suit automatiquement.</p>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">{avatars.map((a) => <button key={a.id} type="button" onClick={() => setChoix(a.id)} aria-pressed={choix === a.id} className={`overflow-hidden rounded-xl border-2 bg-white text-left ${choix === a.id ? "border-[#1765E8]" : "border-transparent"}`}>
          <img src={visage(a)} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover"/>
          <span className="block truncate px-2 py-1 text-[12px] font-semibold">{a.nom}</span>
        </button>)}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={avatar} disabled={busy || !choix} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin"/> : <UserRound size={16}/>} Créer la vidéo</button>
          <button onClick={() => setChoisir(false)} className="rounded-xl px-4 py-2 font-semibold text-[#52647B]">Annuler</button>
        </div>
      </div>}
      {erreur && <p role="alert" className="mt-2 text-[14px] text-[#7A4A00]">{erreur}</p>}
  </section>;
}

// Bingoo Studio · vidéos UGC (Bingoo Premium : 3 par mois)
export default function StudioUgc({ workspaceId, regime, onOffres, onSaas }) {
  const [avatars, setAvatars] = useState([]), [ouvert, setOuvert] = useState(null);
  const [etat, setEtat] = useState(null), [angle, setAngle] = useState(""), [messageId, setMessageId] = useState(null), [busy, setBusy] = useState(false), [erreur, setErreur] = useState("");
  const charger = useCallback(async () => {
    if (regime !== "build") return;
    try { setEtat(await fn("v/studio-ugc", { workspace_id: workspaceId })); } catch (e) { setErreur(e?.message || "Le Studio n'a pas pu s'ouvrir."); }
  }, [workspaceId, regime]);
  useEffect(() => { charger(); }, [charger]);
  useEffect(() => { if (etat?.avatar_dispo && !avatars.length) fn("v/studio-ugc", { workspace_id: workspaceId, action: "avatars" }).then((r) => setAvatars(r?.avatars ?? [])).catch(() => null); }, [etat?.avatar_dispo, avatars.length, workspaceId]);
  useEffect(() => {
    if (!etat?.en_preparation && !etat?.videos?.some((v) => v.statut === "rendu_en_cours" || (v.statut === "pret" && !v.montage_url && !v.reprises))) return;
    const t = setInterval(() => { if (!document.hidden) charger(); }, 15000);
    return () => clearInterval(t);
  }, [etat, charger]);
  const ecrire = async () => {
    setBusy(true); setErreur("");
    try { await fn("v/studio-ugc", { workspace_id: workspaceId, action: "script", angle, ...(messageId ? { message_id: messageId } : {}) }); setAngle(""); setMessageId(null); await charger(); }
    catch (e) { setErreur(e?.message || "Le script n'a pas pu être écrit. Réessaie."); }
    finally { setBusy(false); }
  };
  const avatar = async (id, avatar_id) => { await fn("v/studio-ugc", { workspace_id: workspaceId, action: "avatar", id, ...(avatar_id ? { avatar_id } : {}) }); await charger(); };

  const plein = etat && etat.ce_mois >= etat.max, suivant = new Date(); suivant.setMonth(suivant.getMonth() + 1, 1);
  const renouvellement = suivant.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }).replace(/^1 /, "1er "), choisie = etat?.videos?.find((v) => v.id === ouvert);
  const presentateur = etat?.videos?.find((v) => v.script?.presentateur?.nom)?.script.presentateur.nom;

  return <section>
    <header className="e-tete"><div><h1>Studio UGC</h1><p>{presentateur ? `${presentateur} présente ton vrai logiciel, prêt à publier sur tes réseaux.` : "Un présentateur montre ton vrai logiciel, prêt à publier sur tes réseaux."}</p></div>
      {regime === "build" && etat && <div><div className="e-jauge" aria-hidden="true">{Array.from({ length: etat.max }, (_, n) => <i key={n} className={n < etat.ce_mois ? "plein" : ""}/>)}</div><p className="!text-[14px]">{etat.ce_mois} sur {etat.max} ce mois-ci, renouvelées le {renouvellement}</p></div>}</header>
    <div className="e-pile">
    {regime !== "build" ? <div className="e-suite"><div><h2>Trois vidéos par mois dans Bingoo Premium</h2><p>Bingoo écrit, tourne et monte tes vidéos avec les vrais écrans de ton SaaS.</p></div><button onClick={onOffres} className="e-btn">Voir Bingoo Premium</button></div> : <>
      {etat?.en_preparation && <div role="status" className="e-suite"><div><small><Loader2 size={15} className="animate-spin"/> Bingoo s'en occupe</small><h2>Tes 3 vidéos de lancement se préparent</h2><p>{etat.en_preparation === "verification" ? "Ton SaaS est d'abord vérifié, puis filmé : tes vidéos montrent ses vrais écrans." : "Les scripts sont écrits, puis chaque vidéo est tournée et montée."} Tu peux fermer cette page.</p></div>{onSaas && <button className="e-btn" onClick={onSaas}>Voir mon SaaS</button>}</div>}
      {etat === null ? (erreur ? <p role="alert" className="e-bande">{erreur} <button className="e-lien" onClick={() => { setErreur(""); charger(); }}>Réessayer</button></p> : <p role="status" className="flex items-center gap-2 text-[15px] text-[#52647B]"><Loader2 size={16} className="animate-spin"/> Chargement de tes vidéos…</p>)
        : etat.videos.length ? <div className="e-galerie">{etat.videos.map((v) => <CarteVideo key={v.id} v={v} ouverte={ouvert === v.id} onOuvrir={() => setOuvert(ouvert === v.id ? null : v.id)}/>)}</div>
        : !etat.en_preparation && <p className="e-bloc">Pas encore de vidéo. Écris ton premier script juste en dessous.</p>}
      {choisie && <Script key={choisie.id} v={choisie} avatarDispo={etat.avatar_dispo} avatars={avatars} onAvatar={avatar} onFermer={() => setOuvert(null)}/>}
      {etat && !etat.en_preparation && <section className="e-bloc">
        <h2><label htmlFor="angle-ugc">Nouvelle vidéo</label></h2>
        <p className="mt-1">{plein ? `Tes ${etat.max} vidéos du mois sont faites. Les prochaines s'ouvrent le ${renouvellement}.` : "Propose un angle en une phrase, ou laisse Bingoo en choisir un différent des précédents."}</p>
        {!plein && <>
        {etat?.messages_growth?.length > 0 && <div className="mt-3">
          <p className="text-[13px] font-semibold text-[#26476F]">Ou teste un message de ton plan d'acquisition :</p>
          <div className="mt-2 grid gap-2 md:grid-cols-3">{etat.messages_growth.map((m) => <button key={m.id} type="button" aria-pressed={messageId === m.id} onClick={() => { setMessageId(messageId === m.id ? null : m.id); setAngle(""); }} className={`rounded-xl border p-3 text-left text-[13px] ${messageId === m.id ? "border-[#1765E8] bg-[#EAF2FF]" : "border-[#E3E8F0] bg-white hover:border-[#BFD6F6]"}`}>
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#1765E8]">{m.angle}</span><span className="mt-1 block text-[#10243E]">« {m.texte} »</span></button>)}</div>
        </div>}
        <input id="angle-ugc" value={angle} onChange={(e) => { setAngle(e.target.value.slice(0, 300)); setMessageId(null); }} placeholder="Ton angle, en une phrase" className="mt-3 w-full rounded-xl border border-[#D5E3F2] px-3 py-2.5 text-[14px] outline-none focus:border-[#1765E8]"/>
        <button onClick={ecrire} disabled={busy} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 text-[15px] font-semibold text-white disabled:opacity-50">{busy ? <Loader2 size={17} className="animate-spin"/> : <Clapperboard size={17}/>} {busy ? "Bingoo écrit ton script…" : "Écrire le script"}</button>
        </>}
        {erreur && <p role="alert" className="mt-3 rounded-xl bg-[#FFF4E5] px-4 py-3 text-[14px] text-[#7A4A00]">{erreur}</p>}
      </section>}
    </>}
    </div>
  </section>;
}
