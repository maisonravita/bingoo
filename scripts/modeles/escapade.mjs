// Modèle « Escapade » (29 nov. 2026) : maquette d'agence de voyages de Jean (steppe dorée sous les sommets enneigés, mot
// géant centré, barre de recherche translucide en quatre cases avec bouton blanc ; titre éditorial à deux lignes décalées ;
// valeur à gauche et trois photos de lieux ; « choisissez le lieu » avec cartes de séjours). Textes originaux.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Escapade";
export const slugBase = "escapade";
export const metier = "Agence de voyages et retraites";
const N = "#111111", B = "#F7F7F5", A = "#1E5BD8", T = "'Inter Tight', sans-serif";
export const design = {
  mode: "light", style: "Steppe dorée", source: "bibliotheque",
  polices: { titres: "Inter Tight", texte: "Inter Tight" },
  couleurs: { background: B, foreground: N, primary: N, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EEEEEA", border: "#E2E2DD", muted_foreground: "#5C5C58", accent: A, secondary: "#EEEEEA", ring: N, on_accent: "#FFFFFF" },
};
const P = "travel photography, cinematic natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A golden steppe valley at the foot of snowy mountains with a row of white nomad yurts, an old truck and a horse grazing, warm late afternoon light, ${P}.` },
  { id: "IMG_2", pour: "valeur", taille: "portrait_4_3", prompt: `Rolling green hills with a small yurt in a highland valley under soft clouds, ${P}.` },
  { id: "IMG_3", pour: "valeur", taille: "portrait_4_3", prompt: `A black yak with its calf on a misty golden mountain meadow, ${P}.` },
  { id: "IMG_4", pour: "valeur", taille: "portrait_4_3", prompt: `White yurts by a lake under a bright blue sky, a few travellers walking, ${P}.` },
  { id: "IMG_5", pour: "lieux", taille: "landscape_4_3", prompt: `Aerial view of a rugged volcanic landscape with small lakes at golden hour, ${P}.` },
  { id: "IMG_6", pour: "lieux", taille: "landscape_4_3", prompt: `An old stone farmhouse in a green mountain valley with a path, ${P}.` },
  { id: "IMG_7", pour: "lieux", taille: "landscape_4_3", prompt: `Two white yurts in a golden field at sunset with mountains behind, ${P}.` },
];
export const nav = [{ mot: "Séjours", ancre: "lieux" }, { mot: "Retraites", ancre: "valeur" }, { mot: "À propos", ancre: "valeur" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Inter+Tight:wght@400;500;600", surPhoto: true, texte: "#fff", police: T, taille: 12,
    logo: `<span style="font-family:${T};font-weight:500;font-size:18px">◔ Escapade</span>`, liens: [["Séjours", "lieux"], ["Retraites", "valeur"], ["À propos", "valeur"], ["Contact", "contact"]], extraCss: "header.nav .nav__links { justify-content: flex-end; } header.nav { border-bottom: 1px solid rgb(255 255 255 / .25) !important; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif es-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(560px, 58vw, 760px) !important; padding: 0 !important; display: flex; flex-direction: column; justify-content: flex-end; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgb(0 0 0 / .25), transparent 40%, rgb(0 0 0 / .2)); }
    #hero .es-t { flex: 1; display: grid; place-items: center; align-content: center; text-align: center; padding: 60px 24px 0; }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 600; font-size: clamp(80px, 12vw, 170px); line-height: .9; letter-spacing: -.04em; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .es-t p { margin: 18px 0 0; max-width: 360px; font-size: 15px; line-height: 1.4; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .es-bar { display: grid; grid-template-columns: repeat(4, 1fr) 1.1fr; background: rgb(140 90 40 / .55); backdrop-filter: blur(10px); }
    #hero .es-bar span { padding: 18px 20px; border-right: 1px solid rgb(255 255 255 / .2); font-size: 11.5px; color: #fff; } #hero .es-bar small { display: block; margin-top: 4px; font-size: 10px; opacity: .6; }
    #hero .es-bar a { display: grid; place-items: center; background: #fff; color: ${N} !important; font-size: 15px; font-weight: 500; text-decoration: none; }
    @media (max-width: 767px) { #hero .es-bar { grid-template-columns: 1fr 1fr; } }
  </style>
  <img src="IMG_1" alt="Une vallée dorée et des yourtes au pied des montagnes">
  <div class="es-t"><h1>Partir</h1><p>Voyager avec sens. Retraites, aventures actives et séjours de charme, tout au même endroit.</p></div>
  <div class="es-bar"><span>Activité<small>Yoga, randonnée, vélo</small></span><span>Destination<small>Où rêvez-vous d'aller ?</small></span><span>Dates<small>Quand vous voulez</small></span><span>Budget<small>À partir de 900 €</small></span><a href="#lieux">Explorer</a></div>
</section>` },
  { id: "valeur", html: `<section id="valeur" class="section es-va" aria-labelledby="va-h">
  <style>
    #valeur { padding: clamp(80px, 9vw, 120px) clamp(24px, 6vw, 80px) !important; background: ${B} !important; }
    #valeur .es-titre { margin: 0 auto; max-width: 720px; font-family: ${T}; font-weight: 500; font-size: clamp(40px, 5vw, 68px); line-height: 1; letter-spacing: -.03em; color: ${N}; } #valeur .es-titre span { display: block; padding-left: 28%; }
    #valeur .es-g { display: grid; grid-template-columns: 1fr 1.1fr .8fr .8fr; gap: 14px; align-items: end; margin-top: 70px; }
    #valeur small { display: inline-block; padding: 4px 10px; border: 1px solid #E2E2DD; border-radius: 6px; font-size: 10px; color: ${N}; } #valeur h3 { margin: 50px 0 0; font-family: ${T}; font-weight: 500; font-size: 28px; line-height: 1.15; color: ${N}; } #valeur .es-g p { margin: 12px 0 0; font-size: 13px; color: #5C5C58; }
    #valeur .es-bt { display: inline-block; margin-top: 50px; padding: 10px 16px; border-radius: 6px; background: ${N}; color: #fff; font-size: 13px; text-decoration: none; }
    #valeur figure { margin: 0; } #valeur figure img { width: 100%; aspect-ratio: 3 / 3.7; object-fit: cover; border-radius: 16px; } #valeur figure:nth-of-type(2) img { aspect-ratio: 3 / 4.2; } #valeur figure:nth-of-type(3) img { aspect-ratio: 3 / 3.4; }
    #valeur figcaption { margin-top: 10px; font-size: 13px; color: ${N}; }
    @media (max-width: 899px) { #valeur .es-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 class="es-titre" id="va-h">Partir, c'est vivre<span>de vrais moments</span></h2>
  <div class="es-g">
    <div><small>• Notre façon</small><h3>Pas une agence de voyages comme les autres</h3><p>Des voyages préparés avec soin, à vivre en petit groupe, avec de belles rencontres.</p><a class="es-bt" href="#contact">Réserver une place</a></div>
    <figure><img src="IMG_2" alt="Des collines vertes et une yourte"><figcaption>Balade culturelle avec des guides locaux</figcaption></figure>
    <figure><img src="IMG_3" alt="Un yak et son petit"><figcaption>Rencontres en altitude</figcaption></figure>
    <figure><img src="IMG_4" alt="Des yourtes au bord d'un lac"><figcaption>Nuits en yourte au bord du lac</figcaption></figure>
  </div>
</section>` },
  { id: "lieux", html: `<section id="lieux" class="section es-li" aria-labelledby="li-h">
  <style>
    #lieux { padding: 0 clamp(24px, 6vw, 80px) clamp(80px, 9vw, 120px) !important; background: ${B} !important; }
    #lieux .es-t { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: 20px; } #lieux small { display: inline-block; padding: 4px 10px; border: 1px solid #E2E2DD; border-radius: 6px; font-size: 10px; color: ${N}; }
    #lieux h2 { margin: 14px 0 0; font-family: ${T}; font-weight: 500; font-size: clamp(48px, 6vw, 84px); line-height: 1; letter-spacing: -.03em; color: ${N}; } #lieux .es-t p { max-width: 260px; margin: 0; font-size: 13.5px; color: ${N}; }
    #lieux .es-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 40px; } #lieux article { padding: 14px; border-radius: 16px; background: #fff; box-shadow: 0 10px 30px -20px rgb(0 0 0 / .3); }
    #lieux h3 { margin: 0; font-family: ${T}; font-weight: 500; font-size: 15px; color: ${N}; } #lieux article > p { margin: 2px 0 12px; font-size: 12px; color: #5C5C58; } #lieux article div { position: relative; } #lieux img { width: 100%; aspect-ratio: 4 / 3.2; object-fit: cover; border-radius: 12px; }
    #lieux .es-pl { position: absolute; right: 10px; top: 10px; padding: 4px 9px; border-radius: 999px; background: #fff; font-size: 10.5px; } #lieux .es-pl::before { content: "● "; color: #F2A12E; }
    #lieux .es-in { position: absolute; left: 10px; right: 10px; bottom: 10px; display: flex; gap: 14px; padding: 8px 12px; border-radius: 10px; background: rgb(20 20 20 / .55); font-size: 11px; color: #fff; }
    @media (max-width: 767px) { #lieux .es-g { grid-template-columns: 1fr; } }
  </style>
  <div class="es-t"><div><small>• Destinations de l'année</small><h2 id="li-h">Choisissez le lieu</h2></div><p>Des séjours pour toutes les envies, et de bons endroits pour partir entre amis.</p></div>
  <div class="es-g">
    <article><h3>Terres de feu</h3><p>Volcans et lacs</p><div><img src="IMG_5" alt="Un paysage volcanique et des lacs"><span class="es-pl">4 places</span><span class="es-in"><span>1 290 €</span><span>Petit groupe</span><span>8 jours</span></span></div></article>
    <article><h3>Vallées perdues</h3><p>Fermes de montagne</p><div><img src="IMG_6" alt="Une ferme en pierre dans une vallée"><span class="es-pl">5 places</span><span class="es-in"><span>990 €</span><span>Privé</span><span>6 jours</span></span></div></article>
    <article><h3>Nuits en yourte</h3><p>Steppe et montagnes</p><div><img src="IMG_7" alt="Des yourtes au coucher du soleil"><span class="es-pl">2 places</span><span class="es-in"><span>1 490 €</span><span>Petit groupe</span><span>10 jours</span></span></div></article>
  </div>
</section>` },
  pied({ nom: "Escapade", titre: "Votre prochaine aventure commence ici", texte: "Dites-nous où vous voulez aller : nous préparons un voyage à votre mesure.", bouton: "Réserver une place", email: "bonjour@escapade.fr", fond: N, couleur: "#fff", police: T,
    boutonStyle: "padding: 12px 22px; border-radius: 6px; background: #fff; color: #111; font-size: 14px;", extraCss: "#contact h2 { letter-spacing: -.02em; }" }),
];
export const journal = ["Plan : hero, valeur, lieux, contact"];
