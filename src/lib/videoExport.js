// Exporter une vidéo motion design hors de l'onglet Vidéos (depuis le chat de l'atelier) : même moteur de dessin, même
// encodage dans le navigateur, même musique. Et une mesure des textes qui touchent le bord (diagnostic « texte coupé »).
import { FORMATS, exporterVideo, graineDe, preparerPolice } from "./videoPub";
import { caleSurTempo, coupesScenes, dessinerScenes, dureeTotale, policeMotion, sousInstants } from "./motion";
import { tempoMusique } from "./musiqueVideo";

const chargerImage = (url) => new Promise((ok) => { if (!url) return ok(null); const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });

/** Le script tel que le lecteur le joue (calé sur le tempo de la musique, sauf durées choisies) */
export function scriptJoue(video, musique = "energique") {
  const sc = video?.script ?? {};
  const m = sc.musique === "aucune" ? null : musique;
  return { sc: caleSurTempo(sc, m ? tempoMusique(m, graineDe(sc.nom ?? video?.id)) : 0), musique: m, graine: graineDe(sc.nom ?? video?.id) };
}

/** Exporte la vidéo en MP4 (ou WebM) : { blob, ext, duree, largeur, hauteur } */
export async function exporterScript(video, { onProgres, filigrane = true, musique = "energique" } = {}) {
  const [W, H] = FORMATS[video?.format] ?? FORMATS.vertical;
  const { sc, musique: m, graine } = scriptJoue(video, musique);
  await preparerPolice(policeMotion(sc)); try { await document.fonts.ready; } catch { /* sans API des polices */ }
  const logo = await chargerImage(sc.logo);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const dessinerA = (t) => dessinerScenes(c.getContext("2d"), W, H, t, sc, { logo, filigrane });
  const duree = dureeTotale(sc);
  const r = await exporterVideo(c, dessinerA, onProgres, m, graine, duree, { instants: (t) => sousInstants(sc, t), coupes: coupesScenes(sc) });
  return { ...r, duree, largeur: W, hauteur: H };
}

/** Pour chaque scène, l'image du milieu dessinée au format d'export : le texte touche-t-il le bord gauche ou droit ? */
export async function mesurerVideo(video) {
  const [W, H] = FORMATS[video?.format] ?? FORMATS.vertical;
  const { sc } = scriptJoue(video);
  const police = policeMotion(sc);
  let policeChargee = false; try { policeChargee = document.fonts.check(`700 60px "${police}"`); } catch { /* sans API des polices */ }
  const c = document.createElement("canvas"); c.width = W; c.height = H; const ctx = c.getContext("2d", { willReadFrequently: true });
  const coupees = []; let de = 0;
  (sc.scenes ?? []).forEach((s, i) => {
    const d = Number(s.duree) || 2.6, t = de + d * 0.6; de += d;
    dessinerScenes(ctx, W, H, t, sc, { filigrane: false });
    // Bande de 1 % au bord : un texte qui y passe change la couleur sur une partie de la hauteur (le fond, lui, est régulier)
    const bande = Math.max(2, Math.round(W * 0.01));
    const bord = (x0) => { const px = ctx.getImageData(x0, Math.round(H * 0.15), bande, Math.round(H * 0.7)).data; let n = 0, ref = null, ecarts = 0; for (let k = 0; k < px.length; k += 4 * 7) { const v = px[k] + px[k + 1] + px[k + 2]; if (ref == null) ref = v; if (Math.abs(v - ref) > 90) ecarts++; n++; } return ecarts / n > 0.04; };
    if (bord(0) || bord(W - bande)) coupees.push(i);
  });
  return { police, policeChargee, coupees, format: video?.format, largeur: W, hauteur: H };
}
