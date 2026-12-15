// Modèle « Pivoine » (29 nov. 2026) : maquette de fleuriste de Jean (tout en bordeaux profond, menu fin, bouquet rouge
// sur rideaux de velours avec titre à empattements et bouton contour, quatre bouquets avec nom et prix, grande photo
// pleine largeur, quatre autres bouquets). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Pivoine";
export const slugBase = "pivoine";
export const metier = "Fleuriste haut de gamme";
const R = "#5C050C", C = "#F6E9E4", T = "'Playfair Display', serif";
export const design = {
  mode: "dark", style: "Velours bordeaux", source: "bibliotheque",
  polices: { titres: "Playfair Display", texte: "Inter" },
  couleurs: { background: R, foreground: C, primary: C, on_primary: R, card: "#6B0B13", muted: "#6B0B13", border: "#7A1A22", muted_foreground: "#D9B7B2", accent: "#E8C3BC", secondary: "#6B0B13", ring: C, on_accent: R },
};
const P = "luxury floral photography, deep red velvet curtains and panelled walls, moody warm light, high detail, no text, no logo, no watermark";
const B = (d) => ({ pour: "bouquets", taille: "portrait_4_3", prompt: `${d}, in a vase on a dark red pedestal in front of a red velvet curtain, ${P}.` });
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 900 }, prompt: `A lavish arrangement of deep red roses, anthurium, red orchids and calla lilies with dark branches, in front of red velvet curtains and a cream panelled wall, ${P}.` },
  { id: "IMG_2", ...B("A tall bouquet of dark red roses and burgundy dahlias") },
  { id: "IMG_3", ...B("A soft bouquet of blush pink and white roses") },
  { id: "IMG_4", ...B("A bright bouquet of orange tulips and yellow ranunculus") },
  { id: "IMG_5", ...B("A sculptural arrangement of pink anthurium and dark leaves") },
  { id: "IMG_6", pour: "grand", taille: { width: 1920, height: 900 }, prompt: `A gloved hand holding a large bouquet of white chrysanthemums and green snapdragons in front of a red velvet curtain and red panelled wall, ${P}.` },
];
export const nav = [{ mot: "Collections", ancre: "bouquets" }, { mot: "Livraison", ancre: "contact" }, { mot: "Contact", ancre: "contact" }];
const card = (img, alt, n, p) => `<article><div><img src="${img}" alt="${alt}"><span aria-hidden="true">♡</span></div><h3>${n}</h3><p>${p}</p></article>`;
export const sections = [
  barre({ fonts: "family=Playfair+Display:wght@400;600&family=Inter:wght@400;500", fond: R, texte: C, police: "Inter", taille: 11.5,
    logo: `<span style="font-family:${T};font-weight:600;font-size:14px">Pivoine</span>`, liens: [["Collections", "bouquets"], ["Livraison", "contact"], ["Contact", "contact"]], extraCss: "header.nav .nav__links { justify-content: flex-end; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif pi-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(420px, 42vw, 560px) !important; margin: 0 clamp(24px, 9vw, 120px); padding: 0 !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero .pi-v { position: absolute; left: 33%; right: 33%; top: 14%; bottom: 30%; z-index: -1; background: rgb(90 20 25 / .35); backdrop-filter: blur(6px); }
    #hero small { font-size: 10.5px; letter-spacing: .16em; text-transform: uppercase; color: ${C}; } #hero h1 { margin: 14px 0 0; font-family: ${T}; font-weight: 600; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.15; color: ${C} !important; -webkit-text-fill-color: ${C}; }
    #hero a { display: inline-block; margin-top: 22px; padding: 9px 22px; border: 1px solid ${C}; border-radius: 999px; color: ${C} !important; font-size: 12px; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Une composition de roses et d'orchidées rouges">
  <span class="pi-v" aria-hidden="true"></span>
  <div><small>Bouquets signature</small><h1>La collection<br>du moment</h1><a href="#bouquets">Découvrir →</a></div>
</section>` },
  { id: "bouquets", html: `<section id="bouquets" class="section pi-bq" aria-labelledby="bq-h">
  <style>
    #bouquets { padding: clamp(30px, 4vw, 50px) clamp(24px, 9vw, 120px) clamp(60px, 7vw, 90px) !important; background: ${R} !important; }
    #bouquets h2 { display: flex; align-items: center; gap: 14px; margin: 0; font-family: Inter, sans-serif; font-weight: 400; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: ${C}; } #bouquets h2::before { content: ""; width: 40px; height: 1px; background: ${C}; }
    #bouquets .pi-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 26px; } #bouquets article div { position: relative; } #bouquets img { width: 100%; aspect-ratio: 4 / 4.4; object-fit: cover; display: block; }
    #bouquets article span { position: absolute; right: 10px; top: 8px; color: #fff; } #bouquets h3 { margin: 12px 0 0; font-family: ${T}; font-weight: 600; font-size: 14px; color: ${C}; } #bouquets article p { margin: 2px 0 0; font-size: 12px; color: #D9B7B2; }
    #bouquets .pi-grand { position: relative; margin: 50px 0; } #bouquets .pi-grand img { aspect-ratio: 16 / 7; } #bouquets .pi-grand figcaption { position: absolute; left: 18px; bottom: 14px; font-family: ${T}; font-size: 13px; color: #fff; }
    #bouquets .pi-bt { display: inline-block; margin-top: 30px; padding: 9px 20px; border: 1px solid ${C}; border-radius: 999px; color: ${C}; font-size: 12px; text-decoration: none; }
    @media (max-width: 767px) { #bouquets .pi-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 id="bq-h">De saison</h2>
  <div class="pi-g">${card("IMG_2", "Un bouquet de roses rouge sombre", "Velours noir", "120 €")}${card("IMG_3", "Un bouquet de roses poudrées", "Douceur poudrée", "85 €")}${card("IMG_4", "Un bouquet de tulipes orange", "Rêverie dorée", "70 €")}${card("IMG_5", "Une composition d'anthuriums", "Nuit d'été", "95 €")}</div>
  <figure class="pi-grand"><img src="IMG_6" alt="Un grand bouquet blanc tenu à la main"><figcaption>Rouge privé</figcaption></figure>
  <a class="pi-bt" href="#contact">Voir toutes les collections →</a>
</section>` },
  pied({ nom: "Pivoine", titre: "Livré avec soin, le jour même", texte: "Commandez avant 14 h pour une livraison le jour même. Mariages et événements sur demande.", bouton: "Commander un bouquet", email: "bonjour@pivoine.fr", fond: "#470308", couleur: C, police: T,
    boutonStyle: `padding: 10px 24px; border: 1px solid ${C}; border-radius: 999px; background: transparent; color: ${C}; font-size: 12.5px;` }),
];
export const journal = ["Plan : hero, bouquets, contact"];
