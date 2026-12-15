// L'espace de son SaaS, une fois construit : l'accueil (chiffres et prochaine étape), l'atelier, les premiers clients,
// la vidéo pub, les réglages et le dossier du projet.
import { lazy, Suspense, useEffect, useState } from "react";
import { miseAJourDuMois } from "../lib/miseAJour";
import { Navigate, NavLink, useLocation, useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { cx } from "../lib/utils";
import { envoyerLogo, lireLogoEspace, poserLogoEspace } from "../lib/logo";
import { Spinner, useToast } from "../components/ui";
import { lienApp } from "../components/AppCadre";
import { nomCanal as nomBrut } from "../lib/plan30";
const nomCanal = (c) => { const n = nomBrut(c) ?? ""; return n.charAt(0).toUpperCase() + n.slice(1); };
import { angleDe } from "../lib/angle";
import { ONGLETS_APP, PremiersClients, ReglagesApp } from "./Explorer";
import { EXEMPLES_IDEE, TYPES_IDEE, ideeAGarder, typeDe } from "./Landing";
import { Chantier } from "./Revelation";
import { charger } from "../lib/charger";
import { lireProjetChoisi } from "../lib/projetChoisi";

const VideoPub = lazy(() => charger(() => import("../components/VideoPub")));
const HF = { fontFamily: "var(--font-titre)" };
const eur = (n) => `${Number(n || 0).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €`;
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };

// Le SaaS du créateur (le plus récent qui n'a pas été remplacé) et son projet
function useMonSaas() {
  const { ws } = useWs();
  const [m, setM] = useState(undefined);
  const charger = async () => {
    // Le projet choisi dans « Mes projets », sinon le plus récent
    const champs = "id, slug, spec, brouillon, statut, version, verif, domaine, domaine_statut, paiement, icones, public, projet_id, saas_projets(id, data)";
    const choisi = lireProjetChoisi(ws.id);
    let data = null;
    if (choisi) ({ data } = await supabase.from("saas_apps").select(champs).eq("workspace_id", ws.id).eq("id", choisi).not("statut", "in", "(remplace,retire)").limit(1));
    if (!data?.length) ({ data } = await supabase.from("saas_apps").select(champs).eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire)").order("at", { ascending: false }).limit(1));
    const a = data?.[0];
    if (!a) { setM(null); return null; }
    const projet = a.saas_projets ? { id: a.saas_projets.id, ...a.saas_projets.data } : null;
    const r = { app: a, projet, domaine: projet?.inspire?.domaine ?? null, nom: a.spec?.nom ?? projet?.nom ?? "Mon projet", couleur: a.spec?.couleur ?? "#1765E8" };
    setM(r); return r;
  };
  useEffect(() => { charger(); const f = () => charger(); window.addEventListener("bingoo-projet", f); return () => window.removeEventListener("bingoo-projet", f); }, [ws.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return [m, charger];
}

export default function MonSaas({ page }) {
  const [m, charger] = useMonSaas();
  const { ws } = useWs();
  const nav = useNavigate();
  if (m === undefined) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  // Pas encore de projet : l'atelier (et les autres pages du projet) affichent d'abord « Qu'est-ce qu'on construit ? »
  if (!m) return page === "atelier" ? <Navigate to="/explorer/mon-saas?atelier=1" replace /> : <PasEncore />;
  if (page === "nouveau") return <PasEncore />;
  if (page === "atelier") return <Chantier ws={ws} nav={nav} init={{ domaine: m.domaine, nom: m.projet?.inspire?.nom ?? m.domaine ?? m.nom, projet: m.projet ? { id: m.projet.id, nom: m.projet.nom, pitch: m.projet.pitch, cible: m.projet.cible } : null, app: m.app }} atelier />;
  if (page === "dossier") return m.domaine ? <Navigate to={`/explorer/lancer?d=${encodeURIComponent(m.domaine)}`} replace /> : <PasEncore />;
  return (
    <div>
      {page === "mon-saas" && <Accueil m={m} charger={charger} />}
      {page === "clients" && <Clients m={m} />}
      {page === "methodes" && <CeQuiMarche m={m} />}
      {["tiktok", "video"].includes(page) && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 flex gap-4 text-[14px]">
          {[["video", "Vidéo pub", "/explorer/video"], ["tiktok", "TikTok", "/explorer/tiktok"]].map(([k, l, to]) => <button key={k} onClick={() => nav(to)} className={k === page ? "border-b-2 border-accent pb-1 font-semibold" : "border-b-2 border-transparent pb-1 text-ink-soft hover:text-ink"}>{l}</button>)}
        </div>
      )}
      {page === "tiktok" && <TikTok m={m} />}
      {page === "video" && <Video m={m} />}
      {page === "reglages-saas" && <Reglages m={m} charger={charger} />}
    </div>
  );
}

// ---------------------------------------------------------------- Briques, dans l'esprit de l'administration Shopify
const OMBRE = "shadow-[0_1px_0_0_rgba(26,26,26,.07),0_0_0_1px_rgba(26,26,26,.07)]";
export function Carte({ titre, sous, actions, children, className, pad = true }) {
  return (
    <section className={cx("rounded-xl bg-white", OMBRE, className)}>
      {(titre || actions) && (
        <div className="flex items-start justify-between gap-3 px-4 pt-4">
          <div className="min-w-0"><h2 className="text-[14px] font-semibold text-[#1A1A1A]">{titre}</h2>{sous && <p className="mt-0.5 text-[13px] text-[#616161]">{sous}</p>}</div>
          {actions}
        </div>
      )}
      <div className={cx(pad && "p-4")}>{children}</div>
    </section>
  );
}
export const Bouton = ({ principal, className, ...p }) => (
  <button {...p} className={cx("inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition disabled:opacity-50",
    principal ? "bg-[#303030] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_1px_0_rgba(0,0,0,.4)] hover:bg-[#1A1A1A]" : "bg-white text-[#303030] shadow-[0_1px_0_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.12)] hover:bg-[#F7F7F7]", className)} />
);
export function Tete({ titre, sous, actions, icone }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      {icone}
      <div className="min-w-0 flex-1">
        <h1 className="text-[20px] font-bold leading-tight text-[#1A1A1A]">{titre}</h1>
        {sous && <div className="mt-0.5 text-[13px] text-[#616161]">{sous}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
const Tuile = ({ m, size = "h-9 w-9 text-[16px] rounded-[10px]" }) => m.app?.spec?.logo
  ? <img src={m.app.spec.logo} alt={m.nom} className={cx("shrink-0 object-contain bg-white ring-1 ring-[#EBEBEB]", size)} />
  : <span className={cx("grid shrink-0 place-items-center font-black text-white", size)} style={{ background: `linear-gradient(140deg, ${m.couleur}, ${m.couleur}cc)` }}>{m.nom.charAt(0).toUpperCase()}</span>;

// ---------------------------------------------------------------- Identité : logo, couleur et style du SaaS (changés en direct, sans IA)
const STYLES_SAAS = [["moderne", "Moderne", "Clair, aperçu à côté du titre"], ["doux", "Doux", "Fond teinté, tout en douceur"], ["sombre", "Sombre", "Accueil et menu sombres"], ["editorial", "Éditorial", "Titres à empattement, chic"], ["vif", "Vif", "Dégradé et menu à ta couleur"],
  ["rond", "Rond", "Très amical, grand public"], ["tech", "Tech", "Titres géométriques, menu sombre"], ["elegant", "Élégant", "Haut de gamme, titres raffinés"], ["sport", "Sport", "Énergique, titres condensés"], ["geometrique", "Géométrique", "Jeune et épuré"]];
const POLICE_SAAS = { editorial: "Fraunces, serif", elegant: "'Playfair Display', serif", sport: "'Barlow Condensed', sans-serif", tech: "'Space Grotesk', sans-serif", rond: "Nunito, sans-serif", geometrique: "Outfit, sans-serif" };
// Mise en page, forme et fond : chaque SaaS peut avoir sa propre allure (changées en direct, sans IA)
const DISPOS_SAAS = [["barre", "Menu à gauche", "Outil de travail sur ordinateur"], ["haut", "Menu en haut", "Appli simple, peu d'écrans"], ["onglets", "Onglets en bas", "Appli surtout sur téléphone"]];
const FORMES_SAAS = [["carre", "Carré"], ["arrondi", "Arrondi"], ["pilule", "Pilule"]];
const FONDS_SAAS = [["blanc", "Blanc", "#FFFFFF"], ["creme", "Crème", "#FAF7F2"], ["gris", "Gris", "#EEF1F5"], ["sombre", "Sombre", "#0E1116"]];
const NUANCES = ["#1765E8", "#DC2626", "#DB2777", "#7C3AED", "#4F46E5", "#2563EB", "#0891B2", "#0F766E", "#16A34A", "#CA8A04", "#1F2937"];
// Logo redimensionné dans le navigateur (512 px au plus, PNG) avant l'envoi
const reduireLogo = (fichier) => new Promise((ok, ko) => {
  const img = new Image(); const url = URL.createObjectURL(fichier);
  img.onload = () => { const r = Math.min(1, 512 / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL("image/png")); };
  img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("Image illisible")); }; img.src = url;
});
// ---------------------------------------------------------------- Ton SaaS en 30 secondes : ce qu'il fait, pour qui, comment il gagne de l'argent, ce qui est inclus
function EnBref({ m }) {
  const sp = m.app.spec ?? {};
  if (sp.type === "site") {
    const site = sp.site ?? {};
    const services = (sp.services ?? site.services ?? []).slice(0, 4);
    return (
      <Carte className="mt-4" titre={`${m.nom} en 30 secondes`} sous="L'essentiel de ton site, comme tes visiteurs le comprennent.">
        <div className="grid gap-4 lg:grid-cols-3">
          <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Ton activité</p><p className="mt-1 text-[13.5px]">{sp.pitch || site.metier || "Ton activité et ce que tu proposes."}</p></div>
          <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Ce que les visiteurs trouvent</p>
            <p className="mt-1 text-[13.5px]">{services.length ? services.map((x) => typeof x === "string" ? x : x?.nom || x?.titre).filter(Boolean).join(" · ") : "Tes services, tes informations utiles et la façon de te contacter."}</p></div>
          <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Action principale</p>
            <p className="mt-1 text-[13.5px]">{site.cta || sp.cta || "Te contacter"}</p>
            <p className="mt-2 text-[12px] text-[#8A8A8A]">Tu peux tout changer dans l'atelier en parlant à Mingoo.</p></div>
        </div>
      </Carte>
    );
  }
  const ecrans = (sp.ecrans ?? []).filter((e) => !e.public);
  const publiques = (sp.ecrans ?? []).filter((e) => e.public);
  const plusTard = [...new Set([...(m.projet?.equivalences ?? []).filter((x) => x.v1 === false).map((x) => x.chez_toi), ...(m.projet?.plus_tard ?? [])])].filter(Boolean).slice(0, 5);
  const f = sp.formules ?? [];
  return (
    <Carte className="mt-4" titre={`${m.nom} en 30 secondes`} sous="Ce que tu vends, à qui, et ce que tes clients trouvent dedans : de quoi le présenter en une phrase.">
      <div className="grid gap-4 lg:grid-cols-3">
        <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Ce qu'il fait</p><p className="mt-1 text-[13.5px]">{sp.pitch}</p>
          <p className="mt-3 text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Pour qui</p><p className="mt-1 text-[13.5px]">{sp.cible_courte || sp.cible}</p></div>
        <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Dedans</p>
          <ul className="mt-1 space-y-1 text-[13px]">{ecrans.map((e) => <li key={e.id}><b>{e.titre}</b><span className="text-[#616161]"> — {e.but}</span></li>)}
            {publiques.map((e) => <li key={e.id}><b>{e.titre}</b><span className="text-[#616161]"> — page à partager à tes clients</span></li>)}
            <li className="text-[#616161]">+ comptes de tes clients, équipe, import et export Excel, documents légaux</li></ul></div>
        <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Comment il gagne de l'argent</p>
          <p className="mt-1 text-[13.5px]">{f.length ? `Abonnement mensuel : ${f.map((x) => `${x.nom} ${x.prix} €`).join(", ")}.` : "Abonnement mensuel."} {m.app.paiement?.actif ? "Les paiements arrivent sur ton Stripe." : "Branche Stripe pour encaisser."}</p>
          {plusTard.length > 0 && <><p className="mt-3 text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Pas encore dedans</p><ul className="mt-1 space-y-0.5 text-[13px] text-[#616161]">{plusTard.map((x) => <li key={x}>· {x}</li>)}</ul><p className="mt-1 text-[12px] text-[#8A8A8A]">À demander dans l'atelier, en une phrase.</p></>}</div>
      </div>
    </Carte>
  );
}

// ---------------------------------------------------------------- Textes et prix du site : modifiés directement, sans IA ni crédit
const champCls = "mt-1 w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[13.5px] outline-none focus:border-[#303030]";
function Textes({ m, charger }) {
  const { ws } = useWs();
  const sp = m.app.spec ?? {};
  const init = () => ({ slogan: sp.slogan ?? "", cible_courte: sp.cible_courte ?? "", pitch: sp.pitch ?? "", probleme: sp.probleme ?? "",
    atouts: Array.from({ length: Math.max(3, (sp.atouts ?? []).length) }, (_, i) => ({ titre: sp.atouts?.[i]?.titre ?? "", texte: sp.atouts?.[i]?.texte ?? "" })),
    formules: (sp.formules ?? []).map((x) => ({ nom: x.nom ?? "", prix: x.prix ?? 0, pour: x.pour ?? "", inclus: (x.inclus ?? []).join("\n") })) });
  const [f, setF] = useState(init);
  const [ouvert, setOuvert] = useState(false);
  const [etat, setEtat] = useState(null);
  const enregistrer = async (e) => {
    e.preventDefault(); setEtat("…");
    try {
      await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: m.app.id, quoi: "textes", ...f, formules: f.formules.map((x) => ({ ...x, prix: Number(String(x.prix).replace(",", ".")), inclus: x.inclus.split("\n").map((l) => l.trim()).filter(Boolean) })) });
      await charger(); setEtat("ok");
    } catch (x) { setEtat(x.message); }
  };
  const ch = (k, l, long, max) => (
    <label className="block"><span className="text-[12.5px] font-semibold text-[#616161]">{l}</span>
      {long ? <textarea rows={3} maxLength={max} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={champCls} />
        : <input maxLength={max} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={champCls} />}</label>
  );
  return (
    <Carte className="mt-4" titre="Textes et prix" sous="Change les phrases de ton site et tes formules toi-même, en direct : sans utiliser de modification."
      actions={<Bouton onClick={() => { setOuvert(!ouvert); if (!ouvert) setF(init()); }}>{ouvert ? "Fermer" : "Modifier"}</Bouton>}>
      {!ouvert ? (
        <div className="grid gap-2 text-[13px] text-[#616161] sm:grid-cols-2">
          <p><span className="font-semibold text-[#1A1A1A]">Titre : </span>{sp.slogan}</p>
          <p><span className="font-semibold text-[#1A1A1A]">Formules : </span>{(sp.formules ?? []).map((x) => `${x.nom} ${x.prix} €`).join(" · ") || "aucune"}</p>
        </div>
      ) : (
        <form onSubmit={enregistrer} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">{ch("slogan", "Titre du site", false, 90)}{ch("cible_courte", "Pour qui (petite étiquette)", false, 60)}</div>
          {ch("pitch", "Phrase sous le titre", true, 300)}
          {ch("probleme", "Le problème que tu règles", true, 400)}
          <div>
            <p className="text-[12.5px] font-semibold text-[#616161]">Fonctionnalités mises en avant</p>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">{f.atouts.map((a, i) => (
              <div key={i} className="rounded-lg border border-[#EBEBEB] p-2">
                <input placeholder="Titre" maxLength={50} value={a.titre} onChange={(e) => { const n = [...f.atouts]; n[i] = { ...a, titre: e.target.value }; setF({ ...f, atouts: n }); }} className="w-full text-[13px] font-semibold outline-none" />
                <input placeholder="Une phrase" maxLength={160} value={a.texte} onChange={(e) => { const n = [...f.atouts]; n[i] = { ...a, texte: e.target.value }; setF({ ...f, atouts: n }); }} className="mt-1 w-full text-[12.5px] text-[#616161] outline-none" />
              </div>))}
              {f.atouts.length < 6 && <button type="button" onClick={() => setF({ ...f, atouts: [...f.atouts, { titre: "", texte: "" }] })} className="rounded-lg border border-dashed border-[#B5B5B5] p-2 text-[12.5px] text-[#8A8A8A]">+ Ajouter</button>}
            </div>
          </div>
          {f.formules.length > 0 && <div>
            <p className="text-[12.5px] font-semibold text-[#616161]">Formules (le prix s'applique aux nouveaux abonnés)</p>
            <div className="mt-1 grid gap-2 lg:grid-cols-3">{f.formules.map((x, i) => {
              const maj = (k, v) => { const n = [...f.formules]; n[i] = { ...x, [k]: v }; setF({ ...f, formules: n }); };
              return (
                <div key={i} className="rounded-lg border border-[#EBEBEB] p-2.5 space-y-1.5">
                  <div className="flex gap-2"><input value={x.nom} maxLength={40} onChange={(e) => maj("nom", e.target.value)} className="min-w-0 flex-1 text-[13px] font-semibold outline-none" /><span className="flex items-center gap-1 text-[13px]"><input value={x.prix} onChange={(e) => maj("prix", e.target.value)} className="w-16 rounded border border-[#D4D4D4] px-1.5 py-0.5 text-right tnum" />€/mois</span></div>
                  <input placeholder="Pour qui" value={x.pour} maxLength={120} onChange={(e) => maj("pour", e.target.value)} className="w-full text-[12.5px] text-[#616161] outline-none" />
                  <textarea rows={4} value={x.inclus} onChange={(e) => maj("inclus", e.target.value)} placeholder="Un avantage par ligne" className="w-full rounded border border-[#EBEBEB] p-1.5 text-[12.5px] outline-none" />
                </div>);
            })}</div>
          </div>}
          <div className="flex items-center gap-3"><Bouton principal type="submit">Enregistrer</Bouton>{etat === "ok" ? <span className="text-[12.5px] text-[#0C5132]">En ligne : ton site est à jour.</span> : etat && etat !== "…" ? <span className="text-[12.5px] text-[#B42318]">{etat}</span> : null}</div>
        </form>
      )}
    </Carte>
  );
}

// ---------------------------------------------------------------- Informations légales : remplissent les mentions légales, CGV et la confidentialité de son SaaS
const CHAMPS_LEGAUX = [["editeur", "Nom ou raison sociale", "Marie Dupont ou Mopli SAS", true], ["forme", "Statut", "Micro-entreprise, SAS, SARL…", false], ["siret", "SIRET", "14 chiffres", false], ["adresse", "Adresse", "12 rue …, 75011 Paris", true], ["email", "E-mail de contact", "contact@…", true], ["tva", "N° de TVA (si tu en as un)", "FR…", false], ["mediateur", "Médiateur de la consommation (si tu vends à des particuliers)", "Nom et site du médiateur", false]];
function Legal({ m, charger }) {
  const { ws } = useWs();
  const [f, setF] = useState(() => ({ ...(m.app.spec?.legal ?? {}) }));
  const [etat, setEtat] = useState(null);
  const manque = CHAMPS_LEGAUX.filter(([k, , , oblig]) => oblig && !String(m.app.spec?.legal?.[k] ?? "").trim()).length;
  const enregistrer = async (e) => {
    e.preventDefault(); setEtat("…");
    try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: m.app.id, quoi: "legal", ...f }); await charger(); setEtat("ok"); }
    catch (x) { setEtat(x.message); }
  };
  return (
    <Carte className="mt-4" titre="Tes informations légales" sous={m.app.spec?.type === "site" ? "Elles servent à compléter les mentions légales et les informations de ton activité." : "Elles remplissent automatiquement les mentions légales, les conditions générales de vente et la politique de confidentialité de ton projet, obligatoires pour encaisser."}
      actions={<span className={cx("rounded-full px-2 py-0.5 text-[12px] font-semibold", manque ? "bg-[#FFF1D6] text-[#8A5A00]" : "bg-[#CDFEE1] text-[#0C5132]")}>{manque ? `${manque} à compléter` : "Complet"}</span>}>
      <form onSubmit={enregistrer} className="grid gap-3 sm:grid-cols-2">
        {CHAMPS_LEGAUX.map(([k, l, ph, oblig]) => (
          <label key={k} className={cx("block", k === "mediateur" && "sm:col-span-2")}>
            <span className="text-[12.5px] font-semibold text-[#616161]">{l}{oblig && <span className="text-[#B42318]"> *</span>}</span>
            <input value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={ph} className="mt-1 w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[13.5px] outline-none focus:border-[#303030]" />
          </label>
        ))}
        <div className="flex items-center gap-3 sm:col-span-2">
          <Bouton principal type="submit">Enregistrer</Bouton>
          {etat === "ok" ? <span className="text-[12.5px] text-[#0C5132]">Enregistré : tes documents sont à jour.</span> : etat && etat !== "…" ? <span className="text-[12.5px] text-[#B42318]">{etat}</span> : null}
        </div>
      </form>
      <p className="mt-3 text-[12px] text-[#8A8A8A]">{m.app.spec?.type === "site" ? "Vérifie ces informations avant de publier, surtout si ton activité a des obligations particulières." : "Modèles fournis pour démarrer, adaptés à un abonnement en ligne : fais-les relire par un professionnel si ton activité a des règles particulières (santé, finance, enfants…)."}</p>
    </Carte>
  );
}

function Identite({ m, charger }) {
  const { ws } = useWs();
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  const style = m.app.spec?.style ?? null;
  const envoyer = async (k, patch) => {
    setBusy(k); setErr(null);
    try { await fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: m.app.id, quoi: "identite", ...patch }); await charger(); }
    catch (e) { setErr(e.message); } finally { setBusy(null); }
  };
  const choisirLogo = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) { setErr("Choisis une image PNG, JPG ou WebP."); return; }
    try { await envoyer("logo", { logo: await reduireLogo(f) }); } catch (x) { setErr(x.message); }
  };
  return (
    <Carte className="mt-4" titre="Ton identité" sous="Ton logo, ta couleur et le style de ton projet. Tes clients le voient tout de suite, sans reconstruire.">
      <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
        <div>
          <p className="text-[12.5px] font-semibold text-[#616161]">Logo</p>
          <div className="mt-2 flex items-center gap-3">
            <Tuile m={m} size="h-16 w-16 text-[26px] rounded-2xl" />
            <div className="space-y-1.5">
              <label className={cx("inline-flex cursor-pointer items-center rounded-lg bg-[#303030] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#1A1A1A]", busy && "pointer-events-none opacity-60")}>
                {busy === "logo" ? "Envoi…" : m.app.spec?.logo ? "Changer" : "Ajouter mon logo"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={choisirLogo} />
              </label>
              {m.app.spec?.logo && <button onClick={() => envoyer("logo", { logo: null })} className="block text-[12px] text-[#8A8A8A] hover:text-[#1A1A1A]">Retirer</button>}
            </div>
          </div>
          <p className="mt-4 text-[12.5px] font-semibold text-[#616161]">Couleur</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {NUANCES.map((c) => <button key={c} title={c} onClick={() => envoyer("couleur", { couleur: c })} className={cx("h-7 w-7 rounded-full ring-offset-2 transition", m.couleur.toLowerCase() === c.toLowerCase() && "ring-2 ring-[#303030]")} style={{ background: c }} />)}
            <label title="Autre couleur" className="relative grid h-7 w-7 cursor-pointer place-items-center rounded-full border border-dashed border-[#B5B5B5] text-[14px] text-[#8A8A8A]">+<input type="color" defaultValue={m.couleur} onChange={(e) => envoyer("couleur", { couleur: e.target.value })} className="absolute inset-0 opacity-0" /></label>
          </div>
        </div>
        <div>
          <p className="text-[12.5px] font-semibold text-[#616161]">Style</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {STYLES_SAAS.map(([k, t, d]) => (
              <button key={k} onClick={() => envoyer("style", { style: k })} className={cx("rounded-xl p-2 text-left ring-1 transition", style === k ? "ring-2 ring-[#303030]" : "ring-[#EBEBEB] hover:ring-[#B5B5B5]")}>
                <span className="flex h-14 overflow-hidden rounded-lg ring-1 ring-black/5" style={{ background: ["sombre", "tech"].includes(k) ? "#0f172a" : ["vif", "sport"].includes(k) ? `linear-gradient(150deg, ${m.couleur}, #0f172a)` : ["doux", "rond"].includes(k) ? `${m.couleur}12` : "#fff" }}>
                  <span className="w-1/3" style={{ background: ["sombre", "tech"].includes(k) ? "#1e293b" : ["vif", "sport"].includes(k) ? m.couleur : ["doux", "rond"].includes(k) ? `${m.couleur}22` : "#F1F5F9" }} />
                  <span className="flex-1 p-1.5"><span className="block h-1.5 w-3/4 rounded" style={{ background: k === "sombre" || ["vif", "sport"].includes(k) ? "#fff" : "#0f172a" }} /><span className="mt-1 block h-1 w-1/2 rounded bg-current opacity-30" /><span className="mt-1.5 block h-2.5 w-8 rounded" style={{ background: m.couleur }} /></span>
                </span>
                <span className="mt-1.5 block text-[12.5px] font-semibold" style={POLICE_SAAS[k] ? { fontFamily: POLICE_SAAS[k] } : undefined}>{t}</span>
                <span className="block text-[11px] leading-tight text-[#8A8A8A]">{d}</span>
              </button>
            ))}
          </div>
          {!style && <p className="mt-2 text-[12px] text-[#8A8A8A]">Bingoo! a choisi un style pour toi : choisis-en un pour le fixer.</p>}
          <p className="mt-5 text-[12.5px] font-semibold text-[#616161]">Mise en page</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {DISPOS_SAAS.map(([k, t, d]) => (
              <button key={k} onClick={() => envoyer("disposition", { disposition: k })} className={cx("rounded-xl p-2 text-left ring-1 transition", (m.app.spec?.disposition ?? "barre") === k ? "ring-2 ring-[#303030]" : "ring-[#EBEBEB] hover:ring-[#B5B5B5]")}>
                <span className="relative block h-12 overflow-hidden rounded-lg bg-[#F6F6F6] ring-1 ring-black/5">
                  {k === "barre" && <span className="absolute inset-y-0 left-0 w-1/4" style={{ background: `${m.couleur}33` }} />}
                  {k !== "barre" && <span className="absolute inset-x-0 top-0 h-2.5" style={{ background: `${m.couleur}33` }} />}
                  {k === "onglets" && <span className="absolute inset-x-0 bottom-0 h-3" style={{ background: m.couleur }} />}
                </span>
                <span className="mt-1.5 block text-[12.5px] font-semibold">{t}</span>
                <span className="block text-[11px] leading-tight text-[#8A8A8A]">{d}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
            <div><p className="text-[12.5px] font-semibold text-[#616161]">Forme</p><div className="mt-2 flex gap-1.5">{FORMES_SAAS.map(([k, t]) => <button key={k} onClick={() => envoyer("forme", { forme: k })} className={cx("px-3 py-1.5 text-[12.5px] font-semibold ring-1", k === "carre" ? "rounded-sm" : k === "pilule" ? "rounded-full" : "rounded-lg", (m.app.spec?.forme ?? "arrondi") === k ? "bg-[#303030] text-white ring-[#303030]" : "ring-[#EBEBEB] hover:ring-[#B5B5B5]")}>{t}</button>)}</div></div>
            <div><p className="text-[12.5px] font-semibold text-[#616161]">Fond</p><div className="mt-2 flex gap-1.5">{FONDS_SAAS.map(([k, t, c]) => <button key={k} title={t} onClick={() => envoyer("fond", { fond: k })} className={cx("flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold ring-1", (m.app.spec?.fond ?? "blanc") === k ? "ring-2 ring-[#303030]" : "ring-[#EBEBEB] hover:ring-[#B5B5B5]")}><span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: c }} />{t}</button>)}</div></div>
          </div>
        </div>
      </div>
      {err && <p className="mt-3 text-[12.5px] text-[#B42318]">{err}</p>}
      {busy && busy !== "logo" && <p className="mt-3 text-[12px] text-[#8A8A8A]">Mise à jour…</p>}
    </Carte>
  );
}

// Espace sans projet : on part d'une idée, comme sur la page d'accueil (site, vidéo, SaaS, app web, blog).
// Partir d'un SaaS qui marche déjà et construire avec sa propre IA restent proposés, en second.
function PasEncore() {
  const nav = useNavigate();
  const [texte, setTexte] = useState(""), [choix, setChoix] = useState(null);
  const type = ((t) => (t === "app" ? "saas" : t))(choix ?? (texte.trim() ? typeDe(texte) : "site"));
  const lancer = (e) => {
    e?.preventDefault();
    const t = texte.trim();
    if (t.length < 4) return;
    try { localStorage.setItem("bingoo-idee", JSON.stringify(ideeAGarder(t.slice(0, 300), type))); localStorage.removeItem("bingoo-copie"); localStorage.removeItem("bingoo-parcours2"); } catch { /* stockage indisponible */ }
    nav(type === "video" ? "/explorer/motion" : "/explorer/idee");
  };
  return (
    <Carte className="mx-auto mt-10 max-w-2xl">
      <div className="py-4">
        {/atelier=1/.test(window.location.hash) && <p className="mb-4 rounded-xl bg-[#EEF4FF] px-4 py-3 text-center text-[14px] text-[#1E3A8A]">L'atelier s'ouvre dès que ton premier projet est construit. Décris ton idée juste en dessous : ensuite, tu modifies tout dans l'atelier.</p>}
        <h1 className="text-center text-[22px] font-bold">Qu'est-ce qu'on construit ?</h1>
        <p className="mt-1 text-center text-[14px] text-[#616161]">Décris simplement ce que tu veux. Mingoo comprend le bon type de projet, le construit, le teste et te l'ouvre dans l'atelier.</p>
        <form onSubmit={lancer} className="mt-5 rounded-2xl border border-[#E3E3E3] bg-white p-3">
          <label htmlFor="idee-espace" className="sr-only">Ton idée</label>
          <textarea id="idee-espace" value={texte} onChange={(e) => setTexte(e.target.value)} rows={3} maxLength={300} placeholder={type === "site" ? "Un site pour mon salon de coiffure à Lyon" : type === "outil" ? "Un simulateur de prêt immobilier" : type === "blog" ? "Un blog de recettes de saison" : type === "video" ? "Une vidéo pour présenter mon activité" : "Un logiciel de réservation pour les coiffeurs"}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) lancer(e); }} className="w-full resize-none bg-transparent px-1 text-[16px] outline-none placeholder:text-[#9B9B9B]" />
          <div className="mt-2 flex items-center gap-2">
            <details className="group relative">
              <summary className="cursor-pointer list-none rounded-full border border-[#E3E3E3] px-3 py-1.5 text-[12.5px] font-medium text-[#616161] hover:bg-[#FAFAFA]">
                {choix ? `Format : ${TYPES_IDEE.find(([k]) => k === choix)?.[1] ?? choix}` : "Mingoo choisit le format"}
              </summary>
              <div className="absolute bottom-full left-0 z-20 mb-2 flex min-w-max flex-wrap gap-1.5 rounded-xl border border-[#E3E3E3] bg-white p-2 shadow-lg">
                {TYPES_IDEE.map(([k, l]) => <button key={k} type="button" aria-pressed={type === k} onClick={() => setChoix(k)} className={cx("rounded-full border px-3 py-1.5 text-[12.5px] font-semibold", type === k ? "border-[#1A1A1A] bg-[#1A1A1A] text-white" : "border-[#E3E3E3] bg-white text-[#303030] hover:bg-[#FAFAFA]")}>{l}</button>)}
                {choix && <button type="button" onClick={() => setChoix(null)} className="rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[#616161] hover:bg-[#F4F4F4]">Automatique</button>}
              </div>
            </details>
            <button type="submit" disabled={texte.trim().length < 4} className="ml-auto rounded-full bg-[#1765E8] px-4 py-2 text-[14px] font-semibold text-white hover:brightness-110 disabled:opacity-50">Construire avec Mingoo →</button>
          </div>
          {!texte && <div className="mt-3 flex flex-wrap gap-1.5 border-t border-black/[.06] pt-3">{(EXEMPLES_IDEE[type] ?? []).map((x) => <button key={x} type="button" onClick={() => setTexte(x)} className="rounded-full bg-[#F4F4F4] px-3 py-1.5 text-[13px] text-[#303030] hover:bg-[#ECECEC]">{x}</button>)}</div>}
        </form>
        <p className="mt-5 text-[12.5px] font-semibold uppercase tracking-wider text-[#8A8A8A]">Ou autrement</p>
        <div className="mt-2 grid gap-2 text-left sm:grid-cols-2">
          <NavLink to="/explorer/connecteur" className="rounded-xl border border-[#E3E3E3] px-4 py-3 hover:bg-[#FAFAFA]"><span className="block text-[14px] font-semibold">Le faire avec ChatGPT ou Claude</span><span className="block text-[12.5px] text-[#616161]">Ton Claude ou ton ChatGPT construit avec Bingoo!, écran par écran.</span></NavLink>
        </div>
      </div>
    </Carte>
  );
}

const ICONES = {
  ligne: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />,
  stripe: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h4" /></>,
  domaine: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  video: <><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="m16 10.5 5-3v9l-5-3" /></>,
  clients: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><circle cx="17" cy="9" r="2.5" /><path d="M16 14.2a5 5 0 0 1 5.5 5" /></>,
};
const Ic = ({ k, className = "h-5 w-5" }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONES[k]}</svg>;

/** La mise à jour proposée ce mois-ci (site vitrine) : le membre la relit et l'envoie lui-même depuis l'atelier. */
function MiseAJourDuMois({ m }) {
  const nav = useNavigate();
  const d = new Date(), cle = `bingoo-maj-${m.app.id}-${d.getFullYear()}-${d.getMonth()}`;
  const [masque, setMasque] = useState(() => { try { return localStorage.getItem(cle) === "1"; } catch { return false; } });
  if (masque) return null;
  const p = miseAJourDuMois(d), mois = d.toLocaleDateString("fr-FR", { month: "long" });
  return (
    <Carte className="mt-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-[220px] flex-1">
          <p className="text-[12.5px] font-medium text-[#616161]">La mise à jour {/^[aeiou]/.test(mois) ? "d'" : "de "}{mois}</p>
          <p className="mt-1 text-[15px] font-semibold text-[#1A1A1A]">{p.titre}</p>
          <p className="mt-1 text-[13px] text-[#616161]">Un site qui bouge donne confiance. Tu relis la demande, tu l'ajustes si besoin, et Bingoo! s'en occupe (une modification).</p>
        </div>
        <div className="flex gap-2">
          <Bouton onClick={() => { try { localStorage.setItem(cle, "1"); } catch { /* navigation privée */ } setMasque(true); }}>Pas ce mois-ci</Bouton>
          <Bouton principal onClick={() => { try { sessionStorage.setItem("bingoo-demande", p.demande); } catch { /* navigation privée */ } nav("/explorer/atelier"); }}>Préparer cette mise à jour</Bouton>
        </div>
      </div>
    </Carte>
  );
}

// ---------------------------------------------------------------- Accueil : ses chiffres, le guide de lancement, son SaaS
function Accueil({ m, charger }) {
  const { ws } = useWs();
  const nav = useNavigate();
  const [ch, setCh] = useState(null);
  const [videos, setVideos] = useState(null);
  const [lance, setLance] = useState(null);
  const [ouvert, setOuvert] = useState(null);
  const [copie, setCopie] = useState(false);
  const lien = lienApp(m.app.slug, m.app.domaine_statut === "ok" ? m.app.domaine : null);
  useEffect(() => {
    fn("r/saas-app-reglages", { workspace_id: ws.id, app_id: m.app.id, quoi: "chiffres" }).then(setCh, () => setCh({}));
    fn("r/saas-videos", { workspace_id: ws.id, app_id: m.app.id }).then((r) => setVideos(r.videos?.length ?? 0), () => setVideos(0));
    if (m.domaine) supabase.from("saas_lancements").select("id").eq("workspace_id", ws.id).eq("domaine", m.domaine).maybeSingle().then(({ data }) => setLance(!!data));
    else setLance(false);
  }, [m.app.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const estSite = m.app?.spec?.type === "site";
  const etapes = estSite ? [
    { k: "ligne", t: "Mettre ton site en ligne", d: `${m.nom} est construit, vérifié et accessible à tes visiteurs.`, ok: true },
    { k: "domaine", t: "Ajouter ton nom de domaine", d: "Une adresse à ton nom est plus simple à retenir et plus professionnelle.", ok: m.app.domaine_statut === "ok", to: "/explorer/reglages-saas?onglet=domaine", cta: "Ajouter un domaine" },
    { k: "infos", t: "Vérifier les informations de ton commerce", d: "Horaires, adresse, téléphone, services et prix : vérifie ce que tes visiteurs doivent trouver immédiatement.", ok: false, to: "/explorer/atelier", cta: "Vérifier mon site" },
    { k: "partager", t: "Partager ton site", d: "Envoie simplement ton lien à tes clients et ajoute-le à tes réseaux.", ok: false, to: "/explorer/atelier", cta: "Ouvrir le partage" },
  ] : [
    { k: "ligne", t: "Mettre ton projet en ligne", d: `${m.nom} est construit, vérifié et en ligne, avec les comptes de tes clients.`, ok: true },
    { k: "stripe", t: "Encaisser tes clients", d: "Branche ton compte Stripe : l'argent de tes abonnés arrive directement chez toi, sans commission de Bingoo!.", ok: !!m.app.paiement?.actif, to: "/explorer/reglages-saas?onglet=encaisser", cta: "Brancher Stripe" },
    { k: "domaine", t: "Ajouter ton nom de domaine", d: "monsaas.fr au lieu d'une adresse Bingoo! : plus professionnel, et mieux référencé sur Google.", ok: m.app.domaine_statut === "ok", to: "/explorer/reglages-saas?onglet=domaine", cta: "Ajouter un domaine" },
    { k: "video", t: "Créer ta vidéo pub", d: "20 secondes animées à tes couleurs, prêtes pour TikTok, Reels et ta page d'accueil.", ok: videos > 0, to: "/explorer/video", cta: "Créer ma vidéo" },
    { k: "clients", t: "Trouver tes 10 premiers clients", d: "Ton plan jour par jour : où trouver tes clients et quoi leur dire.", ok: !!lance, to: "/explorer/clients", cta: "Voir mon plan" },
  ];
  const faites = etapes.filter((e) => e.ok).length;
  const premier = etapes.find((e) => !e.ok)?.k ?? null;
  const vu = ouvert === undefined ? null : (ouvert ?? premier);
  const kpi = ch?.site ? [["Visiteurs", ch?.visites_30j ?? null, "30 derniers jours"], ["Demandes ce mois-ci", ch?.demandes?.mois ?? null, "contacts reçus par ton site"], ["Demandes au total", ch?.demandes?.total ?? null, "ce que ton site t'a apporté"], ["Formulaire", ch?.demandes?.total ? "Actif" : "En attente", ch?.demandes?.total ? "les demandes arrivent par e-mail" : "la 1re demande arrivera par e-mail"]]
    : [["Visiteurs", ch?.visites_30j ?? null, "30 derniers jours"], ["Comptes créés", ch?.comptes ?? null, ch?.nouveaux_7j ? `+${ch.nouveaux_7j} cette semaine` : "au total"], ["Clients payants", ch?.abonnes ?? null, ch?.essais ? `${ch.essais} en essai` : "abonnés actifs"], ["Revenu mensuel", ch ? eur(ch.mrr) : null, "abonnements en cours"]];

  return (
    <>
      <Tete icone={<Tuile m={m} />} titre={m.nom}
        sous={<span className="inline-flex flex-wrap items-center gap-x-2"><span className="inline-flex items-center gap-1.5 rounded-full bg-[#CDFEE1] px-2 py-0.5 text-[12px] font-semibold text-[#0C5132]"><span className="h-1.5 w-1.5 rounded-full bg-[#29845A]" />En ligne</span>
          <button onClick={() => navigator.clipboard?.writeText(lien).then(() => { setCopie(true); setTimeout(() => setCopie(false), 1600); })} className="truncate hover:text-[#1A1A1A] hover:underline">{copie ? "Lien copié" : lien.replace(/^https?:\/\//, "")}</button></span>}
        actions={<><Bouton onClick={() => window.open(lien, "_blank", "noopener")}>Voir en ligne</Bouton><Bouton principal onClick={() => nav("/explorer/atelier")}>Ouvrir l'atelier</Bouton></>} />

      <Carte pad={false}>
        <div className="grid grid-cols-2 divide-[#EBEBEB] lg:grid-cols-4 lg:divide-x">
          {kpi.map(([l, v, sous], i) => (
            <div key={l} className={cx("p-4", i < 2 && "border-b border-[#EBEBEB] lg:border-b-0", i % 2 === 0 && "border-r border-[#EBEBEB] lg:border-r-0")}>
              <p className="text-[12.5px] font-medium text-[#616161] underline decoration-dotted decoration-[#B5B5B5] underline-offset-4">{l}</p>
              <p className="mt-1.5 text-[22px] font-bold leading-none tnum text-[#1A1A1A]">{v ?? (ch ? 0 : "…")}</p>
              <p className="mt-1.5 text-[12px] text-[#8A8A8A]">{sous}</p>
            </div>
          ))}
        </div>
      </Carte>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Carte titre="Ton projet" sous="Ce que voient tes clients" actions={<Bouton onClick={() => window.open(lien, "_blank", "noopener")}>Ouvrir</Bouton>}>
          <div className="relative aspect-[16/10] overflow-hidden rounded-lg ring-1 ring-[#EBEBEB]">
            <iframe key={m.app.version} title={`Aperçu de ${m.nom}`} src={lien} tabIndex={-1} className="pointer-events-none absolute left-0 top-0 h-[300%] w-[300%] origin-top-left scale-[.3333] border-0" />
          </div>
        </Carte>
        <div className="space-y-4">
          <Carte titre="Atelier" sous="Demande un changement en une phrase et regarde-le arriver en direct.">
            <Bouton principal className="w-full" onClick={() => nav("/explorer/atelier")}>Ouvrir l'atelier</Bouton>
            {ch?.quota && <p className="mt-2 text-center text-[12px] text-[#8A8A8A] tnum">{ch.quota.modifications} sur {ch.quota.modifier} modifications utilisées ce mois-ci</p>}
          </Carte>
          {estSite ? (
            <Carte titre="Partager ton site" sous="Ton lien public est prêt à être envoyé à tes clients.">
              <Bouton className="w-full" onClick={() => navigator.clipboard?.writeText(lien).then(() => { setCopie(true); setTimeout(() => setCopie(false), 1600); })}>{copie ? "Lien copié" : "Copier le lien"}</Bouton>
            </Carte>
          ) : (
            <Carte titre="Mon dossier" sous="Le marché, ton plan chiffré sur 12 mois, tes concurrents et les risques à éviter.">
              <Bouton className="w-full" onClick={() => nav("/explorer/dossier")}>Ouvrir mon dossier</Bouton>
            </Carte>
          )}
        </div>
      </div>
      {ch?.jours && <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Visites ch={ch} />
        <div className="space-y-4"><LogoEspace ws={ws} m={m} /><Securite s={ch.securite} nav={nav} /></div>
      </div>}

      {ch?.site && <MiseAJourDuMois m={m} />}
      <EnBref m={m} />

      <Carte className="mt-4" pad={false}>
        <div className="px-4 pt-4">
          <h2 className="text-[14px] font-semibold">Guide de lancement</h2>
          <p className="mt-0.5 text-[13px] text-[#616161]">{estSite ? "Les quelques vérifications utiles pour que ton site soit prêt à être envoyé à tes clients." : "Les étapes qui transforment ton projet en ligne en un projet qui encaisse."}</p>
          <div className="mt-3 flex items-center gap-3"><span className="text-[12.5px] text-[#616161] tnum">{faites} sur {etapes.length} tâches terminées</span><div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#EBEBEB]"><div className="h-full rounded-full bg-[#303030] transition-all duration-700" style={{ width: `${(faites / etapes.length) * 100}%` }} /></div></div>
        </div>
        <ul className="mt-3 p-2">
          {etapes.map((e) => {
            const o = vu === e.k;
            return (
              <li key={e.k} className={cx("rounded-xl transition", o && "bg-[#F7F7F7]")}>
                <button onClick={() => setOuvert(o ? undefined : e.k)} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left hover:bg-[#F7F7F7]">
                  {e.ok ? <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#303030] text-white"><svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>
                    : <span className="h-5 w-5 shrink-0 rounded-full border-[1.5px] border-dashed border-[#8A8A8A]" />}
                  <span className={cx("flex-1 text-[13.5px]", o ? "font-semibold" : "font-medium", e.ok && !o && "text-[#616161]")}>{e.t}</span>
                </button>
                {o && (
                  <div className="flex items-start gap-4 px-2.5 pb-4 pl-[42px]">
                    <div className="flex-1">
                      <p className="text-[13px] text-[#616161]">{e.d}</p>
                      {!e.ok && e.to && <Bouton principal className="mt-3" onClick={() => nav(e.to)}>{e.cta}</Bouton>}
                    </div>
                    <span className="hidden h-[84px] w-[84px] shrink-0 place-items-center rounded-2xl sm:grid" style={{ background: `${m.couleur}14`, color: m.couleur }}><Ic k={e.k} className="h-9 w-9" /></span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Carte>

      {/* Les réglages du projet, regroupés en bas : apparence, textes et prix, informations légales */}
      <h2 className="mt-10 mb-1 text-[18px] font-semibold text-[#1A1A1A]">Réglages de {m.nom}</h2>
      <Identite m={m} charger={charger} />
      {!estSite && <Textes m={m} charger={charger} />}
      <Legal m={m} charger={charger} />

    </>
  );
}

// ---------------------------------------------------------------- Premiers clients d'un SITE : le plan du commerce de proximité
// 10 étapes concrètes, chacune avec le texte prêt à copier (fiche Google, message à l'entourage, groupes du quartier, flyer, avis)
// Gardé pour plus tard : le plan des sites n'est plus affiché (29 nov. 2026, plan clients réservé aux SaaS)
// eslint-disable-next-line no-unused-vars
function PlanSite({ m }) {
  const toast = useToast();
  const sp = m.app.spec ?? {}, st = sp.site ?? {};
  // Le lien à partager : son domaine, sinon la page du site sur Bingoo! (avec son titre et son aperçu de partage)
  const lien = m.app.domaine_statut === "ok" && m.app.domaine ? `https://${m.app.domaine}/` : `https://www.bingoo.fr/s/${m.app.slug}`;
  const cle = "bingoo-plan-site-" + m.app.id;
  const [faits, setFaits] = useState(() => lire(cle) ?? []);
  const cocher = (k) => { const n = faits.includes(k) ? faits.filter((x) => x !== k) : [...faits, k]; setFaits(n); try { localStorage.setItem(cle, JSON.stringify(n)); } catch { /* stockage indisponible */ } };
  const copier = (t) => { navigator.clipboard?.writeText(t).then(() => toast("Copié"), () => toast("Sélectionne le texte pour le copier", "bad")); };
  const metier = (st.metier || "").toLowerCase(), ville = st.ville || "", ou = ville ? ` à ${ville}` : "";
  const services = (sp.demo?.services ?? []).slice(0, 4).map((x) => x.titre).join(", ").toLowerCase();
  const lancement = st.modele === "lancement";
  // « Je suis coiffeuse » marche pour un métier, pas pour un produit : on parle alors du projet
  const qui = metier ? (lancement ? `je lance ${sp.nom}, ${metier}` : `je suis ${metier}${ou}`) : `je lance ${sp.nom}`;
  const lienSrc = (src) => lien + (lien.includes("?") ? "&" : "?") + "src=" + src;
  const etapes = lancement ? [
    ["verifier", "Vérifie ta page", "Ta promesse, ta date de lancement et ton offre de bienvenue : relis-les comme un inconnu. Pour changer un texte, demande-le à l'atelier.", null, { l: "Ouvrir ma page", href: lien }],
    ["domaine", "Branche ton nom de domaine", "Une adresse en ton nom (ex. " + (sp.nom || "monprojet").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "") + ".fr) inspire confiance. Le nom s'achète chez le fournisseur de ton choix (quelques euros par an) ; le branchement est compris dans ta formule.", null, { l: "Réglages", to: "/explorer/reglages-saas" }],
    ["entourage", "Préviens 20 personnes de ton entourage", "Tes premiers inscrits viennent de tes proches. Envoie ce message un par un (pas en groupe), par SMS ou WhatsApp.", `Coucou ! Je lance ${sp.nom}${metier ? ", " + metier : ""} 🎉 ${sp.pitch ?? ""}\nTu peux t'inscrire ici pour être prévenu(e) le jour J : ${lienSrc("proches")}\nEt si tu connais quelqu'un que ça peut intéresser, transfère-lui. Merci !`],
    ["communautes", "Parle de ton projet là où sont tes futurs clients", "Groupes Facebook, forums, Reddit, LinkedIn, Discord : présente le problème que tu règles et demande leur avis avant de donner ton lien.", `Bonjour à tous ! Je prépare ${sp.nom} : ${(sp.pitch ?? "").replace(/\s*Inscrivez-vous[^.]*\.?/i, "")}\nAvant de lancer, j'aimerais votre avis : qu'est-ce qui vous manque aujourd'hui ? Pour être prévenu du lancement : ${lienSrc("groupes")}`],
    ["sources", "Un lien différent pour chaque endroit", "Ajoute ?src=… à ton lien (instagram, linkedin, newsletter…) : ton espace gérant te dira d'où viennent tes inscrits, et tu sauras où insister.", `${lienSrc("instagram")}\n${lienSrc("linkedin")}\n${lienSrc("newsletter")}`],
    ["reseaux", "Mets ton lien partout", "Bio Instagram, page LinkedIn, signature d'e-mail : chaque endroit où l'on te croise doit mener à ta page."],
    ["objectif", "Vise 100 inscrits avant de lancer", "C'est le signe que l'idée intéresse. En dessous de 30 après deux semaines, change ta promesse (atelier) plutôt que d'insister."],
    ["ecrire", "Écris à tes inscrits", "Un message court quand tu avances, puis le jour J avec l'offre de bienvenue. Depuis « Inscrits », bouton « Écrire à tous ».", null, { l: "Mes inscrits", href: lien }],
  ] : [
    ["verifier", "Vérifie ton site", "Tes prix, tes horaires, ton téléphone et ta zone : c'est la première chose que regardent tes futurs clients. Ouvre ton site, clique sur « Espace gérant » en bas de page.", null, { l: "Ouvrir mon site", href: lien }],
    ["domaine", "Branche ton nom de domaine", "Un site en ton nom (ex. " + (sp.nom || "monsite").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "") + ".fr) inspire confiance et se retient. Le nom s'achète chez le fournisseur de ton choix (quelques euros par an) ; le branchement est compris dans ta formule.", null, { l: "Réglages", to: "/explorer/reglages-saas" }],
    ["encaisser", "Encaisse en ligne (facultatif)", "Branche ta clé Stripe dans Réglages › Paiements : un bouton « Payer en ligne » apparaît sur chaque service qui a un prix. L'argent arrive directement chez toi, sans commission de Bingoo!.", null, { l: "Brancher Stripe", href: "#/explorer/reglages-saas?onglet=encaisser" }],
    ["blog", "Écris ton premier article", "Une question que tes clients te posent souvent ? Donne-la comme sujet : Bingoo! écrit un article utile, lu par Google, qui mène vers ton site. Tu le relis avant tout.", null, { l: "Ouvrir le blog", href: "#/explorer/reglages-saas?onglet=blog" }],
    ["google", "Crée ta fiche Google", "Une grande partie de tes futurs clients te cherchent sur Google Maps. Gratuit, 15 minutes : mets ton site, tes horaires et cette description.", `${sp.nom} : ${metier}${ou}. ${sp.pitch ?? ""} ${services ? "Services : " + services + "." : ""} Demande en ligne : ${lien}`, { l: "Google Business Profile", href: "https://www.google.com/business/" }],
    ["entourage", "Préviens 20 personnes de ton entourage", "Famille, amis, anciens clients, voisins : les premiers clients viennent presque toujours de là. Envoie-leur ce message un par un (pas en groupe), par SMS ou WhatsApp.", `Coucou ! Je lance mon activité${metier ? " de " + metier : ""}${ou} 🎉 Mon site est en ligne : ${lien}\nSi tu connais quelqu'un que ça peut intéresser, tu peux lui transférer ? Ça m'aiderait beaucoup. Merci !`],
    ["quartier", "Publie dans les groupes de ton quartier", "Groupes Facebook de ta ville (« Tu es de " + (ville || "ta ville") + " si… », entraide, bons plans), Nextdoor, le panneau de ta boulangerie. Une publication simple, avec une photo de toi au travail.", `Bonjour à tous ! ${qui.charAt(0).toUpperCase() + qui.slice(1)} et je viens de lancer mon activité. ${sp.pitch ?? ""} Toutes les infos et les prix sont sur mon site : ${lien} N'hésitez pas si vous avez des questions !`],
    ["reseaux", "Mets ton lien partout", "Dans ta bio Instagram, ta page Facebook, ton statut WhatsApp, ta signature d'e-mail. Chaque endroit où l'on te croise doit mener à ton site."],
    ["flyers", "Imprime 50 flyers ou cartes", "Dépose-les chez les commerçants voisins qui touchent les mêmes clients (et propose-leur de faire pareil chez toi). Texte prêt pour le flyer :", `${sp.nom}\n${st.metier || ""}${ou}\n${sp.slogan ?? ""}\n${st.cta || "Contact"} : ${lien}`],
    ["local", "Soigne ton référencement local", "Google classe mieux un professionnel dont le nom, l'adresse (ou la zone) et le téléphone sont écrits exactement pareil partout : ton site, ta fiche Google, tes réseaux, les annuaires. Garde aussi " + (ville ? "« " + ville + " »" : "ta ville") + " dans ton accroche et tes services (atelier : « ajoute " + (ville || "ma ville") + " dans l'accroche »).", `${sp.nom}\n${st.metier || ""}${ou}\nTéléphone : à recopier à l'identique partout\n${lien}`],
    ["annuaires", "Inscris-toi dans les annuaires gratuits", "PagesJaunes, l'annuaire de ta mairie, les sites de ton métier. Chaque inscription avec le lien de ton site t'aide aussi à monter sur Google.", null, { l: "PagesJaunes pro", href: "https://www.solocal.com/" }],
    ["avis", "Demande un avis Google à chaque client content", "Les vrais avis sont ce qui fait choisir quelqu'un plutôt qu'un autre près de chez soi. Demande-le le jour même, avec ce message.", `Merci encore pour votre confiance ! Si vous avez été satisfait, un petit avis sur Google m'aiderait énormément à me faire connaître : il suffit de chercher « ${sp.nom} » sur Google Maps. Merci 🙏`],
    ["reponse", "Réponds à chaque demande en moins d'une heure", "Tu reçois chaque demande de ton site par e-mail. Une réponse rapide, c'est souvent le client gagné : celui qui répond le premier l'emporte.", null, { l: "Mes demandes", href: lien }],
  ];
  const n = faits.length;
  return (
    <>
      <Tete titre="Premiers clients" sous={lancement ? `Ton plan pour réunir tes premiers inscrits avant le lancement de ${m.nom} : ${etapes.length} étapes.` : `Ton plan pour remplir l'agenda de ${m.nom} : ${etapes.length} étapes, la plupart prennent moins de 15 minutes.`} />
      <Carte className="mb-4" titre={`${n} / ${etapes.length} étapes faites`}>
        <div className="h-2 overflow-hidden rounded-full bg-[#EDEDED]"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(n / etapes.length) * 100}%` }} /></div>
      </Carte>
      <div className="space-y-3">{etapes.map(([k, titre, texte, modele, lienEt], i) => { const fait = faits.includes(k); return (
        <Carte key={k} className={fait ? "opacity-70" : ""}>
          <div className="flex items-start gap-3">
            <button onClick={() => cocher(k)} aria-pressed={fait} aria-label={fait ? "Marquer à faire" : "Marquer fait"} className={cx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[12px] font-bold", fait ? "border-accent bg-accent text-white" : "border-[#CFCFCF] text-[#8A8A8A]")}>{fait ? "✓" : i + 1}</button>
            <div className="min-w-0 flex-1">
              <p className={cx("font-semibold text-[15px]", fait && "line-through")}>{titre}</p>
              <p className="mt-0.5 text-[13.5px] text-[#616161]">{texte}</p>
              {modele && <div className="mt-2 rounded-xl bg-[#F7F7F5] p-3"><p className="whitespace-pre-line text-[13.5px]">{modele}</p><button onClick={() => copier(modele)} className="mt-2 rounded-lg border border-[#DADADA] bg-white px-3 py-1 text-[12.5px] font-semibold hover:border-[#303030]">Copier le texte</button></div>}
              {lienEt && (lienEt.href ? <a href={lienEt.href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[13px] font-semibold text-accent-dark hover:underline">{lienEt.l} →</a> : <NavLink to={lienEt.to} className="mt-2 inline-block text-[13px] font-semibold text-accent-dark hover:underline">{lienEt.l} →</NavLink>)}
            </div>
          </div>
        </Carte>
      ); })}</div>
    </>
  );
}

// ---------------------------------------------------------------- Premiers clients : le plan jour par jour, à partir du SaaS modèle
function Clients({ m }) {
  // 29 nov. 2026 : le plan des premiers clients est réservé aux SaaS (un site ou un outil se partage par son lien)
  if (m.app?.spec?.type === "site" || m.app?.spec?.type === "outil") return <><Tete titre="Faire connaître ton projet" sous={`${m.nom} s'ouvre directement : il suffit d'envoyer son lien.`} /><Carte><p className="text-[14.5px] text-[#303030]">Une app web n'a pas de clients à démarcher. Partage son lien à tes proches, sur tes réseaux ou dans les groupes où se trouvent ceux qui en ont besoin. Le bouton « Publié · Partager » de l'atelier te donne le lien, WhatsApp et l'e-mail.</p></Carte></>;
  return <ClientsSaas m={m} />;
}
function ClientsSaas({ m }) {
  const [s, setS] = useState(undefined);
  useEffect(() => {
    if (!m.domaine) { setS(null); return; }
    const garde = lire("bingoo-mon-saas-modele");
    if (garde?.domaine === m.domaine) { setS(garde); return; }
    supabase.from("saas_liste").select("*").eq("domaine", m.domaine).maybeSingle().then(({ data }) => setS(data ? { ...data, canaux: data.canaux ?? data.succes?.canaux ?? [], mrr: data.mrr ?? data.succes?.mrr ?? null } : null));
  }, [m.domaine]);
  const [r, setR] = useState(() => lire("bingoo-parcours2") ?? {});
  // Les questions qui n'ont pas été posées avant le paiement : elles affinent le plan (ce qu'il refuse, son budget)
  const maj = (n) => { setR(n); try { localStorage.setItem("bingoo-parcours2", JSON.stringify(n)); } catch { /* stockage indisponible */ } };
  const refus = r.refus ?? [];
  const OPT_REFUS = [["appeler", "Démarcher des inconnus"], ["video", "Me montrer en vidéo"], ["ecrire", "Écrire du contenu chaque semaine"], ["pub", "Payer de la publicité"]];
  return (
    <>
      <Tete titre="Premiers clients" sous={`Ton plan pour trouver les 10 premiers clients de ${m.nom}, une étape par jour.`} />
      <Carte className="mb-4" titre="Affine ton plan en 30 secondes" sous="Ce que tu refuses de faire : Bingoo! retire ces méthodes de ton plan et de tes messages.">
        <div className="flex flex-wrap gap-2">{OPT_REFUS.map(([k, l]) => { const on = refus.includes(k); return <button key={k} onClick={() => maj({ ...r, refus: on ? refus.filter((x) => x !== k) : [...refus, k] })} className={cx("rounded-full border px-3.5 py-1.5 text-[13px] font-semibold", on ? "border-[#303030] bg-[#303030] text-white" : "border-[#E3E3E3] bg-white hover:border-[#8A8A8A]")}>{on ? "✕ " : ""}{l}</button>; })}</div>
        <p className="mt-2 text-[12px] text-[#8A8A8A]">{refus.length ? "Mis de côté dans ton plan. Clique à nouveau pour les remettre." : "Rien de refusé : toutes les méthodes te sont proposées."}</p>
      </Carte>
      {s === undefined ? <div className="py-16 grid place-items-center"><Spinner /></div>
        : s ? <PremiersClients s={s} a={angleDe(s, r)} r={r} app={m.app} />
          : <Carte><p className="text-[13.5px] text-[#616161]">Le plan se prépare à partir du SaaS modèle : il n'est pas encore disponible pour ton projet.</p></Carte>}
    </>
  );
}

// ---------------------------------------------------------------- Vidéo pub
function Video({ m }) {
  const loc = useLocation();
  const angle = new URLSearchParams(loc.search).get("angle") ?? "";
  const lien = lienApp(m.app.slug, m.app.domaine_statut === "ok" ? m.app.domaine : null);
  return (
    <>
      <Tete titre="Vidéo pub" sous="Une pub animée de 20 secondes, à tes couleurs, prête pour TikTok, Reels et Shorts." />
      <Carte className="clair" pad={false}>
        <Suspense fallback={<div className="py-16 grid place-items-center"><Spinner /></div>}><VideoPub app={m.app} lien={lien} nu angleInitial={angle} /></Suspense>
      </Carte>
    </>
  );
}

// ---------------------------------------------------------------- Réglages du SaaS, rangés comme les paramètres de Shopify
const SECTIONS = [["encaisser", "Paiements", "stripe"], ["blog", "Blog", null], ["pages", "Pages", null], ["photos", "Photos", null], ["automatisations", "Automatisations", null], ["seo", "Référencement", null], ["domaine", "Nom de domaine", "domaine"], ["connecteurs", "Connecteurs", null], ["emails", "E-mails", null], ["ia", "Assistant intégré", null], ["prix", "Prix testés", null], ["lancement", "Kit de lancement", null], ["croissance", "Croissance", null], ["jumeau", "Nouveautés du modèle", null], ["monde", "Visibilité et revente", null], ["mobile", "Application mobile", null], ["versions", "Versions", null], ["code", "Code source", null]];
function ExportProjet({ app, nom }) {
  const { ws } = useWs();
  const [occupe, attendre] = useState(false);
  const [message, informer] = useState("");
  async function exporter() {
    attendre(true);
    informer("");
    try {
      const fichier = await fn("v/export", { workspace_id: ws.id, app_id: app.id });
      if (!(fichier instanceof Blob) || !fichier.size) throw new Error("Archive indisponible. Réessaie.");
      const lien = document.createElement("a");
      lien.href = URL.createObjectURL(fichier);
      lien.download = `bingoo-${app.id}.zip`;
      document.body.append(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
      informer("Téléchargement lancé. Consulte projet.json pour vérifier les données incluses.");
    } catch (e) { informer(e.message); }
    finally { attendre(false); }
  }
  return <section className="mb-5 rounded-2xl border border-[#D9E1EC] bg-white p-5">
    <h2 className="font-semibold text-[#0B1B33]">Exporter {nom}</h2>
    <p className="mt-1 mb-3 max-w-2xl text-sm text-slate-600">Le ZIP contient les écrans, les dossiers et les décisions. Il inclut les données de ton espace SaaS si tu utilises la même adresse vérifiée. Les espaces privés de tes clients et les pièces jointes restent exclus.</p>
    <button className="rounded-xl bg-[#0B1B33] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={occupe} onClick={exporter}>{occupe ? "Préparation…" : "Télécharger le ZIP"}</button>
    <p className="mt-2 text-xs text-slate-600" role="status">{message || "Réservé au propriétaire de l’espace. 8 Mio maximum avant compression."}</p>
  </section>;
}

function Reglages({ m, charger }) {
  const loc = useLocation();
  const nav = useNavigate();
  const o = new URLSearchParams(loc.search).get("onglet") ?? "encaisser";
  const estSite = m.app?.spec?.type === "site";
  const SITE_SECTIONS = new Set(["encaisser", "blog", "pages", "photos", "seo", "domaine", "emails", "versions"]);
  const visibles = SECTIONS.filter(([k]) => (!estSite || SITE_SECTIONS.has(k)));
  const sec = visibles.find((x) => x[0] === o) ?? visibles[0];
  const connus = new Set(ONGLETS_APP.map(([k]) => k));
  return (
    <>
      <Tete titre="Réglages du projet" sous={estSite ? `Les réglages utiles de ${m.nom} : pages, photos, référencement, domaine et e-mails.` : `Les réglages de ${m.nom} : paiements, domaine, e-mails, assistant intégré, versions et code.`} />
      {!estSite && <ExportProjet key={m.app.id} app={m.app} nom={m.nom} />}
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <Carte pad={false} className="h-fit">
          <nav className="p-1.5">
            {visibles.filter(([k]) => connus.has(k)).map(([k, l]) => (
              <button key={k} onClick={() => nav(`/explorer/reglages-saas?onglet=${k}`, { replace: true })}
                className={cx("flex w-full items-center rounded-lg px-2.5 py-2 text-left text-[13.5px] font-medium", o === k ? "bg-[#F1F1F1] font-semibold text-[#1A1A1A]" : "text-[#303030] hover:bg-[#F7F7F7]")}>{l}</button>
            ))}
          </nav>
        </Carte>
        <Carte titre={sec[1]} className="clair min-w-0">
          <ReglagesApp app={m.app} projet={m.projet} onChange={charger} nu onglet={sec[0]} />
        </Carte>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Ce qui marche : comment le SaaS modèle et ceux de sa catégorie trouvent leurs clients
const COMMENT = {
  "SEO": "Des pages qui répondent aux recherches Google de tes clients, une ou deux par semaine.",
  "Blog": "Des articles utiles sur leurs problèmes, qui mènent vers ton essai gratuit.",
  "Content marketing": "Guides, modèles et petits outils gratuits qui attirent tes clients idéaux.",
  "Newsletter": "Une lettre régulière qui garde tes visiteurs au chaud jusqu'à l'achat.",
  "Email marketing": "Une série d'e-mails après l'inscription pour transformer l'essai en abonnement.",
  "X / Twitter": "Construire en public : tes chiffres, tes nouveautés, tes leçons.",
  "LinkedIn": "Un post par semaine sur les problèmes de tes clients, là où sont les décideurs.",
  "Instagram": "Des vidéos courtes qui montrent le résultat, avant et après.",
  "TikTok": "Des vidéos courtes et concrètes : le problème, puis ton outil qui le règle.",
  "YouTube": "Des tutoriels qui montrent comment résoudre leur problème avec ton outil.",
  "Facebook": "Les groupes où ton public pose ses questions, et ta page.",
  "Reddit": "Répondre utilement dans les communautés de ta niche, avant de parler de toi.",
  "Product Hunt": "Un lancement d'un jour pour une première vague d'utilisateurs.",
  "Hacker News": "Un « Show HN » sincère quand ton outil intéresse les développeurs.",
  "Cold email": "Des e-mails courts et personnalisés à une liste de clients idéaux.",
  "Cold DM": "Des messages privés personnalisés aux bonnes personnes.",
  "Cold calling": "Appeler directement les entreprises qui ont le problème.",
  "Partnerships": "S'associer à un outil ou un pro qui a déjà tes clients.",
  "Affiliate": "Des partenaires qui touchent une commission sur chaque client apporté.",
  "Referral program": "Tes clients invitent leurs proches contre un mois offert.",
  "Influencers": "Des créateurs de ta niche qui présentent ton outil à leur audience.",
  "Word of mouth": "Un produit si utile que tes clients en parlent d'eux-mêmes.",
  "Google Ads": "Des annonces sur les recherches où tes clients sont prêts à acheter.",
  "Meta Ads": "Des pubs Facebook et Instagram ciblées sur ton public.",
  "TikTok Ads": "Des pubs vidéo courtes, dans le style natif de TikTok.",
  "LinkedIn Ads": "Des pubs ciblées par métier et taille d'entreprise.",
  "YouTube Ads": "Des pubs vidéo avant les tutoriels que regarde ton public.",
  "App store optimization": "Une fiche App Store optimisée sur les bons mots-clés.",
  "Discord": "Une communauté où tes utilisateurs s'entraident.",
  "Pinterest": "Des épingles qui renvoient vers tes guides et modèles.",
  "Events & conferences": "Les salons et événements où se retrouvent tes clients.",
  "Forums": "Les forums spécialisés où ton public cherche des solutions.",
};
const mrr$ = (n) => n == null ? "—" : n >= 1e4 ? `${Math.round(n / 1e3)} k$` : `${Math.round(n).toLocaleString("fr-FR")} $`;
function CeQuiMarche({ m }) {
  const nav = useNavigate();
  const [d, setD] = useState(undefined);
  useEffect(() => { if (!m.domaine) { setD(null); return; } supabase.rpc("saas_ce_qui_marche", { dom: m.domaine }).then(({ data }) => setD(data ?? null)); }, [m.domaine]);
  if (d === undefined) return <div className="py-24 grid place-items-center"><Spinner /></div>;
  const mo = d?.modele;
  const petite = !d || (d.categorie?.total ?? 0) < 5;
  const liste = petite ? (d?.tous?.canaux ?? []) : (d?.canaux ?? []);
  const base = petite ? d?.tous?.total : d?.categorie?.total;
  const max = Math.max(1, ...liste.map((c) => c.n));
  const siens = new Set(mo?.canaux ?? []);
  const video = [...siens].some((c) => /TikTok|Instagram|YouTube|Meta Ads/.test(c));
  // Le canal le plus rentable (revenu médian le plus haut, parmi ceux utilisés par au moins 5 SaaS)
  const rentable = [...liste].filter((c) => c.n >= 5).sort((a, b) => b.mediane - a.mediane)[0]?.canal;
  return (
    <>
      <Tete titre="Ce qui marche" sous={mo ? `Comment ${mo.nom} et les SaaS qui lui ressemblent trouvent leurs clients, d'après leurs chiffres vérifiés.` : "Les méthodes qui rapportent, d'après les chiffres vérifiés des SaaS."} />
      {mo && (
        <Carte titre={`Comment ${mo.nom} trouve ses clients`} sous={`Le SaaS dont ${m.nom} est inspiré · ${mo.categorie}`}>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-[#EBEBEB] sm:grid-cols-4">
            {[["Revenu mensuel", mrr$(mo.mrr), "vérifié"], ["Visiteurs", mo.visiteurs != null ? Number(mo.visiteurs).toLocaleString("fr-FR") : "—", "par mois"], ["Autorité Google", mo.autorite != null ? `${Math.round(mo.autorite)}/100` : "—", "plus c'est haut, mieux il se classe"], ["Par visiteur", mo.par_visiteur != null ? `${Number(mo.par_visiteur).toLocaleString("fr-FR")} $` : "—", "de revenu"]].map(([l, v, s]) => (
              <div key={l} className="bg-white p-3"><p className="text-[12px] text-[#616161]">{l}</p><p className="mt-0.5 text-[18px] font-bold tnum">{v}</p><p className="text-[11.5px] text-[#8A8A8A]">{s}</p></div>
            ))}
          </div>
          {mo.canaux?.length ? (
            <ul className="mt-4 divide-y divide-[#EBEBEB]">
              {mo.canaux.map((c) => (
                <li key={c} className="flex items-start gap-3 py-2.5">
                  <span className="mt-0.5 shrink-0 rounded-md bg-[#F1F1F1] px-2 py-0.5 text-[12.5px] font-semibold">{nomCanal(c)}</span>
                  <p className="text-[13.5px] text-[#303030]">{COMMENT[c] ?? "Un canal qu'il utilise pour trouver ses clients."}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-[13.5px] text-[#616161]">{mo.nom} ne déclare pas ses canaux. Regarde ce qui marche chez les SaaS qui lui ressemblent, juste en dessous.</p>}
          {mo.persona && <p className="mt-3 rounded-lg bg-[#F7F7F7] px-3 py-2 text-[13px] text-[#616161]"><b className="text-[#303030]">Ses clients :</b> {mo.persona}</p>}
        </Carte>
      )}

      <Carte className="mt-4" titre={petite ? "Ce qui rapporte chez les SaaS vérifiés" : `Ce qui rapporte en ${mo?.categorie ?? "ce moment"}`}
        sous={`D'après ${Number(base ?? 0).toLocaleString("fr-FR")} SaaS au revenu vérifié qui déclarent leurs canaux${petite && mo ? " (sa catégorie en compte trop peu)" : ""}.`}>
        {!liste.length ? <p className="text-[13.5px] text-[#616161]">Pas encore assez de données.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-[13.5px]">
              <thead><tr className="text-left text-[12px] text-[#616161]"><th className="pb-2 font-medium">Canal</th><th className="pb-2 font-medium">Utilisé par</th><th className="pb-2 font-medium">Revenu médian</th>{!petite && <th className="pb-2 font-medium">Exemples</th>}</tr></thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {liste.map((c) => (
                  <tr key={c.canal}>
                    <td className="py-2.5 pr-3"><span className="flex flex-wrap items-center gap-1.5"><span className="font-semibold">{nomCanal(c.canal)}</span>{c.canal === rentable && <span className="whitespace-nowrap rounded-full bg-[#FFF1E3] px-1.5 py-0.5 text-[11px] font-semibold text-[#8A4B00]">le plus rentable</span>}{siens.has(c.canal) && <span className="whitespace-nowrap rounded-full bg-[#CDFEE1] px-1.5 py-0.5 text-[11px] font-semibold text-[#0C5132]">ton modèle aussi</span>}</span></td>
                    <td className="py-2.5 pr-3"><div className="flex items-center gap-2"><div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#EBEBEB]"><div className="h-full rounded-full bg-[#303030]" style={{ width: `${(c.n / max) * 100}%` }} /></div><span className="whitespace-nowrap tnum text-[#616161]">{c.n} sur {base}</span></div></td>
                    <td className="whitespace-nowrap py-2.5 pr-3 tnum font-semibold">{mrr$(c.mediane)}<span className="font-normal text-[#8A8A8A]"> /mois</span></td>
                    {!petite && <td className="py-2.5 text-[13px] text-[#616161]">{(c.exemples ?? []).map((e, i) => <span key={e.domaine}>{i > 0 && ", "}<button onClick={() => nav(`/explorer/${e.domaine}`)} className="hover:text-[#1A1A1A] hover:underline">{e.nom}</button> <span className="text-[#8A8A8A]">{mrr$(e.mrr)}</span></span>)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Carte>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Carte titre={mo ? `Les publicités de ${mo.nom}` : "Ses publicités"} sous="Relevées dans la bibliothèque publicitaire officielle de Meta. Une pub qui tourne depuis longtemps est une pub qui rapporte.">
          {d?.pubs?.length ? (
            <ul className="space-y-2.5">
              {d.pubs.map((p, i) => (
                <li key={i} className="rounded-lg border border-[#EBEBEB] p-3">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[#616161]"><span>{(p.plateformes ?? []).join(", ")}</span><span className="font-semibold text-[#0C5132]">{p.jours} jours {p.stopped ? "" : "· en cours"}</span></div>
                  {p.titre && <p className="mt-1 font-semibold text-[13.5px]">{p.titre}</p>}
                  <p className="mt-1 line-clamp-3 text-[13px] text-[#303030]">{p.body}</p>
                  <a href={p.snapshot_url} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-[12.5px] font-semibold text-[#005BD3] hover:underline">Voir la pub ↗</a>
                </li>
              ))}
            </ul>
          ) : <p className="rounded-lg bg-[#F7F7F7] px-3 py-3 text-[13.5px] text-[#616161]">Aucune pub relevée pour l'instant. Ses publicités Facebook et Instagram apparaîtront ici dès qu'elles seront relevées, avec leur durée de diffusion.</p>}
        </Carte>
        <div className="space-y-4">
          <Carte titre="Passe à l'action" sous="Ton plan jour par jour reprend ces canaux, dans l'ordre.">
            <Bouton principal className="w-full" onClick={() => nav("/explorer/clients")}>Voir mon plan pour mes premiers clients</Bouton>
          </Carte>
          {video && (
            <Carte titre="Ton modèle mise sur la vidéo" sous="Crée ta pub animée à tes couleurs, prête pour TikTok et Reels.">
              <Bouton className="w-full" onClick={() => nav("/explorer/video")}>Créer ma vidéo pub</Bouton>
            </Carte>
          )}
        </div>
      </div>
    </>
  );
}

// Une analyse IA refusée : on dit clairement pourquoi, et ce qui reste disponible
function ErreurIA({ err, garde }) {
  const limite = /enveloppe IA|enveloppe du mois|limite d'utilisation|Pause de sécurité/.test(err);
  return (
    <div className={cx("mt-3 rounded-xl px-4 py-3 text-left text-[13px]", limite ? "bg-[#FFF4E5] text-[#5E4200]" : "bg-[#FEE9E7] text-[#8E1F0B]")}>
      <p className="font-semibold">{limite ? "Ton mois Bingoo! est épuisé" : "L'analyse n'a pas abouti"}</p>
      <p className="mt-0.5">{limite ? "Tu as utilisé tout ce que comprend ta formule ce mois-ci. Ça repart le 1er du mois, ou tout de suite avec une recharge." : err}{garde ? " Ta dernière analyse reste affichée ci-dessous." : ""}</p>
      {limite && <a href="#/abonnement" className="mt-2 inline-block font-semibold underline">Ajouter une recharge</a>}
    </div>
  );
}

// ---------------------------------------------------------------- TikTok : ce qui marche, à étudier, et ses idées de vidéos
function TikTok({ m }) {
  const { ws } = useWs();
  const nav = useNavigate();
  const [st, setSt] = useState(undefined);
  const [t, setT] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  useEffect(() => {
    if (m.domaine) supabase.rpc("saas_tiktok_marche", { dom: m.domaine }).then(({ data }) => setSt(data ?? null)); else setSt(null);
    fn("r/saas-tiktok", { workspace_id: ws.id, app_id: m.app.id, lire: true }).then((d) => setT(d ?? null), () => setT(null));
  }, [m.app.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const lancer = async (refaire) => {
    setBusy(true); setErr(null);
    try { setT(await fn("r/saas-tiktok", { workspace_id: ws.id, app_id: m.app.id, refaire })); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const ecart = st?.mediane && st?.mediane_tous ? Math.round(((st.mediane - st.mediane_tous) / st.mediane_tous) * 100) : null;
  return (
    <>
      <Tete titre="TikTok" sous="Le canal où un SaaS peut décoller sans budget : qui y gagne de l'argent, quoi étudier, et tes idées de vidéos."
        actions={<Bouton onClick={() => window.open("https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/fr", "_blank", "noopener")}>Pubs TikTok du moment ↗</Bouton>} />

      <Carte pad={false}>
        <div className="grid grid-cols-1 divide-y divide-[#EBEBEB] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[["SaaS vérifiés sur TikTok", st ? Number(st.n).toLocaleString("fr-FR") : "…", "trouvent leurs clients sur TikTok"], ["Leur revenu médian", st ? mrr$(st.mediane) : "…", ecart != null ? `${ecart > 0 ? "+" : ""}${ecart} % par rapport aux autres canaux` : "par mois"], ["Dans ta catégorie", st ? String(st.n_cat ?? 0) : "…", st?.categorie ?? ""]].map(([l, v, s2]) => (
            <div key={l} className="p-4"><p className="text-[12.5px] font-medium text-[#616161]">{l}</p><p className="mt-1.5 text-[22px] font-bold leading-none tnum">{v}</p><p className="mt-1.5 text-[12px] text-[#8A8A8A]">{s2}</p></div>
          ))}
        </div>
      </Carte>

      <Carte className="mt-4" titre="Tes idées de vidéos TikTok" sous={`Des vidéos à créer pour ${m.nom} : elles n'existent pas encore, la vignette montre ce que tu filmes. Choisis-en une, filme-la avec ton téléphone, ou transforme-la en vidéo animée.`}
        actions={t ? <div className="flex items-center gap-2">{t.at && <span className="text-[12px] text-[#8A8A8A]">Analyse du {new Date(t.at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</span>}<Bouton disabled={busy} onClick={() => lancer(true)}>{busy ? "Recherche…" : "Actualiser"}</Bouton></div> : null}>
        {t && err && <ErreurIA err={err} garde />}
        {t === undefined ? <div className="py-10 grid place-items-center"><Spinner /></div> : !t ? (
          <div className="rounded-xl bg-[#F7F7F7] p-6 text-center">
            <p className="font-semibold">Bingoo! analyse TikTok pour {m.nom}</p>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#616161]">Il cherche sur TikTok les comptes et les vidéos qui marchent dans ta niche{m.app.spec?.cible_courte ? <> (<b>{m.app.spec.cible_courte.replace(/^pour /i, "")}</b>)</> : ""}{m.projet?.inspire?.nom ? <>, en partant de <b>{m.projet.inspire.nom}</b></> : ""}, puis écrit 6 idées de vidéos adaptées à {m.nom}. Compte environ une minute.</p>
            <ul className="mx-auto mt-3 max-w-md space-y-1 text-left text-[12.5px] text-[#616161]">
              <li>1. Le compte TikTok de {m.projet?.inspire?.nom ?? "ton SaaS modèle"}, s'il en a un</li>
              <li>2. Les comptes de ta niche qui publient régulièrement</li>
              <li>3. Les vidéos de ta niche qui ont le plus de vues, avec leur couverture</li>
              <li>4. 6 idées de vidéos pour {m.nom}, prêtes à filmer</li>
            </ul>
            <Bouton principal className="mt-4" disabled={busy} onClick={() => lancer(false)}>{busy ? "Analyse en cours…" : "Lancer l'analyse TikTok"}</Bouton>
            <p className="mt-2 text-[12px] text-[#8A8A8A]">Compris dans ta formule ce mois-ci. Le résultat reste enregistré ici, tu le retrouves à chaque visite.</p>
            {err && <ErreurIA err={err} />}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {(t.formats ?? []).map((f, i) => (
              <div key={i} className="flex gap-3 rounded-xl border border-[#EBEBEB] p-3">
                <div className="relative flex h-[148px] w-[84px] shrink-0 items-end overflow-hidden rounded-lg p-1.5" style={{ background: `linear-gradient(160deg, ${m.couleur}, #111)` }}>
                  <p className="text-[9.5px] font-bold leading-tight text-white [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">{f.accroche}</p>
                  <span className="absolute left-1.5 top-1.5 rounded bg-white/90 px-1 text-[9px] font-bold uppercase tracking-wide text-[#1A1A1A]">À filmer</span>
                  <span className="absolute right-1.5 top-1.5 rounded bg-black/50 px-1 text-[9px] font-semibold text-white">{f.duree} s</span>
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-block max-w-full truncate rounded-md bg-[#F1F1F1] px-1.5 py-0.5 align-top text-[11.5px] font-semibold" title={f.format}>{f.format?.length >= 48 ? f.format.slice(0, f.format.lastIndexOf(" ")).replace(/\s+\S{1,2}$/, "") + "…" : f.format}</span>
                  <p className="mt-1.5 text-[13.5px] font-semibold leading-snug">« {f.accroche} »</p>
                  <ol className="mt-1.5 space-y-0.5 text-[12.5px] text-[#616161]">{(f.deroule ?? []).map((x, k) => <li key={k}>{k + 1}. {x}</li>)}</ol>
                  <p className="mt-1.5 text-[12px] italic text-[#8A8A8A]">{f.pourquoi}</p>
                  <button onClick={() => nav(`/explorer/video?angle=${encodeURIComponent(f.accroche)}`)} className="mt-2 text-[12.5px] font-semibold text-[#005BD3] hover:underline">En faire une vidéo animée →</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {t?.conseils?.length > 0 && (
          <div className="mt-3 rounded-xl bg-[#F7F7F7] p-3">
            <p className="text-[12.5px] font-semibold">Pour publier</p>
            <ul className="mt-1 space-y-0.5 text-[13px] text-[#616161]">{t.conseils.map((c, i) => <li key={i}>· {c}</li>)}</ul>
          </div>
        )}
      </Carte>

      <ScriptsVideo m={m} />

      <Carte className="mt-4" titre="Vidéos qui marchent dans ta niche" sous={t?.niche ? `Ta niche : ${t.niche}. Trouvées sur TikTok et vérifiées une par une : regarde-les, puis fais pareil pour ton projet.` : "Trouvées sur TikTok et vérifiées une par une. Regarde-les, puis fais pareil pour ton projet."}>
        {!t ? <p className="text-[13.5px] text-[#616161]">Lance l'analyse TikTok pour les voir.</p>
          : !t.videos?.length ? <p className="text-[13.5px] text-[#616161]">Bingoo! n'a pas trouvé de vidéo TikTok qui parle vraiment à tes clients en tant que professionnels (il préfère ne rien te montrer que des vidéos hors sujet). Pars des idées de vidéos ci-dessus et inspire-toi des SaaS qui trouvent leurs clients sur TikTok, plus bas.</p>
            : <VideosTikTok videos={t.videos} m={m} deja={t.pareil} />}
      </Carte>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Carte titre="Ils trouvent leurs clients sur TikTok" sous={st?.n_cat >= 4 ? `SaaS de ta catégorie, revenus vérifiés.` : "Les SaaS vérifiés qui gagnent le plus avec TikTok."}>
          {st === undefined ? <Spinner /> : !st?.saas?.length ? <p className="text-[13.5px] text-[#616161]">Pas encore de données.</p> : (
            <ul className="divide-y divide-[#EBEBEB]">
              {st.saas.map((x) => (
                <li key={x.domaine} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1"><button onClick={() => nav(`/explorer/${x.domaine}`)} className="truncate text-left text-[13.5px] font-semibold hover:underline">{x.nom}</button><p className="truncate text-[12px] text-[#8A8A8A]">{x.categorie} · {(x.canaux ?? []).filter((c) => c !== "TikTok").slice(0, 3).map(nomCanal).join(", ") || "TikTok seulement"}</p></div>
                  <p className="shrink-0 text-[13.5px] font-semibold tnum">{mrr$(x.mrr)}<span className="font-normal text-[#8A8A8A]"> /mois</span></p>
                </li>
              ))}
            </ul>
          )}
        </Carte>
        <Carte titre="Comptes à suivre" sous="Des comptes de ta niche qui publient régulièrement, avec ce qu'ils font bien.">
          {!t ? <p className="text-[13.5px] text-[#616161]">Lance l'analyse TikTok pour les voir.</p> : !t.comptes?.length ? <p className="text-[13.5px] text-[#616161]">Aucun compte sûr trouvé cette fois.</p> : (
            <ul className="divide-y divide-[#EBEBEB]">
              {t.comptes.map((c, i) => (
                <li key={i} className="flex items-start gap-3 py-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#111] text-[13px] font-bold text-white">{(c.nom || "?").replace(/^@/, "").charAt(0).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><a href={c.url} target="_blank" rel="noreferrer" className="truncate text-[13.5px] font-semibold text-[#005BD3] hover:underline">{c.nom || c.url.replace(/^https:\/\/(www\.)?tiktok\.com\//, "")} ↗</a>{c.abonnes && <span className="shrink-0 text-[12px] text-[#8A8A8A]">{c.abonnes}</span>}</div>
                    {c.pourquoi && <p className="mt-0.5 text-[12.5px] text-[#616161]">{c.pourquoi}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Carte>
      </div>
    </>
  );
}

// Scripts de vidéos prêts à tourner : texte mot à mot, plans, textes à l'écran, légende. 10 par lot.
const NIVEAUX = { facile: ["Facile", "#E3F1DF", "#1F5C1F"], moyen: ["Moyen", "#FFF1D6", "#7A4D00"], ambitieux: ["Ambitieux", "#F4E8FF", "#5B2B91"] };
function ScriptsVideo({ m }) {
  const { ws } = useWs();
  const toast = useToast();
  const [d, setD] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [ouvert, setOuvert] = useState(null);
  const [filtre, setFiltre] = useState("tous");
  useEffect(() => { fn("r/saas-scripts", { workspace_id: ws.id, app_id: m.app.id, lire: true }).then(setD, () => setD({ scripts: [] })); }, [m.app.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const ecrire = async () => {
    setBusy(true); setErr(null);
    try { const r = await fn("r/saas-scripts", { workspace_id: ws.id, app_id: m.app.id }); setD(r); setOuvert(r.scripts?.[0]?.id ?? null); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const cocher = async (x) => {
    setD((o) => ({ ...o, scripts: o.scripts.map((y) => (y.id === x.id ? { ...y, tourne: !x.tourne } : y)) }));
    fn("r/saas-scripts", { workspace_id: ws.id, app_id: m.app.id, tourne: { id: x.id, val: !x.tourne } }).catch(() => {});
  };
  const liste = (d?.scripts ?? []).filter((x) => filtre === "tous" || (filtre === "a_tourner" ? !x.tourne : x.tourne));
  const nb = d?.scripts?.length ?? 0, faits = (d?.scripts ?? []).filter((x) => x.tourne).length;
  return (
    <Carte className="mt-4" titre="Tes scripts de vidéos, prêts à tourner"
      sous={`Pour chaque vidéo : ce que tu dis mot à mot, les plans à filmer, les textes à l'écran et la légende. Prends ton téléphone et tourne.`}
      actions={nb > 0 ? <Bouton principal disabled={busy} onClick={ecrire}>{busy ? "Écriture…" : "10 scripts de plus"}</Bouton> : null}>
      {err && <ErreurIA err={err} garde={nb > 0} />}
      {d === undefined ? <div className="py-10 grid place-items-center"><Spinner /></div> : nb === 0 ? (
        <div className="rounded-xl bg-[#F7F7F7] p-6 text-center">
          <p className="font-semibold">10 vidéos pour faire connaître {m.nom}</p>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-[#616161]">Bingoo! écrit 10 scripts complets pensés pour tes clients{m.app.spec?.cible_courte ? <> (<b>{m.app.spec.cible_courte.replace(/^pour /i, "")}</b>)</> : ""} : démo, avant / après, erreurs à éviter, coulisses… du plus facile au plus ambitieux. Jusqu'à 40 par mois.</p>
          <Bouton principal className="mt-4" disabled={busy} onClick={ecrire}>{busy ? "Écriture des scripts…" : "Écrire mes 10 premiers scripts"}</Bouton>
          <p className="mt-2 text-[12px] text-[#8A8A8A]">Compte environ 30 secondes. Tes scripts restent enregistrés ici.</p>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {[["tous", `Tous (${nb})`], ["a_tourner", `À tourner (${nb - faits})`], ["tournes", `Tournés (${faits})`]].map(([k, l]) => (
              <button key={k} onClick={() => setFiltre(k)} className={`rounded-full px-3 py-1 text-[12.5px] font-semibold ${filtre === k ? "bg-[#303030] text-white" : "bg-[#F1F1F1] text-[#303030] hover:bg-[#E3E3E3]"}`}>{l}</button>
            ))}
          </div>
          <ul className="divide-y divide-[#EBEBEB] rounded-xl border border-[#EBEBEB]">
            {liste.map((x) => {
              const n = NIVEAUX[x.niveau] ?? NIVEAUX.moyen, o = ouvert === x.id;
              return (
                <li key={x.id} className="p-3">
                  <div className="flex items-start gap-3">
                    <button onClick={() => cocher(x)} title={x.tourne ? "Marquer à tourner" : "Marquer comme tournée"} className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${x.tourne ? "border-[#1F7A4D] bg-[#1F7A4D] text-white" : "border-[#C9C9C9] bg-white"}`}>{x.tourne && <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3"><path d="M4 10.5l4 4 8-9" /></svg>}</button>
                    <button onClick={() => setOuvert(o ? null : x.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-[#F1F1F1] px-1.5 py-0.5 text-[11.5px] font-semibold">{x.format}</span>
                        <span className="rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold" style={{ background: n[1], color: n[2] }}>{n[0]}</span>
                        <span className="text-[12px] text-[#8A8A8A]">{x.duree} s</span>
                      </div>
                      <p className={`mt-1 text-[13.5px] font-semibold leading-snug ${x.tourne ? "text-[#8A8A8A] line-through" : ""}`}>« {x.accroche} »</p>
                    </button>
                    <span className="mt-1 text-[12px] text-[#8A8A8A]">{o ? "▲" : "▼"}</span>
                  </div>
                  {o && (
                    <div className="mt-3 grid gap-3 pl-8 md:grid-cols-2">
                      <div className="rounded-lg bg-[#F7F7F7] p-3">
                        <p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Ce que tu dis</p>
                        <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed">{x.texte}</p>
                      </div>
                      <div className="space-y-3">
                        <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Les plans à filmer</p><ol className="mt-1 space-y-0.5 text-[13px] text-[#303030]">{x.plans.map((p, k) => <li key={k}>{k + 1}. {p}</li>)}</ol></div>
                        {x.ecran?.length > 0 && <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Textes à l'écran</p><div className="mt-1 flex flex-wrap gap-1.5">{x.ecran.map((t, k) => <span key={k} className="rounded-md bg-[#111] px-2 py-0.5 text-[12px] font-semibold text-white">{t}</span>)}</div></div>}
                        <div><p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Légende</p><p className="mt-1 text-[13px] text-[#616161]">{x.legende}</p>
                          <button onClick={() => { navigator.clipboard?.writeText(x.legende); toast("Légende prête à coller"); }} className="mt-1 text-[12.5px] font-semibold text-[#005BD3] hover:underline">Prendre la légende</button></div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
            {liste.length === 0 && <li className="p-4 text-[13px] text-[#616161]">Rien ici pour l'instant.</li>}
          </ul>
        </>
      )}
    </Carte>
  );
}

// Les vidéos TikTok à étudier : leur vraie couverture (rafraîchie à chaque visite), le lien pour la regarder, et « Faire pareil »
function VideosTikTok({ videos, m, deja }) {
  const { ws } = useWs();
  const nav = useNavigate();
  const [img, setImg] = useState({});
  const [pareil, setPareil] = useState(() => deja ?? {});
  const [copie, setCopie] = useState(null);
  useEffect(() => { fn("r/saas-tiktok-vignettes", { workspace_id: ws.id, urls: videos.map((v) => v.url) }).then((d) => setImg(d ?? {}), () => {}); }, [videos.map((v) => v.url).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const faire = async (v) => {
    setPareil((p) => ({ ...p, [v.url]: "encours" }));
    try { const r = await fn("r/saas-tiktok-pareil", { workspace_id: ws.id, app_id: m.app.id, video: { url: v.url, titre: v.titre, legende: img[v.url]?.legende ?? v.legende, auteur: img[v.url]?.auteur ?? v.auteur, pourquoi: v.pourquoi } }); setPareil((p) => ({ ...p, [v.url]: r })); }
    catch (e) { setPareil((p) => ({ ...p, [v.url]: { erreur: e.message } })); }
  };
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {videos.map((v) => {
        const o0 = img[v.url] ?? {};
        // Couverture gardée chez Bingoo! (le lecteur de TikTok la cache sous sa bannière de cookies : on ne l'affiche plus)
        const o = { ...o0, image: o0.image ?? v.image ?? null, lecteur: null, auteur: o0.auteur ?? v.auteur ?? (decodeURIComponent(/@([^/?#]+)/.exec(v.url)?.[1] ?? "") || null) };
        const p = pareil[v.url];
        return (
          <div key={v.url} className={cx("flex flex-col", p && p !== "encours" && !p.erreur && "col-span-2 sm:col-span-3 lg:col-span-5 lg:flex-row lg:gap-4")}>
            {!o.image && o.lecteur ? (
              <div className={cx("relative aspect-[9/16] overflow-hidden rounded-xl bg-[#111]", p && p !== "encours" && !p.erreur && "lg:w-[180px] lg:shrink-0")}>
                <iframe src={o.lecteur} title={o.legende || "Vidéo TikTok"} loading="lazy" allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full border-0" />
              </div>
            ) : <a href={v.url} target="_blank" rel="noreferrer" className={cx("group relative block aspect-[9/16] overflow-hidden rounded-xl bg-[#111]", p && p !== "encours" && !p.erreur && "lg:w-[180px] lg:shrink-0")}>
              {o.image ? <img src={o.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
                : <div className="grid h-full place-items-center bg-gradient-to-br from-[#25F4EE33] via-[#111] to-[#FE2C5533]"><svg viewBox="0 0 24 24" className="h-8 w-8 text-white/60" fill="currentColor"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5v2a1.5 1.5 0 1 0 1.5 1.5V3h2c.4 2.6 2.2 4.4 5 4.6v2c-2 0-3.7-.7-5-1.9" /></svg></div>}
              <span className="absolute inset-0 grid place-items-center opacity-0 transition group-hover:opacity-100"><span className="grid h-12 w-12 place-items-center rounded-full bg-black/55"><svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6 text-white" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span></span>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2 pt-8">
                <p className="truncate text-[12px] font-semibold text-white">{o.auteur ? `@${o.auteur}` : "TikTok"}</p>
                {v.vues && <p className="text-[11px] text-white/75">{v.vues}</p>}
              </div>
            </a>}
            <div className="mt-2 flex min-w-0 flex-1 flex-col">
              {v.type && <p className="mb-1"><span className="rounded-md bg-[#F1F1F1] px-1.5 py-0.5 text-[11px] font-semibold text-[#616161]">{{ demo_outil: "Démo d'outil", quotidien_metier: "Leur quotidien", conseil_metier: "Conseil entre pros" }[v.type]}</span></p>}
              {o.auteur && <p className="truncate text-[12px] font-semibold text-[#303030]">@{o.auteur}{v.vues ? <span className="font-normal text-[#8A8A8A]"> · {v.vues}</span> : null}</p>}
              <p className="line-clamp-2 text-[12.5px] font-medium text-[#303030]">{o.legende || v.legende || v.titre}</p>
              {v.pourquoi && <p className="mt-1 line-clamp-3 text-[12px] text-[#8A8A8A]">{v.pourquoi}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <a href={v.url} target="_blank" rel="noreferrer" className="rounded-lg bg-white px-2.5 py-1 text-[12px] font-semibold shadow-[0_1px_0_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.12)] hover:bg-[#F7F7F7]">Voir ↗</a>
                {(!p || p.erreur) && <button onClick={() => faire(v)} className="rounded-lg bg-[#303030] px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-[#1A1A1A]">Faire pareil</button>}
                {p === "encours" && <span className="px-1 py-1 text-[12px] text-[#616161]">Bingoo! adapte…</span>}
              </div>
              {p?.erreur && <p className="mt-1 text-[12px] text-[#B42318]">{p.erreur}</p>}
              {p && p !== "encours" && !p.erreur && (
                <div className="mt-3 rounded-xl border border-[#EBEBEB] bg-[#FCFCFC] p-3 lg:mt-0">
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Ta version pour {m.nom} · {p.duree} s</p>
                  <p className="mt-1 text-[15px] font-bold">« {p.accroche} »</p>
                  <ol className="mt-1.5 space-y-0.5 text-[13px] text-[#303030]">{p.deroule.map((d, k) => <li key={k}>{k + 1}. {d}</li>)}</ol>
                  {p.a_filmer && <p className="mt-2 text-[13px] text-[#616161]"><b className="text-[#303030]">À filmer :</b> {p.a_filmer}</p>}
                  {p.legende && <p className="mt-2 rounded-lg bg-white p-2 text-[12.5px] text-[#303030] ring-1 ring-[#EBEBEB]">{p.legende}</p>}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Bouton principal onClick={() => nav(`/explorer/video?angle=${encodeURIComponent(p.accroche)}`)}>En faire une vidéo animée</Bouton>
                    <Bouton onClick={() => navigator.clipboard?.writeText(`${p.accroche}\n\n${p.deroule.map((d, k) => `${k + 1}. ${d}`).join("\n")}\n\n${p.legende}`).then(() => { setCopie(v.url); setTimeout(() => setCopie(null), 1600); })}>{copie === v.url ? "Prêt à coller" : "Prendre le script"}</Bouton>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Visites des 30 derniers jours, jour par jour, et leur provenance (vraies données de saas_app_visites)
const NOMS_SOURCE = { direct: "Accès direct", tiktok: "TikTok", instagram: "Instagram", facebook: "Facebook", google: "Google", linkedin: "LinkedIn", x: "X", youtube: "YouTube" };
function Visites({ ch }) {
  const max = Math.max(1, ...ch.jours.map((j) => j.vues)), total = ch.visites_30j ?? 0;
  const [survol, setSurvol] = useState(null);
  const j = survol != null ? ch.jours[survol] : null;
  return (
    <Carte>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[14px] font-semibold">Visites</h2>
        <p className="text-[12.5px] text-[#616161] tnum">{j ? `${new Date(j.jour).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · ${j.vues} visite${j.vues > 1 ? "s" : ""}` : `${total} sur 30 jours`}</p>
      </div>
      <div className="mt-4 flex h-28 items-end gap-[3px]" onMouseLeave={() => setSurvol(null)}>
        {ch.jours.map((x, i) => <div key={x.jour} onMouseEnter={() => setSurvol(i)} className="flex h-full flex-1 items-end"><div className={cx("w-full rounded-t-[3px] transition-colors", survol === i ? "bg-[#1765E8]" : x.vues ? "bg-[#303030]" : "bg-[#EBEBEB]")} style={{ height: `${x.vues ? Math.max(6, (x.vues / max) * 100) : 4}%` }} /></div>)}
      </div>
      <div className="mt-1.5 flex justify-between text-[11.5px] text-[#8A8A8A]"><span>il y a 30 jours</span><span>aujourd'hui</span></div>
      {total > 0 ? <ul className="mt-4 space-y-1.5 border-t border-[#EBEBEB] pt-3">
        {ch.sources.map((x) => <li key={x.source} className="flex items-center gap-3 text-[13px]"><span className="w-28 truncate text-[#616161]">{NOMS_SOURCE[x.source] ?? x.source}</span><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F1F1]"><div className="h-full rounded-full bg-[#303030]" style={{ width: `${(x.vues / total) * 100}%` }} /></div><span className="w-8 text-right tnum">{x.vues}</span></li>)}
      </ul> : <p className="mt-4 border-t border-[#EBEBEB] pt-3 text-[13px] text-[#616161]">Pas encore de visite. Partage ton lien avec ?src=tiktok (ou instagram, google…) à la fin pour savoir d'où viennent tes visiteurs.</p>}
    </Carte>
  );
}
// Contrôle de sécurité du code livré (clés secrètes, scripts extérieurs, code dangereux, liens non sécurisés)
function Securite({ s, nav }) {
  if (!s) return null;
  return (
    <Carte>
      <div className="flex items-center gap-2">
        <span className={cx("grid h-6 w-6 place-items-center rounded-full text-white", s.ok ? "bg-[#29845A]" : "bg-[#0F4FC0]")}>{s.ok ? "✓" : "!"}</span>
        <h2 className="text-[14px] font-semibold">Contrôle de sécurité</h2>
      </div>
      <p className="mt-1 text-[12.5px] text-[#616161]">{s.ok ? `Tout est propre : ${s.ecrans} écrans et sections relus.` : "Bingoo! a trouvé un point à corriger."}</p>
      <ul className="mt-3 space-y-2">
        {s.points.map((p) => <li key={p.k} className="flex gap-2.5 text-[13px]"><span className={cx("mt-0.5 font-bold", p.ok ? "text-[#29845A]" : "text-[#0F4FC0]")}>{p.ok ? "✓" : "✗"}</span><span>{p.t}{!p.ok && <span className="block text-[12px] text-[#8A8A8A]">Dans : {p.ou.join(", ")}</span>}</span></li>)}
      </ul>
      {!s.ok && <button onClick={() => nav("/explorer/atelier")} className="mt-3 rounded-lg bg-[#303030] px-3 py-1.5 text-[12.5px] font-semibold text-white">Corriger dans l'atelier</button>}
    </Carte>
  );
}

// Le logo de l'espace : un seul envoi, repris par son SaaS ou son site, ses vidéos et ses prochaines constructions
function LogoEspace({ ws, m }) {
  const [logo, setLogo] = useState(undefined), [envoi, setEnvoi] = useState(false), [msg, setMsg] = useState("");
  useEffect(() => { lireLogoEspace(ws).then((l) => setLogo(l ?? (m.app?.spec?.logo ? { url: m.app.spec.logo } : null))); }, [ws.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const choisir = async (f) => {
    setEnvoi(true); setMsg("");
    try { const l = await envoyerLogo(ws, f); await poserLogoEspace(ws, l, { forcer: true }); setLogo(l); setMsg("Posé sur ton projet, tes vidéos et tes prochaines constructions."); }
    catch (e) { setMsg(e.message); } finally { setEnvoi(false); }
  };
  return (
    <Carte>
      <div className="flex items-center gap-3">
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#EBEBEB] bg-white">{logo?.url ? <img src={logo.url} alt="Ton logo" className="max-h-12 max-w-12 object-contain" /> : <span className="text-[11px] text-[#8A8A8A]">aucun</span>}</div>
        <div className="min-w-0 flex-1"><h2 className="text-[14px] font-semibold">Ton logo</h2><p className="text-[12.5px] text-[#616161]">Un seul logo pour tout ton espace : SaaS, site et vidéos.</p></div>
        <label className={cx("cursor-pointer rounded-lg border border-[#DCDCDC] bg-white px-3 py-1.5 text-[12.5px] font-semibold hover:bg-[#F7F7F7]", envoi && "pointer-events-none opacity-50")}>
          {envoi ? "Envoi…" : logo?.url ? "Changer" : "Ajouter"}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) choisir(f); }} />
        </label>
      </div>
      {msg && <p className="mt-2 text-[12.5px] text-[#616161]">{msg}</p>}
    </Carte>
  );
}
