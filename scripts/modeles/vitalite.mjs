// Modèle « Vitalité » (29 nov. 2026) : maquettes de marques de santé et de compléments de Jean (portrait souriant en grand,
// titre court, cartes à fond photo avec légendes ; titre centré avec petites vignettes rondes dans la phrase ; deux grandes
// cartes avec repères ; produits en cartes grises ; bannière finale). Textes originaux, aucune marque reprise, aucun
// chiffre, avis ou allégation de santé inventés.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Vitalité";
export const slugBase = "vitalite";
export const metier = "Marque de bien-être et compléments";
const G = "#F2F2F0", N = "#1C1C1A", T = "'Inter', sans-serif";
export const design = {
  mode: "light", style: "Laboratoire doux", source: "bibliotheque",
  polices: { titres: "Inter", texte: "Inter" },
  couleurs: { background: "#FFFFFF", foreground: N, primary: N, on_primary: "#FFFFFF", card: G, muted: G, border: "#E4E4E0", muted_foreground: "#66665F", accent: "#2F4B3A", secondary: G, ring: N, on_accent: "#FFFFFF" },
};
const P = "clean wellness photography, soft natural light, high detail, no text, no logo, no brand name, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1100 }, prompt: `A joyful woman with curly brown hair smiling and looking up, holding a small beige capsule between her fingers, bright neutral background, ${P}.` },
  { id: "IMG_2", pour: "systeme", taille: "portrait_4_3", prompt: `Minimal still life of a glass jar with capsules and glass shapes on a grey shelf, ${P}.` },
  { id: "IMG_3", pour: "systeme", taille: "portrait_4_3", prompt: `Close-up of transparent golden gel capsules and bubbles, soft green tones, ${P}.` },
  { id: "IMG_4", pour: "systeme", taille: "portrait_4_3", prompt: `Portrait of a calm mature woman with smooth skin, soft light, ${P}.` },
  { id: "IMG_5", pour: "systeme", taille: "portrait_4_3", prompt: `Green seaweed ribbons floating in light, soft focus, ${P}.` },
  { id: "IMG_6", pour: "approche", taille: "landscape_4_3", prompt: `Three translucent amber and cream capsules leaning on each other on a pale grey surface, ${P}.` },
  { id: "IMG_7", pour: "approche", taille: "landscape_4_3", prompt: `Close-up of a person's shoulder adjusting a white sports tank top after a workout, warm skin tones, ${P}.` },
  { id: "IMG_8", pour: "produits", detourer: true, taille: "square_hd", prompt: `A dark green supplement bottle with a plain label without text, isolated on plain white background, ${P}.` },
  { id: "IMG_9", pour: "produits", detourer: true, taille: "square_hd", prompt: `A white supplement jar with a green lid and plain label without text, isolated on plain white background, ${P}.` },
  { id: "IMG_10", pour: "produits", detourer: true, taille: "square_hd", prompt: `A clear glass bottle of green capsules with a dark lid and plain label without text, isolated on plain white background, ${P}.` },
];
export const nav = [{ mot: "Boutique", ancre: "produits" }, { mot: "Notre approche", ancre: "approche" }, { mot: "À propos", ancre: "systeme" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Inter:wght@300;400;500", surPhoto: true, texte: "#fff", police: T, taille: 10.5,
    logo: `<span style="font-family:${T};font-weight:500;font-size:14px">vitalité</span>`, liens: [["Boutique", "produits"], ["Notre approche", "approche"], ["À propos", "systeme"], ["Contact", "contact"]],
    extraCss: "header.nav .wrap { max-width: 560px; margin-top: 16px; padding: 4px 16px; border-radius: 10px; background: rgb(255 255 255 / .18); backdrop-filter: blur(8px); }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif vi-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(500px, 50vw, 680px) !important; margin: 0 clamp(16px, 4vw, 60px); border-radius: 14px; padding: 0 24px clamp(40px, 5vw, 60px) !important; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, transparent 55%, rgb(0 0 0 / .35)); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.05; color: #fff !important; -webkit-text-fill-color: #fff; } #hero p { margin: 10px 0 0; font-size: 9.5px; letter-spacing: .08em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
  </style>
  <img src="IMG_1" alt="Une femme souriante tient une gélule">
  <h1>Prendre soin de soi,<br>sur la durée.</h1><p>● Découvrir notre approche</p>
</section>` },
  { id: "systeme", html: `<section id="systeme" class="section vi-sy" aria-labelledby="sy-h">
  <style>
    #systeme { padding: clamp(50px, 6vw, 80px) clamp(16px, 4vw, 60px) !important; background: #fff !important; }
    #systeme h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(22px, 2.2vw, 30px); color: ${N}; } #systeme .vi-in { margin: 6px 0 0; max-width: 300px; font-size: 11px; color: #66665F; }
    #systeme .vi-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 24px; } #systeme article { position: relative; overflow: hidden; border-radius: 8px; } #systeme img { width: 100%; aspect-ratio: 3 / 3.6; object-fit: cover; display: block; }
    #systeme small { position: absolute; left: 10px; top: 10px; padding: 3px 6px; border-radius: 3px; background: rgb(255 255 255 / .3); font-size: 8px; text-transform: uppercase; color: #fff; } #systeme h3 { position: absolute; left: 10px; right: 10px; bottom: 26px; margin: 0; font-size: 13px; font-weight: 400; color: #fff; } #systeme article p { position: absolute; left: 10px; right: 10px; bottom: 8px; margin: 0; font-size: 9px; color: #fff; }
    #systeme .vi-titre { margin: clamp(60px, 7vw, 90px) auto 0; max-width: 520px; text-align: center; font-family: ${T}; font-weight: 400; font-size: clamp(22px, 2.4vw, 30px); line-height: 1.3; color: ${N}; } #systeme .vi-titre i { display: inline-block; width: 26px; height: 26px; vertical-align: middle; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #DCE6C8, #6F8B5A); }
    @media (max-width: 767px) { #systeme .vi-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 id="sy-h">Une routine quotidienne, appliquée avec soin</h2><p class="vi-in">Des compléments pensés pour accompagner les besoins du corps au quotidien.</p>
  <div class="vi-g">
    <article><img src="IMG_2" alt=""><small>Énergie</small><h3>Énergie au quotidien</h3><p>Pour garder le rythme toute la journée.</p></article>
    <article><img src="IMG_3" alt=""><small>Équilibre</small><h3>Gestion du stress</h3><p>Pour accompagner les journées chargées.</p></article>
    <article><img src="IMG_4" alt=""><small>Peau</small><h3>Peau et cheveux</h3><p>Pour une routine beauté de l'intérieur.</p></article>
    <article><img src="IMG_5" alt=""><small>Naturel</small><h3>Défenses naturelles</h3><p>Pour traverser les saisons sereinement.</p></article>
  </div>
  <p class="vi-titre">Une approche globale <i aria-hidden="true"></i> des compléments, pensée <i aria-hidden="true"></i> pour la régularité, pas l'excès.</p>
</section>` },
  { id: "approche", html: `<section id="approche" class="section vi-ap" aria-label="Notre approche">
  <style>
    #approche { padding: 0 clamp(16px, 4vw, 60px) clamp(60px, 7vw, 90px) !important; background: #fff !important; } #approche .vi-g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    #approche article { position: relative; overflow: hidden; border-radius: 8px; } #approche img { width: 100%; aspect-ratio: 16 / 10.5; object-fit: cover; display: block; } #approche h3 { position: absolute; left: 16px; top: 16px; margin: 0; max-width: 240px; font-size: 18px; font-weight: 400; line-height: 1.1; color: #fff; } #approche p { position: absolute; left: 16px; top: 62px; margin: 0; max-width: 220px; font-size: 9.5px; color: #fff; }
    @media (max-width: 767px) { #approche .vi-g { grid-template-columns: 1fr; } }
  </style>
  <div class="vi-g"><article><img src="IMG_6" alt="Trois gélules"><h3>Une approche complète</h3><p>Des formules pensées pour soutenir le corps au quotidien.</p></article><article><img src="IMG_7" alt="Une épaule après le sport"><h3>Récupération et vitalité</h3><p>Pour accompagner l'effort et le repos.</p></article></div>
</section>` },
  { id: "produits", html: `<section id="produits" class="section vi-pr" aria-labelledby="pr-h">
  <style>
    #produits { padding: clamp(50px, 6vw, 80px) clamp(16px, 4vw, 60px) !important; background: ${G} !important; } #produits .vi-t { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: 14px; }
    #produits h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(22px, 2.2vw, 30px); line-height: 1.1; color: ${N}; } #produits .vi-t a { font-size: 9px; text-transform: uppercase; color: ${N}; text-decoration: none; }
    #produits .vi-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 24px; } #produits article { padding: 16px; border-radius: 6px; background: #E8E8E5; } #produits small { padding: 2px 6px; border-radius: 3px; background: #D6D6D2; font-size: 8px; text-transform: uppercase; color: #66665F; }
    #produits img { display: block; width: 70%; margin: 10px auto; aspect-ratio: 1 / 1; object-fit: contain; } #produits h3 { margin: 0; font-size: 12px; font-weight: 500; color: ${N}; } #produits p { margin: 2px 0 0; font-size: 10px; color: #66665F; } #produits b { display: block; margin-top: 4px; font-size: 11px; font-weight: 500; color: ${N}; }
    @media (max-width: 767px) { #produits .vi-g { grid-template-columns: 1fr; } }
  </style>
  <div class="vi-t"><h2 id="pr-h">Pensés pour<br>chaque moment</h2><a href="#contact">Toute la boutique ●</a></div>
  <div class="vi-g">
    <article><small>Le plus choisi</small><img src="IMG_8" alt="Un flacon vert"><h3>Mosaïque</h3><p>Complexe peau et cheveux</p><b>29,90 €</b></article>
    <article><small>Nouveau</small><img src="IMG_9" alt="Un pot blanc"><h3>Récupération</h3><p>Après l'effort</p><b>24,90 €</b></article>
    <article><small>Essentiel</small><img src="IMG_10" alt="Un flacon de gélules vertes"><h3>Base</h3><p>Routine du quotidien</p><b>19,90 €</b></article>
  </div>
</section>` },
  pied({ nom: "Vitalité", titre: "Il est temps de prendre soin de vous", texte: "Une routine simple, des produits choisis avec soin. Demandez conseil à votre médecin en cas de doute.", bouton: "Découvrir la boutique", email: "bonjour@vitalite.fr", fond: "#2F3A33", couleur: "#fff", police: T, align: "left",
    boutonStyle: "padding: 10px 20px; border-radius: 6px; background: #fff; color: #1C1C1A; font-size: 12px;" }),
];
export const journal = ["Plan : hero, systeme, approche, produits, contact"];
