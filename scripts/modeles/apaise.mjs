// Modèle « Apaise » (29 nov. 2026) : maquette de cabinet de thérapie de Jean (ciel vert-de-gris et herbes hautes dorées,
// mot géant derrière une silhouette, titre à gauche et texte à droite, barre en verre ; « une façon plus calme » avec deux
// photos et texte en dégradé ; étapes en onglets). Textes originaux, aucune marque reprise, aucun chiffre inventé.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Apaise";
export const slugBase = "apaise";
export const metier = "Psychologue et thérapeute";
const V = "#9FB0A6", N = "#151515", L = "#C8E6A0", T = "'Syne', sans-serif";
export const design = {
  mode: "light", style: "Herbes dorées", source: "bibliotheque",
  polices: { titres: "Syne", texte: "Inter" },
  couleurs: { background: "#FFFFFF", foreground: N, primary: L, on_primary: N, card: "#F5F4F1", muted: "#F1F0EC", border: "#E4E2DC", muted_foreground: "#6E6C66", accent: L, secondary: "#F1F0EC", ring: N, on_accent: N },
};
const P = "calm editorial photography, warm golden light, soft, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", detourer: true, taille: "portrait_4_3", prompt: `A calm woman with short curly ginger hair, eyes closed, wearing a loose cream blouse and black trousers, standing in profile, isolated on plain white background, ${P}.` },
  { id: "IMG_2", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Tall golden dry grasses swaying in the wind in the lower half of the frame, under a soft sage green and grey sky, ${P}.` },
  { id: "IMG_3", pour: "apropos", taille: "portrait_4_3", prompt: `A woman in a rust orange sportswear doing a yoga warrior pose in a minimal white room with a skylight, ${P}.` },
  { id: "IMG_4", pour: "apropos", taille: "portrait_4_3", prompt: `Close-up of a hand in a meditation mudra resting on a cream knitted cushion, beige tones, ${P}.` },
];
export const nav = [{ mot: "Thérapeutes", ancre: "apropos" }, { mot: "Comment ça marche", ancre: "etapes" }, { mot: "Tarifs", ancre: "contact" }, { mot: "À propos", ancre: "apropos" }];
export const sections = [
  barre({ fonts: "family=Syne:wght@500;600&family=Inter:wght@400;500", surPhoto: true, texte: "#fff", police: "Inter", taille: 9.5, majuscules: true,
    logo: `<span style="font-family:${T};font-weight:600;font-size:15px">APAISE</span>`, liens: [["Thérapeutes", "apropos"], ["Comment ça marche", "etapes"], ["Tarifs", "contact"], ["À propos", "apropos"]], bouton: ["Commencer", "contact"],
    boutonStyle: `padding: 8px 14px; border-radius: 999px; background: #fff; color: ${N}; font-size: 9.5px; font-weight: 500; text-transform: uppercase; text-decoration: none;`,
    extraCss: "header.nav .wrap { margin-top: 16px; border: 1px solid rgb(255 255 255 / .45); border-radius: 12px; background: rgb(255 255 255 / .1); backdrop-filter: blur(6px); }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ap-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(560px, 58vw, 760px) !important; padding: 0 clamp(24px, 4vw, 50px) !important; background: ${V} !important; }
    #hero > .ap-ciel { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -3; }
    #hero .ap-mot { position: absolute; left: 0; right: 0; top: 13%; z-index: -2; text-align: center; font-family: Inter, sans-serif; font-weight: 500; font-size: clamp(110px, 18vw, 250px); line-height: 1; letter-spacing: -.04em; color: #fff; }
    #hero .ap-pers { position: absolute; left: 50%; bottom: 0; z-index: -1; height: 88%; width: auto; transform: translateX(-50%); object-fit: contain; }
    #hero .ap-g { position: absolute; left: clamp(24px, 4vw, 50px); right: clamp(24px, 4vw, 50px); top: 50%; display: flex; justify-content: space-between; align-items: start; gap: 24px; }
    #hero small { display: inline-block; padding: 3px 10px; border: 1px solid rgb(255 255 255 / .6); border-radius: 999px; font-size: 10px; color: #fff; }
    #hero h1 { margin: 12px 0 0; font-family: ${T}; font-weight: 600; font-size: clamp(30px, 3.4vw, 46px); line-height: 1.05; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .ap-d { max-width: 230px; text-align: right; } #hero .ap-d p { margin: 0; font-size: 12.5px; line-height: 1.4; color: #fff !important; -webkit-text-fill-color: #fff; } #hero .ap-d a { display: inline-block; margin-top: 16px; padding: 8px 16px; border-radius: 999px; background: #fff; color: ${N} !important; font-size: 10px; text-transform: uppercase; text-decoration: none; }
    #hero .ap-bas { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; padding: 22px clamp(24px, 4vw, 50px); border-top: 1px solid rgb(255 255 255 / .6); background: rgb(255 255 255 / .08); backdrop-filter: blur(4px); font-size: 10px; text-transform: uppercase; color: #fff; }
    @media (max-width: 767px) { #hero .ap-g { flex-direction: column; top: 40%; } #hero .ap-d { text-align: left; } }
  </style>
  <img class="ap-ciel" src="IMG_2" alt="Des herbes dorées sous un ciel vert-de-gris">
  <span class="ap-mot" aria-hidden="true">Calme</span>
  <img class="ap-pers" src="IMG_1" alt="Une femme calme, les yeux fermés">
  <div class="ap-g"><div><small>● Votre santé mentale compte</small><h1>Un accompagnement<br>qui s'adapte à votre vie</h1></div><div class="ap-d"><p>Échangez avec un professionnel diplômé, en cabinet ou à distance, par messages, appel ou vidéo, à votre rythme.</p><a href="#contact">Commencer ›</a></div></div>
  <div class="ap-bas"><span>100 % confidentiel</span><span>Horaires souples</span></div>
</section>` },
  { id: "apropos", html: `<section id="apropos" class="section ap-ap" aria-labelledby="ap-h">
  <style>
    #apropos { padding: clamp(60px, 7vw, 90px) clamp(24px, 4vw, 50px) !important; background: #fff !important; }
    #apropos .ap-l { display: flex; align-items: center; gap: 20px; font-size: 9.5px; text-transform: uppercase; color: #6E6C66; } #apropos .ap-l::before { content: ""; width: 7px; height: 7px; background: ${N}; } #apropos .ap-l::after { content: ""; flex: 1; height: 1px; background: #E4E2DC; }
    #apropos .ap-g { display: grid; grid-template-columns: .8fr 1.1fr 1fr; gap: clamp(20px, 3vw, 40px); margin-top: 40px; align-items: end; }
    #apropos h2 { margin: 0; font-family: Inter, sans-serif; font-weight: 400; font-size: clamp(24px, 2.4vw, 32px); line-height: 1.15; color: ${N}; } #apropos .ap-g img { width: 100%; object-fit: cover; border-radius: 14px; }
    #apropos .a { aspect-ratio: 3 / 3.6; margin-top: 50px; } #apropos .b { aspect-ratio: 3 / 3.4; }
    #apropos p { margin: 0; font-size: clamp(16px, 1.6vw, 21px); line-height: 1.25; background: linear-gradient(180deg, ${N} 40%, #A9A7A1); -webkit-background-clip: text; background-clip: text; color: transparent; }
    #apropos a { display: inline-block; margin-top: 30px; padding: 7px 14px; border-radius: 999px; background: ${L}; color: ${N}; font-size: 9.5px; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 899px) { #apropos .ap-g { grid-template-columns: 1fr; } }
  </style>
  <span class="ap-l">Qui sommes-nous</span>
  <div class="ap-g"><div><h2 id="ap-h">Une façon plus calme<br>de prendre soin de soi</h2><img class="a" src="IMG_3" alt="Une femme en posture de yoga"></div>
    <div><p>Apaise part d'une idée simple : prendre soin de sa santé mentale doit être rassurant, accessible et humain. Nous vous mettons en relation avec des professionnels diplômés, de la façon qui vous convient : parler, écrire ou réfléchir à votre rythme.</p><a href="#contact">Commencer ›</a></div>
    <img class="b" src="IMG_4" alt="Une main en méditation"></div>
</section>` },
  { id: "etapes", html: `<section id="etapes" class="section ap-et" aria-labelledby="et-h">
  <style>
    #etapes { padding: clamp(60px, 7vw, 90px) clamp(24px, 4vw, 50px) !important; background: #F5F4F1 !important; }
    #etapes h2 { margin: 0; font-family: Inter, sans-serif; font-weight: 400; font-size: clamp(26px, 2.6vw, 34px); line-height: 1.15; color: ${N}; }
    #etapes .ap-g { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 40px; border-radius: 999px; background: #fff; overflow: hidden; } #etapes .ap-g span { display: flex; justify-content: space-between; padding: 18px 22px; border-left: 1px solid #E4E2DC; font-size: 10px; text-transform: uppercase; color: #6E6C66; } #etapes .ap-g span:first-child { background: ${N}; color: #fff; border: 0; }
    #etapes .ap-txt { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; margin-top: 22px; } #etapes p { margin: 0; font-size: 12px; line-height: 1.55; color: #3A3934; }
    @media (max-width: 767px) { #etapes .ap-g, #etapes .ap-txt { grid-template-columns: 1fr 1fr; border-radius: 16px; } }
  </style>
  <h2 id="et-h">Être accompagné,<br>tout simplement</h2>
  <div class="ap-g"><span>Découvrir <b>01</b></span><span>Choisir <b>02</b></span><span>Échanger <b>03</b></span><span>Avancer <b>04</b></span></div>
  <div class="ap-txt"><p>Vous répondez à quelques questions sur ce que vous traversez.</p><p>Nous vous proposons un professionnel adapté à vos besoins.</p><p>Vous échangez en cabinet ou à distance, quand cela vous convient.</p><p>Vous avancez à votre rythme, avec un suivi régulier.</p></div>
</section>` },
  pied({ nom: "Apaise", titre: "Faire le premier pas", texte: "Prenez rendez-vous pour un premier échange, en toute confidentialité.", bouton: "Prendre rendez-vous", email: "bonjour@apaise.fr", fond: N, couleur: "#fff", police: T,
    boutonStyle: `padding: 11px 22px; border-radius: 999px; background: ${L}; color: ${N}; font-size: 11px; text-transform: uppercase;` }),
];
export const journal = ["Plan : hero, apropos, etapes, contact"];
