// Modèle « Vapeur » (29 nov. 2026) : maquette de spa privatif de Jean (sauna en bois dans la vapeur plein écran, nom très
// espacé, titre en capitales centré, barre de raccourcis en pilule ; « l'expérience » avec grande photo et liste ; quatre
// espaces en cartes ; bon cadeau). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Vapeur";
export const slugBase = "vapeur";
export const metier = "Spa privatif, hammam et sauna";
const B = "#E7E3DA", N = "#141414", T = "'Marcellus', serif";
export const design = {
  mode: "light", style: "Bois et vapeur", source: "bibliotheque",
  polices: { titres: "Marcellus", texte: "Manrope" },
  couleurs: { background: B, foreground: N, primary: N, on_primary: "#FFFFFF", card: "#F2EFE9", muted: "#DCD7CC", border: "#CFC9BD", muted_foreground: "#5A554D", accent: "#A47E57", secondary: "#DCD7CC", ring: N, on_accent: "#FFFFFF" },
};
const P = "luxury spa interior photography, warm indirect light, calm, high detail, no text, no logo, no watermark, no people";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A dark wooden finnish sauna filled with soft steam, a black metal stove with stones in the center, wooden benches, warm hidden led strips in the ceiling, ${P}.` },
  { id: "IMG_2", pour: "experience", taille: "portrait_4_3", prompt: `A minimal beige spa treatment room with a massage bed with white linens, a plaster shelf with a round stone basin and warm led light, ${P}.` },
  { id: "IMG_3", pour: "espaces", taille: "portrait_4_3", prompt: `A small warm beige relaxation nook with a bench, a cushion and a glowing table lamp, ${P}.` },
  { id: "IMG_4", pour: "espaces", taille: "portrait_4_3", prompt: `A minimalist beige marble hammam steam room with a stone bench and soft light, ${P}.` },
  { id: "IMG_5", pour: "espaces", taille: "portrait_4_3", prompt: `A dark wooden sauna with vaulted ceiling and warm light strips, ${P}.` },
  { id: "IMG_6", pour: "espaces", taille: "portrait_4_3", prompt: `A dark cozy chill-out room with a soft bed, cushions and a warm glowing alcove, ${P}.` },
];
export const nav = [{ mot: "Réserver", ancre: "contact" }, { mot: "L'expérience", ancre: "experience" }, { mot: "Les espaces", ancre: "espaces" }, { mot: "Bon cadeau", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Marcellus&family=Manrope:wght@400;600;700", surPhoto: true, texte: "#fff", police: "Manrope", taille: 12, majuscules: true,
    logo: `<span style="font-family:${T};font-size:30px;letter-spacing:.42em">VAPEUR</span>`, liens: [["L'expérience", "experience"], ["Les espaces", "espaces"]], bouton: ["Réserver une séance", "contact"],
    boutonStyle: "padding: 10px 18px; border-radius: 999px; background: #000; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; text-decoration: none;" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif va-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(560px, 60vw, 780px) !important; padding: 0 24px !important; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(20 12 6 / .3); }
    #hero h1 { margin: 0; font-family: Manrope, sans-serif; font-weight: 600; font-size: clamp(18px, 1.8vw, 24px); letter-spacing: .04em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 16px 0 0; font-family: Manrope, sans-serif; font-weight: 600; font-size: 13px; letter-spacing: .04em; line-height: 1.4; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .va-pil { position: absolute; bottom: 36px; display: flex; gap: 6px; padding: 5px; border-radius: 999px; background: rgb(40 34 30 / .7); } #hero .va-pil a { padding: 7px 16px; color: #fff !important; font-family: Manrope, sans-serif; font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un sauna en bois dans la vapeur">
  <h1>Chaleur. Vapeur. Silence.</h1>
  <p>Votre rituel<br>de renouveau</p>
  <div class="va-pil"><a href="#contact">Réserver</a><a href="#experience">L'expérience</a><a href="#espaces">Les espaces</a><a href="#contact">Venir</a></div>
</section>` },
  { id: "experience", html: `<section id="experience" class="section va-ex" aria-labelledby="ex-h">
  <style>
    #experience { padding: clamp(24px, 3vw, 40px) clamp(16px, 2vw, 24px) clamp(60px, 7vw, 90px) !important; background: ${B} !important; }
    #experience .va-g { display: grid; grid-template-columns: 1fr 1.2fr; gap: clamp(24px, 3vw, 40px); } #experience > .va-g > img { width: 100%; height: 100%; min-height: 560px; object-fit: cover; }
    #experience h2 { margin: 10px 0 0; font-family: Manrope, sans-serif; font-weight: 700; font-size: 19px; text-transform: uppercase; color: ${N}; }
    #experience .va-in { margin: 30px 0 0; font-family: Manrope, sans-serif; font-weight: 700; font-size: 11px; letter-spacing: .02em; line-height: 1.5; text-transform: uppercase; color: ${N}; }
    #experience ul { margin: 70px 0 0; padding: 0 0 0 14px; } #experience li { margin: 12px 0; font-family: Manrope, sans-serif; font-size: 11px; line-height: 1.5; color: #5A554D; } #experience li b { display: block; color: ${N}; text-transform: uppercase; font-size: 10.5px; }
    #experience .va-bt { display: inline-block; margin-top: 30px; padding: 10px 20px; border-radius: 999px; background: #2A2A2A; color: #fff; font-family: Manrope, sans-serif; font-size: 11px; font-weight: 700; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #experience .va-g { grid-template-columns: 1fr; } #experience > .va-g > img { min-height: 360px; } }
  </style>
  <div class="va-g"><img src="IMG_2" alt="Une salle de soins beige"><div><h2 id="ex-h">L'expérience</h2><p class="va-in">Un spa privatif au cœur de la ville. Chaque séance vous ouvre un espace intime, pensé pour le calme, le renouveau et les retrouvailles.</p>
    <ul><li><b>Hammam traditionnel</b>Un rituel de chaleur et de purification, pour une détente profonde.</li><li><b>Sauna finlandais</b>Une chaleur sèche et enveloppante qui apaise le corps et l'esprit.</li><li><b>Bain bouillonnant</b>Plongez dans une eau chaude et une lumière douce.</li><li><b>Coin repos</b>Un salon pour se poser, avec tisanes, eau aromatisée et fruits secs.</li></ul>
    <a class="va-bt" href="#contact">Réserver une séance</a></div></div>
</section>` },
  { id: "espaces", html: `<section id="espaces" class="section va-es" aria-labelledby="es-h">
  <style>
    #espaces { padding: 0 clamp(16px, 2vw, 24px) clamp(70px, 8vw, 100px) !important; background: ${B} !important; }
    #espaces h2 { margin: 0; font-family: Manrope, sans-serif; font-weight: 700; font-size: 19px; text-transform: uppercase; color: ${N}; }
    #espaces .va-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 26px; } #espaces article { position: relative; overflow: hidden; border-radius: 10px; }
    #espaces img { width: 100%; aspect-ratio: 3 / 4.2; object-fit: cover; display: block; } #espaces h3 { position: absolute; left: 0; right: 0; top: 30px; margin: 0; text-align: center; font-family: ${T}; font-weight: 400; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: #fff; }
    #espaces article a { position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%); padding: 7px 14px; border-radius: 999px; background: ${N}; color: #fff; font-family: Manrope, sans-serif; font-size: 9.5px; font-weight: 700; text-transform: uppercase; text-decoration: none; white-space: nowrap; }
    @media (max-width: 767px) { #espaces .va-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 id="es-h">Ce qui est inclus</h2>
  <div class="va-g">
    <article><img src="IMG_3" alt="Un coin repos"><h3>Bain et détente</h3><a href="#contact">Réserver</a></article>
    <article><img src="IMG_4" alt="Un hammam en marbre"><h3>Le hammam</h3><a href="#contact">Réserver</a></article>
    <article><img src="IMG_5" alt="Un sauna en bois"><h3>Le sauna</h3><a href="#contact">Réserver</a></article>
    <article><img src="IMG_6" alt="Un salon de repos"><h3>Le salon</h3><a href="#contact">Réserver</a></article>
  </div>
</section>` },
  pied({ nom: "Vapeur", titre: "Offrez un bon cadeau", texte: "Faites plaisir à vos proches : un moment de chaleur, de calme et de soin, à réserver quand ils le souhaitent.", bouton: "Offrir une séance", email: "bonjour@vapeur.fr", fond: N, couleur: "#fff", police: T, align: "left",
    boutonStyle: "padding: 10px 22px; border-radius: 999px; background: #fff; color: #141414; font-size: 11px; font-weight: 700; text-transform: uppercase;", extraCss: "#contact h2 { text-transform: uppercase; font-size: clamp(22px, 2.4vw, 32px); }" }),
];
export const journal = ["Plan : hero, experience, espaces, contact"];
