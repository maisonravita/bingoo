// Modèle « Sommet » (29 nov. 2026) : maquette d'agence de voyages nature de Jean (page posée sur un ciel bleu, sommets
// enneigés, mot géant derrière les montagnes, titre à gauche et formulaire de réservation blanc ; destinations en trois
// cartes photo avec prix et flèches). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Sommet";
export const slugBase = "sommet";
export const metier = "Voyages nature et aventure";
const B = "#0E2C6B", N = "#111827", T = "'Sora', sans-serif";
export const design = {
  mode: "light", style: "Bleu glacier", source: "bibliotheque",
  polices: { titres: "Sora", texte: "Sora" },
  couleurs: { background: "#FFFFFF", foreground: N, primary: N, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F1F4F9", border: "#E2E7EF", muted_foreground: "#5B6475", accent: B, secondary: "#F1F4F9", ring: N, on_accent: "#FFFFFF" },
};
const P = "travel landscape photography, vivid natural colors, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1100 }, prompt: `Majestic snow-capped mountain range under a deep blue sky with light clouds, the lower half of the image showing the peaks, cold blue tones, ${P}.` },
  { id: "IMG_2", pour: "destinations", taille: "portrait_4_3", prompt: `A golden sandstone rock formation in rippled desert dunes under a blue sky with white clouds, ${P}.` },
  { id: "IMG_3b", pour: "destinations", taille: "portrait_4_3", prompt: `A tropical beach with white sand, palm trees and a wooden overwater bungalow on turquoise water, eye-level view, ${P}.` },
  { id: "IMG_4", pour: "destinations", taille: "portrait_4_3", prompt: `A camel caravan walking on red desert dunes at sunset under dramatic orange clouds, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Destinations", ancre: "destinations" }, { mot: "À propos", ancre: "destinations" }, { mot: "Questions", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Sora:wght@400;600;800", surPhoto: true, texte: "#fff", police: T, taille: 11.5,
    logo: `<span style="font-family:${T};font-weight:600;font-size:16px">✈ sommet</span>`, liens: [["Accueil", "hero"], ["Destinations", "destinations"], ["À propos", "destinations"], ["Questions", "contact"]], bouton: ["Réserver ↗", "contact"],
    boutonStyle: "padding: 8px 16px; border: 1px solid #fff; border-radius: 999px; color: #fff; font-size: 11px; text-decoration: none;" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif so-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 52vw, 680px) !important; padding: 0 clamp(24px, 5vw, 60px) !important; background: ${B} !important; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, transparent 55%, rgb(10 30 80 / .85)); }
    #hero .so-mot { position: absolute; left: 0; right: 0; top: 16%; z-index: -1; text-align: center; font-family: ${T}; font-weight: 800; font-size: clamp(110px, 18vw, 240px); line-height: .8; color: #fff; mix-blend-mode: soft-light; opacity: .95; }
    #hero .so-g { position: absolute; left: clamp(24px, 5vw, 60px); right: clamp(24px, 5vw, 60px); bottom: 60px; display: flex; justify-content: space-between; align-items: end; gap: 24px; flex-wrap: wrap; }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 600; font-size: clamp(26px, 2.6vw, 36px); line-height: 1.15; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .so-f { display: flex; gap: 8px; align-items: end; padding: 14px; border-radius: 12px; background: #fff; } #hero .so-f label { font-size: 10px; font-weight: 600; color: ${N}; } #hero .so-f span { display: block; margin-top: 6px; padding: 8px 12px; border-radius: 999px; background: #F1F4F9; font-size: 10px; font-weight: 400; color: #5B6475; }
    #hero .so-f a { padding: 10px 16px; border-radius: 999px; background: ${N}; color: #fff !important; font-size: 10.5px; text-decoration: none; white-space: nowrap; }
    #hero .so-bas { position: absolute; left: clamp(24px, 5vw, 60px); right: clamp(24px, 5vw, 60px); bottom: 16px; display: flex; justify-content: space-between; gap: 20px; font-size: 10px; color: #fff; }
  </style>
  <img src="IMG_1" alt="Des sommets enneigés sous un ciel bleu">
  <span class="so-mot" aria-hidden="true">SOMMET</span>
  <div class="so-g"><h1>Découvrez les merveilles<br>de la nature.</h1><div class="so-f"><label>Destination<span>Où partir ?</span></label><label>Date<span>Choisir</span></label><label>Voyageurs<span>2 personnes</span></label><a href="#contact">Réserver</a></div></div>
  <div class="so-bas"><span>Des centaines de lieux sauvages</span><span>Des paysages préservés, une beauté brute, la nature à l'état pur.</span></div>
</section>` },
  { id: "destinations", html: `<section id="destinations" class="section so-de" aria-labelledby="de-h">
  <style>
    #destinations { padding: clamp(60px, 7vw, 90px) clamp(24px, 7vw, 90px) !important; background: #fff !important; }
    #destinations small { display: inline-block; padding: 5px 12px; border: 1px solid #E2E7EF; border-radius: 999px; font-size: 10px; color: #5B6475; }
    #destinations .so-t { display: flex; justify-content: space-between; align-items: end; gap: 20px; flex-wrap: wrap; } #destinations h2 { margin: 14px 0 0; font-family: ${T}; font-weight: 600; font-size: clamp(26px, 2.6vw, 34px); line-height: 1.15; color: ${N}; }
    #destinations .so-t a { padding: 9px 16px; border: 1px solid ${N}; border-radius: 999px; color: ${N}; font-size: 11px; text-decoration: none; }
    #destinations .so-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 34px; } #destinations article { position: relative; overflow: hidden; border-radius: 14px; } #destinations img { width: 100%; aspect-ratio: 4 / 3.6; object-fit: cover; display: block; }
    #destinations article span { position: absolute; right: 12px; top: 12px; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: #fff; font-size: 12px; } #destinations h3 { position: absolute; left: 14px; bottom: 30px; margin: 0; font-size: 14px; font-weight: 600; color: #fff; } #destinations article p { position: absolute; left: 14px; bottom: 12px; margin: 0; font-size: 11px; color: #fff; }
    @media (max-width: 767px) { #destinations .so-g { grid-template-columns: 1fr; } }
  </style>
  <small>Nos destinations</small>
  <div class="so-t"><h2 id="de-h">Votre voyage vers la destination<br>idéale commence ici</h2><a href="#contact">Toutes les destinations →</a></div>
  <div class="so-g">
    <article><img src="IMG_2" alt="Des dunes et un rocher doré"><span>↗</span><h3>Aube du désert</h3><p>dès 550 € / personne</p></article>
    <article><img src="IMG_3b" alt="Une plage tropicale"><span>↗</span><h3>Île lagon</h3><p>dès 890 € / personne</p></article>
    <article><img src="IMG_4" alt="Une caravane dans les dunes rouges"><span>↗</span><h3>Dunes pourpres</h3><p>dès 620 € / personne</p></article>
  </div>
</section>` },
  pied({ nom: "Sommet", titre: "Prêt à partir ?", texte: "Dites-nous où et quand : nous préparons votre voyage, vols et hébergements compris.", bouton: "Réserver mon voyage", email: "bonjour@sommet-voyages.fr", fond: B, couleur: "#fff", police: T,
    boutonStyle: "padding: 12px 24px; border-radius: 999px; background: #fff; color: #111827; font-size: 12px;" }),
];
export const journal = ["Plan : hero, destinations, contact"];
