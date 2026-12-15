// Modèle « Cap » (28 nov. 2026) : design repris d'une maquette de fintech mobile (fond rayé très clair, menu noir en pilule
// avec bouton fluo, pastille, titre centré, deux boutons fluo et violet, téléphone avec histogramme entouré de cartes
// flottantes, rangée de clients, section texte + téléphone). Couleurs changées (corail et bleu marine au lieu du jaune
// fluo et du violet), textes originaux, clients inventés.
export const nom = "Cap";
export const slugBase = "cap";
export const metier = "Application de finances";
export const design = {
  mode: "light", style: "Corail et marine", source: "bibliotheque",
  polices: { titres: "Manrope", texte: "Manrope" },
  couleurs: { background: "#F4F4F6", foreground: "#111216", primary: "#FF6B57", on_primary: "#1A0703", card: "#FFFFFF", muted: "#ECECEF", border: "#E1E1E6", muted_foreground: "#5E6070", accent: "#1F3A8A", secondary: "#ECECEF", ring: "#FF6B57", on_accent: "#FFFFFF" },
};
const C = "#FF6B57", M = "#1F3A8A";
const tel = (corps, st = "") => `<div class="cp-tel" style="${st}"><div class="cp-ilot"></div><div class="cp-etat"><span>9:41</span><span>●●● ▮</span></div>${corps}</div>`;
export const images = [];
export const nav = [{ mot: "À propos", ancre: "envoi" }, { mot: "Services", ancre: "envoi" }, { mot: "Tarifs", ancre: "contact" }, { mot: "Contact", ancre: "contact" }];
const vign = (v, p, s) => `<div class="cp-v" style="${s}"><small>Revenus <i>€</i></small><b>${v}</b>${p ? `<em>↑ ${p}</em>` : ""}</div>`;

export const sections = [
  { id: "nav", html: `<header class="nav">
  <style>
    header.nav { top: 16px !important; left: 50% !important; right: auto !important; transform: translateX(-50%); width: min(860px, calc(100% - 32px)) !important; background: #111216 !important; border: 0 !important; border-radius: 999px; }
    header.nav { padding: 0 !important; height: auto !important; min-height: 0 !important; } header.nav .nav__bar { max-width: none !important; width: 100% !important; margin: 0 !important; padding: 5px 5px 5px 18px !important; min-height: 0 !important; height: auto !important; }
    header.nav .nav__logo { display: inline-flex; gap: 8px; align-items: center; color: #fff !important; font-size: 14px; font-weight: 600; } header.nav .nav__logo i { color: ${C}; font-style: normal; font-size: 18px; }
    header.nav .nav__links { justify-content: center; } header.nav .nav__link { color: #fff !important; font-size: 11.5px; }
    header.nav .cp-go { padding: 9px 18px; border-radius: 999px; background: ${C}; color: #1A0703; font-size: 11.5px; font-weight: 600; text-decoration: none; }
  </style>
  <div class="wrap nav__bar">
    <a class="nav__logo" href="#hero"><i aria-hidden="true">✲</i>Cap</a>
    <nav class="nav__links" aria-label="Principal"><div class="nav__item"><a class="nav__link" href="#envoi">À propos</a></div><div class="nav__item"><a class="nav__link" href="#envoi">Services</a></div><div class="nav__item"><a class="nav__link" href="#contact">Tarifs</a></div><div class="nav__item"><a class="nav__link" href="#contact">Contact</a></div></nav>
    <div class="nav__actions"><a class="cp-go" href="#contact">Télécharger l'appli</a></div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>` },
  { id: "hero", html: `<section id="hero" class="hero cp-hero">
  <style>
    .cp-tel { position: relative; width: 250px; height: 460px; padding: 12px 14px 0; border-radius: 36px; border: 6px solid #1A1B20; background: #fff; box-shadow: 0 30px 60px -20px rgb(0 0 0 / .3); text-align: left; overflow: hidden; color: #111216; }
    .cp-ilot { width: 70px; height: 18px; margin: 0 auto; border-radius: 999px; background: #111216; } .cp-etat { position: absolute; left: 22px; right: 22px; top: 14px; display: flex; justify-content: space-between; font-size: 9px; font-weight: 600; }
    #hero { min-height: 0 !important; padding: clamp(120px, 11vw, 140px) 24px 0 !important; text-align: center; background: repeating-linear-gradient(90deg, #F4F4F6 0 46px, #EFEFF2 46px 47px) !important; overflow: hidden; }
    #hero .cp-pas { display: inline-flex; gap: 8px; padding: 6px 12px; border-radius: 999px; background: #fff; font-size: 10.5px; color: #111216; }
    #hero h1 { margin: 18px auto 0; max-width: 16ch; font-weight: 600; font-size: clamp(34px, 3.4vw, 46px); line-height: 1.15; letter-spacing: -.02em; color: #111216 !important; -webkit-text-fill-color: #111216; }
    #hero > p { margin: 16px auto 0; max-width: 360px; font-size: 12px; color: #2A2B33 !important; -webkit-text-fill-color: #2A2B33; }
    #hero .cp-act { display: flex; justify-content: center; gap: 10px; margin-top: 22px; } #hero .cp-act a { padding: 11px 22px; border-radius: 999px; font-size: 12px; font-weight: 600; text-decoration: none; } #hero .cp-act a:first-child { background: ${C}; color: #1A0703 !important; } #hero .cp-act a:last-child { background: ${M}; color: #fff !important; }
    #hero .cp-sc { position: relative; max-width: 640px; height: 300px; margin: 40px auto 0; } #hero .cp-sc .cp-tel { position: absolute; left: 50%; top: 0; transform: translateX(-50%); }
    #hero .cp-tel h4 { margin: 18px 0 10px; text-align: center; font-size: 12px; font-weight: 600; } #hero .cp-tab { display: flex; gap: 4px; } #hero .cp-tab span { flex: 1; padding: 5px 0; border-radius: 999px; background: #F0F0F3; text-align: center; font-size: 9px; } #hero .cp-tab span.on { background: ${M}; color: #fff; }
    #hero .cp-h { display: flex; align-items: flex-end; gap: 8px; height: 130px; margin-top: 18px; } #hero .cp-h i { flex: 1; border-radius: 4px 4px 0 0; background: #E9E9EE; } #hero .cp-h i.on { background: ${M}; position: relative; } #hero .cp-h i.on::before { content: "3 240 €"; position: absolute; left: 50%; top: -24px; transform: translateX(-50%); padding: 3px 6px; border-radius: 4px; background: ${M}; color: #fff; font-size: 8px; font-style: normal; white-space: nowrap; }
    .cp-v { position: absolute; z-index: 2; padding: 12px 14px; border-radius: 12px; background: #fff; box-shadow: 0 14px 30px -12px rgb(0 0 0 / .2); text-align: left; } .cp-v small { display: block; font-size: 9.5px; color: #5E6070; } .cp-v small i { font-style: normal; display: inline-grid; place-items: center; width: 12px; height: 12px; border-radius: 50%; border: 1px solid #5E6070; font-size: 7px; } .cp-v b { display: block; margin-top: 4px; font-size: 19px; } .cp-v em { display: inline-block; margin-top: 8px; font-style: normal; font-size: 9px; color: #5E6070; }
    #hero .cp-p { position: absolute; z-index: 2; padding: 6px 10px; border-radius: 10px; background: #fff; box-shadow: 0 10px 20px -10px rgb(0 0 0 / .2); font-size: 10px; } #hero .cp-p b { color: ${C}; }
    #hero .cp-av { position: absolute; z-index: 2; right: 0; top: 112px; display: flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 999px; background: #fff; font-size: 11px; font-weight: 600; } #hero .cp-av i { width: 18px; height: 18px; margin-left: -6px; border-radius: 50%; border: 2px solid #fff; }
    @media (max-width: 767px) { #hero .cp-v, #hero .cp-p, #hero .cp-av { display: none; } }
  </style>
  <span class="cp-pas">⛨ Finances futées, vie sereine</span>
  <h1>La finance réinventée pour un lendemain meilleur</h1>
  <p>Une appli qui simplifie vos opérations, avec des solutions nouvelles pour votre argent.</p>
  <div class="cp-act"><a href="#contact">Commencer</a><a href="#contact">Demander une démo</a></div>
  <div class="cp-sc" aria-hidden="true">
    ${tel(`<h4>‹ &nbsp; Statistiques &nbsp; ⋯</h4><div class="cp-tab"><span class="on">Jour</span><span>Semaine</span><span>Mois</span></div><div class="cp-h"><i style="height:55%"></i><i style="height:35%"></i><i class="on" style="height:45%"></i><i style="height:25%"></i><i style="height:60%"></i></div>`)}
    ${vign("234,98 K€", "234,45 %", "left:6%;top:70px;transform:rotate(-6deg)")}${vign("567,34 K€", "", "right:2%;top:12px")}
    <span class="cp-p" style="left:0;top:20px"><b>↑</b> 347,23 %</span>
    <span class="cp-av"><i style="background:#E8A07A"></i><i style="background:#7A9AE8"></i><i style="background:#8FD3A8"></i><span style="color:${C}">♥</span> 12k+</span>
  </div>
</section>` },
  { id: "clients", html: `<section id="clients" class="section cp-clients" aria-label="Clients">
  <style>
    #clients { padding: clamp(60px, 6vw, 80px) 24px !important; background: #fff !important; text-align: center; }
    #clients p { margin: 0 0 30px; font-size: 13px; color: #111216; } #clients .cp-r { display: flex; flex-wrap: wrap; justify-content: center; gap: 22px 46px; max-width: 760px; margin: 0 auto; font-size: 18px; font-weight: 600; color: #A8ACC0; }
  </style>
  <p>Plus de 5 500 entreprises nous font confiance</p>
  <div class="cp-r"><span>Ondine</span><span style="letter-spacing:.1em">MÉRIDIEN</span><span>▦ Carrés</span><span>✲ fil</span><span style="letter-spacing:.3em">SOLO</span><span>Navire ✳</span><span>◬ Alpes</span><span>⚑ Phare</span><span>◎ Orbe</span></div>
</section>` },
  { id: "envoi", html: `<section id="envoi" class="section cp-envoi" aria-labelledby="envoi-h">
  <style>
    #envoi { padding: clamp(60px, 6vw, 80px) 24px 0 !important; background: #fff !important; }
    #envoi .cp-g { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center; max-width: 900px; margin: 0 auto; }
    #envoi h2 { margin: 0; font-size: clamp(28px, 2.8vw, 36px); font-weight: 600; line-height: 1.2; color: #111216; } #envoi p { margin: 16px 0 0; max-width: 340px; font-size: 13px; line-height: 1.6; color: #5E6070; }
    #envoi ul { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 10px; font-size: 13px; } #envoi li::before { content: "● "; color: ${C}; }
    #envoi .cp-tel { margin: 0 auto; height: 340px; border-bottom: 0; border-radius: 36px 36px 0 0; } #envoi .cp-tel h4 { margin: 20px 0 0; font-size: 12px; } #envoi .cp-tel small { display: block; font-size: 10px; color: #5E6070; }
    #envoi .cp-sol { margin-top: 20px; padding: 14px; border-radius: 14px; background: ${M}; color: #fff; font-size: 10px; } #envoi .cp-sol b { display: block; margin-top: 6px; font-size: 22px; }
    @media (max-width: 767px) { #envoi .cp-g { grid-template-columns: 1fr; } }
  </style>
  <div class="cp-g">
    <div><h2 id="envoi-h">Envoyez votre argent en toute simplicité</h2><p>Avec des technologies de pointe, Cap rend la gestion de votre argent plus simple et adaptée à la vie d'aujourd'hui.</p><ul><li>Virements instantanés, sans frais cachés</li><li>Alertes à chaque dépense</li><li>Objectifs d'épargne automatiques</li></ul></div>
    ${tel(`<h4>Bonjour Camille<small>Bonne journée !</small></h4><div class="cp-sol">Solde total<b>12 480,50 €</b></div>`)}
  </div>
</section>` },
  { id: "contact", html: `<footer class="footer closing cp-contact" id="contact" aria-labelledby="contact-h">
  <style>
    #contact { padding: clamp(60px, 6vw, 80px) 24px 26px !important; text-align: center; background: #111216 !important; }
    #contact h2 { margin: 0 auto; font-size: clamp(28px, 2.8vw, 38px); font-weight: 600; color: #fff; } #contact .cp-act { display: flex; justify-content: center; gap: 10px; margin-top: 24px; } #contact .cp-act a { padding: 12px 22px; border-radius: 999px; font-size: 13px; font-weight: 600; text-decoration: none; } #contact .cp-act a:first-child { background: ${C}; color: #1A0703; } #contact .cp-act a:last-child { background: #fff; color: #111216; }
    #contact .cp-pied { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; max-width: 900px; margin: 60px auto 0; padding-top: 16px; border-top: 1px solid #2A2B33; font-size: 11.5px; color: #A8ACC0; }
  </style>
  <h2 id="contact-h">Prenez le cap de vos finances</h2><div class="cp-act"><a href="mailto:bonjour@cap-finance.fr">Télécharger l'appli</a><a href="mailto:bonjour@cap-finance.fr">Nous écrire</a></div>
  <div class="cp-pied"><span>© Cap · modèle de la bibliothèque Bingoo!</span><span>bonjour@cap-finance.fr</span></div>
</footer>` },
];
export const journal = ["Plan : hero, clients, envoi, contact"];
