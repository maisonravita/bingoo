// Modèle « Mie » (29 nov. 2026) : maquette de pâtisserie de Jean (fond sable, grand titre en grotesque brun, croissant
// géant détouré qui déborde, croquis de croissant, produits en cartes sur bande chocolat, encart biscuits, bandeau
// défilant rouge). Textes originaux, aucune marque reprise. Photos du modèle seulement.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Mie";
export const slugBase = "mie";
export const metier = "Pâtisserie et viennoiserie";
const S = "#EDDFC4", K = "#3F1D12", R = "#B8312F", L = "#F7F1DC", T = "'Inter Tight', sans-serif";
export const design = {
  mode: "light", style: "Sable et chocolat", source: "bibliotheque",
  polices: { titres: "Inter Tight", texte: "Inter Tight" },
  couleurs: { background: S, foreground: K, primary: R, on_primary: "#FFFFFF", card: L, muted: "#E4D3B4", border: "#D9C59F", muted_foreground: "#6A4B3C", accent: R, secondary: K, ring: K, on_accent: "#FFFFFF" },
};
const P = "pastry product photography, warm soft light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", detourer: true, taille: { width: 1600, height: 1000 }, prompt: `Two large flaky golden butter croissants overlapping, extreme close-up, isolated on plain white background, ${P}.` },
  { id: "IMG_2", pour: "produits", detourer: true, taille: "square_hd", prompt: `A stack of round crunchy sesame cookies, isolated on plain white background, ${P}.` },
  { id: "IMG_3", pour: "produits", detourer: true, taille: "square_hd", prompt: `A small fluted tartlet topped with whipped cream and chocolate shavings, isolated on plain white background, ${P}.` },
  { id: "IMG_4", pour: "produits", detourer: true, taille: "square_hd", prompt: `A chocolate cream tart with whipped cream and coconut flakes, isolated on plain white background, ${P}.` },
  { id: "IMG_5", pour: "produits", detourer: true, taille: "square_hd", prompt: `A single golden butter croissant, isolated on plain white background, ${P}.` },
  { id: "IMG_6", pour: "delice", detourer: true, taille: "square_hd", prompt: `A tall stack of chocolate chip cookies with one leaning against it, isolated on plain white background, ${P}.` },
];
export const nav = [{ mot: "Nos douceurs", ancre: "produits" }, { mot: "Le goût", ancre: "delice" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Inter+Tight:wght@400;500;600;700", fond: S, texte: K, police: T, taille: 13,
    logo: `<span style="font-family:${T};font-weight:700;font-size:20px">mie.</span>`, liens: [["Nos douceurs", "produits"], ["Le goût", "delice"], ["Contact", "contact"]],
    bouton: ["↗ Tout voir", "produits"], boutonStyle: `padding: 6px 14px; border-radius: 999px; background: ${R}; color: #fff; font-size: 13px; text-decoration: none;`, extraCss: `header.nav .nav__link { padding: 3px 10px; border-radius: 999px; background: ${L}; }` }),
  { id: "hero", html: `<section id="hero" class="hero s-clair mi-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; padding: clamp(50px, 6vw, 80px) clamp(24px, 6vw, 80px) 0 !important; background: ${S} !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero h1 { position: relative; z-index: 2; margin: 0; max-width: 900px; font-family: ${T}; font-weight: 600; font-size: clamp(48px, 7vw, 100px); line-height: .98; letter-spacing: -.03em; color: ${K} !important; -webkit-text-fill-color: ${K}; }
    #hero .mi-bas { position: relative; display: grid; grid-template-columns: 260px 1fr; align-items: end; min-height: clamp(280px, 30vw, 400px); }
    #hero .mi-bas p { position: relative; z-index: 2; margin: 0 0 80px; font-family: ui-monospace, monospace; font-size: 11px; line-height: 1.5; color: ${K} !important; -webkit-text-fill-color: ${K}; }
    #hero .mi-bas a { position: relative; z-index: 2; display: inline-block; margin-top: 12px; padding: 5px 14px; border-radius: 999px; background: ${R}; color: #fff !important; font-size: 14px; text-decoration: none; }
    #hero .mi-bas img { position: absolute; left: 22%; bottom: -10%; width: 66%; max-height: 120%; object-fit: contain; }
    #hero .mi-croquis { position: absolute; right: 8%; top: 22%; width: 90px; opacity: .8; }
    @media (max-width: 767px) { #hero .mi-bas { grid-template-columns: 1fr; } #hero .mi-bas img { position: relative; left: 0; width: 100%; } }
  </style>
  <h1>Faire sourire, une viennoiserie à la fois</h1>
  <svg class="mi-croquis" viewBox="0 0 100 120" aria-hidden="true"><path d="M20 20c30 5 60 30 70 70M30 15c25 15 45 40 50 75M15 35c20 15 40 45 45 80M40 12c15 20 30 45 30 70" fill="none" stroke="${R}" stroke-width="1.4"/></svg>
  <div class="mi-bas"><div><p>Des recettes au beurre, des farines choisies et des fournées toute la journée, pour un petit-déjeuner qui fait plaisir.</p><a href="#produits">↗ Voir la carte</a></div><img src="IMG_1" alt="Deux croissants dorés"></div>
</section>` },
  { id: "produits", html: `<section id="produits" class="section mi-pr" aria-labelledby="pr-h">
  <style>
    #produits { padding: clamp(60px, 7vw, 90px) clamp(24px, 6vw, 80px) !important; background: ${K} !important; }
    #produits .mi-t { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; } #produits h2 { margin: 0; font-family: ${T}; font-weight: 600; font-size: clamp(32px, 3.6vw, 50px); color: ${L}; }
    #produits .mi-t a { padding: 5px 14px; border-radius: 999px; background: ${L}; color: ${R}; font-size: 14px; text-decoration: none; }
    #produits .mi-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 34px; }
    #produits article { padding: 10px; border: 3px solid ${L}; border-radius: 12px; background: ${L}; } #produits article div { display: grid; place-items: center; aspect-ratio: 1 / 1; border-radius: 8px; background: ${S}; } #produits img { width: 80%; height: 80%; object-fit: contain; }
    #produits h3 { display: flex; justify-content: space-between; margin: 12px 4px 0; font-size: 13px; font-weight: 500; color: ${K}; } #produits b { display: block; margin-top: 10px; padding: 6px; border-radius: 4px; background: #6A5A52; text-align: center; font-size: 10px; letter-spacing: .08em; color: #fff; }
    @media (max-width: 767px) { #produits .mi-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="mi-t"><h2 id="pr-h">Nos douceurs</h2><a href="#contact">↗ Toute la carte</a></div>
  <div class="mi-g">
    <article><div><img src="IMG_2" alt="Des sablés au sésame"></div><h3>Sablés sésame <span>6,00 €</span></h3><b>COMMANDER</b></article>
    <article><div><img src="IMG_3" alt="Une tartelette à la crème"></div><h3>Tartelette crème <span>4,50 €</span></h3><b>COMMANDER</b></article>
    <article><div><img src="IMG_4" alt="Une tarte au chocolat"></div><h3>Tarte chocolat <span>5,20 €</span></h3><b>COMMANDER</b></article>
    <article><div><img src="IMG_5" alt="Un croissant"></div><h3>Croissant au beurre <span>1,40 €</span></h3><b>COMMANDER</b></article>
  </div>
</section>` },
  { id: "delice", html: `<section id="delice" class="section mi-de" aria-labelledby="de-h">
  <style>
    #delice { padding: clamp(70px, 8vw, 100px) clamp(24px, 6vw, 80px) !important; background: ${L} !important; }
    #delice .mi-g { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(24px, 4vw, 60px); align-items: center; }
    #delice .mi-ph { display: grid; place-items: center; aspect-ratio: 1.1 / 1; border-radius: 12px; background: ${S}; } #delice img { width: 78%; height: 78%; object-fit: contain; }
    #delice h2 { margin: 0; font-family: ${T}; font-weight: 600; font-size: clamp(34px, 3.8vw, 52px); line-height: 1.05; color: ${K}; }
    #delice p { margin: 18px 0 0; max-width: 440px; font-family: ui-monospace, monospace; font-size: 12px; line-height: 1.6; color: #4A2E22; }
    #delice a { display: inline-block; margin-top: 22px; padding: 6px 16px; border-radius: 999px; background: ${R}; color: #fff; font-size: 15px; text-decoration: none; }
    #delice .mi-ruban { overflow: hidden; margin: clamp(60px, 7vw, 90px) calc(-1 * clamp(24px, 6vw, 80px)) 0; padding: 14px 0; background: ${R}; color: ${L}; white-space: nowrap; font-family: ${T}; font-weight: 600; font-size: clamp(30px, 4vw, 52px); text-transform: uppercase; }
    @media (max-width: 767px) { #delice .mi-g { grid-template-columns: 1fr; } }
  </style>
  <div class="mi-g"><div class="mi-ph"><img src="IMG_6" alt="Une pile de cookies au chocolat"></div>
    <div><h2 id="de-h">Chaque bouchée, un petit bonheur</h2><p>Des ingrédients simples et de qualité, un beurre généreux et des pépites de chocolat noir : nos biscuits sont cuits chaque matin, en petites quantités.</p><a href="#contact">↗ Commander</a></div></div>
  <div class="mi-ruban" aria-hidden="true">Cookies • Brioches • Gâteaux • Croissants • Tartes • Cookies • Brioches • Gâteaux</div>
</section>` },
  pied({ nom: "Mie", titre: "Pourquoi nos clients reviennent ?", texte: "Parce que tout est fait ici, chaque jour, avec du vrai beurre et beaucoup de patience.", bouton: "Passer commande", email: "bonjour@mie.fr", fond: K, couleur: L, police: T,
    boutonStyle: `padding: 10px 24px; border-radius: 999px; background: ${R}; color: #fff; font-size: 14px;`, extraCss: `#contact h2 { font-weight: 600; }` }),
];
export const journal = ["Plan : hero, produits, delice, contact"];
