// Modèle « Mijoté » (30 nov. 2026) : blog de recettes, d'après les maquettes envoyées par Jean (fond crème, titre géant
// rouge à empattements, phrase en capitales, grande photo arrondie de mains qui cuisinent ; bandeau défilant ; « Recettes
// de ma cuisine » en cartes à étiquette ; « À propos » avec photo). Textes originaux, aucune marque reprise.
export const nom = "Mijoté";
export const slugBase = "mijote";
export const metier = "Blog de recettes de cuisine";
export const design = {
  mode: "light", style: "Cuisine rouge tomate", source: "bibliotheque",
  polices: { titres: "Gloock", texte: "DM Sans" },
  couleurs: { background: "#FDF8EF", foreground: "#1B1410", primary: "#C8161D", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F4ECDD", border: "#E9DFCC", muted_foreground: "#6A5F55", accent: "#C8161D", secondary: "#F4ECDD" },
};
const P = "food photography, natural window light, warm tones, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 800 }, prompt: `Close-up of hands dusting flour over fresh homemade tagliatelle on a wooden board, olive oil bottle and potted basil beside, linen apron, sunny kitchen, no face visible, ${P}.` },
  { id: "IMG_2", pour: "recettes", taille: "portrait_4_3", prompt: `Top view of green shakshuka with eggs in a black cast iron pan, toasted bread on the side, rustic table, ${P}.` },
  { id: "IMG_3", pour: "recettes", taille: "portrait_4_3", prompt: `Top view of a bowl of vegetarian lentil chili topped with cheese, avocado and tortilla chips, ${P}.` },
  { id: "IMG_4", pour: "recettes", taille: "portrait_4_3", prompt: `Top view of creamy polenta bowls with roasted cherry tomatoes, zucchini and shaved parmesan, ${P}.` },
  { id: "IMG_5", pour: "recettes", taille: "portrait_4_3", prompt: `Top view of a skillet of spiced chickpeas and spinach with yogurt and herbs, ${P}.` },
  { id: "IMG_6", pour: "apropos", taille: "portrait_4_3", prompt: `A rustic kitchen table with fresh vegetables, herbs, a bowl of soup and bread, seen from above, no people, ${P}.` },
];
export const nav = [{ mot: "Recettes", ancre: "recettes" }, { mot: "Catégories", ancre: "categories" }, { mot: "À propos", ancre: "apropos" }];

const T = `"Gloock", serif`, R = "#C8161D";
const recette = (img, alt, nom) => `<article><img src="${img}" alt="${alt}"><span>${nom}</span></article>`;
export const sections = [
  { id: "nav", html: `<header class="nav mj-nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Gloock&family=DM+Sans:wght@400;500;600&display=swap");
    header.nav { background: #FDF8EF !important; border: 0 !important; border-bottom: 1px solid #E9DFCC !important; }
    header.nav .nav__logo { font-family: ${T}; font-size: 26px; color: ${R} !important; text-decoration: none; }
    header.nav .nav__bar { justify-content: flex-start; gap: 34px; } header.nav .nav__actions { margin-left: auto; display: flex; align-items: center; gap: 18px; }
    header.nav .nav__link { color: #3A322C !important; font-size: 14px; }
    header.nav .mj-coeur { color: #1B1410; display: inline-flex; }
    header.nav .mj-go { padding: 10px 18px; border-radius: 6px; background: ${R}; color: #fff; font-size: 13px; font-weight: 600; text-decoration: none; }
    header.nav .nav__toggle { color: #1B1410; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">MJ</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#recettes">Recettes</a></div><div class="nav__item"><a class="nav__link" href="#categories">Catégories ⌄</a></div><div class="nav__item"><a class="nav__link" href="#apropos">À propos</a></div></nav>
    <div class="nav__actions"><a class="mj-coeur" href="#recettes" aria-label="Mes recettes favorites"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.1 3.3 4.5 6.8 4.5c2 0 3.4 1.1 5.2 3 1.8-1.9 3.2-3 5.2-3 3.5 0 5.6 3.6 4 6.9C19 15.6 12 20 12 20z"/></svg></a><a class="mj-go" href="#contact">S'abonner</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero mj-hero">
  <style>
    #hero { padding: clamp(96px, 9vw, 120px) 24px 0 !important; background: #FDF8EF !important; min-height: 0 !important; text-align: center; }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(58px, 10.6vw, 152px); line-height: .95; letter-spacing: -.01em; color: ${R} !important; -webkit-text-fill-color: ${R}; text-transform: uppercase; white-space: nowrap; }
    #hero p { margin: clamp(22px, 3vw, 40px) auto 0; max-width: 430px; font-size: 14px; font-weight: 500; line-height: 1.6; letter-spacing: .04em; text-transform: uppercase; color: #1B1410 !important; }
    #hero img { display: block; width: 100%; max-width: 1180px; height: clamp(300px, 34vw, 480px); margin: clamp(24px, 3vw, 40px) auto 0; object-fit: cover; border-radius: 10px; }
  </style>
  <h1>Mijoté maison</h1>
  <p>Un petit coin d'internet pour la bonne cuisine et les histoires de ma cuisine.</p>
  <img src="IMG_1" alt="Des mains saupoudrent de la farine sur des pâtes fraîches">
</section>` },
  { id: "recettes", html: `<section id="recettes" class="section mj-recettes" aria-labelledby="recettes-h">
  <style>
    #recettes { padding: clamp(40px, 5vw, 60px) 0 clamp(60px, 7vw, 90px) !important; background: #FDF8EF !important; overflow: hidden; }
    #recettes .mj-bande { display: flex; gap: 20px; white-space: nowrap; padding: 10px 0; border-top: 1px solid #1B1410; border-bottom: 1px solid #1B1410; font-family: ${T}; font-size: 22px; text-transform: uppercase; color: #1B1410; }
    #recettes .mj-in { max-width: 1180px; margin: 0 auto; padding: 0 24px; }
    #recettes .mj-tete { display: flex; align-items: center; gap: 24px; margin-top: clamp(40px, 5vw, 60px); }
    #recettes h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(34px, 3.6vw, 50px); text-transform: uppercase; color: #1B1410; }
    #recettes .mj-tete::after { content: ""; flex: 1; height: 1px; background: #1B1410; }
    #recettes .mj-sous { margin: 4px 0 0 clamp(30px, 4vw, 60px); font-family: ${T}; font-style: italic; font-size: 20px; color: ${R}; }
    #recettes .mj-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-top: 30px; }
    #recettes article { border: 1px solid #1B1410; padding: 8px 8px 0; background: #fff; }
    #recettes article img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
    #recettes article span { display: block; padding: 12px 6px; text-align: center; font-family: ${T}; font-size: 14px; text-transform: uppercase; color: #1B1410; }
    #recettes .mj-plus { display: block; width: max-content; margin: 30px auto 0; padding: 8px 18px; border: 1px solid #1B1410; font-size: 13px; color: #1B1410; text-decoration: none; }
    @media (max-width: 899px) { #recettes .mj-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="mj-bande" aria-hidden="true"><span>Recettes de saison //</span><span>Cuisine du quotidien //</span><span>Desserts maison //</span><span>Recettes de saison //</span><span>Cuisine du quotidien //</span><span>Desserts maison //</span></div>
  <div class="mj-in">
    <div class="mj-tete"><h2 id="recettes-h">Recettes</h2></div>
    <p class="mj-sous">de ma cuisine</p>
    <div class="mj-g">
      ${recette("IMG_2", "Chakchouka verte à la poêle", "Chakchouka verte")}
      ${recette("IMG_3", "Chili de lentilles", "Chili de lentilles")}
      ${recette("IMG_4", "Bols de polenta crémeuse", "Polenta crémeuse")}
      ${recette("IMG_5", "Pois chiches épicés aux épinards", "Pois chiches épicés")}
    </div>
    <a class="mj-plus" href="#categories">voir toutes les recettes</a>
  </div>
</section>` },
  { id: "categories", html: `<section id="categories" class="section mj-cat" aria-labelledby="cat-h">
  <style>
    #categories { padding: clamp(50px, 6vw, 80px) 24px !important; background: #F4ECDD !important; text-align: center; }
    #categories h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.2vw, 44px); color: #1B1410; }
    #categories .mj-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; max-width: 760px; margin: 26px auto 0; }
    #categories .mj-chips a { padding: 10px 18px; border: 1px solid #1B1410; border-radius: 999px; background: #FDF8EF; font-size: 14px; color: #1B1410; text-decoration: none; }
    #categories .mj-chips a:first-child { background: ${R}; border-color: ${R}; color: #fff; }
  </style>
  <h2 id="cat-h">Qu'est-ce qu'on mange ce soir ?</h2>
  <div class="mj-chips"><a href="#recettes">En moins de 30 minutes</a><a href="#recettes">Végétarien</a><a href="#recettes">Plats mijotés</a><a href="#recettes">Desserts</a><a href="#recettes">Petits budgets</a><a href="#recettes">Pour les invités</a><a href="#recettes">Recettes de saison</a></div>
</section>` },
  { id: "apropos", html: `<section id="apropos" class="section mj-apropos" aria-labelledby="apropos-h">
  <style>
    #apropos { padding: clamp(60px, 7vw, 100px) 24px !important; background: #FDF8EF !important; }
    #apropos .mj-g { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(30px, 5vw, 70px); align-items: center; max-width: 1000px; margin: 0 auto; }
    #apropos img { width: 100%; aspect-ratio: 4 / 4.6; object-fit: cover; border-radius: 10px; }
    #apropos .mj-txt { padding-left: 24px; border-left: 1px solid #1B1410; }
    #apropos h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(34px, 3.6vw, 50px); text-transform: uppercase; color: #1B1410; }
    #apropos p { margin: 16px 0 0; max-width: 420px; font-size: 14.5px; line-height: 1.7; color: #4A4038; }
    #apropos .mj-go { display: inline-block; margin-top: 22px; padding: 8px 18px; border: 1px solid #1B1410; font-size: 13px; color: #1B1410; text-decoration: none; }
    @media (max-width: 899px) { #apropos .mj-g { grid-template-columns: 1fr; } }
  </style>
  <div class="mj-g">
    <img src="IMG_6" alt="Table de cuisine avec légumes frais et soupe">
    <div class="mj-txt"><h2 id="apropos-h">Bienvenue chez moi</h2><p>Ici, je partage les plats que je cuisine vraiment : des recettes simples, de saison, testées plusieurs fois avant d'arriver sur le blog. Pas besoin d'être chef, juste d'avoir envie de bien manger.</p><a class="mj-go" href="#contact">mon histoire</a></div>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing mj-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: ${R} !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 640px; font-family: ${T}; font-weight: 400; font-size: clamp(34px, 4vw, 54px); line-height: 1.05; color: #fff; }
    #contact p { margin: 14px auto 0; max-width: 440px; font-size: 14px; line-height: 1.6; color: rgb(255 255 255 / .85); }
    #contact .mj-go { display: inline-block; margin-top: 24px; padding: 12px 24px; border-radius: 6px; background: #FDF8EF; color: ${R}; font-size: 13px; font-weight: 600; text-decoration: none; }
    #contact .mj-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1180px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .3); font-size: 11.5px; color: rgb(255 255 255 / .8); }
  </style>
  <h2 id="contact-h">Une recette dans ta boîte chaque dimanche.</h2>
  <p>Le menu de la semaine, la liste de courses et une recette inédite. Gratuit, sans pub.</p>
  <a class="mj-go" href="mailto:bonjour@mijote.fr">Je m'abonne</a>
  <div class="mj-pied"><span>© Mijoté · modèle de la bibliothèque Bingoo!</span><span>bonjour@mijote.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, recettes, categories, apropos, contact"];
