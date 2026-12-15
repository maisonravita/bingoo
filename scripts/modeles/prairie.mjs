// Modèle « Prairie » (29 nov. 2026) : maquette de ferme d'élevage de Jean (grande photo d'un éleveur et ses chèvres avec
// titre en capitales à empattements, menu de part et d'autre d'un logo rond, frise de gravures d'animaux, photo de grange,
// trois cercles crantés, nature morte de produits, appel). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Prairie";
export const slugBase = "prairie";
export const metier = "Ferme et producteur";
const K = "#4A3A2E", J = "#D9B44A", R = "#B04A3A", T = "'Zilla Slab', serif";
export const design = {
  mode: "light", style: "Ferme d'antan", source: "bibliotheque",
  polices: { titres: "Zilla Slab", texte: "Oswald" },
  couleurs: { background: "#FFFFFF", foreground: K, primary: J, on_primary: K, card: "#F5F3EF", muted: "#EEEAE3", border: "#DDD6CA", muted_foreground: "#6A5D52", accent: R, secondary: "#EEEAE3", ring: K, on_accent: "#FFFFFF" },
};
const P = "documentary farm photography, natural daylight, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A farmer in a hat feeding a lively herd of white and brown goats in a green pasture with trees and a fence, ${P}.` },
  { id: "IMG_2", pour: "animaux", detourer: true, taille: { width: 1600, height: 600 }, prompt: `Vintage black ink engraving illustration of a row of farm animals: a goat, a donkey, a cow, an alpaca and a sheep, side by side, on plain white background, no text.` },
  { id: "IMG_3", pour: "ferme", taille: { width: 1920, height: 900 }, prompt: `A rustic red wooden barn with a quilt pattern painted on it at the edge of a dark green forest, ${P}.` },
  { id: "IMG_4", pour: "plus", taille: "square_hd", prompt: `A hand-painted wooden farm sign on a fence with a small dog nearby, ${P}.` },
  { id: "IMG_5", pour: "plus", taille: "square_hd", prompt: `A curious white goat looking at the camera in a green field, ${P}.` },
  { id: "IMG_6", pour: "plus", taille: "square_hd", prompt: `Fresh farm cheeses and eggs in a wicker basket on a wooden table, ${P}.` },
  { id: "IMG_7", pour: "produits", taille: { width: 1920, height: 900 }, prompt: `Top view of rustic farm products on a dark wooden table: a smoked ham, a wedge of cheese, garlic, mushrooms and herbs on a wooden board, ${P}.` },
];
export const nav = [{ mot: "La ferme", ancre: "ferme" }, { mot: "Nos animaux", ancre: "animaux" }, { mot: "Acheter", ancre: "produits" }, { mot: "Visiter", ancre: "contact" }];
const O = "Oswald, sans-serif";
export const sections = [
  barre({ fonts: "family=Zilla+Slab:wght@500;700&family=Oswald:wght@400;500", fond: "#fff", texte: K, police: O, taille: 13, majuscules: true, dispo: "centre",
    logo: `<span style="display:grid;place-items:center;width:64px;height:64px;border:3px double ${K};border-radius:50%;font-family:${T};font-weight:700;font-size:12px;line-height:1.1;text-align:center">LA<br>PRAIRIE</span>`,
    liens: [["La ferme", "ferme"], ["Nos animaux", "animaux"], ["Acheter", "produits"]], bouton: ["Visiter", "contact"],
    boutonStyle: `padding: 6px 16px; background: ${R}; color: #fff; font-family: Oswald; font-size: 13px; text-transform: uppercase; text-decoration: none;` }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif pr-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 54vw, 720px) !important; padding: clamp(40px, 5vw, 60px) 24px 0 !important; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0 0 40%; z-index: -1; background: linear-gradient(180deg, rgb(255 255 255 / .75), transparent); }
    #hero small { font-family: ${T}; font-style: italic; font-size: 17px; color: ${K} !important; -webkit-text-fill-color: ${K}; }
    #hero h1 { margin: 4px 0 0; font-family: ${T}; font-weight: 700; font-size: clamp(46px, 5.6vw, 76px); line-height: .95; text-transform: uppercase; color: ${K} !important; -webkit-text-fill-color: ${K}; }
    #hero a { display: inline-block; margin-top: 18px; padding: 8px 18px; background: ${J}; color: ${K} !important; font-family: ${O}; font-size: 13px; text-transform: uppercase; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un éleveur nourrit ses chèvres au pré">
  <small>Élevage en plein air, nourri à l'herbe</small><h1>Bêtes de<br>pâturage</h1><a href="#animaux">Découvrir nos races</a>
</section>` },
  { id: "animaux", html: `<section id="animaux" class="section pr-an" aria-labelledby="an-h">
  <style>
    #animaux { padding: clamp(60px, 7vw, 90px) 0 clamp(40px, 5vw, 60px) !important; background: #fff !important; overflow: hidden; }
    #animaux .pr-t { max-width: 1000px; margin: 0 auto; padding: 0 24px; } #animaux h2 { margin: 0; font-family: ${T}; font-weight: 700; font-size: clamp(32px, 3.4vw, 44px); line-height: 1; color: ${K}; }
    #animaux p { margin: 14px 0 0; max-width: 360px; font-family: ${T}; font-size: 14px; color: ${K}; } #animaux a { display: inline-block; margin-top: 14px; padding: 7px 14px; background: ${J}; color: ${K}; font-family: ${O}; font-size: 12px; text-transform: uppercase; text-decoration: none; }
    #animaux img { display: block; width: 110%; margin: 20px 0 0 -5%; object-fit: contain; }
  </style>
  <div class="pr-t"><h2 id="an-h">Faites connaissance<br>avec nos races</h2><p>Bovins, ânes, alpagas et chèvres, élevés au grand air dans nos prairies.</p><a href="#ferme">En savoir plus</a></div>
  <img src="IMG_2" alt="Des gravures d'animaux de la ferme">
</section>` },
  { id: "ferme", html: `<section id="ferme" class="section s-recit pr-fe" aria-labelledby="fe-h">
  <style>
    #ferme { position: relative; overflow: hidden; isolation: isolate; padding: clamp(110px, 12vw, 160px) clamp(24px, 10vw, 140px) !important; color: #fff; }
    #ferme > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
    #ferme .pr-t { margin-left: 50%; } #ferme h2 { margin: 0; font-family: ${T}; font-weight: 700; font-size: clamp(30px, 3.2vw, 42px); line-height: 1; color: #fff !important; -webkit-text-fill-color: #fff; }
    #ferme p { margin: 12px 0 0; max-width: 280px; font-family: ${T}; font-size: 14px; color: #fff !important; -webkit-text-fill-color: #fff; } #ferme a { display: inline-block; margin-top: 16px; padding: 7px 14px; background: ${J}; color: ${K}; font-family: ${O}; font-size: 12px; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #ferme .pr-t { margin-left: 0; } }
  </style>
  <img src="IMG_3" alt="Une grange rouge à l'orée du bois">
  <div class="pr-t"><h2 id="fe-h">Découvrez la ferme</h2><p>Venez visiter nos prés et nos bâtiments, et rencontrer les animaux.</p><a href="#contact">Visiter la ferme</a></div>
</section>` },
  { id: "plus", html: `<section id="plus" class="section pr-pl" aria-labelledby="pl-h">
  <style>
    #plus { padding: clamp(60px, 7vw, 90px) 24px !important; background: #F5F3EF !important; text-align: center; }
    #plus h2 { margin: 0; font-family: ${T}; font-weight: 700; font-size: clamp(28px, 3vw, 38px); color: ${K}; } #plus .pr-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; max-width: 900px; margin: 40px auto 0; }
    #plus img { width: 72%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: 50%; border: 10px dotted #fff; } #plus h3 { margin: 16px 0 0; font-family: ${O}; font-weight: 500; font-size: 19px; text-transform: uppercase; color: ${K}; }
    #plus p { margin: 8px auto 0; max-width: 240px; font-family: ${T}; font-size: 14px; color: ${K}; } #plus a { display: inline-block; margin-top: 14px; padding: 6px 14px; background: ${J}; color: ${K}; font-family: ${O}; font-size: 11px; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #plus .pr-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="pl-h">À la ferme</h2>
  <div class="pr-g">
    <article><img src="IMG_4" alt="Le panneau de la ferme"><h3>Acheter et tarifs</h3><p>Viande et produits de la ferme, à commander ou à venir chercher.</p><a href="#produits">En savoir plus</a></article>
    <article><img src="IMG_5" alt="Une chèvre blanche"><h3>Nouvelles de la ferme</h3><p>Naissances, saisons et petites histoires de nos prés.</p><a href="#contact">En savoir plus</a></article>
    <article><img src="IMG_6" alt="Des fromages et des œufs"><h3>Paniers fermiers</h3><p>Œufs, fromages et produits de saison, chaque semaine.</p><a href="#contact">En savoir plus</a></article>
  </div>
</section>` },
  { id: "produits", html: `<section id="produits" class="section s-recit pr-po" aria-labelledby="po-h">
  <style>
    #produits { position: relative; overflow: hidden; isolation: isolate; padding: clamp(100px, 11vw, 140px) 24px !important; text-align: center; color: #fff; }
    #produits > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #produits::before { content: ""; position: absolute; inset: 0; z-index: -1; background: radial-gradient(circle, rgb(40 25 15 / .65), transparent 60%); }
    #produits h2 { margin: 0; font-family: ${T}; font-weight: 700; font-size: clamp(28px, 3vw, 40px); color: #fff !important; -webkit-text-fill-color: #fff; } #produits p { margin: 10px auto 0; max-width: 360px; font-family: ${T}; font-size: 14px; color: #fff !important; -webkit-text-fill-color: #fff; }
  </style>
  <img src="IMG_7" alt="Des produits de la ferme sur une table en bois">
  <h2 id="po-h">Pourquoi nos bêtes sont différentes ?</h2><p>Élevées au pré, nourries à l'herbe, sans précipitation : le goût s'en ressent.</p>
</section>` },
  pied({ nom: "La Prairie", titre: "Appelez-nous pour visiter la ferme", texte: "Visites sur rendez-vous, toute l'année.", bouton: "Visiter", email: "bonjour@laprairie.fr", fond: "#fff", couleur: K, police: T,
    boutonStyle: `padding: 8px 20px; background: ${R}; color: #fff; font-family: Oswald; font-size: 13px; text-transform: uppercase;`, extraCss: "#contact h2 { font-weight: 700; }" }),
];
export const journal = ["Plan : hero, animaux, ferme, plus, produits, contact"];
