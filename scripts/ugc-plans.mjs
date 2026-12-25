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
  const ecrans = (spec?.ecrans ?? []).filter((e) => e?.id && e?.titre && (!e.public || /EspacePrive/.test(e.code ?? ""))); // la page que le client ouvre par son lien se montre aussi
  if (!ecrans.length || !Array.isArray(plans) || !plans.length) return [];
  const fin = Math.max(...plans.map((p) => bornes(p?.temps)?.[1] ?? 0));
  const k = fin > 0 && duree > 0 ? duree / fin : 1;
  const nomSaas = norm(spec?.nom);
  const out = [];
  for (const p of plans) {
    const b = bornes(p?.temps); if (!b) continue;
    const quoi = norm(String(p?.a_montrer ?? "").replace(/texte (à|a) l['’]écran\s*:?\s*«[^»]*»/gi, "")); // une phrase affichée n'est pas un écran
    // Les écrans nommés, dans l'ordre où le plan les cite ; un titre contenu dans un autre (« Réponse » dans « Brouillon de réponse ») ne compte pas
    const vus = [...ecrans].sort((x, y) => y.titre.length - x.titre.length).reduce((l, x) => { const t = norm(x.titre), i = t.length >= 4 ? quoi.indexOf(t) : -1; return i < 0 || l.some((y) => i >= y.i && i < y.i + y.n) ? l : [...l, { x, i, n: t.length }]; }, []).sort((a, b) => a.i - b.i).slice(0, 2).map((y) => y.x);
    // Sans titre : seulement « l'écran de <nom> » ou un enregistrement d'écran (pas « le haut de l'écran », ni un texte à l'écran)
    if (!vus.length && nomSaas && (quoi.includes(`ecran de ${nomSaas}`) || quoi.includes(`ecran d ${nomSaas}`) || (/enregistrement d (l )?ecran/.test(quoi) && quoi.includes(nomSaas)))) vus.push(ecrans.find((e) => !e.public) ?? ecrans[0]);
    if (!vus.length) continue;
    const debut = Math.max(0, b[0] * k), finSeg = Math.min(duree || Infinity, b[1] * k), part = (finSeg - debut) / vus.length;
    if (finSeg - debut >= 1) vus.forEach((e, n) => out.push({ debut: Math.round((debut + n * part) * 10) / 10, fin: Math.round((debut + (n + 1) * part) * 10) / 10, ecran: e.id, titre: e.titre }));
  }
  return out;
}

// ---- Sous-titres et calage sur la voix (25 déc. 2026). HeyGen ne donne pas l'heure des mots : elle se déduit du temps vraiment parlé, silences exclus.
const poids = (t) => [...String(t)].reduce((n, c) => n + (/[\p{L}]/u.test(c) ? 1 : /\d/.test(c) ? 3 : /[.!?…:]/.test(c) ? 0.6 : 0.35), 0);
/** Intervalles parlés, à partir de la sortie « silencedetect » de ffmpeg. */
export function parole(journal, duree) {
  const d = [...String(journal).matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, +m[1])), f = [...String(journal).matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]), out = []; let t = 0;
  d.forEach((s, i) => { if (s - t > 0.05) out.push([t, s]); t = f[i] ?? duree; }); if (duree - t > 0.05) out.push([t, duree]); return out.length ? out : [[0, duree]];
}
/** Position dans le texte (0 à 1) → seconde dans la vidéo. */
export const horloge = (voix) => { const total = voix.reduce((n, [a, b]) => n + b - a, 0); return (x) => { let r = Math.min(1, Math.max(0, x)) * total; for (const [a, b] of voix) { if (r <= b - a) return a + r; r -= b - a; } return voix.at(-1)[1]; }; };
/** Le texte parlé en morceaux de deux à cinq mots, coupés à la ponctuation, avec leur début et leur fin. */
export function sousTitres(texte, voix) {
  const mots = String(texte ?? "").replace(/\s+([!?;:»])/g, "\u00a0$1").replace(/«\s+/g, "«\u00a0").trim().split(/\s+/).filter(Boolean), total = poids(mots.join(" ")) || 1, a = horloge(voix), out = []; let ligne = [], lu = 0, debut = 0;
  const poser = () => { if (!ligne.length) return; out.push({ texte: ligne.join(" "), debut: a(debut / total), fin: a(lu / total) }); ligne = []; debut = lu; };
  mots.forEach((m, i) => { const long = [...ligne, m].join(" ").length; if (ligne.length && long > 26) poser(); ligne.push(m); lu += poids(m) + 0.35; if (/[.!?…;:]$/.test(m) || (/,$/.test(m) && ligne.length > 1) || (ligne.length >= 5 && i < mots.length - 2)) poser(); }); poser();
  return out.map((x, i) => ({ texte: x.texte, debut: Math.round(x.debut * 100) / 100, fin: Math.round(Math.max(x.debut + 0.35, out[i + 1] ? Math.min(out[i + 1].debut, x.fin + 0.4) : x.fin + 0.3) * 100) / 100 }));
}
/** Les segments d'écran calés sur ce qui est dit pendant chaque plan, plus sûrs que les temps annoncés par le script. */
export function calerSegments(plans, spec, duree, voix) {
  const segs = segmentsEcrans(plans, spec, duree), dits = (plans ?? []).map((p) => poids(p?.a_dire ?? "")); if (!segs.length || dits.some((n) => !n)) return segs;
  const total = dits.reduce((a, b) => a + b, 0), a = horloge(voix); let n = 0; const temps = plans.map((p, i) => { const d = n / total; n += dits[i]; return { vus: segmentsEcrans([{ ...p, temps: "0-10 s" }], spec, 10), dit: p?.a_dire ?? "", debut: a(d), fin: a(n / total) }; });
  const r = (v) => Math.round(v * 100) / 100; return temps.filter((x) => x.fin - x.debut >= 0.8).flatMap((x) => x.vus.map((v, i) => { const p = (x.fin - x.debut) / x.vus.length; return { debut: r(x.debut + i * p), fin: r(x.debut + (i + 1) * p), ecran: v.ecran, titre: v.titre, dit: x.dit }; }));
}

/** L'onglet ou le filtre dont la voix parle en dernier (« la facture d'acompte est prête » → Factures) ; -1 : aucun, l'écran reste tel qu'il s'ouvre. */
export function ongletDit(libelles, dit) {
  const t = norm(dit); let ou = -1, i = -1;
  libelles.forEach((l, k) => { const r = norm(l).replace(/ \d+$/, "").replace(/s$/, ""), j = r.length >= 5 && !r.includes(" ") ? t.lastIndexOf(r) : -1; if (j > i) { i = j; ou = k; } });
  return ou;
}
