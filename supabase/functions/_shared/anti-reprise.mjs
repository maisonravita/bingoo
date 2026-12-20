// Contrôle anti-reprise (sans IA) : un texte qui reprend 6 mots d'affilée du site d'origine est refusé.
const mots = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
const N = 6;
export function empreintes(texte) {
  const m = mots(texte), set = new Set();
  for (let i = 0; i + N <= m.length; i++) set.add(m.slice(i, i + N).join(" "));
  return set;
}
/** Les textes qui reprennent au moins 6 mots d'affilée d'un texte du site d'origine. */
export function tropProches(textes, origine) {
  const ref = typeof origine === "string" ? empreintes(origine) : origine;
  if (!ref.size) return [];
  return textes.filter((t) => { const m = mots(t); for (let i = 0; i + N <= m.length; i++) if (ref.has(m.slice(i, i + N).join(" "))) return true; return false; });
}

