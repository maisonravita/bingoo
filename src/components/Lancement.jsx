import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Loader2, Minimize2 } from "lucide-react";
import { fn, supabase } from "../lib/supabase";
import { charger } from "../lib/charger";
import { bilan, chapitres, ecransDe, enCours, essaisDe, specDe } from "../lib/constructionDirecte.js";
import { motifSur } from "../../supabase/functions/_shared/motif.mjs";
import { signeSur } from "../../supabase/functions/_shared/signe.mjs";
import AppCadre from "./AppCadre.jsx";
import CielNuit from "./CielNuit.jsx";
import Logo from "./Logo.jsx";
import "./Lancement.css";

// Le logiciel s'ouvre en « essai local » : ses vrais écrans, ses exemples, aucun compte créé et aucun appel au serveur.
// Construction et révélation, en plein écran : le nom, l'identité, la page, le logiciel, les offres et le plan réels du membre.
// Un chapitre apparaît quand il existe. Le défilement ne fait que présenter ce qui est déjà là ; il n'attend rien et ne retarde rien.
const LECTURE_MS = 5200;
const HEX = /^#[0-9a-f]{6}$/i, hex = (x, d) => HEX.test(x ?? "") ? x : d;
// Place prise par le nom, en lettres : des capitales espacées sont plus larges
const largeurNom = (s) => Math.max(5, s.nom.length) * (s.art?.mot?.casse === "uppercase" ? 1.3 : 1);
const eur = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(n) || 0) + " €";

function Signe({ spec, clair }) {
  const x = signeSur(spec.signe); if (!x) return null;
  const mono = /fill-rule="evenodd" d="([^zZ"]*[zZ])/.exec(x), corps = mono ? `<path d="${mono[1]}" class="lan-v"/>${x}` : x.replace(/ opacity="[^"]*"/g, ' class="lan-v"');
  return <svg className={"lan-signe" + (clair ? " clair" : "")} viewBox="4 4 40 40" aria-hidden="true" dangerouslySetInnerHTML={{ __html: corps }}/>;
}
function Motif({ spec }) {
  const m = motifSur(spec.art?.motif);
  return m ? <svg className="lan-motif" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: m }}/> : <div className="lan-motif lan-uni"/>;
}
/** Le vrai SaaS, réduit pour tenir dans son cadre : la même page que verront ses clients. */
function Ecran({ app, l, h, demo, ecran, tel, version }) {
  const boite = useRef(null), [w, setW] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); o.observe(boite.current); return () => o.disconnect(); }, []);
  return <div className={tel ? "lan-tel" : "lan-fenetre"}>{!tel && <div className="lan-barre"><i/><i/><i/><span>bingoo.fr/app/{app.slug}</span></div>}
    <div ref={boite} className="lan-vue" style={{ aspectRatio: `${l} / ${h}` }}>{w > 0 && <div style={{ width: l, height: h, transform: `scale(${w / l})`, transformOrigin: "0 0" }}>
      <AppCadre key={`${demo}-${ecran}-${version}`} apercu essai={!!demo} ecran={ecran} slug={app.slug} spec={specDe(app)} version={version ?? app.version} paiement={app.paiement} className="lan-cadre"/>
    </div>}</div></div>;
}

const Titre = ({ children, texte }) => <div className="lan-tete"><h2>{children}</h2>{texte && <p>{texte}</p>}</div>;

function Idee({ conception }) {
  const [une, ...reste] = String(conception.concept).split(/(?<=[.!?])\s+/);
  return <div className="lan-idee"><p className="lan-grand">{une}</p>{reste.length > 0 && <p className="lan-doux">{reste.join(" ").slice(0, 260)}</p>}{conception.clientele && <p className="lan-doux">Pour : {String(conception.clientele).slice(0, 160)}</p>}</div>;
}
function Nom({ spec }) {
  return <div className="lan-nom"><Motif spec={spec}/><div className="lan-plaque"><Signe spec={spec}/><p className="lan-mot" style={{ "--n": largeurNom(spec) }}>{spec.nom}</p>{spec.slogan && <p className="lan-slogan">{spec.slogan}</p>}</div></div>;
}
function Identite({ spec }) {
  const c = spec.design.couleurs, teintes = [...new Set([c.primary, spec.art?.vive ?? c.seconde, c.foreground, c.muted, c.background].filter((x) => HEX.test(x ?? "")))], p = spec.design.polices ?? {};
  return <div className="lan-identite">
    <div className="lan-case lan-i-signe"><Signe spec={spec} clair/></div>
    <div className="lan-case lan-i-motif"><Motif spec={spec}/></div>
    <div className="lan-case lan-i-police"><b>Aa</b><span>{p.titres}</span>{p.texte && p.texte !== p.titres && <span className="lan-texte">{p.texte}</span>}</div>
    <div className="lan-i-teintes">{teintes.map((t, i) => <div key={t} style={{ background: t, "--i": i }}/>)}</div>
  </div>;
}
function Vente({ app }) { return <div className="lan-duo"><Ecran app={app} l={1280} h={800}/><Ecran app={app} l={390} h={780} tel/></div>; }
function Logiciel({ app, fini }) {
  const e = ecransDe(app).filter((x) => !x.public), ecrits = e.filter((x) => x.ecrit), [choix, setChoix] = useState(null), vu = ecrits.find((x) => x.id === choix) ?? ecrits.at(-1);
  return <div className="lan-logiciel"><ul>{e.map((x) => <li key={x.id}><button type="button" disabled={!x.ecrit} aria-pressed={vu?.id === x.id} onClick={() => setChoix(x.id)}>{x.ecrit ? <Check size={16}/> : <Loader2 size={16} className="animate-spin"/>}<span>{x.titre}</span></button></li>)}{!fini && ecrits.length < e.length && <li className="lan-note">Les écrans apparaissent dès que leur code est enregistré.</li>}</ul>
    {vu ? <Ecran app={app} {...(matchMedia("(max-width:820px)").matches ? { l: 390, h: 720, tel: true } : { l: 1280, h: 800 })} demo ecran={vu.id} version={fini ? app.version : `c${ecrits.length}`}/> : null}</div>;
}
function Offres({ spec }) {
  return <div className="lan-offres">{spec.formules.slice(0, 3).map((f, i, l) => <div key={f.nom} className={"lan-case" + (i === l.length - 1 && l.length > 1 ? " fort" : "")} style={{ "--i": i }}><h3>{f.nom}</h3><p className="lan-prix">{eur(f.prix)}<small>par mois</small></p><p>{f.pour}</p><ul>{(f.inclus ?? []).slice(0, 5).map((x) => <li key={x}><Check size={16}/>{x}</li>)}</ul></div>)}</div>;
}
/** Le robot en direct : ses vraies captures du SaaS et la ligne qu'il joue (scripts/verif-apps.mjs, enDirect). null tant qu'il n'a pas commencé, ou s'il s'est tu depuis une minute. */
function useDirect(app, actif) {
  const [d, setD] = useState(null);
  useEffect(() => { if (!actif || !app?.id) return; let vivant = true, minuteur; const base = supabase.storage.from("apps").getPublicUrl(`essais/${app.id}/`).data.publicUrl.replace(/\/$/, "");
    const lire = async () => { try { const r = await fetch(`${base}/direct.json?t=${Date.now()}`, { cache: "no-store" }), x = r.ok ? await r.json() : null; if (!vivant) return; if (x && Number(x.version) === Number(app.version) && Date.now() - Date.parse(x.at) < 60e3) { const src = x.image ? `${base}/${x.image.k}.jpg?n=${x.image.n}-${x.version}-${String(x.at).slice(0, 13)}` : null; if (src) await new Promise((f) => { const i = new Image(); i.onload = i.onerror = f; i.src = src; }); if (vivant) setD({ ...x, src }); } } catch { /* le robot n'a pas commencé */ } if (vivant) minuteur = setTimeout(lire, 1300); };
    lire(); return () => { vivant = false; clearTimeout(minuteur); }; }, [app?.id, app?.version, actif]);
  return d;
}
function EnDirect({ d, prevus, nom }) {
  const faits = new Map(d.resultats.map((x) => [x.titre, x.ok])), i = d.image, tel = i.l < 600, L = [...new Set([...d.resultats.slice(-5).map((x) => x.titre), d.etape].filter(Boolean))];
  return <div className="lan-direct"><Titre texte={`Des gestes réels, sur des données d'essai. ${d.resultats.length} essai${d.resultats.length > 1 ? "s" : ""} joué${d.resultats.length > 1 ? "s" : ""} sur ${Math.max(prevus, d.resultats.length)}.`}>Le robot essaie {nom} en ce moment</Titre>
    <div className="lan-direct-corps"><ul aria-live="polite">{L.map((t) => <li key={t} className={faits.has(t) ? faits.get(t) ? "ok" : "non" : "ici"}>{!faits.has(t) ? <Loader2 size={17} className="animate-spin"/> : faits.get(t) ? <Check size={17}/> : <span aria-hidden="true">·</span>}<span>{t}{faits.get(t) === false ? " (Bingoo va corriger)" : ""}</span></li>)}</ul>
      <figure className={tel ? "tel" : ""} style={{ aspectRatio: `${i.l} / ${i.h}` }}><img src={d.src} alt={`Le robot dans ${nom} : ${d.etape}`}/>{i.x != null && <i key={i.n} aria-hidden="true" style={{ left: `${i.x}%`, top: `${i.y}%` }}/>}</figure></div></div>;
}
function Essais({ app }) {
  const t = essaisDe(app), d = useDirect(app, !t.joue); if (!t.joue && d?.src) return <EnDirect d={d} prevus={t.prevus.length} nom={specDe(app)?.nom ?? "ton SaaS"}/>;
  const l = t.joue ? t.resultats : t.prevus.map((titre) => ({ titre }));
  return <div className="lan-essais"><Titre texte={t.joue ? "Un robot s'inscrit, crée, modifie, puis recharge la page pour vérifier que tout est gardé." : "Un robot va s'inscrire, créer, modifier, puis recharger la page. Il ouvre son navigateur : tu le verras faire ici dans une à deux minutes."}>{t.joue ? t.ok ? "Les parcours essentiels fonctionnent" : "Bingoo corrige ce qui a échoué" : "Bingoo essaie ton logiciel"}</Titre>
    <ul>{l.slice(0, 12).map((x, i) => <li key={i} className={t.joue ? x.ok ? "ok" : "non" : ""}>{!t.joue ? <Loader2 size={17} className="animate-spin"/> : x.ok ? <Check size={17}/> : <span aria-hidden="true">·</span>}<span>{x.titre}{t.joue && !x.ok ? x.limite ? " (à essayer toi-même)" : " (en correction)" : ""}</span></li>)}</ul></div>;
}
function Plan({ growth }) {
  return <div className="lan-plan"><Titre texte="Des actions concrètes et trois messages à tester. Aucun résultat n'est garanti.">Quatre semaines pour trouver tes premiers clients</Titre><ol>{growth.calendrier.map((w, i) => <li key={w.semaine} className="lan-case" style={{ "--i": i }}><b>{w.semaine}</b><h3>{w.titre}</h3><p>{w.actions?.[0]}</p></li>)}</ol></div>;
}
function Videos({ videos }) {
  return <div className="lan-videos">{videos.filter((v) => v.montage_url || v.video_url).slice(0, 3).map((v) => <video key={v.id} src={v.montage_url || v.video_url} controls playsInline preload="metadata"/>)}</div>;
}
function Final({ app, spec, growth, videos, onAction }) {
  return <div className="lan-final"><Motif spec={spec}/><div className="lan-final-corps"><div className="lan-plaque"><Signe spec={spec}/><p className="lan-mot" style={{ "--n": largeurNom(spec) }}>{spec.nom}</p><p className="lan-slogan">Ton business est construit.</p></div>
    <ul>{bilan({ app, growth, videos }).map((x) => <li key={x.id}><h3>{x.ok && <Check size={17}/>}{x.titre}</h3><p>{x.texte}</p>{x.action && <button type="button" onClick={() => onAction(x.id)}>{x.action} <ArrowRight size={16}/></button>}</li>)}</ul></div></div>;
}

/** revelation : le SaaS est livré, on présente tout puis on arrive au tableau final. Sinon : la construction, en direct. */
export default function Lancement({ job, app, conception, workspaceId, revelation = false, onFermer, onAction, onArreter }) {
  const [growth, setGrowth] = useState(null), [videos, setVideos] = useState(null), [police, setPolice] = useState(null);
  const spec = specDe(app), habille = !!(spec?.signe && spec?.metier && spec?.design?.couleurs), livre = job?.statut === "fini" || app?.statut === "pret";
  // Lecture seule, sans IA : le plan dépend de la conception, les vidéos arrivent après la livraison
  useEffect(() => { if (workspaceId && habille) fn("v/premiers-clients-v1", { workspace_id: workspaceId }).then((r) => setGrowth(r?.growth ?? null), () => null); }, [workspaceId, habille]);
  useEffect(() => {
    if (!workspaceId || !livre) return; let actif = true;
    const lire = () => { if (!document.hidden) fn("v/studio-ugc", { workspace_id: workspaceId }).then((r) => actif && setVideos((r?.videos ?? []).filter((v) => !v.script?.projet_app_id || v.script.projet_app_id === app?.id)), () => null); };
    lire(); const t = setInterval(lire, 30000); return () => { actif = false; clearInterval(t); };
  }, [workspaceId, livre, app?.id]);
  // Les caractères du SaaS, chargés comme dans le SaaS lui-même
  const titres = spec?.design?.polices?.titres;
  useEffect(() => { if (!titres) return; let l; charger(() => import("../lib/appShell")).then((m) => { l = document.createElement("link"); l.rel = "stylesheet"; l.href = m.policeUrl(m.policesDe(spec)); document.head.append(l); setPolice(m.policesDe(spec)); }, () => null); return () => l?.remove(); }, [titres]); // eslint-disable-line react-hooks/exhaustive-deps

  const tous = useMemo(() => { const l = chapitres({ app, conception, job, growth, videos }); return revelation ? [...l.filter((x) => x.pret && !["idee", "essais"].includes(x.id)), { id: "final", titre: "Ton business", pret: true, fait: true }] : l; }, [app, conception, job, growth, videos, revelation]);
  const prets = tous.filter((x) => x.pret).map((x) => x.id), cle = prets.join(), vus = useRef(new Set()), [vu, setVu] = useState(null), [libre, setLibre] = useState(false);
  const courant = prets.includes(vu) ? vu : prets[0], depuis = useRef(0);
  useEffect(() => { if (courant) vus.current.add(courant); depuis.current = Date.now(); }, [courant]);
  // Présentation automatique : les chapitres prêts et pas encore vus, puis celui où Bingoo travaille. Un clic rend la main au membre.
  useEffect(() => {
    if (libre || !prets.length) return;
    const suivant = prets.find((x) => !vus.current.has(x)) ?? (revelation ? "final" : enCours(tous));
    if (!suivant || suivant === courant) return;
    const t = setTimeout(() => setVu(suivant), Math.max(300, LECTURE_MS - (Date.now() - depuis.current))); return () => clearTimeout(t);
  }, [courant, cle, libre]); // eslint-disable-line react-hooks/exhaustive-deps
  // Le SaaS vient d'être livré sous ses yeux : ce qui a déjà été vu n'est pas repassé, on va au tableau final
  useEffect(() => { if (revelation) setLibre(false); }, [revelation]);
  const aller = useCallback((id) => { setLibre(true); setVu(id); }, []);
  const pas = (d) => { const x = prets[prets.indexOf(courant) + d]; if (x) aller(x); };
  const boite = useRef(null), avant = useRef(null);
  useEffect(() => { avant.current = document.activeElement; boite.current?.focus(); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = o; avant.current?.focus?.(); }; }, []);
  const touche = (e) => { if (e.key === "Escape") onFermer(); if (e.key === "ArrowRight") pas(1); if (e.key === "ArrowLeft") pas(-1); };

  const a = spec?.art, c = spec?.design?.couleurs ?? {}, style = habille ? { "--c": hex(c.primary, "#1765E8"), "--v": hex(a?.vive ?? c.seconde, "#70B5FF"), "--e": hex(c.foreground, "#10243E"), "--b": hex(c.background, "#fff"), "--fh": police ? `"${police.titres}", system-ui, sans-serif` : "inherit", "--ft": police ? `"${police.police}", system-ui, sans-serif` : "inherit", "--casse": a?.mot?.casse ?? "none", "--serre": (a?.mot?.serre ?? -0.03) + "em", "--poids": a?.titre?.poids ?? 700 } : {};
  const vue = !courant ? <div className="lan-idee"><p className="lan-grand">Bingoo étudie ton projet.</p><p className="lan-doux">Tout ce que tu verras ici est à toi : chaque élément apparaît quand il est vraiment créé.</p></div>
    : courant === "idee" ? <Idee conception={conception}/> : courant === "nom" ? <Nom spec={spec}/> : courant === "identite" ? <Identite spec={spec}/> : courant === "vente" ? <Vente app={app}/> : courant === "ecrans" ? <Logiciel app={app} fini={livre}/> : courant === "offres" ? <Offres spec={spec}/> : courant === "essais" ? <Essais app={app}/> : courant === "plan" ? <Plan growth={growth}/> : courant === "videos" ? <Videos videos={videos}/> : <Final app={app} spec={spec} growth={growth} videos={videos} onAction={onAction}/>;
  // Le robot a fini et le SaaS reste retenu : on le dit, au lieu de laisser croire qu'il travaille encore (Cartons, 25 déc. 2026)
  const arrete = !revelation && job?.statut === "fini" && essaisDe(app).joue && !app?.verif?.en_reparation?.length;
  return <div ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-label={revelation ? "Ton SaaS est prêt" : "Construction de ton SaaS"} className="lan" style={style} onKeyDown={touche}><CielNuit/>
    <header><Logo inverse height={34}/><p aria-live="polite">{revelation ? "Voici ton SaaS" : job?.erreur && job.statut === "en_cours" ? "En pause quelques instants, rien n'est perdu" : arrete ? "Essais finis : il reste un point à régler" : <><Loader2 size={16} className="animate-spin"/> {job?.etape ?? "Étude de ton projet"}</>}</p>
      <div>{onArreter && !revelation && job?.statut === "en_cours" && <button type="button" className="lan-lien" onClick={onArreter}>Arrêter</button>}<button type="button" className="lan-lien" onClick={arrete ? () => onAction("lien") : onFermer}><Minimize2 size={16}/> {revelation ? "Aller à mon espace" : arrete ? "Voir lequel" : "Réduire"}</button></div></header>
    <main key={courant} className={"lan-scene lan-s-" + (courant ?? "attente")}>{vue}</main>
    <footer>{prets.length > 1 && <button type="button" aria-label="Précédent" disabled={prets.indexOf(courant) < 1} onClick={() => pas(-1)}><ChevronLeft size={20}/></button>}
      <ol aria-label="Éléments de ton SaaS">{tous.map((x) => <li key={x.id}><button type="button" disabled={!x.pret} aria-current={x.id === courant ? "step" : undefined} onClick={() => aller(x.id)}><i/><span>{x.titre}</span>{x.note && <small>{x.note}</small>}</button></li>)}</ol>
      {prets.length > 1 && <button type="button" aria-label="Suivant" disabled={prets.indexOf(courant) === prets.length - 1} onClick={() => pas(1)}><ChevronRight size={20}/></button>}</footer>
    {!revelation && <p className="lan-bas">Tu peux fermer la page : la construction continue et tu reçois un e-mail quand ton SaaS est prêt.</p>}
  </div>;
}
