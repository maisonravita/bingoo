// Modèle « Fresque » (4 déc. 2026, maquettes de Jean : Soren et Aurelle) : designer, directeur artistique, freelance
// créatif. Nom géant orange sur toute la largeur, ordinateur dessiné en CSS posé dessus, philosophie en grand texte,
// chiffres en cases grises, études de cas en interfaces dessinées (aucune photo), pied de page noir au nom estompé.
import { menu } from "./_nu.mjs";
export const nom = "Fresque";
export const slugBase = "fresque";
export const metier = "Designer, directeur artistique, freelance créatif";
const F = '"Inter Tight", "Inter", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400&display=swap");';
const ORANGE = "#FF5A36", NOIR = "#161616", GRIS = "#8A8A8A";
export const design = {
  mode: "light", style: "Blanc et orange vif", source: "bibliotheque",
  polices: { titres: "Inter Tight", texte: "Inter Tight" },
  couleurs: { background: "#FFFFFF", foreground: NOIR, primary: ORANGE, on_primary: "#FFFFFF", card: "#F2F2F2", muted: "#F2F2F2", border: "#E6E6E6", muted_foreground: "#6B6B6B", accent: ORANGE, secondary: "#F2F2F2", ring: ORANGE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Philosophie", ancre: "philosophie" }, { mot: "Projets", ancre: "projets" }, { mot: "Chiffres", ancre: "chiffres" }, { mot: "Contact", ancre: "contact" }];
const LOSANGE = `<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 10 5 5 10 0 5Z" fill="currentColor"/></svg>`;
const lignesCode = ["#7DD3FC 40%", "#F9A8D4 62%", "#A7F3D0 30%", "#FDE68A 55%", "#C4B5FD 46%", "#7DD3FC 70%", "#F9A8D4 25%", "#A7F3D0 50%"].map((x) => { const [c, w] = x.split(" "); return `<i style="width:${w};background:${c}"></i>`; }).join("");
// Écrans d'études de cas, dessinés en HTML (aucune image)
const CAS = [
  ["Sonora · appli d'écoute", "#2A2A2A", `<div class="fr-ui fr-sombre"><div class="fr-ui-bar"></div><div class="fr-vign">${["#F59E0B", "#EC4899", "#8B5CF6", "#10B981"].map((c) => `<i style="background:linear-gradient(160deg,${c},#111)"></i>`).join("")}</div>${[70, 55, 80, 45].map((w) => `<p><b></b><span style="width:${w}%"></span></p>`).join("")}</div>`],
  ["Cabane · tableau de bord", "#3A3A3A", `<div class="fr-ui fr-clair"><div class="fr-ui-bar"></div><h4>Bonjour, Inès</h4><div class="fr-cases">${["#FEE2E2", "#E0F2FE", "#DCFCE7", "#FEF3C7"].map((c) => `<i style="background:${c}"></i>`).join("")}</div>${[85, 60, 72].map((w) => `<p><b style="background:${ORANGE}"></b><span style="width:${w}%"></span></p>`).join("")}</div>`],
  ["Vita · suivi santé", "#4A4A4A", `<div class="fr-tel"><h4>Aujourd'hui</h4><span class="fr-jauge"><b>1 500</b></span><div class="fr-cases">${["#FFEDD5", "#E0E7FF", "#DCFCE7"].map((c) => `<i style="background:${c}"></i>`).join("")}</div></div>`],
  ["Scène · billetterie", "#222", `<div class="fr-ui fr-sombre"><div class="fr-ui-bar"></div><div class="fr-banniere"><b>Tournée 2027</b></div>${[90, 80, 86, 74, 82].map((w) => `<p><b></b><span style="width:${w}%"></span></p>`).join("")}</div>`],
];

export const sections = [
  { id: "nav", html: menu({ id: "fr", logo: `<span style="display:inline-flex;gap:6px;color:${ORANGE}">${LOSANGE}${LOSANGE}</span><span>nora vidal</span>`,
    liens: [["Philosophie", "philosophie"], ["Projets", "projets"], ["Chiffres", "chiffres"], ["Contact", "contact"]], cta: ["Travaillons ensemble", "contact"], fond: "#fff", texte: NOIR, ctaFond: ORANGE, ctaTexte: "#fff", police: F }) },
  { id: "hero", html: `<section id="hero" class="hero fr-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; padding: clamp(110px, 11vw, 140px) 24px clamp(60px, 7vw, 90px) !important; min-height: 0 !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #hero .fr-in { position: relative; max-width: 1240px; margin: 0 auto; }
    #hero h1 { margin: 0; font-family: ${F}; font-weight: 600; font-size: clamp(30px, 3.6vw, 50px); line-height: 1.05; letter-spacing: -.04em; color: ${NOIR}; } #hero h1 span { display: block; color: ${GRIS}; }
    #hero .fr-nom { display: block; margin: clamp(4px, 1vw, 12px) 0 0 -0.04em; font-family: ${F}; font-weight: 800; font-size: clamp(110px, 25vw, 360px); line-height: .8; letter-spacing: -.075em; color: ${ORANGE}; white-space: nowrap; }
    #hero .fr-pc { position: absolute; right: 5%; bottom: 9%; width: clamp(240px, 32vw, 440px); transform: rotate(-8deg); filter: drop-shadow(0 30px 40px rgb(0 0 0 / .28)); }
    #hero .fr-ecran { aspect-ratio: 16 / 10; padding: 6%; border-radius: 12px 12px 4px 4px; background: #0F1115; border: 6px solid #2B2D33; display: flex; flex-direction: column; gap: 9%; }
    #hero .fr-ecran i { display: block; height: 6%; border-radius: 4px; opacity: .85; } #hero .fr-ecran i:nth-child(2n) { margin-left: 8%; }
    #hero .fr-socle { height: 14px; margin: 0 -7%; border-radius: 0 0 14px 14px; background: linear-gradient(#C9CBD1, #8E9097); }
    #hero .fr-bas { display: flex; justify-content: space-between; align-items: flex-end; gap: 30px; margin-top: clamp(28px, 4vw, 50px); }
    #hero .fr-bas p { margin: 0; max-width: 340px; font-size: 15px; line-height: 1.55; color: #4A4A4A; }
    #hero .fr-lien { display: inline-flex; align-items: center; gap: 10px; margin-top: 22px; color: ${NOIR}; font-size: 14px; font-weight: 600; text-decoration: none; } #hero .fr-lien b { color: ${ORANGE}; font-size: 18px; }
    @media (max-width: 767px) { #hero .fr-pc { position: relative; right: auto; bottom: auto; display: block; margin: 20px auto 0; } #hero .fr-bas { flex-direction: column; align-items: flex-start; } }
  </style>
  <div class="fr-in">
    <h1>Direction créative <span>pour fondateurs audacieux</span></h1>
    <span class="fr-nom" aria-hidden="true">nora</span>
    <div class="fr-pc" aria-hidden="true"><div class="fr-ecran">${lignesCode}</div><div class="fr-socle"></div></div>
    <div class="fr-bas"><div><p>J'aide les fondateurs et leurs équipes à créer des marques humaines, assumées et faciles à comprendre.</p><a class="fr-lien" href="#projets"><b>↳</b>Voir mes projets</a></div></div>
  </div>
</section>` },
  { id: "philosophie", html: `<section id="philosophie" class="section fr-ph" aria-labelledby="philosophie-h">
  <style>
    #philosophie { padding: clamp(80px, 9vw, 130px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #philosophie .fr-in { max-width: 1240px; margin: 0 auto; display: grid; align-items: start; grid-template-columns: 1fr 2fr; gap: clamp(30px, 5vw, 80px); }
    #philosophie .fr-sur { display: inline-flex; align-items: center; gap: 8px; margin: 6px 0 0; font-family: ${MONO}; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: ${NOIR}; }
    #philosophie h2 { margin: 0; font-family: ${F}; font-weight: 600; font-size: clamp(26px, 3vw, 42px); line-height: 1.18; letter-spacing: -.035em; color: ${NOIR}; }
    #philosophie h2 span { color: ${GRIS}; }
    #philosophie .fr-trois { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 56px; padding-top: 32px; border-top: 1px solid #E6E6E6; }
    #philosophie .fr-trois svg { width: 24px; height: 24px; color: ${ORANGE}; } #philosophie h3 { margin: 18px 0 6px; font-size: 16px; font-weight: 600; color: ${NOIR}; } #philosophie .fr-trois p { margin: 0; font-size: 13.5px; line-height: 1.55; color: #6B6B6B; }
    @media (max-width: 899px) { #philosophie .fr-in { grid-template-columns: 1fr; } #philosophie .fr-trois { grid-template-columns: 1fr; } }
  </style>
  <div class="fr-in">
    <p class="fr-sur"><span style="color:${ORANGE}">${LOSANGE}</span> Ma philosophie</p>
    <div>
      <h2 id="philosophie-h">Je conçois pour l'impact, surtout pour le commerce en ligne : mode, food, tech et sport. <span>Des marques qui attirent l'œil, donnent envie et durent.</span></h2>
      <div class="fr-trois">
        <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg><h3>Stratégie</h3><p>Positionnement, études utilisateurs, analyse du marché</p></div>
        <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><h3>Identité</h3><p>Systèmes visuels, logo, typographie</p></div>
        <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m8 6-6 6 6 6M16 6l6 6-6 6"/></svg><h3>Numérique</h3><p>Sites, interfaces d'applis, développement</p></div>
      </div>
    </div>
  </div>
</section>` },
  { id: "chiffres", html: `<section id="chiffres" class="section fr-ch" aria-label="En chiffres">
  <style>
    #chiffres { padding: 0 24px clamp(60px, 7vw, 100px) !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #chiffres .fr-g { max-width: 1240px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    #chiffres div div { padding: 26px 22px; background: #F2F2F2; } #chiffres b { display: block; font-size: clamp(34px, 3.6vw, 52px); font-weight: 500; letter-spacing: -.05em; } #chiffres span { display: block; margin-top: 24px; font-size: 13px; color: #555; }
    @media (max-width: 767px) { #chiffres .fr-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="fr-g"><div><b>10+</b><span>ans d'expérience</span></div><div><b>250+</b><span>projets livrés</span></div><div><b>98 %</b><span>de clients satisfaits</span></div><div><b>45+</b><span>partenaires créatifs</span></div></div>
</section>` },
  { id: "projets", html: `<section id="projets" class="section fr-pj" aria-labelledby="projets-h">
  <style>
    #projets { padding: clamp(40px, 5vw, 70px) 24px clamp(80px, 9vw, 130px) !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; }
    #projets .fr-in { max-width: 1240px; margin: 0 auto; }
    #projets .fr-tete { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 18px; border-bottom: 1px solid #E6E6E6; }
    #projets h2 { margin: 0; font-family: ${F}; font-size: clamp(30px, 3.4vw, 46px); font-weight: 600; letter-spacing: -.04em; color: ${NOIR}; } #projets .fr-tete span { font-family: ${MONO}; font-size: 12px; color: #6B6B6B; }
    #projets .fr-g { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 30px; }
    #projets figure { position: relative; margin: 0; display: grid; place-items: center; aspect-ratio: 16 / 11; border-radius: 6px; overflow: hidden; }
    #projets figure::before { content: ""; position: absolute; inset: 0; background: radial-gradient(ellipse at 30% 20%, rgb(255 255 255 / .14), transparent 60%), repeating-linear-gradient(90deg, rgb(255 255 255 / .03) 0 2px, transparent 2px 6px); }
    #projets figcaption { position: absolute; left: 16px; bottom: 14px; padding: 7px 12px; border-radius: 999px; background: rgb(255 255 255 / .92); font-size: 12.5px; font-weight: 500; color: ${NOIR}; }
    #projets .fr-ui { position: relative; width: 74%; aspect-ratio: 16 / 10; padding: 14px; border-radius: 8px; box-shadow: 0 30px 50px -24px rgb(0 0 0 / .7); }
    #projets .fr-sombre { background: #141518; } #projets .fr-clair { background: #fff; }
    #projets .fr-ui-bar { height: 8px; width: 30%; border-radius: 4px; background: rgb(127 127 127 / .35); margin-bottom: 12px; }
    #projets .fr-vign { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; } #projets .fr-vign i { aspect-ratio: 1; border-radius: 4px; }
    #projets .fr-ui p { display: flex; align-items: center; gap: 8px; margin: 7px 0 0; } #projets .fr-ui p b { width: 12px; height: 12px; border-radius: 3px; background: #444; } #projets .fr-ui p span { height: 5px; border-radius: 3px; background: rgb(127 127 127 / .35); }
    #projets h4 { margin: 0 0 10px; font-size: 13px; font-weight: 600; color: ${NOIR}; }
    #projets .fr-cases { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 8px; } #projets .fr-cases i { height: 34px; border-radius: 6px; }
    #projets .fr-tel { position: relative; width: 34%; aspect-ratio: 9 / 18; padding: 14px 10px; border-radius: 20px; background: #fff; border: 5px solid #1b1b1b; box-shadow: 0 30px 50px -24px rgb(0 0 0 / .7); }
    #projets .fr-tel .fr-cases { grid-template-columns: 1fr; } #projets .fr-tel .fr-cases i { height: 22px; }
    #projets .fr-jauge { display: grid; place-items: center; width: 70%; aspect-ratio: 1; margin: 6px auto 12px; border-radius: 50%; background: conic-gradient(${ORANGE} 0 68%, #E0E7FF 68%); } #projets .fr-jauge b { display: grid; place-items: center; width: 76%; aspect-ratio: 1; border-radius: 50%; background: #fff; font-size: 12px; color: ${NOIR}; }
    #projets .fr-banniere { height: 32%; margin-bottom: 8px; border-radius: 6px; padding: 10px; background: linear-gradient(120deg, #5B21B6, #DB2777); } #projets .fr-banniere b { color: #fff; font-size: 14px; }
    @media (max-width: 767px) { #projets .fr-g { grid-template-columns: 1fr; } }
  </style>
  <div class="fr-in">
    <div class="fr-tete"><h2 id="projets-h">Études de cas</h2><span>(2023 — 2026)</span></div>
    <div class="fr-g">${CAS.map(([t, fond, ui]) => `<figure style="background:${fond}">${ui}<figcaption>${t}</figcaption></figure>`).join("")}</div>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing fr-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { position: relative; overflow: hidden; padding: clamp(80px, 9vw, 120px) 24px 30px !important; background: ${NOIR} !important; color: #fff; font-family: ${F}; }
    #contact .fr-in { max-width: 1240px; margin: 0 auto; }
    #contact .fr-haut { display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 30px; }
    #contact h2 { margin: 0; font-family: ${F}; font-size: clamp(34px, 4.4vw, 62px); font-weight: 600; line-height: 1; letter-spacing: -.045em; color: #fff; } #contact h2 span { color: ${ORANGE}; }
    #contact .fr-btn { display: inline-flex; margin-top: 28px; padding: 13px 22px; border-radius: 999px; background: ${ORANGE}; color: #fff; font-size: 14px; font-weight: 600; text-decoration: none; }
    #contact .fr-col small { display: block; margin-bottom: 14px; font-family: ${MONO}; font-size: 11px; color: rgb(255 255 255 / .5); text-transform: uppercase; } #contact .fr-col a { display: block; margin: 6px 0; color: #fff; text-decoration: none; font-size: 15px; }
    #contact .fr-geant { display: block; margin-top: clamp(60px, 8vw, 110px); font-size: clamp(90px, 21vw, 300px); font-weight: 700; line-height: .78; letter-spacing: -.07em; text-transform: uppercase; background: linear-gradient(180deg, #5a5a5a, #161616 88%); -webkit-background-clip: text; background-clip: text; color: transparent; }
    #contact .fr-bas { display: flex; justify-content: space-between; align-items: center; margin-top: 20px; font-size: 13px; color: rgb(255 255 255 / .55); }
    #contact .fr-haut-lien { display: inline-flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; } #contact .fr-haut-lien b { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: ${ORANGE}; }
    @media (max-width: 767px) { #contact .fr-haut { grid-template-columns: 1fr; } }
  </style>
  <div class="fr-in">
    <div class="fr-haut">
      <div><h2 id="contact-h">Un projet qui mérite <span>d'être vu ?</span></h2><a class="fr-btn" href="#contact">Écrire à Nora →</a></div>
      <div class="fr-col"><small>Liens</small><a href="#philosophie">Philosophie</a><a href="#projets">Projets</a><a href="#chiffres">Chiffres</a></div>
      <div class="fr-col"><small>Réseaux</small><a href="#contact">Instagram</a><a href="#contact">LinkedIn</a><a href="#contact">Behance</a></div>
    </div>
    <span class="fr-geant" aria-hidden="true">nora</span>
    <div class="fr-bas"><span>© Nora Vidal, direction créative</span><a class="fr-haut-lien" href="#hero">Haut de page <b>↑</b></a></div>
  </div>
</footer>` },
];
export const journal = ["Plan : hero (nom géant, ordinateur en CSS), philosophie, chiffres, études de cas (interfaces dessinées), contact — sans photo"];
