// Modèle « Bâtisse » (29 nov. 2026) : design repris d'une maquette d'entreprise de construction envoyée par Jean (grande
// photo de chantier en contre-plongée avec titre géant en capitales, à propos à gauche, deux photos décalées encadrées
// de filets à droite). Textes originaux, aucune marque reprise.
export const nom = "Bâtisse";
export const slugBase = "batisse";
export const metier = "Entreprise du bâtiment";
export const design = {
  mode: "light", style: "Chantier brut", source: "bibliotheque",
  polices: { titres: "Archivo", texte: "Archivo" },
  couleurs: { background: "#FFFFFF", foreground: "#111111", primary: "#111111", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F2F0EC", border: "#DDDAD3", muted_foreground: "#55524C", accent: "#D9622B", secondary: "#F2F0EC", ring: "#111111", on_accent: "#FFFFFF" },
};
const P = "construction photography, natural light, realistic, high detail, no text, no logo, no watermark, no company name on clothes or machines";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Low angle view of a building under construction with concrete pillars, rusty steel rebar and tall cranes, workers in orange vests on top, overcast blue-grey sky, ${P}.` },
  { id: "IMG_2", pour: "apropos", taille: "portrait_4_3", prompt: `Two site workers in high visibility vests and boots standing in a large empty concrete floor of a new building with columns and puddles, seen from behind, ${P}.` },
  { id: "IMG_3", pour: "apropos", taille: "square_hd", prompt: `Top view of a construction worker's hands with a white helmet nearby reviewing building plans on a metal table with tools, ${P}.` },
  { id: "IMG_4", pour: "metiers", taille: "landscape_4_3", prompt: `A craftsman installing large windows in a new modern house, scaffolding, morning light, ${P}.` },
  { id: "IMG_5", pour: "metiers", taille: "landscape_4_3", prompt: `A bright renovated kitchen and living room with new wooden floor and white walls, just finished, ${P}.` },
  { id: "IMG_6", pour: "metiers", taille: "landscape_4_3", prompt: `Roofers laying new tiles on a house roof under a blue sky, ${P}.` },
];
export const nav = [{ mot: "Qui sommes-nous", ancre: "apropos" }, { mot: "Nos métiers", ancre: "metiers" }, { mot: "Réalisations", ancre: "metiers" }, { mot: "Contact", ancre: "contact" }];
const A = "'Archivo', sans-serif";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&display=swap");
    header.nav { position: absolute !important; left: 0; right: 0; top: 0; z-index: 20; background: transparent !important; border-bottom: 1px solid rgb(255 255 255 / .35) !important; }
    header.nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: #fff !important; font-family: ${A}; font-weight: 700; font-size: 18px; text-transform: uppercase; }
    header.nav .nav__links { justify-content: center; gap: 6px !important; } header.nav .nav__link { color: #fff !important; font-size: 12px; font-weight: 500; }
    header.nav .ba-go { padding: 8px 14px; border: 1px solid #fff; color: #fff; font-size: 12px; text-decoration: none; } header.nav .nav__toggle { color: #fff; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><svg width="26" height="20" viewBox="0 0 26 20" aria-hidden="true"><path d="M1 19V7l6-5 6 5v12M13 19V9l6-5 6 5v10" fill="none" stroke="#fff" stroke-width="2"/></svg>Bâtisse</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#apropos">Qui sommes-nous</a></div><div class="nav__item"><a class="nav__link" href="#metiers">Nos métiers</a></div><div class="nav__item"><a class="nav__link" href="#metiers">Réalisations</a></div></nav>
    <div class="nav__actions"><a class="ba-go" href="#contact">Contact</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ba-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(560px, 62vw, 800px) !important; padding: 0 24px clamp(50px, 6vw, 80px) !important; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgb(10 10 10 / .25), rgb(10 10 10 / .15) 40%, rgb(10 10 10 / .6)); }
    #hero h1 { margin: 0 0 clamp(70px, 9vw, 140px); font-family: ${A}; font-weight: 600; font-size: clamp(54px, 9vw, 130px); line-height: .9; letter-spacing: -.02em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 0; max-width: 560px; font-size: 15px; line-height: 1.5; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero .ba-l { display: inline-block; margin-top: 10px; padding-bottom: 3px; border-bottom: 1px solid #fff; color: #fff !important; font-size: 13px; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un bâtiment en construction avec ses grues">
  <h1>Construit pour vous.</h1>
  <p>Chez nous, votre projet passe en premier. Notre savoir-faire, notre équipe et notre exigence pour le réaliser bien, du premier coup.</p>
  <a class="ba-l" href="#metiers">Nos réalisations</a>
</section>` },
  { id: "apropos", html: `<section id="apropos" class="section ba-ap" aria-labelledby="ap-h">
  <style>
    #apropos { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; }
    #apropos .ba-g { display: grid; grid-template-columns: 1fr 1.25fr; gap: clamp(30px, 5vw, 70px); max-width: 1100px; margin: 0 auto; align-items: start; }
    #apropos small { font-size: 11px; font-weight: 500; letter-spacing: .04em; text-transform: uppercase; color: #111; }
    #apropos h2 { margin: 22px 0 0; font-family: ${A}; font-weight: 700; font-size: clamp(28px, 2.8vw, 40px); line-height: 1.12; text-transform: uppercase; color: #111; }
    #apropos p { margin: 22px 0 0; max-width: 430px; font-size: 14px; line-height: 1.6; color: #333; }
    #apropos .ba-bt { display: inline-block; margin-top: 22px; padding: 6px 14px; background: #111; color: #fff; font-size: 12px; text-decoration: none; }
    #apropos .ba-ph { position: relative; height: clamp(440px, 46vw, 580px); }
    #apropos .ba-ph::before { content: ""; position: absolute; left: 20%; top: 4%; width: 60%; height: 82%; border: 1px solid #111; }
    #apropos .ba-ph img { position: absolute; object-fit: cover; } #apropos .ba-a { right: 0; top: 0; width: 56%; height: 70%; } #apropos .ba-b { left: 0; bottom: 0; width: 48%; height: 52%; }
    @media (max-width: 767px) { #apropos .ba-g { grid-template-columns: 1fr; } #apropos .ba-ph { height: 420px; } }
  </style>
  <div class="ba-g">
    <div><small>Qui sommes-nous</small><h2 id="ap-h">Des gens avant tout. Alignés dès le départ. Toujours une solution.</h2><p>Nous sommes une entreprise générale du bâtiment convaincue que les beaux chantiers commencent avec des gens de confiance. Notre façon de travailler repose sur l'écoute, la clarté et l'engagement : votre projet, nous le construisons comme si c'était le nôtre.</p><a class="ba-bt" href="#contact">Nous connaître</a></div>
    <div class="ba-ph"><img class="ba-a" src="IMG_2" alt="Deux ouvriers sur un plateau en béton"><img class="ba-b" src="IMG_3" alt="Des plans de construction et des outils"></div>
  </div>
</section>` },
  { id: "metiers", html: `<section id="metiers" class="section ba-me" aria-labelledby="me-h">
  <style>
    #metiers { padding: clamp(80px, 9vw, 120px) 24px !important; background: #F2F0EC !important; }
    #metiers .ba-in { max-width: 1100px; margin: 0 auto; } #metiers small { font-size: 11px; font-weight: 500; text-transform: uppercase; color: #111; }
    #metiers h2 { margin: 16px 0 0; font-family: ${A}; font-weight: 700; font-size: clamp(30px, 3vw, 42px); text-transform: uppercase; color: #111; }
    #metiers .ba-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 40px; } #metiers img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
    #metiers h3 { margin: 16px 0 0; font-family: ${A}; font-weight: 600; font-size: 17px; text-transform: uppercase; color: #111; } #metiers article p { margin: 8px 0 0; font-size: 13.5px; line-height: 1.55; color: #444; }
    @media (max-width: 767px) { #metiers .ba-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ba-in"><small>Ce que nous faisons</small><h2 id="me-h">Nos métiers</h2>
    <div class="ba-g">
      <article><img src="IMG_4" alt="Pose de grandes fenêtres"><h3>Construction neuve</h3><p>Maisons et bâtiments, du gros œuvre aux finitions, avec un seul interlocuteur.</p></article>
      <article><img src="IMG_5" alt="Une pièce rénovée"><h3>Rénovation</h3><p>Appartements, maisons et locaux remis à neuf, dans les délais annoncés.</p></article>
      <article><img src="IMG_6" alt="Des couvreurs sur un toit"><h3>Toiture et extension</h3><p>Charpente, couverture et agrandissements réalisés par nos équipes.</p></article>
    </div></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing ba-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 8vw, 100px) 24px 28px !important; background: #111 !important; color: #fff; }
    #contact .ba-in { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 24px; max-width: 1100px; margin: 0 auto; }
    #contact h2 { margin: 0; font-family: ${A}; font-weight: 700; font-size: clamp(34px, 4vw, 56px); line-height: 1; text-transform: uppercase; color: #fff; }
    #contact a.ba-go { padding: 12px 22px; border: 1px solid #fff; color: #fff; font-size: 13px; text-decoration: none; }
    #contact .ba-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1100px; margin: 50px auto 0; padding-top: 18px; border-top: 1px solid #333; font-size: 12px; color: #999; }
  </style>
  <div class="ba-in"><h2 id="contact-h">Parlons de<br>votre projet.</h2><a class="ba-go" href="mailto:bonjour@batisse.fr">Demander un devis</a></div>
  <div class="ba-pied"><span>© Bâtisse · modèle de la bibliothèque Bingoo!</span><span>bonjour@batisse.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, apropos, metiers, contact"];
