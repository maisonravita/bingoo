// Modèle « Dune » (4 déc. 2026, maquettes de Jean : Orange Flint, agence de voyages) : agence de voyages sur mesure,
// expéditions. Fond brun nuit, paysages dessinés en SVG (montagnes en couches, dunes, glace, désert au couchant, aucune
// photo), titres serif condensés, filtres en étiquettes, cartes paysage avec panneau crème qui déborde.
import { faq } from "./_nu.mjs";
export const nom = "Dune";
export const slugBase = "dune";
export const metier = "Agence de voyages sur mesure, expéditions";
const SERIF = '"Newsreader", "Cormorant Garamond", Georgia, serif';
const F = '"Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400&family=Inter:wght@400;500&display=swap");';
const NUIT = "#130F0D", CREME = "#F5EEE4", DOUX = "#A8998C";
export const design = {
  mode: "dark", style: "Brun nuit et crème", source: "bibliotheque",
  polices: { titres: "Newsreader", texte: "Inter" },
  couleurs: { background: NUIT, foreground: CREME, primary: CREME, on_primary: NUIT, card: "#1D1714", muted: "#241D19", border: "#2E2621", muted_foreground: DOUX, accent: "#D9895A", secondary: "#1D1714", ring: CREME, on_accent: NUIT },
};
export const images = [];
export const nav = [{ mot: "Collection", ancre: "collection" }, { mot: "Sur mesure", ancre: "mesure" }, { mot: "Questions", ancre: "faq" }];
// Paysages : ciel en dégradé, 3 à 4 couches de reliefs en polygones, éventuellement un plan d'eau qui reflète
const PAYS = {
  desert: { ciel: ["#F3C9A4", "#E8A07A"], couches: ["#B9785A", "#8E5238", "#6B3A27", "#4A2618"], eau: true },
  glace: { ciel: ["#DCE6EE", "#A9BCCB"], couches: ["#F2F5F7", "#C9D6E0", "#3A4650", "#1B2228"] },
  canyon: { ciel: ["#F6D7B8", "#E9B48E"], couches: ["#C98A5E", "#A4633F", "#7A4329", "#E6C8A3"] },
  brume: { ciel: ["#F2D6BE", "#D9B49A"], couches: ["#C6A089", "#9C7663", "#6F5242", "#3A2A21"] },
  foret: { ciel: ["#E6D2B5", "#C9A37C"], couches: ["#8A8A5A", "#6A6B3E", "#4A4A2A", "#8C3A1E"] },
  savane: { ciel: ["#F0C08A", "#D98A4F"], couches: ["#B07A4A", "#8A5A33", "#5E3B20", "#2E1D10"] },
};
const sommets = (i, h) => { const pts = [[0, 600]]; for (let x = 0; x <= 1000; x += 50) pts.push([x, h + Math.sin(x / (90 + i * 30) + i * 2) * (60 - i * 8) + Math.cos(x / 37 + i) * 14]); pts.push([1000, 600]); return pts.map((p) => p.map((v) => Math.round(v)).join(" ")).join(" "); };
const paysage = (nom, cls = "") => { const p = PAYS[nom]; const id = `du-${nom}`; return `<svg class="du-p ${cls}" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.ciel[0]}"/><stop offset="1" stop-color="${p.ciel[1]}"/></linearGradient></defs><rect width="1000" height="600" fill="url(#${id})"/>${p.couches.map((c, i) => `<polygon points="${sommets(i, 240 + i * 70)}" fill="${c}"/>`).join("")}${p.eau ? `<rect y="470" width="1000" height="130" fill="#2C4A5C"/><rect y="470" width="1000" height="40" fill="#6B3A27" opacity=".45"/><path d="M0 472H1000" stroke="#E7C9A8" stroke-width="2" opacity=".6"/>` : ""}</svg>`; };
const VOYAGES = [["Le Passage", "Colombie-Britannique, Canada", "Une expédition privée continue, du Pacifique jusqu'aux montagnes côtières.", "brume"], ["La Frontière blanche", "Pôle Sud, Antarctique", "Un vol vers l'intérieur du continent, entre glace bleue et glaciers, avec des spécialistes des pôles.", "glace"], ["La Ligne de Basse-Californie", "Basse-Californie, Mexique", "Une traversée du désert de plusieurs jours, avec instructeurs, mécaniciens et camps privés.", "canyon"], ["Les Forêts rousses", "Yukon, Canada", "Trois semaines à l'automne, en canoë et à pied, loin de toute route.", "foret"], ["Du désert à la savane", "Désert du Namib, Namibie", "Des dunes rouges jusqu'aux plaines d'Etosha, en véhicule préparé.", "savane"], ["Le Haut Atlas", "Maroc", "Villages de pierre, cols et bivouacs, avec des guides berbères.", "desert"]];

export const sections = [
  { id: "nav", html: `<header class="nav du-nav">
  <style>
    header.du-nav { position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }
    header.du-nav .nav__bar { max-width: 1240px !important; min-height: 70px !important; margin-top: 22px !important; }
    header.du-nav .nav__logo { color: ${NUIT} !important; font-family: ${SERIF}; font-size: 20px; letter-spacing: -.01em; text-decoration: none; }
    header.du-nav .nav__link, header.du-nav .du-cta { color: ${NUIT} !important; font-family: ${F}; font-size: 13px; text-decoration: none; } header.du-nav .du-cta { letter-spacing: .08em; text-transform: uppercase; }
    header.du-nav .nav__toggle { color: ${NUIT} !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Dune Voyages</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#collection">Collection</a></div><div class="nav__item"><a class="nav__link" href="#mesure">Sur mesure</a></div><div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div></nav>
    <div class="nav__actions"><a class="du-cta" href="#contact">Menu</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair du-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { padding: 22px 24px 0 !important; min-height: 0 !important; background: ${NUIT} !important; font-family: ${F}; }
    #hero .du-cadre { position: relative; overflow: hidden; max-width: 1240px; margin: 0 auto; height: clamp(480px, 50vw, 660px); }
    #hero .du-p { position: absolute; inset: 0; width: 100%; height: 100%; }
    #hero .du-texte { position: absolute; left: clamp(20px, 3vw, 40px); right: clamp(20px, 3vw, 40px); bottom: clamp(24px, 3vw, 40px); display: grid; grid-template-columns: 1fr 1fr; gap: 30px; align-items: end; color: #fff; }
    #hero h1 { margin: 0; font-family: ${SERIF}; font-weight: 400; font-size: clamp(48px, 6.4vw, 92px); line-height: .95; letter-spacing: -.035em; color: ${CREME}; text-shadow: 0 2px 30px rgb(20 10 5 / .35); }
    #hero .du-texte p { margin: 0 0 6px; max-width: 380px; justify-self: end; font-size: 14px; line-height: 1.5; color: ${CREME}; }
    #hero .du-ligne { grid-column: 1 / -1; display: flex; align-items: center; gap: 24px; padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .45); }
    #hero .du-btn { display: inline-flex; padding: 12px 24px; background: ${CREME}; color: ${NUIT}; font-size: 13.5px; text-decoration: none; }
    @media (max-width: 767px) { #hero .du-texte { grid-template-columns: 1fr; } #hero .du-texte p { justify-self: start; } }
  </style>
  <div class="du-cadre">
    ${paysage("desert")}
    <div class="du-texte"><h1>Notre collection<br>de voyages</h1><p>Une collection construite autour des paysages, et des chemins pour y entrer. Chaque expédition part d'un lieu qui vaut le détour, repéré sur le terrain avec ceux qui le connaissent.</p>
      <div class="du-ligne"><a class="du-btn" href="#collection">Voir la collection</a></div></div>
  </div>
</section>` },
  { id: "collection", html: `<section id="collection" class="section s-clair du-co" aria-labelledby="collection-h">
  <style>
    #collection { padding: clamp(40px, 5vw, 60px) 24px clamp(80px, 9vw, 120px) !important; background: ${NUIT} !important; color: ${CREME}; font-family: ${F}; }
    #collection .du-in { max-width: 1240px; margin: 0 auto; padding: 0 clamp(0px, 2.4vw, 30px); }
    #collection h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    #collection .du-filtre { display: grid; grid-template-columns: 1fr 1.8fr; gap: 20px; padding: 26px 0; border-bottom: 1px solid #2E2621; }
    #collection .du-filtre small { display: block; margin-bottom: 8px; font-size: 11px; color: #6E625A; } #collection .du-filtre b { font-family: ${SERIF}; font-weight: 400; font-size: 26px; color: ${CREME}; }
    #collection .du-tags { display: flex; flex-wrap: wrap; gap: 8px; align-content: center; } #collection .du-tags span { padding: 5px 10px; border-radius: 2px; background: #2A221D; font-size: 12.5px; color: #D9CFC4; }
    #collection .du-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 40px; }
    #collection article { position: relative; height: clamp(360px, 32vw, 440px); overflow: hidden; }
    #collection article .du-p { position: absolute; inset: 0; width: 100%; height: 100%; }
    #collection .du-panneau { position: absolute; left: 38%; right: 0; top: 33%; bottom: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 14px 14px 16px; background: ${CREME}; color: ${NUIT}; }
    #collection h3 { margin: 0; font-family: ${SERIF}; font-weight: 400; font-size: clamp(22px, 2vw, 28px); line-height: 1.05; letter-spacing: -.02em; color: ${NUIT}; } #collection .du-panneau small { display: block; margin-top: 6px; font-size: 11px; color: #8A7D72; }
    #collection .du-panneau p { margin: 0; font-size: 12.5px; line-height: 1.45; color: ${NUIT}; }
    @media (max-width: 899px) { #collection .du-g { grid-template-columns: 1fr; } #collection .du-filtre { grid-template-columns: 1fr; } }
  </style>
  <div class="du-in"><h2 id="collection-h">La collection</h2>
    <div class="du-filtre"><div><small>Filtrer par :</small><b>Activité</b></div><div class="du-tags"><span>Tout-terrain</span><span>Océan et rivières</span><span>Glace et pôles</span><span>Désert et dunes</span><span>Montagne</span><span>Faune sauvage</span><span>Rencontres</span><span>Photographie</span></div></div>
    <div class="du-filtre"><div><b>Région</b></div><div class="du-tags"><span>Canada</span><span>Mexique</span><span>Namibie</span><span>Antarctique</span><span>Maroc</span></div></div>
    <div class="du-g">${VOYAGES.map(([t, l, d, p]) => `<article>${paysage(p)}<div class="du-panneau"><div><h3>${t}</h3><small>${l}</small></div><p>${d}</p></div></article>`).join("")}</div>
  </div>
</section>` },
  { id: "mesure", html: `<section id="mesure" class="section du-me" aria-labelledby="mesure-h">
  <style>
    #mesure { padding: clamp(80px, 9vw, 130px) 24px !important; background: ${CREME} !important; color: ${NUIT}; font-family: ${F}; }
    #mesure .du-in { max-width: 1240px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 6vw, 100px); }
    #mesure h2 { margin: 0; font-family: ${SERIF}; font-weight: 400; font-size: clamp(38px, 4.6vw, 66px); line-height: 1; letter-spacing: -.03em; color: ${NUIT}; }
    #mesure ol { margin: 0; padding: 0; list-style: none; counter-reset: m; } #mesure li { counter-increment: m; display: grid; grid-template-columns: 50px 1fr; padding: 20px 0; border-top: 1px solid #DED3C5; font-size: 15px; line-height: 1.6; color: #4A3E35; }
    #mesure li::before { content: "0" counter(m); font-family: ${SERIF}; font-size: 20px; color: #B06A40; } #mesure li b { display: block; color: ${NUIT}; font-weight: 500; }
    @media (max-width: 899px) { #mesure .du-in { grid-template-columns: 1fr; } }
  </style>
  <div class="du-in"><h2 id="mesure-h">Un voyage dessiné pour vous, de la première idée au retour</h2>
    <ol><li><div><b>Un premier échange</b>Vos envies, vos dates, votre rythme : une heure pour comprendre ce que vous cherchez.</div></li><li><div><b>Un itinéraire unique</b>Nous dessinons le parcours, les étapes et les rencontres, puis l'ajustons avec vous.</div></li><li><div><b>Sur place, accompagné</b>Guides locaux, logistique et assistance jour et nuit pendant tout le voyage.</div></li></ol></div>
</section>` },
  { id: "faq", html: faq({ id: "du", fond: NUIT, texte: CREME, doux: DOUX, trait: "#2E2621", accent: "#D9895A", police: SERIF, graisse: 400, titre: "Questions fréquentes", sous: "Un conseiller voyage vous répond sous 24 heures.",
    questions: [["Quel budget prévoir ?", "Nos expéditions commencent autour de 4 500 € par personne, vols compris, selon la durée et la destination."], ["Faut-il être sportif ?", "Chaque voyage indique son niveau. Beaucoup sont accessibles à toute personne en bonne forme."], ["Voyagez-vous en petit groupe ?", "Toujours : au plus huit voyageurs, ou en privé pour votre famille ou vos amis."]] }) },
  { id: "contact", html: `<footer class="footer closing s-clair du-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 22px 24px 30px !important; background: ${NUIT} !important; color: ${CREME}; font-family: ${F}; }
    #contact .du-cadre { position: relative; overflow: hidden; max-width: 1240px; margin: 0 auto; height: clamp(320px, 32vw, 420px); }
    #contact .du-p { position: absolute; inset: 0; width: 100%; height: 100%; }
    #contact .du-t { position: absolute; left: clamp(20px, 3vw, 40px); bottom: clamp(24px, 3vw, 40px); }
    #contact h2 { margin: 0; font-family: ${SERIF}; font-weight: 400; font-size: clamp(40px, 5vw, 72px); line-height: .98; letter-spacing: -.03em; color: ${CREME}; text-shadow: 0 2px 24px rgb(20 10 5 / .4); }
    #contact .du-btn { display: inline-flex; margin-top: 22px; padding: 12px 24px; background: ${CREME}; color: ${NUIT}; font-size: 13.5px; text-decoration: none; }
    #contact .du-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; max-width: 1240px; margin: 30px auto 0; font-size: 12.5px; color: ${DOUX}; }
  </style>
  <div class="du-cadre">${paysage("savane")}<div class="du-t"><h2 id="contact-h">Où voulez-vous<br>aller ?</h2><a class="du-btn" href="#contact">Parler à un conseiller</a></div></div>
  <div class="du-bas"><span>© Dune Voyages</span><span>Voyages sur mesure depuis 2012</span></div>
</footer>` },
];
export const journal = ["Plan : hero (désert au couchant en SVG), collection (filtres et cartes paysage), sur mesure, faq, contact — sans photo"];
