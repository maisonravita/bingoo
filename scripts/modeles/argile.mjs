// Modèle « Argile » (29 nov. 2026) : maquette d'institut de massage de Jean (fond rose poudré, titre fin en minuscules,
// photo de massage aux tons chauds, bande noire, salle de soins et photo en arche, « soins » sur fond noir en quatre
// colonnes légendées). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Argile";
export const slugBase = "argile";
export const metier = "Institut de massage";
const R = "#F7E9E4", N = "#161110", T = "'Poiret One', sans-serif";
export const design = {
  mode: "light", style: "Rose poudré", source: "bibliotheque",
  polices: { titres: "Poiret One", texte: "Montserrat" },
  couleurs: { background: R, foreground: N, primary: N, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F0DDD6", border: "#E3CDC4", muted_foreground: "#6E5A55", accent: "#8E6B5E", secondary: "#F0DDD6", ring: N, on_accent: "#FFFFFF" },
};
const P = "spa photography, warm soft light, calm, muted earthy tones, high detail, no text, no logo, no watermark, tasteful";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1000 }, prompt: `A massage therapist in a dark brown outfit giving a calm back massage to a client lying under a grey towel on a low massage table, plain pale pink wall background, side view, ${P}.` },
  { id: "IMG_2", pour: "calme", taille: "portrait_4_3", prompt: `A serene spa treatment room with arched alcoves, three low massage beds with beige linens, candles and warm wall lights, stone floor, ${P}.` },
  { id: "IMG_3", pour: "calme", taille: "portrait_4_3", prompt: `Close-up of hands massaging a leg covered by a soft towel, warm tones, ${P}.` },
  { id: "IMG_4", pour: "soins", taille: "portrait_4_3", prompt: `Rolled white towels with a small glass bottle of oil on a wooden surface, ${P}.` },
  { id: "IMG_5", pour: "soins", taille: "portrait_4_3", prompt: `Hands performing a deep tissue massage on a back, warm tones, ${P}.` },
  { id: "IMG_6", pour: "soins", taille: "portrait_4_3", prompt: `A stack of smooth massage stones in amber, cream and grey tones, ${P}.` },
  { id: "IMG_7", pour: "soins", taille: "portrait_4_3", prompt: `A therapist giving a gentle neck and head massage to a relaxed woman lying down, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "L'institut", ancre: "calme" }, { mot: "Soins", ancre: "soins" }, { mot: "Rendez-vous", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Poiret+One&family=Montserrat:wght@400;500;600", fond: R, texte: N, police: "Montserrat", taille: 9.5, majuscules: true, dispo: "centre",
    logo: `<span style="font-family:${T};font-size:22px;line-height:1;text-align:center;display:block">Argile<br><span style="font-size:13px">bien-être</span></span>`,
    liens: [["Accueil", "hero"], ["L'institut", "calme"], ["Soins", "soins"]], bouton: ["Prendre rendez-vous", "contact"],
    boutonStyle: `color: ${N}; font-family: Montserrat; font-size: 9.5px; letter-spacing: .08em; text-transform: uppercase; text-decoration: none;` }),
  { id: "hero", html: `<section id="hero" class="hero s-clair ag-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; height: clamp(460px, 48vw, 640px) !important; padding: 0 !important; background: ${R} !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 30% 50%; }
    #hero .ag-t { position: absolute; right: 7%; top: 30%; max-width: 380px; } #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(38px, 4.4vw, 62px); line-height: 1; color: ${N} !important; -webkit-text-fill-color: ${N}; }
    #hero p { margin: 14px 0 0; font-family: Montserrat, sans-serif; font-size: 9.5px; font-weight: 500; letter-spacing: .06em; line-height: 1.6; text-transform: uppercase; color: #6E5A55 !important; -webkit-text-fill-color: #6E5A55; }
    @media (max-width: 767px) { #hero .ag-t { left: 6%; right: 6%; top: 8%; } }
  </style>
  <img src="IMG_1" alt="Une praticienne masse le dos d'une cliente">
  <div class="ag-t"><h1>retrouver l'équilibre</h1><p>Laissez le poids du monde à la porte. Vous méritez de vous reposer. Votre corps vous écoute.</p></div>
</section>` },
  { id: "bande", html: `<section id="bande" class="section ag-ba" aria-label="Notre approche">
  <style>
    #bande { padding: clamp(36px, 4vw, 54px) clamp(24px, 6vw, 80px) !important; background: ${N} !important; }
    #bande p { margin: 0; max-width: 820px; font-family: Montserrat, sans-serif; font-size: 10px; font-weight: 500; letter-spacing: .06em; line-height: 1.7; text-transform: uppercase; color: #C9B3AB; }
  </style>
  <p>Sortez du bruit et entrez dans un lieu pensé pour récupérer. Nous dénouons les tensions de la vie moderne pour que vous puissiez enfin respirer, vous reposer et aller mieux.</p>
</section>` },
  { id: "calme", html: `<section id="calme" class="section ag-ca" aria-labelledby="ca-h">
  <style>
    #calme { padding: 0 !important; background: ${R} !important; } #calme .ag-g { display: grid; grid-template-columns: 1fr 1.6fr; } #calme > .ag-g > img { width: 100%; height: 100%; min-height: 520px; object-fit: cover; }
    #calme .ag-t { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: clamp(50px, 6vw, 80px) 24px; text-align: center; }
    #calme h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(34px, 3.6vw, 50px); color: ${N}; }
    #calme .ag-arche { width: 180px; aspect-ratio: 1 / 1.5; margin-top: 30px; border-radius: 999px; object-fit: cover; }
    #calme p { margin: 30px 0 0; max-width: 420px; font-family: Montserrat, sans-serif; font-size: 9px; font-weight: 500; letter-spacing: .06em; line-height: 1.7; text-transform: uppercase; color: #6E5A55; } #calme a { margin-top: 18px; font-family: Montserrat, sans-serif; font-size: 9px; font-weight: 600; color: ${N}; }
    @media (max-width: 767px) { #calme .ag-g { grid-template-columns: 1fr; } #calme > .ag-g > img { min-height: 320px; } }
  </style>
  <div class="ag-g"><img src="IMG_2" alt="Une salle de soins aux alcôves voûtées"><div class="ag-t"><h2 id="ca-h">apaiser l'esprit</h2><img class="ag-arche" src="IMG_3" alt="Un massage des jambes"><p>Le quotidien demande beaucoup au corps. Ici, chaque soin commence par une question simple : de quoi votre corps a-t-il vraiment besoin aujourd'hui ?</p><a href="#contact">Réserver une séance</a></div></div>
</section>` },
  { id: "soins", html: `<section id="soins" class="section ag-so" aria-labelledby="so-h">
  <style>
    #soins { padding: clamp(70px, 8vw, 100px) clamp(24px, 4vw, 40px) 0 !important; background: linear-gradient(180deg, ${N} 80%, ${R} 80%) !important; text-align: center; }
    #soins h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(38px, 4.4vw, 60px); color: #fff; }
    #soins > p { margin: 12px auto 0; max-width: 520px; font-family: Montserrat, sans-serif; font-size: 9.5px; font-weight: 500; letter-spacing: .06em; line-height: 1.7; text-transform: uppercase; color: #C9B3AB; }
    #soins .ag-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; max-width: 1080px; margin: 50px auto 0; } #soins h3 { margin: 0 0 14px; font-family: ${T}; font-weight: 400; font-size: 20px; color: #fff; } #soins img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
    @media (max-width: 767px) { #soins .ag-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 id="so-h">Des soins choisis</h2>
  <p>Des soins pensés pour défaire la fatigue du corps et de l'esprit. Choisissez votre chemin vers la détente.</p>
  <div class="ag-g">
    <article><h3>soin chaleur</h3><img src="IMG_4" alt="Des serviettes roulées et de l'huile"></article>
    <article><h3>massage profond</h3><img src="IMG_5" alt="Un massage du dos"></article>
    <article><h3>soin du visage</h3><img src="IMG_6" alt="Des pierres de massage"></article>
    <article><h3>relâchement guidé</h3><img src="IMG_7" alt="Un massage de la nuque"></article>
  </div>
</section>` },
  pied({ nom: "Argile", titre: "réservez votre moment", texte: "Séances sur rendez-vous, du lundi au samedi. Offrez aussi un bon cadeau.", bouton: "Prendre rendez-vous", email: "bonjour@argile.fr", fond: R, couleur: N, police: T,
    boutonStyle: `padding: 12px 26px; background: ${N}; color: #fff; font-family: Montserrat; font-size: 10px; letter-spacing: .08em; text-transform: uppercase;` }),
];
export const journal = ["Plan : hero, bande, calme, soins, contact"];
