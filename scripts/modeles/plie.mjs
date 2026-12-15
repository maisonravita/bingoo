// Modèle « Plié » (4 déc. 2026, maquette de Jean : Odette, école de danse) : école de danse, studio, cours collectifs.
// Premier écran plein cadre au ciel de fin de journée (dégradés et halos en CSS, aucune photo), très grand titre blanc,
// boutons en pilule ; disciplines, planning de la semaine, professeurs, tarifs.
import { faq } from "./_nu.mjs";
export const nom = "Plié";
export const slugBase = "plie";
export const metier = "École de danse, studio, cours collectifs";
const F = '"Manrope", "Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700&display=swap");';
const ENCRE = "#1E1C1A", SABLE = "#F3EDE6", DOUX = "#6F675F", CUIVRE = "#C7764B";
export const design = {
  mode: "light", style: "Sable et crépuscule", source: "bibliotheque",
  polices: { titres: "Manrope", texte: "Manrope" },
  couleurs: { background: SABLE, foreground: ENCRE, primary: ENCRE, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EAE2D8", border: "#E0D6CA", muted_foreground: DOUX, accent: CUIVRE, secondary: "#FFFFFF", ring: ENCRE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Disciplines", ancre: "disciplines" }, { mot: "Planning", ancre: "planning" }, { mot: "Professeurs", ancre: "professeurs" }, { mot: "Tarifs", ancre: "tarifs" }];
const PIL = `display:inline-flex;align-items:center;gap:10px;padding:13px 22px;border-radius:999px;font-family:${F};font-size:14.5px;font-weight:600;text-decoration:none;white-space:nowrap`;
const DISC = [["Classique", "Barre, pointes et port de bras, dès 4 ans.", "linear-gradient(160deg,#F6D9C5,#D9906A)"], ["Contemporain", "Le sol, le souffle, l'élan : danser avec tout le corps.", "linear-gradient(160deg,#D9D4EE,#8B7FC2)"], ["Jazz", "Du rythme, de l'énergie et des chorégraphies de scène.", "linear-gradient(160deg,#F3E3B5,#D7A53A)"], ["Hip-hop", "Bases, groove et battles amicales, ados et adultes.", "linear-gradient(160deg,#C9E3DA,#4E9A86)"]];
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const COURS = [["17h30", ["Classique 4-6 ans", "Jazz ados", "Classique 7-10 ans", "Contemporain", "Hip-hop ados", "Éveil 3-4 ans"]], ["19h00", ["Contemporain adultes", "Classique adultes", "Hip-hop adultes", "Jazz adultes", "Atelier chorégraphie", "Stage du mois"]]];

export const sections = [
  { id: "nav", html: `<header class="nav pl-nav">
  <style>
    header.pl-nav { position: absolute !important; top: 18px !important; left: 18px !important; right: 18px !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }
    header.pl-nav .nav__bar { max-width: 1280px !important; min-height: 68px !important; padding-inline: clamp(18px, 3vw, 44px) !important; }
    header.pl-nav .nav__logo { display: inline-flex; align-items: center; gap: 10px; color: #fff !important; font-family: ${F}; font-weight: 600; font-size: 19px; letter-spacing: -.02em; text-decoration: none; } header.pl-nav .nav__logo i { width: 9px; height: 9px; border-radius: 50%; background: #fff; }
    header.pl-nav .nav__link { color: #fff !important; font-family: ${F}; font-size: 14px; opacity: .92; }
    header.pl-nav .pl-cta { ${PIL}; background: #fff; color: ${ENCRE} !important; padding: 10px 18px; font-size: 13.5px; }
    header.pl-nav .nav__toggle { color: #fff !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><i></i>Plié</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#disciplines">Disciplines</a></div><div class="nav__item"><a class="nav__link" href="#planning">Planning</a></div><div class="nav__item"><a class="nav__link" href="#professeurs">Professeurs</a></div><div class="nav__item"><a class="nav__link" href="#tarifs">Tarifs</a></div><div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div></nav>
    <div class="nav__actions"><a class="pl-cta" href="#contact">Cours d'essai offert ↗</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif pl-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { padding: 18px !important; min-height: 0 !important; background: ${SABLE} !important; font-family: ${F}; }
    #hero .pl-ciel { position: relative; overflow: hidden; isolation: isolate; display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: min(92vh, 860px); padding: 140px 24px 90px; border-radius: 26px; text-align: center; color: #fff;
      background: linear-gradient(180deg, #2F3646 0%, #59586A 30%, #A5837A 58%, #E2A57A 78%, #F1C79A 100%); }
    #hero .pl-ciel::before { content: ""; position: absolute; inset: 0; z-index: -1; background: radial-gradient(ellipse 40% 22% at 50% 92%, rgb(255 226 180 / .9), transparent 70%), radial-gradient(ellipse 22% 30% at 18% 64%, rgb(255 210 180 / .35), transparent 70%), radial-gradient(ellipse 22% 30% at 84% 58%, rgb(255 200 170 / .3), transparent 70%); }
    #hero .pl-ciel::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 22%; z-index: -1; background: linear-gradient(180deg, transparent, rgb(60 40 40 / .35)); }
    #hero .pl-arc { position: absolute; z-index: -1; border-radius: 50%; border: 1px solid rgb(255 255 255 / .22); }
    #hero .pl-a1 { width: 70vw; max-width: 980px; aspect-ratio: 1; left: 50%; top: 62%; translate: -50% 0; } #hero .pl-a2 { width: 52vw; max-width: 720px; aspect-ratio: 1; left: 50%; top: 70%; translate: -50% 0; }
    #hero .pl-sur { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .22em; text-transform: uppercase; color: rgb(255 255 255 / .88); }
    #hero h1 { margin: 22px 0 0; font-family: ${F}; font-weight: 400; font-size: clamp(56px, 10vw, 150px); line-height: .9; letter-spacing: -.055em; color: #fff; text-shadow: 0 4px 40px rgb(40 30 40 / .25); }
    #hero p.pl-texte { margin: 26px auto 0; max-width: 470px; font-size: 17px; line-height: 1.55; color: rgb(255 255 255 / .92); }
    #hero .pl-actions { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 32px; }
    #hero .pl-b1 { ${PIL}; background: #fff; color: ${ENCRE}; } #hero .pl-b2 { ${PIL}; background: ${ENCRE}; color: #fff; }
  </style>
  <div class="pl-ciel">
    <span class="pl-arc pl-a1" aria-hidden="true"></span><span class="pl-arc pl-a2" aria-hidden="true"></span>
    <p class="pl-sur">École de danse Plié · Lyon</p>
    <h1>Apprendre à<br>danser librement.</h1>
    <p class="pl-texte">Classique, contemporain, jazz et hip-hop, à tout âge : du premier plié jusqu'au gala de fin d'année.</p>
    <div class="pl-actions"><a class="pl-b1" href="#contact">Réserver un cours d'essai ↗</a><a class="pl-b2" href="#planning">Voir le planning</a></div>
  </div>
</section>` },
  { id: "disciplines", html: `<section id="disciplines" class="section pl-di" aria-labelledby="disciplines-h">
  <style>
    #disciplines { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${SABLE} !important; color: ${ENCRE}; font-family: ${F}; }
    #disciplines .pl-in { max-width: 1240px; margin: 0 auto; }
    #disciplines .pl-tete { display: flex; justify-content: space-between; align-items: flex-end; gap: 30px; flex-wrap: wrap; }
    #disciplines h2 { margin: 0; max-width: 14ch; font-family: ${F}; font-size: clamp(34px, 4.6vw, 64px); font-weight: 400; line-height: 1; letter-spacing: -.05em; color: ${ENCRE}; } #disciplines .pl-tete p { margin: 0; max-width: 360px; color: ${DOUX}; line-height: 1.6; }
    #disciplines .pl-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 48px; }
    #disciplines article { display: flex; flex-direction: column; justify-content: space-between; min-height: 330px; padding: 24px; border-radius: 22px; color: ${ENCRE}; }
    #disciplines article span { font-size: 13px; font-weight: 600; letter-spacing: .1em; } #disciplines h3 { margin: 0 0 8px; font-size: 26px; font-weight: 500; letter-spacing: -.035em; color: ${ENCRE}; } #disciplines article p { margin: 0; font-size: 14.5px; line-height: 1.5; color: rgb(30 28 26 / .78); }
    @media (max-width: 999px) { #disciplines .pl-g { grid-template-columns: 1fr 1fr; } } @media (max-width: 599px) { #disciplines .pl-g { grid-template-columns: 1fr; } #disciplines article { min-height: 220px; } }
  </style>
  <div class="pl-in">
    <div class="pl-tete"><h2 id="disciplines-h">Quatre façons de danser</h2><p>Des cours par âge et par niveau, avec des professeurs diplômés d'État et un gala chaque juin.</p></div>
    <div class="pl-g">${DISC.map(([t, p, g], i) => `<article style="background:${g}"><span>0${i + 1}</span><div><h3>${t}</h3><p>${p}</p></div></article>`).join("")}</div>
  </div>
</section>` },
  { id: "planning", html: `<section id="planning" class="section pl-pl" aria-labelledby="planning-h">
  <style>
    #planning { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; color: ${ENCRE}; font-family: ${F}; }
    #planning .pl-in { max-width: 1240px; margin: 0 auto; }
    #planning h2 { margin: 0; font-family: ${F}; font-size: clamp(34px, 4.6vw, 64px); font-weight: 400; letter-spacing: -.05em; color: ${ENCRE}; }
    #planning .pl-t { overflow-x: auto; margin-top: 40px; }
    #planning table { width: 100%; min-width: 760px; border-collapse: separate; border-spacing: 8px; font-size: 14px; }
    #planning th { padding: 10px; text-align: left; font-weight: 600; color: ${DOUX}; } #planning td { padding: 16px; border-radius: 14px; background: ${SABLE}; vertical-align: top; }
    #planning td.pl-h { background: transparent; font-weight: 700; font-size: 16px; padding-left: 0; } #planning td b { display: block; font-weight: 600; } #planning td small { color: ${DOUX}; }
  </style>
  <div class="pl-in"><h2 id="planning-h">Le planning de la semaine</h2>
    <div class="pl-t"><table><thead><tr><th></th>${JOURS.map((j) => `<th>${j}</th>`).join("")}</tr></thead><tbody>${COURS.map(([h, l]) => `<tr><td class="pl-h">${h}</td>${l.map((c) => `<td><b>${c}</b><small>1 h · studio ${c.length % 2 ? "A" : "B"}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div>
  </div>
</section>` },
  { id: "professeurs", html: `<section id="professeurs" class="section pl-pr" aria-labelledby="professeurs-h">
  <style>
    #professeurs { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${SABLE} !important; color: ${ENCRE}; font-family: ${F}; }
    #professeurs .pl-in { max-width: 1240px; margin: 0 auto; }
    #professeurs h2 { margin: 0; font-family: ${F}; font-size: clamp(34px, 4.6vw, 64px); font-weight: 400; letter-spacing: -.05em; color: ${ENCRE}; }
    #professeurs .pl-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 40px; }
    #professeurs article { padding: 26px; border-radius: 22px; background: #fff; }
    #professeurs .pl-ini { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; font-size: 22px; font-weight: 600; color: ${ENCRE}; }
    #professeurs h3 { margin: 20px 0 4px; font-size: 20px; font-weight: 600; letter-spacing: -.02em; color: ${ENCRE}; } #professeurs article p { margin: 0; font-size: 14.5px; line-height: 1.55; color: ${DOUX}; }
    @media (max-width: 899px) { #professeurs .pl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="pl-in"><h2 id="professeurs-h">Les professeurs</h2>
    <div class="pl-g">
      <article><span class="pl-ini" style="background:linear-gradient(160deg,#F6D9C5,#D9906A)">CM</span><h3>Claire Morin</h3><p>Classique et pointes. Ancienne soliste, diplômée d'État depuis 2009.</p></article>
      <article><span class="pl-ini" style="background:linear-gradient(160deg,#D9D4EE,#8B7FC2)">YB</span><h3>Yanis Belkacem</h3><p>Contemporain et atelier chorégraphie. Il a dansé dans quatre compagnies.</p></article>
      <article><span class="pl-ini" style="background:linear-gradient(160deg,#C9E3DA,#4E9A86)">JL</span><h3>Jade Lefèvre</h3><p>Jazz et hip-hop. Championne régionale, elle prépare aussi le gala.</p></article>
    </div>
  </div>
</section>` },
  { id: "tarifs", html: `<section id="tarifs" class="section pl-ta" aria-labelledby="tarifs-h">
  <style>
    #tarifs { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; color: ${ENCRE}; font-family: ${F}; }
    #tarifs .pl-in { max-width: 1240px; margin: 0 auto; }
    #tarifs h2 { margin: 0; font-family: ${F}; font-size: clamp(34px, 4.6vw, 64px); font-weight: 400; letter-spacing: -.05em; color: ${ENCRE}; }
    #tarifs .pl-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 40px; }
    #tarifs article { display: flex; flex-direction: column; padding: 28px; border-radius: 22px; background: ${SABLE}; } #tarifs article.pl-top { background: ${ENCRE}; color: #fff; }
    #tarifs h3 { margin: 0; font-size: 16px; font-weight: 600; color: inherit; } #tarifs .pl-p { margin: 16px 0 0; font-size: 46px; font-weight: 400; letter-spacing: -.05em; } #tarifs .pl-p small { font-size: 15px; opacity: .65; }
    #tarifs ul { margin: 18px 0 26px; padding: 0; list-style: none; font-size: 14.5px; line-height: 2; } #tarifs li::before { content: "— "; opacity: .5; }
    #tarifs a { ${PIL}; margin-top: auto; justify-content: center; background: ${ENCRE}; color: #fff; } #tarifs .pl-top a { background: #fff; color: ${ENCRE}; }
    @media (max-width: 899px) { #tarifs .pl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="pl-in"><h2 id="tarifs-h">Tarifs de l'année</h2>
    <div class="pl-g">
      <article><h3>Cours d'essai</h3><p class="pl-p">Offert</p><ul><li>Une séance au choix</li><li>Prêt de tenue possible</li></ul><a href="#contact">Réserver</a></article>
      <article class="pl-top"><h3>Un cours par semaine</h3><p class="pl-p">39 € <small>/ mois</small></p><ul><li>Septembre à juin</li><li>Gala de fin d'année inclus</li></ul><a href="#contact">S'inscrire</a></article>
      <article><h3>Cours illimités</h3><p class="pl-p">69 € <small>/ mois</small></p><ul><li>Toutes les disciplines</li><li>Stages à prix réduit</li></ul><a href="#contact">S'inscrire</a></article>
    </div>
  </div>
</section>` },
  { id: "faq", html: faq({ id: "pl", fond: SABLE, texte: ENCRE, doux: DOUX, trait: "#E0D6CA", accent: CUIVRE, police: F, graisse: 400, titre: "Questions fréquentes", sous: "Le secrétariat répond du lundi au samedi, de 14 h à 19 h.",
    questions: [["À partir de quel âge ?", "L'éveil commence à 3 ans. Il n'y a pas d'âge maximum : nos cours adultes accueillent tous les niveaux."], ["Faut-il une tenue particulière ?", "Une tenue souple suffit pour l'essai. Nous vous conseillons ensuite selon la discipline."], ["Peut-on s'inscrire en cours d'année ?", "Oui, s'il reste des places. Le tarif est alors calculé au prorata."]] }) },
  { id: "contact", html: `<footer class="footer closing pl-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 18px !important; background: ${SABLE} !important; font-family: ${F}; }
    #contact .pl-bloc { padding: clamp(70px, 8vw, 110px) 24px 30px; border-radius: 26px; text-align: center; color: #fff; background: linear-gradient(180deg, #2F3646, #7D6A70 60%, #D69B76); }
    #contact h2 { margin: 0 auto; max-width: 14ch; font-family: ${F}; font-size: clamp(42px, 6vw, 90px); font-weight: 400; line-height: .95; letter-spacing: -.055em; color: #fff; }
    #contact p { margin: 20px auto 0; max-width: 420px; color: rgb(255 255 255 / .86); }
    #contact .pl-b1 { ${PIL}; margin-top: 30px; background: #fff; color: ${ENCRE}; }
    #contact .pl-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; max-width: 1240px; margin: clamp(70px, 8vw, 100px) auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .22); font-size: 13px; color: rgb(255 255 255 / .75); }
    #contact .pl-bas a { color: #fff; margin-left: 18px; text-decoration: none; }
  </style>
  <div class="pl-bloc">
    <h2 id="contact-h">Le premier pas est offert.</h2>
    <p>Choisissez un cours, venez essayer : on vous accueille dix minutes avant pour faire connaissance.</p>
    <a class="pl-b1" href="#contact">Réserver mon cours d'essai ↗</a>
    <div class="pl-bas"><span>© École de danse Plié</span><span><a href="#disciplines">Disciplines</a><a href="#planning">Planning</a><a href="#tarifs">Tarifs</a></span></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (ciel de crépuscule en CSS), disciplines, planning, professeurs, tarifs, faq, contact — sans photo"];
