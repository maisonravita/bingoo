// Modèle « Floraison » (28 nov. 2026) : design repris d'une maquette de crypto-monnaie stable (carte arrondie avec champ de
// fleurs et deux pièces géantes, titre centré et bouton noir, titre-question à gauche et texte à droite, trois cartes dont
// une claire avec fleur et pièce, partenaires, cas d'usage avec temple 3D dans les fleurs).
// Couleurs changées (fleurs dorées et pièces cuivrées sur ciel pêche au lieu de violet), textes originaux.
export const nom = "Floraison";
export const slugBase = "floraison";
export const metier = "Placement d'épargne en ligne";
export const design = {
  mode: "light", style: "Prairie dorée", source: "bibliotheque",
  polices: { titres: "Plus Jakarta Sans", texte: "Plus Jakarta Sans" },
  couleurs: { background: "#F5F3EF", foreground: "#1C1A16", primary: "#1C1A16", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EDE9E1", border: "#E3DED3", muted_foreground: "#5F594E", accent: "#C88A3A", secondary: "#EDE9E1", ring: "#1C1A16", on_accent: "#FFFFFF" },
};
const F = "#3A2A12";
const P = "photorealistic 3D render, soft dreamy light, no text, no logo, no symbol on the coins";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A dense field of tiny golden yellow and amber wildflowers and dry grasses filling the lower 60% of the image, with two giant thick polished copper and gold coins standing upright half buried in the flowers, one on the left and one on the right tilted, soft warm peach and cream sky above, ${P}.` },
  { id: "IMG_2", pour: "cartes", taille: "portrait_4_3", prompt: `A single tall orange coneflower (echinacea) in the upper right and a small polished copper coin standing in golden flowers at the bottom, soft peach gradient background, ${P}.` },
  { id: "IMG_3", pour: "usages", taille: "square_hd", prompt: `A small classical greek temple with columns made of smooth pale peach and cream material, sitting in a field of tiny golden and amber wildflowers that cover its base, soft white background above, ${P}.` },
];
export const nav = [{ mot: "Épargne", ancre: "quoi" }, { mot: "Entreprises", ancre: "usages" }, { mot: "Trésorerie", ancre: "usages" }, { mot: "Développeurs", ancre: "usages" }, { mot: "Nous rejoindre", ancre: "contact" }];
const LOGO = `<svg viewBox="0 0 20 20" width="18" aria-hidden="true"><path d="M10 0c.6 6 3.4 9 10 10-6.6 1-9.4 4-10 10-.6-6-3.4-9-10-10C6.6 9 9.4 6 10 0Z" fill="#1C1A16"/></svg>`;

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    header.nav { background: rgb(245 243 239 / .92) !important; border: 0 !important; }
    header.nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: #1C1A16 !important; font-size: 14px; font-weight: 600; }
    header.nav .nav__links { justify-content: center; gap: 4px !important; } header.nav .nav__link { color: #1C1A16 !important; font-size: 11.5px; }
    header.nav .fl-go { padding: 8px 18px; border-radius: 10px; background: ${F}; color: #fff; font-size: 11.5px; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">${LOGO}Floraison</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#quoi">Épargne</a></div><div class="nav__item"><a class="nav__link" href="#usages">Entreprises</a></div><div class="nav__item"><a class="nav__link" href="#usages">Trésorerie</a></div><div class="nav__item"><a class="nav__link" href="#usages">Développeurs</a></div><div class="nav__item"><a class="nav__link" href="#contact">Nous rejoindre</a></div></nav>
    <div class="nav__actions"><a class="fl-go" href="#contact">Essayer la bêta</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair fl-hero">
  <style>
    #hero { min-height: 0 !important; padding: 80px 24px 0 !important; background: #F5F3EF !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero .fl-c { position: relative; overflow: hidden; isolation: isolate; max-width: 1080px; height: clamp(420px, 45vw, 520px); margin: 0 auto; padding-top: 60px; border-radius: 22px; text-align: center; }
    #hero .fl-c > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
    #hero h1 { margin: 16px auto 0; font-weight: 400; font-size: clamp(36px, 3.6vw, 50px); letter-spacing: -.02em; color: #1C1A16 !important; -webkit-text-fill-color: #1C1A16; }
    #hero .fl-c > p { margin: 14px auto 0; max-width: 340px; font-size: 13px; line-height: 1.4; color: #2E2A22 !important; -webkit-text-fill-color: #2E2A22; }
    #hero .fl-go { display: inline-block; margin-top: 18px; padding: 8px 22px; border-radius: 999px; background: #000; color: #fff !important; font-size: 12px; text-decoration: none; }
  </style>
  <div class="fl-c">
    <img src="IMG_1" alt="Un champ de fleurs dorées et deux grandes pièces">
    <span aria-hidden="true" style="display:flex;justify-content:center">${LOGO}</span>
    <h1>Là où l'argent fleurit</h1>
    <p>Une épargne stable et utile, pensée pour faire grandir votre argent sans le risquer.</p>
    <a class="fl-go" href="#quoi">Essayer maintenant</a>
  </div>
</section>` },
  { id: "quoi", html: `<section id="quoi" class="section fl-quoi" aria-labelledby="quoi-h">
  <style>
    #quoi { padding: clamp(70px, 7vw, 90px) 24px 40px !important; background: #F5F3EF !important; }
    #quoi .fl-in { max-width: 1080px; margin: 0 auto; } #quoi .fl-t { display: grid; grid-template-columns: 1.4fr 1fr; gap: 40px; align-items: start; }
    #quoi h2 { margin: 0; font-weight: 400; font-size: clamp(32px, 3.2vw, 44px); letter-spacing: -.02em; color: #1C1A16; } #quoi .fl-ex { display: inline-block; margin-top: 18px; padding: 7px 20px; border-radius: 999px; background: ${F}; color: #fff; font-size: 11px; text-decoration: none; }
    #quoi .fl-t p { margin: 0; font-size: 17px; line-height: 1.35; color: #2E2A22; }
    #quoi .fl-g { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 12px; margin-top: 50px; }
    #quoi article { position: relative; min-height: 220px; padding: 18px; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; background: ${F}; color: #fff; }
    #quoi article.on { background: linear-gradient(120deg, #F8EBDD, #F2D9BF); color: #1C1A16; } #quoi article.on img { position: absolute; right: 0; top: 0; width: 55%; height: 100%; object-fit: cover; -webkit-mask: linear-gradient(90deg, transparent, #000 40%); mask: linear-gradient(90deg, transparent, #000 40%); }
    #quoi h3 { position: relative; margin: 0; font-size: 15px; font-weight: 400; line-height: 1.2; color: inherit; } #quoi article p { position: relative; margin: 0; max-width: 220px; font-size: 10px; line-height: 1.4; }
    #quoi .fl-part { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; margin-top: 50px; font-size: 13px; font-weight: 600; color: #8C8577; } #quoi .fl-part small { max-width: 160px; font-size: 8.5px; font-weight: 400; color: #5F594E; }
    @media (max-width: 899px) { #quoi .fl-t, #quoi .fl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="fl-in">
    <div class="fl-t"><div><h2 id="quoi-h">C'est quoi Floraison ?</h2><a class="fl-ex" href="#usages">Découvrir</a></div><p>Floraison est une épargne à rendement qui fait grandir votre capital tout en restant stable, adossée à l'euro.</p></div>
    <div class="fl-g">
      <article class="on"><img src="IMG_2" alt=""><h3>Un capital qui grandit</h3><p>Des revenus réguliers, placés automatiquement dans des produits solides et sélectionnés.</p></article>
      <article><h3>Toujours disponible,<br>toujours stable</h3><p>Votre argent reste accessible à tout moment, sans blocage ni délai.</p></article>
      <article><h3>100 %<br>sans effort</h3><p>Rien à gérer vous-même. Floraison s'occupe de tout en coulisses.</p></article>
    </div>
    <div class="fl-part"><small>Soutenu par des entreprises reconnues et des investisseurs engagés.</small><span>▭ Fondation</span><span>◖ KORA</span><span>▥ NGL</span><span>Nexum</span><span>✕ Matra</span><span>◇ Dexa</span><span>◉ Nord</span></div>
  </div>
</section>` },
  { id: "usages", html: `<section id="usages" class="section fl-usages" aria-labelledby="usages-h">
  <style>
    #usages { padding: clamp(60px, 6vw, 80px) 24px !important; background: #F5F3EF !important; }
    #usages .fl-g { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; max-width: 1080px; margin: 0 auto; }
    #usages small { font-size: 9px; color: #5F594E; } #usages h2 { margin: 4px 0 0; font-weight: 400; font-size: clamp(36px, 3.6vw, 50px); letter-spacing: -.02em; color: #1C1A16; } #usages .fl-g > div > p { margin: 14px 0 0; max-width: 280px; font-size: 11.5px; line-height: 1.45; color: #2E2A22; }
    #usages article { position: relative; min-height: 460px; padding: 22px; border-radius: 18px; background: #fff; overflow: hidden; } #usages h3 { margin: 0; font-weight: 400; font-size: 24px; color: #1C1A16; } #usages article p { margin: 14px 0 0; max-width: 360px; font-size: 11.5px; line-height: 1.45; color: #2E2A22; } #usages article a { display: inline-block; margin-top: 14px; font-size: 10.5px; color: #1C1A16; text-decoration: none; }
    #usages article img { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 66%; object-fit: cover; -webkit-mask: linear-gradient(180deg, transparent, #000 25%); mask: linear-gradient(180deg, transparent, #000 25%); }
    @media (max-width: 767px) { #usages .fl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="fl-g">
    <div><small>Floraison en action</small><h2 id="usages-h">Cas d'usage</h2><p>Floraison s'adapte aux particuliers, aux entreprises et aux trésoreries qui veulent une épargne sûre et rentable.</p></div>
    <article><h3>Entreprises</h3><p>Proposez Floraison à vos clients : une épargne sûre et rémunérée, adossée à l'euro, qu'ils font fructifier sans effort sur votre plateforme.</p><a href="#contact">→ En savoir plus</a><img src="IMG_3" alt="Un petit temple dans un champ de fleurs dorées"></article>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing fl-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 50px 24px 26px !important; background: #F5F3EF !important; }
    #contact .fl-in { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px; max-width: 1080px; margin: 0 auto; padding: 40px; border-radius: 22px; background: ${F}; color: #fff; }
    #contact h2 { margin: 0; font-weight: 400; font-size: clamp(26px, 2.6vw, 36px); color: #fff; } #contact a { padding: 11px 24px; border-radius: 999px; background: #fff; color: ${F}; font-size: 13px; text-decoration: none; }
    #contact .fl-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1080px; margin: 30px auto 0; font-size: 11px; color: #5F594E; }
  </style>
  <div class="fl-in"><h2 id="contact-h">Laissez votre épargne fleurir</h2><a href="mailto:bonjour@floraison.fr">Essayer la bêta</a></div>
  <div class="fl-pied"><span>© Floraison · modèle de la bibliothèque Bingoo!</span><span>bonjour@floraison.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, quoi, usages, contact"];
