// Modèle « Éclat » (29 nov. 2026) : maquette de clinique esthétique de Jean (portrait de profil au teint lumineux plein
// écran, titre en capitales fines centré et deux boutons, « sanctuaire » avec texte en capitales et petite photo, photo
// avant-après remplacée par un soin, soins signature en bande de photos). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Éclat";
export const slugBase = "eclat";
export const metier = "Institut de soins du visage";
const B = "#F7F6F1", N = "#141414", T = "'Marcellus', serif";
export const design = {
  mode: "light", style: "Peau lumineuse", source: "bibliotheque",
  polices: { titres: "Marcellus", texte: "Inter" },
  couleurs: { background: B, foreground: N, primary: N, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EFEDE6", border: "#E0DDD4", muted_foreground: "#5C5A54", accent: "#B68D74", secondary: "#EFEDE6", ring: N, on_accent: "#FFFFFF" },
};
const P = "beauty skincare photography, soft studio light, natural glowing skin, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Side profile of a serene woman with freckles and glowing skin, eyes closed, hair in a bun, soft grey background, ${P}.` },
  { id: "IMG_2", pour: "sanctuaire", taille: "square_hd", prompt: `Close-up of natural soft lips with healthy skin, ${P}.` },
  { id: "IMG_3", pour: "sanctuaire", taille: "portrait_4_3", prompt: `An aesthetician applying a hydrating facial mask with a brush to a relaxed woman lying with a white headband, ${P}.` },
  { id: "IMG_4", pour: "soins", taille: "portrait_4_3", prompt: `Close-up of a nose and cheek with smooth glowing skin, ${P}.` },
  { id: "IMG_5", pour: "soins", taille: "portrait_4_3", prompt: `A woman with freckles smiling softly, close-up of radiant skin, ${P}.` },
  { id: "IMG_6", pour: "soins", taille: "portrait_4_3", prompt: `A woman with eyes closed gently touching her temples, glowing skin, grey background, ${P}.` },
];
export const nav = [{ mot: "À propos", ancre: "sanctuaire" }, { mot: "Soins", ancre: "soins" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Marcellus&family=Inter:wght@400;500", surPhoto: true, texte: "#fff", police: "Inter", taille: 10, majuscules: true, dispo: "centre",
    logo: `<span style="font-family:${T};font-size:22px">ÉCLAT</span>`, liens: [["À propos", "sanctuaire"], ["Soins", "soins"], ["Contact", "contact"]], bouton: ["Prendre rendez-vous", "contact"],
    boutonStyle: "padding: 9px 16px; background: #fff; color: #141414; font-size: 10px; letter-spacing: .06em; text-transform: uppercase; text-decoration: none;" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ec-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 52vw, 700px) !important; padding: 0 24px !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(0 0 0 / .18); }
    #hero h1 { margin: 0; max-width: 640px; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.4vw, 46px); line-height: 1.1; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 22px 0 0; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .ec-bts { display: flex; justify-content: center; gap: 8px; margin-top: 40px; } #hero .ec-bts a { padding: 13px 26px; border: 1px solid #fff; color: #fff !important; font-size: 10px; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; } #hero .ec-bts a:first-child { background: #fff; color: ${N} !important; }
  </style>
  <img src="IMG_1" alt="Le profil d'une femme au teint lumineux">
  <div><h1>Révélez la beauté naturelle de votre peau, entre des mains expertes</h1><p>Institut de soins du visage</p><div class="ec-bts"><a href="#contact">Prendre rendez-vous</a><a href="#contact">Demander un conseil</a></div></div>
</section>` },
  { id: "sanctuaire", html: `<section id="sanctuaire" class="section ec-sa" aria-labelledby="sa-h">
  <style>
    #sanctuaire { padding: clamp(60px, 7vw, 90px) 0 clamp(60px, 7vw, 90px) clamp(24px, 4vw, 40px) !important; background: ${B} !important; }
    #sanctuaire .ec-t { display: grid; grid-template-columns: 1fr 180px; gap: 30px; align-items: start; } #sanctuaire small { font-size: 9.5px; text-transform: uppercase; color: ${N}; }
    #sanctuaire h2 { margin: 18px 0 0; max-width: 520px; font-family: ${T}; font-weight: 400; font-size: clamp(22px, 2.2vw, 30px); line-height: 1.2; text-transform: uppercase; color: ${N}; } #sanctuaire .ec-t img { width: 100%; aspect-ratio: 1.2 / 1; object-fit: cover; }
    #sanctuaire .ec-g { display: grid; grid-template-columns: .8fr 1.2fr; gap: clamp(24px, 6vw, 100px); align-items: center; margin-top: 30px; padding-right: clamp(24px, 4vw, 40px); } #sanctuaire .ec-g img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
    #sanctuaire p { margin: 0; max-width: 420px; font-size: 11.5px; line-height: 1.55; color: ${N}; } #sanctuaire a { display: inline-block; margin-top: 30px; padding: 11px 26px; background: ${N}; color: #fff; font-size: 9.5px; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #sanctuaire .ec-t, #sanctuaire .ec-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ec-t"><div><small>Institut Éclat</small><h2 id="sa-h">Un lieu de soin pour une beauté naturelle, adaptée à vos envies</h2></div><img src="IMG_2" alt="Des lèvres au naturel"></div>
  <div class="ec-g"><img src="IMG_3" alt="Un masque hydratant appliqué au pinceau"><div><p>Chez Éclat, nous pensons que la beauté ne consiste pas à changer qui vous êtes, mais à révéler ce qui est déjà là. Nos soins réveillent l'éclat naturel, rafraîchissent les traits et vous laissent confiante et radieuse au quotidien. Peau à rééquilibrer, teint à lisser ou simple envie de douceur : nous vous proposons des soins justes et adaptés.</p><a href="#contact">Demander un conseil</a></div></div>
</section>` },
  { id: "soins", html: `<section id="soins" class="section ec-so" aria-labelledby="so-h">
  <style>
    #soins { padding: clamp(50px, 6vw, 80px) 0 0 !important; background: ${B} !important; text-align: center; }
    #soins h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(22px, 2.2vw, 30px); text-transform: uppercase; color: ${N}; } #soins > p { margin: 14px auto 0; max-width: 560px; font-size: 11px; line-height: 1.6; color: ${N}; }
    #soins .ec-g { display: grid; grid-template-columns: .15fr 1fr 1fr 1fr .15fr; gap: 6px; margin-top: 30px; } #soins img { width: 100%; height: 100%; aspect-ratio: 3 / 3.4; object-fit: cover; } #soins .ec-b { background: #E7DED6; }
  </style>
  <h2 id="so-h">Nos soins signature</h2><p>Chaque soin commence par un diagnostic de votre peau, pour un protocole adapté à vos besoins et à vos envies.</p>
  <div class="ec-g"><span class="ec-b"></span><img src="IMG_4" alt="Une peau lisse et lumineuse"><img src="IMG_5" alt="Un visage aux taches de rousseur"><img src="IMG_6" alt="Une femme se masse les tempes"><span class="ec-b"></span></div>
</section>` },
  pied({ nom: "Éclat", titre: "Prenez rendez-vous", texte: "Premier rendez-vous avec diagnostic de peau offert. Du mardi au samedi.", bouton: "Réserver un soin", email: "bonjour@eclat-institut.fr", fond: N, couleur: "#fff", police: T,
    boutonStyle: "padding: 12px 26px; background: #fff; color: #141414; font-size: 10px; letter-spacing: .06em; text-transform: uppercase;", extraCss: "#contact h2 { text-transform: uppercase; }" }),
];
export const journal = ["Plan : hero, sanctuaire, soins, contact"];
