// Modèle « Rivage » (29 nov. 2026) : maquette d'agence de voyages locale de Jean (photo de falaises vertes et d'océan dans
// une carte arrondie avec mot géant, deux boutons ; « pourquoi nous » avec trois cartes à icône ; destinations en cartes
// photo avec prix ; formules ; étapes). Textes originaux, aucune marque reprise, aucun chiffre ni avis inventé.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Rivage";
export const slugBase = "rivage";
export const metier = "Agence de voyages locale";
const N = "#1F2A44", G = "#8C9AB3", T = "'Lexend', sans-serif";
export const design = {
  mode: "light", style: "Falaises et océan", source: "bibliotheque",
  polices: { titres: "Lexend", texte: "Lexend" },
  couleurs: { background: "#FFFFFF", foreground: N, primary: N, on_primary: "#FFFFFF", card: "#EDEEF2", muted: "#EDEEF2", border: "#DADDE5", muted_foreground: "#5A6478", accent: G, secondary: "#EDEEF2", ring: N, on_accent: "#FFFFFF" },
};
const P = "travel photography, vivid natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1000 }, prompt: `Bright green grassy cliffs with small houses and a lighthouse above a deep blue ocean bay, sunny day, ${P}.` },
  { id: "IMG_2", pour: "destinations", taille: "portrait_4_3", prompt: `A turquoise lagoon surrounded by tall limestone cliffs with small boats, ${P}.` },
  { id: "IMG_3", pour: "destinations", taille: "portrait_4_3", prompt: `A colorful hillside town with houses stacked on a mountain slope, ${P}.` },
  { id: "IMG_4", pour: "destinations", taille: "portrait_4_3", prompt: `A white sand beach with palm trees and turquoise water, ${P}.` },
  { id: "IMG_5", pour: "destinations", taille: "portrait_4_3", prompt: `A historic cobblestone street with old colonial houses with wooden balconies, ${P}.` },
  { id: "IMG_6", pour: "formules", taille: "portrait_4_3", prompt: `An outrigger boat moored in a green island lagoon, ${P}.` },
  { id: "IMG_7", pour: "formules", taille: "portrait_4_3", prompt: `A misty pine-covered mountain town with wooden houses, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Destinations", ancre: "destinations" }, { mot: "Formules", ancre: "formules" }, { mot: "À propos", ancre: "pourquoi" }];
export const sections = [
  barre({ fonts: "family=Lexend:wght@300;400;600;800", fond: "#fff", texte: N, police: T, taille: 10.5,
    logo: `<span style="font-family:${T};font-weight:800;font-size:22px;letter-spacing:.04em">RIVAGE</span>`, liens: [["Accueil", "hero"], ["Destinations", "destinations"], ["Formules", "formules"], ["À propos", "pourquoi"]], bouton: ["Réserver", "contact"],
    boutonStyle: `padding: 7px 14px; border-radius: 999px; background: ${N}; color: #fff; font-size: 10.5px; text-decoration: none;`, extraCss: "header.nav .nav__links { justify-content: flex-start; padding-left: 20px; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ri-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(420px, 42vw, 560px) !important; margin: 0 clamp(16px, 2vw, 24px); border-radius: 22px; padding: 0 clamp(24px, 10vw, 140px) !important; display: flex; flex-direction: column; justify-content: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(0 0 0 / .12); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 800; font-size: clamp(90px, 14vw, 190px); line-height: .9; letter-spacing: -.02em; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 10px 0 0; max-width: 480px; font-size: 12px; color: #fff !important; -webkit-text-fill-color: #fff; } #hero .ri-bts { display: flex; gap: 10px; margin-top: 16px; } #hero .ri-bts a { padding: 6px 14px; border: 1.5px solid #fff; border-radius: 999px; color: #fff !important; font-size: 10.5px; text-decoration: none; } #hero .ri-bts a:first-child { background: #fff; color: ${N} !important; }
  </style>
  <img src="IMG_1" alt="Des falaises vertes au-dessus de l'océan">
  <h1>Partez</h1><p>Des destinations magnifiques, des circuits préparés avec soin et des conseils locaux, tout au même endroit.</p><div class="ri-bts"><a href="#formules">Préparer mon voyage</a><a href="#destinations">Voir les destinations</a></div>
</section>` },
  { id: "pourquoi", html: `<section id="pourquoi" class="section ri-po" aria-labelledby="po-h">
  <style>
    #pourquoi { padding: clamp(60px, 7vw, 90px) clamp(24px, 10vw, 140px) !important; background: #fff !important; } #pourquoi .ri-g { display: grid; grid-template-columns: 1.3fr 1fr; gap: 40px; }
    #pourquoi h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(20px, 2vw, 26px); line-height: 1.2; color: ${N}; } #pourquoi .ri-g > div > p { margin: 14px 0 0; max-width: 440px; font-size: 11.5px; line-height: 1.5; color: ${N}; }
    #pourquoi ul { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; } #pourquoi li { display: grid; grid-template-columns: 62px 1fr; gap: 14px; padding: 14px; border-radius: 10px; background: ${G}; color: #fff; } #pourquoi li span { display: grid; place-items: center; border-radius: 8px; background: rgb(255 255 255 / .9); font-size: 26px; color: ${N}; } #pourquoi b { font-size: 12.5px; font-weight: 600; } #pourquoi li p { margin: 6px 0 0; font-size: 10px; line-height: 1.5; }
    @media (max-width: 767px) { #pourquoi .ri-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ri-g"><div><h2 id="po-h">Pourquoi tant de voyageurs<br>partent avec Rivage</h2><p>Plages préservées, villes chargées d'histoire, montagnes fraîches : nous rendons votre voyage plus simple, plus sûr et plus riche, avec des itinéraires préparés par des gens d'ici et une assistance avant, pendant et après le séjour.</p></div>
    <ul><li><span aria-hidden="true">▥</span><div><b>Savoir-faire local</b><p>Des guides d'ici qui créent des expériences qu'on ne trouve pas dans les circuits habituels.</p></div></li><li><span aria-hidden="true">▦</span><div><b>Tout réservé au même endroit</b><p>Transport, hébergement et visites : simple, rapide et sans mauvaise surprise.</p></div></li><li><span aria-hidden="true">◡</span><div><b>Assistance 7 j/7</b><p>Une personne pour vous répondre, avant, pendant ou après votre voyage.</p></div></li></ul></div>
</section>` },
  { id: "destinations", html: `<section id="destinations" class="section ri-de" aria-labelledby="de-h">
  <style>
    #destinations { padding: clamp(40px, 5vw, 60px) clamp(24px, 10vw, 140px) !important; margin: 0 clamp(16px, 4vw, 60px); border-radius: 22px; background: #EDEEF2 !important; }
    #destinations .ri-t { display: flex; justify-content: space-between; align-items: start; gap: 20px; flex-wrap: wrap; } #destinations h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(20px, 2vw, 26px); color: ${N}; } #destinations .ri-t p { margin: 0; max-width: 300px; font-size: 11px; color: ${N}; }
    #destinations .ri-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 24px; } #destinations article { position: relative; overflow: hidden; border-radius: 10px; } #destinations img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; display: block; }
    #destinations small { position: absolute; right: 8px; top: 8px; padding: 3px 8px; border-radius: 999px; background: rgb(255 255 255 / .3); font-size: 8.5px; color: #fff; } #destinations h3 { position: absolute; left: 10px; bottom: 28px; margin: 0; font-size: 14px; font-weight: 600; color: #fff; } #destinations article p { position: absolute; left: 10px; bottom: 10px; margin: 0; font-size: 9px; color: #fff; }
    @media (max-width: 767px) { #destinations .ri-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="ri-t"><h2 id="de-h">Destinations phares</h2><p>Des îles aux villes de montagne, trouvez votre prochain voyage.</p></div>
  <div class="ri-g">
    <article><img src="IMG_2" alt="Un lagon et des falaises"><small>dès 590 €</small><h3>Le lagon</h3><p>Plages et criques</p></article>
    <article><img src="IMG_3" alt="Une ville colorée à flanc de montagne"><small>dès 390 €</small><h3>La ville haute</h3><p>Escapade en altitude</p></article>
    <article><img src="IMG_4" alt="Une plage de sable blanc"><small>dès 690 €</small><h3>L'île blanche</h3><p>Surf et farniente</p></article>
    <article><img src="IMG_5" alt="Une rue historique"><small>dès 450 €</small><h3>La vieille ville</h3><p>Patrimoine et culture</p></article>
  </div>
</section>` },
  { id: "formules", html: `<section id="formules" class="section ri-fo" aria-labelledby="fo-h">
  <style>
    #formules { padding: clamp(60px, 7vw, 90px) clamp(24px, 10vw, 140px) !important; background: #fff !important; } #formules .ri-g { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 12px; }
    #formules .ri-c { display: flex; flex-direction: column; justify-content: space-between; padding: 22px; border-radius: 12px; background: ${G}; color: #fff; } #formules h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: 20px; color: #fff; } #formules .ri-c p { margin: 8px 0 0; font-size: 10.5px; } #formules .ri-c a { align-self: flex-start; padding: 6px 14px; border-radius: 999px; background: ${N}; color: #fff; font-size: 10px; text-decoration: none; }
    #formules article { position: relative; overflow: hidden; border-radius: 12px; } #formules article img { width: 100%; aspect-ratio: 3 / 3.4; object-fit: cover; display: block; } #formules article h3 { position: absolute; left: 14px; top: 50%; margin: 0; font-size: 14px; color: #fff; } #formules article p { position: absolute; left: 14px; right: 14px; bottom: 12px; margin: 0; font-size: 9.5px; color: #fff; }
    @media (max-width: 767px) { #formules .ri-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ri-g"><div class="ri-c"><div><h2 id="fo-h">Nos formules</h2><p>Accessibles, personnalisables et inoubliables.</p></div><a href="#contact">Toutes les formules</a></div>
    <article><img src="IMG_6" alt="Un bateau dans un lagon"><h3>Tour des îles</h3><p>D'île en île en bateau, plongée et coucher de soleil en mer.</p></article>
    <article><img src="IMG_7" alt="Une ville de montagne dans la brume"><h3>Escapade en altitude</h3><p>Air frais, randonnées faciles, gastronomie et artisanat local.</p></article></div>
</section>` },
  pied({ nom: "Rivage", titre: "Réserver, simple comme 1, 2, 3", texte: "Choisissez votre destination, personnalisez votre voyage, partez l'esprit tranquille.", bouton: "Réserver", email: "bonjour@rivage-voyages.fr", fond: N, couleur: "#fff", police: T,
    boutonStyle: "padding: 10px 24px; border-radius: 999px; background: #fff; color: #1F2A44; font-size: 12px;" }),
];
export const journal = ["Plan : hero, pourquoi, destinations, formules, contact"];
