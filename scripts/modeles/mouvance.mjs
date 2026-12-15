// Modèle « Mouvance » (29 nov. 2026) : maquette de studio de yoga de Jean (salle lumineuse en bois clair avec photo
// encadrée d'une élève, titre en capitales fines et italique manuscrite, cartes douces, nom géant en filigrane avec
// photo dans la lettre O, pratiques). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Mouvance";
export const slugBase = "mouvance";
export const metier = "Studio de yoga et stretching";
const B = "#FBF7F2", K = "#6B3E26", T = "'Forum', serif";
export const design = {
  mode: "light", style: "Bois blond", source: "bibliotheque",
  polices: { titres: "Forum", texte: "Inter" },
  couleurs: { background: B, foreground: K, primary: K, on_primary: "#FFFFFF", card: "#F2ECE5", muted: "#EFE7DF", border: "#E3D8CC", muted_foreground: "#7A6556", accent: "#C8B39E", secondary: "#E9DFD3", ring: K, on_accent: "#FFFFFF" },
};
const P = "wellness studio photography, soft natural sunlight, warm beige tones, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `A bright minimal yoga studio with light wooden floor and slatted wooden ceiling, large windows, yoga mats and floor cushions in a row, plants, warm sunlight, empty, ${P}.` },
  { id: "IMG_2", pour: "hero", taille: "portrait_4_3", prompt: `A woman in white yoga clothes doing warrior two pose in a bright studio, full body, ${P}.` },
  { id: "IMG_3", pour: "harmonie", taille: "landscape_4_3", prompt: `Women meditating cross-legged with eyes closed in a sunny yoga studio, one in the foreground, white sportswear, ${P}.` },
  { id: "IMG_4", pour: "nom", taille: "portrait_4_3", prompt: `An empty warm yoga studio corner with wooden slats and soft light, ${P}.` },
  { id: "IMG_5", pour: "pratiques", taille: "landscape_4_3", prompt: `A woman meditating in lotus pose in a warm minimal studio with a plant, ${P}.` },
];
export const nav = [{ mot: "Le studio", ancre: "harmonie" }, { mot: "Pratiques", ancre: "pratiques" }, { mot: "Tarifs", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Forum&family=Inter:wght@400;500&family=Cormorant+Garamond:ital@1", surPhoto: true, texte: "#fff", police: "Inter", taille: 12, dispo: "centre",
    logo: `<span style="font-family:${T};font-size:22px;letter-spacing:.06em">MOUVANCE</span>`, liens: [["Le studio", "harmonie"], ["Pratiques", "pratiques"], ["Tarifs", "contact"]], bouton: ["S'inscrire", "contact"],
    boutonStyle: `padding: 7px 14px; border-radius: 4px; background: #F2E8DC; color: ${K}; font-size: 12px; text-decoration: none;` }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif mv-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 52vw, 700px) !important; padding: 0 clamp(24px, 6vw, 80px) clamp(30px, 4vw, 50px) !important; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; }
    #hero > img:not(.mv-cadre) { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgb(40 25 15 / .2), transparent 40%, rgb(40 25 15 / .45)); }
    #hero .mv-cadre { position: absolute; left: 44%; top: 26%; width: 18%; aspect-ratio: 1 / 1; object-fit: cover; border: 3px solid rgb(255 255 255 / .85); border-radius: 12px; }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(32px, 3.6vw, 50px); line-height: 1.05; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; } #hero h1 em { font-family: 'Cormorant Garamond', serif; font-style: italic; text-transform: none; }
    #hero .mv-d { max-width: 290px; } #hero .mv-d p { margin: 0; font-size: 12px; line-height: 1.5; color: #fff !important; -webkit-text-fill-color: #fff; } #hero .mv-d a { display: block; margin-top: 16px; padding: 11px; border-radius: 4px; background: #F2E8DC; color: ${K} !important; text-align: center; font-size: 12px; text-decoration: none; }
    @media (max-width: 767px) { #hero { flex-direction: column; align-items: flex-start; justify-content: flex-end; } #hero .mv-cadre { left: 30%; width: 40%; top: 18%; } }
  </style>
  <img src="IMG_1" alt="Une salle de yoga lumineuse">
  <img class="mv-cadre" src="IMG_2" alt="Une élève en posture du guerrier">
  <h1>Un espace pour bouger<br>et trouver <em>l'équilibre</em></h1>
  <div class="mv-d"><p>Yoga, pilates et stretching pour celles et ceux qui veulent prendre soin d'eux, sans précipitation ni comparaison.</p><a href="#contact">Réserver un cours d'essai</a></div>
</section>` },
  { id: "harmonie", html: `<section id="harmonie" class="section mv-ha" aria-labelledby="ha-h">
  <style>
    #harmonie { padding: clamp(70px, 8vw, 100px) clamp(24px, 6vw, 80px) !important; background: ${B} !important; }
    #harmonie h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.1; text-transform: uppercase; color: ${K}; } #harmonie h2 em { font-family: 'Cormorant Garamond', serif; font-style: italic; text-transform: none; }
    #harmonie .mv-g { display: grid; grid-template-columns: 1fr 1.6fr; gap: clamp(24px, 6vw, 110px); margin-top: 40px; align-items: start; }
    #harmonie .mv-c { position: relative; padding: 150px 22px 26px; border-radius: 14px; background: #F2ECE5; overflow: hidden; } #harmonie .mv-c::before { content: ""; position: absolute; left: 10%; top: -40%; width: 120%; aspect-ratio: 1 / 1; border: 1px dashed #C8B39E; border-radius: 50%; }
    #harmonie .mv-c b { position: relative; display: block; font-size: 12px; font-weight: 500; color: ${K}; } #harmonie .mv-c p { position: relative; margin: 8px 0 0; font-size: 11.5px; color: #7A6556; }
    #harmonie .mv-ph { position: relative; overflow: hidden; border-radius: 14px; } #harmonie .mv-ph img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; } #harmonie .mv-ph p { position: absolute; left: 18px; top: 14px; max-width: 320px; margin: 0; font-size: 11.5px; color: #fff; }
    @media (max-width: 767px) { #harmonie .mv-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="ha-h">Un lieu pour celles et ceux<br>qui choisissent <em>l'harmonie</em></h2>
  <div class="mv-g"><div class="mv-c"><b>Nous avons créé un lieu où l'on prend soin de son corps avec douceur et attention.</b><p>Ici, pas de course ni d'idéal : seulement la respiration, le mouvement et l'équilibre intérieur.</p></div>
    <div class="mv-ph"><img src="IMG_3" alt="Des élèves en méditation"><p>Le yoga, le pilates et les étirements renforcent les muscles, améliorent la posture et accordent le corps et le souffle.</p></div></div>
</section>` },
  { id: "nom", html: `<section id="nom" class="section mv-nom" aria-label="Notre philosophie">
  <style>
    #nom { position: relative; padding: clamp(40px, 5vw, 70px) clamp(24px, 6vw, 80px) !important; background: ${B} !important; }
    #nom .mv-mot { display: flex; align-items: center; justify-content: center; font-family: Inter, sans-serif; font-weight: 400; font-size: clamp(110px, 22vw, 300px); line-height: .9; letter-spacing: -.04em; color: #F1E7DD; }
    #nom .mv-o { position: relative; display: inline-block; width: .62em; height: .86em; margin: 0 .04em; overflow: hidden; border-radius: 50%; } #nom .mv-o img { width: 100%; height: 100%; object-fit: cover; }
    #nom .mv-o span { position: absolute; inset: 0; display: grid; place-items: center; padding: 18%; font-size: 11px; letter-spacing: 0; line-height: 1.4; text-align: center; color: ${K}; background: rgb(251 247 242 / .55); }
  </style>
  <div class="mv-mot" aria-hidden="true">M<span class="mv-o"><img src="IMG_4" alt=""><span>Ce qui compte, ce n'est pas l'allure du corps, mais ce qu'il ressent.</span></span>UV</div>
</section>` },
  { id: "pratiques", html: `<section id="pratiques" class="section mv-pr" aria-labelledby="pr-h">
  <style>
    #pratiques { padding: clamp(40px, 5vw, 70px) clamp(24px, 6vw, 80px) clamp(80px, 9vw, 110px) !important; background: ${B} !important; }
    #pratiques .mv-g { display: grid; grid-template-columns: 1fr 1.6fr; gap: clamp(24px, 6vw, 110px); align-items: start; }
    #pratiques h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3.2vw, 44px); line-height: 1.1; text-transform: uppercase; color: ${K}; } #pratiques h2 em { font-family: 'Cormorant Garamond', serif; font-style: italic; text-transform: none; }
    #pratiques .mv-g > div > p { margin: 16px 0 0; font-size: 11.5px; color: #7A6556; } #pratiques .mv-bt { display: block; margin-top: 36px; padding: 13px; border-radius: 6px; background: ${K}; color: #fff; text-align: center; font-size: 12px; text-decoration: none; }
    #pratiques article { display: grid; grid-template-columns: 1.3fr 1fr; overflow: hidden; border-radius: 14px; background: #F2ECE5; } #pratiques article img { width: 100%; height: 100%; min-height: 240px; object-fit: cover; } #pratiques article h3 { position: absolute; margin: 14px; font-family: ${T}; font-weight: 400; font-size: 16px; color: #fff; }
    #pratiques article div { position: relative; } #pratiques article p { align-self: end; margin: 18px; font-size: 11.5px; color: #7A6556; }
    @media (max-width: 767px) { #pratiques .mv-g { grid-template-columns: 1fr; } }
  </style>
  <div class="mv-g"><div><h2 id="pr-h">Trouvez la pratique<br>qui vous <em>ressemble</em></h2><p>Chaque format est pensé pour la force, la souplesse et l'équilibre intérieur.</p><a class="mv-bt" href="#contact">Réserver un cours d'essai</a></div>
    <article><div><h3>YOGA</h3><img src="IMG_5" alt="Une élève en méditation"></div><p>Relie le souffle et le mouvement, développe la souplesse et l'attention.</p></article></div>
</section>` },
  pied({ nom: "Mouvance", titre: "Votre premier cours vous attend", texte: "Cours d'essai sur réservation, tous niveaux, en petit groupe.", bouton: "Réserver", email: "bonjour@mouvance.fr", fond: K, couleur: "#FBF7F2", police: T,
    boutonStyle: "padding: 12px 30px; border-radius: 6px; background: #F2E8DC; color: #6B3E26; font-size: 13px;", extraCss: "#contact h2 { text-transform: uppercase; }" }),
];
export const journal = ["Plan : hero, harmonie, nom, pratiques, contact"];
