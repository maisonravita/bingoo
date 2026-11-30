// Modèle « Rosée » (30 nov. 2026) : journal en ligne bien-être et art de vivre, d'après une maquette envoyée par Jean
// (tons sauge et lin, logo fin centré, grande photo à la une avec « Découvrez le journal », barre de rubriques avec
// champ de recherche arrondi, « À lire absolument » en trois photos décalées, bloc d'accompagnement en bandes verticales).
// Textes originaux, aucune marque reprise.
export const nom = "Rosée";
export const slugBase = "rosee";
export const metier = "Journal en ligne bien-être et art de vivre";
export const design = {
  mode: "light", style: "Lin et sauge", source: "bibliotheque",
  polices: { titres: "Cormorant", texte: "Jost" },
  couleurs: { background: "#F3EFE8", foreground: "#2E302A", primary: "#6E745F", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#E7E1D6", border: "#DCD5C8", muted_foreground: "#6C6B62", accent: "#A9A68E", secondary: "#E7E1D6" },
};
const P = "calm lifestyle photography, soft natural light, muted sage and beige tones, minimalist, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A ceramic bowl of bright green matcha powder with a wooden spoon and a bamboo whisk on a grey stone table, long soft shadows, ${P}.` },
  { id: "IMG_2", pour: "lire", taille: "portrait_4_3", prompt: `Sliced figs and a small ceramic plate on a linen cloth in warm low sunlight, ${P}.` },
  { id: "IMG_3", pour: "lire", taille: "portrait_4_3", prompt: `A hand writing in an open notebook next to a cup of tea on a light wooden desk, morning light, no face, ${P}.` },
  { id: "IMG_4", pour: "lire", taille: "portrait_4_3", prompt: `Folded linen towels in sage and beige on a wooden stool beside a small vase of dried grasses, ${P}.` },
  { id: "IMG_5", pour: "accompagnement", taille: "portrait_4_3", prompt: `A woman seen from behind sitting cross-legged on a linen cushion by a bright window, meditating, plants around, ${P}.` },
];
export const nav = [{ mot: "Le journal", ancre: "lire" }, { mot: "Rubriques", ancre: "hero" }, { mot: "Accompagnement", ancre: "accompagnement" }, { mot: "Lettre", ancre: "contact" }];

const T = `"Cormorant", serif`, S = "#6E745F";
export const sections = [
  { id: "nav", html: `<header class="nav ro-nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Cormorant:wght@400;500&family=Jost:wght@300;400;500&display=swap");
    header.nav { background: #F3EFE8 !important; border: 0 !important; }
    header.nav .nav__bar { display: grid; grid-template-columns: 1fr auto 1fr; }
    header.nav .nav__logo { grid-column: 2; font-family: ${T}; font-size: 26px; letter-spacing: .3em; color: #2E302A !important; text-decoration: none; }
    header.nav .nav__links { grid-column: 1; grid-row: 1; gap: 4px !important; } header.nav .nav__link { color: #2E302A !important; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; }
    header.nav .nav__actions { grid-column: 3; justify-self: end; } header.nav .ro-go { font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: #2E302A; text-decoration: none; border-bottom: 1px solid #2E302A; }
    header.nav .nav__toggle { color: #2E302A; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">ROSÉE</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#lire">Le journal</a></div><div class="nav__item"><a class="nav__link" href="#accompagnement">Accompagnement</a></div></nav>
    <div class="nav__actions"><a class="ro-go" href="#contact">La lettre</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ro-hero">
  <style>
    #hero { padding: 0 !important; background: #F3EFE8 !important; min-height: 0 !important; }
    #hero .ro-une { position: relative; overflow: hidden; isolation: isolate; height: clamp(440px, 46vw, 640px); display: flex; align-items: flex-end; justify-content: space-between; padding: clamp(30px, 5vw, 70px); }
    #hero .ro-une > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero .ro-une::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(0deg, rgb(30 30 24 / .5), rgb(30 30 24 / 0) 55%); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(40px, 5vw, 70px); line-height: 1; letter-spacing: .04em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 12px 0 0; max-width: 340px; font-size: 14px; font-weight: 300; line-height: 1.55; color: rgb(255 255 255 / .9) !important; }
    #hero .ro-fleche { color: #fff; font-size: 34px; text-decoration: none; }
    #hero .ro-barre { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: clamp(14px, 3vw, 36px); padding: 16px 24px; border-bottom: 1px solid #DCD5C8; background: #fff; }
    #hero .ro-barre a { font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: #2E302A; text-decoration: none; }
    #hero .ro-barre b { font-size: 11px; font-weight: 500; letter-spacing: .16em; text-transform: uppercase; color: #2E302A; }
    #hero .ro-cherche { display: inline-flex; align-items: center; gap: 8px; padding: 8px 18px; border: 1px solid #2E302A; border-radius: 999px; }
  </style>
  <div class="ro-une">
    <img src="IMG_1" alt="Un bol de matcha et son fouet en bambou sur une table en pierre">
    <div><h1>Découvrez<br>le journal</h1><p>Recettes, rituels, voyages et lectures pour une vie plus douce et plus simple.</p></div>
    <a class="ro-fleche" href="#lire" aria-label="Lire">↓</a>
  </div>
  <div class="ro-barre"><b>Rubriques :</b><a href="#lire">Bien-être</a><a href="#lire">Recettes</a><a href="#lire">Maison</a><a href="#lire">Voyage</a><a href="#lire">Lectures</a><a class="ro-cherche" href="#lire"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>Chercher dans le journal</a></div>
</section>` },
  { id: "lire", html: `<section id="lire" class="section ro-lire" aria-labelledby="lire-h">
  <style>
    #lire { padding: clamp(60px, 7vw, 100px) 24px !important; background: #F3EFE8 !important; text-align: center; }
    #lire h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.6vw, 50px); letter-spacing: .08em; text-transform: uppercase; color: #2E302A; }
    #lire .ro-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(18px, 3vw, 40px); max-width: 1000px; margin: 40px auto 0; text-align: left; align-items: start; }
    #lire article:nth-child(2) { margin-top: -30px; } #lire article:nth-child(3) { margin-top: 30px; }
    #lire article img { display: block; width: 100%; aspect-ratio: 4 / 4.6; object-fit: cover; border-radius: 18px; }
    #lire small { display: block; margin-top: 14px; font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: ${S}; }
    #lire h3 { margin: 6px 0 0; font-family: ${T}; font-weight: 500; font-size: 22px; line-height: 1.2; color: #2E302A; }
    @media (max-width: 760px) { #lire .ro-g { grid-template-columns: 1fr; } #lire article:nth-child(n) { margin-top: 0; } }
  </style>
  <h2 id="lire-h">À lire absolument</h2>
  <div class="ro-g">
    <article><img src="IMG_2" alt="Figues fraîches sur un linge"><small>Recettes</small><h3>Trois desserts d'automne sans sucre ajouté</h3></article>
    <article><img src="IMG_3" alt="Un carnet ouvert et une tasse de thé"><small>Bien-être</small><h3>Écrire cinq minutes par jour : ce que ça change</h3></article>
    <article><img src="IMG_4" alt="Linge plié et bouquet de fleurs séchées"><small>Maison</small><h3>Un intérieur plus calme en dix gestes simples</h3></article>
  </div>
</section>` },
  { id: "accompagnement", html: `<section id="accompagnement" class="section ro-acc" aria-labelledby="acc-h">
  <style>
    #accompagnement { padding: clamp(60px, 7vw, 100px) 24px !important; background: #fff !important; }
    #accompagnement .ro-tete { text-align: center; }
    #accompagnement h2 { margin: 0 auto; max-width: 620px; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.4vw, 46px); line-height: 1.1; letter-spacing: .06em; text-transform: uppercase; color: #2E302A; }
    #accompagnement .ro-tete a { display: inline-block; margin-top: 14px; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: #2E302A; }
    #accompagnement .ro-g { display: grid; grid-template-columns: 1.6fr repeat(3, 54px) 1fr; gap: 0; max-width: 1000px; margin: 44px auto 0; min-height: 360px; border: 1px solid #DCD5C8; }
    #accompagnement .ro-txt { padding: clamp(24px, 3vw, 40px); } #accompagnement h3 { margin: 0; font-family: ${T}; font-weight: 400; font-size: 30px; color: #2E302A; }
    #accompagnement .ro-txt p { margin: 14px 0 0; max-width: 380px; font-size: 13.5px; font-weight: 300; line-height: 1.7; color: #4E5048; }
    #accompagnement .ro-bande { writing-mode: vertical-rl; transform: rotate(180deg); display: flex; align-items: center; justify-content: flex-end; padding: 20px 0; font-size: 10.5px; letter-spacing: .2em; text-transform: uppercase; color: #fff; }
    #accompagnement .ro-bande:nth-child(2) { background: #A9A68E; } #accompagnement .ro-bande:nth-child(3) { background: #8C907A; } #accompagnement .ro-bande:nth-child(4) { background: ${S}; }
    #accompagnement .ro-g img { width: 100%; height: 100%; object-fit: cover; }
    @media (max-width: 760px) { #accompagnement .ro-g { grid-template-columns: 1fr; } #accompagnement .ro-bande { writing-mode: horizontal-tb; transform: none; padding: 12px 20px; } #accompagnement .ro-g img { height: 280px; } }
  </style>
  <div class="ro-tete"><h2 id="acc-h">Ensemble, construisons ta version la plus sereine</h2><a href="#contact">Découvrir ma méthode</a></div>
  <div class="ro-g">
    <div class="ro-txt"><h3>Découvrir</h3><p>Un premier échange pour comprendre ton rythme, tes envies et ce qui te pèse aujourd'hui. On part de ta vraie vie, pas d'un programme tout fait.</p></div>
    <div class="ro-bande">Étape 1</div><div class="ro-bande">Étape 2</div><div class="ro-bande">Étape 3</div>
    <img src="IMG_5" alt="Une personne médite près d'une fenêtre lumineuse">
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing ro-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: ${S} !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 600px; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.8vw, 50px); line-height: 1.08; color: #fff; }
    #contact p { margin: 14px auto 0; max-width: 420px; font-size: 13.5px; font-weight: 300; line-height: 1.6; color: rgb(255 255 255 / .85); }
    #contact .ro-go { display: inline-block; margin-top: 24px; padding: 11px 24px; border-radius: 999px; background: #F3EFE8; color: #2E302A; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; text-decoration: none; }
    #contact .ro-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1000px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .25); font-size: 11.5px; color: rgb(255 255 255 / .7); }
  </style>
  <h2 id="contact-h">Une lettre douce, un dimanche sur deux.</h2>
  <p>Les nouveaux articles, une recette et un petit rituel à essayer. Rien d'autre.</p>
  <a class="ro-go" href="mailto:bonjour@rosee.fr">Recevoir la lettre</a>
  <div class="ro-pied"><span>© Rosée · modèle de la bibliothèque Bingoo!</span><span>bonjour@rosee.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, lire, accompagnement, contact"];
