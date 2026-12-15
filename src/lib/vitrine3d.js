// « Vitrine 3D » (29 nov. 2026, demande de Jean) : la vidéo de présentation d'un site façon studio de motion design.
// La vraie page du site, couchée en perspective, survolée par la caméra (flou de mouvement réel et flou de profondeur),
// ses titres et ses blocs qui se soulèvent, des objets du métier qui flottent autour ; puis la page entière se redresse,
// la caméra remonte d'un trait et tout se pose sur une carte finale avec le nom du commerce.
// Rendu image par image (dessinerA(t)) : la même fonction sert à l'aperçu et à l'export MP4 (videoPub.exporterVideo).
import * as THREE from "three";

export const DUREE_VITRINE3D = 13.5;
const PX = 100; // 100 px de page = 1 unité 3D

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const lisse = (k) => k * k * k * (k * (k * 6 - 15) + 10); // smootherstep
const expo = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? Math.pow(2, 20 * k - 10) / 2 : (2 - Math.pow(2, -20 * k + 10)) / 2);
const quart = (k) => (k < 0.5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2);

/** Courbe de caméra : des clés (t, réglages) et, pour chaque passage, sa propre accélération. */
function camera(t, cles) {
  let i = 0; while (i < cles.length - 2 && t > cles[i + 1].t) i++;
  const a = cles[i], b = cles[i + 1], k = (b.ease ?? lisse)(clamp((t - a.t) / (b.t - a.t)));
  const r = {}; for (const c of ["y", "tilt", "d", "roll", "x"]) r[c] = mix(a[c], b[c], k);
  return r;
}

function rondi(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/** Texture d'une portion de la page, coins arrondis (la page entière, le premier écran ou un bloc soulevé). */
function decoupe(page, sx, sy, sw, sh, rayon, echelle = 1) {
  const c = document.createElement("canvas"); c.width = Math.round(sw * echelle); c.height = Math.round(sh * echelle);
  const g = c.getContext("2d"); rondi(g, 0, 0, c.width, c.height, rayon * echelle); g.clip();
  g.drawImage(page, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter;
  return tx;
}
/** Ombre douce (dégradé radial étiré) posée sous la page et sous chaque bloc soulevé. */
function ombre() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, "rgba(20,30,60,.55)"); r.addColorStop(0.6, "rgba(20,30,60,.18)"); r.addColorStop(1, "rgba(20,30,60,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

/**
 * @param o.page      image de la page entière (1440 px de large)
 * @param o.blocs     { hauteur, sections:[{id,y,h}], pop:[{genre,x,y,w,h}] } relevés par le robot sur la vraie page
 * @param o.objets    images détourées des objets du métier (4 à 6)
 * @param o.titre     le nom affiché sur la carte finale ; o.badge : la petite étiquette au-dessus
 * @param o.ciel      deux couleurs du fond studio ; o.police : police des textes de fin
 */
export function creerVitrine3D(o) {
  const W = o.largeur ?? 1920, H = o.hauteur ?? 1080, page = o.page;
  const PW = page.width / PX, PH = page.height / PX;
  const blocs = o.blocs ?? { sections: [], pop: [] };
  const heros = blocs.sections?.find((s) => s.y < 40) ?? { y: 0, h: Math.min(820, page.height) };

  const gl = document.createElement("canvas"); gl.width = W; gl.height = H;
  const rendu = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true, alpha: false });
  rendu.setPixelRatio(1); rendu.setSize(W, H, false); rendu.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  // Fond studio : blanc bleuté, plus clair au centre (texture plein écran, la brume s'y fond)
  { const c = document.createElement("canvas"); c.width = 64; c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 26, 4, 32, 32, 46);
    r.addColorStop(0, o.ciel?.[0] ?? "#FFFFFF"); r.addColorStop(1, o.ciel?.[1] ?? "#DCE6F4"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.fog = new THREE.Fog(new THREE.Color(o.ciel?.[1] ?? "#E6EDF7"), 18, 46);
  const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 200); cam.up.set(0, 0, 1);

  // La page : posée sur le plan XY, son haut en y = 0, elle descend vers les y négatifs
  const monde = new THREE.Group(); scene.add(monde);
  // Les blocs soulevés laissent leur place vide sur la page (sinon on voit deux fois le même titre)
  const popsRetenus = (blocs.pop ?? []).filter((b) => b.y + b.h < page.height && b.w * b.h > 6000).slice(0, 28);
  const pageTrouee = document.createElement("canvas"); pageTrouee.width = page.width; pageTrouee.height = page.height;
  { const g = pageTrouee.getContext("2d"); g.drawImage(page, 0, 0);
    // La place laissée est remplie par ce qu'il y a autour, très flouté (une photo reste une photo, un fond uni reste uni)
    for (const b of popsRetenus) { const m = b.genre === "titre" ? 12 : 8, x = b.x - m, y = b.y - m, w = b.w + 2 * m, h = b.h + 2 * m;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.filter = "blur(26px)"; g.drawImage(page, x - 40, y - 40, w + 80, h + 80, x - 40, y - 40, w + 80, h + 80); g.restore(); } }
  const matPage = new THREE.MeshBasicMaterial({ map: decoupe(pageTrouee, 0, 0, page.width, page.height, 28), transparent: true });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), matPage); plan.position.set(0, -PH / 2, 0); monde.add(plan);
  const texOmbre = ombre();
  const matOmbrePage = new THREE.MeshBasicMaterial({ map: texOmbre, transparent: true, depthWrite: false });
  const ombrePage = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.25, PH * 1.06), matOmbrePage); ombrePage.position.set(0.25, -PH / 2 - 0.35, -0.06); monde.add(ombrePage);

  // Les blocs qui se soulèvent : titres, boutons, images et cartes relevés sur la vraie page
  const pops = popsRetenus.map((b, i) => {
    const marge = b.genre === "titre" ? 10 : 6;
    const sx = Math.max(0, b.x - marge), sy = Math.max(0, b.y - marge), sw = Math.min(page.width - sx, b.w + 2 * marge), sh = Math.min(page.height - sy, b.h + 2 * marge);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sw / PX, sh / PX), new THREE.MeshBasicMaterial({ map: decoupe(page, sx, sy, sw, sh, b.genre === "bouton" ? 22 : 14, 1), transparent: true }));
    const cx = (sx + sw / 2) / PX - PW / 2, cy = -(sy + sh / 2) / PX;
    m.position.set(cx, cy, 0.005); monde.add(m);
    const om = new THREE.Mesh(new THREE.PlaneGeometry(sw / PX * 1.5, sh / PX * 1.9), new THREE.MeshBasicMaterial({ map: texOmbre, transparent: true, depthWrite: false, opacity: 0 }));
    om.position.set(cx, cy - 0.12, 0.003); monde.add(om);
    const haut = b.genre === "titre" ? 0.95 : b.genre === "bouton" ? 0.7 : 0.5;
    return { m, om, cx, cy, haut, graine: i * 1.7 };
  });

  // Les objets du métier : en orbite autour du premier écran, puis semés le long de la page
  const objets = (o.objets ?? []).flatMap((img, i) => {
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = 8;
    const ratio = img.width / img.height;
    return [0, 1, 2].map((rang) => {
      const taille = (rang === 0 ? 2.2 : 1.6) * (0.85 + ((i * 37 + rang * 11) % 7) / 20);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(taille * Math.min(1, ratio), taille / Math.max(1, ratio)), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
      scene.add(m);
      const angle = (i / (o.objets.length || 1)) * Math.PI * 2 + rang * 2.1;
      const gauche = (i + rang) % 2 === 0;
      const base = rang === 0
        ? new THREE.Vector3(Math.cos(angle) * PW * 0.62, -heros.h / PX / 2 + Math.sin(angle) * 3.4, 1.4 + (i % 3) * 0.5)
        : new THREE.Vector3((gauche ? -1 : 1) * (PW / 2 + 0.6 + ((i * 13 + rang) % 5) * 0.35), -((heros.h + 380) / PX) - ((i * 3 + rang * 7) % 11) / 11 * (PH - 10), 1 + ((i + rang) % 4) * 0.7);
      return { m, base, rang, graine: i * 2.3 + rang * 5.1 };
    });
  });

  // La carte finale : le premier écran, à plat, sous le nom du commerce
  const carteH = Math.min(heros.h, 900);
  const carte = new THREE.Mesh(new THREE.PlaneGeometry(PW, carteH / PX), new THREE.MeshBasicMaterial({ map: decoupe(page, 0, heros.y, page.width, carteH, 36), transparent: true, opacity: 0, depthWrite: false }));
  carte.position.set(0, -carteH / PX / 2, 0.02); monde.add(carte);

  // Clés de caméra (cadrées sur la vidéo de référence de Jean, au dixième de seconde)
  const yHeros = -(carteH / PX) * 0.5, yFin = -Math.max(PH * 0.55, PH - 9.5);
  const dToute = (PH / 2) / Math.tan((34 * Math.PI) / 360) * 1.12;
  const dCarte = (carteH / PX / 2 + 2.6) / Math.tan((34 * Math.PI) / 360);
  // Le survol dure selon la longueur de la page (v2) : une page courte ne s'attarde plus sur son bas
  const trajet = clamp(1.0 + PH * 0.06, 2.4, 4.6);
  const T = { pousse: 1.1 }; T.bas = T.pousse + trajet; T.souffle = T.bas + 0.55; T.ensemble = T.souffle + 1.3; T.tenue = T.ensemble + 0.7; T.pose = T.tenue + 0.9; T.fin = T.pose + 4.4;
  const cles = [
    { t: 0, y: yHeros + 0.4, tilt: 64, d: 19, roll: -6, x: 0.8 },
    { t: T.pousse, y: yHeros - 0.8, tilt: 58, d: 15.5, roll: -3, x: 0.3, ease: quart },
    { t: T.bas, y: yFin, tilt: 52, d: 14, roll: 4, x: -0.4, ease: quart },
    { t: T.souffle, y: yFin + 0.9, tilt: 46, d: 15, roll: 2, x: -0.2, ease: lisse },
    { t: T.ensemble, y: -PH / 2, tilt: 6, d: dToute, roll: 0, x: 0, ease: quart },
    { t: T.tenue, y: -PH / 2 - 0.3, tilt: 4, d: dToute * 1.04, roll: 0, x: 0, ease: lisse },
    { t: T.pose, y: yHeros + 1.45, tilt: 0, d: dCarte, roll: 0, x: 0, ease: expo },
    { t: T.fin, y: yHeros + 1.45, tilt: 0, d: dCarte * 0.96, roll: 0, x: 0, ease: lisse },
  ];

  function poser(t) {
    const c = camera(t, cles), a = (c.tilt * Math.PI) / 180;
    const cible = new THREE.Vector3(c.x, c.y, 0);
    cam.position.set(c.x, c.y - Math.sin(a) * c.d, Math.cos(a) * c.d);
    cam.up.set(0, Math.cos(a), Math.sin(a)); // le haut de l'écran = le haut de la page, même vue de face
    cam.lookAt(cible);
    scene.fog.near = c.d * 1.05; scene.fog.far = c.d * 3.2;
    cam.rotateZ((c.roll * Math.PI) / 180);
    // La page s'efface derrière la carte finale ; les blocs retombent pendant la vue d'ensemble
    const fin = clamp((t - (T.tenue + 0.45)) / 0.5);
    matPage.opacity = 1 - fin; matOmbrePage.opacity = 1 - fin * 0.6; carte.material.opacity = lisse(fin); carte.visible = fin > 0; plan.visible = fin < 1;
    const ensemble = clamp((t - (T.souffle + 0.1)) / 0.8) * (1 - clamp((t - (T.tenue + 0.4)) / 0.4));
    for (const p of pops) {
      const proche = clamp(1 - Math.abs(p.cy - c.y) / 7.5); // se soulève quand la caméra passe dessus
      const z = p.haut * lisse(proche) * (1 - ensemble) * (1 - fin) + Math.sin(t * 2.1 + p.graine) * 0.03 * proche;
      p.m.position.z = 0.005 + z; p.m.material.opacity = 1 - fin; p.om.material.opacity = clamp(z * 0.9) * 0.32;
    }
    for (const b of objets) {
      const flot = Math.sin(t * 1.3 + b.graine) * 0.25, tour = Math.sin(t * 0.7 + b.graine) * 0.5 + t * 0.15 * (b.rang % 2 ? -1 : 1);
      let p = b.base.clone();
      if (b.rang === 0) { // en orbite autour de la carte, plus près à la fin
        const ang = Math.atan2(b.base.y - yHeros, b.base.x) + t * 0.06;
        const r = Math.hypot(b.base.x, b.base.y - yHeros) * mix(1, 0.98, fin);
        p = new THREE.Vector3(Math.cos(ang) * r * 1.05, yHeros + Math.sin(ang) * r * 0.72, b.base.z + fin * 0.8);
        // Arrivée franche autour de la carte finale : ils surgissent de loin en tournoyant, l'un après l'autre
        const arr = lisse(clamp((t - (T.pose - 0.7) - (b.graine % 1) * 0.35) / 0.75));
        if (fin > 0) { const k = 1 - arr; p.x *= 1 + k * 1.6; p.y = yHeros + (p.y - yHeros) * (1 + k * 1.6); p.z += k * 7; }
      }
      b.m.position.set(p.x, p.y + flot, p.z + flot * 0.5);
      b.m.quaternion.copy(cam.quaternion); b.m.rotateZ(tour + (b.rang === 0 && fin > 0 ? (1 - lisse(clamp((t - (T.pose - 0.7)) / 1.1))) * 5 : 0));
      b.m.material.opacity = b.rang === 0 ? 1 : 1 - fin;
    }
    return c;
  }

  // Image finale : flou de mouvement (sous-images moyennées selon la vitesse), flou de profondeur, textes de fin
  const sortie = document.createElement("canvas"); sortie.width = W; sortie.height = H;
  const ctx = sortie.getContext("2d");
  const tampon = document.createElement("canvas"); tampon.width = W; tampon.height = H; const tctx = tampon.getContext("2d");
  const police = o.police ?? "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif";

  function vitesse(t) { const a = camera(t, cles), b = camera(t + 1 / 60, cles); return Math.hypot(a.y - b.y, a.d - b.d, a.tilt / 10 - b.tilt / 10) * 60; }

  function dessinerA(t, fps = 30, apercu = false) {
    const v = vitesse(t);
    const n = Math.round(clamp(v / 3, 1, apercu ? 2 : 10)); // jusqu'à 10 sous-images dans les grands mouvements (2 en aperçu)
    for (let k = 0; k < n; k++) {
      poser(t + ((k / n) - 0.5) * (0.9 / fps));
      rendu.render(scene, cam);
      tctx.globalAlpha = 1 / (k + 1); tctx.drawImage(gl, 0, 0);
    }
    tctx.globalAlpha = 1;
    ctx.drawImage(tampon, 0, 0);
    // Flou de profondeur : le haut (loin) et le bas (près) flous quand la page est penchée
    const c = camera(t, cles), penche = clamp(c.tilt / 45);
    if (penche > 0.05 && "filter" in ctx) {
      for (const [y0, y1, fort] of [[0, 0.3, 1], [0.86, 1, 0.7]]) {
        ctx.save(); ctx.beginPath(); ctx.rect(0, y0 * H, W, (y1 - y0) * H); ctx.clip();
        ctx.filter = `blur(${(7 * penche * fort).toFixed(1)}px)`; ctx.globalAlpha = 0.9; ctx.drawImage(tampon, 0, 0); ctx.restore();
      }
      ctx.filter = "none";
      // Fondu des bords flous vers l'image nette
      const g = ctx.createLinearGradient(0, 0.26 * H, 0, 0.38 * H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
      ctx.save(); ctx.globalCompositeOperation = "destination-over"; ctx.restore();
    }
    // Voile lumineux du studio
    const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, "rgba(255,255,255,0)"); vg.addColorStop(1, "rgba(235,242,252,.55)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // Textes de fin : l'étiquette, puis le nom, mot à mot
    // Reflet lumineux qui traverse la carte finale (v2)
    const r = clamp((t - (T.pose + 0.9)) / 1.1);
    if (r > 0 && r < 1) {
      poser(t); const coin = (x, y) => { const v = new THREE.Vector3(x, y, 0.02).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
      const [x0, y0] = coin(-PW / 2, 0), [x1, y1] = coin(PW / 2, -carteH / PX);
      ctx.save(); rondi(ctx, x0, y0, x1 - x0, y1 - y0, 36 * (x1 - x0) / page.width); ctx.clip();
      const bx = mix(x0 - (x1 - x0) * 0.4, x1 + (x1 - x0) * 0.2, lisse(r)), lg = ctx.createLinearGradient(bx, y0, bx + (x1 - x0) * 0.25, y1);
      lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, "rgba(255,255,255,.38)"); lg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "screen"; ctx.fillStyle = lg; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
    }
    const f = clamp((t - T.pose) / 0.9);
    if (f > 0) {
      const yT = H * 0.17;
      ctx.save(); ctx.globalAlpha = lisse(clamp(f * 2)); ctx.font = `600 ${Math.round(H * 0.024)}px ${police}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const badge = o.badge ?? ""; const bw = ctx.measureText(badge).width + H * 0.075;
      ctx.translate(0, (1 - lisse(clamp(f * 2))) * 18);
      ctx.fillStyle = "rgba(255,255,255,.92)"; rondi(ctx, W / 2 - bw / 2, yT - H * 0.085 - H * 0.024, bw, H * 0.048, H * 0.024); ctx.fill();
      ctx.fillStyle = o.accent ?? "#1765E8"; ctx.beginPath(); ctx.arc(W / 2 - bw / 2 + H * 0.026, yT - H * 0.085, H * 0.011, 0, 7); ctx.fill();
      ctx.fillStyle = "#1A1C22"; ctx.fillText(badge, W / 2 + H * 0.012, yT - H * 0.084);
      ctx.restore();
      const mots = String(o.titre ?? "").split(" ");
      ctx.save(); ctx.font = `800 ${Math.round(H * 0.085)}px ${police}`; ctx.textBaseline = "middle"; ctx.fillStyle = "#15171C";
      try { ctx.letterSpacing = "-0.03em"; } catch { /* navigateur ancien */ }
      const larg = mots.map((m) => ctx.measureText(m + " ").width); let x = W / 2 - larg.reduce((a, b) => a + b, 0) / 2 + ctx.measureText(" ").width / 2;
      mots.forEach((m, i) => { const k = lisse(clamp(f * 1.6 - i * 0.18)); ctx.globalAlpha = k; ctx.fillText(m, x, yT + (1 - k) * 40); x += larg[i]; });
      ctx.restore();
    }
    return sortie;
  }
  return { canvas: sortie, dessinerA, duree: T.fin, liberer: () => rendu.dispose() };
}
