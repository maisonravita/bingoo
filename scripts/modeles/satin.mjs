// Modèle « Satin » (29 nov. 2026) : maquette d'esthéticienne de Jean (soin du visage en photo plein écran avec titre à
// empattements et bouton blanc, textes et petite photo, mot manuscrit qui défile, photo et texte alignés à droite, bande
// rosée avec phrase espacée et deux soins en photos décalées). Textes originaux, aucune marque reprise, aucun avis inventé.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Satin";
export const slugBase = "satin";
export const metier = "Esthéticienne et soins du visage";
const B = "#F7F4F0", R = "#A88778", N = "#2C2420", T = "'Cormorant Garamond', serif";
export const design = {
  mode: "light", style: "Rose terre", source: "bibliotheque",
  polices: { titres: "Cormorant Garamond", texte: "Inter" },
  couleurs: { background: B, foreground: N, primary: R, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EEE7E0", border: "#E2D7CD", muted_foreground: "#6E5E55", accent: R, secondary: "#EEE7E0", ring: N, on_accent: "#FFFFFF" },
};
const P = "spa facial treatment photography, warm neutral tones, soft light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1000 }, prompt: `A woman lying with eyes closed, wearing a white headband, a translucent hydrating gel mask on her lower face, warm beige treatment room, ${P}.` },
  { id: "IMG_2", pour: "intro", taille: "landscape_4_3", prompt: `Close-up of a woman's ear with a gold earring and a white towel headband during a facial, ${P}.` },
  { id: "IMG_3", pour: "intro", taille: "landscape_4_3", prompt: `An aesthetician wearing black gloves applying a mask with a brush to a woman lying with a white headband, ${P}.` },
  { id: "IMG_4", pour: "soins", taille: "portrait_4_3", prompt: `Close-up of a dropper releasing serum drops onto a woman's glowing cheek, ${P}.` },
  { id: "IMG_5", pour: "soins", taille: "portrait_4_3", prompt: `An aesthetician using a small ultrasonic skin device on a relaxed woman's face with a white headband, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "À propos", ancre: "intro" }, { mot: "Soins", ancre: "soins" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Cormorant+Garamond:wght@400;500&family=Inter:wght@400;500", surPhoto: true, texte: "#fff", police: "Inter", taille: 9.5, majuscules: true,
    logo: `<span style="font-family:${T};font-size:16px;letter-spacing:.06em">SATIN</span>`, liens: [["Accueil", "hero"], ["À propos", "intro"], ["Soins", "soins"], ["Contact", "contact"]], extraCss: "header.nav .nav__links { justify-content: flex-end; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif sa-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(460px, 46vw, 620px) !important; padding: 0 clamp(24px, 6vw, 80px) clamp(30px, 4vw, 50px) !important; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, transparent 50%, rgb(40 25 15 / .45)); }
    #hero h1 { margin: 0; padding-bottom: 14px; border-bottom: 1px solid rgb(255 255 255 / .7); font-family: ${T}; font-weight: 400; font-size: clamp(34px, 3.8vw, 52px); line-height: 1.05; color: #fff !important; -webkit-text-fill-color: #fff; min-width: 50%; }
    #hero a { padding: 14px 50px; background: #fff; color: ${N} !important; font-size: 9px; letter-spacing: .1em; text-transform: uppercase; text-decoration: none; white-space: nowrap; }
  </style>
  <img src="IMG_1" alt="Un soin du visage avec un masque hydratant">
  <h1>Révélez la peau<br>de vos rêves</h1><a href="#contact">Prendre rendez-vous</a>
</section>` },
  { id: "intro", html: `<section id="intro" class="section sa-in" aria-labelledby="in-h">
  <style>
    #intro { overflow: hidden; padding: clamp(40px, 5vw, 60px) clamp(24px, 6vw, 80px) !important; background: ${B} !important; }
    #intro .sa-g { display: grid; grid-template-columns: 1.3fr 1fr; gap: 30px; align-items: start; } #intro .sa-g p { margin: 0; max-width: 360px; font-size: 11px; line-height: 1.55; color: ${N}; }
    #intro h2 { margin: 30px 0 0; font-family: ${T}; font-weight: 400; font-size: clamp(26px, 2.6vw, 34px); line-height: 1.15; color: ${N}; } #intro .sa-g img { width: 70%; justify-self: end; aspect-ratio: 16 / 11; object-fit: cover; }
    #intro .sa-mot { margin: 30px calc(-1 * clamp(24px, 6vw, 80px)) 0; white-space: nowrap; font-family: ${T}; font-size: clamp(52px, 7vw, 96px); line-height: 1; color: #CDBEB0; }
    #intro .sa-g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; align-items: center; margin-top: 30px; } #intro .sa-g2 img { width: 80%; aspect-ratio: 4 / 3; object-fit: cover; } #intro .sa-g2 div { text-align: right; } #intro .sa-g2 p { margin: 18px 0 0 auto; max-width: 320px; font-size: 11px; line-height: 1.55; color: ${N}; }
    @media (max-width: 767px) { #intro .sa-g, #intro .sa-g2 { grid-template-columns: 1fr; } }
  </style>
  <div class="sa-g"><div><p>Un lieu calme où chaque soin commence par l'écoute de votre peau, pour des résultats visibles et une vraie pause.</p><h2 id="in-h">Des soins sur mesure,<br>pour chaque type de peau</h2></div><img src="IMG_2" alt="Une cliente pendant un soin"></div>
  <div class="sa-mot" aria-hidden="true">Rêvez-la · Rêvez-la · Rêvez-la</div>
  <div class="sa-g2"><img src="IMG_3" alt="Un masque appliqué au pinceau"><div><h2>Des produits choisis,<br>des gestes précis</h2><p>Nettoyage, exfoliation, masque et massage : chaque étape est adaptée à vos besoins du moment.</p></div></div>
</section>` },
  { id: "soins", html: `<section id="soins" class="section sa-so" aria-labelledby="so-h">
  <style>
    #soins { padding: clamp(30px, 4vw, 50px) clamp(24px, 6vw, 80px) clamp(70px, 8vw, 100px) !important; background: ${R} !important; color: #fff; }
    #soins .sa-esp { display: flex; justify-content: space-between; font-size: 9px; letter-spacing: .14em; text-transform: uppercase; } #soins h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    #soins .sa-g { display: grid; grid-template-columns: 1fr 1fr; gap: 0; max-width: 760px; margin: 40px auto 0; } #soins article { position: relative; } #soins article:last-child { margin-top: -40px; } #soins img { display: block; width: 80%; aspect-ratio: 3 / 3.6; object-fit: cover; } #soins article:last-child img { margin-left: auto; }
    #soins h3 { margin: 0 0 6px; font-family: ${T}; font-weight: 400; font-size: 22px; color: #fff; } #soins p { margin: 0 0 12px; max-width: 220px; font-size: 9.5px; line-height: 1.5; color: #fff; } #soins article:last-child h3, #soins article:last-child p { margin-left: 30%; }
    @media (max-width: 767px) { #soins .sa-g { grid-template-columns: 1fr; } #soins article:last-child { margin-top: 30px; } }
  </style>
  <div class="sa-esp" aria-hidden="true"><span>Révélez</span><span>la</span><span>peau</span><span>de</span><span>vos</span><span>rêves</span></div><h2 id="so-h">Nos soins</h2>
  <div class="sa-g"><article><h3>← Soin éclat</h3><p>Un sérum concentré et un massage doux pour réveiller la peau et lui rendre sa lumière.</p><img src="IMG_4" alt="Des gouttes de sérum sur la joue"></article>
    <article><img src="IMG_5" alt="Un soin aux ultrasons"><h3>Soin profond →</h3><p>Un nettoyage en profondeur avec un appareil doux, pour une peau nette et apaisée.</p></article></div>
</section>` },
  pied({ nom: "Satin", titre: "Votre peau mérite une pause", texte: "Prenez rendez-vous en ligne. Premier soin avec diagnostic de peau.", bouton: "Prendre rendez-vous", email: "bonjour@satin-soins.fr", fond: B, couleur: N, police: T,
    boutonStyle: `padding: 13px 40px; background: ${N}; color: #fff; font-size: 9.5px; letter-spacing: .1em; text-transform: uppercase;` }),
];
export const journal = ["Plan : hero, intro, soins, contact"];
