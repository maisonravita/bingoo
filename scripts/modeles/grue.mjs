// Modèle « Grue » (4 déc. 2026, maquette de Jean : Alloovium) : logiciel ou entreprise du BTP, suivi de chantier.
// Fond crème, page entre deux filets verticaux à repères, titre noir puis orange, grue et immeuble en construction
// dessinés au trait orange (SVG, aucune photo), étapes, chiffres, tarifs.
import { menu, faq, icone } from "./_nu.mjs";
export const nom = "Grue";
export const slugBase = "grue";
export const metier = "BTP, suivi de chantier, logiciel pour le bâtiment";
const F = '"Inter", system-ui, sans-serif';
const IMPORT = '@import url("https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap");';
const ORANGE = "#F26B21", NOIR = "#171717", CREME = "#FFF8F3", DOUX = "#6B625C";
export const design = {
  mode: "light", style: "Crème et orange chantier", source: "bibliotheque",
  polices: { titres: "Inter", texte: "Inter" },
  couleurs: { background: CREME, foreground: NOIR, primary: ORANGE, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#FBEDE3", border: "#EFE2D8", muted_foreground: DOUX, accent: ORANGE, secondary: "#FFFFFF", ring: ORANGE, on_accent: "#FFFFFF" },
};
export const images = [];
export const nav = [{ mot: "Comment ça marche", ancre: "etapes" }, { mot: "Fonctions", ancre: "fonctions" }, { mot: "Tarifs", ancre: "tarifs" }, { mot: "Questions", ancre: "faq" }];
const BTN = `display:inline-flex;align-items:center;gap:8px;padding:11px 22px;border-radius:999px;font-family:${F};font-size:15px;font-weight:500;text-decoration:none;white-space:nowrap`;
// Grue à tour et immeuble en construction, au trait (treillis en motifs SVG)
const S = ORANGE;
const treillisV = (x, y1, y2, l) => { let d = `M${x} ${y1}V${y2}M${x + l} ${y1}V${y2}`; for (let y = y1; y < y2; y += l) d += `M${x} ${y}L${x + l} ${y + l}M${x + l} ${y}L${x} ${y + l}M${x} ${y}H${x + l}`; return d; };
const treillisH = (x1, x2, y, h) => { let d = `M${x1} ${y}H${x2}M${x1} ${y + h}H${x2}`; for (let x = x1; x < x2; x += h) d += `M${x} ${y}L${x + h} ${y + h}M${x} ${y}V${y + h}`; return d; };
let immeuble = "";
for (let e = 0; e < 4; e++) { const y = 470 - e * 52; immeuble += `<rect x="520" y="${y}" width="420" height="8" fill="${S}"/>`; for (let c = 0; c < 7; c++) immeuble += `<rect x="${528 + c * 62}" y="${y + 8}" width="10" height="44" fill="${S}"/>`; immeuble += `<path d="M520 ${y + 22}H940" stroke="${S}" stroke-width="1.2" stroke-dasharray="3 5"/>`; }
for (let c = 0; c < 5; c++) immeuble += `<path d="M${560 + c * 80} 314V250M${566 + c * 80} 314V256M${572 + c * 80} 314V246" stroke="${S}" stroke-width="2"/>`;
const GRUE = `<svg class="gr-dessin" viewBox="0 0 1000 560" fill="none" aria-hidden="true">
  <path d="${treillisV(210, 120, 560, 26)}" stroke="${S}" stroke-width="1.6"/>
  <path d="${treillisH(60, 940, 96, 22)}" stroke="${S}" stroke-width="1.4"/>
  <rect x="40" y="86" width="90" height="44" fill="${S}"/><rect x="190" y="80" width="66" height="52" stroke="${S}" stroke-width="2"/><rect x="198" y="88" width="22" height="16" fill="${S}"/>
  <path d="M236 80 223 40M236 80l14-40M223 40h27M236 40 100 96M236 40l700 56" stroke="${S}" stroke-width="1.4"/>
  <path d="M640 118v120" stroke="${S}" stroke-width="1.4"/><path d="M628 238h24l-6 26h-12z" fill="${S}"/><path d="M640 264v18M612 282h56l-10 34h-36z" stroke="${S}" stroke-width="2"/>
  ${immeuble}
  <path d="M0 559H1000" stroke="${S}" stroke-width="2"/>
</svg>`;

export const sections = [
  { id: "nav", html: menu({ id: "gr", logo: `<svg width="28" height="22" viewBox="0 0 28 22" aria-hidden="true"><path d="M2 20 12 2h4l10 18h-6L14 9 8 20Z" fill="${NOIR}"/><path d="M5 15h18" stroke="${CREME}" stroke-width="2.4"/></svg>Grue`,
    liens: [["Comment ça marche", "etapes"], ["Fonctions", "fonctions"], ["Tarifs", "tarifs"], ["Questions", "faq"]], cta: ["Voir une démo", "contact"], fond: CREME, texte: NOIR, ctaFond: ORANGE, ctaTexte: "#fff", police: F, bordure: "#EFE2D8",
    ctaOmbre: "inset 0 1px 0 rgb(255 255 255 / .35), 0 6px 14px -6px rgb(242 107 33 / .7)" }) },
  { id: "hero", html: `<section id="hero" class="hero gr-hero">
  <style>
    ${IMPORT}
    h1, h2, h3 { hyphens: none !important; -webkit-hyphens: none !important; }
    #hero { position: relative; overflow: hidden; padding: clamp(110px, 11vw, 140px) 24px 0 !important; min-height: 0 !important; background: ${CREME} !important; color: ${NOIR}; text-align: center; font-family: ${F}; }
    #hero::before, #hero::after { content: ""; position: absolute; top: 0; bottom: 0; width: 1px; background: #EBDDD2; }
    #hero::before { left: max(24px, calc(50% - 560px)); } #hero::after { right: max(24px, calc(50% - 560px)); }
    #hero .gr-tag { display: inline-flex; align-items: center; gap: 10px; padding: 4px 14px 4px 4px; border-radius: 999px; background: #F4E9E1; font-size: 13px; color: ${DOUX}; text-decoration: none; }
    #hero .gr-tag b { padding: 3px 10px; border-radius: 999px; background: #FAD2BB; color: ${ORANGE}; font-weight: 500; }
    #hero h1 { margin: 22px auto 0; max-width: 17ch; font-family: ${F}; font-weight: 400; font-size: clamp(40px, 5.4vw, 74px); line-height: 1.06; letter-spacing: -.04em; color: ${NOIR}; } #hero h1 span { color: ${ORANGE}; }
    #hero .gr-sous { margin: 22px auto 0; max-width: 540px; font-size: 16.5px; line-height: 1.55; color: ${DOUX}; }
    #hero .gr-actions { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 30px; }
    #hero .gr-b1 { ${BTN}; border: 1px solid #E6D8CD; background: #fff; color: ${NOIR}; } #hero .gr-b2 { ${BTN}; background: ${ORANGE}; color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .35), 0 8px 18px -8px rgb(242 107 33 / .8); }
    #hero .gr-dessin { display: block; width: min(1000px, 100%); margin: clamp(30px, 5vw, 60px) auto 0; }
  </style>
  <a class="gr-tag" href="#etapes"><b>Nouveau</b>Le carnet de chantier n'avait pas changé depuis des siècles ›</a>
  <h1>Gérez vos chantiers au quotidien, <span>simplement à la voix.</span></h1>
  <p class="gr-sous">Appelez l'assistant de Grue pour raconter ce qui se passe sur le chantier. Il pose les bonnes questions, met à jour vos registres et transforme ce qu'il entend en actions.</p>
  <div class="gr-actions"><a class="gr-b1" href="#etapes">Comment ça marche ↓</a><a class="gr-b2" href="#contact">Voir une démo</a></div>
  ${GRUE}
</section>` },
  { id: "etapes", html: `<section id="etapes" class="section gr-et" aria-labelledby="etapes-h">
  <style>
    #etapes { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; border-top: 1px solid #EFE2D8; }
    #etapes .gr-in { max-width: 1120px; margin: 0 auto; }
    #etapes h2 { margin: 0; max-width: 18ch; font-family: ${F}; font-size: clamp(32px, 3.8vw, 52px); font-weight: 400; letter-spacing: -.04em; line-height: 1.08; color: ${NOIR}; } #etapes h2 span { color: ${ORANGE}; }
    #etapes .gr-g { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 48px; border: 1px solid #EFE2D8; border-radius: 18px; overflow: hidden; }
    #etapes article { padding: 30px; } #etapes article + article { border-left: 1px solid #EFE2D8; }
    #etapes .gr-n { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: #FDEBDF; color: ${ORANGE}; font-weight: 600; }
    #etapes h3 { margin: 22px 0 8px; font-size: 19px; font-weight: 500; letter-spacing: -.02em; color: ${NOIR}; } #etapes p { margin: 0; font-size: 15px; line-height: 1.6; color: ${DOUX}; }
    @media (max-width: 899px) { #etapes .gr-g { grid-template-columns: 1fr; } #etapes article + article { border-left: 0; border-top: 1px solid #EFE2D8; } }
  </style>
  <div class="gr-in"><h2 id="etapes-h">Trois minutes au téléphone, <span>zéro paperasse</span></h2>
  <div class="gr-g">
    <article><span class="gr-n">1</span><h3>Vous appelez</h3><p>Depuis le chantier, en fin de journée : vous racontez l'avancement, les retards, les livraisons.</p></article>
    <article><span class="gr-n">2</span><h3>Grue pose les questions</h3><p>Combien d'ouvriers ? Quelle météo ? Quel lot bloque ? L'assistant complète ce qui manque.</p></article>
    <article><span class="gr-n">3</span><h3>Tout est à jour</h3><p>Journal de chantier, réserves, commandes : chaque équipe reçoit ce qui la concerne.</p></article>
  </div></div>
</section>` },
  { id: "fonctions", html: `<section id="fonctions" class="section gr-fn" aria-labelledby="fonctions-h">
  <style>
    #fonctions { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${CREME} !important; color: ${NOIR}; font-family: ${F}; }
    #fonctions .gr-in { max-width: 1120px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1.2fr; gap: clamp(30px, 6vw, 90px); align-items: center; }
    #fonctions h2 { margin: 0; font-family: ${F}; font-size: clamp(32px, 3.8vw, 52px); font-weight: 400; letter-spacing: -.04em; line-height: 1.08; color: ${NOIR}; }
    #fonctions ul { margin: 28px 0 0; padding: 0; list-style: none; } #fonctions li { display: flex; gap: 14px; padding: 16px 0; border-top: 1px solid #EBDDD2; font-size: 15.5px; color: ${NOIR}; } #fonctions li svg { flex: none; width: 22px; height: 22px; color: ${ORANGE}; }
    #fonctions li span { color: ${DOUX}; }
    #fonctions .gr-journal { padding: 26px; border-radius: 20px; background: #fff; border: 1px solid #EFE2D8; box-shadow: 0 30px 60px -40px rgb(120 60 20 / .45); }
    #fonctions .gr-journal h3 { margin: 0 0 4px; font-size: 15px; font-weight: 600; color: ${NOIR}; } #fonctions .gr-journal small { color: ${DOUX}; }
    #fonctions .gr-l { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; margin-top: 14px; padding: 12px; border-radius: 12px; background: ${CREME}; font-size: 13.5px; }
    #fonctions .gr-l i { width: 10px; height: 10px; border-radius: 50%; } #fonctions .gr-l b { font-weight: 500; } #fonctions .gr-l em { font-style: normal; font-size: 12px; color: ${DOUX}; }
    @media (max-width: 899px) { #fonctions .gr-in { grid-template-columns: 1fr; } }
  </style>
  <div class="gr-in">
    <div><h2 id="fonctions-h">Le chantier, sans ressaisie</h2>
      <ul><li>${icone("bulle")}<div>Journal de chantier automatique <span>— daté, signé, exportable</span></div></li><li>${icone("calendrier")}<div>Planning mis à jour <span>— les retards remontent tout seuls</span></div></li><li>${icone("graphe")}<div>Suivi des lots <span>— qui fait quoi, et où ça bloque</span></div></li><li>${icone("eclair")}<div>Alertes <span>— livraison manquante, réserve non levée</span></div></li></ul></div>
    <div class="gr-journal" aria-label="Exemple de journal de chantier"><h3>Résidence Les Tilleuls · jour 86</h3><small>Mis à jour à 17 h 42 par appel</small>
      <div class="gr-l"><i style="background:#22C55E"></i><b>Gros œuvre, niveau 3 coulé</b><em>8 ouvriers</em></div>
      <div class="gr-l"><i style="background:${ORANGE}"></i><b>Livraison d'acier en retard</b><em>relance envoyée</em></div>
      <div class="gr-l"><i style="background:#3B82F6"></i><b>Électricité : réservations posées</b><em>lot 6</em></div>
      <div class="gr-l"><i style="background:#A3A3A3"></i><b>Météo : pluie l'après-midi</b><em>2 h perdues</em></div>
    </div>
  </div>
</section>` },
  { id: "tarifs", html: `<section id="tarifs" class="section gr-ta" aria-labelledby="tarifs-h">
  <style>
    #tarifs { padding: clamp(80px, 9vw, 120px) 24px !important; background: #fff !important; color: ${NOIR}; font-family: ${F}; text-align: center; }
    #tarifs h2 { margin: 0; font-family: ${F}; font-size: clamp(32px, 3.8vw, 52px); font-weight: 400; letter-spacing: -.04em; color: ${NOIR}; }
    #tarifs .gr-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; max-width: 1120px; margin: 44px auto 0; text-align: left; }
    #tarifs article { display: flex; flex-direction: column; padding: 28px; border-radius: 18px; border: 1px solid #EFE2D8; background: ${CREME}; } #tarifs article.gr-top { border-color: ${ORANGE}; background: #fff; box-shadow: 0 0 0 3px #FDEBDF; }
    #tarifs h3 { margin: 0; font-size: 16px; font-weight: 600; color: ${NOIR}; } #tarifs .gr-p { margin: 14px 0 0; font-size: 42px; letter-spacing: -.04em; } #tarifs .gr-p small { font-size: 15px; color: ${DOUX}; }
    #tarifs ul { margin: 18px 0 24px; padding: 0; list-style: none; font-size: 14.5px; line-height: 2; color: ${DOUX}; }
    #tarifs a { ${BTN}; margin-top: auto; justify-content: center; background: ${NOIR}; color: #fff; } #tarifs .gr-top a { background: ${ORANGE}; }
    @media (max-width: 899px) { #tarifs .gr-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="tarifs-h">Un prix par chantier</h2>
  <div class="gr-g">
    <article><h3>Artisan</h3><p class="gr-p">29 € <small>/ mois</small></p><ul><li>1 chantier actif</li><li>Journal et photos</li></ul><a href="#contact">Essayer</a></article>
    <article class="gr-top"><h3>Entreprise</h3><p class="gr-p">89 € <small>/ mois</small></p><ul><li>10 chantiers actifs</li><li>Planning et alertes</li><li>Équipes illimitées</li></ul><a href="#contact">Voir une démo</a></article>
    <article><h3>Groupe</h3><p class="gr-p">Sur devis</p><ul><li>Chantiers illimités</li><li>Connexion à votre ERP</li></ul><a href="#contact">Nous écrire</a></article>
  </div>
</section>` },
  { id: "faq", html: faq({ id: "gr", fond: CREME, texte: NOIR, doux: DOUX, trait: "#EBDDD2", accent: ORANGE, police: F, graisse: 400, titre: "Questions fréquentes", sous: "Une question précise ? Un conducteur de travaux vous rappelle.",
    questions: [["Faut-il installer une appli ?", "Non : un simple appel suffit. Le tableau de bord s'ouvre dans le navigateur."], ["Mes équipes parlent plusieurs langues", "Grue comprend le français, l'espagnol, le portugais et le roumain, et rédige le journal en français."], ["Et sans réseau sur le chantier ?", "Vous pouvez laisser un message vocal : il est traité dès que le téléphone retrouve du réseau."]] }) },
  { id: "contact", html: `<footer class="footer closing gr-fin" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(80px, 9vw, 120px) 24px 30px !important; background: ${ORANGE} !important; color: #fff; font-family: ${F}; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 16ch; font-family: ${F}; font-size: clamp(36px, 5vw, 68px); font-weight: 400; letter-spacing: -.045em; line-height: 1.04; color: #fff; }
    #contact p { margin: 18px auto 0; max-width: 460px; color: rgb(255 255 255 / .9); }
    #contact .gr-btn { ${BTN}; margin-top: 30px; background: #fff; color: ${ORANGE}; }
    #contact .gr-bas { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; max-width: 1120px; margin: clamp(70px, 8vw, 100px) auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .3); font-size: 13px; color: rgb(255 255 255 / .85); }
    #contact .gr-bas a { color: #fff; margin-left: 18px; text-decoration: none; }
  </style>
  <h2 id="contact-h">Votre prochain chantier, raconté en trois minutes</h2>
  <p>Une démo de 20 minutes, sur un de vos vrais chantiers.</p>
  <a class="gr-btn" href="#contact">Voir une démo</a>
  <div class="gr-bas"><span>© Grue</span><span><a href="#etapes">Comment ça marche</a><a href="#tarifs">Tarifs</a><a href="#faq">Questions</a></span></div>
</footer>` },
];
export const journal = ["Plan : hero (grue et immeuble au trait SVG), étapes, fonctions, tarifs, faq, contact — sans photo"];
