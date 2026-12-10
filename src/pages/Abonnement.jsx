import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { Badge, Button, Card, useToast } from "../components/ui";
import { cx } from "../lib/utils";
import { SubNav } from "../components/SubNav";
import { modeExplorer } from "../lib/mode";
import mascotte from "../assets/mascotte-blanche.png";

// Prix affiché à la française : 19,99 € ; un prix rond reste rond (29 €)
const eur = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));
const FEATURES = {
  explorer: ["Tes SaaS en tendance débloqués, avec leurs vrais revenus", "Leur visibilité, leur pub et leurs canaux", "Ton plan sur 30 jours", "Ton plan pour tes 10 premiers clients, avec des établissements à contacter", "L'étape du jour chaque matin par e-mail", "Toute la base SaaS et 10 SaaS suivis"],
  explorer_pro: ["Tout Trouver", "3 SaaS construits par mois, à ton nom (30 modifications)", "En ligne, branché à ton Stripe", "SaaS et catégories suivis sans limite", "Les SaaS à vendre et à racheter", "1 000 réponses de l'assistant intégré de tes SaaS par mois"],
  lancer_pro: ["Tout Lancer", "Ton nom de domaine, sans le badge « Built by Bingoo! » ni le « Fait avec Bingoo! » des vidéos", "100 modifications par mois dans l'atelier (au lieu de 30)", "1 000 réponses de l'assistant intégré de ton SaaS par mois", "Tes 10 premiers clients en 7 jours compris"],
  business: ["Tout Lancer", "10 SaaS construits par mois (100 modifications)", "3 000 réponses de l'assistant intégré de tes SaaS par mois", "3 utilisateurs", "Export CSV des listes", "Support prioritaire"],
};
const VEILLE = ["explorer", "explorer_pro", "lancer_pro", "business"];
const CONTACT = "bingoo@maisonravita.fr";
// Page Tarifs (30 nov. 2026, référence choisie par Jean) : noir profond, ruban de lumière bleue, cartes en verre
const VERRE = "relative overflow-hidden rounded-[34px] border border-white/15 bg-[linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.015))] backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,.12)]";
const LUEUR = "border-[#BFE3FF]/60 shadow-[0_0_0_1px_rgba(160,210,255,.25),0_0_42px_rgba(90,170,255,.35),inset_0_0_36px_rgba(140,200,255,.18)]";
const BOUTON = "mt-6 w-full rounded-full bg-white px-5 py-3 text-[15px] font-medium text-black transition hover:bg-white/85 disabled:opacity-50";
// Affichées tout de suite au chargement, remplacées par celles du serveur dès qu'elles arrivent (mêmes prix, mêmes clés)
// Formules qui ne sont plus vendues mais qu'un code promo ou un ancien abonnement peut donner (3 déc. 2026 : un compte
// « Lancer à plusieurs » obtenu par code promo voyait « Ta formule : Aucune »)
const NOMS_FORMULE = { business: "Lancer à plusieurs", site: "Site", video: "Vidéo", explorer: "Trouver", explorer_pro: "Essentiel", lancer_pro: "Pro" };
const PLANS_DEFAUT = [
  { key: "explorer_pro", label: "Essentiel", price: 14.99, periodes: [{ key: "mois", parMois: 14.99, inclus: ["1 site ou SaaS en ligne, à ton nom", "Comptes clients et paiements sur ton Stripe", "1 000 crédits d'usage par mois : 30 modifications et 5 vidéos", "Ton plan pour tes 10 premiers clients", "L'assistant intégré de ton site ou SaaS"] }, { key: "an", total: 99.9 }] },
  { key: "lancer_pro", label: "Pro", price: 39.99, periodes: [{ key: "mois", parMois: 39.99, inclus: ["Jusqu'à 3 sites ou SaaS en ligne", "Sur ton nom de domaine", "Sans le badge « Built by Bingoo! » ni le « Fait avec Bingoo! » des vidéos", "4 250 crédits d'usage par mois : 100 modifications, 20 vidéos et 750 crédits en plus", "1 000 réponses de l'assistant intégré par mois"] }, { key: "an", total: 249.9 }] },
];
const Coche = () => <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/[.12]"><svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>;

/** Prospects contactés ce mois-ci : le quota de la formule, le report, les recharges, et le bouton +100. */
function Quota({ q, pack, payments, busy, onBuy }) {
  if (!q || q.total == null) return null;
  const pct = Math.min(100, Math.round((q.used / Math.max(1, q.total)) * 100));
  return (
    <Card id="quota" className={cx("p-5 sm:p-6 mb-6 scroll-mt-6", q.left <= 0 && "!border-accent ring-1 ring-accent")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold">Prospects contactés ce mois-ci</p><p className="text-sm tnum"><b>{q.used.toLocaleString("fr-FR")}</b> <span className="text-ink-soft">sur {q.total.toLocaleString("fr-FR")}</span></p></div>
      <div className="mt-3 h-2.5 rounded-full bg-paper overflow-hidden"><div className={cx("h-full rounded-full transition-all", pct >= 100 ? "bg-bad" : pct >= 80 ? "bg-warn" : "bg-accent")} style={{ width: `${pct}%` }} /></div>
      <p className="text-[13px] text-ink-soft mt-2">{q.base.toLocaleString("fr-FR")} inclus dans ta formule{q.report ? `, ${q.report} reportés du mois dernier` : ""}{q.recharge ? `, ${q.recharge} rechargés` : ""}. Un prospect contacté = un premier e-mail parti ; les relances ne comptent pas. Remise à zéro le {new Date(q.reset).toLocaleDateString("fr-FR")}.</p>
      {pack && <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant={q.left <= 0 ? "accent" : "default"} disabled={!payments || !!busy} loading={busy === pack.key} onClick={() => onBuy(pack.key)}>+100 prospects pour {pack.price} € HT</Button>
        <span className="text-[12.5px] text-ink-faint">{payments ? "Paiement unique, valable ce mois-ci." : "Les recharges ouvrent avec les abonnements."}</span>
      </div>}
    </Card>
  );
}
/** Garantie premier mois remboursé, mois offerts, et lien de parrainage. */
function Garantie({ g }) {
  const toast = useToast();
  if (!g?.garantie) return null;
  const G = g.garantie, lien = g.code ? `${window.location.origin}/?parrain=${g.code}` : "";
  const pct = G.requis ? Math.min(100, Math.round(((G.envoyes ?? 0) / G.requis) * 100)) : 0;
  const offerts = (g.perks ?? []).filter((p) => p.type === "mois_offert" || p.type === "remboursement");
  return (
    <div className="grid md:grid-cols-2 gap-4 mb-6">
      <Card className="p-5 sm:p-6">
        <p className="font-semibold">Premier mois remboursé</p>
        <p className="text-sm text-ink-soft mt-1">{G.message}</p>
        {G.etat === "en_cours" && <>
          <div className="mt-3 h-2 rounded-full bg-paper overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
          <p className="text-[12.5px] text-ink-faint mt-1.5 tnum">{G.envoyes} / {G.requis} premiers messages · {G.rdv} rendez-vous · {G.positives ?? 0} réponse{(G.positives ?? 0) > 1 ? "s" : ""} positive{(G.positives ?? 0) > 1 ? "s" : ""}</p>
        </>}
        {offerts.length > 0 && <ul className="mt-3 space-y-1 text-sm">{offerts.map((p) => <li key={p.at + p.raison}><b>{p.type === "remboursement" ? "Premier mois remboursé" : "1 mois offert"}</b> <span className="text-ink-soft">· {p.detail}{p.applique ? (p.type === "remboursement" ? " · remboursé" : " · appliqué") : p.type === "remboursement" ? " · remboursement en cours" : " · sera déduit de ta prochaine facture"}</span></li>)}</ul>}
      </Card>
      <Card className="p-5 sm:p-6">
        <p className="font-semibold">Parraine un dirigeant</p>
        <p className="text-sm text-ink-soft mt-1">Quand il s'abonne, vous gagnez chacun un mois offert.{g.filleuls ? ` ${g.filleuls} inscrit${g.filleuls > 1 ? "s" : ""} grâce à toi.` : ""}</p>
        {lien && <div className="mt-3 flex gap-2">
          <input readOnly value={lien} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-sm" aria-label="Ton lien de parrainage" />
          <Button onClick={async () => { try { await navigator.clipboard.writeText(lien); toast("Lien copié", "good"); } catch { toast("Sélectionne le lien pour le copier"); } }}>Copier</Button>
        </div>}
      </Card>
    </div>
  );
}
const STATUS = { active: ["Actif", "good"], trialing: ["Essai", "accent"], past_due: ["Paiement en retard", "bad"], unpaid: ["Impayé", "bad"], canceled: ["Arrêté", "bad"], incomplete: ["En attente", "warn"] };

const FEAT = { "explorer/lecture": "Lecture des fiches SaaS", "explorer/histoire": "Histoires des SaaS", "explorer/recherche": "Recherche intelligente", "explorer/clients": "Qui démarcher", "explorer/lancer": "Projets de ta version", "explorer/construire": "Construction de tes SaaS", "explorer/modifier": "Modifications de tes SaaS", "k/analyze": "Analyse de ton entreprise", "r/spy-cron": "Espion (veille de nuit)", "espion/rapport": "Espion : rapports complets", "espion/publicites": "Espion : publicités", "espion/decouverte": "Espion : nouveaux concurrents", "espion/besoins": "Espion : besoins publics", "m/autopilot": "Mission : rédaction et relances", "m/cron": "Mission : pilote automatique", "r/radar-scan": "Radar", "r/radar-cron": "Radar (chaque matin)", "a/chat": "Vos salariés (questions)", "m/prepare": "Radar : contacts préparés", "k/draft": "Rédaction des e-mails", "k/linkedin": "LinkedIn", "r/radar-run": "Radar", "m/step": "Mission", "a/turn": "Vos salariés (questions)" };
/** Consommation IA du mois : ce que l'équipe IA a utilisé, et ce qui se passe quand le plafond approche. */
function AiGauge({ ai, saas }) {
  const pct = Math.min(100, Math.round((Number(ai.spent) / Math.max(1, Number(ai.budget))) * 100));
  const extra = Number(ai.balance ?? 0), paused = pct >= 100 && extra <= 0;
  return (
    <Card className="p-5 sm:p-6 mb-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold">{saas ? "Utilisation ce mois-ci" : "Travail de ton équipe Bingoo! ce mois-ci"}</p><p className="text-sm text-ink-soft tnum">{pct} % de l'enveloppe incluse</p></div>
      <div className="mt-3 h-2.5 rounded-full bg-paper overflow-hidden"><div className={cx("h-full rounded-full transition-all", pct >= 100 ? "bg-bad" : pct >= 80 ? "bg-warn" : "bg-accent")} style={{ width: `${pct}%` }} /></div>
      {Object.keys(ai.by ?? {}).length > 0 && <p className="text-[12.5px] text-ink-faint mt-2">{Object.entries(ai.by).slice(0, 5).map(([k]) => FEAT[k] ?? (k.startsWith("app/") ? "Assistant intégré de tes SaaS" : k.startsWith("explorer/") ? "Bingoo!" : "Autres tâches")).filter((x, i, a) => a.indexOf(x) === i).join(" · ")}</p>}
      {extra > 0 && <p className="text-sm mt-3"><b>Crédits achetés disponibles :</b> {Math.round((extra / Math.max(0.01, Number(ai.budget))) * 100)} % d'enveloppe en plus, utilisée seulement une fois l'enveloppe du mois finie. Elle ne périme pas.</p>}
      <p className={cx("text-sm mt-3", paused ? "text-bad font-medium" : "text-ink-soft")}>{paused ? (saas ? "Bingoo! est en pause jusqu'au 1er du mois : l'enveloppe est utilisée. Tes SaaS en ligne continuent de tourner. Achète des crédits pour la relancer tout de suite." : "Ton équipe Bingoo! est en pause jusqu'au 1er du mois : l'enveloppe est utilisée. Les réponses de tes prospects restent traitées. Achète des crédits pour la relancer tout de suite.") : pct >= 100 ? "L'enveloppe du mois est utilisée : ton équipe continue grâce à tes crédits achetés." : pct >= 60 ? (saas ? "Quand l'enveloppe est finie, Bingoo! s'arrête jusqu'au 1er du mois, sauf crédits achetés. Tes SaaS en ligne continuent de tourner." : "Au-delà de 60 %, la veille de nuit passe en mode économe pour garder l'essentiel (missions, réponses) jusqu'à la fin du mois.") : (saas ? "Tout fonctionne à plein régime." : "Tout fonctionne à plein régime. Les réponses de tes prospects sont toujours traitées, quoi qu'il arrive.")}</p>
    </Card>
  );
}

/** Acheter des crédits : paiement unique, quand l'enveloppe du mois ne suffit pas. */
// Ce que paie un pack de crédits côté Bingoo! (une construction de SaaS coûte environ 1 € d'IA)
const TRAVAIL_SAAS = { s: "environ 3 SaaS construits de plus", m: "environ 8 SaaS construits de plus", l: "environ 17 SaaS construits de plus" };
function Credits({ ai, packs, busy, onBuy, saas }) {
  if (!packs.length) return null;
  const pct = ai ? Math.round((Number(ai.spent) / Math.max(1, Number(ai.budget))) * 100) : 0;
  const paused = ai && pct >= 100 && Number(ai.balance ?? 0) <= 0;
  return (
    <Card id="credits" className={cx("p-5 sm:p-6 mb-6 scroll-mt-6", paused && "!border-accent ring-1 ring-accent")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold text-lg">Acheter des crédits</p>
        {ai && <p className="text-sm text-ink-soft">Crédits achetés disponibles : <b className="text-ink">{Number(ai.balance ?? 0) > 0 ? "oui" : "aucun"}</b></p>}
      </div>
      <p className="text-sm text-ink-soft mt-1">{paused ? "Ton équipe Bingoo! est en pause : achète des crédits pour la relancer tout de suite." : "Pour en faire plus que ce qui est inclus dans ta formule ce mois-ci."}</p>
      <div className="mt-4 grid sm:grid-cols-3 gap-3">
        {packs.map((p) => (
          <div key={p.key} className={cx("rounded-2xl border p-4 flex flex-col", p.key === "m" ? "border-accent bg-accent-soft/30" : "border-line bg-white")}>
            <div className="flex items-center justify-between"><span className="font-semibold">{p.label.replace("Recharge", "Crédits")}</span>{p.key === "m" && <Badge tone="accent">Le plus pris</Badge>}</div>
            <p className="mt-2"><span className="font-serif text-4xl tnum">{p.price} €</span><span className="text-ink-soft text-sm"> HT</span></p>
            <p className="text-[13px] text-ink-soft mt-1 flex-1">{saas ? `${TRAVAIL_SAAS[p.key] ?? p.work}, ou l'équivalent en modifications et lectures de fiches.` : `${p.work}, ou l'équivalent en recherches et analyses.`}</p>
            <Button className="mt-3 w-full" variant={p.key === "m" ? "accent" : "default"} disabled={!!busy} loading={busy === p.key} onClick={() => onBuy(p.key)}>Acheter</Button>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-ink-faint mt-3">Paiement unique, sans abonnement, facture fournie. Les crédits ne périment pas : ils servent seulement une fois l'enveloppe du mois utilisée.</p>
    </Card>
  );
}

// Crédits Bingoo! : une modification en plus, une vidéo en plus, un autre site ou SaaS
const ACTIONS_CREDITS = [["Une modification en plus", "modification", "au-delà de celles du mois"], ["Une vidéo en plus", "video", "au-delà de celles du mois"], ["10 retouches en plus", "retouches", "texte, image, couleur, au-delà des comprises"], ["Un autre site", "site", "au-delà de ceux compris"], ["Un autre SaaS", "saas", "au-delà de ceux compris"]];
// Ce que l'abonné a utilisé ce mois-ci, face aux limites de sa formule
const LIGNES_MOIS = [["construire", "Constructions de SaaS", "Reconstruire ou repartir de zéro"], ["modifier", "Modifications dans l'Atelier", "Au-delà : 25 crédits la modification"], ["videos", "Vidéos motion design", "Au-delà : 50 crédits la vidéo"], ["retouches", "Retouches directes", "Texte, image, couleur, police · au-delà : 25 crédits les 10"], ["tiktok", "Recherches TikTok", "Vidéos et comptes à étudier"], ["pareil", "Scripts « Faire pareil »", "Une vidéo TikTok adaptée à ton SaaS"], ["scripts", "Lots de 10 scripts vidéo", "Prêts à tourner, 40 par mois"]];
function MoisEnCours({ l }) {
  if (!l?.mois) return null;
  const ia = l.ia ?? { pct: 0 };
  const repart = new Date(l.repart).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  return (
    <div className={VERRE + " p-6 sm:p-8 mb-6"}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[22px] font-medium tracking-[-.02em]">Ton mois</p>
        <p className="text-sm text-white/55">Tout repart à zéro le {repart}</p>
      </div>
      <div className="mt-4 grid sm:grid-cols-2 gap-x-8 gap-y-4">
        {LIGNES_MOIS.map(([k, t, sous]) => {
          const m = l.mois?.[k] ?? { utilise: 0, max: 0 };
          const pct = m.max ? Math.min(100, Math.round((m.utilise / m.max) * 100)) : 100;
          return (
            <div key={k}>
              <div className="flex items-baseline justify-between gap-2"><p className="text-[14px] font-medium">{t}</p><p className="text-[13px] tnum"><b>{m.utilise}</b><span className="text-white/45"> / {m.max || "—"}</span></p></div>
              <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className={cx("h-full rounded-full", pct >= 100 ? "bg-red-400" : pct >= 80 ? "bg-amber-400" : "bg-[#7CC4FF]")} style={{ width: `${m.max ? pct : 0}%` }} /></div>
              <p className="mt-1 text-[12px] text-white/45">{m.max ? sous : "Pas compris dans ta formule"}</p>
            </div>
          );
        })}
      </div>
      {/* 4 déc. 2026 : l'enveloppe IA d'un compte gratuit (0,04 €) est pleine dès la 1re construction : la ligne faisait croire à un blocage */}
      {!["essai", "explorer", "", null, undefined].includes(l.plan) && <div className="mt-5 border-t border-white/10 pt-3 flex items-center gap-3">
        <p className="text-[13px] text-white/55 flex-1">Utilisation ce mois-ci</p>
        <div className="w-40 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className={cx("h-full rounded-full", ia.pct >= 90 ? "bg-red-400" : ia.pct >= 70 ? "bg-amber-400" : "bg-[#7CC4FF]")} style={{ width: `${ia.pct}%` }} /></div>
        <p className="text-[13px] tnum w-10 text-right">{ia.pct} %</p>
      </div>}
    </div>
  );
}

function CreditsBingoo({ c, packs, busy, onBuy, payments, gratuit }) {
  if (!packs.length) return null;
  // 4 déc. 2026 (Jean) : recharges réservées aux abonnés, comme chez Lovable et Bolt
  if (gratuit) return (
    <section id="credits" className="mt-20 scroll-mt-6">
      <p className="text-[13px] text-white/50">Au-delà de ton mois</p><h2 className="mt-1 text-[34px] sm:text-[44px] font-medium leading-none tracking-[-.04em]">Les crédits</h2>
      <p className="mt-4 max-w-[640px] text-[14px] text-white/60">Chaque formule donne des crédits d'usage chaque mois (1 000 avec Essentiel, 4 250 avec Pro). Quand tu as tout utilisé, tu recharges : 500 crédits pour 9,99 €, 1 500 pour 24,99 €, 3 750 pour 49,99 €. Les recharges sont réservées aux abonnés : choisis d'abord ta formule.</p>
    </section>
  );
  return (
    <section id="credits" className="mt-20 scroll-mt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[13px] text-white/50">Au-delà de ton mois</p><h2 className="mt-1 text-[34px] sm:text-[44px] font-medium leading-none tracking-[-.04em]">Tes crédits</h2></div>
        <p className="rounded-full border border-white/15 bg-white/[.05] px-4 py-2 text-sm text-white/60 backdrop-blur-xl">Solde : <b className="text-white tnum">{c ? `${c.solde} crédit${c.solde > 1 ? "s" : ""}` : "…"}</b></p>
      </div>
      <div className="mt-6 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {ACTIONS_CREDITS.map(([l, k, sous]) => (
          <div key={k} className="rounded-2xl border border-white/10 bg-white/[.03] px-4 py-3 backdrop-blur-xl">
            <p className="text-[13.5px] font-medium">{l}</p>
            <p className="mt-0.5 text-[12.5px] text-white/50"><b className="text-white">{c?.couts?.[k] ?? { modification: 25, video: 50, site: 750, saas: 1500, retouches: 25 }[k]} crédit{["modification", "retouches"].includes(k) ? "" : "s"}</b> · {sous}</p>
          </div>))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {packs.map((p) => { const vedette = p.key === "c60"; return (
          <div key={p.key} className={cx(VERRE, "flex flex-col p-6", vedette && LUEUR)}>
            <div className="flex items-center justify-between"><span className="text-[19px] font-medium">{p.label}</span>{vedette && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-semibold text-[#9FD3FF]">Le plus pris</span>}</div>
            <p className="mt-3"><span className="text-[44px] font-medium leading-none tracking-[-.04em] tnum">{eur(p.price)} €</span><span className="text-white/45 text-sm"> HT</span></p>
            <p className="mt-3 flex-1 text-[13px] text-white/55">Par exemple {p.work}.</p>
            <button disabled={!!busy || !payments} onClick={() => onBuy(p.key)} className={BOUTON}>{busy === p.key ? "…" : "Acheter"}</button>
          </div>); })}
      </div>
      <p className="mt-4 text-[12px] text-white/40">Paiement unique, facture fournie. Tes crédits ne périment pas tant que ton abonnement est actif. Une action qui échoue te rend ses crédits.</p>
      {c?.mouvements?.length > 0 && (
        <details className="mt-3 text-[13px]"><summary className="cursor-pointer text-white/50">Historique</summary>
          <ul className="mt-2 space-y-1">{c.mouvements.map((m, i) => <li key={i} className="flex justify-between gap-3"><span>{m.motif} <span className="text-white/35">· {new Date(m.at).toLocaleDateString("fr-FR")}</span></span><b className={cx("tnum", m.delta > 0 ? "text-[#8BE28B]" : "")}>{m.delta > 0 ? "+" : ""}{m.delta}</b></li>)}</ul>
        </details>
      )}
    </section>
  );
}

/** Arrêter l'abonnement : la raison, puis une pause, une formule moins chère ou un mois à moitié prix, puis l'arrêt si besoin. */
function Arret({ ws, etat, onChange }) {
  const toast = useToast();
  const [ouvert, setOuvert] = useState(false), [etape, setEtape] = useState(1), [raison, setRaison] = useState(""), [precision, setPrecision] = useState(""), [busy, setBusy] = useState(null);
  if (!etat) return null;
  const jour = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  const agir = async (action, extra = {}) => {
    setBusy(action + (extra.mois ?? ""));
    try { const r = await fn("abonnement-arret", { workspace_id: ws.id, action, raison, precision, ...extra }); toast(r.message, "good"); setOuvert(false); setEtape(1); onChange(); }
    catch (e) { toast(e.message, "bad"); }
    setBusy(null);
  };
  if (etat.arret_prevu) return (
    <Card className="p-5 sm:p-6 mb-6 flex flex-wrap items-center gap-4 border-warn/40">
      <p className="flex-1 min-w-[220px] text-sm"><b>Ton abonnement s'arrête le {jour(etat.fin)}.</b> D'ici là, tout reste ouvert. Ensuite, tes sites passeront hors ligne (rien n'est effacé pendant 90 jours).</p>
      <Button variant="accent" loading={busy === "reprendre"} onClick={() => agir("reprendre")}>Continuer mon abonnement</Button>
    </Card>);
  if (etat.en_pause) return (
    <Card className="p-5 sm:p-6 mb-6 flex flex-wrap items-center gap-4">
      <p className="flex-1 min-w-[220px] text-sm"><b>Abonnement en pause{etat.reprise ? ` jusqu'au ${jour(etat.reprise)}` : ""}.</b> Rien n'est prélevé et tes sites restent en ligne.</p>
      <Button loading={busy === "reprendre"} onClick={() => agir("reprendre")}>Reprendre dès maintenant</Button>
    </Card>);
  const offres = [
    etat.pause_possible && { cle: "pause1", titre: "Faire une pause d'1 mois", texte: "Rien n'est prélevé pendant 1 mois. Tes sites restent en ligne.", fait: () => agir("pause", { mois: 1 }), b: "pause1" },
    etat.pause_possible && { cle: "pause2", titre: "Faire une pause de 2 mois", texte: "Idéal si tu manques de temps en ce moment.", fait: () => agir("pause", { mois: 2 }), b: "pause2" },
    etat.reduire_possible && { cle: "reduire", titre: "Passer à Essentiel (14,99 € par mois)", texte: "Ton site reste en ligne, avec 30 modifications et 5 vidéos par mois.", fait: () => agir("reduire"), b: "reduire" },
    etat.remise_possible && { cle: "remise", titre: "Ton prochain mois à moitié prix", texte: "On t'offre 50 % sur ta prochaine échéance, pour te laisser le temps d'en profiter.", fait: () => agir("remise"), b: "remise" },
  ].filter(Boolean);
  return (<>
    <p className="mb-6 text-center"><button className="text-[13px] text-ink-faint underline hover:text-ink" onClick={() => { setOuvert(true); setEtape(1); }}>Arrêter mon abonnement</button></p>
    {ouvert && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setOuvert(false)}>
      <div className="w-full max-w-[480px] rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        {etape === 1 && <>
          <h2 className="text-lg font-semibold">Pourquoi veux-tu arrêter ?</h2>
          <p className="text-sm text-ink-soft mt-1">Ta réponse nous aide à améliorer Bingoo!.</p>
          <div className="mt-4 grid gap-2">{Object.entries(etat.raisons).map(([k, v]) => <label key={k} className={cx("flex items-center gap-3 rounded-xl border px-4 py-3 text-sm cursor-pointer", raison === k ? "border-ink bg-paper" : "border-line")}><input type="radio" name="raison" checked={raison === k} onChange={() => setRaison(k)} />{v}</label>)}</div>
          <textarea className="mt-3 w-full rounded-xl border border-line p-3 text-sm" rows={2} placeholder="Tu veux en dire plus ? (facultatif)" value={precision} onChange={(e) => setPrecision(e.target.value)} />
          <div className="mt-4 flex justify-end gap-2"><Button onClick={() => setOuvert(false)}>Annuler</Button><Button variant="accent" disabled={!raison} onClick={() => setEtape(offres.length ? 2 : 3)}>Continuer</Button></div>
        </>}
        {etape === 2 && <>
          <h2 className="text-lg font-semibold">Avant de partir, une autre solution ?</h2>
          <div className="mt-4 grid gap-2">{offres.map((o) => <div key={o.cle} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3"><div className="flex-1"><p className="text-sm font-semibold">{o.titre}</p><p className="text-[13px] text-ink-soft">{o.texte}</p></div><Button variant="accent" loading={busy === o.b} onClick={o.fait}>Choisir</Button></div>)}</div>
          <div className="mt-4 flex justify-between gap-2"><Button onClick={() => setEtape(1)}>Retour</Button><button className="text-[13px] text-ink-faint underline" onClick={() => setEtape(3)}>Non merci, je veux arrêter</button></div>
        </>}
        {etape === 3 && <>
          <h2 className="text-lg font-semibold">Confirmer l'arrêt</h2>
          <p className="text-sm text-ink-soft mt-2">Ton abonnement s'arrêtera le <b>{etat.fin ? jour(etat.fin) : "jour de ta prochaine échéance"}</b>. Tu gardes tout jusque-là. Ensuite, tes sites passeront hors ligne ; rien n'est effacé pendant 90 jours, tu peux revenir quand tu veux.</p>
          <div className="mt-5 flex justify-end gap-2"><Button onClick={() => setOuvert(false)}>Je garde mon abonnement</Button><Button loading={busy === "arreter"} onClick={() => agir("arreter")}>Arrêter</Button></div>
        </>}
      </div>
    </div>}
  </>);
}

export default function Abonnement() {
  const { ws, reload } = useWs();
  const toast = useToast();
  const loc = useLocation();
  const [plans, setPlans] = useState([]);
  const [packs, setPacks] = useState([]);
  const [cPacks, setCPacks] = useState([]);
  const [credits, setCredits] = useState(null);
  const chargerCredits = () => fn("r/credits", { workspace_id: ws.id }).then(setCredits).catch(() => {});
  useEffect(() => { chargerCredits(); }, [ws.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [lim, setLim] = useState(null);
  useEffect(() => { fn("r/limites", { workspace_id: ws.id }).then(setLim).catch(() => {}); }, [ws.id]);
  const [pPack, setPPack] = useState(null);
  const [demarrage, setDemarrage] = useState(null);
  const [quota, setQuota] = useState(null);
  useEffect(() => { fn("quota", { workspace_id: ws.id }).then(setQuota).catch(() => {}); }, [ws.id]);
  const [gar, setGar] = useState(null);
  useEffect(() => { fn("garantie", { workspace_id: ws.id }).then(setGar).catch(() => {}); }, [ws.id]);
  const [busy, setBusy] = useState(null);
  const [arret, setArret] = useState(null);
  const chargerArret = () => { if (ws.stripe_subscription && ["active", "trialing", "past_due"].includes(ws.plan_status) && ws.plan !== "fondateur") fn("abonnement-arret", { workspace_id: ws.id, action: "infos" }).then(setArret).catch(() => {}); };
  useEffect(chargerArret, [ws.id, ws.stripe_subscription]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ai, setAi] = useState(null);
  const [yearly, setYearly] = useState(false);
  useEffect(() => { supabase.rpc("ai_month", { p_ws: ws.id }).then(({ data }) => setAi(data ?? null)); }, [ws.id]);
  const [payments, setPayments] = useState(true);
  const [fond, setFond] = useState(null), [charge, setCharge] = useState(false);
  useEffect(() => { fn("plans").then((r) => { setFond(r.fondateur ?? null); setPlans(r.plans ?? []); setPacks(r.packs ?? []); setCPacks(r.credit_packs ?? []); setPPack(r.prospect_pack ?? null); setDemarrage(r.demarrage ?? null); setPayments(r.payments !== false); }).catch(() => {}).finally(() => setCharge(true)); }, []);
  useEffect(() => {
    const q = new URLSearchParams(loc.search);
    if (q.get("paiement") === "ok") { toast("Paiement confirmé, merci ! Ton abonnement s'active dans quelques secondes.", "good"); setTimeout(reload, 4000); }
    if (q.get("paiement") === "annule") toast("Paiement annulé : rien n'a été prélevé.");
    if (q.get("recharge") === "ok") { toast("Crédits payés, merci ! Ils sont ajoutés dans quelques secondes et ton équipe Bingoo! repart.", "good"); setTimeout(() => supabase.rpc("ai_month", { p_ws: ws.id }).then(({ data }) => setAi(data ?? null)), 5000); }
    if (q.get("recharge") === "prospects") { toast("Recharge payée, merci ! 100 prospects de plus ce mois-ci.", "good"); setTimeout(() => fn("quota", { workspace_id: ws.id }).then(setQuota).catch(() => {}), 5000); }
    if (q.get("recharge") === "credits") { toast("Crédits payés, merci ! Ils arrivent sur ton solde dans quelques secondes.", "good"); setTimeout(chargerCredits, 4000); }
    if (q.get("recharge") === "annule") toast("Achat annulé : rien n'a été prélevé.");
    if (loc.hash.includes("credits") || q.get("credits")) setTimeout(() => document.getElementById("credits")?.scrollIntoView({ behavior: "smooth" }), 400);
  }, [loc.search]);

  const go = async (route, plan, pack, periode) => {
    setBusy(periode ?? plan ?? pack ?? route);
    try {
      let retour = ""; try { retour = route === "billing-checkout" ? (sessionStorage.getItem("bingoo-page-avant-paiement") ?? "") : ""; } catch { /* rien */ }
      // Après paiement, reprendre exactement là où le client travaillait (Studio, création, projet…).
      // Ne jamais renvoyer vers Tarifs simplement parce que la page d'origine était Revelation.
      if (!/^\/[A-Za-z0-9/_-]{1,120}$/.test(retour) || retour.startsWith("/abonnement")) retour = "";
      const r = await fn(route, { workspace_id: ws.id, plan, yearly, pack, periode, retour });
      // Changement de formule sur place (Lancer → Lancer Pro) : pas de page de paiement, la différence est facturée au prorata
      if (r?.change) { toast("C'est fait : ta formule est changée."); setTimeout(() => window.location.reload(), 900); return; }
      window.location.href = r.url;
    }
    catch (e) { toast(e.message, "bad"); setBusy(null); }
  };

  const goPack = async (choix) => {
    setBusy("pack-" + choix);
    try { const r = await fn("billing-demarrage", { workspace_id: ws.id, choix }); window.location.href = r.url; }
    catch (e) { toast(e.message, "bad"); setBusy(null); }
  };
  // Arrivée depuis l'atelier (« Passer à Lancer Pro ») : on amène directement à l'offre
  useEffect(() => { if (loc.hash === "#lancer-pro" && plans.length) setTimeout(() => document.getElementById("lancer-pro")?.scrollIntoView({ behavior: "smooth", block: "center" }), 200); }, [loc.hash, plans.length]);
  // Arrivée depuis « Lancer celui-ci » : on ouvre directement le paiement de la formule demandée
  const formule = new URLSearchParams(loc.search).get("formule");
  const periodeVoulue = new URLSearchParams(loc.search).get("periode");
  useEffect(() => { if (formule && periodeVoulue && payments && plans.some((p) => p.key === formule) && !["active", "trialing"].includes(ws.plan_status)) go("billing-checkout", formule, undefined, periodeVoulue); }, [formule, periodeVoulue, payments, plans.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const saas = modeExplorer(ws) || ws.plan === "fondateur";
  const daysLeft = ws.trial_ends ? Math.ceil((new Date(ws.trial_ends) - new Date()) / 864e5) : null;
  const [label, tone] = ws.plan === "essai" ? [saas ? "Verrouillé" : daysLeft > 0 ? `Aperçu : ${daysLeft} jour${daysLeft > 1 ? "s" : ""} restant${daysLeft > 1 ? "s" : ""}` : (payments ? "Essai terminé" : "Accès de lancement"), daysLeft > 0 || !payments ? "accent" : "bad"] : STATUS[ws.plan_status] ?? [ws.plan_status, "muted"];

  const aboActif = ws.plan === "fondateur" || (!!ws.stripe_subscription && ["active", "trialing", "past_due"].includes(ws.plan_status));
  const actifSub = ws.stripe_subscription && ["active", "trialing", "past_due"].includes(ws.plan_status);
  const finPack = ws.pack_ends && !ws.stripe_subscription ? new Date(ws.pack_ends) : null;
  const sous = { explorer_pro: "Ton site ou ton SaaS, à ton nom", lancer_pro: "Pour aller plus loin : 3 projets, ton domaine" };
  const formules = ["explorer_pro", "lancer_pro"].map((k) => (plans.length ? plans : PLANS_DEFAUT).find((p) => p.key === k)).filter(Boolean);
  const pack = demarrage ?? (charge ? null : { price: 9.99 });
  const avecPack = !actifSub; // la carte Démarrage gratuite (4 déc. 2026) occupe la 1re colonne
  const blocsSuivi = (<>
    {!saas && <Quota q={quota} pack={pPack} payments={payments} busy={busy} onBuy={(k) => go("billing-recharge", undefined, k)} />}
    {!saas && <Garantie g={gar} />}
    {saas ? <MoisEnCours l={lim} /> : ai && <AiGauge ai={ai} saas={saas} />}
    {saas ? <CreditsBingoo c={credits} packs={cPacks} payments={payments} busy={busy} gratuit={["essai", "explorer", "", null, undefined].includes(ws.plan)} onBuy={(k) => go("billing-recharge", undefined, k)} />
      : <Credits saas={saas} ai={ai} packs={packs.filter((p) => !p.prospects)} busy={busy} onBuy={(k) => go("billing-recharge", undefined, k)} />}
  </>);
  return (
    <div>
      <SubNav section="reglages" />
      <div className="relative isolate -mx-4 overflow-hidden rounded-none bg-[#030303] px-5 pb-16 pt-10 text-white sm:mx-0 sm:rounded-[36px] sm:px-10 lg:px-14">
        {/* Le ruban de lumière (rendu 3D) et le grand mot derrière les cartes */}
        <img src="/accueil/tarifs-ruban.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute -right-[18%] top-[6%] -z-10 w-[120%] max-w-none select-none opacity-90 sm:-right-[8%] sm:w-[95%]" style={{ maskImage: "radial-gradient(75% 70% at 55% 45%, #000 55%, transparent 100%)", WebkitMaskImage: "radial-gradient(75% 70% at 55% 45%, #000 55%, transparent 100%)" }} />
        <p aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[70px] -z-10 -translate-x-1/2 select-none whitespace-nowrap text-[120px] font-bold leading-none tracking-[-.06em] text-transparent sm:top-[40px] sm:text-[230px]" style={{ backgroundImage: "linear-gradient(180deg,rgba(60,120,255,.55),rgba(40,90,200,.08))", WebkitBackgroundClip: "text", backgroundClip: "text" }}>Tarifs</p>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[13px] text-white/50">Abonnement</p>
            <h1 className="mt-2"><img src={mascotte} alt="Bingoo!" className="h-[64px] w-auto sm:h-[80px]" draggable={false} /></h1>
            <p className="mt-3 max-w-[420px] text-[14.5px] text-white/60">Sans engagement : tu changes de formule ou tu arrêtes quand tu veux.</p>
          </div>
          {/* Ta formule, en une pilule */}
          <div className="flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/[.05] p-1.5 pl-5 backdrop-blur-xl">
            <span className="text-[13px] text-white/55">Ta formule</span>
            <b className="text-[14px] font-medium">{ws.plan === "fondateur" ? "Fondateur (offerte)" : plans.find((p) => p.key === ws.plan)?.label ?? NOMS_FORMULE[ws.plan] ?? "Aucune"}{finPack && ws.plan !== "essai" ? " · offerte" : ""}</b>
            <span className={cx("rounded-full px-2.5 py-1 text-[11.5px] font-semibold", tone === "bad" ? "bg-red-500/15 text-red-300" : tone === "good" ? "bg-emerald-400/15 text-emerald-300" : "bg-[#6FB6FF]/15 text-[#A9D6FF]")}>{label}</span>
            {ws.period_end && ws.plan !== "essai" && !finPack && <span className="text-[12.5px] text-white/45">échéance le {new Date(ws.period_end).toLocaleDateString("fr-FR")}</span>}
            {finPack && ws.plan !== "essai" && <span className="text-[12.5px] text-white/45">jusqu'au {finPack.toLocaleDateString("fr-FR")}</span>}
            {ws.stripe_customer && <button onClick={() => go("billing-portal")} className="rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-black hover:bg-white/85">{busy === "billing-portal" ? "…" : "Factures et carte"}</button>}
          </div>
        </div>

        {!payments && <div className={VERRE + " mt-8 p-5"}><p className="font-medium">Les abonnements ouvrent très bientôt</p><p className="mt-1 text-sm text-white/55">Tu seras prévenu par e-mail dès l'ouverture : tes projets se débloqueront dès ton paiement.</p></div>}
        {arret && (arret.arret_prevu || arret.en_pause) && <div className="mt-8 rounded-[24px] bg-white text-ink p-1"><Arret ws={ws} etat={arret} onChange={() => { chargerArret(); reload(); }} /></div>}

        {/* Les formules */}
        <div className={cx("mt-16 grid gap-5 sm:mt-24", avecPack ? "lg:grid-cols-3" : "mx-auto max-w-[860px] sm:grid-cols-2")}>
          {!actifSub && <DemarrageGratuit actuel={ws.plan === "essai"} />}
          {formules.map((p) => {
            const per = p.periodes?.find((x) => x.key === "mois") ?? p.periodes?.[0], an = p.periodes?.find((x) => x.key === "an");
            const actif = ws.plan === p.key && actifSub;
            const pro = p.key === "lancer_pro", annuel = yearly && an;
            return (
              <div key={p.key} id={pro ? "lancer-pro" : undefined} className={cx(VERRE, "flex flex-col p-7 sm:p-8", pro && LUEUR)}>
                <div className="flex items-start justify-between gap-2"><p className="text-[26px] font-normal leading-none tracking-[-.02em]">{p.label}</p>{pro && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-semibold text-[#9FD3FF]">3 projets : 13,33 € chacun</span>}</div>
                <p className="mt-3 flex flex-wrap items-baseline gap-x-1.5 whitespace-nowrap"><span className="text-[42px] font-medium leading-none tracking-[-.05em] tnum 2xl:text-[54px]">{eur(annuel ? an.total : per?.parMois ?? p.price)} €</span><span className="text-[20px] text-white/55">{annuel ? "/an" : "/mois"}</span></p>
                <p className="mt-2 text-[13px] text-white/50">{annuel ? <>HT, soit <b className="text-white/80">2 mois offerts</b></> : an ? <>HT · ou {eur(an.total)} € par an, 2 mois offerts</> : "HT"}</p>
                <p className="mt-4 text-[13.5px] leading-snug text-white/70">{sous[p.key]}.</p>
                <ul className="mt-6 flex-1 space-y-3.5">{(per?.inclus ?? []).map((x) => <li key={x} className="flex items-center gap-3 text-[13.5px] text-white/85"><Coche />{x}</li>)}</ul>
                {actif ? <span className="mt-6 rounded-full border border-emerald-300/40 bg-emerald-400/10 px-5 py-3 text-center text-[14px] font-medium text-emerald-200">Ta formule actuelle</span>
                  : <button disabled={!!busy || !payments || !charge} onClick={() => go("billing-checkout", p.key, undefined, annuel ? "an" : "mois")} className={BOUTON}>{busy === p.key || busy === (annuel ? "an" : "mois") ? "…" : `Choisir ${p.label}`}</button>}
              </div>
            );
          })}
        </div>

        {/* Mensuel / annuel */}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button role="switch" aria-checked={yearly} onClick={() => setYearly(!yearly)} className={cx("relative h-[34px] w-[62px] rounded-full border transition", yearly ? "border-white bg-white" : "border-white/30 bg-white/10")}>
            <span className={cx("absolute top-1/2 h-[26px] w-[26px] -translate-y-1/2 rounded-full transition-all", yearly ? "left-[31px] bg-black" : "left-[3px] bg-white")} />
          </button>
          <span className="text-[18px] text-white/85">{yearly ? "À l'année : 2 mois offerts" : "Au mois"}</span>
        </div>
        <p className="mt-6 max-w-[860px] text-[12.5px] text-white/40">En payant, tu acceptes les <a href="#/conditions" className="underline hover:text-white">conditions générales</a> et tu demandes l'accès immédiat. Particulier : tu peux te rétracter sous 14 jours, seul le temps déjà utilisé est retenu.</p>

        <div className="mt-16">{blocsSuivi}</div>

        {/* Sur devis */}
        <div className={VERRE + " mt-16 flex flex-wrap items-center justify-between gap-5 p-7 sm:p-8"}>
          <div><p className="text-[22px] font-medium tracking-[-.02em]">Plusieurs projets, une équipe, un incubateur ?</p><p className="mt-1 text-[14px] text-white/55">Formule sur devis : utilisateurs et projets sur mesure, accompagnement au lancement.</p></div>
          <a href={`mailto:${CONTACT}?subject=${encodeURIComponent("Bingoo! Entreprise : demande de devis")}`} className="rounded-full border border-white/30 px-5 py-2.5 text-[14px] font-medium hover:bg-white hover:text-black">Nous écrire</a>
        </div>
        {arret && !arret.arret_prevu && !arret.en_pause && <div className="mt-8"><Arret ws={ws} etat={arret} onChange={() => { chargerArret(); reload(); }} /></div>}
        <CodePromo ws={ws} onOk={reload} />
        <p className="mt-6 text-[12px] text-white/35">Paiement sécurisé par Stripe. Facture avec TVA envoyée chaque mois. Code promo accepté à l'étape de paiement.</p>
      </div>
    </div>
  );
}

/** Démarrage gratuit (4 déc. 2026, Jean) : 0 €, un projet de base, comme sur l'accueil (remplace le pack à 9,99 €) */
function DemarrageGratuit({ actuel }) {
  const nav = useNavigate();
  return (
    <div className={cx(VERRE, "flex flex-col p-7 sm:p-8")}>
      <p className="text-[26px] font-normal leading-none tracking-[-.02em]">Démarrage</p>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-1.5 whitespace-nowrap"><span className="text-[42px] font-medium leading-none tracking-[-.05em] tnum 2xl:text-[54px]">0 €</span><span className="text-[20px] text-white/55">gratuit</span></p>
      <p className="mt-2 text-[13px] text-white/50">Sans carte bancaire</p>
      <p className="mt-4 text-[13.5px] leading-snug text-white/70">Ton projet de base, pour démarrer. Tu passes à Essentiel ou Pro quand tu veux aller plus loin.</p>
      <ul className="mt-5 flex-1 space-y-3.5">{["1 site à partir d'un modèle, à ton nom et à ta couleur", "Tu le modifies toi-même dans l'atelier", "Avec le badge « Built by Bingoo! »"].map((x) => <li key={x} className="flex items-center gap-3 text-[13.5px] text-white/85"><Coche />{x}</li>)}</ul>
      <button disabled={actuel} onClick={() => nav("/explorer/idee")} className={BOUTON}>{actuel ? "Ta formule actuelle" : "Commencer gratuitement"}</button>
    </div>
  );
}
/** Le pack de démarrage, en première carte : une seule fois, puis le choix du projet (plus affiché depuis le 4 déc. 2026) */
function PackCarte({ demarrage, finPack, busy, payments, onGo }) {
  const [choix, setChoix] = useState("site");
  const OPTIONS = [["site", "Un site", ["Ton site en ligne 1 mois", "30 modifications", "5 vidéos motion design"]], ["explorer_pro", "Un SaaS", ["Ton SaaS ou ton appli en ligne 1 mois", "30 modifications", "5 vidéos motion design"]], ["video", "Des vidéos", ["10 vidéos motion design", "À tes couleurs", "Sans abonnement"]]];
  const o = OPTIONS.find((x) => x[0] === choix);
  return (
    <div className={cx(VERRE, "flex flex-col p-7 sm:p-8")}>
      <p className="text-[26px] font-normal leading-none tracking-[-.02em]">Démarrage</p>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-1.5 whitespace-nowrap"><span className="text-[42px] font-medium leading-none tracking-[-.05em] tnum 2xl:text-[54px]">{eur(demarrage.price)} €</span><span className="text-[20px] text-white/55">une fois</span></p>
      <p className="mt-2 text-[13px] text-white/50">HT, sans engagement</p>
      <p className="mt-4 text-[13.5px] leading-snug text-white/70">Tu essaies un mois, puis tu choisis ton abonnement pour garder ton projet en ligne.</p>
      <div className="mt-5 flex rounded-full border border-white/15 bg-white/[.04] p-1">{OPTIONS.map(([k, t]) => <button key={k} onClick={() => setChoix(k)} className={cx("flex-1 rounded-full px-2 py-1.5 text-[12.5px] font-medium transition", choix === k ? "bg-white text-black" : "text-white/60 hover:text-white")}>{t}</button>)}</div>
      <ul className="mt-5 flex-1 space-y-3.5">{o[2].map((x) => <li key={x} className="flex items-center gap-3 text-[13.5px] text-white/85"><Coche />{x}</li>)}</ul>
      {finPack && <p className="mt-4 text-[12.5px] text-white/55">Ton mois de démarrage va jusqu'au {finPack.toLocaleDateString("fr-FR")}.</p>}
      <button disabled={!!busy || !payments} onClick={() => onGo(choix)} className={BOUTON}>{busy === "pack-" + choix ? "…" : `Commencer pour ${eur(demarrage.price)} €`}</button>
    </div>
  );
}

// « J'ai un code promo » : ouvre une offre complète pendant quelques jours, sans carte
function CodePromo({ ws, onOk }) {
  const toast = useToast();
  const [ouvert, setOuvert] = useState(false), [code, setCode] = useState(""), [occupe, setOccupe] = useState(false);
  const valider = async (e) => {
    e.preventDefault(); if (!code.trim() || occupe) return; setOccupe(true);
    try {
      const r = await fn("code-promo", { workspace_id: ws.id, code: code.trim() });
      const fin = r.jusqu_au ? new Date(r.jusqu_au).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "";
      toast(`Code accepté : tout Bingoo! est ouvert${fin ? ` jusqu'au ${fin}` : ""}.`, "good"); setCode(""); setOuvert(false); onOk?.();
    } catch (x) { toast(x.message, "bad"); }
    setOccupe(false);
  };
  if (!ouvert) return <button type="button" onClick={() => setOuvert(true)} className="mt-10 text-[13.5px] text-white/60 underline underline-offset-4 hover:text-white">J'ai un code promo</button>;
  return (
    <form onSubmit={valider} className="mt-10 flex max-w-[460px] flex-wrap items-center gap-2">
      <input autoFocus value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="TON CODE" aria-label="Code promo" maxLength={32}
        className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-[14px] uppercase tracking-[.08em] text-white placeholder:text-white/35 focus:border-white/50 focus:outline-none" />
      <button type="submit" disabled={occupe || !code.trim()} className="rounded-full bg-[#D9F96B] px-5 py-2.5 text-[14px] font-semibold text-[#0B1B33] disabled:opacity-50">{occupe ? "…" : "Valider"}</button>
      <button type="button" onClick={() => { setOuvert(false); setCode(""); }} className="px-2 text-[13px] text-white/50 hover:text-white">Annuler</button>
    </form>
  );
}
