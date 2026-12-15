// Modèle « Fournée » (29 nov. 2026) : maquette de boulangerie de Jean (premier écran brun sombre couronné de viennoiseries,
// menu en pilule, titre massif crème, bouton orange ; catégories en pastilles ; trois produits sur cartes brune, orange
// et noire avec prix ; bloc commande). Textes originaux, aucune marque reprise. Photos du modèle seulement.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Fournée";
export const slugBase = "fournee";
export const metier = "Boulangerie pâtisserie";
const O = "#FF9F0A", B = "#1A0B05", K = "#5E2A12", C = "#FFF6DF", T = "'Bricolage Grotesque', sans-serif";
export const design = {
  mode: "light", style: "Croûte dorée", source: "bibliotheque",
  polices: { titres: "Bricolage Grotesque", texte: "Inter" },
  couleurs: { background: C, foreground: B, primary: O, on_primary: B, card: "#FFFFFF", muted: "#FBEBC4", border: "#F0DDB0", muted_foreground: "#5B4636", accent: O, secondary: K, ring: B, on_accent: B },
};
const P = "bakery product photography, warm light, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 700 }, prompt: `Top-down flat lay of cinnamon rolls, poppy seed braided buns, sugar-dusted pastries, star anise and cinnamon sticks on a very dark brown background, filling the top of the frame, ${P}.` },
  { id: "IMG_2", pour: "produits", detourer: true, taille: "square_hd", prompt: `A single round rustic sourdough boule with a floury scored crust, isolated on plain white background, ${P}.` },
  { id: "IMG_3", pour: "produits", detourer: true, taille: "square_hd", prompt: `Two crusty french baguettes crossed, isolated on plain white background, ${P}.` },
  { id: "IMG_4", pour: "produits", detourer: true, taille: "square_hd", prompt: `Several slices of multigrain seeded bread stacked, isolated on plain white background, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Nos pains", ancre: "produits" }, { mot: "Commander", ancre: "commande" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Bricolage+Grotesque:wght@600;800&family=Inter:wght@400;600", surPhoto: true, texte: "#fff", police: "Inter", taille: 13,
    logo: `<span style="font-family:${T};font-weight:800;font-size:22px;color:${O}">❮ Fournée ❯</span>`, liens: [["Accueil", "hero"], ["Nos pains", "produits"], ["Commander", "commande"], ["Contact", "contact"]],
    bouton: ["Commander", "commande"], boutonStyle: `padding: 9px 18px; border-radius: 999px; background: ${O}; color: ${B}; font-weight: 700; font-size: 12px; text-decoration: none;` }),
  { id: "hero", html: `<section id="hero" class="hero s-clair fo-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; padding: clamp(250px, 24vw, 330px) 24px clamp(70px, 8vw, 100px) !important; background: ${B} !important; text-align: center; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero > img { position: absolute; left: 0; right: 0; top: 0; width: 100%; height: clamp(230px, 24vw, 330px); object-fit: cover; -webkit-mask: linear-gradient(180deg, #000 55%, transparent); mask: linear-gradient(180deg, #000 55%, transparent); }
    #hero h1 { position: relative; margin: 0 auto; max-width: 900px; font-family: ${T}; font-weight: 800; font-size: clamp(48px, 7vw, 100px); line-height: .92; letter-spacing: -.02em; text-transform: uppercase; color: ${C} !important; -webkit-text-fill-color: ${C}; }
    #hero a { position: relative; display: inline-block; margin-top: 30px; padding: 13px 28px; border-radius: 999px; background: ${O}; color: ${B} !important; font-weight: 700; font-size: 14px; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Des viennoiseries et brioches à la cannelle">
  <h1>Là où la mie devient un art</h1>
  <a href="#produits">Découvrir nos pains</a>
</section>` },
  { id: "produits", html: `<section id="produits" class="section fo-pr" aria-labelledby="pr-h">
  <style>
    #produits { padding: clamp(80px, 9vw, 120px) 24px !important; background: ${C} !important; text-align: center; }
    #produits h2 { position: relative; display: inline-block; margin: 0; font-family: ${T}; font-weight: 800; font-size: clamp(38px, 4.4vw, 60px); line-height: .95; text-transform: uppercase; color: ${B}; }
    #produits h2 span { position: absolute; left: 12%; top: -18px; padding: 3px 9px; border-radius: 6px; background: ${O}; font-size: 12px; transform: rotate(-6deg); }
    #produits .fo-cat { display: flex; justify-content: center; flex-wrap: wrap; gap: 14px; margin: 40px auto 0; padding-bottom: 26px; max-width: 760px; border-bottom: 1px solid #E8D6A9; }
    #produits .fo-cat b { padding: 6px 14px; border-radius: 8px; background: ${B}; color: ${C}; font-family: ${T}; font-size: 14px; text-transform: uppercase; } #produits .fo-cat b:first-child { background: ${O}; color: ${B}; }
    #produits .fo-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; max-width: 820px; margin: 34px auto 0; }
    #produits article { padding: 22px 18px 24px; border-radius: 16px; background: ${K}; color: ${C}; } #produits article:nth-child(2) { background: ${O}; color: ${B}; } #produits article:nth-child(3) { background: ${B}; }
    #produits img { width: 80%; aspect-ratio: 1 / 1; object-fit: contain; } #produits h3 { margin: 8px 0 0; font-family: ${T}; font-weight: 800; font-size: 26px; text-transform: uppercase; color: inherit; } #produits p { margin: 4px 0 0; font-size: 15px; opacity: .85; }
    #produits article a { display: inline-block; margin-top: 18px; padding: 8px 18px; border-radius: 999px; background: ${O}; color: ${B}; font-weight: 700; font-size: 12px; text-decoration: none; } #produits article:nth-child(2) a { background: ${B}; color: ${C}; }
    @media (max-width: 767px) { #produits .fo-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="pr-h"><span>Du jour</span>Le meilleur<br>de la saison</h2>
  <div class="fo-cat"><b>Pains</b><b>Viennoiseries</b><b>Gâteaux</b><b>Biscuits</b></div>
  <div class="fo-g">
    <article><img src="IMG_2" alt="Une boule au levain"><h3>Levain</h3><p>4,90 €</p><a href="#commande">Ajouter</a></article>
    <article><img src="IMG_3" alt="Deux baguettes"><h3>Baguettes</h3><p>1,30 €</p><a href="#commande">Ajouter</a></article>
    <article><img src="IMG_4" alt="Des tranches de pain aux céréales"><h3>Céréales</h3><p>3,90 €</p><a href="#commande">Ajouter</a></article>
  </div>
</section>` },
  { id: "commande", html: `<section id="commande" class="section fo-co" aria-labelledby="co-h">
  <style>
    #commande { padding: clamp(70px, 8vw, 100px) 24px !important; background: ${O} !important; text-align: center; }
    #commande h2 { margin: 0; font-family: ${T}; font-weight: 800; font-size: clamp(34px, 4vw, 54px); line-height: .95; text-transform: uppercase; color: ${B}; }
    #commande p { margin: 16px auto 0; max-width: 460px; font-size: 15px; line-height: 1.55; color: ${B}; }
    #commande .fo-h { display: inline-grid; gap: 4px; margin-top: 26px; padding: 18px 26px; border-radius: 14px; background: ${B}; color: ${C}; font-size: 13px; } #commande .fo-h b { font-family: ${T}; font-size: 18px; text-transform: uppercase; color: ${O}; }
  </style>
  <h2 id="co-h">Le temps<br>de passer commande !</h2>
  <p>Réservez vos pains et gâteaux la veille, on vous les met de côté tout chauds.</p>
  <div class="fo-h"><b>Horaires</b><span>Du mardi au dimanche, dès 7 h</span></div>
</section>` },
  pied({ nom: "Fournée", titre: "Soyez les premiers à savoir ce qui sort du four", texte: "Nouveautés de saison, gâteaux de fête et petites surprises, une fois par mois.", bouton: "Je m'inscris", email: "bonjour@fournee.fr", fond: B, couleur: C, police: T,
    boutonStyle: `padding: 12px 26px; border-radius: 999px; background: ${O}; color: ${B}; font-weight: 700; font-size: 13px;`, extraCss: `#contact h2 { font-weight: 800; text-transform: uppercase; }` }),
];
export const journal = ["Plan : hero, produits, commande, contact"];
