// Modèle « Strate » (4 déc. 2026, maquette de Jean : Syndio) : cabinet de conseil, études, recherche. Nuit violette
// traversée de fines lignes ondulées (SVG généré, aucune photo), grand titre serif, bouton jaune vif, repères de défilement.
import { faq } from "./_nu.mjs";
export const nom = "Strate";
export const slugBase = "strate";
export const metier = "Cabinet de conseil, études, recherche";
const SERIF = '"Instrument Serif", "Playfair Display", Georgia, serif';
const F = '"Inter", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono&display=swap");';
const NUIT = "#140A1F", JAUNE = "#E9F542", DOUX = "#B9A9C9";
export const design = {
  mode: "dark", style: "Nuit violette et jaune", source: "bibliotheque",
  polices: { titres: "Instrument Serif", texte: "Inter" },
  couleurs: { background: NUIT, foreground: "#F5F0FA", primary: JAUNE, on_primary: NUIT, card: "#1E1230", muted: "#241638", border: "#33224A", muted_foreground: DOUX, accent: JAUNE, secondary: "#1E1230", ring: JAUNE, on_accent: NUIT },
};
export const images = [];
export const nav = [{ mot: "L'étude", ancre: "etude" }, { mot: "Méthode", ancre: "methode" }, { mot: "Questions", ancre: "faq" }];
const BTN = `display:inline-flex;align-items:center;gap:8px;padding:12px 20px;border-radius:999px;font-family:${F};font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap`;
// Nappe de lignes ondulées : 70 courbes décalées, du violet au rose
let lignes = "";
for (let i = 0; i < 70; i++) {
  const y = -200 + i * 16, a = 120 + i * 2.2;
  const c = `hsl(${282 + i * 0.6} ${45 + i * 0.3}% ${22 + Math.sin(i / 9) * 12}%)`;
  lignes += `<path d="M-100 ${y} C 300 ${y + a}, 700 ${y - a * 1.4}, 1100 ${y + a * 0.6} S 1700 ${y - a}, 1800 ${y + 40}" stroke="${c}" stroke-width="5" fill="none" opacity=".9"/>`;
}
const NAPPE = `<svg class="st-nappe" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${lignes}</svg>`;

export const sections = [
  { id: "nav", html: `<header class="nav st-nav">
  <style>
    header.st-nav { position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }
    header.st-nav .nav__bar { max-width: 1180px !important; min-height: 76px !important; }
    header.st-nav .nav__logo { color: #fff !important; font-family: ${F}; font-size: 18px; font-weight: 500; letter-spacing: .32em; text-decoration: none; }
    header.st-nav .nav__link { color: #fff !important; font-family: ${F}; font-size: 13.5px; opacity: .8; }
    header.st-nav .st-cta { ${BTN}; padding: 8px 16px; font-size: 13px; background: ${JAUNE}; color: ${NUIT} !important; } header.st-nav .nav__toggle { color: #fff !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">STRATE</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#etude">L'étude</a></div><div class="nav__item"><a class="nav__link" href="#methode">Méthode</a></div><div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div></nav>
    <div class="nav__actions"><a class="st-cta" href="#contact">Recevoir l'étude</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif st-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; isolation: isolate; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: min(100vh, 860px) !important; padding: 140px 24px 120px !important; background: ${NUIT} !important; color: #fff; text-align: center; font-family: ${F}; }
    #hero .st-nappe { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; transform: rotate(-14deg) scale(1.3); }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: radial-gradient(ellipse 50% 45% at 50% 50%, rgb(20 10 31 / .82), rgb(20 10 31 / .25) 70%, transparent), linear-gradient(90deg, rgb(20 10 31 / .3), transparent 30% 70%, rgb(20 10 31 / .4)); }
    #hero .st-sur { margin: 0; font-family: ${MONO}; font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: ${DOUX}; }
    #hero h1 { margin: 22px auto 0; font-family: ${SERIF}; font-weight: 400; font-size: clamp(56px, 8.5vw, 124px); line-height: .92; letter-spacing: -.03em; color: #fff; }
    #hero p { margin: 26px auto 0; max-width: 380px; font-size: 17px; line-height: 1.5; color: #E5DCEF; }
    #hero .st-actions { display: flex; justify-content: center; align-items: center; gap: 22px; flex-wrap: wrap; margin-top: 30px; }
    #hero .st-b1 { ${BTN}; background: ${JAUNE}; color: ${NUIT}; } #hero .st-b2 { color: #fff; font-size: 14px; text-decoration: none; border-bottom: 1px solid rgb(255 255 255 / .5); padding-bottom: 3px; }
    #hero .st-points { position: absolute; right: 22px; top: 50%; translate: 0 -50%; display: grid; gap: 10px; } #hero .st-points i { width: 7px; height: 7px; border-radius: 50%; border: 1px solid #fff; } #hero .st-points i:first-child { background: ${JAUNE}; border-color: ${JAUNE}; }
    #hero .st-defil { position: absolute; left: 50%; bottom: 24px; translate: -50% 0; display: grid; justify-items: center; gap: 8px; font-family: ${MONO}; font-size: 9.5px; letter-spacing: .2em; color: ${DOUX}; } #hero .st-defil::before { content: ""; width: 1px; height: 40px; background: rgb(255 255 255 / .5); }
  </style>
  ${NAPPE}
  <p class="st-sur">Étude Strate 2027</p>
  <h1>Le dernier kilomètre<br>de la stratégie</h1>
  <p>Les entreprises disent payer à la performance. Combien le font vraiment ?</p>
  <div class="st-actions"><a class="st-b1" href="#etude">Voir ce que nous avons trouvé →</a><a class="st-b2" href="#methode">Aller à la méthode</a></div>
  <span class="st-points" aria-hidden="true"><i></i><i></i><i></i></span>
  <span class="st-defil" aria-hidden="true">DÉFILER</span>
</section>` },
  { id: "etude", html: `<section id="etude" class="section st-et" aria-labelledby="etude-h">
  <style>
    #etude { padding: clamp(90px, 10vw, 140px) 24px !important; background: ${NUIT} !important; color: #fff; font-family: ${F}; }
    #etude .st-in { max-width: 1120px; margin: 0 auto; }
    #etude .st-sur { margin: 0; font-family: ${MONO}; font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: ${JAUNE}; }
    #etude h2 { margin: 18px 0 0; max-width: 20ch; font-family: ${SERIF}; font-weight: 400; font-size: clamp(38px, 5vw, 70px); line-height: 1; letter-spacing: -.02em; color: #fff; } #etude h2 em { color: ${DOUX}; }
    #etude .st-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; margin-top: 60px; background: #33224A; border: 1px solid #33224A; }
    #etude .st-g div { padding: 34px 28px; background: ${NUIT}; } #etude b { display: block; font-family: ${SERIF}; font-weight: 400; font-size: clamp(56px, 6vw, 88px); line-height: 1; color: ${JAUNE}; }
    #etude .st-g p { margin: 16px 0 0; font-size: 15px; line-height: 1.55; color: ${DOUX}; }
    @media (max-width: 899px) { #etude .st-g { grid-template-columns: 1fr; } }
  </style>
  <div class="st-in"><p class="st-sur">Ce que nous avons trouvé</p><h2 id="etude-h">Une promesse partout, <em>une pratique rare</em></h2>
  <div class="st-g"><div><b>82 %</b><p>des entreprises disent récompenser la performance dans leurs politiques de rémunération.</p></div><div><b>27 %</b><p>peuvent le prouver avec des données, équipe par équipe.</p></div><div><b>3 sur 10</b><p>mesurent l'écart entre ce qu'elles promettent et ce qu'elles versent.</p></div></div></div>
</section>` },
  { id: "methode", html: `<section id="methode" class="section st-me" aria-labelledby="methode-h">
  <style>
    #methode { padding: clamp(90px, 10vw, 140px) 24px !important; background: #F5F0FA !important; color: ${NUIT}; font-family: ${F}; }
    #methode .st-in { max-width: 1120px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1.4fr; gap: clamp(30px, 6vw, 90px); }
    #methode h2 { margin: 0; font-family: ${SERIF}; font-weight: 400; font-size: clamp(38px, 5vw, 66px); line-height: 1; letter-spacing: -.02em; color: ${NUIT}; }
    #methode ol { margin: 0; padding: 0; list-style: none; counter-reset: e; } #methode li { counter-increment: e; display: grid; grid-template-columns: 56px 1fr; gap: 10px; padding: 22px 0; border-top: 1px solid #DCCDEB; }
    #methode li::before { content: "0" counter(e); font-family: ${MONO}; font-size: 12px; color: #7B5BA6; padding-top: 4px; } #methode li b { font-size: 18px; font-weight: 500; } #methode li p { grid-column: 2; margin: 6px 0 0; font-size: 15px; line-height: 1.6; color: #5A4A6E; }
    @media (max-width: 899px) { #methode .st-in { grid-template-columns: 1fr; } }
  </style>
  <div class="st-in"><h2 id="methode-h">Notre méthode</h2>
    <ol><li><b>1 200 entreprises interrogées</b><p>Dans six pays européens, de 50 à 10 000 salariés, tous secteurs confondus.</p></li><li><b>Des données, pas des déclarations</b><p>Nous avons comparé les politiques écrites aux versements réels, anonymisés.</p></li><li><b>Un indice pour se situer</b><p>Chaque entreprise peut calculer son propre écart et le comparer à son secteur.</p></li></ol></div>
</section>` },
  { id: "faq", html: faq({ id: "st", fond: NUIT, texte: "#fff", doux: DOUX, trait: "#33224A", accent: JAUNE, police: SERIF, graisse: 400, titre: "Questions fréquentes", sous: "Une question sur l'étude ? Nos chercheurs vous répondent.",
    questions: [["L'étude est-elle gratuite ?", "Oui. Laissez votre e-mail et vous recevez le rapport complet en PDF."], ["Puis-je citer vos chiffres ?", "Bien sûr, en citant l'étude Strate 2027 et sa date de publication."], ["Accompagnez-vous les entreprises ?", "Oui : un diagnostic de six semaines pour mesurer votre propre écart et le réduire."]] }) },
  { id: "contact", html: `<footer class="footer closing st-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { position: relative; overflow: hidden; isolation: isolate; padding: clamp(90px, 10vw, 140px) 24px 30px !important; background: ${NUIT} !important; color: #fff; font-family: ${F}; text-align: center; }
    #contact .st-nappe { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; opacity: .55; transform: rotate(10deg) scale(1.4); } #contact::before { content: ""; position: absolute; inset: 0; z-index: -1; background: radial-gradient(ellipse 50% 60% at 50% 40%, rgb(20 10 31 / .9), transparent); }
    #contact h2 { margin: 0 auto; max-width: 14ch; font-family: ${SERIF}; font-weight: 400; font-size: clamp(44px, 6vw, 92px); line-height: .95; letter-spacing: -.02em; color: #fff; }
    #contact .st-b1 { ${BTN}; margin-top: 30px; background: ${JAUNE}; color: ${NUIT}; }
    #contact .st-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; max-width: 1120px; margin: clamp(70px, 8vw, 110px) auto 0; padding-top: 20px; border-top: 1px solid #33224A; font-size: 13px; color: ${DOUX}; }
    #contact .st-bas a { color: #fff; margin-left: 18px; text-decoration: none; }
  </style>
  ${NAPPE}
  <h2 id="contact-h">Recevez l'étude complète</h2>
  <a class="st-b1" href="#contact">Recevoir le rapport →</a>
  <div class="st-bas"><span>© Strate, conseil et recherche</span><span><a href="#etude">L'étude</a><a href="#methode">Méthode</a><a href="#faq">Questions</a></span></div>
</footer>` },
];
export const journal = ["Plan : hero (nappe de lignes ondulées en SVG), étude en chiffres, méthode, faq, contact — sans photo"];
