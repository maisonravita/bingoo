// Modèle « Plume » (1er déc. 2026) : blog perso, simple et chaleureux. Une colonne de lecture, présentation de l'autrice
// (photo de carnet, pas de visage), derniers billets en liste avec date et extrait, « à propos », lettre.
export const nom = "Plume";
export const slugBase = "plume";
export const metier = "Blog personnel, journal en ligne";
export const design = {
  mode: "light", style: "Papier chaud", source: "bibliotheque",
  polices: { titres: "Fraunces", texte: "Source Serif 4" },
  couleurs: { background: "#FBF6EE", foreground: "#2B2520", primary: "#B4532A", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F2E9DB", border: "#E8DCC8", muted_foreground: "#6E6259", accent: "#B4532A", secondary: "#F2E9DB" },
};
const P = "warm cozy photography, soft window light, film look, no text, no logo, no watermark, no face";
export const images = [
  { id: "IMG_1", pour: "hero", taille: "portrait_4_3", prompt: `An open paper notebook with handwriting, a fountain pen and a cup of tea on a linen tablecloth, warm morning light, ${P}.` },
  { id: "IMG_2", pour: "apropos", taille: "portrait_4_3", prompt: `A person seen from behind walking on a country path at golden hour with a canvas bag, ${P}.` },
];
export const nav = [{ mot: "Billets", ancre: "billets" }, { mot: "À propos", ancre: "apropos" }, { mot: "Lettre", ancre: "contact" }];
const T = `"Fraunces", serif`, C = "#B4532A";
const billet = (date, cat, titre, extrait) => `<li><time>${date}</time><div><span>${cat}</span><a href="#billets">${titre}</a><p>${extrait}</p></div></li>`;
export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Source+Serif+4:wght@400;500&display=swap");
    header.nav { background: #FBF6EE !important; border: 0 !important; } header.nav .nav__logo { font-family: ${T}; font-size: 24px; font-style: italic; color: #2B2520 !important; text-decoration: none; }
    header.nav .nav__link { color: #2B2520 !important; font-size: 15px; } header.nav .nav__toggle { color: #2B2520; }
  </style>
  <div class="wrap nav__bar"><a class="nav__logo" href="#hero">Plume &amp; Café</a><nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#billets">Billets</a></div><div class="nav__item"><a class="nav__link" href="#apropos">À propos</a></div><div class="nav__item"><a class="nav__link" href="#contact">Lettre</a></div></nav><div class="nav__actions"></div><button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero pl-hero">
  <style>
    #hero { padding: clamp(110px, 11vw, 140px) 24px clamp(50px, 6vw, 70px) !important; background: #FBF6EE !important; min-height: 0 !important; }
    #hero .pl-g { display: grid; grid-template-columns: 1.2fr 1fr; gap: clamp(30px, 5vw, 70px); align-items: center; max-width: 1000px; margin: 0 auto; }
    #hero small { font-size: 15px; font-style: italic; color: ${C}; } #hero h1 { margin: 10px 0 0; font-family: ${T}; font-weight: 400; font-size: clamp(40px, 5vw, 62px); line-height: 1.05; color: #2B2520 !important; -webkit-text-fill-color: #2B2520; }
    #hero p { margin: 18px 0 0; max-width: 460px; font-size: 18px; line-height: 1.65; color: #4A3F37 !important; } #hero .pl-go { display: inline-block; margin-top: 24px; border-bottom: 2px solid ${C}; font-size: 16px; color: #2B2520; text-decoration: none; }
    #hero img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 200px 200px 16px 16px; }
    @media (max-width: 899px) { #hero .pl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="pl-g"><div><small>Bonjour, et bienvenue par ici</small><h1>Les petites choses qui font une belle journée.</h1><p>J'écris ici sur ce qui me fait du bien : les balades, les livres, la cuisine du dimanche et les questions que je me pose en chemin.</p><a class="pl-go" href="#billets">Lire les derniers billets</a></div><img src="IMG_1" alt="Un carnet ouvert et une tasse de thé"></div>
</section>` },
  { id: "billets", html: `<section id="billets" class="section" aria-labelledby="billets-h">
  <style>
    #billets { padding: clamp(50px, 6vw, 80px) 24px !important; background: #fff !important; }
    #billets .pl-in { max-width: 760px; margin: 0 auto; } #billets h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: 34px; color: #2B2520; }
    #billets ul { margin: 22px 0 0; padding: 0; list-style: none; } #billets li { display: grid; grid-template-columns: 120px 1fr; gap: 20px; padding: 22px 0; border-top: 1px solid #E8DCC8; }
    #billets time { font-size: 14px; font-style: italic; color: #6E6259; } #billets span { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: ${C}; }
    #billets li a { display: block; margin-top: 4px; font-family: ${T}; font-size: 23px; color: #2B2520; text-decoration: none; } #billets li p { margin: 6px 0 0; font-size: 16px; line-height: 1.6; color: #4A3F37; }
    @media (max-width: 640px) { #billets li { grid-template-columns: 1fr; gap: 4px; } }
  </style>
  <div class="pl-in"><h2 id="billets-h">Derniers billets</h2><ul>
    ${billet("28 novembre", "Carnet", "Ce que novembre m'a appris", "Ralentir n'est pas renoncer. Quelques notes prises un soir de pluie.")}
    ${billet("15 novembre", "Lectures", "Cinq livres pour les longues soirées", "Des histoires qui réchauffent, à lire sous un plaid.")}
    ${billet("2 novembre", "Cuisine", "La soupe du dimanche, ma recette", "Celle qui sent bon dans toute la maison, et qui se garde trois jours.")}
    ${billet("20 octobre", "Balades", "Une journée sans téléphone", "J'ai laissé mon téléphone à la maison. Voici ce qui s'est passé.")}
  </ul></div>
</section>` },
  { id: "apropos", html: `<section id="apropos" class="section" aria-labelledby="apropos-h">
  <style>
    #apropos { padding: clamp(50px, 6vw, 80px) 24px !important; background: #F2E9DB !important; }
    #apropos .pl-g { display: grid; grid-template-columns: 300px 1fr; gap: clamp(30px, 5vw, 60px); align-items: center; max-width: 900px; margin: 0 auto; }
    #apropos img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 16px; } #apropos h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: 34px; color: #2B2520; }
    #apropos p { margin: 14px 0 0; font-size: 17px; line-height: 1.7; color: #4A3F37; } #apropos .pl-sig { font-family: ${T}; font-style: italic; font-size: 22px; color: ${C}; }
    @media (max-width: 760px) { #apropos .pl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="pl-g"><img src="IMG_2" alt="Une balade sur un chemin de campagne"><div><h2 id="apropos-h">À propos</h2><p>J'ai ouvert ce carnet en ligne pour garder une trace de ce qui compte, et parce que vos messages me donnent envie de continuer. Ici, pas de conseils parfaits : juste des essais, des doutes et beaucoup de tasses de thé.</p><p class="pl-sig">— Camille</p></div></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: #2B2520 !important; color: #FBF6EE; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 560px; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.6vw, 44px); line-height: 1.15; color: #FBF6EE; }
    #contact p { margin: 14px auto 0; max-width: 420px; font-size: 16px; line-height: 1.6; color: rgb(251 246 238 / .75); } #contact .pl-go { display: inline-block; margin-top: 24px; padding: 12px 24px; border-radius: 999px; background: ${C}; color: #fff; font-size: 14px; text-decoration: none; }
    #contact .pl-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 900px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(251 246 238 / .2); font-size: 12px; color: rgb(251 246 238 / .6); }
  </style>
  <h2 id="contact-h">Une lettre, un dimanche par mois.</h2><p>Les nouveaux billets et quelques mots en plus, rien que pour vous.</p><a class="pl-go" href="mailto:bonjour@plume-cafe.fr">Recevoir la lettre</a>
  <div class="pl-pied"><span>© Plume &amp; Café · modèle de la bibliothèque Bingoo!</span><span>bonjour@plume-cafe.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, billets, apropos, contact"];
