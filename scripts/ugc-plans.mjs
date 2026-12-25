// Repères de temps d'une vidéo UGC (scripts/ugc-montage.mjs, tests/duree-ugc.mjs).
/** « 11-21 s » → [11, 21] */
export function bornes(temps) {
  const m = String(temps ?? "").match(/(\d+(?:[.,]\d+)?)\s*[-–à]\s*(\d+(?:[.,]\d+)?)/);
  return m ? [Number(m[1].replace(",", ".")), Number(m[2].replace(",", "."))] : null;
}

// ---- Sans transcription, l'heure des mots se déduit du temps vraiment parlé, silences exclus.
/** Intervalles parlés, à partir de la sortie « silencedetect » de ffmpeg. */
export function parole(journal, duree) {
  const d = [...String(journal).matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, +m[1])), f = [...String(journal).matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]), out = []; let t = 0;
  d.forEach((s, i) => { if (s - t > 0.05) out.push([t, s]); t = f[i] ?? duree; }); if (duree - t > 0.05) out.push([t, duree]); return out.length ? out : [[0, duree]];
}
/** Position dans le texte (0 à 1) → seconde dans la vidéo. */
export const horloge = (voix) => { const total = voix.reduce((n, [a, b]) => n + b - a, 0); return (x) => { let r = Math.min(1, Math.max(0, x)) * total; for (const [a, b] of voix) { if (r <= b - a) return a + r; r -= b - a; } return voix.at(-1)[1]; }; };
