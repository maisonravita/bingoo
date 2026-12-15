// Modèle « Clarté » (4 déc. 2026, maquette de Jean : Mindly) : coach, thérapeute, accompagnement. Fond crème, titre serif
// avec sa seconde ligne en italique, cartes blanches qui flottent reliées par des traits fins, badge au texte en cercle,
// au centre une sphère douce entourée de cartes de verre (en CSS : aucune photo).
import { menu, faq, icone } from "./_nu.mjs";
export const nom = "Clarté";
export const slugBase = "clarte";
export const metier = "Coach, thérapeute, accompagnement";
const SERIF = '"Instrument Serif", "Cormorant Garamond", Georgia, serif';
const F = '"Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap");';
const ENCRE = "#151515", CREME = "#F5F3EF", DOUX = "#6E6B66";
export const design = {
  mode: "light", style: "Crème et encre", source: "bibliotheque",
  polices: { titres: "Instrument Serif", texte: "Inter" },
  couleurs: { background: CREME, foreground: ENCRE, primary: ENCRE, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#ECE9E3", border: "#E2DED6", muted_foreground: DOUX, accent: "#8E7CF0", secondary: "#FFFFFF", ring: ENCRE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Approche", ancre: "approche" }, { mot: "Séances", ancre: "seances" }, { mot: "Témoignages", ancre: "temoignages" }, { mot: "Questions", ancre: "faq" }];
const BTN = `display:inline-flex;align-items:center;gap:10px;padding:13px 22px;border-radius:999px;font-family:${F};font-size:14.5px;font-weight:500;text-decoration:none;white-space:nowrap`;
const avatars = (n) => ["#C9B8F5", "#F5C7A9", "#A9D8C9", "#F2D58C"].slice(0, n).map((c, i) => `<i style="background:${c}">${["L", "M", "S", "A"][i]}</i>`).join("") + `<i class="cl-plus">+</i>`;
const verre = (cls, ic, t, s, couleur) => `<div class="cl-verre ${cls}"><span class="cl-pastille" style="background:${couleur}">${icone(ic)}</span><b>${t}</b><small>${s}</small></div>`;

export const sections = [
  { id: "nav", html: menu({ id: "cl", logo: `<span style="font-family:${F};font-weight:600;font-size:21px;letter-spacing:-.04em">Clarté<sup style="font-size:10px;margin-left:1px">°</sup></span>`,
    liens: [["Approche", "approche"], ["Séances", "seances"], ["Témoignages", "temoignages"], ["Questions", "faq"]], cta: ["Prendre rendez-vous ↗", "contact"], fond: CREME, texte: ENCRE, ctaFond: ENCRE, ctaTexte: "#fff", police: F, pilule: "#fff" }) },
  { id: "hero", html: `<section id="hero" class="hero cl-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; padding: clamp(120px, 12vw, 150px) 24px 0 !important; min-height: 0 !important; background: ${CREME} !important; color: ${ENCRE}; text-align: center; font-family: ${F}; }
    #hero h1 { margin: 0 auto; font-family: ${SERIF}; font-weight: 400; font-size: clamp(50px, 7.4vw, 108px); line-height: .95; letter-spacing: -.035em; color: ${ENCRE}; }
    #hero h1 em { display: block; font-style: italic; }
    #hero .cl-sous { margin: 26px auto 0; max-width: 470px; font-size: 16px; line-height: 1.6; color: ${DOUX}; }
    #hero .cl-actions { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 30px; }
    #hero .cl-btn { ${BTN}; background: ${ENCRE}; color: #fff; } #hero .cl-btn2 { ${BTN}; background: #fff; color: ${ENCRE}; border: 1px solid #E2DED6; }
    #hero .cl-btn svg, #hero .cl-btn2 svg { width: 15px; height: 15px; }
    #hero .cl-scene { position: relative; height: clamp(360px, 38vw, 520px); max-width: 1180px; margin: 40px auto 0; }
    #hero .cl-sphere { position: absolute; left: 50%; bottom: -26%; width: clamp(300px, 34vw, 460px); aspect-ratio: 1; translate: -50% 0; border-radius: 50%;
      background: radial-gradient(circle at 38% 30%, #fff 0%, #E9E2FF 22%, #B9A8F2 48%, #6F5CD6 78%, #3B2E8A 100%); box-shadow: 0 40px 90px -30px rgb(80 60 180 / .55), inset -20px -30px 60px rgb(40 20 120 / .35); }
    #hero .cl-anneau { position: absolute; left: 50%; bottom: 4%; width: clamp(520px, 62vw, 820px); height: clamp(150px, 15vw, 210px); translate: -50% 0; border-radius: 50%; border: 1px solid rgb(21 21 21 / .12); transform: rotate(-6deg); }
    #hero .cl-verre { position: absolute; display: grid; grid-template-columns: auto 1fr; column-gap: 10px; align-items: center; padding: 14px 18px 14px 14px; border-radius: 18px; text-align: left;
      background: rgb(255 255 255 / .62); border: 1px solid rgb(255 255 255 / .9); backdrop-filter: blur(14px); box-shadow: 0 18px 40px -22px rgb(40 30 90 / .45); }
    #hero .cl-verre b { font-size: 15px; font-weight: 600; } #hero .cl-verre small { grid-column: 2; font-size: 12px; color: ${DOUX}; }
    #hero .cl-pastille { grid-row: span 2; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; color: ${ENCRE}; } #hero .cl-pastille svg { width: 17px; height: 17px; }
    #hero .cl-v1 { left: 26%; top: 36%; transform: rotate(-8deg); } #hero .cl-v2 { left: 32%; top: 64%; transform: rotate(-4deg); } #hero .cl-v3 { right: 25%; top: 44%; transform: rotate(7deg); }
    #hero .cl-carte { position: absolute; width: 200px; padding: 20px; border-radius: 22px; background: #fff; text-align: left; box-shadow: 0 20px 50px -30px rgb(0 0 0 / .35); }
    #hero .cl-carte b { display: block; margin-top: 16px; font-size: 17px; font-weight: 500; line-height: 1.25; letter-spacing: -.02em; } #hero .cl-carte small { display: block; margin-top: 8px; font-size: 13px; color: ${DOUX}; }
    #hero .cl-c1 { left: 0; top: -14%; transform: rotate(-3deg); } #hero .cl-c2 { right: 0; top: 4%; transform: rotate(3deg); }
    #hero .cl-onde { display: flex; gap: 3px; align-items: center; height: 18px; } #hero .cl-onde i { width: 2px; border-radius: 2px; background: ${ENCRE}; }
    #hero .cl-av { display: flex; } #hero .cl-av i { display: grid; place-items: center; width: 30px; height: 30px; margin-right: -8px; border-radius: 50%; border: 2px solid #fff; font-style: normal; font-size: 11px; font-weight: 600; color: ${ENCRE}; }
    #hero .cl-av .cl-plus { background: #fff; border-color: #E2DED6; }
    #hero .cl-traits { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    #hero .cl-badge { position: absolute; right: 2%; top: -26%; width: 110px; height: 110px; animation: cl-tourne 22s linear infinite; } @keyframes cl-tourne { to { transform: rotate(360deg); } }
    #hero .cl-badge text { font-family: ${F}; font-size: 10.5px; letter-spacing: 3px; text-transform: uppercase; fill: ${ENCRE}; }
    #hero .cl-coin { position: absolute; bottom: 20%; text-align: left; font-size: 14px; line-height: 1.4; color: ${DOUX}; } #hero .cl-coin::before { content: ""; display: block; width: 28px; height: 1px; margin-bottom: 12px; background: ${DOUX}; }
    #hero .cl-g { left: 0; } #hero .cl-g p { margin: 0 0 12px; } #hero .cl-dr { right: 0; text-align: right; } #hero .cl-dr::before { margin-left: auto; }
    @media (prefers-reduced-motion: reduce) { #hero .cl-badge { animation: none; } }
    @media (max-width: 899px) { #hero .cl-carte, #hero .cl-badge, #hero .cl-traits, #hero .cl-coin { display: none; } #hero .cl-v1 { left: 2%; } #hero .cl-v2 { left: 8%; top: 72%; } #hero .cl-v3 { right: 2%; } #hero .cl-scene { height: 380px; } }
  </style>
  <h1>Un esprit plus clair <em>pour des jours plus légers.</em></h1>
  <p class="cl-sous">J'accompagne celles et ceux qui veulent y voir plus clair : poser leurs idées, retrouver de l'élan et avancer à leur rythme.</p>
  <div class="cl-actions"><a class="cl-btn" href="#contact">Réserver un premier échange →</a><a class="cl-btn2" href="#approche">${icone("oeil")} Découvrir l'approche</a></div>
  <div class="cl-scene" aria-hidden="true">
    <svg class="cl-traits" viewBox="0 0 1180 520" preserveAspectRatio="none" fill="none"><path d="M100 150C110 330 250 400 330 330" stroke="#151515" stroke-opacity=".22"/><path d="M1080 230C1070 380 960 420 880 360" stroke="#151515" stroke-opacity=".22"/></svg>
    <div class="cl-carte cl-c1"><span class="cl-onde"><i style="height:6px"></i><i style="height:14px"></i><i style="height:9px"></i><i style="height:18px"></i><i style="height:7px"></i></span><b>Transformer ses pensées en élan.</b><small>Poser, trier, avancer.</small></div>
    <div class="cl-carte cl-c2"><span class="cl-av">${avatars(3)}</span><b>À distance ou au cabinet.</b><small>En visio, partout en France.</small></div>
    <svg class="cl-badge" viewBox="0 0 110 110"><defs><path id="cl-cercle" d="M55 55m-42 0a42 42 0 1 1 84 0a42 42 0 1 1-84 0"/></defs><text><textPath href="#cl-cercle">un esprit plus clair · chaque jour ·</textPath></text><path d="M55 44v22M44 55h22" stroke="#151515" stroke-width="1.5"/></svg>
    <span class="cl-anneau"></span><span class="cl-sphere"></span>
    ${verre("cl-v1", "eclair", "Focus", "Un objectif à la fois", "#E4F7C9")}${verre("cl-v2", "bulle", "Idées", "Tout noter, sans juger", "#E7E1FF")}${verre("cl-v3", "calendrier", "Plan", "Des étapes tenables", "#FFE3D3")}
    <div class="cl-coin cl-g"><p>Plus de 600 personnes<br>accompagnées.</p><span class="cl-av">${avatars(4)}</span></div>
    <div class="cl-coin cl-dr">Moins de bruit.<br>Plus de clarté.</div>
  </div>
</section>` },
  { id: "approche", html: `<section id="approche" class="section cl-app" aria-labelledby="approche-h">
  <style>
    #approche { padding: clamp(80px, 9vw, 130px) 24px !important; background: #fff !important; color: ${ENCRE}; font-family: ${F}; }
    #approche .cl-in { max-width: 1120px; margin: 0 auto; }
    #approche h2 { margin: 0; max-width: 20ch; font-family: ${SERIF}; font-weight: 400; font-size: clamp(38px, 4.6vw, 66px); line-height: 1; letter-spacing: -.03em; color: ${ENCRE}; } #approche h2 em { color: ${DOUX}; }
    #approche .cl-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 54px; }
    #approche article { padding: 30px; border-radius: 26px; background: ${CREME}; }
    #approche .cl-n { font-family: ${SERIF}; font-style: italic; font-size: 42px; line-height: 1; color: #8E7CF0; }
    #approche h3 { margin: 26px 0 10px; font-size: 19px; font-weight: 600; letter-spacing: -.02em; color: ${ENCRE}; } #approche p { margin: 0; font-size: 15px; line-height: 1.65; color: ${DOUX}; }
    @media (max-width: 899px) { #approche .cl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="cl-in"><h2 id="approche-h">Une approche simple, <em>qui respecte votre rythme</em></h2>
  <div class="cl-g">
    <article><span class="cl-n">01</span><h3>Faire le point</h3><p>Un premier échange pour comprendre où vous en êtes, ce qui pèse et ce que vous voulez changer.</p></article>
    <article><span class="cl-n">02</span><h3>Choisir un cap</h3><p>On fixe ensemble un objectif clair et des étapes réalistes, à tenir même les semaines chargées.</p></article>
    <article><span class="cl-n">03</span><h3>Avancer, ajuster</h3><p>Des séances régulières pour garder l'élan, prendre du recul et célébrer le chemin parcouru.</p></article>
  </div></div>
</section>` },
  { id: "seances", html: `<section id="seances" class="section cl-se" aria-labelledby="seances-h">
  <style>
    #seances { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${CREME} !important; color: ${ENCRE}; font-family: ${F}; }
    #seances .cl-in { max-width: 1000px; margin: 0 auto; }
    #seances h2 { margin: 0; text-align: center; font-family: ${SERIF}; font-weight: 400; font-size: clamp(38px, 4.6vw, 64px); letter-spacing: -.03em; color: ${ENCRE}; }
    #seances .cl-l { margin-top: 44px; border-top: 1px solid #DDD8CF; }
    #seances .cl-ligne { display: grid; grid-template-columns: 1.2fr 2fr auto; gap: 24px; align-items: center; padding: 26px 4px; border-bottom: 1px solid #DDD8CF; }
    #seances .cl-ligne b { font-family: ${SERIF}; font-size: 28px; font-weight: 400; letter-spacing: -.02em; } #seances .cl-ligne p { margin: 0; font-size: 14.5px; line-height: 1.6; color: ${DOUX}; }
    #seances .cl-prix { padding: 10px 18px; border-radius: 999px; background: #fff; font-size: 15px; font-weight: 600; white-space: nowrap; }
    @media (max-width: 767px) { #seances .cl-ligne { grid-template-columns: 1fr; gap: 10px; } #seances .cl-prix { justify-self: start; } }
  </style>
  <div class="cl-in"><h2 id="seances-h">Les séances</h2>
  <div class="cl-l">
    <div class="cl-ligne"><b>Premier échange</b><p>30 minutes en visio pour faire connaissance et voir si l'accompagnement vous convient.</p><span class="cl-prix">Offert</span></div>
    <div class="cl-ligne"><b>Séance individuelle</b><p>Une heure, au cabinet ou à distance, avec un exercice à garder pour la semaine.</p><span class="cl-prix">70 €</span></div>
    <div class="cl-ligne"><b>Parcours de 6 séances</b><p>Un objectif, six rendez-vous et un point d'étape écrit à mi-parcours.</p><span class="cl-prix">380 €</span></div>
  </div></div>
</section>` },
  { id: "temoignages", html: `<section id="temoignages" class="section cl-te" aria-labelledby="temoignages-h">
  <style>
    #temoignages { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${ENCRE} !important; color: #fff; font-family: ${F}; }
    #temoignages .cl-in { max-width: 1120px; margin: 0 auto; }
    #temoignages h2 { margin: 0; font-family: ${SERIF}; font-weight: 400; font-size: clamp(36px, 4.4vw, 60px); letter-spacing: -.03em; color: #fff; } #temoignages h2 em { color: #B9A8F2; }
    #temoignages .cl-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 46px; }
    #temoignages figure { margin: 0; padding: 28px; border-radius: 24px; background: rgb(255 255 255 / .06); border: 1px solid rgb(255 255 255 / .1); }
    #temoignages blockquote { margin: 0; font-family: ${SERIF}; font-size: 22px; line-height: 1.35; color: #fff; } #temoignages figcaption { margin-top: 22px; font-size: 13.5px; color: rgb(255 255 255 / .62); }
    @media (max-width: 899px) { #temoignages .cl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="cl-in"><h2 id="temoignages-h">Ce qu'ils en disent, <em>avec leurs mots</em></h2>
  <div class="cl-g">
    <figure><blockquote>« J'ai enfin arrêté de tout repousser. Trois mois plus tard, j'ai lancé mon activité. »</blockquote><figcaption>Léa, 34 ans · parcours de 6 séances</figcaption></figure>
    <figure><blockquote>« Des séances calmes, concrètes. Je repars toujours avec une seule chose à faire, et je la fais. »</blockquote><figcaption>Marc, 41 ans · séances individuelles</figcaption></figure>
    <figure><blockquote>« J'y voyais flou depuis des mois. Aujourd'hui je sais ce que je veux, et pourquoi. »</blockquote><figcaption>Sofia, 28 ans · en visio</figcaption></figure>
  </div></div>
</section>` },
  { id: "faq", html: faq({ id: "cl", fond: "#fff", texte: ENCRE, doux: DOUX, trait: "#E2DED6", accent: "#8E7CF0", police: SERIF, graisse: 400, titre: "Questions fréquentes", sous: "Vous hésitez ? Le premier échange est offert, sans engagement.",
    questions: [["Les séances ont-elles lieu à distance ?", "Oui, en visio partout en France, ou au cabinet si vous êtes dans la région."], ["Combien de séances faut-il ?", "Cela dépend de votre objectif. Beaucoup de personnes avancent nettement en quatre à six séances."], ["Est-ce une thérapie ?", "Non : c'est un accompagnement tourné vers vos objectifs. Si un suivi médical est nécessaire, je vous oriente."]] }) },
  { id: "contact", html: `<footer class="footer closing cl-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(80px, 9vw, 120px) 24px 32px !important; background: ${CREME} !important; color: ${ENCRE}; font-family: ${F}; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 14ch; font-family: ${SERIF}; font-weight: 400; font-size: clamp(44px, 6vw, 88px); line-height: .95; letter-spacing: -.035em; color: ${ENCRE}; } #contact h2 em { font-style: italic; }
    #contact p { margin: 20px auto 0; max-width: 420px; color: ${DOUX}; }
    #contact .cl-btn { ${BTN}; margin-top: 30px; background: ${ENCRE}; color: #fff; }
    #contact .cl-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; max-width: 1120px; margin: clamp(70px, 8vw, 110px) auto 0; padding-top: 22px; border-top: 1px solid #DDD8CF; font-size: 13px; color: ${DOUX}; }
    #contact .cl-bas a { color: ${ENCRE}; margin-left: 18px; text-decoration: none; }
  </style>
  <h2 id="contact-h">Et si on commençait <em>par parler ?</em></h2>
  <p>Écrivez-moi quelques lignes : je vous réponds sous 48 heures pour fixer un premier échange.</p>
  <a class="cl-btn" href="#contact">Prendre rendez-vous →</a>
  <div class="cl-bas"><span>© Clarté</span><span><a href="#approche">Approche</a><a href="#seances">Séances</a><a href="#faq">Questions</a></span></div>
</footer>` },
];
export const journal = ["Plan : hero (sphère et cartes de verre en CSS), approche, séances, témoignages, faq, contact — sans photo"];
