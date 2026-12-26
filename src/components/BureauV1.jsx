import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { specDe } from "../lib/constructionDirecte.js";
import { etatLivraison } from "../../supabase/functions/_shared/livraison.mjs";
import AppCadre from "./AppCadre.jsx";
import LogoSaas, { marqueDe } from "./LogoSaas.jsx";

const eur = (n) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(Number(n) || 0);
const prenomDe = (ws) => String(ws?.profile?.nom || ws?.name || "").trim().split(/\s+/)[0];

function Salutation() {
  const { ws, reload } = useWs(), prenom = prenomDe(ws);
  const [saisie, setSaisie] = useState(""), [etat, setEtat] = useState("");
  // Même enregistrement que Paramètres : le nom de l'espace
  const enregistrer = async (e) => {
    e.preventDefault(); const nom = saisie.trim(); if (!nom) return; setEtat("occupe");
    const { error } = await supabase.from("workspaces").update({ name: nom, profile: { ...(ws.profile ?? {}), nom } }).eq("id", ws.id);
    if (error) return setEtat("erreur"); await reload(); setEtat("");
  };
  return <header className="e-tete"><div><h1>{prenom ? `Bonjour, ${prenom}.` : "Bonjour."}</h1>
    {prenom ? <p>Voici où en est ton business.</p> : <form className="e-prenom" onSubmit={enregistrer}><label htmlFor="prenom">Comment veux-tu qu'on t'appelle ?</label><input id="prenom" autoComplete="given-name" placeholder="Ton prénom" maxLength={40} value={saisie} onChange={(e) => setSaisie(e.target.value)}/><button className="e-btn e-btn-2" disabled={!saisie.trim() || etat === "occupe"}>Enregistrer</button>{etat === "erreur" && <span role="alert">Pas enregistré, réessaie.</span>}</form>}
  </div></header>;
}
// La vraie page du SaaS, réduite : ce que verront ses clients
function Vitrine({ app }) {
  const boite = useRef(null), [l, setL] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setL(e.contentRect.width)); o.observe(boite.current); return () => o.disconnect(); }, []);
  return <div ref={boite} className="e-vitrine" aria-hidden="true" inert="" style={{ height: l * 0.6 }}>{l > 0 && <div style={{ width: 1280, height: 768, transform: `scale(${l / 1280})` }}><AppCadre apercu slug={app.slug} spec={specDe(app)} version={app.version} paiement={app.paiement} className="h-full w-full border-0"/></div>}</div>;
}
// Mon bureau : où en est mon business, quels sont mes résultats, que dois-je faire maintenant.
// Bingoo Intelligence (bureau-v1) lit l'état réel du projet et n'affiche qu'UNE action prioritaire.
export default function BureauV1({ workspaceId, gratuit = false, onAller }) {
  const [etat, setEtat] = useState(null), [erreur, setErreur] = useState(""), [app, setApp] = useState(null), [c, setC] = useState(null);
  const charger = useCallback(async () => {
    if (!workspaceId) return;
    try { setEtat(await fn("v/bureau-v1", { workspace_id: workspaceId })); setErreur(""); }
    catch (e) { setErreur(e?.message || "Ton bureau n'a pas pu se mettre à jour."); }
  }, [workspaceId]);
  useEffect(() => { charger(); }, [charger]);
  // Une étape en cours (analyse, construction) : le bureau se met à jour seul
  useEffect(() => { if (!etat) return; const t = setInterval(() => { if (!document.hidden) charger(); }, etat.action?.enCours ? 15000 : 45000); return () => clearInterval(t); }, [!etat, etat?.action?.enCours, charger]); // eslint-disable-line react-hooks/exhaustive-deps
  // Le SaaS complet n'est relu que si l'étape ou l'action a changé (sa conception pèse plusieurs dizaines de Ko)
  const id = etat?.app_id, etape = etat?.action?.titre;
  useEffect(() => {
    if (!id) { setApp(null); return; } let vivant = true;
    supabase.from("saas_apps").select("id, slug, statut, version, paiement, verif, attente_validation, spec, brouillon").eq("id", id).maybeSingle().then(({ data }) => { if (vivant) setApp(data ?? null); });
    return () => { vivant = false; };
  }, [id, etape]);
  const enLigne = !gratuit && app?.statut === "pret" && !app.attente_validation;
  useEffect(() => { if (!enLigne) return; let vivant = true; fn("r/saas-app-reglages", { workspace_id: workspaceId, app_id: id, quoi: "chiffres" }).then((r) => vivant && setC(r), () => vivant && setC(false)); return () => { vivant = false; }; }, [enLigne, id, workspaceId]);

  if (!etat) return <><Salutation/><div className="e-bloc" role="status">{erreur ? <p>{erreur} <button className="e-lien" onClick={charger}>Réessayer</button></p> : <p className="flex items-center gap-2"><Loader2 size={18} className="animate-spin"/> Bingoo regarde où en est ton projet…</p>}</div></>;
  const a = etat.action, l = app && etatLivraison(app), nom = specDe(app)?.nom ?? etat.projet, montrable = app?.statut === "pret" && specDe(app);
  const attente = !enLigne ? "Après la publication" : c === false ? "Indisponible pour le moment" : "Chargement…";
  const chiffres = [
    ["Revenus mensuels", c && eur(c.mrr), c?.test?.actif ? "Stripe en mode test" : "Abonnements actifs"],
    ["Clients payants", c && c.abonnes, c ? `${c.essais} en essai` : ""],
    ["Visites", c && c.visites_30j, "Sur 30 jours"],
    ["Vidéos prêtes", Number.isFinite(etat.videos) && app ? etat.videos : null, etat.videos ? "Dans Studio UGC" : "Après la construction"],
  ];
  return <><Salutation/><div className="e-pile">
    {nom && <section className={"e-projet" + (montrable ? "" : " e-projet-sans")} style={app ? { "--marque": marqueDe(app) } : undefined} aria-label="Ton projet">
      <div>
        <div className="e-projet-id">{app && <LogoSaas app={app}/>}<div className="min-w-0"><h2>{nom}</h2>{l && <p className={"e-etat mt-1 e-etat-" + l.id}>{gratuit && app.statut === "pret" ? "Prêt, visible par toi seul" : l.titre}</p>}</div></div>
        <ol className="v1-etapes" aria-label="Où en est ton projet">{etat.etapes.map((e) => <li key={e.id} className={e.fait ? "fait" : e.actuelle ? "actuelle" : ""} aria-current={e.actuelle ? "step" : undefined}><span>{e.label}</span></li>)}</ol>
        {app && <button className="e-btn" onClick={() => onAller({ module: "build" })}>Ouvrir mon projet <ArrowRight size={17}/></button>}
      </div>
      {montrable && <Vitrine key={app.id + app.version} app={app}/>}
    </section>}
    <section className="e-suite" aria-label="Ta prochaine action"><div><small>{a.enCours ? <Loader2 size={15} className="animate-spin"/> : <Sparkles size={15}/>} {a.enCours ? "Bingoo s'en occupe" : "Ta prochaine action"}</small><h2>{a.titre}</h2><p>{a.texte}</p></div>
      <button className="e-btn" onClick={() => onAller(a.cible)}>{a.bouton} <ArrowRight size={17}/></button></section>
    {app && <dl className="e-chiffres">{chiffres.map(([t, v, s]) => { const vide = v === null || v === false || v === undefined; return <div key={t}><dt>{t}</dt><dd>{vide ? <span aria-label="Non disponible">—</span> : v}</dd><small>{vide && t !== "Vidéos prêtes" ? attente : s}</small></div>; })}</dl>}
    {etat.contexte?.length > 0 && <details className="e-plus"><summary>Détails du projet</summary><ul>{etat.contexte.map((x) => <li key={x}>{x}</li>)}</ul></details>}
  </div></>;
}
