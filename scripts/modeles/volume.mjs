// Modèle « Volume » (4 déc. 2026, maquette de Jean : « apartment ») : architecte, constructeur de maisons. Très grand
// nom en minuscules avec une lettre en italique, cinq mots repères dessous, menu en capitales italiques étalé, puis une
// grande façade dessinée en CSS (bardage bois, toit noir, baie vitrée au soleil couchant : aucune photo).
export const nom = "Volume";
export const slugBase = "volume";
export const metier = "Architecte, constructeur de maisons";
const F = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,400;0,500;0,600;1,500;1,600&display=swap");';
const NOIR = "#111111", DOUX = "#6E6E6E", FOND = "#FAFAF8";
export const design = {
  mode: "light", style: "Blanc et bois", source: "bibliotheque",
  polices: { titres: "Inter Tight", texte: "Inter Tight" },
  couleurs: { background: FOND, foreground: NOIR, primary: NOIR, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F0EFEB", border: "#E3E2DD", muted_foreground: DOUX, accent: "#B8743F", secondary: "#FFFFFF", ring: NOIR, on_accent: "#FFFFFF" },
};
// 4 déc. 2026 (Jean : « pour ça, mets une vraie image ») : photos générées pour le modèle (pas de banque d'images)
export const images = [
  { id: "IMG_1", pour: "hero", taille: "landscape_16_9", prompt: "Architectural photograph of a modern single-storey house clad in vertical dark wood slats with a steep black metal roof, large floor-to-ceiling glass window reflecting a warm sunset sky, a few trees in the foreground, golden hour light, clean minimal composition, high detail, no text, no logo, no people" },
  { id: "IMG_2", pour: "maisons", taille: "landscape_4_3", prompt: "Architectural photograph of a contemporary wooden house among pine trees in south-west France, horizontal cedar cladding, large glass sliding doors, soft morning light, minimal, high detail, no text, no people" },
  { id: "IMG_3", pour: "maisons", taille: "landscape_4_3", prompt: "Architectural photograph of a modern stone and timber house on a hillside in Provence, flat roof, terrace with olive trees, warm afternoon light, minimal, high detail, no text, no people" },
  { id: "IMG_4", pour: "maisons", taille: "landscape_4_3", prompt: "Architectural photograph of a black timber-clad house with a gabled roof on the edge of a forest in Brittany, large window glowing at dusk, minimal, high detail, no text, no people" },
];
export const nav = [{ mot: "Maisons", ancre: "maisons" }, { mot: "Approche", ancre: "approche" }, { mot: "Contact", ancre: "contact" }];
// Façade : ciel couchant, toit noir en pente, bardage vertical, baie qui reflète la lumière, feuillage en halos
const FACADE = (h = "clamp(320px, 38vw, 520px)", decal = 0) => `<div class="vo-facade" style="height:${h}" aria-hidden="true">
  <span class="vo-ciel"></span><span class="vo-bardage" style="left:${18 + decal}%"></span><span class="vo-toit" style="left:${14 + decal}%"></span><span class="vo-baie" style="left:${44 + decal}%"></span><span class="vo-feuilles"></span>
</div>`;

export const sections = [
  { id: "nav", html: `<header class="nav vo-nav">
  <style>
    header.vo-nav { background: ${FOND} !important; border: 0 !important; box-shadow: none !important; }
    header.vo-nav .nav__bar { max-width: 1280px !important; min-height: 60px !important; }
    header.vo-nav .nav__logo, header.vo-nav .nav__link, header.vo-nav .vo-cta { font-family: ${F}; font-size: 13px; color: ${NOIR} !important; text-decoration: none; }
    header.vo-nav .nav__link { font-style: italic; font-weight: 600; text-transform: uppercase; letter-spacing: .02em; } header.vo-nav .nav__links { gap: 40px !important; }
    header.vo-nav .vo-cta { font-style: italic; font-weight: 600; text-transform: uppercase; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Architecture &amp; maisons</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#maisons">Maisons</a></div><div class="nav__item"><a class="nav__link" href="#approche">Approche</a></div><div class="nav__item"><a class="nav__link" href="#contact">Lieux</a></div></nav>
    <div class="nav__actions"><a class="vo-cta" href="#contact">Contact</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero vo-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { padding: clamp(80px, 8vw, 100px) 24px clamp(40px, 5vw, 70px) !important; min-height: 0 !important; background: ${FOND} !important; color: ${NOIR}; font-family: ${F}; }
    #hero .vo-in { max-width: 1280px; margin: 0 auto; }
    #hero h1 { margin: 0; font-family: ${F}; font-weight: 500; font-size: clamp(96px, 21vw, 310px); line-height: .78; letter-spacing: -.07em; color: ${NOIR}; } #hero h1 em { font-style: italic; font-weight: 600; letter-spacing: -.09em; }
    #hero .vo-mots { display: flex; justify-content: space-between; gap: 12px; margin-top: clamp(14px, 2vw, 22px); font-size: clamp(12px, 1vw, 14px); color: ${DOUX}; }
    #hero .vo-liens { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px 20px; margin: clamp(40px, 5vw, 70px) 0 10px; }
    #hero .vo-liens a { font-size: 13px; font-style: italic; font-weight: 600; text-transform: uppercase; color: ${NOIR}; text-decoration: none; }
    .vo-facade { position: relative; overflow: hidden; border-radius: 2px; }
    .vo-ciel { position: absolute; inset: 0; background: linear-gradient(180deg, #8EA9C8 0%, #E9C9AE 52%, #F4B27C 78%, #E89A62 100%); }
    .vo-toit { position: absolute; top: 4%; width: 120%; height: 30%; background: #151515; transform: skewY(9deg); transform-origin: left; box-shadow: 0 8px 18px rgb(0 0 0 / .35); }
    .vo-bardage { position: absolute; top: 22%; bottom: -4%; width: 90%; background: repeating-linear-gradient(90deg, #5A3220 0 9px, #3B1F13 9px 11px, #6E3E27 11px 20px, #2A160D 20px 22px); transform: skewY(9deg); transform-origin: left; }
    .vo-baie { position: absolute; top: 36%; bottom: 0; width: 22%; background: linear-gradient(160deg, #FFE3B8 0%, #F5A35E 40%, #8C4A26 100%); border: 6px solid #141414; transform: skewY(9deg); transform-origin: left; box-shadow: inset 0 0 40px rgb(255 200 120 / .6); }
    .vo-baie::after { content: ""; position: absolute; inset: 0 48% 0 auto; width: 3px; background: #141414; }
    .vo-feuilles { position: absolute; left: -4%; bottom: -10%; width: 34%; height: 80%; background: radial-gradient(circle at 30% 40%, #6B7A2A 0 14%, transparent 15%), radial-gradient(circle at 55% 30%, #8A8F33 0 12%, transparent 13%), radial-gradient(circle at 45% 60%, #4E5A1E 0 18%, transparent 19%), radial-gradient(circle at 20% 70%, #79862C 0 16%, transparent 17%), radial-gradient(circle at 70% 65%, #5D6B24 0 15%, transparent 16%); filter: blur(1.5px); }
    .vo-photo { display: block; width: 100%; height: clamp(320px, 38vw, 540px); object-fit: cover; border-radius: 2px; }
    @media (max-width: 767px) { #hero .vo-mots span:nth-child(n+4) { display: none; } }
  </style>
  <div class="vo-in">
    <h1>vo<em>l</em>ume</h1>
    <div class="vo-mots"><span>Lumière</span><span>Espace</span><span>Forme</span><span>Silence</span><span>Précision</span></div>
    <div class="vo-liens"><a href="#approche">À propos</a><a href="#maisons">Maisons</a><a href="#contact">Lieux</a><a href="#maisons">Réalisations</a><a href="#contact">Contact</a></div>
    <img class="vo-photo" src="IMG_1" alt="Maison à bardage bois et grande baie vitrée au coucher du soleil">
  </div>
</section>` },
  { id: "maisons", html: `<section id="maisons" class="section vo-ma" aria-labelledby="maisons-h">
  <style>
    #maisons { padding: clamp(80px, 9vw, 130px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #maisons .vo-in { max-width: 1280px; margin: 0 auto; }
    #maisons .vo-tete { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; border-bottom: 1px solid ${NOIR}; padding-bottom: 14px; }
    #maisons h2 { margin: 0; font-family: ${F}; font-size: clamp(40px, 6vw, 88px); font-weight: 500; line-height: .9; letter-spacing: -.06em; color: ${NOIR}; } #maisons .vo-tete span { font-size: 13px; font-style: italic; font-weight: 600; text-transform: uppercase; }
    #maisons .vo-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 30px; }
    #maisons figcaption { display: flex; justify-content: space-between; margin-top: 12px; font-size: 14px; } #maisons figcaption b { font-weight: 500; } #maisons figcaption span { color: ${DOUX}; }
    #maisons figure { margin: 0; }
    @media (max-width: 899px) { #maisons .vo-g { grid-template-columns: 1fr; } }
  </style>
  <div class="vo-in">
    <div class="vo-tete"><h2 id="maisons-h">Maisons</h2><span>2019 — 2026</span></div>
    <div class="vo-g">
      <figure><img class="vo-photo" style="height:280px" src="IMG_2" alt="Maison en bois parmi les pins"><figcaption><b>Maison des Pins</b><span>Landes · 160 m²</span></figcaption></figure>
      <figure><img class="vo-photo" style="height:280px" src="IMG_3" alt="Maison de pierre et de bois à flanc de colline"><figcaption><b>Maison Talus</b><span>Drôme · 120 m²</span></figcaption></figure>
      <figure><img class="vo-photo" style="height:280px" src="IMG_4" alt="Maison noire en bordure de forêt"><figcaption><b>Maison Lisière</b><span>Bretagne · 210 m²</span></figcaption></figure>
    </div>
  </div>
</section>` },
  { id: "approche", html: `<section id="approche" class="section vo-ap" aria-labelledby="approche-h">
  <style>
    #approche { padding: clamp(80px, 9vw, 130px) 24px !important; background: ${FOND} !important; color: ${NOIR}; font-family: ${F}; }
    #approche .vo-in { max-width: 1280px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 6vw, 100px); }
    #approche h2 { margin: 0; font-family: ${F}; font-size: clamp(30px, 3.4vw, 48px); font-weight: 500; line-height: 1.05; letter-spacing: -.04em; color: ${NOIR}; } #approche h2 em { font-weight: 600; }
    #approche p { margin: 0 0 18px; font-size: 16px; line-height: 1.65; color: #3F3F3F; }
    #approche dl { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 34px 0 0; } #approche dt { font-size: 42px; font-weight: 500; letter-spacing: -.05em; } #approche dd { margin: 4px 0 0; font-size: 13px; color: ${DOUX}; }
    @media (max-width: 899px) { #approche .vo-in { grid-template-columns: 1fr; } }
  </style>
  <div class="vo-in">
    <h2 id="approche-h">Des maisons simples, <em>pensées pour la lumière</em> et le temps long.</h2>
    <div><p>Nous dessinons et construisons des maisons à ossature bois, du premier croquis à la remise des clés. Une seule équipe, un seul interlocuteur.</p><p>Chaque projet part du terrain : la course du soleil, les vues, le vent. Le reste suit.</p>
      <dl><div><dt>48</dt><dd>maisons livrées</dd></div><div><dt>11 mois</dt><dd>en moyenne, du permis aux clés</dd></div><div><dt>A+</dt><dd>performance énergétique visée</dd></div></dl></div>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing vo-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(80px, 9vw, 130px) 24px 30px !important; background: ${NOIR} !important; color: #fff; font-family: ${F}; }
    #contact .vo-in { max-width: 1280px; margin: 0 auto; }
    #contact h2 { margin: 0; font-family: ${F}; font-size: clamp(64px, 13vw, 200px); font-weight: 500; line-height: .82; letter-spacing: -.07em; color: #fff; } #contact h2 em { font-weight: 600; }
    #contact .vo-l { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; margin-top: 40px; font-size: 14px; } #contact .vo-l a { color: #fff; font-style: italic; font-weight: 600; text-transform: uppercase; text-decoration: none; }
    #contact .vo-bas { display: flex; justify-content: space-between; margin-top: clamp(60px, 7vw, 100px); padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .2); font-size: 12.5px; color: rgb(255 255 255 / .6); }
  </style>
  <div class="vo-in">
    <h2 id="contact-h">par<em>l</em>ons</h2>
    <div class="vo-l"><span>Atelier Volume, 8 quai des Chartrons, Bordeaux</span><a href="#contact">Écrire à l'atelier →</a></div>
    <div class="vo-bas"><span>© Volume, architecture et maisons</span><span>2026</span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (nom géant, photo de maison), maisons (3 photos), approche, contact"];
