// Modèle « Rasoir » (29 nov. 2026) : design repris d'une maquette de barbier envoyée par Jean (fond noir, nom en capitales
// étroites centré, grande photo d'un barbier au travail avec titre en capitales et deux boutons, trois valeurs en colonnes,
// galerie de quatre photos). Textes originaux, aucune marque reprise.
export const nom = "Rasoir";
export const slugBase = "rasoir";
export const metier = "Barbier";
export const design = {
  mode: "dark", style: "Barbier noir", source: "bibliotheque",
  polices: { titres: "Oswald", texte: "Roboto Condensed" },
  couleurs: { background: "#0B0B0B", foreground: "#FFFFFF", primary: "#FFFFFF", on_primary: "#0B0B0B", card: "#151515", muted: "#1C1C1C", border: "#2A2A2A", muted_foreground: "#B5B5B5", accent: "#C9A46A", secondary: "#1C1C1C", ring: "#FFFFFF", on_accent: "#0B0B0B" },
};
const P = "moody barbershop photography, warm tungsten light, shallow depth of field, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A tattooed barber's hands trimming the grey beard of a man reclining in a vintage barber chair with a black cape, dark barbershop with warm bokeh lights in the background, ${P}.` },
  { id: "IMG_2", pour: "galerie", taille: "square_hd", prompt: `Close-up of a barber's hand with a comb and clipper shaping a short fade haircut on the back of a man's head, ${P}.` },
  { id: "IMG_3", pour: "galerie", taille: "square_hd", prompt: `A busy vintage barbershop with barbers cutting hair, warm lamps and wooden shelves, candid, ${P}.` },
  { id: "IMG_4", pour: "galerie", taille: "square_hd", prompt: `Close-up of a straight razor shave on a man's cheek with white foam, steady hands, ${P}.` },
  { id: "IMG_5", pour: "galerie", taille: "square_hd", prompt: `A barber carefully lining up the beard of a smiling young man with an electric trimmer, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Prestations", ancre: "valeurs" }, { mot: "Le salon", ancre: "galerie" }, { mot: "Contact", ancre: "contact" }];
const O = "'Oswald', sans-serif";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Oswald:wght@400;600&family=Roboto+Condensed:wght@300;400&display=swap");
    header.nav { background: #0B0B0B !important; border: 0 !important; }
    header.nav .nav__bar { display: grid; grid-template-columns: 1fr auto 1fr; min-height: 76px; }
    header.nav .nav__links { order: -1; justify-content: flex-start; gap: 18px !important; } header.nav .nav__link { color: #fff !important; font-family: ${O}; font-size: 13px; letter-spacing: .02em; text-transform: uppercase; }
    header.nav .nav__logo { justify-self: center; font-family: ${O}; font-weight: 600; font-size: 30px; color: #fff !important; text-transform: uppercase; }
    header.nav .nav__toggle { color: #fff; } @media (max-width: 899px) { header.nav .nav__bar { display: flex; } }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Rasoir</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#valeurs">Prestations</a></div><div class="nav__item"><a class="nav__link" href="#galerie">Le salon</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <span></span>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair ra-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 56vw, 740px) !important; padding: 0 clamp(24px, 5vw, 60px) !important; display: flex; align-items: center; background: #0B0B0B !important; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgb(0 0 0 / .78), rgb(0 0 0 / .25) 60%, rgb(0 0 0 / .1)); }
    #hero .ra-t { max-width: 460px; } #hero h1 { margin: 0; font-family: ${O}; font-weight: 600; font-size: clamp(42px, 5vw, 72px); line-height: 1.05; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 22px 0 0; font-family: 'Roboto Condensed', sans-serif; font-size: 16px; line-height: 1.6; color: rgb(255 255 255 / .9) !important; -webkit-text-fill-color: rgb(255 255 255 / .9); }
    #hero .ra-bts { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 30px; } #hero .ra-bts a { display: inline-grid; place-items: center; min-width: 150px; height: 50px; padding: 0 20px; border: 1.5px solid #fff; font-family: ${O}; font-size: 15px; text-transform: uppercase; text-decoration: none; color: #fff !important; }
    #hero .ra-bts a:first-child { background: #fff; color: #0B0B0B !important; }
  </style>
  <img src="IMG_1" alt="Un barbier taille la barbe d'un client">
  <div class="ra-t"><h1>Le vrai barbier, à l'ancienne</h1><p>Coupes nettes, barbes dessinées au millimètre et rasage à l'ancienne, dans un salon où l'on prend le temps.</p><div class="ra-bts"><a href="#valeurs">Tarifs</a><a href="#contact">Contact</a></div></div>
</section>` },
  { id: "valeurs", html: `<section id="valeurs" class="section ra-val" aria-labelledby="val-h">
  <style>
    #valeurs { padding: clamp(80px, 9vw, 120px) clamp(24px, 5vw, 60px) !important; background: #0B0B0B !important; color: #fff; }
    #valeurs h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    #valeurs .ra-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(24px, 4vw, 60px); max-width: 1140px; margin: 0 auto; }
    #valeurs h3 { margin: 0; font-family: ${O}; font-weight: 600; font-size: clamp(30px, 3vw, 42px); text-transform: uppercase; color: #fff; }
    #valeurs p { margin: 18px 0 0; font-family: 'Roboto Condensed', sans-serif; font-size: 15px; line-height: 1.65; color: rgb(255 255 255 / .82); }
    @media (max-width: 767px) { #valeurs .ra-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="val-h">Pourquoi nous</h2>
  <div class="ra-g">
    <article><h3>Le métier</h3><p>Des gestes appris au fauteuil, la tondeuse et le ciseau, et la serviette chaude pour finir.</p></article>
    <article><h3>L'accueil</h3><p>Un café, une discussion, et le temps qu'il faut : ici on ne vous presse jamais.</p></article>
    <article><h3>Le style</h3><p>Dégradés, coupes classiques ou barbes sculptées : on adapte chaque coupe à votre visage.</p></article>
  </div>
</section>` },
  { id: "galerie", html: `<section id="galerie" class="section ra-gal" aria-labelledby="gal-h">
  <style>
    #galerie { padding: 0 clamp(24px, 5vw, 60px) clamp(90px, 10vw, 130px) !important; background: #0B0B0B !important; color: #fff; text-align: center; }
    #galerie h2 { margin: 0; font-family: ${O}; font-weight: 600; font-size: clamp(34px, 3.4vw, 46px); text-transform: uppercase; color: #fff; }
    #galerie > p { margin: 14px 0 0; font-family: 'Roboto Condensed', sans-serif; font-size: 15px; color: rgb(255 255 255 / .82); }
    #galerie .ra-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: clamp(14px, 2.4vw, 28px); max-width: 1140px; margin: 44px auto 0; } #galerie img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
    @media (max-width: 767px) { #galerie .ra-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 id="gal-h">Le salon</h2>
  <p>Un aperçu du fauteuil, des gestes et de l'ambiance.</p>
  <div class="ra-g"><img src="IMG_2" alt="Une coupe dégradée en cours"><img src="IMG_3" alt="Le salon de barbier"><img src="IMG_4" alt="Un rasage au coupe-chou"><img src="IMG_5" alt="Une barbe taillée à la tondeuse"></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing ra-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 8vw, 100px) clamp(24px, 5vw, 60px) 28px !important; background: #151515 !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0; font-family: ${O}; font-weight: 600; font-size: clamp(32px, 3.4vw, 46px); text-transform: uppercase; color: #fff; }
    #contact p { margin: 12px auto 0; max-width: 440px; font-family: 'Roboto Condensed', sans-serif; font-size: 15px; color: rgb(255 255 255 / .75); }
    #contact a.ra-go { display: inline-grid; place-items: center; height: 50px; margin-top: 26px; padding: 0 30px; background: #fff; color: #0B0B0B; font-family: ${O}; font-size: 15px; text-transform: uppercase; text-decoration: none; }
    #contact .ra-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1140px; margin: 60px auto 0; padding-top: 18px; border-top: 1px solid #2A2A2A; font-size: 12px; color: rgb(255 255 255 / .5); }
  </style>
  <h2 id="contact-h">Votre place au fauteuil</h2>
  <p>Avec ou sans rendez-vous : réservez votre créneau en quelques secondes.</p>
  <a class="ra-go" href="mailto:bonjour@rasoir.fr">Prendre rendez-vous</a>
  <div class="ra-pied"><span>© Rasoir · modèle de la bibliothèque Bingoo!</span><span>bonjour@rasoir.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, valeurs, galerie, contact"];
