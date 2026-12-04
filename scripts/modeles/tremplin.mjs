// Modèle « Tremplin » (4 déc. 2026, maquette de Jean : BeHired) : site d'offres d'emploi, cabinet de recrutement.
// Jaune citron, grille de pastilles claires en haut à droite, nom géant noir condensé en bas du premier écran, titre en
// capitales condensées, cartes d'offres qui flottent (aucune photo), bouton rond fléché.
import { faq } from "./_nu.mjs";
export const nom = "Tremplin";
export const slugBase = "tremplin";
export const metier = "Recrutement, offres d'emploi, cabinet RH";
const COND = '"Anton", "Oswald", Impact, sans-serif';
const F = '"Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&display=swap");';
const JAUNE = "#F5F27A", NOIR = "#141A12", DOUX = "#4D5245";
export const design = {
  mode: "light", style: "Jaune citron et noir", source: "bibliotheque",
  polices: { titres: "Anton", texte: "Inter" },
  couleurs: { background: JAUNE, foreground: NOIR, primary: NOIR, on_primary: JAUNE, card: "#FFFFFF", muted: "#FAF8B8", border: "#E2DE62", muted_foreground: DOUX, accent: NOIR, secondary: "#FFFFFF", ring: NOIR, on_accent: JAUNE },
};
export const images = [];
export const nav = [{ mot: "Offres", ancre: "offres" }, { mot: "Entreprises", ancre: "entreprises" }, { mot: "Questions", ancre: "faq" }];
const OFFRES = [["Développeuse front", "Studio Ondée · Nantes", "CDI · 48-55 k€", "#C7F0D8"], ["Chef de rang", "Brasserie Lucien · Lyon", "CDI · 2 300 € net", "#FFD9C2"], ["Chargé de recrutement", "Groupe Atlas · Paris", "CDD 12 mois", "#D9DEFF"], ["Technicien de maintenance", "Énergie Ouest · Rennes", "CDI · 32 k€", "#FFF1A8"]];
const carte = ([t, e, c, couleur], cls = "") => `<div class="tp-offre ${cls}"><span class="tp-logo" style="background:${couleur}">${t[0]}</span><div><b>${t}</b><small>${e}</small></div><em>${c}</em></div>`;

export const sections = [
  { id: "nav", html: `<header class="nav s-clair tp-nav">
  <style>
    header.tp-nav { background: ${JAUNE} !important; border: 0 !important; box-shadow: none !important; }
    header.tp-nav .nav__bar { max-width: 1320px !important; min-height: 72px !important; }
    header.tp-nav .nav__logo { color: ${NOIR} !important; text-decoration: none; } header.tp-nav .nav__logo svg { width: 38px; height: 30px; display: block; }
    header.tp-nav .nav__link { display: inline-flex; align-items: center; gap: 8px; color: ${NOIR} !important; font-family: ${F}; font-size: 13.5px; font-weight: 600; } header.tp-nav .nav__link::before { content: ""; width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid ${NOIR}; } header.tp-nav .nav__item:first-child .nav__link::before { background: ${NOIR}; }
    header.tp-nav .tp-cta { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: #fff; color: ${NOIR} !important; font-family: ${F}; font-size: 13px; font-weight: 600; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero" aria-label="Tremplin, accueil"><svg viewBox="0 0 38 30" aria-hidden="true"><circle cx="24" cy="6" r="5" fill="${NOIR}"/><path d="M2 22c8 0 12-10 20-10 5 0 7 4 6 8-2 6-9 9-14 8 4-2 8-5 6-9-1-2-6-1-10 3-3 3-5 4-8 4Z" fill="${NOIR}"/></svg></a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#offres">Trouver un emploi</a></div><div class="nav__item"><a class="nav__link" href="#entreprises">Publier une offre</a></div><div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div></nav>
    <div class="nav__actions"><a class="tp-cta" href="#contact">Menu</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair tp-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; padding: clamp(90px, 9vw, 120px) 24px 0 !important; min-height: 0 !important; background: ${JAUNE} !important; color: ${NOIR}; font-family: ${F}; }
    #hero .tp-pastilles { position: absolute; right: -2%; top: 0; width: 46%; height: 70%; background: radial-gradient(circle, rgb(255 255 255 / .7) 0 34%, transparent 35%) 0 0 / 76px 76px; -webkit-mask-image: radial-gradient(ellipse 80% 80% at 80% 20%, #000 30%, transparent 75%); mask-image: radial-gradient(ellipse 80% 80% at 80% 20%, #000 30%, transparent 75%); }
    #hero .tp-in { position: relative; max-width: 1320px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 30px; align-items: end; min-height: clamp(360px, 38vw, 480px); }
    #hero h1 { margin: 0; font-family: ${COND}; font-weight: 400; font-size: clamp(34px, 3.6vw, 52px); line-height: 1; text-transform: uppercase; color: ${NOIR}; }
    #hero .tp-pile { position: relative; align-self: center; height: 300px; }
    #hero .tp-offre { position: absolute; left: 0; right: 0; display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items: center; padding: 14px 16px; border-radius: 16px; background: #fff; box-shadow: 0 20px 40px -24px rgb(40 40 0 / .45); }
    #hero .tp-offre b { display: block; font-size: 15px; } #hero .tp-offre small { font-size: 12.5px; color: ${DOUX}; } #hero .tp-offre em { grid-column: 2; font-style: normal; font-size: 12.5px; font-weight: 600; }
    #hero .tp-logo { grid-row: span 2; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; font-weight: 700; }
    #hero .tp-o1 { top: 0; transform: rotate(-4deg); } #hero .tp-o2 { top: 96px; left: 30px; right: -30px; transform: rotate(3deg); } #hero .tp-o3 { top: 192px; left: -10px; right: 10px; transform: rotate(-2deg); }
    #hero .tp-droite p { margin: 0 0 18px; max-width: 280px; font-size: 14.5px; line-height: 1.5; color: ${NOIR}; }
    #hero .tp-btn { display: inline-flex; align-items: center; gap: 12px; padding: 6px 6px 6px 20px; border-radius: 999px; border: 1.5px solid ${NOIR}; color: ${NOIR}; font-size: 14px; font-weight: 600; text-decoration: none; } #hero .tp-btn i { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: ${NOIR}; color: ${JAUNE}; font-style: normal; }
    #hero .tp-nom { display: block; margin: 10px 0 0 -0.05em; font-family: ${F}; font-weight: 700; font-size: clamp(110px, 21vw, 320px); line-height: .76; letter-spacing: -.07em; color: ${NOIR}; white-space: nowrap; }
    @media (max-width: 899px) { #hero .tp-in { grid-template-columns: 1fr; } #hero .tp-pile { height: 280px; } #hero .tp-pastilles { width: 80%; } }
  </style>
  <span class="tp-pastilles" aria-hidden="true"></span>
  <div class="tp-in">
    <h1>Votre carrière<br>commence ici</h1>
    <div class="tp-pile" aria-hidden="true">${carte(OFFRES[0], "tp-o1")}${carte(OFFRES[1], "tp-o2")}${carte(OFFRES[2], "tp-o3")}</div>
    <div class="tp-droite"><p>Des offres vérifiées dans toute la France, des entreprises qui répondent et un conseiller si vous le voulez.</p><a class="tp-btn" href="#offres">Voir les offres <i>→</i></a></div>
  </div>
  <span class="tp-nom" aria-hidden="true">Tremplin</span>
</section>` },
  { id: "offres", html: `<section id="offres" class="section tp-of" aria-labelledby="offres-h">
  <style>
    #offres { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #offres .tp-in { max-width: 1120px; margin: 0 auto; }
    #offres h2 { margin: 0; font-family: ${COND}; font-weight: 400; font-size: clamp(40px, 5vw, 72px); line-height: 1; text-transform: uppercase; color: ${NOIR}; }
    #offres .tp-filtres { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px; } #offres .tp-filtres span { padding: 8px 14px; border-radius: 999px; border: 1.5px solid ${NOIR}; font-size: 13.5px; font-weight: 600; } #offres .tp-filtres span:first-child { background: ${NOIR}; color: ${JAUNE}; }
    #offres .tp-l { margin-top: 30px; border-top: 1.5px solid ${NOIR}; }
    #offres .tp-offre { display: grid; grid-template-columns: auto 1.3fr 1.1fr auto auto; gap: 18px; align-items: center; padding: 20px 4px; border-bottom: 1px solid #E5E5DC; }
    #offres .tp-logo { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; font-weight: 700; } #offres .tp-offre b { display: block; font-size: 17px; } #offres .tp-offre small { font-size: 13.5px; color: ${DOUX}; } #offres .tp-offre em { font-style: normal; font-size: 14px; font-weight: 600; }
    #offres .tp-offre::after { content: "Postuler →"; padding: 9px 16px; border-radius: 999px; background: ${JAUNE}; font-size: 13.5px; font-weight: 600; }
    #offres .tp-offre > div { display: contents; }
    @media (max-width: 767px) { #offres .tp-offre { grid-template-columns: auto 1fr; } #offres .tp-offre::after { grid-column: 2; justify-self: start; } }
  </style>
  <div class="tp-in"><h2 id="offres-h">Les offres du moment</h2>
    <div class="tp-filtres"><span>Toutes</span><span>Tech</span><span>Restauration</span><span>Commerce</span><span>Industrie</span></div>
    <div class="tp-l">${OFFRES.map((o) => carte(o)).join("")}</div>
  </div>
</section>` },
  { id: "entreprises", html: `<section id="entreprises" class="section s-clair tp-en" aria-labelledby="entreprises-h">
  <style>
    #entreprises { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${NOIR} !important; color: #fff; font-family: ${F}; }
    #entreprises .tp-in { max-width: 1120px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 6vw, 90px); align-items: center; }
    #entreprises h2 { margin: 0; font-family: ${COND}; font-weight: 400; font-size: clamp(40px, 5vw, 72px); line-height: 1; text-transform: uppercase; color: ${JAUNE}; }
    #entreprises p { margin: 18px 0 0; font-size: 16px; line-height: 1.6; color: rgb(255 255 255 / .75); }
    #entreprises dl { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 0; } #entreprises dl div { padding: 24px; border-radius: 18px; background: rgb(255 255 255 / .06); }
    #entreprises dt { font-family: ${COND}; font-size: 54px; line-height: 1; color: ${JAUNE}; } #entreprises dd { margin: 8px 0 0; font-size: 14px; color: rgb(255 255 255 / .7); }
    #entreprises .tp-btn { display: inline-flex; margin-top: 26px; padding: 13px 22px; border-radius: 999px; background: ${JAUNE}; color: ${NOIR}; font-size: 14px; font-weight: 600; text-decoration: none; }
    @media (max-width: 899px) { #entreprises .tp-in { grid-template-columns: 1fr; } }
  </style>
  <div class="tp-in">
    <div><h2 id="entreprises-h">Vous recrutez ?</h2><p>Publiez une offre en cinq minutes. Nous présélectionnons les candidatures et vous n'êtes facturé qu'à l'embauche.</p><a class="tp-btn" href="#contact">Publier une offre</a></div>
    <dl><div><dt>3 400</dt><dd>offres en ligne</dd></div><div><dt>9 jours</dt><dd>pour un premier entretien</dd></div><div><dt>620</dt><dd>entreprises partenaires</dd></div><div><dt>4,8/5</dt><dd>note des candidats</dd></div></dl>
  </div>
</section>` },
  { id: "faq", html: faq({ id: "tp", fond: JAUNE, texte: NOIR, doux: DOUX, trait: "#DAD65A", accent: NOIR, police: COND, graisse: 400, titre: "QUESTIONS", sous: "Un conseiller vous répond du lundi au vendredi.",
    questions: [["Est-ce gratuit pour les candidats ?", "Oui, toujours : créer un profil, postuler et échanger avec un conseiller ne coûte rien."], ["Les offres sont-elles vérifiées ?", "Chaque offre est relue par notre équipe avant d'être publiée, et retirée dès qu'elle est pourvue."], ["Combien paie une entreprise ?", "Rien à la publication : des honoraires seulement si vous embauchez grâce à Tremplin."]] }) },
  { id: "contact", html: `<footer class="footer closing tp-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { overflow: hidden; padding: clamp(80px, 9vw, 120px) 24px 0 !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #contact .tp-in { max-width: 1320px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 24px; }
    #contact h2 { margin: 0; font-family: ${COND}; font-weight: 400; font-size: clamp(40px, 5vw, 72px); line-height: 1; text-transform: uppercase; color: ${NOIR}; }
    #contact .tp-btn { display: inline-flex; align-items: center; gap: 12px; padding: 6px 6px 6px 20px; border-radius: 999px; background: ${NOIR}; color: ${JAUNE}; font-size: 14px; font-weight: 600; text-decoration: none; } #contact .tp-btn i { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: ${JAUNE}; color: ${NOIR}; font-style: normal; }
    #contact .tp-bas { display: flex; justify-content: space-between; max-width: 1320px; margin: 50px auto 0; padding: 18px 0; border-top: 1px solid #E5E5DC; font-size: 13px; color: ${DOUX}; }
    #contact .tp-nom { display: block; max-width: 1320px; margin: 0 auto; font-weight: 700; font-size: clamp(90px, 20vw, 300px); line-height: .78; letter-spacing: -.07em; color: ${JAUNE}; white-space: nowrap; }
  </style>
  <div class="tp-in"><h2 id="contact-h">Prêt à sauter ?</h2><a class="tp-btn" href="#offres">Voir les offres <i>→</i></a></div>
  <div class="tp-bas"><span>© Tremplin</span><span>Candidats · Entreprises · Questions</span></div>
  <span class="tp-nom" aria-hidden="true">Tremplin</span>
</footer>` },
];
export const journal = ["Plan : hero (nom géant, pastilles, offres qui flottent), offres, entreprises, faq, contact — sans photo"];
