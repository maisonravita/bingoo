// Modèle « Rayon » (4 déc. 2026, maquette de Jean : elio) : courtier en crédit, conseil financier, assurance. Rouge-orange
// et aubergine, soleil en rayons arrondis (SVG), titres serif fins, badge rond au texte en cercle, affiches à formes
// géométriques (cylindres, plans empilés) et dégradé orange vers bleu pâle : aucune photo.
import { faq } from "./_nu.mjs";
export const nom = "Rayon";
export const slugBase = "rayon";
export const metier = "Courtier en crédit, conseil financier, assurance";
const SERIF = '"Newsreader", "Source Serif 4", Georgia, serif';
const F = '"Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,300;6..72,400&family=Inter:wght@400;500;600&display=swap");';
const ROUGE = "#E8461E", AUB = "#3A0A12", BLEU = "#C8D6FF", CALCAIRE = "#FAF5F0";
export const design = {
  mode: "light", style: "Rouge-orange et aubergine", source: "bibliotheque",
  polices: { titres: "Newsreader", texte: "Inter" },
  couleurs: { background: CALCAIRE, foreground: AUB, primary: ROUGE, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F3E9E0", border: "#EADBD0", muted_foreground: "#6E4B50", accent: ROUGE, secondary: BLEU, ring: ROUGE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Comment ça marche", ancre: "etapes" }, { mot: "Pourquoi Rayon", ancre: "pourquoi" }, { mot: "Questions", ancre: "faq" }];
// Soleil : rayons effilés aux bouts arrondis, partant d'un point à gauche
let rayons = "";
for (let i = 0; i < 13; i++) { const a = -80 + i * 13.5; rayons += `<path d="M0 -9 L240 -26 Q262 0 240 26 L0 9 Z" fill="${AUB}" transform="translate(120 300) rotate(${a}) translate(70 0) scale(${i % 2 ? 0.78 : 1})"/>`; }
const SOLEIL = `<svg class="ry-soleil" viewBox="0 0 520 600" aria-hidden="true">${rayons}</svg>`;
const BADGE = (fond, texte) => `<svg class="ry-badge" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="${fond}"/><defs><path id="ry-c-${fond.slice(1)}" d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0"/></defs><text font-family="Inter" font-size="9.5" letter-spacing="2.4" fill="${texte}"><textPath href="#ry-c-${fond.slice(1)}">POUR CHAQUE EMPRUNTEUR · POUR CHAQUE </textPath></text><path d="M38 62 62 38M46 38h16v16" stroke="${texte}" stroke-width="2.4" fill="none"/></svg>`;
const LOGO = (c) => `<span class="ry-logo" style="color:${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<path d="M12 12 L12 2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" transform="rotate(${i * 36} 12 12) translate(0 ${i % 2 ? 2.5 : 0})"/>`).join("")}</svg>rayon</span>`;
const CYLINDRES = `<div class="ry-cyl" aria-hidden="true">${[[10, 40, ROUGE], [40, 20, AUB], [70, 55, ROUGE], [25, 70, AUB], [58, 82, ROUGE]].map(([x, h, c]) => `<i style="left:${x}%;height:${h}%;--c:${c}"></i>`).join("")}</div>`;
const PLANS = `<svg class="ry-plans" viewBox="0 0 120 140" fill="none" stroke="${AUB}" stroke-width="1" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<path d="M60 ${40 + i * 9} 100 ${60 + i * 9} 60 ${80 + i * 9} 20 ${60 + i * 9} Z"/>`).join("")}<path d="M60 8V38M54 16l6-8 6 8"/></svg>`;

export const sections = [
  { id: "nav", html: `<header class="nav ry-nav">
  <style>
    header.ry-nav { background: ${CALCAIRE} !important; border: 0 !important; box-shadow: none !important; }
    header.ry-nav .nav__bar { max-width: 1240px !important; min-height: 72px !important; }
    header.ry-nav .nav__logo { text-decoration: none; } header.ry-nav .nav__link { color: ${AUB} !important; font-family: ${F}; font-size: 14px; }
    header.ry-nav .ry-cta { display: inline-flex; padding: 11px 20px; border-radius: 999px; background: ${ROUGE}; color: #fff !important; font-family: ${F}; font-size: 14px; font-weight: 500; text-decoration: none; }
    .ry-logo { display: inline-flex; align-items: center; gap: 6px; font-family: ${F}; font-size: 22px; font-weight: 400; letter-spacing: -.03em; } .ry-logo svg { width: 22px; height: 22px; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">${LOGO(AUB)}</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#etapes">Comment ça marche</a></div><div class="nav__item"><a class="nav__link" href="#pourquoi">Pourquoi Rayon</a></div><div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div></nav>
    <div class="nav__actions"><a class="ry-cta" href="#contact">Simuler mon prêt</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair ry-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { padding: 84px 20px 20px !important; min-height: 0 !important; background: ${CALCAIRE} !important; font-family: ${F}; }
    #hero .ry-carte { position: relative; overflow: hidden; display: grid; grid-template-columns: 1.3fr 1fr; max-width: 1240px; margin: 0 auto; min-height: clamp(440px, 46vw, 600px); border-radius: 20px; background: ${ROUGE}; color: ${AUB}; }
    #hero .ry-soleil { position: absolute; left: -6%; top: 50%; width: 62%; translate: 0 -50%; }
    #hero .ry-texte { grid-column: 2; display: flex; flex-direction: column; justify-content: space-between; padding: clamp(30px, 4vw, 54px); border-left: 1px solid rgb(58 10 18 / .25); }
    #hero h1 { margin: 0; font-family: ${SERIF}; font-weight: 300; font-size: clamp(44px, 5.4vw, 80px); line-height: .98; letter-spacing: -.03em; color: ${AUB}; }
    #hero p { margin: 20px 0 0; max-width: 340px; font-size: 15px; line-height: 1.55; color: ${AUB}; }
    #hero .ry-btn { display: inline-flex; margin-top: 26px; padding: 13px 22px; border-radius: 999px; background: ${AUB}; color: #fff; font-size: 14.5px; font-weight: 500; text-decoration: none; }
    #hero .ry-bas { display: flex; justify-content: space-between; align-items: flex-end; } #hero .ry-badge { width: 86px; height: 86px; }
    @media (max-width: 899px) { #hero .ry-carte { grid-template-columns: 1fr; } #hero .ry-texte { grid-column: 1; border-left: 0; } #hero .ry-soleil { opacity: .18; width: 100%; } }
  </style>
  <div class="ry-carte">
    ${SOLEIL}
    <div class="ry-texte">
      <div><h1>Votre crédit immobilier, de bout en bout.</h1><p>Pensé pour les emprunteurs et pour les agences, notaires et banques avec lesquels ils travaillent déjà.</p><a class="ry-btn" href="#contact">Simuler mon prêt</a></div>
      <div class="ry-bas">${LOGO(AUB)}${BADGE(BLEU, AUB)}</div>
    </div>
  </div>
</section>` },
  { id: "etapes", html: `<section id="etapes" class="section s-clair ry-et" aria-labelledby="etapes-h">
  <style>
    #etapes { padding: clamp(80px, 9vw, 120px) 20px !important; background: ${AUB} !important; color: #fff; font-family: ${F}; }
    #etapes .ry-in { max-width: 1240px; margin: 0 auto; }
    #etapes h2 { margin: 0; max-width: 18ch; font-family: ${SERIF}; font-weight: 300; font-size: clamp(36px, 4.4vw, 62px); line-height: 1.02; letter-spacing: -.03em; color: #fff; }
    #etapes .ry-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 48px; }
    #etapes article { overflow: hidden; border-radius: 10px; background: #fff; color: ${AUB}; }
    #etapes .ry-haut { padding: 18px 18px 26px; } #etapes .ry-haut .ry-logo { font-size: 14px; } #etapes .ry-haut .ry-logo svg { width: 14px; height: 14px; }
    #etapes h3 { margin: 10px 0 0; font-family: ${SERIF}; font-weight: 300; font-size: 22px; line-height: 1.15; color: ${AUB}; } #etapes .ry-haut p { margin: 8px 0 0; font-size: 13.5px; line-height: 1.5; color: #6E4B50; }
    #etapes .ry-vis { position: relative; height: 200px; overflow: hidden; }
    #etapes .ry-cyl i { position: absolute; bottom: -10px; width: 22%; border-radius: 0 0 4px 4px; background: linear-gradient(90deg, var(--c), color-mix(in srgb, var(--c) 70%, #000)); }
    #etapes .ry-cyl i::before { content: ""; position: absolute; left: 0; right: 0; top: -10px; height: 20px; border-radius: 50%; background: ${BLEU}; border: 2px solid var(--c); }
    #etapes .ry-plans { position: absolute; inset: 10px 0 0; width: 100%; height: 100%; }
    #etapes .ry-cible { position: absolute; inset: 0; background: repeating-radial-gradient(circle at 20% 120%, transparent 0 38px, rgb(58 10 18 / .5) 38px 39px), ${ROUGE}; }
    #etapes .ry-cible::after { content: ""; position: absolute; left: 62%; top: 30%; width: 10px; height: 10px; border-radius: 50%; background: ${AUB}; box-shadow: -60px 40px 0 ${AUB}, 40px 70px 0 ${AUB}; }
    @media (max-width: 899px) { #etapes .ry-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ry-in"><h2 id="etapes-h">Trois étapes, un seul interlocuteur</h2>
    <div class="ry-g">
      <article><div class="ry-haut" style="background:${BLEU}">${LOGO(AUB)}<h3>Votre projet, chiffré</h3><p>Une simulation honnête en dix minutes, sans engagement.</p></div><div class="ry-vis" style="background:${BLEU}">${PLANS}</div></article>
      <article><div class="ry-haut" style="background:${ROUGE};color:#fff">${LOGO("#fff")}<h3 style="color:#fff">Les banques, en concurrence</h3><p style="color:rgb(255 255 255 / .85)">Nous présentons votre dossier à plus de quarante banques.</p></div><div class="ry-vis"><span class="ry-cible"></span></div></article>
      <article><div class="ry-haut" style="background:${CALCAIRE}">${LOGO(AUB)}<h3>Jusqu'à la signature</h3><p>Assurance, notaire, déblocage des fonds : on s'occupe de tout.</p></div><div class="ry-vis" style="background:${BLEU}">${CYLINDRES}</div></article>
    </div>
  </div>
</section>` },
  { id: "pourquoi", html: `<section id="pourquoi" class="section s-clair ry-po" aria-labelledby="pourquoi-h">
  <style>
    #pourquoi { padding: clamp(80px, 9vw, 120px) 20px !important; background: ${CALCAIRE} !important; color: ${AUB}; font-family: ${F}; }
    #pourquoi .ry-in { max-width: 1240px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    #pourquoi .ry-degrade { position: relative; display: grid; place-items: center; min-height: 420px; border-radius: 10px; background: linear-gradient(180deg, ${BLEU} 0%, #F6A27E 45%, ${ROUGE} 70%, #F0721E 100%); }
    #pourquoi .ry-degrade .ry-logo { font-size: 46px; color: ${AUB}; } #pourquoi .ry-degrade .ry-logo svg { width: 44px; height: 44px; }
    #pourquoi .ry-txt { display: flex; flex-direction: column; justify-content: space-between; padding: clamp(28px, 4vw, 50px); border-radius: 10px; background: #fff; }
    #pourquoi h2 { margin: 0; font-family: ${SERIF}; font-weight: 300; font-size: clamp(34px, 3.8vw, 54px); line-height: 1.02; letter-spacing: -.03em; color: ${AUB}; }
    #pourquoi blockquote { margin: 30px 0 0; font-family: ${SERIF}; font-size: 22px; line-height: 1.35; color: ${AUB}; } #pourquoi cite { display: block; margin-top: 12px; font-family: ${F}; font-style: normal; font-size: 13.5px; color: #6E4B50; }
    #pourquoi dl { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 34px 0 0; padding-top: 22px; border-top: 1px solid #EADBD0; } #pourquoi dt { font-family: ${SERIF}; font-size: 38px; color: ${ROUGE}; } #pourquoi dd { margin: 4px 0 0; font-size: 13px; color: #6E4B50; }
    @media (max-width: 899px) { #pourquoi .ry-in { grid-template-columns: 1fr; } #pourquoi .ry-degrade { min-height: 260px; } }
  </style>
  <div class="ry-in">
    <div class="ry-degrade" aria-hidden="true">${LOGO(AUB)}</div>
    <div class="ry-txt"><div><h2 id="pourquoi-h">Tout fonctionne simplement mieux</h2><blockquote>« En trois semaines, nous avions l'accord de prêt et un meilleur taux que celui de notre propre banque. »<cite>Inès et Thomas · primo-accédants à Nantes</cite></blockquote></div>
      <dl><div><dt>0,4 pt</dt><dd>de taux gagné en moyenne</dd></div><div><dt>21 jours</dt><dd>jusqu'à l'accord</dd></div><div><dt>0 €</dt><dd>avant la signature</dd></div></dl></div>
  </div>
</section>` },
  { id: "faq", html: faq({ id: "ry", fond: "#fff", texte: AUB, doux: "#6E4B50", trait: "#EADBD0", accent: ROUGE, police: SERIF, graisse: 300, titre: "Questions fréquentes", sous: "Un conseiller vous rappelle dans la journée.",
    questions: [["Combien coûtent vos services ?", "Nos honoraires ne sont dus qu'à la signature de votre prêt, et ils sont annoncés dès la première simulation."], ["Faut-il un apport ?", "Pas toujours. Selon votre situation, certaines banques financent aussi les frais de notaire."], ["Travaillez-vous partout en France ?", "Oui, entièrement à distance, avec un conseiller attitré du début à la fin."]] }) },
  { id: "contact", html: `<footer class="footer closing s-clair ry-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 20px !important; background: ${CALCAIRE} !important; font-family: ${F}; }
    #contact .ry-bloc { position: relative; overflow: hidden; max-width: 1240px; margin: 0 auto; padding: clamp(60px, 7vw, 100px) clamp(28px, 4vw, 54px) 28px; border-radius: 20px; background: ${AUB}; color: #fff; }
    #contact .ry-soleil { position: absolute; right: -10%; top: -20%; width: 46%; opacity: .5; transform: scaleX(-1); } #contact .ry-soleil path { fill: ${ROUGE}; }
    #contact h2 { position: relative; margin: 0; max-width: 12ch; font-family: ${SERIF}; font-weight: 300; font-size: clamp(44px, 6vw, 88px); line-height: .98; letter-spacing: -.03em; color: #fff; }
    #contact .ry-btn { position: relative; display: inline-flex; margin-top: 30px; padding: 13px 22px; border-radius: 999px; background: ${ROUGE}; color: #fff; font-size: 14.5px; font-weight: 500; text-decoration: none; }
    #contact .ry-bas { position: relative; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-top: clamp(60px, 7vw, 100px); padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .18); font-size: 13px; color: rgb(255 255 255 / .7); }
  </style>
  <div class="ry-bloc">${SOLEIL}
    <h2 id="contact-h">Votre prêt commence ici.</h2>
    <a class="ry-btn" href="#contact">Simuler mon prêt</a>
    <div class="ry-bas">${LOGO("#fff")}<span>© Rayon, courtage en crédit immobilier</span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (soleil en rayons SVG, badge), étapes (affiches géométriques), pourquoi (dégradé), faq, contact — sans photo"];
