// Modèle « Sable » (29 nov. 2026) : maquette de barbier de Jean (tout en sable et brun, logo esperluette, grand titre à
// empattements centré, bouton brun plein et bouton clair, photo du salon à cheval sur deux fonds, trois services en
// cartes). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Sable";
export const slugBase = "sable";
export const metier = "Barbier";
const S = "#E9D9BD", K = "#4A2A17", L = "#FBF3E2", T = "'Source Serif 4', serif";
export const design = {
  mode: "light", style: "Sable et cuir", source: "bibliotheque",
  polices: { titres: "Source Serif 4", texte: "Manrope" },
  couleurs: { background: S, foreground: "#2A1A10", primary: K, on_primary: "#FFFFFF", card: L, muted: "#E2CFAE", border: "#D6C09B", muted_foreground: "#6B5444", accent: "#9C6B43", secondary: L, ring: K, on_accent: "#FFFFFF" },
};
const P = "barbershop photography, warm beige tones, soft daylight, high detail, no text, no logo, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1600, height: 1000 }, prompt: `A calm modern barbershop interior with beige plaster walls, wooden counter, round mirrors with warm lights and two brown leather barber chairs, one client with an olive cape seen from behind, ${P}.` },
  { id: "IMG_2", pour: "services", taille: "square_hd", prompt: `Sepia toned portrait of a man with a sharp modern fade haircut and trimmed beard, beige background, ${P}.` },
  { id: "IMG_3", pour: "services", taille: "square_hd", prompt: `Sepia toned portrait of a smiling bearded man in a barber cape, beige background, ${P}.` },
  { id: "IMG_4", pour: "services", detourer: true, taille: "square_hd", prompt: `A pair of steel barber scissors standing open, isolated on plain white background, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Le salon", ancre: "hero" }, { mot: "Services", ancre: "services" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Source+Serif+4:opsz,wght@8..60,500;8..60,600&family=Manrope:wght@400;600", fond: S, texte: "#2A1A10", police: "Manrope", taille: 13,
    logo: `<span style="display:inline-flex;align-items:center;gap:6px"><span style="font-family:${T};font-size:34px;line-height:1;color:#9C6B43">&amp;</span><span style="font-family:Manrope;font-weight:600;font-size:11px;line-height:1.1;letter-spacing:.04em">SABLE<br>&amp; CUIR</span></span>`,
    liens: [["Accueil", "hero"], ["Le salon", "hero"], ["Services", "services"], ["Contact", "contact"]], dispo: "gauche", extraCss: "header.nav .nav__links { justify-content: flex-end; }" }),
  { id: "hero", html: `<section id="hero" class="hero s-clair sa-hero">
  <style>
    #hero { min-height: 0 !important; padding: clamp(60px, 7vw, 90px) 24px 0 !important; background: linear-gradient(180deg, ${S} 62%, ${L} 62%) !important; text-align: center; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero h1 { margin: 0 auto; max-width: 640px; font-family: ${T}; font-weight: 500; font-size: clamp(40px, 5vw, 64px); line-height: 1.05; letter-spacing: -.01em; color: #3A2212 !important; -webkit-text-fill-color: #3A2212; }
    #hero p { margin: 16px auto 0; max-width: 460px; font-family: ${T}; font-style: italic; font-size: 15px; color: #6B5444 !important; -webkit-text-fill-color: #6B5444; }
    #hero .sa-bts { display: flex; justify-content: center; gap: 12px; margin-top: 26px; } #hero .sa-bts a { padding: 10px 26px; border: 1px solid #C9B28C; border-radius: 999px; background: ${L}; color: #2A1A10 !important; font-size: 13px; font-weight: 600; text-decoration: none; } #hero .sa-bts a:first-child { background: ${K}; border-color: ${K}; color: #fff !important; }
    #hero img { display: block; width: 100%; max-width: 820px; aspect-ratio: 16 / 10; margin: 50px auto 0; object-fit: cover; border-radius: 6px; box-shadow: 0 30px 60px -30px rgb(60 30 10 / .5); }
  </style>
  <h1>Le soin de l'homme, avec calme et précision</h1>
  <p>Coupes soignées, barbe taillée et rasage, dans un salon lumineux où l'on prend son temps.</p>
  <div class="sa-bts"><a href="#contact">Réserver</a><a href="#services">Nos services</a></div>
  <img src="IMG_1" alt="L'intérieur du salon de barbier">
</section>` },
  { id: "services", html: `<section id="services" class="section sa-se" aria-labelledby="se-h">
  <style>
    #services { padding: clamp(70px, 8vw, 100px) 24px clamp(80px, 9vw, 120px) !important; background: ${L} !important; text-align: center; }
    #services h2 { margin: 0; font-family: ${T}; font-weight: 600; font-size: clamp(32px, 3.4vw, 44px); color: #1E140C; }
    #services .sa-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; max-width: 820px; margin: 40px auto 0; }
    #services article { padding: 0 0 22px; border-radius: 4px; background: linear-gradient(180deg, #EBDCC1, #F6ECD8); box-shadow: 0 18px 40px -26px rgb(60 30 10 / .45); }
    #services img { width: 100%; aspect-ratio: 1 / .8; object-fit: cover; } #services article:nth-child(3) img { object-fit: contain; padding: 24px; }
    #services h3 { margin: 12px 0 0; font-size: 14px; font-weight: 600; color: #1E140C; } #services p { margin: 6px 0 0; font-size: 12.5px; color: #6B5444; }
    @media (max-width: 767px) { #services .sa-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="se-h">Services</h2>
  <div class="sa-g">
    <article><img src="IMG_2" alt="Une coupe dégradée moderne"><h3>Dégradé moderne</h3><p>30 €</p></article>
    <article><img src="IMG_3" alt="Une barbe taillée"><h3>Barbe dessinée</h3><p>20 €</p></article>
    <article><img src="IMG_4" alt="Des ciseaux de barbier"><h3>Coupe aux ciseaux</h3><p>28 €</p></article>
  </div>
</section>` },
  pied({ nom: "Sable & Cuir", titre: "Prenez place au fauteuil", texte: "Réservez votre créneau en ligne, ou passez nous voir au salon.", bouton: "Réserver un créneau", email: "bonjour@sable-cuir.fr", fond: S, couleur: "#2A1A10", police: T,
    boutonStyle: `padding: 11px 26px; border-radius: 999px; background: ${K}; color: #fff; font-size: 13px;` }),
];
export const journal = ["Plan : hero, services, contact"];
