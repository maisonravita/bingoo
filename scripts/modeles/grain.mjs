// Modèle « Grain » (29 nov. 2026) : design repris d'une maquette de café envoyée par Jean (nom centré et menu en petites
// capitales, salle claire au mur de briques avec titre posé sur le mur, trois assiettes de saison, bouton brun, bande
// sombre « événements » avec flèches, « venez nous voir » sur fond jaune avec horaires). Textes originaux, aucune marque
// reprise. Photos du modèle seulement : le site d'un café ne reprend jamais d'image inventée (photos du client).
export const nom = "Grain";
export const slugBase = "grain";
export const metier = "Café et brunch";
export const design = {
  mode: "light", style: "Café clair", source: "bibliotheque",
  polices: { titres: "Fredoka", texte: "Montserrat" },
  couleurs: { background: "#EDEBE8", foreground: "#1E1E1E", primary: "#6B3410", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#E3E0DB", border: "#D5D1CA", muted_foreground: "#4F4B45", accent: "#F7E3A8", secondary: "#F7E3A8", ring: "#6B3410", on_accent: "#1E1E1E" },
};
const P = "cafe photography, bright natural light, realistic, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A bright minimalist cafe interior with a white painted brick wall, round white tables, light wooden chairs and dark pendant lamps, herringbone wooden floor, empty and calm, ${P}.` },
  { id: "IMG_2", pour: "saison", taille: "square_hd", prompt: `Top view of a granola bowl with fresh strawberries, blueberries, raspberries and chopped pistachios on a grey concrete surface, ${P}.` },
  { id: "IMG_3", pour: "saison", taille: "square_hd", prompt: `Top view of a bowl of fresh salad with avocado slices, tomatoes and greens on a grey concrete surface, ${P}.` },
  { id: "IMG_4", pour: "saison", taille: "square_hd", prompt: `Top view of poached eggs on sourdough toast with ham, asparagus and herbs on a white plate with a red rim, grey concrete surface, ${P}.` },
  { id: "IMG_5", pour: "evenements", taille: { width: 1920, height: 900 }, prompt: `A glass cold brew coffee dripper and iced coffee glasses on a dark bar counter, moody light, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "La carte", ancre: "saison" }, { mot: "Événements", ancre: "evenements" }, { mot: "Nous trouver", ancre: "visite" }];
const F = "'Fredoka', sans-serif", M = "#6B3410";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Montserrat:wght@400;500&display=swap");
    header.nav { background: #EDEBE8 !important; border: 0 !important; }
    header.nav .nav__bar { flex-direction: column; justify-content: center; gap: 6px; min-height: 84px; padding-top: 10px; padding-bottom: 10px; }
    header.nav .nav__logo { font-family: ${F}; font-weight: 600; font-size: 22px; letter-spacing: .06em; text-transform: uppercase; color: #1E1E1E !important; }
    header.nav .nav__links { justify-content: center; gap: 2px !important; } header.nav .nav__link { color: #1E1E1E !important; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; }
    @media (max-width: 899px) { header.nav .nav__bar { flex-direction: row; justify-content: space-between; } }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Le Grain</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#saison">La carte</a></div><div class="nav__item"><a class="nav__link" href="#evenements">Événements</a></div><div class="nav__item"><a class="nav__link" href="#visite">Nous trouver</a></div></nav>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero s-clair gr-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(460px, 48vw, 640px) !important; padding: 0 !important; background: #EDEBE8 !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
    #hero h1 { position: absolute; left: 47%; top: 22%; margin: 0; font-family: ${F}; font-weight: 600; font-size: clamp(26px, 3vw, 42px); line-height: 1.2; text-transform: uppercase; color: #1E1E1E !important; -webkit-text-fill-color: #1E1E1E; }
    #hero h1 span { display: block; } #hero h1 span:last-child { margin: 18px 0 0 -26%; }
    @media (max-width: 767px) { #hero h1 { left: 8%; } #hero h1 span:last-child { margin-left: 0; } }
  </style>
  <img src="IMG_1" alt="La salle claire du café">
  <h1><span>Venez pour un café,</span><span>restez pour le plaisir</span></h1>
</section>` },
  { id: "saison", html: `<section id="saison" class="section gr-sa" aria-labelledby="sa-h">
  <style>
    #saison { padding: clamp(60px, 7vw, 90px) 24px !important; background: #EDEBE8 !important; }
    #saison .gr-in { max-width: 820px; margin: 0 auto; } #saison h2 { margin: 0; font-family: ${F}; font-weight: 600; font-size: clamp(24px, 2.4vw, 32px); text-transform: uppercase; color: #1E1E1E; }
    #saison .gr-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 34px; margin-top: 30px; } #saison img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
    #saison h3 { margin: 12px 0 0; font-size: 10.5px; font-weight: 600; letter-spacing: .02em; text-transform: uppercase; color: #1E1E1E; } #saison p { margin: 10px 0 0; font-size: 11.5px; line-height: 1.6; color: #4F4B45; }
    #saison .gr-bt { display: inline-block; margin-top: 36px; padding: 13px 52px; background: ${M}; color: #fff; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #saison .gr-g { grid-template-columns: 1fr; } }
  </style>
  <div class="gr-in"><h2 id="sa-h">De saison, tout frais</h2>
    <div class="gr-g">
      <article><img src="IMG_2" alt="Un bol de granola aux fruits rouges"><h3>Bol granola et fruits rouges</h3><p>Granola maison, fraises, myrtilles et framboises, pistaches concassées. De quoi bien commencer la journée.</p></article>
      <article><img src="IMG_3" alt="Une salade à l'avocat"><h3>Salade d'été à l'avocat</h3><p>Jeunes pousses, avocat, tomates et une vinaigrette aux agrumes. Fraîche et généreuse.</p></article>
      <article><img src="IMG_4" alt="Des œufs pochés sur pain grillé"><h3>Œufs pochés sur toast</h3><p>Œufs pochés sur pain au levain, jambon, asperges et herbes fraîches. Le classique du brunch.</p></article>
    </div><a class="gr-bt" href="#visite">Voir toute la carte</a></div>
</section>` },
  { id: "evenements", html: `<section id="evenements" class="section s-recit gr-ev" aria-labelledby="ev-h">
  <style>
    #evenements { position: relative; overflow: hidden; isolation: isolate; padding: clamp(70px, 8vw, 100px) 24px !important; background: #1E1E1E !important; color: #fff; }
    #evenements > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #evenements::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(0 0 0 / .55); }
    #evenements .gr-in { max-width: 820px; margin: 0 auto; padding-left: clamp(0px, 14vw, 150px); }
    #evenements small { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; } #evenements h2 { margin: 6px 0 0; font-family: ${F}; font-weight: 600; font-size: clamp(22px, 2vw, 28px); text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #evenements p { margin: 12px 0 0; font-size: 12.5px; line-height: 1.6; color: #fff !important; -webkit-text-fill-color: #fff; }
    #evenements a { display: inline-block; margin-top: 16px; padding: 9px 16px; background: #A0471B; color: #fff; font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; }
    #evenements .gr-fl { position: absolute; top: 50%; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #E8D7A6; color: #1E1E1E; text-decoration: none; } #evenements .gr-fl.g { left: 4%; } #evenements .gr-fl.d { right: 4%; }
  </style>
  <img src="IMG_5" alt="Du café filtré à froid sur un comptoir">
  <a class="gr-fl g" href="#evenements" aria-label="Événement précédent">←</a><a class="gr-fl d" href="#evenements" aria-label="Événement suivant">→</a>
  <div class="gr-in"><small>Prochain événement</small><h2 id="ev-h">Atelier café filtré à froid</h2><p>Un samedi matin pour apprendre à préparer un café froid à la maison, dégustation comprise.</p><a href="#visite">Voir les détails</a></div>
</section>` },
  { id: "visite", html: `<section id="visite" class="section gr-vi" aria-labelledby="vi-h">
  <style>
    #visite { padding: clamp(50px, 6vw, 80px) 24px !important; background: #F7E3A8 !important; }
    #visite .gr-g { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(24px, 4vw, 50px); max-width: 960px; margin: 0 auto; align-items: center; }
    #visite .gr-plan { aspect-ratio: 4 / 3; background: repeating-linear-gradient(0deg, #E7E4DE 0 1px, #F2F0EC 1px 38px), repeating-linear-gradient(90deg, #E7E4DE 0 1px, transparent 1px 52px); display: grid; place-items: center; color: #1E1E1E; font-size: 28px; }
    #visite h2 { margin: 0; font-family: ${F}; font-weight: 600; font-size: clamp(24px, 2.4vw, 32px); text-transform: uppercase; color: #1E1E1E; }
    #visite h3 { margin: 24px 0 0; font-size: 12px; font-weight: 600; text-transform: uppercase; color: #1E1E1E; } #visite p { margin: 8px 0 0; font-size: 12.5px; line-height: 1.6; color: #3A3732; }
    @media (max-width: 767px) { #visite .gr-g { grid-template-columns: 1fr; } }
  </style>
  <div class="gr-g"><div class="gr-plan" aria-hidden="true">📍</div>
    <div><h2 id="vi-h">Venez nous voir</h2><p>Adresse du café<br>Code postal et ville</p><h3>Horaires</h3><p><b>Du lundi au vendredi :</b> 7 h 30 – 18 h<br><b>Samedi et dimanche :</b> 9 h – 18 h<br><i>Brunch servi jusqu'à 14 h le week-end</i></p><p>Sans réservation : il suffit de passer !</p></div></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing gr-contact" id="contact" aria-label="Pied de page">
  <style>
    #contact { padding: 40px 24px 26px !important; background: #EDEBE8 !important; }
    #contact .gr-in { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 20px; max-width: 960px; margin: 0 auto; font-size: 11px; color: #4F4B45; }
    #contact strong { display: block; font-family: ${F}; font-size: 18px; letter-spacing: .04em; text-transform: uppercase; color: #1E1E1E; }
  </style>
  <div class="gr-in"><div><strong>Le Grain</strong>Café et brunch, fait maison</div><div>© Le Grain · modèle de la bibliothèque Bingoo!<br>bonjour@legrain.fr</div></div>
</footer>` },
];
export const journal = ["Plan : hero, saison, evenements, visite, contact"];
