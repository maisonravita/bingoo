// Modèle « Glycine » (29 nov. 2026) : maquette de fleuriste champêtre de Jean (fond papier ivoire, nom centré à
// empattements avec sous-titre, photo d'une arche de jardin fleurie avec titre en capitales et mot manuscrit,
// « philosophie » avec croquis de fleurs et médaillon ovale, bande de fleurs, bouquets dans des arches avec prix).
// Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Glycine";
export const slugBase = "glycine";
export const metier = "Fleuriste champêtre";
const I = "#EFE6DA", K = "#3B3A2E", R = "#D9AEB0", T = "'Cormorant Garamond', serif";
export const design = {
  mode: "light", style: "Jardin d'été", source: "bibliotheque",
  polices: { titres: "Cormorant Garamond", texte: "Montserrat" },
  couleurs: { background: I, foreground: K, primary: R, on_primary: K, card: "#F6EFE6", muted: "#E6DACB", border: "#D9CBB8", muted_foreground: "#6B6457", accent: R, secondary: "#E6DACB", ring: K, on_accent: K },
};
const P = "romantic garden photography, soft natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1000 }, prompt: `An old weathered wooden garden gate under an arch covered with climbing pink roses and white hydrangeas, a stone path leading through a lush summer garden, ${P}.` },
  { id: "IMG_2", pour: "philosophie", taille: "portrait_4_3", prompt: `A wild garden bouquet of pastel flowers in a stone footed bowl on a table outdoors, cosmos, dahlias and wildflowers, ${P}.` },
  { id: "IMG_3", pour: "bande", taille: { width: 1920, height: 600 }, prompt: `Dense close-up of mixed garden flowers: pink cosmos, white daisies, yellow buttons and pale dahlias, ${P}.` },
  { id: "IMG_4", pour: "bouquets", taille: "portrait_4_3", prompt: `A hand-tied bouquet of lilac, purple and white garden flowers on a pale background, ${P}.` },
  { id: "IMG_5", pour: "bouquets", taille: "portrait_4_3", prompt: `A hand-tied bouquet of peach roses, white and soft pink flowers on a pale background, ${P}.` },
  { id: "IMG_6", pour: "bouquets", taille: "portrait_4_3", prompt: `A hand-tied bouquet of white daisies, blue cornflowers and yellow flowers on a pale background, ${P}.` },
];
export const nav = [{ mot: "La boutique", ancre: "bouquets" }, { mot: "Notre jardin", ancre: "philosophie" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Montserrat:wght@400;500&family=Pinyon+Script", fond: I, texte: K, police: "Montserrat", taille: 11, dispo: "centre",
    logo: `<span style="display:block;text-align:center;font-family:${T};font-size:22px;line-height:1">GLYCINE<br><span style="font-size:10px">atelier d'histoires fleuries</span></span>`,
    liens: [["La boutique", "bouquets"], ["Notre jardin", "philosophie"]], bouton: ["Composer un bouquet", "contact"],
    boutonStyle: `padding: 6px 16px; border-radius: 999px; background: ${R}; color: ${K}; font-size: 10px; text-decoration: none;` }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif gl-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(440px, 44vw, 580px) !important; padding: 0 24px !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(40 30 20 / .22); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(26px, 3vw, 40px); line-height: 1.1; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; } #hero h1 span { display: block; padding-left: 14%; }
    #hero em { display: block; margin-top: -4px; font-family: 'Pinyon Script', cursive; font-style: normal; font-size: clamp(30px, 3.4vw, 46px); color: #fff; }
  </style>
  <img src="IMG_1" alt="Une arche de jardin couverte de roses">
  <div><h1>Fleurir une fois l'an<span>pour rester dans les cœurs</span></h1><em>pour toujours</em></div>
</section>` },
  { id: "philosophie", html: `<section id="philosophie" class="section gl-ph" aria-labelledby="ph-h">
  <style>
    #philosophie { position: relative; overflow: hidden; padding: clamp(70px, 8vw, 100px) clamp(24px, 9vw, 120px) !important; background: ${I} !important; }
    #philosophie .gl-g { display: grid; grid-template-columns: 1.1fr .9fr; gap: 40px; align-items: center; } #philosophie h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.4vw, 46px); color: ${K}; }
    #philosophie p { margin: 18px 0 0; max-width: 380px; font-family: Montserrat, sans-serif; font-size: 12px; line-height: 1.6; color: ${K}; }
    #philosophie .gl-ov { position: relative; justify-self: center; width: 240px; aspect-ratio: 1 / 1.25; border: 1px solid #9E9478; border-radius: 50%; padding: 8px; } #philosophie .gl-ov img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
    #philosophie .gl-ecrit { position: absolute; left: -45%; bottom: -10%; font-family: 'Pinyon Script', cursive; font-size: 22px; line-height: 1.1; color: #6B6457; transform: rotate(-6deg); }
    #philosophie svg { position: absolute; opacity: .45; } #philosophie .a { left: -30px; bottom: -20px; width: 220px; } #philosophie .b { right: 0; top: 10px; width: 200px; }
    @media (max-width: 767px) { #philosophie .gl-g { grid-template-columns: 1fr; } #philosophie .gl-ecrit { left: 0; bottom: -20%; } }
  </style>
  <svg class="a" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#5B5A3E" stroke-width="1"><path d="M40 190c10-60 30-100 70-130M70 190c0-40 20-70 50-90"/><circle cx="110" cy="60" r="18"/><circle cx="120" cy="100" r="14"/><path d="M110 42c-8 6-8 30 0 36M92 60c6-8 30-8 36 0"/></g></svg>
  <svg class="b" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#5B5A3E" stroke-width="1"><path d="M160 190c-10-50-30-90-60-120"/><circle cx="100" cy="70" r="20"/><path d="M100 50c-10 8-10 32 0 40M80 70c8-10 32-10 40 0M86 56l28 28M114 56 86 84"/></g></svg>
  <div class="gl-g"><div><h2 id="ph-h">Une philosophie fleurie</h2><p>Glycine est un atelier de saison qui raconte des histoires avec des fleurs. Nous ouvrons seulement quand le jardin fleurit, pour composer des bouquets de fleurs du jardin et des champs, comme une lettre écrite au plus doux de l'année.</p></div>
    <div class="gl-ov"><img src="IMG_2" alt="Un bouquet champêtre dans une coupe"><span class="gl-ecrit">Chaque bouquet est unique,<br>comme un été.</span></div></div>
</section>` },
  { id: "bande", html: `<section id="bande" class="section gl-ba" aria-label="Fleurs du jardin"><style>#bande { padding: 0 !important; } #bande img { display: block; width: 100%; height: clamp(160px, 18vw, 240px); object-fit: cover; }</style><img src="IMG_3" alt="Des fleurs du jardin en gros plan"></section>` },
  { id: "bouquets", html: `<section id="bouquets" class="section gl-bq" aria-labelledby="bq-h">
  <style>
    #bouquets { padding: clamp(60px, 7vw, 90px) clamp(24px, 9vw, 120px) !important; background: ${I} !important; }
    #bouquets h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.2vw, 42px); color: ${K}; } #bouquets .gl-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 26px; margin-top: 34px; }
    #bouquets img { width: 100%; aspect-ratio: 3 / 3.8; object-fit: cover; border: 1px solid #C9BDA8; border-radius: 999px 999px 0 0; padding: 6px; } #bouquets h3 { margin: 14px 0 0; font-family: ${T}; font-weight: 500; font-size: 17px; color: ${K}; }
    #bouquets p { margin: 6px 0 0; font-family: Montserrat, sans-serif; font-size: 11px; line-height: 1.5; color: #6B6457; } #bouquets b { display: block; margin-top: 10px; font-family: ${T}; font-size: 17px; font-weight: 500; color: ${K}; }
    #bouquets a { display: block; margin-top: 14px; padding: 8px; border: 1px solid #C9A1A4; border-radius: 999px; background: ${R}; color: ${K}; text-align: center; font-family: Montserrat, sans-serif; font-size: 10px; text-decoration: none; }
    @media (max-width: 767px) { #bouquets .gl-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="bq-h">Ce qui a fleuri aujourd'hui</h2>
  <div class="gl-g">
    <article><img src="IMG_4" alt="Un bouquet lilas et blanc"><h3>« Après la pluie »</h3><p>Fraîcheur du muguet, lilas et fleurs blanches, comme l'air après une averse d'été.</p><b>72 €</b><a href="#contact">Commander ce bouquet</a></article>
    <article><img src="IMG_5" alt="Un bouquet pêche et rose"><h3>« Pieds nus dans l'herbe »</h3><p>Tons pastel, fleurs des champs et une légère insouciance.</p><b>54 €</b><a href="#contact">Commander ce bouquet</a></article>
    <article><img src="IMG_6" alt="Un bouquet de marguerites et bleuets"><h3>« Les libellules »</h3><p>Marguerites, bleuets et boutons d'or, comme un matin au bord de l'étang.</p><b>48 €</b><a href="#contact">Commander ce bouquet</a></article>
  </div>
</section>` },
  pied({ nom: "Glycine", titre: "Composer votre bouquet", texte: "Dites-nous l'occasion et les couleurs : nous composons un bouquet unique, livré chez vous.", bouton: "Nous écrire", email: "bonjour@glycine-fleurs.fr", fond: "#E6DACB", couleur: K, police: T,
    boutonStyle: `padding: 10px 26px; border-radius: 999px; background: ${R}; color: ${K}; font-size: 12px;` }),
];
export const journal = ["Plan : hero, philosophie, bande, bouquets, contact"];
