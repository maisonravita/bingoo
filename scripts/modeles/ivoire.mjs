// Modèle « Ivoire » (29 nov. 2026) : maquettes de photographes de mariage de Jean (nom centré à empattements entre deux menus,
// photo d'une cérémonie sous un kiosque, titre en capitales avec italique, deux photos décalées, portrait et texte sur
// fond grès, prestations en trois colonnes ; et bandeau olive « votre histoire »). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Ivoire";
export const slugBase = "ivoire";
export const metier = "Photographe de mariage et de couple";
const B = "#FBF9F4", G = "#E8E3D8", O = "#5A5442", N = "#2B2822", T = "'Cormorant', serif";
export const design = {
  mode: "light", style: "Ivoire et olive", source: "bibliotheque",
  polices: { titres: "Cormorant", texte: "Jost" },
  couleurs: { background: B, foreground: N, primary: O, on_primary: "#FFFFFF", card: "#FFFFFF", muted: G, border: "#DDD7CA", muted_foreground: "#6B655A", accent: O, secondary: G, ring: N, on_accent: "#FFFFFF" },
};
const P = "fine art wedding photography, soft natural light, film tones, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1000 }, prompt: `An outdoor wedding ceremony under a white wooden gazebo decorated with flowers, the couple and officiant, guests seated, summer garden, ${P}.` },
  { id: "IMG_2", pour: "moments", taille: "portrait_4_3", prompt: `A couple walking hand in hand in a golden field with red rocks behind, ${P}.` },
  { id: "IMG_3", pour: "moments", taille: "portrait_4_3", prompt: `A bride and groom laughing together under a stone archway, ${P}.` },
  { id: "IMG_4", pour: "portrait", taille: "portrait_4_3", prompt: `A woman photographer with a camera sitting on old stone steps covered with ivy, wearing a long coat, ${P}.` },
  { id: "IMG_5", pour: "offres", taille: "portrait_4_3", prompt: `A couple embracing tenderly in soft light, close-up, ${P}.` },
  { id: "IMG_6", pour: "offres", taille: "portrait_4_3", prompt: `A small elopement ceremony on a mountain lookout with an officiant, ${P}.` },
  { id: "IMG_7", pour: "offres", taille: "portrait_4_3", prompt: `An engaged couple walking in red desert rocks at sunset, ${P}.` },
];
export const nav = [{ mot: "À propos", ancre: "portrait" }, { mot: "Galeries", ancre: "moments" }, { mot: "Prestations", ancre: "offres" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Cormorant:ital,wght@0,400;0,500;1,400&family=Jost:wght@400;500", fond: B, texte: N, police: "Jost", taille: 9, majuscules: true, dispo: "centre",
    logo: `<span style="font-family:${T};font-size:24px;letter-spacing:.12em">IVOIRE</span>`, liens: [["À propos", "portrait"], ["Galeries", "moments"], ["Prestations", "offres"]], bouton: ["Contact", "contact"],
    boutonStyle: `color: ${N}; font-family: Jost; font-size: 9px; letter-spacing: .08em; text-transform: uppercase; text-decoration: none;` }),
  { id: "hero", html: `<section id="hero" class="hero s-clair iv-hero">
  <style>
    #hero { min-height: 0 !important; padding: 0 !important; background: ${B} !important; } #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero img { display: block; width: 100%; height: clamp(380px, 40vw, 540px); object-fit: cover; } #hero h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  </style>
  <h1>Photographe de mariage</h1><img src="IMG_1" alt="Une cérémonie de mariage sous un kiosque">
</section>` },
  { id: "moments", html: `<section id="moments" class="section iv-mo" aria-labelledby="mo-h">
  <style>
    #moments { padding: clamp(70px, 8vw, 100px) clamp(24px, 9vw, 120px) !important; background: ${B} !important; } #moments .iv-g { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center; }
    #moments h2 { margin: 0; text-align: center; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.05; text-transform: uppercase; color: ${N}; } #moments h2 em { display: block; text-transform: none; }
    #moments .iv-g > div > p { margin: 20px auto 0; max-width: 280px; text-align: center; font-family: ${T}; font-size: 15px; line-height: 1.45; color: #4A453C; }
    #moments .iv-ph { position: relative; height: clamp(320px, 32vw, 420px); } #moments .iv-ph img { position: absolute; object-fit: cover; } #moments .a { right: 0; top: 0; width: 58%; height: 68%; } #moments .b { left: 8%; bottom: 0; width: 46%; height: 56%; }
    @media (max-width: 767px) { #moments .iv-g { grid-template-columns: 1fr; } }
  </style>
  <div class="iv-g"><div><h2 id="mo-h">Saisir des moments<em>vrais et sincères</em></h2><p>Des photos naturelles, sans poses forcées : votre journée telle que vous l'avez vécue, avec ses rires et ses émotions.</p></div><div class="iv-ph"><img class="a" src="IMG_2" alt="Un couple dans un champ doré"><img class="b" src="IMG_3" alt="Des mariés sous une arche en pierre"></div></div>
</section>` },
  { id: "portrait", html: `<section id="portrait" class="section iv-po" aria-labelledby="po-h">
  <style>
    #portrait { padding: clamp(60px, 7vw, 90px) clamp(24px, 9vw, 120px) !important; background: ${G} !important; } #portrait .iv-g { display: grid; grid-template-columns: 1fr 1fr; gap: 50px; align-items: center; } #portrait img { width: 100%; aspect-ratio: 3 / 3.4; object-fit: cover; }
    #portrait small { font-family: Jost, sans-serif; font-size: 9px; letter-spacing: .14em; text-transform: uppercase; color: ${N}; } #portrait h2 { margin: 10px 0 0; font-family: ${T}; font-weight: 400; font-size: clamp(28px, 3vw, 40px); line-height: 1.05; text-transform: uppercase; color: ${N}; } #portrait h2 em { text-transform: none; }
    #portrait p { margin: 16px 0 0; max-width: 360px; font-family: ${T}; font-size: 15px; line-height: 1.5; color: #4A453C; } #portrait a { display: inline-block; margin-top: 18px; font-family: Jost, sans-serif; font-size: 9px; letter-spacing: .14em; text-transform: uppercase; color: ${N}; }
    @media (max-width: 767px) { #portrait .iv-g { grid-template-columns: 1fr; } }
  </style>
  <div class="iv-g"><img src="IMG_4" alt="Une photographe assise sur des marches"><div><small>Enchantée</small><h2 id="po-h">Photographe <em>amoureuse</em><br>des histoires vraies</h2><p>Photographe de mariage, je vous accompagne avec discrétion et douceur pour garder la trace des instants qui comptent.</p><a href="#offres">En savoir plus</a></div></div>
</section>` },
  { id: "offres", html: `<section id="offres" class="section iv-of" aria-labelledby="of-h">
  <style>
    #offres { padding: clamp(70px, 8vw, 100px) clamp(24px, 9vw, 120px) !important; background: ${B} !important; text-align: center; }
    #offres h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.6vw, 48px); line-height: 1; text-transform: uppercase; color: ${N}; } #offres h2 em { display: block; font-size: .7em; text-transform: none; }
    #offres .iv-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 40px; text-align: left; } #offres img { width: 100%; aspect-ratio: 3 / 3.4; object-fit: cover; } #offres h3 { display: flex; justify-content: space-between; margin: 12px 0 0; font-family: Jost, sans-serif; font-weight: 500; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: ${N}; } #offres p { margin: 8px 0 0; font-family: ${T}; font-size: 14px; color: #4A453C; }
    #offres .iv-bt { display: inline-block; margin-top: 36px; padding: 10px 26px; border: 1px solid ${N}; font-family: Jost, sans-serif; font-size: 9px; letter-spacing: .14em; text-transform: uppercase; color: ${N}; text-decoration: none; }
    @media (max-width: 767px) { #offres .iv-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="of-h">Les prestations<em>d'Ivoire</em></h2>
  <div class="iv-g"><article><img src="IMG_5" alt="Un couple enlacé"><h3>Mariages <span>01</span></h3><p>Toute la journée, des préparatifs à la soirée.</p></article><article><img src="IMG_6" alt="Un mariage intime en montagne"><h3>Mariages intimes <span>02</span></h3><p>Une cérémonie à deux, dans un lieu qui vous ressemble.</p></article><article><img src="IMG_7" alt="Un couple de fiancés dans les rochers"><h3>Couples <span>03</span></h3><p>Une séance détendue, avant ou après le grand jour.</p></article></div>
  <a class="iv-bt" href="#contact">Voir les tarifs</a>
</section>` },
  pied({ nom: "Ivoire", titre: "Racontons votre histoire", texte: "Écrivez-moi votre date et votre lieu, je vous réponds personnellement avec mes disponibilités.", bouton: "Me contacter", email: "bonjour@ivoire-photo.fr", fond: O, couleur: "#fff", police: T,
    boutonStyle: "padding: 12px 30px; border: 1px solid #fff; background: transparent; color: #fff; font-family: Jost; font-size: 10px; letter-spacing: .14em; text-transform: uppercase;" }),
];
export const journal = ["Plan : hero, moments, portrait, offres, contact"];
