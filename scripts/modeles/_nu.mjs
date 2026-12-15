// Briques communes aux modèles « sans photo » (4 déc. 2026, maquettes de Jean) : tout le visuel est en CSS et en SVG,
// aucune image générée ni de banque. Menu et pied de page partagés, réglés par modèle (couleurs, polices, forme).

/** Menu du haut. o : { id, logo (html), liens [[mot, ancre]], cta [texte, ancre], fond, texte, ctaFond, ctaTexte, police, pilule, bordure } */
export function menu(o) {
  const liens = o.liens.map(([m, a]) => `<div class="nav__item"><a class="nav__link" href="#${a}">${m}</a></div>`).join("");
  const p = o.id;
  return `<header class="nav ${p}-nav">
  <style>
    header.${p}-nav { background: ${o.fond} !important; ${o.bordure ? `border-bottom: 1px solid ${o.bordure} !important;` : "border: 0 !important;"} box-shadow: none !important; backdrop-filter: ${o.flou ? "blur(14px)" : "none"}; }
    header.${p}-nav .nav__bar { max-width: 1240px !important; min-height: 72px !important; }
    header.${p}-nav .nav__logo { display: inline-flex; align-items: center; gap: 10px; color: ${o.texte} !important; font-family: ${o.police}; font-weight: 600; font-size: 19px; letter-spacing: -.03em; text-decoration: none; }
    header.${p}-nav .nav__link { color: ${o.texte} !important; opacity: .78; font-size: 14px; font-family: ${o.police}; } header.${p}-nav .nav__link:hover { opacity: 1; }
    ${o.pilule ? `@media (min-width: 900px) { header.${p}-nav .nav__links { flex: 0 0 auto !important; margin-inline: auto !important; padding: 5px 8px; border-radius: 999px; background: ${o.pilule}; gap: 2px !important; } header.${p}-nav .nav__link { padding: 7px 14px; border-radius: 999px; } }` : ""}
    header.${p}-nav .${p}-cta { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border-radius: ${o.rayon ?? "999px"}; background: ${o.ctaFond}; color: ${o.ctaTexte} !important; font-family: ${o.police}; font-size: 14px; font-weight: 600; text-decoration: none; ${o.ctaOmbre ? `box-shadow: ${o.ctaOmbre};` : ""} }
    header.${p}-nav .nav__toggle { color: ${o.texte} !important; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">${o.logo}</a>
    <nav class="nav__links" aria-label="Principal">${liens}</nav>
    <div class="nav__actions"><a class="${p}-cta" href="#${o.cta[1]}">${o.cta[0]}</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>`;
}

/** Questions fréquentes (details/summary, sans script). */
export function faq(o) {
  const p = o.id;
  return `<section id="faq" class="section ${p}-faq" aria-labelledby="faq-h">
  <style>
    #faq { padding: clamp(72px, 8vw, 120px) 24px !important; background: ${o.fond} !important; color: ${o.texte}; }
    #faq .${p}-in { max-width: 1080px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1.6fr; gap: clamp(32px, 5vw, 80px); }
    #faq h2 { margin: 0; font-family: ${o.police}; font-size: clamp(30px, 3.4vw, 48px); font-weight: ${o.graisse ?? 600}; letter-spacing: -.04em; line-height: 1.05; color: ${o.texte}; }
    #faq .${p}-sous { margin: 14px 0 0; color: ${o.doux}; font-size: 15px; line-height: 1.6; }
    #faq details { border-top: 1px solid ${o.trait}; padding: 20px 0; } #faq details:last-child { border-bottom: 1px solid ${o.trait}; }
    #faq summary { display: flex; justify-content: space-between; gap: 20px; cursor: pointer; list-style: none; font-size: 17px; font-weight: 500; color: ${o.texte}; }
    #faq summary::-webkit-details-marker { display: none; } #faq summary::after { content: "+"; font-size: 22px; line-height: 1; color: ${o.accent}; transition: transform .25s; } #faq details[open] summary::after { transform: rotate(45deg); }
    #faq details p { margin: 12px 0 0; max-width: 60ch; color: ${o.doux}; font-size: 15px; line-height: 1.65; }
    @media (max-width: 799px) { #faq .${p}-in { grid-template-columns: 1fr; } }
  </style>
  <div class="${p}-in">
    <div><h2 id="faq-h">${o.titre}</h2><p class="${p}-sous">${o.sous}</p></div>
    <div>${o.questions.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>
  </div>
</section>`;
}

/** Icônes au trait (24×24), dessinées pour ces modèles. */
export const ICONES = {
  eclair: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  oeil: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
  coeur: '<path d="M12 20s-8-4.6-8-10.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.4 12 20 12 20Z"/>',
  etoile: '<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z"/>',
  horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bulle: '<path d="M4 5h16v11H9l-5 4V5Z"/>',
  graphe: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  feuille: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15Zm0 0 8-8"/>',
  goutte: '<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12Z"/>',
  capteur: '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
  fleche: '<path d="M7 17 17 7M8 7h9v9"/>',
  musique: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  calendrier: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  boussole: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
};
export const icone = (nom, cls = "", trait = 1.6) => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${trait}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nom] ?? ""}</svg>`;
