// Fabrique de modèles (1er déc. 2026) : un modèle de la bibliothèque décrit en quelques lignes (polices, couleurs, premier écran,
// sections) devient un vrai site, même format que les modèles écrits à la main (nav, sections, images, journal).
// Premiers écrans : photo (plein cadre), carte (photo arrondie dans la page), geant (titre immense au-dessus d'une photo),
// split (texte à gauche, photo à droite), sombre (fond foncé, titre et capture). Sections : cartes, duo, chiffres, liste, galerie,
// etapes, bandeau, faq, logos (mots, jamais de marques), prix.
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Les configurations de tous les modèles faits avec la fabrique (relevées par scripts/modeles/_configs.mjs)
export const CONFIGS = new Map();

// Contraste (WCAG) entre deux couleurs « #rrggbb »
const lum = (hex) => { const n = parseInt(String(hex).replace("#", "").slice(0, 6), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

export function fabrique(c) {
  if (c.slug) CONFIGS.set(c.slug, c);
  const T = c.theme, f = T.polices, R = T.rayon ?? 16;
  // Texte des boutons lisible (4,5:1 au moins) : blanc ou presque noir selon la couleur d'accent (un orange vif garde
  // son orange, avec un texte foncé ; vu par le robot de vérification le 1er déc. 2026)
  const k = { ...T.couleurs };
  if (/^#[0-9a-f]{6}$/i.test(k.accent ?? "") && contraste(k.accent, /^#[0-9a-f]{6}$/i.test(k.surAccent ?? "") ? k.surAccent : "#FFFFFF") < 4.5) k.surAccent = contraste(k.accent, "#FFFFFF") >= contraste(k.accent, "#141414") ? "#FFFFFF" : "#141414";
  const titreF = `"${f.titres}", ${f.serif ? "serif" : "sans-serif"}`, maj = T.majuscules ? "text-transform: uppercase; letter-spacing: .01em;" : "";
  const imports = `@import url("https://fonts.googleapis.com/css2?${f.import}&display=swap");`;
  const images = [], img = (prompt, taille = "landscape_4_3", pour = "page") => { const id = "IMG_" + (images.length + 1); images.push({ id, pour, taille, sujet: String(prompt), prompt: `${prompt}, ${c.photo}` }); return id; };
  const nav = c.nav.map(([mot, ancre]) => ({ mot, ancre }));
  const sur = ["photo", "sombre", "reservation"].includes(c.hero.type);
  const navTexte = sur ? "#fff" : k.texte;
  // Bouton blanc du menu posé sur une photo : texte foncé même quand le thème est sombre (texte clair → invisible sur blanc)
  const clair = (hex) => { const n = parseInt(String(hex).replace("#", "").slice(0, 6), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };
  const surBlanc = clair(k.texte) ? (clair(k.sombre) ? "#111" : k.sombre) : k.texte;
  const sections = [{ id: "nav", html: `<header class="nav">
  <style>
    ${imports}
    header.nav { ${sur ? "position: absolute !important; left: 0; right: 0; top: 0; z-index: 20; background: transparent !important;" : `background: ${k.fond} !important;`} border: 0 !important; ${sur ? "" : `border-bottom: 1px solid ${k.ligne} !important;`} }
    ${c.harmoniser ? `main img:not([src^="data:"]), footer img:not([src^="data:"]) { filter: saturate(.8) contrast(1.05) sepia(.1) brightness(1.02); }` : ""}
    header.nav .nav__logo { font-family: ${titreF}; font-size: 22px; font-weight: ${f.graisse ?? 600}; color: ${navTexte} !important; text-decoration: none; ${T.logoMaj ? "letter-spacing: .12em; text-transform: uppercase;" : ""} }
    header.nav .nav__link { color: ${navTexte} !important; opacity: .85; font-size: 13.5px; } header.nav .nav__toggle { color: ${navTexte}; }
    header.nav .fb-go { padding: 10px 18px; border-radius: ${Math.min(R, 999)}px; background: ${sur ? "#fff" : k.accent}; color: ${sur ? surBlanc : k.surAccent ?? "#fff"}; font-size: 13px; font-weight: 600; text-decoration: none; }
  </style>
  <div class="wrap nav__bar"><a class="nav__logo" href="#hero">${esc(c.marque)}</a><nav class="nav__links" aria-label="Principal">${nav.map((n) => `<div class="nav__item"><a class="nav__link" href="#${n.ancre}">${esc(n.mot)}</a></div>`).join("")}</nav><div class="nav__actions"><a class="fb-go" href="#contact">${esc(c.bouton)}</a></div><button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>
</header>` }];

  // ---- Premier écran
  // h.image : une vraie capture (ex. un écran d'un modèle SaaS de Bingoo!) au lieu d'une photo générée
  const h = c.hero, hi = h.image ?? img(h.photo, h.type === "split" ? "portrait_4_3" : { width: 1920, height: 1088 }, "hero");
  const surTitre = h.sur ? `<span class="fb-sur">${esc(h.sur)}</span>` : "";
  const boutons = `<div class="fb-bts"><a class="fb-b1" href="#${h.ancre ?? nav[1]?.ancre ?? "contact"}">${esc(h.bouton)}</a>${h.bouton2 ? `<a class="fb-b2" href="#contact">${esc(h.bouton2)}</a>` : ""}</div>`;
  const pastille = h.pastille ? `<div class="fb-pas"><strong>${esc(h.pastille[0])}</strong><span>${esc(h.pastille[1])}</span></div>` : "";
  const commun = `#hero .fb-sur { display: inline-block; padding: 6px 12px; border-radius: 999px; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; }
    #hero h1 { margin: 16px 0 0; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; line-height: 1; letter-spacing: -.01em; ${maj} }
    #hero p { margin: 18px 0 0; max-width: 520px; font-size: 16px; line-height: 1.6; }
    #hero .fb-bts { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; } #hero .fb-b1, #hero .fb-b2 { padding: 13px 22px; border-radius: ${R >= 30 ? 999 : R / 2}px; font-size: 14px; font-weight: 600; text-decoration: none; }
    #hero .fb-pas { position: absolute; left: clamp(20px, 3vw, 40px); bottom: clamp(20px, 3vw, 40px); display: grid; gap: 2px; padding: 14px 18px; border-radius: 14px; background: rgb(255 255 255 / .14); backdrop-filter: blur(10px); color: #fff; font-size: 13px; } #hero .fb-pas strong { font-size: 15px; }
    @media (prefers-reduced-motion: no-preference) { #hero .fb-sur, #hero h1, #hero p, #hero .fb-bts, #hero .fb-mots { animation: fbMonte .8s cubic-bezier(.2,.7,.2,1) both; } #hero h1 { animation-delay: .08s; } #hero p { animation-delay: .2s; } #hero .fb-bts { animation-delay: .3s; }
      #hero > img, #hero .fb-c > img, #hero .fb-g > img, #hero .fb-cap img { animation: fbZoom 1.6s cubic-bezier(.2,.7,.2,1) both; } #hero .fb-pas, #hero .fb-flot { animation: fbMonte .8s .45s cubic-bezier(.2,.7,.2,1) both; } }
    @keyframes fbMonte { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } } @keyframes fbZoom { from { transform: scale(1.06); } to { transform: scale(1); } }`;
  let heroHtml;
  if (h.type === "photo" || h.type === "sombre") heroHtml = `<section id="hero" class="hero hero-immersif">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: min(${h.hauteur ?? "92vh"}, 900px) !important; display: flex; align-items: ${h.centre ? "center" : "flex-end"}; justify-content: ${h.centre ? "center" : "flex-start"}; padding: 140px clamp(24px, 6vw, 90px) clamp(60px, 8vw, 110px) !important; text-align: ${h.centre ? "center" : "left"}; background: #111 !important; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; ${h.type === "sombre" ? "opacity: .55;" : ""} }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(${h.centre ? "180deg, rgb(0 0 0 / .45), rgb(0 0 0 / .25) 50%, rgb(0 0 0 / .55)" : "0deg, rgb(0 0 0 / .65), rgb(0 0 0 / .05) 70%"}); }
    ${commun}
    #hero .fb-in { max-width: ${h.centre ? "860px" : "720px"}; ${h.centre ? "margin: 0 auto;" : ""} }
    #hero .fb-sur { background: rgb(255 255 255 / .16); color: #fff; } #hero h1 { font-size: clamp(46px, 7vw, 104px); color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { color: rgb(255 255 255 / .88) !important; ${h.centre ? "margin-left: auto; margin-right: auto;" : ""} } #hero .fb-bts { ${h.centre ? "justify-content: center;" : ""} }
    #hero .fb-b1 { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; } #hero .fb-b2 { border: 1px solid rgb(255 255 255 / .6); color: #fff; }
    ${h.police ? `#hero h1 { font-family: "${h.police}", cursive; font-weight: 400; text-transform: none; letter-spacing: 0; font-size: clamp(56px, 9vw, 140px); line-height: 1.05; } #hero h1 i { font-style: normal; display: inline-block; width: clamp(40px, 8vw, 130px); height: 1px; margin: 0 .3em; vertical-align: middle; background: rgb(255 255 255 / .7); }` : ""}
  </style>
  <img src="${hi}" alt="${esc(h.alt)}"><div class="fb-in">${surTitre}<h1>${h.titre}</h1><p>${esc(h.texte)}</p>${boutons}</div>${pastille}
</section>`;
  else if (h.type === "carte") heroHtml = `<section id="hero" class="hero s-clair">
  <style>
    #hero { padding: clamp(96px, 9vw, 120px) clamp(16px, 2vw, 28px) 20px !important; background: ${k.fond} !important; min-height: 0 !important; }
    #hero .fb-c { position: relative; overflow: hidden; isolation: isolate; min-height: clamp(520px, 78vh, 760px); border-radius: ${Math.max(R, 20)}px; display: flex; align-items: center; padding: clamp(30px, 6vw, 90px); }
    #hero .fb-c > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero .fb-c::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgb(0 0 0 / .62), rgb(0 0 0 / .1) 65%); }
    ${commun}
    #hero .fb-in { position: relative; max-width: 620px; } #hero .fb-sur { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; } #hero h1 { font-size: clamp(46px, 6.6vw, 96px); color: #fff !important; -webkit-text-fill-color: #fff; } #hero p { color: rgb(255 255 255 / .9) !important; }
    #hero .fb-b1 { background: #fff; color: ${k.texte}; } #hero .fb-b2 { background: rgb(255 255 255 / .16); color: #fff; }
  </style>
  <div class="fb-c"><img src="${hi}" alt="${esc(h.alt)}"><div class="fb-in">${surTitre}<h1>${h.titre}</h1><p>${esc(h.texte)}</p>${boutons}</div>${pastille}</div>
</section>`;
  else if (h.type === "geant") heroHtml = `<section id="hero" class="hero">
  <style>
    #hero { padding: clamp(100px, 10vw, 130px) clamp(20px, 3vw, 40px) clamp(30px, 4vw, 50px) !important; background: ${k.fond} !important; min-height: 0 !important; }
    ${commun}
    #hero h1 { margin: 0; font-size: clamp(44px, ${Math.min(13, +(150 / Math.max(6, String(h.titre).replace(/<[^>]+>/g, '').length)).toFixed(2))}vw, 210px); line-height: .86; color: ${h.couleurTitre ?? k.texte} !important; -webkit-text-fill-color: ${h.couleurTitre ?? k.texte}; text-align: center; white-space: nowrap; }
    #hero .fb-mots { display: flex; justify-content: space-between; margin: 12px auto 0; max-width: 1400px; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: ${h.couleurTitre ?? k.doux}; }
    #hero .fb-g { display: grid; grid-template-columns: 1fr 1.6fr; gap: clamp(20px, 3vw, 40px); align-items: end; max-width: 1400px; margin: clamp(26px, 3vw, 40px) auto 0; }
    #hero .fb-g img { width: 100%; height: clamp(300px, 34vw, 500px); object-fit: cover; border-radius: ${R}px; } #hero p { color: ${k.doux} !important; } #hero .fb-b1 { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; } #hero .fb-b2 { border: 1px solid ${k.texte}; color: ${k.texte}; }
    @media (max-width: 899px) { #hero .fb-g { grid-template-columns: 1fr; } #hero h1 { white-space: normal; } }
  </style>
  <h1>${h.titre}</h1>${h.mots ? `<div class="fb-mots">${h.mots.map((m) => `<span>${esc(m)}</span>`).join("")}</div>` : ""}
  <div class="fb-g"><div><p>${esc(h.texte)}</p>${boutons}</div><img src="${hi}" alt="${esc(h.alt)}"></div>
</section>`;
  // filigrane (1er déc. 2026, maquette de cave à vins de Jean) : fond blanc, un grand mot pâle en fond de page, la photo
  // (détourée sur blanc) à gauche, le titre à empattements à droite (petite ligne au-dessus, grand nom, ligne en capitales),
  // deux boutons (plein et contour) et de fines lignes ondulées
  else if (h.type === "filigrane") heroHtml = `<section id="hero" class="hero s-clair">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: min(86vh, 820px) !important; display: flex; align-items: center; padding: clamp(110px, 10vw, 140px) clamp(24px, 5vw, 80px) clamp(50px, 6vw, 90px) !important; background: ${k.fond} !important; }
    #hero .fb-fil { position: absolute; left: 60%; top: 50%; transform: translate(-50%, -50%); z-index: -2; font-family: ${titreF}; font-size: clamp(150px, 27vw, 440px); line-height: 1; letter-spacing: .06em; color: ${h.couleurMot ?? k.doux2 ?? k.ligne}; white-space: nowrap; pointer-events: none; user-select: none; }
    #hero > img { position: absolute; left: 0; bottom: 0; width: 46%; height: 100%; object-fit: cover; object-position: center; z-index: -1; }
    #hero svg.fb-ondes { position: absolute; left: 0; bottom: 0; width: 46%; height: 70%; z-index: 0; pointer-events: none; }
    ${commun}
    #hero .fb-in { position: relative; margin-left: auto; width: min(520px, 44vw); text-align: left; }
    #hero .fb-sur { padding: 0; border-radius: 0; background: none; font-family: ${titreF}; font-size: clamp(22px, 2.4vw, 34px); letter-spacing: .02em; text-transform: uppercase; color: ${k.texte}; }
    #hero h1 { margin: 6px 0 0; font-size: clamp(64px, 9vw, 150px); line-height: .95; letter-spacing: .01em; color: ${k.texte} !important; -webkit-text-fill-color: ${k.texte}; }
    #hero p { margin-top: 14px; font-size: clamp(16px, 1.6vw, 22px); letter-spacing: .08em; text-transform: uppercase; color: ${k.texte} !important; opacity: .9; }
    #hero .fb-bts { margin-top: 34px; gap: 22px; } #hero .fb-b1, #hero .fb-b2 { padding: 15px 30px; border-radius: 999px; font-size: 15px; letter-spacing: .06em; text-transform: uppercase; }
    #hero .fb-b1 { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; box-shadow: 0 14px 30px -14px ${k.accent}; } #hero .fb-b2 { border: 1.5px solid ${k.accent}; color: ${k.accent}; background: ${k.fond}; }
    @media (max-width: 899px) { #hero { display: block; padding-top: 0 !important; min-height: 0 !important; } #hero > img { position: relative; display: block; width: calc(100% + 48px); margin: 0 -24px; height: min(48vh, 440px); } #hero svg.fb-ondes { display: none; } #hero .fb-fil { top: 62%; font-size: 34vw; } #hero .fb-in { width: auto; margin-top: 30px; } }
  </style>
  <img src="${hi}" alt="${esc(h.alt)}">
  <svg class="fb-ondes" viewBox="0 0 600 500" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 120 C 120 180, 60 320, 200 360 S 380 420, 420 520" fill="none" stroke="${k.accent}" stroke-width="1.4" opacity=".7"/><path d="M-40 180 C 90 240, 40 380, 180 410 S 330 470, 360 560" fill="none" stroke="${k.doux}" stroke-width="1.1" opacity=".45"/><path d="M-30 260 C 70 300, 30 420, 140 450 S 260 500, 290 580" fill="none" stroke="${k.accent}" stroke-width="1" opacity=".35"/></svg>
  <div class="fb-fil" aria-hidden="true">${esc(h.mot ?? "")}</div>
  <div class="fb-in">${h.sur ? `<span class="fb-sur">${esc(h.sur)}</span>` : ""}<h1>${h.titre}</h1><p>${esc(h.texte)}</p>${boutons}</div>
</section>`;
  // titan (1er déc. 2026, maquette VTC de Jean) : un titre géant sur deux lignes (la 1re en gris à gauche, la 2e en noir à
  // droite), une petite phrase à gauche, le bouton en haut à droite, puis une grande photo arrondie avec des pastilles en
  // bas à gauche (h.mots) et deux repères en couleur en bas à droite (h.chiffres)
  else if (h.type === "titan") heroHtml = `<section id="hero" class="hero s-clair">
  <style>
    #hero { padding: clamp(100px, 9vw, 120px) clamp(20px, 3.5vw, 50px) clamp(30px, 4vw, 50px) !important; background: ${k.fond} !important; min-height: 0 !important; }
    ${commun}
    #hero .fb-l1 { display: flex; align-items: flex-start; justify-content: space-between; gap: 30px; }
    #hero .fb-l1 span, #hero h1 { font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 600}; font-size: clamp(64px, 11.5vw, 190px); line-height: .9; letter-spacing: -.035em; }
    #hero .fb-l1 span { color: ${k.doux}; } #hero h1 { margin: 0; color: ${k.texte} !important; -webkit-text-fill-color: ${k.texte}; text-align: right; }
    #hero .fb-l2 { display: flex; align-items: flex-end; justify-content: space-between; gap: 30px; margin-top: clamp(6px, 1vw, 14px); }
    #hero .fb-l2 p { max-width: 230px; margin: 0 0 1.2em; font-size: 14px; line-height: 1.5; color: ${k.doux} !important; }
    #hero .fb-b1 { margin-top: clamp(10px, 2vw, 30px); padding: 17px 30px; border-radius: 999px; background: ${k.accent}; color: ${k.surAccent ?? "#111"}; font-size: 15px; font-weight: 600; white-space: nowrap; }
    #hero .fb-ph { position: relative; margin-top: clamp(20px, 2.6vw, 34px); border-radius: ${Math.max(R, 26)}px; overflow: hidden; }
    #hero .fb-ph img { display: block; width: 100%; height: clamp(340px, 44vw, 620px); object-fit: cover; }
    #hero .fb-ps { position: absolute; left: clamp(16px, 2vw, 28px); bottom: clamp(16px, 2vw, 28px); display: grid; gap: 8px; justify-items: start; }
    #hero .fb-ps span { padding: 5px 12px; border: 1px solid rgb(255 255 255 / .85); border-radius: 999px; color: #fff; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; background: rgb(0 0 0 / .18); backdrop-filter: blur(4px); }
    #hero .fb-ch { position: absolute; right: clamp(16px, 2.4vw, 34px); bottom: clamp(16px, 2vw, 28px); display: flex; gap: clamp(18px, 3vw, 44px); }
    #hero .fb-ch b { font-family: ${titreF}; font-size: clamp(26px, 3vw, 40px); font-weight: 700; color: ${k.accent}; text-shadow: 0 2px 18px rgb(0 0 0 / .35); } #hero .fb-ch small { margin-left: 8px; color: #fff; font-size: 12px; }
    @media (max-width: 760px) { #hero .fb-l1 { flex-direction: column; } #hero h1 { text-align: left; } #hero .fb-l2 { flex-direction: column-reverse; align-items: flex-start; } #hero .fb-ch { position: static; padding: 14px 4px 0; } #hero .fb-ch b { text-shadow: none; } #hero .fb-ch small { color: ${k.doux}; } }
  </style>
  <div class="fb-l1"><span aria-hidden="true">${esc(h.titre1 ?? "")}</span><a class="fb-b1" href="#${h.ancre ?? nav[1]?.ancre ?? "contact"}">${esc(h.bouton)}</a></div>
  <div class="fb-l2"><p>${esc(h.texte)}</p><h1>${h.titre1 ? `<span class="fb-cache" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${esc(h.titre1)} </span>` : ""}${h.titre}</h1></div>
  <div class="fb-ph"><img src="${hi}" alt="${esc(h.alt)}">${h.mots ? `<div class="fb-ps">${h.mots.map((m) => `<span>${esc(m)}</span>`).join("")}</div>` : ""}${h.chiffres ? `<div class="fb-ch">${h.chiffres.map(([v, l]) => `<span><b>${esc(v)}</b><small>${esc(l)}</small></span>`).join("")}</div>` : ""}</div>
</section>`;
  // fondu (1er déc. 2026, vu chez un concurrent) : la photo du lieu occupe la droite et se fond dans le fond de page,
  // titre élégant avec une 2e ligne en italique (h.titre2), mention sous le bouton (h.mention), petite carte posée sur la photo (h.carte)
  else if (h.type === "fondu") heroHtml = `<section id="hero" class="hero s-clair">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: clamp(620px, 90vh, 900px) !important; display: flex; align-items: center; padding: clamp(110px, 10vw, 140px) clamp(24px, 4.5vw, 70px) clamp(60px, 7vw, 100px) !important; background: ${k.fond} !important; }
    #hero > img { position: absolute; top: 0; right: 0; bottom: 0; width: 66%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, ${k.fond} 0%, ${k.fond} 34%, color-mix(in srgb, ${k.fond} 80%, transparent) 46%, color-mix(in srgb, ${k.fond} 0%, transparent) 70%); }
    ${commun}
    #hero .fb-in { position: relative; width: min(660px, 44vw) !important; max-width: min(660px, 44vw) !important; } #hero .fb-in h1 { max-width: 100% !important; }
    #hero .fb-sur { padding: 0; border-radius: 0; background: none; color: ${k.accent}; font-weight: 600; } #hero .fb-sur::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 10px; border-radius: 50%; background: ${k.accent}; vertical-align: 1px; }
    #hero h1 { margin-top: 22px; font-size: clamp(44px, 5.4vw, 96px); line-height: 1.02; color: ${k.texte} !important; -webkit-text-fill-color: ${k.texte}; } #hero h1 em { display: block; font-style: ${h.romain ? "normal" : "italic"}; color: ${k.accent}; -webkit-text-fill-color: ${k.accent}; }
    #hero p { font-size: 18px; color: ${k.doux} !important; } #hero .fb-b1 { padding: 17px 28px; font-size: 16px; background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; } #hero .fb-b2 { padding: 17px 24px; font-size: 16px; color: ${k.texte}; border: 1px solid ${k.ligne}; background: color-mix(in srgb, ${k.fond} 70%, transparent); }
    #hero .fb-men { margin-top: 16px; font-size: 14px; color: ${k.doux} !important; }
    #hero .fb-flot { position: absolute; right: clamp(20px, 3vw, 50px); bottom: clamp(24px, 4vw, 60px); display: grid; gap: 4px; min-width: 280px; padding: 22px 26px; border-radius: ${Math.min(R, 16)}px; background: ${k.carte}; border: 1px solid ${k.ligne}; box-shadow: 0 24px 60px -24px rgb(0 0 0 / .3); color: ${k.texte}; }
    #hero .fb-flot strong { font-family: ${titreF}; font-size: 20px; font-weight: ${f.graisseTitre ?? 500}; } #hero .fb-flot span { font-size: 15px; color: ${k.doux}; }
    @media (max-width: 899px) { #hero .fb-in { width: auto !important; max-width: none !important; } #hero { display: block; padding-top: 0 !important; } #hero > img { position: relative; display: block; width: calc(100% + 48px); margin: 0 -24px 0; height: min(46vh, 420px); } #hero::before { display: none; } #hero .fb-in { margin-top: 28px; } #hero .fb-flot { position: static; margin-top: 28px; min-width: 0; } }
  </style>
  <img src="${hi}" alt="${esc(h.alt)}"><div class="fb-in">${surTitre}<h1>${h.titre}${h.titre2 ? `<em>${h.titre2}</em>` : ""}</h1><p>${esc(h.texte)}</p>${boutons}${h.mention ? `<p class="fb-men">${esc(h.mention)}</p>` : ""}</div>${h.carte ? `<div class="fb-flot"><strong>${esc(h.carte[0])}</strong><span>${esc(h.carte[1])}</span></div>` : ""}
</section>`;
  // triptyque (2 déc. 2026, maquette de photographe de mariage) : trois photos côte à côte, puis une phrase centrée en capitales
  else if (h.type === "triptyque") { const p2 = img(h.photo2 ?? h.photo, "portrait_4_3", "hero"), p3 = img(h.photo3 ?? h.photo, "portrait_4_3", "hero"); heroHtml = `<section id="hero" class="hero s-clair">
  <style>
    #hero { padding: clamp(84px, 8vw, 100px) clamp(16px, 2.5vw, 34px) clamp(60px, 7vw, 100px) !important; background: ${k.fond} !important; min-height: 0 !important; text-align: center; }
    ${commun}
    #hero .fb-tri { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; max-width: 1240px; margin: 0 auto; } #hero .fb-tri img { width: 100%; aspect-ratio: 3 / 3.6; object-fit: cover; display: block; animation: fbZoom 1.6s cubic-bezier(.2,.7,.2,1) both; }
    #hero .fb-in { max-width: 860px; margin: clamp(40px, 5vw, 64px) auto 0; } #hero .fb-sur { padding: 0; background: none; color: ${k.doux}; letter-spacing: .2em; }
    #hero h1 { font-size: clamp(30px, 3.6vw, 52px); line-height: 1.12; color: ${k.texte} !important; -webkit-text-fill-color: ${k.texte}; } #hero p { margin-left: auto; margin-right: auto; color: ${k.doux} !important; font-size: 15px; }
    #hero .fb-bts { justify-content: center; } #hero .fb-b1 { padding: 6px 2px; border-radius: 0; background: none; color: ${k.texte}; border-bottom: 1px solid ${k.texte}; font-size: 12px; letter-spacing: .16em; text-transform: uppercase; }
    @media (max-width: 699px) { #hero .fb-tri { grid-template-columns: 1fr 1fr; } #hero .fb-tri img:first-child { grid-column: 1 / -1; aspect-ratio: 4 / 3; } }
  </style>
  <div class="fb-tri"><img src="${hi}" alt="${esc(h.alt)}"><img src="${p2}" alt=""><img src="${p3}" alt=""></div><div class="fb-in">${surTitre}<h1>${h.titre}</h1><p>${esc(h.texte)}</p>${boutons}</div>
</section>`; }
  // reservation (2 déc. 2026, maquettes de location de bateaux) : grande photo, titre, et une barre de réservation posée dessous
  else if (h.type === "reservation") heroHtml = `<section id="hero" class="hero hero-immersif">
  <style>
    #hero { position: relative; z-index: 3; isolation: isolate; margin-bottom: 46px; min-height: min(92vh, 860px) !important; display: flex; flex-direction: column; justify-content: ${h.centre ? "center" : "flex-end"}; align-items: ${h.centre ? "center" : "flex-start"}; text-align: ${h.centre ? "center" : "left"}; padding: 130px clamp(24px, 6vw, 90px) 150px !important; background: #0b1b2b !important; overflow: visible; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgb(0 0 0 / .35), rgb(0 0 0 / .1) 45%, rgb(0 0 0 / .45)); }
    ${commun}
    #hero .fb-in { max-width: ${h.centre ? "900px" : "640px"}; } #hero .fb-sur { background: rgb(255 255 255 / .16); color: #fff; }
    #hero h1 { font-size: clamp(46px, 7vw, 110px); color: #fff !important; -webkit-text-fill-color: #fff; } #hero p { color: rgb(255 255 255 / .88) !important; ${h.centre ? "margin-left: auto; margin-right: auto;" : ""} } #hero .fb-bts { ${h.centre ? "justify-content: center;" : ""} }
    #hero .fb-b1 { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; } #hero .fb-b2 { border: 1px solid rgb(255 255 255 / .6); color: #fff; }
    #hero .fb-resa { position: absolute !important; left: 0 !important; right: 0 !important; bottom: -46px; margin: 0 auto !important; width: min(1100px, calc(100% - 40px)) !important; max-width: none !important; display: grid; grid-template-columns: repeat(${(h.champs ?? []).length}, 1fr) auto; align-items: center; gap: 6px; padding: 16px 16px 16px 26px; border-radius: ${Math.min(R, 20)}px; background: ${k.carte}; color: ${k.texte}; box-shadow: 0 30px 60px -30px rgb(0 0 0 / .45); text-align: left; animation: fbMonte .8s .4s cubic-bezier(.2,.7,.2,1) both; }
    #hero .fb-resa div { padding-right: 14px; border-right: 1px solid ${k.ligne}; } #hero .fb-resa small { display: block; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: ${k.doux}; } #hero .fb-resa b { display: block; margin-top: 4px; font-size: 15px; font-weight: 600; }
    #hero .fb-resa a { padding: 15px 24px; border-radius: ${R >= 30 ? 999 : R / 2}px; background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; font-weight: 600; font-size: 14px; text-decoration: none; white-space: nowrap; }
    @media (max-width: 899px) { #hero { padding-bottom: 60px !important; margin-bottom: 0; } #hero .fb-resa { position: relative !important; left: auto !important; right: auto !important; bottom: auto; width: 100% !important; margin: 34px 0 0 !important; grid-template-columns: 1fr 1fr; } #hero .fb-resa div { border: 0; } #hero .fb-resa a { grid-column: 1 / -1; text-align: center; } }
  </style>
  <img src="${hi}" alt="${esc(h.alt)}"><div class="fb-in">${surTitre}<h1>${h.titre}</h1><p>${esc(h.texte)}</p>${h.bouton ? boutons : ""}</div>
  <aside class="fb-resa">${(h.champs ?? []).map(([l, v]) => `<div><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join("")}<a href="#contact">${esc(h.resa ?? c.bouton)}</a></aside>
</section>`;
  // vitrine : titre centré, puis une grande capture dessous (pages de lancement de SaaS)
  else if (h.type === "vitrine") heroHtml = `<section id="hero" class="hero s-clair">
  <style>
    #hero { padding: clamp(110px, 11vw, 140px) clamp(20px, 4vw, 50px) 0 !important; background: ${h.fondSombre ? k.sombre : k.fond} !important; min-height: 0 !important; text-align: center; overflow: hidden; }
    ${commun}
    #hero .fb-in { max-width: 820px; margin: 0 auto; } #hero .fb-sur { background: ${h.fondSombre ? "rgb(255 255 255 / .1)" : k.doux2 ?? k.carte}; color: ${h.fondSombre ? "#fff" : k.accent}; border: 1px solid ${h.fondSombre ? "rgb(255 255 255 / .15)" : k.ligne}; }
    #hero h1 { font-size: clamp(44px, 6vw, 84px); color: ${h.fondSombre ? "#fff" : k.texte} !important; -webkit-text-fill-color: ${h.fondSombre ? "#fff" : k.texte}; } #hero p { margin-left: auto; margin-right: auto; color: ${h.fondSombre ? "rgb(255 255 255 / .75)" : k.doux} !important; }
    #hero .fb-bts { justify-content: center; } #hero .fb-b1 { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; } #hero .fb-b2 { border: 1px solid ${h.fondSombre ? "rgb(255 255 255 / .3)" : k.ligne}; color: ${h.fondSombre ? "#fff" : k.texte}; }
    #hero .fb-cap { max-width: 1100px; margin: clamp(40px, 5vw, 60px) auto 0; padding: 10px 10px 0; border-radius: ${Math.max(R, 18)}px ${Math.max(R, 18)}px 0 0; background: ${h.fondSombre ? "rgb(255 255 255 / .08)" : k.doux2 ?? k.carte}; border: 1px solid ${h.fondSombre ? "rgb(255 255 255 / .12)" : k.ligne}; border-bottom: 0; }
    #hero .fb-cap img { display: block; width: 100%; aspect-ratio: 16 / 8.6; object-fit: cover; object-position: top left; border-radius: ${Math.max(R, 18) - 6}px ${Math.max(R, 18) - 6}px 0 0; }
  </style>
  <div class="fb-in">${surTitre}<h1>${h.titre}</h1><p>${esc(h.texte)}</p>${boutons}</div><div class="fb-cap"><img src="${hi}" alt="${esc(h.alt)}"></div>
</section>`;
  else heroHtml = `<section id="hero" class="hero">
  <style>
    #hero { padding: clamp(110px, 11vw, 140px) clamp(24px, 5vw, 70px) clamp(50px, 6vw, 80px) !important; background: ${k.fond} !important; min-height: 0 !important; }
    ${commun}
    #hero .fb-g { display: grid; grid-template-columns: ${h.image ? "1fr 1.25fr" : "1.05fr 1fr"}; gap: clamp(30px, 5vw, 70px); align-items: center; max-width: 1240px; margin: 0 auto; }
    #hero .fb-sur { background: ${k.doux2 ?? k.carte}; color: ${k.accent}; border: 1px solid ${k.ligne}; } #hero h1 { font-size: clamp(44px, 5.6vw, 80px); color: ${k.texte} !important; -webkit-text-fill-color: ${k.texte}; } #hero p { color: ${k.doux} !important; }
    #hero .fb-b1 { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; } #hero .fb-b2 { border: 1px solid ${k.ligne}; color: ${k.texte}; }
    #hero .fb-g img { width: 100%; aspect-ratio: ${h.image ? "16 / 10.5" : "4 / 4.4"}; object-fit: cover; object-position: top left; ${h.image ? `border: 1px solid ${k.ligne}; box-shadow: 0 30px 60px -30px rgb(0 0 0 / .35);` : ""} border-radius: ${Math.max(R, 20)}px; }
    @media (max-width: 899px) { #hero .fb-g { grid-template-columns: 1fr; } }
  </style>
  <div class="fb-g"><div>${surTitre}<h1>${h.titre}</h1><p>${esc(h.texte)}</p>${boutons}</div><img src="${hi}" alt="${esc(h.alt)}"></div>
</section>`;
  sections.push({ id: "hero", html: heroHtml });

  // ---- Sections
  // Photos agrandies au clic : l'élément « popover » du navigateur (aucun script, fermeture en touchant à côté ou avec Échap)
  const zooms = (id, ids) => ids.map((x, i) => `<div id="${id}-z${i}" popover class="fb-z"><img src="${x}" alt=""><button type="button" popovertarget="${id}-z${i}" popovertargetaction="hide" aria-label="Fermer">×</button></div>`).join("");
  const ZOOM_CSS = (id) => `#${id} .fb-zb { all: unset; display: block; cursor: zoom-in; overflow: hidden; border-radius: ${Math.min(R, 16)}px; } #${id} .fb-zb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .6s cubic-bezier(.2,.7,.2,1); } #${id} .fb-zb:hover img { transform: scale(1.04); } #${id} .fb-zb:focus-visible { outline: 3px solid ${k.accent}; outline-offset: 3px; }
    #${id} .fb-z { position: fixed; inset: 0; margin: auto; width: fit-content; height: fit-content; padding: 0; border: 0; background: transparent; max-width: min(92vw, 1100px); max-height: 88vh; overflow: visible; } #${id} .fb-z::backdrop { background: rgb(0 0 0 / .82); } #${id} .fb-z img { display: block; width: auto; min-width: min(70vw, 700px); max-width: min(92vw, 1100px); max-height: 88vh; object-fit: contain; border-radius: 12px; }
    #${id} .fb-z button { position: absolute; top: -14px; right: -14px; width: 40px; height: 40px; border: 0; border-radius: 999px; background: #fff; color: #111; font-size: 24px; line-height: 1; cursor: pointer; }`;
  const sec = (id, fond, inner, css, titre, sous, centre) => ({ id, html: `<section id="${id}" class="section" aria-labelledby="${id}-h">
  <style>
    #${id} { padding: clamp(70px, 8vw, 110px) clamp(20px, 4vw, 50px) !important; background: ${fond} !important; color: ${fond === k.sombre ? "#fff" : k.texte}; }
    #${id} .fb-in { max-width: 1200px; margin: 0 auto; } #${id} .fb-tete { ${centre ? "text-align: center; margin: 0 auto;" : ""} max-width: 760px; }
    #${id} .fb-tete small { font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: ${fond === k.sombre ? "rgb(255 255 255 / .6)" : k.etiquette ?? k.accent}; }
    #${id} h2 { margin: 10px 0 0; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; font-size: clamp(32px, 4vw, 54px); line-height: 1.05; ${maj} color: inherit; }
    #${id} .fb-tete p { margin: 16px ${centre ? "auto" : "0"} 0; max-width: 600px; font-size: 18px; line-height: 1.6; opacity: .85; }
    ${css}
    #${id} :is(p, li, dd, summary ~ *):not(.fb-p):not(.fb-gros):not(.fb-tete p) { font-size: max(16px, 1em) !important; line-height: 1.65; }
    #${id} :is(article p, li, .fb-l p, details p) { opacity: .88 !important; }
  </style>
  <div class="fb-in"><div class="fb-tete">${sous ? `<small>${esc(sous)}</small>` : ""}<h2 id="${id}-h">${titre}</h2>${c._p ? "" : ""}</div>${inner}</div>
</section>` });
  for (const s of c.sections) {
    const fond = s.fond === "sombre" ? k.sombre : s.fond === "doux" ? k.doux2 ?? k.carte : k.fond;
    if (s.type === "cartes") {
      const n = s.cartes.length, cols = s.colonnes ?? (n >= 4 ? 4 : n);
      const inner = `<div class="fb-g">${s.cartes.map((x) => `<article>${x.image || x.photo ? `<img src="${x.image ?? img(x.photo, s.format ?? "portrait_4_3")}" alt="${esc(x.titre)}">` : ""}<div>${x.tag && c._tags ? `<span class="fb-tag">${esc(x.tag)}</span>` : ""}<h3>${esc(x.titre)}</h3>${x.texte ? `<p>${esc(x.texte)}</p>` : ""}${x.prix ? `<strong>${esc(x.prix)}</strong>` : ""}</div></article>`).join("")}</div>`;
      const rangs = s.variante === "rangs" ? `#${s.id} .fb-g { grid-template-columns: 1fr !important; gap: 16px !important; } #${s.id} article { flex-direction: row !important; align-items: stretch; } #${s.id} article:nth-child(even) { flex-direction: row-reverse !important; } #${s.id} article img { width: 44% !important; aspect-ratio: auto !important; min-height: 240px; } #${s.id} article div { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: clamp(22px, 3vw, 40px) !important; } #${s.id} article .fb-tag { align-self: flex-start; } #${s.id} article h3 { font-size: clamp(22px, 2.4vw, 30px) !important; } @media (max-width: 700px) { #${s.id} article, #${s.id} article:nth-child(even) { flex-direction: column !important; } #${s.id} article img { width: 100% !important; min-height: 200px; } }` : "";
      sections.push(sec(s.id, fond, inner, `${rangs} #${s.id} .fb-g { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 18px; margin-top: 40px; }
    #${s.id} article { overflow: hidden; border-radius: ${R >= 100 ? "999px 999px 24px 24px" : R + "px"}; background: ${fond === k.sombre ? "rgb(255 255 255 / .06)" : k.carte}; border: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .1)" : k.ligne}; display: flex; flex-direction: column; }
    #${s.id} article img { width: 100%; aspect-ratio: ${s.ratio ?? "4 / 4.6"}; object-fit: cover; } #${s.id} article div { padding: 18px 20px 22px; }
    #${s.id} .fb-tag { display: inline-block; margin-bottom: 8px; padding: 4px 10px; border-radius: 999px; background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; font-size: 11px; font-weight: 600; }
    #${s.id} h3 { margin: 0; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; font-size: 21px; line-height: 1.2; } #${s.id} article p { margin: 8px 0 0; font-size: 13.5px; line-height: 1.55; opacity: .72; } #${s.id} article strong { display: block; margin-top: 12px; font-size: 16px; color: ${fond === k.sombre ? "#fff" : k.accent}; }
    @media (max-width: 899px) { #${s.id} .fb-g { grid-template-columns: 1fr 1fr; } } @media (max-width: 560px) { #${s.id} .fb-g { grid-template-columns: 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "duo") {
      const inner = `<div class="fb-d${s.photo ? "" : " fb-d0"}">${s.photo ? `<img src="${img(s.photo, "portrait_4_3")}" alt="${esc(s.alt ?? "")}">` : ""}<div><p class="fb-txt">${esc(s.texte)}</p>${s.points ? `<ul>${s.points.map((p) => `<li><strong>${esc(p[0])}</strong><span>${esc(p[1])}</span></li>`).join("")}</ul>` : ""}<a class="fb-b" href="#contact">${esc(s.bouton ?? c.bouton)}</a></div></div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-d { display: grid; grid-template-columns: ${s.inverse ? "1fr 1fr" : "1fr 1.1fr"}; gap: clamp(30px, 5vw, 70px); align-items: center; margin-top: 30px; ${s.inverse ? "direction: rtl;" : ""} } #${s.id} .fb-d > * { direction: ltr; } #${s.id} .fb-d0 { grid-template-columns: 1fr !important; max-width: 820px; }
    #${s.id} .fb-d img { width: 100%; aspect-ratio: 4 / 4.6; object-fit: cover; border-radius: ${R}px; } #${s.id} .fb-txt { margin: 0; font-size: 17px; line-height: 1.7; opacity: .85; }
    #${s.id} ul { margin: 24px 0 0; padding: 0; list-style: none; } #${s.id} li { padding: 14px 0; border-top: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .15)" : k.ligne}; } #${s.id} li strong { display: block; font-family: ${titreF}; font-size: 18px; font-weight: ${f.graisseTitre ?? 500}; } #${s.id} li span { display: block; margin-top: 4px; font-size: 14px; opacity: .7; }
    #${s.id} .fb-b { display: inline-block; margin-top: 24px; padding: 12px 22px; border-radius: ${R >= 30 ? 999 : R / 2}px; background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; font-size: 14px; font-weight: 600; text-decoration: none; }
    @media (max-width: 899px) { #${s.id} .fb-d { grid-template-columns: 1fr; } }`, s.titre, s.sous, false));
    } else if (s.type === "chiffres") {
      const inner = `<div class="fb-g">${s.chiffres.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-g { display: grid; grid-template-columns: repeat(${s.chiffres.length}, 1fr); gap: 0; margin-top: 36px; border-top: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .15)" : k.ligne}; }
    #${s.id} .fb-g div { padding: 26px 20px 10px 0; } #${s.id} b { display: block; font-family: ${titreF}; font-size: clamp(42px, 5vw, 68px); font-weight: ${f.graisseTitre ?? 500}; line-height: 1; } #${s.id} .fb-g span { display: block; margin-top: 10px; font-size: 14px; opacity: .7; }
    @media (max-width: 760px) { #${s.id} .fb-g { grid-template-columns: 1fr 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "liste") {
      const inner = `<div class="fb-l">${s.lignes.map(([n, d, p]) => `<div><div><h3>${esc(n)}</h3><p>${esc(d)}</p></div><span></span><strong>${esc(p)}</strong></div>`).join("")}</div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-l { margin-top: 34px; display: grid; grid-template-columns: 1fr 1fr; column-gap: 50px; }
    #${s.id} .fb-l > div { display: grid; grid-template-columns: auto 1fr auto; gap: 14px; align-items: baseline; padding: 18px 0; border-bottom: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .15)" : k.ligne}; }
    #${s.id} .fb-l > div > span { border-bottom: 1px dotted currentColor; opacity: .3; } #${s.id} h3 { margin: 0; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; font-size: 19px; } #${s.id} .fb-l p { margin: 4px 0 0; font-size: 13px; opacity: .65; } #${s.id} strong { font-size: 16px; }
    @media (max-width: 899px) { #${s.id} .fb-l { grid-template-columns: 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "galerie") {
      const ids = s.photos.map((p) => img(p, "portrait_4_3"));
      const inner = `<div class="fb-m">${ids.map((x, i) => `<button type="button" class="fb-zb fb-m${i % 5}" popovertarget="${s.id}-z${i}" aria-label="Agrandir la photo"><img src="${x}" alt=""></button>`).join("")}</div>${zooms(s.id, ids)}`;
      sections.push(sec(s.id, fond, inner, `${ZOOM_CSS(s.id)} #${s.id} .fb-m > button:first-child { grid-column: span 2; grid-row: span 2; } #${s.id} .fb-m { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 230px; grid-auto-flow: dense; gap: 12px; margin-top: 36px; }
    #${s.id} .fb-m img { width: 100%; height: 100%; object-fit: cover; border-radius: ${Math.min(R, 14)}px; } #${s.id} .fb-m img:first-child { grid-column: span 2; grid-row: span 2; }
    @media (max-width: 760px) { #${s.id} .fb-m { grid-template-columns: 1fr 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "etapes") {
      const inner = `<div class="fb-g">${s.etapes.map(([t, d], i) => `<div><span>${String(i + 1).padStart(2, "0")}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join("")}</div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-g { display: grid; grid-template-columns: repeat(${s.etapes.length}, 1fr); gap: 18px; margin-top: 36px; }
    #${s.id} .fb-g div { padding: 24px; border-radius: ${R}px; background: ${fond === k.sombre ? "rgb(255 255 255 / .06)" : k.carte}; border: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .1)" : k.ligne}; } #${s.id} .fb-g span { font-family: ${titreF}; font-size: 14px; color: ${k.accent}; }
    #${s.id} h3 { margin: 30px 0 0; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; font-size: 22px; } #${s.id} .fb-g p { margin: 8px 0 0; font-size: 14px; line-height: 1.55; opacity: .72; }
    @media (max-width: 899px) { #${s.id} .fb-g { grid-template-columns: 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "faq") {
      const inner = `<div class="fb-f">${s.questions.map(([q, r]) => `<details><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join("")}</div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-f { max-width: 820px; margin: 30px ${s.centre ? "auto" : "0"} 0; } #${s.id} details { padding: 18px 0; border-bottom: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .15)" : k.ligne}; }
    #${s.id} summary { cursor: pointer; font-size: 17px; font-weight: 600; list-style: none; } #${s.id} summary::after { content: "+"; float: right; color: ${k.accent}; } #${s.id} details p { margin: 10px 0 0; font-size: 15px; line-height: 1.6; opacity: .75; }`, s.titre, s.sous, s.centre));
    } else if (s.type === "prix") {
      const inner = `<div class="fb-g">${s.offres.map((o, i) => `<div class="${i === (s.miseEnAvant ?? 1) ? "fb-on" : ""}"><p class="fb-n">${esc(o.nom)}</p><p class="fb-p">${esc(o.prix)}<span>${esc(o.unite ?? "")}</span></p><ul>${o.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul><a href="#contact">${esc(o.bouton ?? c.bouton)}</a></div>`).join("")}</div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-g { display: grid; grid-template-columns: repeat(${s.offres.length}, 1fr); gap: 18px; margin-top: 40px; }
    #${s.id} .fb-g > div { display: flex; flex-direction: column; padding: 28px; border-radius: ${R}px; background: ${k.carte}; border: 1px solid ${k.ligne}; color: ${k.texte}; } #${s.id} .fb-on { background: ${k.sombre} !important; color: #fff !important; border-color: ${k.sombre} !important; }
    #${s.id} .fb-n { margin: 0; font-weight: 600; } #${s.id} .fb-p { margin: 14px 0 0; font-family: ${titreF}; font-size: 44px; font-weight: 600; } #${s.id} .fb-p span { font-size: 14px; font-weight: 400; opacity: .6; }
    #${s.id} ul { flex: 1; margin: 18px 0 0; padding: 0; list-style: none; } #${s.id} li { padding: 7px 0; font-size: 14px; opacity: .85; } #${s.id} li::before { content: "✓  "; color: ${k.accent}; }
    #${s.id} .fb-g a { margin-top: 20px; padding: 12px; border-radius: ${R >= 30 ? 999 : R / 2}px; background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; text-align: center; font-size: 14px; font-weight: 600; text-decoration: none; }
    @media (max-width: 899px) { #${s.id} .fb-g { grid-template-columns: 1fr; } }`, s.titre, s.sous, true));
    } else if (s.type === "tete") {
      // En-tête d'une page supplémentaire (Prestations, À propos…) : le seul h1 de la page, sobre, sous le menu
      sections.push({ id: s.id, html: `<section id="${s.id}" class="section" aria-labelledby="${s.id}-h">
  <style>#${s.id} { padding: clamp(150px, 16vw, 210px) clamp(20px, 4vw, 50px) clamp(50px, 6vw, 80px) !important; background: ${k.sombre} !important; color: #fff; }
    #${s.id} .fb-in { max-width: 1200px; margin: 0 auto; } #${s.id} small { font-size: 11px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: rgb(255 255 255 / .65); } #${s.id} h1 { color: #fff !important; } #${s.id} p { color: rgb(255 255 255 / .78) !important; }
    #${s.id} h1 { margin: 14px 0 0; max-width: 900px; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; font-size: clamp(42px, 6vw, 84px); line-height: 1.02; letter-spacing: -.02em; ${maj} }
    #${s.id} p { margin: 22px 0 0; max-width: 620px; font-size: 17px; line-height: 1.65; opacity: .78; }
    @media (prefers-reduced-motion: no-preference) { #${s.id} h1, #${s.id} p { animation: fbMonte .8s cubic-bezier(.2,.7,.2,1) both; } #${s.id} p { animation-delay: .12s; } }</style>
  <div class="fb-in">${s.sous ? `<small>${esc(s.sous)}</small>` : ""}<h1 id="${s.id}-h">${esc(s.titre)}</h1>${s.texte ? `<p>${esc(s.texte)}</p>` : ""}</div>
</section>` });
    } else if (s.type === "infos") {
      // Venir nous voir : les horaires et l'adresse DONNÉS par le professionnel, et la carte (seulement avec une adresse)
      const J = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
      const hs = (c.horaires ?? []).filter((h) => h && h.jour);
      const adr = String(c.adresse ?? "").trim(), tel = String(c.telephone ?? "").trim();
      const lignes = hs.length ? `<ul class="fb-h">${[1, 2, 3, 4, 5, 6, 7].map((j) => { const h = hs.find((x) => Number(x.jour) === j); return `<li><span>${J[j]}</span><span>${h?.ouvert ? `${esc(h.debut ?? "")} – ${esc(h.fin ?? "")}` : "Fermé"}</span></li>`; }).join("")}</ul>` : "";
      // La carte : un emplacement que le site remplit lui-même (le HTML des pages ne peut jamais porter de cadre externe)
      const carte = adr ? `<div class="fb-carte" data-bingoo="carte" data-adresse="${esc(adr)}"></div>` : "";
      const inner = `<div class="fb-i"><div>${s.texte ? `<p class="fb-it">${esc(s.texte)}</p>` : ""}${lignes}${adr ? `<p class="fb-ad"><strong>Adresse</strong>${esc(adr)}</p>` : ""}${tel ? `<p class="fb-ad"><strong>Téléphone</strong><a href="tel:${esc(tel.replace(/\s/g, ""))}">${esc(tel)}</a></p>` : ""}${adr ? `<a class="fb-b" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(adr)}">Itinéraire</a>` : ""}</div>${carte}</div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-i { display: grid; grid-template-columns: ${carte ? "1fr 1.25fr" : "1fr"}; gap: clamp(24px, 4vw, 60px); margin-top: 40px; align-items: stretch; }
    #${s.id} .fb-it { margin: 0 0 22px; font-size: 16px; line-height: 1.6; opacity: .8; } #${s.id} .fb-h { list-style: none; margin: 0; padding: 0; } #${s.id} .fb-h li { display: flex; justify-content: space-between; padding: 11px 0; border-bottom: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .12)" : k.ligne}; font-size: 15px; }
    #${s.id} .fb-h li span:last-child { font-weight: 600; } #${s.id} .fb-ad { margin: 18px 0 0; font-size: 15px; line-height: 1.5; } #${s.id} .fb-ad strong { display: block; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: ${k.accent}; margin-bottom: 4px; } #${s.id} .fb-ad a { color: inherit; }
    #${s.id} .fb-b { display: inline-block; margin-top: 24px; padding: 13px 24px; border-radius: ${R >= 30 ? 999 : R / 2}px; background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; font-size: 14px; font-weight: 600; text-decoration: none; }
    #${s.id} .fb-carte { width: 100%; height: 420px; align-self: start; border-radius: ${Math.min(R, 20)}px; overflow: hidden; background: ${k.doux2 ?? k.carte}; } #${s.id} .fb-carte iframe { display: block; width: 100%; height: 420px; border: 0; filter: grayscale(.25); } @media (max-width: 800px) { #${s.id} .fb-carte, #${s.id} .fb-carte iframe { height: 320px; } } @media (max-width: 800px) { #${s.id} .fb-i { grid-template-columns: 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "manifeste") {
      // Grande typographie (1er déc. 2026) : une phrase forte sur toute la largeur ; *mot* passe en italique de couleur
      const t = esc(s.titre).replace(/\*(\s*)([^*]{1,60}?)(\s*)\*/g, "$1<em>$2</em>$3").replace(/<\/em>(?=[A-Za-zÀ-ÿ0-9])/g, "</em> ");
      sections.push({ id: s.id, html: `<section id="${s.id}" class="section" aria-label="${esc(String(s.titre).replace(/\*/g, "").slice(0, 80))}">
  <style>#${s.id} { padding: clamp(90px, 11vw, 160px) clamp(20px, 5vw, 70px) !important; background: ${fond} !important; color: ${fond === k.sombre ? "#fff" : k.texte}; }
    #${s.id} .fb-in { max-width: 1240px; margin: 0 auto; } #${s.id} small { display: block; margin-bottom: 22px; font-size: 11px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: ${fond === k.sombre ? "rgb(255 255 255 / .6)" : k.accent}; }
    #${s.id} p.fb-gros { margin: 0; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; font-size: clamp(36px, 5.6vw, 88px); line-height: 1.04; letter-spacing: -.02em; ${maj} text-wrap: balance; }
    #${s.id} p.fb-gros em { font-style: italic; color: ${fond === k.sombre ? "#fff" : k.accent}; } #${s.id} p.fb-sous { margin: 28px 0 0; max-width: 560px; font-size: 16px; line-height: 1.65; opacity: .75; }</style>
  <div class="fb-in">${s.sous ? `<small>${esc(s.sous)}</small>` : ""}<p class="fb-gros">${t}</p>${s.texte ? `<p class="fb-sous">${esc(s.texte)}</p>` : ""}</div>
</section>` });
    } else if (s.type === "mosaique") {
      // Mosaïque de photos asymétrique : une grande, une haute, une large
      const ids = s.photos.slice(0, 5).map((p, i) => img(p, i === 0 ? "portrait_4_3" : "landscape_4_3"));
      const inner = `<div class="fb-mo">${ids.map((x, i) => `<button type="button" class="fb-zb fb-mo${i}" popovertarget="${s.id}-z${i}" aria-label="Agrandir la photo"><img src="${x}" alt=""></button>`).join("")}</div>${zooms(s.id, ids)}`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-mo { display: grid; grid-template-columns: 1.3fr 1fr 1fr; grid-template-rows: 260px 260px; gap: 12px; margin-top: 36px; }
    ${ZOOM_CSS(s.id)} #${s.id} .fb-mo img { width: 100%; height: 100%; object-fit: cover; border-radius: ${Math.min(R, 16)}px; } #${s.id} .fb-mo0 { grid-row: span 2; } #${s.id} .fb-mo3 { grid-column: span 2; } #${s.id} .fb-mo4 { display: none; }
    @media (max-width: 760px) { #${s.id} .fb-mo { grid-template-columns: 1fr 1fr; grid-template-rows: 300px 180px 180px; } #${s.id} .fb-mo0 { grid-column: span 2; grid-row: auto; } #${s.id} .fb-mo3 { grid-column: span 2; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "avantapres") {
      // Avant / après (rénovation, coiffure, nettoyage, jardin…) : deux photos côte à côte avec leur étiquette
      const a = img(s.avant, "landscape_4_3"), b = img(s.apres, "landscape_4_3");
      const inner = `<div class="fb-aa"><figure><img src="${a}" alt="Avant"><figcaption>Avant</figcaption></figure><figure><img src="${b}" alt="Après"><figcaption>Après</figcaption></figure></div>${s.texte ? `<p class="fb-aat">${esc(s.texte)}</p>` : ""}`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-aa { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 36px; } #${s.id} figure { position: relative; margin: 0; }
    #${s.id} figure img { width: 100%; aspect-ratio: 4 / 3.2; object-fit: cover; border-radius: ${Math.min(R, 18)}px; display: block; }
    #${s.id} figcaption { position: absolute; left: 14px; top: 14px; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; background: ${k.sombre}; color: #fff; } #${s.id} figure + figure figcaption { background: ${k.accent}; color: ${k.surAccent ?? "#fff"}; }
    #${s.id} .fb-aat { margin: 20px 0 0; max-width: 620px; font-size: 15px; line-height: 1.6; opacity: .75; } @media (max-width: 700px) { #${s.id} .fb-aa { grid-template-columns: 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "avis") {
      // Avis de clients : UNIQUEMENT ceux donnés par le membre (jamais inventés)
      const inner = `<div class="fb-av">${s.avis.slice(0, 3).map(([t, qui, det]) => `<figure><blockquote>« ${esc(t)} »</blockquote><figcaption><strong>${esc(qui)}</strong>${det ? `<span>${esc(det)}</span>` : ""}</figcaption></figure>`).join("")}</div>`;
      sections.push(sec(s.id, fond, inner, `#${s.id} .fb-av { display: grid; grid-template-columns: repeat(${Math.min(3, s.avis.length)}, 1fr); gap: 18px; margin-top: 40px; }
    #${s.id} figure { margin: 0; padding: 28px; border-radius: ${R}px; background: ${fond === k.sombre ? "rgb(255 255 255 / .06)" : k.carte}; border: 1px solid ${fond === k.sombre ? "rgb(255 255 255 / .1)" : k.ligne}; display: flex; flex-direction: column; justify-content: space-between; gap: 22px; }
    #${s.id} blockquote { margin: 0; font-family: ${titreF}; font-size: 21px; line-height: 1.35; } #${s.id} figcaption strong { display: block; font-size: 14px; } #${s.id} figcaption span { font-size: 13px; opacity: .65; }
    @media (max-width: 899px) { #${s.id} .fb-av { grid-template-columns: 1fr; } }`, s.titre, s.sous, s.centre));
    } else if (s.type === "bandeau") {
      sections.push({ id: s.id, html: `<section id="${s.id}" class="section" aria-label="${esc(s.mots[0])}" style="overflow:hidden">
  <style>#${s.id} { padding: 16px 0 !important; overflow: hidden; background: ${s.fond === "accent" ? k.accent : k.sombre} !important; color: ${s.fond === "accent" ? k.surAccent ?? "#fff" : "#fff"}; } #${s.id} .fb-r { display: flex; gap: 28px; white-space: nowrap; font-family: ${titreF}; font-size: 15px; letter-spacing: .12em; text-transform: uppercase; }</style>
  <div class="fb-r">${Array.from({ length: 4 }, () => s.mots.map((m) => `<span>${esc(m)}</span><span>/</span>`).join("")).join("")}</div>
</section>` });
    }
  }
  const clairFin = !!c.formulaire, fdF = k.doux2 ?? k.carte;
  sections.push({ id: "contact", html: `<footer class="footer closing" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 8vw, 100px) clamp(20px, 4vw, 50px) 28px !important; background: ${k.sombre} !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 760px; font-family: ${titreF}; font-weight: ${f.graisseTitre ?? 500}; font-size: clamp(34px, 4.4vw, 60px); line-height: 1.05; ${maj} color: #fff; }
    #contact p { margin: 16px auto 0; max-width: 480px; font-size: 15px; line-height: 1.6; color: rgb(255 255 255 / .75); }
    #contact .fb-go { display: inline-block; margin-top: 28px; padding: 14px 26px; border-radius: ${R >= 30 ? 999 : R / 2}px; background: ${k.accent === k.sombre ? "#fff" : k.accent}; color: ${k.accent === k.sombre ? k.sombre : k.surAccent ?? "#fff"}; font-size: 14px; font-weight: 600; text-decoration: none; }
    #contact .fb-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1200px; margin: 70px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .15); font-size: 12px; color: rgb(255 255 255 / .6); }
  </style>
  ${c.formulaire ? `<style>#contact .bingoo-form{--ink:currentColor;display:grid;grid-template-columns:1fr 1fr;gap:14px 18px;max-width:680px;margin:30px auto 0;text-align:left}#contact .bingoo-form .plein{grid-column:1/-1}#contact .bingoo-form label{color:inherit}#contact .bingoo-form .muted{color:inherit!important;opacity:.85}#contact .bingoo-form .btn--primary{background:${k.accent === k.sombre ? "#fff" : k.accent};color:${k.accent === k.sombre ? k.sombre : k.surAccent ?? "#fff"};border:0;border-radius:999px;padding:14px 26px;font-weight:600;cursor:pointer}@media (max-width:640px){#contact .bingoo-form{grid-template-columns:1fr}}</style>` : ""}
  ${clairFin ? `<style>#contact { background: ${fdF} !important; color: ${k.texte} !important; --ink: ${k.texte}; text-align: left !important; } #contact h2 { color: ${k.texte} !important; margin: 0 !important; font-size: clamp(32px, 3.6vw, 50px) !important; } #contact p { color: ${k.texte} !important; opacity: .78; margin-left: 0 !important; font-size: 17px !important; }
    #contact .fb-fin { display: grid; grid-template-columns: .9fr 1.1fr; gap: clamp(30px, 5vw, 80px); max-width: 1200px; margin: 0 auto; align-items: start; } #contact .bingoo-form { margin: 0 !important; max-width: none !important; } #contact .bingoo-form :is(input, select, textarea) { background: #fff !important; border-color: ${k.ligne} !important; } #contact h2 { text-wrap: balance; }
    #contact .bingoo-form .btn--primary { background: ${k.accent} !important; color: ${k.surAccent ?? "#fff"} !important; } #contact .fb-pied { border-top-color: ${k.ligne} !important; color: ${k.texte} !important; opacity: .6; } @media (max-width: 860px) { #contact .fb-fin { grid-template-columns: 1fr; } }</style>` : ""}
  ${clairFin ? `<div class="fb-fin"><div><h2 id="contact-h">${c.fin.titre}</h2><p>${esc(c.fin.texte)}</p></div><div class="fb-form" data-bingoo="contact"></div></div>` : `<h2 id="contact-h">${c.fin.titre}</h2><p>${esc(c.fin.texte)}</p><a class="fb-go" href="mailto:${c.email}">${esc(c.fin.bouton ?? c.bouton)}</a>`}
  <div class="fb-pied"><span>© ${esc(c.marque.replace(/<[^>]+>/g, ""))}${c.formulaire ? "" : " · modèle de la bibliothèque Bingoo!"}</span><span>${c.formulaire ? esc(c.email ?? "") : esc(c.email)}</span></div>
</footer>` });
  return {
    nom: c.nom, slugBase: c.slug, metier: c.metier, images, nav, sections,
    design: { mode: "light", style: c.style, source: "bibliotheque", polices: { titres: f.titres, texte: f.texte }, couleurs: { background: k.fond, foreground: k.texte, primary: k.accent, on_primary: k.surAccent ?? "#FFFFFF", card: k.carte, muted: k.doux2 ?? k.carte, border: k.ligne, muted_foreground: k.doux, accent: k.accent, secondary: k.doux2 ?? k.carte } },
    journal: ["Plan : " + ["hero", ...c.sections.map((s) => s.id), "contact"].join(", ")],
  };
}
