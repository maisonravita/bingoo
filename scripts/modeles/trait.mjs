// Modèle « Trait » (29 nov. 2026) : maquette d'agence d'architecture de Jean (nom géant en capitales sur une villa minérale
// au couchant, texte et bouton sombre, chiffres remplacés par des repères sans chiffre inventé ; projets en maquettes
// blanches sur fond gris clair ; manifeste en capitales ; photo de l'équipe à la table ; démarche numérotée avec mot géant
// en filigrane). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Trait";
export const slugBase = "trait";
export const metier = "Agence d'architecture";
const N = "#1A1715", B = "#FFFFFF", T = "'Instrument Sans', sans-serif";
export const design = {
  mode: "light", style: "Maquette blanche", source: "bibliotheque",
  polices: { titres: "Instrument Sans", texte: "Instrument Sans" },
  couleurs: { background: B, foreground: N, primary: N, on_primary: "#FFFFFF", card: "#F1F0EE", muted: "#F1F0EE", border: "#E2E0DC", muted_foreground: "#66625C", accent: "#B98B5A", secondary: "#F1F0EE", ring: N, on_accent: "#FFFFFF" },
};
const P = "architecture photography, high detail, no text, no logo, no watermark";
const M = (d) => ({ pour: "projets", taille: "portrait_4_3", prompt: `A white architectural scale model of ${d}, made of white card and light wood with tiny olive trees, on a light grey background, soft studio light, ${P}.` });
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1100 }, prompt: `A modern minimalist concrete villa with a cantilevered flat roof and floor-to-ceiling glass, warm interior lights, on a hillside by the sea at sunset, ${P}.` },
  { id: "IMG_2", ...M("a cubic house built on a rock cliff") },
  { id: "IMG_3", ...M("a two-storey modern villa with a terrace") },
  { id: "IMG_4", ...M("a low courtyard cultural center") },
  { id: "IMG_5", pour: "equipe", taille: { width: 1920, height: 800 }, prompt: `Four architects working around a large table with scale models and drawings in a bright studio with a sea view, candid, ${P}.` },
];
export const nav = [{ mot: "Projets", ancre: "projets" }, { mot: "L'agence", ancre: "manifeste" }, { mot: "Démarche", ancre: "demarche" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Instrument+Sans:wght@400;500;600", surPhoto: true, texte: "#fff", police: T, taille: 12,
    logo: `<span style="font-family:${T};font-weight:600;font-size:14px;letter-spacing:.2em">TRAIT</span>`, liens: [["Projets", "projets"], ["L'agence", "manifeste"], ["Démarche", "demarche"], ["Contact", "contact"]], extraCss: "header.nav .nav__links { justify-content: flex-end; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif tr-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(560px, 56vw, 740px) !important; padding: 0 clamp(24px, 4vw, 50px) clamp(30px, 4vw, 50px) !important; display: flex; flex-direction: column; justify-content: space-between; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgb(240 230 215 / .4), transparent 35%, rgb(20 12 6 / .45)); }
    #hero h1 { margin: 60px 0 0; font-family: ${T}; font-weight: 500; font-size: clamp(110px, 20vw, 280px); line-height: .8; letter-spacing: -.05em; color: ${N} !important; -webkit-text-fill-color: ${N}; }
    #hero .tr-bas { display: flex; justify-content: space-between; align-items: end; gap: 24px; flex-wrap: wrap; } #hero .tr-bas p { margin: 0 0 18px; max-width: 260px; font-size: 13px; line-height: 1.4; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .tr-bas a { display: inline-block; padding: 12px 18px; background: ${N}; color: #fff !important; font-size: 12px; text-transform: uppercase; text-decoration: none; }
    #hero .tr-rep { display: flex; gap: 8px; } #hero .tr-rep span { width: 108px; padding: 12px; background: rgb(30 25 20 / .45); backdrop-filter: blur(6px); font-size: 10.5px; line-height: 1.3; color: #fff; } #hero .tr-rep b { display: block; font-size: 22px; font-weight: 500; }
  </style>
  <img src="IMG_1" alt="Une villa minérale en surplomb de la mer au couchant">
  <h1>TRAIT</h1>
  <div class="tr-bas"><div><p>Nous dessinons des lieux contemporains qui mêlent nature, usage et esthétique intemporelle.</p><a href="#projets">Voir les projets →</a></div><div class="tr-rep"><span><b>Neuf</b>maisons et bâtiments</span><span><b>Réno</b>lieux existants</span><span><b>Intérieur</b>aménagement</span></div></div>
</section>` },
  { id: "projets", html: `<section id="projets" class="section tr-pr" aria-labelledby="pr-h">
  <style>
    #projets { padding: clamp(70px, 8vw, 100px) clamp(24px, 4vw, 50px) !important; background: ${B} !important; }
    #projets .tr-t { display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 20px; } #projets h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(34px, 3.8vw, 52px); text-transform: uppercase; color: ${N}; }
    #projets .tr-t p { margin: 0; max-width: 220px; font-size: 12px; color: ${N}; } #projets .tr-t a { display: inline-block; margin-top: 12px; padding-bottom: 2px; border-bottom: 1px solid ${N}; color: ${N}; font-size: 11px; text-transform: uppercase; text-decoration: none; }
    #projets .tr-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 40px; } #projets article { position: relative; background: #F1F0EE; } #projets img { width: 100%; aspect-ratio: 3 / 3.4; object-fit: cover; display: block; }
    #projets article small { position: absolute; left: 12px; top: 10px; font-size: 10px; text-transform: uppercase; color: #8C8882; } #projets article div { position: absolute; left: 12px; right: 12px; bottom: 10px; display: flex; justify-content: space-between; align-items: end; } #projets h3 { margin: 0; font-size: 14px; font-weight: 500; text-transform: uppercase; color: ${N}; } #projets h3 span { display: block; font-size: 11px; font-weight: 400; text-transform: none; color: #66625C; }
    @media (max-width: 767px) { #projets .tr-g { grid-template-columns: 1fr; } }
  </style>
  <div class="tr-t"><h2 id="pr-h">Projets choisis</h2><div><p>Une sélection de projets où l'architecture répond au lieu, à l'usage et à la façon de vivre.</p><a href="#contact">Tous les projets →</a></div></div>
  <div class="tr-g">
    <article><small>Habitation</small><img src="IMG_2" alt="La maquette d'une maison sur un rocher"><div><h3>Maison falaise<span>Côte méditerranéenne</span></h3>↗</div></article>
    <article><small>Habitation</small><img src="IMG_3" alt="La maquette d'une villa"><div><h3>Villa Nova<span>Arrière-pays</span></h3>↗</div></article>
    <article><small>Culture</small><img src="IMG_4" alt="La maquette d'un centre culturel"><div><h3>Centre Terra<span>Centre-ville</span></h3>↗</div></article>
  </div>
</section>` },
  { id: "manifeste", html: `<section id="manifeste" class="section tr-ma" aria-labelledby="ma-h">
  <style>
    #manifeste { padding: 0 0 clamp(70px, 8vw, 100px) !important; background: ${B} !important; }
    #manifeste .tr-t { display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 24px; padding: 0 clamp(24px, 4vw, 50px); }
    #manifeste h2 { margin: 0; max-width: 620px; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.4vw, 46px); line-height: 1.05; text-transform: uppercase; color: ${N}; } #manifeste p { margin: 0; max-width: 240px; font-size: 12px; line-height: 1.45; color: ${N}; }
    #manifeste img { display: block; width: 100%; aspect-ratio: 16 / 6.5; object-fit: cover; margin-top: 36px; }
  </style>
  <div class="tr-t"><h2 id="ma-h">Nous dessinons des lieux qui appartiennent à leur paysage</h2><p>Trait est une agence d'architecture qui conçoit des espaces réfléchis, à partir du lieu, des matières et des personnes qui les habitent.</p></div>
  <img src="IMG_5" alt="L'équipe d'architectes autour d'une table de maquettes">
</section>` },
  { id: "demarche", html: `<section id="demarche" class="section tr-de" aria-labelledby="de-h">
  <style>
    #demarche { padding: 0 0 clamp(70px, 8vw, 100px) !important; background: ${B} !important; }
    #demarche .tr-t { display: flex; justify-content: space-between; align-items: end; padding: 0 clamp(24px, 4vw, 50px) 20px; border-bottom: 1px solid #E2E0DC; } #demarche h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.6vw, 48px); text-transform: uppercase; color: ${N}; } #demarche .tr-t p { margin: 0; font-size: 12px; color: ${N}; }
    #demarche article { position: relative; display: grid; grid-template-columns: 60px 1fr; gap: 20px; padding: 26px clamp(24px, 4vw, 50px) 40px; border-bottom: 1px solid #E2E0DC; overflow: hidden; } #demarche article span { font-size: 13px; color: ${N}; } #demarche h3 { margin: 0; font-size: 14px; font-weight: 500; text-transform: uppercase; color: ${N}; } #demarche article p { margin: 20px 0 0; max-width: 260px; font-size: 13px; line-height: 1.45; color: #66625C; }
    #demarche article b { position: absolute; right: 12%; top: 30%; font-size: clamp(60px, 8vw, 110px); font-weight: 400; color: #EEEDEA; }
  </style>
  <div class="tr-t"><h2 id="de-h">Notre démarche</h2><p>Quatre principes guident chaque projet.</p></div>
  <article><span>01</span><div><h3>Là où tout commence</h3><p>Le contexte d'abord : le paysage, la culture et le caractère unique de chaque lieu.</p></div><b aria-hidden="true">LIEU</b></article>
  <article><span>02</span><div><h3>Avec quoi nous construisons</h3><p>Des matériaux sincères, locaux autant que possible, choisis pour durer.</p></div><b aria-hidden="true">MATIÈRE</b></article>
</section>` },
  pied({ nom: "Trait", titre: "Parlons de votre projet", texte: "Maison, rénovation ou aménagement : décrivez-nous votre projet, nous revenons vers vous.", bouton: "Nous écrire →", email: "bonjour@trait-architecture.fr", fond: N, couleur: "#fff", police: T, align: "left",
    boutonStyle: "padding: 12px 20px; background: #fff; color: #1A1715; font-size: 12px; text-transform: uppercase;", extraCss: "#contact h2 { text-transform: uppercase; }" }),
];
export const journal = ["Plan : hero, projets, manifeste, demarche, contact"];
