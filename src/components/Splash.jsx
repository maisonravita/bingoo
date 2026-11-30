import B from "../assets/splash/B.svg";
import i from "../assets/splash/i.svg";
import n from "../assets/splash/n.svg";
import g from "../assets/splash/g.svg";
import o1 from "../assets/splash/o1.svg";
import o2 from "../assets/splash/o2.svg";
import sparks from "../assets/splash/sparks.svg";
import bang from "../assets/splash/bang.svg";

// Le vrai logo découpé (mêmes formes, même police) : lettres, 3 traits au-dessus des deux « o », « ! »
const PIECES = [
  ["B", B, 0, 80],
  ["i", i, 81, 110],
  ["n", n, 111, 179],
  ["g", g, 180, 250],
  ["o1", o1, 251, 315],
  ["o2", o2, 316, 379],
  ["sparks", sparks, 250, 360],
  ["bang", bang, 380, 419],
];
const NUAGES = [[12, -1.9, 420, 2.6], [78, -1.5, 520, 2.4], [45, -1.1, 600, 2.8], [22, -0.8, 380, 2.3], [66, -0.5, 680, 2.7], [88, -0.25, 400, 2.5], [34, 0, 540, 2.6], [58, -2.2, 340, 2.2], [5, -1.3, 460, 2.5], [95, -0.9, 500, 2.6], [50, -1.7, 300, 2.1], [28, -0.15, 620, 2.9]];
const VENT = [[8, -0.9], [30, -0.6], [52, -0.3], [71, -1.0], [93, -0.45], [40, -0.8], [84, -0.15], [18, -0.55], [62, -0.7], [4, -0.2]];
const pct = (v) => `${(v / 420) * 100}%`;

/** Écran de chargement Bingoo! : chute dans les nuages, lettres une par une, les 3 traits sur les « oo », le « ! » qui surgit et vibre. Même rendu que index.html. */
export default function Splash() {
  // Déjà joué au démarrage : les lettres restent en place, seuls les traits et le « ! » restent animés
  const played = performance.now() > 5000 || !!document.getElementById("bingoo-splash");
  return (
    <div className={`bingoo-splash${played ? " bingoo-splash-played" : ""}`} role="status" aria-label="Chargement de Bingoo!">
      {/* On tombe du ciel : les nuages et le vent remontent et grossissent en passant */}
      <div className="bingoo-splash-ciel" aria-hidden>
        {NUAGES.map(([x, d, l, t], k) => <i key={k} style={{ "--x": `${x}%`, "--d": `${d}s`, "--l": `${l}px`, "--t": `${t}s` }} />)}
        {VENT.map(([x, d], k) => <b key={k} style={{ "--x": `${x}%`, "--d": `${d}s` }} />)}
      </div>
      <div className="bingoo-splash-word" role="img" aria-label="Bingoo!">
        {PIECES.map(([n, src, a, b], i) => <img key={n} src={src} alt="" draggable={false} className={n === "sparks" ? "bsp" : n === "bang" ? "bbg" : "bl"} style={{ left: pct(a), width: pct(b - a + 1), animationDelay: n === "sparks" || n === "bang" ? undefined : `${i * 0.15}s` }} />)}
      </div>
      <div className="bingoo-splash-dots" aria-hidden><span /><span /><span /></div>
    </div>
  );
}
