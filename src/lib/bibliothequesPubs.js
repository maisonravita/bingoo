// Les bibliothèques publicitaires publiques (Meta, TikTok, Google), ouvertes déjà filtrées sur un SaaS : les pubs qu'il
// diffuse en ce moment, sans API ni quota.
export function liensBibliotheques({ nom, domaine } = {}) {
  const n = String(nom ?? "").trim(), d = String(domaine ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  const q = encodeURIComponent(n || d);
  const liens = [];
  // Testé le 20 déc. 2026 : Google trouve les pubs par domaine (fiable). Meta ne sait chercher que par mot (le domaine
  // donne moins de bruit que le nom) : les résultats sont à trier. TikTok : pubs diffusées en Europe seulement.
  if (d) liens.push({ id: "google", nom: "Google", detail: "Recherche, YouTube, Display", url: `https://adstransparency.google.com/?region=anywhere&domain=${encodeURIComponent(d)}` });
  const qm = encodeURIComponent(d || n);
  if (qm) liens.push({ id: "meta", nom: "Meta", detail: "Recherche par mot : à trier", url: `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${qm}&search_type=keyword_unordered&media_type=all` });
  if (q) liens.push({ id: "tiktok", nom: "TikTok", detail: "Pubs diffusées en Europe", url: `https://library.tiktok.com/ads?region=all&adv_name=${q}&query_type=1&sort_type=last_shown_date,desc` });
  return liens;
}
