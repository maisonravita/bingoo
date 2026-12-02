import { useEffect, useMemo, useRef, useState } from "react";
import { charger } from "../lib/charger";

// Le gabarit des applications (lourd) n'est chargé que lorsqu'une application s'affiche : la page d'accueil reste légère
let gabarit = null;
const chargerGabarit = () => (gabarit ??= charger(() => import("../lib/appShell")));
// Bingoo! a pu être mis à jour pendant que la page restait ouverte : la coque des SaaS (et ses briques) serait alors périmée,
// et un SaaS construit avec les nouvelles briques s'afficherait vide. Une fois par visite, on compare au site en ligne et on recharge si besoin.
let versionVue = false;
async function verifierVersion() {
  if (versionVue || import.meta.env.DEV) return; versionVue = true;
  try {
    const actuel = document.querySelector('script[type="module"][src*="/assets/index-"]')?.getAttribute("src");
    if (!actuel) return;
    const html = await (await fetch(`/?v=${Date.now()}`, { cache: "no-store" })).text();
    const enLigne = html.match(/\/assets\/index-[\w-]+\.js/)?.[0];
    if (enLigne && !actuel.endsWith(enLigne) && sessionStorage.getItem("bingoo-recharge") !== enLigne) { sessionStorage.setItem("bingoo-recharge", enLigne); window.location.reload(); }
  } catch { /* hors ligne : on garde la version chargée */ }
}

// Un SaaS construit par Bingoo!, affiché dans un cadre isolé : sandbox SANS allow-same-origin, donc le code généré
// ne peut lire ni la session Bingoo!, ni le stockage du site. La session de l'application est gardée ici, par application.
// allow-top-navigation-by-user-activation : seulement pour partir vers le paiement Stripe après un clic.
export const API = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/t/app`;
const cle = (slug) => `bingoo-app:${slug}`;
const lire = (slug) => { try { return localStorage.getItem(cle(slug)); } catch { return null; } };

/** Adresse publique de l'application : son nom de domaine s'il est actif, sinon le lien Bingoo!. */
export const lienApp = (slug, domaine) => domaine ? `https://${domaine}/` : import.meta.env.VITE_HASH_ROUTER ? `${window.location.origin}${window.location.pathname}#/app/${slug}` : `${window.location.origin}/app/${slug}`;

/** Adresse des articles de l'app (pages indexables rendues par le serveur). */
export const blogApp = (slug, domaine) => domaine ? `https://${domaine}/blog/` : `${window.location.origin}/a/${slug}/`;

// Test de prix : chaque visiteur reçoit une variante, gardée dans son navigateur
function variante(slug, ab) {
  if (!ab?.actif) return "A";
  try { let v = localStorage.getItem(`bingoo-ab:${slug}`); if (!v) { v = Math.random() < 0.5 ? "A" : "B"; localStorage.setItem(`bingoo-ab:${slug}`, v); } return v; } catch { return "A"; }
}

export default function AppCadre({ enLigne = false, slug, spec, version, paiement, domaine, ab, articles, className, apercu = false, retourPaiement = false, session = null, encaisse = false, invite = null, tour = false, source = null, ecran = null, validation = null, precommande = null, verif = false, page = null, capture = null, essai = false, ancre = null }) {
  const [shell, setShell] = useState(null);
  useEffect(() => { verifierVersion(); }, []);
  useEffect(() => { let vivant = true; chargerGabarit().then((m) => { if (vivant) setShell(() => m.appHtml); }); return () => { vivant = false; }; }, []);
  // Site tout juste créé (offre gratuite, prêt d'un coup) : à sa première ouverture, ses parties se construisent sous les yeux
  // du membre (même animation que pendant une construction), une seule fois
  const [rejouer] = useState(() => { try { const t = Number(localStorage.getItem("bingoo-rejouer-" + slug) ?? 0); return t > 0 && Date.now() - t < 10 * 6e4 && !!spec?.site?.page?.sections?.length; } catch { return false; } });
  useEffect(() => { if (rejouer) setTimeout(() => { try { localStorage.removeItem("bingoo-rejouer-" + slug); } catch { /* stockage indisponible */ } }, 3000); }, [rejouer, slug]);
  if (rejouer && spec && !spec._chantier) spec = { ...spec, _chantier: { neuves: spec.site.page.sections.map((x) => x.id).filter((x) => x !== "nav") } };
  const doc = useMemo(() => !shell ? null : shell({ spec, slug, api: API, token: tour ? null : lire(slug), apercu, paiement, retour: lienApp(slug, domaine), retourPaiement, session, encaisse, ab, variante: variante(slug, ab), invite, tour, articles: articles ?? [], blog: blogApp(slug, domaine), source, ecran, validation, precommande, verif, page, capture, essai, ancre, enLigne }), [shell, slug, version, essai, ancre, capture?.join(","), validation?.inscrits, paiement?.actif, paiement?.essai_jours, paiement?.modele, ab?.actif, ab?.ecart, tour]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ecoute = (e) => {
      const d = e.data;
      if (d?.type !== "bingoo-app-token" || d.slug !== slug) return;
      try { if (d.token && /^[a-f0-9]{64}$/.test(d.token)) localStorage.setItem(cle(slug), d.token); else localStorage.removeItem(cle(slug)); } catch { /* stockage indisponible */ }
    };
    window.addEventListener("message", ecoute);
    return () => window.removeEventListener("message", ecoute);
  }, [slug]);
  // Atelier : l'aperçu de l'atelier affiche cette page dans un cadre, et l'application est encore dans un cadre ici.
  // On relaie donc les messages des outils de l'atelier dans les deux sens (atelier ↔ application).
  const cadre = useRef(null);
  useEffect(() => {
    if (window.parent === window) return;
    const relais = (e) => {
      const d = e.data;
      if (!d?.type || !String(d.type).startsWith("bingoo-atelier")) return;
      if (e.source === window.parent && e.origin === window.location.origin) cadre.current?.contentWindow?.postMessage(d, "*");
      else if (cadre.current && e.source === cadre.current.contentWindow) window.parent.postMessage(d, window.location.origin);
    };
    window.addEventListener("message", relais);
    return () => window.removeEventListener("message", relais);
  }, []);
  if (!doc) return <div className={className} />;
  return <iframe ref={cadre} key={`${slug}-${version}-${tour ? 1 : 0}`} title={spec?.nom ?? "Application"} srcDoc={doc} sandbox={verif || capture || essai ? "allow-scripts allow-forms" : "allow-scripts allow-forms allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"} className={className} />;
}
