// Modèle « Ailleurs » (29 nov. 2026) : design repris d'une maquette d'agence de voyage envoyée par Jean (photo plein écran
// d'une baie aux pitons rocheux, pastille, grand titre à empattements centré, bouton jaune ; trois colonnes crème avec
// photo haute ; quatre cartes de destinations). Textes originaux, aucune marque reprise.
export const nom = "Ailleurs";
export const slugBase = "ailleurs";
export const metier = "Agence de voyages sur mesure";
export const design = {
  mode: "light", style: "Baie émeraude", source: "bibliotheque",
  polices: { titres: "Cormorant Garamond", texte: "Outfit" },
  couleurs: { background: "#FAF7F2", foreground: "#18292E", primary: "#0F5566", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F1ECE3", border: "#E4DED3", muted_foreground: "#5C6B6F", accent: "#F2C14E", secondary: "#EAF5F8", ring: "#0F5566", on_accent: "#18292E" },
};
const P = "travel photography, natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Wide aerial view of an emerald bay with tall green limestone karst islands, a few white traditional cruise boats on calm turquoise water, dramatic soft clouds, ${P}.` },
  { id: "IMG_2", pour: "valeurs", taille: "portrait_4_3", prompt: `Seen from behind, a couple sitting at the bow of a wooden longtail boat looking at green limestone cliffs and blue sky, summer clothes and straw hat, ${P}.` },
  { id: "IMG_3", pour: "valeurs", taille: "landscape_4_3", prompt: `Two hikers in colorful jackets on a snowy mountain trail under blue sky, small in the frame, ${P}.` },
  { id: "IMG_4", pour: "valeurs", taille: "landscape_4_3", prompt: `A red paper umbrella under a blossoming tree in a traditional garden, soft spring light, ${P}.` },
  { id: "IMG_5", pour: "destinations", taille: "portrait_4_3", prompt: `Lush green rice terraces with a small tiered stone temple in the morning mist, tropical island, ${P}.` },
  { id: "IMG_6", pour: "destinations", taille: "portrait_4_3", prompt: `Snow-capped alpine peaks above a green valley with a small wooden chalet village, crisp blue sky, ${P}.` },
  { id: "IMG_7", pour: "destinations", taille: "portrait_4_3", prompt: `A red five-storey wooden pagoda among autumn maple trees, calm evening light, ${P}.` },
  { id: "IMG_8", pour: "destinations", taille: "portrait_4_3", prompt: `Jagged granite mountain peaks reflected in a turquoise glacial lake, golden steppe in the foreground, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Notre façon", ancre: "valeurs" }, { mot: "Destinations", ancre: "destinations" }, { mot: "Contact", ancre: "contact" }];
const C = "#0F5566";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Outfit:wght@400;500;600&display=swap");
    header.nav { position: absolute !important; left: 0; right: 0; top: 0; z-index: 20; background: transparent !important; border: 0 !important; }
    header.nav .nav__logo { font-family: "Cormorant Garamond", serif; font-size: 30px; letter-spacing: .02em; color: #fff !important; }
    header.nav .nav__links { justify-content: center; gap: 6px !important; } header.nav .nav__link { color: rgb(255 255 255 / .82) !important; font-size: 12px; }
    header.nav .ai-go { display: inline-flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: 8px; background: #fff; color: #18292E; font-size: 12px; font-weight: 500; text-decoration: none; }
    header.nav .nav__toggle { color: #fff; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">AILLEURS</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#valeurs">Notre façon</a></div><div class="nav__item"><a class="nav__link" href="#destinations">Destinations</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <div class="nav__actions"><a class="ai-go" href="#contact">Préparer mon voyage →</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ai-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; padding: clamp(150px, 15vw, 190px) 24px clamp(70px, 8vw, 110px) !important; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgb(10 30 36 / .45), rgb(10 30 36 / .1) 45%, rgb(10 30 36 / .35)); }
    #hero .ai-pil { display: inline-block; padding: 6px 14px; border-radius: 999px; background: rgb(20 30 32 / .55); color: #fff; font-size: 10.5px; letter-spacing: .08em; text-transform: uppercase; }
    #hero h1 { margin: 18px auto 0; max-width: 760px; font-family: "Cormorant Garamond", serif; font-weight: 500; font-size: clamp(46px, 6vw, 84px); line-height: .98; letter-spacing: -.01em; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 18px auto 0; max-width: 470px; font-size: 15px; line-height: 1.5; color: rgb(255 255 255 / .92) !important; -webkit-text-fill-color: rgb(255 255 255 / .92); }
    #hero .ai-go { display: inline-block; margin-top: 24px; padding: 12px 22px; border-radius: 8px; background: #F2C14E; color: #18292E !important; font-size: 13px; font-weight: 600; text-decoration: none; }
    #hero .ai-marques { display: flex; justify-content: center; flex-wrap: wrap; gap: clamp(20px, 5vw, 70px); margin-top: clamp(60px, 7vw, 100px); color: #fff; font-size: 15px; font-weight: 600; letter-spacing: .02em; opacity: .9; }
  </style>
  <img src="IMG_1" alt="Une baie émeraude bordée de pitons rocheux">
  <span class="ai-pil">Votre prochaine grande échappée</span>
  <h1>Le monde, à votre façon.</h1>
  <p>Des destinations rares, des voyages préparés avec soin et des expériences pensées autour de vos envies.</p>
  <a class="ai-go" href="#destinations">Voir les destinations →</a>
  <div class="ai-marques" aria-label="Nos engagements"><span>✦ Sur mesure</span><span>◎ Petits groupes</span><span>❖ Guides locaux</span><span>◇ Assistance 7 j/7</span></div>
</section>` },
  { id: "valeurs", html: `<section id="valeurs" class="section ai-valeurs" aria-labelledby="valeurs-h">
  <style>
    #valeurs { padding: clamp(70px, 8vw, 110px) 24px !important; background: #FAF7F2 !important; }
    #valeurs .ai-g { display: grid; grid-template-columns: 1.05fr 1fr 1fr; gap: clamp(24px, 3vw, 40px); max-width: 1100px; margin: 0 auto; align-items: stretch; }
    #valeurs small { font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: ${C}; }
    #valeurs h2 { margin: 12px 0 0; font-family: "Cormorant Garamond", serif; font-weight: 500; font-size: clamp(36px, 3.8vw, 52px); line-height: 1.02; color: #18292E; }
    #valeurs .ai-g > div:first-child p { margin: 22px 0 0; max-width: 320px; font-size: 13.5px; line-height: 1.6; color: #5C6B6F; }
    #valeurs .ai-col { display: flex; flex-direction: column; justify-content: space-between; }
    #valeurs .ai-bt { display: block; margin-top: 40px; padding: 13px 18px; border-radius: 6px; background: ${C}; color: #fff; font-size: 13px; text-decoration: none; }
    #valeurs .ai-haute { width: 100%; height: 100%; min-height: 420px; object-fit: cover; border-radius: 14px; }
    #valeurs ul { margin: 0; padding: 0; list-style: none; } #valeurs li { padding: 0 0 18px; margin-bottom: 18px; border-bottom: 1px solid #E4DED3; }
    #valeurs h3 { margin: 0; font-family: "Cormorant Garamond", serif; font-weight: 500; font-size: 24px; color: #18292E; } #valeurs li p { margin: 6px 0 0; font-size: 12.5px; line-height: 1.55; color: #5C6B6F; }
    #valeurs .ai-mini { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } #valeurs .ai-mini img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 10px; }
    @media (max-width: 899px) { #valeurs .ai-g { grid-template-columns: 1fr; } #valeurs .ai-haute { min-height: 360px; } }
  </style>
  <div class="ai-g">
    <div class="ai-col"><div><small>Voyager avec du sens</small><h2 id="valeurs-h">Plus que des lieux. Des souvenirs qui comptent.</h2><p>Nous croyons que les plus beaux voyages vont au-delà des visites. Des trésors cachés aux rencontres avec les gens du pays, chaque séjour vous rapproche des lieux et de ceux qui les font vivre.</p></div><a class="ai-bt" href="#contact">Découvrir notre histoire →</a></div>
    <img class="ai-haute" src="IMG_2" alt="Un couple à l'avant d'un bateau face aux falaises">
    <div class="ai-col"><ul><li><h3>Préparé avec soin</h3><p>Chaque voyage est pensé dans le détail, de la destination aux plus petites attentions.</p></li><li><h3>Le savoir local</h3><p>Des expériences authentiques, guidées par celles et ceux qui connaissent chaque lieu par cœur.</p></li><li><h3>Un suivi personnel</h3><p>Un interlocuteur unique, à l'écoute de vos envies avant, pendant et après le départ.</p></li></ul>
      <div class="ai-mini"><img src="IMG_3" alt="Randonnée sur un sentier enneigé"><img src="IMG_4" alt="Une ombrelle rouge sous un arbre en fleurs"></div></div>
  </div>
</section>` },
  { id: "destinations", html: `<section id="destinations" class="section ai-dest" aria-labelledby="dest-h">
  <style>
    #destinations { padding: clamp(70px, 8vw, 110px) 24px !important; background: #fff !important; text-align: center; }
    #destinations small { font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: ${C}; }
    #destinations h2 { margin: 12px 0 0; font-family: "Cormorant Garamond", serif; font-weight: 500; font-size: clamp(36px, 4vw, 56px); color: #18292E; }
    #destinations .ai-in { margin: 14px auto 0; max-width: 520px; font-size: 13.5px; line-height: 1.55; color: #5C6B6F; }
    #destinations .ai-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; max-width: 1100px; margin: 46px auto 0; text-align: left; }
    #destinations article { overflow: hidden; border-radius: 12px; background: #EAF5F8; display: flex; flex-direction: column; }
    #destinations article img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
    #destinations article div { flex: 1; display: flex; flex-direction: column; padding: 16px 18px 18px; }
    #destinations h3 { margin: 0; font-family: "Cormorant Garamond", serif; font-weight: 500; font-size: 22px; color: #18292E; } #destinations article p { flex: 1; margin: 8px 0 0; font-size: 12px; line-height: 1.55; color: #5C6B6F; }
    #destinations article a { margin-top: 16px; padding-top: 14px; border-top: 1px solid #D3E6EB; font-size: 12px; font-weight: 500; color: ${C}; text-decoration: none; }
    @media (max-width: 899px) { #destinations .ai-g { grid-template-columns: 1fr 1fr; } } @media (max-width: 520px) { #destinations .ai-g { grid-template-columns: 1fr; } }
  </style>
  <small>Des lieux à découvrir</small>
  <h2 id="dest-h">Trouvez votre prochain coup de cœur.</h2>
  <p class="ai-in">Des côtes ensoleillées aux sommets enneigés, des destinations qui donnent envie de voir le monde autrement.</p>
  <div class="ai-g">
    <article><img src="IMG_5" alt="Rizières en terrasses et temple"><div><h3>Rizières et temples</h3><p>Terrasses verdoyantes, temples sacrés et traditions d'île qui rendent chaque instant précieux.</p><a href="#contact">Découvrir →</a></div></article>
    <article><img src="IMG_6" alt="Sommets enneigés au-dessus d'un village"><div><h3>Villages des Alpes</h3><p>Sommets enneigés, villages de montagne pleins de charme et lacs d'une eau limpide.</p><a href="#contact">Découvrir →</a></div></article>
    <article><img src="IMG_7" alt="Une pagode rouge parmi les érables"><div><h3>Jardins et pagodes</h3><p>Temples anciens, jardins paisibles et traditions qui rythment encore la vie de tous les jours.</p><a href="#contact">Découvrir →</a></div></article>
    <article><img src="IMG_8" alt="Pics de granit et lac turquoise"><div><h3>Grands espaces</h3><p>Vastes étendues sauvages, sentiers de montagne et paysages spectaculaires au bout du monde.</p><a href="#contact">Découvrir →</a></div></article>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing ai-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: ${C} !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 640px; font-family: "Cormorant Garamond", serif; font-weight: 500; font-size: clamp(34px, 4vw, 54px); line-height: 1.05; color: #fff; }
    #contact p { margin: 14px auto 0; max-width: 440px; font-size: 13.5px; line-height: 1.55; color: rgb(255 255 255 / .8); }
    #contact .ai-go { display: inline-block; margin-top: 24px; padding: 12px 22px; border-radius: 8px; background: #F2C14E; color: #18292E; font-size: 13px; font-weight: 600; text-decoration: none; }
    #contact .ai-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1100px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .2); font-size: 11.5px; color: rgb(255 255 255 / .7); }
  </style>
  <h2 id="contact-h">Parlez-nous du voyage dont vous rêvez.</h2>
  <p>Racontez-nous vos envies : nous vous proposons un itinéraire sur mesure, sans engagement.</p>
  <a class="ai-go" href="mailto:bonjour@ailleurs.fr">Préparer mon voyage →</a>
  <div class="ai-pied"><span>© Ailleurs · modèle de la bibliothèque Bingoo!</span><span>bonjour@ailleurs.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, valeurs, destinations, contact"];
