// Modèle « Calque » (4 déc. 2026, maquette de Jean : portfolio d'agence Rencana) : agence créative, studio graphique.
// Blanc, très grandes capitales fines décalées sur deux lignes, cartes abstraites rouge et noir (dégradés CSS, aucune
// photo), liste de services numérotée dont une ligne s'allume en rouge, grande carte « Voir nos projets ».
import { menu, faq } from "./_nu.mjs";
export const nom = "Calque";
export const slugBase = "calque";
export const metier = "Agence créative, studio graphique";
const F = '"DM Sans", "Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap");';
const ROUGE = "#E0241B", NOIR = "#141414", DOUX = "#6A6A6A";
export const design = {
  mode: "light", style: "Blanc, noir et rouge", source: "bibliotheque",
  polices: { titres: "DM Sans", texte: "DM Sans" },
  couleurs: { background: "#FFFFFF", foreground: NOIR, primary: ROUGE, on_primary: "#FFFFFF", card: "#F4F4F4", muted: "#F4F4F4", border: "#E6E6E6", muted_foreground: DOUX, accent: ROUGE, secondary: "#F4F4F4", ring: ROUGE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Services", ancre: "services" }, { mot: "Projets", ancre: "projets" }, { mot: "Questions", ancre: "faq" }];
// Matière abstraite rouge et noire, en dégradés (remplace les rendus 3D de la maquette)
const MATIERE = (a = 0) => `background: radial-gradient(ellipse 58% 48% at ${a % 2 ? 72 : 26}% 74%, ${ROUGE} 0%, rgb(224 36 27 / .55) 35%, transparent 66%), radial-gradient(ellipse 34% 62% at ${a % 2 ? 30 : 66}% 38%, #0d0d0d 0%, rgb(13 13 13 / .5) 40%, transparent 70%), radial-gradient(ellipse 45% 30% at 50% 92%, #fff 0%, transparent 70%), radial-gradient(ellipse 30% 25% at 80% 12%, rgb(224 36 27 / .7), transparent 70%), linear-gradient(135deg, #f7f7f7, #d4d4d4 48%, #fbfbfb);`;
const ROND = (svg) => `<a class="cq-soc" href="#contact" aria-label="Réseau">${svg}</a>`;

export const sections = [
  { id: "nav", html: menu({ id: "cq", logo: `<span style="font-family:${F};font-weight:500;font-size:20px;letter-spacing:-.03em">calque<sup style="font-size:9px">©</sup></span>`,
    liens: [["Accueil", "hero"], ["Services", "services"], ["Projets", "projets"], ["Questions", "faq"]], cta: ["NOUS ÉCRIRE", "contact"], fond: "#fff", texte: NOIR, ctaFond: NOIR, ctaTexte: "#fff", police: F, pilule: "#F1F1F1" }) },
  { id: "hero", html: `<section id="hero" class="hero cq-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; padding: clamp(120px, 12vw, 160px) 24px clamp(70px, 8vw, 110px) !important; min-height: 0 !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #hero .cq-in { position: relative; max-width: 1180px; margin: 0 auto; }
    #hero h1 { margin: 0; font-family: ${F}; font-weight: 300; font-size: clamp(56px, 10vw, 150px); line-height: .92; letter-spacing: -.04em; text-transform: uppercase; color: ${NOIR}; }
    #hero h1 span { display: block; } #hero h1 span + span { text-align: right; margin-top: clamp(30px, 5vw, 70px); }
    #hero .cq-fleche { position: absolute; left: 22%; top: -96px; display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; border: 1.5px dashed #9A9A9A; color: ${NOIR}; text-decoration: none; font-size: 30px; font-weight: 300; }
    #hero .cq-bloc { position: absolute; border-radius: 14px; box-shadow: 0 20px 50px -30px rgb(0 0 0 / .4); filter: saturate(1.1); }
    #hero .cq-b1 { right: 8%; top: -14%; width: clamp(180px, 22vw, 290px); aspect-ratio: 2 / 1; ${MATIERE(1)} }
    #hero .cq-b2 { left: 3%; top: clamp(150px, 15vw, 215px); width: clamp(160px, 20vw, 280px); aspect-ratio: 1.9 / 1; ${MATIERE(2)} }
    #hero .cq-socs { position: absolute; right: 0; bottom: -16%; display: flex; gap: 10px; }
    #hero .cq-soc { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: #EDEDED; color: #8C8C8C; } #hero .cq-soc svg { width: 18px; height: 18px; }
    #hero .cq-sous { max-width: 400px; margin: clamp(50px, 6vw, 80px) 0 0 auto; text-align: right; font-size: 16px; line-height: 1.6; color: ${DOUX}; }
    @media (max-width: 767px) { #hero .cq-b1 { position: relative; right: auto; top: auto; display: block; margin: 0 0 30px auto; } #hero .cq-b2, #hero .cq-fleche { display: none; } #hero .cq-socs { position: static; margin-top: 24px; } }
  </style>
  <div class="cq-in">
    <a class="cq-fleche" href="#services" aria-label="Voir la suite">↓</a>
    <span class="cq-bloc cq-b1" aria-hidden="true"></span>
    <h1><span>Atelier</span><span>Calque</span></h1>
    <span class="cq-bloc cq-b2" aria-hidden="true"></span>
    <p class="cq-sous">Identités, sites et images pour les marques qui veulent qu'on se souvienne d'elles.</p>
    <div class="cq-socs">${ROND('<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 9h-3v11h3V9Zm-1.5-5a1.7 1.7 0 1 0 0 3.4A1.7 1.7 0 0 0 5 4Zm6 5H8v11h3v-5.6c0-3 3.7-3.2 3.7 0V20h3v-6.7c0-5.4-5.6-5.2-6.7-2.5V9Z"/></svg>')}${ROND('<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.6-.6H14Z"/></svg>')}${ROND('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>')}</div>
  </div>
</section>` },
  { id: "services", html: `<section id="services" class="section cq-sv" aria-labelledby="services-h">
  <style>
    #services { padding: clamp(80px, 9vw, 130px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #services .cq-in { max-width: 1180px; margin: 0 auto; }
    #services .cq-tete { display: grid; grid-template-columns: 1fr 2fr; gap: 24px; align-items: end; }
    #services .cq-sur { font-size: 13px; font-weight: 500; letter-spacing: .06em; color: ${ROUGE}; }
    #services h2 { margin: 0; text-align: right; font-family: ${F}; font-weight: 400; font-size: clamp(30px, 4.2vw, 58px); letter-spacing: -.03em; text-transform: uppercase; color: ${NOIR}; }
    #services ol { list-style: none; margin: clamp(50px, 6vw, 80px) 0 0; padding: 0; }
    #services li { position: relative; display: grid; grid-template-columns: 60px 1fr minmax(0, 290px) 30px; gap: 18px; align-items: center; padding: 26px 20px; border-bottom: 1px solid #E3E3E3; border-radius: 10px; transition: background .25s, color .25s; }
    #services li small { font-size: 13px; color: ${ROUGE}; } #services li b { font-size: clamp(22px, 2.4vw, 32px); font-weight: 400; letter-spacing: -.02em; text-transform: uppercase; }
    #services li p { margin: 0; font-size: 13.5px; line-height: 1.5; color: ${DOUX}; } #services li i { font-style: normal; font-size: 20px; text-align: right; }
    #services li:hover, #services li.cq-on { background: ${ROUGE}; color: #fff; border-color: transparent; } #services li:hover small, #services li:hover p, #services li.cq-on small, #services li.cq-on p { color: #fff; }
    #services li.cq-on::after { content: ""; position: absolute; left: 41%; top: 50%; width: clamp(150px, 18vw, 230px); aspect-ratio: 1.7 / 1; translate: 0 -50%; border-radius: 12px; ${MATIERE(3)} box-shadow: 0 20px 40px -20px rgb(0 0 0 / .5); }
    @media (max-width: 899px) { #services .cq-tete { grid-template-columns: 1fr; } #services h2 { text-align: left; } #services li { grid-template-columns: 40px 1fr 24px; } #services li p { display: none; } #services li.cq-on::after { display: none; } }
  </style>
  <div class="cq-in">
    <div class="cq-tete"><p class="cq-sur">SERVICES</p><h2 id="services-h">Des idées qui marquent</h2></div>
    <ol>
      <li><small>01</small><b>Identité</b><p>Une marque claire et forte, qui se reconnaît au premier regard.</p><i>↗</i></li>
      <li><small>02</small><b>Site web</b><p>Des sites rapides et soignés, qui transforment les visites en clients.</p><i>↗</i></li>
      <li class="cq-on"><small>03</small><b>Graphisme</b><p>Affiches, édition, réseaux : des images qui portent votre message.</p><i>→</i></li>
      <li><small>04</small><b>Interfaces</b><p>Des applis simples à utiliser, belles et rapides.</p><i>↗</i></li>
      <li><small>05</small><b>Direction artistique</b><p>Une ligne visuelle tenue sur tous vos supports, campagne après campagne.</p><i>↗</i></li>
    </ol>
  </div>
</section>` },
  { id: "projets", html: `<section id="projets" class="section cq-pj" aria-labelledby="projets-h">
  <style>
    #projets { position: relative; overflow: hidden; padding: clamp(60px, 7vw, 100px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #projets .cq-fond { position: absolute; inset: 50% 0 auto; translate: 0 -50%; display: flex; justify-content: space-between; font-size: clamp(120px, 18vw, 260px); font-weight: 300; line-height: 1; color: #DADADA; pointer-events: none; }
    #projets .cq-carte { position: relative; max-width: 960px; height: clamp(360px, 44vw, 560px); margin: 0 auto; border-radius: 28px; overflow: hidden; ${MATIERE(4)} }
    #projets .cq-tuile { position: absolute; left: 50%; top: 44%; translate: -50% -50%; display: grid; place-items: center; width: 116px; aspect-ratio: 1; border-radius: 16px; background: rgb(255 255 255 / .92); transform: rotate(12deg); font-size: 15px; font-weight: 500; text-align: center; line-height: 1.15; color: ${NOIR}; text-decoration: none; box-shadow: 0 20px 40px -18px rgb(0 0 0 / .45); }
    #projets h2 { position: absolute; left: 16px; right: 16px; bottom: 16px; display: flex; justify-content: space-between; margin: 0; padding: 16px 22px; border-radius: 14px; background: rgb(255 255 255 / .9); font-family: ${F}; font-size: 15px; font-weight: 400; letter-spacing: .02em; text-transform: uppercase; color: ${NOIR}; }
    #projets .cq-l { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; max-width: 960px; margin: 20px auto 0; }
    #projets .cq-l div { padding: 20px; border-radius: 16px; background: #F4F4F4; } #projets .cq-l b { display: block; font-size: 28px; font-weight: 400; letter-spacing: -.03em; } #projets .cq-l span { font-size: 13px; color: ${DOUX}; }
    @media (max-width: 767px) { #projets .cq-l { grid-template-columns: 1fr; } #projets .cq-fond { display: none; } }
  </style>
  <div class="cq-fond" aria-hidden="true"><span>C</span><span>Q</span></div>
  <div class="cq-carte"><a class="cq-tuile" href="#contact">VOIR<br>NOS PROJETS</a><h2 id="projets-h"><span>Maison Orée · identité et site</span><span>2026</span></h2></div>
  <div class="cq-l"><div><b>120+</b><span>marques accompagnées</span></div><div><b>9 ans</b><span>d'atelier</span></div><div><b>4,9/5</b><span>de satisfaction client</span></div></div>
</section>` },
  { id: "faq", html: faq({ id: "cq", fond: "#fff", texte: NOIR, doux: DOUX, trait: "#E3E3E3", accent: ROUGE, police: F, graisse: 400, titre: "QUESTIONS", sous: "Un projet en tête ? Parlons-en, sans engagement.",
    questions: [["Combien de temps dure un projet ?", "Comptez trois à six semaines pour une identité, six à dix pour un site complet."], ["Travaillez-vous avec les petites marques ?", "Oui : la moitié de nos clients sont des indépendants et des entreprises de moins de dix personnes."], ["Comment se passe le devis ?", "Un appel de 30 minutes, puis une proposition claire sous 72 heures, avec un prix fixe."]] }) },
  { id: "contact", html: `<footer class="footer closing cq-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(80px, 9vw, 130px) 24px 32px !important; background: ${NOIR} !important; color: #fff; font-family: ${F}; }
    #contact .cq-in { max-width: 1180px; margin: 0 auto; }
    #contact h2 { margin: 0; font-family: ${F}; font-weight: 300; font-size: clamp(48px, 8vw, 120px); line-height: .95; letter-spacing: -.045em; text-transform: uppercase; color: #fff; } #contact h2 span { color: ${ROUGE}; }
    #contact .cq-btn { display: inline-flex; margin-top: 36px; padding: 14px 26px; border-radius: 999px; background: #fff; color: ${NOIR}; font-size: 14px; font-weight: 500; text-decoration: none; letter-spacing: .04em; }
    #contact .cq-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: clamp(70px, 8vw, 110px); padding-top: 22px; border-top: 1px solid rgb(255 255 255 / .16); font-size: 13px; color: rgb(255 255 255 / .6); }
    #contact .cq-bas a { color: #fff; margin-left: 18px; text-decoration: none; }
  </style>
  <div class="cq-in">
    <h2 id="contact-h">Un projet ?<br><span>Parlons-en.</span></h2>
    <a class="cq-btn" href="#contact">NOUS ÉCRIRE →</a>
    <div class="cq-bas"><span>© Calque, atelier créatif</span><span><a href="#services">Services</a><a href="#projets">Projets</a><a href="#faq">Questions</a></span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (capitales géantes, matières en dégradés), services numérotés, projets, faq, contact — sans photo"];
