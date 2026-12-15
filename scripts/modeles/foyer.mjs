// Modèle « Foyer » (4 déc. 2026, maquette de Jean : plateforme cloud orange) : logiciel technique, hébergement, outil
// pour développeurs. Premier écran orange vif à trame de points et lueur qui monte du bas, pastille bordée, bouton blanc ;
// section crème à grille de points, onglets en pilule, schéma à cadres et pointillés (tout en CSS, aucune photo).
import { faq, icone } from "./_nu.mjs";
export const nom = "Foyer";
export const slugBase = "foyer";
export const metier = "Logiciel technique, hébergement, outil pour développeurs";
const F = '"Inter", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono&display=swap");';
const ORANGE = "#F6461A", BRUN = "#4A1A0C", CREME = "#FFFBF5", DOUX = "#6E5A50";
export const design = {
  mode: "light", style: "Orange vif et crème", source: "bibliotheque",
  polices: { titres: "Inter", texte: "Inter" },
  couleurs: { background: CREME, foreground: BRUN, primary: ORANGE, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#FBEFE6", border: "#F0E0D4", muted_foreground: DOUX, accent: ORANGE, secondary: "#FFFFFF", ring: ORANGE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Produits", ancre: "plateforme" }, { mot: "Chiffres", ancre: "chiffres" }, { mot: "Tarifs", ancre: "contact" }, { mot: "Questions", ancre: "faq" }];
const BTN = `display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:999px;font-family:${F};font-size:15px;font-weight:500;text-decoration:none;white-space:nowrap`;
const POINTS = "radial-gradient(circle, rgb(110 60 30 / .16) 1px, transparent 1.4px) 0 0 / 18px 18px";
const cadre = (t) => `<div class="fo-u"><small>${t}</small><span class="fo-cadre"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></span></div>`;

export const sections = [
  { id: "nav", html: `<header class="nav fo-nav">
  <style>
    header.fo-nav { position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }
    header.fo-nav .nav__bar { max-width: 1280px !important; min-height: 72px !important; }
    header.fo-nav .nav__logo { display: inline-flex; align-items: center; gap: 10px; color: #fff !important; font-family: ${F}; font-weight: 600; font-size: 19px; letter-spacing: -.02em; text-decoration: none; }
    header.fo-nav .nav__logo small { display: block; font-size: 9px; font-weight: 500; letter-spacing: .12em; opacity: .85; }
    header.fo-nav .nav__link { color: #fff !important; font-family: ${F}; font-size: 14.5px; font-weight: 500; }
    header.fo-nav .fo-l { ${BTN}; padding: 9px 18px; background: rgb(255 255 255 / .18); color: #fff !important; font-size: 14px; } header.fo-nav .fo-c { ${BTN}; padding: 9px 18px; background: #fff; color: ${ORANGE} !important; font-size: 14px; }
    header.fo-nav .nav__actions { display: flex; gap: 8px; } header.fo-nav .nav__toggle { color: #fff !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><svg width="36" height="20" viewBox="0 0 36 20" aria-hidden="true"><path d="M8 18a6 6 0 0 1 1-11.9A8 8 0 0 1 24 5a6.5 6.5 0 0 1 4 13Z" fill="#fff"/></svg><span><small>FOYER</small>Plateforme</span></a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#plateforme">Produits</a></div><div class="nav__item"><a class="nav__link" href="#chiffres">Chiffres</a></div><div class="nav__item"><a class="nav__link" href="#contact">Tarifs</a></div><div class="nav__item"><a class="nav__link" href="#faq">Documentation</a></div></nav>
    <div class="nav__actions"><a class="fo-l" href="#contact">Connexion</a><a class="fo-c" href="#contact">Commencer</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif fo-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; isolation: isolate; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: min(90vh, 760px) !important; padding: 140px 24px 120px !important; text-align: center; color: #fff; font-family: ${F};
      background: radial-gradient(ellipse 34% 30% at 50% 104%, #FFF3B0 0%, #FFC15A 30%, rgb(255 140 50 / .0) 72%), radial-gradient(ellipse 60% 50% at 50% 100%, rgb(255 120 40 / .9), transparent 70%), ${ORANGE} !important; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: radial-gradient(circle, rgb(255 255 255 / .2) .8px, transparent 1.2px) 0 0 / 6px 6px; -webkit-mask-image: linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent); mask-image: linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent); }
    #hero .fo-pastille { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 6px; border: 1px solid rgb(255 255 255 / .45); font-size: 14px; color: #fff; text-decoration: none; }
    #hero h1 { margin: 30px auto 0; max-width: 20ch; font-family: ${F}; font-size: clamp(38px, 5vw, 66px); font-weight: 500; line-height: 1.08; letter-spacing: -.04em; color: #fff; }
    #hero p { margin: 22px auto 0; max-width: 560px; font-size: 17px; line-height: 1.55; color: rgb(255 255 255 / .92); }
    #hero .fo-btn { ${BTN}; margin-top: 34px; background: #fff; color: ${ORANGE}; box-shadow: 0 10px 30px -10px rgb(120 30 0 / .45); }
  </style>
  <a class="fo-pastille" href="#plateforme">Rejoignez-nous aux Rencontres Foyer, Lyon, 13 au 16 octobre →</a>
  <h1>Tout ce qu'on a appris en faisant tourner des milliers de sites, pour vous, par défaut</h1>
  <p>Foyer est votre cloud tout-en-un : calcul, IA et stockage, pour livrer vos applications au lieu de gérer des serveurs.</p>
  <a class="fo-btn" href="#contact">Commencer gratuitement</a>
</section>` },
  { id: "plateforme", html: `<section id="plateforme" class="section fo-pf" aria-labelledby="plateforme-h">
  <style>
    #plateforme { padding: clamp(80px, 9vw, 130px) 24px !important; background: ${POINTS}, ${CREME} !important; color: ${BRUN}; font-family: ${F}; text-align: center; }
    #plateforme h2 { margin: 0 auto; max-width: 20ch; font-family: ${F}; font-size: clamp(32px, 4vw, 54px); font-weight: 500; line-height: 1.08; letter-spacing: -.04em; color: ${BRUN}; }
    #plateforme > p { margin: 18px auto 0; max-width: 620px; font-size: 16.5px; color: ${DOUX}; }
    #plateforme .fo-onglets { display: inline-flex; flex-wrap: wrap; justify-content: center; gap: 4px; margin-top: 44px; padding: 6px; border-radius: 999px; border: 1px solid #F0E0D4; background: #fff; }
    #plateforme .fo-onglets span { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 999px; font-size: 14.5px; color: ${BRUN}; } #plateforme .fo-onglets svg { width: 17px; height: 17px; }
    #plateforme .fo-onglets .fo-on { background: ${ORANGE}; color: #fff; }
    #plateforme .fo-schema { position: relative; max-width: 1080px; margin: 24px auto 0; padding: 40px 30px 60px; border: 1px dashed #E7CDBA; background: rgb(255 251 245 / .7); }
    #plateforme .fo-schema::before, #plateforme .fo-schema::after { content: ""; position: absolute; top: -5px; width: 9px; height: 9px; background: #fff; border: 1px solid #E7CDBA; } #plateforme .fo-schema::before { left: -5px; } #plateforme .fo-schema::after { right: -5px; }
    #plateforme .fo-rang { display: grid; grid-template-columns: auto auto 1fr auto auto; gap: 30px; align-items: start; }
    #plateforme .fo-u small { display: block; margin-bottom: 8px; font-family: ${MONO}; font-size: 12px; color: ${ORANGE}; }
    #plateforme .fo-cadre { position: relative; display: grid; place-items: center; width: 50px; height: 50px; border: 1.5px solid ${ORANGE}; color: ${ORANGE}; } #plateforme .fo-cadre svg { width: 22px; height: 22px; }
    #plateforme .fo-cadre::before { content: ""; position: absolute; inset: -4px; background: linear-gradient(${ORANGE}, ${ORANGE}) 0 0 / 6px 6px no-repeat, linear-gradient(${ORANGE}, ${ORANGE}) 100% 0 / 6px 6px no-repeat, linear-gradient(${ORANGE}, ${ORANGE}) 0 100% / 6px 6px no-repeat, linear-gradient(${ORANGE}, ${ORANGE}) 100% 100% / 6px 6px no-repeat; }
    #plateforme .fo-texte { font-size: 15.5px; line-height: 1.55; color: ${BRUN}; } #plateforme .fo-texte q { display: block; margin-top: 10px; color: ${DOUX}; }
    #plateforme .fo-liens { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 40px; }
    #plateforme .fo-liens div { padding: 14px; border: 1px dashed #E7CDBA; font-family: ${MONO}; font-size: 12.5px; color: #3B6FD8; }
    @media (max-width: 899px) { #plateforme .fo-rang { grid-template-columns: repeat(4, auto); justify-content: center; } #plateforme .fo-texte { grid-column: 1 / -1; grid-row: 2; } }
  </style>
  <h2 id="plateforme-h">Le cloud qui travaille pour les développeurs, pas l'inverse</h2>
  <p>Déployez fonctions, sites, conteneurs et bases de données dans 300 villes, en une seule commande.</p>
  <div class="fo-onglets"><span>${icone("eclair")}Agents IA</span><span>${icone("bulle")}Temps réel</span><span>${icone("graphe")}Plateformes</span><span class="fo-on">${icone("coeur")}Multijoueur</span><span>${icone("capteur")}Données</span></div>
  <div class="fo-schema">
    <div class="fo-rang">${cadre("Client A")}${cadre("Client B")}<div class="fo-texte">Foyer gère le routage mondial ; les objets durables coordonnent chaque session en temps réel.<q>Foyer est arrivé au bon moment : nos tableaux partagés tiennent enfin la charge.</q></div>${cadre("Client C")}${cadre("Client D")}</div>
    <div class="fo-liens"><div>Objet durable · salle 1</div><div>Objet durable · salle 2</div></div>
  </div>
</section>` },
  { id: "chiffres", html: `<section id="chiffres" class="section fo-ch" aria-labelledby="chiffres-h">
  <style>
    #chiffres { padding: clamp(70px, 8vw, 110px) 24px !important; background: #fff !important; color: ${BRUN}; font-family: ${F}; }
    #chiffres .fo-in { max-width: 1080px; margin: 0 auto; }
    #chiffres h2 { margin: 0; font-family: ${F}; font-size: clamp(28px, 3.2vw, 42px); font-weight: 500; letter-spacing: -.04em; color: ${BRUN}; }
    #chiffres .fo-g { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 36px; border-top: 1px solid #F0E0D4; }
    #chiffres .fo-g div { padding: 26px 20px 0 0; } #chiffres b { display: block; font-size: clamp(36px, 4vw, 54px); font-weight: 500; letter-spacing: -.05em; color: ${ORANGE}; } #chiffres span { font-size: 14px; color: ${DOUX}; }
    @media (max-width: 767px) { #chiffres .fo-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="fo-in"><h2 id="chiffres-h">Rapide partout, par défaut</h2>
  <div class="fo-g"><div><b>300</b><span>villes dans le réseau</span></div><div><b>50 ms</b><span>de la plupart des internautes</span></div><div><b>0 €</b><span>pour commencer</span></div><div><b>99,99 %</b><span>de disponibilité</span></div></div></div>
</section>` },
  { id: "faq", html: faq({ id: "fo", fond: CREME, texte: BRUN, doux: DOUX, trait: "#F0E0D4", accent: ORANGE, police: F, graisse: 500, titre: "Questions fréquentes", sous: "La documentation complète est en ligne, et l'équipe répond 7 jours sur 7.",
    questions: [["Faut-il une carte bancaire pour commencer ?", "Non. L'offre gratuite suffit pour un projet personnel ou un prototype."], ["Mes données restent-elles en Europe ?", "Oui si vous le choisissez : un réglage suffit pour garder stockage et calcul dans l'Union européenne."], ["Puis-je migrer depuis un autre hébergeur ?", "Oui, un assistant importe votre projet et vos variables en quelques minutes."]] }) },
  { id: "contact", html: `<footer class="footer closing fo-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { position: relative; overflow: hidden; padding: clamp(80px, 9vw, 120px) 24px 30px !important; color: #fff; font-family: ${F}; text-align: center; background: radial-gradient(ellipse 40% 50% at 50% 0%, #FFC15A, transparent 70%), ${ORANGE} !important; }
    #contact h2 { margin: 0 auto; max-width: 18ch; font-family: ${F}; font-size: clamp(34px, 4.6vw, 62px); font-weight: 500; letter-spacing: -.04em; line-height: 1.06; color: #fff; }
    #contact .fo-btn { ${BTN}; margin-top: 30px; background: #fff; color: ${ORANGE}; }
    #contact .fo-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; max-width: 1080px; margin: clamp(70px, 8vw, 100px) auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .35); font-size: 13px; color: rgb(255 255 255 / .85); }
    #contact .fo-bas a { color: #fff; margin-left: 18px; text-decoration: none; }
  </style>
  <h2 id="contact-h">Livrez votre prochain projet avant le déjeuner</h2>
  <a class="fo-btn" href="#contact">Commencer gratuitement</a>
  <div class="fo-bas"><span>© Foyer</span><span><a href="#plateforme">Produits</a><a href="#chiffres">Chiffres</a><a href="#faq">Documentation</a></span></div>
</footer>` },
];
export const journal = ["Plan : hero (orange à trame de points et lueur), plateforme (onglets et schéma), chiffres, faq, contact — sans photo"];
