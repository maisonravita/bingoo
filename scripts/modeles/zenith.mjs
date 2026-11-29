// Modèle « Zénith » (29 nov. 2026) : maquette de studio de yoga de Jean (fond lin, photo arrondie d'une élève dans une
// salle lumineuse avec nom géant et bouton taupe, quatre repères, « disciplines » avec trois cartes arrondies taupe et
// flèches). Textes originaux, aucune marque reprise, aucun chiffre inventé.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Zénith";
export const slugBase = "zenith";
export const metier = "Studio de yoga";
const L = "#EEECE4", K = "#A38B7A", N = "#141414", T = "'Montserrat', sans-serif";
export const design = {
  mode: "light", style: "Lin et taupe", source: "bibliotheque",
  polices: { titres: "Montserrat", texte: "Montserrat" },
  couleurs: { background: L, foreground: N, primary: K, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#E4E1D7", border: "#D8D3C6", muted_foreground: "#5A554C", accent: K, secondary: "#E4E1D7", ring: N, on_accent: "#FFFFFF" },
};
const P = "yoga photography, bright natural light, white brick walls, wooden floor, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A woman doing a high lunge yoga pose with arms raised in a bright loft studio with white brick walls, large windows, wooden floor and potted plants, ${P}.` },
  { id: "IMG_2", pour: "disciplines", taille: "landscape_4_3", prompt: `A woman in black sportswear doing a deep backbend on a yoga mat in a white studio, ${P}.` },
  { id: "IMG_3", pour: "disciplines", taille: "landscape_4_3", prompt: `A woman resting in child's pose on a yoga mat in a calm studio, ${P}.` },
  { id: "IMG_4", pour: "disciplines", taille: "landscape_4_3", prompt: `A pregnant woman doing a gentle side stretch seated on a yoga mat in a bright studio, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Disciplines", ancre: "disciplines" }, { mot: "Professeurs", ancre: "reperes" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Montserrat:wght@400;500;800", fond: L, texte: N, police: T, taille: 13, majuscules: true,
    logo: `<span style="font-family:${T};font-weight:500;font-size:26px;letter-spacing:.06em">Z &amp; N</span>`, liens: [["Accueil", "hero"], ["Disciplines", "disciplines"], ["Professeurs", "reperes"], ["Contact", "contact"]], extraCss: "header.nav .nav__links { justify-content: flex-end; gap: 26px !important; }" }),
  { id: "hero", html: `<section id="hero" class="hero s-clair ze-hero">
  <style>
    #hero { min-height: 0 !important; padding: 10px clamp(24px, 7vw, 90px) 0 !important; background: ${L} !important; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero .ze-c { position: relative; overflow: hidden; isolation: isolate; height: clamp(420px, 46vw, 600px); border-radius: 34px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    #hero .ze-c img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; filter: brightness(.68); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 800; font-size: clamp(52px, 8vw, 110px); line-height: 1; letter-spacing: -.01em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero p { margin: 8px 0 0; font-size: clamp(13px, 1.3vw, 17px); letter-spacing: .04em; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero a { margin-top: 60px; padding: 16px 40px; border-radius: 18px; background: ${K}; color: #fff !important; font-size: 17px; letter-spacing: .04em; text-transform: uppercase; text-decoration: none; }
  </style>
  <div class="ze-c"><img src="IMG_1" alt="Une élève en fente basse dans une salle lumineuse"><h1>Zénith</h1><p>La force du yoga dans chaque mouvement</p><a href="#contact">S'inscrire</a></div>
</section>` },
  { id: "reperes", html: `<section id="reperes" class="section ze-re" aria-label="Le studio en bref">
  <style>
    #reperes { padding: clamp(60px, 7vw, 90px) clamp(24px, 7vw, 90px) 0 !important; background: ${L} !important; }
    #reperes .ze-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; text-align: center; } #reperes b { display: block; font-family: ${T}; font-weight: 500; font-size: clamp(30px, 3.4vw, 46px); color: ${N}; }
    #reperes span { display: block; margin-top: 8px; font-size: 11px; letter-spacing: .02em; line-height: 1.35; text-transform: uppercase; color: ${N}; }
    @media (max-width: 767px) { #reperes .ze-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="ze-g"><div><b>Tous</b><span>les niveaux<br>bienvenus</span></div><div><b>Petits</b><span>groupes pour<br>être guidé</span></div><div><b>7 j/7</b><span>des cours<br>toute la semaine</span></div><div><b>Essai</b><span>premier cours<br>à tarif doux</span></div></div>
</section>` },
  { id: "disciplines", html: `<section id="disciplines" class="section ze-di" aria-labelledby="di-h">
  <style>
    #disciplines { padding: clamp(70px, 8vw, 100px) clamp(24px, 7vw, 90px) !important; background: ${L} !important; text-align: center; }
    #disciplines h2 { margin: 0; font-family: ${T}; font-weight: 500; font-size: clamp(32px, 3.4vw, 46px); letter-spacing: .02em; text-transform: uppercase; color: ${N}; }
    #disciplines > p { margin: 18px auto 0; max-width: 760px; font-size: 13.5px; line-height: 1.5; color: ${N}; }
    #disciplines .ze-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 50px; text-align: left; }
    #disciplines article { overflow: hidden; padding-top: 60px; border-radius: 34px; background: ${K}; } #disciplines h3 { margin: 0 0 16px; text-align: center; font-family: ${T}; font-weight: 400; font-size: 19px; letter-spacing: .02em; text-transform: uppercase; color: #fff; }
    #disciplines img { width: 100%; aspect-ratio: 16 / 10.6; object-fit: cover; border-radius: 20px; } #disciplines article p { margin: 0; padding: 16px 18px 40px; font-size: 12.5px; line-height: 1.45; color: #fff; }
    #disciplines .ze-fl { display: flex; justify-content: center; gap: 160px; margin-top: 40px; font-size: 44px; color: ${N}; }
    @media (max-width: 767px) { #disciplines .ze-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="di-h">Disciplines</h2>
  <p>Des cours de yoga pour tous les niveaux, du premier cours à la pratique confirmée, dans une ambiance chaleureuse qui laisse le temps de s'installer, de gagner en souplesse et en clarté.</p>
  <div class="ze-g">
    <article><h3>Hatha yoga</h3><img src="IMG_2" alt="Une élève en arc arrière"><p>Postures, respiration et méditation : une pratique complète qui améliore la souplesse, la force et le bien-être.</p></article>
    <article><h3>Yin yoga</h3><img src="IMG_3" alt="Une élève en posture de l'enfant"><p>Des postures tenues longtemps pour étirer en profondeur et relâcher les tensions.</p></article>
    <article><h3>Yoga prénatal</h3><img src="IMG_4" alt="Une future maman en étirement"><p>Une pratique douce pour garder la forme et accompagner les changements de la grossesse.</p></article>
  </div>
  <div class="ze-fl" aria-hidden="true">⟵ ⟶</div>
</section>` },
  pied({ nom: "Zénith", titre: "Rejoignez-nous sur le tapis", texte: "Inscrivez-vous à un cours d'essai, nous vous accueillons avec plaisir.", bouton: "S'inscrire", email: "bonjour@zenith-yoga.fr", fond: K, couleur: "#fff", police: T,
    boutonStyle: "padding: 14px 36px; border-radius: 18px; background: #fff; color: #A38B7A; font-size: 14px; text-transform: uppercase;", extraCss: "#contact h2 { font-weight: 500; text-transform: uppercase; }" }),
];
export const journal = ["Plan : hero, reperes, disciplines, contact"];
