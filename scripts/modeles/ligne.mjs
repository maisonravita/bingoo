// Modèle « Ligne » (29 nov. 2026) : maquette d'atelier d'architecture de Jean (fond pierre, grand titre à empattements
// avec un mot italique olive, photo découpée en biais d'une maison minérale, trois projets en cartes, studio avec plan en
// filigrane, quatre savoir-faire avec pictos, formulaire et coordonnées). Textes originaux, aucune marque reprise.
import { nav as barre } from "./_kit.mjs";
export const nom = "Ligne";
export const slugBase = "ligne";
export const metier = "Atelier d'architecture et d'intérieur";
const S = "#F5F2EC", O = "#5B5A3E", N = "#1B1A17", T = "'Cormorant', serif";
export const design = {
  mode: "light", style: "Pierre et olive", source: "bibliotheque",
  polices: { titres: "Cormorant", texte: "Montserrat" },
  couleurs: { background: S, foreground: N, primary: O, on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#ECE7DE", border: "#DCD5C9", muted_foreground: "#5E5A50", accent: O, secondary: "#ECE7DE", ring: N, on_accent: "#FFFFFF" },
};
const P = "architectural photography, soft natural light, minimal, warm stone tones, high detail, no text, no logo, no watermark, no people";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1600, height: 1200 }, prompt: `A modern minimalist concrete house with a covered patio, a single tree growing through the deck, floor-to-ceiling glass walls and soft afternoon shadows, ${P}.` },
  { id: "IMG_2", pour: "projets", taille: "landscape_4_3", prompt: `A desert pavilion house with a reflecting pool and cacti, flat roof, warm evening light, ${P}.` },
  { id: "IMG_3", pour: "projets", taille: "landscape_4_3", prompt: `A minimal living room with white armchairs, a low wooden table and a large window onto trees, ${P}.` },
  { id: "IMG_4", pour: "projets", taille: "landscape_4_3", prompt: `A bright open kitchen and dining area with a stone island and pendant lamps, glass walls, ${P}.` },
  { id: "IMG_5", pour: "studio", taille: "landscape_4_3", prompt: `A calm dining room with a dark wooden table, a black pendant lamp, a stone bench and large window, ${P}.` },
];
export const nav = [{ mot: "Projets", ancre: "projets" }, { mot: "L'atelier", ancre: "studio" }, { mot: "Savoir-faire", ancre: "services" }, { mot: "Contact", ancre: "contact" }];
const M = "Montserrat, sans-serif";
export const sections = [
  barre({ fonts: "family=Cormorant:ital,wght@0,500;1,500&family=Montserrat:wght@400;500;600", fond: S, texte: N, police: M, taille: 11, majuscules: true,
    logo: `<span style="font-family:${M};font-weight:600;font-size:15px;letter-spacing:.2em;line-height:1.1;display:block">LIGNE<br><span style="font-size:9px;letter-spacing:.32em;font-weight:500">ATELIER</span></span>`,
    liens: [["Projets", "projets"], ["L'atelier", "studio"], ["Savoir-faire", "services"], ["Contact", "contact"]] }),
  { id: "hero", html: `<section id="hero" class="hero s-clair li-hero">
  <style>
    #hero { position: relative; overflow: hidden; min-height: 0 !important; height: clamp(520px, 50vw, 680px) !important; padding: 0 !important; background: ${S} !important; border-bottom: 1px solid #DCD5C9; }
    #hero::after, #hero [data-bingoo-voile] { display: none !important; }
    #hero > img { position: absolute; right: 0; top: 0; width: 62%; height: 100%; object-fit: cover; clip-path: polygon(30% 0, 100% 0, 100% 100%, 0 100%); }
    #hero .li-t { position: relative; z-index: 2; max-width: 460px !important; padding: clamp(60px, 7vw, 90px) 0 0 clamp(24px, 7vw, 90px); }
    #hero small { display: flex; align-items: center; gap: 12px; font-family: ${M}; font-size: 10.5px; font-weight: 500; letter-spacing: .16em; text-transform: uppercase; color: ${O}; } #hero small::before { content: ""; width: 30px; height: 1px; background: ${O}; }
    #hero h1 { max-width: 440px !important; margin: 22px 0 0; font-family: ${T}; font-weight: 500; font-size: clamp(48px, 5.6vw, 78px); line-height: .95; letter-spacing: -.01em; color: ${N} !important; -webkit-text-fill-color: ${N}; } #hero h1 em { color: ${O} !important; -webkit-text-fill-color: ${O}; }
    #hero p { margin: 22px 0 0; font-family: ${M}; font-size: 12.5px; line-height: 1.65; color: #2E2C27 !important; -webkit-text-fill-color: #2E2C27; }
    #hero a { display: inline-block; margin-top: 30px; padding: 16px 26px; background: ${O}; color: #fff !important; font-family: ${M}; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #hero { height: auto !important; padding-bottom: 300px !important; } #hero > img { top: auto; bottom: 0; width: 100%; height: 280px; clip-path: none; } }
  </style>
  <div class="li-t"><small>Des lieux pensés avec soin</small><h1>Une architecture qui élève le <em>quotidien.</em></h1><p>Un atelier d'architecture et d'intérieur qui crée des lieux intemporels, entre beauté, usage et paysage.</p><a href="#projets">Voir nos projets ⟶</a></div>
  <img src="IMG_1" alt="Une maison minérale avec un arbre sur la terrasse">
</section>` },
  { id: "projets", html: `<section id="projets" class="section li-pr" aria-labelledby="pr-h">
  <style>
    #projets { padding: clamp(40px, 5vw, 60px) clamp(24px, 3vw, 40px) !important; background: ${S} !important; border-bottom: 1px solid #DCD5C9; }
    #projets .li-t { display: flex; justify-content: space-between; } #projets h2, #projets .li-t a { margin: 0; font-family: ${M}; font-weight: 600; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: ${N}; text-decoration: none; }
    #projets .li-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 22px; } #projets article { border: 1px solid #DCD5C9; background: #FAF8F4; } #projets img { width: 100%; aspect-ratio: 16 / 11; object-fit: cover; display: block; }
    #projets article div { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; padding: 18px; font-family: ${M}; } #projets h3 { margin: 0; font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: ${N}; } #projets span { font-size: 9.5px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; } #projets p { width: 100%; margin: 6px 0 0; font-size: 11px; color: #5E5A50; }
    @media (max-width: 767px) { #projets .li-g { grid-template-columns: 1fr; } }
  </style>
  <div class="li-t"><h2 id="pr-h">Projets à la une</h2><a href="#contact">Tous les projets ⟶</a></div>
  <div class="li-g">
    <article><img src="IMG_2" alt="Un pavillon dans le désert avec un bassin"><div><h3>Le pavillon</h3><span>Habitation</span><p>Maison de vacances, sud de la France</p></div></article>
    <article><img src="IMG_3" alt="Un salon minimaliste"><div><h3>La maison des crêtes</h3><span>Habitation</span><p>Rénovation complète d'une villa</p></div></article>
    <article><img src="IMG_4" alt="Une cuisine ouverte"><div><h3>Le loft du port</h3><span>Hôtellerie</span><p>Aménagement intérieur</p></div></article>
  </div>
</section>` },
  { id: "studio", html: `<section id="studio" class="section li-st" aria-labelledby="st-h">
  <style>
    #studio { position: relative; padding: clamp(40px, 5vw, 60px) clamp(24px, 3vw, 40px) !important; background: ${S} !important; border-bottom: 1px solid #DCD5C9; }
    #studio .li-g { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(24px, 3vw, 40px); align-items: center; } #studio img { width: 100%; aspect-ratio: 16 / 9.5; object-fit: cover; }
    #studio small { font-family: ${M}; font-size: 10.5px; font-weight: 500; letter-spacing: .16em; text-transform: uppercase; color: #5E5A50; } #studio h2 { margin: 14px 0 0; font-family: ${T}; font-weight: 500; font-size: clamp(30px, 2.8vw, 38px); line-height: 1.15; color: ${N}; }
    #studio p { margin: 18px 0 0; max-width: 460px; font-family: ${M}; font-size: 12px; line-height: 1.7; color: #2E2C27; } #studio a { display: inline-block; margin-top: 24px; padding: 14px 22px; border: 1px solid ${N}; font-family: ${M}; font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: ${N}; text-decoration: none; }
    @media (max-width: 767px) { #studio .li-g { grid-template-columns: 1fr; } }
  </style>
  <div class="li-g"><img src="IMG_5" alt="Une salle à manger calme"><div><small>L'atelier —</small><h2 id="st-h">Nous dessinons avec clarté.<br>Nous construisons avec soin.</h2><p>Chaque projet commence par l'écoute : comprendre comment vous vivez, travaillez et habitez votre environnement. Une démarche à plusieurs, réfléchie, guidée par le savoir-faire et le contexte.</p><a href="#contact">Découvrir l'atelier</a></div></div>
</section>` },
  { id: "services", html: `<section id="services" class="section li-se" aria-labelledby="se-h">
  <style>
    #services { padding: clamp(60px, 7vw, 90px) clamp(24px, 12vw, 150px) !important; background: ${S} !important; }
    #services h2 { margin: 0; font-family: ${M}; font-weight: 600; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: ${N}; }
    #services .li-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 30px; margin-top: 40px; } #services svg { width: 32px; height: 32px; } #services h3 { margin: 18px 0 0; font-family: ${M}; font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: ${O}; }
    #services p { margin: 12px 0 0; font-family: ${M}; font-size: 11.5px; line-height: 1.65; color: #2E2C27; } #services a { display: inline-block; margin-top: 16px; font-family: ${M}; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: ${N}; text-decoration: none; }
    @media (max-width: 767px) { #services .li-g { grid-template-columns: 1fr 1fr; } }
  </style>
  <h2 id="se-h">Nos savoir-faire —</h2>
  <div class="li-g">
    <article><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 30V14a12 12 0 0 1 24 0v16M14 30V22h4v8" fill="none" stroke="${N}" stroke-width="1.4"/></svg><h3>Architecture</h3><p>Une architecture intemporelle, pensée pour son lieu, son usage et chaque détail.</p><a href="#contact">En savoir plus ⟶</a></article>
    <article><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="${N}" stroke-width="1.4"/><path d="M4 12h24M3 16h26M4 20h24" stroke="${N}" stroke-width="1.4"/></svg><h3>Intérieur</h3><p>Des intérieurs justes, entre proportions, lumière et matières.</p><a href="#contact">En savoir plus ⟶</a></article>
    <article><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 3h26v26H3ZM3 29 29 3M16 3v13h13" fill="none" stroke="${N}" stroke-width="1.4"/></svg><h3>Faisabilité</h3><p>Études et planification pour poser les bases d'un projet réussi.</p><a href="#contact">En savoir plus ⟶</a></article>
    <article><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 6h22l-8 8h10M4 30V16h14M14 30V22" fill="none" stroke="${N}" stroke-width="1.4"/></svg><h3>Mobilier sur mesure</h3><p>Meubles et menuiseries dessinés pour compléter votre projet.</p><a href="#contact">En savoir plus ⟶</a></article>
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing li-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: 0 !important; background: ${S} !important; border-top: 1px solid #DCD5C9; }
    #contact .li-g { display: grid; grid-template-columns: 1fr 1.5fr 1fr; } #contact .li-g > div { padding: clamp(40px, 5vw, 70px) clamp(24px, 4vw, 60px); } #contact .li-g > div + div { border-left: 1px solid #DCD5C9; }
    #contact h2 { margin: 0; font-family: ${T}; font-weight: 500; font-size: clamp(32px, 3vw, 42px); line-height: 1.05; color: ${N}; } #contact h2 + p { margin: 26px 0 0; padding-top: 18px; border-top: 1px solid ${N}; width: 40px; } #contact .li-in { font-family: ${M}; font-size: 11.5px; color: #2E2C27; }
    #contact label { display: block; padding: 10px 0; border-bottom: 1px solid #BDB6A9; font-family: ${M}; font-size: 9.5px; font-weight: 500; letter-spacing: .1em; text-transform: uppercase; color: #2E2C27; } #contact label + label { margin-top: 16px; }
    #contact .li-bt { display: inline-block; margin-top: 28px; padding: 14px 24px; background: ${O}; color: #fff; font-family: ${M}; font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; text-decoration: none; }
    #contact .li-co { background: #EFEBE3; font-family: ${M}; font-size: 11.5px; line-height: 2; color: #2E2C27; } #contact .li-co b { display: block; margin-bottom: 14px; font-size: 15px; letter-spacing: .2em; }
    #contact .li-pied { display: flex; justify-content: space-between; padding: 12px clamp(24px, 3vw, 40px); background: ${O}; color: #fff; font-family: ${M}; font-size: 9.5px; letter-spacing: .1em; text-transform: uppercase; }
    @media (max-width: 899px) { #contact .li-g { grid-template-columns: 1fr; } #contact .li-g > div + div { border-left: 0; border-top: 1px solid #DCD5C9; } }
  </style>
  <div class="li-g">
    <div><h2 id="contact-h">Construisons quelque chose d'exceptionnel.</h2><p></p><span class="li-in">Parlez-nous de votre projet : nous revenons vers vous rapidement.</span></div>
    <div><label>Nom</label><label>E-mail</label><label>Type de projet</label><label>Votre projet</label><a class="li-bt" href="mailto:bonjour@ligne-atelier.fr">Envoyer ⟶</a></div>
    <div class="li-co"><b>LIGNE</b>Adresse de l'atelier<br>bonjour@ligne-atelier.fr</div>
  </div>
  <div class="li-pied"><span>© Ligne Atelier · modèle de la bibliothèque Bingoo!</span><span>Mentions</span></div>
</footer>` },
];
export const journal = ["Plan : hero, projets, studio, services, contact"];
