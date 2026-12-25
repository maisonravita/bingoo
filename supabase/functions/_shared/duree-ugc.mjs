// Vidéos UGC de 15 à 20 secondes (Jean, 24 déc. 2026). HeyGen facture à la seconde et la durée ne dépend que du texte dit :
// 1 531 caractères sur les 3 vidéos facturées en décembre, 84 secondes, soit 18 caractères par seconde.
export const SIGNES_PAR_SECONDE = 18, SECONDES_MAX = 20, SIGNES_MAX = 340;
const dit = (plans) => plans.map((p) => String(p?.a_dire ?? "").trim()).filter(Boolean).join(" ");
function couper(texte) {
  let t = ""; for (const p of texte.match(/[^.!?…]+[.!?…]+["»\s]*|[^.!?…]+$/g) ?? []) { if ((t + p).trim().length > SIGNES_MAX) break; t += p; }
  return t.trim() || texte.slice(0, SIGNES_MAX).replace(/\s+\S*$/, "").trim();
}
/** Un script trop long perd ses plans du milieu, du dernier au premier : l'accroche, le problème, le produit et l'appel à l'action restent. Les temps suivent le texte gardé. */
export function tenirDuree(script) {
  const texte = String(script?.texte_complet ?? "").trim();
  if (texte.length <= SIGNES_MAX) return script;
  let plans = Array.isArray(script.plans) ? [...script.plans] : [];
  while (plans.length > 3 && dit(plans).length > SIGNES_MAX) plans.splice(-2, 1);
  const court = dit(plans);
  if (!court || court.length > SIGNES_MAX) return { ...script, texte_complet: couper(texte) };
  let t = 0; plans = plans.map((p) => { const debut = Math.round(t); t += String(p?.a_dire ?? "").length / SIGNES_PAR_SECONDE; return { ...p, temps: `${debut}-${Math.max(debut + 1, Math.round(t))} s` }; });
  return { ...script, plans, texte_complet: court };
}

/** Un présentateur généré par IA qui dit « je » se fait passer pour un client : faux témoignage (Suie, 25 déc. 2026). Rend les phrases en cause. */
export const fauxTemoignage = (textes) => [...new Set((textes ?? []).filter(Boolean).flatMap((t) => String(t).split(/(?<=[.!?…])\s+/)).filter((p) => /(?<![\p{L}-])(?:je|moi|j['’]\p{L}+)(?!\p{L})/iu.test(p) || /(?:Madame|Monsieur|Mme) \p{Lu}/u.test(p)))];
export const mentionIA = (l) => { const t = String(l ?? "").trim(); return /IA\b/.test(t) ? t : `${t} Présentateur généré par IA.`.trim(); };
