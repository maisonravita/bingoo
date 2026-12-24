import { useCallback, useEffect, useState } from "react";
import { supabase, fn } from "../lib/supabase";
import { Badge, Button, Card, PageHead, Spinner } from "../components/ui";
import { cx } from "../lib/utils";

// Espace administrateur : une seule page. Aucune donnée n'est dans ce fichier : tout vient de fonctions SQL qui vérifient
// elles-mêmes que le compte est administrateur (public.is_admin). Masquer la page ne protège rien ; le serveur refuse.
const eur = (x) => `${Number(x ?? 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const quand = (d) => (d ? new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "jamais");
const jour = (d) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");
const OFFRE = { essai: "Gratuit", bingoo_premium: "Premium", bingoo_build: "Build (ancienne)", bingoo_pro: "Pro (ancienne)", fondateur: "Fondateur" };
const STATUT = { active: "actif", trialing: "essai", past_due: "paiement refusé", canceled: "résilié", incomplete: "paiement en attente", incomplete_expired: "paiement abandonné" };

const Titre = ({ children, droite }) => <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-semibold">{children}</h2>{droite && <p className="text-[13px] text-ink-soft">{droite}</p>}</div>;
const Chiffre = ({ label, valeur, detail, alerte }) => <div><p className="text-[13px] text-ink-soft">{label}</p><p className={cx("text-2xl font-bold tabular-nums", alerte && "text-bad")}>{valeur}</p>{detail && <p className="text-[12.5px] text-ink-soft">{detail}</p>}</div>;

function Depenses() {
  const [d, setD] = useState(null), [err, setErr] = useState(""), [occupe, setOccupe] = useState(false), [plafond, setPlafond] = useState(""), [recharge, setRecharge] = useState("");
  const charger = useCallback(() => supabase.rpc("admin_ia_credit").then(({ data, error }) => { if (error) setErr(error.message); else setD(data); }), []);
  useEffect(() => { charger(); const t = setInterval(charger, 60000); return () => clearInterval(t); }, [charger]);
  const appel = async (rpc, args) => { setOccupe(true); setErr(""); const { data, error } = await supabase.rpc(rpc, args); setOccupe(false); if (error) { setErr(error.message); return false; } setD(data); return true; };
  if (!d) return <Card className="p-5">{err ? <p role="alert" className="text-sm text-bad">{err}</p> : <Spinner />}</Card>;
  const b = d.budget_jour ?? {}, max = Number(b.plafond ?? d.plafond_jour ?? 5), auj = Number(d.aujourdhui ?? 0), restant = Number(d.restant_reel ?? 0), pause = max === 0 || auj >= max;
  const pct = max > 0 ? Math.min(100, Math.round((auj / max) * 100)) : 100;
  return (
    <Card className="p-5">
      <Titre droite="mis à jour chaque minute">Dépenses IA</Titre>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Chiffre label="Aujourd'hui" valeur={eur(auj)} detail={`sur ${eur(max)} autorisés${b.global != null ? `, ${eur(b.global)} au plus` : ""}`} alerte={pct >= 80} />
        <Chiffre label="État de l'IA" valeur={pause ? "En pause" : d.epuise ? "Crédit vide" : "Active"} detail={pause ? "plafond du jour atteint" : d.epuise ? "recharge Anthropic" : "tout fonctionne"} alerte={pause || d.epuise} />
        {d.recharge_auto && !d.epuise ? <Chiffre label="Crédit Anthropic" valeur="Automatique" detail="rechargé par ta carte, dans la limite du plafond du jour" /> : <Chiffre label="Crédit Anthropic (estimé)" valeur={d.epuise ? eur(0) : eur(Math.max(0, restant))} detail={`recharge du ${jour(d.depuis)}`} alerte={d.epuise || restant <= 1} />}
        <Chiffre label="Dépensé depuis la recharge" valeur={eur(d.depense_reelle)} detail={`sur ${eur(d.credit)}`} />
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper"><div className={cx("h-full rounded-full", pct >= 100 ? "bg-bad" : pct >= 80 ? "bg-warn" : "bg-good")} style={{ width: `${pct}%` }} /></div>
      <div className="mt-5 grid gap-5 border-t border-line pt-4 md:grid-cols-2">
        <form onSubmit={async (e) => { e.preventDefault(); if (await appel("admin_ia_plafond", { p_eur: Number(plafond) })) setPlafond(""); }}>
          <label className="text-sm font-medium" htmlFor="adm-plafond">Budget de base par jour (€)</label>
          <div className="mt-1 flex flex-wrap gap-2"><input id="adm-plafond" type="number" min="0" max="200" step="0.5" value={plafond} onChange={(e) => setPlafond(e.target.value)} placeholder={String(b.base ?? max)} className="w-28 rounded-lg border border-line px-3 py-2" />
            <Button disabled={occupe || plafond === "" || Number(plafond) < 0}>Enregistrer</Button>
            {max > 0 ? <Button type="button" variant="secondary" disabled={occupe} onClick={() => appel("admin_ia_plafond", { p_eur: 0 })}>Mettre l'IA en pause</Button> : <Button type="button" variant="secondary" disabled={occupe} onClick={() => appel("admin_ia_plafond", { p_eur: 5 })}>Reprendre à 5 €</Button>}</div>
          <p className="mt-1 text-[12.5px] text-ink-soft">{b.global != null && `Les ventes encaissées s'y ajoutent : ${eur(b.caisse)} disponibles (${eur(b.net)} nets reçus depuis l'ouverture). `}Au plafond, toute l'IA s'arrête jusqu'à minuit UTC. Aucun projet n'est perdu. Tu reçois un e-mail à 80 % puis à l'arrêt.</p>
        </form>
        <form onSubmit={async (e) => { e.preventDefault(); if (await appel("admin_ia_recharge", { p_montant: Number(recharge) })) setRecharge(""); }}>
          <label className="text-sm font-medium" htmlFor="adm-recharge">J'ai rechargé : solde Anthropic actuel (€)</label>
          <div className="mt-1 flex flex-wrap gap-2"><input id="adm-recharge" type="number" min="1" step="0.01" value={recharge} onChange={(e) => setRecharge(e.target.value)} placeholder="Ex. 20" className="w-28 rounded-lg border border-line px-3 py-2" /><Button disabled={occupe || !(Number(recharge) > 0)}>Enregistrer</Button></div>
          <p className="mt-1 text-[12.5px] text-ink-soft">Ne paie rien : ce montant sert au compteur et relance les constructions en pause.</p>
        </form>
      </div>
      {(d.par_fonction ?? []).length > 0 && <details className="mt-4"><summary className="cursor-pointer text-sm font-medium">Ce qui coûte le plus depuis la recharge</summary><ul className="mt-2 space-y-1 text-sm">{d.par_fonction.map((x) => <li key={x.fonction} className="flex justify-between gap-3"><span className="min-w-0 truncate text-ink-soft">{x.fonction} · {x.appels} appels</span><span className="tabular-nums">{eur(x.eur)}</span></li>)}</ul></details>}
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
    </Card>
  );
}

const etatConstruction = (c) => c.statut === "en_cours" ? (c.erreur ? ["En pause", "warn"] : ["En cours", "accent"]) : c.demandee ? ["Reprise demandée", "accent"] : c.statut === "erreur" ? (c.alerte ? ["À reprendre", "bad"] : ["Reprise automatique", "warn"]) : c.statut === "arrete" ? ["Arrêtée", "muted"] : c.a_valider ? ["À valider par le membre", "good"] : c.public ? ["En ligne", "good"] : ["Terminée", "good"];
function Constructions({ liste, bloques, recharger }) {
  const [occupe, setOccupe] = useState(""), [err, setErr] = useState("");
  const agir = async (c, action) => { setOccupe(c.id); setErr(""); const { error } = await supabase.rpc("admin_construction", { p_job: c.id, p_action: action }); if (error) setErr(error.message); await recharger(); setOccupe(""); };
  return (
    <Card className="p-5">
      <Titre droite="2 reprises automatiques, puis alerte">Constructions</Titre>
      {bloques.length > 0 && <ul className="mt-3 space-y-1.5 rounded-xl bg-paper p-3 text-sm">{bloques.map((b, i) => <li key={i}><b>{b.email}</b> · {b.texte || "doit choisir un projet"}</li>)}</ul>}
      {!liste.length ? <p className="mt-2 text-sm text-ink-soft">Aucune construction.</p> : <ul className="mt-2 divide-y divide-line">{liste.map((c) => { const [t, ton] = etatConstruction(c); return (
        <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
          <div className="min-w-0 flex-1 basis-60"><p className="font-semibold">{c.nom ?? "Projet"} <Badge tone={ton}>{t}</Badge></p><p className="break-all text-ink-soft">{c.email} · {quand(c.maj)}{c.reprises ? ` · ${c.reprises} reprise${c.reprises > 1 ? "s" : ""}` : ""}</p>{c.erreur && <p className="mt-1 text-[13px]">{c.erreur}</p>}</div>
          <div className="flex gap-2">
            {(c.statut === "erreur" || c.statut === "arrete" || (c.statut === "en_cours" && c.erreur)) && !c.demandee && <Button disabled={!!occupe} onClick={() => agir(c, "relancer")}>Relancer</Button>}
            {c.statut === "en_cours" && <Button variant="secondary" disabled={!!occupe} onClick={() => agir(c, "arreter")}>Arrêter</Button>}
          </div>
        </li>); })}</ul>}
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
    </Card>
  );
}

const MODES = { ouvert: ["Ouvert à tous les Premium", "warn"], beta: ["Bêta privée", "good"], pause: ["Tout est en pause", "bad"] };
// Ouverture progressive : la liste des membres invités, l'arrêt d'urgence, ce que chaque construction a coûté et ce qu'ils en pensent
function Beta() {
  const [d, setD] = useState(null), [err, setErr] = useState(""), [emails, setEmails] = useState(""), [occupe, setOccupe] = useState(false);
  const recevoir = ({ data, error }) => { if (error) setErr(error.message); else { setErr(""); setD(data); setEmails(data.emails); } };
  useEffect(() => { supabase.rpc("admin_beta").then(recevoir); }, []);
  const regler = async (mode) => { setOccupe(true); recevoir(await supabase.rpc("admin_beta_regler", { p_mode: mode, p_emails: emails })); setOccupe(false); };
  if (!d) return <Card className="p-5">{err ? <p role="alert" className="text-sm text-bad">{err}</p> : <Spinner />}</Card>;
  const couts = d.constructions.map((c) => Number(c.cout)).filter((x) => x > 0), finies = d.constructions.filter((c) => c.statut !== "en_cours"), ok = finies.filter((c) => c.livrable), notes = d.avis.map((a) => Number(a.note));
  const moyenne = (xs) => xs.reduce((t, x) => t + x, 0) / xs.length;
  return (
    <Card className="p-5">
      <Titre droite={<Badge tone={(MODES[d.mode] ?? MODES.pause)[1]}>{(MODES[d.mode] ?? MODES.pause)[0]}</Badge>}>Qui peut construire</Titre>
      <label className="mt-4 block text-sm font-medium" htmlFor="adm-beta">Membres invités (une adresse par ligne)</label>
      <textarea id="adm-beta" rows={4} value={emails} onChange={(e) => setEmails(e.target.value)} className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm" />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button disabled={occupe} onClick={() => regler("beta")}>{d.mode === "beta" ? "Enregistrer la liste" : "Ouvrir la bêta privée"}</Button>
        {d.mode !== "pause" && <Button variant="secondary" disabled={occupe} onClick={() => regler("pause")}>Suspendre toutes les constructions</Button>}
        {d.mode !== "ouvert" && <Button variant="secondary" disabled={occupe} onClick={() => { if (window.confirm("Ouvrir la construction à tous les abonnés Premium ?")) regler("ouvert"); }}>Ouvrir à tous</Button>}
      </div>
      <p className="mt-2 text-[12.5px] text-ink-soft">En bêta, seuls ces membres peuvent prendre Premium et construire, avec le nouveau moteur. En pause, rien ne démarre ni n'avance, et chaque projet reprend à la réouverture.</p>
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 lg:grid-cols-4">
        <Chiffre label="Livrées" valeur={finies.length ? `${ok.length} sur ${finies.length}` : "0"} detail="nouveau moteur" alerte={finies.length > 0 && ok.length < finies.length} />
        <Chiffre label="Coût moyen" valeur={couts.length ? eur(moyenne(couts)) : "à venir"} detail="par construction" />
        <Chiffre label="La plus chère" valeur={couts.length ? eur(Math.max(...couts)) : "à venir"} detail="plafond 1,50 €" />
        <Chiffre label="Note des membres" valeur={notes.length ? `${moyenne(notes).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} sur 5` : "à venir"} detail={`${notes.length} avis`} />
      </div>
      {d.constructions.length > 0 && <ul className="mt-4 divide-y divide-line border-t border-line text-sm">{d.constructions.map((c) => <li key={c.id} className="flex flex-wrap justify-between gap-x-4 py-2"><span className="min-w-0 break-words"><b>{c.nom ?? "Projet"}</b> <span className="text-ink-soft">{c.email} · {quand(c.cree)}</span></span><span className="tabular-nums">{c.livrable ? "Livrable" : c.statut === "en_cours" ? "En cours" : "Retenue"} · {c.cout == null ? "coût inconnu" : eur(c.cout)} · {c.minutes} min</span></li>)}</ul>}
      {d.avis.length > 0 && <ul className="mt-4 divide-y divide-line border-t border-line text-sm">{d.avis.map((a, i) => <li key={i} className="py-2"><b>{a.note} sur 5</b>{a.paierait && ` · le vendrait : ${a.paierait}`} <span className="text-ink-soft">{a.email} · {quand(a.at)}</span>{a.texte && <p className="mt-0.5 whitespace-pre-line break-words">{a.texte}</p>}</li>)}</ul>}
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
    </Card>
  );
}

const marge = (m, s) => Number(s?.encaisse ?? 0) - Number(s?.frais ?? 0) - Number(m.cout ?? 0) - Number(m.cout_saas ?? 0);

// Marge du mois : argent réellement encaissé chez Stripe, moins ses frais, moins l'IA mesurée (la sienne et celle de ses SaaS)
function Marges({ liste }) {
  const [s, setS] = useState(null), [err, setErr] = useState("");
  useEffect(() => { fn("v/admin-marges", {}).then((r) => { setS(r); setErr(""); }, (e) => setErr(e?.message ?? "Stripe ne répond pas.")); }, [liste]);
  const vus = liste.filter((m) => m.payant || s?.espaces?.[m.id]);
  const total = vus.reduce((t, m) => { const x = s?.espaces?.[m.id]; return { e: t.e + Number(x?.encaisse ?? 0), f: t.f + Number(x?.frais ?? 0), i: t.i + Number(m.cout ?? 0) + Number(m.cout_saas ?? 0) }; }, { e: 0, f: 0, i: 0 });
  return (
    <Card className="p-5">
      <Titre droite="ce mois-ci">Marge par abonné</Titre>
      {err ? <p role="alert" className="mt-2 text-sm text-bad">{err}</p> : !s ? <Spinner /> : <>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4"><Chiffre label="Encaissé" valeur={eur(total.e)} detail="remboursements déduits" /><Chiffre label="Frais Stripe" valeur={eur(total.f)} /><Chiffre label="IA des abonnés" valeur={eur(total.i)} /><Chiffre label="Marge" valeur={eur(total.e - total.f - total.i)} alerte={total.e - total.f - total.i < 0} /></div>
        {!vus.length ? <p className="mt-3 text-sm text-ink-soft">Aucun abonné ce mois-ci.</p> : <ul className="mt-4 divide-y divide-line border-t border-line">{vus.map((m) => { const x = s.espaces[m.id], r = marge(m, x); return (
          <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
            <div className="min-w-0"><p className="break-all font-semibold">{m.email}</p><p className="text-ink-soft">Encaissé {eur(x?.encaisse)} · frais {eur(x?.frais)} · IA Bingoo {eur(m.cout)} · IA de ses SaaS {eur(m.cout_saas)}</p></div>
            <p className={cx("font-bold tabular-nums", r < 0 && "text-bad")}>{eur(r)}</p>
          </li>); })}</ul>}
        {!s.complet && <p className="mt-2 text-[13px] text-bad">Plus de 2 000 mouvements ce mois-ci : le total est partiel.</p>}
        <p className="mt-3 text-[13px] text-ink-soft">Non déduits : TVA si tu y es soumis, Vercel, Supabase et l'IA des comptes gratuits.</p></>}
    </Card>
  );
}

function Membres({ liste }) {
  const [q, setQ] = useState(""), [payants, setPayants] = useState(false);
  const vus = liste.filter((m) => (!payants || m.payant) && (!q || `${m.email} ${m.projet ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <Card className="p-5">
      <Titre droite={`${liste.filter((m) => m.payant).length} abonnement(s) Stripe · ${liste.length} membre(s)`}>Membres et abonnements</Titre>
      <div className="mt-3 flex flex-wrap items-center gap-3"><input aria-label="Chercher un membre" value={q} onChange={(e) => setQ(e.target.value)} placeholder="E-mail ou projet" className="w-full rounded-lg border border-line px-3 py-2 text-sm sm:w-64" /><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={payants} onChange={(e) => setPayants(e.target.checked)} /> Abonnés seulement</label></div>
      {!vus.length ? <p className="mt-3 text-sm text-ink-soft">Aucun membre trouvé.</p> : <ul className="mt-2 divide-y divide-line">{vus.map((m) => (
        <li key={m.id} className="grid gap-x-4 gap-y-1 py-3 text-sm md:grid-cols-[1.4fr_1fr_1.4fr]">
          <div className="min-w-0"><p className="break-all font-semibold">{m.email}</p><p className="text-ink-soft">{m.projet || "Pas encore de projet"} · vu {quand(m.vu)}</p></div>
          <div><Badge tone={m.statut === "past_due" ? "bad" : m.payant ? "good" : "muted"}>{OFFRE[m.plan] ?? m.plan}{m.payant && m.statut !== "active" ? ` · ${STATUT[m.statut] ?? m.statut}` : ""}</Badge>{m.payant && <p className="mt-1 text-ink-soft">période jusqu'au {jour(m.fin)}</p>}</div>
          <p className="text-ink-soft">Ce mois : <b className="tabular-nums text-ink">{eur(m.cout)}</b> d'IA · {m.constructions} construction{m.constructions > 1 ? "s" : ""} · {m.videos} vidéo{m.videos > 1 ? "s" : ""} · {m.en_ligne} SaaS en ligne</p>
        </li>))}</ul>}
      <p className="mt-3 text-[13px] text-ink-soft">Remboursement, facture ou carte : dans <a className="underline" href="https://dashboard.stripe.com/customers" target="_blank" rel="noreferrer">Stripe</a>, en cherchant l'e-mail du membre. Un abonnement à 0 € (code promo) compte ici.</p>
    </Card>
  );
}

function Alertes({ alertes, incidents, recharger }) {
  const traiter = async (id) => { await supabase.rpc("admin_alerte_traitee", { p_id: id }); recharger(); };
  return (
    <Card className="p-5">
      <Titre>Alertes et incidents</Titre>
      {!alertes.length && !incidents.length && <p className="mt-2 text-sm text-good">Rien à signaler.</p>}
      {incidents.length > 0 && <ul className="mt-3 space-y-1.5 text-sm">{incidents.map((x, i) => <li key={i} className="flex gap-2"><span aria-hidden="true" className="text-bad">●</span><span className="min-w-0 break-words">{x}</span></li>)}</ul>}
      {alertes.length > 0 && <ul className="mt-3 max-h-[420px] divide-y divide-line overflow-y-auto border-t border-line">{alertes.map((a) => <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"><div className="min-w-0 flex-1 basis-56"><p className="break-words">{a.texte}</p><p className="text-[12.5px] text-ink-soft">{quand(a.at)}</p></div><Button variant="secondary" onClick={() => traiter(a.id)}>Traité</Button></li>)}</ul>}
    </Card>
  );
}

function Sauvegarde({ s, base, journal }) {
  const age = s ? (Date.now() - new Date(s.at).getTime()) / 86400000 : null;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <Titre>Sauvegardes</Titre>
        {!s ? <p className="mt-2 text-sm text-ink-soft">Aucun état enregistré : il arrive à la prochaine sauvegarde (dimanche, ou à la main dans GitHub).</p> : <ul className="mt-3 space-y-2 text-sm">
          <li>{s.verifiee ? <Badge tone="good">Restauration vérifiée</Badge> : <Badge tone="bad">Restauration non vérifiée</Badge>} {quand(s.at)}{age > 8 ? <b className="text-bad"> · en retard</b> : null}</li>
          <li>{s.tables ?? 0} tables et {Number(s.lignes ?? 0).toLocaleString("fr-FR")} lignes restaurées · {(Number(s.octets ?? 0) / 1e6).toFixed(1).replace(".", ",")} Mo chiffrés</li>
          <li>{s.comptes ? "Comptes de connexion inclus" : <b className="text-bad">Comptes de connexion absents : SUPABASE_DB_URL est à mettre à jour dans GitHub</b>}</li>
          <li>{s.lieu === "r2" ? "Copie hors de Supabase (Cloudflare R2)" : <b className="text-bad">Copie dans Supabase seulement : accès Cloudflare R2 à ajouter dans GitHub</b>}</li>
        </ul>}
        <p className="mt-3 text-[13px] text-ink-soft">Base : {base} Mo sur 500 (offre gratuite Supabase).</p>
      </Card>
      <Card className="p-5"><Titre>Journal des actions</Titre>{!journal.length ? <p className="mt-2 text-sm text-ink-soft">Aucune action pour l'instant.</p> : <ul className="mt-2 space-y-1.5 text-sm">{journal.map((j, i) => <li key={i}><span className="text-ink-soft">{quand(j.at)}</span> · {j.action} · <span className="break-all">{j.detail}</span></li>)}</ul>}</Card>
    </div>
  );
}

export default function Admin() {
  const [d, setD] = useState(null), [err, setErr] = useState("");
  const charger = useCallback(async () => { const { data, error } = await supabase.rpc("admin_tableau"); if (error) setErr(error.message); else { setErr(""); setD(data); } }, []);
  useEffect(() => { charger(); }, [charger]);
  if (err && !d) return <Card className="p-6"><p className="font-semibold">Accès refusé</p><p className="mt-1 text-sm text-ink-soft">{err}</p></Card>;
  if (!d) return <Spinner />;
  return (
    <div className="space-y-5">
      <PageHead title="Administration" sub={`Tout Bingoo en une page · ${quand(d.at)}`}><Button onClick={charger}>Actualiser</Button></PageHead>
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
      <Beta />
      <Depenses />
      <Constructions liste={d.constructions ?? []} bloques={d.bloques ?? []} recharger={charger} />
      <Marges liste={d.membres ?? []} />
      <Membres liste={d.membres ?? []} />
      <Alertes alertes={d.alertes ?? []} incidents={d.incidents ?? []} recharger={charger} />
      <Sauvegarde s={d.sauvegarde} base={d.base_mo} journal={d.journal ?? []} />
    </div>
  );
}
