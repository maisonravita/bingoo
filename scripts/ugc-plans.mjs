// Vidéos UGC : quels plans du script montrent un vrai écran du SaaS, et à quel moment de la vidéo.
// Partagé par le montage (scripts/ugc-montage.mjs) et ses tests (tests/ugc-plans.mjs).

const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** « 11-21 s » → [11, 21] */
export function bornes(temps) {
  const m = String(temps ?? "").match(/(\d+(?:[.,]\d+)?)\s*[-–à]\s*(\d+(?:[.,]\d+)?)/);
  return m ? [Number(m[1].replace(",", ".")), Number(m[2].replace(",", "."))] : null;
}

/**
 * Pour chaque plan qui nomme un écran du SaaS (titre exact, ou « l'écran » + le nom du SaaS), le segment de la vidéo
 * à recouvrir et l'écran à montrer. Les temps du script sont recalés sur la durée réelle de la vidéo rendue.
 */
export function segmentsEcrans(plans, spec, duree) {
  const ecrans = (spec?.ecrans ?? []).filter((e) => e?.id && e?.titre && !e.public);
  if (!ecrans.length || !Array.isArray(plans) || !plans.length) return [];
  const fin = Math.max(...plans.map((p) => bornes(p?.temps)?.[1] ?? 0));
  const k = fin > 0 && duree > 0 ? duree / fin : 1;
  const nomSaas = norm(spec?.nom);
  const out = [];
  for (const p of plans) {
    const b = bornes(p?.temps); if (!b) continue;
    const quoi = norm(p?.a_montrer);
    // Le titre le plus long qui apparaît (« Brouillon de réponse » avant « Réponse »)
    let e = [...ecrans].sort((x, y) => y.titre.length - x.titre.length).find((x) => norm(x.titre).length >= 4 && quoi.includes(norm(x.titre)));
    // Sans titre : seulement « l'écran de <nom> » ou un enregistrement d'écran (pas « le haut de l'écran », ni un texte à l'écran)
    if (!e && nomSaas && (quoi.includes(`ecran de ${nomSaas}`) || quoi.includes(`ecran d ${nomSaas}`) || (/enregistrement d (l )?ecran/.test(quoi) && quoi.includes(nomSaas)))) e = ecrans[0];
    if (!e) continue;
    const debut = Math.max(0, b[0] * k), finSeg = Math.min(duree || Infinity, b[1] * k);
    if (finSeg - debut >= 1) out.push({ debut: Math.round(debut * 10) / 10, fin: Math.round(finSeg * 10) / 10, ecran: e.id, titre: e.titre });
  }
  return out;
}
