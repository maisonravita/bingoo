// Modèle « Lueur » (28 nov. 2026) : design repris d'une maquette de plateforme d'automatisation par IA (nuit traversée de
// petites flèches pixel, pastille au style terminal, titre mi-droit mi-italique en dégradé, boutons pixel, horizon
// lumineux, bande de phrase, icône 3D reliée par un fil de lumière, section quadrillée « ce que nous faisons »).
// Couleurs changées (violet et lavande au lieu du bleu), textes originaux, logo nouveau.
export const nom = "Lueur";
export const slugBase = "lueur";
export const metier = "Plateforme d'automatisation par IA";
export const design = {
  mode: "dark", style: "Pixels violets", source: "bibliotheque",
  polices: { titres: "Inter Tight", texte: "Inter" },
  couleurs: { background: "#0B0816", foreground: "#FFFFFF", primary: "#FFFFFF", on_primary: "#0B0816", card: "#141024", muted: "#141024", border: "#251E3D", muted_foreground: "#A59CC4", accent: "#B79CFF", secondary: "#141024", ring: "#B79CFF", on_accent: "#0B0816" },
};
const SERIF = '"Instrument Serif", "Playfair Display", Georgia, serif';
const FONT = `@import url("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap");`;
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const FLECHES = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M5 15 15 5M8 5h7v7' stroke='%23B79CFF' stroke-width='2' fill='none' opacity='.55'/%3E%3C/svg%3E")`;
const LOGO = (t, c = "#fff") => `<svg viewBox="0 0 40 40" width="${t}" aria-hidden="true"><path d="M20 6c8 0 14 6 14 13s-6 9-11 8c-3-1-4 3-8 3-5 0-9-4-9-10C6 12 12 6 20 6Z" fill="${c}"/><path d="M14 22c4 2 9 2 13-2" stroke="#0B0816" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
export const images = [];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "À propos", ancre: "phrase" }, { mot: "Comment ça marche", ancre: "faire" }, { mot: "Comparer", ancre: "contact" }];

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    ${FONT}
    header.nav { background: transparent !important; border: 0 !important; }
    header.nav .nav__bar { max-width: none !important; padding: 10px 26px !important; }
    header.nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: #fff !important; font-size: 15px; font-weight: 500; }
    header.nav .nav__links { justify-content: center; gap: 30px !important; } header.nav .nav__link { color: #fff !important; font-family: ${MONO}; font-size: 12px; letter-spacing: .02em; }
    header.nav .lu-m { color: #fff; font-size: 20px; text-decoration: none; }
    header.nav:not(.nav--sur-photo) { background: rgb(11 8 22 / .9) !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">${LOGO(24)}Lueur</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">ACCUEIL</a></div><div class="nav__item"><a class="nav__link" href="#phrase">À PROPOS</a></div><div class="nav__item"><a class="nav__link" href="#faire">COMMENT ÇA MARCHE</a></div><div class="nav__item"><a class="nav__link" href="#contact">COMPARER</a></div></nav>
    <div class="nav__actions"><a class="lu-m" href="#contact" aria-label="Menu">≡</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif lu-hero">
  <style>
    .lu-pix { display: inline-block; padding: 8px 14px; font-family: ${MONO}; font-size: 12px; text-decoration: none; clip-path: polygon(3px 0, calc(100% - 3px) 0, 100% 3px, 100% calc(100% - 3px), calc(100% - 3px) 100%, 3px 100%, 0 calc(100% - 3px), 0 3px); }
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(620px, 60vw, 720px) !important; padding: clamp(200px, 18vw, 230px) 24px 0 !important; text-align: center; color: #fff; background: radial-gradient(ellipse 70% 30% at 50% 100%, #F1E9FF 0, #B79CFF 30%, transparent 75%), linear-gradient(180deg, #0B0816 0, #1A1238 45%, #5B3FB0 80%, #D9C9FF 100%) !important; }
    #hero::before { content: ""; position: absolute; inset: 0 0 12%; z-index: -1; background: ${FLECHES}; -webkit-mask-image: radial-gradient(ellipse 36% 60% at 50% 42%, transparent 60%, #000 100%); mask-image: radial-gradient(ellipse 36% 60% at 50% 42%, transparent 60%, #000 100%); }; -webkit-mask: radial-gradient(ellipse 30% 70% at 50% 40%, transparent 55%, #000 80%), linear-gradient(180deg, #000 70%, transparent); -webkit-mask-composite: source-in; mask: radial-gradient(ellipse 30% 70% at 50% 40%, transparent 55%, #000 80%) intersect, linear-gradient(180deg, #000 70%, transparent); }
    #hero .lu-pas { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 10px; background: rgb(183 156 255 / .18); font-family: ${MONO}; font-size: 12px; color: #E6DDFF; } #hero .lu-pas i { width: 6px; height: 6px; background: #E6DDFF; }
    #hero h1 { margin: 36px auto 0; font-weight: 400; font-size: clamp(46px, 5.6vw, 78px); line-height: 1.04; letter-spacing: -.04em; background: linear-gradient(180deg, #8C79D9, #EDE6FF); -webkit-background-clip: text; background-clip: text; color: transparent !important; -webkit-text-fill-color: transparent; }
    #hero h1 em { font-family: ${SERIF}; font-size: 1.12em; letter-spacing: -.02em; }
    #hero .lu-act { display: flex; justify-content: center; gap: 10px; margin-top: 32px; } #hero .lu-act a:first-child { background: #fff; color: #0B0816; } #hero .lu-act a:last-child { background: #0B0816; color: #fff; }
  </style>
  <span class="lu-pas"><i></i>NOUVEAU : PLATEFORME D'AUTOMATISATION PAR IA</span>
  <h1>Une IA qui <em>relie vos</em><br><em>outils</em> et fait le travail</h1>
  <div class="lu-act"><a class="lu-pix" href="#contact">COMMENCER</a><a class="lu-pix" href="#faire">DÉCOUVRIR LUEUR</a></div>
</section>` },
  { id: "phrase", html: `<section id="phrase" class="section hero-immersif lu-phrase" aria-labelledby="phrase-h">
  <style>
    #phrase { position: relative; padding: clamp(80px, 7vw, 100px) 24px 0 !important; text-align: center; background: linear-gradient(180deg, #3D2A86, #1A1238 30%, #0B0816 75%) !important; }
    #phrase::before { content: ""; position: absolute; inset: 0 0 50%; background: ${FLECHES}; opacity: .35; -webkit-mask: linear-gradient(180deg, #000, transparent); mask: linear-gradient(180deg, #000, transparent); }
    #phrase h2 { position: relative; margin: 0 auto; max-width: 22ch; font-weight: 400; font-size: clamp(32px, 3.6vw, 48px); line-height: 1.02; letter-spacing: -.04em; color: #fff; }
    #phrase .lu-ic { position: relative; display: grid; place-items: center; width: 96px; height: 96px; margin: 50px auto 0; border-radius: 22px; background: linear-gradient(180deg, #2A2342, #0B0816); box-shadow: 0 0 0 6px #1A1530, 0 20px 40px rgb(0 0 0 / .6), inset 0 1px 0 rgb(255 255 255 / .15); }
    #phrase .lu-fil { display: block; width: 2px; height: 170px; margin: 0 auto; background: linear-gradient(180deg, transparent, #D9C9FF); } #phrase .lu-ligne { display: block; height: 1px; background: linear-gradient(90deg, transparent, #B79CFF 50%, transparent); }
  </style>
  <h2 id="phrase-h">Construisez de meilleurs produits. Des outils pour vos clients, des connexions pour vos IA. Sur une plateforme pensée pour l'équipe.</h2>
  <span class="lu-ic" aria-hidden="true">${LOGO(58, "#EDE6FF")}</span>
  <span class="lu-fil" aria-hidden="true"></span><span class="lu-ligne" aria-hidden="true"></span>
</section>` },
  { id: "faire", html: `<section id="faire" class="section hero-immersif lu-faire" aria-labelledby="faire-h">
  <style>
    #faire { padding: 0 24px !important; background: #0B0816 !important; }
    #faire .lu-g { display: grid; grid-template-columns: 1fr 1fr; max-width: 1030px; margin: 0 auto; border-left: 1px solid #251E3D; border-right: 1px solid #251E3D; }
    #faire .lu-t { padding: 0 32px 70px; border-right: 1px solid #251E3D; } #faire .lu-tag { display: inline-flex; gap: 8px; align-items: center; padding: 8px 12px; background: #1A1530; font-family: ${MONO}; font-size: 11px; color: #fff; } #faire .lu-tag i { width: 5px; height: 5px; background: #fff; }
    #faire h2 { margin: 40px 0 0; font-weight: 400; font-size: clamp(26px, 2.4vw, 32px); line-height: 1.15; letter-spacing: -.03em; color: #fff; } #faire h2 span { color: #6E6494; }
    #faire ul { list-style: none; margin: 40px 0 0; padding: 0; display: grid; gap: 14px; font-family: ${MONO}; font-size: 12px; color: #A59CC4; } #faire li::before { content: "■ "; color: #B79CFF; }
    #faire .lu-v { position: relative; min-height: 420px; background-image: radial-gradient(circle, #2A2342 1px, transparent 1.5px); background-size: 18px 18px; }
    #faire .lu-b { position: absolute; display: grid; place-items: center; border-radius: 14px; background: linear-gradient(180deg, #2A2342, #0B0816); box-shadow: 0 0 0 4px #1A1530, inset 0 1px 0 rgb(255 255 255 / .12); }
    #faire .b1 { left: 34%; top: 80px; width: 130px; height: 130px; outline: 2px solid #D9C9FF; outline-offset: 10px; } #faire .b2 { left: 4%; top: 100px; width: 90px; height: 90px; opacity: .6; } #faire .b3 { right: 8%; top: 220px; width: 70px; height: 70px; opacity: .6; }
    #faire .lu-v svg.lu-l { position: absolute; inset: 0; width: 100%; height: 100%; }
    @media (max-width: 767px) { #faire .lu-g { grid-template-columns: 1fr; } #faire .lu-t { border-right: 0; } }
  </style>
  <div class="lu-g">
    <div class="lu-t"><span class="lu-tag"><i></i>CE QUE NOUS FAISONS</span>
      <h2 id="faire-h">Votre croissance à plein régime. <span>Exécutez votre stratégie commerciale avec précision. Créez des enchaînements qui travaillent pour vous.</span></h2>
      <ul><li>Relie plus de 200 outils en quelques clics</li><li>Des agents IA qui lancent les tâches seuls</li><li>Un journal clair de chaque action</li></ul></div>
    <div class="lu-v" aria-hidden="true"><svg class="lu-l" viewBox="0 0 500 420" preserveAspectRatio="none"><path d="M300 150h120v-40h40M260 240v80h-90" stroke="#A59CC4" stroke-width="1" fill="none" stroke-dasharray="3 3"/></svg>
      <span class="lu-b b2">${LOGO(40, "#A59CC4")}</span><span class="lu-b b1">${LOGO(70, "#EDE6FF")}</span><span class="lu-b b3">${LOGO(32, "#A59CC4")}</span></div>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing hero-immersif lu-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(80px, 8vw, 110px) 24px 26px !important; text-align: center; border-top: 1px solid #251E3D; background: radial-gradient(ellipse 50% 50% at 50% 120%, #7A5CE0, transparent 70%), #0B0816 !important; }
    #contact h2 { margin: 0 auto; font-weight: 400; font-size: clamp(34px, 3.8vw, 52px); letter-spacing: -.04em; color: #fff; } #contact h2 em { font-family: ${SERIF}; }
    #contact .lu-pix { margin-top: 30px; background: #fff; color: #0B0816; }
    #contact .lu-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1030px; margin: 90px auto 0; padding-top: 18px; border-top: 1px solid #251E3D; font-family: ${MONO}; font-size: 11px; color: #A59CC4; }
  </style>
  <h2 id="contact-h">Laissez l'IA <em>faire le reste</em></h2><a class="lu-pix" href="mailto:bonjour@lueur.ai">COMMENCER GRATUITEMENT</a>
  <div class="lu-pied"><span>© Lueur · modèle de la bibliothèque Bingoo!</span><span>bonjour@lueur.ai</span></div>
</footer>` },
];
export const journal = ["Plan : hero, phrase, faire, contact"];
