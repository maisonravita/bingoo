// Modèle « Étincelle » (28 nov. 2026) : design repris d'une maquette de générateur d'applis par IA (cadre arrondi, haut
// noir, halo lumineux qui monte du bas, fines colonnes de lumière, titre centré, grande boîte de saisie en verre avec
// pastilles de plateformes et bouton sombre, vagues de lignes et mention en bas). Couleurs changées (halo braise orange
// et or au lieu du bleu), textes originaux.
export const nom = "Étincelle";
export const slugBase = "etincelle";
export const metier = "Générateur d'applications par IA";
export const design = {
  mode: "dark", style: "Braise", source: "bibliotheque",
  polices: { titres: "Outfit", texte: "Outfit" },
  couleurs: { background: "#000000", foreground: "#FFFFFF", primary: "#FFFFFF", on_primary: "#1A0A02", card: "#120B07", muted: "#120B07", border: "#2A1C14", muted_foreground: "#B9A69A", accent: "#FF7A2E", secondary: "#120B07", ring: "#FF7A2E", on_accent: "#1A0A02" },
};
const O = "#FF7A2E";
export const images = [];
export const nav = [{ mot: "Fonctions", ancre: "fonctions" }, { mot: "Plateformes", ancre: "fonctions" }, { mot: "Idées", ancre: "fonctions" }, { mot: "Tarifs", ancre: "contact" }];

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    header.nav { top: 20px !important; left: 50% !important; right: auto !important; transform: translateX(-50%); width: min(1180px, calc(100% - 40px)) !important; background: transparent !important; border: 0 !important; }
    header.nav .nav__bar { max-width: none !important; padding: 16px 50px !important; }
    header.nav .nav__logo { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; border: 2px solid #fff; } header.nav .nav__logo i { width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid #fff; }
    header.nav .nav__links { justify-content: center; } header.nav .nav__link { color: #fff !important; font-size: 13px; }
    header.nav .et-in { color: #fff; font-size: 13px; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero" aria-label="Étincelle, accueil"><i></i></a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#fonctions">Fonctions</a></div><div class="nav__item"><a class="nav__link" href="#fonctions">Plateformes</a></div><div class="nav__item"><a class="nav__link" href="#fonctions">Idées</a></div><div class="nav__item"><a class="nav__link" href="#contact">Tarifs</a></div></nav>
    <div class="nav__actions"><a class="et-in" href="#contact">Connexion</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif et-hero">
  <style>
    #hero { min-height: 0 !important; padding: 20px !important; background: linear-gradient(135deg, #3A1A0C, #1A0A02 50%, #5A2208) !important; }
    #hero .et-cadre { position: relative; overflow: hidden; isolation: isolate; max-width: 1180px; margin: 0 auto; padding: clamp(150px, 14vw, 190px) 24px 40px; min-height: clamp(640px, 60vw, 760px); border-radius: 16px; border: 4px solid rgb(255 122 46 / .35); text-align: center; color: #fff;
      background: radial-gradient(ellipse 60% 45% at 75% 62%, rgb(255 180 90 / .85), transparent 70%), radial-gradient(ellipse 40% 40% at 15% 75%, rgb(220 60 20 / .9), transparent 70%), radial-gradient(ellipse 80% 30% at 50% 100%, #FFF4E6 10%, transparent 70%), linear-gradient(180deg, #000 30%, #3A1405 60%, #E0661F 85%, #FFE8D2); }
    #hero .et-col { position: absolute; inset: 40% 0 0; z-index: -1; background: repeating-linear-gradient(90deg, transparent 0 60px, rgb(255 230 200 / .12) 60px 61px); -webkit-mask: linear-gradient(180deg, transparent, #000 40%, transparent); mask: linear-gradient(180deg, transparent, #000 40%, transparent); }
    #hero h1 { margin: 0 auto; font-weight: 400; font-size: clamp(38px, 4vw, 54px); letter-spacing: -.02em; color: #fff; }
    #hero p { margin: 18px auto 0; max-width: 440px; font-size: 14px; line-height: 1.4; color: rgb(255 255 255 / .7); }
    #hero .et-boite { width: min(500px, 100%); margin: 70px auto 0; padding: 18px 14px 12px 22px; border-radius: 24px; border: 1px solid rgb(255 255 255 / .6); background: linear-gradient(160deg, rgb(255 240 225 / .92), rgb(255 214 180 / .85)); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: 0 30px 60px -20px rgb(80 20 0 / .6); text-align: left; color: #6E5446; }
    #hero .et-boite > span { display: block; min-height: 80px; font-size: 13px; }
    #hero .et-bas { display: flex; align-items: center; gap: 6px; } #hero .et-bas i { padding: 6px 14px; border-radius: 999px; border: 1px solid rgb(110 84 70 / .2); background: rgb(255 255 255 / .35); font-style: normal; font-size: 11.5px; } #hero .et-bas a { margin-left: auto; padding: 10px 26px; border-radius: 999px; background: linear-gradient(180deg, #2A1308, #120702); color: #fff; font-size: 13px; text-decoration: none; }
    #hero svg.et-vg { display: block; width: calc(100% + 48px); height: 110px; margin: 70px -24px 0; }
    #hero small { display: block; margin-top: -40px; font-size: 13px; color: #7A5240; } #hero small::before { content: "• "; }
    @media (max-width: 599px) { #hero .et-bas { flex-wrap: wrap; } }
  </style>
  <div class="et-cadre">
    <span class="et-col" aria-hidden="true"></span>
    <h1>Des applis que l'on adore</h1>
    <p>De l'idée à l'appli : générez, concevez et publiez des applis pour chaque plateforme, avec un atelier guidé par l'IA.</p>
    <div class="et-boite"><span>Décrivez l'appli que vous voulez créer…</span><div class="et-bas"><i>Android</i><i>iPhone</i><i>Mac</i><i>Windows</i><a href="#contact">Générer</a></div></div>
    <svg class="et-vg" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="${O}" stroke-width="1" opacity=".7"><path d="M0 40C150 0 300 0 450 40s300 40 450 0 250-30 300-10"/><path d="M0 60C200 20 350 80 600 40s400-40 600 20"/><path d="M0 30C250 70 450 10 700 50s350 0 500-30"/></g></svg>
    <small>Lancez votre appli 10 fois plus vite</small>
  </div>
</section>` },
  { id: "fonctions", html: `<section id="fonctions" class="section et-fonctions" aria-labelledby="fonctions-h">
  <style>
    #fonctions { padding: clamp(80px, 8vw, 110px) 24px !important; background: #000 !important; text-align: center; }
    #fonctions h2 { margin: 0 auto; font-size: clamp(30px, 3vw, 42px); font-weight: 400; letter-spacing: -.02em; color: #fff; }
    #fonctions .et-g { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; max-width: 1080px; margin: 50px auto 0; text-align: left; }
    #fonctions article { padding: 28px; border-radius: 20px; border: 1px solid #2A1C14; background: linear-gradient(180deg, #120B07, #000); } #fonctions article b { display: block; font-size: 40px; font-weight: 300; background: linear-gradient(180deg, #FFD3A8, ${O}); -webkit-background-clip: text; background-clip: text; color: transparent; }
    #fonctions h3 { margin: 30px 0 8px; font-size: 18px; font-weight: 500; color: #fff; } #fonctions p { margin: 0; font-size: 14px; line-height: 1.55; color: #B9A69A; }
    @media (max-width: 899px) { #fonctions .et-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="fonctions-h">De l'idée à la boutique d'applis</h2>
  <div class="et-g">
    <article><b>01</b><h3>Décrivez</h3><p>Une phrase suffit : l'IA comprend votre idée et propose les écrans.</p></article>
    <article><b>02</b><h3>Ajustez</h3><p>Couleurs, textes, parcours : modifiez tout en direct, sans coder.</p></article>
    <article><b>03</b><h3>Publiez</h3><p>Une version pour chaque plateforme, prête à envoyer aux boutiques.</p></article>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing hero-immersif et-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 7vw, 100px) 24px 28px !important; text-align: center; background: radial-gradient(ellipse 50% 60% at 50% 110%, ${O}, transparent 70%), #000 !important; }
    #contact h2 { margin: 0 auto; font-size: clamp(30px, 3.2vw, 46px); font-weight: 400; color: #fff; } #contact a.et-go { display: inline-block; margin-top: 26px; padding: 12px 30px; border-radius: 999px; background: #fff; color: #1A0A02; text-decoration: none; }
    #contact .et-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1080px; margin: 80px auto 0; padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .2); font-size: 12px; color: rgb(255 255 255 / .8); }
  </style>
  <h2 id="contact-h">Votre première appli, aujourd'hui</h2><a class="et-go" href="mailto:bonjour@etincelle.app">Commencer gratuitement</a>
  <div class="et-pied"><span>© Étincelle · modèle de la bibliothèque Bingoo!</span><span>bonjour@etincelle.app</span></div>
</footer>` },
];
export const journal = ["Plan : hero, fonctions, contact"];
