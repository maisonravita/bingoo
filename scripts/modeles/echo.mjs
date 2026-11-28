// Modèle « Écho » (28 nov. 2026) : design repris d'une maquette d'agence YouTube (fond noir, lettre géante 3D lumineuse,
// titre large en capitales avec mots grisés, horizon courbe lumineux, bandeau de thèmes qui défile, titre centré, lecteur
// vidéo, cartes de services empilées en éventail, études de cas avec courbes et gros chiffres).
// Couleurs changées (vert acide au lieu de l'orange), textes et lettre originaux.
export const nom = "Écho";
export const slugBase = "echo";
export const metier = "Agence de croissance pour créateurs vidéo";
export const design = {
  mode: "dark", style: "Vert acide", source: "bibliotheque",
  polices: { titres: "Archivo", texte: "Inter" },
  couleurs: { background: "#0E0E0E", foreground: "#FFFFFF", primary: "#B6FF3B", on_primary: "#0E0E0E", card: "#171717", muted: "#171717", border: "#262626", muted_foreground: "#9A9A9A", accent: "#B6FF3B", secondary: "#171717", ring: "#B6FF3B", on_accent: "#0E0E0E" },
};
const V = "#B6FF3B";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1088 }, prompt: "3D render on a black background: a giant glossy black 3D letter E standing upright with a play-triangle shape cut into it, lit from behind by a strong acid lime green glow, green rim light on its edges, below it a curved glowing lime green horizon arc like a planet edge fading upward, dramatic, cinematic, no other text, no logo." },
  { id: "IMG_2", pour: "services", detourer: true, taille: "square_hd", prompt: "3D render of a twisted chrome metal ring (möbius band) with mirror reflections, isolated on a plain white background, no text." },
];
export const nav = [{ mot: "Méthode", ancre: "methode" }, { mot: "Services", ancre: "services" }, { mot: "Résultats", ancre: "resultats" }];
const cas = (t, n, s, chiffres) => `<article><div class="eo-g"><h3>${t}</h3><dl>${chiffres.map(([v, l]) => `<div><dd>${v}</dd><dt>${l}</dt></div>`).join("")}</dl><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90C60 86 100 80 140 70s70-6 100-30 40-34 60-36V100H0Z" fill="${V}" opacity=".9"/></svg></div><div class="eo-n"><b>${n}</b><span>${s}</span></div></article>`;

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    header.nav { background: transparent !important; border: 0 !important; }
    header.nav .nav__logo { display: inline-flex; align-items: center; gap: 8px; color: #fff !important; font-size: 12px; line-height: 1.1; font-weight: 600; } header.nav .nav__logo i { display: grid; place-items: center; width: 22px; height: 26px; border-radius: 4px; background: ${V}; color: #0E0E0E; font-style: normal; font-weight: 900; }
    header.nav .nav__links { display: none !important; } header.nav .nav__bar { width: 100% !important; max-width: none !important; padding: 14px 6% !important; } header.nav .nav__actions { margin-left: auto !important; } header.nav:not(.nav--sur-photo) { background: rgb(14 14 14 / .92) !important; }
    header.nav .eo-go { display: inline-flex; align-items: center; gap: 8px; padding: 6px 6px 6px 14px; border-radius: 999px; background: ${V}; color: #0E0E0E; font-size: 10px; font-weight: 800; letter-spacing: .04em; text-decoration: none; } header.nav .eo-go i { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: #fff; font-style: normal; font-size: 8px; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><i>E</i>Écho<br>Studio</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#methode">Méthode</a></div></nav>
    <div class="nav__actions"><a class="eo-go" href="#resultats">COMMENCER <i>▶</i></a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero hero-immersif eo-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(500px, 50vw, 620px) !important; padding: 0 !important; color: #fff; background: #000 !important; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
    #hero h1 { position: absolute; left: 6%; top: 44%; margin: 0; font-family: Archivo, sans-serif; font-stretch: 125%; font-weight: 800; font-size: clamp(36px, 4.2vw, 58px); line-height: 1.04; letter-spacing: -.01em; text-transform: uppercase; color: #fff; } #hero h1 span { color: #BDBDBD; }
    #hero p { position: absolute; right: 6%; top: 52%; margin: 0; max-width: 170px; font-size: 12px; color: #fff; }
  </style>
  <img src="IMG_1" alt="">
  <h1>On a fait grandir<br>&nbsp;&nbsp;<span>des chaînes à 2 M€.</span><br>La vôtre est la suivante</h1>
  <p>Pour les pros prêts à dominer leur créneau</p>
</section>` },
  { id: "theme", html: `<section id="theme" class="section eo-theme" aria-label="Créneaux">
  <style>
    #theme { padding: 28px 0 !important; background: #0E0E0E !important; overflow: hidden; }
    #theme .eo-r { display: flex; gap: 60px; white-space: nowrap; font-size: 15px; color: #BDBDBD; animation: eo-defile 30s linear infinite; } @keyframes eo-defile { to { transform: translateX(-50%); } }
    @media (prefers-reduced-motion: reduce) { #theme .eo-r { animation: none; } }
  </style>
  <div class="eo-r" aria-hidden="true">${"<span>Immobilier</span><span>Éducation</span><span>Finance</span><span>Cuisine</span><span>Sport</span><span>Voyage</span><span>Tech</span>".repeat(4)}</div>
</section>` },
  { id: "methode", html: `<section id="methode" class="section eo-methode" aria-labelledby="methode-h">
  <style>
    #methode { padding: clamp(70px, 7vw, 100px) 24px !important; background: #0E0E0E !important; text-align: center; }
    .eo-h2 { margin: 0 auto; font-family: Archivo, sans-serif; font-stretch: 125%; font-weight: 800; font-size: clamp(24px, 2.4vw, 32px); line-height: 1.05; text-transform: uppercase; color: #fff; } .eo-h2 span { color: #9A9A9A; }
    #methode > p { margin: 16px auto 0; max-width: 400px; font-size: 11.5px; color: #BDBDBD; }
    #methode .eo-video { display: grid; place-items: center; max-width: 560px; height: 300px; margin: 30px auto 0; border-radius: 8px; background: #3A3A3A; } #methode .eo-video i { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; background: ${V}; color: #0E0E0E; font-style: normal; font-size: 20px; }
    #methode .eo-go { display: inline-flex; align-items: center; gap: 8px; margin-top: 30px; padding: 6px 6px 6px 16px; border-radius: 999px; background: ${V}; color: #0E0E0E; font-size: 10px; font-weight: 800; text-decoration: none; } #methode .eo-go i { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: #fff; font-style: normal; font-size: 8px; }
  </style>
  <h2 id="methode-h" class="eo-h2">Les données font grandir.<br>L'intuition, <span>non.</span></h2>
  <p>Nous avons généré des millions en comprenant ce que l'algorithme veut vraiment. Pas de devinettes, juste des méthodes qui rapportent.</p>
  <div class="eo-video" aria-label="Vidéo de présentation"><i>▶</i></div>
  <a class="eo-go" href="#resultats">COMMENCER <i>▶</i></a>
</section>` },
  { id: "services", html: `<section id="services" class="section eo-services" aria-labelledby="services-h">
  <style>
    #services { padding: clamp(40px, 4vw, 60px) 24px clamp(70px, 7vw, 100px) !important; background: #0E0E0E !important; text-align: center; }
    #services .eo-pile { position: relative; height: 230px; max-width: 760px; margin: 40px auto 0; text-align: left; }
    #services article { position: absolute; top: 0; height: 230px; padding: 16px; border-radius: 12px; overflow: hidden; font-family: Archivo, sans-serif; } #services h3 { margin: 0; font-stretch: 125%; font-weight: 800; font-size: 15px; line-height: 1.05; text-transform: uppercase; color: inherit; } #services article p { position: absolute; left: 16px; bottom: 16px; margin: 0; max-width: 260px; font-family: Inter, sans-serif; font-size: 9px; line-height: 1.4; }
    #services .s1 { left: 0; width: 220px; background: ${V}; color: #0E0E0E; } #services .s2 { left: 100px; width: 220px; background: #EDEDED; color: #0E0E0E; } #services .s3 { left: 200px; width: 220px; background: #1E1E1E; color: #fff; } #services .s4 { left: 300px; right: 0; background: #000; color: #fff; }
    #services .s4 img { position: absolute; right: 30px; top: 20px; width: 110px; }
  </style>
  <h2 id="services-h" class="eo-h2">Stratégie, production, <span>croissance</span><br>— on s'occupe de tout.</h2>
  <div class="eo-pile">
    <article class="s1"><h3>Stratégie<br>et audit<br>de chaîne</h3><p>Un audit complet pour savoir ce qui marche.</p></article>
    <article class="s2"><h3>Contenu,<br>production<br>et réglages</h3><p>Miniatures, titres et montage.</p></article>
    <article class="s3"><h3>Création<br>et production<br>complètes</h3><p>On gère vos vidéos de A à Z.</p></article>
    <article class="s4"><h3>Stratégie<br>multi-<br>chaînes</h3><img src="IMG_2" alt=""><p>Prêt à aller au-delà d'une chaîne ? On vous aide à construire un réseau de chaînes qui multiplie votre audience, vos revenus et votre place sur le marché.</p></article>
  </div>
</section>` },
  { id: "resultats", html: `<footer class="footer closing hero-immersif eo-resultats" id="resultats" aria-labelledby="resultats-h">
  <style>
    #resultats { padding: clamp(60px, 6vw, 80px) 24px 26px !important; background: radial-gradient(circle at 30% 40%, rgb(182 255 59 / .06) 0, transparent 40%), #0E0E0E !important; }
    #resultats .eo-in { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; max-width: 760px; margin: 0 auto; }
    #resultats h2 { margin: 0; font-family: Archivo, sans-serif; font-stretch: 125%; font-weight: 800; font-size: 21px; line-height: 1.05; text-transform: uppercase; color: #fff; }
    #resultats article { border-radius: 8px; overflow: hidden; } #resultats .eo-g { position: relative; height: 130px; padding: 12px; background: linear-gradient(180deg, #000, #1F2A0A); } #resultats article h3 { margin: 0; max-width: 60%; font-family: Archivo, sans-serif; font-stretch: 125%; font-weight: 800; font-size: 14px; line-height: 1.05; text-transform: uppercase; color: #fff; }
    #resultats dl { position: absolute; right: 12px; top: 10px; margin: 0; text-align: right; } #resultats dl dd { margin: 0; font-family: Archivo, sans-serif; font-weight: 800; font-size: 13px; color: #fff; } #resultats dl dt { font-size: 6px; color: #BDBDBD; margin-bottom: 4px; }
    #resultats svg { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 60%; }
    #resultats .eo-n { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #EDEDED; color: #0E0E0E; } #resultats .eo-n b { font-family: Archivo, sans-serif; font-stretch: 125%; font-weight: 800; font-size: 34px; } #resultats .eo-n span { font-size: 8px; }
    #resultats .eo-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 760px; margin: 60px auto 0; padding-top: 16px; border-top: 1px solid #262626; font-size: 11px; color: #9A9A9A; }
    @media (max-width: 767px) { #resultats .eo-in { grid-template-columns: 1fr; } }
  </style>
  <div class="eo-in">
    <div><h2 id="resultats-h">Voilà à quoi<br>ressemble<br>la croissance</h2><div style="margin-top:40px">${cas("Chaîne immobilier", "150K", "abonnés en 8 mois", [["780 K€", "revenus"], ["45M", "vues"], ["20K", "abonnés"]])}</div></div>
    <div>${cas("Créatrice éducation", "500K", "abonnés en 12 mois", [["780 K€", "revenus"], ["20K", "abonnés"], ["45M", "vues"]])}<div style="margin-top:14px">${cas("Réseau de chaînes", "1→5", "chaînes en 18 mois", [["20M", "vues"], ["18", "mois"]])}</div></div>
  </div>
  <div class="eo-pied"><span>© Écho Studio · modèle de la bibliothèque Bingoo!</span><span>bonjour@echo-studio.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, theme, methode, services, resultats"];
