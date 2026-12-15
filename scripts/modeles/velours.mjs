// Modèle « Velours » (29 nov. 2026) : maquette de restaurant gastronomique de Jean (rouge profond et crème, titres à
// empattements fins avec italiques, salle aux lumières orangées, rangée de quatre photos légendées, chef, entrées, bloc
// réservation rouge, questions fréquentes, grande signature en écriture). Textes originaux, aucune marque reprise.
// Photos du modèle seulement : le site d'un restaurant ne reprend jamais d'image inventée.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Velours";
export const slugBase = "velours";
export const metier = "Restaurant gastronomique";
const R = "#A3121C", C = "#FCF8F1", T = "'Playfair Display', serif";
export const design = {
  mode: "light", style: "Rouge velours", source: "bibliotheque",
  polices: { titres: "Playfair Display", texte: "IBM Plex Mono" },
  couleurs: { background: C, foreground: R, primary: R, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F4EADF", border: "#E9D6C8", muted_foreground: "#8E3A3F", accent: R, secondary: "#F4EADF", ring: R, on_accent: "#FFFFFF" },
};
const P = "fine dining photography, warm low light, elegant, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1000 }, prompt: `An elegant intimate restaurant dining room with a cream curved banquette, a set table with glasses, glowing warm orange lights and deep red velvet curtains, ${P}.` },
  { id: "IMG_2", pour: "maison", taille: "portrait_4_3", prompt: `A refined plated dish of golden roasted scallops with sauce on a white plate, red velvet background, ${P}.` },
  { id: "IMG_3", pour: "maison", taille: "portrait_4_3", prompt: `A bottle of red wine without label and a glass on a white tablecloth, red background, ${P}.` },
  { id: "IMG_4", pour: "maison", taille: "portrait_4_3", prompt: `A private dining alcove with an arched opening and warm orange glowing light, empty table, ${P}.` },
  { id: "IMG_5", pour: "maison", taille: "portrait_4_3", prompt: `A red lacquered restaurant lounge with velvet armchairs and soft lamps, ${P}.` },
  { id: "IMG_6", pour: "entrees", taille: "landscape_4_3", prompt: `Top view of a white plate of escargots in herb butter in their shells, with a small dish of sauce, ${P}.` },
];
export const nav = [{ mot: "La maison", ancre: "maison" }, { mot: "La carte", ancre: "entrees" }, { mot: "Réserver", ancre: "reserver" }, { mot: "Questions", ancre: "faq" }];
export const sections = [
  barre({ fonts: "family=Playfair+Display:ital,wght@0,400;1,400&family=IBM+Plex+Mono:wght@400&family=Pinyon+Script", surPhoto: true, texte: "#fff", police: "'IBM Plex Mono', monospace", taille: 11, majuscules: true, dispo: "centre",
    logo: `<span style="font-family:'Pinyon Script',cursive;font-size:28px">Velours</span>`, liens: [["La maison", "maison"], ["La carte", "entrees"]], bouton: ["Réserver", "reserver"],
    boutonStyle: "padding: 8px 14px; border: 1px solid #fff; color: #fff; font-family: 'IBM Plex Mono', monospace; font-size: 11px; text-transform: uppercase; text-decoration: none;" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ve-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(500px, 52vw, 700px) !important; padding: 0 24px !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(60 0 6 / .3); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(40px, 5vw, 72px); line-height: 1.05; color: #fff !important; -webkit-text-fill-color: #fff; } #hero h1 em { font-style: italic; }
    #hero p { margin: 18px auto 0; max-width: 380px; font-family: 'IBM Plex Mono', monospace; font-size: 11.5px; line-height: 1.6; color: #fff !important; -webkit-text-fill-color: #fff; }
  </style>
  <img src="IMG_1" alt="La salle du restaurant aux lumières orangées">
  <div><h1><em>L'art</em> de la table,<br>au cœur de <em>la ville</em></h1><p>Une cuisine de saison raffinée, une salle intime et un service attentif, pour un dîner qui reste en mémoire.</p></div>
</section>` },
  { id: "maison", html: `<section id="maison" class="section ve-ma" aria-labelledby="ma-h">
  <style>
    #maison { padding: clamp(70px, 8vw, 100px) clamp(24px, 6vw, 80px) !important; background: ${C} !important; }
    #maison .ve-t { display: grid; grid-template-columns: 1.4fr 1fr; gap: 30px; align-items: end; } #maison h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.4vw, 48px); line-height: 1.1; color: ${R}; } #maison h2 em { font-style: italic; }
    #maison .ve-t p { margin: 0; font-family: 'IBM Plex Mono', monospace; font-size: 11px; line-height: 1.6; color: ${R}; } #maison .ve-t a { display: inline-block; margin-top: 10px; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; color: ${R}; }
    #maison .ve-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 40px; } #maison img { width: 100%; aspect-ratio: 3 / 3.8; object-fit: cover; } #maison figcaption { margin-top: 8px; font-family: 'IBM Plex Mono', monospace; font-size: 10px; color: ${R}; }
    @media (max-width: 767px) { #maison .ve-t { grid-template-columns: 1fr; } #maison .ve-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="ve-t"><h2 id="ma-h">Pour nous, dîner <em>est un art</em></h2><div><p>Une maison où chaque assiette est pensée comme une petite œuvre : produits de saison, gestes précis et accords choisis avec soin.</p><a href="#entrees">En savoir plus ⟶</a></div></div>
  <div class="ve-g">
    <figure><img src="IMG_2" alt="Des Saint-Jacques rôties"><figcaption>Une cuisine de saison</figcaption></figure>
    <figure><img src="IMG_3" alt="Une bouteille de vin rouge"><figcaption>La cave</figcaption></figure>
    <figure><img src="IMG_4" alt="Un salon privé voûté"><figcaption>Le salon privé</figcaption></figure>
    <figure><img src="IMG_5" alt="Un salon rouge aux fauteuils de velours"><figcaption>Le bar</figcaption></figure>
  </div>
</section>` },
  { id: "entrees", html: `<section id="entrees" class="section ve-en" aria-labelledby="en-h">
  <style>
    #entrees { padding: clamp(50px, 6vw, 80px) clamp(24px, 6vw, 80px) !important; background: ${C} !important; }
    #entrees .ve-g { display: grid; grid-template-columns: 1fr 1.5fr; gap: clamp(24px, 4vw, 60px); align-items: center; }
    #entrees small { font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; color: ${R}; } #entrees h2 { margin: 30px 0 0; font-family: ${T}; font-style: italic; font-weight: 400; font-size: clamp(34px, 3.6vw, 48px); color: ${R}; }
    #entrees p { margin: 16px 0 0; max-width: 320px; font-family: 'IBM Plex Mono', monospace; font-size: 11px; line-height: 1.6; color: ${R}; } #entrees img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
    @media (max-width: 767px) { #entrees .ve-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ve-g"><div><small>/ La carte</small><h2 id="en-h">Entrées</h2><p>Des classiques revisités et des créations du moment, pour ouvrir le repas en douceur.</p></div><img src="IMG_6" alt="Des escargots au beurre d'herbes"></div>
</section>` },
  { id: "reserver", html: `<section id="reserver" class="section s-recit ve-re" aria-labelledby="re-h">
  <style>
    #reserver { padding: clamp(60px, 7vw, 90px) clamp(24px, 6vw, 80px) !important; background: ${R} !important; color: #fff; }
    #reserver h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.4vw, 46px); line-height: 1.1; color: #fff !important; -webkit-text-fill-color: #fff; } #reserver h2 em { font-style: italic; }
    #reserver p { margin: 14px 0 0; max-width: 420px; font-family: 'IBM Plex Mono', monospace; font-size: 11px; line-height: 1.6; color: #fff !important; -webkit-text-fill-color: #fff; }
    #reserver .ve-f { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; max-width: 520px; margin-top: 26px; } #reserver .ve-f span { padding: 12px; border: 1px solid rgb(255 255 255 / .6); font-family: 'IBM Plex Mono', monospace; font-size: 11px; }
    #reserver a { display: inline-block; margin-top: 14px; padding: 10px 18px; background: #fff; color: ${R}; font-family: 'IBM Plex Mono', monospace; font-size: 11px; text-decoration: none; }
  </style>
  <h2 id="re-h">Réservez une table<br>pour un moment <em>inoubliable</em></h2>
  <p>Réservations ouvertes du mardi au samedi, au déjeuner et au dîner.</p>
  <div class="ve-f"><span>2 personnes</span><span>Date</span><span>Heure</span></div>
  <a href="#contact">Trouver une table ⟶</a>
</section>` },
  { id: "faq", html: `<section id="faq" class="section ve-fa" aria-labelledby="fa-h">
  <style>
    #faq { padding: clamp(60px, 7vw, 90px) clamp(24px, 6vw, 80px) !important; background: ${C} !important; }
    #faq .ve-g { display: grid; grid-template-columns: 1fr 1.4fr; gap: 40px; } #faq h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.1; color: ${R}; } #faq h2 em { font-style: italic; }
    #faq details { padding: 14px 0; border-bottom: 1px solid #E9D6C8; font-family: 'IBM Plex Mono', monospace; font-size: 11.5px; color: ${R}; } #faq summary { cursor: pointer; list-style: none; display: flex; justify-content: space-between; } #faq summary::after { content: "+"; } #faq details p { margin: 10px 0 0; line-height: 1.6; }
    @media (max-width: 767px) { #faq .ve-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ve-g"><h2 id="fa-h">Les réponses<br><em>à vos questions</em></h2><div>
    <details><summary>Peut-on privatiser le restaurant ?</summary><p>Oui, pour un repas de famille ou d'entreprise : écrivez-nous pour en parler.</p></details>
    <details><summary>Y a-t-il une tenue exigée ?</summary><p>Non, venez comme vous êtes : seul compte le plaisir d'être à table.</p></details>
    <details><summary>Proposez-vous des plats végétariens ?</summary><p>Oui, la carte en propose toujours, et nous adaptons volontiers un plat.</p></details>
    <details><summary>Faut-il réserver ?</summary><p>C'est conseillé, surtout le week-end : la salle est petite.</p></details>
  </div></div>
</section>` },
  pied({ nom: "Velours", titre: "Velours", texte: "Du mardi au samedi · 12 h – 14 h et 19 h – 22 h 30", bouton: "Réserver ⟶", email: "bonjour@velours.fr", fond: R, couleur: "#fff", police: "'Pinyon Script', cursive", align: "left",
    boutonStyle: "padding: 0; border-bottom: 1px solid #fff; color: #fff; font-family: 'IBM Plex Mono', monospace; font-size: 11px;", extraCss: "#contact h2 { font-size: clamp(60px, 8vw, 110px); } #contact p { font-family: 'IBM Plex Mono', monospace; font-size: 11px; }" }),
];
export const journal = ["Plan : hero, maison, entrees, reserver, faq, contact"];
