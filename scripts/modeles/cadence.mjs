// Modèle « Cadence » (29 nov. 2026) : maquette de coach sportif de Jean (photo d'un cours collectif avec titre en capitales
// larges, bouton clair ; photo d'entraînement et bloc noir ; bande grège centrée ; mot géant blanc défilant ; trois
// services en cartes ; coach en noir avec photo). Textes originaux, aucune marque reprise.
import { nav as barre, pied } from "./_kit.mjs";
export const nom = "Cadence";
export const slugBase = "cadence";
export const metier = "Coach sportif et nutrition";
const N = "#0D0D0D", G = "#DDD8D1", T = "'Archivo', sans-serif";
export const design = {
  mode: "light", style: "Noir et grège", source: "bibliotheque",
  polices: { titres: "Archivo", texte: "Archivo" },
  couleurs: { background: "#FFFFFF", foreground: N, primary: N, on_primary: "#FFFFFF", card: "#F3F3F1", muted: G, border: "#D2CCC4", muted_foreground: "#55524C", accent: "#BFAF9C", secondary: G, ring: N, on_accent: N },
};
const P = "fitness photography, natural light, energetic, high detail, no text, no logo, no brand on clothing, no watermark";
export const images = [
  { id: "IMG_1", pour: "hero", taille: { width: 1920, height: 1000 }, prompt: `A group yoga and fitness class of women in warrior pose in a bright studio with large windows and plants, ${P}.` },
  { id: "IMG_2", pour: "plans", taille: "landscape_4_3", prompt: `A determined woman training with battle ropes in an industrial gym with large windows, ${P}.` },
  { id: "IMG_3", pour: "services", taille: "landscape_4_3", prompt: `A smiling woman in sportswear holding a green smoothie at a bright kitchen table, ${P}.` },
  { id: "IMG_4", pour: "services", taille: "landscape_4_3", prompt: `A woman lifting a barbell in a deadlift in an industrial gym, ${P}.` },
  { id: "IMG_5", pour: "services", taille: "landscape_4_3", prompt: `A woman sitting cross-legged on a mat following an online class on a laptop in a bright living room, ${P}.` },
  { id: "IMG_6", pour: "coach", taille: "portrait_4_3", prompt: `A fit woman coach in black sportswear doing a dynamic lunge outdoors against a concrete wall, ${P}.` },
];
export const nav = [{ mot: "Accueil", ancre: "hero" }, { mot: "Coaching", ancre: "plans" }, { mot: "Services", ancre: "services" }, { mot: "Contact", ancre: "contact" }];
export const sections = [
  barre({ fonts: "family=Archivo:wdth,wght@62..125,400;125,800", surPhoto: true, texte: "#fff", police: T, taille: 10.5, majuscules: true,
    logo: `<span style="font-family:${T};font-stretch:125%;font-weight:800;font-size:18px;line-height:1">CADENCE<br><span style="font-size:8px;letter-spacing:.24em;font-weight:400">SANTÉ + SPORT</span></span>`,
    liens: [["Accueil", "hero"], ["Coaching", "plans"], ["Services", "services"]], bouton: ["Contact", "contact"],
    boutonStyle: `padding: 10px 16px; border-radius: 3px; background: ${G}; color: ${N}; font-size: 10px; font-weight: 800; text-transform: uppercase; text-decoration: none;` }),
  { id: "hero", html: `<section id="hero" class="hero hero-immersif ca-hero">
  <style>
    #hero { position: relative; overflow: hidden; isolation: isolate; min-height: 0 !important; height: clamp(460px, 46vw, 620px) !important; padding: 0 24px !important; display: grid; place-items: center; text-align: center; }
    #hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; } #hero::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(0 0 0 / .32); }
    #hero h1 { margin: 0; max-width: 820px; font-family: ${T}; font-stretch: 125%; font-weight: 800; font-size: clamp(30px, 4vw, 56px); line-height: 1.05; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #hero a { display: inline-block; margin-top: 30px; padding: 12px 24px; border-radius: 3px; background: ${G}; color: ${N} !important; font-size: 11px; font-weight: 800; text-transform: uppercase; text-decoration: none; }
  </style>
  <img src="IMG_1" alt="Un cours collectif en posture du guerrier">
  <div><h1>Coaching sport et santé pour les gens pressés</h1><a href="#contact">Réserver</a></div>
</section>` },
  { id: "plans", html: `<section id="plans" class="section s-recit ca-pl" aria-labelledby="pl-h">
  <style>
    #plans { padding: 0 !important; background: ${N} !important; color: #fff; } #plans .ca-g { display: grid; grid-template-columns: 1fr 1fr; } #plans img { width: 100%; height: 100%; min-height: 400px; object-fit: cover; }
    #plans .ca-t { display: flex; flex-direction: column; justify-content: center; padding: clamp(40px, 6vw, 80px); } #plans small { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #plans h2 { margin: 12px 0 0; font-family: ${T}; font-stretch: 125%; font-weight: 800; font-size: clamp(26px, 2.8vw, 38px); line-height: 1.05; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; } #plans h2 span { color: ${G} !important; -webkit-text-fill-color: ${G}; }
    #plans p { margin: 16px 0 0; max-width: 440px; font-size: 13px; line-height: 1.6; color: #fff !important; -webkit-text-fill-color: #fff; } #plans a { align-self: flex-start; margin-top: 24px; padding: 11px 20px; border-radius: 3px; background: ${G}; color: ${N} !important; font-size: 10.5px; font-weight: 800; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #plans .ca-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ca-g"><img src="IMG_2" alt="Une sportive à l'entraînement avec des cordes"><div class="ca-t"><small>Un coaching qui s'appuie sur la science</small><h2 id="pl-h"><span>Programmes</span> sport<br>et nutrition sur mesure</h2><p>Nos programmes s'adaptent à tous les niveaux et à tous les objectifs : perdre du poids, prendre du muscle, gagner en endurance ou simplement garder la forme. Votre coach vous guide à chaque étape.</p><a href="#services">En savoir plus</a></div></div>
</section>` },
  { id: "methode", html: `<section id="methode" class="section ca-me" aria-labelledby="me-h">
  <style>
    #methode { position: relative; overflow: hidden; padding: clamp(60px, 7vw, 90px) 24px 0 !important; background: ${G} !important; text-align: center; }
    #methode small { font-size: 10px; font-weight: 800; text-transform: uppercase; color: ${N}; } #methode h2 { margin: 12px auto 0; font-family: ${T}; font-stretch: 125%; font-weight: 800; font-size: clamp(26px, 2.8vw, 38px); line-height: 1.05; text-transform: uppercase; color: ${N}; } #methode h2 span { color: #fff; }
    #methode p { margin: 16px auto 0; max-width: 560px; font-size: 13px; line-height: 1.6; color: ${N}; } #methode a { display: inline-block; margin-top: 24px; padding: 11px 20px; border-radius: 3px; background: ${N}; color: #fff; font-size: 10.5px; font-weight: 800; text-transform: uppercase; text-decoration: none; }
    #methode .ca-mot { margin-top: 50px; white-space: nowrap; font-family: ${T}; font-stretch: 125%; font-weight: 800; font-size: clamp(60px, 10vw, 140px); line-height: .85; color: #fff; }
  </style>
  <small>Programmes personnalisés</small><h2 id="me-h"><span>Des méthodes</span> pensées<br>pour votre rythme</h2><p>Des séances adaptées à vos besoins et des conseils nutritionnels pour que votre corps ait ce qu'il lui faut pour avancer.</p><a href="#services">Nos services</a>
  <div class="ca-mot" aria-hidden="true">CADENCE · CADENCE</div>
</section>` },
  { id: "services", html: `<section id="services" class="section ca-se" aria-labelledby="se-h">
  <style>
    #services { padding: clamp(60px, 7vw, 90px) clamp(24px, 6vw, 80px) !important; background: #fff !important; }
    #services h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); } #services .ca-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
    #services article { background: #F3F3F1; text-align: center; padding-bottom: 22px; } #services img { width: 100%; aspect-ratio: 4 / 3.3; object-fit: cover; } #services h3 { margin: 18px 0 0; font-size: 15px; font-weight: 800; color: ${N}; }
    #services p { margin: 8px auto 0; max-width: 240px; font-size: 12px; line-height: 1.5; color: #55524C; } #services a { display: inline-block; margin-top: 14px; padding: 8px 14px; border-radius: 3px; background: ${N}; color: #fff; font-size: 9.5px; font-weight: 800; text-transform: uppercase; text-decoration: none; }
    @media (max-width: 767px) { #services .ca-g { grid-template-columns: 1fr; } }
  </style>
  <h2 id="se-h">Services</h2>
  <div class="ca-g">
    <article><img src="IMG_3" alt="Une sportive et son smoothie"><h3>Coaching nutrition</h3><p>Des repères simples et un plan alimentaire qui tient dans la vraie vie.</p><a href="#contact">En savoir plus</a></article>
    <article><img src="IMG_4" alt="Un soulevé de terre"><h3>Entraînement</h3><p>Des séances encadrées pour progresser sans se blesser.</p><a href="#contact">En savoir plus</a></article>
    <article><img src="IMG_5" alt="Un cours en ligne"><h3>Cours en ligne</h3><p>Suivez vos séances chez vous, à l'heure qui vous arrange.</p><a href="#contact">En savoir plus</a></article>
  </div>
</section>` },
  { id: "coach", html: `<section id="coach" class="section s-recit ca-co" aria-labelledby="co-h">
  <style>
    #coach { padding: 0 !important; background: ${N} !important; color: #fff; } #coach .ca-g { display: grid; grid-template-columns: 1.1fr 1fr; } #coach img { width: 100%; height: 100%; min-height: 380px; object-fit: cover; }
    #coach .ca-t { display: flex; flex-direction: column; justify-content: center; padding: clamp(40px, 6vw, 80px); } #coach small { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; }
    #coach h2 { margin: 12px 0 0; font-family: ${T}; font-stretch: 125%; font-weight: 800; font-size: clamp(26px, 2.8vw, 38px); line-height: 1.05; text-transform: uppercase; color: #fff !important; -webkit-text-fill-color: #fff; } #coach h2 span { color: ${G} !important; -webkit-text-fill-color: ${G}; }
    #coach p { margin: 16px 0 0; max-width: 420px; font-size: 13px; line-height: 1.6; color: #fff !important; -webkit-text-fill-color: #fff; }
    @media (max-width: 767px) { #coach .ca-g { grid-template-columns: 1fr; } }
  </style>
  <div class="ca-g"><div class="ca-t"><small>Votre coach</small><h2 id="co-h"><span>Coach</span> santé<br>et sport diplômée</h2><p>Un accompagnement attentif, des séances qui ont du sens et des objectifs atteignables, à votre rythme.</p></div><img src="IMG_6" alt="Une coach en fente dynamique"></div>
</section>` },
  pied({ nom: "Cadence", titre: "Prête à commencer ?", texte: "Réservez un premier échange gratuit pour faire le point sur vos objectifs.", bouton: "Réserver", email: "bonjour@cadence-coach.fr", fond: G, couleur: N, police: T,
    boutonStyle: "padding: 12px 24px; border-radius: 3px; background: #0D0D0D; color: #fff; font-size: 11px; font-weight: 800; text-transform: uppercase;", extraCss: "#contact h2 { font-stretch: 125%; font-weight: 800; text-transform: uppercase; }" }),
];
export const journal = ["Plan : hero, plans, methode, services, coach, contact"];
