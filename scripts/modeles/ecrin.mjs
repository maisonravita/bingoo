// Modèle « Écrin » (28 nov. 2026) : design repris d'une maquette de banque en ligne (dégradé doux, surtitre coloré,
// titre centré, champ e-mail avec bouton, trois cartes bancaires en éventail, panneau sombre arrondi qui remonte sur les
// cartes avec quatre avantages à icône ronde, liste de fonctions avec élément surligné et carte facture).
// Couleurs changées (prune et rose au lieu du vert canard et vert anis), textes originaux, cartes sans marque.
export const nom = "Écrin";
export const slugBase = "ecrin";
export const metier = "Banque en ligne";
export const design = {
  mode: "light", style: "Prune et rose", source: "bibliotheque",
  polices: { titres: "Inter", texte: "Inter" },
  couleurs: { background: "#FFFFFF", foreground: "#1F0E1A", primary: "#3B1430", on_primary: "#FFFFFF", card: "#F4F1F3", muted: "#F4F1F3", border: "#ECE4E9", muted_foreground: "#6E5F69", accent: "#F7A8C4", secondary: "#F4F1F3", ring: "#3B1430", on_accent: "#3B1430" },
};
const P = "#3B1430", R = "#F7A8C4";
const carte = (cls, fond, txt) => `<div class="ec-c ${cls}" style="background:${fond};color:${txt}"><span class="ec-pu"></span><span class="ec-lg">◆</span><em>Nom</em><b>Camille J. Durand</b><small>07/29</small></div>`;
const av = (ic, t, p) => `<div><i>${ic}</i><h3>${t}</h3><p>${p}</p></div>`;
export const images = [];
export const nav = [{ mot: "Présentation", ancre: "avantages" }, { mot: "Fonctions", ancre: "fonctions" }, { mot: "Intégrations", ancre: "fonctions" }];

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    header.nav { background: transparent !important; border-bottom: 1px solid rgb(255 255 255 / .15) !important; }
    header.nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: #fff !important; font-size: 18px; font-weight: 700; } header.nav .nav__logo i { width: 16px; height: 16px; transform: rotate(45deg); border-radius: 3px; background: linear-gradient(135deg, ${R}, #FFD9E6); }
    header.nav .nav__links { justify-content: center; } header.nav .nav__link { color: #fff !important; font-size: 12px; }
    header.nav .ec-go { padding: 9px 16px; border-radius: 6px; background: #fff; color: ${P}; font-size: 12px; font-weight: 600; text-decoration: none; }
    header.nav:not(.nav--sur-photo) { background: rgb(59 20 48 / .95) !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><i></i>Écrin</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#avantages">Présentation</a></div><div class="nav__item"><a class="nav__link" href="#fonctions">Fonctions</a></div><div class="nav__item"><a class="nav__link" href="#fonctions">Intégrations</a></div></nav>
    <div class="nav__actions"><a class="ec-go" href="#contact">Commencer</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ec-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; padding: clamp(130px, 12vw, 150px) 24px 0 !important; text-align: center; color: #fff; background: radial-gradient(ellipse 50% 40% at 55% 70%, #B5638E, transparent 70%), radial-gradient(ellipse 50% 50% at 20% 30%, #7A2B5E, transparent 70%), linear-gradient(180deg, #4A1A3C, #6E2C58 60%, #B5638E) !important; }
    #hero small { font-size: 12px; font-weight: 600; color: ${R}; }
    #hero h1 { margin: 10px auto 0; max-width: 13ch; font-weight: 600; font-size: clamp(40px, 4.4vw, 60px); line-height: 1.1; letter-spacing: -.02em; color: #fff; }
    #hero p { margin: 16px auto 0; max-width: 400px; font-size: 14px; line-height: 1.5; color: rgb(255 255 255 / .7); }
    #hero .ec-ch { display: flex; width: min(400px, 100%); margin: 26px auto 0; padding: 3px; border-radius: 6px; background: #fff; box-shadow: 0 0 0 3px rgb(247 168 196 / .35); } #hero .ec-ch span { flex: 1; padding: 10px 12px; text-align: left; font-size: 12px; color: #8C7F88; } #hero .ec-ch a { padding: 10px 18px; border-radius: 5px; background: ${P}; color: #fff; font-size: 12px; font-weight: 600; text-decoration: none; }
    #hero .ec-ev { position: relative; height: 260px; max-width: 560px; margin: 60px auto 0; }
    .ec-c { position: absolute; bottom: -60px; width: 190px; height: 290px; border-radius: 18px; padding: 22px; text-align: left; box-shadow: 0 20px 40px -10px rgb(0 0 0 / .35); }
    .ec-c em { position: absolute; left: 24px; top: 26px; writing-mode: vertical-rl; font-style: normal; font-size: 9px; opacity: .7; } .ec-c b { position: absolute; left: 36px; top: 26px; writing-mode: vertical-rl; font-size: 14px; font-weight: 500; } .ec-c small { position: absolute; left: 36px; bottom: 26px; writing-mode: vertical-rl; font-size: 12px; }
    .ec-pu { position: absolute; right: 30px; bottom: 50px; width: 24px; height: 18px; border-radius: 4px; background: #1F0E1A; } .ec-lg { position: absolute; right: 22px; top: 22px; font-size: 22px; color: ${R}; }
    #hero .k1 { left: 0; transform: rotate(-55deg); transform-origin: bottom right; } #hero .k2 { left: calc(50% - 95px); bottom: -40px; } #hero .k3 { right: 0; transform: rotate(55deg); transform-origin: bottom left; }
  </style>
  <small>La banque tout-en-un, pour chacun</small>
  <h1>Une banque en ligne simple et maline</h1>
  <p>Avec nos services en ligne sécurisés, gérez vos finances d'où vous voulez, quand vous voulez.</p>
  <div class="ec-ch"><span>Votre e-mail</span><a href="#contact">S'inscrire</a></div>
  <div class="ec-ev" aria-hidden="true">${carte("k1", "linear-gradient(160deg, #fff, #F5DCE6)", P)}${carte("k3", `linear-gradient(160deg, ${R}, #FFD9E6)`, P)}${carte("k2", "linear-gradient(170deg, rgb(255 255 255 / .35), rgb(122 43 94 / .7))", "#fff")}</div>
</section>` },
  { id: "avantages", html: `<section id="avantages" class="section hero-immersif ec-avantages" aria-labelledby="avantages-h">
  <style>
    #avantages { position: relative; z-index: 2; margin-top: -40px; padding: clamp(60px, 6vw, 80px) 24px clamp(80px, 8vw, 110px) !important; border-radius: 30px 30px 0 0; text-align: center; color: #fff; background: ${P} !important; }
    #avantages small { font-size: 12px; font-weight: 600; color: ${R}; } #avantages h2 { margin: 12px auto 0; max-width: 16ch; font-size: clamp(30px, 3vw, 40px); font-weight: 500; line-height: 1.2; color: #fff; } #avantages > p { margin: 14px auto 0; font-size: 12.5px; color: rgb(255 255 255 / .65); }
    #avantages .ec-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; max-width: 900px; margin: 60px auto 0; }
    #avantages i { display: inline-grid; place-items: center; width: 50px; height: 50px; border-radius: 50%; background: rgb(247 168 196 / .18); box-shadow: 0 0 0 6px rgb(247 168 196 / .08); font-style: normal; color: ${R}; }
    #avantages h3 { margin: 18px 0 6px; font-size: 13.5px; font-weight: 600; color: #fff; } #avantages .ec-g p { margin: 0; font-size: 11.5px; line-height: 1.55; color: rgb(255 255 255 / .6); }
    @media (max-width: 767px) { #avantages .ec-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <small>Pourquoi Écrin ?</small>
  <h2 id="avantages-h">La seule appli bancaire dont vous aurez besoin</h2>
  <p>Notre banque en ligne est simple et agréable à utiliser.</p>
  <div class="ec-g">${av("▣", "Compte courant", "Un compte sans frais cachés, ouvert en dix minutes.")}${av("▥", "Compte épargne", "Mettez de côté automatiquement, à votre rythme.")}${av("⇄", "Prêts à petit taux", "Une réponse rapide, des mensualités claires.")}${av("▭", "Cartes flexibles", "Bloquez, débloquez et réglez vos plafonds en un geste.")}</div>
</section>` },
  { id: "fonctions", html: `<section id="fonctions" class="section ec-fonctions" aria-labelledby="fonctions-h">
  <style>
    #fonctions { padding: clamp(70px, 7vw, 100px) 24px !important; background: #fff !important; }
    #fonctions .ec-in { max-width: 820px; margin: 0 auto; } #fonctions h2 { margin: 0; font-size: clamp(26px, 2.4vw, 32px); font-weight: 600; letter-spacing: -.02em; color: #1F0E1A; } #fonctions .ec-in > p { margin: 14px 0 0; max-width: 400px; font-size: 11.5px; line-height: 1.6; color: #6E5F69; }
    #fonctions .ec-g { display: grid; grid-template-columns: 1fr 1fr; gap: 50px; align-items: center; margin-top: 50px; }
    #fonctions ul { list-style: none; margin: 0; padding: 0; border-left: 2px solid #ECE4E9; } #fonctions li { padding: 14px 18px; } #fonctions li.on { margin-left: -2px; border-left: 2px solid ${P}; background: #FCE8F0; }
    #fonctions li b { display: block; font-size: 12.5px; font-weight: 500; color: #1F0E1A; } #fonctions li p { margin: 6px 0 0; font-size: 10.5px; line-height: 1.5; color: #6E5F69; }
    #fonctions .ec-v { padding: 30px 40px; border-radius: 10px; background: #F4F1F3; } #fonctions .ec-fa { padding: 16px; border-radius: 10px; background: #fff; box-shadow: 0 10px 30px -14px rgb(0 0 0 / .2); font-size: 9.5px; color: #6E5F69; }
    #fonctions .ec-fa .ec-hd { display: flex; align-items: center; gap: 8px; } #fonctions .ec-fa .ec-hd i { width: 24px; height: 24px; border-radius: 50%; background: #E3B9C9; } #fonctions .ec-fa .ec-hd b { display: block; font-size: 10.5px; color: #1F0E1A; } #fonctions .ec-fa .ec-hd em { margin-left: auto; padding: 2px 8px; border-radius: 999px; background: #FCE8F0; font-style: normal; color: ${P}; }
    #fonctions .ec-fa dl { display: flex; justify-content: space-between; margin: 16px 0 0; } #fonctions .ec-fa dd { margin: 2px 0 0; font-size: 11px; font-weight: 600; color: #1F0E1A; }
    #fonctions .ec-re { margin-top: 12px; padding: 22px; border-radius: 10px; text-align: center; background: linear-gradient(180deg, ${P}, #7A2B5E); color: #fff; font-size: 10px; } #fonctions .ec-re b { display: inline-block; margin-top: 8px; padding: 4px 16px; border-radius: 999px; background: #fff; color: ${P}; font-size: 13px; }
    @media (max-width: 767px) { #fonctions .ec-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ec-in"><h2 id="fonctions-h">Une banque en ligne vraiment pratique</h2><p>Consultez vos soldes, votre historique et vos relevés, et créez vos propres alertes pour garder un œil sur vos finances.</p>
  <div class="ec-g">
    <ul><li class="on"><b>▼ Suivi des revenus et des dépenses</b><p>Chaque dépense rangée dans sa catégorie, automatiquement.</p></li><li><b>⇪ Factures automatiques</b><p>Envoyez vos factures et suivez les paiements sans relancer.</p></li><li><b>▦ Placements connectés</b><p>Suivez vos placements au même endroit que vos comptes.</p></li></ul>
    <div class="ec-v" aria-hidden="true"><div class="ec-fa"><div class="ec-hd"><i></i><span><b>Hugo Martin</b>Projet design</span><em>Payée</em></div><dl><div><dt>N° facture</dt><dd>0013</dd></div><div><dt>Échéance</dt><dd>25 déc. 2026</dd></div><div><dt>Montant</dt><dd>5 000,00 €</dd></div></dl></div><div class="ec-re">Paiement reçu<br><b>5 000,00 €</b></div></div>
  </div></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing ec-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 6vw, 80px) 24px 26px !important; background: #F4F1F3 !important; }
    #contact .ec-in { max-width: 820px; margin: 0 auto; text-align: center; } #contact h2 { margin: 0; font-size: clamp(26px, 2.6vw, 34px); font-weight: 600; color: #1F0E1A; } #contact a.ec-go { display: inline-block; margin-top: 20px; padding: 11px 22px; border-radius: 6px; background: ${P}; color: #fff; font-size: 13px; text-decoration: none; }
    #contact .ec-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-top: 50px; padding-top: 16px; border-top: 1px solid #E3D8DF; font-size: 11.5px; color: #6E5F69; }
  </style>
  <div class="ec-in"><h2 id="contact-h">Ouvrez votre compte en 10 minutes</h2><a class="ec-go" href="mailto:bonjour@ecrin-banque.fr">Commencer</a>
  <div class="ec-pied"><span>© Écrin · modèle de la bibliothèque Bingoo!</span><span>bonjour@ecrin-banque.fr</span></div></div>
</footer>` },
];
export const journal = ["Plan : hero, avantages, fonctions, contact"];
