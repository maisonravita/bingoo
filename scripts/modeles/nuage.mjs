// Modèle « Nuage » (28 nov. 2026) : design repris d'une maquette d'agence d'e-mailing (carte arrondie en ciel avec nuages,
// menu de verre, petite enveloppe 3D, titre en dégradé, bouton de verre, deux cartes de choix, découpe en V vers une
// enveloppe, bulles de message et gros nuage 3D, pied de page). Couleurs changées (ciel du couchant rose et mauve au lieu
// du bleu), textes originaux, sans personne réelle.
export const nom = "Nuage";
export const slugBase = "nuage";
export const metier = "Agence d'e-mailing";
export const design = {
  mode: "light", style: "Ciel couchant", source: "bibliotheque",
  polices: { titres: "DM Sans", texte: "DM Sans" },
  couleurs: { background: "#FFFFFF", foreground: "#1D1726", primary: "#8A4FD6", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F6F1FA", border: "#ECE3F4", muted_foreground: "#6A6074", accent: "#FF8FB0", secondary: "#F6F1FA", ring: "#8A4FD6", on_accent: "#1D1726" },
};
const S3 = "soft 3D render, matte plastic, pastel, studio light, isolated on a plain white background, no text, no logo";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: "Photograph of a soft sunset sky with fluffy pink, peach and lilac clouds on the left and right edges, the centre a smooth gradient from deep violet at the top to soft pink and peach at the bottom, dreamy, no ground, no birds, no text." },
  { id: "IMG_2", pour: "hero", detourer: true, taille: "square_hd", prompt: `A small cute 3D envelope with a pink heart seal and two tiny sparkles, tilted, ${S3}.` },
  { id: "IMG_3", pour: "bonjour", detourer: true, taille: "square_hd", prompt: `A big fluffy puffy cloud made of soft rounded quilted pillow-like balls, pale lavender and pink with soft shadows, ${S3}.` },
  { id: "IMG_4", pour: "bonjour", detourer: true, taille: "square_hd", prompt: `A small glossy translucent glass envelope icon in a rounded square tile, pale lilac, ${S3}.` },
];
export const nav = [{ mot: "Nuage pour…", ancre: "choix" }, { mot: "Ce qu'on fait", ancre: "bonjour" }, { mot: "Comment ça marche", ancre: "bonjour" }];

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    header.nav { top: 22px !important; left: 50% !important; right: auto !important; transform: translateX(-50%); width: min(700px, calc(100% - 40px)) !important; padding: 0 !important; background: rgb(255 255 255 / .16) !important; border: 1px solid rgb(255 255 255 / .35) !important; border-radius: 16px; -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); }
    header.nav .nav__bar { max-width: none !important; width: 100% !important; margin: 0 !important; padding: 6px 6px 6px 10px !important; min-height: 0 !important; }
    header.nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: #fff !important; font-size: 18px; font-weight: 600; } header.nav .nav__logo i { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: #fff; color: #8A4FD6; font-style: normal; font-size: 13px; }
    header.nav .nav__links { justify-content: center; } header.nav .nav__link { color: #fff !important; font-size: 11.5px; }
    header.nav:not(.nav--sur-photo) { background: rgb(138 79 214 / .9) !important; }
    header.nav .nu-go { padding: 9px 16px; border-radius: 10px; background: linear-gradient(180deg, #FFB3C9, #FF8FB0); color: #1D1726; font-size: 11.5px; font-weight: 500; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><i>✉</i>Nuage</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#choix">Nuage pour… ⌄</a></div><div class="nav__item"><a class="nav__link" href="#bonjour">Ce qu'on fait</a></div><div class="nav__item"><a class="nav__link" href="#bonjour">Comment ça marche</a></div></nav>
    <div class="nav__actions"><a class="nu-go" href="#contact">Audit gratuit</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif nu-hero">
  <style>
    #hero { min-height: 0 !important; padding: 6px 6px 0 !important; background: #fff !important; }
    #hero .nu-c { position: relative; overflow: hidden; isolation: isolate; padding: clamp(110px, 10vw, 130px) 24px 0; border-radius: 22px 22px 0 0; text-align: center; color: #fff; clip-path: polygon(0 0, 100% 0, 100% 86%, 50% 100%, 0 86%); height: clamp(760px, 72vw, 880px); background: #8A4FD6; }
    #hero .nu-c > img.nu-f { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
    #hero .nu-env { width: 64px; margin: 0 auto; display: block; }
    #hero h1 { margin: 18px auto 0; font-weight: 600; font-size: clamp(40px, 4.6vw, 62px); line-height: 1.02; letter-spacing: -.025em; background: linear-gradient(180deg, #FFF0F6, #FFD1E0); -webkit-background-clip: text; background-clip: text; color: transparent; }
    #hero p { margin: 20px auto 0; max-width: 440px; font-size: 14px; line-height: 1.55; color: #fff; }
    #hero .nu-b { display: inline-block; margin-top: 50px; padding: 7px 16px; border-radius: 999px; background: rgb(255 255 255 / .2); border: 1px solid rgb(255 255 255 / .45); color: #fff; font-size: 11px; text-decoration: none; }
    #hero .nu-ch { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; max-width: 700px; margin: 40px auto 0; }
    #hero .nu-ch a { height: 260px; padding-top: 22px; border-radius: 16px; border: 1px solid rgb(255 255 255 / .45); background: linear-gradient(180deg, rgb(255 255 255 / .14), rgb(255 255 255 / .02)); text-decoration: none; } #hero .nu-ch span { display: inline-block; padding: 5px 20px; border-radius: 999px; background: rgb(255 255 255 / .25); border: 1px solid rgb(255 255 255 / .5); color: #fff; font-size: 12px; }
  </style>
  <div class="nu-c">
    <img class="nu-f" src="IMG_1" alt="">
    <img class="nu-env" src="IMG_2" alt="">
    <h1>L'e-mailing pour<br>créateurs et marques</h1>
    <p>Votre partenaire e-mail : des messages qui créent du lien, donnent envie et transforment votre audience en clients.</p>
    <a class="nu-b" href="#choix">Qui êtes-vous ?</a>
    <div class="nu-ch" id="choix"><a href="#bonjour"><span>Créateurs</span></a><a href="#bonjour"><span>Marques</span></a></div>
  </div>
</section>` },
  { id: "bonjour", html: `<section id="bonjour" class="section nu-bonjour" aria-labelledby="bonjour-h">
  <style>
    #bonjour { position: relative; padding: 0 24px 40px !important; margin-top: -60px; background: transparent !important; text-align: center; }
    #bonjour .nu-ic { display: block; width: 90px; margin: 0 auto; padding: 14px; border-radius: 50%; background: #fff; box-shadow: 0 10px 30px -10px rgb(138 79 214 / .3); }
    #bonjour .nu-m { display: flex; align-items: center; gap: 18px; max-width: 520px; margin: 30px auto 0; padding: 20px 22px; border-radius: 14px; background: #fff; box-shadow: 0 20px 50px -20px rgb(138 79 214 / .35); text-align: left; } #bonjour .nu-m i { font-style: normal; font-size: 34px; }
    #bonjour h2 { margin: 0; font-size: 17px; font-weight: 600; color: #1D1726 !important; -webkit-text-fill-color: #1D1726; opacity: 1 !important; } #bonjour .nu-m p { margin: 4px 0 0; font-size: 13px; color: #3A3245; }
    #bonjour .nu-b2 { display: inline-block; margin-top: 10px; padding: 8px 14px; border-radius: 8px; background: rgb(255 255 255 / .8); box-shadow: 0 10px 30px -14px rgb(0 0 0 / .2); font-size: 11px; color: #1D1726; } #bonjour .nu-b2 b { font-weight: 700; }
    #bonjour .nu-cl { display: block; width: min(380px, 80%); margin: -20px auto 0; }
  </style>
  <img class="nu-ic" src="IMG_4" alt="">
  <div class="nu-m"><i aria-hidden="true">👋</i><div><h2 id="bonjour-h">Bonjour !</h2><p>Cette année, nous avons fait grimper le chiffre d'affaires de plus de 100 marques et créateurs.</p></div></div>
  <span class="nu-b2"><b>Nuage</b> est l'agence e-mail des créateurs et des marques.</span><br>
  <span class="nu-b2" style="margin-top:6px">Une équipe menée par une stratège passionnée.</span>
  <img class="nu-cl" src="IMG_3" alt="Un gros nuage tout doux">
</section>` },
  { id: "contact", html: `<footer class="footer closing nu-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 30px 24px 26px !important; background: #fff !important; }
    #contact .nu-in { max-width: 700px; margin: 0 auto; } #contact .nu-rs { display: flex; gap: 6px; } #contact .nu-rs span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #F6F1FA; font-size: 12px; color: #1D1726; }
    #contact h2 { margin: 26px 0 0; font-size: 22px; font-weight: 600; color: #1D1726; } #contact a.nu-go { display: inline-block; margin-top: 14px; padding: 10px 20px; border-radius: 10px; background: linear-gradient(180deg, #FFB3C9, #FF8FB0); color: #1D1726; font-size: 13px; text-decoration: none; }
    #contact .nu-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-top: 30px; font-size: 10.5px; color: #6A6074; }
  </style>
  <div class="nu-in"><div class="nu-rs" aria-hidden="true"><span>◎</span><span>✕</span><span>in</span></div>
  <h2 id="contact-h">Demandez votre audit gratuit</h2><a class="nu-go" href="mailto:bonjour@nuage-mail.fr">Audit gratuit</a>
  <div class="nu-pied"><span>© Nuage · modèle de la bibliothèque Bingoo!</span><span>Confidentialité · Conditions</span></div></div>
</footer>` },
];
export const journal = ["Plan : hero, bonjour, contact"];
