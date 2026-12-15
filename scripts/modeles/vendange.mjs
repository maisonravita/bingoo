// Modèle « Vendange » (29 nov. 2026) : maquette de domaine viticole de Jean (rangs de vignes au crépuscule avec titre fin
// centré, histoire sur fond vert sombre avec cinq médaillons de terroirs, blocs alternés photo et texte sur vert olive,
// panorama de vignes, contacts). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Vendange";
export const slugBase = "vendange";
export const metier = "Domaine viticole";
const V1 = "#1E2A0C", V2 = "#3B4A10", C = "#F1EEDF", T = "'Julius Sans One', sans-serif";
export const design = {
  mode: "dark", style: "Vert vigne", source: "bibliotheque",
  polices: { titres: "Julius Sans One", texte: "Inter" },
  couleurs: { background: V1, foreground: C, primary: C, on_primary: V1, card: V2, muted: "#2A3712", border: "#4A5A1E", muted_foreground: "#C6C9AE", accent: "#B8A35A", secondary: V2, ring: C, on_accent: V1 },
};
const P = "vineyard photography, natural light, high detail, no text, no logo, no watermark, unlabeled bottles";
const R = (d) => ({ pour: "histoire", taille: "square_hd", prompt: `${d}, aerial view, ${P}.` });
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: `Long straight rows of grapevines converging to the horizon at dusk under a grey cloudy sky, moody, ${P}.` },
  { id: "IMG_2", ...R("Striped vineyard rows at sunset") }, { id: "IMG_3", ...R("Green rolling vineyard hills with a dirt road") }, { id: "IMG_4", ...R("Terraced green vineyards on a hillside") },
  { id: "IMG_5", ...R("Golden autumn vineyard rows") }, { id: "IMG_6", ...R("Vineyard with a small stone village") },
  { id: "IMG_7", pour: "domaine", taille: "landscape_4_3", prompt: `A dark wine bottle and a glass of red wine lying on a grey stone surface, top view, ${P}.` },
  { id: "IMG_8", pour: "produits", taille: "landscape_4_3", prompt: `A bottle of red wine and a glass on a small table with candles and cushions, cozy warm evening, ${P}.` },
  { id: "IMG_9", pour: "panorama", taille: { width: 1920, height: 800 }, prompt: `A sunny vineyard landscape with green vine leaves in the foreground and rolling hills at golden hour, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Le domaine", ancre: "domaine" }, { mot: "Nos vins", ancre: "produits" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Julius+Sans+One&family=Inter:wght@300;400", surPhoto: true, texte: "#fff", police: "Inter", taille: 14,
    logo: `<span style="font-family:${T};font-size:20px;display:block;text-align:center;line-height:1">⌒⌒<br>Vendange</span>`, liens: [["Accueil", "hero"], ["Le domaine", "domaine"], ["Nos vins", "produits"], ["Contact", "contact"]],
    extraCss: "header.nav .nav__links { justify-content: flex-end; gap: 30px !important; }" }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ve-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(520px, 56vw, 720px) !important; padding: 0 24px !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(20 20 10 / .35); }
    #hero h1 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(48px, 6vw, 84px); color: #fff !important; -webkit-text-fill-color: #fff; } #hero p { margin: 16px auto 0; max-width: 580px; font-size: clamp(17px, 1.8vw, 24px); font-weight: 300; line-height: 1.3; color: #fff !important; -webkit-text-fill-color: #fff; }
  </style>
  <img src="IMG_1" alt="Des rangs de vigne au crépuscule">
  <div><h1>L'âme du vin</h1><p>nous faisons nos vins avec des raisins frais cueillis à la main, au goût fin et généreux</p></div>
</section>` },
  { id: "histoire", html: `<section id="histoire" class="section ve-hi" aria-labelledby="hi-h">
  <style>
    #histoire { padding: clamp(40px, 5vw, 60px) 24px !important; background: ${V1} !important; text-align: center; }
    #histoire h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(30px, 3vw, 40px); color: ${C}; } #histoire > p { margin: 10px 0 0; font-size: 13px; color: ${C}; }
    #histoire .ve-g { display: flex; justify-content: center; gap: clamp(30px, 6vw, 90px); flex-wrap: wrap; margin-top: 40px; } #histoire img { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; } #histoire figcaption { margin-top: 8px; font-size: 10px; font-style: italic; color: ${C}; }
  </style>
  <h2 id="hi-h">L'histoire de nos vignes</h2><p>commence sur cinq parcelles aux terroirs bien différents</p>
  <div class="ve-g"><figure><img src="IMG_2" alt=""><figcaption>Les Combes</figcaption></figure><figure><img src="IMG_3" alt=""><figcaption>Le Chemin</figcaption></figure><figure><img src="IMG_4" alt=""><figcaption>Les Terrasses</figcaption></figure><figure><img src="IMG_5" alt=""><figcaption>Le Clos</figcaption></figure><figure><img src="IMG_6" alt=""><figcaption>Le Village</figcaption></figure></div>
</section>` },
  { id: "domaine", html: `<section id="domaine" class="section ve-do" aria-labelledby="do-h">
  <style>
    #domaine { padding: 0 !important; background: ${V2} !important; } #domaine .ve-g { display: grid; grid-template-columns: 1fr 1.4fr; } #domaine img { width: 100%; height: 100%; min-height: 300px; object-fit: cover; }
    #domaine .ve-t { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 24px; text-align: center; } #domaine h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(28px, 2.8vw, 38px); color: ${C}; }
    #domaine p { margin: 18px 0 0; max-width: 420px; font-size: 12px; line-height: 1.5; color: ${C}; } #domaine a { margin-top: 22px; padding: 10px 60px; border: 1px solid ${C}; border-radius: 999px; color: ${C}; font-size: 12px; text-decoration: none; }
    @media (max-width: 767px) { #domaine .ve-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ve-g"><img src="IMG_7" alt="Une bouteille et un verre de vin"><div class="ve-t"><h2 id="do-h">Le domaine</h2><p>Une famille de vignerons, des vignes travaillées avec soin et des vins élevés au domaine, à découvrir à la cave ou à table.</p><a href="#contact">en savoir plus</a></div></div>
</section>` },
  { id: "produits", html: `<section id="produits" class="section ve-pr" aria-labelledby="pr-h">
  <style>
    #produits { padding: 0 !important; background: ${V1} !important; } #produits .ve-g { display: grid; grid-template-columns: 1.25fr 1fr; } #produits img { width: 100%; height: 100%; min-height: 300px; object-fit: cover; }
    #produits .ve-t { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 24px; text-align: center; } #produits h2 { margin: 0; font-family: ${T}; font-weight: 400; font-size: clamp(28px, 2.8vw, 38px); color: ${C}; } #produits h2::after { content: ""; display: block; width: 40px; height: 1px; margin: 12px auto 0; background: ${C}; }
    #produits p { margin: 18px 0 0; max-width: 360px; font-size: 12px; color: ${C}; } #produits a { margin-top: 22px; padding: 10px 50px; border: 1px solid ${C}; border-radius: 999px; color: ${C}; font-size: 12px; text-decoration: none; }
    @media (max-width: 767px) { #produits .ve-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ve-g"><div class="ve-t"><h2 id="pr-h">Nos vins</h2><p>Des raisins au goût unique, grâce à des vendanges manuelles et une vinification patiente.</p><a href="#contact">catalogue</a></div><img src="IMG_8" alt="Une bouteille de vin et un verre à la bougie"></div>
</section>` },
  { id: "panorama", html: `<section id="panorama" class="section ve-pa" aria-label="Le vignoble"><style>#panorama { padding: 0 !important; } #panorama img { display: block; width: 100%; height: clamp(260px, 30vw, 400px); object-fit: cover; } #panorama p { margin: 0; padding: 22px; background: ${V2}; text-align: center; font-size: 12px; color: ${C}; }</style><img src="IMG_9" alt="Des vignes au soleil"><p>— Des raisins mûrs, cueillis et triés à la main —</p></section>` },
  pied({ nom: "Vendange", titre: "Contacts", texte: "Visites et dégustations du lundi au samedi, de 9 h à 19 h. L'abus d'alcool est dangereux pour la santé, à consommer avec modération.", bouton: "nous écrire", email: "bonjour@vendange.fr", fond: V1, couleur: C, police: T,
    boutonStyle: `padding: 10px 50px; border: 1px solid ${C}; border-radius: 999px; background: transparent; color: ${C}; font-size: 13px;` }),
];
export const journal = ["Plan : hero, histoire, domaine, produits, panorama, contact"];
