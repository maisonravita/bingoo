// Modèle « Moustache » (29 nov. 2026) : maquette de barbier de Jean (fond quasi noir, mot géant en filigrane, portrait
// détouré d'un barbu à lunettes, bouton orange, grille de produits sur cartes sombres, « à propos » avec portrait,
// articles). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Moustache";
export const slugBase = "moustache";
export const metier = "Barbier et boutique";
const N = "#0E0806", O = "#FF7A00", C = "#F3E6D8", T = "'DM Sans', sans-serif";
export const design = {
  mode: "dark", style: "Nuit et cuivre", source: "bibliotheque",
  polices: { titres: "DM Sans", texte: "DM Sans" },
  couleurs: { background: N, foreground: C, primary: O, on_primary: "#FFFFFF", card: "#17100C", muted: "#1E1511", border: "#2B201A", muted_foreground: "#A8978A", accent: O, secondary: "#1E1511", ring: O, on_accent: "#FFFFFF" },
};
const P = "dark moody studio photography, warm rim light, black background, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", detourer: true, taille: "portrait_4_3", prompt: `Portrait of a cheerful bald man with a big ginger beard, handlebar moustache and round glasses, wearing a dark jacket, isolated on plain white background, studio photo, high detail, no text.` },
  { id: "IMG_2", pour: "produits", detourer: true, taille: "square_hd", prompt: `A pair of copper rose-gold barber scissors, isolated on plain white background, product photo, no text.` },
  { id: "IMG_3", pour: "produits", detourer: true, taille: "square_hd", prompt: `An open round tin of hair pomade with a wooden lid beside it, isolated on plain white background, product photo, no text, no logo.` },
  { id: "IMG_4", pour: "produits", detourer: true, taille: "square_hd", prompt: `A black quilted leather barber tool case with scissors, isolated on plain white background, product photo, no text.` },
  { id: "IMG_5", pour: "produits", detourer: true, taille: "square_hd", prompt: `A wooden beard brush and a small amber glass beard oil bottle without label, isolated on plain white background, product photo, no text.` },
  { id: "IMG_6", pour: "apropos", taille: "portrait_4_3", prompt: `Dark moody portrait of a bearded tattooed man with rings on his fingers touching his long beard, wearing a black hat, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Boutique", ancre: "produits" }, { mot: "À propos", ancre: "apropos" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600", fond: N, texte: C, police: T, taille: 14,
    logo: `<span style="font-family:${T};font-weight:600;font-size:22px">Moustache</span>`, liens: [["Accueil", "hero"], ["Boutique", "produits"], ["À propos", "apropos"], ["Contact", "contact"]],
    bouton: ["Réserver", "contact"], boutonStyle: `padding: 9px 18px; background: ${O}; color: #fff; font-size: 13px; text-decoration: none;`, extraCss: `header.nav .nav__item:first-child .nav__link { color: ${O} !important; }` }),
  { id: "hero", html: `<section id="hero" class="hero s-clair mo-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; height: clamp(480px, 46vw, 620px) !important; padding: 0 clamp(24px, 10vw, 160px) !important; background: ${N} !important; display: flex; align-items: center; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero .mo-fond { position: absolute; left: 4%; top: 22%; font-family: ${T}; font-weight: 600; font-size: clamp(90px, 15vw, 220px); line-height: 1; white-space: nowrap; color: rgb(255 255 255 / .04); }
    #hero img { position: absolute; right: 12%; bottom: 0; height: 96%; width: auto; object-fit: contain; -webkit-mask: linear-gradient(180deg, #000 75%, transparent); mask: linear-gradient(180deg, #000 75%, transparent); }
    #hero .mo-t { position: relative; z-index: 2; } #hero small { font-size: clamp(18px, 1.8vw, 24px); color: ${C}; }
    #hero h1 { margin: 6px 0 0; font-family: ${T}; font-weight: 600; font-size: clamp(42px, 5vw, 68px); line-height: 1; color: ${C} !important; -webkit-text-fill-color: ${C}; }
    #hero a { display: inline-block; margin-top: 26px; padding: 11px 22px; background: ${O}; color: #fff !important; font-size: 14px; text-decoration: none; }
    @media (max-width: 767px) { #hero img { right: -10%; opacity: .5; } }
  </style>
  <span class="mo-fond" aria-hidden="true">Barbier</span>
  <img src="IMG_1" alt="Un homme barbu souriant à lunettes">
  <div class="mo-t"><small>Bienvenue chez</small><h1>Moustache</h1><a href="#contact">Réserver</a></div>
</section>` },
  { id: "produits", html: `<section id="produits" class="section mo-pr" aria-labelledby="pr-h">
  <style>
    #produits { padding: clamp(70px, 8vw, 100px) clamp(24px, 10vw, 160px) !important; background: ${N} !important; color: ${C}; }
    #produits .mo-t { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: 14px; padding-bottom: 14px; border-bottom: 1px solid #2B201A; }
    #produits h2 { margin: 0; font-family: ${T}; font-weight: 500; font-size: clamp(30px, 3vw, 40px); color: ${C}; } #produits .mo-t span { font-size: 13px; color: #A8978A; } #produits .mo-t span b { color: ${O}; font-weight: 500; }
    #produits .mo-g { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 30px; } #produits article { padding: 22px 16px 26px; border-left: 1px solid #2B201A; border-top: 1px solid #2B201A; text-align: center; }
    #produits img { width: 76%; aspect-ratio: 1 / 1; object-fit: contain; } #produits h3 { margin: 16px 0 0; font-size: 14px; font-weight: 500; color: ${C}; } #produits p { margin: 4px 0 0; font-size: 13px; color: ${O}; }
    #produits .mo-bt { display: table; margin: 34px auto 0; padding: 10px 22px; background: ${O}; color: #fff; font-size: 14px; text-decoration: none; }
    @media (max-width: 767px) { #produits .mo-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="mo-t"><h2 id="pr-h">Les préférés des clients</h2><span><b>Populaires</b> · Nouveautés · Meilleures ventes</span></div>
  <div class="mo-g">
    <article><img src="IMG_2" alt="Des ciseaux de barbier cuivrés"><h3>Ciseaux cuivrés</h3><p>40,00 €</p></article>
    <article><img src="IMG_3" alt="Une boîte de pommade coiffante"><h3>Pommade coiffante</h3><p>18,00 €</p></article>
    <article><img src="IMG_4" alt="Une trousse de barbier"><h3>Trousse en cuir</h3><p>45,00 €</p></article>
    <article><img src="IMG_5" alt="Une brosse et une huile à barbe"><h3>Kit barbe</h3><p>32,00 €</p></article>
  </div>
  <a class="mo-bt" href="#contact">Voir la boutique</a>
</section>` },
  { id: "apropos", html: `<section id="apropos" class="section mo-ap" aria-labelledby="ap-h">
  <style>
    #apropos { padding: 0 clamp(24px, 10vw, 160px) clamp(80px, 9vw, 120px) !important; background: ${N} !important; }
    #apropos .mo-g { display: grid; grid-template-columns: 1fr 1fr; background: #140C08; } #apropos img { width: 100%; height: 100%; min-height: 420px; object-fit: cover; }
    #apropos .mo-t { display: flex; flex-direction: column; justify-content: center; padding: clamp(30px, 5vw, 60px); }
    #apropos h2 { margin: 0; font-family: ${T}; font-weight: 500; font-size: clamp(30px, 3vw, 42px); color: ${C}; } #apropos p { margin: 18px 0 0; font-size: 14px; line-height: 1.7; color: #A8978A; }
    #apropos a { align-self: flex-start; margin-top: 24px; padding: 11px 22px; background: ${O}; color: #fff; font-size: 14px; text-decoration: none; }
    @media (max-width: 767px) { #apropos .mo-g { grid-template-columns: 1fr; } }
  </style>
  <div class="mo-g"><img src="IMG_6" alt="Un homme barbu tatoué"><div class="mo-t"><h2 id="ap-h">À propos de nous</h2><p>Un salon de barbier où l'on vient pour la coupe, la barbe et la discussion. Chaque client repart avec un style net et les bons conseils pour l'entretenir.</p><p>Nos produits de soin sont choisis et testés au salon, avant d'être proposés à la boutique.</p><a href="#contact">Prendre rendez-vous</a></div></div>
</section>` },
  pied({ nom: "Moustache", titre: "Contactez-nous.", texte: "Une question, un rendez-vous ou un produit à mettre de côté ? Écrivez-nous.", bouton: "Nous écrire →", email: "bonjour@moustache.fr", fond: N, couleur: C, police: T, align: "left",
    boutonStyle: `padding: 11px 24px; border-radius: 999px; background: ${O}; color: #fff; font-size: 14px;`, extraCss: `#contact h2 { font-weight: 500; }` }),
];
export const journal = ["Plan : hero, produits, apropos, contact"];
