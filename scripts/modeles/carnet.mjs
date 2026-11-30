// Modèle « Carnet » (30 nov. 2026) : blog de voyage, d'après une maquette envoyée par Jean (fond crème, logo en capitales
// à empattements, premier écran en deux : grand titre à gauche, photo de côte qui déborde à droite ; « Destination à la
// une » centrée avec large photo ; derniers récits en cartes avec rubrique et temps de lecture ; pied vert sapin).
// Textes originaux, aucune marque reprise.
export const nom = "Carnet";
export const slugBase = "carnet";
export const metier = "Blog de voyage (récits, guides, carnets de route)";
export const design = {
  mode: "light", style: "Carnet crème", source: "bibliotheque",
  polices: { titres: "Newsreader", texte: "Inter" },
  couleurs: { background: "#F6F1E7", foreground: "#1E2A24", primary: "#24392F", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#ECE4D4", border: "#E1D8C6", muted_foreground: "#5F675F", accent: "#C9B994", secondary: "#ECE4D4" },
};
const P = "travel photography, natural light, rich colors, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: "portrait_4_3", prompt: `Colorful old fishing village of tall pastel houses perched on a rocky cliff above a deep blue sea, Mediterranean coast, late afternoon sun, ${P}.` },
  { id: "IMG_2", pour: "une", taille: { width: 1920, height: 800 }, prompt: `Wide view of a hillside seaside village with colorful houses, a small harbour with boats and an old stone tower on the cliff, Mediterranean coast, golden light, ${P}.` },
  { id: "IMG_3", pour: "recits", taille: "landscape_4_3", prompt: `Rolling green hills with rows of vines and a lone cypress-lined farmhouse in Tuscany, warm evening light, ${P}.` },
  { id: "IMG_4", pour: "recits", taille: "landscape_4_3", prompt: `A quiet narrow street of old wooden houses with lanterns in a historic Japanese district, soft morning light, ${P}.` },
  { id: "IMG_5", pour: "recits", taille: "landscape_4_3", prompt: `Rocky Greek island coastline with turquoise coves and a white chapel on the hill, clear sky, ${P}.` },
  { id: "IMG_6", pour: "recits", taille: "landscape_4_3", prompt: `A five-storey wooden pagoda above traditional rooftops in an old Japanese town at dusk, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "À la une", ancre: "une" }, { mot: "Récits", ancre: "recits" }, { mot: "Newsletter", ancre: "contact" }];

const T = `"Newsreader", serif`, V = "#24392F";
const carte = (img, alt, cat, titre, min) => `<article><img src="${img}" alt="${alt}"><small>${cat}</small><h3>${titre}</h3><span class="cn-min">${min} min de lecture</span></article>`;
export const sections = [
  { id: "nav", html: `<header class="nav cn-nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Inter:wght@400;500;600&display=swap");
    header.nav { background: #F6F1E7 !important; border: 0 !important; border-bottom: 1px solid #E1D8C6 !important; }
    header.nav .nav__logo { font-family: ${T}; font-size: 21px; letter-spacing: .06em; color: #1E2A24 !important; text-decoration: none; }
    header.nav .nav__links { justify-content: center; gap: 14px !important; } header.nav .nav__link { color: #1E2A24 !important; font-size: 13px; }
    header.nav .nav__item:first-child .nav__link { border-bottom: 1.5px solid #1E2A24; }
    header.nav .cn-loupe { color: #1E2A24; display: inline-flex; } header.nav .nav__toggle { color: #1E2A24; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">CARNET DE ROUTE</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#une">Destinations</a></div><div class="nav__item"><a class="nav__link" href="#recits">Guides</a></div><div class="nav__item"><a class="nav__link" href="#recits">Récits</a></div></nav>
    <div class="nav__actions"><a class="cn-loupe" href="#recits" aria-label="Chercher"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero cn-hero">
  <style>
    #hero { padding: 0 !important; background: #F6F1E7 !important; min-height: 0 !important; }
    #hero .cn-g { display: grid; grid-template-columns: 1fr 1.25fr; align-items: center; max-width: 1440px; margin: 0 auto; }
    #hero .cn-txt { padding: clamp(50px, 6vw, 90px) clamp(24px, 3vw, 40px) clamp(50px, 6vw, 90px) max(24px, calc((100vw - 1180px) / 2)); position: relative; z-index: 1; }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(44px, 5.2vw, 74px); line-height: 1.02; letter-spacing: -.01em; color: #1E2A24 !important; -webkit-text-fill-color: #1E2A24; margin-right: -12vw; }
    #hero p { margin: 18px 0 0; max-width: 380px; font-size: 15px; line-height: 1.55; color: #3E4840 !important; }
    #hero .cn-go { display: inline-block; margin-top: 26px; padding: 12px 20px; background: #E1D5BC; color: #1E2A24; font-size: 13px; font-weight: 500; text-decoration: none; }
    #hero .cn-g > img { width: 100%; height: clamp(420px, 42vw, 600px); object-fit: cover; }
    @media (max-width: 899px) { #hero .cn-g { grid-template-columns: 1fr; } #hero h1 { margin-right: 0; } #hero .cn-g > img { height: 360px; } }
  </style>
  <div class="cn-g">
    <div class="cn-txt"><h1>Partez ailleurs, prenez le temps.</h1><p>Récits, guides pratiques et bonnes adresses pour les voyageurs curieux.</p><a class="cn-go" href="#recits">Lire les récits</a></div>
    <img src="IMG_1" alt="Village coloré perché sur une falaise au bord de la mer">
  </div>
</section>` },
  { id: "une", html: `<section id="une" class="section cn-une" aria-labelledby="une-h">
  <style>
    #une { padding: clamp(60px, 7vw, 100px) 24px 0 !important; background: #F6F1E7 !important; text-align: center; }
    #une small { font-size: 10px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: #5F675F; }
    #une h2 { margin: 10px 0 0; font-family: ${T}; font-weight: 400; font-size: clamp(36px, 4.2vw, 58px); color: #1E2A24; }
    #une p { margin: 12px auto 0; max-width: 520px; font-size: 14px; line-height: 1.6; color: #5F675F; }
    #une img { display: block; width: 100%; max-width: 1000px; height: clamp(260px, 30vw, 420px); margin: 30px auto 0; object-fit: cover; }
  </style>
  <small>Destination à la une</small>
  <h2 id="une-h">L'art de voyager lentement</h2>
  <p>Trois semaines le long de la côte, sans réveil ni programme serré : nos étapes, nos tables et nos plus belles surprises.</p>
  <img src="IMG_2" alt="Village de bord de mer aux maisons colorées">
</section>` },
  { id: "recits", html: `<section id="recits" class="section cn-recits" aria-labelledby="recits-h">
  <style>
    #recits { padding: clamp(60px, 7vw, 100px) 24px !important; background: #F6F1E7 !important; }
    #recits .cn-in { max-width: 1000px; margin: 0 auto; }
    #recits h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(28px, 3vw, 40px); color: #1E2A24; }
    #recits .cn-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; margin-top: 26px; }
    #recits article img { display: block; width: 100%; aspect-ratio: 4 / 3.4; object-fit: cover; }
    #recits small { display: block; margin-top: 12px; font-size: 9.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #5F675F; }
    #recits h3 { margin: 6px 0 0; font-family: ${T}; font-weight: 400; font-size: 20px; line-height: 1.2; color: #1E2A24; }
    #recits .cn-min { display: inline-block; margin-top: 10px; padding: 4px 8px; background: #E1D5BC; font-size: 10.5px; color: #3E4840; }
    @media (max-width: 899px) { #recits .cn-g { grid-template-columns: 1fr 1fr; } } @media (max-width: 520px) { #recits .cn-g { grid-template-columns: 1fr; } }
  </style>
  <div class="cn-in">
    <h2 id="recits-h">Derniers récits</h2>
    <div class="cn-g">
      ${carte("IMG_3", "Collines de vignes en Toscane", "Italie", "La campagne toscane à vélo, d'un village à l'autre", 7)}
      ${carte("IMG_4", "Ruelle de maisons en bois au Japon", "Japon", "Kyoto au petit matin, avant tout le monde", 6)}
      ${carte("IMG_5", "Criques turquoise d'une île grecque", "Grèce", "Une semaine d'île en île, sans voiture", 9)}
      ${carte("IMG_6", "Pagode au-dessus des toits", "Japon", "Nos adresses pour manger comme chez l'habitant", 5)}
    </div>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing cn-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: ${V} !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 620px; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.8vw, 50px); line-height: 1.08; color: #fff; }
    #contact p { margin: 14px auto 0; max-width: 440px; font-size: 13.5px; line-height: 1.6; color: rgb(255 255 255 / .78); }
    #contact .cn-go { display: inline-block; margin-top: 24px; padding: 12px 22px; background: #E1D5BC; color: #1E2A24; font-size: 13px; font-weight: 500; text-decoration: none; }
    #contact .cn-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1000px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .2); font-size: 11.5px; color: rgb(255 255 255 / .65); }
  </style>
  <h2 id="contact-h">Le prochain récit, directement chez vous.</h2>
  <p>Un e-mail par mois avec nos nouveaux carnets, nos guides et une adresse coup de cœur.</p>
  <a class="cn-go" href="mailto:bonjour@carnet-de-route.fr">Recevoir les récits</a>
  <div class="cn-pied"><span>© Carnet de route · modèle de la bibliothèque Bingoo!</span><span>bonjour@carnet-de-route.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, une, recits, contact"];
