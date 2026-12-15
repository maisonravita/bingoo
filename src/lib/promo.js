// Style « Promo » (30 nov. 2026, modèle choisi par Jean) : la pub verticale d'un jeu concours ou d'une offre, rythmée
// comme les pubs des grandes marques. Un mot qui monte flou, des cartes qui volent en 3D, un objet qui surgit, un
// calendrier qui bascule, des mots géants derrière les photos, des coupons qui tombent dans une boîte de verre sous des
// faisceaux de lumière, puis le compte à rebours et la date du tirage. 24,6 s, 1080×1920, rendu image par image.
// Tout vient du membre : ses mots, ses photos, les objets de son métier, sa couleur.
import * as THREE from "three";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const lisse = (k) => k * k * (3 - 2 * k);
const sortie = (k) => 1 - Math.pow(1 - clamp(k), 3);
const entree = (k) => Math.pow(clamp(k), 3);
const ressort = (k) => { k = clamp(k); return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); };
const seg = (t, a, b) => clamp((t - a) / (b - a));

function toile(w, h) { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return [c, c.getContext("2d")]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function rondi(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function couvre(g, img, x, y, w, h, fx = 0.5, fy = 0.5) { const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; g.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, x, y, w, h); }
function mat(t, o = {}) { return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, ...o }); }

export const DUREE_PROMO = 24.6;

export function creerPromo(o) {
  const W = o.largeur ?? 1080, H = o.hauteur ?? 1920;
  const C = { clair: "#C9D8FF", ciel: "#3E6FE8", nuit: "#071A4A", encre: "#0A1F5C", accent: "#FF3B5C", ...(o.couleurs ?? {}) };
  const FT = o.policeTitre ?? "'Anton', 'Oswald', Impact, sans-serif", FX = o.policeTexte ?? "'Inter', 'DM Sans', system-ui, sans-serif";
  const X = { gagne: "Gagne", carte: "1 coupe offerte", carteSous: "TIRAGE AU SORT", offre: "Une coupe + barbe offerte", mois: "DÉCEMBRE", premier: 0, jours: 31, marques: [5, 12, 19, 26],
    chaque: "Chaque gagnant reçoit", geant1: "COUPE", geant2: "LE COMPTOIR", prix: "40 €", prixSous: "de soins offerts", comment: "Comment participer", boite: "Réserve", entree: "1 PARTICIPATION",
    semaines: ["4 SEMAINES", "4 GAGNANTS"], mots: ["prochain", "gagnant", "tiré", "ce"], jour: "vendredi", action: "Réserve maintenant", finHaut: "ta place au fauteuil chez", finNom: "LE COMPTOIR", ...(o.textes ?? {}) };
  const photos = o.photos ?? [], objets = o.objets ?? [];
  const ph = (i) => photos[i % Math.max(1, photos.length)] ?? null, ob = (i) => objets[i % Math.max(1, objets.length)] ?? null;

  const gl = document.createElement("canvas"); gl.width = W; gl.height = H;
  const rendu = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
  rendu.setPixelRatio(1); rendu.setSize(W, H, false); rendu.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 100); cam.position.set(0, 0, 10);
  const VH = 2 * 10 * Math.tan((20 * Math.PI) / 180), VW = VH * (W / H); // taille de l'écran à z = 0
  const tous = [];
  const ajoute = (m, ordre) => { m.renderOrder = ordre ?? tous.length; m.visible = false; scene.add(m); tous.push(m); return m; };
  const plan = (t, w, h, ordre, o2) => ajoute(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(t, o2)), ordre);

  // ---- Fonds : ciel bleu doux, nuit, et dégradé foncé de la boîte
  const fond = (haut, bas, halo) => { const [c, g] = toile(270, 480); const d = g.createLinearGradient(0, 0, 0, 480); d.addColorStop(0, haut); d.addColorStop(1, bas); g.fillStyle = d; g.fillRect(0, 0, 270, 480);
    if (halo) { const r = g.createRadialGradient(190, 330, 10, 190, 330, 260); r.addColorStop(0, halo); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 270, 480); } return tex(c); };
  const F = { ciel: plan(fond(C.clair, "#8FB0FF", C.ciel + "cc"), VW * 3, VH * 3, 0), nuit: plan(fond("#020A26", C.nuit, null), VW * 3, VH * 3, 0), boite: plan(fond(C.nuit, "#0A2C8F", "#1E5BFFaa"), VW * 3, VH * 3, 0) };
  Object.values(F).forEach((m) => (m.position.z = -20));

  // ---- Textes : une texture par mot (ou par lettre pour les mots qui montent lettre à lettre)
  function texte(t, { police = FX, poids = 700, couleur = "#FFFFFF", taille = 160, italique = false, contour = null, degrade = null } = {}) {
    const [m, mg] = toile(10, 10); mg.font = `${italique ? "italic " : ""}${poids} ${taille}px ${police}`;
    const w = Math.ceil(mg.measureText(t).width) + taille * 0.3, h = Math.ceil(taille * 1.35);
    const [c, g] = toile(w, h); g.font = mg.font; g.textBaseline = "middle"; g.textAlign = "center";
    if (degrade) { const d = g.createLinearGradient(0, 0, 0, h); degrade.forEach((x, i) => d.addColorStop(i / (degrade.length - 1), x)); g.fillStyle = d; } else g.fillStyle = couleur;
    g.fillText(t, w / 2, h / 2 + taille * 0.04); if (contour) { g.lineWidth = contour[1]; g.strokeStyle = contour[0]; g.strokeText(t, w / 2, h / 2 + taille * 0.04); }
    return { t: tex(c), r: w / h };
  }
  const mot = (t, hauteur, opts, ordre, large = VW * 0.9) => { const x = texte(t, opts); const h = Math.min(hauteur, large / x.r); return plan(x.t, h * x.r, h, ordre); };
  function lettres(t, hauteur, opts, ordre) { // un mot découpé en lettres, posées à leur place
    const [m, mg] = toile(10, 10); mg.font = `${opts?.poids ?? 700} 160px ${opts?.police ?? FX}`; const total = mg.measureText(t).width;
    let x = -total / 2; const k = hauteur / (160 * 1.35);
    return [...t].map((ch) => { const a = mg.measureText(ch).width; const m2 = mot(ch, hauteur, opts, ordre); m2.userData.x = (x + a / 2) * k; x += a; return m2; });
  }

  // ---- Images : photos du membre en cartes, objets détourés
  const imgTex = (img, w, h, r = 0, fx, fy) => { const [c, g] = toile(w, h); if (r) { rondi(g, 0, 0, w, h, r); g.clip(); } if (img) couvre(g, img, 0, 0, w, h, fx, fy); else { g.fillStyle = C.ciel; g.fillRect(0, 0, w, h); } return tex(c); };
  function carte(img, titre, sous) {
    const [c, g] = toile(1000, 520); rondi(g, 0, 0, 1000, 520, 34); g.clip();
    const d = g.createLinearGradient(0, 0, 1000, 0); d.addColorStop(0, C.encre); d.addColorStop(1, C.ciel); g.fillStyle = d; g.fillRect(0, 0, 1000, 520);
    if (img) { g.save(); g.globalAlpha = 0.9; couvre(g, img, 0, 0, 460, 520); g.restore(); const v = g.createLinearGradient(300, 0, 470, 0); v.addColorStop(0, "rgba(10,31,92,0)"); v.addColorStop(1, C.encre); g.fillStyle = v; g.fillRect(300, 0, 170, 520); }
    g.fillStyle = "#fff"; g.font = `800 64px ${FX}`; g.textBaseline = "top"; const mots2 = titre.split(" "); let l1 = "", l2 = "";
    for (const m of mots2) { if (g.measureText(l1 + " " + m).width < 470 && !l2) l1 = (l1 + " " + m).trim(); else l2 = (l2 + " " + m).trim(); }
    g.fillText(l1, 500, 120); g.fillStyle = "#BFD2FF"; g.fillText(l2, 500, 192); g.fillStyle = "#fff"; g.font = `600 26px ${FX}`; g.fillText(sous, 500, 300);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(830, 40); g.lineTo(830, 480); g.stroke();
    g.font = `600 22px ${FX}`; g.fillStyle = "rgba(255,255,255,.75)"; g.fillText("N° 001", 860, 90); return tex(c);
  }
  const objet = (img, taille, ordre) => { if (!img) return null; const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; const r = img.width / img.height; return plan(t, taille * Math.min(1, r), taille / Math.max(1, r), ordre); };

  // ---- Scène 1 : « Gagne », deux cartes qui volent, un objet qui surgit
  const s1mot = lettres(X.gagne, 1.15, { poids: 800, couleur: "#FFFFFF" }, 10);
  const s1cartes = [0, 1].map((i) => plan(carte(ph(i), X.carte, X.carteSous), 3.9, 2.03, 8 + i));
  const s1obj = objet(ob(1), 6.5, 20);
  // ---- Scène 2 : nuit, l'offre
  const s2 = mot(X.offre, 0.34, { poids: 700 }, 10);
  // ---- Scène 3 : le calendrier
  const s3 = (() => { const [c, g] = toile(1000, 1150); rondi(g, 0, 0, 1000, 1150, 30); g.clip(); g.fillStyle = "#F7F4EC"; g.fillRect(0, 0, 1000, 1150);
    const d = g.createLinearGradient(0, 0, 1000, 0); d.addColorStop(0, "#9EB6E8"); d.addColorStop(1, "#E8EEFA"); g.fillStyle = d; g.fillRect(0, 0, 1000, 210);
    g.fillStyle = C.encre; g.font = `italic 900 120px ${FX}`; g.textBaseline = "middle"; g.fillText(X.mois, 60, 110);
    const J = ["LU", "MA", "ME", "JE", "VE", "SA", "DI"]; g.font = `italic 800 44px ${FX}`; g.textAlign = "center";
    J.forEach((j, i) => { g.fillStyle = i >= 5 ? C.accent : C.encre; g.fillText(j, 80 + i * 140, 280); });
    for (let n = 1; n <= X.jours; n++) { const p = n - 1 + X.premier, col = p % 7, lig = Math.floor(p / 7); const x = 80 + col * 140, y = 380 + lig * 140;
      if (X.marques.includes(n)) { g.fillStyle = C.accent; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); g.fillStyle = "#fff"; } else g.fillStyle = col >= 5 ? C.accent : C.encre;
      g.font = `italic 700 62px ${FX}`; g.fillText(String(n).padStart(2, "0"), x, y); }
    return plan(tex(c), 3.7, 4.25, 10); })();
  // ---- Scène 4, 8 : phrases sur le ciel
  const s4 = mot(X.chaque, 0.32, { poids: 700 }, 10), s8 = mot(X.comment, 0.32, { poids: 700 }, 10);
  // ---- Scènes 5 et 6 : mots géants sur les photos
  const s5photo = plan(imgTex(ph(0), 1080, 1920, 0, 0.5, 0.4), VW * 1.25, VH * 1.25, 5);
  const s5mot = mot(X.geant1, 3.2, { police: FT, poids: 400, degrade: ["#FFFFFF", "#DDE6FF", "rgba(255,255,255,.55)"] }, 8, VW * 1.6);
  const s6photo = plan(imgTex(ph(1), 1080, 1920, 0, 0.5, 0.5), VW * 1.25, VH * 1.25, 5);
  const s6mot = (() => { const l = X.geant2.split(" "); return l.map((x, i) => mot(x, i ? 1.1 : 2.4, { police: FT, poids: 400, degrade: [C.encre, "#1E3FA8", "rgba(30,63,168,.75)"] }, 8)); })();
  // ---- Scène 7 : le prix géant, derrière l'objet qui monte
  const s7photo = plan(imgTex(ph(2), 1080, 1920, 0, 0.5, 0.6), VW * 1.3, VH * 1.3, 5);
  const s7prix = lettres(X.prix, 2.3, { police: FT, poids: 400, degrade: ["#FFFFFF", "#F4F7FF", "rgba(255,255,255,.7)"] }, 7);
  const s7obj = objet(ob(3), 3.2, 12), s7sous = mot(X.prixSous, 0.34, { poids: 800 }, 13);
  // ---- Scène 9 : coupons, boîte de verre, « 1 participation », faisceaux
  const coupon = (() => { const [c, g] = toile(400, 220); rondi(g, 0, 0, 400, 220, 26); g.fillStyle = "#FFFFFF"; g.fill(); g.strokeStyle = C.ciel; g.lineWidth = 10; rondi(g, 22, 22, 356, 176, 70); g.stroke();
    g.fillStyle = C.encre; g.font = `900 54px ${FX}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("001", 200, 112); return tex(c); })();
  const s9coupons = Array.from({ length: 9 }, (_, i) => plan(coupon, 1.1, 0.6, 15 + i));
  const s9boite = (() => { const [c, g] = toile(800, 800); const d = g.createLinearGradient(0, 0, 800, 800); d.addColorStop(0, "#EAF2FF"); d.addColorStop(0.55, "#9DC0FF"); d.addColorStop(1, "#2C6BFF"); g.fillStyle = d; g.fillRect(0, 0, 800, 800);
    g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(0, 0, 800, 14); g.fillStyle = "#1A4FD6"; g.font = `800 120px ${FX}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(X.boite, 400, 420); return plan(tex(c), 2.6, 2.6, 14); })();
  const s9mot = mot(X.entree, 0.95, { police: FT, poids: 400, degrade: ["#FFFFFF", "rgba(255,255,255,.6)"] }, 13);
  const faisceau = (() => { const [c, g] = toile(200, 1000); const d = g.createLinearGradient(0, 0, 200, 0); d.addColorStop(0, "rgba(140,200,255,0)"); d.addColorStop(0.5, "rgba(190,225,255,.95)"); d.addColorStop(1, "rgba(140,200,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 200, 1000);
    const v = g.createLinearGradient(0, 0, 0, 1000); v.addColorStop(0, "rgba(0,0,0,1)"); v.addColorStop(1, "rgba(0,0,0,0)"); g.globalCompositeOperation = "destination-in"; g.fillStyle = v; g.fillRect(0, 0, 200, 1000); return tex(c); })();
  const s9beams = [0, 1, 2].map((i) => plan(faisceau, 1.6, 9, 11 + i, { blending: THREE.AdditiveBlending }));
  const sol = (() => { const [c, g] = toile(10, 200); const d = g.createLinearGradient(0, 0, 0, 200); d.addColorStop(0, "rgba(90,160,255,.9)"); d.addColorStop(0.08, "#0B2A8A"); d.addColorStop(1, C.nuit); g.fillStyle = d; g.fillRect(0, 0, 10, 200); return plan(tex(c), VW * 3, VH * 0.6, 6); })();
  // ---- Scène 10 : « 4 semaines, 4 gagnants » en italique, penchés
  const s10 = X.semaines.map((x) => mot(x, 1.05, { police: FT, poids: 400, italique: true, degrade: ["#FFFFFF", "#E8EEFF", "rgba(255,255,255,.75)"] }, 10));
  // ---- Scène 11 : un mot à la fois, puis le jour en grand, puis l'appel
  const s11 = X.mots.map((x) => mot(x, 0.22, { poids: 600 }, 10)), s11jour = mot(X.jour, 0.55, { poids: 800 }, 10), s11act = mot(X.action, 0.2, { poids: 600 }, 10);
  // ---- Scène 12 : la fin
  const s12h = mot(X.finHaut, 0.24, { poids: 600, couleur: "#3C64D8" }, 10), s12n = mot(X.finNom, 0.85, { police: FT, poids: 400, degrade: [C.ciel, "#2A55D0"] }, 10);

  // ---- La chronologie (calée sur la pub de référence, au quart de seconde)
  const T = [["gagne", 0, 3.0], ["offre", 3.0, 4.5], ["calendrier", 4.5, 7.0], ["chaque", 7.0, 7.9], ["geant1", 7.9, 8.9], ["geant2", 8.9, 10.2], ["prix", 10.2, 12.8], ["comment", 12.8, 13.8], ["boite", 13.8, 19.0], ["semaines", 19.0, 20.3], ["mots", 20.3, 22.6], ["fin", 22.6, DUREE_PROMO]];
  const montre = (m, x, y, z = 0, s = 1, op = 1) => { if (!m) return; m.visible = op > 0.001; m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(0, 0, 0); m.material.opacity = clamp(op); };
  const ondee = (t) => Math.sin(t * 1.7) * 0.05;

  function poser(t) {
    for (const m of tous) m.visible = false;
    cam.position.set(0, 0, 10); cam.rotation.set(0, 0, 0);
    const sc = T.find(([, a, b]) => t >= a && t < b) ?? T[T.length - 1], u = t - sc[1], d = sc[2] - sc[1];
    switch (sc[0]) {
      case "gagne": {
        montre(F.ciel, 0, ondee(t), -20, 1);
        s1mot.forEach((m, i) => { const k = sortie(seg(u, 0.35 + i * 0.09, 0.95 + i * 0.09)); montre(m, m.userData.x, mix(-1.4, 0.15, k) + (1 - k) * 0.5, 0, mix(1.25, 1, k), k); });
        s1cartes.forEach((m, i) => { const k = sortie(seg(u, 1.25 + i * 0.18, 2.05 + i * 0.18)), sgn = i ? 1 : -1;
          montre(m, mix(sgn * 4.5, sgn * 0.12, k), i ? -1.75 : 1.85, mix(-8, 0.4, k), 1, k > 0 ? 1 : 0); m.rotation.set(mix(0.6, 0.18, k), mix(sgn * 0.9, -sgn * 0.32, k) + Math.sin(u * 2 + i) * 0.04, mix(-sgn * 0.3, sgn * 0.04, k)); });
        if (s1obj) { const k = entree(seg(u, 2.35, 3.0)); montre(s1obj, 0, mix(-7, 0.2, k), mix(0, 4.5, k), mix(0.8, 1.5, k), k > 0 ? 1 : 0); s1obj.rotation.z = mix(0.4, 0, k); }
        break; }
      case "offre": { montre(F.nuit, 0, 0, -20); const k = sortie(seg(u, 0, 0.5)); montre(s2, mix(-0.3, 0, k) + u * 0.05, 0.6, 0, mix(0.92, 1, k), k * (1 - seg(u, 1.3, 1.5))); break; }
      case "calendrier": {
        montre(F.ciel, 0, 0, -20); const k = sortie(seg(u, 0, 0.9)), z = sortie(seg(u, 1.2, 2.5));
        montre(s3, mix(2.2, 0, k), mix(0.6, 0, k), mix(-3, 0, k) + z * 5.2, 1); s3.rotation.set(mix(-0.5, -0.1 * (1 - z), k), mix(-0.9, -0.15 * (1 - z), k), mix(0.25, 0, k));
        cam.position.y = -z * 0.6; break; }
      case "chaque": case "comment": { montre(F.ciel, 0, 0, -20); const m = sc[0] === "chaque" ? s4 : s8, k = sortie(seg(u, 0, 0.35)); montre(m, mix(-0.6, 0, k) + u * 0.12, -0.3, 0, 1, k * (1 - seg(u, d - 0.2, d))); break; }
      case "geant1": { const k = sortie(seg(u, 0, 0.5)); montre(s5photo, 0, mix(0.6, 0, k), -1, mix(1.25, 1.05, k)); montre(s5mot, 0, mix(2.2, 1.4, k), 0.5, mix(1.6, 1, k), k); s5mot.rotation.y = mix(0.4, 0.08, k); break; }
      case "geant2": { const k = sortie(seg(u, 0, 0.55)); montre(s6photo, 0, 0, -1, mix(1.2, 1.02, u / d)); s6mot.forEach((m, i) => { montre(m, 0, i ? mix(-0.6, 0.15, k) : mix(3.5, 1.7, k), 0.3, 1, k); }); break; }
      case "prix": {
        const z = sortie(seg(u, 0, 0.5)); montre(s7photo, 0, 0, -1, mix(1.7, 1.05, z)); s7photo.rotation.z = mix(0.15, 0, z);
        s7prix.forEach((m, i) => { const k = sortie(seg(u, 0.4 + i * 0.12, 1.1 + i * 0.12)); montre(m, m.userData.x, mix(-2.5, 1.3, k), 0, 1, k); });
        if (s7obj) { const k = sortie(seg(u, 0.2, 1.3)); montre(s7obj, 0, mix(-6, 0.4, k) + Math.sin(u * 2) * 0.05, 0.8, 1); s7obj.rotation.z = mix(-0.6, 0.12, k); }
        const k2 = sortie(seg(u, 0.9, 1.5)); montre(s7sous, 0, -0.75, 1, 1, k2); break; }
      case "boite": {
        montre(F.boite, 0, 0, -20); const monte = ressort(seg(u, 0.9, 1.6)), recule = sortie(seg(u, 3.1, 3.8));
        // le coupon qui tourne seul, puis la boîte qui monte, « 1 participation » qui sort de derrière, puis la pluie de coupons
        const c0 = s9coupons[0], k0 = seg(u, 0, 1.1); montre(c0, mix(0.4, 0, k0), mix(2.6, 1.6, k0) - recule * 0.6, 0.5, 1, 1 - seg(u, 1.0, 1.2)); c0.rotation.set(0, Math.sin(u * 4) * 0.5, -0.5 + u * 0.4);
        montre(sol, 0, mix(-2.2, -3.6, recule), 0, 1);
        montre(s9boite, 0, mix(-6, -0.9, monte) - recule * 0.9, 0.2, mix(1, 0.55, recule)); s9boite.rotation.y = -0.12;
        const kM = sortie(seg(u, 1.4, 2.0)) * (1 - seg(u, 2.9, 3.2)); montre(s9mot, 0, mix(-0.4, 0.95, kM) - recule, -0.1, 1, kM);
        s9coupons.slice(1).forEach((m, i) => { const t0 = 3.4 + i * 0.22, k = seg(u, t0, t0 + 0.75); if (k <= 0 || k >= 1) return;
          montre(m, mix((i % 3 - 1) * 1.3, 0, k), mix(4.2, -1.7, entree(k)), 0.4, mix(0.8, 0.45, k)); m.rotation.set(0, Math.sin(u * 6 + i) * 0.7, u * 3 + i); });
        s9beams.forEach((m, i) => { const k = seg(u, 3.3 + i * 0.25, 4.3 + i * 0.4); montre(m, -1.6 + i * 1.6 + Math.sin(u * 1.3 + i) * 0.6, 1.4, -1, 1, Math.sin(k * Math.PI) * 0.8); m.rotation.z = (i - 1) * -0.25; });
        break; }
      case "semaines": { montre(F.ciel, 0, 0, -20); const k = sortie(seg(u, 0, 0.45));
        s10.forEach((m, i) => { montre(m, mix(-3, 0.15, k) + i * 0.25, i ? -0.75 : 0.45, 0, 1, 1); m.rotation.set(-0.15, mix(-0.9, -0.42, k) + u * 0.05, 0.08); });
        if (u > d - 0.3) s10.forEach((m) => (m.material.opacity = 1 - seg(u, d - 0.3, d))); break; }
      case "mots": { montre(F.ciel, 0, 0, -20);
        const N = X.mots.length, pas = 0.32, i = Math.floor(u / pas);
        if (i < N) { const k = sortie(seg(u - i * pas, 0, 0.12)); montre(s11[i], 0, -0.25 + (1 - k) * 0.2, 0, 1, k); }
        else if (u < N * pas + 0.9) { const k = ressort(seg(u - N * pas, 0, 0.35)); montre(s11jour, 0, 0, 0, mix(0.6, 1, k), clamp(k)); }
        else { const k = sortie(seg(u - N * pas - 0.9, 0, 0.3)); montre(s11act, mix(-0.4, 0, k), 0, 0, 1, k); }
        break; }
      case "fin": { montre(F.ciel, 0, 0, -20); const k = sortie(seg(u, 0, 0.5)), k2 = sortie(seg(u, 0.25, 0.75));
        montre(s12h, 0, 0.5, 0, 1, k); montre(s12n, 0, mix(-0.6, -0.15, k2), 0, 1, k2); break; }
    }
  }

  const sortieC = document.createElement("canvas"); sortieC.width = W; sortieC.height = H; const ctx = sortieC.getContext("2d");
  // Flou de mouvement : sous-images moyennées (5 à l'export, 1 en aperçu)
  function dessinerA(t, fps = 30, apercu = false) {
    const n = apercu ? 1 : 5;
    for (let k = 0; k < n; k++) { poser(Math.min(DUREE_PROMO - 0.001, t + (n > 1 ? (k / (n - 1) - 0.5) * (0.8 / fps) : 0))); rendu.render(scene, cam); ctx.globalAlpha = 1 / (k + 1); ctx.drawImage(gl, 0, 0); }
    ctx.globalAlpha = 1; return sortieC;
  }
  return { canvas: sortieC, dessinerA, duree: DUREE_PROMO, liberer: () => rendu.dispose() };
}
