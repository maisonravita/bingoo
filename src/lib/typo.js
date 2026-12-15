// Style « Typo cinétique » (30 nov. 2026) : une affiche suisse qui bouge. Des mots géants qui claquent sur des aplats
// de couleur, des photos qui apparaissent à l'intérieur des lettres, une liste qui défile comme un tableau d'affichage,
// des bandes de texte qui filent en sens contraires, puis la phrase de fin mot par mot et le logo.
// Tout vient du membre : son nom, ses mots, ses photos (celles de son site), sa couleur. 2D pure, 16:9 ou 9:16, 20 s.

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sortie = (k) => 1 - Math.pow(1 - clamp(k), 4);
const douce = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const hex = (h, d) => (/^#[0-9a-f]{6}$/i.test(h ?? "") ? h : d);
function rondi(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function couvre(g, img, x, y, w, h, dx = 0, dy = 0, zoom = 1) { const k = Math.max(w / img.width, h / img.height) * zoom, sw = w / k, sh = h / k; g.drawImage(img, clamp((img.width - sw) / 2 + dx * img.width, 0, img.width - sw), clamp((img.height - sh) / 2 + dy * img.height, 0, img.height - sh), sw, sh, x, y, w, h); }

export const DUREE_TYPO = 20;
const T = { mot: 0.2, lettres: 2.4, liste: 5.6, grille: 8.8, bandes: 11.6, phrase: 14.6, fin: 17.4 };

export function creerTypo(o) {
  const W = o.largeur ?? 1920, H = o.hauteur ?? 1080, vertical = H > W;
  const C = { nuit: hex(o.couleurs?.nuit, "#0B1B33"), accent: hex(o.couleurs?.accent, "#D9F96B"), vif: hex(o.couleurs?.vif, "#1765E8"), blanc: "#F6F4EF" };
  const F = o.police ?? "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
  const X = { ouverture: ["UNE", "IDÉE."], geant: "SITES", liste: ["Sites web", "Logiciels SaaS", "Vidéos", "Apps web", "Blogs"], listeTitre: "Ce que Bingoo! construit", grille: ["Une phrase.", "Un vrai rendu.", "En ligne."], bande: "BINGOO!", bande2: "UNE PHRASE SUFFIT", phrase: ["Donne", "vie", "à", "ton", "idée."], accentPhrase: "vie", adresse: "bingoo.fr", ...(o.textes ?? {}) };
  const photos = (o.photos ?? []).filter(Boolean); const P = (i) => photos.length ? photos[((i % photos.length) + photos.length) % photos.length] : null;
  let logoNuit = null;
  if (o.logo) { logoNuit = document.createElement("canvas"); logoNuit.width = o.logo.width; logoNuit.height = o.logo.height; const lg = logoNuit.getContext("2d"); lg.drawImage(o.logo, 0, 0); lg.globalCompositeOperation = "source-in"; lg.fillStyle = hex(o.couleurs?.nuit, "#0B1B33"); lg.fillRect(0, 0, logoNuit.width, logoNuit.height); }
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  const U = Math.min(W, H) / 1080, font = (p, s) => `${p} ${Math.round(s)}px ${F}`;
  // Le plus grand corps qui tient dans une largeur
  const ajuste = (txt, poids, larg, max) => { g.font = font(poids, 100); const w = g.measureText(txt).width; return Math.min(max, (100 * larg) / Math.max(1, w)); };
  const fond = (c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };

  function dessiner(t) {
    g.save(); g.textBaseline = "alphabetic"; g.textAlign = "left"; g.filter = "none";
    // 1. Deux mots qui claquent, fond qui bascule
    if (t < T.lettres) {
      const coupe = t > T.mot + 0.9; fond(coupe ? C.accent : C.nuit);
      X.ouverture.forEach((m, i) => {
        const t0 = T.mot + i * 0.9; if (t < t0) return; const k = sortie(seg(t, t0, t0 + 0.28));
        const taille = ajuste(m, 800, W * (vertical ? 0.82 : 0.6), H * (vertical ? 0.2 : 0.36)) * mix(1.35, 1, k);
        g.font = font(800, taille); g.fillStyle = coupe ? C.nuit : "#fff"; g.textAlign = "center";
        const y = coupe ? (vertical ? H * (0.47 + i * 0.17) : H * (0.43 + i * 0.37)) : (vertical ? H * 0.56 : H * 0.62);
        g.globalAlpha = clamp(k * 2); g.fillText(m, W / 2, y + (1 - k) * 40 * U); g.globalAlpha = 1;
      });
      // Un trait qui traverse au moment de la bascule
      const kt = seg(t, T.mot + 0.85, T.mot + 1.15); if (kt > 0 && kt < 1) { g.fillStyle = C.vif; g.fillRect(0, H * 0.5 - 6 * U, W * douce(kt), 12 * U); }
    }
    // 2. Un mot géant, une photo qui vit dans ses lettres, puis qui envahit l'écran
    else if (t < T.liste) {
      const u = t - T.lettres, d = T.liste - T.lettres; fond(C.blanc);
      const taille = ajuste(X.geant, 800, W * 0.94, H * (vertical ? 0.3 : 0.62)), ph = P(0);
      const [m, gm] = [document.createElement("canvas"), null]; m.width = W; m.height = H; const gg = m.getContext("2d");
      gg.font = font(800, taille); gg.textAlign = "center"; gg.textBaseline = "middle";
      const ouvre = douce(seg(u, d * 0.58, d * 0.95)); // la photo sort des lettres
      gg.fillStyle = "#000"; gg.fillText(X.geant, W / 2, H * 0.53);
      if (ouvre > 0) { gg.beginPath(); gg.arc(W / 2, H / 2, Math.hypot(W, H) * 0.55 * ouvre, 0, Math.PI * 2); gg.fill(); }
      gg.globalCompositeOperation = "source-in";
      if (ph) couvre(gg, ph, 0, 0, W, H, mix(-0.08, 0.08, u / d), 0, mix(1.25, 1.05, u / d)); else { gg.fillStyle = C.vif; gg.fillRect(0, 0, W, H); }
      const ke = sortie(seg(u, 0, 0.45)); g.save(); g.globalAlpha = ke; g.translate(W / 2, H / 2); g.scale(mix(0.92, 1, ke), mix(0.92, 1, ke)); g.translate(-W / 2, -H / 2); g.drawImage(m, 0, 0); g.restore();
      // Contour du mot par-dessus, qui s'efface quand la photo s'ouvre
      g.font = font(800, taille); g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 2.5 * U; g.strokeStyle = `rgba(11,27,51,${0.35 * (1 - ouvre)})`; g.strokeText(X.geant, W / 2, H * 0.53);
    }
    // 3. La liste, comme un tableau d'affichage : le mot du moment en plein, les autres en contour
    else if (t < T.grille) {
      fond(C.nuit); const u = t - T.liste, d = T.grille - T.liste, n = X.liste.length;
      const pas = d / n, actif = Math.min(n - 1, Math.floor(u / pas)), glisse = douce(clamp((u - actif * pas) / 0.35));
      const taille = Math.min(...X.liste.map((m) => ajuste(m, 800, W * (vertical ? 0.84 : 0.5), H * 0.15))), ligne = taille * 1.12;
      const x = vertical ? W * 0.08 : W * 0.1, y0 = H * 0.55 - (actif - 1 + glisse) * ligne;
      g.save(); g.beginPath(); g.rect(0, H * 0.22, W, H * 0.78); g.clip();
      X.liste.forEach((m, i) => {
        const y = y0 + i * ligne; if (y < -ligne || y > H + ligne) return; g.font = font(800, taille);
        if (i === actif) { g.fillStyle = "#fff"; g.fillText(m, x, y); } else { g.lineWidth = 2 * U; g.strokeStyle = "rgba(255,255,255,.28)"; g.strokeText(m, x, y); }
      });
      g.restore(); g.font = font(600, 30 * U); g.fillStyle = C.accent; g.fillText(X.listeTitre.toUpperCase(), x, H * (vertical ? 0.12 : 0.14));
      // La photo du mot du moment, à droite
      const ph = P(actif + 1); if (ph && !vertical) { const kp = sortie(seg(u - actif * pas, 0, 0.4)); g.save(); rondi(g, W * 0.64, H * 0.2, W * 0.3, H * 0.6, 28 * U); g.clip(); g.globalAlpha = kp; couvre(g, ph, W * 0.64, H * 0.2, W * 0.3, H * 0.6, 0, 0, mix(1.2, 1.05, kp)); g.restore(); }
    }
    // 4. La grille : quatre photos, une phrase par case qui arrive en glissant, cases qui s'ouvrent en cascade
    else if (t < T.bandes) {
      fond(C.blanc); const u = t - T.grille, cols = vertical ? 2 : 3, rows = vertical ? 3 : 2, gap = 14 * U, cw = (W - gap * (cols + 1)) / cols, ch = (H - gap * (rows + 1)) / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c, k = sortie(seg(u, i * 0.12, i * 0.12 + 0.5)), x = gap + c * (cw + gap), y = gap + r * (ch + gap);
        g.save(); rondi(g, x, y + (1 - k) * 60 * U, cw, ch, 22 * U); g.clip();
        if (i % (vertical ? 3 : 4) === 1) { g.fillStyle = i % 2 ? C.accent : C.nuit; g.fillRect(x, y, cw, ch); const txt = X.grille[Math.floor(i / 2) % X.grille.length];
          g.font = font(800, ajuste(txt, 800, cw * 0.8, ch * 0.3)); g.fillStyle = i % 2 ? C.nuit : "#fff"; g.textAlign = "left"; g.fillText(txt, x + cw * 0.1, y + ch * 0.62 + (1 - sortie(seg(u, i * 0.12 + 0.3, i * 0.12 + 0.8))) * 40 * U); }
        else { const ph = P(i + 3); if (ph) couvre(g, ph, x, y, cw, ch, 0, 0, mix(1.15, 1.02, seg(u, 0, 2.8))); else { g.fillStyle = C.vif; g.fillRect(x, y, cw, ch); } }
        g.restore();
      }
    }
    // 5. Des bandes de texte géant qui filent en sens contraires, une photo qui monte au centre
    else if (t < T.phrase) {
      fond(C.vif); const u = t - T.bandes, taille = H * (vertical ? 0.12 : 0.2), n = vertical ? 6 : 4;
      for (let r = 0; r < n; r++) {
        const txt = (r % 2 ? X.bande2 : X.bande) + "   "; g.font = font(800, taille); const w = g.measureText(txt).width, sens = r % 2 ? 1 : -1, v = (0.28 + r * 0.04) * W;
        let x = ((sens * u * v) % w) - w; const y = H * (r + 0.78) / n;
        for (; x < W; x += w) { if (r % 2) { g.lineWidth = 2.5 * U; g.strokeStyle = "rgba(255,255,255,.55)"; g.strokeText(txt, x, y); } else { g.fillStyle = r === 0 ? C.accent : "#fff"; g.fillText(txt, x, y); } }
      }
      const ph = P(7), k = sortie(seg(u, 0.4, 1.2)), ks = seg(u, 2.4, 3.0); if (ph) { const pw = (vertical ? 0.7 : 0.38) * W, phh = pw * 0.66, x = (W - pw) / 2, y = mix(H, (H - phh) / 2, k) - ks * H * 0.1;
        g.save(); g.globalAlpha = 1 - ks; g.translate(W / 2, H / 2); g.rotate(mix(0.12, -0.03, k)); g.translate(-W / 2, -H / 2); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 60 * U; g.shadowOffsetY = 30 * U; rondi(g, x, y, pw, phh, 24 * U); g.fillStyle = "#fff"; g.fill(); g.shadowColor = "transparent"; g.clip(); couvre(g, ph, x, y, pw, phh); g.restore(); }
    }
    // 6. La phrase de fin : un mot par coupe, chacun sur sa couleur
    else if (t < T.fin) {
      const u = t - T.phrase, n = X.phrase.length, pas = (T.fin - T.phrase - 0.6) / n, i = Math.min(n - 1, Math.floor(u / pas));
      const fonds = [C.nuit, C.accent, C.blanc, C.vif, C.nuit], encres = [C.blanc, C.nuit, C.nuit, C.blanc, C.accent];
      const derniere = u > n * pas; fond(derniere ? C.nuit : fonds[i % fonds.length]);
      if (!derniere) { const m = X.phrase[i], k = sortie(seg(u - i * pas, 0, 0.22)); g.font = font(800, ajuste(m, 800, W * (m.length < 4 ? 0.4 : 0.82), H * 0.62) * mix(1.25, 1, k)); g.fillStyle = m.replace(/[.,!]/g, "") === X.accentPhrase ? (fonds[i % fonds.length] === C.accent ? C.nuit : C.accent) : encres[i % encres.length]; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(m, W / 2, H * 0.52); }
      else { g.font = font(800, ajuste(X.phrase.join(" "), 800, W * 0.86, H * 0.16)); g.textAlign = "center"; g.textBaseline = "middle"; const mots = X.phrase; let tot = mots.reduce((a, m) => a + g.measureText(m + " ").width, 0), x = W / 2 - tot / 2;
        g.textAlign = "left"; mots.forEach((m) => { g.fillStyle = m.replace(/[.,!]/g, "") === X.accentPhrase ? C.accent : "#fff"; g.fillText(m, x, H * 0.52); x += g.measureText(m + " ").width; }); }
    }
    // 7. Le logo et l'adresse
    else {
      const u = t - T.fin; fond(C.accent);
      const k = sortie(seg(u, 0, 0.5)); if (o.logo) { const lh = H * (vertical ? 0.13 : 0.24) * mix(0.7, 1, k), lw = lh * o.logo.width / o.logo.height; g.globalAlpha = clamp(k * 1.5); g.drawImage(logoNuit, W / 2 - lw / 2, H * 0.4 - lh / 2, lw, lh); g.globalAlpha = 1; }
      const ka = sortie(seg(u, 0.35, 0.9)); g.font = font(800, (vertical ? 70 : 84) * U); g.textAlign = "center"; g.fillStyle = C.nuit; g.globalAlpha = ka; g.fillText(X.adresse, W / 2, H * (vertical ? 0.55 : 0.7) + (1 - ka) * 30 * U); g.globalAlpha = 1;
    }
    g.restore();
    // Grain léger, toujours le même motif décalé (pas de scintillement)
    const fin = seg(t, DUREE_TYPO - 0.35, DUREE_TYPO), debut = 1 - seg(t, 0, 0.2); if (fin + debut > 0) { g.fillStyle = `rgba(0,0,0,${Math.max(fin, debut)})`; g.fillRect(0, 0, W, H); }
    return cv;
  }
  // Coupes franches : pas de flou de mouvement (une seule image par instant)
  return { canvas: cv, dessinerA: (t) => dessiner(clamp(t, 0, DUREE_TYPO - 0.001)), duree: DUREE_TYPO, liberer: () => {} };
}
