// Relevé du DÉROULÉ d'une page d'accueil (ordre et rôle des sections), exécuté dans la page par Décortiquer.
// On ne garde aucun texte : seulement le type de chaque section, son nombre d'éléments, ses colonnes, la place du visuel
// et la couleur du fond. Une structure de page ne se protège pas ; les textes et le design restent à leur éditeur.
(() => {
  const H = window.innerHeight || 800;
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.height > 120 && r.width > 300; };
  // Les blocs de premier niveau. 1) les <section> les plus externes ; 2) sinon (pages faites de <div>), le conteneur
  // qui a le plus d'enfants directs larges et hauts : c'est lui qui empile les sections de la page.
  const W = window.innerWidth || 1280;
  const large = (el) => { const r = el.getBoundingClientRect(); return r.height > 120 && r.width > W * 0.6; };
  let blocs = [...document.querySelectorAll("section, [class*='section'], [data-section]")].filter(large);
  blocs = blocs.filter((b) => !blocs.some((o) => o !== b && o.contains(b)));
  // Des sections empilées, pas les diapositives d'un carrousel (même hauteur de départ)
  const empilees = (xs) => { const vus = new Set(); return xs.filter((x) => { const t = Math.round(x.getBoundingClientRect().top / 20); if (vus.has(t)) return false; vus.add(t); return true; }); };
  let meilleur = null, n = 0;
  for (const c of document.body.querySelectorAll("*")) {
    if (c.children.length < 3) continue;
    const k = empilees([...c.children].filter(large)).length;
    if (k > n) { n = k; meilleur = c; }
  }
  if (meilleur && empilees([...meilleur.children].filter(large)).length > blocs.length + 1) blocs = empilees([...meilleur.children].filter(large));
  // On saute l'en-tête de navigation et le pied de page
  blocs = blocs.filter((b) => !b.matches("header, nav, footer") && !b.querySelector(":scope > nav") && !/footer|navbar/i.test(String(b.className)));
  blocs.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  const lum = (el) => {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const brut = getComputedStyle(e).backgroundColor, c = brut.match(/[\d.]+/g);
      if (!c) continue;
      if (/^okl(ch|ab)/.test(brut)) { const a = brut.includes("/") ? Number(brut.split("/")[1].match(/[\d.]+/)) : 1; if (a > 0.5) return Number(c[0]) > 1 ? Number(c[0]) / 100 : Number(c[0]); continue; }
      if (c.length < 4 || Number(c[3]) > 0.5) { const [r, g, b] = c.map(Number); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
    }
    return 1;
  };
  const typeDe = (el, i, n) => {
    const t = (el.innerText || "").toLowerCase();
    const h = el.querySelector("h1,h2,h3"), titre = (h?.innerText || "").toLowerCase();
    if (i === 0 || (i === 1 && el.querySelector("h1"))) return "hero";
    if (i === n - 1 && el.querySelector("a,button") && t.length < 500) return "cta";
    const questions = [...el.querySelectorAll("details summary, button[aria-expanded], h3, h4")].filter((q) => /\?\s*$/.test(q.innerText || "")).length;
    if (questions >= 3 || /faq|questions? fr[ée]quentes|frequently asked/.test(titre)) return "faq";
    const prix = (t.match(/[€$£]\s?\d|\d\s?[€$£]|\/\s?(mo|mois|month)\b/g) || []).length;
    if ((prix >= 2 && /prix|tarif|pricing|plans?\b|abonnement|offres?\b/.test(titre)) || prix >= 4) return "tarifs";
    if (el.querySelectorAll("blockquote, [class*='testimonial']").length >= 1 || [...el.querySelectorAll("[class]")].some((x) => /(^|[\s_-])(reviews?|avis)([\s_-]|$)/i.test(String(x.className))) || /t[ée]moignage|testimonial|what (our )?(customers|users) say|ils nous font confiance|avis/.test(titre)) return "temoignages";
    if (el.querySelectorAll("img").length >= 5 && t.length < 300) return /int[ée]gr|connect/.test(titre) ? "integrations" : "logos";
    if (/int[ée]gration|integrat|connect(e|s)? (with|avec)|works with|apps you|outils que vous/.test(titre)) return "integrations";
    if (/[ée]tape|step|how it works|comment [çc]a marche|en \d (minutes|clics|étapes)|get started in/.test(titre)) return "etapes";
    if (/pour (les|qui|vous)|for (teams|everyone|every|creators|businesses)|use cases?|cas d.usage|built for|made for|con[çc]u pour/.test(titre)) return "cas_usage";
    if (/\bvs\b|versus|compar|avant|before|instead of|sans .* avec|ce qui change/.test(titre)) return "comparaison";
    if (/probl|tired of|marre|perdez|waste|stop /.test(titre)) return "probleme";
    if ((t.match(/\d+[\d\s,.]*\s?(%|k\b|m\b|\+|x\b)/g) || []).length >= 3 && t.length < 600) return "chiffres";
    if (el.querySelector("form input[type=email]") || ((grille(el).n_items ?? 0) < 3 && el.querySelectorAll("a,button").length <= 2 && t.length < 300)) return "cta";
    if (el.querySelector("video, iframe[src*='youtube'], iframe[src*='vimeo']")) return "video";
    return "fonctions";
  };
  // Nombre d'éléments répétés (cartes) et nombre de colonnes de la grille qui les porte
  const grille = (el) => {
    let best = null;
    for (const c of el.querySelectorAll("*")) {
      const k = [...c.children].filter((x) => x.getBoundingClientRect().height > 40);
      if (k.length >= 2 && k.length <= 12 && (!best || k.length > best.length)) best = k;
    }
    if (!best) return {};
    const tops = new Set(best.map((x) => Math.round(x.getBoundingClientRect().top / 10)));
    return { n_items: best.length, colonnes: Math.max(1, Math.round(best.length / Math.max(1, tops.size))) };
  };
  const media = (el) => {
    const img = [...el.querySelectorAll("img, video, picture, svg")].filter((x) => x.getBoundingClientRect().width > 200)[0];
    if (!img) return null;
    const r = img.getBoundingClientRect(), mid = (el.getBoundingClientRect().left + el.getBoundingClientRect().right) / 2;
    return r.left > mid - 40 ? "droite" : r.right < mid + 40 ? "gauche" : "dessous";
  };
  return blocs.slice(0, 16).map((el, i) => {
    const type = typeDe(el, i, Math.min(16, blocs.length)), g = grille(el), l = lum(el);
    return { type, ...(g.n_items && type !== "hero" ? g : {}), ...(media(el) ? { media: media(el) } : {}), fond: l < 0.35 ? "sombre" : l < 0.85 ? "couleur" : "clair", hauteur: Math.round(el.getBoundingClientRect().height / H * 10) / 10 };
  });
})()
