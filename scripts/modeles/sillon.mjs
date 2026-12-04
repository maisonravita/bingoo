// Modèle « Sillon » (4 déc. 2026, maquettes de Jean : Taranis, agriculture) : exploitation, coopérative, agritech.
// Fond gris, panneaux blancs arrondis, champs vus du ciel dessinés en dégradés rayés (aucune photo), liste qui s'ouvre,
// onglets de sites avec un plan dessiné, témoignages dont les voisins sont flous, pied de page noir.
import { faq, icone } from "./_nu.mjs";
export const nom = "Sillon";
export const slugBase = "sillon";
export const metier = "Exploitation agricole, coopérative, agritech";
const F = '"Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap");';
const NOIR = "#111111", GRIS = "#DEDEDC", DOUX = "#6B6B6B", VERT = "#2F6B2A";
export const design = {
  mode: "light", style: "Gris et vert champ", source: "bibliotheque",
  polices: { titres: "Inter", texte: "Inter" },
  couleurs: { background: GRIS, foreground: NOIR, primary: NOIR, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F1F1EF", border: "#E3E3E0", muted_foreground: DOUX, accent: VERT, secondary: "#FFFFFF", ring: NOIR, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Plateforme", ancre: "pourquoi" }, { mot: "Sites", ancre: "sites" }, { mot: "Témoignages", ancre: "temoignages" }, { mot: "Questions", ancre: "faq" }];
// Champs vus du ciel : rangs de culture en bandes, parcelles et lumière (dégradés seulement)
const CHAMP = (a = 35, c1 = "#3F7A2B", c2 = "#2C5E1F", c3 = "#5C8F2F") => `background: radial-gradient(ellipse 60% 50% at 70% 20%, rgb(255 255 220 / .18), transparent 70%), linear-gradient(${a + 90}deg, transparent 49.6%, rgb(20 40 10 / .35) 49.8% 50.4%, transparent 50.6%), repeating-linear-gradient(${a}deg, ${c1} 0 9px, ${c2} 9px 11px, ${c1} 11px 20px, ${c3} 20px 22px), ${c1};`;
const PANNEAU = "max-width: 1100px; margin: 0 auto; border-radius: 16px; background: #fff;";
const BTN = `display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;font-family:${F};font-size:13.5px;font-weight:500;text-decoration:none;white-space:nowrap`;

export const sections = [
  { id: "nav", html: `<header class="nav sl-nav">
  <style>
    header.sl-nav { background: ${GRIS} !important; border: 0 !important; box-shadow: none !important; }
    header.sl-nav .nav__bar { max-width: 1100px !important; min-height: 70px !important; }
    header.sl-nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: ${NOIR} !important; font-family: ${F}; font-size: 18px; font-weight: 500; letter-spacing: -.02em; text-decoration: none; } header.sl-nav .nav__logo svg { width: 18px; height: 18px; }
    header.sl-nav .nav__link { color: ${NOIR} !important; font-family: ${F}; font-size: 14px; opacity: .75; }
    header.sl-nav .sl-cta { ${BTN}; background: ${NOIR}; color: #fff !important; } header.sl-nav .nav__toggle { color: ${NOIR} !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M9 1v16M1 9h16" stroke="${NOIR}" stroke-width="1.4"/><path d="M9 1c0 4.4 3.6 8 8 8M9 17c0-4.4-3.6-8-8-8" stroke="${NOIR}" stroke-width="1.4"/></svg>Sillon</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#pourquoi">Plateforme</a></div><div class="nav__item"><a class="nav__link" href="#sites">Sites</a></div><div class="nav__item"><a class="nav__link" href="#temoignages">Témoignages</a></div><div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div></nav>
    <div class="nav__actions"><a class="sl-cta" href="#contact">Demander une démo</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero sl-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { padding: 96px 24px 14px !important; min-height: 0 !important; background: ${GRIS} !important; font-family: ${F}; }
    #hero .sl-p { ${PANNEAU} padding: 12px; background: ${NOIR}; }
    #hero .sl-champ { position: relative; display: flex; flex-direction: column; justify-content: space-between; min-height: clamp(420px, 46vw, 560px); padding: clamp(28px, 4vw, 44px); border-radius: 10px; color: #fff; ${CHAMP(32)} }
    #hero .sl-champ::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(180deg, rgb(0 0 0 / .32), transparent 40%, transparent 70%, rgb(0 0 0 / .3)); }
    #hero .sl-champ > * { position: relative; z-index: 1; }
    #hero h1 { margin: 0; max-width: 16ch; font-family: ${F}; font-size: clamp(34px, 4.2vw, 58px); font-weight: 500; line-height: 1.04; letter-spacing: -.04em; color: #fff; }
    #hero p { margin: 16px 0 0; max-width: 420px; font-size: 15px; line-height: 1.55; color: rgb(255 255 255 / .86); }
    #hero .sl-bas { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; } #hero .sl-b1 { ${BTN}; background: #fff; color: ${NOIR}; } #hero .sl-b2 { ${BTN}; color: #fff; }
  </style>
  <div class="sl-p"><div class="sl-champ">
    <div><h1>Une agriculture plus fine, parcelle par parcelle</h1><p>Capteurs, cartes et conseils : Sillon aide les exploitations à arroser juste, à suivre leurs cultures et à mieux récolter.</p></div>
    <div class="sl-bas"><a class="sl-b1" href="#contact">Commencer</a><a class="sl-b2" href="#contact">Demander une démo</a></div>
  </div></div>
</section>` },
  { id: "pourquoi", html: `<section id="pourquoi" class="section sl-po" aria-labelledby="pourquoi-h">
  <style>
    #pourquoi { padding: 14px 24px !important; background: ${GRIS} !important; color: ${NOIR}; font-family: ${F}; }
    #pourquoi .sl-p { ${PANNEAU} display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 6vw, 80px); padding: clamp(28px, 4vw, 44px); }
    #pourquoi .sl-carre { aspect-ratio: 1; border-radius: 8px; ${CHAMP(-38, "#6E8F2C", "#4E6E1E", "#8FAE3B")} }
    #pourquoi .sl-d { display: flex; flex-direction: column; justify-content: space-between; }
    #pourquoi h2 { margin: 0; font-family: ${F}; font-size: clamp(28px, 3vw, 40px); font-weight: 500; line-height: 1.1; letter-spacing: -.035em; color: ${NOIR}; }
    #pourquoi .sl-mini { ${BTN}; margin-top: 18px; padding: 7px 14px; background: #F1F1EF; color: ${NOIR}; font-size: 12.5px; }
    #pourquoi details { padding: 12px 0; } #pourquoi summary { cursor: pointer; list-style: none; font-size: 18px; color: #A3A3A3; } #pourquoi summary::-webkit-details-marker { display: none; }
    #pourquoi details[open] summary { color: ${NOIR}; } #pourquoi details p { margin: 8px 0 0; max-width: 40ch; font-size: 13.5px; line-height: 1.55; color: ${DOUX}; }
    @media (max-width: 767px) { #pourquoi .sl-p { grid-template-columns: 1fr; } }
  </style>
  <div class="sl-p">
    <div class="sl-carre" aria-hidden="true"></div>
    <div class="sl-d">
      <div><h2 id="pourquoi-h">Pourquoi les agriculteurs choisissent Sillon</h2><a class="sl-mini" href="#contact">Voir les formules</a></div>
      <div>
        <details open><summary>Des données utiles</summary><p>Humidité, température et croissance, parcelle par parcelle, résumées en trois chiffres chaque matin.</p></details>
        <details><summary>Arrosage piloté</summary><p>Sillon déclenche l'irrigation au bon moment : jusqu'à 30 % d'eau en moins sur une saison.</p></details>
        <details><summary>Cultures durables</summary><p>Moins d'intrants, des sols suivis dans le temps et des rapports prêts pour vos labels.</p></details>
        <details><summary>Capteurs sur le terrain</summary><p>Posés en une matinée, autonomes deux ans, sans abonnement téléphonique.</p></details>
      </div>
    </div>
  </div>
</section>` },
  { id: "sites", html: `<section id="sites" class="section sl-si" aria-labelledby="sites-h">
  <style>
    #sites { padding: 14px 24px !important; background: ${GRIS} !important; color: ${NOIR}; font-family: ${F}; }
    #sites .sl-p { ${PANNEAU} padding: clamp(28px, 4vw, 44px); }
    #sites h2 { margin: 0; font-family: ${F}; font-size: clamp(28px, 3vw, 40px); font-weight: 500; letter-spacing: -.035em; color: ${NOIR}; }
    #sites .sl-onglets { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 22px; } #sites .sl-onglets span { padding: 7px 14px; border-radius: 999px; border: 1px solid #E3E3E0; font-size: 12.5px; } #sites .sl-onglets span:first-child { border-color: ${NOIR}; }
    #sites .sl-g { display: grid; grid-template-columns: 1fr 2fr; gap: 12px; margin-top: 26px; }
    #sites .sl-batiment { position: relative; display: flex; align-items: flex-end; min-height: 300px; padding: 18px; border-radius: 8px; color: #fff;
      background: linear-gradient(180deg, #8FB8E6 0%, #CFE1F2 45%, transparent 46%), linear-gradient(180deg, transparent 52%, #DADDE0 52% 66%, transparent 66%), ${CHAMP(18, "#7E8F45", "#6A7A38", "#94A455").replace("background: ", "").replace(/;$/, "")}; }
    #sites .sl-batiment::before { content: ""; position: absolute; left: 22%; right: 22%; top: 42%; height: 15%; border-radius: 3px; background: linear-gradient(180deg, #F4F4F2, #C9CCCF); box-shadow: 0 8px 14px -8px rgb(0 0 0 / .5); }
    #sites .sl-batiment span { position: relative; font-size: 13px; line-height: 1.4; text-shadow: 0 1px 8px rgb(0 0 0 / .45); }
    #sites .sl-plan { position: relative; min-height: 300px; border-radius: 8px; overflow: hidden; background: linear-gradient(115deg, transparent 58%, #E2E6EA 58% 100%), repeating-linear-gradient(28deg, transparent 0 46px, #fff 46px 49px), repeating-linear-gradient(-62deg, transparent 0 64px, #fff 64px 67px), #EDEDEB; }
    #sites .sl-plan b { position: absolute; left: 47%; top: 48%; padding: 6px 12px; border-radius: 999px; background: ${NOIR}; color: #fff; font-size: 12px; font-weight: 500; } #sites .sl-plan b::after { content: ""; position: absolute; left: 50%; top: 100%; width: 2px; height: 14px; background: ${NOIR}; }
    #sites .sl-plan i { position: absolute; font-style: normal; font-size: 11px; color: #9A9A9A; }
    @media (max-width: 767px) { #sites .sl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="sl-p">
    <h2 id="sites-h">Nos sites</h2>
    <div class="sl-onglets"><span>Rennes</span><span>Angers</span><span>Tours</span></div>
    <div class="sl-g">
      <div class="sl-batiment"><span>Siège de Rennes<br>12 rue des Semailles, 35000 Rennes</span></div>
      <div class="sl-plan" aria-hidden="true"><i style="left:14%;top:22%">Thabor</i><i style="left:62%;top:70%">Vilaine</i><i style="left:30%;top:76%">Colombier</i><b>Rennes</b></div>
    </div>
  </div>
</section>` },
  { id: "temoignages", html: `<section id="temoignages" class="section sl-te" aria-labelledby="temoignages-h">
  <style>
    #temoignages { padding: 14px 24px !important; background: ${GRIS} !important; color: ${NOIR}; font-family: ${F}; }
    #temoignages .sl-p { ${PANNEAU} padding: clamp(28px, 4vw, 44px); }
    #temoignages .sl-tete { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
    #temoignages h2 { margin: 0; max-width: 16ch; font-family: ${F}; font-size: clamp(28px, 3vw, 40px); font-weight: 500; line-height: 1.1; letter-spacing: -.035em; color: ${NOIR}; }
    #temoignages .sl-tete a { ${BTN}; padding: 7px 14px; background: #F1F1EF; color: ${NOIR}; font-size: 12.5px; }
    #temoignages .sl-g { display: grid; grid-template-columns: 1fr 2fr 1fr; gap: 12px; margin-top: 28px; }
    #temoignages figure { position: relative; display: flex; flex-direction: column; justify-content: flex-end; min-height: 330px; margin: 0; padding: 22px; border-radius: 8px; color: #fff; overflow: hidden; }
    #temoignages figure.sl-flou > * { filter: blur(4px); opacity: .8; }
    #temoignages blockquote { margin: 0; font-size: 18px; line-height: 1.4; } #temoignages figcaption { margin-top: 12px; font-size: 12.5px; opacity: .85; }
    @media (max-width: 767px) { #temoignages .sl-g { grid-template-columns: 1fr; } #temoignages figure.sl-flou { display: none; } }
  </style>
  <div class="sl-p">
    <div class="sl-tete"><h2 id="temoignages-h">Adopté par des fermes partout en France</h2><a href="#contact">Tous les témoignages</a></div>
    <div class="sl-g">
      <figure class="sl-flou" style="${CHAMP(60, "#5F7F33", "#4B6927", "#7A9A44")}"><blockquote>« Mes tomates n'ont jamais eu aussi peu soif. »</blockquote></figure>
      <figure style="background: linear-gradient(180deg, transparent 30%, rgb(0 0 0 / .55)), ${CHAMP(8, "#3E6E2E", "#2D5622", "#5B8A3E").replace("background: ", "").replace(/;$/, "")}"><blockquote>« Les relevés de Sillon nous ont fait économiser de l'eau dès le premier été, et nos rendements ont suivi. »</blockquote><figcaption>Andréa Louis · Ferme des Trois Chênes, Mayenne</figcaption></figure>
      <figure class="sl-flou" style="${CHAMP(-20, "#8A8F3A", "#70752D", "#A5A94B")}"><blockquote>« Simple, et ça marche. »</blockquote></figure>
    </div>
  </div>
</section>` },
  { id: "faq", html: faq({ id: "sl", fond: GRIS, texte: NOIR, doux: DOUX, trait: "#C9C9C6", accent: VERT, police: F, graisse: 500, titre: "Questions fréquentes", sous: "Un conseiller vous répond sous 24 heures.",
    questions: [["Faut-il du réseau dans les champs ?", "Non : nos capteurs utilisent un réseau radio longue portée, même là où le téléphone ne passe pas."], ["Combien coûte l'installation ?", "Elle est comprise dans l'abonnement. Un technicien vient poser les capteurs avec vous."], ["Mes données m'appartiennent-elles ?", "Oui, toujours. Vous pouvez les télécharger ou les supprimer quand vous voulez."]] }) },
  { id: "contact", html: `<footer class="footer closing sl-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 14px 24px 24px !important; background: ${GRIS} !important; font-family: ${F}; }
    #contact .sl-p { ${PANNEAU} padding: 12px; background: ${NOIR}; color: #fff; }
    #contact .sl-champ { position: relative; display: flex; flex-direction: column; justify-content: space-between; min-height: 240px; padding: 30px; border-radius: 10px; ${CHAMP(30)} }
    #contact h2 { margin: 0; font-family: ${F}; font-size: clamp(24px, 2.6vw, 34px); font-weight: 500; letter-spacing: -.03em; color: #fff; } #contact .sl-champ p { margin: 8px 0 0; font-size: 14px; color: rgb(255 255 255 / .85); }
    #contact .sl-bas { display: flex; justify-content: flex-end; gap: 10px; } #contact .sl-b1 { ${BTN}; background: #fff; color: ${NOIR}; } #contact .sl-b2 { ${BTN}; color: #fff; }
    #contact .sl-cols { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 20px; padding: 40px 30px 0; font-size: 13.5px; }
    #contact .sl-cols small { display: block; margin-bottom: 12px; color: rgb(255 255 255 / .5); } #contact .sl-cols a { display: block; margin: 6px 0; color: #fff; text-decoration: none; } #contact .sl-cols p { margin: 0; line-height: 1.7; color: rgb(255 255 255 / .85); }
    #contact .sl-legal { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 40px 30px 18px; font-size: 12.5px; color: rgb(255 255 255 / .6); }
    @media (max-width: 767px) { #contact .sl-cols { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="sl-p">
    <div class="sl-champ"><div><h2 id="contact-h">Découvrez une agriculture plus fine</h2><p>Voyez comment Sillon arrose plus juste et garde vos cultures en bonne santé.</p></div><div class="sl-bas"><a class="sl-b1" href="#contact">Commencer</a><a class="sl-b2" href="#contact">Demander une démo</a></div></div>
    <div class="sl-cols">
      <div><small>Sillon</small><p>Rennes, Angers, Tours<br>bonjour@sillon.fr</p></div>
      <div><small>Découvrir</small><a href="#pourquoi">Plateforme</a><a href="#sites">Sites</a><a href="#temoignages">Témoignages</a></div>
      <div><small>Entreprise</small><a href="#contact">À propos</a><a href="#contact">Recrutement</a></div>
      <div><small>Ressources</small><a href="#faq">Questions</a><a href="#contact">Guides</a></div>
    </div>
    <div class="sl-legal"><span>© Sillon</span><span>Mentions légales · Confidentialité</span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (champ vu du ciel en CSS), pourquoi, sites (plan dessiné), témoignages, faq, contact — sans photo"];
