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
/** Une note douce. vers : la hauteur où elle glisse ; forme : timbre. */
function note(frequence, duree, volume, retard = 0, vers = 0, forme = "sine") {
  if (coupe || ctx?.state !== "running") return;
  try {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + retard;
    o.type = forme; o.frequency.setValueAtTime(frequence, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * .7);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + duree + .02);
  } catch { /* le parcours reste utilisable sans son */ }
}
// Le tout premier clic réveille le son : on joue dès qu'il est prêt, jamais en retard
const jouer = (f) => { const c = reveillerSons(); if (!c) return; if (c.state === "running") f(); else { const t = Date.now(); c.resume().then(() => { if (Date.now() - t < 400) f(); }, () => {}); } };
const GAMME = [523, 587, 659, 784, 880, 1047]; // pentatonique : deux notes à la suite sonnent toujours bien
const degre = (n) => GAMME[n % GAMME.length] * (n >= GAMME.length ? 1.5 : 1);
/** Petit bouton : une goutte. */
export const sonGoutte = () => jouer(() => { note(620, .09, .05, 0, 240); });
/** Réponse choisie : la goutte, puis une cloche qui monte d'un cran à chaque étape du parcours. */
export const sonChoix = (etape = 0) => jouer(() => { note(480, .07, .05, 0, 210); note(degre(etape), .42, .035, .035); note(degre(etape) * 2, .3, .012, .035); });
/** Grand bouton : trois notes qui s'ouvrent. */
export const sonSuite = () => jouer(() => { note(300, .1, .05, 0, 130); [523, 659, 988].forEach((f, i) => note(f, .4 - i * .04, .03, .03 + i * .065, 0, "triangle")); });
/** Le bon son pour ce qui vient d'être cliqué ; null si ce n'est pas un bouton. */
export const sonDuClic = (cible) => { const b = cible?.closest?.("button,summary,a"); return !b || b.disabled || b.matches(".t-son") ? null : b.matches(".v7-primary") ? "suite" : b.matches("[aria-pressed]") ? "choix" : "goutte"; };
/** Graduation : plus aigu à mesure que la valeur monte (part de 0 à 1). */
export const sonPalier = (part) => note(900 + 900 * part, .035, .014);
export const sonReussite = () => { note(784, .35, .02); note(1175, .5, .018, .09); };
/** Petite vibration au passage d'un palier, là où le téléphone le permet (Android ; iPhone ne l'ouvre pas aux sites). */
export const vibrer = () => { try { navigator.vibrate?.(6); } catch { /* sans vibration */ } };
export const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
