// Modèle « Tablée » (29 nov. 2026) : design repris d'une maquette de restaurant envoyée par Jean (photo de table plein écran
// avec nom géant en capitales fines, barre de réservation noire, « à propos » sur fond grège avec photos décalées, carte en
// liste à gauche et grande photo d'assiette à droite, adresse et horaires dans un bloc noir). Textes originaux, aucune
// marque reprise. Photos du modèle seulement : le site d'un restaurant ne reprend jamais d'image inventée (photos du client).
export const nom = "Tablée";
export const slugBase = "tablee";
export const metier = "Restaurant";
export const design = {
  mode: "light", style: "Trattoria élégante", source: "bibliotheque",
  polices: { titres: "Italiana", texte: "Lato" },
  couleurs: { background: "#E4DCD6", foreground: "#111111", primary: "#111111", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EDEDED", border: "#CFC6BE", muted_foreground: "#55504B", accent: "#8E7F6A", secondary: "#EDEDED", ring: "#111111", on_accent: "#FFFFFF" },
};
const P = "food photography, natural window light, rustic, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A rustic wooden table with shared plates of fresh mediterranean food, glasses of white wine and a small vase of wildflowers, soft blurred background, ${P}.` },
  { id: "IMG_2", pour: "apropos", taille: "portrait_4_3", prompt: `A plate of fresh burrata with tomatoes and basil on a white table, a hand with a fork, ${P}.` },
  { id: "IMG_3", pour: "apropos", taille: "portrait_4_3", prompt: `A fork lifting spaghetti from a white plate of pasta, dark background, ${P}.` },
  { id: "IMG_4", pour: "carte", taille: "square_hd", prompt: `A refined dessert on a matte black plate, a scoop of cream with blueberries and basil on red berry sauce and crunchy granola, top view, dark moody, ${P}.` },
];
export const nav = [{ mot: "À propos", ancre: "apropos" }, { mot: "La carte", ancre: "carte" }, { mot: "Nous trouver", ancre: "contact" }];
const I = "'Italiana', serif";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Italiana&family=Lato:wght@400;700&display=swap");
    header.nav { position: absolute !important; left: 0; right: 0; top: 0; z-index: 20; background: transparent !important; border: 0 !important; }
    header.nav .nav__logo { display: grid; place-items: center; width: 56px; height: 56px; border: 1px solid rgb(255 255 255 / .8); border-radius: 50%; font-family: ${I}; font-size: 24px; color: #fff !important; }
    header.nav .nav__links { justify-content: flex-end; gap: 26px !important; } header.nav .nav__link { color: #fff !important; font-family: ${I}; font-size: 17px; letter-spacing: .04em; text-transform: uppercase; }
    header.nav .nav__toggle { color: #fff; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero" aria-label="Tablée">T</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#apropos">À propos</a></div><div class="nav__item"><a class="nav__link" href="#carte">La carte</a></div><div class="nav__item"><a class="nav__link" href="#contact">Nous trouver</a></div></nav>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ta-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(540px, 58vw, 760px) !important; padding: 0 24px !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(20 14 8 / .32); }
    #hero h1 { margin: 0; font-family: ${I}; font-weight: 400; font-size: clamp(72px, 11vw, 160px); line-height: .9; color: #fff !important; -webkit-text-fill-color: #fff; text-transform: uppercase; }
    #hero p { margin: 18px 0 0; font-family: ${I}; font-size: clamp(20px, 2.2vw, 30px); letter-spacing: .04em; color: #fff !important; -webkit-text-fill-color: #fff; }
  </style>
  <img src="IMG_1" alt="Une table dressée avec des assiettes à partager">
  <div><h1>Tablée</h1><p>Cuisine de saison, à partager entre amis</p></div>
</section>` },
  { id: "reserver", html: `<section id="reserver" class="section ta-res" aria-label="Réserver une table">
  <style>
    #reserver { padding: 14px 24px !important; background: #0E0E0E !important; }
    #reserver form { display: grid; grid-template-columns: 1fr 1fr 1.2fr 1fr; gap: 14px; max-width: 860px; margin: 0 auto; }
    #reserver label { display: flex; align-items: center; justify-content: center; height: 52px; background: #262626; color: #8A8A8A; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; }
    #reserver a { display: grid; place-items: center; height: 52px; background: #8E7F6A; color: #fff; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #reserver form { grid-template-columns: 1fr 1fr; } }
  </style>
  <form onsubmit="return false"><label>Date</label><label>Heure</label><label>Nombre de personnes</label><a href="#contact">Réserver</a></form>
</section>` },
  { id: "apropos", html: `<section id="apropos" class="section ta-ap" aria-labelledby="ap-h">
  <style>
    #apropos { padding: clamp(70px, 8vw, 110px) 24px !important; background: #E4DCD6 !important; }
    #apropos .ta-g { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 5vw, 70px); align-items: center; max-width: 1080px; margin: 0 auto; }
    #apropos h2 { margin: 0; font-family: ${I}; font-weight: 400; font-size: clamp(40px, 4vw, 56px); color: #111; } #apropos h2::after { content: ""; display: block; width: 56px; height: 1px; margin-top: 22px; background: #111; }
    #apropos p { margin: 26px 0 0; max-width: 420px; font-size: 14.5px; line-height: 1.75; color: #222; }
    #apropos .ta-ph { position: relative; height: clamp(380px, 38vw, 470px); } #apropos .ta-ph img { position: absolute; object-fit: cover; } #apropos .ta-a { left: 18%; top: 0; width: 42%; height: 66%; } #apropos .ta-b { right: 4%; bottom: 0; width: 44%; height: 76%; }
    @media (max-width: 767px) { #apropos .ta-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ta-g">
    <div><h2 id="ap-h">À propos</h2><p>Tablée est née d'une envie simple : cuisiner des produits de saison avec soin, et les servir comme à la maison. Des recettes généreuses, des assiettes à partager et une carte qui change au fil des arrivages.</p></div>
    <div class="ta-ph"><img class="ta-a" src="IMG_2" alt="Une assiette de burrata"><img class="ta-b" src="IMG_3" alt="Des spaghettis enroulés sur une fourchette"></div>
  </div>
</section>` },
  { id: "carte", html: `<section id="carte" class="section ta-carte" aria-labelledby="carte-h">
  <style>
    #carte { padding: 0 !important; background: #EDEDED !important; }
    #carte .ta-g { display: grid; grid-template-columns: .9fr 1.6fr; } #carte .ta-l { padding: clamp(60px, 8vw, 110px) clamp(24px, 6vw, 110px); }
    #carte h2 { margin: 0; font-family: ${I}; font-weight: 400; font-size: clamp(40px, 4vw, 56px); color: #111; }
    #carte ul { margin: 46px 0 0; padding: 0 0 0 30px; list-style: none; border-left: 1.5px solid #111; } #carte li { padding: 13px 0; font-size: 16px; letter-spacing: .06em; text-transform: uppercase; color: #111; } #carte li.on { color: #8E7F6A; } #carte li.on::after { content: "  ⟶"; }
    #carte img { width: 100%; height: 100%; min-height: 460px; object-fit: cover; }
    @media (max-width: 767px) { #carte .ta-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ta-g"><div class="ta-l"><h2 id="carte-h">La carte</h2><ul><li>Petit-déjeuner</li><li class="on">Brunch</li><li>Dîner</li><li>Vins</li><li>Cocktails</li></ul></div><img src="IMG_4" alt="Un dessert dans une assiette noire"></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing ta-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: #E4DCD6 !important; }
    #contact .ta-g { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; max-width: 1080px; margin: 0 auto; align-items: center; }
    #contact .ta-n { padding: clamp(40px, 5vw, 60px); background: #0E0E0E; color: #fff; text-align: center; }
    #contact h2, #contact h3 { margin: 0; font-family: ${I}; font-weight: 400; font-size: clamp(32px, 3vw, 42px); color: #fff; text-transform: uppercase; } #contact h3 { margin-top: 34px; }
    #contact .ta-n p { margin: 16px 0 0; font-size: 13px; letter-spacing: .08em; line-height: 1.7; text-transform: uppercase; }
    #contact .ta-r { font-family: ${I}; font-size: clamp(30px, 3vw, 42px); line-height: 1.5; text-transform: uppercase; color: #111; }
    #contact .ta-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1080px; margin: 50px auto 0; font-size: 12px; color: #55504B; }
    @media (max-width: 767px) { #contact .ta-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ta-g"><div class="ta-r">Instagram<br>Facebook</div><div class="ta-n"><h2 id="contact-h">Nous trouver</h2><p>Adresse du restaurant<br>Réservations par téléphone ou en ligne</p><h3>Horaires</h3><p>Du mardi au dimanche</p></div></div>
  <div class="ta-pied"><span>© Tablée · modèle de la bibliothèque Bingoo!</span><span>bonjour@tablee.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, reserver, apropos, carte, contact"];
