// Modèle « Ancrage » (29 nov. 2026) : design repris d'une maquette de studio de pilates envoyée par Jean (bandeau crème avec
// nom à empattements étroits centré et menu de part et d'autre, deux grandes photos côte à côte sur fond bordeaux, trois
// cours en colonnes séparées par des filets, boutons bordeaux pleine largeur). Textes originaux, aucune marque reprise.
export const nom = "Ancrage";
export const slugBase = "ancrage";
export const metier = "Studio de pilates et yoga";
export const design = {
  mode: "light", style: "Bordeaux et lin", source: "bibliotheque",
  polices: { titres: "Instrument Serif", texte: "Figtree" },
  couleurs: { background: "#F4F2EF", foreground: "#3A1117", primary: "#4A1219", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#ECE8E2", border: "#D8CFC6", muted_foreground: "#5E4A4C", accent: "#4A1219", secondary: "#ECE8E2", ring: "#4A1219", on_accent: "#FFFFFF" },
};
const P = "editorial fitness photography, soft studio light, elegant, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: "portrait_4_3", prompt: `A graceful woman in a cream sports bra and leggings doing a side stretch while leaning on a large cream exercise ball, against a deep burgundy studio background, full body, ${P}.` },
  { id: "IMG_2", pour: "hero", taille: "portrait_4_3", prompt: `A cream canvas tote bag with burgundy handles and no writing, placed on a burgundy velvet chair with a cane backrest, beige wall and wooden floor, still life, ${P}.` },
  { id: "IMG_3", pour: "ambiance", taille: { width: 1920, height: 800 }, prompt: `Close-up of a cane backrest chair with burgundy wooden frame, warm beige background, soft blur, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Le studio", ancre: "cours" }, { mot: "Cours", ancre: "cours" }, { mot: "Planning", ancre: "contact" }, { mot: "Contact", ancre: "contact" }];
const B = "#4A1219", S = "'Instrument Serif', serif";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Figtree:wght@400;500&display=swap");
    header.nav { background: #F4F2EF !important; border: 0 !important; }
    header.nav .nav__bar { display: grid; grid-template-columns: 1fr auto 1fr; min-height: 96px; }
    header.nav .nav__links { order: -1; justify-content: flex-start; gap: 22px !important; } header.nav .nav__link { color: ${B} !important; font-size: 14px; }
    header.nav .nav__logo { justify-self: center; font-family: ${S}; font-size: 40px; letter-spacing: .02em; color: ${B} !important; text-transform: uppercase; }
    header.nav .an-d { justify-self: end; display: flex; gap: 22px; font-size: 14px; } header.nav .an-d a { color: ${B}; text-decoration: none; }
    @media (max-width: 899px) { header.nav .nav__bar { display: flex; } header.nav .an-d { display: none; } }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Ancrage</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#cours">Le studio</a></div><div class="nav__item"><a class="nav__link" href="#cours">Cours</a></div></nav>
    <div class="an-d"><a href="#contact">Planning</a><a href="#contact">Contact</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair an-hero">
  <style>
    #hero { min-height: 0 !important; padding: 0 !important; background: #F4F2EF !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero .an-g { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; } #hero img { width: 100%; height: clamp(420px, 52vw, 720px); object-fit: cover; display: block; }
    #hero h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    @media (max-width: 767px) { #hero .an-g { grid-template-columns: 1fr; } #hero img { height: 420px; } }
  </style>
  <h1>Studio de pilates et de mouvement</h1>
  <div class="an-g"><img src="IMG_1" alt="Une élève en étirement sur un ballon"><img src="IMG_2" alt="Un sac de sport posé sur une chaise"></div>
</section>` },
  { id: "cours", html: `<section id="cours" class="section an-cours" aria-labelledby="cours-h">
  <style>
    #cours { padding: 0 !important; background: #F4F2EF !important; }
    #cours h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    #cours .an-g { display: grid; grid-template-columns: repeat(3, 1fr); }
    #cours article { display: flex; flex-direction: column; border-right: 1px solid ${B}; text-align: center; } #cours article:last-child { border-right: 0; }
    #cours article > div { flex: 1; padding: clamp(60px, 7vw, 100px) clamp(20px, 3vw, 40px); }
    #cours h3 { margin: 0; font-family: ${S}; font-weight: 400; font-size: clamp(40px, 4vw, 56px); line-height: 1; color: ${B}; }
    #cours p { margin: 34px auto 0; max-width: 330px; font-size: 16px; line-height: 1.5; color: #2E1A1C; }
    #cours a { display: grid; place-items: center; height: 76px; background: ${B}; color: #fff; font-size: 17px; text-decoration: none; }
    @media (max-width: 767px) { #cours .an-g { grid-template-columns: 1fr; } #cours article { border-right: 0; border-bottom: 1px solid rgb(255 255 255 / .3); } }
  </style>
  <h2 id="cours-h">Nos cours</h2>
  <div class="an-g">
    <article><div><h3>Renfo</h3><p>Un cours complet de renforcement pour tonifier, gainer et dessiner tout le corps.</p></div><a href="#contact">Réserver</a></article>
    <article><div><h3>Pilates</h3><p>Des mouvements précis et contrôlés pour renforcer le centre, la posture et la souplesse.</p></div><a href="#contact">Réserver</a></article>
    <article><div><h3>Pilates &amp; Flow</h3><p>La précision du pilates et la fluidité d'un enchaînement inspiré du yoga, en douceur.</p></div><a href="#contact">Réserver</a></article>
  </div>
</section>` },
  { id: "ambiance", html: `<section id="ambiance" class="section s-clair an-amb" aria-labelledby="amb-h">
  <style>
    #ambiance { padding: clamp(70px, 8vw, 110px) 24px !important; background: #ECE8E2 !important; text-align: center; }
    #ambiance h2 { margin: 0 auto; max-width: 760px; font-family: ${S}; font-weight: 400; font-size: clamp(34px, 3.6vw, 50px); line-height: 1.1; color: ${B}; }
    #ambiance p { margin: 18px auto 0; max-width: 520px; font-size: 15.5px; line-height: 1.6; color: #2E1A1C; }
    #ambiance img { display: block; width: 100%; max-width: 1080px; height: clamp(220px, 26vw, 360px); margin: 44px auto 0; object-fit: cover; }
  </style>
  <h2 id="amb-h">Un studio intime, des cours en petit groupe</h2>
  <p>Huit personnes au plus par cours, pour que chaque mouvement soit guidé et corrigé avec attention.</p>
  <img src="IMG_3" alt="Le détail d'une chaise cannée bordeaux">
</section>` },
  { id: "contact", html: `<footer class="footer closing an-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 8vw, 100px) 24px 28px !important; background: ${B} !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0; font-family: ${S}; font-weight: 400; font-size: clamp(36px, 4vw, 54px); color: #fff; }
    #contact p { margin: 12px auto 0; max-width: 440px; font-size: 15px; color: rgb(255 255 255 / .78); }
    #contact a.an-go { display: inline-grid; place-items: center; height: 56px; margin-top: 26px; padding: 0 40px; background: #F4F2EF; color: ${B}; font-size: 16px; text-decoration: none; }
    #contact .an-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1080px; margin: 60px auto 0; padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .2); font-size: 12px; color: rgb(255 255 255 / .6); }
  </style>
  <h2 id="contact-h">Votre premier cours vous attend</h2>
  <p>Consultez le planning de la semaine et réservez votre place en ligne.</p>
  <a class="an-go" href="mailto:bonjour@ancrage.fr">Voir le planning</a>
  <div class="an-pied"><span>© Ancrage · modèle de la bibliothèque Bingoo!</span><span>bonjour@ancrage.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, cours, ambiance, contact"];
