// Style « Rubans » (30 nov. 2026, demande de Jean) : une boucle de motion design en 2D.
// Un mot et un point au sommet d'une arche de bandes imbriquées ; l'arche se replie dans le point, le mot change,
// puis des rubans de couleur jaillissent du point, la caméra plonge dedans, ils se croisent en grandes courbes,
// repartent, et un ruban ramène le point au sommet où l'arche se redéploie (boucle parfaite de 3,8 s).
// Mêmes mouvements quel que soit le client : ses mots, ses couleurs, sa police. Rendu image par image (dessinerA).

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const lisse = (k) => k * k * (3 - 2 * k);
const sortie = (k) => 1 - Math.pow(1 - k, 3); // décélère
const entree = (k) => k * k * k; // accélère
const ioc = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const seg = (t, a, b) => clamp((t - a) / (b - a));

export const BOUCLE_RUBANS = 3.8;
export const PALETTES_RUBANS = {
  chaleur: { fond: "#F3F2F2", encre: "#4A1036", bandes: ["#FAC3F7", "#4A1036", "#E8472C", "#F2D22E"], rubans: ["#F2D22E", "#FF3B14", "#4A1036", "#86D3F7", "#FAC3F7"] },
  bingoo: { fond: "#F3F3F1", encre: "#0B1B33", bandes: ["#C9DBFF", "#0B1B33", "#1765E8", "#D9F96B"], rubans: ["#D9F96B", "#1765E8", "#0B1B33", "#8FD3FF", "#C9DBFF"] },
};

/** Une courbe de Bézier cubique échantillonnée, pour dessiner un ruban entre deux fractions de sa longueur. */
function courbe(p0, p1, p2, p3, n = 64) {
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); }
  return pts;
}
function ruban(ctx, pts, a, b, largeur, couleur) {
  if (b <= a + 0.001) return;
  const n = pts.length - 1, i0 = Math.floor(a * n), i1 = Math.ceil(b * n);
  ctx.beginPath();
  const pt = (f) => { const x = f * n, i = Math.min(n - 1, Math.floor(x)), k = x - i; return [mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k)]; };
  const d = pt(a); ctx.moveTo(d[0], d[1]);
  for (let i = i0 + 1; i < i1; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  const f = pt(b); ctx.lineTo(f[0], f[1]);
  ctx.lineWidth = largeur; ctx.strokeStyle = couleur; ctx.lineCap = "butt"; ctx.lineJoin = "round"; ctx.stroke();
}

/**
 * @param o.mots     les mots qui alternent (le nom, puis une promesse, puis…), en minuscules de préférence
 * @param o.palette  { fond, encre, bandes[4] (de l'extérieur vers l'intérieur), rubans[5] }
 * @param o.boucles  nombre de boucles dans la vidéo (3 par défaut, 11,4 s)
 */
export function creerRubans(o) {
  const W = o.largeur ?? 1920, H = o.hauteur ?? 1080, U = Math.min(W / 1500, H / 844);
  const P = o.palette ?? PALETTES_RUBANS.bingoo, mots = (o.mots?.length ? o.mots : ["bingoo", "idées sans fin"]).map(String);
  const boucles = o.boucles ?? 3, duree = BOUCLE_RUBANS * boucles;
  const police = o.police ?? "'DM Sans', 'Plus Jakarta Sans', system-ui, sans-serif";
  const cv = Object.assign(document.createElement("canvas"), { width: W, height: H }), ctx = cv.getContext("2d");
  const cx = W / 2, cy = 406 * (H / 844), R = 29 * U; // le point au sommet

  // L'arche : 4 tentes imbriquées, chacune bordée de deux courbes qui partent du sommet (coordonnées de la maquette 1500×844)
  const S = (x, y) => [cx + (x - 750) * U, cy + (y - 406) * U];
  const tentes = [
    { g: [S(735, 420), S(560, 680), S(330, 790), S(-200, 850)], d: [S(770, 392), S(1010, 450), S(1230, 610), S(1400, 900)] },
    { g: [S(772, 446), S(660, 650), S(530, 760), S(380, 870)], d: [S(772, 446), S(960, 560), S(1110, 700), S(1220, 880)] },
    { g: [S(796, 528), S(740, 660), S(660, 760), S(570, 870)], d: [S(796, 528), S(880, 620), S(960, 740), S(1040, 880)] },
    { g: [S(811, 643), S(790, 740), S(760, 810), S(730, 870)], d: [S(811, 643), S(845, 720), S(870, 800), S(890, 880)] },
  ].map((x) => ({ g: courbe(...x.g, 48), d: courbe(...x.d, 48) }));

  const RMAX = Math.hypot(W, H);
  function arche(ouvre) { // ouvre : 0 (replié dans le point) → 1 (déployé) ; chaque bande s'étend depuis le sommet
    if (ouvre <= 0) return;
    tentes.forEach((te, k) => {
      const v = clamp(ouvre * 1.3 - k * 0.1); if (v <= 0) return;
      // La bande se resserre et rapetisse vers le sommet (ou en ressort), les bandes intérieures d'abord
      const sx = lisse(v), sy = Math.pow(lisse(v), 0.8);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sx * mix(0.55, 1, sx), sy); ctx.translate(-cx, -cy);
      ctx.beginPath(); ctx.moveTo(te.g[0][0], te.g[0][1]);
      for (const q of te.g) ctx.lineTo(q[0], q[1]);
      for (let i = te.d.length - 1; i >= 0; i--) ctx.lineTo(te.d[i][0], te.d[i][1]);
      ctx.closePath(); ctx.fillStyle = P.bandes[k % P.bandes.length]; ctx.fill(); ctx.restore();
    });
  }
  function point(x, y, r = R) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = P.encre; ctx.fill(); }
  function mot(texte, alpha, x = cx, y = cy - 85 * U) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = P.encre; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    const lignes = texte.length > 14 && texte.includes(" ") ? [texte.slice(0, texte.indexOf(" ", Math.floor(texte.length / 2) - 3) + 1 || texte.length).trim(), texte.slice((texte.indexOf(" ", Math.floor(texte.length / 2) - 3) + 1) || texte.length).trim()].filter(Boolean) : [texte];
    const taille = (lignes.length > 1 ? 58 : 74) * U; ctx.font = `500 ${taille}px ${police}`;
    try { ctx.letterSpacing = "-0.01em"; } catch { /* navigateur ancien */ }
    lignes.forEach((l, i) => ctx.fillText(l, x, y - (lignes.length - 1 - i) * taille * 1.05));
    ctx.restore();
  }

  // Les rubans qui jaillissent du point : éventail vers la droite, la caméra plonge dedans, puis ils deviennent de grandes
  // courbes plein écran qui se croisent (chacune a son trajet), et repartent en se rétractant
  const nR = P.rubans.length, N = 72;
  const TOURBILLON = [ // trajets plein écran (fractions de l'écran), animés par une phase
    (a) => [[-0.1, 0.95 - 0.2 * a], [0.3, 0.55 + 0.3 * a], [0.55, 0.05 + 0.4 * a], [1.15, -0.05 + 0.2 * a]],
    (a) => [[-0.1, 0.15 + 0.3 * a], [0.4, 0.05 + 0.5 * a], [0.7, 0.75 - 0.4 * a], [1.1, 0.5 + 0.3 * a]],
    (a) => [[0.15 + 0.3 * a, 1.1], [0.2 + 0.2 * a, 0.5], [0.6 - 0.2 * a, 0.3], [1.1, 0.2 + 0.5 * a]],
    (a) => [[-0.1, 0.5 + 0.2 * a], [0.35, 0.9 - 0.3 * a], [0.75, 0.2 + 0.4 * a], [0.95 - 0.3 * a, -0.1]],
    (a) => [[0.05 + 0.5 * a, -0.1], [0.3 + 0.3 * a, 0.6], [0.6, 1.0 - 0.3 * a], [1.1, 0.85 - 0.3 * a]],
  ];
  function rubans(t) { // t de 0 à 1 sur la phase « rubans »
    const jet = sortie(seg(t, 0, 0.26)), plonge = ioc(seg(t, 0.1, 0.42)), tourne = ioc(seg(t, 0.34, 0.56)), sorti = entree(seg(t, 0.74, 1));
    const z = mix(1, 7, plonge), fx = cx + mix(0, 260, plonge) * U, fy = cy + mix(0, 40, plonge) * U;
    const ecran = (q) => [W / 2 + (q[0] - fx) * z, H / 2 + (q[1] - fy) * z];
    for (let k = 0; k < nR; k++) {
      // L'éventail (dans le monde, vu par la caméra qui plonge)
      const ang = (-18 + k * 9) * (Math.PI / 180), long = 700 * U;
      const p0 = [cx, cy], p3 = [cx + Math.cos(ang) * long, cy + Math.sin(ang) * long];
      const eventail = courbe(p0, [cx + Math.cos(ang) * long * 0.33, cy + Math.sin(ang) * long * 0.33], [cx + Math.cos(ang) * long * 0.66, cy + Math.sin(ang) * long * 0.66 + 30 * U * Math.sin(k)], p3, N).map(ecran);
      // Le tourbillon (plein écran), qui ondule tant qu'il est là
      const a = 0.5 + 0.5 * Math.sin(t * 11 + k * 1.3);
      const tb = courbe(...TOURBILLON[k % TOURBILLON.length](a).map(([x, y]) => [x * W, y * H]), N);
      const pts = eventail.map((q, i) => [mix(q[0], tb[i][0], tourne), mix(q[1], tb[i][1], tourne)]);
      const larg = mix((11 + (k % 3) * 2) * U * z, (95 + (k % 3) * 25) * U, tourne);
      // Pendant le tourbillon, chaque ruban glisse le long de son trajet (fenêtre qui avance), puis file hors champ
      const glisse = seg(t, 0.4, 0.95) * (0.3 + 0.06 * k);
      const tete = Math.min(1, jet * (0.75 + k * 0.05) + tourne);
      const queue = glisse + sorti * 1.05;
      ruban(ctx, pts, Math.min(queue, tete), tete, larg, P.rubans[k]);
    }
  }

  function dessinerA(tg) {
    const k = Math.floor(tg / BOUCLE_RUBANS) % boucles, t = tg - Math.floor(tg / BOUCLE_RUBANS) * BOUCLE_RUBANS;
    const motA = mots[(2 * k) % mots.length], motB = mots[(2 * k + 1) % mots.length], motSuivant = mots[(2 * k + 2) % mots.length];
    ctx.fillStyle = P.fond; ctx.fillRect(0, 0, W, H);
    // 0 → 0,55 s : l'arche se replie dans le point ; 3,15 → 3,8 s : elle se redéploie (boucle)
    const replie = 1 - lisse(seg(t, 0, 0.52)), redeploie = sortie(seg(t, 3.12, 3.75));
    arche(Math.max(t < 1 ? replie : 0, t > 3 ? redeploie : 0));
    // Le mot : A au début, B pendant la pause, le suivant à la fin de la boucle
    mot(motA, 1 - seg(t, 0.5, 0.62)); mot(motB, seg(t, 0.58, 0.7) * (1 - seg(t, 1.25, 1.4)), cx, cy - 70 * U); mot(motSuivant, seg(t, 3.05, 3.25));
    // Les rubans
    if (t > 0.95 && t < 3.15) rubans(seg(t, 0.95, 3.12));
    // Le point : fixe, avalé par la plongée, puis ramené au sommet par un ruban (avec sa traînée)
    if (t < 1.2) point(cx, cy, R * (1 + 0.12 * Math.sin(seg(t, 0.55, 0.95) * Math.PI)));
    const retour = seg(t, 2.75, 3.12);
    if (retour > 0 && t < 3.8) {
      const pts = courbe([cx - 520 * U, cy + 330 * U], [cx - 300 * U, cy + 290 * U], [cx - 120 * U, cy + 180 * U], [cx, cy]);
      const e = ioc(retour), i = Math.round(e * (pts.length - 1));
      ruban(ctx, pts, Math.max(0, e - 0.35), e, 46 * U * (1 - e * 0.4), P.bandes[0]);
      point(pts[i][0], pts[i][1], R * mix(0.85, 1, e));
    }
    if (t >= 3.12) point(cx, cy);
    return cv;
  }
  return { canvas: cv, dessinerA, duree };
}
