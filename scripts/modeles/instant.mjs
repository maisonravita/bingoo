// Modèle « Instant » (29 nov. 2026) : design repris d'une maquette de photographe de mariage envoyée par Jean (photo plein
// écran d'un couple dans les montagnes, nom espacé en haut, titre en capitales et italique, menu sous la photo avec
// monogramme, photo et panneau crème côte à côte, bande noir et blanc avec écriture manuscrite, trois prestations).
// Textes originaux, aucune marque reprise.
export const nom = "Instant";
export const slugBase = "instant";
export const metier = "Photographe de mariage";
export const design = {
  mode: "light", style: "Éditorial doux", source: "bibliotheque",
  polices: { titres: "Cormorant Garamond", texte: "Jost" },
  couleurs: { background: "#FBF9F5", foreground: "#2B2824", primary: "#A39580", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F3EFE8", border: "#E5DFD5", muted_foreground: "#6B655C", accent: "#A39580", secondary: "#F3EFE8", ring: "#2B2824", on_accent: "#FFFFFF" },
};
const P = "fine art wedding photography, film look, soft natural light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A bride with a long flowing veil and a groom in a dark suit embracing on a grassy hilltop, rolling green mountains behind under a soft pink cloudy sky, small in the lower middle of the frame, ${P}.` },
  { id: "IMG_2", pour: "approche", taille: "portrait_4_3", prompt: `A smiling bride holding her white dress walking down old stone steps of a manor house beside the groom in a tuxedo, light snow on the ground, ${P}.` },
  { id: "IMG_3", pour: "approche", taille: "portrait_4_3", prompt: `A long elegant wedding reception table with wooden chairs, white linen and small flowers in a bright white hall with tall windows, ${P}.` },
  { id: "IMG_4", pour: "bande", taille: { width: 1920, height: 900 }, prompt: `Black and white candid photo of wedding guests laughing and hugging at a reception, motion and joy, slightly blurred, ${P}.` },
  { id: "IMG_5", pour: "offres", taille: "portrait_4_3", prompt: `A bride and groom walking hand in hand on a forest path in autumn, seen from a distance, ${P}.` },
  { id: "IMG_6", pour: "offres", taille: "portrait_4_3", prompt: `A couple sitting close together on a hill at golden hour during an engagement photo session, casual clothes, ${P}.` },
  { id: "IMG_7", pour: "offres", taille: "portrait_4_3", prompt: `A couple eloping on a red rock desert landscape, the bride in a simple dress and the groom in a light suit, wide view, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Approche", ancre: "approche" }, { mot: "Prestations", ancre: "offres" }, { mot: "Contact", ancre: "contact" }];
const T = "#A39580";

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Jost:wght@400;500&family=Pinyon+Script&display=swap");
    header.nav { position: absolute !important; left: 0; right: 0; top: 0; z-index: 20; background: transparent !important; border: 0 !important; }
    header.nav .wrap { justify-content: center; } header.nav .nav__logo { display: block; text-align: center; color: #fff !important; font-family: "Cormorant Garamond", serif; font-size: clamp(28px, 3vw, 40px); font-weight: 400; letter-spacing: .22em; }
    header.nav .nav__logo small { display: block; margin-top: 4px; font-family: "Jost", sans-serif; font-size: 9.5px; letter-spacing: .16em; text-transform: uppercase; opacity: .85; }
    header.nav .nav__links, header.nav .nav__actions { display: none !important; } header.nav .nav__toggle { color: #fff; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero">Instant<small>Photographe de mariage et de portrait</small></a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#approche">Approche</a></div><div class="nav__item"><a class="nav__link" href="#offres">Prestations</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif in-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(560px, 62vw, 820px) !important; padding: 0 24px !important; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
    #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgb(30 26 22 / .35), transparent 35%, transparent 60%, rgb(30 26 22 / .35)); }
    #hero h1 { margin: 0; font-family: "Cormorant Garamond", serif; font-weight: 400; font-size: clamp(30px, 3.6vw, 50px); line-height: 1.05; letter-spacing: .02em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero h1 em { display: block; font-style: italic; }
    #hero .in-bas { display: grid; place-items: center; width: 34px; height: 34px; margin: 22px 0 36px; border: 1px solid rgb(255 255 255 / .8); border-radius: 50%; color: #fff; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un couple de mariés sur une colline face aux montagnes">
  <h1>Des photos intemporelles<em>prises sur le vif</em></h1>
  <a class="in-bas" href="#approche" aria-label="Découvrir">↓</a>
</section>` },
  { id: "approche", html: `<section id="approche" class="section in-ap" aria-labelledby="ap-h">
  <style>
    #approche { padding: 0 !important; background: #FBF9F5 !important; }
    #approche .in-menu { display: flex; align-items: center; border-bottom: 1px solid #E5DFD5; background: #fff; }
    #approche .in-mono { display: grid; place-items: center; width: 64px; height: 58px; border-right: 1px solid #E5DFD5; font-family: "Cormorant Garamond", serif; font-size: 26px; color: #2B2824; }
    #approche .in-menu nav { flex: 1; display: flex; justify-content: space-around; flex-wrap: wrap; gap: 8px; padding: 0 20px; font-size: 10px; letter-spacing: .18em; text-transform: uppercase; } #approche .in-menu a { color: #2B2824; text-decoration: none; }
    #approche .in-g { display: grid; grid-template-columns: 1.05fr 1fr; max-width: 1280px; margin: 0 auto; }
    #approche .in-g > img { width: 100%; height: 100%; min-height: 520px; object-fit: cover; }
    #approche .in-txt { position: relative; padding: clamp(50px, 7vw, 110px) clamp(24px, 4vw, 60px) clamp(160px, 16vw, 220px); }
    #approche h2 { margin: 0; font-family: "Cormorant Garamond", serif; font-style: italic; font-weight: 400; font-size: clamp(30px, 3vw, 42px); line-height: 1.15; color: #2B2824; }
    #approche p { margin: 22px 0 0; max-width: 420px; font-family: "Cormorant Garamond", serif; font-size: 17px; line-height: 1.6; color: #4A453E; }
    #approche .in-bt { display: inline-block; margin-top: 26px; padding: 13px 34px; background: ${T}; color: #fff; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; }
    #approche .in-mini { position: absolute; right: 0; bottom: 0; width: 32%; aspect-ratio: 3 / 4; object-fit: cover; }
    @media (max-width: 899px) { #approche .in-g { grid-template-columns: 1fr; } #approche .in-g > img { min-height: 380px; } #approche .in-menu nav { font-size: 9px; } }
  </style>
  <div class="in-menu"><span class="in-mono" aria-hidden="true">I</span><nav aria-label="Rubriques"><a href="#hero">Accueil</a><a href="#approche">Approche</a><a href="#offres">Prestations</a><a href="#contact">Contact</a></nav></div>
  <div class="in-g">
    <img src="IMG_2" alt="Une mariée et son mari descendant un escalier de pierre">
    <div class="in-txt"><h2 id="ap-h">Ancrée dans l'instant, avec un œil pour la beauté</h2><p>Je photographie un mariage en mêlant portraits soignés et reportage spontané. Mon but : garder l'émotion, l'ambiance et les moments inattendus, pendant que vous profitez pleinement de votre journée.</p><a class="in-bt" href="#offres">Voir les galeries</a><img class="in-mini" src="IMG_3" alt="Une longue table de réception dressée"></div>
  </div>
</section>` },
  { id: "bande", html: `<section id="bande" class="section s-recit in-bande" aria-labelledby="bande-h">
  <style>
    #bande { position: relative; overflow: hidden; isolation: isolate; padding: clamp(110px, 12vw, 170px) 24px !important; text-align: center; }
    #bande > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: grayscale(1); z-index: -2; } #bande::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(20 18 16 / .55); }
    #bande h2 { margin: 0 auto; text-align: center; width: 100%; font-family: "Cormorant Garamond", serif; font-weight: 400; font-size: clamp(34px, 4vw, 56px); color: #fff !important; -webkit-text-fill-color: #fff; }
    #bande h2 span { display: block; margin-top: -6px; font-family: "Pinyon Script", cursive; font-size: 1.15em; }
  </style>
  <img src="IMG_4" alt="Des invités qui rient pendant une réception">
  <h2 id="bande-h">Votre jour à vous.<span>Suspendu dans le temps</span></h2>
</section>` },
  { id: "offres", html: `<section id="offres" class="section in-of" aria-labelledby="of-h">
  <style>
    #offres { padding: clamp(80px, 9vw, 120px) 24px !important; background: #FBF9F5 !important; text-align: center; }
    #offres h2 { margin: 0; font-family: "Cormorant Garamond", serif; font-weight: 400; font-size: clamp(34px, 4vw, 54px); letter-spacing: .04em; text-transform: uppercase; color: #2B2824; } #offres h2 em { text-transform: none; font-style: italic; }
    #offres .in-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; max-width: 1080px; margin: 50px auto 0; text-align: left; }
    #offres img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; }
    #offres h3 { display: flex; justify-content: space-between; margin: 16px 0 0; font-family: "Jost", sans-serif; font-weight: 500; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: #2B2824; }
    #offres article p { margin: 8px 0 0; font-family: "Cormorant Garamond", serif; font-size: 16px; line-height: 1.5; color: #4A453E; }
    #offres .in-bt { display: inline-block; margin-top: 46px; padding: 12px 30px; border: 1px solid #2B2824; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: #2B2824; text-decoration: none; }
    @media (max-width: 767px) { #offres .in-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="of-h">Les <em>prestations</em></h2>
  <div class="in-g">
    <article><img src="IMG_5" alt="Des mariés sur un chemin en forêt"><h3>Mariages <span>01</span></h3><p>Toute votre journée racontée, des préparatifs aux derniers pas de danse.</p></article>
    <article><img src="IMG_6" alt="Un couple assis sur une colline"><h3>Séances de couple <span>02</span></h3><p>Une séance détendue avant le grand jour, pour apprendre à se connaître.</p></article>
    <article><img src="IMG_7" alt="Un mariage intime dans un paysage désertique"><h3>Mariages intimes <span>03</span></h3><p>Un moment rien qu'à deux, dans un lieu qui vous ressemble.</p></article>
  </div>
  <a class="in-bt" href="#contact">Voir les tarifs</a>
</section>` },
  { id: "contact", html: `<footer class="footer closing in-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(70px, 8vw, 100px) 24px 28px !important; background: #F3EFE8 !important; text-align: center; }
    #contact h2 { margin: 0; font-family: "Cormorant Garamond", serif; font-style: italic; font-weight: 400; font-size: clamp(32px, 3.6vw, 48px); color: #2B2824; }
    #contact p { margin: 12px auto 0; max-width: 420px; font-family: "Cormorant Garamond", serif; font-size: 17px; color: #4A453E; }
    #contact a.in-bt { display: inline-block; margin-top: 24px; padding: 13px 34px; background: ${T}; color: #fff; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; }
    #contact .in-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1080px; margin: 56px auto 0; padding-top: 18px; border-top: 1px solid #E5DFD5; font-size: 11px; color: #6B655C; }
  </style>
  <h2 id="contact-h">Racontez-moi votre histoire</h2>
  <p>Votre date est peut-être encore libre : écrivez-moi, je vous réponds personnellement.</p>
  <a class="in-bt" href="mailto:bonjour@instant.fr">Demander une date</a>
  <div class="in-pied"><span>© Instant · modèle de la bibliothèque Bingoo!</span><span>bonjour@instant.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, approche, bande, offres, contact"];
