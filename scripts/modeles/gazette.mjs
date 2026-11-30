// Modèle « Gazette » (30 nov. 2026) : blog magazine, d'après une maquette envoyée par Jean (logo fin centré avec devise
// à gauche et recherche à droite, rubriques en capitales, grande photo à la une avec titre géant, quatre derniers
// articles en colonnes avec étiquette noire, « Populaire en ce moment » en liste à vignettes à côté de deux articles).
// Textes originaux, aucune marque reprise.
export const nom = "Gazette";
export const slugBase = "gazette";
export const metier = "Blog magazine (mode de vie, culture, style)";
export const design = {
  mode: "light", style: "Magazine épuré", source: "bibliotheque",
  polices: { titres: "Marcellus", texte: "Outfit" },
  couleurs: { background: "#FBFAF7", foreground: "#1A1A1A", primary: "#1A1A1A", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F2F0EB", border: "#E6E3DC", muted_foreground: "#6B6862", accent: "#1A1A1A", secondary: "#F2F0EB" },
};
const P = "editorial magazine photography, soft natural light, muted warm tones, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Side profile of a young woman with her hair tied back, sitting in a calm sunlit room, a wooden bowl in the blurred foreground, warm brown and beige tones, quiet mood, ${P}.` },
  { id: "IMG_2", pour: "articles", taille: "landscape_4_3", prompt: `A hand holding a string of small golden beads above a white egg on crumpled paper, dark background, still life, ${P}.` },
  { id: "IMG_3", pour: "articles", taille: "landscape_4_3", prompt: `A woman in a long black dress on a pale sandy beach holding a large round white mirror, overcast sky, fashion editorial, ${P}.` },
  { id: "IMG_4", pour: "articles", taille: "landscape_4_3", prompt: `A hand holding a small bouquet of white wildflowers against a pale grey sky, minimalist, ${P}.` },
  { id: "IMG_5", pour: "articles", taille: "landscape_4_3", prompt: `A glossy green apple on a silver spoon above a dark olive background, still life, ${P}.` },
  { id: "IMG_6", pour: "populaires", taille: "landscape_4_3", prompt: `A matcha bowl, a bamboo whisk and a small wooden spoon on a sunlit stone table with long shadows, ${P}.` },
  { id: "IMG_7", pour: "populaires", taille: "landscape_4_3", prompt: `Black and white photo of a man in a white shirt and a woman in a light dress standing on a small boat on dark water, seen from behind, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Articles", ancre: "articles" }, { mot: "Populaires", ancre: "populaires" }, { mot: "Newsletter", ancre: "contact" }];

const T = `"Marcellus", serif`;
const etiquette = (m) => `<span class="gz-tag">${m}</span>`;
export const sections = [
  { id: "nav", html: `<header class="nav gz-nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Marcellus&family=Outfit:wght@300;400;500;600&display=swap");
    header.nav { background: #FBFAF7 !important; border: 0 !important; border-bottom: 1px solid #E6E3DC !important; }
    header.nav .nav__bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
    header.nav .gz-devise { font-family: ${T}; font-style: italic; font-size: 13px; color: #6B6862; }
    header.nav .nav__logo { justify-self: center; font-family: ${T}; font-size: 30px; letter-spacing: .14em; color: #1A1A1A !important; text-decoration: none; }
    header.nav .nav__links { grid-column: 1 / -1; justify-content: center; gap: 18px !important; padding-top: 12px; margin-top: 12px; border-top: 1px solid #E6E3DC; }
    header.nav .nav__link { color: #1A1A1A !important; font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; }
    header.nav .nav__actions { justify-self: end; } header.nav .gz-cherche { display: inline-flex; align-items: center; gap: 8px; font-family: ${T}; font-style: italic; font-size: 13px; color: #8C8880; text-decoration: none; }
    header.nav .nav__toggle { color: #1A1A1A; }
    @media (max-width: 899px) { header.nav .gz-devise, header.nav .gz-cherche { display: none; } header.nav .nav__bar { grid-template-columns: 1fr auto; } }
  </style>
  <div class="wrap nav__bar">
    <span class="gz-devise">— des histoires pour chaque jour</span>
    <a class="nav__logo" href="#hero">GAZETTE</a>
    <div class="nav__actions"><a class="gz-cherche" href="#articles"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>chercher un article…</a></div>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#hero">Accueil</a></div><div class="nav__item"><a class="nav__link" href="#articles">Articles</a></div><div class="nav__item"><a class="nav__link" href="#populaires">Populaires</a></div><div class="nav__item"><a class="nav__link" href="#contact">Newsletter</a></div></nav>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero gz-hero">
  <style>
    #hero { padding: clamp(24px, 3vw, 36px) 24px 0 !important; background: #FBFAF7 !important; min-height: 0 !important; }
    #hero .gz-une { position: relative; overflow: hidden; isolation: isolate; max-width: 1180px; margin: 0 auto; min-height: clamp(420px, 44vw, 560px); display: flex; flex-direction: column; justify-content: space-between; padding: clamp(28px, 4vw, 56px); }
    #hero .gz-une > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero .gz-une::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgb(20 14 8 / .5), rgb(20 14 8 / .05) 60%); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(56px, 8.4vw, 118px); line-height: .92; letter-spacing: .01em; color: #fff !important; -webkit-text-fill-color: #fff; text-transform: uppercase; }
    #hero .gz-cat { font-size: 10px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: #fff; }
    #hero .gz-titre { display: block; margin-top: 10px; max-width: 560px; font-size: clamp(18px, 2vw, 24px); font-weight: 500; line-height: 1.3; color: #fff !important; text-decoration: none; }
    #hero .gz-points { position: absolute; right: clamp(28px, 4vw, 56px); bottom: clamp(28px, 4vw, 56px); display: flex; gap: 8px; } #hero .gz-points i { width: 6px; height: 6px; border-radius: 50%; background: rgb(255 255 255 / .5); } #hero .gz-points i:nth-child(2) { background: #fff; }
  </style>
  <div class="gz-une">
    <img src="IMG_1" alt="Portrait de profil dans une pièce baignée de lumière">
    <h1>Le journal<br>du quotidien</h1>
    <div><span class="gz-cat">À la une · Bien-être</span><a class="gz-titre" href="#articles">Rayonner de l'intérieur : le guide pour prendre soin de soi au fil des saisons</a></div>
    <div class="gz-points" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  </div>
</section>` },
  { id: "articles", html: `<section id="articles" class="section gz-articles" aria-labelledby="articles-h">
  <style>
    #articles { padding: clamp(40px, 5vw, 64px) 24px 0 !important; background: #FBFAF7 !important; }
    #articles .gz-in { max-width: 1180px; margin: 0 auto; border-top: 1px solid #E6E3DC; border-bottom: 1px solid #E6E3DC; }
    #articles .gz-tete { display: flex; justify-content: space-between; align-items: center; padding: 26px 0; border-bottom: 1px solid #E6E3DC; }
    #articles h2 { margin: 0; font-size: 22px; font-weight: 500; color: #1A1A1A; }
    #articles .gz-plus { padding: 10px 16px; border: 1px solid #1A1A1A; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #1A1A1A; text-decoration: none; }
    #articles .gz-g { display: grid; grid-template-columns: repeat(4, 1fr); }
    #articles article { padding: 26px 22px 30px; border-right: 1px solid #E6E3DC; } #articles article:last-child { border-right: 0; }
    .gz-tag { display: inline-block; padding: 5px 8px; background: #1A1A1A; color: #fff; font-size: 9.5px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; }
    #articles article img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
    #articles h3 { margin: 16px 0 0; font-size: 17px; font-weight: 500; line-height: 1.35; color: #1A1A1A; }
    #articles article p { margin: 12px 0 0; font-size: 13px; line-height: 1.6; color: #6B6862; }
    #articles .gz-lire { display: inline-block; margin-top: 18px; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #1A1A1A; text-decoration: underline; text-underline-offset: 4px; }
    @media (max-width: 899px) { #articles .gz-g { grid-template-columns: 1fr 1fr; } #articles article:nth-child(2) { border-right: 0; } }
    @media (max-width: 540px) { #articles .gz-g { grid-template-columns: 1fr; } #articles article { border-right: 0; border-bottom: 1px solid #E6E3DC; } }
  </style>
  <div class="gz-in">
    <div class="gz-tete"><h2 id="articles-h">Derniers articles</h2><a class="gz-plus" href="#populaires">Tout voir</a></div>
    <div class="gz-g">
      <article>${etiquette("Art")}<img src="IMG_2" alt="Perles dorées au-dessus d'un œuf"><h3>Fragments de perception : une promenade dans l'abstrait</h3><p>Chaque détail raconte quelque chose, et chaque regard en fait une histoire différente.</p><a class="gz-lire" href="#articles">Lire la suite</a></article>
      <article>${etiquette("Style")}<img src="IMG_3" alt="Une silhouette en robe noire sur la plage"><h3>Le miroir du style : ce que nos vêtements disent de nous</h3><p>Choisir moins mais mieux : la qualité, le savoir-faire et la beauté des matières simples.</p><a class="gz-lire" href="#articles">Lire la suite</a></article>
      <article>${etiquette("Nature")}<img src="IMG_4" alt="Un bouquet de fleurs sauvages"><h3>Le langage discret des fleurs des champs</h3><p>Couleurs, textures et formes : une petite symphonie qui ralentit le regard.</p><a class="gz-lire" href="#articles">Lire la suite</a></article>
      <article>${etiquette("Mode de vie")}<img src="IMG_5" alt="Une pomme verte sur une cuillère"><h3>Bien manger sans se compliquer la vie</h3><p>Des gestes simples et des produits de saison pour garder l'énergie toute la semaine.</p><a class="gz-lire" href="#articles">Lire la suite</a></article>
    </div>
  </div>
</section>` },
  { id: "populaires", html: `<section id="populaires" class="section gz-pop" aria-labelledby="pop-h">
  <style>
    #populaires { padding: clamp(50px, 6vw, 80px) 24px !important; background: #FBFAF7 !important; }
    #populaires .gz-g { display: grid; grid-template-columns: 1.1fr 1fr 1fr; gap: clamp(24px, 3vw, 44px); max-width: 1180px; margin: 0 auto; }
    #populaires h2 { margin: 0 0 22px; font-size: 18px; font-weight: 500; color: #1A1A1A; }
    #populaires ol { margin: 0; padding: 0 clamp(16px, 3vw, 40px) 0 0; list-style: none; border-right: 1px solid #E6E3DC; }
    #populaires li { display: grid; grid-template-columns: 64px 1fr; gap: 14px; align-items: center; margin-bottom: 20px; }
    #populaires li img { width: 64px; height: 64px; object-fit: cover; }
    #populaires li a { font-size: 13.5px; font-weight: 600; line-height: 1.35; color: #1A1A1A; text-decoration: none; } #populaires li span { display: block; margin-top: 6px; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: #8C8880; }
    #populaires article img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; margin-top: 10px; }
    #populaires article + article { padding-left: clamp(16px, 2vw, 28px); border-left: 1px solid #E6E3DC; }
    #populaires h3 { margin: 16px 0 0; font-size: 18px; font-weight: 500; line-height: 1.35; color: #1A1A1A; } #populaires article p { margin: 12px 0 0; font-size: 13px; line-height: 1.6; color: #6B6862; }
    #populaires .gz-lire { display: inline-block; margin-top: 16px; font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #1A1A1A; text-decoration: underline; text-underline-offset: 4px; }
    @media (max-width: 899px) { #populaires .gz-g { grid-template-columns: 1fr; } #populaires ol { border-right: 0; padding: 0; } #populaires article + article { padding-left: 0; border-left: 0; } }
  </style>
  <div class="gz-g">
    <div><h2 id="pop-h">Populaire en ce moment</h2><ol>
      <li><img src="IMG_2" alt=""><div><a href="#articles">Fragments de perception : une promenade dans l'abstrait</a><span>Art</span></div></li>
      <li><img src="IMG_3" alt=""><div><a href="#articles">Le miroir du style : ce que nos vêtements disent de nous</a><span>Style</span></div></li>
      <li><img src="IMG_4" alt=""><div><a href="#articles">Le langage discret des fleurs des champs</a><span>Nature</span></div></li>
      <li><img src="IMG_5" alt=""><div><a href="#articles">Bien manger sans se compliquer la vie</a><span>Mode de vie</span></div></li>
    </ol></div>
    <article>${etiquette("Mode de vie")}<img src="IMG_6" alt="Un bol de matcha et son fouet en bambou"><h3>Le pouvoir de la lenteur : rester serein dans un monde pressé</h3><p>Trois rituels du matin pour commencer la journée sans courir.</p><a class="gz-lire" href="#articles">Lire la suite</a></article>
    <article>${etiquette("Culture")}<img src="IMG_7" alt="Deux personnes sur un bateau, en noir et blanc"><h3>Au-delà de la mode : quand le style rencontre l'art</h3><p>Rencontre avec celles et ceux qui font des vêtements un vrai moyen d'expression.</p><a class="gz-lire" href="#articles">Lire la suite</a></article>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing gz-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: #1A1A1A !important; color: #fff; text-align: center; }
    #contact small { font-size: 10px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: rgb(255 255 255 / .6); }
    #contact h2 { margin: 14px auto 0; max-width: 640px; font-family: ${T}; font-weight: 400; font-size: clamp(34px, 4vw, 52px); line-height: 1.08; color: #fff; }
    #contact p { margin: 14px auto 0; max-width: 440px; font-size: 13.5px; line-height: 1.6; color: rgb(255 255 255 / .75); }
    #contact .gz-go { display: inline-block; margin-top: 26px; padding: 13px 26px; background: #fff; color: #1A1A1A; font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; }
    #contact .gz-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1180px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .18); font-size: 11.5px; color: rgb(255 255 255 / .6); }
  </style>
  <small>La lettre du dimanche</small>
  <h2 id="contact-h">Un article choisi pour vous, chaque semaine.</h2>
  <p>Inscrivez-vous : une lecture, une idée et une belle image, rien de plus. Désinscription en un clic.</p>
  <a class="gz-go" href="mailto:bonjour@gazette.fr">Je m'abonne</a>
  <div class="gz-pied"><span>© Gazette · modèle de la bibliothèque Bingoo!</span><span>bonjour@gazette.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, articles, populaires, contact"];
