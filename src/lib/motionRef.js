// Allures de motion design tirées des vidéos de référence de Jean (4 déc. 2026). Chaque allure a sa police, son fond et
// ses propres scènes ; les textes viennent du scénario écrit par l'IA (mêmes champs que les autres allures : texte, accent,
// items, avant…) et l'ordre des scènes est imposé côté serveur (supabase/functions/_shared/motion-recettes.ts).
// Aucune image générée : tout est dessiné (formes, lumière, typographie).

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pr = (t, a, b) => cl((t - a) / (b - a));
const eo = (x) => 1 - Math.pow(1 - cl(x), 3);
const e5 = (x) => 1 - Math.pow(1 - cl(x), 5);
const eio = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const rs = (x) => { if (x <= 0) return 0; if (x >= 1) return 1; const z = 0.62, w = 10, wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * x)); };
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const txt = (x) => (typeof x === "string" ? x : String(x?.texte ?? "")).trim();
const elems = (e, n = 8) => (e?.items ?? []).map(txt).filter(Boolean).slice(0, n);
const net = (m) => String(m ?? "").toLowerCase().replace(/[.,!?;:«»"'’()]/g, "");
const estAcc = (m, e) => { const a = String(e?.accent ?? "").toLowerCase().split(/\s+/).map(net).filter(Boolean); return a.length > 0 && a.includes(net(m)); };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function police(ctx, s, taille, poids = 700, it = false) { ctx.font = `${it ? "italic " : ""}${poids} ${Math.max(1, taille)}px ${s.F}`; }
function esp(ctx, v) { try { ctx.letterSpacing = v; } catch { /* navigateur sans espacement */ } }
function larg(ctx, s, t, taille, poids = 700) { police(ctx, s, taille, poids); return ctx.measureText(t).width; }
// La taille pour qu'une ligne tienne dans « max »
function fit(ctx, s, t, taille, max, poids = 700) { const w = larg(ctx, s, t, taille, poids); return w > max ? (taille * max) / w : taille; }
function couper(ctx, t, max) {
  const ms = String(t || "").split(/\s+/).filter(Boolean), out = []; let l = "";
  for (const m of ms) { const e = l ? `${l} ${m}` : m; if (ctx.measureText(e).width > max && l) { out.push(l); l = m; } else l = e; }
  if (l) out.push(l); return out;
}
// Place les mots d'un texte (centré, à gauche ou à droite) en au plus « nl » lignes : renvoie chaque mot et sa position
function placer(ctx, s, t, { taille, poids = 700, max, nl = 4, inter = 1.12, al = "center", x0, y0, maj = false }) {
  let tt = taille, src = maj ? String(t).toUpperCase() : String(t ?? ""); police(ctx, s, tt, poids); let ls = couper(ctx, src, max);
  for (let k = 0; k < 30 && (ls.length > nl || ls.some((l) => ctx.measureText(l).width > max * 1.001)); k++) { tt *= 0.93; police(ctx, s, tt, poids); ls = couper(ctx, src, max); }
  const sp = ctx.measureText(" ").width, out = []; let i = 0;
  ls.forEach((l, k) => {
    const wl = ctx.measureText(l).width; let x = al === "center" ? x0 - wl / 2 : al === "right" ? x0 - wl : x0; const y = y0 + (k - (ls.length - 1) / 2) * tt * inter;
    l.split(" ").forEach((m) => { const w = ctx.measureText(m).width; out.push({ m, x, y, w, k, i: i++ }); x += w + sp; });
  });
  return { taille: tt, mots: out, lignes: ls, sp };
}
function ecrire(ctx, s, t, x, y, { taille, poids = 700, couleur = "#fff", al = "center", a = 1, dy = 0, dx = 0, flou = 0, ls = null, it = false, base = "middle", ech = 1 }) {
  if (a <= 0.002 || !t) return;
  ctx.save(); ctx.globalAlpha *= cl(a); if (flou > 0.5 && "filter" in ctx) ctx.filter = `blur(${flou}px)`;
  police(ctx, s, taille, poids, it); if (ls != null) esp(ctx, ls); ctx.fillStyle = couleur; ctx.textAlign = al; ctx.textBaseline = base;
  if (ech !== 1) { ctx.translate(x + dx, y + dy); ctx.scale(ech, ech); ctx.fillText(t, 0, 0); } else ctx.fillText(t, x + dx, y + dy);
  ctx.restore();
}
function halo(ctx, x, y, r, couleur, a = 1) {
  if (r <= 0 || a <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, couleur.replace("A", String(0.9 * a))); g.addColorStop(0.4, couleur.replace("A", String(0.35 * a))); g.addColorStop(1, couleur.replace("A", "0"));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function remplir(ctx, W, H, c) { ctx.fillStyle = c; ctx.fillRect(-W, -H, W * 3, H * 3); }
function degradeV(ctx, W, H, arrets) { const g = ctx.createLinearGradient(0, 0, 0, H); arrets.forEach(([k, c]) => g.addColorStop(k, c)); ctx.fillStyle = g; ctx.fillRect(-W, -2, W * 3, H + 4); }
// Le logo du membre s'il en a un (plaque blanche), sinon rien
function logoMembre(ctx, s, cx, cy, h) { return s.plaque ? s.plaque(cx, cy, h) : false; }
function fleche(ctx, x, y, L, ang, couleur, ep) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = couleur; ctx.lineWidth = ep; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.moveTo(L / 2 - L * 0.38, -L * 0.38); ctx.lineTo(L / 2, 0); ctx.lineTo(L / 2 - L * 0.38, L * 0.38); ctx.stroke(); ctx.restore();
}
function etoileN(ctx, x, y, R, r, n, rot = 0) { ctx.beginPath(); for (let k = 0; k < n * 2; k++) { const a = rot + (k * Math.PI) / n, q = k % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); }

// ───────────────────────── Menthe (réf. « lute ») : nuit vert sapin, menthe vive, mots surlignés, pilules empilées
const MENTHE = "#36F5B4", MENTHE_F = "#04110F";
function marqueMenthe(ctx, x, y, T, p = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.fillStyle = MENTHE; ctx.shadowColor = "rgba(54,245,180,.55)"; ctx.shadowBlur = T * 0.5;
  rr(ctx, -T * 0.5, -T * 0.5, T * 0.34, T * 0.78, T * 0.06); ctx.fill(); rr(ctx, -T * 0.5, T * 0.04, T, T * 0.3, T * 0.06); ctx.fill(); rr(ctx, T * 0.12, -T * 0.16, T * 0.3, T * 0.32, T * 0.06); ctx.fill();
  ctx.restore();
}
const menthe = {
  police: "Inter Tight", fond: "noir",
  decor(ctx, s) {
    const { W, H, t } = s; remplir(ctx, W, H, MENTHE_F);
    const R = Math.max(W, H) * 0.62, x = W * (0.5 + Math.sin(t * 0.3) * 0.08), y = H * (0.5 + Math.cos(t * 0.25) * 0.05), g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, "rgba(26,92,74,.75)"); g.addColorStop(0.55, "rgba(10,48,40,.35)"); g.addColorStop(1, "rgba(4,17,15,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
  scenes: {
    aplat(ctx, s, e) {
      const { W, H, t, m } = s, nom = e.texte || s.nom, p = rs(pr(t, 0.05, 0.75)), T = m * 0.13, tn = fit(ctx, s, nom, m * 0.15, W * 0.62, 600), wn = larg(ctx, s, nom, tn, 600), tot = T * 1.15 + wn, x0 = W / 2 - tot / 2;
      const q = e5(pr(t, 0.45, 1.1)), dx = (1 - q) * tot * 0.25;
      marqueMenthe(ctx, x0 + T / 2 + dx, H / 2, T, p);
      ctx.save(); ctx.beginPath(); ctx.rect(x0 + T * 1.05 + dx, 0, W, H); ctx.clip(); ecrire(ctx, s, nom, x0 + T * 1.15 + dx - (1 - q) * wn, H / 2 + tn * 0.04, { taille: tn, poids: 600, al: "left", ls: "-0.03em" }); ctx.restore();
    },
    mots(ctx, s, e) {
      const { W, H, t, m, vertical } = s, P = placer(ctx, s, e.texte || "", { taille: m * (vertical ? 0.105 : 0.09), poids: 500, max: W * (vertical ? 0.78 : 0.6), nl: 4, inter: 1.28, al: "left", x0: W * (vertical ? 0.11 : 0.2), y0: H / 2 });
      P.mots.forEach((w) => {
        const p = e5(pr(t, 0.1 + w.i * 0.11, 0.6 + w.i * 0.11)); if (p <= 0) return; const acc = estAcc(w.m, e), ta = P.taille;
        ctx.save(); ctx.beginPath(); ctx.rect(w.x - ta, w.y - ta * 0.75, w.w + ta * 2, ta * 1.5); ctx.clip();
        if (acc) { const q = e5(pr(t, 0.25 + w.i * 0.11, 0.75 + w.i * 0.11)); ctx.fillStyle = MENTHE; ctx.shadowColor = "rgba(54,245,180,.6)"; ctx.shadowBlur = ta * 0.6; rr(ctx, w.x - ta * 0.18, w.y - ta * 0.62, (w.w + ta * 0.36) * q, ta * 1.22, ta * 0.08); ctx.fill(); ctx.shadowBlur = 0; }
        ecrire(ctx, s, w.m, w.x, w.y, { taille: ta, poids: acc ? 600 : 500, couleur: acc ? MENTHE_F : "#F2FFF9", al: "left", dy: (1 - p) * ta * 1.1, ls: "-0.02em" }); ctx.restore();
      });
    },
    pastille(ctx, s, e) {
      const { W, H, t, m } = s, T = e.texte || "", ta = fit(ctx, s, T, m * 0.06, W * 0.8, 500); police(ctx, s, ta, 500); const wt = ctx.measureText(T).width; let x = W / 2 - wt / 2;
      const k = 1 + t * 0.02; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.translate(-W / 2, -H / 2);
      [...T].forEach((ch, i) => { police(ctx, s, ta, 500); const w = ctx.measureText(ch).width, p = eo(pr(t, 0.1 + i * 0.025, 0.45 + i * 0.025)); ecrire(ctx, s, ch, x, H / 2, { taille: ta, poids: 500, al: "left", a: p, flou: (1 - p) * 8, couleur: "#E9FFF7" }); x += w; });
      ctx.restore();
    },
    impact(ctx, s, e) {
      const { W, H, t, m } = s, q = e5(pr(t, 0, 0.42));
      ctx.save(); ctx.beginPath(); ctx.rect(W * (1 - q), 0, W, H); ctx.clip(); remplir(ctx, W, H, MENTHE);
      const T = String(e.texte || "").toUpperCase(), ta = fit(ctx, s, T, m * 0.2, W * 0.8, 800), y = H / 2 + ta * 0.25;
      if (e.avant) ecrire(ctx, s, e.avant, W * 0.1, y - ta * 0.95, { taille: ta * 0.4, poids: 500, couleur: "#06231C", al: "left", a: eo(pr(t, 0.3, 0.6)), dx: (1 - eo(pr(t, 0.3, 0.7))) * 40 });
      ecrire(ctx, s, T, W / 2, y, { taille: ta, poids: 800, couleur: "#06231C", a: eo(pr(t, 0.35, 0.6)), dx: (1 - e5(pr(t, 0.35, 0.8))) * W * 0.15, ls: "-0.03em", ech: 1 + t * 0.03 });
      ctx.restore();
    },
    cartes(ctx, s, e) {
      const { W, H, t, m, vertical } = s, it = elems(e, 3), n = Math.max(1, it.length), gap = vertical ? H * 0.17 : H * 0.2, y0 = H / 2 - ((n - 1) * gap) / 2 + (e.texte ? m * 0.07 : 0);
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, y0 - m * 0.2, { taille: fit(ctx, s, e.texte, m * 0.06, W * 0.84, 500), poids: 500, couleur: "#E9FFF7", a: eo(pr(t, 0, 0.4)) });
      const fil = eio(pr(t, 0.2, 0.2 + n * 0.4));
      ctx.save(); ctx.strokeStyle = "rgba(54,245,180,.55)"; ctx.lineWidth = Math.max(2, m * 0.004); ctx.shadowColor = MENTHE; ctx.shadowBlur = m * 0.02; ctx.beginPath(); ctx.moveTo(W / 2, y0); ctx.lineTo(W / 2, y0 + (n - 1) * gap * fil); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(W / 2, y0 + (n - 1) * gap * fil, m * 0.009, 0, TAU); ctx.fill(); ctx.restore();
      it.forEach((x, i) => {
        const p = rs(pr(t, 0.15 + i * 0.4, 0.75 + i * 0.4)); if (p <= 0) return; const T = x.toUpperCase(), ta = fit(ctx, s, T, m * 0.042, W * 0.6, 700), w = larg(ctx, s, T, ta, 700) + ta * 2.2, h = ta * 2.3, y = y0 + i * gap;
        ctx.save(); ctx.translate(W / 2, y); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p); ctx.globalAlpha *= cl(p * 1.4);
        ctx.shadowColor = "rgba(54,245,180,.7)"; ctx.shadowBlur = m * 0.04; rr(ctx, -w / 2, -h / 2, w, h, h * 0.22); ctx.fillStyle = "#0A2B23"; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = Math.max(2, m * 0.004); ctx.strokeStyle = MENTHE; ctx.stroke();
        ecrire(ctx, s, T, 0, 0, { taille: ta, poids: 700, couleur: MENTHE, ls: "0.06em" }); ctx.restore();
      });
    },
    pilules(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 4), n = Math.max(1, it.length), gap = m * 0.03;
      const tailles = it.map((x, i) => fit(ctx, s, x, m * (0.07 - i * 0.012), W * 0.72, 500)), hs = tailles.map((x) => x * 1.9), tot = hs.reduce((a, b) => a + b, 0) + gap * (n - 1); let y = H / 2 - tot / 2;
      it.forEach((x, i) => {
        const p = rs(pr(t, 0.1 + i * 0.22, 0.7 + i * 0.22)), ta = tailles[i], h = hs[i], w = larg(ctx, s, x, ta, 500) + ta * 1.6, cy = y + h / 2; y += h + gap; if (p <= 0) return;
        ctx.save(); ctx.translate(W / 2, cy); ctx.scale(p, p); ctx.shadowColor = "rgba(54,245,180,.7)"; ctx.shadowBlur = m * 0.05; ctx.fillStyle = MENTHE; rr(ctx, -w / 2, -h / 2, w, h, h * 0.14); ctx.fill(); ctx.shadowBlur = 0;
        ecrire(ctx, s, x, 0, ta * 0.03, { taille: ta, poids: 500, couleur: "#05261D" }); ctx.restore();
      });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, T = m * 0.11, nom = s.nom, tn = fit(ctx, s, nom, m * 0.13, W * 0.6, 600), wn = larg(ctx, s, nom, tn, 600), tot = T * 1.15 + wn, x0 = W / 2 - tot / 2, p = rs(pr(t, 0, 0.7)), y = H * 0.46;
      if (!logoMembre(ctx, s, W / 2, y - m * 0.2, m * 0.08)) {}
      marqueMenthe(ctx, x0 + T / 2, y, T, p); ecrire(ctx, s, nom, x0 + T * 1.15, y + tn * 0.04, { taille: tn, poids: 600, al: "left", a: eo(pr(t, 0.2, 0.6)), ls: "-0.03em" });
      if (e.texte) { const P = placer(ctx, s, e.texte, { taille: m * 0.05, poids: 500, max: W * 0.84, nl: 2, x0: W / 2, y0: y + m * 0.16 }), der = P.mots.length - 1; P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 500, al: "left", couleur: w.i === der || estAcc(w.m, e) ? MENTHE : "#E9FFF7", a: eo(pr(t, 0.6 + w.i * 0.06, 1 + w.i * 0.06)) })); }
      if (s.lien) ecrire(ctx, s, s.lien, W / 2, y + m * 0.3, { taille: m * 0.034, poids: 500, couleur: "rgba(233,255,247,.55)", a: eo(pr(t, 1.1, 1.5)) });
    },
  },
};

// ───────────────────────── Affiche (réf. « Live now ») : capitales condensées géantes, rouge sur rouge, noir, gris
const ROUGE = "#E3172F", ROUGE_F = "#4E0710";
function lignesAffiche(ctx, s, lignes, { y0, H0, W0, poids = 900, inter = 0.88 }) {
  // Chaque ligne remplit la largeur ; l'ensemble tient dans la hauteur H0
  let tailles = lignes.map((l) => (W0 / Math.max(1, larg(ctx, s, l, 100, poids))) * 100); const tot = tailles.reduce((a, b) => a + b * inter, 0); if (tot > H0) tailles = tailles.map((x) => (x * H0) / tot);
  const tot2 = tailles.reduce((a, b) => a + b * inter, 0); let y = y0 - tot2 / 2; return lignes.map((l, i) => { const c = y + (tailles[i] * inter) / 2; y += tailles[i] * inter; return { l, taille: tailles[i], y: c, w: larg(ctx, s, l, tailles[i], poids) }; });
}
const affiche = {
  police: "Big Shoulders Display", fond: "noir",
  decor(ctx, s) { remplir(ctx, s.W, s.H, "#0A0A0B"); },
  scenes: {
    impact(ctx, s, e) {
      const { W, H, t, d, m, n } = s;
      if (n % 2 === 1) {
        // Le mot répété en rangées, celle du milieu en rouge vif
        remplir(ctx, W, H, "#2A0307"); const T = String(e.texte || "").toUpperCase(), ta = fit(ctx, s, T, H * 0.2, W * 0.98, 900), pas = ta * 0.86, off = ((t * ta * 0.9) % pas);
        for (let k = -6; k <= 6; k++) { const y = H / 2 + k * pas - off + pas / 2, mid = Math.abs(y - H / 2) < pas / 2; ecrire(ctx, s, T, W / 2, y, { taille: ta, poids: 900, couleur: mid ? ROUGE : "#5A0A12", a: mid ? 1 : 0.85 - Math.abs(k) * 0.08 }); }
        return;
      }
      remplir(ctx, W, H, "#D3D3D7"); const seg = (d * 0.78) / 3, k = Math.floor(t / seg), fin = k >= 3;
      const T = fin ? String(e.texte || "").toUpperCase() : String(3 - k), lt = t - Math.min(k, 3) * seg, p = e5(pr(lt, 0, 0.28)), ta = fin ? fit(ctx, s, T, H * 0.6, W * 0.92, 900) : H * 0.95;
      ecrire(ctx, s, T, W / 2, H / 2 + ta * 0.04, { taille: ta, poids: 900, couleur: "#85858D", dy: (1 - p) * H * 0.5, ls: "-0.02em" });
    },
    mots(ctx, s, e) {
      const { W, H, t, n } = s, inv = n % 2 === 1; remplir(ctx, W, H, inv ? ROUGE : ROUGE_F);
      ctx.save(); police(ctx, s, 100, 900); const mots = String(e.texte || "").toUpperCase().split(/\s+/).filter(Boolean), ls = [];
      for (let i = 0; i < mots.length; i++) { const a = mots[i], b = mots[i + 1]; if (b && a.length + b.length <= 7) { ls.push(`${a} ${b}`); i++; } else ls.push(a); }
      const k = 1 + t * 0.025, L = lignesAffiche(ctx, s, ls, { y0: H / 2, H0: H * 0.94, W0: W * 0.96 }); ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.translate(-W / 2, -H / 2);
      L.forEach((x, i) => { const p = e5(pr(t, 0.05 + i * 0.09, 0.55 + i * 0.09)), sens = i % 2 ? 1 : -1; ecrire(ctx, s, x.l, W / 2, x.y + x.taille * 0.04, { taille: x.taille, poids: 900, couleur: inv ? ROUGE_F : ROUGE, dx: (1 - p) * W * 1.1 * sens }); });
      ctx.restore();
    },
    pastille(ctx, s, e) {
      const { W, H, t, d, m } = s, T = String(e.texte || "").toUpperCase(), ta = fit(ctx, s, T, m * 0.034, W * 0.8, 600), a = eo(pr(t, 0.1, 0.5)) * (1 - pr(t, d - 0.3, d));
      ecrire(ctx, s, T, W / 2, H / 2, { taille: ta, poids: 600, couleur: "#F4F4F4", a, ls: "0.12em" });
    },
    liste(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 4), ic = (e.items ?? []).map((x) => x?.icone), gap = m * 0.1, y0 = H / 2 - ((it.length - 1) * gap) / 2 + (e.texte ? m * 0.06 : 0), x0 = W * 0.18;
      if (e.texte) ecrire(ctx, s, String(e.texte).toUpperCase(), W / 2, y0 - m * 0.16, { taille: fit(ctx, s, String(e.texte).toUpperCase(), m * 0.075, W * 0.84, 800), poids: 800, couleur: ROUGE, a: eo(pr(t, 0, 0.35)) });
      it.forEach((x, i) => { const p = e5(pr(t, 0.2 + i * 0.22, 0.6 + i * 0.22)), y = y0 + i * gap, ta = fit(ctx, s, x.toUpperCase(), m * 0.042, W * 0.6, 600);
        ctx.save(); ctx.globalAlpha *= p; ctx.translate((1 - p) * -30, 0); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = Math.max(1.5, m * 0.003); rr(ctx, x0 - m * 0.03, y - m * 0.03, m * 0.06, m * 0.06, m * 0.012); ctx.stroke();
        if (s.icone && ic[i]) s.icone(ctx, ic[i], x0, y, m * 0.036, "rgba(255,255,255,.85)", 1.8); ecrire(ctx, s, x.toUpperCase(), x0 + m * 0.07, y + ta * 0.05, { taille: ta, poids: 600, couleur: "#EDEDED", al: "left", ls: "0.04em" }); ctx.restore(); });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, nom = s.nom.toUpperCase(), ta = fit(ctx, s, nom, H * 0.3, W * 0.9, 900), p = e5(pr(t, 0.3, 0.9));
      if (e.texte) ecrire(ctx, s, String(e.texte).toUpperCase(), W / 2, H / 2 - ta * 0.62, { taille: fit(ctx, s, String(e.texte).toUpperCase(), m * 0.034, W * 0.8, 600), poids: 600, couleur: "#F4F4F4", ls: "0.12em", a: eo(pr(t, 0, 0.3)) });
      ctx.save(); ctx.beginPath(); ctx.rect(0, H / 2 - ta * 0.48, W, ta * 0.96); ctx.clip(); ecrire(ctx, s, nom, W / 2, H / 2 + ta * 0.04, { taille: ta, poids: 900, couleur: ROUGE, dy: (1 - p) * ta }); ctx.restore();
      logoMembre(ctx, s, W / 2, H / 2 + ta * 0.75, m * 0.07);
      if (s.lien) ecrire(ctx, s, s.lien.toUpperCase(), W / 2, H / 2 + ta * 0.62 + m * 0.1, { taille: m * 0.03, poids: 600, couleur: "rgba(244,244,244,.7)", ls: "0.12em", a: eo(pr(t, 0.9, 1.3)) });
    },
  },
};

// ───────────────────────── Horizon (réf. « Katana ») : ciel bleu jusqu'à l'horizon rouge, nom citron géant, serif en minuscules, roue de mots
const CITRON = "#E6FF1F", NAVY = "#0A1A4A";
function ciel(ctx, W, H, k = 1) { degradeV(ctx, W, H, [[0, "#0D1D5C"], [0.42 * k, "#2D58E6"], [0.7, "#86AEFF"], [0.84, "#C9D6F2"], [0.93, "#FF6A3D"], [1, "#FF2E12"]]); }
const horizon = {
  police: "Fraunces", fond: "noir",
  decor(ctx, s) { degradeV(ctx, s.W, s.H, [[0, "#1B3CCB"], [1, "#4479F6"]]); },
  scenes: {
    aplat(ctx, s, e) {
      const { W, H, t, m } = s; ciel(ctx, W, H); const nom = String(e.texte || s.nom).toUpperCase(), ta = fit(ctx, s, nom, H * 0.2, W * 0.94, 900), y = H * 0.16 + ta * 0.4;
      ctx.save(); ctx.beginPath(); ctx.rect(0, y - ta * 0.55, W, ta * 1.1); ctx.clip(); police(ctx, s, ta, 900); const wt = ctx.measureText(nom).width; let x = W / 2 - wt / 2;
      [...nom].forEach((ch, i) => { const w = ctx.measureText(ch).width, p = e5(pr(t, 0.1 + i * 0.05, 0.7 + i * 0.05)); ecrire(ctx, s, ch, x, y, { taille: ta, poids: 900, couleur: CITRON, al: "left", dy: (1 - p) * ta * 1.1 }); x += w; });
      ctx.restore();
      const g = e5(pr(t, 0.6, 1.4)); ctx.save(); ctx.globalAlpha *= g; ctx.fillStyle = CITRON; ctx.shadowColor = CITRON; ctx.shadowBlur = m * 0.06; ctx.beginPath(); ctx.arc(W / 2, H * 0.8, m * 0.03 * g, 0, TAU); ctx.fill(); ctx.restore();
    },
    mots(ctx, s, e) {
      const { W, H, t, m, vertical } = s, P = placer(ctx, s, String(e.texte || "").toLowerCase(), { taille: m * 0.12, poids: 400, max: W * (vertical ? 0.84 : 0.6), nl: 3, inter: 1.1, x0: W / 2, y0: H / 2 });
      P.mots.forEach((w) => { const p = eo(pr(t, 0.1 + w.k * 0.35 + w.i * 0.04, 0.8 + w.k * 0.35 + w.i * 0.04)); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 400, al: "left", couleur: estAcc(w.m, e) ? "#B5CCFF" : "#FFFFFF", a: p, flou: (1 - p) * 10, dy: (1 - p) * P.taille * 0.3, ls: "-0.02em" }); });
      const q = rs(pr(t, 0.05, 0.6)); ctx.save(); ctx.fillStyle = CITRON; ctx.translate(W * 0.08, H * 0.07); ctx.scale(q, q); rr(ctx, -m * 0.02, -m * 0.02, m * 0.04, m * 0.04, m * 0.006); ctx.fill(); ctx.restore();
    },
    pilules(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 6), R = Math.min(W, H) * 0.36, cx = W / 2, cy = H / 2, p = e5(pr(t, 0, 0.8)), rot = t * 0.55 + (1 - p) * 1.4;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p); ctx.globalAlpha *= cl(p * 1.5);
      ctx.lineWidth = R * 0.26; ctx.strokeStyle = NAVY; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.lineWidth = Math.max(2, m * 0.004); ctx.strokeStyle = "#3C66F0"; ctx.beginPath(); ctx.arc(0, 0, R + R * 0.13, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R - R * 0.13, 0, TAU); ctx.stroke();
      const ruban = (it.length ? it : [s.nom]).map((x) => x.toLowerCase()).join("  •  ") + "  •  ", ta = R * 0.12; police(ctx, s, ta, 500); ctx.fillStyle = CITRON; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const tour = ctx.measureText(ruban).width, rep = Math.max(1, Math.floor((TAU * R) / tour)); let a = rot;
      for (let r = 0; r < rep; r++) for (const ch of ruban) { const w = ctx.measureText(ch).width * ((TAU * R) / (tour * rep)) / R; ctx.save(); ctx.rotate(a + w / 2); ctx.translate(0, -R); ctx.fillText(ch, 0, 0); ctx.restore(); a += w; }
      [0, 1, 2, 3].forEach((k) => { const b = -rot * 0.6 + (k * TAU) / 4; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(Math.cos(b) * R * 0.87, Math.sin(b) * R * 0.87, m * 0.008, 0, TAU); ctx.fill(); });
      const ini = (s.nom || "B").trim()[0].toUpperCase(), q = rs(pr(t, 0.3, 1)); ecrire(ctx, s, ini, 0, R * 0.04, { taille: R * 1.05 * q, poids: 900, couleur: CITRON, it: true });
      ctx.restore();
      if (e.texte) ecrire(ctx, s, String(e.texte).toLowerCase(), W / 2, H / 2 - R * 1.45, { taille: fit(ctx, s, String(e.texte).toLowerCase(), m * 0.07, W * 0.84, 400), poids: 400, a: eo(pr(t, 0.3, 0.8)) });
    },
    liste(ctx, s, e) {
      const { W, H, t, m, vertical } = s, it = elems(e, 4), x0 = W * 0.09, y0 = vertical ? H * 0.17 : H * 0.22;
      if (e.texte) { const P = placer(ctx, s, String(e.texte).toLowerCase(), { taille: m * 0.1, poids: 400, max: W * 0.82, nl: 2, al: "left", x0, y0 }); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 400, al: "left", a: eo(pr(t, 0.05 + w.i * 0.05, 0.5 + w.i * 0.05)), couleur: estAcc(w.m, e) ? CITRON : "#fff" })); }
      it.forEach((x, i) => { const p = eo(pr(t, 0.35 + i * 0.18, 0.8 + i * 0.18)), y = y0 + m * 0.24 + i * m * 0.09; ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = CITRON; rr(ctx, x0, y - m * 0.012, m * 0.024, m * 0.024, m * 0.004); ctx.fill(); ctx.restore(); ecrire(ctx, s, x.toLowerCase(), x0 + m * 0.05, y, { taille: m * 0.055, poids: 500, al: "left", a: p, dx: (1 - p) * -20, couleur: "#E8EEFF" }); });
      // Le ruban qui traverse l'écran, ses mots couchés dessus
      const base = vertical ? H * 0.72 : H * 0.7, A = H * 0.07, f = TAU / (W * 1.1), ph = t * 1.2, ep = m * 0.09, rv = eio(pr(t, 0.2, 1.4)), yRib = (x) => base + Math.sin(x * f + ph) * A;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * rv + 1, H); ctx.clip(); ctx.lineCap = "butt"; ctx.lineWidth = ep; ctx.strokeStyle = "#0B1C66"; ctx.beginPath(); for (let x = -20; x <= W + 20; x += 8) x === -20 ? ctx.moveTo(x, yRib(x)) : ctx.lineTo(x, yRib(x)); ctx.stroke();
      ctx.lineWidth = Math.max(2, m * 0.005); ctx.strokeStyle = CITRON; [-1, 1].forEach((sg) => { ctx.beginPath(); for (let x = -20; x <= W + 20; x += 8) x === -20 ? ctx.moveTo(x, yRib(x) + (sg * ep) / 2) : ctx.lineTo(x, yRib(x) + (sg * ep) / 2); ctx.stroke(); });
      const mot = ((it.length ? it : [s.nom]).join("   ") + "   ").toLowerCase(), ta = ep * 0.5; police(ctx, s, ta, 500); ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; let x = -((t * 90) % (ctx.measureText(mot).width));
      while (x < W + 40) { for (const ch of mot) { const w = ctx.measureText(ch).width, xm = x + w / 2, ang = Math.atan(Math.cos(xm * f + ph) * A * f); if (xm > -40 && xm < W + 40) { ctx.save(); ctx.translate(xm, yRib(xm)); ctx.rotate(ang); ctx.fillText(ch, -w / 2, 0); ctx.restore(); } x += w; } }
      ctx.restore();
    },
    cartes(ctx, s, e) {
      const { W, H, t, m, vertical } = s, it = elems(e, 3), n = Math.max(1, it.length);
      if (e.texte) ecrire(ctx, s, String(e.texte).toLowerCase(), W / 2, H * 0.14, { taille: fit(ctx, s, String(e.texte).toLowerCase(), m * 0.08, W * 0.84, 400), poids: 400, a: eo(pr(t, 0, 0.4)) });
      it.forEach((x, i) => {
        const p = rs(pr(t, 0.15 + i * 0.22, 0.85 + i * 0.22)), cw = vertical ? W * 0.58 : W * 0.24, ch = cw * 0.72, cx = vertical ? W * (i % 2 ? 0.62 : 0.4) : W * (0.25 + i * 0.25), cy = vertical ? H * (0.33 + i * 0.22) : H * 0.55 + (i % 2 ? -1 : 1) * H * 0.05;
        const fl = Math.sin(t * 1.3 + i * 2) * m * 0.012; if (p <= 0) return;
        ctx.save(); ctx.translate(cx, cy + fl + (1 - p) * H * 0.3); ctx.rotate((i % 2 ? 0.06 : -0.05) * (1.4 - p * 0.4)); ctx.transform(1, (i % 2 ? -0.08 : 0.08), 0, 1, 0, 0); ctx.globalAlpha *= cl(p * 1.4);
        const g = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2); g.addColorStop(0, "#1B2E86"); g.addColorStop(1, "#0A1450"); ctx.shadowColor = "rgba(5,10,40,.5)"; ctx.shadowBlur = m * 0.05; ctx.shadowOffsetY = m * 0.02; rr(ctx, -cw / 2, -ch / 2, cw, ch, m * 0.02); ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = "transparent";
        ctx.strokeStyle = "rgba(230,255,31,.8)"; ctx.lineWidth = Math.max(1.5, m * 0.003); ctx.stroke();
        ctx.fillStyle = CITRON; ctx.beginPath(); ctx.arc(-cw / 2 + m * 0.045, -ch / 2 + m * 0.045, m * 0.012, 0, TAU); ctx.fill();
        const P = placer(ctx, s, x.toLowerCase(), { taille: m * 0.06, poids: 500, max: cw * 0.8, nl: 2, x0: -cw / 2 + cw * 0.1, y0: ch * 0.12, al: "left" }); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 500, al: "left", couleur: "#fff" }));
        ctx.restore();
      });
    },
    pastille(ctx, s, e) {
      const { W, H, t, m } = s; degradeV(ctx, W, H, [[0, "#5C86F7"], [0.6, "#BCD1FF"], [1, "#F2F6FF"]]);
      const T = String(e.texte || "").toLowerCase(), ta = fit(ctx, s, T, m * 0.09, W * 0.84, 400), p = eo(pr(t, 0.05, 0.6)); ecrire(ctx, s, T, W / 2, H * 0.42, { taille: ta, poids: 400, couleur: NAVY, a: p, flou: (1 - p) * 10 });
      const q = rs(pr(t, 0.4, 1.1)), w = W * 0.56, h = m * 0.09; ctx.save(); ctx.translate(W / 2, H * 0.42 + ta * 1.1); ctx.scale(q, q); rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(10,26,74,.2)"; ctx.shadowBlur = m * 0.03; ctx.fill(); ctx.shadowBlur = 0;
      rr(ctx, w / 2 - h * 0.92, -h * 0.4, h * 0.8, h * 0.8, h * 0.4); ctx.fillStyle = CITRON; ctx.fill(); fleche(ctx, w / 2 - h * 0.52, 0, h * 0.36, 0, NAVY, Math.max(2, m * 0.005));
      ctx.fillStyle = "rgba(10,26,74,.25)"; rr(ctx, -w / 2 + h * 0.45, -h * 0.08, w * 0.4, h * 0.16, h * 0.08); ctx.fill(); ctx.restore();
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s; ciel(ctx, W, H, 1.05); const nom = s.nom.toUpperCase(), ta = fit(ctx, s, nom, H * 0.2, W * 0.94, 900), p = e5(pr(t, 0, 0.8));
      ctx.save(); ctx.beginPath(); ctx.rect(0, H * 0.06, W, ta * 1.1); ctx.clip(); ecrire(ctx, s, nom, W / 2, H * 0.06 + ta * 0.56, { taille: ta, poids: 900, couleur: CITRON, dy: -(1 - p) * ta }); ctx.restore();
      if (e.texte) ecrire(ctx, s, String(e.texte).toLowerCase(), W / 2, H * 0.47, { taille: fit(ctx, s, String(e.texte).toLowerCase(), m * 0.085, W * 0.86, 400), poids: 400, a: eo(pr(t, 0.4, 1)), flou: (1 - eo(pr(t, 0.4, 1))) * 8 });
      if (!logoMembre(ctx, s, W / 2, H * 0.6, m * 0.07) && s.lien) ecrire(ctx, s, s.lien, W / 2, H * 0.56, { taille: m * 0.035, poids: 500, couleur: "rgba(255,255,255,.8)", a: eo(pr(t, 0.8, 1.2)) });
    },
  },
};

// ───────────────────────── Île (réf. « Island ») : gris doux, grands cercles qui glissent, vert qui envahit, la marque en demi-lune
const VERT = "#2E8F5C";
function cerclesIle(ctx, s, vert = 0) {
  const { W, H, t } = s, R = Math.max(W, H) * 0.62, pts = [[-0.05, -0.02], [1.08, 0.3], [0.1, 1.05], [0.95, 1.08]];
  pts.forEach(([x, y], i) => {
    const a = t * 0.12 + i * 1.6, cx = W * x + Math.cos(a) * W * 0.06, cy = H * y + Math.sin(a) * H * 0.04, ang = a * 0.7 + i, g = ctx.createLinearGradient(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R, cx - Math.cos(ang) * R, cy - Math.sin(ang) * R);
    if (vert > 0) { g.addColorStop(0, "#86CFA6"); g.addColorStop(0.55, "#4DAA78"); g.addColorStop(1, "#2A8A57"); }
    else { g.addColorStop(0, "#FBFBFB"); g.addColorStop(0.6, "#E6E6E6"); g.addColorStop(1, "#CFCFCF"); }
    ctx.save(); ctx.shadowColor = vert > 0 ? "rgba(10,60,35,.25)" : "rgba(0,0,0,.08)"; ctx.shadowBlur = R * 0.12; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill(); ctx.restore();
  });
}
function marqueIle(ctx, x, y, R) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.clip();
  const g1 = ctx.createLinearGradient(0, y - R, 0, y); g1.addColorStop(0, "#F7FBF8"); g1.addColorStop(1, "#CFE6D8"); ctx.fillStyle = g1; ctx.fillRect(x - R, y - R, R * 2, R);
  const g2 = ctx.createLinearGradient(0, y, 0, y + R); g2.addColorStop(0, "#3FA672"); g2.addColorStop(1, "#13573A"); ctx.fillStyle = g2; ctx.fillRect(x - R, y, R * 2, R + 1); ctx.restore();
  ctx.save(); ctx.strokeStyle = "rgba(19,87,58,.25)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.restore();
}
const ile = {
  police: "Outfit", fond: "blanc",
  decor(ctx, s) { remplir(ctx, s.W, s.H, "#EDEDED"); cerclesIle(ctx, s); },
  scenes: {
    mots(ctx, s, e) {
      const { W, H, t, m } = s, P = placer(ctx, s, e.texte || "", { taille: m * 0.105, poids: 400, max: W * 0.84, nl: 3, x0: W / 2, y0: H / 2 });
      P.mots.forEach((w) => { const p = eo(pr(t, 0.1 + w.i * 0.16, 0.7 + w.i * 0.16)); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 400, al: "left", couleur: estAcc(w.m, e) ? VERT : "#3A3A3C", a: p, flou: (1 - p) * 14 }); });
    },
    impact(ctx, s, e) {
      const { W, H, t, m } = s, v = eio(pr(t, 0, 0.7)); ctx.save(); ctx.globalAlpha *= v; remplir(ctx, W, H, "#3B9A68"); cerclesIle(ctx, s, 1); ctx.restore();
      const T = [e.avant, e.texte].filter(Boolean).join(" "), P = placer(ctx, s, T, { taille: m * 0.11, poids: 400, max: W * 0.84, nl: 2, x0: W / 2, y0: H / 2 });
      P.mots.forEach((w) => { const p = eo(pr(t, 0.25 + w.i * 0.15, 0.85 + w.i * 0.15)); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 400, al: "left", couleur: w.m === e.avant ? "#0F4A2E" : "#FFFFFF", a: p, flou: (1 - p) * 12 }); });
    },
    liste(ctx, s, e) {
      const { W, H, t, d, m } = s, it = elems(e, 3), n = Math.max(1, it.length); remplir(ctx, W, H, "#3B9A68"); cerclesIle(ctx, s, 1);
      const sol = H * (1 - 0.5 * eio(pr(t, d * 0.35, d))); ctx.fillStyle = "#EFEFEF"; ctx.fillRect(-W, sol, W * 3, H * 2);
      const seg = (d * 0.8) / n, k = Math.min(n - 1, Math.floor(t / seg)), lt = t - k * seg, x = it[k] ?? "", a = eo(pr(lt, 0, 0.3)) * (k < n - 1 ? 1 - pr(lt, seg - 0.25, seg) : 1), ta = fit(ctx, s, x, m * 0.1, W * 0.84, 400);
      ecrire(ctx, s, x, W / 2, Math.min(H * 0.4, sol - ta), { taille: ta, poids: 400, a, flou: (1 - a) * 12 });
    },
    logo(ctx, s, e) {
      const { W, H, t, d, m } = s; remplir(ctx, W, H, "#F2F2F2");
      const R = m * 0.085, nom = s.nom, tn = fit(ctx, s, nom, m * 0.11, W * 0.6, 500), wn = larg(ctx, s, nom, tn, 500), q = e5(pr(t, 0.7, 1.4)), cx = W / 2 - (wn / 2 + R * 0.7) * q, p = rs(pr(t, 0.05, 0.8));
      const sortie = pr(t, d - 0.5, d); ctx.save(); ctx.globalAlpha *= 1 - sortie * 0.9;
      ctx.save(); ctx.translate(cx, H / 2); ctx.scale(p, p); marqueIle(ctx, 0, 0, R); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(cx + R * 1.2, 0, W, H); ctx.clip(); [...nom].forEach((ch, i, l) => { const x0 = cx + R * 1.4 + larg(ctx, s, l.slice(0, i).join(""), tn, 500), a = eo(pr(t, 0.9 + i * 0.05, 1.3 + i * 0.05)); ecrire(ctx, s, ch, x0, H / 2 + tn * 0.03, { taille: tn, poids: 500, al: "left", couleur: "#2A2A2C", a, flou: (1 - a) * 8 }); }); ctx.restore();
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H / 2 + m * 0.17, { taille: fit(ctx, s, e.texte, m * 0.042, W * 0.8, 400), poids: 400, couleur: "#55565A", a: eo(pr(t, 1.4, 1.8)) });
      logoMembre(ctx, s, W / 2, H / 2 - m * 0.22, m * 0.06); ctx.restore();
    },
  },
};

// ───────────────────────── Reflet (réf. « motion designer ») : un ordinateur dans le noir, son écran qui change, son reflet au sol
const CORAIL_R = "#FF6A4D";
let TOILE = null;
function toile(w, h) {
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  if (!TOILE) TOILE = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  if (TOILE.width !== w || TOILE.height !== h) { TOILE.width = w; TOILE.height = h; }
  const c = TOILE.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.shadowBlur = 0; if ("filter" in c) c.filter = "none"; c.clearRect(0, 0, w, h); return { c, cv: TOILE };
}
function portable(ctx, s, dessin) {
  const { W, H, t, m, vertical } = s, sw = vertical ? W * 0.84 : W * 0.5, sh = sw * 0.6, cx = W / 2, cy = vertical ? H * 0.4 : H * 0.42, sk = -0.07, flot = Math.sin(t * 0.8) * m * 0.004;
  const { c, cv } = toile(sw, sh); dessin(c, sw, sh);
  const pose = (y, miroir) => { ctx.save(); ctx.translate(cx, y); if (miroir) ctx.scale(1, -1); ctx.transform(1, sk, 0, 1, 0, 0); return () => ctx.restore(); };
  // Le reflet : l'écran retourné sous la machine, de plus en plus sombre
  let fin = pose(cy + sh + m * 0.05 + flot, true); ctx.globalAlpha *= 0.32; ctx.drawImage(cv, -sw / 2, -sh / 2, sw, sh); fin();
  const g = ctx.createLinearGradient(0, cy + sh * 0.5, 0, cy + sh * 1.7); g.addColorStop(0, "rgba(12,12,14,.35)"); g.addColorStop(1, "rgba(12,12,14,1)"); ctx.fillStyle = g; ctx.fillRect(-W, cy + sh * 0.5, W * 3, H);
  // Le socle (clavier) puis l'écran et son cadre
  fin = pose(cy + flot, false);
  ctx.fillStyle = "#1A1A1D"; ctx.beginPath(); ctx.moveTo(-sw * 0.56, sh * 0.53); ctx.lineTo(sw * 0.56, sh * 0.53); ctx.lineTo(sw * 0.62, sh * 0.62); ctx.lineTo(-sw * 0.62, sh * 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2A2A2E"; ctx.fillRect(-sw * 0.62, sh * 0.62, sw * 1.24, sh * 0.02);
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = m * 0.05; rr(ctx, -sw / 2 - sw * 0.02, -sh / 2 - sw * 0.02, sw * 1.04, sh + sw * 0.04, sw * 0.025); ctx.fillStyle = "#0B0B0D"; ctx.fill(); ctx.shadowBlur = 0;
  ctx.drawImage(cv, -sw / 2, -sh / 2, sw, sh);
  const lu = ctx.createLinearGradient(-sw / 2, -sh / 2, sw / 2, sh / 2); lu.addColorStop(0, "rgba(255,255,255,.07)"); lu.addColorStop(0.5, "rgba(255,255,255,0)"); ctx.fillStyle = lu; ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
  fin();
  // La signature en haut : l'astérisque corail et le nom
  const ta = m * 0.045; ctx.save(); ctx.translate(W * 0.08, H * (vertical ? 0.08 : 0.1)); ctx.rotate(0.04); ctx.fillStyle = CORAIL_R; etoileN(ctx, 0, 0, ta * 1.1, ta * 0.22, 12, t * 0.4); ctx.fill();
  ecrire(ctx, s, s.nom, ta * 0.9, 0, { taille: ta, poids: 600, al: "left", couleur: "#F2F2F2", ls: "-0.01em" }); ctx.restore();
}
function grilleRef(c, w, h, t, a = 0.25) { const pas = w / 16; c.fillStyle = `rgba(255,255,255,${a})`; for (let x = pas / 2; x < w; x += pas) for (let y = pas / 2; y < h; y += pas) { c.beginPath(); c.arc(x, y, Math.max(1, w * 0.0025), 0, TAU); c.fill(); } }
const reflet = {
  police: "Inter Tight", fond: "noir",
  decor(ctx, s) { degradeV(ctx, s.W, s.H, [[0, "#2B2C30"], [0.45, "#1B1C1F"], [1, "#0C0C0E"]]); },
  scenes: {
    pastille(ctx, s, e) {
      portable(ctx, s, (c, w, h) => {
        c.fillStyle = "#0A0E1A"; c.fillRect(0, 0, w, h); grilleRef(c, w, h, s.t);
        const q = eio(pr(s.t, 0.2, 1.3)), x = w * (0.2 + 0.6 * q), y = h * 0.45; c.save(); c.shadowColor = "#FF3B2E"; c.shadowBlur = w * 0.04; c.fillStyle = "#FF5A4A";
        if (s.t < 1.3) { rr(c, x - w * 0.006, y - h * 0.06, w * 0.012, h * 0.12, w * 0.006); c.fill(); }
        const l = eo(pr(s.t, 1.2, 1.7)); if (l > 0) { c.fillRect(w * 0.5 - (w * 0.55 * l), y - 1.5, w * 1.1 * l, 3); }
        c.restore(); police(c, s, h * 0.06, 500); c.fillStyle = "rgba(255,255,255,.85)"; c.textAlign = "left"; c.textBaseline = "middle"; const T = String(e.texte || ""); c.fillText(T.slice(0, Math.floor(T.length * pr(s.t, 0.5, 1.6))), w * 0.06, h * 0.86);
      });
    },
    impact(ctx, s, e) {
      portable(ctx, s, (c, w, h) => {
        const clair = s.n % 2 === 1; c.fillStyle = clair ? "#BCD0D3" : "#FF5A1F"; c.fillRect(0, 0, w, h);
        const T = String(e.texte || "").toUpperCase(), ta = fit(c, s, T, h * 0.36, w * 0.86, 900), p = e5(pr(s.t, 0, 0.35));
        ecrire(c, s, T, w / 2, h * 0.47, { taille: ta, poids: 900, couleur: "#0B0B0B", ech: 1.3 - 0.3 * p + s.t * 0.03, ls: "-0.04em" });
        if (e.avant) ecrire(c, s, e.avant, w / 2, h * 0.47 + ta * 0.6, { taille: ta * 0.28, poids: 500, it: true, couleur: "#0B0B0B", a: eo(pr(s.t, 0.3, 0.7)) });
      });
    },
    mots(ctx, s, e) {
      portable(ctx, s, (c, w, h) => {
        c.fillStyle = "#07080C"; c.fillRect(0, 0, w, h);
        if (s.n % 2 === 0) {
          // Une nappe de points qui ondule, orangée
          const N = 26, M = 16, t = s.t;
          for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
            const u = i / (N - 1) - 0.5, v = j / (M - 1), z = 0.6 + v * 1.6, hy = Math.sin(u * 7 + t * 2) * 0.12 + Math.cos(v * 6 - t * 1.6) * 0.1, X = w / 2 + (u * w * 1.3) / z, Y = h * 0.2 + (0.35 - hy) * h / z + v * h * 0.25;
            c.fillStyle = `hsla(${20 - hy * 120},95%,${55 + hy * 80}%,${0.35 + v * 0.5})`; c.beginPath(); c.arc(X, Y, Math.max(0.8, (w * 0.004) / z), 0, TAU); c.fill();
          }
        } else {
          // Des filets de lumière blanche qui suivent un courant
          for (let k = 0; k < 220; k++) { let x = hash(k) * w, y = hash(k + 99) * h; c.strokeStyle = `rgba(255,255,255,${0.15 + hash(k + 7) * 0.4})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); for (let st = 0; st < 14; st++) { const a = Math.sin(x / w * 5 + s.t * 0.8) * 2 + Math.cos(y / h * 4 - s.t * 0.6) * 2; x += Math.cos(a) * w * 0.012; y += Math.sin(a) * w * 0.012; c.lineTo(x, y); } c.stroke(); }
        }
        const P = placer(c, s, e.texte || "", { taille: h * 0.11, poids: 800, max: w * 0.84, nl: 2, x0: w / 2, y0: h * 0.5 });
        P.mots.forEach((x) => { const p = eo(pr(s.t, 0.3 + x.i * 0.09, 0.8 + x.i * 0.09)); ecrire(c, s, x.m, x.x, x.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(x.m, e) ? "#FF7A45" : "#FFFFFF", a: p, dy: (1 - p) * P.taille * 0.4, ls: "-0.03em" }); });
      });
    },
    liste(ctx, s, e) { reflet.scenes.barres(ctx, s, e); },
    barres(ctx, s, e) {
      portable(ctx, s, (c, w, h) => {
        c.fillStyle = "#F4F4F2"; c.fillRect(0, 0, w, h); const nb = 9;
        for (let k = 0; k < nb; k++) { const q = e5(pr(s.t, 0.2 + k * 0.07, 0.9 + k * 0.07)), hh = h * (0.18 + 0.5 * (k / nb) * (0.8 + 0.2 * Math.sin(k * 2.1))) * q, bw = w * 0.045; c.fillStyle = k === nb - 1 ? "#FF4A2E" : "#111"; c.fillRect(w * 0.5 + k * bw * 1.6, h * 0.86 - hh, bw, hh); }
        const r = h * 0.12, q = eo(pr(s.t, 0.3, 1.4)); c.lineWidth = h * 0.03; c.strokeStyle = "#E4E4E4"; c.beginPath(); c.arc(w * 0.18, h * 0.68, r, 0, TAU); c.stroke(); c.strokeStyle = "#FF4A2E"; c.beginPath(); c.arc(w * 0.18, h * 0.68, r, -Math.PI / 2, -Math.PI / 2 + TAU * 0.78 * q); c.stroke();
        const P = placer(c, s, e.texte || "", { taille: h * 0.12, poids: 800, max: w * 0.5, nl: 2, al: "left", x0: w * 0.07, y0: h * 0.26 }); P.mots.forEach((x) => ecrire(c, s, x.m, x.x, x.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(x.m, e) ? "#FF4A2E" : "#111", a: eo(pr(s.t, 0.1 + x.i * 0.08, 0.5 + x.i * 0.08)), ls: "-0.03em" }));
      });
    },
    logo(ctx, s, e) {
      portable(ctx, s, (c, w, h) => {
        c.fillStyle = "#FF5A1F"; c.fillRect(0, 0, w, h); const q = eio(pr(s.t, 0, 1.1));
        for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + s.t * 0.6, R = lerp(h * 0.05, h * 0.2, q) * (k % 2 ? 1 : 0.7), r = h * (0.045 + (k % 3) * 0.012) * (1 - q * 0.5); c.fillStyle = "#16110E"; c.beginPath(); c.arc(w / 2 + Math.cos(a) * R, h * 0.42 + Math.sin(a) * R, r, 0, TAU); c.fill(); }
        const ta = fit(c, s, s.nom, h * 0.18, w * 0.8, 900), p = eo(pr(s.t, 0.8, 1.3)); ecrire(c, s, s.nom, w / 2, h * 0.42, { taille: ta, poids: 900, couleur: "#fff", a: p, ech: 0.9 + 0.1 * p, ls: "-0.03em" });
        if (e.texte) ecrire(c, s, e.texte, w / 2, h * 0.75, { taille: fit(c, s, e.texte, h * 0.07, w * 0.8, 600), poids: 600, couleur: "#16110E", a: eo(pr(s.t, 1.1, 1.5)) });
      });
      if (s.lien) ecrire(ctx, s, s.lien, s.W / 2, s.H * 0.86, { taille: s.m * 0.036, poids: 500, couleur: "rgba(255,255,255,.7)", a: eo(pr(s.t, 1.2, 1.6)) });
    },
  },
};

// ───────────────────────── Manchette (réf. « max width ») : noir et blanc, grotesque serrée, le rouge pour la marque, des tuiles qui défilent
const ROUGE_P = "#E60023";
function tuilesGrille(ctx, s, x0, larg0, t, it, a = 1) {
  const { H, m } = s, cols = 2, tw = (larg0 - m * 0.02) / cols, couleurs = ["#D9D6D2", "#2B2B2B", "#CFC8BE", ROUGE_P, "#E9E6E1", "#8A8580"], defil = t * H * 0.08;
  for (let c = 0; c < cols; c++) { let y = -H * 0.2 - defil * (c ? 1.25 : 1) + (c ? H * 0.12 : 0); for (let k = 0; k < 9; k++) { const th = tw * (k % 3 === 1 ? 1.45 : 1.15), idx = (k * 2 + c) % couleurs.length, txt2 = it.length ? it[(k + c) % it.length] : ""; ctx.save(); ctx.globalAlpha *= a; rr(ctx, x0 + c * (tw + m * 0.02), y, tw, th, m * 0.022); ctx.fillStyle = couleurs[idx]; ctx.fill();
    if (txt2 && (k + c) % 2 === 0) { const fonce = idx === 1 || idx === 3, P = placer(ctx, s, txt2, { taille: m * 0.04, poids: 800, max: tw * 0.8, nl: 3, al: "left", x0: x0 + c * (tw + m * 0.02) + tw * 0.1, y0: y + th - m * 0.07 }); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: fonce ? "#fff" : "#111", ls: "-0.02em" })); }
    ctx.restore(); y += th + m * 0.02; } }
}
const manchette = {
  police: "Inter Tight", fond: "blanc",
  decor(ctx, s) { remplir(ctx, s.W, s.H, "#FFFFFF"); },
  scenes: {
    impact(ctx, s, e) {
      const { W, H, t, m } = s; remplir(ctx, W, H, "#000"); const T = String(e.texte || ""), base = fit(ctx, s, T, H * 0.4, W * 0.9, 800), p = e5(pr(t, 0, 0.9)), ta = base * lerp(2.4, 1, p);
      ecrire(ctx, s, T, W / 2, H / 2, { taille: ta, poids: 800, couleur: "#fff", ls: "-0.05em" });
      if (e.avant) ecrire(ctx, s, e.avant, W / 2 - base * 0.45, H / 2 + base * 0.55, { taille: base * 0.22, poids: 700, couleur: "#fff", al: "left", a: eo(pr(t, 0.7, 1.1)), ls: "-0.02em" });
    },
    mots(ctx, s, e) {
      const { W, H, t, m, vertical } = s;
      if (s.n % 2 === 1) {
        remplir(ctx, W, H, "#fff"); const q = e5(pr(t, 0, 0.5)), cw = W * 0.86, ch = vertical ? H * 0.42 : H * 0.6; ctx.save(); ctx.translate(W / 2, H / 2 + (1 - q) * H * 0.6); rr(ctx, -cw / 2, -ch / 2, cw, ch, m * 0.03); ctx.fillStyle = "#000"; ctx.fill();
        const ms = String(e.texte || "").split(/\s+/).filter(Boolean), mi = Math.ceil(ms.length / 2), A = ms.slice(0, mi).join(" "), B = ms.slice(mi).join(" ");
        const PA = placer(ctx, s, A, { taille: m * 0.1, poids: 800, max: cw * 0.8, nl: 2, al: "left", x0: -cw / 2 + cw * 0.07, y0: -ch / 2 + m * 0.14, inter: 0.98 }), PB = placer(ctx, s, B, { taille: m * 0.1, poids: 800, max: cw * 0.8, nl: 2, al: "right", x0: cw / 2 - cw * 0.07, y0: ch / 2 - m * 0.14, inter: 0.98 });
        PA.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: PA.taille, poids: 800, al: "left", couleur: "#fff", a: eo(pr(t, 0.3 + w.i * 0.06, 0.6 + w.i * 0.06)), ls: "-0.03em" })); PB.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: PB.taille, poids: 800, al: "left", couleur: "#fff", a: eo(pr(t, 0.6 + w.i * 0.06, 0.9 + w.i * 0.06)), ls: "-0.03em" }));
        ctx.restore(); return;
      }
      const P = placer(ctx, s, e.texte || "", { taille: m * 0.12, poids: 800, max: W * (vertical ? 0.84 : 0.5), nl: 3, inter: 0.98, al: "left", x0: W * 0.08, y0: vertical ? H * 0.3 : H / 2 });
      P.mots.forEach((w) => { const p = e5(pr(t, 0.1 + w.i * 0.12, 0.5 + w.i * 0.12)); ctx.save(); ctx.beginPath(); ctx.rect(w.x - 4, w.y - P.taille * 0.6, w.w + 8, P.taille * 1.2); ctx.clip(); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(w.m, e) ? ROUGE_P : "#111", dy: (1 - p) * P.taille, ls: "-0.04em" }); ctx.restore(); });
      const q = e5(pr(t, 0.4, 1.1)), cw = vertical ? W * 0.5 : W * 0.26, ch = cw * 1.35; ctx.save(); ctx.translate(vertical ? W * 0.6 : W * 0.72, vertical ? H * 0.66 : H * 0.5); ctx.translate((1 - q) * W * 0.8, 0); rr(ctx, -cw / 2, -ch / 2, cw, ch, m * 0.03); ctx.fillStyle = "#EDEAE6"; ctx.fill();
      rr(ctx, -cw / 2 + cw * 0.1, ch / 2 - cw * 0.3, cw * 0.8, cw * 0.18, cw * 0.09); ctx.fillStyle = "#fff"; ctx.fill(); ctx.fillStyle = ROUGE_P; rr(ctx, cw / 2 - cw * 0.36, ch / 2 - cw * 0.27, cw * 0.22, cw * 0.12, cw * 0.06); ctx.fill(); ctx.restore();
    },
    aplat(ctx, s, e) {
      const { W, H, t, m } = s, q = rs(pr(t, 0, 0.6)), cw = W * 0.82, ch = cw * 0.52; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(0.8 + 0.2 * q, 0.8 + 0.2 * q); ctx.globalAlpha *= cl(q * 2);
      ctx.shadowColor = "rgba(0,0,0,.12)"; ctx.shadowBlur = m * 0.06; ctx.shadowOffsetY = m * 0.015; rr(ctx, -cw / 2, -ch / 2, cw, ch, m * 0.02); ctx.fillStyle = "#fff"; ctx.fill(); ctx.shadowColor = "transparent";
      const P = placer(ctx, s, e.texte || "", { taille: m * 0.05, poids: 800, max: cw * 0.34, nl: 3, al: "left", x0: -cw / 2 + cw * 0.07, y0: 0, inter: 0.95 }); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: ROUGE_P, ls: "-0.02em" }));
      const nom = `${s.nom}.`, tn = fit(ctx, s, nom, m * 0.13, cw * 0.48, 800); ecrire(ctx, s, nom, cw / 2 - cw * 0.06, 0, { taille: tn, poids: 800, al: "right", couleur: ROUGE_P, ls: "-0.04em", a: eo(pr(t, 0.3, 0.7)) });
      ctx.restore();
    },
    cartes(ctx, s, e) {
      const { W, H, t, m, vertical } = s; tuilesGrille(ctx, s, vertical ? W * 0.46 : W * 0.55, vertical ? W * 0.5 : W * 0.38, t, elems(e, 3), eo(pr(t, 0, 0.3)));
      if (e.texte) { const P = placer(ctx, s, e.texte, { taille: m * 0.09, poids: 800, max: vertical ? W * 0.36 : W * 0.4, nl: 4, inter: 0.96, al: "left", x0: W * 0.06, y0: H / 2 }); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, vertical ? W * 0.44 : W * 0.52, H); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(w.m, e) ? ROUGE_P : "#111", a: eo(pr(t, 0.1 + w.i * 0.08, 0.5 + w.i * 0.08)), ls: "-0.04em" })); }
    },
    liste(ctx, s, e) {
      const { W, H, t, m, vertical } = s, it = elems(e, 4), x0 = W * 0.07;
      if (e.texte) { const P = placer(ctx, s, e.texte, { taille: m * 0.09, poids: 800, max: W * 0.84, nl: 2, inter: 0.96, al: "left", x0, y0: H * 0.14 }); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(w.m, e) ? ROUGE_P : "#111", a: eo(pr(t, w.i * 0.06, 0.4 + w.i * 0.06)), ls: "-0.04em" })); }
      const bw = W * 0.86, bh = m * 0.09, by = H * 0.28, q = e5(pr(t, 0.2, 0.6)); ctx.save(); ctx.globalAlpha *= q; rr(ctx, x0, by, bw, bh, bh / 2); ctx.fillStyle = "#EFEFEF"; ctx.fill(); if (s.icone) s.icone(ctx, "etincelle", x0 + bh * 0.55, by + bh / 2, bh * 0.4, "#111", 2.2); ctx.restore();
      const req = it[0] ?? "", vu = req.slice(0, Math.floor(req.length * pr(t, 0.5, 1.2))); ecrire(ctx, s, vu, x0 + bh, by + bh / 2, { taille: bh * 0.42, poids: 600, al: "left", couleur: "#111", a: q });
      const cols = vertical ? 2 : 4, tw = (bw - m * 0.03 * (cols - 1)) / cols; (it.length > 1 ? it.slice(1) : it).concat(it).slice(0, cols * 2).forEach((x, k) => { const p = rs(pr(t, 1.2 + k * 0.08, 1.8 + k * 0.08)), c = k % cols, r = Math.floor(k / cols), th = tw * (r ? 0.9 : 1.2), y = by + bh + m * 0.05 + (r ? tw * 1.2 + m * 0.03 : 0);
        ctx.save(); ctx.translate(x0 + c * (tw + m * 0.03) + tw / 2, y + th / 2); ctx.scale(p, p); rr(ctx, -tw / 2, -th / 2, tw, th, m * 0.02); ctx.fillStyle = ["#D9D6D2", "#2B2B2B", "#CFC8BE", ROUGE_P][k % 4]; ctx.fill();
        const fonce = k % 4 === 1 || k % 4 === 3, P = placer(ctx, s, x, { taille: m * 0.038, poids: 800, max: tw * 0.8, nl: 3, al: "left", x0: -tw / 2 + tw * 0.1, y0: th / 2 - m * 0.06 }); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: fonce ? "#fff" : "#111" })); ctx.restore(); });
    },
    pastille(ctx, s, e) {
      const { W, H, t, m } = s, T = e.texte || "", ta = fit(ctx, s, T, m * 0.06, W * 0.6, 700), w = larg(ctx, s, T, ta, 700) + ta * 2, h = ta * 2.2, clic = pr(t, 0.95, 1.1), presse = 1 - Math.sin(clic * Math.PI) * 0.08, p = rs(pr(t, 0, 0.5));
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(p * presse, p * presse); rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = ROUGE_P; ctx.fill(); ecrire(ctx, s, T, 0, ta * 0.04, { taille: ta, poids: 700, couleur: "#fff" }); ctx.restore();
      const q = eio(pr(t, 0.2, 0.95)), cx = lerp(W * 0.85, W / 2 + w * 0.2, q), cy = lerp(H * 0.8, H / 2 + h * 0.2, q); ctx.save(); ctx.translate(cx, cy); ctx.scale(1 - clic * 0.15 + (clic >= 1 ? 0.15 : 0), 1 - clic * 0.15 + (clic >= 1 ? 0.15 : 0)); const k = m * 0.05;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, k * 1.1); ctx.lineTo(k * 0.3, k * 0.82); ctx.lineTo(k * 0.52, k * 1.25); ctx.lineTo(k * 0.68, k * 1.17); ctx.lineTo(k * 0.47, k * 0.75); ctx.lineTo(k * 0.85, k * 0.72); ctx.closePath(); ctx.fillStyle = "#111"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    },
    logo(ctx, s, e) {
      const { W, H, t, d, m } = s, bascule = eio(pr(t, d * 0.55, d * 0.55 + 0.4));
      ctx.save(); ctx.globalAlpha *= 1 - bascule; remplir(ctx, W, H, ROUGE_P); const tl = fit(ctx, s, e.texte || s.nom, m * 0.1, W * 0.84, 800), P = placer(ctx, s, e.texte || s.nom, { taille: tl, poids: 800, max: W * 0.84, nl: 2, x0: W / 2, y0: H * 0.44, inter: 0.96 });
      P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: "#fff", a: eo(pr(t, w.i * 0.06, 0.4 + w.i * 0.06)), ls: "-0.03em" }));
      if (s.lien) ecrire(ctx, s, s.lien, W / 2, H * 0.44 + P.taille * (P.lignes.length * 0.6 + 0.7), { taille: m * 0.045, poids: 700, couleur: "#fff", a: eo(pr(t, 0.4, 0.8)) }); ctx.restore();
      if (bascule > 0) { ctx.save(); ctx.globalAlpha *= bascule; remplir(ctx, W, H, "#fff"); const tn = fit(ctx, s, s.nom, m * 0.12, W * 0.7, 800); if (!logoMembre(ctx, s, W / 2 - larg(ctx, s, s.nom, tn, 800) / 2 - m * 0.07, H / 2, m * 0.06)) { ctx.fillStyle = ROUGE_P; ctx.beginPath(); ctx.arc(W / 2 - larg(ctx, s, s.nom, tn, 800) / 2 - tn * 0.45, H / 2, tn * 0.36, 0, TAU); ctx.fill(); ecrire(ctx, s, (s.nom[0] || "").toUpperCase(), W / 2 - larg(ctx, s, s.nom, tn, 800) / 2 - tn * 0.45, H / 2 + tn * 0.03, { taille: tn * 0.5, poids: 800, couleur: "#fff" }); }
        ecrire(ctx, s, s.nom, W / 2 + tn * 0.2, H / 2, { taille: tn, poids: 800, couleur: ROUGE_P, ls: "-0.04em" }); ctx.restore(); }
    },
  },
};

// ───────────────────────── Orbite (réf. « youmotion ») : tuiles d'icônes en verre, liserés néon, halo violet, tout gravite
const NEONS = [["#8B6BFF", "#2FD3FF"], ["#FF9A3D", "#FF3DA8"], ["#3DFFA8", "#2F8BFF"], ["#FFD23D", "#FF5A3D"], ["#C06BFF", "#FF5AE0"], ["#2FD3FF", "#8B6BFF"]];
const ICONES_O = ["etoile", "coeur", "musique", "message", "graphique", "etincelle", "lieu", "agenda"];
function tuileNeon(ctx, s, x, y, T, k, nomIcone, { a = 1, rot = 0, glyphe = null } = {}) {
  if (a <= 0.01 || T <= 1) return; const [c1, c2] = NEONS[k % NEONS.length];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= cl(a);
  ctx.shadowColor = c1; ctx.shadowBlur = T * 0.35; const g = ctx.createLinearGradient(-T / 2, -T / 2, T / 2, T / 2); g.addColorStop(0, "#1E1A2E"); g.addColorStop(1, "#08070D"); rr(ctx, -T / 2, -T / 2, T, T, T * 0.28); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
  const b = ctx.createLinearGradient(-T / 2, -T / 2, T / 2, T / 2); b.addColorStop(0, c1); b.addColorStop(1, c2); ctx.lineWidth = Math.max(1.5, T * 0.035); ctx.strokeStyle = b; ctx.stroke();
  const lu = ctx.createLinearGradient(0, -T / 2, 0, 0); lu.addColorStop(0, "rgba(255,255,255,.16)"); lu.addColorStop(1, "rgba(255,255,255,0)"); rr(ctx, -T * 0.44, -T * 0.44, T * 0.88, T * 0.44, T * 0.24); ctx.fillStyle = lu; ctx.fill();
  if (glyphe) glyphe(ctx, T, b); else if (s.icone) { ctx.shadowColor = c2; ctx.shadowBlur = T * 0.15; s.icone(ctx, nomIcone, 0, 0, T * 0.5, b, Math.max(2, T * 0.06)); }
  ctx.restore();
}
function iconesDe(e) { const l = (e.items ?? []).map((x) => x?.icone).filter((x) => x && x !== "etincelle"); return [...l, ...ICONES_O].slice(0, 8); }
function haloViolet(ctx, s, k = 1) { const { W, H, t, m } = s; ctx.save(); halo(ctx, W / 2, H / 2, m * (0.55 + Math.sin(t * 1.4) * 0.04) * k, "rgba(110,70,255,A)", 0.8); ctx.restore(); }
const orbite = {
  police: "Figtree", fond: "noir",
  decor(ctx, s) { remplir(ctx, s.W, s.H, "#030306"); },
  scenes: {
    pilules(ctx, s, e) {
      const { W, H, t, m } = s, ic = iconesDe(e).slice(0, 7), n = ic.length, p = e5(pr(t, 0, 0.9)), R = m * 0.3 * lerp(0.4, 1, p); haloViolet(ctx, s, p);
      ic.forEach((nomI, k) => { const a = (k / n) * TAU + t * 0.5, z = 1 + Math.sin(a) * 0.18, x = W / 2 + Math.cos(a) * R, y = H / 2 + Math.sin(a) * R * 0.8; tuileNeon(ctx, s, x, y, m * 0.15 * z, k, nomI, { a: p, rot: Math.sin(t + k) * 0.12 }); });
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H / 2, { taille: fit(ctx, s, e.texte, m * 0.06, R * 1.2, 600), poids: 600, couleur: "#fff", a: eo(pr(t, 0.6, 1)) });
    },
    mots(ctx, s, e) {
      const { W, H, t, m } = s, ic = iconesDe(e);
      for (let k = 0; k < 10; k++) { const ang = hash(k + s.n * 13) * TAU, z = 1 - ((t * 0.35 + hash(k + 5)) % 1), sc = 1 / Math.max(0.12, z), x = W / 2 + Math.cos(ang) * m * 0.22 * sc, y = H / 2 + Math.sin(ang) * m * 0.3 * sc; tuileNeon(ctx, s, x, y, m * 0.07 * sc, k, ic[k % ic.length], { a: cl((1 - z) * 3) * cl(z * 4), rot: hash(k) - 0.5 }); }
      const T = e.texte || "", ta = fit(ctx, s, T, m * 0.08, W * 0.8, 500), p = eo(pr(t, 0.1, 0.6)); ctx.save(); ctx.shadowColor = "rgba(160,130,255,.8)"; ctx.shadowBlur = m * 0.03; ecrire(ctx, s, T, W / 2, H / 2, { taille: ta, poids: 500, couleur: "#F4F2FF", a: p, flou: (1 - p) * 10 }); ctx.restore();
    },
    cartes(ctx, s, e) {
      const { W, H, t, m, vertical } = s, it = elems(e, 3), ic = iconesDe(e), n = Math.max(1, it.length), T = m * (vertical ? 0.2 : 0.17); haloViolet(ctx, s, 0.8);
      it.forEach((x, k) => { const p = rs(pr(t, 0.1 + k * 0.18, 0.8 + k * 0.18)), cx = vertical ? W / 2 : W / 2 + (k - (n - 1) / 2) * T * 1.7, cy = vertical ? H / 2 + (k - (n - 1) / 2) * T * 1.55 : H / 2 - T * 0.2;
        tuileNeon(ctx, s, cx - (vertical ? T * 0.9 : 0), cy, T * p, k + 1, ic[k], { rot: Math.sin(t * 1.2 + k) * 0.06 });
        ecrire(ctx, s, x, vertical ? cx - T * 0.2 : cx, vertical ? cy : cy + T * 0.85, { taille: fit(ctx, s, x, m * 0.05, vertical ? W * 0.5 : T * 1.6, 600), poids: 600, al: vertical ? "left" : "center", couleur: "#F4F2FF", a: eo(pr(t, 0.4 + k * 0.18, 0.8 + k * 0.18)) }); });
    },
    pastille(ctx, s, e) {
      const { W, H, t, m } = s, T = m * 0.22, p = rs(pr(t, 0, 0.6)); haloViolet(ctx, s, 0.6);
      tuileNeon(ctx, s, W / 2, H / 2 - m * 0.05, T * p, 1, "message", { rot: Math.sin(t * 2) * 0.05, glyphe: (c, TT) => { for (let k = 0; k < 3; k++) { const b = Math.sin(t * 6 - k * 0.9) * 0.5 + 0.5; c.fillStyle = "#fff"; c.beginPath(); c.arc((k - 1) * TT * 0.2, (k === 1 ? 0.06 : -0.04) * TT - b * TT * 0.05, TT * 0.055, 0, TAU); c.fill(); } } });
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H / 2 + T * 0.9, { taille: fit(ctx, s, e.texte, m * 0.06, W * 0.8, 600), poids: 600, couleur: "#F4F2FF", a: eo(pr(t, 0.4, 0.8)) });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, T = m * 0.24, p = rs(pr(t, 0, 0.7)); haloViolet(ctx, s, 1.1 + Math.sin(t * 3) * 0.05);
      tuileNeon(ctx, s, W / 2, H * 0.43, T * p, 0, "", { glyphe: (c, TT, b) => { c.shadowColor = "#8B6BFF"; c.shadowBlur = TT * 0.2; c.strokeStyle = "#fff"; c.lineWidth = TT * 0.06; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(0, TT * 0.24); c.lineTo(0, -TT * 0.22); c.moveTo(-TT * 0.17, -TT * 0.05); c.lineTo(0, -TT * 0.22); c.lineTo(TT * 0.17, -TT * 0.05); c.stroke(); } });
      ecrire(ctx, s, s.nom, W / 2, H * 0.43 + T * 0.95, { taille: fit(ctx, s, s.nom, m * 0.09, W * 0.8, 700), poids: 700, couleur: "#fff", a: eo(pr(t, 0.4, 0.8)) });
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H * 0.43 + T * 1.35, { taille: fit(ctx, s, e.texte, m * 0.045, W * 0.84, 500), poids: 500, couleur: "rgba(244,242,255,.7)", a: eo(pr(t, 0.7, 1.1)) });
    },
  },
};

// ───────────────────────── Corail (réf. « Studio by ReLabel ») : rose poudré, bordeaux profond, flèche rouge, mots en étiquettes
const ROUGE_C = "#E0141F";
function roseFond(ctx, W, H, t) { degradeV(ctx, W, H, [[0, "#FBEDEF"], [1, "#F2C4CE"]]); halo(ctx, W * (0.3 + Math.sin(t * 0.4) * 0.1), H * 0.3, Math.max(W, H) * 0.5, "rgba(255,255,255,A)", 0.7); }
function vinFond(ctx, W, H) { degradeV(ctx, W, H, [[0, "#151012"], [0.5, "#3A1219"], [1, "#B0283E"]]); }
function curseurFleche(ctx, x, y, k) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, k * 1.1); ctx.lineTo(k * 0.3, k * 0.82); ctx.lineTo(k * 0.52, k * 1.25); ctx.lineTo(k * 0.68, k * 1.17); ctx.lineTo(k * 0.47, k * 0.75); ctx.lineTo(k * 0.85, k * 0.72); ctx.closePath(); ctx.fillStyle = ROUGE_C; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.5, k * 0.06); ctx.stroke(); ctx.restore(); }
function etiquettes(ctx, s, e, cx, cy, t, { taille, max }) {
  // Chaque mot dans son étiquette (le mot clé en rouge, avec sa pastille flèche), les lignes centrées
  const P = placer(ctx, s, e.texte || "", { taille, poids: 600, max: max * 0.8, nl: 3, inter: 1.7, x0: cx, y0: cy }), ta = P.taille, pad = ta * 0.42, gap = ta * 0.22;
  const parLigne = {}; P.mots.forEach((w) => (parLigne[w.k] ??= []).push(w));
  Object.values(parLigne).forEach((l) => { const tot = l.reduce((a, w) => a + w.w + pad * 2, 0) + gap * (l.length - 1); let x = cx - tot / 2; l.forEach((w) => { w.bx = x; x += w.w + pad * 2 + gap; }); });
  P.mots.forEach((w, j) => { const acc = estAcc(w.m, e), p = rs(pr(t, 0.1 + j * 0.13, 0.6 + j * 0.13)); if (p <= 0) return; const bw = w.w + pad * 2;
    ctx.save(); ctx.translate(w.bx + bw / 2, w.y); ctx.scale(p, p); rr(ctx, -bw / 2, -ta * 0.68, bw, ta * 1.36, ta * 0.3); ctx.fillStyle = acc ? ROUGE_C : "#fff"; ctx.fill();
    ecrire(ctx, s, w.m, 0, ta * 0.03, { taille: ta, poids: 600, couleur: acc ? "#fff" : "#1B1215" }); ctx.restore();
    if (acc) { const q = rs(pr(t, 0.3 + j * 0.13, 0.8 + j * 0.13)); ctx.save(); ctx.translate(w.bx - ta * 0.05, w.y - ta * 0.62); ctx.scale(q, q); ctx.fillStyle = ROUGE_C; ctx.beginPath(); ctx.arc(0, 0, ta * 0.36, 0, TAU); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); fleche(ctx, 0, 0, ta * 0.34, -Math.PI / 4, "#fff", Math.max(2, ta * 0.07)); ctx.restore(); } });
  return P;
}
const corail = {
  police: "Red Hat Display", fond: "blanc",
  decor(ctx, s) { roseFond(ctx, s.W, s.H, s.t); },
  scenes: {
    pastille(ctx, s, e) {
      const { W, H, t, m } = s, cw = W * 0.84, ch = cw * 0.46, q = e5(pr(t, 0, 0.5)); ctx.save(); ctx.translate(W / 2, H * 0.42 + (1 - q) * H * 0.4);
      ctx.shadowColor = "rgba(120,30,50,.15)"; ctx.shadowBlur = m * 0.06; rr(ctx, -cw / 2, -ch / 2, cw, ch, m * 0.03); ctx.fillStyle = "#fff"; ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "#F3F0F1"; rr(ctx, -cw / 2, -ch / 2, cw, ch * 0.16, m * 0.03); ctx.fill(); ctx.fillRect(-cw / 2, -ch / 2 + ch * 0.08, cw, ch * 0.08);
      [0, 1, 2].forEach((k) => { ctx.fillStyle = ROUGE_C; ctx.beginPath(); ctx.arc(-cw / 2 + m * 0.035 + k * m * 0.03, -ch / 2 + ch * 0.08, m * 0.008, 0, TAU); ctx.fill(); });
      const bw = cw * 0.8, bh = ch * 0.26; rr(ctx, -bw / 2, -bh / 2 + ch * 0.06, bw, bh, bh / 2); ctx.fillStyle = "#F6F2F3"; ctx.fill();
      const T = e.texte || "", vu = T.slice(0, Math.floor(T.length * pr(t, 0.45, 1.3))); ecrire(ctx, s, vu, -bw / 2 + bh * 0.5, ch * 0.06, { taille: fit(ctx, s, T, bh * 0.42, bw * 0.72, 500), poids: 500, al: "left", couleur: "#2A1A1E" });
      const clic = pr(t, 1.55, 1.7), r = bh * 0.36 * (1 - Math.sin(clic * Math.PI) * 0.15); ctx.fillStyle = ROUGE_C; ctx.beginPath(); ctx.arc(bw / 2 - bh * 0.5, ch * 0.06, r, 0, TAU); ctx.fill(); ctx.restore();
      const k = eio(pr(t, 0.9, 1.55)); curseurFleche(ctx, lerp(W * 0.9, W / 2 + bw / 2 - bh * 0.45, k), lerp(H * 0.7, H * 0.42 + ch * 0.06, k), m * 0.045);
    },
    impact(ctx, s, e) {
      const { W, H, t, m } = s; vinFond(ctx, W, H); const p = rs(pr(t, 0, 0.7)), T = m * 0.46, y = H * 0.44 + (1 - p) * H * 0.5;
      ctx.save(); ctx.translate(W / 2, y); ctx.fillStyle = "#fff"; rr(ctx, -T / 2, -T / 2, T, T, T * 0.36); ctx.fill(); ctx.strokeStyle = ROUGE_C; ctx.lineWidth = T * 0.13; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(0, T * 0.3); ctx.lineTo(0, -T * 0.25); ctx.moveTo(-T * 0.24, -T * 0.02); ctx.lineTo(0, -T * 0.26); ctx.lineTo(T * 0.24, -T * 0.02); ctx.stroke(); ctx.restore();
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H * 0.44 + T * 0.78, { taille: fit(ctx, s, e.texte, m * 0.08, W * 0.84, 700), poids: 700, couleur: "#fff", a: eo(pr(t, 0.5, 0.9)) });
    },
    mots(ctx, s, e) { const { W, H, t, m } = s; vinFond(ctx, W, H); etiquettes(ctx, s, e, W / 2, H / 2, t, { taille: m * 0.085, max: W * 0.8 }); },
    choix(ctx, s, e) {
      const { W, H, t, m } = s; vinFond(ctx, W, H); const it = elems(e, 2), mo = eio(pr(t, 0.2, 0.9));
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H * 0.3, { taille: fit(ctx, s, e.texte, m * 0.07, W * 0.84, 600), poids: 600, couleur: "#fff", a: eo(pr(t, 0, 0.4)) });
      it.forEach((x, k) => { const ta = fit(ctx, s, x, m * 0.06, W * 0.6, 600), w = lerp(m * 0.22, larg(ctx, s, x, ta, 600) + ta * 3, mo), h = lerp(m * 0.22, ta * 2, mo), cx = W / 2 + (k ? 1 : -1) * W * 0.12 * mo, cy = H / 2 + (k ? 1 : -1) * lerp(m * 0.15, m * 0.07, mo);
        ctx.save(); ctx.translate(cx, cy); rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.globalAlpha *= mo; ctx.fillStyle = k ? "#2A1A1E" : ROUGE_C; ctx.beginPath(); ctx.arc(-w / 2 + h * 0.55, 0, h * 0.28, 0, TAU); ctx.fill(); fleche(ctx, -w / 2 + h * 0.55, 0, h * 0.26, k ? 0 : -Math.PI / 4, "#fff", 2.2); ecrire(ctx, s, x, -w / 2 + h * 1.05, ta * 0.03, { taille: ta, poids: 600, al: "left", couleur: "#1B1215" }); ctx.restore(); });
    },
    aplat(ctx, s, e) {
      const { W, H, t, m } = s; vinFond(ctx, W, H); const R0 = m * 0.22;
      for (let k = 0; k < 36; k++) { const a = (k / 36) * TAU + hash(k) * 0.2, v = (t * 0.9 + hash(k + 3)) % 1, r1 = R0 + v * Math.max(W, H) * 0.7, r2 = r1 + m * (0.05 + hash(k + 9) * 0.12); ctx.strokeStyle = k % 3 ? `rgba(225,20,31,${0.9 * (1 - v)})` : `rgba(255,255,255,${0.8 * (1 - v)})`; ctx.lineWidth = Math.max(1.5, m * (k % 3 ? 0.008 : 0.003)); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); ctx.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2); ctx.stroke(); }
      const ms = String(e.texte || "").split(/\s+/).filter(Boolean), dernier = ms.pop() ?? "", debut = ms.join(" "), td = fit(ctx, s, debut || dernier, m * 0.09, W * 0.8, 600);
      if (debut) ecrire(ctx, s, debut, W / 2, H / 2 - td * 0.55, { taille: td, poids: 600, couleur: "#fff", a: eo(pr(t, 0.1, 0.5)) });
      const acc = e.accent ? String(e.accent) : dernier, ta = td * 0.82, w = larg(ctx, s, acc, ta, 600) + ta, p = rs(pr(t, 0.4, 1)); ctx.save(); ctx.translate(W / 2, H / 2 + td * 0.6); ctx.scale(p, p); rr(ctx, -w / 2, -ta * 0.66, w, ta * 1.32, ta * 0.22); ctx.fillStyle = ROUGE_C; ctx.fill(); ecrire(ctx, s, acc, 0, ta * 0.03, { taille: ta, poids: 600, couleur: "#fff" }); ctx.restore();
      if (p > 0.5) curseurFleche(ctx, W / 2 + w * 0.2, H / 2 + td * 0.7, m * 0.04);
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, nom = s.nom.toUpperCase(), ta = fit(ctx, s, nom, m * 0.2, W * 0.8, 900), p = e5(pr(t, 0, 0.6));
      ctx.save(); ctx.beginPath(); ctx.rect(0, H * 0.42 - ta * 0.55, W, ta * 1.1); ctx.clip(); ecrire(ctx, s, nom, W / 2, H * 0.42, { taille: ta, poids: 900, couleur: "#2A0F14", dy: (1 - p) * ta, ls: "-0.03em" }); ctx.restore();
      const q = e5(pr(t, 0.3, 0.8)); ctx.fillStyle = ROUGE_C; ctx.fillRect(W / 2 - larg(ctx, s, nom, ta, 900) / 2, H * 0.42 + ta * 0.42, larg(ctx, s, nom, ta, 900) * q, Math.max(3, ta * 0.07));
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H * 0.42 + ta * 0.85, { taille: fit(ctx, s, e.texte, m * 0.05, W * 0.84, 600), poids: 600, couleur: "#2A0F14", a: eo(pr(t, 0.6, 1)) });
      if (s.lien) ecrire(ctx, s, s.lien, W / 2, H * 0.42 + ta * 0.85 + m * 0.08, { taille: m * 0.035, poids: 500, couleur: "rgba(42,15,20,.6)", a: eo(pr(t, 0.8, 1.2)) });
      logoMembre(ctx, s, W / 2, H * 0.42 - ta * 0.9, m * 0.06);
    },
  },
};

// ───────────────────────── Onde (réf. « Staying Power ») : gris clair et lumière en biais, ondes rouges en pointillés, rouge sombre et noir
const ROUGE_O = "#B3141C", NOIR_O = "#121212";
function ondes(ctx, x, y, t, R0, n = 7, a = 1) { for (let k = 0; k < n; k++) { const r = R0 * (0.25 + ((k / n + t * 0.06) % 1)), dots = Math.floor(r / 4); ctx.fillStyle = `rgba(200,40,50,${0.35 * a * (1 - r / (R0 * 1.25))})`; for (let j = 0; j < dots; j++) { const b = (j / dots) * TAU; ctx.fillRect(x + Math.cos(b) * r, y + Math.sin(b) * r, 1.6, 1.6); } } }
function crochets(ctx, x, y, w, h, L, ep, c) { ctx.strokeStyle = c; ctx.lineWidth = ep; ctx.lineCap = "square"; [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([a, b, sx, sy]) => { ctx.beginPath(); ctx.moveTo(a, b + sy * L); ctx.lineTo(a, b); ctx.lineTo(a + sx * L, b); ctx.stroke(); }); }
function hexa(ctx, x, y, R) { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * TAU) / 6; ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.closePath(); }
function motsDeuxTons(ctx, s, e, P, t, couleur = NOIR_O, d0 = 0.1, pas = 0.08) { P.mots.forEach((w) => { const p = e5(pr(t, d0 + w.i * pas, d0 + 0.45 + w.i * pas)); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(w.m, e) ? ROUGE_O : couleur, a: p, dy: (1 - p) * P.taille * 0.35, ls: "-0.03em" }); }); }
const onde = {
  police: "Inter Tight", fond: "blanc",
  decor(ctx, s) {
    const { W, H, t, m } = s; remplir(ctx, W, H, "#ECECEC");
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.6); [[-0.3, 0.16], [0.05, 0.08], [0.32, 0.2]].forEach(([o, l], k) => { const x = (o + Math.sin(t * 0.2 + k) * 0.03) * Math.max(W, H), g = ctx.createLinearGradient(x - l * W, 0, x + l * W, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(x - l * W, -H * 1.5, l * W * 2, H * 3); }); ctx.restore();
    ondes(ctx, W * 1.02, -H * 0.02, t, m * 0.55); ondes(ctx, -W * 0.05, H * 1.02, t + 3, m * 0.6);
  },
  scenes: {
    mots(ctx, s, e) {
      const { W, H, t, m } = s;
      if (s.n % 2 === 0) { const p = pr(t, 0, 0.7); if (p < 1) halo(ctx, W / 2, H / 2, m * 0.3 * (0.5 + p), "rgba(220,40,50,A)", 0.6 * (1 - p)); }
      const P = placer(ctx, s, e.texte || "", { taille: m * (s.n % 2 ? 0.13 : 0.1), poids: 800, max: W * 0.86, nl: 4, inter: s.n % 2 ? 1.0 : 1.1, x0: W / 2, y0: H / 2 }); motsDeuxTons(ctx, s, e, P, t, NOIR_O, s.n % 2 ? 0.1 : 0.6);
      if (s.n % 2 === 0) P.mots.filter((w) => estAcc(w.m, e)).forEach((w) => { for (let k = 0; k < 6; k++) { const a = eo(pr(t, 1 + k * 0.05, 1.4 + k * 0.05)), bx = w.x + (k % 6 + 0.5) * (w.w / 6), by = w.y + P.taille * (0.78 + Math.sin(t * 4 + k) * 0.06); ecrire(ctx, s, "€", bx, by, { taille: P.taille * 0.32, poids: 700, couleur: ROUGE_O, a }); } });
    },
    pastille(ctx, s, e) {
      const { W, H, t, m } = s, q = e5(pr(t, 0, 0.6)), bw = W * lerp(1.1, 0.84, q), bh = H * lerp(0.9, 0.62, q); crochets(ctx, W / 2 - bw / 2, H / 2 - bh / 2, bw, bh, m * 0.06, Math.max(3, m * 0.007), NOIR_O);
      const P = placer(ctx, s, e.texte || "", { taille: m * 0.1, poids: 800, max: W * 0.74, nl: 3, inter: 1.0, x0: W / 2, y0: H / 2 - bh * 0.28 }); motsDeuxTons(ctx, s, e, P, t, NOIR_O, 0.2);
      const T = m * 0.12; [[-1, ROUGE_O, 0.8], [1, ROUGE_O, 0.8], [0, NOIR_O, 1]].forEach(([k, c, sc], j) => { const p = rs(pr(t, 0.5 + j * 0.12, 1 + j * 0.12)); ctx.save(); ctx.translate(W / 2 + k * T * 0.9, H / 2 + bh * 0.12); ctx.scale(p * sc, p * sc); ctx.fillStyle = c; ctx.globalAlpha *= k ? 0.85 : 1; ctx.beginPath(); ctx.arc(0, -T * 0.35, T * 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, T * 0.42, T * 0.5, T * 0.42, 0, Math.PI, 0); ctx.fill(); ctx.restore(); });
    },
    pilules(ctx, s, e) {
      const { W, H, t, m } = s, it = (e.items ?? []).slice(0, 3), R = m * 0.1;
      it.forEach((x, k) => { const p = rs(pr(t, 0.1 + k * 0.3, 0.7 + k * 0.3)), cx = W * (k % 2 ? 0.66 : 0.34), cy = H / 2 + (k - (it.length - 1) / 2) * m * 0.36; if (p <= 0) return;
        ctx.save(); ctx.translate(cx, cy - m * 0.05); ctx.scale(p, p); const g = ctx.createLinearGradient(0, -R, 0, R); g.addColorStop(0, "#D8222B"); g.addColorStop(1, "#8E0D14"); ctx.shadowColor = "rgba(140,10,20,.35)"; ctx.shadowBlur = m * 0.03; hexa(ctx, 0, 0, R); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; hexa(ctx, 0, 0, R * 0.8); ctx.stroke(); if (s.icone) s.icone(ctx, x?.icone || "etoile", 0, 0, R * 0.8, "#fff", 2.4); ctx.restore();
        const ms = txt(x).split(/\s+/), a = ms[0] ?? "", b = ms.slice(1).join(" "), ta = m * 0.048; ecrire(ctx, s, a, cx, cy + R * 0.75, { taille: ta, poids: 800, couleur: NOIR_O, a: eo(pr(t, 0.3 + k * 0.3, 0.7 + k * 0.3)) }); if (b) ecrire(ctx, s, b, cx, cy + R * 0.75 + ta * 1.05, { taille: ta, poids: 800, couleur: ROUGE_O, a: eo(pr(t, 0.4 + k * 0.3, 0.8 + k * 0.3)) }); });
    },
    liste(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 4), ta = m * 0.045, h = ta * 2.1, y0 = H / 2 - ((it.length - 1) * h * 1.6) / 2; let rang = 0;
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, y0 - h * 1.8, { taille: fit(ctx, s, e.texte, m * 0.07, W * 0.84, 800), poids: 800, couleur: NOIR_O, a: eo(pr(t, 0, 0.3)) });
      it.forEach((x, k) => { const w = larg(ctx, s, x, ta, 700) + ta * 1.6, plein = k % 2 === 0, p = e5(pr(t, 0.2 + k * 0.3, 0.6 + k * 0.3)), y = y0 + k * h * 1.6, bx = W * 0.08 + (k % 2) * W * 0.18 + rang; if (p <= 0) return;
        ctx.save(); ctx.globalAlpha *= p; ctx.translate((1 - p) * -W * 0.2, 0); rr(ctx, bx, y - h / 2, w, h, 3); if (plein) { ctx.fillStyle = ROUGE_O; ctx.fill(); } else { ctx.strokeStyle = ROUGE_O; ctx.lineWidth = 2; ctx.stroke(); }
        ecrire(ctx, s, x, bx + ta * 0.8, y + ta * 0.04, { taille: ta, poids: 700, al: "left", couleur: plein ? "#fff" : ROUGE_O }); ctx.restore(); rang = 0; });
    },
    aplat(ctx, s, e) {
      const { W, H, t, m } = s, ms = String(e.texte || "").split(/\s+/).filter(Boolean), cut = Math.max(1, ms.length - 2), A = ms.slice(0, cut).join(" "), B = ms.slice(cut).join(" ");
      const PA = placer(ctx, s, A, { taille: m * 0.1, poids: 800, max: W * 0.84, nl: 3, inter: 1.0, x0: W / 2, y0: H / 2 - m * 0.1 }); motsDeuxTons(ctx, s, {}, PA, t);
      const tb = fit(ctx, s, B, m * 0.14, W * 0.84, 800), q = e5(pr(t, 0.7, 1.2)); ecrire(ctx, s, B, W / 2, H / 2 - m * 0.1 + PA.taille * (PA.lignes.length / 2 + 0.2) + tb * 0.6, { taille: tb, poids: 800, couleur: ROUGE_O, a: q, ech: 1.15 - 0.15 * q, ls: "-0.04em" });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, nom = s.nom.toUpperCase(), tn = fit(ctx, s, nom, m * 0.1, W * 0.6, 800), wn = larg(ctx, s, nom, tn, 800), T = tn * 1.5, x0 = W / 2 - (wn + T * 0.9) / 2, p = e5(pr(t, 0, 0.6));
      ctx.save(); ctx.translate(x0 + T * 0.3, H / 2); ctx.scale(p, p); ctx.fillStyle = ROUGE_O; ctx.beginPath(); ctx.moveTo(-T * 0.15, T * 0.5); ctx.lineTo(T * 0.1, -T * 0.5); ctx.lineTo(T * 0.35, -T * 0.5); ctx.lineTo(T * 0.1, T * 0.5); ctx.closePath(); ctx.fill(); ctx.fillStyle = NOIR_O; ctx.beginPath(); ctx.moveTo(-T * 0.35, T * 0.1); ctx.lineTo(-T * 0.2, -T * 0.3); ctx.lineTo(0, -T * 0.3); ctx.lineTo(-T * 0.15, T * 0.1); ctx.closePath(); ctx.fill(); ctx.restore();
      ecrire(ctx, s, nom, x0 + T * 0.85, H / 2, { taille: tn, poids: 800, al: "left", couleur: ROUGE_O, a: eo(pr(t, 0.3, 0.7)), ls: "0.01em" });
      if (e.texte) ecrire(ctx, s, e.texte, x0 + T * 0.85, H / 2 + tn * 0.85, { taille: fit(ctx, s, e.texte, tn * 0.38, wn, 600), poids: 600, al: "left", couleur: NOIR_O, a: eo(pr(t, 0.5, 0.9)), ls: "0.18em" });
      ecrire(ctx, s, `#${s.nom.replace(/\s+/g, "")}`, W / 2, H * 0.82, { taille: m * 0.035, poids: 600, couleur: NOIR_O, a: eo(pr(t, 0.9, 1.3)) });
    },
  },
};

// ───────────────────────── Braise (réf. « Motions ») : brun profond, orange chaud, anneau de feu, pilules qui suivent une courbe
const ORANGE_B = "#F28A2E", AMBRE = "#FFC24A";
function feu(ctx, W, H, t) { degradeV(ctx, W, H, [[0, "#F29A3A"], [0.5, "#B45A1E"], [1, "#3A1C10"]]); halo(ctx, W * (0.5 + Math.sin(t * 0.5) * 0.2), H * 0.3, Math.max(W, H) * 0.5, "rgba(255,200,120,A)", 0.4); }
function scintille(ctx, x, y, R, rot = 0, c = AMBRE) { ctx.save(); ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = R; etoileN(ctx, x, y, R, R * 0.22, 4, rot); ctx.fill(); ctx.restore(); }
const braise = {
  police: "Outfit", fond: "noir",
  decor(ctx, s) { const { W, H, t } = s; remplir(ctx, W, H, "#140D0A"); halo(ctx, W * 0.5, H * 1.05, Math.max(W, H) * 0.6, "rgba(200,90,30,A)", 0.35 + Math.sin(t) * 0.05); },
  scenes: {
    pastille(ctx, s, e) {
      const { W, H, t, m } = s, p = e5(pr(t, 0, 0.7)), R = m * 0.34 * lerp(0.6, 1, p);
      ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = "#120C0A"; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, TAU); ctx.fill();
      for (let k = 0; k < 3; k++) { ctx.strokeStyle = k ? `rgba(242,138,46,${0.25 / k})` : "#F7A048"; ctx.lineWidth = m * (k ? 0.03 * k : 0.012); ctx.shadowColor = "#FF7A1A"; ctx.shadowBlur = m * 0.06; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, TAU); ctx.stroke(); }
      ctx.shadowBlur = 0; for (let k = 0; k < 4; k++) { const a = t * 0.8 + (k * TAU) / 4; ctx.save(); ctx.translate(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = AMBRE; ctx.beginPath(); ctx.moveTo(m * 0.03, 0); ctx.lineTo(-m * 0.02, -m * 0.022); ctx.lineTo(-m * 0.01, 0); ctx.lineTo(-m * 0.02, m * 0.022); ctx.closePath(); ctx.fill(); ctx.restore(); }
      ctx.restore(); ecrire(ctx, s, e.texte || "", W / 2, H / 2, { taille: fit(ctx, s, e.texte || "", m * 0.06, R * 1.6, 400), poids: 400, couleur: "#F5EDE6", a: eo(pr(t, 0.4, 0.9)) });
    },
    mots(ctx, s, e) {
      const { W, H, t, d, m } = s;
      if (s.n % 2 === 1) {
        // Une lueur jaune qui passe sur la phrase et l'allume
        const T = e.texte || "", ta = fit(ctx, s, T, m * 0.08, W * 0.84, 500), x = lerp(W * 0.1, W * 0.9, eio(pr(t, 0.2, d - 0.3)));
        ecrire(ctx, s, T, W / 2, H / 2, { taille: ta, poids: 500, couleur: "rgba(245,237,230,.35)" }); ctx.save(); ctx.beginPath(); ctx.arc(x, H / 2, m * 0.16, 0, TAU); ctx.clip(); ecrire(ctx, s, T, W / 2, H / 2, { taille: ta, poids: 500, couleur: "#FFF6E8" }); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = "lighter"; halo(ctx, x, H / 2, m * 0.13, "rgba(255,210,60,A)", 0.9); ctx.restore(); return;
      }
      feu(ctx, W, H, t); const ms = String(e.texte || "").split(/\s+/).filter(Boolean), acc = ms.findIndex((x) => estAcc(x, e)), k = acc >= 0 ? acc : ms.length - 1, A = ms.filter((_, j) => j !== k).join(" "), B = ms[k] ?? "";
      const ta = fit(ctx, s, A, m * 0.09, W * 0.84, 400); ecrire(ctx, s, A, W / 2, H * 0.42, { taille: ta, poids: 400, couleur: "#FFF6EE", a: eo(pr(t, 0.1, 0.5)) * (1 - pr(t, 1.1, 1.4)) }); scintille(ctx, W / 2 + m * 0.12, H * 0.42 - ta * 1.1, m * 0.035 * rs(pr(t, 0.3, 0.8)), t);
      const q = e5(pr(t, 1.1, 1.6)); if (q > 0) { ctx.save(); ctx.fillStyle = ORANGE_B; ctx.shadowColor = "rgba(255,140,40,.6)"; ctx.shadowBlur = m * 0.05; ctx.fillRect(W * (1 - q), H / 2 - m * 0.11, W, m * 0.22); ctx.restore(); scintille(ctx, W * 0.24 + W * (1 - q), H / 2, m * 0.045, t * 2, "#fff"); ecrire(ctx, s, B, W * 0.34 + W * (1 - q), H / 2, { taille: fit(ctx, s, B, m * 0.1, W * 0.6, 500), poids: 500, al: "left", couleur: "#fff" }); }
    },
    pilules(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 5), n = Math.max(1, it.length), l = eo(pr(t, 0, 0.5)); ctx.strokeStyle = "rgba(255,240,225,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H * 0.4 * l); ctx.stroke();
      it.forEach((x, k) => { const p = rs(pr(t, 0.4 + k * 0.12, 0.9 + k * 0.12)), cx = W / 2 + (k - (n - 1) / 2) * W * 0.17; ctx.save(); ctx.fillStyle = "#FFE7C9"; ctx.shadowColor = AMBRE; ctx.shadowBlur = m * 0.04; ctx.beginPath(); ctx.arc(cx, H * 0.44, m * 0.012 * p, 0, TAU); ctx.fill(); ctx.restore(); ecrire(ctx, s, x, cx, H * 0.44 + m * 0.06, { taille: fit(ctx, s, x, m * 0.032, W * 0.16, 400), poids: 400, couleur: "rgba(245,237,230,.75)", a: eo(pr(t, 0.6 + k * 0.12, 1 + k * 0.12)) }); });
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H * 0.6, { taille: fit(ctx, s, e.texte, m * 0.06, W * 0.84, 400), poids: 400, couleur: "#F5EDE6", a: eo(pr(t, 0.9, 1.3)) });
    },
    liste(ctx, s, e) {
      const { W, H, t, d, m } = s; remplir(ctx, W, H, "#F7F2EC"); for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(W * (0.7 + k * 0.08), H * (0.1 + k * 0.05)); ctx.rotate(0.5 + k * 0.1 + Math.sin(t + k) * 0.05); const g = ctx.createLinearGradient(-m * 0.3, 0, m * 0.3, 0); g.addColorStop(0, "rgba(255,200,60,0)"); g.addColorStop(0.5, "rgba(255,190,60,.55)"); g.addColorStop(1, "rgba(255,200,60,0)"); ctx.fillStyle = g; ctx.filter = "blur(6px)"; ctx.fillRect(-m * 0.3, -m * 0.02, m * 0.6, m * 0.04); ctx.restore(); }
      const it = elems(e, 3), n = Math.max(1, it.length), P = [[W * 0.1, H * 0.15], [W * 1.1, H * 0.35], [W * -0.2, H * 0.65], [W * 0.85, H * 0.9]], bez = (q) => { const u = 1 - q; return [0, 1].map((j) => u * u * u * P[0][j] + 3 * u * u * q * P[1][j] + 3 * u * q * q * P[2][j] + q * q * q * P[3][j]); };
      const fin = eio(pr(t, 0, d * 0.9)); ctx.strokeStyle = "#C46A3A"; ctx.lineWidth = 1.5; ctx.beginPath(); for (let q = 0; q <= fin; q += 0.01) { const [x, y] = bez(q); q === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); const [px, py] = bez(fin); ctx.fillStyle = "#C46A3A"; ctx.beginPath(); ctx.arc(px, py, m * 0.01, 0, TAU); ctx.fill();
      it.forEach((x, k) => { const q0 = (k + 0.6) / (n + 0.4), p = rs(pr(fin, q0 - 0.08, q0 + 0.05)); if (p <= 0) return; const [cx, cy] = bez(q0), ta = fit(ctx, s, x, m * 0.05, W * 0.6, 400), w = larg(ctx, s, x, ta, 400) + ta * 3, h = ta * 2.2;
        ctx.save(); ctx.translate(cl(cx, w / 2 + 10, W - w / 2 - 10), cy); ctx.scale(p, p); const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, "#F07A1E"); g.addColorStop(1, "#F5A04A"); ctx.shadowColor = "rgba(240,122,30,.4)"; ctx.shadowBlur = m * 0.03; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; scintille(ctx, -w / 2 + h * 0.55, 0, h * 0.22, 0, "#FFE7C9"); ecrire(ctx, s, x, -w / 2 + h * 0.95, ta * 0.03, { taille: ta, poids: 400, al: "left", couleur: "#fff" }); ctx.restore(); });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, p = rs(pr(t, 0, 0.8)), T = m * 0.2; halo(ctx, W / 2, H * 0.44, m * 0.4, "rgba(240,120,30,A)", 0.5 * p);
      ctx.save(); ctx.translate(W / 2, H * 0.44); ctx.scale(p, p); const g = ctx.createLinearGradient(0, -T / 2, 0, T / 2); g.addColorStop(0, "#FFF4E6"); g.addColorStop(1, "#E9E2DA"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-T * 0.55, T * 0.45); ctx.lineTo(-T * 0.15, -T * 0.4); ctx.lineTo(T * 0.05, T * 0.05); ctx.lineTo(-T * 0.15, T * 0.45); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(T * 0.55, T * 0.45); ctx.lineTo(T * 0.15, -T * 0.4); ctx.lineTo(-T * 0.05, T * 0.05); ctx.lineTo(T * 0.15, T * 0.45); ctx.closePath(); ctx.fill();
      const o = ctx.createLinearGradient(0, -T / 2, 0, T / 2); o.addColorStop(0, "#FFC24A"); o.addColorStop(1, "#E8641C"); ctx.fillStyle = o; ctx.beginPath(); ctx.moveTo(0, -T * 0.05); ctx.lineTo(-T * 0.13, -T * 0.5); ctx.lineTo(T * 0.13, -T * 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
      ecrire(ctx, s, s.nom, W / 2, H * 0.44 + T * 0.9, { taille: fit(ctx, s, s.nom, m * 0.09, W * 0.8, 500), poids: 500, couleur: "#FFF4E6", a: eo(pr(t, 0.4, 0.9)) });
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H * 0.44 + T * 1.35, { taille: fit(ctx, s, e.texte, m * 0.045, W * 0.84, 400), poids: 400, couleur: "rgba(255,244,230,.65)", a: eo(pr(t, 0.7, 1.1)) });
    },
  },
};

// ───────────────────────── Émeraude (réf. « secureframe ») : l'or du problème puis le vert émeraude de la solution, lumière et pixels
const EMER = "#16D69C", OR = "#F2B640";
function lueurOr(ctx, W, H, t, m) { remplir(ctx, W, H, "#050302"); halo(ctx, W * 0.85, H * 0.35, Math.max(W, H) * 0.55, "rgba(230,160,40,A)", 0.55); for (let k = 0; k < 40; k++) { const x = (hash(k) * W + t * 20 * (hash(k + 1) - 0.5)) % W, y = (hash(k + 3) * H - t * 15) % H, r = m * 0.002 * (1 + hash(k + 5) * 2); ctx.fillStyle = `rgba(255,200,90,${0.3 + hash(k + 8) * 0.6})`; ctx.beginPath(); ctx.arc(x, (y + H) % H, r, 0, TAU); ctx.fill(); } }
function lueurVerte(ctx, W, H, t, m) { remplir(ctx, W, H, "#020A08"); halo(ctx, W / 2, H * 1.0, Math.max(W, H) * 0.6, "rgba(22,214,156,A)", 0.5); halo(ctx, W * 0.3, H * 0.1, Math.max(W, H) * 0.4, "rgba(22,180,140,A)", 0.18); }
function pixels(ctx, W, H, t, m, a = 1) { for (let k = 0; k < 26; k++) { const x = hash(k + 40) * W, y = ((hash(k + 41) * H * 1.2 - t * m * (0.05 + hash(k) * 0.08)) % (H * 1.2) + H * 1.2) % (H * 1.2) - H * 0.1, c = m * (0.012 + hash(k + 42) * 0.03); ctx.fillStyle = `rgba(22,214,156,${a * (0.12 + hash(k + 43) * 0.5)})`; ctx.fillRect(x, y, c, c); } }
const emeraude = {
  police: "Inter Tight", fond: "noir",
  decor(ctx, s) { lueurVerte(ctx, s.W, s.H, s.t, s.m); },
  scenes: {
    mots(ctx, s, e) {
      const { W, H, t, m } = s, or = s.n % 2 === 0; if (or) lueurOr(ctx, W, H, t, m); else { lueurVerte(ctx, W, H, t, m); pixels(ctx, W, H, t, m); }
      const P = placer(ctx, s, e.texte || "", { taille: m * 0.085, poids: 600, max: W * 0.84, nl: 3, x0: W / 2, y0: H / 2 });
      P.mots.forEach((w) => { const p = eo(pr(t, 0.1 + w.i * 0.08, 0.6 + w.i * 0.08)), acc = estAcc(w.m, e); ctx.save(); if (acc) { ctx.shadowColor = or ? OR : EMER; ctx.shadowBlur = m * 0.04; } ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 600, al: "left", couleur: acc ? (or ? "#FFD27A" : "#7BFFD0") : "#F3FFFB", a: p, flou: (1 - p) * 10, ls: "-0.02em" }); ctx.restore(); });
      if (or) { const q = eio(pr(t, 0.2, 2)); ctx.save(); ctx.strokeStyle = "rgba(255,200,90,.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(W * 0.08, H * 0.68); ctx.lineTo(W * 0.92, H * 0.68); ctx.stroke(); ctx.fillStyle = "#FFE2A0"; ctx.shadowColor = OR; ctx.shadowBlur = m * 0.04; ctx.fillRect(W * 0.08, H * 0.68 - 1.5, W * 0.84 * q, 3); ctx.beginPath(); ctx.arc(W * 0.08 + W * 0.84 * q, H * 0.68, m * 0.008, 0, TAU); ctx.fill(); ctx.restore(); }
    },
    impact(ctx, s, e) {
      const { W, H, t, m } = s; lueurOr(ctx, W, H, t, m); const a = lerp(-2.2, 0.4, eio(pr(t, 0, 1.2))); ctx.save(); ctx.strokeStyle = "#FFD27A"; ctx.shadowColor = OR; ctx.shadowBlur = m * 0.05; ctx.lineWidth = m * 0.008; ctx.beginPath(); ctx.arc(W * 0.62, H / 2, m * 0.35, a - 0.9, a); ctx.stroke(); ctx.lineWidth = m * 0.003; ctx.beginPath(); ctx.arc(W * 0.62, H / 2, m * 0.3, a - 1.3, a - 0.1); ctx.stroke(); ctx.restore();
      const T = [e.avant, e.texte].filter(Boolean).join(" "); ecrire(ctx, s, T, W / 2, H / 2, { taille: fit(ctx, s, T, m * 0.1, W * 0.84, 600), poids: 600, couleur: "#FFF8EA", a: eo(pr(t, 0.2, 0.6)) });
    },
    aplat(ctx, s, e) {
      const { W, H, t, m } = s; lueurVerte(ctx, W, H, t, m); const T = e.texte || s.nom, ta = fit(ctx, s, T, m * 0.11, W * 0.84, 600), p = eo(pr(t, 0.2, 0.8));
      for (let k = 0; k < 7; k++) { const y = H / 2 + (hash(k) - 0.5) * m * 0.25, x = lerp(-W * 0.5, W * 1.5, (t * 0.7 + hash(k + 2)) % 1); ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createLinearGradient(x - W * 0.3, 0, x, 0); g.addColorStop(0, "rgba(22,214,156,0)"); g.addColorStop(1, "rgba(120,255,210,.8)"); ctx.fillStyle = g; ctx.fillRect(x - W * 0.3, y, W * 0.3, Math.max(1.5, m * 0.004)); ctx.restore(); }
      ctx.save(); ctx.shadowColor = EMER; ctx.shadowBlur = m * 0.04 * p; ecrire(ctx, s, T, W / 2, H / 2, { taille: ta, poids: 600, couleur: "#fff", a: p, flou: (1 - p) * 12, ls: "-0.03em" }); ctx.restore();
    },
    liste(ctx, s, e) {
      const { W, H, t, m } = s; lueurVerte(ctx, W, H, t, m); const it = elems(e, 4), cw = W * 0.86, rh = m * 0.1, ch = rh * (it.length + 1.3), q = e5(pr(t, 0, 0.6));
      ctx.save(); ctx.translate(W / 2, H / 2 + (1 - q) * H * 0.3); ctx.transform(1, -0.12, 0.18, 0.92, 0, 0); ctx.globalAlpha *= q; rr(ctx, -cw / 2, -ch / 2, cw, ch, m * 0.02); ctx.fillStyle = "rgba(6,28,23,.92)"; ctx.fill(); ctx.strokeStyle = "rgba(22,214,156,.45)"; ctx.lineWidth = 1.5; ctx.stroke();
      if (e.texte) ecrire(ctx, s, e.texte, -cw / 2 + m * 0.04, -ch / 2 + rh * 0.6, { taille: m * 0.04, poids: 600, al: "left", couleur: "#BFFBE6" });
      it.forEach((x, k) => { const y = -ch / 2 + rh * (k + 1.5), p = pr(t, 0.4 + k * 0.25, 0.7 + k * 0.25); ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(-cw / 2 + m * 0.03, y + rh * 0.42, cw - m * 0.06, 1); ctx.save(); ctx.globalAlpha *= eo(p); ctx.fillStyle = EMER; ctx.shadowColor = EMER; ctx.shadowBlur = m * 0.02; ctx.beginPath(); ctx.arc(-cw / 2 + m * 0.06, y, m * 0.018, 0, TAU); ctx.fill(); ctx.restore(); if (p > 0 && s.icone) s.icone(ctx, "check", -cw / 2 + m * 0.06, y, m * 0.024, "#042018", 3);
        ecrire(ctx, s, x, -cw / 2 + m * 0.1, y, { taille: fit(ctx, s, x, m * 0.042, cw * 0.62, 500), poids: 500, al: "left", couleur: "#E6FFF6", a: eo(p) }); ctx.save(); ctx.globalAlpha *= eo(p); rr(ctx, cw / 2 - m * 0.16, y - m * 0.016, m * 0.12, m * 0.032, m * 0.016); ctx.fillStyle = "rgba(22,214,156,.85)"; ctx.fill(); ctx.restore(); });
      ctx.restore();
    },
    pastille(ctx, s, e) {
      const { W, H, t, m } = s; lueurVerte(ctx, W, H, t, m); const T = e.texte || "", ta = fit(ctx, s, T, m * 0.08, W * 0.7, 600), w = larg(ctx, s, T, ta, 600), q = eio(pr(t, 0, 0.8));
      ecrire(ctx, s, T, W / 2, H / 2, { taille: ta, poids: 600, couleur: "#fff", a: eo(pr(t, 0.2, 0.6)) });
      ctx.save(); ctx.strokeStyle = "#7BFFD0"; ctx.shadowColor = EMER; ctx.shadowBlur = m * 0.03; ctx.lineWidth = m * 0.008; ctx.lineCap = "round"; [-1, 1].forEach((sg) => { const cx = W / 2 + sg * (w / 2 + ta * 0.5); ctx.beginPath(); ctx.arc(cx, H / 2, ta * 0.7, sg < 0 ? Math.PI * 0.6 : -Math.PI * 0.4, sg < 0 ? Math.PI * 0.6 + Math.PI * 0.8 * q : -Math.PI * 0.4 + Math.PI * 0.8 * q); ctx.stroke(); }); ctx.restore();
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s; lueurVerte(ctx, W, H, t, m); pixels(ctx, W, H, t, m, 0.5); const tn = fit(ctx, s, s.nom, m * 0.1, W * 0.8, 600), p = eo(pr(t, 0, 0.6));
      ecrire(ctx, s, s.nom, W / 2, H * 0.44, { taille: tn, poids: 600, couleur: "#fff", a: p, flou: (1 - p) * 10, ls: "-0.03em" }); logoMembre(ctx, s, W / 2, H * 0.44 - tn * 1.3, m * 0.06);
      const T = e.texte || "", tb = m * 0.045, bw = larg(ctx, s, T, tb, 700) + tb * 2.4, bh = tb * 2.3, q = rs(pr(t, 0.5, 1.1)), clic = pr(t, 1.6, 1.8), sc = q * (1 - Math.sin(clic * Math.PI) * 0.06);
      if (T) { ctx.save(); ctx.translate(W / 2, H * 0.44 + tn * 1.1); ctx.scale(sc, sc); ctx.shadowColor = EMER; ctx.shadowBlur = m * 0.04; rr(ctx, -bw / 2, -bh / 2, bw, bh, m * 0.012); ctx.fillStyle = EMER; ctx.fill(); ctx.shadowBlur = 0; ecrire(ctx, s, T, 0, tb * 0.04, { taille: tb, poids: 700, couleur: "#022218" }); ctx.restore();
        const k = eio(pr(t, 0.9, 1.6)); curseurNoir(ctx, lerp(W * 0.85, W / 2 + bw * 0.25, k), lerp(H * 0.75, H * 0.44 + tn * 1.15, k), m * 0.045); }
    },
  },
};
function curseurNoir(ctx, x, y, k) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, k * 1.1); ctx.lineTo(k * 0.3, k * 0.82); ctx.lineTo(k * 0.52, k * 1.25); ctx.lineTo(k * 0.68, k * 1.17); ctx.lineTo(k * 0.47, k * 0.75); ctx.lineTo(k * 0.85, k * 0.72); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = "#111"; ctx.lineWidth = Math.max(1.5, k * 0.06); ctx.stroke(); ctx.restore(); }

// ───────────────────────── Chapitres (réf. « HowDo ») : une carte blanche dans un cadre néon violet, des onglets de chapitre dessous
const VIOLET_H = "#7A3CFF", CHAPITRES = ["Intro", "Problème", "Solution", "À toi"];
const chapitreDe = (type, n) => ({ aplat: 0, mots: 1, pilules: 1, liste: 2, cartes: 2, pastille: 3, logo: 3 })[type] ?? 1;
function cadreChapitre(ctx, s, chap, dessin) {
  const { W, H, t, m, vertical } = s; degradeV(ctx, W, H, [[0, "#000"], [0.55, "#14051F"], [0.86, "#5B17A8"], [1, "#E07BFF"]]);
  const cw = W * (vertical ? 0.9 : 0.7), ch = vertical ? H * 0.6 : H * 0.66, cx = W / 2 - cw / 2, cy = vertical ? H * 0.12 : H * 0.08;
  ctx.save(); ctx.shadowColor = "rgba(180,80,255,.45)"; ctx.shadowBlur = m * 0.08; rr(ctx, cx, cy, cw, ch, m * 0.03); ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore();
  ctx.save(); rr(ctx, cx, cy, cw, ch, m * 0.03); ctx.clip(); ctx.translate(cx, cy); dessin(cw, ch); ctx.restore();
  ecrire(ctx, s, s.nom, W / 2, cy * 0.5, { taille: m * 0.028, poids: 700, couleur: "rgba(255,255,255,.75)", ls: "0.04em" });
  const ty = cy + ch + m * 0.07, tw = (cw - m * 0.06) / 4; CHAPITRES.forEach((x, k) => { const on = k === chap, bx = cx + k * (tw + m * 0.02); ctx.save(); if (on) { ctx.shadowColor = "#C070FF"; ctx.shadowBlur = m * 0.04; } rr(ctx, bx, ty - m * 0.03, tw, m * 0.06, m * 0.012); ctx.fillStyle = on ? "#0A0A0F" : "#fff"; ctx.fill(); ctx.restore(); ecrire(ctx, s, x, bx + tw / 2, ty, { taille: fit(ctx, s, x, m * 0.026, tw * 0.8, 600), poids: 600, couleur: on ? "#fff" : "#1A1A22" }); });
  for (let k = 0; k < 40; k++) { ctx.fillStyle = `rgba(255,255,255,${k / 40 < (chap + 1) / 4 ? 0.8 : 0.3})`; ctx.fillRect(cx + (k * cw) / 40, ty + m * 0.06, 1.5, m * (k % 5 ? 0.012 : 0.022)); }
}
function nuagePastel(c, w, h, t, m, a = 1) { [[0.2, 1.02, "rgba(196,160,255,A)"], [0.55, 1.08, "rgba(255,170,220,A)"], [0.85, 1.0, "rgba(160,190,255,A)"]].forEach(([x, y, col], k) => halo(c, w * (x + Math.sin(t * 0.5 + k) * 0.03), h * y, w * 0.4, col, 0.75 * a)); }
const chapitres = {
  police: "Plus Jakarta Sans", fond: "noir",
  decor(ctx, s) { remplir(ctx, s.W, s.H, "#000"); },
  scenes: {
    aplat(ctx, s, e) {
      const { t, m } = s; cadreChapitre(ctx, s, 0, (w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#EFE6FF"); g.addColorStop(1, "#FFFFFF"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        [["#FF8FB8", 0.18, 0.25], ["#7DB8FF", 0.82, 0.3], ["#FFB86B", 0.25, 0.78], ["#9B7BFF", 0.78, 0.75], ["#6BE3C4", 0.55, 0.15]].forEach(([c, x, y], k) => { const p = rs(pr(t, 0.2 + k * 0.08, 0.8 + k * 0.08)); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(w * x + Math.sin(t + k) * m * 0.01, h * y + Math.cos(t * 1.2 + k) * m * 0.01, m * 0.035 * p, 0, TAU); ctx.fill(); });
        const T = e.texte || s.nom, ta = fit(ctx, s, T, m * 0.14, w * 0.8, 800), p = e5(pr(t, 0, 0.6)); police(ctx, s, ta, 800); const gr = ctx.createLinearGradient(w * 0.2, 0, w * 0.8, 0); gr.addColorStop(0, "#8A3CFF"); gr.addColorStop(1, "#E04CC8"); ecrire(ctx, s, T, w / 2, h / 2, { taille: ta, poids: 800, couleur: gr, a: p, ech: 0.85 + 0.15 * p, ls: "-0.03em" });
      });
    },
    mots(ctx, s, e) {
      const { t, m } = s; cadreChapitre(ctx, s, 1, (w, h) => {
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); nuagePastel(ctx, w, h, t, m);
        if (s.n % 2 === 1) { ctx.save(); ctx.filter = "blur(10px)"; ctx.fillStyle = "rgba(170,120,255,.55)"; rr(ctx, w * 0.32, h * 0.2, w * 0.36, h * 0.1, h * 0.05); ctx.fill(); ctx.restore(); }
        const P = placer(ctx, s, e.texte || "", { taille: m * 0.07, poids: 600, max: w * 0.8, nl: 3, x0: w / 2, y0: h / 2 }); P.mots.forEach((x) => { const p = eo(pr(t, 0.15 + x.i * 0.1, 0.6 + x.i * 0.1)); ecrire(ctx, s, x.m, x.x, x.y, { taille: P.taille, poids: 600, al: "left", couleur: estAcc(x.m, e) ? VIOLET_H : "#1A1630", a: p, flou: (1 - p) * 8 }); });
      });
    },
    pilules(ctx, s, e) {
      const { t, m } = s, ic = (e.items ?? []).map((x) => x?.icone).filter(Boolean); cadreChapitre(ctx, s, 1, (w, h) => {
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); nuagePastel(ctx, w, h, t, m, 0.7);
        for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + 0.3, r = Math.min(w, h) * (0.3 + (k % 3) * 0.06), p = eo(pr(t, k * 0.06, 0.5 + k * 0.06)); if (s.icone) s.icone(ctx, ic[k % Math.max(1, ic.length)] || ["etoile", "coeur", "message", "agenda", "horloge"][k % 5], w / 2 + Math.cos(a + t * 0.1) * r, h / 2 + Math.sin(a + t * 0.1) * r * 0.75, m * 0.04 * p, "#9A98A8", 2); }
        if (e.texte) ecrire(ctx, s, e.texte, w / 2, h / 2, { taille: fit(ctx, s, e.texte, m * 0.06, w * 0.5, 600), poids: 600, couleur: "#1A1630", a: eo(pr(t, 0.4, 0.8)) });
      });
    },
    liste(ctx, s, e) {
      const { t, m } = s, it = elems(e, 4); cadreChapitre(ctx, s, 2, (w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#C9A8FF"); g.addColorStop(0.5, "#F3D8FF"); g.addColorStop(1, "#FFD9C2"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        const pw = Math.min(w * 0.46, h * 0.46), ph = pw * 2, q = e5(pr(t, 0, 0.6)); ctx.save(); ctx.translate(w / 2, h / 2 + (1 - q) * h); ctx.shadowColor = "rgba(60,20,120,.3)"; ctx.shadowBlur = m * 0.05; rr(ctx, -pw / 2, -ph / 2, pw, ph, pw * 0.16); ctx.fillStyle = "#111"; ctx.fill(); ctx.shadowBlur = 0; rr(ctx, -pw / 2 + pw * 0.04, -ph / 2 + pw * 0.04, pw * 0.92, ph - pw * 0.08, pw * 0.13); ctx.fillStyle = "#fff"; ctx.fill();
        rr(ctx, -pw * 0.14, -ph / 2 + pw * 0.07, pw * 0.28, pw * 0.07, pw * 0.035); ctx.fillStyle = "#111"; ctx.fill();
        if (e.texte) ecrire(ctx, s, e.texte, 0, -ph / 2 + pw * 0.3, { taille: fit(ctx, s, e.texte, pw * 0.09, pw * 0.8, 700), poids: 700, couleur: "#1A1630" });
        it.forEach((x, k) => { const p = rs(pr(t, 0.5 + k * 0.25, 1 + k * 0.25)), y = -ph / 2 + pw * (0.55 + k * 0.32); ctx.save(); ctx.translate(0, y); ctx.scale(p, p); rr(ctx, -pw * 0.4, -pw * 0.12, pw * 0.8, pw * 0.24, pw * 0.06); ctx.fillStyle = "#F4EEFF"; ctx.fill(); ctx.fillStyle = VIOLET_H; ctx.beginPath(); ctx.arc(-pw * 0.3, 0, pw * 0.06, 0, TAU); ctx.fill(); ecrire(ctx, s, x, -pw * 0.2, 0, { taille: fit(ctx, s, x, pw * 0.075, pw * 0.56, 600), poids: 600, al: "left", couleur: "#1A1630" }); ctx.restore(); });
        ctx.restore();
      });
    },
    pastille(ctx, s, e) {
      const { t, m } = s; cadreChapitre(ctx, s, 3, (w, h) => { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); nuagePastel(ctx, w, h, t, m, 0.6); const T = e.texte || "", p = rs(pr(t, 0, 0.6)); ecrire(ctx, s, T, w / 2, h / 2, { taille: fit(ctx, s, T, m * 0.09, w * 0.8, 700), poids: 700, couleur: VIOLET_H, ech: p }); });
    },
    logo(ctx, s, e) {
      const { t, m } = s; cadreChapitre(ctx, s, 3, (w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#7FA6D9"); g.addColorStop(1, "#DCE8F7"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        for (let k = 0; k < 9; k++) halo(ctx, w * hash(k) + Math.sin(t * 0.3 + k) * w * 0.03, h * (0.4 + hash(k + 2) * 0.7), w * (0.2 + hash(k + 4) * 0.2), "rgba(255,255,255,A)", 0.9);
        const nom = s.nom, tn = fit(ctx, s, nom, m * 0.1, w * 0.6, 700), wn = larg(ctx, s, nom, tn, 700), p = eo(pr(t, 0.2, 0.8)), x0 = w / 2 - (wn + tn * 1.1) / 2;
        ctx.save(); ctx.globalAlpha *= p; ctx.strokeStyle = "#fff"; ctx.lineWidth = tn * 0.16; ctx.beginPath(); ctx.arc(x0 + tn * 0.4, h / 2, tn * 0.32, 0, TAU); ctx.stroke(); ctx.restore();
        ecrire(ctx, s, nom, x0 + tn * 1.1, h / 2, { taille: tn, poids: 700, al: "left", couleur: "#fff", a: p, flou: (1 - p) * 8 });
        if (e.texte) ecrire(ctx, s, e.texte, w / 2, h / 2 + tn * 1.1, { taille: fit(ctx, s, e.texte, m * 0.04, w * 0.8, 600), poids: 600, couleur: "#2A3756", a: eo(pr(t, 0.7, 1.1)) });
      });
    },
  },
};

// ───────────────────────── Bandes (réf. « conference intro ») : trois bandes violettes qui vivent chacune leur vie, capitales lourdes
const VIO_B = ["#2C1488", "#6B3BF5", "#B9A6FF"], JAUNE_B = "#FFD84A";
function bande(ctx, s, k, fondK, dessin, t0 = 0) {
  const { W, H, t } = s, h = H / 3, y = k * h, q = e5(pr(t, t0 + k * 0.12, t0 + k * 0.12 + 0.5));
  ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h + 1); ctx.clip();
  const c = VIO_B[fondK % 3], g = ctx.createLinearGradient(0, y, W, y + h); g.addColorStop(0, c); g.addColorStop(1, fondK % 3 === 2 ? "#E9E2FF" : fondK % 3 === 1 ? "#8A62FF" : "#4224B8"); ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
  ctx.translate((1 - q) * (k % 2 ? -W : W), 0); dessin(y, h, q); ctx.restore();
}
function texteBande(ctx, s, T, y, h, { couleur = "#fff", al = "center", taille = 0.62 } = {}) { const { W } = s, U = String(T || "").toUpperCase(), ta = fit(ctx, s, U, h * taille, W * 0.9, 900); ecrire(ctx, s, U, al === "center" ? W / 2 : W * 0.06, y + h / 2 + ta * 0.04, { taille: ta, poids: 900, couleur, al, ls: "-0.03em" }); }
function formeBande(ctx, s, y, h, t, couleur = "rgba(255,255,255,.22)") { const { W } = s, x = W * (0.2 + ((t * 0.25) % 1) * 0.6); ctx.save(); ctx.fillStyle = couleur; ctx.beginPath(); ctx.moveTo(x - h * 0.6, y + h); ctx.lineTo(x, y); ctx.lineTo(x + h * 1.2, y); ctx.lineTo(x + h * 0.6, y + h); ctx.closePath(); ctx.fill(); ctx.restore(); }
function carteTel(ctx, s, cx, cy, h, t) { const w = h * 0.5, hh = h * 0.86; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.12 + Math.sin(t) * 0.03); ctx.shadowColor = "rgba(20,0,80,.4)"; ctx.shadowBlur = h * 0.1; rr(ctx, -w / 2, -hh / 2, w, hh, w * 0.14); ctx.fillStyle = "#fff"; ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = JAUNE_B; ctx.beginPath(); ctx.arc(0, -hh * 0.18, w * 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = "#6B3BF5"; rr(ctx, -w * 0.3, hh * 0.08, w * 0.6, hh * 0.06, hh * 0.03); ctx.fill(); ctx.fillStyle = "#D9D0FF"; rr(ctx, -w * 0.3, hh * 0.2, w * 0.45, hh * 0.05, hh * 0.025); ctx.fill(); ctx.restore(); }
function avatars(ctx, s, y, h, t) { const { W } = s; for (let k = 0; k < 6; k++) { const a = t * 0.8 + k, x = W * (0.15 + k * 0.14) + Math.sin(a) * 6, yy = y + h * (0.25 + (k % 2) * 0.5); ctx.fillStyle = ["#FFD84A", "#FF8FB8", "#7DE3FF", "#fff", "#FFB86B", "#B9FF8F"][k]; ctx.beginPath(); ctx.arc(x, yy, h * 0.07, 0, TAU); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); } }
const bandes = {
  police: "Montserrat", fond: "noir",
  decor(ctx, s) { remplir(ctx, s.W, s.H, "#2C1488"); },
  scenes: {
    aplat(ctx, s, e) {
      bande(ctx, s, 0, 0, (y, h) => texteBande(ctx, s, e.texte || s.nom, y, h));
      bande(ctx, s, 1, 1, (y, h) => { formeBande(ctx, s, y, h, s.t); carteTel(ctx, s, s.W * 0.72, y + h / 2, h * 0.9, s.t); if (e.texte && e.texte !== s.nom) texteBande(ctx, s, e.texte, y, h, { al: "left", taille: 0.2 }); });
      bande(ctx, s, 2, 2, (y, h) => { avatars(ctx, s, y, h, s.t); });
    },
    pilules(ctx, s, e) {
      const { t, d } = s, it = elems(e, 6), n = Math.max(1, it.length), seg = (d * 0.9) / n, k = Math.min(n - 1, Math.floor(t / seg)), lt = t - k * seg;
      bande(ctx, s, 0, 2, (y, h) => carteTel(ctx, s, s.W / 2, y + h / 2, h * 0.95, t));
      bande(ctx, s, 1, k % 2 ? 0 : 1, (y, h) => { const q = e5(pr(lt, 0, 0.3)); ctx.save(); ctx.beginPath(); ctx.moveTo(s.W * (1 - q * 1.3), y); ctx.lineTo(s.W * 1.4, y); ctx.lineTo(s.W * 1.4, y + h); ctx.lineTo(s.W * (1 - q * 1.3) - h * 0.5, y + h); ctx.closePath(); ctx.clip(); ctx.fillStyle = k % 2 ? "#2C1488" : "#6B3BF5"; ctx.fillRect(0, y, s.W, h); formeBande(ctx, s, y, h, t + k); texteBande(ctx, s, it[k], y, h, { taille: 0.42 }); ctx.restore(); }, 0);
      bande(ctx, s, 2, 0, (y, h) => { avatars(ctx, s, y, h, t); if (e.texte) texteBande(ctx, s, e.texte, y, h, { taille: 0.22, couleur: "#fff" }); });
    },
    mots(ctx, s, e) {
      const ms = String(e.texte || "").split(/\s+/).filter(Boolean), mi = Math.ceil(ms.length / 2);
      bande(ctx, s, 0, 1, (y, h) => { formeBande(ctx, s, y, h, s.t, "rgba(255,216,74,.85)"); });
      bande(ctx, s, 1, 0, (y, h) => texteBande(ctx, s, ms.slice(0, mi).join(" "), y, h, { taille: 0.5 }));
      bande(ctx, s, 2, 2, (y, h) => texteBande(ctx, s, ms.slice(mi).join(" ") || ms.join(" "), y, h, { couleur: "#2C1488", taille: 0.5 }));
    },
    liste(ctx, s, e) {
      const it = elems(e, 3);
      bande(ctx, s, 0, 0, (y, h) => texteBande(ctx, s, e.texte || s.nom, y, h, { taille: 0.4 }));
      bande(ctx, s, 1, 2, (y, h) => it.forEach((x, k) => { const p = e5(pr(s.t, 0.3 + k * 0.2, 0.7 + k * 0.2)), yy = y + h * (0.22 + k * 0.28), ta = h * 0.17; ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = "#6B3BF5"; ctx.beginPath(); ctx.arc(s.W * 0.1, yy, ta * 0.32, 0, TAU); ctx.fill(); ctx.restore(); ecrire(ctx, s, x.toUpperCase(), s.W * 0.16, yy + ta * 0.04, { taille: fit(ctx, s, x.toUpperCase(), ta, s.W * 0.76, 800), poids: 800, al: "left", couleur: "#2C1488", a: p, dx: (1 - p) * 40 }); }));
      bande(ctx, s, 2, 1, (y, h) => { formeBande(ctx, s, y, h, s.t); carteTel(ctx, s, s.W * 0.5, y + h / 2, h * 0.9, s.t); });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, fus = eio(pr(t, 0, 0.6)); [0, 1, 2].forEach((k) => bande(ctx, s, k, 1, (y, h) => formeBande(ctx, s, y, h, t + k, "rgba(255,255,255,.12)"), -1));
      ctx.save(); ctx.globalAlpha *= fus; remplir(ctx, W, H, "#6B3BF5"); halo(ctx, W / 2, H / 2, m * 0.6, "rgba(185,166,255,A)", 0.5); ctx.restore();
      const nom = s.nom.toUpperCase(), ta = fit(ctx, s, nom, m * 0.18, W * 0.86, 900), p = e5(pr(t, 0.3, 0.9)); ecrire(ctx, s, nom, W / 2, H / 2, { taille: ta, poids: 900, couleur: "#fff", ech: 0.8 + 0.2 * p, a: p, ls: "-0.03em" });
      ctx.save(); ctx.fillStyle = JAUNE_B; ctx.beginPath(); ctx.arc(W / 2 + larg(ctx, s, nom, ta, 900) / 2 + ta * 0.2, H / 2 - ta * 0.3, ta * 0.12 * rs(pr(t, 0.6, 1.1)), 0, TAU); ctx.fill(); ctx.restore();
      if (e.texte) ecrire(ctx, s, String(e.texte).toUpperCase(), W / 2, H / 2 + ta * 0.85, { taille: fit(ctx, s, String(e.texte).toUpperCase(), m * 0.04, W * 0.84, 800), poids: 800, couleur: "#E9E2FF", a: eo(pr(t, 0.8, 1.2)), ls: "0.04em" });
    },
  },
};

// ───────────────────────── Fenêtres (réf. « what should I do ») : un ciel bleu, une barre de recherche noire, des éclats rouges, des fenêtres qui s'empilent
const ROUGE_F2 = "#FF2A1A";
function eclat(ctx, x, y, R, rot, c = ROUGE_F2, n = 11) { ctx.save(); ctx.fillStyle = c; etoileN(ctx, x, y, R, R * 0.45, n, rot); ctx.fill(); ctx.restore(); }
function barreRecherche(ctx, s, cx, cy, w, T, t, { clic = 1.6, saisie = [0.3, 1.2] } = {}) {
  const { m } = s, h = m * 0.095, q = e5(pr(t, 0, 0.4)); ctx.save(); ctx.translate(cx, cy); ctx.scale(q, 1);
  const c = pr(t, clic, clic + 0.5); if (c > 0) eclat(ctx, w / 2 - h * 0.6, 0, h * (1.1 + c * 1.4) * (1 - c * 0.2), t * 2); else eclat(ctx, w / 2 - h * 0.6, 0, h * (0.9 + Math.sin(t * 8) * 0.06), t);
  rr(ctx, -w / 2, -h / 2, w, h, h * 0.12); ctx.fillStyle = "#0A0A0A"; ctx.fill(); rr(ctx, w / 2 - h * 1.25, -h / 2, h * 1.25, h, h * 0.12); ctx.fillStyle = "#F2E6C9"; ctx.fill(); if (s.icone) s.icone(ctx, "etincelle", w / 2 - h * 0.62, 0, h * 0.5, "#111", 2.4);
  ctx.restore(); const vu = String(T).slice(0, Math.floor(String(T).length * pr(t, saisie[0], saisie[1]))); ecrire(ctx, s, vu.toUpperCase(), cx - w / 2 + h * 0.4, cy, { taille: fit(ctx, s, String(T).toUpperCase(), h * 0.36, w - h * 2, 700), poids: 700, al: "left", couleur: "#fff", ls: "0.04em" });
  const k = eio(pr(t, saisie[1], clic)); if (t > saisie[1] - 0.1) curseurNoir(ctx, lerp(cx - w * 0.1, cx + w / 2 - h * 0.6, k), lerp(cy + h * 1.6, cy + h * 0.05, k), m * 0.045);
}
function fenetre(ctx, s, cx, cy, w, h, T, p) {
  const { m } = s; if (p <= 0) return; ctx.save(); ctx.translate(cx, cy); ctx.scale(p, p); ctx.shadowColor = "rgba(0,10,60,.35)"; ctx.shadowBlur = m * 0.03; ctx.shadowOffsetY = m * 0.01; ctx.fillStyle = "#fff"; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = "transparent";
  ctx.fillStyle = "#E4E6F0"; ctx.fillRect(-w / 2, -h / 2, w, h * 0.2); ctx.fillStyle = "#1F3FB0"; [0, 1, 2].forEach((k) => ctx.fillRect(w / 2 - h * 0.16 * (k + 1), -h / 2 + h * 0.06, h * 0.09, h * 0.09)); ctx.strokeStyle = "#111"; ctx.lineWidth = 1.5; ctx.strokeRect(-w / 2, -h / 2, w, h);
  const P = placer(ctx, s, T, { taille: h * 0.24, poids: 600, max: w * 0.84, nl: 2, inter: 1.02, al: "left", x0: -w / 2 + w * 0.07, y0: h * 0.1 }); P.mots.forEach((x) => ecrire(ctx, s, x.m, x.x, x.y, { taille: P.taille, poids: 600, al: "left", couleur: "#111" })); ctx.restore();
}
const fenetres = {
  police: "Inter Tight", fond: "noir",
  decor(ctx, s) { degradeV(ctx, s.W, s.H, [[0, "#1D3BA6"], [1, "#5C8DF2"]]); },
  scenes: {
    pastille(ctx, s, e) { const { W, H, t } = s; barreRecherche(ctx, s, W / 2, H / 2, W * 0.8, e.texte || "", t, { clic: 1.7, saisie: [0.35, 1.3] }); },
    pilules(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 6);
      it.forEach((x, k) => { const p = rs(pr(t, 0.1 + k * 0.28, 0.5 + k * 0.28)), w = W * (0.42 + hash(k + 3) * 0.12), h = w * 0.5, cx = W * (0.3 + hash(k + 11) * 0.4), cy = H * (0.25 + (k / Math.max(1, it.length - 1)) * 0.5) + (hash(k) - 0.5) * H * 0.06; fenetre(ctx, s, cx, cy, w, h, x, p); });
    },
    impact(ctx, s, e) {
      const { W, H, t, m } = s; for (let k = 0; k < 9; k++) { const p = e5(pr(t, k * 0.05, 0.5 + k * 0.05)), x = W * hash(k + 21), y = H * (0.15 + hash(k + 22) * 0.7), R = m * (0.12 + hash(k + 23) * 0.18) * p; eclat(ctx, x, y, R, t + k, ["#FF2A1A", "#FF8A00", "#FFD000"][k % 3], 9 + (k % 4)); }
      const T = String(e.texte || "").toUpperCase(), ta = fit(ctx, s, T, m * 0.18, W * 0.86, 900), p = rs(pr(t, 0.2, 0.7)); ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(p, p); ctx.lineJoin = "round"; ctx.lineWidth = ta * 0.14; ctx.strokeStyle = "#0A0A0A"; police(ctx, s, ta, 900); ctx.textAlign = "center"; ctx.textBaseline = "middle"; esp(ctx, "-0.03em"); ctx.strokeText(T, 0, 0); ctx.fillStyle = "#fff"; ctx.fillText(T, 0, 0); ctx.restore();
    },
    mots(ctx, s, e) {
      const { W, H, t, m } = s, P = placer(ctx, s, e.texte || "", { taille: m * 0.085, poids: 700, max: W * 0.84, nl: 3, x0: W / 2, y0: H / 2 });
      P.mots.forEach((w) => { const p = e5(pr(t, 0.1 + w.i * 0.08, 0.5 + w.i * 0.08)); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 700, al: "left", couleur: estAcc(w.m, e) ? "#FFE14A" : "#fff", a: p, dy: (1 - p) * 20 }); });
      const q = e5(pr(t, 0.6, 1.2)), y = H / 2 + P.taille * (P.lignes.length / 2 + 0.6); ctx.fillStyle = "#0A0A0A"; ctx.fillRect(W / 2 - W * 0.3 * q, y, W * 0.6 * q, m * 0.02); eclat(ctx, W / 2 + W * 0.3 * q, y + m * 0.01, m * 0.035 * q, t * 3);
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s; barreRecherche(ctx, s, W / 2, H * 0.45, W * 0.8, s.nom, t, { clic: 1.2, saisie: [0.2, 0.9] });
      if (e.texte) ecrire(ctx, s, e.texte, W / 2, H * 0.45 + m * 0.14, { taille: fit(ctx, s, e.texte, m * 0.06, W * 0.84, 700), poids: 700, couleur: "#fff", a: eo(pr(t, 1.3, 1.7)) });
      if (s.lien) ecrire(ctx, s, s.lien, W / 2, H * 0.45 + m * 0.24, { taille: m * 0.035, poids: 600, couleur: "rgba(255,255,255,.75)", a: eo(pr(t, 1.5, 1.9)) });
    },
  },
};

// ───────────────────────── Bonbon (réf. « Let's insure it ») : crème et rose vif, grosse typo noire, un rond rose et sa flèche, des yeux qui regardent
const ROSE_B = "#F25DB5", ENCRE_B = "#241B1E", CREME_B = "#F3EDE4";
function rondFleche(ctx, x, y, R, ang, fond = ROSE_B, trait = ENCRE_B) { ctx.save(); ctx.fillStyle = fond; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); fleche(ctx, x, y, R * 0.95, ang, trait, R * 0.16); ctx.restore(); }
const bonbon = {
  police: "Figtree", fond: "blanc",
  decor(ctx, s) { remplir(ctx, s.W, s.H, CREME_B); },
  scenes: {
    mots(ctx, s, e) {
      const { W, H, t, d, m } = s, P = placer(ctx, s, e.texte || "", { taille: m * 0.17, poids: 800, max: W * 0.86, nl: 3, inter: 0.92, al: "left", x0: W * 0.06, y0: H * 0.2 });
      P.mots.forEach((w) => { const p = e5(pr(t, 0.05 + w.i * 0.08, 0.45 + w.i * 0.08)); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(w.m, e) ? ROSE_B : ENCRE_B, a: p, dy: (1 - p) * P.taille * 0.4, ls: "-0.04em" }); });
      const R = m * 0.15, ang = lerp(0, Math.PI / 2, eio(pr(t, 0.9, 1.3))), y = H * 0.72 + eio(pr(t, d - 0.6, d)) * H * 0.4, p = rs(pr(t, 0.3, 0.9)); rondFleche(ctx, W * 0.72, y, R * p, ang);
    },
    impact(ctx, s, e) {
      const { W, H, t, m } = s; remplir(ctx, W, H, ROSE_B); const R = m * 0.12, regard = Math.sin(t * 2.2) * 0.8, cl2 = Math.abs(Math.sin(t * 1.3)) > 0.985 ? 0.15 : 1;
      [-1, 1].forEach((k) => { const x = W / 2 + k * R * 1.15, y = H * 0.4; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(x, y, R, R * cl2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = ENCRE_B; ctx.beginPath(); ctx.arc(x + regard * R * 0.35, y + R * 0.12, R * 0.58 * Math.min(1, cl2 * 2), 0, TAU); ctx.fill(); });
      if (e.texte) { const T = e.texte, ta = fit(ctx, s, T, m * 0.13, W * 0.86, 800), p = e5(pr(t, 0.3, 0.7)); ecrire(ctx, s, T, W / 2, H * 0.68, { taille: ta, poids: 800, couleur: ENCRE_B, a: p, dy: (1 - p) * 30, ls: "-0.04em" }); }
    },
    choix(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 2), a = it[0] ?? "", b = it[1] ?? "", ta = m * 0.045, wa = larg(ctx, s, a, ta, 700) + ta * 2, wb = larg(ctx, s, b, ta, 700) + ta * 2, w = wa + wb + ta * 0.4, h = ta * 2.2, q = eio(pr(t, 0.7, 1.1));
      if (e.texte) { const P = placer(ctx, s, e.texte, { taille: m * 0.14, poids: 800, max: W * 0.86, nl: 3, inter: 0.92, al: "left", x0: W * 0.06, y0: H * 0.3 }); P.mots.forEach((x) => ecrire(ctx, s, x.m, x.x, x.y, { taille: P.taille, poids: 800, al: "left", couleur: estAcc(x.m, e) ? ROSE_B : ENCRE_B, a: eo(pr(t, x.i * 0.06, 0.4 + x.i * 0.06)), ls: "-0.04em" })); }
      const cx = W / 2, cy = H * 0.62; rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = "#E4DCD2"; ctx.fill(); const sx = lerp(cx - w / 2 + ta * 0.2, cx - w / 2 + wa + ta * 0.2, q), sw = lerp(wa, wb, q); rr(ctx, sx, cy - h / 2 + ta * 0.2, sw, h - ta * 0.4, (h - ta * 0.4) / 2); ctx.fillStyle = ENCRE_B; ctx.fill();
      ecrire(ctx, s, a, cx - w / 2 + ta * 0.2 + wa / 2, cy, { taille: ta, poids: 700, couleur: q < 0.5 ? "#fff" : ENCRE_B }); ecrire(ctx, s, b, cx - w / 2 + wa + ta * 0.2 + wb / 2, cy, { taille: ta, poids: 700, couleur: q >= 0.5 ? "#fff" : ENCRE_B });
    },
    liste(ctx, s, e) {
      const { W, H, t, d, m } = s, it = elems(e, 4), cw = W * 0.62, ch = H * 0.36, gap = m * 0.03, dec = eio(pr(t, 0.3, d - 0.3)) * (cw + gap) * Math.max(0, it.length - 1.4), roses = ["#F7B6DA", "#F48CC8", ROSE_B, "#E2399C"];
      if (e.texte) ecrire(ctx, s, e.texte, W * 0.06, H * 0.2, { taille: fit(ctx, s, e.texte, m * 0.09, W * 0.86, 800), poids: 800, al: "left", couleur: ENCRE_B, ls: "-0.04em", a: eo(pr(t, 0, 0.3)) });
      const ent = e5(pr(t, 0, 0.5)); it.forEach((x, k) => { const bx = W * 0.06 + k * (cw + gap) - dec + (1 - ent) * W, by = H * 0.32; rr(ctx, bx, by, cw, ch, m * 0.03); ctx.fillStyle = roses[k % 4]; ctx.fill();
        ecrire(ctx, s, `0${k + 1}`, bx + m * 0.04, by + m * 0.07, { taille: m * 0.04, poids: 700, al: "left", couleur: ENCRE_B }); const P = placer(ctx, s, x, { taille: m * 0.1, poids: 800, max: cw * 0.86, nl: 3, inter: 0.95, al: "left", x0: bx + m * 0.04, y0: by + ch - m * 0.16 }); P.mots.forEach((w) => ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: ENCRE_B, ls: "-0.04em" })); });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, q = eio(pr(t, 0, 0.5)); degradeV(ctx, W, H, [[0, "#F48CC8"], [1, ROSE_B]]); ctx.save(); ctx.globalAlpha *= 1 - q; remplir(ctx, W, H, "#4A2A3A"); ctx.restore();
      const P = placer(ctx, s, e.texte || s.nom, { taille: m * 0.17, poids: 800, max: W * 0.86, nl: 3, inter: 0.92, al: "left", x0: W * 0.06, y0: H * 0.22 }); P.mots.forEach((w) => { const p = e5(pr(t, 0.3 + w.i * 0.07, 0.7 + w.i * 0.07)); ecrire(ctx, s, w.m, w.x, w.y, { taille: P.taille, poids: 800, al: "left", couleur: ENCRE_B, a: p, dy: (1 - p) * 30, ls: "-0.04em" }); });
      rondFleche(ctx, W * 0.22, H * 0.74, m * 0.13 * rs(pr(t, 0.6, 1.1)), 0, ENCRE_B, "#fff");
      ecrire(ctx, s, s.nom, W * 0.94, H * 0.74, { taille: fit(ctx, s, s.nom, m * 0.07, W * 0.5, 800), poids: 800, al: "right", couleur: ENCRE_B, a: eo(pr(t, 0.9, 1.3)), ls: "-0.03em" });
      if (s.lien) ecrire(ctx, s, s.lien, W * 0.94, H * 0.74 + m * 0.07, { taille: m * 0.032, poids: 600, al: "right", couleur: "rgba(36,27,30,.7)", a: eo(pr(t, 1.1, 1.5)) });
    },
  },
};

// ───────────────────────── Rébus (réf. image bleue) : serif blanc sur bleu roi, des mots dans des gélules, des ronds à flèche, des blocs noirs
const BLEU_R = "#0A10CF", NUIT_R = "#0A0A2E";
function deco(k) { return [0, 1, 0, 2, 1, 0, 3, 0][k % 8]; }
function rebusLigne(ctx, s, e, T, cx, cy, t, { taille, max, nl = 4, d0 = 0.1, pas = 0.12 }) {
  // Chaque mot peut être nu, dans une gélule blanche, précédé d'un rond flèche, ou d'un bloc noir arrondi
  const toks = String(T || "").split(/\s+/).filter(Boolean); let ta = taille, lignes = [];
  const mesure = () => { police(ctx, s, ta, 500); const ic = ta * 0.95, sp = ta * 0.28; lignes = []; let l = [], w = 0; toks.forEach((m, k) => { const dk = estAcc(m, e) ? 1 : deco(k), ww = ctx.measureText(m).width + (dk === 1 ? ta * 0.7 : 0) + (dk >= 2 ? ic + sp : 0); if (l.length && w + sp + ww > max) { lignes.push({ l, w }); l = []; w = 0; } l.push({ m, dk, ww }); w += (l.length > 1 ? sp : 0) + ww; }); if (l.length) lignes.push({ l, w }); return { ic, sp }; };
  let mm = mesure(); for (let k = 0; k < 20 && lignes.length > nl; k++) { ta *= 0.92; mm = mesure(); }
  const lh = ta * 1.32; let i = 0;
  lignes.forEach((L, j) => { let x = cx - L.w / 2; const y = cy + (j - (lignes.length - 1) / 2) * lh;
    L.l.forEach((o) => { const p = rs(pr(t, d0 + i * pas, d0 + 0.5 + i * pas)); i++; ctx.save(); ctx.translate(x + o.ww / 2, y); ctx.scale(p, p); ctx.translate(-(x + o.ww / 2), -y); let xx = x;
      if (o.dk >= 2) { const r = mm.ic / 2; ctx.fillStyle = o.dk === 3 ? "#fff" : NUIT_R; if (o.dk === 3) { ctx.beginPath(); ctx.arc(xx + r, y, r, 0, TAU); ctx.fill(); etoileN(ctx, xx + r, y, r * 0.55, r * 0.12, 6, t * 0.6); ctx.fillStyle = NUIT_R; ctx.fill(); } else { ctx.beginPath(); ctx.arc(xx + r, y, r, 0, TAU); ctx.fill(); fleche(ctx, xx + r, y, r * 0.9, Math.sin(t * 1.5 + i) * 0.3, "#fff", Math.max(2, r * 0.13)); } xx += mm.ic + mm.sp; }
      police(ctx, s, ta, 500); const wm = ctx.measureText(o.m).width;
      if (o.dk === 1) { rr(ctx, xx, y - ta * 0.62, wm + ta * 0.7, ta * 1.18, ta * 0.59); ctx.fillStyle = "#F1F1F6"; ctx.fill(); ecrire(ctx, s, o.m, xx + ta * 0.35, y + ta * 0.02, { taille: ta, poids: 500, al: "left", couleur: NUIT_R }); }
      else ecrire(ctx, s, o.m, xx, y + ta * 0.02, { taille: ta, poids: 500, al: "left", couleur: "#fff" });
      ctx.restore(); x += o.ww + mm.sp; }); });
  return { taille: ta, n: lignes.length, lh };
}
const rebus = {
  police: "Playfair Display", fond: "noir",
  decor(ctx, s) { remplir(ctx, s.W, s.H, BLEU_R); },
  scenes: {
    mots(ctx, s, e) { const { W, H, t, m } = s; rebusLigne(ctx, s, e, e.texte, W / 2, H / 2, t, { taille: m * 0.1, max: W * 0.88 }); },
    pilules(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 4), gap = m * 0.15;
      if (e.texte) rebusLigne(ctx, s, { accent: "" }, e.texte, W / 2, H / 2 - ((it.length - 1) * gap) / 2 - gap, t, { taille: m * 0.07, max: W * 0.88, nl: 2 });
      it.forEach((x, k) => rebusLigne(ctx, s, { accent: x.split(/\s+/).pop() }, x, W / 2, H / 2 - ((it.length - 1) * gap) / 2 + k * gap + (e.texte ? gap * 0.3 : 0), t, { taille: m * 0.085, max: W * 0.88, nl: 1, d0: 0.3 + k * 0.25, pas: 0.08 }));
    },
    impact(ctx, s, e) {
      const { W, H, t, m } = s, T = e.texte || "", ta = fit(ctx, s, T, m * 0.17, W * 0.62, 500), w = larg(ctx, s, T, ta, 500) + ta * 0.8, h = ta * 1.25, r = h / 2, tot = w + h * 1.15, x0 = W / 2 - tot / 2, p = rs(pr(t, 0, 0.6)), q = rs(pr(t, 0.2, 0.8));
      ctx.save(); ctx.translate(x0 + r, H / 2); ctx.scale(p, p); ctx.fillStyle = NUIT_R; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); fleche(ctx, 0, 0, r * 0.95, lerp(-Math.PI, 0, eio(pr(t, 0.3, 1))), "#fff", r * 0.12); ctx.restore();
      ctx.save(); ctx.translate(x0 + h * 1.15 + w / 2, H / 2); ctx.scale(q, q); rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = "#F1F1F6"; ctx.fill(); ecrire(ctx, s, T, 0, ta * 0.03, { taille: ta, poids: 500, couleur: NUIT_R }); ctx.restore();
      if (e.avant) rebusLigne(ctx, s, {}, e.avant, W / 2, H / 2 - h * 1.2, t, { taille: m * 0.07, max: W * 0.8, nl: 1 });
    },
    liste(ctx, s, e) {
      const { W, H, t, m } = s, it = elems(e, 4), x0 = W * 0.1, gap = m * 0.11, y0 = H / 2 - ((it.length - 1) * gap) / 2 + (e.texte ? m * 0.06 : 0);
      if (e.texte) rebusLigne(ctx, s, e, e.texte, W / 2, y0 - m * 0.18, t, { taille: m * 0.085, max: W * 0.88, nl: 2 });
      it.forEach((x, k) => { const p = rs(pr(t, 0.4 + k * 0.2, 0.9 + k * 0.2)), y = y0 + k * gap, r = m * 0.03; ctx.save(); ctx.translate(x0 + r, y); ctx.scale(p, p); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.fillStyle = BLEU_R; etoileN(ctx, 0, 0, r * 0.6, r * 0.14, 6, t * 0.5); ctx.fill(); ctx.restore(); ecrire(ctx, s, x, x0 + r * 2.8, y + m * 0.004, { taille: fit(ctx, s, x, m * 0.06, W * 0.72, 500), poids: 500, al: "left", couleur: "#fff", a: eo(p), dx: (1 - eo(p)) * 30 }); });
    },
    logo(ctx, s, e) {
      const { W, H, t, m } = s, nom = s.nom, ta = fit(ctx, s, nom, m * 0.13, W * 0.66, 600), w = larg(ctx, s, nom, ta, 600), r = ta * 0.5, tot = w + r * 2.6, x0 = W / 2 - tot / 2, p = rs(pr(t, 0, 0.7));
      ctx.save(); ctx.translate(x0 + r, H * 0.45); ctx.scale(p, p); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.fillStyle = BLEU_R; etoileN(ctx, 0, 0, r * 0.6, r * 0.13, 6, t * 0.8); ctx.fill(); ctx.restore();
      ecrire(ctx, s, nom, x0 + r * 2.6, H * 0.45 + ta * 0.02, { taille: ta, poids: 600, al: "left", couleur: "#fff", a: eo(pr(t, 0.3, 0.8)) });
      if (e.texte) rebusLigne(ctx, s, { accent: String(e.texte).split(/\s+/).pop() }, e.texte, W / 2, H * 0.45 + ta * 1.3, t, { taille: m * 0.06, max: W * 0.86, nl: 2, d0: 0.7 });
      if (s.lien) ecrire(ctx, s, s.lien, W / 2, H * 0.45 + ta * 2.3, { taille: m * 0.035, poids: 500, couleur: "rgba(255,255,255,.75)", a: eo(pr(t, 1.2, 1.6)) });
    },
  },
};

export const ALLURES = { menthe, affiche, horizon, ile, reflet, manchette, orbite, corail, onde, braise, emeraude, chapitres, bandes, fenetres, bonbon, rebus };
export const NOMS_ALLURES = Object.keys(ALLURES);
