// Les bibliothèques publicitaires publiques (Meta, TikTok, Google), ouvertes déjà filtrées sur un SaaS : les pubs qu'il
// diffuse en ce moment, sans API ni quota. Meta et TikTok cherchent par nom (TikTok : pubs diffusées en Europe),
// Google par nom de domaine.
export function liensBibliotheques({ nom, domaine } = {}) {
  const n = String(nom ?? "").trim(), d = String(domaine ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  const q = encodeURIComponent(n || d);
  const liens = [];
  if (q) liens.push({ id: "meta", nom: "Meta", detail: "Facebook et Instagram", url: `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${q}&search_type=keyword_unordered&media_type=all` });
  if (q) liens.push({ id: "tiktok", nom: "TikTok", detail: "Pubs diffusées en Europe", url: `https://library.tiktok.com/ads?region=all&adv_name=${q}&query_type=1&sort_type=last_shown_date,desc` });
  if (d) liens.push({ id: "google", nom: "Google", detail: "Recherche, YouTube, Display", url: `https://adstransparency.google.com/?region=anywhere&domain=${encodeURIComponent(d)}` });
  return liens;
}
