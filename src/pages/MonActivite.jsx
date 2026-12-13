import ResultatsMission from "../components/ResultatsMission";
import { missionCards } from "../../supabase/functions/_shared/mission-cards.ts";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";

// « Mon activité » (13 déc. 2026) : ce que Mingoo fait pendant l'absence du membre, au même endroit.
// Missions (état, progression, coût, résultats), messages à valider avant tout envoi, consommation IA du mois,
// bilan du matin. Tout passe par la fonction « v » : rien n'est envoyé sans un clic du membre.
const TYPES = { fournisseurs: "Fournisseurs", opportunites: "Opportunités", publicites: "Publicités", radar: "Radar", espion: "Veille concurrents", prospection: "Prospection" };
const ETATS = {
  attente: ["À confirmer", "bg-amber-400/15 text-amber-200"], active: ["En cours", "bg-emerald-400/15 text-emerald-200"],
  pause: ["En pause", "bg-white/10 text-[#C9C9CF]"], terminee: ["Terminée", "bg-sky-400/15 text-sky-200"],
  arretee: ["Arrêtée", "bg-white/10 text-[#9A9AA2]"], echec: ["Échec", "bg-rose-400/15 text-rose-200"],
};
const DEMANDE = { a_valider: "À valider", validee: "Validé, prêt à envoyer", refusee: "Refusé", envoi: "Envoi en cours", envoyee: "Envoyé", echec: "Envoi échoué" };
const eur = (n) => `${Number(n ?? 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const quand = (d) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const bouton = "rounded-xl px-3.5 py-2 text-[13.5px] font-semibold transition-colors disabled:opacity-50";
const clair = `${bouton} bg-white text-[#141417] hover:bg-white/90`;
const sombre = `${bouton} border border-white/15 text-white hover:bg-white/[.06]`;

function Jauge({ c }) {
  if (!c) return <div className="h-[92px] animate-pulse rounded-2xl bg-white/[.04]" />;
  const pct = c.utilise_pct ?? 0, alerte = pct >= 90;
  return (
    <div className="rounded-2xl border border-white/10 bg-[#1C1C20] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[14px] text-[#C9C9CF]">IA utilisée ce mois-ci</p>
        <p className="text-[14px] text-[#C9C9CF]">repart le {new Date(c.repart_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
      </div>
      <p className="mt-1 text-[26px] font-bold">{pct} %<span className="ml-2 text-[14px] font-normal text-[#9A9AA2]">{eur(c.depense_eur)} sur {eur(c.enveloppe_eur)}</span></p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="IA utilisée ce mois-ci">
        <div className={`h-full rounded-full ${alerte ? "bg-rose-400" : "bg-emerald-400"}`} style={{ width: `${pct}%` }} />
      </div>
      {c.missions?.comprises
        ? <p className="mt-3 text-[13.5px] text-[#9A9AA2]">Missions : {c.missions.actives} en cours sur {c.missions.actives_max} possibles · jusqu'à {eur(c.missions.plafond_par_mission_eur)} et {c.missions.duree_max_heures} h par mission · {eur(c.missions.cout_ce_mois_eur)} dépensés en missions ce mois-ci.</p>
        : <p className="mt-3 text-[13.5px] text-[#9A9AA2]">Les missions font partie des offres payantes.</p>}
    </div>
  );
}

function Demandes({ m, agir, occupe }) {
  const {ws}=useWs();
  const [preview,setPreview]=useState(null);
  async function review(index){
    try{
      const data=await fn("v/suivi",{workspace_id:ws.id,mission_id:m.id});
      const row=data.missions?.find(x=>x.id===m.id);
      const d=row?.messages?.[index];
      if(!d?.from)throw Error("Vérifie ta boîte connectée et l’accès à cette mission.");
      if(row.version!==m.updated_at||d.statut!=="validee"||!d.contact)throw Error("Actualise la mission avant de continuer.");
      setPreview({index,confirmation:{version:row.version,to:d.contact.trim(),subject:d.objet.trim(),text:d.message.trim()+"\n\n"+d.signature,from:d.from}});
    }catch(e){agir.erreur(e)}
  }
  const ds = m.results?.demandes ?? [];
  if (!ds.length) return null;
  return (
    <div className="mt-4 space-y-3">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-[#9A9AA2]">{m.kind === "prospection" ? "Messages de prospection" : "Demandes de devis"}</p>
      {ds.map((d, i) => (
        <div key={i} className="rounded-xl border border-white/10 bg-[#141417] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[14.5px] font-semibold">{d.fournisseur}{d.contact ? <span className="ml-2 font-normal text-[#9A9AA2]">{d.contact}</span> : <span className="ml-2 font-normal text-amber-200">pas d'e-mail public</span>}</p>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12.5px]">{DEMANDE[d.statut] ?? d.statut}</span>
          </div>
          {d.objet && <p className="mt-2 text-[14px] font-medium">{d.objet}</p>}
          <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed text-[#C9C9CF]">{String(d.message ?? "")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {d.statut === "a_valider" && <>
              <button className={clair} disabled={occupe} onClick={() => agir("demande", { mission_id: m.id, version:m.updated_at, index: i, action: "valider" })}>Valider</button>
              <button className={sombre} disabled={occupe} onClick={() => agir("demande", { mission_id: m.id, version:m.updated_at, index: i, action: "refuser" })}>Refuser</button>
            </>}
            {d.statut==="validee" && d.contact && (preview?.index===i && preview.confirmation.version===m.updated_at ?
              <div className="w-full space-y-3 break-words">
                <p>De {preview.confirmation.from} vers {preview.confirmation.to}</p>
                <strong>{preview.confirmation.subject}</strong>
                <p className="whitespace-pre-wrap">{preview.confirmation.text}</p>
                <button className={sombre} disabled={occupe} onClick={()=>setPreview(null)}>Annuler</button>
                <button className={clair} disabled={occupe} onClick={()=>{setPreview(null);agir("envoyer",{mission_id:m.id,index:i,confirmation:preview.confirmation},"Message envoyé depuis ta boîte mail.")}}>Confirmer et envoyer</button>
              </div> : <button className={clair} disabled={occupe} onClick={()=>review(i)}>Vérifier l’envoi</button>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function Resultats({ m }) {
  const r = m.results ?? {};
  const cards=missionCards(m.kind,r);
  if(cards.length)return <ResultatsMission cards={cards} simulated={m.simulated}/>;
  const lignes = [
    ...(r.fournisseurs ?? []).map((f) => [f.nom, [f.pays, f.prix_unitaire ? `${f.prix_unitaire} €/u` : null, f.moq ? `min. ${f.moq}` : null, f.delai_jours ? `${f.delai_jours} j` : null].filter(Boolean).join(" · "), f.source]),
    ...(r.prospects ?? []).map((p) => [p.nom, [p.ville, p.besoin, p.tarif ? `${p.tarif.prix} € HT${p.tarif.repere ? " (prix repère)" : ""}` : null].filter(Boolean).join(" · "), p.source]),
    ...(r.opportunites ?? []).map((o) => [o.titre, o.score != null ? `${o.score}/100` : "", o.source]),
    ...(r.signaux ?? []).map((x) => [x.title, [x.company, x.why].filter(Boolean).join(" · "), x.url]),
    ...(r.veille?.changements ?? []).map((x) => [x.nom, x.resume ?? "", x.url]),
    ...(r.pubs ?? []).map((x) => [x.accroche, x.texte ?? "", null]),
  ].slice(0, 8);
  if (!lignes.length) return null;
  return (
    <ul className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10">
      {lignes.map(([titre, detail, source], i) => (
        <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
          <div className="min-w-0"><p className="text-[14.5px] font-medium">{titre}</p>{detail && <p className="text-[13.5px] text-[#9A9AA2]">{detail}</p>}</div>
          {source && /^https?:\/\//.test(source) && <a href={source} target="_blank" rel="noopener noreferrer" className="text-[13.5px] text-sky-300 underline underline-offset-2">Source</a>}
        </li>
      ))}
    </ul>
  );
}

function Mission({ m, agir, occupe, ws }) {
  const [ouvert, setOuvert] = useState(m.state === "active" || (m.results?.demandes ?? []).some((d) => d.statut === "a_valider"));
  const [etat, cls] = ETATS[m.state] ?? [m.state, "bg-white/10"];
  const dernier = (m.journal ?? []).at(-1);
  const exporter = async () => {
    try {
      const r = await fn("v/export-pubs", { workspace_id: ws.id, mission_id: m.id });
      const url = URL.createObjectURL(new Blob([r.csv], { type: "text/csv;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: r.fichier }); a.click(); URL.revokeObjectURL(url);
    } catch (e) { agir.erreur(e); }
  };
  return (
    <article className="rounded-2xl border border-white/10 bg-[#1C1C20] p-5">
      <button className="flex w-full flex-wrap items-start justify-between gap-3 text-left" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}>
        <div className="min-w-0">
          <p className="text-[13px] text-[#9A9AA2]">{TYPES[m.kind] ?? m.kind} · lancée le {quand(m.created_at)}{m.simulated ? " · simulation" : ""}</p>
          <h3 className="mt-1 text-[17px] font-semibold leading-snug">{m.objective}</h3>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] ${cls}`}>{etat}</span>
      </button>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-[#9A9AA2]">
        <span>Étape {m.steps_done} sur {m.max_steps}</span>
        <span>{eur(m.spent_eur)} dépensés sur {eur(m.max_eur)} au plus</span>
        {m.ends_at && ["active", "pause"].includes(m.state) && <span>s'arrête au plus tard le {quand(m.ends_at)}</span>}
      </div>
      {dernier && <p className="mt-2 text-[14px] text-[#C9C9CF]">{dernier.ok === false ? "Dernier passage (à reprendre) : " : "Dernier passage : "}{dernier.text}</p>}
      {ouvert && <>
        <Resultats m={m} />
        <Demandes m={m} agir={agir} occupe={occupe} />
      </>}
      <div className="mt-4 flex flex-wrap gap-2">
        {m.state === "active" && <button className={sombre} disabled={occupe} onClick={() => agir("piloter", { mission_id: m.id, op: "pause" }, "Mission en pause.")}>Mettre en pause</button>}
        {m.state === "pause" && <button className={clair} disabled={occupe} onClick={() => agir("piloter", { mission_id: m.id, op: "reprendre" }, "Mission reprise.")}>Reprendre</button>}
        {["active", "pause"].includes(m.state) && <button className={sombre} disabled={occupe} onClick={() => confirm("Arrêter définitivement cette mission ?") && agir("piloter", { mission_id: m.id, op: "arreter" }, "Mission arrêtée.")}>Arrêter</button>}
        {m.kind === "publicites" && (m.results?.pubs ?? []).length > 0 && <button className={sombre} onClick={exporter}>Télécharger pour Meta (CSV)</button>}
        {!ouvert && <button className={sombre} onClick={() => setOuvert(true)}>Voir les résultats</button>}
      </div>
    </article>
  );
}

export default function MonActivite() {
  const nav = useNavigate();
  const toast = useToast();
  const { ws, reload } = useWs();
  const [missions, setMissions] = useState(null), [compteur, setCompteur] = useState(null), [occupe, setOccupe] = useState(false);
  const [matin, setMatin] = useState((ws?.profile ?? {}).bilan_missions !== false);
  const charger = useCallback(() => {
    supabase.from("mingoo_missions_v2").select("id, kind, objective, state, steps_done, max_steps, spent_eur, max_eur, ends_at, journal, results, simulated, created_at, updated_at")
      .eq("workspace_id", ws.id).neq("state", "attente").order("created_at", { ascending: false }).limit(30)
      .then(({ data }) => setMissions(data ?? []), () => setMissions([]));
    fn("v/compteur", { workspace_id: ws.id }).then(setCompteur, () => setCompteur(null));
  }, [ws.id]);
  useEffect(() => { charger(); const t = setInterval(charger, 60000); return () => clearInterval(t); }, [charger]);
  const erreur = (e) => toast(e?.message ?? "Action impossible pour le moment.", "bad");
  const agir = async (route, corps, ok) => {
    setOccupe(true);
    try { await fn(`v/${route}`, { workspace_id: ws.id, ...corps }); if (ok) toast(ok, "good"); charger(); }
    catch (e) { erreur(e); }
    finally { setOccupe(false); }
  };
  agir.erreur = erreur;
  const basculerMatin = async () => {
    const actif = !matin; setMatin(actif);
    try { await fn("v/bilan-matin", { workspace_id: ws.id, actif }); reload?.(); toast(actif ? "Bilan du matin activé." : "Bilan du matin désactivé.", "good"); }
    catch (e) { setMatin(!actif); erreur(e); }
  };
  const enCours = (missions ?? []).filter((m) => ["active", "pause"].includes(m.state));
  const passees = (missions ?? []).filter((m) => !["active", "pause"].includes(m.state));
  const aValider = (missions ?? []).reduce((n, m) => n + (m.results?.demandes ?? []).filter((d) => d.statut === "a_valider").length, 0);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-6">
      <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[#141417] p-5 text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,.6)] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight sm:text-[32px]">Mon activité</h1>
            <p className="mt-1 text-[15px] text-[#C9C9CF]">Ce que Mingoo fait pendant ton absence. Rien n'est envoyé sans ton accord.</p>
          </div>
          <button className={clair} onClick={() => nav("/explorer/mingoo")}>Confier une mission à Mingoo</button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-[1fr_320px]">
          <Jauge c={compteur} />
          <div className="rounded-2xl border border-white/10 bg-[#1C1C20] p-5">
            <p className="text-[15px] font-semibold">Bilan du matin</p>
            <p className="mt-1 text-[13.5px] text-[#9A9AA2]">Chaque matin, un e-mail résume ce que tes missions ont trouvé.</p>
            <label className="mt-4 flex cursor-pointer items-center gap-3">
              <input type="checkbox" className="peer sr-only" checked={matin} onChange={basculerMatin} />
              <span className="relative h-7 w-12 rounded-full bg-white/15 transition-colors peer-checked:bg-emerald-400 peer-focus-visible:ring-2 peer-focus-visible:ring-white after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
              <span className="text-[14px]">{matin ? "Activé" : "Désactivé"}</span>
            </label>
          </div>
        </div>

        {aValider > 0 && <p className="mt-6 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-5 py-4 text-[14.5px] text-amber-100">{aValider} message{aValider > 1 ? "s attendent" : " attend"} ta validation avant d'être envoyé{aValider > 1 ? "s" : ""}.</p>}

        <section className="mt-8">
          <h2 className="text-[19px] font-semibold">En cours</h2>
          {missions === null ? <div className="mt-3 h-28 animate-pulse rounded-2xl bg-white/[.04]" />
            : enCours.length ? <div className="mt-3 space-y-4">{enCours.map((m) => <Mission key={m.id} m={m} agir={agir} occupe={occupe} ws={ws} />)}</div>
            : <div className="mt-3 rounded-2xl border border-dashed border-white/15 p-6 text-[14.5px] text-[#C9C9CF]">
                Aucune mission en cours. Demande par exemple à Mingoo : « Mission fournisseurs : 200 t-shirts brodés, budget 2 000 € » ou « Mission prospection : 5 restaurants à Lyon sans site ».
              </div>}
        </section>
        {passees.length > 0 && <section className="mt-8">
          <h2 className="text-[19px] font-semibold">Terminées</h2>
          <div className="mt-3 space-y-4">{passees.map((m) => <Mission key={m.id} m={m} agir={agir} occupe={occupe} ws={ws} />)}</div>
        </section>}
      </div>
    </div>
  );
}
