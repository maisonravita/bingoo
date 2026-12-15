// Modèle « Levain » (29 nov. 2026) : design repris d'une maquette de boulangerie envoyée par Jean (titre à empattements
// avec un mot en italique orange, pastilles « fait aujourd'hui », photo de baguettes dans un panier sur bloc orange, trois
// produits en cartes avec prix, mosaïque de trois photos et texte, philosophie et précommande dans un bloc brun).
// Textes originaux, aucune marque reprise. Photos du modèle seulement : le site d'une boulangerie ne reprend jamais
// d'image inventée (photos du client).
export const nom = "Levain";
export const slugBase = "levain";
export const metier = "Boulangerie artisanale";
export const design = {
  mode: "light", style: "Mie dorée", source: "bibliotheque",
  polices: { titres: "Libre Baskerville", texte: "Nunito Sans" },
  couleurs: { background: "#FBF6F3", foreground: "#1D1A17", primary: "#F2A12E", on_primary: "#1D1A17", card: "#FFFFFF", muted: "#F4ECE6", border: "#ECE2D9", muted_foreground: "#5B544D", accent: "#F2A12E", secondary: "#4A3330", ring: "#1D1A17", on_accent: "#1D1A17" },
};
const P = "bakery food photography, warm golden light, saturated orange and yellow backdrop, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: "landscape_4_3", prompt: `Three long crusty french baguettes leaning in a black wire basket, a sliced loaf on a wooden board and a yellow linen cloth, warm orange background, ${P}.` },
  { id: "IMG_2", pour: "produits", taille: "landscape_4_3", prompt: `Two stacked seeded bagels with sesame and poppy seeds on a mustard yellow background, ${P}.` },
  { id: "IMG_3", pour: "produits", taille: "landscape_4_3", prompt: `A round rustic country sourdough loaf with a crackly scored crust on a mustard yellow background, ${P}.` },
  { id: "IMG_4", pour: "produits", taille: "landscape_4_3", prompt: `A stack of four chocolate chip cookies with chocolate chunks on a mustard yellow background, ${P}.` },
  { id: "IMG_5", pour: "art", taille: "landscape_4_3", prompt: `Golden croissants and a sliced brioche in a wicker basket with a small dish of butter on an orange tablecloth, ${P}.` },
  { id: "IMG_6", pour: "art", taille: "landscape_4_3", prompt: `Hands of a baker shaping soft dough balls on a floured orange surface, ${P}.` },
  { id: "IMG_7", pour: "art", taille: { width: 1600, height: 900 }, prompt: `A ball of dough on a heap of flour with blocks of butter, a wooden rolling pin, eggs and a glass of milk on a terracotta surface, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Nos pains", ancre: "produits" }, { mot: "Le fournil", ancre: "art" }, { mot: "Contact", ancre: "contact" }];
const L = "'Libre Baskerville', serif", O = "#F2A12E";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Nunito+Sans:wght@400;600;700&display=swap");
    header.nav { background: #FBF6F3 !important; border: 0 !important; }
    header.nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; font-family: ${L}; font-weight: 700; font-size: 15px; letter-spacing: .08em; text-transform: uppercase; color: #1D1A17 !important; }
    header.nav .nav__logo i { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: ${O}; font-style: normal; font-size: 13px; }
    header.nav .nav__links { justify-content: flex-end; gap: 6px !important; } header.nav .nav__link { color: #1D1A17 !important; font-size: 13px; font-weight: 600; }
    header.nav .le-go { padding: 9px 20px; border: 1.5px solid #1D1A17; border-radius: 999px; background: ${O}; color: #1D1A17; font-size: 12.5px; font-weight: 700; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><i aria-hidden="true">✿</i>Levain</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#produits">Nos pains</a></div><div class="nav__item"><a class="nav__link" href="#art">Le fournil</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <div class="nav__actions"><a class="le-go" href="#contact">Commander</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair le-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; padding: clamp(70px, 8vw, 110px) 0 clamp(60px, 7vw, 90px) clamp(24px, 9vw, 140px) !important; background: #FBF6F3 !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero .le-g { display: grid; grid-template-columns: 1fr 1.25fr; gap: 30px; align-items: center; }
    #hero small { font-size: 11px; font-weight: 600; color: #5B544D; }
    #hero h1 { margin: 12px 0 0; font-family: ${L}; font-weight: 700; font-size: clamp(44px, 5vw, 70px); line-height: 1.12; color: #1D1A17 !important; -webkit-text-fill-color: #1D1A17; } #hero h1 em { font-weight: 400; color: ${O} !important; -webkit-text-fill-color: ${O}; }
    #hero p { margin: 22px 0 0; max-width: 380px; font-size: 14px; line-height: 1.55; color: #3A342F !important; -webkit-text-fill-color: #3A342F; }
    #hero .le-bts { display: flex; gap: 12px; margin-top: 30px; } #hero .le-bts a { padding: 10px 22px; border: 1.5px solid #1D1A17; border-radius: 999px; font-size: 12.5px; font-weight: 700; text-decoration: none; color: #1D1A17 !important; } #hero .le-bts a:first-child { background: ${O}; }
    #hero .le-ph { position: relative; } #hero .le-ph::before { content: ""; position: absolute; left: 0; right: 0; top: 18%; bottom: 0; border-radius: 22px 0 0 22px; background: ${O}; }
    #hero .le-ph img { position: relative; display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 22px 0 0 22px; }
    #hero .le-badge { position: absolute; left: -36px; top: 16%; z-index: 2; display: grid; place-items: center; width: 92px; height: 92px; border: 1.5px solid #1D1A17; border-radius: 50%; background: #FBF6F3; font-size: 11px; font-weight: 700; line-height: 1.2; text-align: center; color: #1D1A17; }
    @media (max-width: 767px) { #hero { padding-right: 24px !important; } #hero .le-g { grid-template-columns: 1fr; } #hero .le-badge { left: 10px; } }
  </style>
  <div class="le-g">
    <div><small>Fait aujourd'hui · Levain naturel · Beurre</small><h1>Le bon goût <em>du pain</em></h1><p>Pains, croissants et biscuits faits maison, avec une fermentation lente de dix-huit heures. Pas d'additifs, seulement de bons ingrédients.</p><div class="le-bts"><a href="#produits">Voir nos pains</a><a href="#art">Le fournil</a></div></div>
    <div class="le-ph"><span class="le-badge">100 %<br>fait<br>maison</span><img src="IMG_1" alt="Des baguettes dans un panier"></div>
  </div>
</section>` },
  { id: "produits", html: `<section id="produits" class="section le-pr" aria-labelledby="pr-h">
  <style>
    #produits { padding: clamp(70px, 8vw, 100px) 24px !important; background: #fff !important; }
    #produits .le-in { max-width: 960px; margin: 0 auto; } #produits h2 { margin: 0; font-family: ${L}; font-weight: 400; font-size: clamp(30px, 3vw, 40px); color: #1D1A17; } #produits h2 em { color: ${O}; }
    #produits .le-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 36px; }
    #produits article { overflow: hidden; border: 1px solid #ECE2D9; border-radius: 16px; } #produits img { width: 100%; aspect-ratio: 4 / 3.6; object-fit: cover; }
    #produits article div { padding: 18px 20px 22px; } #produits h3 { margin: 0; font-family: ${L}; font-weight: 400; font-size: 17px; color: #1D1A17; } #produits article p { margin: 10px 0 0; font-size: 12.5px; color: #5B544D; } #produits b { display: block; margin-top: 14px; font-size: 13px; color: #8A3B4A; }
    @media (max-width: 767px) { #produits .le-g { grid-template-columns: 1fr; } }
  </style>
  <div class="le-in"><h2 id="pr-h">Ce qu'on cuit <em>chaque jour</em></h2>
    <div class="le-g">
      <article><img src="IMG_2" alt="Des bagels aux graines"><div><h3>Bagel aux graines</h3><p>Croûte au sésame, mie moelleuse.</p><b>2,50 €</b></div></article>
      <article><img src="IMG_3" alt="Un pain de campagne au levain"><div><h3>Pain de campagne</h3><p>Dix-huit heures de fermentation, croûte qui craque.</p><b>4,20 €</b></div></article>
      <article><img src="IMG_4" alt="Des cookies aux pépites de chocolat"><div><h3>Cookies au chocolat</h3><p>Croustillants dehors, fondants dedans. Par six.</p><b>6,00 €</b></div></article>
    </div></div>
</section>` },
  { id: "art", html: `<section id="art" class="section le-art" aria-labelledby="art-h">
  <style>
    #art { padding: clamp(40px, 5vw, 70px) 24px clamp(70px, 8vw, 100px) 0 !important; background: #fff !important; }
    #art .le-g { display: grid; grid-template-columns: 1.45fr 1fr; gap: clamp(30px, 5vw, 70px); align-items: center; }
    #art .le-mos { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; } #art .le-mos img { width: 100%; height: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 14px; } #art .le-mos img:last-child { grid-column: 1 / -1; aspect-ratio: 16 / 7; }
    #art h2 { margin: 0; font-family: ${L}; font-weight: 400; font-size: clamp(30px, 3vw, 42px); line-height: 1.25; color: #1D1A17; } #art h2 em { color: ${O}; }
    #art p { margin: 18px 0 0; max-width: 340px; font-size: 13px; line-height: 1.6; color: #3A342F; }
    #art a { display: inline-block; margin-top: 18px; padding: 8px 22px; border: 1.5px solid #1D1A17; border-radius: 999px; font-size: 12px; font-weight: 700; color: #1D1A17; text-decoration: none; }
    @media (max-width: 767px) { #art { padding-left: 24px !important; } #art .le-g { grid-template-columns: 1fr; } }
  </style>
  <div class="le-g"><div class="le-mos"><img src="IMG_5" alt="Des croissants dans un panier"><img src="IMG_6" alt="Un boulanger façonne la pâte"><img src="IMG_7" alt="Une boule de pâte, de la farine et du beurre"></div>
    <div><h2 id="art-h">Pourquoi le pain est un <em>savoir-faire</em> ?</h2><p>De la technique, de la patience et de bons ingrédients. Nous travaillons le beurre à la main, laissons la pâte fermenter lentement et cuisons en petites fournées pour un goût que l'on sent.</p><a href="#contact">En savoir plus</a></div></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing le-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: #FBF6F3 !important; }
    #contact .le-g { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; max-width: 960px; margin: 0 auto; align-items: start; }
    #contact h2, #contact h3 { margin: 0; font-family: ${L}; font-weight: 400; font-size: clamp(26px, 2.6vw, 34px); color: #1D1A17; }
    #contact .le-ph p { margin: 12px 0 0; font-size: 15px; color: #3A342F; } #contact ul { margin: 18px 0 0; padding: 0; list-style: none; } #contact li { margin: 6px 0; font-size: 13.5px; color: #3A342F; } #contact li::before { content: "✓  "; color: ${O}; }
    #contact .le-pre { padding: 34px; border-radius: 18px; background: #4A3330; color: #fff; } #contact .le-pre h3 { color: #fff; } #contact .le-pre p { margin: 14px 0 0; font-size: 12.5px; color: rgb(255 255 255 / .7); }
    #contact .le-pre a { display: inline-block; margin-top: 22px; padding: 9px 22px; border-radius: 999px; background: ${O}; color: #1D1A17; font-size: 12.5px; font-weight: 700; text-decoration: none; }
    #contact .le-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 960px; margin: 50px auto 0; padding-top: 18px; border-top: 1px solid #ECE2D9; font-size: 12px; color: #5B544D; }
    @media (max-width: 767px) { #contact .le-g { grid-template-columns: 1fr; } }
  </style>
  <div class="le-g">
    <div class="le-ph"><h2 id="contact-h">Notre façon de faire</h2><p>Patience, goût et bons produits. Une fermentation longue, peu de levure, des ingrédients simples.</p><ul><li>Levain naturel</li><li>Farines moulues sur meule de pierre</li><li>Beurre et œufs de la région</li><li>Petites fournées toute la journée</li></ul></div>
    <div class="le-pre"><h3>Précommandes</h3><p>Réservez vos pains préférés pour le lendemain : commande avant 18 h.</p><a href="mailto:bonjour@levain.fr">Envoyer ma commande</a></div>
  </div>
  <div class="le-pied"><span>© Levain · modèle de la bibliothèque Bingoo!</span><span>bonjour@levain.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, produits, art, contact"];
