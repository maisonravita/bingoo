// Lecture des mesures d'une page (partagée par le robot d'audit et le banc créatif local)
// Mesures prises dans la page (aucune action, simple lecture du DOM et des compteurs du navigateur)
export const LIRE = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0; };
  const meta = (n) => document.querySelector(`meta[name="${n}" i]`)?.getAttribute("content")?.trim() || "";
  const liens = [...document.querySelectorAll("a[href]")];
  const href = (a) => a.getAttribute("href") || "";
  const ACTION = /appel|contact|réserv|reserv|devis|command|rendez|rdv|book|order|call|whatsapp|écrire|ecrire/i;
  const hauteur = innerHeight;
  const cta = [...liens, ...document.querySelectorAll("button")].some((e) => vis(e) && e.getBoundingClientRect().top < hauteur && (ACTION.test(e.textContent || "") || /^(tel:|mailto:)/i.test(href(e)) || /wa\.me|whatsapp/i.test(href(e))));
  const textes = [...document.querySelectorAll("p, li, span, a, td, label, small")].filter((e) => vis(e) && (e.textContent || "").trim().length > 3 && e.children.length === 0);
  const petits = textes.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).length;
  const cibles = [...liens, ...document.querySelectorAll("button")].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return (r.height < 32 || r.width < 32) && (e.textContent || "").trim().length > 0; }).length;
  const imgs = [...document.images].filter(vis);
  const lcp = (performance.getEntriesByType("largest-contentful-paint").at(-1)?.startTime) || (performance.getEntriesByName("first-contentful-paint")[0]?.startTime) || 0;
  const nav = performance.getEntriesByType("navigation")[0];
  const res = performance.getEntriesByType("resource");
  const poids = (nav?.transferSize || 0) + res.reduce((n, r) => n + (r.transferSize || 0), 0);
  const lourdes = res.filter((r) => r.initiatorType === "img" && r.transferSize > 400000).sort((a, b) => b.transferSize - a.transferSize).slice(0, 3).map((r) => ({ nom: r.name.split("/").pop().slice(0, 80), ko: Math.round(r.transferSize / 1024) }));
  const pied = (document.querySelector("footer")?.textContent || document.body?.innerText?.slice(-3000) || "");
  const an = (pied.match(/(?:©|copyright)\s*(?:\d{4}\s*[-–]\s*)?(20\d\d)/i) || [])[1];
  return {
    titre: document.title.trim().slice(0, 160), description: meta("description").slice(0, 300), genre: meta("bingoo-genre") || null, h1: document.querySelectorAll("h1").length, lang: document.documentElement.lang || "",
    viewport: !!meta("viewport"), largeur_contenu: document.documentElement.scrollWidth, largeur_ecran: document.documentElement.clientWidth,
    cta_visible: cta, petits_textes_pct: textes.length ? Math.round(petits / textes.length * 100) : 0, petites_cibles: cibles,
    images_sans_alt: imgs.filter((i) => !i.hasAttribute("alt")).length, images_lourdes: lourdes,
    contacts: { tel: liens.some((a) => /^tel:/i.test(href(a))), mail: liens.some((a) => /^mailto:/i.test(href(a))), formulaire: !!document.querySelector("form input, form textarea"), whatsapp: liens.some((a) => /wa\.me|whatsapp/i.test(href(a))) },
    annee_copyright: an ? Number(an) : null, lcp_ms: Math.round(lcp), load_ms: Math.round(nav ? nav.loadEventEnd - nav.startTime : 0), poids_ko: Math.round(poids / 1024), requetes: res.length + 1,
    internes: [...new Set(liens.map((a) => { try { const u = new URL(href(a), location.href); return u.origin === location.origin && !/\.(pdf|jpe?g|png|zip|docx?)$/i.test(u.pathname) ? u.origin + u.pathname : null; } catch { return null; } }).filter(Boolean))].slice(0, 25),
    bloque: /just a moment|verify you are human|vérifiez que vous êtes humain|captcha|access denied/i.test((document.title + " " + (document.body?.innerText || "").slice(0, 600))),
  };
};
