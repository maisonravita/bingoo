import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { JAUGE } from "../lib/onboardingV1";
import { lirePreuve } from "../lib/preuve";
import { calme, reveillerSons, sonPalier, sonReussite, vibrer } from "../lib/sons.js";
import { typeLogiciel } from "../../supabase/functions/_shared/cibles-metier.mjs";

const format = (n) => new Intl.NumberFormat("fr-FR", { useGrouping: "always" }).format(n).replace(/\u202f/g, "\u00a0");

/** Un nombre dont chaque chiffre défile verticalement jusqu'au suivant, comme un compteur. */
export function Compteur({ valeur }) {
  const signes = [...format(valeur)];
  return <span className="t-compteur" aria-hidden="true">{signes.map((s, i) => /\d/.test(s)
    ? <span className="t-chiffre" key={signes.length - i}><i style={{ "--c": s }}>{Array.from({ length: 10 }, (_, n) => <b key={n}>{n}</b>)}</i></span>
    : <span key={"e" + (signes.length - i)} className="t-espace" />)}</span>;
}

/** Combien aimerais-tu gagner : une ambition recueillie, jamais une prévision. */
export function JaugeRevenu({ valeur, onChange }) {
  const v = Math.min(JAUGE.max, Math.max(JAUGE.min, valeur)), part = (v - JAUGE.min) / (JAUGE.max - JAUGE.min), avant = useRef(v);
  const [touche, setTouche] = useState(false);
  const regler = (n) => { onChange(n); if (n === avant.current) return; avant.current = n; reveillerSons(); sonPalier((n - JAUGE.min) / (JAUGE.max - JAUGE.min)); vibrer(); };
  return <div className={"t-ambition" + (touche ? " t-ambition-active" : "")} style={{ "--part": part }}>
    <output htmlFor="v1-goal" className="t-montant"><span className="sr-only">{format(valeur)} € par mois</span><Compteur valeur={valeur} /><small aria-hidden="true">€ par mois</small></output>
    <p className="t-an">Soit {format(valeur * 12)} € par an</p>
    <div className="t-piste">
      <div className="t-paliers" aria-hidden="true">{Array.from({ length: (JAUGE.max - JAUGE.min) / JAUGE.pas + 1 }, (_, i) => <i key={i} className={(JAUGE.min + i * JAUGE.pas <= v ? "allume" : "") + ((JAUGE.min + i * JAUGE.pas) % 5000 === 0 ? " grand" : "")} />)}</div>
      <input id="v1-goal" type="range" min={JAUGE.min} max={JAUGE.max} step={JAUGE.pas} value={v} onChange={(e) => regler(Number(e.target.value))} aria-label="Objectif mensuel" aria-valuetext={format(v) + " euros par mois"}
        onPointerDown={() => { setTouche(true); reveillerSons(); }} onPointerUp={() => setTouche(false)} onPointerCancel={() => setTouche(false)} onBlur={() => setTouche(false)} />
    </div>
    <div className="t-bornes" aria-hidden="true"><span>{format(JAUGE.min)} €</span><span>{format(JAUGE.max)} €</span></div>
  </div>;
}

const RAYON = 86, TOUR = 2 * Math.PI * RAYON;
/** Le Bingoo Opportunity Score : monte de zéro à la note calculée. Au-dessus de 80, l'anneau passe au vert. */
export function CadranScore({ score, retard = 0 }) {
  const [n, setN] = useState(() => (calme() ? score.note : 0)), fini = n >= score.note, haut = n >= 80;
  useEffect(() => {
    if (calme()) { setN(score.note); return; }
    let image, debut = null, palier = 0;
    const avancer = (t) => {
      debut ??= t + retard; const p = Math.min(1, Math.max(0, (t - debut) / 1500)), x = Math.round(score.note * (1 - (1 - p) ** 3));
      setN(x); if (Math.floor(x / 10) > palier) { palier = Math.floor(x / 10); sonPalier(x / 100); }
      if (p < 1) image = requestAnimationFrame(avancer); else if (score.note >= 80) sonReussite();
    };
    image = requestAnimationFrame(avancer);
    return () => cancelAnimationFrame(image);
  }, [score.note, retard]);
  return <div className={"t-cadran" + (haut ? " t-cadran-haut" : "") + (fini ? " t-cadran-fini" : "")} role="img" aria-label={`Score d'opportunité : ${score.note} sur 100. ${score.label}.`}>
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r={RAYON} className="t-cadran-fond" />
      <circle cx="100" cy="100" r={RAYON} className="t-cadran-trait" strokeDasharray={TOUR} strokeDashoffset={TOUR * (1 - n / 100)} />
    </svg>
    <p aria-hidden="true"><strong>{n}</strong><span>sur 100</span></p>
    <em aria-hidden="true">{score.label}</em>
  </div>;
}

/** Comptes déposés : « Revenus vérifiés ». Chiffre donné par le fondateur : on le dit tel quel. Rien de prouvé : pas de badge. */
export function BadgePreuve({ c, phrase = false }) {
  const p = lirePreuve(c); if (!p) return null;
  const sur = c.preuve === "comptes";
  return <p className={"t-badge" + (sur ? " t-badge-sur" : "")}><ShieldCheck size={17} aria-hidden="true" /> {phrase ? (sur ? "Modèle économique avec revenus vérifiés" : "Modèle économique avec revenus publiés par son fondateur") : sur ? "Revenus vérifiés" : "Revenus publiés par le fondateur"}</p>;
}
export function LienPreuve({ c }) {
  const p = lirePreuve(c); if (!p) return null;
  const texte = `${p.origine === "Comptes déposés" ? "comptes déposés" : "publié par le fondateur"}${p.date ? `, ${p.date}` : ""}`;
  return <p className="t-reference">Entreprise de référence : <strong>{c.nom}</strong>, {p.source ? <a href={p.source} target="_blank" rel="noopener noreferrer">{texte} ↗</a> : texte}</p>;
}

/** Une opportunité notée pour ce membre. Le montant de l'entreprise de référence n'est pas mis en avant : la preuve, elle, reste ouverte à un clic. */
export function CarteOpportunite({ c, premier, rang = 0, onAction, busy }) {
  const s = c.score, raisons = (s?.pour_toi ?? []).slice(0, 2);
  return <article className={"t-opportunite" + (premier ? " t-opportunite-choix" : "")}>
    <div className="t-opp-score">{s ? <CadranScore score={s} retard={rang * 350} /> : <p>Pas encore notée</p>}</div>
    <div className="t-opp-corps">
      {premier && <p className="t-choix">Le choix de Bingoo pour toi</p>}
      <h2>{typeLogiciel(c)}</h2>
      <p className="t-opp-domaine">SaaS, {c.categorie}</p>
      {c.fait && <p className="t-opp-besoin">{c.fait}</p>}
      {raisons.length > 0 && <div className="t-opp-pourquoi"><strong>{premier ? "Pourquoi Bingoo te le recommande" : "Ce qui te correspond"}</strong><ul>{raisons.map((r) => <li key={r}><Check size={16} aria-hidden="true" /> {r.charAt(0).toUpperCase() + r.slice(1)}.</li>)}</ul></div>}
      {s?.a_savoir?.length > 0 && <p className="t-opp-savoir">À savoir : {s.a_savoir.join(", et ")}.</p>}
      <BadgePreuve c={c} />
      <button type="button" className="v7-primary" disabled={busy !== null} onClick={() => onAction(c)}>{busy === c.domaine ? "Préparation…" : "Créer ma version"} <ArrowRight size={18} /></button>
      {s?.axes?.length > 0 && <details className="t-opp-detail"><summary>Comment Bingoo a noté</summary>
        <ul>{s.axes.map((a) => <li key={a.id}><p><strong>{a.titre}</strong><span>{a.note == null ? "Non mesuré" : `${a.note}/100`}</span></p>{a.note != null && <i style={{ "--n": a.note / 100 }} />}<small>{a.pourquoi}</small></li>)}</ul>
        <LienPreuve c={c} /><p className="t-opp-methode">{s.methode}</p></details>}
    </div>
  </article>;
}
