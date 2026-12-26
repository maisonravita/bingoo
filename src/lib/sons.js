// Sons du parcours : courts, doux, fabriqués dans le navigateur. Rien ne joue avant un geste du membre, et le bouton du haut les coupe pour de bon.
const CLE = "bingoo-sons";
let ctx = null, coupe = (() => { try { return localStorage.getItem(CLE) === "0"; } catch { return false; } })();
export const sonsCoupes = () => coupe;
export function reglerSons(actifs) { coupe = !actifs; try { localStorage.setItem(CLE, actifs ? "1" : "0"); } catch { /* réglage gardé pour cette visite */ } }
/** À appeler pendant un clic ou un glissement : c'est ce geste qui autorise le son. */
export function reveillerSons() {
  if (coupe) return null;
  try { const C = window.AudioContext || window.webkitAudioContext; ctx ??= C ? new C() : null; if (ctx?.state === "suspended") ctx.resume().catch(() => {}); } catch { ctx = null; }
  return ctx;
}
function note(frequence, duree, volume, retard = 0) {
  if (coupe || ctx?.state !== "running") return;
  try {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + retard;
    o.frequency.value = frequence; g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + duree + .02);
  } catch { /* le parcours reste utilisable sans son */ }
}
export const sonEtape = () => { const deja = ctx?.state === "running"; reveillerSons(); if (deja) note(660, .18, .025); else setTimeout(() => note(660, .18, .025), 60); };
/** Graduation : plus aigu à mesure que la valeur monte (part de 0 à 1). */
export const sonPalier = (part) => note(900 + 900 * part, .035, .014);
export const sonReussite = () => { note(784, .35, .02); note(1175, .5, .018, .09); };
/** Petite vibration au passage d'un palier, là où le téléphone le permet (Android ; iPhone ne l'ouvre pas aux sites). */
export const vibrer = () => { try { navigator.vibrate?.(6); } catch { /* sans vibration */ } };
export const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
