import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import AppCadre, { API } from "../components/AppCadre";
import Splash from "../components/Splash";
import { aDesTraceurs, chargerTraceurs, choixCookies, cleCookies } from "../lib/traceurs";

// Page publique d'un SaaS construit par Bingoo! : #/app/<slug>, ou son propre nom de domaine. L'application en plein écran,
// installable sur téléphone et ordinateur (manifeste servi par Bingoo!, service worker minimal).
const param = (k) => new URLSearchParams(window.location.href.split("?").slice(1).join("&").split("#")[0]).get(k);

export default function PublicApp({ slug, domaine }) {
  const [app, setApp] = useState(undefined);
  const [installer, setInstaller] = useState(null);
  // iPhone et iPad : pas d'installation automatique, on explique le geste (une fois, et jamais dans l'app installée)
  // Dans la coque native (app mobile Expo : ?natif=1), jamais de bandeau « installer l'application »
  const [natif] = useState(() => param("natif") === "1");
  const [ios, setIos] = useState(() => { try { return !natif && /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone && !localStorage.getItem("bingoo-ios-vu"); } catch { return false; } });
  // Retour du paiement Stripe (?paiement=ok), invitation d'équipe (?invite=…), démo animée (?tour=1)
  const [ctx] = useState(() => ({ retour: param("paiement") === "ok" && !param("session"), session: param("paiement") === "ok" && /^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(param("session") ?? "") ? param("session") : null, encaisse: param("encaisser") === "ok", invite: param("invite"), tour: param("tour") === "1", ecran: param("ecran"), page: param("page") && param("e") ? { id: param("page"), espace: param("e"), jeton: param("jeton") || null } : null, precommande: param("precommande"), source: param("src") || (document.referrer && !document.referrer.includes(window.location.host) ? (() => { try { return new URL(document.referrer).hostname.replace(/^www\./, "").split(".")[0]; } catch { return null; } })() : null) }));
  useEffect(() => {
    if (ctx.retour || ctx.session || ctx.encaisse || ctx.invite || ctx.precommande) window.history.replaceState(null, "", window.location.href.replace(/[?&](paiement=ok|session=cs_[A-Za-z0-9_]+|encaisser=ok|invite=[a-f0-9]+|precommande=cs_[A-Za-z0-9_]+)/g, ""));
    const q = domaine ? supabase.rpc("saas_app_par_domaine", { p_domaine: domaine }) : supabase.rpc("saas_app_public", { p_slug: slug });
    q.then(async ({ data }) => {
      // Dans l'aperçu de l'atelier (cadre du même site, membre connecté), le mode brouillon montre le brouillon :
      // la table n'est lisible que par les membres de l'espace, un visiteur reçoit toujours la version publiée.
      let dansAtelier = false; try { dansAtelier = window.parent !== window && window.parent.location.origin === window.location.origin && /#\/explorer\//.test(window.parent.location.hash); } catch { dansAtelier = false; }
      if (data && dansAtelier && !domaine) {
        const { data: b } = await supabase.from("saas_apps").select("spec, publie").eq("slug", slug).maybeSingle();
        if (b?.publie && b.spec) data = { ...data, spec: { ...b.spec, sans_badge: data.spec?.sans_badge } };
      }
      setApp(data ?? null);
    });
  }, [slug, domaine]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!app?.spec?.nom) return;
    document.title = app.spec.nom;
    const tete = (tag, attrs) => { const el = document.createElement(tag); Object.assign(el, attrs); document.head.appendChild(el); return el; };
    const els = [
      tete("link", { rel: "manifest", href: `${API}/${app.slug}/manifest`, crossOrigin: "anonymous" }),
      tete("link", { rel: "apple-touch-icon", href: app.icone ?? `${API}/${app.slug}/icone.svg` }),
      tete("meta", { name: "apple-mobile-web-app-title", content: String(app.spec.nom ?? "").slice(0, 12) }),
      tete("meta", { name: "theme-color", content: app.spec.couleur ?? "#4F46E5" }),
      tete("meta", { name: "apple-mobile-web-app-capable", content: "yes" }),
    ];
    document.querySelectorAll('link[rel="icon"]').forEach((l) => { l.dataset.avant = l.href; l.href = `${API}/${app.slug}/icone.svg`; });
    // Service worker des applis : seulement sur le domaine du membre. Sur bingoo.fr (/app/…), il remplaçait celui de
    // Bingoo! pour tout le site et gardait une vieille page d'accueil en cache (page blanche après une mise en ligne).
    if ("serviceWorker" in navigator && domaine) navigator.serviceWorker.register("/sw-app.js").catch(() => {});
    const ecoute = (e) => { e.preventDefault(); setInstaller(e); };
    window.addEventListener("beforeinstallprompt", ecoute);
    return () => { els.forEach((x) => x.remove()); window.removeEventListener("beforeinstallprompt", ecoute); };
  }, [app?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  // Traceurs du créateur (Analytics, Pixel…) : sur la page en ligne seulement (jamais dans l'atelier), après accord
  const enLigne = window.top === window;
  const traceurs = enLigne && app && aDesTraceurs(app.spec?.connecteurs);
  const [cookies, setCookies] = useState(null);
  useEffect(() => { if (!traceurs) return; const c = choixCookies(app.slug); setCookies(c ?? "demande"); if (c === "oui") chargerTraceurs(app.spec.connecteurs); }, [traceurs, app?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const choisir = (v) => { try { localStorage.setItem(cleCookies(app.slug), v); } catch { /* stockage indisponible */ } setCookies(v); if (v === "oui") chargerTraceurs(app.spec.connecteurs); };
  if (app === undefined) return <Splash />;
  if (!app) return <div className="min-h-screen grid place-items-center bg-paper text-ink-soft p-6 text-center"><p>Cette application n'existe pas ou n'est plus en ligne.</p></div>;
  // Abonnement Bingoo! du créateur arrêté depuis plus de 5 jours : le service est mis en pause (rien n'est effacé)
  if (app.verrouille) return <div className="min-h-screen grid place-items-center bg-paper p-6 text-center"><div><p className="text-[20px] font-bold text-ink">{app.spec?.nom}</p><p className="mt-2 text-ink-soft">Ce service n'est pas encore en ligne. Reviens bientôt.</p></div></div>;
  if (app.suspendu) return <div className="min-h-screen grid place-items-center bg-paper p-6 text-center"><div><p className="text-[20px] font-bold text-ink">{app.spec?.nom}</p><p className="mt-2 text-ink-soft">Ce service est momentanément indisponible. Reviens un peu plus tard.</p></div></div>;
  return (
    <>
      <AppCadre enLigne={enLigne} page={ctx.page} slug={app.slug} spec={app.spec} version={app.version} paiement={app.paiement} domaine={app.domaine} ab={app.ab} articles={app.articles} retourPaiement={ctx.retour} session={ctx.session} encaisse={ctx.encaisse} invite={ctx.invite} tour={ctx.tour} source={ctx.source} ecran={ctx.ecran} validation={app.validation} precommande={ctx.precommande} className="fixed inset-0 w-full h-full border-0" />
      {traceurs && cookies === "demande" && (
        <div role="dialog" aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-20 mx-auto max-w-[560px] rounded-2xl bg-white p-4 text-[14px] text-[#0F172A] shadow-xl ring-1 ring-black/10">
          <p>Nous utilisons des cookies de mesure d'audience{app.spec.connecteurs.pixel ? " et de publicité" : ""} pour améliorer ce site. Vous pouvez accepter ou refuser.</p>
          <div className="mt-3 flex justify-end gap-2"><button onClick={() => choisir("non")} className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 font-semibold">Refuser</button><button onClick={() => choisir("oui")} className="rounded-lg bg-[#0F172A] px-4 py-2 font-semibold text-white">Accepter</button></div>
        </div>
      )}
      {ios && app.spec?.type !== "site" && !app.validation && !ctx.page && (
        <div className="fixed inset-x-3 bottom-3 z-10 rounded-2xl bg-white/97 shadow-xl ring-1 ring-black/10 p-3.5 text-[13.5px] text-[#0F172A] flex items-start gap-3">
          <span className="text-[22px]">📲</span>
          <p className="flex-1">Installe <b>{app.spec.nom}</b> sur ton écran d'accueil : touche <b>Partager</b> <span aria-hidden>⬆︎</span> puis <b>« Sur l'écran d'accueil »</b>.</p>
          <button onClick={() => { setIos(false); try { localStorage.setItem("bingoo-ios-vu", "1"); } catch { /* stockage indisponible */ } }} className="text-[#64748B] text-[18px] leading-none">×</button>
        </div>
      )}
      {installer && !natif && app.spec?.type !== "site" && !app.validation && !ctx.page && (
        <button onClick={async () => { installer.prompt(); await installer.userChoice.catch(() => null); setInstaller(null); }} className="fixed bottom-4 left-4 z-10 rounded-full bg-white/95 shadow-lg ring-1 ring-black/10 px-4 py-2.5 text-[13.5px] font-semibold text-[#0F172A]">⬇ Installer l'application</button>
      )}
    </>
  );
}
