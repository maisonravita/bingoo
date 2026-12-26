import { visage } from "./ChoixPresentateur";
import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, Clapperboard, Copy, Download, Loader2, Lock, UserRound, Video } from "lucide-react";
import { fn } from "../lib/supabase";

const copier = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };

function Script({ v, avatarDispo, avatars, onAvatar }) {
  const s = v.script ?? {};
  const [ouvert, setOuvert] = useState(false), [copie, setCopie] = useState(false), [busy, setBusy] = useState(false), [erreur, setErreur] = useState("");
  const [choisir, setChoisir] = useState(false), [choix, setChoix] = useState(null);
  const avatar = async () => { setBusy(true); setErreur(""); try { await onAvatar(v.id, choix); setChoisir(false); } catch (e) { setErreur(e?.message || "Réessaie dans un instant."); } finally { setBusy(false); } };
  return <li className="rounded-2xl border border-[#E3E8F0] bg-white">
    <button type="button" onClick={() => setOuvert((x) => !x)} className="flex w-full items-start gap-3 p-4 text-left">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF2FF] text-[#1765E8]">{v.statut === "pret" ? <Video size={19}/> : <Clapperboard size={19}/>}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-[#10243E]">{s.titre ?? "Vidéo UGC"}</span>
        <span className="mt-0.5 block text-[14px] text-[#26476F]">« {s.accroche} »</span>
        <span className="mt-1 block text-[12px] text-[#7A8AA0]">{s.presentateur?.nom ? `Présenté par ${s.presentateur.nom} · ` : ""}{v.statut === "pret" ? (v.montage_url ? "Vidéo prête à publier" : "Montage et contrôle en cours") : v.statut === "rendu_en_cours" ? "Vidéo avatar en cours de rendu…" : v.statut === "erreur" ? "Rendu avatar échoué" : "Script prêt à tourner"} · {new Date(v.cree).toLocaleDateString("fr-FR")}</span>
      </span>
      <ChevronDown size={18} className={`mt-1 shrink-0 text-[#7A8AA0] ${ouvert ? "rotate-180" : ""}`}/>
    </button>
    {ouvert && <div className="border-t border-[#EEF2F7] p-4 text-[14px] text-[#10243E]">
      {v.statut === "pret" && !v.montage_url && <p className="mb-4 rounded-xl bg-[#F1F6FD] px-4 py-3 text-[14px] text-[#26476F]">{!v.montage_erreur ? "Bingoo monte la vidéo avec ton vrai logiciel, puis la contrôle (quelques minutes)." : /^À refaire/.test(v.montage_erreur) && !v.reprises ? "Le contrôle qualité a retenu cette vidéo : Bingoo la refait, tu n'as rien à faire." : "Cette vidéo n'a pas passé le contrôle qualité : Bingoo ne te la livre pas. L'équipe est prévenue."}</p>}
      {v.statut === "pret" && v.montage_url && <div className="mb-4 flex flex-wrap items-end gap-4">
        <video src={v.montage_url} controls playsInline className="aspect-[9/16] w-[200px] rounded-xl bg-black"/>
        <div className="grid gap-2">
          <p className="text-[13px] font-semibold text-[#15803D]">Avec ton vrai logiciel{v.controle?.ok ? `, contrôlée sur ${v.controle.controles.length} points` : ""}</p>
          <a href={v.montage_url} download className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] px-4 py-2 font-semibold text-[#164781]"><Download size={16}/> Télécharger</a>
          {v.montage_url && <a href={v.video_url} download className="text-[13px] text-[#52647B] underline">Version avatar seul</a>}
        </div>
      </div>}
      <p className="text-[12px] font-semibold uppercase tracking-wider text-[#7A8AA0]">Angle</p>
      <p className="mt-1">{s.angle}</p>
      <p className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-[#7A8AA0]">Plan par plan</p>
      <ol className="mt-2 space-y-2">{(s.plans ?? []).map((p, i) => <li key={i} className="grid gap-1 rounded-xl bg-[#F8FAFD] p-3 sm:grid-cols-[70px_1fr]">
        <span className="text-[13px] font-bold text-[#1765E8]">{p.temps}</span>
        <span><span className="block">« {p.a_dire} »</span><span className="mt-0.5 block text-[13px] text-[#52647B]">À l'image : {p.a_montrer}</span></span>
      </li>)}</ol>
      {s.tournage && <><p className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-[#7A8AA0]">Tournage</p>
        <ul className="mt-1 space-y-0.5 text-[13px] text-[#26476F]">{["lieu", "cadrage", "lumiere", "materiel"].filter((k) => s.tournage[k]).map((k) => <li key={k}><strong>{({ lieu: "Lieu", cadrage: "Cadrage", lumiere: "Lumière", materiel: "Matériel" })[k]} :</strong> {s.tournage[k]}</li>)}</ul></>}
      <p className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-[#7A8AA0]">Légende</p>
      <p className="mt-1">{s.legende} <span className="text-[#1765E8]">{(s.hashtags ?? []).join(" ")}</span></p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={async () => { setCopie(await copier(`${s.texte_complet}\n\n${s.legende} ${(s.hashtags ?? []).join(" ")}`)); setTimeout(() => setCopie(false), 2500); }} className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] px-4 py-2 font-semibold text-[#164781]">{copie ? <><Check size={16}/> Copié</> : <><Copy size={16}/> Copier le texte et la légende</>}</button>
        {v.statut !== "pret" && v.statut !== "rendu_en_cours" && !choisir && <button onClick={() => avatars?.length ? setChoisir(true) : avatar()} disabled={busy || !avatarDispo} title={avatarDispo ? "" : "Bientôt disponible"} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? <Loader2 size={16} className="animate-spin"/> : avatarDispo ? <UserRound size={16}/> : <Lock size={15}/>} {avatarDispo ? "Faire jouer par un avatar" : "Avatar : bientôt"}</button>}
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
      {erreur && <p className="mt-2 text-[13px] text-[#7A4A00]">{erreur}</p>}
    </div>}
  </li>;
}

// Bingoo Studio · vidéos UGC (Bingoo Premium : 3 par mois)
export default function StudioUgc({ workspaceId, regime, onOffres }) {
  const [avatars, setAvatars] = useState([]);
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

  return <section className="space-y-4 text-[#10243E]">
    <div className="rounded-2xl bg-[#0E2546] p-6 text-white sm:p-7">
      <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CC3FF]">Studio UGC</p>
      <h1 className="mt-1 text-[28px] font-bold tracking-tight sm:text-[34px]">Vidéos UGC</h1>
      <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-[#D6E6FF]">Une personne face caméra raconte un vrai problème et montre comment ton SaaS le règle. Bingoo écrit le script plan par plan, à partir de ton offre et des pubs qui marchent dans ton marché : tu le tournes avec ton téléphone{etat?.avatar_dispo ? ", ou tu le fais jouer par un avatar" : ""}.</p>
      {regime === "build" && etat && <p className="mt-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-[13px]">{etat.ce_mois} / {etat.max} vidéos UGC ce mois-ci</p>}
    </div>
    {regime !== "build" ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D5E3F2] bg-white p-5">
      <p className="flex items-start gap-2 text-[15px] text-[#26476F]"><Lock size={18} className="mt-0.5 shrink-0"/> Les vidéos UGC (3 par mois) sont comprises dans Bingoo Premium.</p>
      <button onClick={onOffres} className="rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white">Voir Bingoo Premium</button>
    </div> : <>
      {etat?.en_preparation && <div role="status" className="flex items-start gap-3 rounded-2xl border border-[#BFD6F6] bg-[#EAF2FF] p-5">
        <Loader2 size={18} className="mt-0.5 shrink-0 animate-spin text-[#1765E8]"/>
        <p className="text-[15px] leading-relaxed text-[#26476F]"><b className="block text-[#10243E]">Bingoo prépare tes 3 vidéos de lancement</b>{etat.en_preparation === "verification" ? "Ton SaaS est d'abord vérifié, puis filmé : tes vidéos montrent ses vrais écrans. Les scripts suivent tout seuls." : "Les scripts sont écrits, puis chaque vidéo est tournée et montée. Elles apparaissent ici dès qu'elles sont prêtes."} Tu n'as rien à faire et tu peux fermer cette page.</p>
      </div>}
      {!etat?.en_preparation && <div className="rounded-2xl border border-[#E3E8F0] bg-white p-5">
        <label htmlFor="angle-ugc" className="text-[15px] font-bold">Nouvelle vidéo UGC</label>
        <p className="mt-1 text-[13px] text-[#52647B]">Facultatif : un angle précis (« le gérant débordé le lundi matin », « avant / après »…). Sinon, Bingoo choisit un angle différent des précédents.</p>
        {etat?.messages_growth?.length > 0 && <div className="mt-3">
          <p className="text-[13px] font-semibold text-[#26476F]">Ou teste un message de ton plan d'acquisition :</p>
          <div className="mt-2 grid gap-2 md:grid-cols-3">{etat.messages_growth.map((m) => <button key={m.id} type="button" aria-pressed={messageId === m.id} onClick={() => { setMessageId(messageId === m.id ? null : m.id); setAngle(""); }} className={`rounded-xl border p-3 text-left text-[13px] ${messageId === m.id ? "border-[#1765E8] bg-[#EAF2FF]" : "border-[#E3E8F0] bg-white hover:border-[#BFD6F6]"}`}>
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#1765E8]">{m.angle}</span><span className="mt-1 block text-[#10243E]">« {m.texte} »</span></button>)}</div>
        </div>}
        <input id="angle-ugc" value={angle} onChange={(e) => { setAngle(e.target.value.slice(0, 300)); setMessageId(null); }} placeholder="Ton angle, en une phrase" className="mt-3 w-full rounded-xl border border-[#D5E3F2] px-3 py-2.5 text-[14px] outline-none focus:border-[#1765E8]"/>
        <button onClick={ecrire} disabled={busy || !etat || etat.ce_mois >= etat.max} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 text-[15px] font-semibold text-white disabled:opacity-50">{busy ? <Loader2 size={17} className="animate-spin"/> : <Clapperboard size={17}/>} {etat && etat.ce_mois >= etat.max ? "Tes vidéos du mois sont utilisées" : busy ? "Bingoo écrit ton script…" : "Écrire le script"}</button>
        {erreur && <p role="alert" className="mt-3 rounded-xl bg-[#FFF4E5] px-4 py-3 text-[14px] text-[#7A4A00]">{erreur}</p>}
      </div>}
      {etat === null ? <p className="flex items-center gap-2 text-[14px] text-[#52647B]"><Loader2 size={16} className="animate-spin"/> Chargement…</p>
        : etat.videos.length ? <ul className="space-y-3">{etat.videos.map((v) => <Script key={v.id} v={v} avatarDispo={etat.avatar_dispo} avatars={avatars} onAvatar={avatar}/>)}</ul>
        : !etat.en_preparation && <p className="rounded-2xl border-2 border-dashed border-[#D5E3F2] bg-white px-4 py-6 text-center text-[14px] text-[#52647B]">Pas encore de vidéo. Écris ton premier script juste au-dessus.</p>}
    </>}
  </section>;
}
