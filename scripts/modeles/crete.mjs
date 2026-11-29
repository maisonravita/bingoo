// Modèle « Crête » (29 nov. 2026) : maquette d'excursions au lever du soleil de Jean (volcan au lever du jour dans une
// grande carte arrondie, menu en pilule, titre fin centré, carte vitrée et rangée de photos ; galerie défilante ;
// formules en mosaïque avec prix). Textes originaux, aucune marque reprise, aucun avis inventé.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Crête";
export const slugBase = "crete";
export const metier = "Guide d'excursions et randonnées";
const N = "#1E1E1E", T = "'Urbanist', sans-serif";
export const design = {
  mode: "light", style: "Lever de soleil", source: "bibliotheque",
  polices: { titres: "Urbanist", texte: "Urbanist" },
  couleurs: { background: "#FFFFFF", foreground: N, primary: N, on_primary: "#FFFFFF", card: "#F4F4F2", muted: "#F4F4F2", border: "#E6E6E2", muted_foreground: "#6B6B66", accent: "#E8875A", secondary: "#F4F4F2", ring: N, on_accent: "#FFFFFF" },
};
const P = "adventure travel photography, golden sunrise light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1100 }, prompt: `A volcano at sunrise above a sea of clouds, rugged ridges in the foreground, pink and orange sky, ${P}.` },
  { id: "IMG_2", pour: "hero", taille: "portrait_4_3", prompt: `A rider on a horse near a smoking volcano crater rim, ${P}.` },
  { id: "IMG_3", pour: "hero", taille: "portrait_4_3", prompt: `An off-road jeep on a mountain viewpoint above valleys, ${P}.` },
  { id: "IMG_4", pour: "hero", taille: "portrait_4_3", prompt: `Hikers walking on a narrow green ridge trail in the mountains, ${P}.` },
  { id: "IMG_5", pour: "galerie", taille: "portrait_4_3", prompt: `A couple of hikers with backpacks admiring a mountain view, seen from behind, ${P}.` },
  { id: "IMG_6", pour: "galerie", taille: "portrait_4_3", prompt: `A traveller sitting at a viewpoint railing facing a volcano above the clouds, ${P}.` },
  { id: "IMG_7", pour: "galerie", taille: "portrait_4_3", prompt: `Two friends sitting on a log looking at a green volcano, ${P}.` },
  { id: "IMG_8", pour: "galerie", taille: "portrait_4_3", prompt: `A smiling woman sitting in an old off-road jeep in a sandy volcanic plain, ${P}.` },
  { id: "IMG_9", pour: "formules", taille: "portrait_4_3", prompt: `A volcanic peak glowing in pastel sunrise light above a misty valley, ${P}.` },
  { id: "IMG_10", pour: "formules", taille: "landscape_4_3", prompt: `A hiker sitting on a rock watching a vivid sunset over mountains, ${P}.` },
  { id: "IMG_11", pour: "formules", taille: "landscape_4_3", prompt: `Hikers crossing a turquoise mountain river between rocks and green forest, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Formules", ancre: "formules" }, { mot: "Galerie", ancre: "galerie" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Urbanist:wght@300;400;500;600", surPhoto: true, texte: "#fff", police: T, taille: 10.5,
    logo: `<span style="font-family:${T};font-weight:600;font-size:15px">◐ Crête</span>`, liens: [["Accueil", "hero"], ["Formules", "formules"], ["Galerie", "galerie"], ["Contact", "contact"]], bouton: ["Réserver ↗", "contact"],
    boutonStyle: "padding: 6px 6px 6px 14px; border: 1px solid rgb(255 255 255 / .5); border-radius: 999px; color: #fff; font-size: 10.5px; text-decoration: none;",
    extraCss: "header.nav .nav__links { padding: 3px; border: 1px solid rgb(255 255 255 / .4); border-radius: 999px; background: rgb(255 255 255 / .1); } header.nav { padding-top: 14px; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif cr-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(560px, 56vw, 740px) !important; margin: 0 clamp(16px, 2vw, 24px); border-radius: 0 0 24px 24px; padding: clamp(150px, 14vw, 200px) clamp(24px, 6vw, 80px) 0 !important; text-align: center; }
    #hero > img:first-child { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(30 20 20 / .15); }
    #hero small { display: inline-block; padding: 4px 12px; border: 1px solid rgb(255 255 255 / .5); border-radius: 999px; font-size: 9.5px; color: #fff; }
    #hero h1 { margin: 14px auto 0; max-width: 640px; font-family: ${T}; font-weight: 300; font-size: clamp(34px, 3.8vw, 52px); line-height: 1.1; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .cr-bas { position: absolute; left: clamp(24px, 6vw, 80px); right: 0; bottom: 30px; display: grid; grid-template-columns: 1fr 1.4fr .9fr .9fr .4fr; gap: 10px; align-items: end; text-align: left; }
    #hero .cr-v { padding: 16px; border: 1px solid rgb(255 255 255 / .35); border-radius: 14px; background: rgb(255 255 255 / .14); backdrop-filter: blur(8px); font-size: 10px; line-height: 1.45; color: #fff; } #hero .cr-v a { display: inline-block; margin-top: 12px; padding: 5px 12px; border: 1px solid rgb(255 255 255 / .5); border-radius: 999px; color: #fff !important; text-decoration: none; }
    #hero .cr-bas figure { position: relative; margin: 0; } #hero .cr-bas img { width: 100%; aspect-ratio: 3 / 3.4; object-fit: cover; border-radius: 12px; display: block; } #hero .cr-bas figcaption { position: absolute; left: 10px; bottom: 8px; font-size: 10px; color: #fff; }
    @media (max-width: 899px) { #hero .cr-bas { grid-template-columns: 1fr 1fr; right: clamp(24px, 6vw, 80px); } #hero .cr-bas figure:nth-child(n+3) { display: none; } }
  </style>
  <img src="IMG_1" alt="Un volcan au lever du soleil au-dessus des nuages">
  <small>Merveille naturelle</small><h1>Un lever de soleil inoubliable sur le volcan</h1>
  <div class="cr-bas"><div class="cr-v">Paysages volcaniques, ciels dorés et beauté hors du temps, avec des guides qui connaissent chaque sentier.<br><a href="#contact">Réserver ↗</a></div><figure><img src="IMG_2" alt="Un cavalier près du cratère"><figcaption>Balade au cratère</figcaption></figure><figure><img src="IMG_3" alt="Un 4x4 au belvédère"><figcaption>En 4x4</figcaption></figure><figure><img src="IMG_4" alt="Des randonneurs sur une crête"><figcaption>Sur la crête</figcaption></figure></div>
</section>` },
  { id: "galerie", html: `<section id="galerie" class="section cr-ga" aria-labelledby="ga-h">
  <style>
    #galerie { overflow: hidden; padding: clamp(70px, 8vw, 100px) 0 !important; background: #fff !important; text-align: center; }
    #galerie small { display: inline-block; padding: 3px 10px; border: 1px solid #E6E6E2; border-radius: 999px; font-size: 8.5px; color: #6B6B66; } #galerie h2 { margin: 16px auto 0; max-width: 520px; font-family: ${T}; font-weight: 400; font-size: clamp(26px, 2.6vw, 34px); line-height: 1.15; color: ${N}; } #galerie h2 span { color: #8A8A84; }
    #galerie > p { margin: 14px auto 0; max-width: 420px; font-size: 10.5px; color: #8A8A84; } #galerie .cr-g { display: flex; justify-content: center; gap: 12px; margin-top: 40px; } #galerie img { width: 200px; aspect-ratio: 3 / 3.4; object-fit: cover; border-radius: 10px; } #galerie img:nth-child(odd) { margin-top: 24px; }
  </style>
  <small>Pure aventure ✦</small><h2 id="ga-h">Des moments <span>inoubliables au cœur</span> du volcan</h2><p>Levers de soleil grandioses, paysages volcaniques et souvenirs plein la tête.</p>
  <div class="cr-g"><img src="IMG_5" alt="Des randonneurs face aux montagnes"><img src="IMG_6" alt="Un voyageur face au volcan"><img src="IMG_7" alt="Deux amis face au volcan vert"><img src="IMG_8" alt="Une voyageuse dans une jeep"></div>
</section>` },
  { id: "formules", html: `<section id="formules" class="section cr-fo" aria-labelledby="fo-h">
  <style>
    #formules { padding: 0 clamp(24px, 12vw, 160px) clamp(80px, 9vw, 110px) !important; background: #fff !important; } #formules > div:first-child { text-align: center; }
    #formules small { display: inline-block; padding: 3px 10px; border: 1px solid #E6E6E2; border-radius: 999px; font-size: 8.5px; color: #6B6B66; } #formules h2 { margin: 16px auto 0; max-width: 520px; font-family: ${T}; font-weight: 400; font-size: clamp(26px, 2.6vw, 34px); line-height: 1.15; color: ${N}; } #formules h2 span { color: #8A8A84; }
    #formules .cr-g { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 12px; margin-top: 40px; } #formules .grand { position: relative; overflow: hidden; border-radius: 12px; } #formules .grand img { width: 100%; height: 100%; object-fit: cover; } #formules .grand p { position: absolute; left: 16px; bottom: 14px; margin: 0; font-size: 20px; color: #fff; }
    #formules article img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 10px; } #formules h3 { margin: 10px 0 0; font-size: 12px; font-weight: 600; color: ${N}; } #formules article p { margin: 4px 0 0; font-size: 10px; color: #6B6B66; } #formules article div { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; font-size: 13px; color: ${N}; } #formules article a { padding: 5px 10px; border: 1px solid #E6E6E2; border-radius: 999px; color: ${N}; font-size: 10px; text-decoration: none; }
    @media (max-width: 767px) { #formules .cr-g { grid-template-columns: 1fr; } }
  </style>
  <div><small>Excursions ✦</small><h2 id="fo-h">Les plus belles sorties <span>pour chaque</span> voyageur</h2></div>
  <div class="cr-g"><div class="grand"><img src="IMG_9" alt="Un pic volcanique au lever du jour"><p>Découvrir le volcan</p></div>
    <article><img src="IMG_10" alt="Un randonneur au coucher du soleil"><h3>Lever de soleil</h3><p>Le lever de soleil emblématique, en douceur, avec un guide.</p><div><b>39 € / personne</b><a href="#contact">Réserver →</a></div></article>
    <article><img src="IMG_11" alt="Des randonneurs traversent une rivière"><h3>Sentier aventure</h3><p>Plus loin dans la nature : rivière, forêt et piste en 4x4.</p><div><b>69 € / personne</b><a href="#contact">Réserver →</a></div></article></div>
</section>` },
  pied({ nom: "Crête", titre: "Réservez votre lever de soleil", texte: "Départs chaque matin, petits groupes, guides de la région.", bouton: "Réserver ↗", email: "bonjour@crete-excursions.fr", fond: N, couleur: "#fff", police: T,
    boutonStyle: "padding: 10px 22px; border-radius: 999px; background: #fff; color: #1E1E1E; font-size: 12px;" }),
];
export const journal = ["Plan : hero, galerie, formules, contact"];
