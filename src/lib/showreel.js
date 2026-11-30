// Style « Showreel » (30 nov. 2026) : la bande démo d'un studio. Une phrase qui arrive mot par mot, un mur incliné de
// réalisations qui défilent en sens contraires, une plongée sur quelques écrans en plein cadre, un carrousel qui tourne,
// puis le logo. Tout vient du membre : ses écrans (captures de ses pages ou de ses réalisations), ses mots, sa couleur.
// Rendu image par image (three.js pour l'espace, canvas 2D pour la typographie), 16:9 ou 9:16, 18 s.
import * as THREE from "three";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sortie = (k) => 1 - Math.pow(1 - clamp(k), 3);
const douce = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const ressort = (k) => { k = clamp(k); return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); };

function toile(w, h) { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return [c, c.getContext("2d")]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
function rondi(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function couvre(g, img, x, y, w, h) { const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; g.drawImage(img, (img.width - sw) / 2, 0, sw, sh, x, y, w, h); }
const hex = (h, d) => (/^#[0-9a-f]{6}$/i.test(h ?? "") ? h : d);
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };

export const DUREE_SHOWREEL = 18;
// Les temps forts (secondes)
const T = { mur: 2.5, plonge: 7.3, carrou: 11.6, fin: 14.9 };

export function creerShowreel(o) {
  const W = o.largeur ?? 1920, H = o.hauteur ?? 1080, vertical = H > W;
  const C = { fond: hex(o.couleurs?.fond, "#06142E"), accent: hex(o.couleurs?.accent, "#D9F96B"), lueur: hex(o.couleurs?.lueur, "#1765E8"), texte: "#FFFFFF" };
  const F = o.police ?? "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
  const X = { ouverture: ["Une phrase.", "Un site entier."], mot: "entier", murHaut: "Sites, logiciels, vidéos", murGrand: "Faits par Bingoo!", carrou: "Chaque métier,", carrou2: "son style.", fin: "Donne ton idée.", fin2: "Bingoo! la construit.", adresse: "bingoo.fr", ...(o.textes ?? {}) };
  const ecrans = (o.ecrans ?? []).filter((e) => e?.img);
  const tels = (o.telephones ?? []).filter(Boolean);
  if (!ecrans.length) throw new Error("Showreel : il faut au moins un écran");
  const E = (i) => ecrans[((i % ecrans.length) + ecrans.length) % ecrans.length];

  const gl = document.createElement("canvas"); gl.width = W; gl.height = H;
  const rendu = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true, alpha: false });
  rendu.setPixelRatio(1); rendu.setSize(W, H, false); rendu.outputColorSpace = THREE.SRGBColorSpace; rendu.setClearColor(C.fond);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(vertical ? 52 : 38, W / H, 0.1, 200);
  const VH = 2 * 10 * Math.tan(((vertical ? 26 : 19) * Math.PI) / 180), VW = VH * (W / H);

  // Textures : chaque écran en carte arrondie, une ombre floue partagée, un halo
  const texEcran = new Map();
  const carteTex = (e) => {
    if (texEcran.has(e)) return texEcran.get(e);
    const w = 1440, h = 900, r = 34; const [c, g] = toile(w, h);
    rondi(g, 0, 0, w, h, r); g.save(); g.clip(); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); couvre(g, e.img, 0, 0, w, h); g.restore();
    g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 3; rondi(g, 1.5, 1.5, w - 3, h - 3, r); g.stroke();
    const t = tex(c); texEcran.set(e, t); return t;
  };
  const telTex = new Map();
  const carteTel = (img) => {
    if (telTex.has(img)) return telTex.get(img);
    const w = 600, h = 1240, r = 86; const [c, g] = toile(w, h);
    rondi(g, 0, 0, w, h, r); g.fillStyle = "#0b0f19"; g.fill();
    rondi(g, 18, 18, w - 36, h - 36, r - 16); g.save(); g.clip(); couvre(g, img, 18, 18, w - 36, h - 36); g.restore();
    g.fillStyle = "#0b0f19"; rondi(g, w / 2 - 80, 34, 160, 40, 20); g.fill();
    const t = tex(c); telTex.set(img, t); return t;
  };
  const [cOmbre, gOmbre] = toile(512, 352); gOmbre.filter = "blur(26px)"; gOmbre.fillStyle = "rgba(0,0,0,.85)"; rondi(gOmbre, 60, 70, 392, 240, 30); gOmbre.fill();
  const texOmbre = tex(cOmbre);
  const [cHalo, gHalo] = toile(512, 512); { const r = gHalo.createRadialGradient(256, 256, 0, 256, 256, 256); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); gHalo.fillStyle = r; gHalo.fillRect(0, 0, 512, 512); }
  const texHalo = tex(cHalo);

  const matB = (map, o2 = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, ...o2 });
  const plan = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  // Une carte = l'écran + son ombre (groupe)
  const CW = 2.6, CH = CW * 0.625;
  function carte(e, ombre = 0.55) {
    const g = new THREE.Group();
    const om = plan(CW * 1.35, CH * 1.45, matB(texOmbre, { opacity: ombre, color: new THREE.Color("#000") })); om.position.set(0.05, -0.12, -0.01);
    const ec = plan(CW, CH, matB(carteTex(e))); g.add(om, ec); g.userData = { om, ec }; return g;
  }
  const fixeOpacite = (g, a) => { g.userData.ec.material.opacity = a; g.userData.om.material.opacity = a * (g.userData.ombre ?? 0.55); };

  // Halos de fond (couleur de la marque)
  const halos = [plan(14, 14, matB(texHalo, { color: new THREE.Color(C.lueur), opacity: 0.55 })), plan(10, 10, matB(texHalo, { color: new THREE.Color(C.accent), opacity: 0.16 }))];
  halos.forEach((h, i) => { h.position.set(i ? 4 : -3, i ? -2 : 2, -14); h.renderOrder = -10 + i; scene.add(h); });

  // A. Le mur : colonnes inclinées qui défilent en sens contraires
  const mur = new THREE.Group(); scene.add(mur);
  const COL = vertical ? 5 : 7, RANG = vertical ? 9 : 6, PX = CW + 0.28, PY = CH + 0.28;
  const murCartes = [];
  for (let c = 0; c < COL; c++) for (let r = 0; r < RANG; r++) {
    const m = carte(E(c * 3 + r * 5 + (c % 2 ? 7 : 0)), 0.35); m.userData.c = c; m.userData.r = r; m.userData.ombre = 0.35; mur.add(m); murCartes.push(m);
  }
  // B. Plongée : quelques écrans en plein cadre
  const plonges = [0, 1, 2, 3].map((i) => { const m = carte(E(i), 0.7); m.userData.ombre = 0.7; scene.add(m); return m; });
  // C. Carrousel : une couronne d'écrans (et de téléphones) qui tourne
  const NC = 12, carrou = new THREE.Group(); scene.add(carrou);
  const cCartes = Array.from({ length: NC }, (_, i) => {
    const tel = tels.length && i % 3 === 1 ? tels[i % tels.length] : null;
    if (tel) { const g = new THREE.Group(); const ec = plan(CH * 0.52, CH * 1.07, matB(carteTel(tel))); const om = plan(CH * 0.8, CH * 1.3, matB(texOmbre, { opacity: 0.5, color: new THREE.Color("#000") })); om.position.set(0.04, -0.1, -0.01); g.add(om, ec); g.userData = { om, ec, ombre: 0.5 }; carrou.add(g); return g; }
    const m = carte(E(i + 4), 0.5); m.userData.ombre = 0.5; carrou.add(m); return m;
  });

  const cache = () => { mur.visible = false; carrou.visible = false; plonges.forEach((m) => (m.visible = false)); };

  function poser(t) {
    cache();
    cam.position.set(0, 0, 10); cam.rotation.set(0, 0, 0); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
    halos[0].position.x = -3 + Math.sin(t * 0.3) * 1.5; halos[1].position.y = -2 + Math.cos(t * 0.25) * 1.2;
    // Le mur : de T.mur - 0.3 à T.plonge + 0.6
    if (t > T.mur - 0.4 && t < T.plonge + 0.9) {
      mur.visible = true;
      const k = seg(t, T.mur - 0.4, T.mur + 1.6), recule = douce(k);
      mur.rotation.set(-0.62, 0, vertical ? 0.42 : 0.36);
      mur.position.set(0, 0, mix(4.2, -1.2, recule) + seg(t, T.mur, T.plonge) * -0.8);
      mur.scale.setScalar(vertical ? 1.05 : 1);
      murCartes.forEach((m) => {
        const { c, r } = m.userData, sens = c % 2 ? 1 : -1, v = 0.42 + (c % 3) * 0.08;
        const haut = RANG * PY; let y = (r - RANG / 2 + 0.5) * PY + sens * (t - T.mur) * v + (c % 2) * PY * 0.5;
        y = ((((y + haut / 2) % haut) + haut) % haut) - haut / 2;
        m.position.set((c - (COL - 1) / 2) * PX, y, 0);
        // Les cartes arrivent en cascade, puis la carte de la plongée s'en détache
        const kIn = sortie(seg(t, T.mur - 0.4 + (c + r) * 0.035, T.mur + 0.5 + (c + r) * 0.035));
        fixeOpacite(m, kIn * (1 - seg(t, T.plonge, T.plonge + 0.7)));
      });
    }
    // La plongée : 4 écrans, un passage latéral rapide entre chaque
    if (t > T.plonge - 0.2 && t < T.carrou + 0.4) {
      const d = (T.carrou - T.plonge) / plonges.length;
      plonges.forEach((m, i) => {
        const t0 = T.plonge + i * d, u = (t - t0) / d; if (u < -0.1 || u > 1.1) return;
        m.visible = true;
        const largeur = vertical ? VW * 0.9 : VW * 0.66, s = largeur / CW;
        // Entrée : du mur (incliné, petit) pour le premier ; glissé depuis la droite pour les autres
        let x = 0, y = vertical ? 0.6 : 0.42, z = 0, rx = 0, ry = 0, rz = 0, sc = s, a = 1;
        if (i === 0) { const k = douce(seg(t, T.plonge - 0.2, T.plonge + 0.55)); rx = mix(-0.62, 0.04, k); rz = mix(0.36, 0, k); sc = mix(s * 0.45, s, k); z = mix(-1.5, 0, k); a = seg(t, T.plonge - 0.2, T.plonge + 0.05); }
        else { const k = sortie(seg(u, -0.1, 0.16)); x = mix(VW * 1.15, 0, k); ry = mix(-0.35, 0, k); a = seg(u, -0.1, -0.02); }
        // Dérive lente pendant le plan, puis sortie à gauche
        x += -u * 0.35; ry += 0.05 - u * 0.1;
        const ks = clamp((u - 0.9) / 0.2); if (ks > 0) { x -= sortie(ks) * VW * 1.15; ry += ks * 0.35; }
        if (i === plonges.length - 1 && ks > 0) { x += sortie(ks) * VW * 1.15; ry -= ks * 0.35; sc *= mix(1, 0.4, douce(ks)); a = 1 - ks; }
        m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(sc); fixeOpacite(m, a);
      });
    }
    // Le carrousel
    if (t > T.carrou - 0.3 && t < DUREE_SHOWREEL) {
      carrou.visible = true;
      const k = douce(seg(t, T.carrou - 0.3, T.carrou + 0.9)), kf = douce(seg(t, T.fin, T.fin + 1.1));
      const R = vertical ? 4.2 : 6.4;
      carrou.position.set(0, mix(-0.6, -0.35, k) + kf * 0.6, mix(-6, -R + 3.3, k) - kf * 3);
      carrou.rotation.set(vertical ? 0.08 : 0.12, (t - T.carrou) * 0.42 + (1 - k) * 1.2, 0);
      const pos = [];
      cCartes.forEach((m, i) => {
        const ang = (i / NC) * Math.PI * 2; m.position.set(Math.sin(ang) * R * mix(1, 0.2, kf), 0, Math.cos(ang) * R * mix(1, 0.2, kf)); m.rotation.set(0, ang, 0);
        m.scale.setScalar(vertical ? 1.1 : 1.32);
        const wp = new THREE.Vector3(); m.getWorldPosition(wp); pos.push([wp.z, m]);
        const face = Math.cos(ang + carrou.rotation.y); // 1 = de face
        fixeOpacite(m, seg(t, T.carrou - 0.3 + i * 0.03, T.carrou + 0.3 + i * 0.03) * mix(0.35, 1, clamp(face * 0.5 + 0.5)) * (1 - kf));
      });
      pos.sort((a, b) => a[0] - b[0]).forEach(([, m], j) => { m.userData.om.renderOrder = j * 2; m.userData.ec.renderOrder = j * 2 + 1; });
    }
    halos.forEach((h) => (h.material.opacity = h === halos[0] ? 0.5 : 0.15));
  }

  // Typographie (canvas 2D, par-dessus la 3D)
  const sortieC = document.createElement("canvas"); sortieC.width = W; sortieC.height = H; const ctx = sortieC.getContext("2d");
  const U = Math.min(W, H) / 1080; // unité : 1 px à 1080
  const police = (p, taille) => `${p} ${Math.round(taille * U)}px ${F}`;
  // Mots qui montent, flous puis nets ; les mots égaux à X.mot en couleur
  function phrase(txt, x, y, taille, t0, t, { poids = 700, couleur = C.texte, centre = true, pas = 0.09, accent = X.mot, sortieA = null } = {}) {
    const mots = txt.split(" "); ctx.font = police(poids, taille); ctx.textBaseline = "alphabetic";
    const esp = ctx.measureText(" ").width, larg = mots.reduce((a, m) => a + ctx.measureText(m).width, 0) + esp * (mots.length - 1);
    let cx = centre ? x - larg / 2 : x;
    mots.forEach((m, i) => {
      const k = sortie(seg(t, t0 + i * pas, t0 + i * pas + 0.55)); if (k <= 0) { cx += ctx.measureText(m).width + esp; return; }
      let a = k, dy = (1 - k) * taille * U * 0.45, fl = (1 - k) * 14;
      if (sortieA != null) { const s = seg(t, sortieA + i * 0.04, sortieA + 0.35 + i * 0.04); a *= 1 - s; dy -= s * taille * U * 0.3; fl += s * 10; }
      ctx.save(); ctx.globalAlpha = a; ctx.filter = fl > 0.3 ? `blur(${fl * U}px)` : "none";
      ctx.fillStyle = accent && m.replace(/[.,!]/g, "") === accent.replace(/[.,!]/g, "") ? C.accent : couleur; ctx.fillText(m, cx, y + dy); ctx.restore();
      cx += ctx.measureText(m).width + esp;
    });
  }
  function voile(a) { if (a <= 0) return; ctx.fillStyle = rgba(C.fond, a); ctx.fillRect(0, 0, W, H); }
  function vignette() { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function etiquette(txt, sous, t0, t1, t) {
    const k = sortie(seg(t, t0, t0 + 0.35)) * (1 - seg(t, t1 - 0.25, t1)); if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = k; const x = vertical ? W * 0.08 : W * 0.17, y = vertical ? H * 0.88 : H * 0.95;
    ctx.font = police(700, vertical ? 44 : 34); const l1 = ctx.measureText(txt).width; ctx.font = police(500, vertical ? 30 : 24); const l2 = ctx.measureText(sous).width;
    const pw = Math.max(l1, l2) + 56 * U, ph = (vertical ? 128 : 104) * U;
    ctx.fillStyle = "rgba(6,20,46,.78)"; rondi(ctx, x, y - ph + (1 - k) * 20 * U, pw, ph, 22 * U); ctx.fill();
    ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(x + 28 * U, y - ph + 40 * U, 6 * U, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = police(700, vertical ? 44 : 34); ctx.fillText(txt, x + 46 * U, y - ph + 52 * U + (1 - k) * 20 * U);
    ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.font = police(500, vertical ? 30 : 24); ctx.fillText(sous, x + 28 * U, y - 22 * U + (1 - k) * 20 * U); ctx.restore();
  }

  function typo(t) {
    const cx = W / 2, cy = H / 2, gros = vertical ? 118 : 132;
    // Ouverture
    if (t < T.mur + 0.4) {
      const monte = douce(seg(t, 0.95, 1.45)) * gros * U * 0.6;
      phrase(X.ouverture[0], cx, cy + gros * U * 0.35 - monte, gros, 0.25, t, { sortieA: T.mur - 0.35 });
      phrase(X.ouverture[1], cx, cy + gros * U * 0.35 - monte + gros * U * 1.2, gros, 1.15, t, { sortieA: T.mur - 0.25 });
    }
    // Sur le mur : grand titre au centre, sur un voile
    if (t > T.mur + 1.2 && t < T.plonge + 0.3) {
      const k = sortie(seg(t, T.mur + 1.2, T.mur + 1.8)) * (1 - seg(t, T.plonge - 0.45, T.plonge));
      voile(0.5 * k);
      ctx.save(); ctx.globalAlpha = k; ctx.font = police(600, vertical ? 40 : 34); ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.textAlign = "center"; ctx.fillText(X.murHaut, cx, cy - (vertical ? 95 : 88) * U); ctx.restore();
      ctx.textAlign = "left"; phrase(X.murGrand, cx, cy + (vertical ? 40 : 48) * U, vertical ? 104 : 128, T.mur + 1.35, t, { poids: 800, accent: "Bingoo!", sortieA: T.plonge - 0.45 });
    }
    // Étiquettes de la plongée
    const d = (T.carrou - T.plonge) / plonges.length;
    plonges.forEach((m, i) => { const e = E(i); etiquette(e.nom ?? "", e.quoi ?? "", T.plonge + i * d + 0.3, T.plonge + (i + 0.9) * d, t); });
    // Carrousel
    if (t > T.carrou + 0.4 && t < T.fin + 0.6) {
      const y = vertical ? H * 0.2 : H * 0.17;
      phrase(X.carrou, cx, y, vertical ? 76 : 70, T.carrou + 0.4, t, { poids: 700, sortieA: T.fin - 0.1 });
      phrase(X.carrou2, cx, y + (vertical ? 92 : 84) * U, vertical ? 76 : 70, T.carrou + 0.75, t, { poids: 700, accent: X.carrou2.replace(/[.,!]/g, "").split(" ").pop(), sortieA: T.fin });
    }
    // Fin : logo, phrase, adresse
    if (t > T.fin + 0.5) {
      const k = ressort(seg(t, T.fin + 0.5, T.fin + 1.3)), a = clamp(seg(t, T.fin + 0.5, T.fin + 0.8));
      if (o.logo) { const lh = (vertical ? 230 : 210) * U * k, lw = lh * (o.logo.width / o.logo.height); ctx.save(); ctx.globalAlpha = a; ctx.drawImage(o.logo, cx - lw / 2, cy - (vertical ? 300 : 250) * U - lh / 2 + (1 - k) * 30 * U, lw, lh); ctx.restore(); }
      phrase(X.fin, cx, cy + (vertical ? 0 : 10) * U, vertical ? 96 : 104, T.fin + 0.9, t, { poids: 800, accent: "" });
      phrase(X.fin2, cx, cy + (vertical ? 112 : 120) * U, vertical ? 96 : 104, T.fin + 1.25, t, { poids: 800, couleur: "rgba(255,255,255,.55)", accent: "Bingoo!" });
      const ka = sortie(seg(t, T.fin + 1.9, T.fin + 2.4));
      if (ka > 0) { ctx.save(); ctx.globalAlpha = ka; ctx.font = police(700, vertical ? 40 : 34); const tw = ctx.measureText(X.adresse).width, pw = tw + 70 * U, ph = 74 * U;
        ctx.fillStyle = C.accent; rondi(ctx, cx - pw / 2, cy + (vertical ? 200 : 200) * U + (1 - ka) * 16 * U, pw, ph, ph / 2); ctx.fill();
        ctx.fillStyle = C.fond; ctx.textAlign = "center"; ctx.fillText(X.adresse, cx, cy + (vertical ? 200 : 200) * U + ph * 0.66 + (1 - ka) * 16 * U); ctx.restore(); }
    }
  }

  // Flou de mouvement : sous-images moyennées (5 à l'export, 1 en aperçu)
  function dessinerA(t, fps = 30, apercu = false) {
    const n = apercu ? 1 : 5;
    for (let k = 0; k < n; k++) {
      poser(clamp(t + (n > 1 ? (k / (n - 1) - 0.5) * (0.85 / fps) : 0), 0, DUREE_SHOWREEL - 0.001)); rendu.render(scene, cam);
      ctx.globalAlpha = 1 / (k + 1); ctx.drawImage(gl, 0, 0);
    }
    ctx.globalAlpha = 1; ctx.filter = "none"; ctx.textAlign = "left"; vignette(); typo(t);
    // Ouverture et fermeture au noir
    const n0 = 1 - seg(t, 0, 0.35), n1 = seg(t, DUREE_SHOWREEL - 0.45, DUREE_SHOWREEL); if (n0 + n1 > 0) { ctx.fillStyle = `rgba(3,10,24,${Math.max(n0, n1)})`; ctx.fillRect(0, 0, W, H); }
    return sortieC;
  }
  return { canvas: sortieC, dessinerA, duree: DUREE_SHOWREEL, liberer: () => { rendu.dispose(); texEcran.forEach((x) => x.dispose()); telTex.forEach((x) => x.dispose()); } };
}
