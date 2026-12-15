// Modèle « Octet » (1er déc. 2026) : blog tech et tutoriels. Fond clair, titres en mono, tutoriel à la une avec extrait de code
// écrit en HTML (pas d'image de code), tutoriels en cartes avec niveau et temps de lecture, rubriques en pastilles, lettre.
export const nom = "Octet";
export const slugBase = "octet";
export const metier = "Blog tech et tutoriels";
export const design = {
  mode: "light", style: "Code clair", source: "bibliotheque",
  polices: { titres: "JetBrains Mono", texte: "Inter" },
  couleurs: { background: "#F7F8FA", foreground: "#0F172A", primary: "#4F46E5", on_primary: "#FFFFFF", card: "#FFFFFF", muted: "#EEF0F4", border: "#E2E6EE", muted_foreground: "#5B6476", accent: "#22C55E", secondary: "#EEF0F4" },
};
const P = "clean tech editorial photography, soft light, minimalist desk, high detail, no text, no logo, no watermark, no screen content readable";
export const images = [
  { id: "IMG_1", pour: "une", taille: "landscape_4_3", prompt: `A laptop on a light wooden desk with a mechanical keyboard and a cup of coffee, screen glowing softly with abstract colored lines, ${P}.` },
  { id: "IMG_2", pour: "tutos", taille: "landscape_4_3", prompt: `Close-up of a small single-board computer with colorful wires on a white table, ${P}.` },
  { id: "IMG_3", pour: "tutos", taille: "landscape_4_3", prompt: `Top view of a notebook with hand-drawn boxes and arrows next to a pen and a phone, ${P}.` },
  { id: "IMG_4", pour: "tutos", taille: "landscape_4_3", prompt: `A server rack with soft blue status lights in a clean room, shallow depth of field, ${P}.` },
];
export const nav = [{ mot: "Tutoriels", ancre: "tutos" }, { mot: "Rubriques", ancre: "rubriques" }, { mot: "Lettre", ancre: "contact" }];
const M = `"JetBrains Mono", monospace`, C = "#4F46E5";
const carte = (img, niv, titre, desc, min) => `<article><img src="${img}" alt=""><div><span class="oc-niv">${niv}</span><h3>${titre}</h3><p>${desc}</p><span class="oc-min">${min} min · Lire →</span></div></article>`;
export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    @import url("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Inter:wght@400;500;600&display=swap");
    header.nav { background: #F7F8FA !important; border: 0 !important; border-bottom: 1px solid #E2E6EE !important; }
    header.nav .nav__logo { font-family: ${M}; font-size: 19px; font-weight: 700; color: #0F172A !important; text-decoration: none; }
    header.nav .nav__logo span { color: ${C}; } header.nav .nav__link { color: #334155 !important; font-size: 14px; }
    header.nav .oc-go { padding: 9px 16px; border-radius: 10px; background: #0F172A; color: #fff; font-size: 13px; font-weight: 600; text-decoration: none; } header.nav .nav__toggle { color: #0F172A; }
  </style>
  <div class="wrap nav__bar"><a class="nav__logo" href="#hero">octet<span>_</span></a><nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#tutos">Tutoriels</a></div><div class="nav__item"><a class="nav__link" href="#rubriques">Rubriques</a></div><div class="nav__item"><a class="nav__link" href="#contact">Lettre</a></div></nav><div class="nav__actions"><a class="oc-go" href="#contact">S'abonner</a></div><button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero oc-hero">
  <style>
    #hero { padding: clamp(110px, 11vw, 140px) 24px clamp(50px, 6vw, 70px) !important; background: #F7F8FA !important; min-height: 0 !important; }
    #hero .oc-in { max-width: 1120px; margin: 0 auto; }
    #hero .oc-tag { display: inline-block; padding: 5px 10px; border-radius: 8px; background: #EEF0F4; font-family: ${M}; font-size: 12px; color: ${C}; }
    #hero h1 { margin: 16px 0 0; max-width: 820px; font-family: ${M}; font-weight: 700; font-size: clamp(36px, 4.6vw, 60px); line-height: 1.08; letter-spacing: -.02em; color: #0F172A !important; -webkit-text-fill-color: #0F172A; }
    #hero h1 em { font-style: normal; color: ${C}; -webkit-text-fill-color: ${C}; }
    #hero .oc-sous { margin: 16px 0 0; max-width: 560px; font-size: 16px; line-height: 1.6; color: #5B6476 !important; }
    #hero .oc-une { display: grid; grid-template-columns: 1.1fr 1fr; margin-top: clamp(36px, 4vw, 52px); overflow: hidden; border: 1px solid #E2E6EE; border-radius: 20px; background: #fff; }
    #hero .oc-une img { width: 100%; height: 100%; min-height: 320px; object-fit: cover; }
    #hero .oc-txt { padding: clamp(24px, 3vw, 36px); display: flex; flex-direction: column; }
    #hero .oc-txt small { font-family: ${M}; font-size: 12px; color: #22A04B; } #hero h2 { margin: 10px 0 0; font-size: 26px; line-height: 1.2; color: #0F172A; }
    #hero pre { margin: 18px 0 0; padding: 16px; border-radius: 12px; background: #0F172A; color: #E2E8F0; font-family: ${M}; font-size: 12.5px; line-height: 1.7; overflow: hidden; white-space: pre; }
    #hero pre b { color: #A5B4FC; font-weight: 500; } #hero pre i { color: #86EFAC; font-style: normal; }
    #hero .oc-lire { margin-top: auto; padding-top: 18px; font-weight: 600; color: ${C}; text-decoration: none; }
    @media (max-width: 899px) { #hero .oc-une { grid-template-columns: 1fr; } }
  </style>
  <div class="oc-in"><span class="oc-tag">~/tutoriels $ ls</span><h1>Apprendre le code, <em>une étape</em> à la fois.</h1><p class="oc-sous">Des tutoriels clairs, testés et sans jargon inutile, pour construire de vrais projets.</p>
    <div class="oc-une"><img src="IMG_1" alt="Un ordinateur portable sur un bureau"><div class="oc-txt"><small>● À la une · Débutant · 12 min</small><h2>Créer sa première API en une soirée</h2><pre><b>const</b> app = serveur();
app.get(<i>"/bonjour"</i>, (req, res) =&gt; {
  res.json({ message: <i>"Salut !"</i> });
});
app.ecouter(<b>3000</b>);</pre><a class="oc-lire" href="#tutos">Lire le tutoriel →</a></div></div></div>
</section>` },
  { id: "tutos", html: `<section id="tutos" class="section" aria-labelledby="tutos-h">
  <style>
    #tutos { padding: clamp(40px, 5vw, 70px) 24px !important; background: #F7F8FA !important; }
    #tutos .oc-in { max-width: 1120px; margin: 0 auto; } #tutos h2 { margin: 0; font-family: ${M}; font-size: 24px; color: #0F172A; }
    #tutos .oc-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 24px; }
    #tutos article { overflow: hidden; border: 1px solid #E2E6EE; border-radius: 18px; background: #fff; }
    #tutos article img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; } #tutos article div { padding: 18px; }
    #tutos .oc-niv { display: inline-block; padding: 3px 8px; border-radius: 6px; background: #EEF2FF; font-family: ${M}; font-size: 11px; color: ${C}; }
    #tutos h3 { margin: 10px 0 0; font-size: 18px; line-height: 1.3; color: #0F172A; } #tutos article p { margin: 8px 0 0; font-size: 14px; line-height: 1.55; color: #5B6476; }
    #tutos .oc-min { display: block; margin-top: 14px; font-family: ${M}; font-size: 12px; color: #334155; }
    @media (max-width: 899px) { #tutos .oc-g { grid-template-columns: 1fr; } }
  </style>
  <div class="oc-in"><h2 id="tutos-h">Derniers tutoriels</h2><div class="oc-g">
    ${carte("IMG_2", "Débutant", "Allumer une LED avec une petite carte électronique", "Le montage, le code et les erreurs à éviter, pas à pas.", 9)}
    ${carte("IMG_3", "Intermédiaire", "Dessiner son application avant de coder", "Les schémas simples qui évitent des heures de corrections.", 7)}
    ${carte("IMG_4", "Avancé", "Mettre son site en ligne sans y passer le week-end", "Hébergement, nom de domaine et sauvegardes, expliqués clairement.", 14)}
  </div></div>
</section>` },
  { id: "rubriques", html: `<section id="rubriques" class="section" aria-labelledby="rub-h">
  <style>
    #rubriques { padding: clamp(40px, 5vw, 60px) 24px !important; background: #fff !important; border-top: 1px solid #E2E6EE; border-bottom: 1px solid #E2E6EE; }
    #rubriques .oc-in { max-width: 1120px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    #rubriques h2 { margin: 0 16px 0 0; font-family: ${M}; font-size: 18px; color: #0F172A; }
    #rubriques a { padding: 9px 16px; border: 1px solid #E2E6EE; border-radius: 999px; font-family: ${M}; font-size: 13px; color: #334155; text-decoration: none; } #rubriques a:first-of-type { background: #0F172A; border-color: #0F172A; color: #fff; }
  </style>
  <div class="oc-in"><h2 id="rub-h">Rubriques</h2><a href="#tutos">#premiers-pas</a><a href="#tutos">#web</a><a href="#tutos">#électronique</a><a href="#tutos">#outils</a><a href="#tutos">#mise-en-ligne</a><a href="#tutos">#astuces</a></div>
</section>` },
  { id: "contact", html: `<footer class="footer closing" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 7vw, 90px) 24px 28px !important; background: #0F172A !important; color: #fff; text-align: center; }
    #contact h2 { margin: 0 auto; max-width: 620px; font-family: ${M}; font-weight: 700; font-size: clamp(28px, 3.4vw, 42px); line-height: 1.15; color: #fff; }
    #contact p { margin: 14px auto 0; max-width: 440px; font-size: 14px; line-height: 1.6; color: rgb(255 255 255 / .75); }
    #contact .oc-go { display: inline-block; margin-top: 24px; padding: 12px 22px; border-radius: 10px; background: ${C}; color: #fff; font-size: 13px; font-weight: 600; text-decoration: none; }
    #contact .oc-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 1120px; margin: 60px auto 0; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .15); font-size: 11.5px; color: rgb(255 255 255 / .6); }
  </style>
  <h2 id="contact-h">Un tutoriel par semaine, dans ta boîte.</h2><p>Du concret, testé, sans pub. Désinscription en un clic.</p><a class="oc-go" href="mailto:bonjour@octet.dev">Je m'abonne</a>
  <div class="oc-pied"><span>© Octet · modèle de la bibliothèque Bingoo!</span><span>bonjour@octet.dev</span></div>
</footer>` },
];
export const journal = ["Plan : hero, tutos, rubriques, contact"];
