// Modèle « Fil » (1er déc. 2026) : blog d'entreprise (les actualités d'une marque). Sobre : grande actualité à la une avec deux
// à côté, liste par rubriques (Produit, Équipe, Clients) avec dates, chiffres clés, contact presse.
export const nom = "Fil";
export const slugBase = "fil";
export const metier = "Blog d'entreprise, actualités d'une marque";
export const design = {
  mode: "light", style: "Actualités nettes", source: "bibliotheque",
  polices: { titres: "Instrument Sans", texte: "Instrument Sans" },
  couleurs: { background: "#FFFFFF", foreground: "#111827", primary: "#0E7490", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#F3F4F6", border: "#E5E7EB", muted_foreground: "#6B7280", accent: "#0E7490", secondary: "#F3F4F6" },
};
const P = "corporate editorial photography, natural light, modern workplace, candid, no text, no logo, no watermark, faces not in focus";
export const images = [
  { id: "IMG_1", pour: "une", taille: { width: 1600, height: 1000 }, prompt: `A bright modern workshop where a small team assembles products at a long wooden table, seen from a distance, ${P}.` },
  { id: "IMG_2", pour: "une", taille: "landscape_4_3", prompt: `Hands holding a new product box being unwrapped on a clean white table, ${P}.` },
  { id: "IMG_3", pour: "une", taille: "landscape_4_3", prompt: `A small team meeting around a table with laptops and coffee, seen from behind, ${P}.` },
  { id: "IMG_4", pour: "actus", taille: "landscape_4_3", prompt: `A delivery van parked in front of a small shop at sunrise, ${P}.` },
];
export const nav = [{ mot: "Actualités", ancre: "actus" }, { mot: "Chiffres", ancre: "chiffres" }, { mot: "Presse", ancre: "contact" }];
const C = "#0E7490", T = `"Instrument Sans", sans-serif`;
export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&display=swap");
    header.nav { background: #fff !important; border: 0 !important; border-bottom: 1px solid #E5E7EB !important; }
    header.nav .nav__logo { font-family: ${T}; font-size: 20px; font-weight: 700; color: #111827 !important; text-decoration: none; } header.nav .nav__logo span { color: ${C}; }
    header.nav .nav__link { color: #374151 !important; font-size: 14px; } header.nav .fl-go { padding: 9px 16px; border-radius: 999px; border: 1px solid #111827; color: #111827; font-size: 13px; font-weight: 600; text-decoration: none; } header.nav .nav__toggle { color: #111827; }
  </style>
  <div class="wrap nav__bar"><a class="nav__logo" href="#hero">Maison Fil<span>.</span> <small style="font-weight:500;color:#6B7280;font-size:14px">Le journal</small></a><nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#actus">Actualités</a></div><div class="nav__item"><a class="nav__link" href="#chiffres">En chiffres</a></div><div class="nav__item"><a class="nav__link" href="#contact">Presse</a></div></nav><div class="nav__actions"><a class="fl-go" href="#contact">Nous suivre</a></div><button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero fl-hero">
  <style>
    #hero { padding: clamp(100px, 10vw, 130px) 24px clamp(40px, 5vw, 60px) !important; background: #fff !important; min-height: 0 !important; }
    #hero .fl-in { max-width: 1160px; margin: 0 auto; } #hero h1 { margin: 0; font-family: ${T}; font-weight: 700; font-size: clamp(40px, 5vw, 64px); letter-spacing: -.02em; color: #111827 !important; -webkit-text-fill-color: #111827; }
    #hero .fl-sous { margin: 10px 0 0; font-size: 16px; color: #6B7280 !important; }
    #hero .fl-g { display: grid; grid-template-columns: 1.6fr 1fr; gap: 28px; margin-top: 32px; }
    #hero .fl-big img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 16px; }
    #hero small { display: block; margin-top: 16px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: ${C}; }
    #hero h2 { margin: 8px 0 0; font-size: 28px; line-height: 1.2; color: #111827; } #hero .fl-big p { margin: 10px 0 0; font-size: 15px; line-height: 1.6; color: #4B5563; }
    #hero .fl-cote { display: grid; gap: 22px; align-content: start; } #hero .fl-cote img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 12px; }
    #hero .fl-cote h3 { margin: 6px 0 0; font-size: 18px; line-height: 1.3; color: #111827; }
    @media (max-width: 899px) { #hero .fl-g { grid-template-columns: 1fr; } }
  </style>
  <div class="fl-in"><h1>Le journal de Maison Fil</h1><p class="fl-sous">Nos nouveautés, nos coulisses et ce que nous apprenons en chemin.</p>
    <div class="fl-g"><article class="fl-big"><img src="IMG_1" alt="L'atelier et l'équipe au travail"><small>Coulisses · 24 novembre</small><h2>Notre nouvel atelier ouvre ses portes</h2><p>Plus de place, plus de lumière et deux nouvelles personnes dans l'équipe : on vous fait visiter.</p></article>
      <div class="fl-cote"><article><img src="IMG_2" alt="Un produit déballé"><small>Produit · 18 novembre</small><h3>La nouvelle collection arrive en décembre</h3></article><article><img src="IMG_3" alt="Une réunion d'équipe"><small>Équipe · 9 novembre</small><h3>Trois questions à notre responsable qualité</h3></article></div></div></div>
</section>` },
  { id: "actus", html: `<section id="actus" class="section" aria-labelledby="actus-h">
  <style>
    #actus { padding: clamp(40px, 5vw, 70px) 24px !important; background: #F9FAFB !important; }
    #actus .fl-in { max-width: 1160px; margin: 0 auto; display: grid; grid-template-columns: 1fr 340px; gap: 40px; }
    #actus h2 { margin: 0 0 8px; font-size: 22px; color: #111827; } #actus ul { margin: 0; padding: 0; list-style: none; }
    #actus li { display: grid; grid-template-columns: 110px 1fr; gap: 16px; padding: 18px 0; border-bottom: 1px solid #E5E7EB; }
    #actus time { font-size: 13px; color: #6B7280; } #actus li span { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: ${C}; }
    #actus li a { display: block; margin-top: 4px; font-size: 17px; font-weight: 600; color: #111827; text-decoration: none; } #actus li p { margin: 4px 0 0; font-size: 14px; color: #6B7280; }
    #actus aside img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 14px; } #actus aside h3 { margin: 14px 0 0; font-size: 18px; color: #111827; } #actus aside p { margin: 6px 0 0; font-size: 14px; line-height: 1.55; color: #4B5563; }
    @media (max-width: 899px) { #actus .fl-in { grid-template-columns: 1fr; } #actus li { grid-template-columns: 1fr; gap: 4px; } }
  </style>
  <div class="fl-in"><div><h2 id="actus-h">Toutes les actualités</h2><ul>
    <li><time>2 novembre</time><div><span>Clients</span><a href="#actus">Ce que vous nous avez dit cette année</a><p>Les résultats de notre questionnaire et ce que nous changeons.</p></div></li>
    <li><time>21 octobre</time><div><span>Engagement</span><a href="#actus">Des emballages 100 % recyclables</a><p>Comment nous avons revu chaque carton, chaque étiquette.</p></div></li>
    <li><time>7 octobre</time><div><span>Produit</span><a href="#actus">Les coulisses d'un prototype</a><p>Six mois d'essais, racontés en dix photos.</p></div></li>
    <li><time>19 septembre</time><div><span>Équipe</span><a href="#actus">Bienvenue à Léa et Samuel</a><p>Deux nouvelles têtes à l'atelier.</p></div></li>
  </ul></div><aside><img src="IMG_4" alt="Une camionnette de livraison"><h3>Livraison en 48 h partout en France</h3><p>Depuis ce mois-ci, toutes les commandes partent en moins de deux jours.</p></aside></div>
</section>` },
  { id: "chiffres", html: `<section id="chiffres" class="section" aria-labelledby="ch-h">
  <style>
    #chiffres { padding: clamp(50px, 6vw, 80px) 24px !important; background: #fff !important; }
    #chiffres .fl-in { max-width: 1160px; margin: 0 auto; } #chiffres h2 { margin: 0; font-size: 22px; color: #111827; }
    #chiffres .fl-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 22px; }
    #chiffres div div { padding: 22px; border: 1px solid #E5E7EB; border-radius: 16px; } #chiffres b { display: block; font-size: 38px; font-weight: 700; color: #111827; } #chiffres span { font-size: 14px; color: #6B7280; }
    @media (max-width: 899px) { #chiffres .fl-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <div class="fl-in"><h2 id="ch-h">Maison Fil en chiffres</h2><div class="fl-g"><div><b>12</b><span>personnes dans l'équipe</span></div><div><b>2016</b><span>année de création</span></div><div><b>48 h</b><span>pour expédier une commande</span></div><div><b>100 %</b><span>d'emballages recyclables</span></div></div></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: ${C} !important; color: #fff; }
    #contact .fl-in { max-width: 1160px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 24px; align-items: end; }
    #contact h2 { margin: 0; max-width: 560px; font-size: clamp(28px, 3.4vw, 42px); line-height: 1.15; color: #fff; } #contact p { margin: 10px 0 0; font-size: 14px; color: rgb(255 255 255 / .8); }
    #contact .fl-go { padding: 12px 22px; border-radius: 999px; background: #fff; color: ${C}; font-size: 13px; font-weight: 600; text-decoration: none; }
    #contact .fl-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1160px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .25); font-size: 11.5px; color: rgb(255 255 255 / .7); }
  </style>
  <div class="fl-in"><div><h2 id="contact-h">Journaliste ou partenaire ?</h2><p>Photos, chiffres et interviews : écrivez-nous, nous répondons sous 24 h.</p></div><a class="fl-go" href="mailto:presse@maisonfil.fr">Contact presse</a></div>
  <div class="fl-pied"><span>© Maison Fil · modèle de la bibliothèque Bingoo!</span><span>presse@maisonfil.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, actus, chiffres, contact"];
