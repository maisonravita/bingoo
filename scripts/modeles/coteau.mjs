// Modèle « Coteau » (29 nov. 2026) : design repris d'une maquette de domaine viticole envoyée par Jean (vignes au soleil
// couchant plein écran, titre à empattements centré avec ornement, grille blanche à quatre cases qui chevauche la photo,
// bande panoramique, bouteille détourée avec fiche du vin et flèches, pied bleu nuit). Textes originaux, aucune marque reprise.
export const nom = "Coteau";
export const slugBase = "coteau";
export const metier = "Domaine viticole";
export const design = {
  mode: "light", style: "Vignes au couchant", source: "bibliotheque",
  polices: { titres: "Alegreya", texte: "Alegreya Sans" },
  couleurs: { background: "#FBF8F1", foreground: "#1E2235", primary: "#252A40", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F2EDE2", border: "#E2DAC9", muted_foreground: "#5E5A52", accent: "#B9893B", secondary: "#F2EDE2", ring: "#252A40", on_accent: "#FFFFFF" },
};
const P = "vineyard photography, warm natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Rolling hills covered with rows of green grapevines at golden sunset, warm hazy sky with soft clouds, vines in the foreground, ${P}.` },
  { id: "IMG_2", pour: "domaine", taille: "landscape_4_3", prompt: `Close-up of hands cutting ripe dark grape bunches with pruning shears during the harvest, green leaves, ${P}.` },
  { id: "IMG_3", pour: "domaine", taille: "landscape_4_3", prompt: `A glass of golden sweet white wine next to two fresh purple figs and an unlabeled dark wine bottle on a pale table, soft daylight, ${P}.` },
  { id: "IMG_4", pour: "panorama", taille: { width: 1920, height: 800 }, prompt: `Wide panoramic view over a valley of vineyards and farmhouses with mountains in the distance, soft morning haze, ${P}.` },
  { id: "IMG_5", pour: "vin", detourer: true, taille: "portrait_4_3", prompt: `A single dark red wine bottle with a plain cream label without any text, standing upright, isolated on a plain white background, studio product photography, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Le domaine", ancre: "domaine" }, { mot: "Nos vins", ancre: "vin" }, { mot: "Dégustation", ancre: "contact" }, { mot: "Contact", ancre: "contact" }];
const N = "#252A40";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Alegreya:ital@0;1&family=Alegreya+Sans:wght@400;500&display=swap");
    header.nav { position: absolute !important; left: 0; right: 0; top: 0; z-index: 20; background: linear-gradient(180deg, rgb(255 252 245 / .85), rgb(255 252 245 / 0)) !important; border: 0 !important; }
    header.nav .nav__logo { align-self: flex-start; margin-top: -1px; padding: 14px 18px 16px; background: ${N}; color: #fff !important; font-family: "Alegreya", serif; font-size: 20px; line-height: 1; text-align: center; letter-spacing: .04em; }
    header.nav .nav__logo small { display: block; margin-top: 3px; font-size: 13px; letter-spacing: .2em; }
    header.nav .nav__links { justify-content: flex-end; gap: 6px !important; } header.nav .nav__link { color: #1E2235 !important; font-family: "Alegreya", serif; font-size: 15px; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">COTEAU<small>VINS</small></a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#vin">Nos vins</a></div><div class="nav__item"><a class="nav__link" href="#domaine">Le domaine</a></div><div class="nav__item"><a class="nav__link" href="#contact">Dégustation</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif co-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 58vw, 760px) !important; padding: 0 24px !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
    #hero h1 { margin: 0; font-family: "Alegreya", serif; font-weight: 400; font-size: clamp(36px, 4vw, 58px); color: #fff !important; -webkit-text-fill-color: #fff; text-shadow: 0 2px 18px rgb(60 30 0 / .35); }
    #hero .co-orn { display: block; margin-top: 10px; color: #fff; font-size: 14px; letter-spacing: .4em; }
  </style>
  <img src="IMG_1" alt="Des collines de vignes au soleil couchant">
  <div><h1>Le goût d'un vrai terroir</h1><span class="co-orn" aria-hidden="true">· ✦ ·</span></div>
</section>` },
  { id: "domaine", html: `<section id="domaine" class="section co-dom" aria-labelledby="dom-h">
  <style>
    #domaine { position: relative; z-index: 2; padding: 0 24px !important; margin-top: -60px; background: transparent !important; }
    #domaine .co-g { display: grid; grid-template-columns: 1fr 1.8fr; max-width: 1000px; margin: 0 auto; background: #FBF8F1; box-shadow: 0 30px 60px -30px rgb(30 20 0 / .35); }
    #domaine .co-c { display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 34px 30px; text-align: center; }
    #domaine img { width: 100%; height: 100%; min-height: 230px; object-fit: cover; display: block; }
    #domaine h2, #domaine h3 { margin: 0; font-family: "Alegreya", serif; font-weight: 400; font-size: 28px; line-height: 1.15; color: #1E2235; }
    #domaine p { margin: 12px 0 0; max-width: 430px; font-family: "Alegreya", serif; font-style: italic; font-size: 14px; line-height: 1.5; color: #3E3B35; }
    #domaine .co-bt { display: inline-block; margin-top: 18px; padding: 6px 22px; border: 1px solid #1E2235; font-family: "Alegreya", serif; font-size: 14px; color: #1E2235; text-decoration: none; }
    @media (max-width: 767px) { #domaine .co-g { grid-template-columns: 1fr; } #domaine .co-ordre { order: 3; } }
  </style>
  <div class="co-g">
    <div class="co-c"><h2 id="dom-h">Les vins<br>du domaine</h2><p>Nos cuvées de garde, nos vins de tous les jours et notre vin doux, élevés au domaine.</p><a class="co-bt" href="#vin">Boutique</a></div>
    <img src="IMG_2" alt="Les vendanges à la main">
    <img class="co-ordre" src="IMG_3" alt="Un verre de vin doux et des figues">
    <div class="co-c"><h3>Notre histoire</h3><p>Une famille de vignerons, des vignes travaillées à la main et le respect du rythme des saisons. Chaque bouteille raconte une année de travail sur nos coteaux.</p></div>
  </div>
</section>` },
  { id: "panorama", html: `<section id="panorama" class="section co-pano" aria-label="Le vignoble">
  <style>
    #panorama { padding: 0 !important; margin-top: -120px; background: transparent !important; }
    #panorama img { display: block; width: 100%; height: clamp(320px, 38vw, 520px); object-fit: cover; }
  </style>
  <img src="IMG_4" alt="Une vallée de vignes et de fermes au pied des montagnes">
</section>` },
  { id: "vin", html: `<section id="vin" class="section co-vin" aria-labelledby="vin-h">
  <style>
    #vin { position: relative; padding: clamp(40px, 5vw, 70px) 24px clamp(80px, 9vw, 120px) !important; background: #FBF8F1 !important; }
    #vin .co-g { display: grid; grid-template-columns: 1fr 1.2fr; gap: clamp(30px, 5vw, 80px); align-items: center; max-width: 900px; margin: 0 auto; }
    #vin .co-bout { display: flex; justify-content: center; margin-top: -170px; } #vin .co-bout img { width: auto; height: clamp(380px, 40vw, 540px); object-fit: contain; filter: drop-shadow(0 30px 30px rgb(0 0 0 / .2)); }
    #vin h2 { margin: 0; font-family: "Alegreya", serif; font-weight: 400; font-size: 28px; color: #1E2235; } #vin .co-sous { margin: 2px 0 0; font-family: "Alegreya", serif; font-size: 19px; color: #3E3B35; }
    #vin .co-an { margin: 22px 0 0; font-family: "Alegreya", serif; font-size: 19px; color: #1E2235; }
    #vin p { margin: 16px 0 0; font-family: "Alegreya", serif; font-style: italic; font-size: 15px; line-height: 1.55; color: #3E3B35; }
    #vin .co-bt { display: inline-block; margin-top: 18px; padding: 5px 26px; border: 1px solid #1E2235; font-family: "Alegreya", serif; font-size: 14px; color: #1E2235; text-decoration: none; }
    #vin .co-fl { position: absolute; top: 45%; font-size: 40px; color: #1E2235; text-decoration: none; } #vin .co-fl.g { left: 6%; } #vin .co-fl.d { right: 6%; }
    #vin .co-pts { display: flex; justify-content: center; gap: 8px; margin-top: 40px; font-size: 10px; color: #1E2235; }
    @media (max-width: 767px) { #vin .co-g { grid-template-columns: 1fr; text-align: center; } #vin .co-bout { margin-top: -120px; } #vin .co-fl { display: none; } }
  </style>
  <a class="co-fl g" href="#vin" aria-label="Vin précédent">‹</a><a class="co-fl d" href="#vin" aria-label="Vin suivant">›</a>
  <div class="co-g">
    <div class="co-bout"><img src="IMG_5" alt="Une bouteille de vin rouge"></div>
    <div><h2 id="vin-h">Rouge de garde</h2><p class="co-sous">Cuvée du coteau</p><p class="co-an">Assemblage de nos plus vieilles vignes</p><p>Un vin profond et velouté, aux arômes de fruits noirs et d'épices douces. Il gagne en finesse avec les années et accompagne les viandes rôties comme les plats mijotés.</p><p>Vendangé à la main, élevé en fûts de chêne au domaine.</p><a class="co-bt" href="#contact">Commander</a></div>
  </div>
  <div class="co-pts" aria-hidden="true">◇ ◇ ◇ ◆ ◇ ◇ ◇</div>
</section>` },
  { id: "contact", html: `<footer class="footer closing co-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: #141725 !important; text-align: center; color: #fff; }
    #contact h2 { margin: 0; font-family: "Alegreya", serif; font-weight: 400; font-size: clamp(26px, 3vw, 36px); color: rgb(255 255 255 / .85); }
    #contact p { margin: 12px auto 0; max-width: 460px; font-family: "Alegreya", serif; font-style: italic; font-size: 15px; color: rgb(255 255 255 / .65); }
    #contact a.co-bt { display: inline-block; margin-top: 22px; padding: 8px 28px; border: 1px solid rgb(255 255 255 / .7); font-family: "Alegreya", serif; font-size: 15px; color: #fff; text-decoration: none; }
    #contact .co-pied { margin-top: 50px; font-size: 11px; color: rgb(255 255 255 / .45); }
  </style>
  <h2 id="contact-h">Venez déguster au domaine</h2>
  <p>Visites des chais et dégustations sur rendez-vous, toute l'année.</p>
  <a class="co-bt" href="mailto:bonjour@coteau.fr">Réserver une dégustation</a>
  <p class="co-pied">© Coteau · modèle de la bibliothèque Bingoo! · L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</p>
</footer>` },
];
export const journal = ["Plan : hero, domaine, panorama, vin, contact"];
