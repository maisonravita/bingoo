// Modèle « Sauge » (29 nov. 2026) : maquette de marque de soins de Jean (gros plan d'un visage dans une carte arrondie,
// menu en verre dépoli, nom géant à empattements contrastés posé sur la photo ; pot de crème et texte ; flacons en
// photos et texte ; mot géant sauge en fond avec photos qui le chevauchent). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Sauge";
export const slugBase = "sauge";
export const metier = "Marque de soins naturels";
const G = "#EEEDEA", V = "#3C4A2C", S = "#9AA68F", T = "'Gloock', serif";
export const design = {
  mode: "light", style: "Sauge et ambre", source: "bibliotheque",
  polices: { titres: "Gloock", texte: "Raleway" },
  couleurs: { background: G, foreground: V, primary: S, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#E4E2DD", border: "#D6D3CC", muted_foreground: "#5F6556", accent: S, secondary: "#E4E2DD", ring: V, on_accent: "#FFFFFF" },
};
const P = "skincare product photography, soft natural light, minimal, high detail, no text, no logo, no brand name on products, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1100 }, prompt: `Extreme close-up of a woman's green eye and freckled glowing skin, warm natural tones, beauty photography, ${P}.` },
  { id: "IMG_2", pour: "philosophie", detourer: true, taille: "square_hd", prompt: `An open amber glass jar of face cream with a black lid tilted above it, isolated on plain white background, ${P}.` },
  { id: "IMG_3", pour: "nature", taille: "portrait_4_3", prompt: `An amber glass spray bottle with a plain cream label on a travertine stone with a sprig of greenery, soft shadows, ${P}.` },
  { id: "IMG_4", pour: "nature", taille: "portrait_4_3", prompt: `An amber glass pump bottle with a plain kraft label on a travertine stone with leaves, soft shadows, ${P}.` },
  { id: "IMG_5", pour: "nature", taille: "landscape_4_3", prompt: `Two dark green cosmetic tubes and bottles with plain labels on a white towel, ${P}.` },
  { id: "IMG_6", pour: "gamme", taille: "landscape_4_3", prompt: `Three pump bottles in cream, beige and sage green with plain labels side by side on a beige background, ${P}.` },
  { id: "IMG_7", pour: "gamme", taille: "landscape_4_3", prompt: `Four amber pump bottles with plain cream labels lined up on a beige shelf, ${P}.` },
];
export const nav = [{ mot: "À propos", ancre: "philosophie" }, { mot: "Soins visage", ancre: "nature" }, { mot: "Cheveux et corps", ancre: "gamme" }, { mot: "Contact", ancre: "contact" }];
const R = "Raleway, sans-serif";
export const sections = [
  barre({ fonts: "family=Gloock&family=Raleway:wght@400;500;600", surPhoto: true, texte: "#fff", police: R, taille: 12,
    logo: `<span style="font-family:${T};font-size:30px">s</span>`, liens: [["À propos", "philosophie"], ["Soins visage", "nature"], ["Cheveux et corps", "gamme"], ["Contact", "contact"]],
    extraCss: "header.nav .wrap { margin-top: 24px; padding: 6px 22px; border: 1px solid rgb(255 255 255 / .35); border-radius: 18px; background: rgb(255 255 255 / .12); backdrop-filter: blur(8px); max-width: 860px; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif sg-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(480px, 48vw, 640px) !important; padding: 0 !important; display: flex; align-items: flex-end; justify-content: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
    #hero h1 { margin: 0 0 -.18em; font-family: ${T}; font-weight: 400; font-size: clamp(140px, 24vw, 330px); line-height: .9; letter-spacing: -.02em; color: ${G} !important; -webkit-text-fill-color: ${G}; }
  </style>
  <img src="IMG_1" alt="Le gros plan d'un visage au teint lumineux">
  <h1>sauge</h1>
</section>` },
  { id: "philosophie", html: `<section id="philosophie" class="section sg-ph" aria-labelledby="ph-h">
  <style>
    #philosophie { padding: clamp(60px, 7vw, 90px) clamp(24px, 10vw, 140px) !important; background: ${G} !important; }
    #philosophie .sg-g { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; align-items: center; } #philosophie h2 { margin: 0; font-family: ${R}; font-weight: 500; font-size: clamp(28px, 3vw, 38px); line-height: 1.15; color: ${V}; }
    #philosophie p { margin: 16px 0 0; max-width: 420px; font-family: ${R}; font-size: 12.5px; line-height: 1.6; color: #2E3324; } #philosophie a { display: inline-block; margin-top: 30px; padding: 9px 30px; border-radius: 999px; background: ${S}; color: #fff; font-family: ${R}; font-size: 12px; text-decoration: none; }
    #philosophie img { width: 100%; max-width: 380px; aspect-ratio: 1 / 1; object-fit: contain; filter: drop-shadow(0 30px 30px rgb(60 40 10 / .25)); }
    @media (max-width: 767px) { #philosophie .sg-g { grid-template-columns: 1fr; } }
  </style>
  <div class="sg-g"><div><h2 id="ph-h">Une nouvelle philosophie du soin : peau et cheveux en bonne santé</h2><p>Sauge, c'est la simplicité consciente : des formules efficaces, des ingrédients choisis et des textures douces pensées pour la vraie vie.</p><p>Nous croyons qu'un soin doit accompagner la peau, pas la surcharger, en mariant la science et une approche minimale et apaisée.</p><a href="#nature">Découvrir Sauge</a></div><img src="IMG_2" alt="Un pot de crème ambré ouvert"></div>
</section>` },
  { id: "nature", html: `<section id="nature" class="section sg-na" aria-labelledby="na-h">
  <style>
    #nature { padding: clamp(40px, 5vw, 60px) clamp(24px, 10vw, 140px) !important; background: ${G} !important; }
    #nature .sg-g { display: grid; grid-template-columns: 1fr 1fr 1.05fr; gap: 14px; align-items: start; } #nature .sg-g > img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
    #nature h2 { margin: 0; font-family: ${R}; font-weight: 500; font-size: clamp(28px, 3vw, 38px); line-height: 1.1; color: ${V}; } #nature p { margin: 14px 0 0; font-family: ${R}; font-size: 12px; line-height: 1.6; color: #2E3324; } #nature .sg-g > div img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; margin-top: 24px; }
    @media (max-width: 767px) { #nature .sg-g { grid-template-columns: 1fr 1fr; } #nature .sg-g > div { grid-column: 1 / -1; } }
  </style>
  <div class="sg-g"><img src="IMG_3" alt="Un flacon vaporisateur ambré"><img src="IMG_4" alt="Un flacon pompe ambré"><div><h2 id="na-h">Le soin pur,<br>par nature</h2><p>Des formules pensées pour apporter équilibre et douceur à votre routine.</p><p>Textures légères, ingrédients doux et approche minimale pour une peau saine, sans effort, au quotidien.</p><img src="IMG_5" alt="Des tubes de soin verts"></div></div>
</section>` },
  { id: "gamme", html: `<section id="gamme" class="section sg-ga" aria-labelledby="ga-h">
  <style>
    #gamme { position: relative; overflow: hidden; padding: clamp(60px, 7vw, 90px) clamp(24px, 10vw, 140px) clamp(80px, 9vw, 120px) !important; background: ${G} !important; }
    #gamme h2 { position: relative; z-index: 2; margin: 0; font-family: ${R}; font-weight: 500; font-size: clamp(28px, 3vw, 38px); line-height: 1.1; color: #1F2418; } #gamme .sg-in { position: relative; z-index: 2; margin: 12px 0 0; max-width: 300px; font-family: ${R}; font-size: 12px; color: #2E3324; }
    #gamme .sg-mot { position: absolute; left: 8%; top: 32%; font-family: ${T}; font-size: clamp(160px, 28vw, 380px); line-height: .8; color: ${S}; }
    #gamme .a { position: relative; z-index: 2; display: block; width: 46%; margin: -60px 0 0 42%; aspect-ratio: 16 / 9; object-fit: cover; } #gamme .b { position: relative; z-index: 2; display: block; width: 50%; margin: 60px 0 0 8%; aspect-ratio: 16 / 9; object-fit: cover; }
    #gamme .sg-bas { position: relative; z-index: 2; margin: -110px 0 0 62%; max-width: 280px; font-family: ${R}; font-size: 12px; line-height: 1.6; color: #2E3324; } #gamme .sg-bas a { display: inline-block; margin-top: 16px; padding: 8px 30px; border: 1.5px solid ${S}; border-radius: 999px; color: #5F6556; font-size: 12px; text-decoration: none; }
    @media (max-width: 767px) { #gamme .a, #gamme .b { width: 100%; margin: 20px 0 0; } #gamme .sg-bas { margin: 20px 0 0; } }
  </style>
  <h2 id="ga-h">Le soin tout-en-un</h2><p class="sg-in">Une gamme multifonction pour simplifier votre routine, sans rien sacrifier au résultat.</p>
  <span class="sg-mot" aria-hidden="true">new</span>
  <img class="a" src="IMG_6" alt="Trois flacons pompe"><img class="b" src="IMG_7" alt="Quatre flacons ambrés">
  <div class="sg-bas">Chaque formule hydrate, protège et rééquilibre en un seul geste : moins de produits, plus d'effet, pour une peau saine jour après jour.<br><a href="#contact">Le catalogue</a></div>
</section>` },
  pied({ nom: "Sauge", titre: "Prenez soin de vous, simplement", texte: "Livraison offerte dès 50 € d'achat. Conseils personnalisés par e-mail.", bouton: "Voir le catalogue", email: "bonjour@sauge.fr", fond: V, couleur: G, police: T,
    boutonStyle: `padding: 10px 30px; border-radius: 999px; background: ${S}; color: #fff; font-size: 12px;` }),
];
export const journal = ["Plan : hero, philosophie, nature, gamme, contact"];
