// Modèle « Cépage » (29 nov. 2026) : maquette de caviste de Jean (fond lie-de-vin, verre de vin flou en premier écran,
// étiquette de lieu, titre en capitales condensées sur trois lignes décalées, bloc papier déchiré avec photos et écriture
// manuscrite, gamme de vins en cartes alternant texte et bouteille). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Cépage";
export const slugBase = "cepage";
export const metier = "Caviste et bar à vins";
const V = "#351A20", P2 = "#F1EBE1", O = "#9C9A62", T = "'Big Shoulders Display', sans-serif";
export const design = {
  mode: "dark", style: "Lie-de-vin et papier", source: "bibliotheque",
  polices: { titres: "Big Shoulders Display", texte: "Poppins" },
  couleurs: { background: V, foreground: P2, primary: O, on_primary: "#FFFFFF", card: P2, muted: "#43242B", border: "#4F2E35", muted_foreground: "#CDB9B4", accent: "#D98EA4", secondary: P2, ring: P2, on_accent: V },
};
const P = "wine photography, warm moody light, high detail, no text, no logo, no watermark, unlabeled bottles";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Extreme close-up of a glass of white wine, blurred and glowing with warm amber light, dark background, ${P}.` },
  { id: "IMG_2", pour: "maison", taille: "square_hd", prompt: `Three smiling friends sharing a bottle of wine in a warm shop, candid, ${P}.` },
  { id: "IMG_3", pour: "maison", taille: "portrait_4_3", prompt: `A bunch of dark red grapes inside an empty wine glass on a pale background, ${P}.` },
  { id: "IMG_4", pour: "gamme", detourer: true, taille: "portrait_4_3", prompt: `A single bottle of red wine with a plain white label without any text, isolated on plain white background, ${P}.` },
  { id: "IMG_5", pour: "gamme", detourer: true, taille: "portrait_4_3", prompt: `A single bottle of white wine with a dark label without any text, isolated on plain white background, ${P}.` },
];
export const nav = [{ mot: "La maison", ancre: "maison" }, { mot: "Nos vins", ancre: "gamme" }, { mot: "Contact", ancre: "contact" }];
const M = "Poppins, sans-serif";
export const sections = [
  barre({ fonts: "family=Big+Shoulders+Display:wght@400;600&family=Poppins:wght@300;400;500&family=Mrs+Saint+Delafield", surPhoto: true, texte: "#fff", police: M, taille: 11, dispo: "centre",
    logo: `<span style="font-family:'Mrs Saint Delafield',cursive;font-size:34px">Cépage</span>`, liens: [["La maison", "maison"], ["Nos vins", "gamme"]], bouton: ["Menu ☰", "gamme"],
    boutonStyle: "color: #fff; font-family: Poppins; font-size: 11px; text-decoration: none;" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ce-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 52vw, 700px) !important; margin: 0 clamp(0px, 14vw, 180px); padding: 0 clamp(24px, 7vw, 100px) !important; display: flex; flex-direction: column; justify-content: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(30 15 10 / .35); }
    #hero small { align-self: flex-start; padding: 6px 10px; background: rgb(120 100 80 / .6); font-family: ${M}; font-size: 9px; letter-spacing: .06em; text-transform: uppercase; color: #fff; }
    #hero h1 { margin: 26px 0 0; font-family: ${T}; font-weight: 400; font-size: clamp(36px, 4.6vw, 64px); line-height: 1; text-transform: uppercase; color: ${P2} !important; -webkit-text-fill-color: ${P2}; } #hero h1 span { display: block; } #hero h1 span:nth-child(2) { padding-left: 18%; } #hero h1 span:nth-child(3) { padding-left: 6%; }
    #hero p { margin: 26px 0 0 6%; max-width: 380px; font-family: ${M}; font-size: 12px; line-height: 1.5; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero a { align-self: flex-start; margin: 26px 0 0 6%; padding: 8px 22px; background: ${O}; color: #fff !important; font-family: ${M}; font-size: 10px; text-transform: uppercase; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un verre de vin blanc dans une lumière chaude">
  <small>⦿ Votre ville</small>
  <h1><span>Découvrez la diversité</span><span>du monde du vin</span><span>chez Cépage</span></h1>
  <p>Une sélection de vins des plus belles régions de France et du monde, choisis bouteille par bouteille.</p>
  <a href="#maison">En savoir plus</a>
</section>` },
  { id: "maison", html: `<section id="maison" class="section ce-ma" aria-labelledby="ma-h">
  <style>
    #maison { padding: 0 clamp(0px, 14vw, 180px) !important; background: ${V} !important; }
    #maison .ce-p { position: relative; padding: clamp(60px, 7vw, 90px) clamp(24px, 7vw, 100px) clamp(90px, 10vw, 130px); background: ${P2}; clip-path: polygon(0 4%, 8% 0, 22% 3%, 40% 0, 58% 4%, 72% 1%, 88% 5%, 100% 2%, 100% 92%, 90% 100%, 70% 95%, 50% 100%, 30% 96%, 12% 100%, 0 94%); }
    #maison .ce-g { display: grid; grid-template-columns: .5fr 1.4fr .9fr; gap: clamp(20px, 3vw, 40px); align-items: start; }
    #maison small { font-family: ${M}; font-size: 9px; color: #8E7E76; } #maison h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(28px, 2.8vw, 38px); text-transform: uppercase; color: ${V}; }
    #maison p { margin: 18px 0 0; font-family: ${M}; font-size: 11.5px; line-height: 1.6; color: #3A2A2A; } #maison img { width: 100%; object-fit: cover; } #maison .a { aspect-ratio: 1 / 1; margin-top: 60px; } #maison .b { aspect-ratio: 3 / 4; }
    #maison .ce-ecrit { margin: 30px 0 0; font-family: 'Mrs Saint Delafield', cursive; font-size: clamp(30px, 3vw, 44px); line-height: 1; color: #6B5A30; }
    @media (max-width: 767px) { #maison .ce-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ce-p"><div class="ce-g"><div><small>• La maison</small><img class="a" src="IMG_2" alt="Des amis partagent une bouteille"></div>
    <div><h2 id="ma-h">Découvrez la diversité</h2><p>Chez Cépage, nous pensons que chaque jour mérite d'être célébré avec une bonne bouteille. La boutique est ouverte à tous ceux qui cherchent le vin d'un dîner ou d'un apéritif sur notre terrasse.</p><p>Nous travaillons avec des domaines de France et d'ailleurs, toujours à la recherche de vins nouveaux pour enrichir notre sélection et vos découvertes à table.</p><p class="ce-ecrit">Venez goûter par vous-même</p></div>
    <img class="b" src="IMG_3" alt="Une grappe de raisin dans un verre"></div></div>
</section>` },
  { id: "gamme", html: `<section id="gamme" class="section ce-ga" aria-labelledby="ga-h">
  <style>
    #gamme { padding: clamp(80px, 9vw, 120px) clamp(24px, 14vw, 180px) !important; background: ${V} !important; }
    #gamme h2 { margin: 0 0 0 30%; font-family: ${T}; font-weight: 400; font-size: clamp(38px, 4.4vw, 60px); line-height: 1; text-transform: uppercase; color: #D98EA4; } #gamme h2 span { display: block; margin-left: -14%; }
    #gamme .ce-g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 40px; } #gamme article { display: flex; flex-direction: column; align-items: center; justify-content: center; aspect-ratio: 1 / 1; padding: 30px; text-align: center; }
    #gamme .t { background: ${P2}; } #gamme .t h3 { margin: 0; font-family: 'Mrs Saint Delafield', cursive; font-weight: 400; font-size: 56px; color: #A11E2F; } #gamme .t p { margin: 12px 0 0; max-width: 300px; font-family: ${M}; font-size: 11px; line-height: 1.6; color: #8E7E76; } #gamme .t a { margin-top: auto; padding: 8px 26px; background: ${O}; color: #fff; font-family: ${M}; font-size: 9.5px; text-transform: uppercase; text-decoration: none; }
    #gamme .r { background: radial-gradient(circle, #9C2B3C, #6E1424); } #gamme .j { background: radial-gradient(circle, #E8E1A9, #CBC27D); } #gamme .t.b h3 { color: #A8902B; } #gamme article img { height: 80%; width: auto; object-fit: contain; }
    @media (max-width: 767px) { #gamme .ce-g { grid-template-columns: 1fr; } #gamme h2 { margin-left: 0; } }
  </style>
  <h2 id="ga-h">Découvrez notre<span>gamme de vins</span></h2>
  <div class="ce-g">
    <article class="t"><h3>Rouges</h3><p>Des vins rouges intenses et profonds, à la longue finale, choisis chez des vignerons passionnés.</p><a href="#contact">En savoir plus</a></article>
    <article class="r"><img src="IMG_4" alt="Une bouteille de vin rouge"></article>
    <article class="j"><img src="IMG_5" alt="Une bouteille de vin blanc"></article>
    <article class="t b"><h3>Blancs</h3><p>Des blancs frais et vifs, parfaits pour l'apéritif comme pour accompagner un repas.</p><a href="#contact">En savoir plus</a></article>
  </div>
</section>` },
  pied({ nom: "Cépage", titre: "Passez à la cave", texte: "Conseils, dégustations le samedi et commandes pour vos fêtes. L'abus d'alcool est dangereux pour la santé, à consommer avec modération.", bouton: "Nous écrire", email: "bonjour@cepage.fr", fond: "#2A141A", couleur: P2, police: T,
    boutonStyle: `padding: 10px 26px; background: ${O}; color: #fff; font-size: 11px; text-transform: uppercase;`, extraCss: "#contact h2 { text-transform: uppercase; }" }),
];
export const journal = ["Plan : hero, maison, gamme, contact"];
