// Modèle « Parcours » (4 déc. 2026, maquette de Jean : WayGreen) : golf, club sportif, domaine de loisirs. Blanc, titres
// serif étroits ouverts par une grande initiale calligraphiée, services sur fonds vert tilleul, chiffres en escalier,
// ciel et green rayé dessinés en CSS (aucune photo), drapeau sur le green.
import { faq } from "./_nu.mjs";
export const nom = "Parcours";
export const slugBase = "parcours";
export const metier = "Golf, club sportif, domaine de loisirs";
const SERIF = '"Newsreader", "Cormorant Garamond", Georgia, serif';
const SCRIPT = '"Pinyon Script", "Great Vibes", cursive';
const F = '"Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,300;6..72,400&family=Pinyon+Script&family=Inter:wght@400;500&display=swap");';
const ENCRE = "#121212", TILLEUL = "#F1F9D8", VERT = "#A9CF6B", DOUX = "#666";
export const design = {
  mode: "light", style: "Blanc et vert tilleul", source: "bibliotheque",
  polices: { titres: "Newsreader", texte: "Inter" },
  couleurs: { background: "#FFFFFF", foreground: ENCRE, primary: "#3F7A1E", on_primary: "#FFFFFF", card: TILLEUL, muted: TILLEUL, border: "#E5EAD6", muted_foreground: DOUX, accent: VERT, secondary: TILLEUL, ring: "#3F7A1E", on_accent: ENCRE },
};
export const images = [];
export const nav = [{ mot: "Le domaine", ancre: "services" }, { mot: "Chiffres", ancre: "chiffres" }, { mot: "Adhésion", ancre: "contact" }, { mot: "Questions", ancre: "faq" }];
const titre = (t) => `<span class="pa-ini">${t[0]}</span>${t.slice(1)}`;
const GREEN = (a = 0) => `repeating-linear-gradient(${100 + a}deg, #6FA83A 0 46px, #5E9830 46px 92px)`;
const CIEL = "radial-gradient(ellipse 30% 12% at 30% 30%, rgb(255 255 255 / .9), transparent 70%), radial-gradient(ellipse 26% 10% at 60% 60%, rgb(255 255 255 / .8), transparent 70%), radial-gradient(ellipse 40% 14% at 20% 80%, rgb(255 255 255 / .7), transparent 70%), linear-gradient(180deg, #4E8FD6, #9CC4EE)";
const vignette = (a) => `<span class="pa-vign" style="background:linear-gradient(180deg, #A9CDEF 0 38%, transparent 38%), radial-gradient(ellipse 40% 18% at 50% 38%, #3E6B2A 0 60%, transparent 62%), ${GREEN(a)}"></span>`;

export const sections = [
  { id: "nav", html: `<header class="nav pa-nav">
  <style>
    header.pa-nav { background: #fff !important; border-bottom: 1px solid #EEE !important; box-shadow: none !important; }
    header.pa-nav .nav__bar { max-width: 1180px !important; min-height: 70px !important; }
    header.pa-nav .nav__logo { color: ${ENCRE} !important; font-family: ${SERIF}; font-size: 22px; text-decoration: none; } header.pa-nav .nav__logo span { font-family: ${SCRIPT}; font-size: 30px; }
    header.pa-nav .nav__link { color: ${ENCRE} !important; font-family: ${F}; font-size: 13.5px; }
    header.pa-nav .pa-cta { display: inline-flex; padding: 10px 18px; border: 1px solid ${ENCRE}; color: ${ENCRE} !important; font-family: ${F}; font-size: 13.5px; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><span>P</span>arcours</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#services">Le domaine</a></div><div class="nav__item"><a class="nav__link" href="#chiffres">Chiffres</a></div><div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div></nav>
    <div class="nav__actions"><a class="pa-cta" href="#contact">Réserver un départ</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair pa-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    .pa-ini { font-family: ${SCRIPT}; font-weight: 400; font-size: 1.9em; line-height: .5; letter-spacing: 0; margin-right: -.06em; vertical-align: -.08em; }
    #hero { padding: 90px 24px 24px !important; min-height: 0 !important; background: #fff !important; font-family: ${F}; }
    #hero .pa-g { display: grid; grid-template-columns: 1fr 2.2fr; max-width: 1180px; margin: 0 auto; min-height: clamp(460px, 48vw, 620px); }
    #hero .pa-ciel { position: relative; padding: clamp(24px, 3vw, 40px); background: ${CIEL}; }
    #hero h1 { margin: 0; font-family: ${SERIF}; font-weight: 300; font-size: clamp(40px, 4.6vw, 66px); line-height: .98; letter-spacing: -.02em; color: #fff; font-stretch: condensed; }
    #hero h1 .pa-l2 { display: block; padding-left: 1.2em; }
    #hero .pa-green { position: relative; display: flex; flex-direction: column; justify-content: flex-end; padding: clamp(24px, 3vw, 44px); background: ${GREEN()}; color: #fff; }
    #hero .pa-green::before { content: ""; position: absolute; inset: 14px; border: 1px solid rgb(255 255 255 / .55); pointer-events: none; }
    #hero .pa-drapeau { position: absolute; right: 18%; top: 16%; width: 70px; height: 220px; }
    #hero .pa-green p { position: relative; margin: 0; max-width: 18ch; font-family: ${SERIF}; font-weight: 300; font-size: clamp(28px, 3vw, 42px); line-height: 1.05; color: #fff; }
    #hero .pa-btn { position: relative; display: inline-flex; align-self: flex-start; margin-top: 22px; padding: 12px 22px; background: #fff; color: ${ENCRE}; font-size: 14px; text-decoration: none; }
    @media (max-width: 899px) { #hero .pa-g { grid-template-columns: 1fr; } #hero .pa-ciel { min-height: 260px; } #hero .pa-green { min-height: 380px; } }
  </style>
  <div class="pa-g">
    <div class="pa-ciel"><h1>${titre("Jouer,")}<span class="pa-l2">plus calmement</span></h1></div>
    <div class="pa-green">
      <svg class="pa-drapeau" viewBox="0 0 70 220" aria-hidden="true"><path d="M8 10V214" stroke="#F4F4F0" stroke-width="3"/><path d="M10 12c18 4 34 2 52 10-14 10-30 12-52 14Z" fill="#fff"/><ellipse cx="22" cy="216" rx="36" ry="5" fill="rgb(0 0 0 / .25)"/><circle cx="8" cy="214" r="5" fill="#2E4F1A"/></svg>
      <p>${titre("Parcours")} dessine des greens qui guident le joueur, naturellement.</p>
      <a class="pa-btn" href="#contact">Réserver un départ</a>
    </div>
  </div>
</section>` },
  { id: "services", html: `<section id="services" class="section pa-sv" aria-labelledby="services-h">
  <style>
    #services { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; color: ${ENCRE}; font-family: ${F}; }
    #services .pa-in { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1.2fr; gap: clamp(30px, 5vw, 80px); align-items: end; }
    #services h2 { margin: 0; font-family: ${SERIF}; font-weight: 300; font-size: clamp(36px, 4.4vw, 60px); line-height: 1; letter-spacing: -.02em; color: ${ENCRE}; }
    #services .pa-l { display: grid; gap: 12px; }
    #services article { display: grid; grid-template-columns: 170px 1fr; gap: 16px; align-items: start; background: ${TILLEUL}; }
    #services .pa-vign { display: block; height: 110px; } #services article div { padding: 12px 14px 12px 0; }
    #services small { font-size: 10px; color: ${DOUX}; } #services h3 { display: inline; margin-left: 10px; font-family: ${F}; font-size: 14px; font-weight: 500; color: ${ENCRE}; } #services p { margin: 8px 0 0; font-size: 12.5px; line-height: 1.55; color: #4A4A4A; }
    @media (max-width: 899px) { #services .pa-in { grid-template-columns: 1fr; } #services article { grid-template-columns: 110px 1fr; } }
  </style>
  <div class="pa-in">
    <h2 id="services-h">${titre("Des")} services pensés pour chaque moment</h2>
    <div class="pa-l">
      <article>${vignette(0)}<div><small>01</small><h3>Parcours de championnat</h3><p>Dix-huit trous dessinés avec le relief : chaque trou équilibre défi et confort, en respectant le paysage.</p></div></article>
      <article>${vignette(40)}<div><small>02</small><h3>Practice et entraînement</h3><p>Des zones pensées pour la régularité : travailler sa technique au calme, sans distraction.</p></div></article>
      <article>${vignette(-30)}<div><small>03</small><h3>Club-house et détente</h3><p>Un lieu pour se poser, se retrouver et prolonger la partie, avant ou après le jeu.</p></div></article>
    </div>
  </div>
</section>` },
  { id: "chiffres", html: `<section id="chiffres" class="section pa-ch" aria-labelledby="chiffres-h">
  <style>
    #chiffres { padding: clamp(60px, 7vw, 100px) 24px !important; background: #fff !important; color: ${ENCRE}; font-family: ${F}; }
    #chiffres .pa-in { position: relative; max-width: 1180px; margin: 0 auto; min-height: 440px; }
    #chiffres .pa-m { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; padding: 18px 22px; }
    #chiffres .pa-m b { font-family: ${F}; font-weight: 400; font-size: clamp(54px, 6vw, 86px); letter-spacing: -.04em; line-height: 1; } #chiffres .pa-m span { max-width: 240px; text-align: right; font-size: 13.5px; line-height: 1.4; color: #3A3A3A; }
    #chiffres .pa-1 { margin-left: 26%; background: ${VERT}; } #chiffres .pa-2 { margin-left: 39%; background: #D7F06A; } #chiffres .pa-3 { margin-left: 52%; background: ${TILLEUL}; }
    #chiffres h2 { position: absolute; left: 0; bottom: 0; margin: 0; max-width: 11ch; font-family: ${SERIF}; font-weight: 300; font-size: clamp(34px, 3.8vw, 52px); line-height: 1; letter-spacing: -.02em; color: ${ENCRE}; }
    #chiffres .pa-note { position: absolute; left: 0; top: 4px; max-width: 220px; font-size: 11px; line-height: 1.5; color: #999; }
    @media (max-width: 899px) { #chiffres .pa-1, #chiffres .pa-2, #chiffres .pa-3 { margin-left: 0; } #chiffres h2, #chiffres .pa-note { position: static; margin-top: 24px; } }
  </style>
  <div class="pa-in">
    <div class="pa-m pa-1"><b>94 %</b><span>des membres jouent toujours chez nous après cinq ans.</span></div>
    <div class="pa-m pa-2"><b>60 %</b><span>choisissent l'expérience et la qualité avant le prix.</span></div>
    <div class="pa-m pa-3"><b>42 %</b><span>prennent des cours avec nos pros chaque saison.</span></div>
    <p class="pa-note">Le golf d'aujourd'hui se construit sur la fidélité : des joueurs qui privilégient la qualité, le cadre et la régularité.</p>
    <h2 id="chiffres-h">${titre("La")} valeur d'un bon parcours</h2>
  </div>
</section>` },
  { id: "avis", html: `<section id="avis" class="section pa-av" aria-labelledby="avis-h">
  <style>
    #avis { padding: clamp(60px, 7vw, 100px) 24px !important; background: #fff !important; color: ${ENCRE}; font-family: ${F}; }
    #avis .pa-in { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: 1.5fr 1fr; border: 1px solid #EEE; }
    #avis .pa-t { padding: clamp(28px, 4vw, 54px); } #avis h2 { margin: 0; font-family: ${SERIF}; font-weight: 300; font-size: clamp(28px, 3vw, 42px); line-height: 1.08; color: ${ENCRE}; }
    #avis .pa-qui { display: flex; align-items: center; gap: 12px; margin-top: 30px; padding-top: 18px; border-top: 1px solid #DDD; max-width: 180px; font-size: 13.5px; } #avis .pa-qui i { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: ${TILLEUL}; font-style: normal; font-weight: 500; } #avis .pa-qui small { display: block; color: ${DOUX}; }
    #avis .pa-vis { min-height: 300px; background: ${GREEN(20)}; }
    @media (max-width: 899px) { #avis .pa-in { grid-template-columns: 1fr; } }
  </style>
  <div class="pa-in">
    <div class="pa-t"><h2 id="avis-h">${titre("Jouer")} ici, c'est prendre son temps : le parcours vous guide, et l'esprit reste sur le jeu.</h2><div class="pa-qui"><i>MR</i><div>Michel Renaud<small>Membre du club</small></div></div></div>
    <div class="pa-vis" aria-hidden="true"></div>
  </div>
</section>` },
  { id: "faq", html: faq({ id: "pa", fond: TILLEUL, texte: ENCRE, doux: "#4A4A4A", trait: "#DCE6BE", accent: "#3F7A1E", police: SERIF, graisse: 300, titre: "Questions fréquentes", sous: "L'accueil répond tous les jours de 8 h à 19 h.",
    questions: [["Faut-il être membre pour jouer ?", "Non : les visiteurs réservent un départ en ligne, avec un tarif réduit en semaine."], ["Proposez-vous des cours ?", "Oui, individuels ou en groupe, du premier swing à la compétition."], ["Peut-on louer le matériel ?", "Sacs, chariots et voiturettes sont disponibles à l'accueil."]] }) },
  { id: "contact", html: `<footer class="footer closing s-clair pa-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 24px !important; background: #fff !important; font-family: ${F}; }
    #contact .pa-g { display: grid; grid-template-columns: 1fr 2.2fr; max-width: 1180px; margin: 0 auto; min-height: 380px; }
    #contact .pa-ciel { background: ${CIEL}; padding: 32px; } #contact h2 { margin: 0; font-family: ${SERIF}; font-weight: 300; font-size: clamp(38px, 4.4vw, 60px); line-height: 1; color: #fff; }
    #contact .pa-green { display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; padding: 36px; background: ${GREEN(-10)}; }
    #contact .pa-btn { display: inline-flex; padding: 12px 22px; background: #fff; color: ${ENCRE}; font-size: 14px; text-decoration: none; }
    #contact .pa-bas { display: flex; justify-content: space-between; max-width: 1180px; margin: 20px auto 0; font-size: 12.5px; color: ${DOUX}; }
    @media (max-width: 899px) { #contact .pa-g { grid-template-columns: 1fr; } }
  </style>
  <div class="pa-g"><div class="pa-ciel"><h2 id="contact-h">${titre("Une")} autre façon de jouer</h2></div><div class="pa-green"><a class="pa-btn" href="#contact">Réserver un départ</a></div></div>
  <div class="pa-bas"><span>© Parcours, golf et domaine</span><span>Ouvert toute l'année</span></div>
</footer>` },
];
export const journal = ["Plan : hero (ciel et green rayé en CSS, drapeau SVG), services, chiffres en escalier, avis, faq, contact — sans photo"];
