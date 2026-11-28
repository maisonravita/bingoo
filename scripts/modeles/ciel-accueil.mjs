// Image de fond du premier écran de bingoo.fr (pas un modèle de la bibliothèque : seulement l'image générée)
export const nom = "Ciel accueil";
export const slugBase = "ciel-accueil";
export const metier = "Image de fond";
export const design = { mode: "light", style: "Ciel", source: "bibliotheque", polices: { titres: "Inter", texte: "Inter" }, couleurs: { background: "#FFFFFF", foreground: "#111111", primary: "#111111", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F4F4F4", border: "#E4E4E4", muted_foreground: "#555555", accent: "#111111", secondary: "#F4F4F4", ring: "#111111", on_accent: "#FFFFFF" } };
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1152 }, prompt: "Photograph of a bright clear saturated blue sky, the upper 55% a smooth deep azure blue gradient with no clouds, the lower part filled with soft fluffy white cumulus clouds floating, a few wispy clouds on the left and right edges, airy, high quality, no birds, no ground, no plane, no text." },
  { id: "IMG_2", pour: "suite", taille: { width: 1920, height: 1152 }, prompt: "Photograph of a sky completely filled with soft fluffy bright white cumulus clouds in sunlight, a few small pale blue sky gaps between them, high key, airy and calm, very light overall, even texture across the whole frame, no horizon, no ground, no birds, no plane, no text." },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }];
export const sections = [
  { id: "nav", html: `<header class="nav"><div class="wrap nav__bar"><a class="nav__logo" href="#hero">Ciel</a></div></header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif"><style>#hero{position:relative;min-height:0!important;height:700px!important;padding:0!important}#hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style><img src="IMG_2" alt=""></section>` },
  { id: "contact", html: `<footer class="footer closing" id="contact"><p>Ciel</p></footer>` },
];
export const journal = ["Plan : hero, contact"];
