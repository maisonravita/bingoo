// Modèle « Envol » (4 déc. 2026, maquettes de Jean : ConvoWise, Keep Track, Twinkle) : lancement d'appli mobile ou de
// SaaS. Fond gris clair, page posée dans un cadre à gouttières hachurées, titre serré avec une tuile d'icône dans la
// ligne, boutons noirs en relief, trois téléphones dessinés en CSS qui s'effacent vers le bas. Aucune photo.
import { menu, faq, icone } from "./_nu.mjs";
export const nom = "Envol";
export const slugBase = "envol";
export const metier = "Application mobile, SaaS";
const F = '"Space Grotesk", "Inter Tight", Inter, system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap");';
const NOIR = "#16171B", FOND = "#F2F2F0", ACCENT = "#C6F432";
export const design = {
  mode: "light", style: "Gris clair et noir", source: "bibliotheque",
  polices: { titres: "Space Grotesk", texte: "Space Grotesk" },
  couleurs: { background: FOND, foreground: NOIR, primary: NOIR, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#E8E8E5", border: "#DCDCD8", muted_foreground: "#5F6068", accent: ACCENT, secondary: "#FFFFFF", ring: NOIR, on_accent: NOIR },
};
export const images = [];
export const nav = [{ mot: "Fonctions", ancre: "fonctions" }, { mot: "Avis", ancre: "avis" }, { mot: "Tarifs", ancre: "tarifs" }, { mot: "Questions", ancre: "faq" }];
const BTN = `display:inline-flex;align-items:center;gap:10px;padding:13px 22px;border-radius:12px;background:${NOIR};color:#fff;font-family:${F};font-size:14px;font-weight:600;text-decoration:none;box-shadow:inset 0 1px 0 rgb(255 255 255 / .18),0 1px 0 #000,0 8px 18px -8px rgb(0 0 0 / .55)`;

const tel = (cls, ecran) => `<div class="rl-tel ${cls}"><div class="rl-ilot"></div><div class="rl-barre"><b>9:41</b><span>●●● ▮</span></div>${ecran}</div>`;
const ECRAN_LISTE = `<div class="rl-e"><p class="rl-e-t">Conversations</p><span class="rl-e-new">+ Nouvelle</span>
  <p class="rl-e-min">ÉPINGLÉES</p>
  <div class="rl-e-l"><i style="background:#FBD38D"></i><span><b>Idées de posts pour lundi</b>Trois angles pour ton lancement…</span></div>
  <div class="rl-e-l"><i style="background:#C6F432"></i><span><b>Du brouillon au post</b>Ton fil est prêt à publier</span></div>
  <div class="rl-e-l"><i style="background:#BEE3F8"></i><span><b>Réponses aux clients</b>Ton ton, en plus court</span></div></div>`;
const ECRAN_CENTRE = `<div class="rl-e rl-e-c"><p class="rl-e-big">Quel post veux-tu publier aujourd'hui ?</p><p class="rl-e-min">Mis à jour le 04/12</p><span class="rl-e-rond"></span>
  <p class="rl-e-sugg">✦ Des idées de posts pour la semaine</p><p class="rl-e-sugg">✦ Un fil sur mon dernier projet</p></div>`;
const ECRAN_DROIT = `<div class="rl-e"><p class="rl-e-big" style="text-align:left;font-size:17px">Bonjour, pose ta question</p><p class="rl-e-min">Mis à jour le 12/02</p>
  <p class="rl-e-sugg">✎ Un post qui explique mon offre</p><p class="rl-e-sugg">✎ Un carrousel en 5 étapes</p><p class="rl-e-sugg">✎ Une réponse à un avis</p></div>`;

export const sections = [
  { id: "nav", html: menu({ id: "rl", logo: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true"><rect x="2" y="7" width="12" height="12" rx="3" stroke="${NOIR}" stroke-width="2"/><rect x="8" y="2" width="12" height="12" rx="3" stroke="${NOIR}" stroke-width="2" fill="${FOND}"/><rect x="12" y="10" width="12" height="12" rx="3" fill="${NOIR}"/></svg>Envol`,
    liens: [["Fonctions", "fonctions"], ["Avis", "avis"], ["Tarifs", "tarifs"], ["Questions", "faq"]], cta: ["Essayer", "contact"], fond: "rgb(242 242 240 / .86)", flou: true, texte: NOIR, ctaFond: NOIR, ctaTexte: "#fff", rayon: "12px", police: F, bordure: "#DCDCD8",
    ctaOmbre: "inset 0 1px 0 rgb(255 255 255 / .18), 0 8px 18px -8px rgb(0 0 0 / .55)" }) },
  { id: "hero", html: `<section id="hero" class="hero rl-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; padding: clamp(120px, 13vw, 160px) 24px 0 !important; min-height: 0 !important; background: ${FOND} !important; color: ${NOIR}; text-align: center; font-family: ${F}; }
    #hero::before, #hero::after { content: ""; position: absolute; top: 0; bottom: 0; width: max(24px, calc((100% - 1100px) / 2)); background: repeating-linear-gradient(135deg, transparent 0 7px, rgb(22 23 27 / .06) 7px 8px); border-inline: 1px solid rgb(22 23 27 / .08); }
    #hero::before { left: 0; } #hero::after { right: 0; }
    #hero .rl-tag { display: inline-flex; align-items: center; gap: 10px; padding: 5px 14px 5px 5px; border-radius: 999px; background: #fff; border: 1px solid #DCDCD8; font-size: 13px; color: #45464D; }
    #hero .rl-tag b { padding: 4px 10px; border-radius: 999px; background: ${NOIR}; color: #fff; font-weight: 600; font-size: 12px; }
    #hero h1 { margin: 26px auto 0; max-width: 15ch; font-family: ${F}; font-weight: 700; font-size: clamp(42px, 6vw, 82px); line-height: .98; letter-spacing: -.055em; color: ${NOIR}; }
    #hero .rl-tuile { display: inline-grid; place-items: center; width: .95em; height: .95em; margin: 0 .08em; vertical-align: -.12em; border-radius: .22em; background: ${ACCENT}; box-shadow: inset 0 -4px 0 rgb(0 0 0 / .12), 0 10px 22px -10px rgb(90 120 0 / .7); transform: rotate(-6deg); }
    #hero .rl-tuile svg { width: .5em; height: .5em; color: ${NOIR}; }
    #hero p.rl-sous { margin: 22px auto 0; max-width: 520px; font-size: 16px; line-height: 1.6; color: #55565E; }
    #hero .rl-actions { display: flex; justify-content: center; align-items: center; gap: 14px; margin-top: 30px; flex-wrap: wrap; }
    #hero .rl-btn { ${BTN}; } .rl-btn { white-space: nowrap; } .rl-btn svg { width: 16px; height: 16px; flex: none; } #hero .rl-ou { font-size: 13px; font-weight: 600; color: #6B6C73; }
    #hero .rl-points { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px 22px; margin-top: 22px; font-size: 13px; color: #55565E; }
    #hero .rl-points span { display: inline-flex; align-items: center; gap: 7px; } #hero .rl-points svg { width: 15px; height: 15px; }
    #hero .rl-scene { position: relative; height: clamp(330px, 36vw, 470px); max-width: 860px; margin: 54px auto 0; -webkit-mask-image: linear-gradient(180deg, #000 55%, transparent 98%); mask-image: linear-gradient(180deg, #000 55%, transparent 98%); }
    #hero .rl-tel { position: absolute; bottom: -120px; width: clamp(190px, 21vw, 250px); aspect-ratio: 9 / 19; padding: 10px; border-radius: 38px; background: linear-gradient(145deg, #FAFAFA, #C9CACF 45%, #F4F4F4 70%, #B8B9BF); box-shadow: 0 30px 60px -28px rgb(0 0 0 / .5); text-align: left; }
    #hero .rl-tel > * { position: relative; }
    #hero .rl-tel::before { content: ""; position: absolute; inset: 10px; border-radius: 29px; background: #fff; }
    #hero .rl-ilot { width: 34%; height: 20px; margin: 9px auto 0; border-radius: 999px; background: #111; }
    #hero .rl-barre { display: flex; justify-content: space-between; padding: 4px 18px 0; font-size: 11px; color: ${NOIR}; } #hero .rl-barre span { letter-spacing: -1px; font-size: 9px; }
    #hero .rl-g { left: 4%; transform: rotate(-9deg); bottom: -150px; } #hero .rl-c { left: 50%; translate: -50% 0; z-index: 2; width: clamp(220px, 24vw, 285px); } #hero .rl-d { right: 4%; transform: rotate(9deg); bottom: -150px; }
    #hero .rl-e { padding: 16px 16px 0; } #hero .rl-e-c { text-align: center; }
    #hero .rl-e-t { margin: 6px 0 10px; font-weight: 700; font-size: 20px; letter-spacing: -.03em; }
    #hero .rl-e-new { display: inline-block; padding: 7px 12px; border-radius: 999px; background: ${NOIR}; color: #fff; font-size: 11px; font-weight: 600; }
    #hero .rl-e-min { margin: 14px 0 8px; font-size: 9.5px; font-weight: 600; letter-spacing: .08em; color: #8A8B92; }
    #hero .rl-e-l { display: flex; gap: 9px; align-items: flex-start; padding: 9px 0; border-bottom: 1px solid #EEE; font-size: 10.5px; color: #77787F; } #hero .rl-e-l i { flex: none; width: 22px; height: 22px; border-radius: 7px; }
    #hero .rl-e-l b { display: block; color: ${NOIR}; font-size: 11px; font-weight: 600; }
    #hero .rl-e-big { margin: 26px 0 6px; font-weight: 700; font-size: 20px; line-height: 1.15; letter-spacing: -.035em; }
    #hero .rl-e-rond { display: block; width: 38px; height: 38px; margin: 18px auto; border-radius: 50%; background: ${NOIR}; box-shadow: inset 0 0 0 11px ${NOIR}, inset 0 0 0 16px #fff; }
    #hero .rl-e-sugg { margin: 8px 0 0; padding: 9px 11px; border-radius: 10px; background: #F3F3F1; font-size: 10.5px; color: #45464D; }
    @media (max-width: 767px) { #hero .rl-ou { display: none; } #hero::before, #hero::after { display: none; } #hero .rl-g, #hero .rl-d { display: none; } #hero .rl-scene { height: 360px; } }
  </style>
  <span class="rl-tag"><b>Nouveau</b>Les posts programmés arrivent</span>
  <h1>Tes idées en <span class="rl-tuile">${icone("eclair", "", 2)}</span> posts, en quelques secondes</h1>
  <p class="rl-sous">Écris ton idée : Envol en fait un post prêt à publier, avec une accroche qui arrête le défilement, une mise en forme propre et ton ton à toi.</p>
  <div class="rl-actions"><a class="rl-btn" href="#contact">Sur l'App Store ${icone("fleche")}</a><span class="rl-ou">ou</span><a class="rl-btn" href="#contact">Sur Google Play ${icone("fleche")}</a></div>
  <div class="rl-points"><span>${icone("eclair")}Un post en 10 secondes</span><span>${icone("bulle")}Ton ton, appris de tes posts</span><span>${icone("calendrier")}Programmation incluse</span></div>
  <div class="rl-scene" aria-hidden="true">${tel("rl-g", ECRAN_LISTE)}${tel("rl-c", ECRAN_CENTRE)}${tel("rl-d", ECRAN_DROIT)}</div>
</section>` },
  { id: "fonctions", html: `<section id="fonctions" class="section rl-fn" aria-labelledby="fonctions-h">
  <style>
    #fonctions { padding: clamp(80px, 9vw, 130px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #fonctions .rl-in { max-width: 1100px; margin: 0 auto; }
    #fonctions .rl-sur { font-size: 13px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #6B6C73; }
    #fonctions h2 { margin: 12px 0 0; max-width: 18ch; font-family: ${F}; font-size: clamp(32px, 4vw, 54px); font-weight: 700; letter-spacing: -.05em; line-height: 1.02; color: ${NOIR}; }
    #fonctions .rl-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 48px; }
    #fonctions article { padding: 28px; border-radius: 22px; background: ${FOND}; border: 1px solid #E4E4E0; }
    #fonctions article .rl-ic { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 13px; background: ${NOIR}; color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .2); } #fonctions article .rl-ic svg { width: 22px; height: 22px; }
    #fonctions article:nth-child(2) .rl-ic { background: ${ACCENT}; color: ${NOIR}; }
    #fonctions h3 { margin: 22px 0 8px; font-size: 20px; font-weight: 600; letter-spacing: -.03em; color: ${NOIR}; } #fonctions article p { margin: 0; font-size: 15px; line-height: 1.6; color: #55565E; }
    #fonctions .rl-grand { grid-column: span 3; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: center; background: ${NOIR}; color: #fff; border: 0; }
    #fonctions .rl-grand h3 { margin-top: 0; font-size: clamp(24px, 2.6vw, 34px); color: #fff; } #fonctions .rl-grand p { color: rgb(255 255 255 / .72); }
    #fonctions .rl-barres { display: flex; align-items: flex-end; gap: 10px; height: 170px; } #fonctions .rl-barres i { flex: 1; border-radius: 10px 10px 4px 4px; background: rgb(255 255 255 / .14); } #fonctions .rl-barres i:last-child { background: ${ACCENT}; }
    @media (max-width: 899px) { #fonctions .rl-g { grid-template-columns: 1fr; } #fonctions .rl-grand { grid-column: auto; grid-template-columns: 1fr; } }
  </style>
  <div class="rl-in"><p class="rl-sur">Fonctions</p><h2 id="fonctions-h">Tout ce qu'il faut pour publier chaque jour, sans y passer la soirée</h2>
  <div class="rl-g">
    <article><span class="rl-ic">${icone("bulle")}</span><h3>Une idée, un post</h3><p>Une phrase suffit. Envol propose trois versions : courte, détaillée et en fil.</p></article>
    <article><span class="rl-ic">${icone("coeur")}</span><h3>Ton ton à toi</h3><p>Envol apprend de tes anciens posts : tes mots, ta longueur, tes emojis (ou pas).</p></article>
    <article><span class="rl-ic">${icone("calendrier")}</span><h3>Programmé d'avance</h3><p>Choisis l'heure, Envol publie. Ta semaine est prête le lundi matin.</p></article>
    <article class="rl-grand"><div><h3>Tes chiffres, sans tableur</h3><p>Vues, réponses, nouveaux abonnés : chaque post a son bilan, et Envol te dit quoi refaire la semaine suivante.</p></div><div class="rl-barres" aria-hidden="true"><i style="height:38%"></i><i style="height:52%"></i><i style="height:45%"></i><i style="height:70%"></i><i style="height:62%"></i><i style="height:96%"></i></div></article>
  </div></div>
</section>` },
  { id: "avis", html: `<section id="avis" class="section rl-avis" aria-labelledby="avis-h">
  <style>
    #avis { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${FOND} !important; color: ${NOIR}; font-family: ${F}; text-align: center; }
    #avis h2 { margin: 0 auto; max-width: 24ch; font-family: ${F}; font-size: clamp(28px, 3.4vw, 46px); font-weight: 500; letter-spacing: -.045em; line-height: 1.12; color: ${NOIR}; } #avis h2 span { color: #A3A4AA; }
    #avis .rl-chiffres { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; max-width: 960px; margin: 52px auto 0; }
    #avis .rl-chiffres div { padding: 26px; border-radius: 20px; background: #fff; border: 1px solid #E4E4E0; text-align: left; }
    #avis .rl-chiffres b { display: block; font-size: clamp(34px, 3.6vw, 48px); font-weight: 700; letter-spacing: -.05em; } #avis .rl-chiffres span { font-size: 14px; color: #6B6C73; }
    #avis blockquote { max-width: 640px; margin: 48px auto 0; font-size: 18px; line-height: 1.6; color: #3A3B42; } #avis cite { display: block; margin-top: 14px; font-style: normal; font-size: 14px; color: #6B6C73; }
    @media (max-width: 767px) { #avis .rl-chiffres { grid-template-columns: 1fr; } }
  </style>
  <h2 id="avis-h">Envol publie pour toi, <span>même les jours où tu n'as pas le temps</span>, et tu gardes la main sur chaque mot.</h2>
  <div class="rl-chiffres"><div><b>4,9/5</b><span>note moyenne sur les stores</span></div><div><b>3 h</b><span>gagnées chaque semaine</span></div><div><b>× 2,4</b><span>de réponses à tes posts</span></div></div>
  <blockquote>« Je publiais une fois par mois. Avec Envol, c'est tous les jours, et mes clients me disent qu'ils reconnaissent ma voix. »<cite>Camille, coach indépendante</cite></blockquote>
</section>` },
  { id: "tarifs", html: `<section id="tarifs" class="section rl-prix" aria-labelledby="tarifs-h">
  <style>
    #tarifs { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #tarifs .rl-in { max-width: 1100px; margin: 0 auto; text-align: center; }
    #tarifs h2 { margin: 0; font-family: ${F}; font-size: clamp(32px, 4vw, 54px); font-weight: 700; letter-spacing: -.05em; color: ${NOIR}; } #tarifs .rl-in > p { margin: 12px 0 0; color: #6B6C73; }
    #tarifs .rl-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 48px; text-align: left; }
    #tarifs article { display: flex; flex-direction: column; padding: 28px; border-radius: 22px; background: ${FOND}; border: 1px solid #E4E4E0; }
    #tarifs article.rl-top { background: ${NOIR}; color: #fff; border-color: ${NOIR}; }
    #tarifs h3 { margin: 0; font-size: 16px; font-weight: 600; color: inherit; } #tarifs .rl-p { margin: 18px 0 4px; font-size: 44px; font-weight: 700; letter-spacing: -.05em; } #tarifs .rl-p small { font-size: 15px; font-weight: 500; opacity: .6; }
    #tarifs ul { margin: 18px 0 26px; padding: 0; list-style: none; font-size: 14.5px; line-height: 2; } #tarifs li::before { content: "✓  "; font-weight: 700; }
    #tarifs .rl-btn { ${BTN}; margin-top: auto; justify-content: center; } #tarifs .rl-top .rl-btn { background: ${ACCENT}; color: ${NOIR}; }
    @media (max-width: 899px) { #tarifs .rl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="rl-in"><h2 id="tarifs-h">Un prix simple</h2><p>14 jours d'essai, sans carte bancaire.</p>
  <div class="rl-g">
    <article><h3>Découverte</h3><p class="rl-p">0 € <small>/ mois</small></p><ul><li>10 posts par mois</li><li>1 réseau</li><li>Ton ton de base</li></ul><a class="rl-btn" href="#contact">Commencer</a></article>
    <article class="rl-top"><h3>Créateur</h3><p class="rl-p">12 € <small>/ mois</small></p><ul><li>Posts illimités</li><li>3 réseaux</li><li>Programmation et bilans</li></ul><a class="rl-btn" href="#contact">Essayer 14 jours</a></article>
    <article><h3>Équipe</h3><p class="rl-p">39 € <small>/ mois</small></p><ul><li>5 membres</li><li>Validation avant publication</li><li>Plusieurs marques</li></ul><a class="rl-btn" href="#contact">Nous écrire</a></article>
  </div></div>
</section>` },
  { id: "faq", html: faq({ id: "rl", fond: FOND, texte: NOIR, doux: "#5F6068", trait: "#DCDCD8", accent: NOIR, police: F, graisse: 700, titre: "Questions fréquentes", sous: "Une autre question ? Écris-nous, on répond dans la journée.",
    questions: [["Envol publie-t-il sans mon accord ?", "Jamais. Chaque post attend ta validation, sauf si tu choisis toi-même de programmer une semaine entière."], ["Sur quels réseaux ?", "LinkedIn, Instagram, X et Threads. D'autres arrivent au fil des mois."], ["Puis-je arrêter quand je veux ?", "Oui, l'abonnement est sans engagement et se résilie en deux clics."]] }) },
  { id: "contact", html: `<footer class="footer closing rl-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 24px !important; background: ${FOND} !important; font-family: ${F}; }
    #contact .rl-bloc { max-width: 1100px; margin: 0 auto; padding: clamp(56px, 7vw, 90px) 24px 32px; border-radius: 30px; background: ${NOIR}; color: #fff; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 16ch; font-family: ${F}; font-size: clamp(32px, 4.4vw, 60px); font-weight: 700; letter-spacing: -.05em; line-height: 1; color: #fff; }
    #contact p { margin: 16px auto 0; max-width: 460px; color: rgb(255 255 255 / .7); }
    #contact .rl-btn { ${BTN}; margin-top: 30px; background: ${ACCENT}; color: ${NOIR}; }
    #contact .rl-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: 64px; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .14); font-size: 13px; color: rgb(255 255 255 / .6); }
    #contact .rl-bas a { color: rgb(255 255 255 / .8); margin-left: 18px; text-decoration: none; }
  </style>
  <div class="rl-bloc">
    <h2 id="contact-h">Ton premier post est à une phrase</h2>
    <p>Télécharge Envol et publie ton premier post avant ton café.</p>
    <a class="rl-btn" href="#contact">Essayer gratuitement ${icone("fleche")}</a>
    <div class="rl-bas"><span>© Envol</span><span><a href="#fonctions">Fonctions</a><a href="#tarifs">Tarifs</a><a href="#faq">Questions</a></span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (téléphones en CSS), fonctions, avis, tarifs, faq, contact — sans photo"];
