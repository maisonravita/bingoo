// Modèle « Rituel » (29 nov. 2026) : design repris d'une maquette d'institut de soins envoyée par Jean (fond crème, nom
// centré à empattements et bouton bordeaux, grande photo aux lumières rouges avec titre en capitales, phrase centrée,
// deux photos côte à côte, soins en deux colonnes). Textes originaux, aucune marque reprise.
export const nom = "Rituel";
export const slugBase = "rituel";
export const metier = "Institut de soins et bien-être";
export const design = {
  mode: "light", style: "Lumière rouge", source: "bibliotheque",
  polices: { titres: "Jost", texte: "Jost" },
  couleurs: { background: "#F7F2EA", foreground: "#1C1714", primary: "#5E0F1E", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EFE8DC", border: "#E2D9CA", muted_foreground: "#5F564E", accent: "#C8402E", secondary: "#EFE8DC", ring: "#5E0F1E", on_accent: "#FFFFFF" },
};
const P = "spa photography, warm red and amber light, calm and elegant, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Close-up of a therapist's hands giving a relaxing back massage under soft red light therapy glow, white towel, dark warm background, tasteful, ${P}.` },
  { id: "IMG_2", pour: "rituel", taille: "portrait_4_3", prompt: `A woman with long brown hair giving a gentle facial treatment to a client lying with a white towel, cozy treatment room with plants, warm light, ${P}.` },
  { id: "IMG_3", pour: "rituel", taille: "portrait_4_3", prompt: `Glass cupping therapy on a back with a small warm flame, red ambient light, close-up, tasteful, ${P}.` },
  { id: "IMG_4", pour: "soins", taille: "portrait_4_3", prompt: `Fine acupuncture needles on a relaxed face under soft red light, extreme close-up, serene, tasteful, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "L'institut", ancre: "rituel" }, { mot: "Soins", ancre: "soins" }, { mot: "Contact", ancre: "contact" }];
const B = "#5E0F1E";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500&family=Jost:wght@400;500&display=swap");
    header.nav { background: #F7F2EA !important; border: 0 !important; }
    header.nav .nav__bar { display: grid; grid-template-columns: 1fr auto 1fr; } header.nav .nav__links { order: -1; justify-content: flex-start; gap: 4px !important; } header.nav .nav__link { color: #1C1714 !important; font-size: 10px; letter-spacing: .08em; text-transform: uppercase; }
    header.nav .nav__logo { justify-self: center; font-family: "Cormorant Garamond", serif; font-size: 26px; letter-spacing: .1em; color: #1C1714 !important; }
    header.nav .nav__actions { justify-self: end; } header.nav .ri-go { padding: 9px 20px; background: ${B}; color: #fff; font-size: 10px; letter-spacing: .08em; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 899px) { header.nav .nav__bar { display: flex; } }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">RITUEL</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#rituel">L'institut</a></div><div class="nav__item"><a class="nav__link" href="#soins">Soins</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <div class="nav__actions"><a class="ri-go" href="#contact">Prendre rendez-vous</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ri-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(480px, 52vw, 680px) !important; padding: 0 clamp(24px, 4vw, 60px) !important; display: flex; align-items: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgb(40 6 4 / .55), rgb(40 6 4 / .1) 60%); }
    #hero .ri-t { max-width: 520px; } #hero h1 { margin: 0; font-family: "Jost", sans-serif; font-weight: 400; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.1; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 18px 0 0; font-size: 14px; line-height: 1.55; color: rgb(255 255 255 / .9) !important; -webkit-text-fill-color: rgb(255 255 255 / .9); }
    #hero .ri-go { display: inline-block; margin-top: 24px; padding: 10px 28px; background: #fff; color: #1C1714 !important; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un massage du dos sous une lumière rouge">
  <div class="ri-t"><h1>Des soins qui apaisent et révèlent</h1><p>Un lieu dédié à votre éclat naturel, où les gestes traditionnels rencontrent les soins d'aujourd'hui pour vous faire du bien.</p><a class="ri-go" href="#soins">Voir nos soins</a></div>
</section>` },
  { id: "rituel", html: `<section id="rituel" class="section ri-rit" aria-labelledby="rit-h">
  <style>
    #rituel { padding: clamp(80px, 9vw, 120px) 24px !important; background: #F7F2EA !important; text-align: center; }
    #rituel h2 { margin: 0 auto; max-width: 640px; font-family: "Jost", sans-serif; font-weight: 400; font-size: clamp(24px, 2.4vw, 34px); line-height: 1.25; text-transform: uppercase; color: #1C1714; }
    #rituel .ri-g { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; max-width: 640px; margin: 50px auto 0; } #rituel img { width: 100%; aspect-ratio: 4 / 5.6; object-fit: cover; }
    #rituel p { margin: 40px auto 0; max-width: 620px; font-size: 13px; line-height: 1.65; color: #3E3731; }
    @media (max-width: 599px) { #rituel .ri-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="rit-h">Un moment rien qu'à vous, pour retrouver l'équilibre.</h2>
  <div class="ri-g"><img src="IMG_2" alt="Un soin du visage dans une cabine chaleureuse"><img src="IMG_3" alt="Des ventouses posées sur le dos"></div>
  <p>Notre institut est un refuge pour celles et ceux qui veulent prendre soin d'eux en douceur. Nos soins s'appuient sur des gestes éprouvés et des produits choisis avec exigence, pour rendre à la peau son équilibre et son éclat.</p>
</section>` },
  { id: "soins", html: `<section id="soins" class="section ri-so" aria-labelledby="so-h">
  <style>
    #soins { padding: 0 !important; background: #F7F2EA !important; }
    #soins .ri-g { display: grid; grid-template-columns: 1fr 1fr; align-items: stretch; }
    #soins .ri-t { padding: clamp(60px, 7vw, 100px) clamp(24px, 5vw, 80px); } #soins h2 { margin: 0; font-family: "Jost", sans-serif; font-weight: 400; font-size: clamp(26px, 2.6vw, 36px); line-height: 1.15; text-transform: uppercase; color: #1C1714; }
    #soins p { margin: 18px 0 0; max-width: 440px; font-size: 13px; line-height: 1.65; color: #3E3731; }
    #soins ul { margin: 26px 0 0; padding: 0; list-style: none; max-width: 440px; } #soins li { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #E2D9CA; font-size: 13px; color: #1C1714; } #soins li span { color: #5F564E; }
    #soins img { width: 100%; height: 100%; min-height: 420px; object-fit: cover; }
    @media (max-width: 767px) { #soins .ri-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ri-g">
    <div class="ri-t"><h2 id="so-h">Nos soins<br>signature</h2><p>Chaque soin commence par un échange pour comprendre vos besoins, puis se déroule dans le calme, à votre rythme.</p>
      <ul><li>Soin éclat du visage <span>60 min · 85 €</span></li><li>Massage relaxant du dos <span>45 min · 70 €</span></li><li>Rituel complet visage et corps <span>90 min · 130 €</span></li></ul></div>
    <img src="IMG_4" alt="Un soin du visage sous une lumière rouge douce">
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing ri-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 8vw, 100px) 24px 28px !important; background: ${B} !important; text-align: center; color: #fff; }
    #contact h2 { margin: 0; font-family: "Jost", sans-serif; font-weight: 400; font-size: clamp(24px, 2.6vw, 34px); text-transform: uppercase; color: #fff; }
    #contact p { margin: 12px auto 0; max-width: 420px; font-size: 13px; color: rgb(255 255 255 / .78); }
    #contact a.ri-go { display: inline-block; margin-top: 24px; padding: 11px 30px; background: #fff; color: ${B}; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; text-decoration: none; }
    #contact .ri-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1080px; margin: 56px auto 0; padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .2); font-size: 11px; color: rgb(255 255 255 / .6); }
  </style>
  <h2 id="contact-h">Offrez-vous une pause</h2>
  <p>Réservez votre soin en ligne ou écrivez-nous : nous vous conseillons avec plaisir.</p>
  <a class="ri-go" href="mailto:bonjour@rituel.fr">Prendre rendez-vous</a>
  <div class="ri-pied"><span>© Rituel · modèle de la bibliothèque Bingoo!</span><span>bonjour@rituel.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, rituel, soins, contact"];
