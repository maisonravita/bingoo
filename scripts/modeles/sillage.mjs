// Modèle « Sillage » (29 nov. 2026) : maquette de photographe de mariage de Jean (bandeau fin, nom centré à empattements,
// carrousel de trois photos verticales, titre en capitales mêlées d'italiques manuscrites, petite photo noir et blanc,
// section noire avec photos en décalé). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Sillage";
export const slugBase = "sillage";
export const metier = "Photographe de mariage";
const B = "#F8F7F1", N = "#0B0B0B", T = "'Bodoni Moda', serif";
export const design = {
  mode: "light", style: "Romantique moderne", source: "bibliotheque",
  polices: { titres: "Bodoni Moda", texte: "Inter" },
  couleurs: { background: B, foreground: N, primary: N, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EFEDE6", border: "#DDDAD0", muted_foreground: "#5C5A54", accent: N, secondary: "#EFEDE6", ring: N, on_accent: "#FFFFFF" },
};
const P = "editorial wedding photography, film grain, natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: "portrait_4_3", prompt: `Close-up of a bride's hands with a ring holding a bouquet of white anemones against a cream coat, ${P}.` },
  { id: "IMG_2", pour: "hero", taille: "portrait_4_3", prompt: `Black and white motion-blurred photo of a bride and groom kissing in a garden, veil flying, ${P}.` },
  { id: "IMG_3", pour: "hero", taille: "portrait_4_3", prompt: `A tall white wedding cake covered with white orchids on a stone pedestal in a tropical garden, ${P}.` },
  { id: "IMG_4", pour: "art", taille: "landscape_4_3", prompt: `Black and white photo of a bride and groom running hand in hand on a mountain road surrounded by pine trees, ${P}.` },
  { id: "IMG_5", pour: "amour", taille: "portrait_4_3", prompt: `Black and white photo of a smiling couple sitting close on a leather armchair in a dark elegant bar, ${P}.` },
  { id: "IMG_6", pour: "amour", taille: "portrait_4_3", prompt: `Black and white photo of a couple embracing on a city rooftop, ${P}.` },
];
export const nav = [{ mot: "Formules", ancre: "art" }, { mot: "Galerie", ancre: "hero" }, { mot: "À propos", ancre: "amour" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Bodoni+Moda:ital,wght@0,400;1,400&family=Inter:wght@400;500&family=Pinyon+Script", fond: B, texte: N, police: "Inter", taille: 10.5, majuscules: true, dispo: "centre",
    logo: `<span style="font-family:${T};font-size:24px;letter-spacing:.04em">SILLAGE</span>`, liens: [["Formules", "art"], ["Galerie", "hero"], ["À propos", "amour"]], bouton: ["Réserver", "contact"],
    boutonStyle: `padding: 0 0 2px; border-bottom: 1px solid ${N}; color: ${N}; font-family: ${T}; font-style: italic; font-size: 15px; text-decoration: none;`, extraCss: `header.nav { border-top: 1px solid ${N} !important; border-bottom: 1px solid ${N} !important; }` }),
  { id: "hero", html: `<section id="hero" class="hero s-clair si-hero">
  <style>
    #hero { min-height: 0 !important; padding: 22px 0 0 !important; background: ${B} !important; overflow: hidden; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero .si-g { display: grid; grid-template-columns: .35fr 1fr 1fr 1fr .35fr; gap: 14px; } #hero img { width: 100%; height: clamp(320px, 32vw, 440px); object-fit: cover; display: block; } #hero .si-b { background: #E7E4DC; }
    #hero h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    @media (max-width: 767px) { #hero .si-g { grid-template-columns: 1fr 1fr; } #hero .si-b, #hero img:nth-child(4) { display: none; } }
  </style>
  <h1>Photographe de mariage</h1>
  <div class="si-g"><span class="si-b"></span><img src="IMG_1" alt="Les mains d'une mariée et son bouquet"><img src="IMG_2" alt="Un baiser en noir et blanc"><img src="IMG_3" alt="Une pièce montée fleurie"><span class="si-b"></span></div>
</section>` },
  { id: "art", html: `<section id="art" class="section si-ar" aria-labelledby="ar-h">
  <style>
    #art { padding: clamp(60px, 7vw, 90px) 24px clamp(70px, 8vw, 100px) !important; background: ${B} !important; text-align: center; }
    #art small { font-family: Inter, sans-serif; font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: ${N}; }
    #art h2 { margin: 26px auto 0; max-width: 620px; font-family: ${T}; font-weight: 400; font-size: clamp(36px, 4.4vw, 60px); line-height: 1; text-transform: uppercase; color: ${N}; } #art h2 em { font-family: 'Pinyon Script', cursive; font-style: normal; text-transform: none; font-size: .85em; }
    #art img { width: 240px; aspect-ratio: 3 / 2; object-fit: cover; margin-top: 30px; } #art p { margin: 30px auto 0; max-width: 430px; font-family: Inter, sans-serif; font-size: 12.5px; line-height: 1.6; color: ${N}; }
  </style>
  <small>Mariages et fiançailles</small>
  <h2 id="ar-h">Des photos qui saisissent <em>l'amour</em> d'aujourd'hui</h2>
  <img src="IMG_4" alt="Des mariés courent sur une route de montagne">
  <p>Chaque photo devient un souvenir de famille : composée avec soin, pleine d'émotion et profondément vraie. Un regard d'auteur pour des images cinématographiques qui vous ressemblent.</p>
</section>` },
  { id: "amour", html: `<section id="amour" class="section s-recit si-am" aria-labelledby="am-h">
  <style>
    #amour { padding: clamp(60px, 7vw, 90px) 0 !important; background: ${N} !important; color: #fff; }
    #amour .si-g { display: grid; grid-template-columns: 1fr 1.1fr 1fr; gap: clamp(20px, 4vw, 50px); align-items: center; } #amour img { width: 100%; aspect-ratio: 3 / 3.6; object-fit: cover; } #amour img.d { aspect-ratio: 3 / 4; margin-top: 140px; }
    #amour h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(34px, 3.6vw, 50px); line-height: 1; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; } #amour h2 em { font-family: 'Pinyon Script', cursive; font-style: normal; text-transform: none; }
    #amour small { display: block; margin-top: 22px; font-family: Inter, sans-serif; font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #amour p { margin: 16px 0 0; font-family: Inter, sans-serif; font-size: 12.5px; line-height: 1.6; color: #fff !important; -webkit-text-fill-color: #fff; opacity: .85; }
    @media (max-width: 767px) { #amour .si-g { grid-template-columns: 1fr; padding: 0 24px; } #amour img.d { margin-top: 0; } }
  </style>
  <div class="si-g"><img src="IMG_5" alt="Un couple souriant dans un fauteuil"><div><h2 id="am-h">Saisir <em>l'art</em> d'aimer</h2><small>Mariages et fiançailles</small><p>Votre mariage est bien plus qu'une fête : c'est une œuvre vivante. Mon rôle est de garder chaque instant qui passe, une main frôlée, un souffle avant le « oui », les rires qui durent après le dernier toast.</p></div><img class="d" src="IMG_6" alt="Un couple enlacé sur un toit"></div>
</section>` },
  pied({ nom: "Sillage", titre: "Racontez-moi votre histoire", texte: "Dites-moi votre date et votre lieu : je vous réponds avec mes disponibilités et mes formules.", bouton: "Réserver ma date", email: "bonjour@sillage-photo.fr", fond: B, couleur: N, police: T,
    boutonStyle: `padding: 12px 28px; background: ${N}; color: #fff; font-family: Inter; font-size: 11px; letter-spacing: .14em; text-transform: uppercase;`, extraCss: "#contact h2 { text-transform: uppercase; }" }),
];
export const journal = ["Plan : hero, art, amour, contact"];
