// Briques communes des modèles de la bibliothèque (29 nov. 2026) : barre de navigation et pied de page paramétrables.
// Le reste de chaque modèle (premier écran, sections) reste écrit à la main d'après la maquette.
const burger = `<button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>`;

/** Menu : logo (html), liens [[mot, ancre]], bouton [texte, ancre] ; dispo : "gauche" (logo à gauche) ou "centre" (logo centré). */
export function nav({ fonts, logo, liens, bouton, fond = "#fff", texte = "#111", police = "inherit", taille = 13, majuscules = false, surPhoto = false, dispo = "gauche", boutonStyle = "", extraCss = "" }) {
  const lienCss = `color: ${texte} !important; font-family: ${police}; font-size: ${taille}px;${majuscules ? " letter-spacing: .08em; text-transform: uppercase;" : ""}`;
  return { id: "nav", html: `<header class="nav">
  <style>
    ${fonts ? `@import url("https://fonts.googleapis.com/css2?${fonts}&display=swap");` : ""}
    header.nav { ${surPhoto ? "position: absolute !important; left: 0; right: 0; top: 0; z-index: 20; background: transparent !important;" : `background: ${fond} !important;`} border: 0 !important; }
    ${dispo === "centre" ? "header.nav .nav__bar { display: grid; grid-template-columns: 1fr auto 1fr; } header.nav .nav__links { order: -1; justify-content: flex-start; } header.nav .nav__logo { justify-self: center; } header.nav .nav__actions { justify-self: end; } @media (max-width: 899px) { header.nav .nav__bar { display: flex; } }" : "header.nav .nav__links { justify-content: center; }"}
    header.nav .nav__logo { color: ${texte} !important; text-decoration: none; }
    header.nav .nav__links { gap: 6px !important; } header.nav .nav__link { ${lienCss} }
    header.nav .kit-go { ${boutonStyle || `padding: 10px 18px; background: ${texte}; color: ${fond}; font-size: 12px; text-decoration: none;`} }
    header.nav .nav__toggle { color: ${texte}; }
    ${extraCss}
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">${logo}</a>
    <nav class="nav__links" aria-label="Principal">${liens.map(([m, a]) => `<div class="nav__item"><a class="nav__link" href="#${a}">${m}</a></div>`).join("")}</nav>
    <div class="nav__actions">${bouton ? `<a class="kit-go" href="#${bouton[1]}">${bouton[0]}</a>` : ""}</div>
    ${burger}
  </div>
</header>` };
}

/** Pied de page avec appel à l'action. */
export function pied({ nom, titre, texte, bouton, email, fond = "#111", couleur = "#fff", police = "inherit", boutonStyle = "", align = "center", extraCss = "" }) {
  return { id: "contact", html: `<footer class="footer closing" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 8vw, 100px) 24px 28px !important; background: ${fond} !important; color: ${couleur}; text-align: ${align}; }
    #contact .kit-in { max-width: 1100px; margin: 0 auto; }
    #contact h2 { margin: 0; font-family: ${police}; font-weight: 400; font-size: clamp(32px, 3.6vw, 50px); line-height: 1.1; color: ${couleur}; }
    #contact p { margin: 14px ${align === "center" ? "auto" : "0"} 0; max-width: 460px; font-size: 14px; line-height: 1.6; color: ${couleur}; opacity: .78; }
    #contact a.kit-go { display: inline-block; margin-top: 26px; ${boutonStyle || `padding: 13px 28px; background: ${couleur}; color: ${fond}; font-size: 13px;`} text-decoration: none; }
    #contact .kit-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1100px; margin: 60px auto 0; padding-top: 18px; border-top: 1px solid currentColor; font-size: 11.5px; opacity: .6; text-align: left; }
    ${extraCss}
  </style>
  <div class="kit-in"><h2 id="contact-h">${titre}</h2><p>${texte}</p><a class="kit-go" href="mailto:${email}">${bouton}</a></div>
  <div class="kit-pied"><span>© ${nom} · modèle de la bibliothèque Bingoo!</span><span>${email}</span></div>
</footer>` };
}
