// Modèle « Arôme » (29 nov. 2026) : maquette de café de Jean (premier écran sombre d'un barista au comptoir, titre à
// empattements blanc, bouton doré ; trois cartes vitrées qui chevauchent la photo ; six spécialités en grille ; mosaïque
// de photos). Textes originaux, aucune marque reprise. Photos du modèle seulement.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Arôme";
export const slugBase = "arome";
export const metier = "Café torréfacteur";
const B = "#2A1C14", G = "#C99A55", C = "#FBF3EA", T = "'Libre Caslon Text', serif";
export const design = {
  mode: "light", style: "Café crème", source: "bibliotheque",
  polices: { titres: "Libre Caslon Text", texte: "Inter" },
  couleurs: { background: C, foreground: "#1F1712", primary: G, on_primary: "#1F1712", card: "#FFFFFF", muted: "#F3E7D9", border: "#E8D8C4", muted_foreground: "#5E4E42", accent: G, secondary: "#7A4A2A", ring: B, on_accent: "#1F1712" },
};
const P = "cafe photography, warm cozy light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A barista in a white shirt and dark apron pouring steamed milk into a cup at a wooden counter with an espresso machine, cozy dark cafe with pendant lamps and a chalkboard menu without readable text, ${P}.` },
  { id: "IMG_2", pour: "specialites", taille: "landscape_4_3", prompt: `An espresso machine pouring a shot into a small cup, close-up, ${P}.` },
  { id: "IMG_3", pour: "specialites", taille: "landscape_4_3", prompt: `Two golden flaky croissants on a wooden board, ${P}.` },
  { id: "IMG_4", pour: "specialites", taille: "landscape_4_3", prompt: `A breakfast plate with fried egg, toast, bacon and tomatoes next to a cup of coffee, ${P}.` },
  { id: "IMG_5", pour: "specialites", taille: "landscape_4_3", prompt: `A tall glass of iced cold brew coffee with ice cubes on a wooden table, bokeh lights, ${P}.` },
  { id: "IMG_6", pour: "specialites", taille: "landscape_4_3", prompt: `A slice of layered chocolate mousse cake with whipped cream on a white plate, ${P}.` },
  { id: "IMG_7", pour: "specialites", taille: "landscape_4_3", prompt: `Roasted coffee beans spilling out of a burlap sack, ${P}.` },
];
export const nav = [{ mot: "Café", ancre: "cartes" }, { mot: "Pâtisseries", ancre: "specialites" }, { mot: "La carte", ancre: "specialites" }, { mot: "Nous trouver", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Libre+Caslon+Text:wght@400;700&family=Inter:wght@400;500", surPhoto: true, texte: "#fff", police: "Inter", taille: 15,
    logo: `<svg width="40" height="44" viewBox="0 0 40 44" aria-hidden="true"><path d="M6 22h22v8a10 10 0 0 1-10 10h-2A10 10 0 0 1 6 30Zm22 3h3a4 4 0 0 1 0 8h-3M16 4c3 3-3 6 0 9M21 2c3 3-3 6 0 9" fill="none" stroke="${G}" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    liens: [["Café", "cartes"], ["Pâtisseries", "specialites"], ["La carte", "specialites"], ["Nous trouver", "contact"]], bouton: ["Commander", "contact"],
    boutonStyle: `padding: 9px 16px; border: 1px solid ${G}; border-radius: 4px; color: ${G}; font-size: 15px; text-decoration: none;`, extraCss: "header.nav .nav__links { justify-content: flex-end; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ar-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(600px, 62vw, 820px) !important; padding: 0 clamp(24px, 10vw, 130px) !important; display: flex; align-items: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgb(20 12 6 / .75), rgb(20 12 6 / .2) 65%); }
    #hero .ar-t { max-width: 520px; margin-top: -80px; } #hero h1 { margin: 0; font-family: ${T}; font-weight: 700; font-size: clamp(42px, 5vw, 70px); line-height: 1.08; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 18px 0 0; font-size: 17px; line-height: 1.5; color: rgb(255 255 255 / .92) !important; -webkit-text-fill-color: rgb(255 255 255 / .92); }
    #hero a { display: inline-block; margin-top: 26px; padding: 12px 20px; border-radius: 4px; background: ${G}; color: #1F1712 !important; font-size: 16px; font-weight: 500; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un barista verse du lait dans une tasse">
  <div class="ar-t"><h1>Un bon café, un moment à soi</h1><p>Café de spécialité, boissons faites à la main, viennoiseries du jour et l'ambiance chaleureuse d'un vrai café de quartier.</p><a href="#specialites">Voir la carte</a></div>
</section>` },
  { id: "cartes", html: `<section id="cartes" class="section ar-ca" aria-label="Ce que nous proposons">
  <style>
    #cartes { position: relative; z-index: 2; padding: 0 clamp(24px, 10vw, 130px) !important; margin-top: -120px; background: transparent !important; }
    #cartes .ar-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
    #cartes article { padding: 26px; border: 1px solid rgb(255 255 255 / .5); border-radius: 12px; background: linear-gradient(180deg, rgb(90 70 55 / .55) 0, rgb(251 243 234 / .97) 34%); backdrop-filter: blur(8px); box-shadow: 0 20px 40px -24px rgb(40 20 10 / .5); }
    #cartes svg { width: 54px; height: 54px; } #cartes h3 { margin: 20px 0 0; font-size: 23px; font-weight: 500; color: #1F1712; } #cartes p { margin: 10px 0 0; font-size: 15px; line-height: 1.45; color: #3E3028; } #cartes a { display: inline-block; margin-top: 18px; padding-bottom: 2px; border-bottom: 2px solid ${G}; color: #7A4A2A; font-size: 15px; text-decoration: none; }
    @media (max-width: 767px) { #cartes .ar-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ar-g">
    <article><svg viewBox="0 0 54 54" aria-hidden="true"><path d="M10 26h28v6a12 12 0 0 1-12 12h-4A12 12 0 0 1 10 32Zm28 3h4a5 5 0 0 1 0 10h-4M8 48h34M22 8c3 3-3 7 0 11" fill="none" stroke="${G}" stroke-width="2"/></svg><h3>Café de spécialité</h3><p>Expresso, filtre et boissons faites à la main, pour les amateurs de café.</p><a href="#specialites">En savoir plus</a></article>
    <article><svg viewBox="0 0 54 54" aria-hidden="true"><path d="M8 34c6-16 32-16 38 0-6 4-10 5-19 5S14 38 8 34Zm10-8 4 10m8-11-1 12m10-9-4 9" fill="none" stroke="${G}" stroke-width="2"/></svg><h3>Viennoiseries du jour</h3><p>Croissants, brioches et gâteaux, cuits chaque matin.</p><a href="#specialites">En savoir plus</a></article>
    <article><svg viewBox="0 0 54 54" aria-hidden="true"><path d="M12 10h30L27 28Zm15 18v16m-8 0h16M36 12a6 6 0 1 1 6 6" fill="none" stroke="${G}" stroke-width="2"/></svg><h3>Boissons maison</h3><p>Thés, chocolats chauds et boissons fraîches préparés minute.</p><a href="#specialites">En savoir plus</a></article>
  </div>
</section>` },
  { id: "specialites", html: `<section id="specialites" class="section ar-sp" aria-labelledby="sp-h">
  <style>
    #specialites { padding: clamp(80px, 9vw, 110px) clamp(24px, 10vw, 130px) !important; background: ${C} !important; }
    #specialites h2 { margin: 0; text-align: center; font-size: clamp(32px, 3.2vw, 42px); font-weight: 500; color: #1F1712; }
    #specialites .ar-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px 28px; margin-top: 40px; } #specialites img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 8px; }
    #specialites h3 { margin: 14px 0 0; font-size: 24px; font-weight: 500; color: #1F1712; } #specialites p { margin: 6px 0 0; font-size: 15px; line-height: 1.45; color: #3E3028; }
    @media (max-width: 767px) { #specialites .ar-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="sp-h">Nos spécialités</h2>
  <div class="ar-g">
    <article><img src="IMG_2" alt="Un expresso qui coule"><h3>Le bar à expresso</h3><p>Expresso, cappuccino et latte, préparés avec soin.</p></article>
    <article><img src="IMG_3" alt="Des croissants"><h3>Viennoiseries fraîches</h3><p>Croissants et pains au chocolat sortis du four le matin.</p></article>
    <article><img src="IMG_4" alt="Une assiette de petit-déjeuner"><h3>Petit-déjeuner</h3><p>Œufs, pain grillé et café, servis jusqu'à 11 h 30.</p></article>
    <article><img src="IMG_5" alt="Un café glacé"><h3>Café froid</h3><p>Infusé à froid pendant douze heures, doux et rafraîchissant.</p></article>
    <article><img src="IMG_6" alt="Une part de gâteau au chocolat"><h3>Desserts du jour</h3><p>Gâteaux et tartes faits maison, à changer chaque semaine.</p></article>
    <article><img src="IMG_7" alt="Des grains de café torréfiés"><h3>Cafés en grains</h3><p>Nos cafés torréfiés, à emporter pour la maison.</p></article>
  </div>
</section>` },
  pied({ nom: "Arôme", titre: "Passez nous voir", texte: "Ouvert tous les jours dès 7 h 30. Sur place ou à emporter.", bouton: "Commander en ligne", email: "bonjour@arome.fr", fond: B, couleur: C, police: T,
    boutonStyle: `padding: 12px 22px; border-radius: 4px; background: ${G}; color: #1F1712; font-size: 15px;` }),
];
export const journal = ["Plan : hero, cartes, specialites, contact"];
