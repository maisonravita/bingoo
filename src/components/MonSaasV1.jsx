import { useCallback, useEffect, useState } from "react";
import { BarChart3, Bot, Check, CreditCard, Download, ExternalLink, FileText, Lightbulb, Loader2, Tag } from "lucide-react";
import { fn, supabase } from "../lib/supabase";

// Réglages d'un SaaS hébergé, côté créateur (Bingoo Pro / Build) : ce qui relève de l'hébergement, sans IA.
// Encaissement sur SON Stripe, prix des formules, informations légales, chiffres. Le reste évolue avec son IA.
const eur = (n) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(Number(n) || 0);
const ONGLETS = [
  { id: "encaisser", label: "Encaisser", Icon: CreditCard },
  { id: "chiffres", label: "Tableau de bord", Icon: BarChart3 },
  { id: "prix", label: "Prix", Icon: Tag },
  { id: "legal", label: "Infos légales", Icon: FileText },
];
// Seulement pour un SaaS dont un écran appelle l'IA
const utiliseIA = (app) => /\bia\s*\(|"ia"\s*:\s*true/.test(JSON.stringify(app?.spec ?? {}));
const CHAMPS_LEGAUX = [
  ["editeur", "Nom ou raison sociale", "Ex. MVJ Conciergerie SAS"],
  ["forme", "Forme juridique", "Ex. SAS, micro-entreprise"],
  ["siret", "SIRET", "14 chiffres"],
  ["adresse", "Adresse du siège", ""],
  ["email", "E-mail de contact", ""],
  ["tva", "N° de TVA (si tu en as un)", ""],
];

const champ = "w-full rounded-xl border border-[#D5E3F2] bg-white px-3 py-2.5 text-[15px] text-[#0B1B33] outline-none focus:border-[#1765E8]";
const boutonPrincipal = "inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60";
const boutonSecondaire = "inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#164781] disabled:opacity-60";

function Note({ ok, children }) {
  return <p className={`mt-3 rounded-xl px-3 py-2 text-[14px] ${ok ? "bg-[#E6F6EC] text-[#167A3E]" : "bg-[#FDECEC] text-[#A32020]"}`}>{children}</p>;
}

export function retourStripe() {
  const m = String(window.location.hash || "").match(/[?&]stripe=([a-z]+)/);
  return m ? m[1] : null;
}

export default function MonSaasV1({ app, workspaceId, onChange, onglet: ongletDemande, onOnglet }) {
  // Onglet piloté de l'extérieur (liste « Mise en ligne » de l'étape 4), sinon local
  const [ongletLocal, setOngletLocal] = useState("encaisser");
  const onglet = ongletDemande ?? ongletLocal, setOnglet = onOnglet ?? setOngletLocal;
  const reglage = useCallback((quoi, extra = {}) => fn("r/saas-app-reglages", { workspace_id: workspaceId, app_id: app.id, quoi, ...extra }), [workspaceId, app.id]);
  return <div className="mt-4 rounded-xl border border-[#E3E8F0] bg-[#F8FAFD]">
    <div className="flex flex-wrap gap-1 border-b border-[#E3E8F0] p-2">
      {(utiliseIA(app) ? [...ONGLETS, { id: "ia", label: "Assistant IA", Icon: Bot }] : ONGLETS).map(({ id, label, Icon }) => <button key={id} onClick={() => setOnglet(id)} aria-current={onglet === id ? "page" : undefined}
        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-semibold ${onglet === id ? "bg-white text-[#1765E8] shadow-sm" : "text-[#52647B]"}`}><Icon size={16}/> {label}</button>)}
    </div>
    <div className="p-4 sm:p-5">
      {onglet === "encaisser" && <Encaisser app={app} reglage={reglage} onChange={onChange}/>}
      {onglet === "chiffres" && <Chiffres app={app} reglage={reglage} onOnglet={setOnglet}/>}
      {onglet === "prix" && <Prix app={app} reglage={reglage} onChange={onChange}/>}
      {onglet === "legal" && <Legal app={app} reglage={reglage} onChange={onChange}/>}
      {onglet === "ia" && <AssistantIA reglage={reglage}/>}
    </div>
    <Avis workspaceId={workspaceId}/>
    <Exporter app={app} workspaceId={workspaceId}/>
  </div>;
}

// Le retour du membre sur ce que Bingoo vient de lui livrer : trois questions, lues par l'équipe le jour même
function Avis({ workspaceId }) {
  const [note, setNote] = useState(0), [paierait, setPaierait] = useState(""), [texte, setTexte] = useState(""), [etat, setEtat] = useState(null), [charge, setCharge] = useState(false);
  const envoyer = async (e) => { e.preventDefault(); if (!note) return setEtat({ ok: false, t: "Choisis une note de 1 à 5." }); setCharge(true);
    try { await fn("r/support", { workspace_id: workspaceId, question: texte, avis: { note, paierait } }); setEtat({ ok: true, t: "Merci, ton avis est arrivé. On le lit et on te répond si besoin." }); }
    catch (x) { setEtat({ ok: false, t: x?.message ?? "Ton avis n'est pas parti, réessaie." }); } setCharge(false); };
  if (etat?.ok) return <div className="border-t border-[#E3E8F0] p-4 sm:p-5"><Note ok>{etat.t}</Note></div>;
  const choix = (actif) => `min-h-[44px] rounded-xl border px-4 text-[14px] font-semibold ${actif ? "border-[#1765E8] bg-[#1765E8] text-white" : "border-[#D5E3F2] bg-white text-[#26476F]"}`;
  return <form onSubmit={envoyer} className="border-t border-[#E3E8F0] p-4 sm:p-5">
    <p className="text-[16px] font-bold text-[#0B1B33]">Que penses-tu de ce SaaS ?</p>
    <fieldset className="mt-3"><legend className="text-[14px] font-semibold text-[#26476F]">Ta note, de 1 à 5</legend><div className="mt-1.5 flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-pressed={note === n} onClick={() => setNote(n)} className={choix(note === n)}>{n}</button>)}</div></fieldset>
    <fieldset className="mt-3"><legend className="text-[14px] font-semibold text-[#26476F]">Le vendrais-tu à tes clients dès aujourd'hui ?</legend><div className="mt-1.5 flex flex-wrap gap-2">{["oui", "peut-être", "non"].map((v) => <button type="button" key={v} aria-pressed={paierait === v} onClick={() => setPaierait(v)} className={choix(paierait === v)}>{v.replace(/^./, (c) => c.toUpperCase())}</button>)}</div></fieldset>
    <label className="mt-3 block text-[14px] font-semibold text-[#26476F]">Qu'est-ce qui te manque pour le vendre ?<textarea rows={3} maxLength={2000} value={texte} onChange={(e) => setTexte(e.target.value)} className={`${champ} mt-1.5`}/></label>
    <button className={`${boutonPrincipal} mt-3`} disabled={charge}>{charge && <Loader2 size={16} className="animate-spin"/>} Envoyer mon avis</button>
    {etat && <Note>{etat.t}</Note>}
  </form>;
}

// Le SaaS reste au membre : écrans, textes, données de ses clients, en un ZIP (aussi après une résiliation, pendant le délai de récupération)
function Exporter({ app, workspaceId }) {
  const [etat, setEtat] = useState("");
  const telecharger = async () => {
    setEtat("…");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/v/export`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${session?.access_token ?? ""}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY }, body: JSON.stringify({ workspace_id: workspaceId, app_id: app.id }) });
      if (!r.ok) { let m = "Le téléchargement a échoué. Réessaie."; try { m = (await r.json())?.error || m; } catch { /* corps binaire */ } throw new Error(m); }
      const url = URL.createObjectURL(await r.blob()), a = document.createElement("a");
      a.href = url; a.download = `${app.slug || "mon-saas"}.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      setEtat("");
    } catch (e) { setEtat(e?.message || "Le téléchargement a échoué. Réessaie."); }
  };
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8F0] px-4 py-3 sm:px-5">
    <p className="text-[13px] text-[#52647B]">Ton SaaS t'appartient : le code de ses écrans, ses textes, ses formules et les données de ton propre espace. Les espaces privés de tes clients n'y sont pas.</p>
    <button onClick={telecharger} disabled={etat === "…"} className="inline-flex items-center gap-2 rounded-lg border border-[#D5E3F2] bg-white px-3 py-2 text-[13px] font-semibold text-[#164781] disabled:opacity-50">{etat === "…" ? <Loader2 size={15} className="animate-spin"/> : <Download size={15}/>} Télécharger mon SaaS (ZIP)</button>
    {etat && etat !== "…" && <p className="w-full text-[13px] text-[#B42318]">{etat}</p>}
  </div>;
}

// Qui paie l'IA du SaaS : un volume compris, puis la clé du créateur (facturée à lui par Anthropic)
function AssistantIA({ reglage }) {
  const [e, setE] = useState(null), [cle, setCle] = useState(""), [note, setNote] = useState(null), [charge, setCharge] = useState(false);
  const lire = useCallback(() => reglage("ia-etat").then(setE, (x) => setNote({ ok: false, t: x?.message ?? "Indisponible pour le moment." })), [reglage]);
  useEffect(() => { lire(); }, [lire]);
  const enregistrer = async (valeur) => {
    setCharge(true); setNote(null);
    try { await reglage("ia-cle", { cle: valeur }); setCle(""); setNote({ ok: true, t: valeur ? "Clé vérifiée et branchée." : "Clé retirée." }); await lire(); }
    catch (x) { setNote({ ok: false, t: x?.message ?? "La clé n'a pas pu être enregistrée." }); }
    finally { setCharge(false); }
  };
  if (!e) return note ? <Note>{note.t}</Note> : <p className="flex items-center gap-2 text-[14px] text-[#7A8AA0]"><Loader2 size={16} className="animate-spin"/> Chargement…</p>;
  return <div>
    <p className="text-[16px] font-bold text-[#10243E]">{e.cle ? "Ton SaaS utilise ta clé" : `${e.mois} requête${e.mois > 1 ? "s" : ""} IA sur ${e.inclus} ce mois-ci`}</p>
    <p className="mt-1 text-[14px] leading-relaxed text-[#52647B]">{e.cle ? `Clé ${e.cle}. Anthropic te facture directement ce que tes clients consomment.` : `Ton abonnement comprend jusqu'à ${e.inclus} requêtes par mois, pour tous tes SaaS (moins si elles sont très longues) : assez pour tester et accueillir tes premiers clients. Au-delà, l'assistant s'arrête jusqu'au mois suivant. Avec ta propre clé Anthropic, il continue et tu paies ta consommation : prévois-la dans le prix de tes formules.`}</p>
    {!e.cle && e.alerte && <Note>{e.fini ? "Volume du mois atteint : l'assistant de tes SaaS est en pause. Branche ta clé pour le relancer tout de suite." : `Déjà ${e.part} % du volume compris utilisés. Branche ta clé avant la coupure pour que tes clients ne soient pas bloqués.`}</Note>}
    <form className="mt-4 flex flex-wrap gap-2" onSubmit={(x) => { x.preventDefault(); if (cle.trim()) enregistrer(cle.trim()); }}>
      <input type="password" autoComplete="off" aria-label="Clé Anthropic" placeholder="sk-ant-…" value={cle} onChange={(x) => setCle(x.target.value)} className={champ + " min-w-0 flex-1 basis-60"}/>
      <button className={boutonPrincipal} disabled={charge || !cle.trim()}>{charge ? <Loader2 size={16} className="animate-spin"/> : <Check size={16}/>} {e.cle ? "Remplacer la clé" : "Brancher ma clé"}</button>
      {e.cle && <button type="button" className={boutonSecondaire} disabled={charge} onClick={() => enregistrer("")}>Retirer</button>}
    </form>
    <p className="mt-2 text-[13px] text-[#52647B]">Crée-la sur <a className="text-[#1765E8] underline" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer">console.anthropic.com</a> et fixe-y une limite de dépense.</p>
    {note && <Note ok={note.ok}>{note.t}</Note>}
  </div>;
}

function Encaisser({ app, reglage, onChange }) {
  const pay = app.paiement ?? {};
  const [cle, setCle] = useState("");
  const [essai, setEssai] = useState(String(pay.essai_jours ?? 14)), [formule, setFormule] = useState(pay.essai_formule ?? ""), [fiches, setFiches] = useState(String(pay.essai_fiches || ""));
  const payantes = (app.spec?.formules ?? []).filter((f) => Number(f.prix) > 0);
  const [etat, setEtat] = useState(null);
  const [charge, setCharge] = useState("");
  const retour = retourStripe();
  const agir = async (quoi, extra, ok) => {
    setCharge(quoi); setEtat(null);
    try { const r = await reglage(quoi, extra); if (r?.url) { window.location.href = r.url; return; } setEtat({ ok: true, texte: ok }); setCle(""); onChange?.(); }
    catch (e) { setEtat({ ok: false, texte: e?.message ?? "Ça n'a pas marché, réessaie." }); }
    finally { setCharge(""); }
  };
  const branche = !!pay.actif;
  return <div>
    {retour === "ok" && <Note ok>Ton compte Stripe est connecté : les abonnements de tes clients arrivent directement chez toi.</Note>}
    {retour && retour !== "ok" && <Note>{retour === "annule" ? "Connexion à Stripe annulée." : "La connexion à Stripe n'a pas abouti. Réessaie ou colle ta clé ci-dessous."}</Note>}
    {branche ? <div className="rounded-xl bg-white p-4">
      <p className="flex items-center gap-2 text-[16px] font-bold text-[#167A3E]"><Check size={18}/> Encaissement actif{pay.compte ? ` · ${pay.compte}` : ""}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-[#52647B]">{pay.test ? "Mode test de Stripe : aucun vrai paiement n'est encaissé. Remplace par ta clé « live » pour vendre." : "Tes clients s'abonnent depuis ton SaaS et l'argent arrive sur ton compte Stripe."}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href="https://dashboard.stripe.com" target="_blank" rel="noopener noreferrer" className={boutonSecondaire}><ExternalLink size={16}/> Ouvrir mon Stripe</a>
        <button className={boutonSecondaire} disabled={!!charge} onClick={() => agir("paiement", { cle: "" }, "Stripe débranché : ton SaaS est gratuit pour tes clients.")}>Débrancher</button>
      </div>
    </div> : <div>
      <p className="text-[15px] leading-relaxed text-[#26476F]">Connecte ton compte Stripe : tes clients paient leur abonnement depuis ton SaaS, l'argent arrive directement chez toi. Tant que ce n'est pas fait, ton SaaS est gratuit pour eux.</p>
      <button className={`${boutonPrincipal} mt-3`} disabled={!!charge} onClick={() => agir("stripe-connect", {}, "")}>{charge === "stripe-connect" ? <Loader2 size={16} className="animate-spin"/> : <CreditCard size={16}/>} Connecter mon Stripe</button>
      <details className="mt-4 rounded-xl bg-white p-4">
        <summary className="cursor-pointer text-[14px] font-semibold text-[#164781]">Ou colle ta clé Stripe</summary>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[14px] text-[#52647B]">
          <li>Ouvre <a className="font-semibold text-[#1765E8] underline" href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer">dashboard.stripe.com/apikeys</a> (crée ton compte Stripe si tu n'en as pas).</li>
          <li>Copie ta clé secrète (elle commence par <code>sk_live_</code>).</li>
          <li>Colle-la ici. Elle est vérifiée chez Stripe et gardée sur nos serveurs, jamais affichée.</li>
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <input className={`${champ} min-w-[240px] flex-1`} type="password" autoComplete="off" placeholder="sk_live_…" value={cle} onChange={(e) => setCle(e.target.value)}/>
          <button className={boutonPrincipal} disabled={!cle.trim() || !!charge} onClick={() => agir("paiement", { cle: cle.trim(), actif: true }, "Clé vérifiée : l'encaissement est actif.")}>{charge === "paiement" ? <Loader2 size={16} className="animate-spin"/> : null} Brancher</button>
        </div>
      </details>
    </div>}
    <div className="mt-4 flex flex-wrap items-end gap-2">
      <label className="text-[14px] font-semibold text-[#26476F]">Essai gratuit pour tes clients (jours)
        <input className={`${champ} mt-1 block w-28`} type="number" min="0" max="60" value={essai} onChange={(e) => setEssai(e.target.value)}/></label>
      {Number(app.spec?.metier?.version) >= 3 && payantes.length > 1 && <>
        <label className="text-[14px] font-semibold text-[#26476F]">Fonctions offertes pendant l'essai
          <select className={`${champ} mt-1 block`} value={formule} onChange={(e) => setFormule(e.target.value)}><option value="">Formule du milieu (conseillé)</option>{payantes.map((f) => <option key={f.nom} value={f.nom}>{f.nom}</option>)}</select></label>
        <label className="text-[14px] font-semibold text-[#26476F]">Fiches par type pendant l'essai
          <input className={`${champ} mt-1 block w-44`} type="number" min="0" max="5000" placeholder="Automatique" value={fiches} onChange={(e) => setFiches(e.target.value)}/></label></>}
      <button className={boutonSecondaire} disabled={!!charge} onClick={() => agir("paiement", { essai_jours: Number(essai), essai_formule: formule, essai_fiches: Number(fiches) || 0 }, "Essai gratuit enregistré.")}>Enregistrer</button>
    </div>
    {etat && <Note ok={etat.ok}>{etat.texte}</Note>}
  </div>;
}

// Boucle d'amélioration : Bingoo lit les chiffres, nomme le principal frein, propose une action ; le créateur l'applique, puis on mesure
function Diagnostic({ reglage, onOnglet }) {
  const [d, setD] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const charger = useCallback(() => reglage("diagnostic").then(setD, () => setD({ erreur: true })), [reglage]);
  useEffect(() => { charger(); }, [charger]);
  if (!d || d.erreur) return null;
  const x = d.diagnostic, a = x.action;
  const agir = async () => {
    if (a.type === "aller") { onOnglet?.(a.onglet === "acquisition" ? "chiffres" : a.onglet); return; }
    setBusy(true); setMsg("");
    try { await reglage("diagnostic-appliquer", { action_id: a.id }); setMsg(a.type === "suivre" ? "Noté : Bingoo mesurera l'effet dans les prochaines semaines." : "Appliqué : Bingoo mesurera l'effet dans les prochaines semaines."); await charger(); }
    catch (e) { setMsg(e?.message || "Ça n'a pas abouti. Réessaie."); }
    finally { setBusy(false); }
  };
  return <div className="mb-4 space-y-3">
    <div className="rounded-xl border-2 border-[#1765E8] bg-[#F3F8FF] p-4">
      <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-[#1765E8]"><Lightbulb size={16}/> Diagnostic de la semaine</p>
      <p className="mt-1 text-[18px] font-bold text-[#10243E]">{x.titre}</p>
      <p className="mt-1 text-[14px] text-[#52647B]">{x.constat}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-[#26476F]">{x.recommandation}</p>
      {!(a.type === "aller" && !onOnglet) && <button onClick={agir} disabled={busy} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60">{busy && <Loader2 size={15} className="animate-spin"/>}{a.libelle}</button>}
      {msg && <p className="mt-2 text-[14px] text-[#167A3E]">{msg}</p>}
    </div>
    {d.historique?.length > 0 && <div className="rounded-xl bg-white p-4">
      <p className="text-[14px] font-semibold text-[#26476F]">Ce que tu as déjà essayé, avant / après</p>
      <ul className="mt-2 space-y-2">{d.historique.slice(0, 5).map((h) => <li key={h.id} className="rounded-lg bg-[#F8FAFD] p-3 text-[14px]">
        <p className="font-semibold text-[#10243E]">{h.action?.libelle} <span className="font-normal text-[#7A8AA0]">· le {new Date(h.applique_at).toLocaleDateString("fr-FR")}</span></p>
        {h.effet?.statut === "observe" ? <p className="mt-1 text-[#26476F]">Inscriptions : {h.effet.avant.inscriptions} → {h.effet.apres.inscriptions} · conversion {String(h.effet.avant.conversion).replace(".", ",")} % → {String(h.effet.apres.conversion).replace(".", ",")} % · nouveaux abonnements actifs {h.effet.avant.paiements} → {h.effet.apres.paiements}. Variation observée, pas une preuve de causalité.</p>
          : <p className="mt-1 text-[#7A8AA0]">{h.effet?.statut === "non_concluant" ? "Volumes insuffisants pour conclure sur les effets de cette action." : "Mesure en cours : comparaison sur deux semaines complètes de chaque côté."}</p>}
      </li>)}</ul>
    </div>}
  </div>;
}

export function Chiffres({ app, reglage, onOnglet }) {
  const [c, setC] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { let vivant = true; reglage("chiffres").then((r) => vivant && setC(r), (e) => vivant && setErr(e?.message ?? "Chiffres indisponibles")); return () => { vivant = false; }; }, [reglage]);
  if (err) return <Note>{err}</Note>;
  if (!c) return <p className="flex items-center gap-2 text-[14px] text-[#7A8AA0]"><Loader2 size={16} className="animate-spin"/> Chargement…</p>;
  const cartes = [
    ["Revenu mensuel", eur(c.mrr), "abonnements actifs"],
    ["Abonnés", c.abonnes, `${c.essais} en essai`],
    ["Comptes créés", c.comptes, `+${c.nouveaux_7j} sur 7 jours`],
    ["Visites", c.visites_30j, "sur 30 jours"],
  ];
  const max = Math.max(1, ...(c.jours ?? []).map((j) => j.vues));
  return <div>
    <Diagnostic reglage={reglage} onOnglet={onOnglet}/>
    {!app.paiement?.actif && <p className="mb-3 rounded-xl bg-[#FFF6E5] px-3 py-2 text-[14px] text-[#8A5A00]">Encaissement pas encore connecté : le revenu restera à 0 tant que Stripe n'est pas branché.</p>}
    {c.test?.actif && <p className="mb-3 rounded-xl bg-[#FFF6E5] px-3 py-2 text-[14px] text-[#8A5A00]"><b>Stripe en mode test.</b> {c.test.abonnes ? `${c.test.abonnes} abonnement${c.test.abonnes > 1 ? "s" : ""} fictif${c.test.abonnes > 1 ? "s" : ""} (${eur(c.test.mrr)} par mois) : aucun argent encaissé, rien n'est compté dans ton revenu.` : "Les paiements d'essai ne seront jamais comptés dans ton revenu."}</p>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cartes.map(([t, v, s]) => <div key={t} className="rounded-xl bg-white p-4">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-[#7A8AA0]">{t}</p><p className="mt-1 text-[24px] font-bold text-[#0B1B33]">{v}</p><p className="text-[13px] text-[#52647B]">{s}</p></div>)}</div>
    <div className="mt-3 rounded-xl bg-white p-4">
      <p className="text-[14px] font-semibold text-[#26476F]">Visites par jour (30 jours)</p>
      <div className="mt-3 flex h-24 items-end gap-[3px]" aria-label="Visites par jour">{(c.jours ?? []).map((j) => <div key={j.jour} title={`${j.jour} : ${j.vues}`} className="flex-1 rounded-t bg-[#1765E8]" style={{ height: `${Math.max(2, (j.vues / max) * 100)}%`, opacity: j.vues ? 1 : 0.2 }}/>)}</div>
      {!!c.sources?.length && <p className="mt-3 text-[13px] text-[#52647B]">D'où viennent tes visiteurs : {c.sources.map((s) => `${s.source} (${s.vues})`).join(" · ")}</p>}
    </div>
    {!!c.semaines?.length && <div className="mt-3 overflow-x-auto rounded-xl bg-white p-4">
      <p className="text-[14px] font-semibold text-[#26476F]">Semaine par semaine</p>
      <p className="text-[13px] text-[#7A8AA0]">Compare avec ton calendrier de tests : quel message a fait venir le plus d'inscrits ?</p>
      <table className="mt-3 w-full min-w-[420px] text-left text-[14px]">
        <thead><tr className="text-[12px] uppercase tracking-wide text-[#7A8AA0]"><th className="py-1.5 font-semibold">Semaine du</th><th className="py-1.5 font-semibold">Visiteurs</th><th className="py-1.5 font-semibold">Inscriptions</th><th className="py-1.5 font-semibold">Nouveaux abonnements actifs</th><th className="py-1.5 font-semibold">Visiteurs → inscrits</th></tr></thead>
        <tbody>{c.semaines.map((w, i) => <tr key={w.debut} className={`border-t border-[#EEF2F7] ${i === c.semaines.length - 1 ? "font-semibold text-[#0B1B33]" : "text-[#26476F]"}`}>
          <td className="py-2">{new Date(w.debut + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</td><td className="py-2">{w.visiteurs}</td><td className="py-2">{w.inscriptions}</td><td className="py-2">{w.paiements}</td>
          <td className="py-2">{w.visiteurs ? `${(Math.round((w.inscriptions / w.visiteurs) * 1000) / 10).toLocaleString("fr-FR")} %` : "—"}</td></tr>)}</tbody>
      </table>
    </div>}
  </div>;
}

function Prix({ app, reglage, onChange }) {
  const sp = app.spec ?? app.brouillon ?? {};
  const [formules, setFormules] = useState(() => (sp.formules ?? []).map((f) => ({ ...f, prix: String(f.prix ?? "") })));
  const [etat, setEtat] = useState(null);
  const [charge, setCharge] = useState(false);
  const maj = (i, k, v) => setFormules((fs) => fs.map((f, j) => j === i ? { ...f, [k]: v } : f));
  const enregistrer = async () => {
    setCharge(true); setEtat(null);
    try { await reglage("textes", { formules: formules.map((f) => ({ ...f, prix: Number(String(f.prix).replace(",", ".")) })) }); setEtat({ ok: true, texte: "Prix enregistrés : ils sont en ligne." }); onChange?.(); }
    catch (e) { setEtat({ ok: false, texte: e?.message ?? "Ça n'a pas marché, réessaie." }); }
    finally { setCharge(false); }
  };
  if (!formules.length) return <p className="text-[14px] text-[#52647B]">Ton SaaS n'a pas encore de formule. Demande à ton IA d'en ajouter.</p>;
  return <div>
    <div className="space-y-3">{formules.map((f, i) => <div key={i} className="grid gap-2 rounded-xl bg-white p-4 sm:grid-cols-[1fr_140px]">
      <label className="text-[13px] font-semibold text-[#52647B]">Nom de la formule<input className={`${champ} mt-1`} value={f.nom} maxLength={40} onChange={(e) => maj(i, "nom", e.target.value)}/></label>
      <label className="text-[13px] font-semibold text-[#52647B]">Prix par mois (€)<input className={`${champ} mt-1`} inputMode="decimal" value={f.prix} onChange={(e) => maj(i, "prix", e.target.value)}/></label>
    </div>)}</div>
    <button className={`${boutonPrincipal} mt-3`} disabled={charge} onClick={enregistrer}>{charge && <Loader2 size={16} className="animate-spin"/>} Enregistrer les prix</button>
    <p className="mt-2 text-[13px] text-[#7A8AA0]">Les nouveaux abonnés paient le nouveau prix. Les abonnements en cours ne changent pas.</p>
    {etat && <Note ok={etat.ok}>{etat.texte}</Note>}
  </div>;
}

function Legal({ app, reglage, onChange }) {
  const [v, setV] = useState(() => ({ ...((app.spec ?? app.brouillon ?? {}).legal ?? {}) }));
  const [etat, setEtat] = useState(null);
  const [charge, setCharge] = useState(false);
  const enregistrer = async () => {
    setCharge(true); setEtat(null);
    try { await reglage("legal", v); setEtat({ ok: true, texte: "Enregistré : tes mentions légales, CGV et politique de confidentialité sont à jour." }); onChange?.(); }
    catch (e) { setEtat({ ok: false, texte: e?.message ?? "Ça n'a pas marché, réessaie." }); }
    finally { setCharge(false); }
  };
  return <div>
    <p className="text-[14px] leading-relaxed text-[#52647B]">Obligatoire pour vendre en France. Bingoo remplit avec ces informations les mentions légales, les CGV et la politique de confidentialité de ton SaaS.</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">{CHAMPS_LEGAUX.map(([k, label, ph]) => <label key={k} className="text-[13px] font-semibold text-[#52647B]">{label}
      <input className={`${champ} mt-1`} placeholder={ph} value={v[k] ?? ""} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))}/></label>)}</div>
    <button className={`${boutonPrincipal} mt-3`} disabled={charge} onClick={enregistrer}>{charge && <Loader2 size={16} className="animate-spin"/>} Enregistrer</button>
    {etat && <Note ok={etat.ok}>{etat.texte}</Note>}
  </div>;
}
