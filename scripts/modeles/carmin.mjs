// Modèle « Carmin » (4 déc. 2026, maquette de Jean : Mara Eklund) : photographe, vidéaste, directrice artistique en
// portfolio éditorial. Page posée dans un cadre rouge, nom en capitales condensées géantes, sous-titre serif italique,
// travaux en planches typographiques numérotées (aplats et dégradés : aucune photo), contact en rouge plein.
export const nom = "Carmin";
export const slugBase = "carmin";
export const metier = "Photographe, vidéaste, directeur artistique";
const COND = '"Anton", "Oswald", "Bebas Neue", Impact, sans-serif';
const F = '"Inter", system-ui, sans-serif';
const SERIF = '"Instrument Serif", Georgia, serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono&display=swap");';
const ROUGE = "#D9261C", PAPIER = "#F5F1EB", ENCRE = "#1A1A1A";
export const design = {
  mode: "light", style: "Rouge éditorial", source: "bibliotheque",
  polices: { titres: "Anton", texte: "Inter" },
  couleurs: { background: PAPIER, foreground: ENCRE, primary: ROUGE, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EDE7DF", border: "#E4DBD0", muted_foreground: "#6A635C", accent: ROUGE, secondary: "#FFFFFF", ring: ROUGE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Travaux", ancre: "travaux" }, { mot: "À propos", ancre: "apropos" }, { mot: "Contact", ancre: "contact" }];
// Planches : aplats et dégradés qui évoquent des tirages (ciel, peau, nuit, mer), sans photo
const PLANCHES = [
  ["01", "Campagne · Maison Solène", "Douze portraits pour le lancement d'une ligne de soins.", `radial-gradient(ellipse 50% 60% at 60% 40%, #F2C9A8, #C9825E 55%, #5B2C1E)`],
  ["02", "Éditorial · Revue Bleue", "Une série à la lumière du matin, publiée sur huit pages.", `linear-gradient(180deg, #1F57C9 0%, #3E7BE6 45%, #9CC3F2 100%)`],
  ["03", "Livre · Atelier Noir", "Dix-huit portraits en clair-obscur pour un premier livre de marque.", `radial-gradient(ellipse 40% 50% at 40% 55%, #3A3A3A, #0E0E0E 70%)`],
  ["04", "Mode · Collection Marée", "Une campagne tournée en une journée sur la côte.", `linear-gradient(170deg, #E9DCC6 0%, #C9B48F 45%, #6E8C8F 100%)`],
];

export const sections = [
  { id: "nav", html: `<header class="nav cm-nav">
  <style>
    header.cm-nav { position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }
    header.cm-nav .nav__bar { max-width: none !important; min-height: 64px !important; padding: 0 calc(clamp(14px, 3vw, 40px) + 24px) !important; margin-top: clamp(14px, 3vw, 40px); }
    header.cm-nav .nav__logo, header.cm-nav .nav__link, header.cm-nav .cm-cta { font-family: ${F}; font-size: 13px; color: ${ROUGE} !important; text-decoration: none; }
    header.cm-nav .nav__logo { font-weight: 500; } header.cm-nav .nav__links { gap: 28px !important; }
    header.cm-nav .nav__toggle { color: ${ROUGE} !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Photographe — Marseille</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#travaux">Travaux</a></div><div class="nav__item"><a class="nav__link" href="#apropos">À propos</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <div class="nav__actions"><a class="cm-cta" href="#contact">bonjour@leamarchand.fr</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero cm-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { padding: clamp(14px, 3vw, 40px) clamp(14px, 3vw, 40px) 0 !important; min-height: 0 !important; background: ${ROUGE} !important; font-family: ${F}; }
    #hero .cm-feuille { padding: clamp(70px, 8vw, 100px) 24px clamp(40px, 5vw, 64px); background: ${PAPIER}; color: ${ROUGE}; }
    #hero h1 { margin: 0; font-family: ${COND}; font-weight: 400; font-size: clamp(64px, 14.5vw, 230px); line-height: .86; letter-spacing: -.01em; text-transform: uppercase; color: ${ROUGE}; white-space: nowrap; overflow: hidden; }
    #hero .cm-ligne { display: flex; justify-content: space-between; gap: 20px; margin-top: 18px; font-size: 13px; }
    #hero .cm-acc { margin: clamp(60px, 9vw, 130px) 0 0 auto; max-width: 560px; }
    #hero .cm-acc p { margin: 0; font-size: clamp(22px, 2.4vw, 32px); line-height: 1.18; letter-spacing: -.02em; color: ${ROUGE}; } #hero .cm-acc em { display: block; font-family: ${SERIF}; font-style: italic; font-size: 1.05em; }
    #hero .cm-repere { display: flex; justify-content: space-between; margin-top: clamp(50px, 7vw, 90px); padding-top: 10px; border-top: 1px solid ${ROUGE}; font-size: 13px; }
    @media (max-width: 767px) { #hero h1 { white-space: normal; font-size: 22vw; } #hero .cm-ligne { flex-direction: column; } }
  </style>
  <div class="cm-feuille">
    <h1>Léa Marchand</h1>
    <div class="cm-ligne"><span>Photographie et réalisation</span><span>Disponible pour 2027</span></div>
    <div class="cm-acc"><p>Campagnes, portraits et photographie éditoriale <em>pour les marques qui préfèrent être claires que bruyantes.</em></p></div>
    <div class="cm-repere"><span>( Travaux )</span><span>01 — 04</span></div>
  </div>
</section>` },
  { id: "travaux", html: `<section id="travaux" class="section cm-tr" aria-labelledby="travaux-h">
  <style>
    #travaux { padding: 0 clamp(14px, 3vw, 40px) !important; background: ${ROUGE} !important; font-family: ${F}; }
    #travaux .cm-feuille { padding: 0 24px clamp(60px, 7vw, 100px); background: ${PAPIER}; color: ${ROUGE}; }
    #travaux h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    #travaux .cm-g { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    #travaux figure { margin: 0; }
    #travaux .cm-tirage { position: relative; aspect-ratio: 4 / 3; overflow: hidden; }
    #travaux .cm-tirage::after { content: ""; position: absolute; inset: 0; background: repeating-radial-gradient(circle at 30% 30%, rgb(255 255 255 / .035) 0 1px, transparent 1px 3px); mix-blend-mode: overlay; }
    #travaux .cm-num { position: absolute; left: 18px; top: 12px; font-family: ${COND}; font-size: clamp(48px, 6vw, 90px); line-height: 1; color: rgb(255 255 255 / .9); }
    #travaux figcaption { display: grid; grid-template-columns: auto 1fr; gap: 6px 18px; padding: 14px 0 8px; border-bottom: 1px solid ${ROUGE}; font-size: 13px; }
    #travaux figcaption b { font-family: ${MONO}; font-weight: 400; font-size: 11.5px; letter-spacing: .04em; text-transform: uppercase; } #travaux figcaption span { color: #6A635C; }
    @media (max-width: 767px) { #travaux .cm-g { grid-template-columns: 1fr; } }
  </style>
  <div class="cm-feuille"><h2 id="travaux-h">Travaux</h2>
    <div class="cm-g">${PLANCHES.map(([n, t, d, fond]) => `<figure><div class="cm-tirage" style="background:${fond}"><span class="cm-num">${n}</span></div><figcaption><b>${t}</b><span>${d}</span></figcaption></figure>`).join("")}</div>
  </div>
</section>` },
  { id: "apropos", html: `<section id="apropos" class="section cm-ap" aria-labelledby="apropos-h">
  <style>
    #apropos { padding: 0 clamp(14px, 3vw, 40px) !important; background: ${ROUGE} !important; font-family: ${F}; }
    #apropos .cm-feuille { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 5vw, 80px); padding: clamp(60px, 7vw, 100px) 24px; background: #fff; color: ${ROUGE}; }
    #apropos .cm-n { font-family: ${COND}; font-size: clamp(60px, 8vw, 120px); line-height: .9; }
    #apropos .cm-sur { margin: 14px 0 0; font-family: ${MONO}; font-size: 12px; text-transform: uppercase; color: ${ENCRE}; }
    #apropos h2 { margin: 0; font-family: ${F}; font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: ${ROUGE}; }
    #apropos p { margin: 16px 0 0; font-size: 16px; line-height: 1.65; color: ${ENCRE}; } #apropos .cm-gros { font-family: ${F}; font-size: clamp(20px, 2vw, 26px); line-height: 1.3; letter-spacing: -.02em; color: ${ROUGE}; }
    #apropos ul { margin: 26px 0 0; padding: 0; list-style: none; border-top: 1px solid #E4DBD0; } #apropos li { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #E4DBD0; font-size: 14px; color: ${ENCRE}; } #apropos li span { color: #6A635C; }
    @media (max-width: 767px) { #apropos .cm-feuille { grid-template-columns: 1fr; } }
  </style>
  <div class="cm-feuille">
    <div><span class="cm-n">03</span><p class="cm-sur">Résultat</p><p class="cm-gros">Une série de dix-huit portraits pour le premier livre d'une marque, tirée en 2 000 exemplaires.</p></div>
    <div><h2 id="apropos-h">À propos</h2><p>Je photographie des gens et des marques depuis douze ans, entre Marseille et Paris. J'aime les images simples, la lumière naturelle et les équipes réduites.</p>
      <ul><li>Campagnes et lookbooks <span>à partir de 1 800 €</span></li><li>Portraits d'équipe <span>à partir de 650 €</span></li><li>Réalisation vidéo courte <span>sur devis</span></li></ul></div>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing cm-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 0 clamp(14px, 3vw, 40px) clamp(14px, 3vw, 40px) !important; background: ${ROUGE} !important; font-family: ${F}; }
    #contact .cm-feuille { padding: clamp(70px, 8vw, 110px) 24px 28px; background: ${ROUGE}; color: #fff; border-top: 1px solid rgb(255 255 255 / .3); }
    #contact h2 { margin: 0; font-family: ${COND}; font-weight: 400; font-size: clamp(56px, 11vw, 180px); line-height: .88; text-transform: uppercase; color: #fff; }
    #contact p { margin: 22px 0 0; max-width: 520px; font-family: ${SERIF}; font-style: italic; font-size: clamp(20px, 2vw, 26px); color: #fff; }
    #contact .cm-btn { display: inline-flex; margin-top: 28px; padding: 14px 24px; background: #fff; color: ${ROUGE}; font-size: 14px; font-weight: 500; text-decoration: none; }
    #contact .cm-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: clamp(60px, 7vw, 100px); font-size: 13px; color: rgb(255 255 255 / .8); }
    #contact .cm-bas a { color: #fff; margin-left: 18px; text-decoration: none; }
  </style>
  <div class="cm-feuille">
    <h2 id="contact-h">Travaillons<br>ensemble</h2>
    <p>Une campagne, un portrait, un livre : racontez-moi votre projet.</p>
    <a class="cm-btn" href="#contact">Écrire à Léa →</a>
    <div class="cm-bas"><span>© Léa Marchand, photographe</span><span><a href="#travaux">Travaux</a><a href="#apropos">À propos</a><a href="#contact">Instagram</a></span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (nom géant en cadre rouge), travaux (planches en aplats), à propos, contact — sans photo"];
