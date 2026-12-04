// Modèle « Agrume » (4 déc. 2026, maquette de Jean : evosoft) : agence digitale, applis pour restaurants et commerces.
// Vert tendre, titre énorme en jaune fluo, rangée de chiffres en petit noir, cartes de cas en aplats sombres et texte
// jaune (aucune photo), bouton jaune en pilule.
import { faq } from "./_nu.mjs";
export const nom = "Agrume";
export const slugBase = "agrume";
export const metier = "Agence digitale, applis pour restaurants et commerces";
const F = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800&display=swap");';
const VERT = "#8DBE78", FLUO = "#E4FF2E", NOIR = "#0F1410";
export const design = {
  mode: "light", style: "Vert et jaune fluo", source: "bibliotheque",
  polices: { titres: "Inter Tight", texte: "Inter Tight" },
  couleurs: { background: VERT, foreground: NOIR, primary: FLUO, on_primary: NOIR, card: "#A3CC90", muted: "#A3CC90", border: "#7AAB66", muted_foreground: "#2C3A28", accent: FLUO, secondary: NOIR, ring: NOIR, on_accent: NOIR },
};
export const images = [];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Cas", ancre: "cas" }, { mot: "Services", ancre: "services" }, { mot: "Agence", ancre: "faq" }];
const BTN = `display:inline-flex;align-items:center;gap:8px;padding:13px 24px;border-radius:999px;font-family:${F};font-size:14.5px;font-weight:700;text-decoration:none;white-space:nowrap`;
const CAS = [
  ["Café Lumen", "Chaîne de cafés", "radial-gradient(ellipse 70% 80% at 30% 100%, #3A2A20, #120D0A 70%)", "Appli de fidélité"],
  ["0,75 s", "Appli pour serveurs", "repeating-linear-gradient(115deg, #161616 0 14px, #222 14px 18px)", "pour prendre une commande"],
  ["Boulangeries Pétrin", "Click and collect", "radial-gradient(ellipse 60% 70% at 70% 90%, #5A3A1A, #1A120A 70%)", "12 boutiques"],
];

export const sections = [
  { id: "nav", html: `<header class="nav s-clair ag-nav">
  <style>
    header.ag-nav { background: ${VERT} !important; border: 0 !important; box-shadow: none !important; }
    header.ag-nav .nav__bar { max-width: 1320px !important; min-height: 72px !important; }
    header.ag-nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: ${NOIR} !important; font-family: ${F}; font-weight: 700; font-size: 22px; letter-spacing: -.04em; text-decoration: none; }
    header.ag-nav .nav__logo i { display: inline-block; width: 34px; height: 18px; border-radius: 999px; background: ${FLUO}; box-shadow: inset -9px 0 0 -3px ${NOIR}; border: 2px solid ${NOIR}; }
    header.ag-nav .nav__link { color: ${NOIR} !important; font-family: ${F}; font-size: 14px; font-weight: 600; } header.ag-nav .nav__item:first-child .nav__link { color: ${FLUO} !important; }
    header.ag-nav .ag-cta { color: ${NOIR} !important; font-family: ${F}; font-size: 14px; font-weight: 600; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">agrume<i aria-hidden="true"></i></a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#cas">Cas</a></div><div class="nav__item"><a class="nav__link" href="#services">Services</a></div><div class="nav__item"><a class="nav__link" href="#faq">Agence</a></div></nav>
    <div class="nav__actions"><a class="ag-cta" href="#contact">Contact</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair ag-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { padding: clamp(100px, 10vw, 130px) 24px 0 !important; min-height: 0 !important; background: ${VERT} !important; color: ${NOIR}; font-family: ${F}; }
    #hero .ag-in { max-width: 1320px; margin: 0 auto; }
    #hero h1 { margin: 0; font-family: ${F}; font-weight: 800; font-size: clamp(64px, 11vw, 172px); line-height: .88; letter-spacing: -.055em; color: ${FLUO}; text-shadow: 0 2px 0 rgb(0 0 0 / .04); }
    #hero h1 .ag-rond { display: inline-grid; place-items: center; width: .5em; height: .5em; margin-left: .12em; vertical-align: .08em; border-radius: 50%; background: ${NOIR}; } #hero h1 .ag-rond svg { width: 52%; height: 52%; }
    #hero .ag-chiffres { display: grid; grid-template-columns: repeat(5, 1fr); gap: 20px; margin-top: clamp(40px, 5vw, 64px); font-size: 14px; font-weight: 600; line-height: 1.3; color: ${NOIR}; } #hero .ag-chiffres span:last-child { text-align: right; }
    #hero .ag-cas { display: grid; grid-template-columns: 2fr 1fr; gap: 0; margin: clamp(40px, 5vw, 64px) -24px 0; }
    #hero .ag-carte { position: relative; display: flex; flex-direction: column; justify-content: flex-start; min-height: clamp(220px, 22vw, 300px); padding: clamp(22px, 3vw, 40px); color: ${FLUO}; }
    #hero .ag-carte b { font-size: clamp(34px, 4vw, 58px); font-weight: 800; letter-spacing: -.045em; line-height: 1; } #hero .ag-carte small { margin-top: 8px; font-size: 14px; font-weight: 600; }
    #hero .ag-btn { ${BTN}; position: absolute; right: clamp(22px, 3vw, 40px); bottom: clamp(22px, 3vw, 40px); background: ${FLUO}; color: ${NOIR}; }
    @media (max-width: 899px) { #hero .ag-chiffres { grid-template-columns: 1fr 1fr; } #hero .ag-chiffres span:last-child { text-align: left; } #hero .ag-cas { grid-template-columns: 1fr; } }
  </style>
  <div class="ag-in">
    <h1>Restos<br>&amp; commerces<br>N°1<span class="ag-rond" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="${FLUO}" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="m8 14 3-4 3 3 2-2"/></svg></span></h1>
    <div class="ag-chiffres"><span>40 clients</span><span>8 métiers</span><span>Fidélité<br>Commande en ligne<br>Caisse</span><span>6 ans d'expérience</span><span>Restaurants<br>Boulangeries<br>Commerces</span></div>
    <div class="ag-cas">
      <div class="ag-carte" style="background:${CAS[0][2]}"><b>${CAS[0][0]}</b><small>${CAS[0][1]}</small><a class="ag-btn" href="#contact">Remplir le brief</a></div>
      <div class="ag-carte" style="background:${CAS[1][2]}"><b>${CAS[1][0]}</b><small>${CAS[1][1]}</small></div>
    </div>
  </div>
</section>` },
  { id: "services", html: `<section id="services" class="section ag-sv" aria-labelledby="services-h">
  <style>
    #services { padding: clamp(80px, 9vw, 130px) 24px !important; background: ${NOIR} !important; color: #fff; font-family: ${F}; }
    #services .ag-in { max-width: 1320px; margin: 0 auto; }
    #services h2 { margin: 0; font-family: ${F}; font-size: clamp(40px, 6vw, 92px); font-weight: 800; line-height: .9; letter-spacing: -.05em; color: ${FLUO}; }
    #services .ag-l { margin-top: 50px; border-top: 1px solid rgb(255 255 255 / .16); }
    #services .ag-ligne { display: grid; grid-template-columns: 80px 1fr 1.4fr; gap: 20px; padding: 26px 0; border-bottom: 1px solid rgb(255 255 255 / .16); align-items: baseline; }
    #services .ag-ligne small { font-size: 13px; color: ${FLUO}; } #services .ag-ligne b { font-size: clamp(22px, 2.4vw, 34px); font-weight: 700; letter-spacing: -.03em; } #services .ag-ligne p { margin: 0; font-size: 15px; line-height: 1.55; color: rgb(255 255 255 / .7); }
    @media (max-width: 767px) { #services .ag-ligne { grid-template-columns: 40px 1fr; } #services .ag-ligne p { grid-column: 2; } }
  </style>
  <div class="ag-in"><h2 id="services-h">Ce qu'on<br>fabrique</h2>
    <div class="ag-l">
      <div class="ag-ligne"><small>01</small><b>Applis de fidélité</b><p>Une carte dans le téléphone de vos clients, des récompenses qui les font revenir.</p></div>
      <div class="ag-ligne"><small>02</small><b>Commande en ligne</b><p>Click and collect et livraison, sans commission des plateformes.</p></div>
      <div class="ag-ligne"><small>03</small><b>Outils pour l'équipe</b><p>Prise de commande en salle, planning, stocks : plus vite, moins d'erreurs.</p></div>
      <div class="ag-ligne"><small>04</small><b>Sites qui remplissent</b><p>Menus, réservations et avis : un site pensé pour le téléphone.</p></div>
    </div>
  </div>
</section>` },
  { id: "cas", html: `<section id="cas" class="section ag-ca" aria-labelledby="cas-h">
  <style>
    #cas { padding: clamp(80px, 9vw, 130px) 24px !important; background: ${VERT} !important; color: ${NOIR}; font-family: ${F}; }
    #cas .ag-in { max-width: 1320px; margin: 0 auto; }
    #cas h2 { margin: 0; font-family: ${F}; font-size: clamp(40px, 6vw, 92px); font-weight: 800; line-height: .9; letter-spacing: -.05em; color: ${NOIR}; }
    #cas .ag-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 44px; }
    #cas article { display: flex; flex-direction: column; justify-content: space-between; min-height: 280px; padding: 26px; border-radius: 6px; color: ${FLUO}; }
    #cas b { font-size: clamp(28px, 3vw, 40px); font-weight: 800; letter-spacing: -.04em; line-height: 1; } #cas small { display: block; margin-top: 8px; font-size: 14px; font-weight: 600; } #cas p { margin: 0; font-size: 14px; color: rgb(255 255 255 / .75); }
    @media (max-width: 899px) { #cas .ag-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ag-in"><h2 id="cas-h">Cas clients</h2>
    <div class="ag-g">${CAS.map(([t, s, fond, p]) => `<article style="background:${fond}"><div><b>${t}</b><small>${s}</small></div><p>${p}</p></article>`).join("")}</div>
  </div>
</section>` },
  { id: "faq", html: faq({ id: "ag", fond: "#A3CC90", texte: NOIR, doux: "#2C3A28", trait: "#7AAB66", accent: NOIR, police: F, graisse: 800, titre: "L'agence", sous: "Six ans, quarante clients, une équipe de douze à Lille.",
    questions: [["Combien coûte une appli ?", "À partir de 8 000 € pour une appli de fidélité, livrée en six semaines, puis un abonnement mensuel."], ["Travaillez-vous avec votre caisse actuelle ?", "Oui, nous nous branchons aux principales caisses du marché."], ["Et après la mise en ligne ?", "On suit vos chiffres chaque mois et on fait évoluer l'appli avec vous."]] }) },
  { id: "contact", html: `<footer class="footer closing ag-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(80px, 9vw, 130px) 24px 30px !important; background: ${NOIR} !important; color: #fff; font-family: ${F}; }
    #contact .ag-in { max-width: 1320px; margin: 0 auto; }
    #contact h2 { margin: 0; font-family: ${F}; font-size: clamp(56px, 10vw, 160px); font-weight: 800; line-height: .86; letter-spacing: -.055em; color: ${FLUO}; }
    #contact .ag-btn { ${BTN}; margin-top: 34px; background: ${FLUO}; color: ${NOIR}; }
    #contact .ag-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: clamp(70px, 8vw, 110px); padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .16); font-size: 13px; color: rgb(255 255 255 / .6); }
    #contact .ag-bas a { color: #fff; margin-left: 18px; text-decoration: none; }
  </style>
  <div class="ag-in">
    <h2 id="contact-h">On lance<br>le vôtre ?</h2>
    <a class="ag-btn" href="#contact">Remplir le brief →</a>
    <div class="ag-bas"><span>© Agrume, agence digitale</span><span><a href="#cas">Cas</a><a href="#services">Services</a><a href="#faq">Agence</a></span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (titre géant fluo, chiffres, cas en aplats), services, cas, agence, contact — sans photo"];
