import { NOM_MASCOTTE } from "../lib/mascotte";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
const AppCadre = lazy(() => import("../components/AppCadre"));
import { specApercuSaas } from "../lib/apercuSaas";
import { useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { cx } from "../lib/utils";
import { envoyerLogo, lireLogoEspace, poserLogoEspace } from "../lib/logo";
import { demanderCompte, estInvite, memoriserMingoo } from "../lib/invite";
import CompanyLogo from "../components/CompanyLogo";
import { typeVoulu } from "./Landing";
import { choisirProjet } from "../lib/projetChoisi";

// Le nom donné à une idée est retenu (par texte d'idée) : refaire la même idée ne change pas le nom du projet
const cleNom = (t) => "bingoo-nom:" + String(t ?? "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 200);
const nomGarde = (t) => { try { return localStorage.getItem(cleNom(t)) || ""; } catch { return ""; } };
const garderNom = (t, n) => { try { if (n?.trim()) localStorage.setItem(cleNom(t), n.trim().slice(0, 40)); } catch { /* stockage indisponible */ } };

// « Construire mon idée » : l'aperçu gratuit avant de payer.
// Modération et questions si l'idée est floue, puis : les SaaS proches qui gagnent déjà de l'argent (« m'en inspirer »)
// ou l'idée telle quelle, avec son nom, sa cible, ses écrans, une maquette de l'écran principal, ce qui viendra
// ensuite dans l'atelier et ce qui sera fait autrement (annoncé AVANT de payer).
const HF = { fontFamily: "var(--font-titre)" };
const CLE_CHANTIER = "bingoo-chantier";
const DOMAINE_IDEE = "idee.bingoo.fr";
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
const ecrire = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
const actif = (ws) => ["active", "trialing", "past_due"].includes(ws?.plan_status);
// Un SaaS demande Lancer (ou plus) ; un site, la formule Site ou n'importe quelle formule qui construit
const paye = (ws, type) => ws?.plan === "fondateur" || (actif(ws) && (["explorer_pro", "lancer_pro", "business", "solo", "pro"].includes(ws?.plan) || (type === "site" && ws?.plan === "site")));
const changerType = (idee, type) => { ecrire("bingoo-idee", { texte: idee.texte, titre: idee.titre, nom: idee.nom, source: idee.source, type, at: Date.now() }); window.location.reload(); };
const dollars = (n) => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 0 }) + " $";

// Maquette de la page d'accueil d'un site : en-tête, accroche, bouton, services et prix (tirés de l'aperçu)
// L'aperçu d'un site : le VRAI gabarit des sites livrés par Bingoo!, avec les textes, services et le style de l'aperçu.
// Aucune donnée inventée : pas d'avis, pas d'horaires, pas de chiffres ; le membre fait défiler sa future page.
const prixNombre = (p) => { const m = String(p ?? "").replace(/\s/g, "").match(/(\d+(?:[.,]\d+)?)/); return m ? Number(m[1].replace(",", ".")) : null; };
// Mises en scène du premier écran (mêmes classes que les sites construits : public/taste-system.css) : l'aperçu les montre
// avec les vrais textes de l'idée et la photo d'aperçu, rendus par la même page publique que le site final
// Coupe à la fin d'un mot (jamais au milieu), avec des points de suspension
const coupe = (t, n) => { const x = String(t ?? ""); if (x.length <= n) return x; const c = x.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(" "), n * 0.6)).replace(/[,;:\s]+$/, "") + "…"; };
const echap = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function heroApercu(id, nom, ap) {
  const titre = echap(ap.accroche || nom), mots = String(ap.accroche || nom).split(/\s+/), cta = echap(ap.cta || "Me contacter"), pitch = echap(ap.pitch), metier = echap(ap.metier || ""), N = echap(nom);
  const tiers = [mots.slice(0, Math.ceil(mots.length / 3)), mots.slice(Math.ceil(mots.length / 3), Math.ceil((2 * mots.length) / 3)), mots.slice(Math.ceil((2 * mots.length) / 3))].map((x) => echap(x.join(" ")));
  const pts = (ap.points_forts ?? []).slice(0, 3);
  if (id === "cinema") return `<section id="hero" class="hero hero-cine"><img class="hero-cine__fond" src="IMG_1" alt=""><div class="hero-cine__contenu"><h1 class="hero-cine__titre"><span>${tiers[0]}</span><span>${tiers[1]}</span><span>${tiers[2]}</span></h1><div class="hero-cine__bas"><p>${pitch}</p><a class="btn btn--clair" href="#contact">${cta}</a></div></div></section>`;
  if (id === "mot-geant") { const mot = (String(nom).toLowerCase().split(/\s+/).filter((m) => m.length > 2).pop() || String(nom).toLowerCase()).slice(0, 10); return `<section id="hero" class="hero hero-mot"><img class="hero-mot__fond" src="IMG_1" alt=""><p class="hero-mot__mot" aria-hidden="true" style="--lettres:${mot.length}">${echap(mot)}</p><div class="hero-mot__carte"><span class="t-label">${metier}</span><h1>${titre}</h1><p>${echap(coupe(ap.pitch, 90))}</p><a class="btn btn--clair" href="#contact">${cta}</a></div><p class="hero-mot__phrase">${pitch}</p></section>`; }
  if (id === "hublot") return `<section id="hero" class="hero hero-hublot"><div class="hero-hublot__tete"><span class="t-label">${metier}</span><h1>${tiers[0]} ${tiers[1]}<span class="discret">${tiers[2]}</span></h1></div><figure class="hero-hublot__cadre"><img src="IMG_1" alt=""></figure><div class="hero-hublot__bas"><p><strong>${metier}</strong>${echap(coupe(ap.pitch, 90))}</p><div class="btn-row"><a class="btn btn--clair" href="#contact">${cta} →</a></div><p><strong>${N}</strong></p></div></section>`;
  if (id === "galerie") { const t = (x, c = "") => `<div class="tuile ${c}">${echap(x)}</div>`; const w = (pts.map((p) => p.titre.split(" ")[0]).concat([metier.split(" ")[0], N.split(" ")[0]])).filter(Boolean); return `<section id="hero" class="hero hero-galerie"><div class="hero-galerie__tete"><span class="t-label">${metier}</span><h1>${tiers[0]} ${tiers[1]} <span class="discret">${tiers[2]}</span></h1><p>${pitch}</p><div class="btn-row"><a class="btn btn--primary" href="#contact">${cta}</a></div></div><div class="hero-galerie__rail" aria-hidden="true"><div class="hero-galerie__piste"><figure class="tuile"><img src="IMG_1" alt=""></figure>${t(w[0] ?? "", "tuile--aplat")}<div class="tuile tuile--cercles"></div>${t("01", "tuile--clair")}${t(N.slice(0, 1), "tuile--encre")}${t(w[1] ?? "", "tuile--italique")}<div class="tuile tuile--points"></div>${t("02", "tuile--clair")}${t(w[2] ?? "", "tuile--aplat")}${t(w[3] ?? "", "tuile--encre")}<figure class="tuile"><img src="IMG_1" alt=""></figure></div></div></section>`; }
  if (id === "lueur") return `<section id="hero" class="hero hero-lueur"><div class="hero-lueur__tete"><span class="hero-lueur__pilule">${metier}</span><h1>${titre}</h1><p>${pitch}</p><div class="btn-row"><a class="btn btn--clair" href="#contact">${cta} →</a></div></div><div class="hero-lueur__arc" aria-hidden="true"></div><div class="hero-lueur__ecran"><div class="ecran__cote"><b>${N}</b>${(ap.ecrans ?? []).slice(0, 5).map((e, i) => `<span class="${i ? "" : "actif"}">${echap(e.titre)}</span>`).join("")}</div><div class="ecran__corps"><div class="ecran__haut"><strong>${echap((ap.ecrans ?? [])[0]?.titre ?? "")}</strong></div><div class="ecran__lignes">${pts.map((p) => `<div><span>${echap(p.titre)}</span><span>${echap(coupe(p.texte, 40))}</span></div>`).join("")}</div></div></div></section>`;
  if (id === "bento") return `<section id="hero" class="hero hero-bento"><div class="hero-bento__grille"><div class="hero-bento__texte"><span class="t-label">${metier}</span><h1>${N}</h1><p>${pitch}</p><div class="hero-bento__pilules">${pts.map((p) => `<span>${echap(p.titre)}</span>`).join("")}</div></div><div class="hero-bento__widgets">${pts.map((p, i) => `<div class="widget ${["widget--grand widget--violet", "widget--large widget--vert", "widget--large widget--ambre"][i]}"><div class="widget__titre">${echap(p.titre)}</div><div class="widget__note">${echap(p.texte)}</div></div>`).join("")}</div></div></section>`;
  const deux = [mots.slice(0, Math.ceil(mots.length / 2)), mots.slice(Math.ceil(mots.length / 2))].map((x) => echap(x.join(" ")));
  const lien = `<a class="link" href="#suite">${echap(ap.ecrans?.[1]?.titre || "En savoir plus")}</a>`;
  const motsMetier = [...pts.map((p) => p.titre), ap.metier, ...(ap.ecrans ?? []).slice(1).map((e) => e.titre)].filter(Boolean).map((x) => echap(coupe(x, 22)));
  if (id === "affiche") return `<section id="hero" class="hero hero-affiche"><div class="hero-affiche__formes" aria-hidden="true"><i></i><i></i><i></i></div><div class="hero-affiche__haut"><span class="t-label">${metier}</span><span class="t-label">${N}</span></div><h1 class="hero-affiche__titre"><span>${deux[0]}</span><span>${deux[1]}</span></h1><div class="hero-affiche__bas"><p>${pitch}</p><div class="btn-row"><a class="btn btn--clair" href="#contact">${cta}</a>${lien}</div></div></section>`;
  if (id === "carte") return `<section id="hero" class="hero hero-carte"><div class="hero-carte__texte"><span class="t-label">${metier}</span><h1>${titre}</h1><p>${pitch}</p><div class="btn-row"><a class="btn btn--primary" href="#contact">${cta}</a>${lien}</div></div><div class="hero-carte__papier"><p class="hero-carte__entete">${N}</p><ul>${pts.map((p) => `<li><span>${echap(p.titre)}</span><i></i><b></b></li>`).join("")}</ul></div></section>`;
  if (id === "ruban") { const m = motsMetier.length ? motsMetier : [metier]; const piste = [...m, ...m, ...m].slice(0, 6).map((x) => `<span>${x}</span>`).join(""); return `<section id="hero" class="hero hero-ruban"><div class="hero-ruban__tete"><span class="t-label">${metier}</span><h1>${N}</h1><p>${pitch}</p><div class="btn-row"><a class="btn btn--clair" href="#contact">${cta}</a></div></div><div class="hero-ruban__bandes" aria-hidden="true"><div class="hero-ruban__bande"><div class="hero-ruban__piste">${piste}${piste}</div></div><div class="hero-ruban__bande hero-ruban__bande--b"><div class="hero-ruban__piste">${piste}${piste}</div></div></div></section>`; }
  if (id === "moitie") return `<section id="hero" class="hero hero-moitie"><div class="hero-moitie__texte"><span class="t-label">${metier}</span><h1>${titre}</h1><p>${pitch}</p><div class="btn-row"><a class="btn btn--primary" href="#contact">${cta}</a>${lien}</div></div><figure class="hero-moitie__photo"><img src="IMG_1" alt=""></figure></section>`;
  if (id === "arche") return `<section id="hero" class="hero hero-arche"><span class="t-label hero-arche__label">${metier}</span><h1 class="hero-arche__titre"><span>${deux[0]}</span><span>${deux[1]}</span></h1><figure class="hero-arche__cadre"><img src="IMG_1" alt=""></figure><div class="hero-arche__bas"><p>${pitch}</p><a class="btn btn--primary" href="#contact">${cta}</a></div></section>`;
  if (id === "bandeau") return `<section id="hero" class="hero hero-bandeau"><div class="hero-bandeau__haut"><div><span class="t-label">${metier}</span><h1>${titre}</h1></div><div class="hero-bandeau__action"><p>${pitch}</p><div class="btn-row"><a class="btn btn--primary" href="#contact">${cta}</a></div></div></div><figure class="hero-bandeau__photo"><img src="IMG_1" alt=""></figure></section>`;
  if (id === "mosaique") return `<section id="hero" class="hero hero-mosaique"><div class="hero-mosaique__texte"><span class="t-label">${metier}</span><h1>${titre}</h1><p>${pitch}</p><div class="btn-row"><a class="btn btn--primary" href="#contact">${cta}</a>${lien}</div></div><div class="hero-mosaique__grille"><figure><img src="IMG_1" alt=""></figure><figure><img src="IMG_1" alt="" style="object-position:20% 50%"></figure><figure><img src="IMG_1" alt="" style="object-position:80% 50%"></figure><p class="hero-mosaique__mot">${echap(coupe(String(ap.metier || nom).split(/\s+/)[0], 12))}</p></div></section>`;
  return null;
}
export function pageApercu(id, nom, ap) {
  const hero = heroApercu(id, nom, ap); if (!hero) return null;
  const nav = `<header class="nav"><div class="wrap nav__bar"><a class="nav__logo" href="#hero">${echap(nom)}</a><nav class="nav__links">${(ap.ecrans ?? []).slice(1, 4).map((e) => `<div class="nav__item"><a class="nav__link" href="#suite">${echap(e.titre)}</a></div>`).join("")}</nav><div class="nav__actions"><a class="btn btn--primary" href="#contact">${echap(ap.cta || "Me contacter")}</a></div><button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">≡</button></div></header>`;
  const suite = `<section id="suite" class="section s-liste"><div class="wrap"><div class="s-liste__tete"><h2>${echap(ap.ecrans?.[1]?.titre || "Ce que nous faisons")}</h2><p>${echap(ap.cible || "")}</p></div>${(ap.points_forts ?? []).map((p, i) => `<div class="s-liste__ligne"><span class="s-liste__num">0${i + 1}</span><h3>${echap(p.titre)}</h3><p>${echap(p.texte)}</p></div>`).join("")}</div></section>`;
  return { sections: [{ id: "nav", html: nav }, { id: "hero", html: hero }, { id: "suite", html: suite }], images: ap.photo ? { IMG_1: { url: ap.photo } } : {}, nav: [] };
}
function specSite(nom, ap, compo) {
  const page = compo ? pageApercu(compo, nom, ap) : null;
  return {
    type: "site", nom, slogan: ap.accroche || "", pitch: ap.pitch || "", design: ap.design ?? undefined, couleur: ap.design?.couleurs?.primary ?? "#1765E8",
    site: { ...(page ? { page } : {}), gabarit: "editorial", metier: ap.metier || "", cta: ap.cta || "Me contacter", modele: ap.modele || "vitrine", demande: /devis/i.test(ap.cta ?? "") ? "devis" : /r[ée]serv/i.test(ap.cta ?? "") ? "reservation" : /rendez|rdv/i.test(ap.cta ?? "") ? "rdv" : "message", points_forts: ap.points_forts ?? [], etapes: ap.etapes ?? [] },
    demo: { services: (ap.services ?? []).map((x) => { const n = prixNombre(x.prix); return { titre: x.titre, description: x.description || "", prix: n, prix_texte: /partir/i.test(x.prix ?? "") }; }), horaires: [], infos: [{}] },
    ecrans: [],
    ...(page ? { site_page_apercu: true } : {}),
  };
}
// Aperçu d'un SaaS : la vraie coque des SaaS Bingoo! (menu, en-tête, style tiré) avec l'écran principal de l'idée,
// écrit avec les vrais composants et des données d'exemple ; les autres écrans sont annoncés dans le menu.
// Une des trois propositions de style : le VRAI rendu de la page (gabarit des sites, ou coque des SaaS), en petit
// Aperçu d'une app mobile : la vraie app (coque des apps Bingoo!, largeur de téléphone) avec l'écran principal de l'idée
/** 29 nov. 2026 : la marque du client (couleur, logo) posée sur l'aperçu, et reprise telle quelle à la construction. */
// Commerces de bouche : Bingoo! n'invente jamais de photo de plat ou de produit (même règle que la construction)
const BOUCHE = /boulang|p[âa]tiss|viennois|restaurant|resto\b|caf[ée]\b|brunch|traiteur|bistro|brasserie|pizz|cuisine|food|boucher|charcut|fromag|chocolat|glac|cr[êe]p|burger|sushi|[ée]picerie|caviste|salon de th[ée]/i;
function PhotosMembre({ photos, envoi, ajouter, retirer, bouche }) {
  return (
    <div className="mt-3 rounded-xl border border-line bg-[#FAFAF8] p-3 text-[13px]">
      <p className="text-ink-soft">{bouche
        ? <><b className="text-ink">Les photos de l'aperçu sont celles du modèle.</b> Ton site sortira avec ces photos en exemple, pour donner envie : remplace-les par les tiennes, ici (6 au plus) ou ensuite dans l'atelier, en un clic.</>
        : <><b className="text-ink">Les photos de l'aperçu sont celles du modèle.</b> Bingoo! en crée de nouvelles pour ton site, dans le même style. Tu peux aussi déposer tes vraies photos (6 au plus) : elles passent avant.</>}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {photos.map((u, i) => <span key={u} className="relative"><img src={u} alt={`Ma photo ${i + 1}`} className="h-14 w-14 rounded-lg border border-black/10 object-cover" /><button type="button" aria-label={`Retirer la photo ${i + 1}`} onClick={() => retirer(u)} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">×</button></span>)}
        {photos.length < 6 && <label className={cx("inline-flex cursor-pointer items-center rounded-full border border-line bg-white px-3 py-1.5 font-semibold hover:border-ink/40", envoi && "pointer-events-none opacity-60")}>
          {envoi ? "Envoi…" : photos.length ? "Ajouter des photos" : "Ajouter mes photos"}
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" disabled={envoi} onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
        </label>}
      </div>
    </div>
  );
}

export function avecMarque(ap, marque) {
  if (!ap || !marque?.couleur || !/^#[0-9a-f]{6}$/i.test(marque.couleur)) return ap;
  const teinter = (d) => d ? { ...d, couleurs: { ...(d.couleurs ?? {}), primary: marque.couleur } } : d;
  return { ...ap, design: teinter(ap.design), designs: (ap.designs ?? []).map(teinter) };
}
function TelReel({ nom, ap, logo }) {
  const spec = useMemo(() => ({ ...specApercuSaas(nom, ap), mobile: true, ...(logo ? { logo } : {}) }), [nom, ap, logo]);
  const slug = "apercu-tel-" + (nom || "app").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");
  return (
    <div className="mx-auto w-[390px] max-w-full overflow-hidden rounded-[2rem] border border-black/15 bg-white shadow-[0_30px_70px_-35px_rgba(20,20,40,.55)]">
      <div className="border-b border-black/[.06] bg-[#F6F5F2] px-4 py-2 text-center text-[11px] text-[#9A9EAE]">{nom} · données d'exemple</div>
      <Suspense fallback={<div className="h-[720px] animate-pulse bg-[#F6F5F2]" />}>
        <AppCadre slug={slug} spec={spec} version={JSON.stringify(spec).length} essai className="block h-[720px] w-full" />
      </Suspense>
    </div>
  );
}
function SaasReel({ nom, ap, logo }) {
  const spec = useMemo(() => ({ ...specApercuSaas(nom, ap), ...(logo ? { logo } : {}) }), [nom, ap, logo]);
  const slug = "apercu-" + (nom || "saas").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");
  const boite = useRef(null), [k, setK] = useState(0.6);
  useEffect(() => {
    const el = boite.current; if (!el) return;
    const o = new ResizeObserver(() => { const w = el.clientWidth; setK(w < 640 ? 1 : w / 1280); });
    o.observe(el); return () => o.disconnect();
  }, []);
  const H = 600, large = k < 1;
  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_30px_70px_-35px_rgba(20,20,40,.5)]">
      <div className="flex items-center gap-1.5 border-b border-black/[.06] bg-[#F6F5F2] px-3 py-2"><span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" /><span className="ml-2 flex-1 truncate rounded-md bg-white px-2.5 py-0.5 text-[11px] text-[#9A9EAE]">{nom} · données d'exemple</span><span className="text-[10.5px] text-[#9A9EAE]">clique dans le menu ↓</span></div>
      <div ref={boite} className="relative w-full overflow-hidden" style={{ height: H }}>
        <div className={large ? "absolute left-0 top-0" : ""} style={large ? { width: 1280, height: H / k, transform: `scale(${k})`, transformOrigin: "0 0" } : { height: H }}>
          <Suspense fallback={<div className="h-full animate-pulse bg-[#F6F5F2]" />}>
            <AppCadre slug={slug} spec={spec} version={JSON.stringify(spec).length} essai className="h-full w-full" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
// Site : le modèle de la bibliothèque sur lequel il sera construit (vrai site déjà en ligne), et les 2 autres proposés
/** Le premier écran du modèle avec les textes du client (titre, phrase, métier, bouton) : le reste de la page garde la
 *  mise en page du modèle, ses textes sont réécrits à la construction. Rien n'est modifié sur le modèle lui-même. */
function textesClient(sp, ap, nom) {
  const sections = sp?.site?.page?.sections;
  const i = (sections ?? []).findIndex((x) => x.id === "hero");
  if (i < 0 || typeof DOMParser === "undefined") return sp;
  try {
    const doc = new DOMParser().parseFromString(`<body>${sections[i].html}</body>`, "text/html"), h = doc.body;
    const mettre = (el, t) => { if (el && t) el.textContent = t; };
    const h1 = h.querySelector("h1");
    if (h1 && ap.accroche) {
      const parts = [...h1.children].filter((x) => x.tagName === "SPAN");
      if (parts.length >= 2) { const mots = ap.accroche.split(/\s+/), n = parts.length; parts.forEach((sp2, k) => mettre(sp2, mots.slice(Math.round((k * mots.length) / n), Math.round(((k + 1) * mots.length) / n)).join(" ") || "\u00a0")); [...h1.childNodes].filter((x) => x.nodeType === 3).forEach((x) => { x.textContent = " "; }); }
      else mettre(h1, ap.accroche);
    }
    mettre(h.querySelector(".t-label, [class*='eyebrow'], [class*='__label']"), ap.metier);
    const geant = h.querySelector("[class*='__mot']"); if (geant) mettre(geant, (String(nom).split(/\s+/).filter((m) => m.length > 2).pop() || nom).toLowerCase().slice(0, 12));
    const intro = [...h.querySelectorAll("p")].find((x) => !/__mot|__phrase/.test(x.className) && !x.querySelector("a") && x.textContent.trim().length > 20);
    mettre(intro, ap.pitch);
    const phrase = h.querySelector("[class*='__phrase']"); if (phrase && ap.points_forts?.[0]?.texte) { const t = [...phrase.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); if (t) t.textContent = ap.points_forts[0].texte + " "; }
    const btn = h.querySelector("a.btn, .btn-row a"); if (btn && ap.cta) mettre(btn, ap.cta);
    h.querySelectorAll("img[alt]").forEach((im) => im.setAttribute("alt", ap.metier || nom));
    const nv = [...sections]; nv[i] = { ...sections[i], html: h.innerHTML };
    return { ...sp, site: { ...sp.site, page: { ...sp.site.page, sections: nv } } };
  } catch { return sp; }
}
/** Les textes réécrits pour le client remplacent ceux du modèle, partout (sections et menu) : la mise en page reste. */
function remplacerTextes(sp, paires) {
  const sections = sp?.site?.page?.sections;
  if (!sections?.length || !paires?.length || typeof DOMParser === "undefined") return sp;
  const t = new Map(paires.map(([o, n]) => [o, n]));
  const norm = (x) => x.replace(/\s+/g, " ").trim();
  const nv = sections.map((sec) => {
    try {
      const h = new DOMParser().parseFromString(`<body>${sec.html}</body>`, "text/html").body;
      const w = h.ownerDocument.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (n.parentElement?.closest("style, script, svg")) continue;
        const v = t.get(norm(n.textContent)); if (!v) continue;
        const [, avant, , apres] = n.textContent.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? [];
        n.textContent = (avant ?? "") + v + (apres ?? "");
      }
      return { ...sec, html: h.innerHTML };
    } catch { return sec; }
  });
  const nav = (sp.site.page.nav ?? []).map((x) => (x?.mot && t.get(norm(String(x.mot))) ? { ...x, mot: t.get(norm(String(x.mot))) } : x));
  return { ...sp, site: { ...sp.site, page: { ...sp.site.page, sections: nv, nav } } };
}
const FOND_NEUTRE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'><rect width='100%' height='100%' fill='%23E9E4DC'/></svg>";
function ModeleReel({ ap, choisir, nom, logo, textes, ecrit }) {
  const ms = ap.modeles_site ?? [];
  const m = ms.find((x) => x.id === ap.modele_site) ?? ms[0];
  // Le modèle le plus proche, rendu avec le nom, la couleur et le logo du client (rien n'est modifié sur le modèle lui-même)
  const [base, setBase] = useState(null);
  useEffect(() => { setBase(null); if (!m?.slug) return; supabase.rpc("saas_app_public", { p_slug: m.slug }).then(({ data }) => setBase(data?.spec ? data : false), () => setBase(false)); }, [m?.slug]);
  const spec = useMemo(() => {
    if (!base) return null;
    let sp = textes?.length ? remplacerTextes(base.spec, textes) : base.spec;
    // Modèle pris pour sa mise en page seulement (aucun modèle ne montre ce métier) : ses photos montreraient un autre métier,
    // elles laissent place à un fond neutre ; la construction fait les photos du client
    if (ap.modele_inspire && sp?.site?.page?.images) sp = { ...sp, site: { ...sp.site, page: { ...sp.site.page, images: Object.fromEntries(Object.entries(sp.site.page.images).map(([k, v]) => [k, { ...v, url: FOND_NEUTRE }])) } } };
    const ancien = String(sp.nom ?? "").trim(), neuf = String(nom ?? "").trim();
    // Textes réécrits avec le nom proposé ; si le client l'a changé, son nom remplace l'ancien partout
    const propose = String(ap.nom ?? "").trim();
    if (textes?.length && propose.length >= 3 && neuf.length >= 2 && propose !== neuf) { try { const re = new RegExp(propose.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"); sp = JSON.parse(JSON.stringify(sp).replace(re, neuf.replace(/["\\$]/g, ""))); } catch { /* nom illisible */ } }
    if (ancien.length >= 3 && neuf.length >= 2 && ancien !== neuf) { try { const re = new RegExp(ancien.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"); sp = JSON.parse(JSON.stringify(sp).replace(re, neuf.replace(/["\\$]/g, ""))); } catch { /* nom illisible : on garde celui du modèle */ } }
    if (!textes?.length) sp = textesClient(sp, ap, neuf || ap.nom);
    // Les données de la page (carte et prix, adresse, téléphone, horaires) sont celles du client, jamais celles du modèle
    sp = { ...sp, demo: { ...(sp.demo ?? {}), services: (ap.services ?? []).map((x) => { const n = prixNombre(x.prix); return { titre: x.titre, description: x.description || "", prix: n, prix_texte: /partir/i.test(x.prix ?? "") }; }), horaires: [], infos: [{ zone: "", email: "", adresse: "", facebook: "", instagram: "", telephone: "" }] } };
    const c = ap.design?.couleurs?.primary;
    if (c) sp = { ...sp, couleur: c, ...(sp.design ? { design: { ...sp.design, couleurs: { ...(sp.design.couleurs ?? {}), primary: c } } } : {}) };
    return { ...sp, sans_badge: true, ...(logo ? { logo } : {}) };
  }, [base, nom, logo, ap.design, ap.modele_inspire, textes]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ordinateur ou téléphone : le vrai rendu aux deux tailles
  const [tel, setTel] = useState(false);
  const boite = useRef(null), [k, setK] = useState(0.6);
  useEffect(() => {
    const el = boite.current; if (!el) return;
    const o = new ResizeObserver(() => { const w = el.clientWidth; setK(Math.min(1, w / 1280)); });
    o.observe(el); return () => o.disconnect();
  }, []);
  const H = 600;
  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_30px_70px_-35px_rgba(20,20,40,.5)]">
        <div className="flex items-center gap-1.5 border-b border-black/[.06] bg-[#F6F5F2] px-3 py-2"><span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" /><span className="ml-2 truncate text-[11.5px] text-ink-faint">Modèle « {m?.nom} » · ton site reprend cette mise en page, avec tes textes et tes photos</span>{ecrit && <span className="ml-auto shrink-0 animate-pulse rounded-full bg-[#E6F0FE] px-2 py-0.5 text-[11px] font-semibold text-[#0F4FC0]">Bingoo! écrit tes textes…</span>}<span className={cx("flex shrink-0 rounded-full bg-white p-0.5 text-[11px] font-semibold", !ecrit && "ml-auto")}>{[[false, "Ordinateur"], [true, "Téléphone"]].map(([v, l]) => <button key={l} type="button" aria-pressed={tel === v} onClick={() => setTel(v)} className={cx("rounded-full px-2 py-0.5", tel === v ? "bg-[#0B1B33] text-white" : "text-ink-soft")}>{l}</button>)}</span></div>
        <div ref={boite} className="relative w-full overflow-hidden" style={{ height: H }}>
          {m && spec && tel ? <div className="mx-auto h-full w-[390px] max-w-full border-x border-black/10"><Suspense fallback={<div className="h-full animate-pulse bg-[#F6F5F2]" />}><AppCadre slug={"apercu-tel-" + m.slug} spec={spec} version={JSON.stringify(spec).length} apercu className="h-full w-full" /></Suspense></div>
            : m && spec ? <div className="absolute left-0 top-0" style={{ width: 1280, height: H / k, transform: `scale(${k})`, transformOrigin: "0 0" }}><Suspense fallback={<div className="h-full animate-pulse bg-[#F6F5F2]" />}><AppCadre slug={"apercu-" + m.slug} spec={spec} version={JSON.stringify(spec).length} apercu className="h-full w-full" /></Suspense></div>
            : m && base === false ? <iframe key={m.slug} title={`Modèle ${m.nom}`} src={`/#/app/${m.slug}`} className="absolute left-0 top-0 border-0" style={{ width: 1280, height: H / k, transform: `scale(${k})`, transformOrigin: "0 0" }} />
            : <div className="h-full animate-pulse bg-[#F6F5F2]" />}
        </div>
      </div>
      {/* 7 déc. 2026 (Jean : « les mockups qu'il propose, je ne veux plus en voir ») : Mingoo choisit le modèle seul, plus de choix entre trois */}
    </div>
  );
}
/** 29 nov. 2026 : pour un SaaS aussi, le client choisit un autre modèle (trois mises en forme tirées pour son métier). */
function AutresModelesSaas({ ap, choisir }) {
  const ds = ap.designs ?? [];
  if (ds.length < 2) return null;
  const nomStyle = (d, i) => `Modèle ${i + 1}`;
  return (
    <div className="mt-3">
      <p className="text-[12.5px] font-semibold text-ink-soft">Choisis un autre modèle</p>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        {ds.map((d, i) => { const actif = d.categorie === ap.design?.categorie && d.variante === ap.design?.variante && d.polices?.titres === ap.design?.polices?.titres; const c = d.couleurs ?? {}; return (
          <button key={i} type="button" aria-pressed={actif} onClick={() => choisir(d)} className={cx("overflow-hidden rounded-xl border-2 bg-white text-left transition", actif ? "border-[#1765E8]" : "border-line hover:border-ink/30")}>
            <div className="flex h-12 items-end gap-1 p-2" style={{ background: c.background ?? "#F6F5F2" }}>
              <span className="h-full w-1/3 rounded-md" style={{ background: c.primary }} /><span className="h-2/3 w-1/4 rounded-md opacity-80" style={{ background: c.secondary ?? c.accent ?? c.primary }} /><span className="h-1/3 w-1/5 rounded-md" style={{ background: c.text ?? c.foreground ?? "#111" }} />
            </div>
            <p className="truncate px-2 pt-1.5 text-[12.5px] font-bold leading-tight" style={{ fontFamily: d.polices?.titres }}>{nomStyle(d, i)}</p>
            <p className="truncate px-2 pb-1.5 text-[11px] text-ink-faint leading-tight">{d.mode === "dark" ? "Sombre" : "Clair"} · {d.polices?.titres}</p>
          </button>); })}
      </div>
    </div>
  );
}
function SiteReel({ nom, ap, logo }) {
  const compo = ap.composition && ap.composition !== "auto" ? ap.composition : ap.compositions?.[0];
  const spec = useMemo(() => ({ ...specSite(nom, ap, compo), ...(logo ? { logo } : {}) }), [nom, ap, compo, logo]);
  const slug = (nom || "mon-site").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");
  // Rendu en largeur d'ordinateur (1280 px), réduit à la place disponible : on voit le site comme ses clients le verront
  const boite = useRef(null), [k, setK] = useState(0.6);
  useEffect(() => {
    const el = boite.current; if (!el) return;
    const o = new ResizeObserver(() => { const w = el.clientWidth; setK(w < 640 ? 1 : w / 1280); });
    o.observe(el); return () => o.disconnect();
  }, []);
  const H = 600, large = k < 1;
  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_30px_70px_-35px_rgba(20,20,40,.5)]">
      <div className="flex items-center gap-1.5 border-b border-black/[.06] bg-[#F6F5F2] px-3 py-2"><span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" /><span className="ml-2 flex-1 truncate rounded-md bg-white px-2.5 py-0.5 text-[11px] text-[#9A9EAE]">{slug}.fr</span><span className="text-[10.5px] text-[#9A9EAE]">fais défiler ↓</span></div>
      <div ref={boite} className="relative w-full overflow-hidden" style={{ height: H }}>
        <div className={large ? "absolute left-0 top-0" : ""} style={large ? { width: 1280, height: H / k, transform: `scale(${k})`, transformOrigin: "0 0" } : { height: H }}>
          <Suspense fallback={<div className="h-full animate-pulse bg-[#F6F5F2]" />}>
            <AppCadre slug={"apercu-" + slug + (compo ?? "")} spec={spec} version={JSON.stringify(spec).length} apercu className="h-full w-full" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}



// Maquette d'une APP MOBILE : un téléphone, l'écran principal et les onglets en bas

// Maquette fil de fer de l'écran principal, dessinée à partir des blocs de l'aperçu (aucun appel d'IA en plus)

// Le prix, dit AVANT de construire : ce que ça coûte à ce membre-là (compris dans sa formule, crédits, ou la formule à prendre)
const euros = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",")) + " €";
// Compte gratuit : le premier projet est offert si c'est un outil ou un jeu (le serveur le vérifie de son côté)
// 29 nov. 2026 : plus de projet offert (le gratuit = un aperçu par compte, rien en ligne)
function useOutilOffert() { return false; }
// Projets compris dans chaque formule (même règle que le serveur, LIMITES.projets dans core.ts) : avant, le message
// « celui-ci coûte 60 crédits » s'affichait dès le 2e projet, même en Business (3 compris) — 3 déc. 2026, test de Jean
const PROJETS_COMPRIS = { explorer_pro: 1, site: 1, business: 3, lancer_pro: 3, fondateur: 10 };
function Prix({ ws, type }) {
  const offert = useOutilOffert(ws, type);
  const [t, setT] = useState(null), [deja, setDeja] = useState(null);
  useEffect(() => {
    fn("plans").then(setT).catch(() => setT({}));
    if (ws?.id) supabase.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).not("statut", "in", "(remplace,erreur,validation,retire)").then(({ count }) => setDeja((count ?? 0) >= (PROJETS_COMPRIS[ws.plan] ?? 1)));
  }, [ws?.id]);
  if (!t) return null;
  const outil = type === "outil", site = type === "site" || outil;
  const mois = (k, per = "mois") => (t.plans ?? []).find((p) => p.key === k)?.periodes?.find((x) => x.key === per)?.parMois;
  const fondateur = t.fondateur?.left > 0 ? t.fondateur.price : null;
  const lancer = fondateur ?? mois("explorer_pro") ?? 14.99;
  let txt;
  if (offert) txt = <><b>Offert</b> : ta première app web est construite et mis en ligne gratuitement, sans carte bancaire. Pour le modifier en discutant ensuite : formule Essentiel, {euros(mois("explorer_pro") ?? 9.99)} par mois.</>;
  else if (paye(ws, site ? "site" : type)) txt = deja ? <>Tu as déjà un {site ? "projet" : "SaaS"} en ligne : celui-ci coûte <b>{site ? "750" : "1 500"} crédits</b>, le premier reste en ligne.</> : <><b>Compris dans ta formule</b> : c'est {outil ? "le projet" : site ? "ton site" : "ton SaaS"} de l'abonnement, sans rien payer de plus.</>;
  else if (!site && ws?.plan === "site" && actif(ws)) txt = <>Ta formule Site construit des sites. Pour {type === "app" ? "une app" : "un SaaS"}, passe à la formule Essentiel : <b>{euros(lancer)} par mois</b>.</>;
  else txt = <>Formule Essentiel : <b>{euros(lancer)} par mois</b>, sans engagement, hébergement inclus. {outil ? "Ton outil" : site ? "Ton site" : type === "app" ? "Ton app" : "Ton SaaS"} est compris dans l'abonnement.</>;
  return <p className="w-full rounded-xl bg-[#F7F7F5] px-3 py-2 text-[13.5px]">{txt}</p>;
}

export default function Idee() {
  const { ws, session } = useWs();
  const nav = useNavigate();
  // La phrase décide du genre quand elle dit clairement « site » (voir typeVoulu)
  const [idee] = useState(() => { const x = lire("bingoo-idee"); if (!x?.texte) return x; const t = typeVoulu(x.texte, x.type); if (t === x.type) return x; const y = { ...x, type: t, apercu: undefined, proches: undefined }; ecrire("bingoo-idee", y); return y; });
  useEffect(() => { if (idee?.type === "video") nav("/explorer/motion", { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [etat, setEtat] = useState("charge"), [r, setR] = useState(null), [err, setErr] = useState(null);
  const [reponses, setReponses] = useState([]), [choix, setChoix] = useState({}), [nom, setNom] = useState(""), [busy, setBusy] = useState(false);
  // Idée de site trop courte : 3 questions facultatives avant la construction, pour que la page ait de vraies choses à dire
  // (sinon l'IA redit la même offre dans plusieurs sections). Les réponses partent dans les précisions de l'idée.
  const [plus, setPlus] = useState({ diff: "", deroule: "", infos: "" });
  // Le plan d'un logiciel, vérifié avant de construire : écrans gardés ou retirés, fonctions en plus, rôles, règles et calculs
  const [retires, setRetires] = useState([]), [plan, setPlan] = useState({ ajouts: "", roles: "", regles: "" });
  // Le plan d'un site, vérifié avant de construire : ce que le visiteur fait (rendez-vous, devis…), les sections voulues ou non, ce qu'il ne faut pas écrire
  const [planSite, setPlanSite] = useState({ demande: "", avec: [], sans: [], interdit: "", prix: "" });
  const SECTIONS_SITE = ["Services et prix", "Photos", "Comment ça se passe", "À propos", "Questions fréquentes", "Horaires et accès", "Zone d'intervention", "Réalisations"];
  const reponsesSite = () => [["Prix du client, à afficher tels quels sur le site (services et tarifs)", planSite.prix], ["Sections à mettre sur la page", planSite.avec.join(", ")], ["Sections à NE PAS mettre sur la page", planSite.sans.join(", ")], ["Ce qu'il ne faut jamais écrire sur le site", planSite.interdit]].filter(([, v]) => String(v).trim().length >= 3).map(([q, v]) => ({ q, r: String(v).trim().slice(0, 400) }));
  const reponsesPlan = () => [["Écrans à ne pas construire", retires.join(", ")], ["Fonctions à ajouter", plan.ajouts], ["Qui utilise le logiciel et ce que chacun peut faire", plan.roles], ["Règles, calculs et étapes à respecter exactement", plan.regles]].filter(([, v]) => String(v).trim().length >= 3).map(([q, v]) => ({ q, r: String(v).trim().slice(0, 600) }));
  const ideeCourte = idee?.type === "site" && (String(idee?.texte ?? "") + (idee?.reponses ?? []).map((x) => x?.r ?? "").join(" ")).trim().length < 260;
  const reponsesPlus = () => [["Ce qui te rend différent", plus.diff], ["Comment ça se passe pour un client", plus.deroule], ["Adresse, horaires et prix à afficher", plus.infos]].filter(([, v]) => v.trim().length >= 3).map(([q, v]) => ({ q, r: v.trim().slice(0, 400) }));
  const offert = useOutilOffert(ws, idee?.type);
  // 30 nov. 2026 (le parcours de Jean) : juste après le compte, on choisit son offre (Gratuit, Essentiel ou Pro), puis on revient ici
  const cleOffre = `bingoo-offre-choisie-${ws?.id ?? ""}`;
  const [offreChoisie, setOffreChoisie] = useState(() => { try { if (/paiement=ok/.test(window.location.hash)) { localStorage.setItem(`bingoo-offre-choisie-${ws?.id ?? ""}`, "payant"); return "payant"; } return localStorage.getItem(`bingoo-offre-choisie-${ws?.id ?? ""}`); } catch { return "gratuit"; } });
  const choisirOffre = (o) => { try { localStorage.setItem(cleOffre, o); } catch { /* stockage indisponible */ } setOffreChoisie(o); };
  const charger = async (rep = []) => {
    setEtat("charge"); setErr(null);
    memoriserMingoo({ idee: idee?.texte, type: idee?.type, etape: "preparation-apercu", prochaine: "comprendre le projet et préparer une première direction" });
    try {
      const x = await fn("r/saas-idee-apercu", { workspace_id: ws.id, texte: idee.texte, type: idee.type, reponses: rep, modele_site: idee.modele_site ?? null });
      // Les questions proposées par l'analyse sont des préférences, pas un péage UX :
      // Mingoo choisit seul la première option raisonnable et poursuit. L'utilisateur corrigera ensuite dans le Studio.
      const autoRep = !x.refus && x.questions?.length ? x.questions.map((q) => ({ q: q.q, r: q.choix?.[0] || "Laisser Mingoo choisir" })) : rep;
      if (!x.refus && x.questions?.length && rep.length === 0) {
        setReponses(autoRep);
        memoriserMingoo({ reponses: autoRep, etape: "precisions-choisies-par-mingoo", prochaine: "préparer puis construire" });
        return charger(autoRep);
      }
      setR(x); setEtat(x.refus ? "refus" : x.questions ? "questions" : "apercu");
      memoriserMingoo({
        idee: idee?.texte,
        type: idee?.type,
        etape: x.refus ? "idee-a-revoir" : x.questions ? "precisions" : "apercu-pret",
        prochaine: x.refus ? "reformuler l'idée avec l'utilisateur" : x.questions ? "laisser l'utilisateur corriger seulement si nécessaire" : "construire directement et ouvrir l'atelier"
      });
      // Même idée déjà construite ou nommée sur cet appareil : on garde le nom choisi la première fois
      if (x.apercu) { const garde = nomGarde(idee.texte), nomProjet = idee.nom || garde || x.apercu.nom; setNom(nomProjet); ecrire("bingoo-idee", { ...idee, ...(garde && !idee.nom ? { nom: garde } : {}), reponses: rep, apercu: x.apercu, proches: x.proches }); memoriserMingoo({ nom: nomProjet, reponses: rep, etape: "direction-prete", prochaine: "construire directement et ouvrir l'atelier" }); }
    } catch (e) { setErr(e.message); setEtat("erreur"); }
  };
  useEffect(() => { if (idee?.texte && ws?.id) { if (idee.apercu?.nom) { setR({ apercu: idee.apercu, proches: idee.proches ?? [] }); setNom(idee.nom || idee.apercu.nom); setEtat("apercu"); } else charger(); } }, [ws?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Pas encore d'idée : on l'écrit ici même (avant, cette page était une impasse)
  const [fenetre, setFenetre] = useState(false);
  // Site : la page du modèle affiché est réécrite pour le client (une fois par modèle, gardée avec l'idée)
  const [ecritTextes, setEcritTextes] = useState(null);
  const modeleVu = r?.apercu?.modele_site ?? r?.apercu?.modeles_site?.[0]?.id ?? null;
  useEffect(() => {
    const a0 = r?.apercu;
    if (etat !== "apercu" || idee?.type !== "site" || !modeleVu || !ws?.id || a0?.textes_modeles?.[modeleVu] || ecritTextes === modeleVu) return;
    setEcritTextes(modeleVu);
    const resume = { nom: a0.nom, metier: a0.metier, pitch: a0.pitch, cible: a0.cible, cta: a0.cta, services: a0.services, points_forts: a0.points_forts, etapes: a0.etapes, modele_inspire: a0.modele_inspire === true };
    fn("r/saas-idee-textes-modele", { workspace_id: ws.id, modele_id: modeleVu, idee: idee.texte, apercu: resume })
      .then((x) => { setR((y) => { const na = { ...y.apercu, textes_modeles: { ...(y.apercu.textes_modeles ?? {}), [modeleVu]: x?.textes ?? [] } }; ecrire("bingoo-idee", { ...(lire("bingoo-idee") ?? idee), apercu: na }); return { ...y, apercu: na }; }); }, () => {})
      .finally(() => setEcritTextes((v) => (v === modeleVu ? null : v)));
  }, [etat, modeleVu, ws?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ta marque : couleur choisie (gardée avec l'idée) et logo de l'espace (envoyé une fois, repris partout)
  const [marque, setMarque] = useState(() => ({ couleur: idee?.marque?.couleur ?? null, logo: null }));
  const [envoiLogo, setEnvoiLogo] = useState(false);
  useEffect(() => { if (ws?.id && !estInvite(session)) lireLogoEspace(ws).then((l) => l?.url && setMarque((m) => (m.logo ? m : { ...m, logo: l.url, couleur: m.couleur ?? l.couleur ?? null }))); }, [ws?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const choisirCouleur = (c) => { setMarque((m) => ({ ...m, couleur: c })); ecrire("bingoo-idee", { ...(lire("bingoo-idee") ?? idee), marque: { couleur: c } }); };
  const choisirLogo = async (f) => {
    if (!f) return;
    if (estInvite(session) || !ws) { demanderCompte("Crée ton compte gratuit pour ajouter ton logo à ton projet."); return; }
    setEnvoiLogo(true);
    try { const l = await envoyerLogo(ws, f); await poserLogoEspace(ws, l); setMarque((m) => ({ logo: l.url, couleur: m.couleur ?? l.couleur ?? null })); if (!marque.couleur && l.couleur) choisirCouleur(l.couleur); }
    catch (x) { alert(String(x?.message ?? "Logo refusé")); }
    finally { setEnvoiLogo(false); }
  };
  // Ses vraies photos, déposées dans l'aperçu d'un site : elles passent avant les images créées (et sont les seules pour un
  // commerce de bouche, où Bingoo! n'invente jamais de photo). Gardées avec l'idée, envoyées à la construction.
  const [photos, setPhotos] = useState(() => (Array.isArray(idee?.photos) ? idee.photos : []));
  const [envoiPhotos, setEnvoiPhotos] = useState(false);
  const garderPhotos = (l) => { setPhotos(l); ecrire("bingoo-idee", { ...(lire("bingoo-idee") ?? idee), photos: l }); };
  const ajouterPhotos = async (fichiers) => {
    if (estInvite(session) || !ws) { demanderCompte("Crée ton compte gratuit pour ajouter tes photos."); return; }
    const place = 6 - photos.length; if (place <= 0) return;
    setEnvoiPhotos(true);
    try {
      const l = [...photos];
      for (const f of [...(fichiers ?? [])].slice(0, place)) {
        if (!/^image\/(png|jpeg|webp)$/.test(f.type)) continue;
        const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(f); });
        const k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const r = await fn("r/idee-photo", { workspace_id: ws.id, image: c.toDataURL("image/jpeg", 0.85) });
        if (r?.url) l.push(r.url);
      }
      garderPhotos(l);
    } catch (x) { alert(String(x?.message ?? "Photo refusée")); }
    finally { setEnvoiPhotos(false); }
  };
  // 7 déc. 2026 (Jean : « je veux plus que Bingoo! montre l'aperçu, je veux qu'il arrive direct dans l'atelier et qu'il construise ») :
  // dès que l'aperçu est prêt (il sert au choix du modèle et du nom), la construction part toute seule ; l'aperçu ne s'affiche
  // que si elle ne peut pas partir (abonnement à choisir, erreur) ou pour un visiteur sans compte
  const auto = !!ws && !estInvite(session), lanceAuto = useRef(false), [montrer, setMontrer] = useState(false);
  useEffect(() => {
    if (!auto || etat !== "apercu" || !r?.apercu || lanceAuto.current || !idee?.texte) return;
    lanceAuto.current = true;
    // Un retour en arrière depuis l'atelier ne relance pas la construction : l'aperçu s'affiche
    const cleAuto = `bingoo-auto-${idee.at ?? idee.texte}`;
    try { if (sessionStorage.getItem(cleAuto)) { setMontrer(true); return; } sessionStorage.setItem(cleAuto, "1"); } catch { /* stockage indisponible */ }
    Promise.resolve(lancer("idee")).catch(() => null).finally(() => setMontrer(true));
  }, [auto, etat, r]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!idee?.texte) return <IdeeVide />;

  // Lancer : un compte, l'abonnement, puis la construction habituelle (questions, paiement, construction, vérification)
  const lancer = async (quoi, proche) => {
    if (estInvite(session) || !ws) { demanderCompte("Crée ton compte gratuit pour construire ton idée."); return; }
    const ap = avecMarque(r?.apercu, marque);
    if (quoi === "idee") {
      garderNom(idee.texte, nom.trim() || ap.nom);
      ecrire(`bingoo-reponses-${DOMAINE_IDEE}`, { nom: nom.trim() || ap.nom, clients: ap.cible, mieux: "", angle: null });
      ecrire(CLE_CHANTIER, { idee: true, domaine: DOMAINE_IDEE, nom: nom.trim() || ap.nom, categorie: "", ws: ws.id, ideeTexte: idee.texte, type: idee.type, reponses: [...(idee.reponses ?? []), ...reponsesPlus(), ...(idee.type !== "site" ? reponsesPlan() : reponsesSite())], apercu: { ...ap, photos_membre: photos, nom: nom.trim() || ap.nom, ...(idee.type === "site" && planSite.demande ? { demande: planSite.demande } : {}), ...(idee.type !== "site" && retires.length ? { ecrans: ap.ecrans.filter((e) => !retires.includes(e.titre)) } : {}) }, source: idee.source ?? null });
    } else {
      ecrire(`bingoo-reponses-${proche.domaine}`, { nom: "", clients: ap?.cible ?? "", mieux: idee.texte, angle: `Ce que je veux faire mieux : ${idee.texte}` });
      ecrire(CLE_CHANTIER, { domaine: proche.domaine, nom: proche.nom, categorie: "", ws: ws.id });
    }
    // Un outil ou un jeu se construit avec la formule Site (la moins chère) comme avec Lancer
    const site = quoi === "idee" && (idee.type === "site" || idee.type === "outil"); // un site payé avec l'ancienne formule « Site » reste accepté
    if (paye(ws, site ? "site" : "saas") || (quoi === "idee" && offert)) { nav("/explorer/revelation"); return; }
    // Offre gratuite : un site construit à partir du modèle choisi, avec ses textes, son nom et sa couleur (aucune IA en plus)
    if (quoi === "idee" && idee.type === "site" && ap?.modeles_site?.length) {
      const m = ap.modele_site ?? ap.modeles_site[0].id;
      setBusy(true);
      try {
        const x = await fn("r/projet-gratuit", { workspace_id: ws.id, modele: m, nom: nom.trim() || ap.nom, couleur: marque.couleur ?? ap.design?.couleurs?.primary ?? null, textes: ap.textes_modeles?.[m] ?? [], texte: idee.texte, apercu: { nom: nom.trim() || ap.nom, metier: ap.metier, pitch: ap.pitch, cible: ap.cible, cta: ap.cta, services: ap.services, points_forts: ap.points_forts, etapes: ap.etapes } });
        // Le site gratuit est prêt d'un coup : il se construit quand même sous ses yeux à la première ouverture de l'atelier
        try { localStorage.setItem("bingoo-rejouer-" + x.slug, String(Date.now())); } catch { /* stockage indisponible */ }
        choisirProjet(ws.id, x.app_id); ecrire("bingoo-idee", null); nav("/explorer/atelier"); return;
      } catch (x) { if (!/402/.test(String(x?.status ?? "")) && !/offre gratuite/i.test(String(x?.message ?? ""))) { alert(String(x?.message ?? "Erreur, réessaie")); return; } }
      finally { setBusy(false); }
    }
    // 27 nov. 2026 : une seule formule d'entrée pour tout (site, SaaS, outil) : Essentiel. L'ancienne formule « Site » n'est plus vendue
    // (le paiement la refusait et le visiteur tombait sur la page Abonnement sans formule choisie).
    // 29 nov. 2026 : la fenêtre d'abonnement s'ouvre par-dessus l'aperçu, qui reste visible derrière
    setFenetre(true);
  };
  // Paiement depuis la fenêtre : Essentiel ou Pro, au mois ou à l'année
  const payer = async (plan, periode, retour = "idee") => {
    setBusy(true);
    try { const { url } = await fn("billing-checkout", { workspace_id: ws.id, plan, periode, retour }); if (url) { window.location.href = url; return; } nav("/explorer/revelation"); }
    catch { nav(`/abonnement?formule=${plan}&periode=${periode}`); }
    finally { setBusy(false); }
  };

  if (ws && !estInvite(session) && !paye(ws, "saas") && !offreChoisie) return <ChoixOffre busy={busy} gratuit={() => choisirOffre("gratuit")} payer={(p, per) => { choisirOffre("payant"); payer(p, per, "idee"); }} />;
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12">
      {fenetre && <FenetreAbonnement type={idee?.type} busy={busy} payer={payer} fermer={() => setFenetre(false)} />}
      <p className="text-[13px] font-bold uppercase tracking-[.16em] text-accent-dark">Ton idée{idee.type === "app" ? " d'app" : idee.type === "site" ? " de site" : idee.type === "outil" ? " d'outil ou de jeu" : ""}</p>
      <h1 className="mt-2 text-[28px] sm:text-[38px] font-black leading-[1.08] tracking-tight" style={HF}>{idee.titre ?? <>« {idee.texte} »</>}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[13.5px] text-ink-soft">Bingoo! construit :</span>
        <span className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-soft">Mingoo a compris : {idee.type === "site" ? "site web" : idee.type === "outil" ? "outil web" : "logiciel"}</span>
        <button onClick={() => { ecrire("bingoo-idee", null); nav("/accueil"); }} className="ml-1 text-[13.5px] font-semibold text-ink-soft underline-offset-4 hover:underline">Changer d'idée</button>
      </div>

      {etat === "charge" && <div className="mt-10 rounded-3xl border border-line bg-white p-6"><p className="text-[11px] font-bold uppercase tracking-[.14em] text-ink-faint">Mingoo</p><div className="mt-2 flex items-center gap-3"><span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-accent" /><span className="text-[15px] text-ink-soft">{idee.type === "outil" ? "J'étudie ton idée et je prépare ce qu'on verra dans la page…" : idee.type === "site" ? "J'ai ton idée. Je regarde maintenant comment en faire un site clair, crédible et adapté à ton activité…" : "J'ai ton idée. Je vérifie ce qu'il faut construire et ce qui existe déjà sur ce créneau…"}</span></div></div>}
      {etat === "erreur" && <div className="mt-10 rounded-2xl border border-bad/30 bg-bad/5 p-6"><p className="font-semibold">{err}</p>{/aperçu gratuit|offres payantes|Essentiel ou Pro/.test(String(err)) ? <button onClick={() => nav("/abonnement")} className="mt-3 rounded-xl bg-ink px-4 py-2 font-bold text-white">Voir Essentiel et Pro</button> : <button onClick={() => charger(reponses)} className="mt-3 rounded-xl bg-ink px-4 py-2 font-bold text-white">Réessayer</button>}</div>}
      {etat === "refus" && <div className="mt-10 rounded-2xl border border-bad/30 bg-bad/5 p-6"><p className="text-[17px] font-bold">Bingoo! ne peut pas construire cette idée.</p><p className="mt-1 text-ink-soft">{r.refus}</p><button onClick={() => { ecrire("bingoo-idee", null); nav("/accueil"); }} className="mt-4 rounded-xl bg-ink px-4 py-2 font-bold text-white">Écrire une autre idée</button></div>}

      {etat === "questions" && (
        <div className="mt-8 rounded-3xl border border-line bg-white p-6">
          <p className="text-[11px] font-bold uppercase tracking-[.14em] text-ink-faint">Mingoo</p>
          <p className="mt-2 text-[18px] font-black" style={HF}>{r.questions.length > 1 ? "J'ai compris ton projet. Tu peux préciser deux choix si tu veux." : "J'ai compris ton projet. Tu peux préciser ce choix si tu veux."}</p>
          <p className="mt-1 text-[14px] text-ink-soft">Réponds si tu veux préciser. Sinon Mingoo part sur l'option la plus logique et tu pourras tout modifier ensuite dans le Studio.</p>
          <details className="mt-5 rounded-2xl border border-line bg-paper/50 p-4">
            <summary className="cursor-pointer list-none text-[14px] font-semibold text-ink">Préciser certains choix <span className="font-normal text-ink-faint">· facultatif</span></summary>
            <div className="mt-4 space-y-5">{r.questions.map((q) => (
              <div key={q.q}><p className="font-semibold">{q.q}</p>
                <div className="mt-2 flex flex-wrap gap-2">{q.choix.map((c) => <button key={c} aria-pressed={choix[q.q] === c} onClick={() => setChoix({ ...choix, [q.q]: c })} className={cx("rounded-full border px-4 py-2 text-[14px] font-medium transition", choix[q.q] === c ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink-faint")}>{c}</button>)}</div>
                <input placeholder="Ou écris ta réponse…" value={q.choix.includes(choix[q.q]) ? "" : choix[q.q] ?? ""} onChange={(e) => setChoix({ ...choix, [q.q]: e.target.value })} className="mt-2 w-full max-w-md rounded-xl border border-line px-3 py-2 text-[14px] outline-none focus:border-ink" />
              </div>
            ))}</div>
          </details>
          <button onClick={() => { const rep = r.questions.map((q) => ({ q: q.q, r: String(choix[q.q] ?? "").trim() || q.choix?.[0] || "Laisser Mingoo choisir" })); setReponses(rep); memoriserMingoo({ reponses: rep, etape: "precisions-recueillies", prochaine: "préparer puis construire" }); charger(rep); }} className="mt-6 rounded-full bg-accent px-6 py-3 font-bold text-white">Mingoo choisit et continue →</button>
        </div>
      )}

      {etat === "apercu" && r?.apercu && auto && !montrer && <div className="mt-10 flex items-center gap-3 rounded-2xl border border-line bg-white p-6"><span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-accent" /><span className="text-[15px] text-ink-soft">{NOM_MASCOTTE} prépare ton atelier…</span></div>}
      {etat === "apercu" && r?.apercu && (!auto || montrer) && (() => { const ap = avecMarque(r.apercu, marque), site = idee.type === "site", outil = idee.type === "outil"; return (
        <>
          <div className="mt-8 rounded-3xl border border-line bg-white p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[.14em] text-ink-faint">Mingoo</p>
            <p className="mt-2 text-[17px] font-bold">J'ai compris ton projet et préparé une première direction.</p>
            <p className="mt-1 text-[14px] text-ink-soft">Je m'en sers comme point de départ pour construire. Ensuite, tu pourras simplement me dire ce que tu veux changer dans l'atelier.</p>
          </div>
          <section className="mt-4 rounded-3xl border-2 border-ink bg-white p-5 sm:p-7">
            <p className="text-[12px] font-bold uppercase tracking-[.14em] text-ink-faint">Ta première version</p>
            <div className={cx("mt-4 grid grid-cols-1 gap-6 [&>*]:min-w-0", idee.type === "app" && "lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start")}>
              <div>
                <label className="text-[12.5px] font-semibold text-ink-soft" htmlFor="nom-idee">{site ? "Le nom affiché sur ton site" : "Son nom"}</label>
                <input id="nom-idee" value={nom} onChange={(e) => { setNom(e.target.value.slice(0, 40)); garderNom(idee.texte, e.target.value); }} className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-[22px] font-black outline-none focus:border-ink" style={HF} />
                {!outil && <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[13px]">
                  <label className={cx("inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 font-semibold hover:border-ink/40", envoiLogo && "opacity-60")}>
                    {marque.logo ? <img src={marque.logo} alt="" className="h-5 w-5 rounded object-contain" /> : <span aria-hidden className="grid h-5 w-5 place-items-center rounded bg-paper text-[12px]">+</span>}
                    {envoiLogo ? "Envoi…" : marque.logo ? "Changer mon logo" : "Ajouter mon logo"}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={envoiLogo} onChange={(e) => choisirLogo(e.target.files?.[0])} />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 font-semibold hover:border-ink/40">
                    <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: ap.design?.couleurs?.primary ?? "#1765E8" }} />Ma couleur
                    <input type="color" aria-label="Ma couleur" value={ap.design?.couleurs?.primary ?? "#1765E8"} onChange={(e) => choisirCouleur(e.target.value)} className="sr-only" />
                  </label>
                  {marque.couleur && <button type="button" onClick={() => choisirCouleur(null)} className="text-ink-soft underline-offset-4 hover:underline">Couleur proposée</button>}
                </div>}
                {site && <PhotosMembre photos={photos} envoi={envoiPhotos} ajouter={ajouterPhotos} retirer={(u) => garderPhotos(photos.filter((x) => x !== u))} bouche={BOUCHE.test(`${idee.texte} ${ap.cible ?? ""}`)} />}
                <p className="mt-3 text-[15px]">{ap.pitch}</p>
                <p className="mt-1 text-[13.5px] text-ink-soft">Pour : {ap.cible}</p>
                <p className="mt-5 text-[13px] font-bold">{outil ? "Ce qu'on verra et ce qu'on pourra faire dans la page" : site ? `Ce que Bingoo! construit maintenant (${ap.ecrans.length} parties)` : idee.type === "app" ? `Ce que Bingoo! construit maintenant (${ap.ecrans.length} onglets)` : `Ce que Bingoo! construit maintenant (${ap.ecrans.length} écrans)`}</p>
                <ol className="mt-2 space-y-1.5">{ap.ecrans.map((e, i) => { const off = retires.includes(e.titre); return <li key={e.titre} className={cx("flex items-start gap-2.5 text-[14px]", off && "opacity-45")}><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-[11px] font-bold">{i + 1}</span><span className={cx("flex-1", off && "line-through")}><b>{e.titre}</b> <span className="text-ink-soft">— {e.role}</span></span>{!site && i > 0 && <button type="button" onClick={() => setRetires((l) => (off ? l.filter((x) => x !== e.titre) : [...l, e.titre]))} className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[11.5px] font-semibold text-ink-soft hover:text-ink">{off ? "Remettre" : "Retirer"}</button>}</li>; })}</ol>
                {/* 3 déc. 2026 (test de Jean : « archi chargé ») : les réglages facultatifs sont repliés, les prix restent en vue */}
                {site && !ap.plutot_logiciel && <div className="mt-4 rounded-2xl border border-line bg-[#FBFAF7] p-4">
                  {/* Audit client du 2 déc. 2026 : sans prix donnés, le site affichait « Sur demande » (Bingoo! n'invente jamais un prix) */}
                  <label className="block text-[13px] font-semibold">Tes prix <span className="font-normal text-ink-faint">· affichés sur ton site</span>
                    <textarea value={planSite.prix} onChange={(e) => setPlanSite((x) => ({ ...x, prix: e.target.value }))} placeholder="Ex. semi-rigide 290 € la journée, voilier 650 €, skipper 200 €" rows={2} maxLength={400} className="mt-1.5 w-full resize-none rounded-xl border border-line bg-white px-3 py-2 text-[14px] font-normal outline-none focus:border-ink" />
                  </label>
                  <details className="mt-3 group"><summary className="cursor-pointer list-none text-[13px] font-semibold text-ink-soft hover:text-ink"><span className="group-open:hidden">+ Plus de réglages</span><span className="hidden group-open:inline">− Moins de réglages</span> <span className="font-normal text-ink-faint">· facultatif</span></summary>
                  <p className="mt-3 text-[13px] font-semibold">Ce que tes visiteurs font sur ton site</p>
                  <div className="mt-1.5 flex flex-wrap gap-2">{[["rdv", "Prendre rendez-vous"], ["reservation", "Réserver (date et nombre de personnes)"], ["devis", "Demander un devis"], ["message", "Te contacter"]].map(([k, l]) => <button key={k} type="button" aria-pressed={planSite.demande === k} onClick={() => setPlanSite((x) => ({ ...x, demande: x.demande === k ? "" : k }))} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-semibold", planSite.demande === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40")}>{l}</button>)}</div>
                  <p className="mt-3 text-[13px] font-semibold">Les sections de ta page <span className="font-normal text-ink-faint">(un clic : à mettre, deux clics : à ne pas mettre)</span></p>
                  <div className="mt-1.5 flex flex-wrap gap-2">{SECTIONS_SITE.map((x) => { const avec = planSite.avec.includes(x), sans = planSite.sans.includes(x); return <button key={x} type="button" onClick={() => setPlanSite((p) => avec ? { ...p, avec: p.avec.filter((y) => y !== x), sans: [...p.sans, x] } : sans ? { ...p, sans: p.sans.filter((y) => y !== x) } : { ...p, avec: [...p.avec, x] })} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-semibold", avec ? "border-[#15803D] bg-[#15803D]/10 text-[#15803D]" : sans ? "border-bad/40 bg-bad/5 text-bad line-through" : "border-line bg-white text-ink-soft hover:border-ink/40")}>{avec ? "✓ " : sans ? "✕ " : ""}{x}</button>; })}</div>
                  <label className="mt-3 block text-[13px] font-semibold">Ce qu'il ne faut jamais écrire
                    <textarea value={planSite.interdit} onChange={(e) => setPlanSite((x) => ({ ...x, interdit: e.target.value }))} placeholder="Ex. ne parle pas de livraison ; pas de tarif pour les mariages, ils sont sur devis" rows={2} maxLength={400} className="mt-1.5 w-full resize-none rounded-xl border border-line bg-white px-3 py-2 text-[13.5px] font-normal outline-none focus:border-ink/40" />
                  </label>
                  {ideeCourte && <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {[["diff", `Qu'est-ce qui rend ${nom.trim() || ap.nom} différent ?`, "Ex. tout est fait maison, ouvert le dimanche, installé dans le quartier depuis 2010…"], ["deroule", "Comment ça se passe pour un client ?", "Ex. on commande la veille par téléphone, on vient sur place, on livre…"], ["infos", "Adresse et horaires", "Ex. 14 rue de Gand, Lille · du mardi au dimanche, 7 h – 19 h 30"]].map(([k, q, ph]) => (
                      <label key={k} className="block text-[13px] font-semibold">{q}
                        <textarea value={plus[k]} onChange={(e) => setPlus((x) => ({ ...x, [k]: e.target.value }))} placeholder={ph} rows={3} maxLength={400} className="mt-1.5 w-full resize-none rounded-xl border border-line bg-white px-3 py-2 text-[13.5px] font-normal outline-none focus:border-ink/40" />
                      </label>
                    ))}
                  </div>}
                  </details>
                </div>}
                {!site && <div className="mt-4 rounded-2xl border border-line bg-[#FBFAF7] p-4">
                  <p className="text-[14.5px] font-bold">Vérifie le plan avant de construire <span className="font-normal text-ink-faint">· facultatif</span></p>
                  <p className="mt-1 text-[13px] text-ink-soft">Ce que tu écris ici est suivi à la lettre : les rôles, les règles et les calculs deviennent la logique du logiciel, testée avant la livraison.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {[["roles", "Qui l'utilise, et que peut faire chacun ?", "Ex. les propriétaires publient leurs outils ; les locataires réservent ; l'administrateur voit tout"], ["regles", "Une règle ou un calcul à respecter ?", "Ex. total = prix par jour × nombre de jours + 10 % de commission ; une réservation passe de « demandée » à « acceptée » ou « refusée »"], ["ajouts", "Une fonction en plus ?", "Ex. une note sur 5 après chaque location, un export des réservations"]].map(([k, q, ph]) => (
                      <label key={k} className="block text-[13px] font-semibold">{q}
                        <textarea value={plan[k]} onChange={(e) => setPlan((x) => ({ ...x, [k]: e.target.value }))} placeholder={ph} rows={3} maxLength={600} className="mt-1.5 w-full resize-none rounded-xl border border-line bg-white px-3 py-2 text-[13.5px] font-normal outline-none focus:border-ink/40" />
                      </label>
                    ))}
                  </div>
                </div>}
                {!site && ap.plus_tard?.length > 0 && <><p className="mt-5 text-[13px] font-bold">Ensuite, dans l'atelier</p><p className="mt-1 text-[13.5px] text-ink-soft">{ap.plus_tard.join(" · ")}</p></>}
                {!site && !outil && idee.type !== "app" && ap.plutot_outil && <div className="mt-5 rounded-xl border border-[#1765E8]/30 bg-[#FFF7F0] p-3.5">
                  <p className="text-[14px] font-bold text-ink">Ton idée ressemble plutôt à un outil ou à un jeu</p>
                  <p className="mt-1 text-[13.5px] text-ink-soft">Un logiciel arrive avec des comptes, une page de vente et des formules d'abonnement. Pour une page qu'on ouvre et qu'on utilise tout de suite, sans compte, choisis l'outil : c'est plus simple et plus rapide.</p>
                  <button type="button" onClick={() => changerType(idee, "outil")} className="mt-2.5 rounded-full bg-[#1765E8] px-4 py-2 text-[13px] font-semibold text-white">Construire un outil ou un jeu à la place</button>
                </div>}
                {outil && ap.plutot_logiciel && <div className="mt-5 rounded-xl border border-[#1765E8]/30 bg-[#FFF7F0] p-3.5">
                  <p className="text-[14px] font-bold text-ink">Ton idée demande plutôt un logiciel</p>
                  <p className="mt-1 text-[13.5px] text-ink-soft">Elle a besoin de comptes ou de données gardées en ligne : une page seule ne le fera pas. Un logiciel le fera vraiment.</p>
                  <button type="button" onClick={() => changerType(idee, "saas")} className="mt-2.5 rounded-full bg-[#1765E8] px-4 py-2 text-[13px] font-semibold text-white">Construire un logiciel à la place</button>
                </div>}
                {outil && <div className="mt-5 rounded-xl border border-line bg-paper p-3.5">
                  <p className="text-[13px] font-bold">Ouvert directement</p>
                  <p className="mt-1 text-[13.5px] text-ink-soft">Pas de compte, pas de page de vente, pas d'abonnement : on ouvre le lien et on s'en sert. Les scores et les réglages restent sur l'appareil du visiteur.</p>
                  {ap.ambiance?.esprit && <p className="mt-3 flex flex-wrap items-center gap-2 text-[13.5px]"><span className="h-5 w-5 rounded-full border border-black/10" style={{ background: ap.ambiance.fond }} /><span className="h-5 w-5 rounded-full border border-black/10" style={{ background: ap.ambiance.accent }} /><span><b>Son allure :</b> <span className="text-ink-soft">{ap.ambiance.esprit}</span></span></p>}
                </div>}
                {site && ap.plutot_logiciel && <div className="mt-5 rounded-xl border border-[#1765E8]/30 bg-[#FFF7F0] p-3.5">
                  <p className="text-[14px] font-bold text-ink">Ton idée ressemble plutôt à un logiciel</p>
                  <p className="mt-1 text-[13.5px] text-ink-soft">Des personnes doivent s'y connecter et agir (publier, s'inscrire, réserver avec un compte) : un site vitrine pourra seulement le présenter. Un logiciel le fera vraiment.</p>
                  <button type="button" onClick={() => { ecrire("bingoo-idee", { texte: idee.texte, titre: idee.titre, nom: idee.nom, source: idee.source, type: "saas", at: Date.now() }); window.location.reload(); }} className="mt-2.5 rounded-full bg-[#1765E8] px-4 py-2 text-[13px] font-semibold text-white">Construire un logiciel à la place</button>
                </div>}
                {ap.sans_ia && <div className="mt-5 rounded-xl bg-[#EEF5FF] p-3 text-[13.5px] text-ink"><b>Bingoo! est en pause quelques instants.</b> Ton site part du modèle le plus proche de ton métier, avec ton nom : tu changes ensuite chaque texte et chaque photo à la main dans l'atelier.</div>}
                {ap.limites?.length > 0 && <div className="mt-5 rounded-xl bg-[#FFF7F0] p-3"><p className="text-[13px] font-bold text-[var(--p)]">Fait autrement</p><ul className="mt-1 space-y-1">{ap.limites.map((l) => <li key={l.demande} className="text-[13.5px]"><span className="line-through decoration-[#0F4FC0]/50">{l.demande}</span> → {l.alternative}</li>)}</ul></div>}
              </div>
              {!outil && <div className="order-first">{site ? (ap.modeles_site?.length ? <ModeleReel ap={ap} nom={nom || ap.nom} logo={marque.logo} textes={ap.textes_modeles?.[ap.modele_site ?? ap.modeles_site?.[0]?.id]} ecrit={!!ecritTextes} choisir={(id) => { const na = { ...ap, modele_site: id }; setR((x) => ({ ...x, apercu: na })); ecrire("bingoo-idee", { ...idee, apercu: na }); }} /> : <SiteReel nom={nom || ap.nom} ap={ap} logo={marque.logo} />) : idee.type === "app" ? <TelReel nom={nom || ap.nom} ap={ap} logo={marque.logo} /> : <><SaasReel nom={nom || ap.nom} ap={ap} logo={marque.logo} /><AutresModelesSaas ap={ap} choisir={(d) => { const na = { ...r.apercu, design: d }; setR((x) => ({ ...x, apercu: na })); ecrire("bingoo-idee", { ...idee, apercu: na }); }} /></>}<p className="mt-2 text-center text-[12px] text-ink-faint">{site ? "Ta future page d'accueil : Bingoo! a choisi la mise en scène, les couleurs et les polices qui vont à ton projet. Fais-la défiler. Tu ajouteras ta photo, tes horaires et ton adresse ensuite." : "Ton écran principal dans la vraie coque de ton SaaS, avec des données d'exemple : la construction écrit chaque écran pour de vrai, avec ces couleurs et ces polices."}</p>{!site && (ap.principal?.blocs ?? []).some((b) => (b.images ?? []).some(Boolean)) && <p className="mt-1 text-center text-[11px] text-ink-faint">Images d'exemple créées par Bingoo! pour cet aperçu : tu mettras les tiennes.</p>}</div>}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Prix ws={ws} type={idee.type} />
              <button disabled={busy || nom.trim().length < 2} onClick={() => lancer("idee")} className="rounded-full bg-accent px-7 py-3.5 text-[16px] font-bold text-white shadow-[0_12px_30px_-14px_rgba(226,85,35,.9)] disabled:opacity-50">{busy ? "Un instant…" : offert ? `Construire ${nom.trim() || ap.nom} gratuitement` : `Construire ${nom.trim() || ap.nom}`}</button>
              <p className="text-[13px] text-ink-soft">{site ? <>Bingoo! écrit tes textes, met ton site en ligne et teste ton espace gérant. Tu vérifies ensuite tes prix et tes horaires.</> : outil ? <>Bingoo! l'écrit avec un design fait pour ton idée, l'essaie clic par clic, corrige, puis le met en ligne. Tu le modifies ensuite en discutant.</> : <>Bingoo! le construit, teste chaque écran comme un vrai utilisateur, corrige, puis le met en ligne.{idee.type === "app" ? " Tu l'essaies ensuite sur ton téléphone dans Expo Go (gratuit). La publication sur l'App Store et Google Play arrive bientôt." : ""}</>}</p>
            </div>
          </section>

          {!site && idee.type !== "app" && r.proches?.length > 0 && (
            <section className="mt-10">
              <p className="text-[15px] font-bold">Pour t'inspirer, si tu veux : {r.proches.length > 1 ? `${r.proches.length} logiciels proches qui marchent déjà` : "un logiciel proche qui marche déjà"}</p>
              <p className="text-[14px] text-ink-soft">Facultatif : ton idée se construit telle quelle avec le bouton ci-dessus. Tu peux aussi partir de leur logique, qui a fait ses preuves.</p>
              <div className="mt-4 grid gap-3 md:grid-cols-3">{r.proches.map((s) => (
                <div key={s.domaine} className="flex flex-col rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-center gap-3"><CompanyLogo name={s.nom} url={`https://${s.domaine}`} className="h-10 w-10" pad="p-1.5" /><div className="min-w-0"><p className="truncate font-bold">{s.nom}</p><p className="text-[12.5px] text-ink-faint">{s.mrr ? <span className="font-semibold text-good">{dollars(s.mrr)} par mois, vérifié</span> : s.domaine}</p></div></div>
                  <p className="mt-2 flex-1 text-[13.5px] text-ink-soft line-clamp-3">{s.description}</p>
                  <button disabled={busy} onClick={() => lancer("inspirer", s)} className="mt-3 rounded-xl border border-ink px-3 py-2 text-[13.5px] font-bold hover:bg-ink hover:text-white">M'en inspirer</button>
                </div>
              ))}</div>
            </section>
          )}

        </>
      ); })()}
    </div>
  );
}

/** Écrire son idée directement dans l'espace membre : une phrase, le genre, puis l'aperçu habituel. */
function IdeeVide() {
  const [t, setT] = useState(""), [type, setType] = useState("site");
  const go = (e) => { e.preventDefault(); if (t.trim().length < 8) return; ecrire("bingoo-idee", { texte: t.trim().slice(0, 300), type, at: Date.now() }); window.location.reload(); };
  return (
    <form onSubmit={go} className="mx-auto max-w-2xl px-4 py-14">
      <p className="text-[12px] uppercase tracking-[.16em] text-ink-soft" style={{ fontFamily: "'Plus Jakarta Sans', Geist, system-ui, sans-serif" }}>• Nouvelle idée</p>
      <h1 className="mt-3 text-[32px] sm:text-[40px] font-medium leading-tight tracking-[-.045em]">Donne ton idée.<br /><span className="text-accent">Bingoo! la construit.</span></h1>
      <div className="mt-7 rounded-[20px] bg-white p-2 shadow-[0_24px_60px_-34px_rgba(11,27,51,.4)] ring-1 ring-line">
        <textarea value={t} onChange={(e) => setT(e.target.value)} rows={3} autoFocus placeholder="Décris ton idée en une phrase : pour qui, pour faire quoi…" className="block w-full resize-none bg-transparent px-4 pt-3 text-[17px] leading-relaxed !outline-none" />
        <div className="flex flex-wrap items-center gap-1.5 px-2 pb-1 pt-2">
          {[["site", "Site web"], ["video", "Vidéo motion design"], ["saas", "SaaS"], ["outil", "App web"]].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setType(k)} className={cx("rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition", type === k ? "bg-[#0B1B33] text-white" : "text-ink-soft hover:bg-paper")}>{l}</button>
          ))}
          <button type="submit" disabled={t.trim().length < 8} className="ml-auto rounded-full bg-[#D9F96B] px-5 py-2 text-[14px] font-semibold text-[#0B1B33] hover:bg-[#E6FB92] disabled:opacity-50">Voir ce que Bingoo! va construire →</button>
        </div>
      </div>
    </form>
  );
}

/** Juste après la création du compte : le choix de l'offre (Gratuit, Essentiel ou Pro). On revient ensuite sur l'idée. */
function ChoixOffre({ busy, gratuit, payer }) {
  const [periode, setPeriode] = useState("mois");
  const F = [
    ["gratuit", "Gratuit", "0 €", "0 €", ["1 site à partir d'un modèle, à ton nom et à ta couleur", "Tu le modifies toi-même dans l'atelier (textes, images, couleurs)", "Avec le badge « Built by Bingoo! »"]],
    ["explorer_pro", "Essentiel", "14,99 €", "149,90 €", ["1 projet construit par Mingoo", "1 000 crédits d'usage par mois : 30 modifications et 5 vidéos", "Les fonctions utiles sont adaptées à ton projet"]],
    ["lancer_pro", "Pro", "39,99 €", "399,90 €", ["Jusqu'à 3 projets construits par Mingoo", "4 250 crédits d'usage par mois : 100 modifications, 20 vidéos et 750 crédits en plus", "Ton nom de domaine, sans le badge Bingoo!"]],
  ];
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-center text-[13px] font-bold uppercase tracking-[.16em] text-[#1765E8]">Bienvenue sur Bingoo!</p>
      <h1 className="mt-2 text-center text-[32px] sm:text-[42px] font-semibold leading-[1.08] tracking-[-.03em]">Choisis ton offre</h1>
      <p className="mx-auto mt-2 max-w-xl text-center text-[15.5px] text-ink-soft">Ton idée est gardée : tu y reviens juste après. Sans engagement, tu changes d'offre quand tu veux.</p>
      <div role="radiogroup" aria-label="Période" className="mx-auto mt-6 flex w-fit rounded-full bg-paper p-1 text-[13px] font-semibold">
        {[["mois", "Au mois"], ["an", "À l'année · 2 mois offerts"]].map(([k, l]) => <button key={k} role="radio" aria-checked={periode === k} onClick={() => setPeriode(k)} className={cx("rounded-full px-4 py-1.5 transition", periode === k ? "bg-white shadow-sm" : "text-ink-soft")}>{l}</button>)}
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {F.map(([k, nom, m, an, l], i) => (
          <div key={k} className={cx("flex flex-col rounded-[22px] p-6", i === 2 ? "bg-[#0B1B33] text-white" : i === 1 ? "border-2 border-[#1765E8] bg-white" : "border border-line bg-white")}>
            <p className="text-[15px] font-semibold">{nom}{i === 1 && <span className="ml-2 rounded-full bg-[#1765E8] px-2 py-0.5 text-[11px] font-semibold text-white">Le plus choisi</span>}</p>
            <p className="mt-3 text-[38px] font-semibold leading-none tracking-[-.04em]">{periode === "an" ? an : m}<span className={cx("ml-1 text-[14px] font-normal tracking-normal", i === 2 ? "text-white/60" : "text-ink-soft")}>{k === "gratuit" ? "" : periode === "an" ? "HT / an" : "HT / mois"}</span></p>
            <ul className="mt-5 flex-1 space-y-2.5 text-[14px]">{l.map((x) => <li key={x} className="flex gap-2"><span className={i === 2 ? "text-[#D9F96B]" : "text-[#1765E8]"}>✓</span>{x}</li>)}</ul>
            <button disabled={busy} onClick={() => (k === "gratuit" ? gratuit() : payer(k, periode))} className={cx("mt-6 rounded-full py-3 text-[15px] font-semibold transition disabled:opacity-60", i === 2 ? "bg-[#D9F96B] text-[#0B1B33] hover:bg-[#E6FB92]" : i === 1 ? "bg-[#1765E8] text-white hover:brightness-110" : "border border-line hover:bg-paper")}>{busy ? "…" : k === "gratuit" ? "Continuer gratuitement" : `Choisir ${nom}`}</button>
          </div>
        ))}
      </div>
      <p className="mt-5 text-center text-[12.5px] text-ink-faint">Paiement sécurisé par Stripe. Tu as un code promo ? Tu le mettras dans Abonnement.</p>
    </div>
  );
}

/** La fenêtre d'abonnement, par-dessus l'aperçu (qui reste visible, flouté, derrière). */
function FenetreAbonnement({ type, busy, payer, fermer }) {
  const [periode, setPeriode] = useState("mois");
  const quoi = type === "site" ? "ton site" : type === "outil" ? "ton outil" : type === "app" ? "ton app" : "ton SaaS";
  const F = [
    ["explorer_pro", "Essentiel", "14,99 €", "149,90 €", ["1 projet construit et mis en ligne par Mingoo", "Les fonctions utiles sont adaptées à ton projet", "1 000 crédits d'usage par mois (30 modifications et 5 vidéos)"]],
    ["lancer_pro", "Pro", "39,99 €", "399,90 €", ["Jusqu'à 3 projets construits et mis en ligne", "Sur ton nom de domaine, sans le badge Bingoo!", "4 250 crédits d'usage par mois : 100 modifications, 20 vidéos et 750 crédits en plus"]],
  ];
  useEffect(() => { const f = (e) => e.key === "Escape" && fermer(); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [fermer]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Choisir une formule" className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#0B1B33]/45 p-4 backdrop-blur-[3px]" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="w-full max-w-[720px] rounded-[24px] bg-white p-6 sm:p-8 shadow-[0_40px_100px_-30px_rgba(11,27,51,.6)]">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-[12px] uppercase tracking-[.16em] text-ink-soft" style={{ fontFamily: "'Plus Jakarta Sans', Geist, system-ui, sans-serif" }}>• Dernière étape</p>
            <h2 className="mt-2 text-[26px] sm:text-[30px] font-medium leading-tight tracking-[-.04em]">Mingoo construit {quoi} dès que tu choisis ta formule.</h2>
            <p className="mt-2 text-[14.5px] text-ink-soft">Ton projet est gardé. Sans engagement, tu arrêtes quand tu veux.</p></div>
          <button onClick={fermer} aria-label="Fermer" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-paper text-[20px]">×</button>
        </div>
        <div role="radiogroup" aria-label="Période" className="mt-5 inline-flex rounded-full bg-paper p-1 text-[13px] font-semibold">
          {[["mois", "Au mois"], ["an", "À l'année · 2 mois offerts"]].map(([k, l]) => <button key={k} role="radio" aria-checked={periode === k} onClick={() => setPeriode(k)} className={cx("rounded-full px-4 py-1.5 transition", periode === k ? "bg-[#0B1B33] text-white" : "text-ink-soft")}>{l}</button>)}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {F.map(([k, nom, m, an, l], i) => (
            <div key={k} className={cx("flex flex-col rounded-[18px] p-5", i === 1 ? "bg-[#0B1B33] text-white" : "bg-[#F3F7FC]")}>
              <p className={cx("inline-block self-start rounded-full px-3 py-1 text-[11px] uppercase tracking-[.14em]", i === 1 ? "bg-[#D9F96B] text-[#0B1B33]" : "bg-white text-[#0B1B33]")} style={{ fontFamily: "'Plus Jakarta Sans', Geist, system-ui, sans-serif" }}>{nom}</p>
              <p className="mt-4 text-[36px] font-medium leading-none tracking-[-.05em]">{periode === "an" ? an : m}<span className={cx("ml-1 text-[14px] tracking-normal", i === 1 ? "text-white/60" : "text-ink-soft")}>HT / {periode === "an" ? "an" : "mois"}</span></p>
              <ul className="mt-4 flex-1 space-y-2 text-[14px]">{l.map((x) => <li key={x} className="flex gap-2"><span className={i === 1 ? "text-[#D9F96B]" : "text-[#1765E8]"}>✓</span>{x}</li>)}</ul>
              <button disabled={busy} onClick={() => payer(k, periode)} className={cx("mt-5 rounded-full py-3 text-[15px] font-semibold transition disabled:opacity-60", i === 1 ? "bg-[#D9F96B] text-[#0B1B33] hover:bg-[#E6FB92]" : "bg-[#0B1B33] text-white hover:bg-[#1765E8]")}>{busy ? "Un instant…" : `Choisir ${nom}`}</button>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-[12.5px] text-ink-faint">Paiement sécurisé par Stripe. Tes clients te paient directement sur ton propre Stripe.</p>
      </div>
    </div>
  );
}
