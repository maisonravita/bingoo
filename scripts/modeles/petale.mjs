// Modèle « Pétale » (29 nov. 2026) : design repris d'une maquette de fleuriste envoyée par Jean (fond grège, grande branche
// de tulipes détourée qui traverse le premier écran, mots du titre éclatés de part et d'autre, quatre bouquets sur fond
// sombre avec nom et prix, bouton en contour, mission en deux colonnes). Textes originaux, aucune marque reprise.
export const nom = "Pétale";
export const slugBase = "petale";
export const metier = "Fleuriste";
export const design = {
  mode: "light", style: "Tulipe éditoriale", source: "bibliotheque",
  polices: { titres: "Playfair Display", texte: "Montserrat" },
  couleurs: { background: "#F3F1EE", foreground: "#222222", primary: "#222222", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EAE6E0", border: "#D9D4CC", muted_foreground: "#5D5A55", accent: "#E2572B", secondary: "#EAE6E0", ring: "#222222", on_accent: "#FFFFFF" },
};
const P = "studio flower photography, soft natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", detourer: true, taille: { width: 1600, height: 1600 }, prompt: `A long curving stem of two large open parrot tulips in vivid orange and yellow with red flame streaks, with a few red crocosmia sprays, isolated on a plain light warm grey background, ${P}.` },
  { id: "IMG_2", pour: "bouquets", taille: "portrait_4_3", prompt: `A hand holding a bouquet of light pink garden roses with green leaves against a dark slate blue-grey wall, ${P}.` },
  { id: "IMG_3", pour: "bouquets", taille: "portrait_4_3", prompt: `Top view of a round bouquet of peach and coral orange roses held against a dark charcoal background, ${P}.` },
  { id: "IMG_4", pour: "bouquets", taille: "portrait_4_3", prompt: `Close-up of many soft pale pink ranunculus flowers filling the frame, delicate layered petals, ${P}.` },
  { id: "IMG_5", pour: "bouquets", taille: "portrait_4_3", prompt: `A loose bouquet of dusty pink and mauve roses against a dark slate blue-grey background, ${P}.` },
];
export const nav = [{ mot: "Bouquets", ancre: "bouquets" }, { mot: "La boutique", ancre: "mission" }, { mot: "Livraison", ancre: "contact" }, { mot: "Contact", ancre: "contact" }];

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@400;600&display=swap");
    header.nav { background: #fff !important; border: 0 !important; }
    header.nav .nav__logo { font-family: "Playfair Display", serif; font-size: 16px; font-weight: 700; letter-spacing: .01em; color: #222 !important; }
    header.nav .nav__links { justify-content: flex-end; gap: 10px !important; } header.nav .nav__link { color: #222 !important; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; }
    header.nav .pe-ic { display: inline-flex; gap: 14px; color: #222; } header.nav .pe-ic svg { width: 17px; height: 17px; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Pétale.</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#bouquets">Bouquets</a></div><div class="nav__item"><a class="nav__link" href="#mission">La boutique</a></div><div class="nav__item"><a class="nav__link" href="#contact">Livraison</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <div class="nav__actions pe-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 8h12l-1 12H7L6 8Zm3 0a3 3 0 0 1 6 0"/></svg></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair pe-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; padding: 0 24px !important; background: #F3F1EE !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero .pe-in { position: relative; max-width: 1180px; height: clamp(560px, 62vw, 760px); margin: 0 auto; }
    #hero .pe-in > img { position: absolute; left: -8%; top: -4%; width: 66%; height: auto; max-height: 110%; object-fit: contain; z-index: 1; }
    #hero h1 { margin: 0; font-family: "Playfair Display", serif; font-weight: 400; color: #222 !important; -webkit-text-fill-color: #222; line-height: .95; }
    #hero .pe-m1 { position: absolute; left: 10%; top: 12%; z-index: 2; font-size: clamp(60px, 8vw, 116px); }
    #hero .pe-m2 { position: absolute; left: 56%; top: 52%; z-index: 2; font-size: clamp(60px, 8vw, 116px); }
    #hero .pe-m2 em { display: block; font-style: italic; font-size: .62em; margin-left: .1em; }
    #hero p { position: absolute; left: 56%; top: 80%; z-index: 2; max-width: 300px; margin: 0; font-size: 12.5px; line-height: 1.6; color: #444 !important; -webkit-text-fill-color: #444; }
    @media (max-width: 767px) { #hero .pe-in { height: 640px; } #hero .pe-in > img { width: 110%; left: -20%; top: 4%; } #hero .pe-m1 { left: 4%; top: 4%; } #hero .pe-m2 { left: 30%; top: 52%; } #hero p { left: 6%; right: 6%; top: 80%; } }
  </style>
  <div class="pe-in">
    <img src="IMG_1" alt="Une branche de tulipes perroquet orange et jaune">
    <h1><span class="pe-m1">Bien</span><span class="pe-m2"><em>plus que</em>des fleurs</span></h1>
    <p>Notre atelier compose chaque bouquet à la commande, avec des fleurs de saison choisies une à une et tout notre savoir-faire.</p>
  </div>
</section>` },
  { id: "bouquets", html: `<section id="bouquets" class="section pe-bq" aria-labelledby="bq-h">
  <style>
    #bouquets { padding: clamp(50px, 6vw, 80px) 24px clamp(80px, 9vw, 120px) !important; background: #F3F1EE !important; text-align: center; }
    #bouquets h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    #bouquets .pe-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; max-width: 1180px; margin: 0 auto; text-align: left; }
    #bouquets figure { margin: 0; position: relative; } #bouquets img { width: 100%; aspect-ratio: 5 / 7; object-fit: cover; }
    #bouquets .pe-tag { position: absolute; left: 10px; top: 10px; padding: 4px 8px; background: #fff; font-size: 9px; letter-spacing: .08em; text-transform: uppercase; color: #222; }
    #bouquets h3 { margin: 14px 0 0; font-size: 13px; font-weight: 600; color: #222; } #bouquets figcaption p { margin: 4px 0 0; font-size: 12.5px; color: #5D5A55; }
    #bouquets .pe-bt { display: inline-flex; align-items: center; gap: 14px; margin-top: 52px; padding: 16px 58px; border: 1px solid #222; font-size: 11px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: #222; text-decoration: none; }
    @media (max-width: 899px) { #bouquets .pe-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 id="bq-h">Nos bouquets</h2>
  <div class="pe-g">
    <figure><img src="IMG_2" alt="Bouquet de roses rose pâle"><figcaption><h3>Roses poudrées</h3><p>45 €</p></figcaption></figure>
    <figure><img src="IMG_3" alt="Bouquet de roses pêche"><span class="pe-tag">Le plus offert</span><figcaption><h3>Roses pêche</h3><p>55 €</p></figcaption></figure>
    <figure><img src="IMG_4" alt="Renoncules rose pâle"><figcaption><h3>Renoncules</h3><p>50 €</p></figcaption></figure>
    <figure><img src="IMG_5" alt="Bouquet de roses vieux rose"><figcaption><h3>Roses anciennes</h3><p>45 €</p></figcaption></figure>
  </div>
  <a class="pe-bt" href="#contact">Tous les bouquets <span aria-hidden="true">⟶</span></a>
</section>` },
  { id: "mission", html: `<section id="mission" class="section pe-mi" aria-labelledby="mi-h">
  <style>
    #mission { padding: clamp(80px, 9vw, 120px) 24px !important; background: linear-gradient(180deg, #fff, #EEEDEB) !important; }
    #mission .pe-g { display: grid; grid-template-columns: 1fr 1.1fr 1.1fr; gap: clamp(24px, 4vw, 60px); max-width: 1180px; margin: 0 auto; }
    #mission h2 { margin: 0; font-family: "Playfair Display", serif; font-weight: 400; font-size: clamp(38px, 4vw, 54px); color: #222; } #mission h2 em { font-style: italic; }
    #mission p { margin: 0 0 16px; font-size: 12.5px; line-height: 1.7; color: #444; } #mission a { font-size: 12.5px; font-weight: 600; color: #222; }
    @media (max-width: 899px) { #mission .pe-g { grid-template-columns: 1fr; } }
  </style>
  <div class="pe-g">
    <h2 id="mi-h"><em>notre</em> métier</h2>
    <div><p>Notre boutique est née d'une envie simple : offrir de belles fleurs de saison à un prix juste, composées avec soin pour chaque occasion.</p><p>Nous sommes une petite équipe passionnée, attachée aux producteurs que nous connaissons et à des bouquets qui durent.</p></div>
    <div><p>Chaque client compte. Nous prenons le temps de comprendre ce que vous voulez dire avec vos fleurs, pour un cadeau qui touche vraiment. Passez à la boutique, ou contactez-nous pour un mariage ou un événement.</p><a href="#contact">Nous écrire</a></div>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing pe-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: #222 !important; color: #fff; }
    #contact .pe-in { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 24px; max-width: 1180px; margin: 0 auto; }
    #contact h2 { margin: 0; font-family: "Playfair Display", serif; font-weight: 400; font-size: clamp(34px, 4vw, 52px); line-height: 1.05; color: #fff; } #contact h2 em { font-style: italic; }
    #contact a.pe-bt { padding: 15px 40px; border: 1px solid #fff; font-size: 11px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: #fff; text-decoration: none; }
    #contact .pe-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1180px; margin: 50px auto 0; padding-top: 18px; border-top: 1px solid rgb(255 255 255 / .2); font-size: 11px; color: rgb(255 255 255 / .65); }
  </style>
  <div class="pe-in"><h2 id="contact-h">Un bouquet, <em>une attention.</em></h2><a class="pe-bt" href="mailto:bonjour@petale.fr">Commander un bouquet</a></div>
  <div class="pe-pied"><span>© Pétale · modèle de la bibliothèque Bingoo!</span><span>bonjour@petale.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, bouquets, mission, contact"];
