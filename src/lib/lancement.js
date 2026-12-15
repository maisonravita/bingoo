// Style « Lancement » (30 nov. 2026, idée de Jean) : 30 s pour raconter une idée qui prend vie. Un ordinateur s'ouvre
// dans le noir, l'idée se tape touche par touche dans le vrai champ de Bingoo!, Entrée, la page se construit à l'écran
// et défile, puis ses blocs sortent de l'écran et flottent autour ; un téléphone monte, les deux tournent sous un trait
// de lumière, et le film se termine sur le logo. Pas de mains : ce sont les touches qui s'enfoncent et s'allument.
// Tout vient du membre : sa phrase, sa page entière, son écran de téléphone, son nom, sa couleur.
// Rendu image par image (three.js avec vrais volumes et reflets, canvas 2D pour l'écran et la typographie).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sortie = (k) => 1 - Math.pow(1 - clamp(k), 3);
const douce = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const ressort = (k) => { k = clamp(k); return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); };
const hex = (h, d) => (/^#[0-9a-f]{6}$/i.test(h ?? "") ? h : d);
function toile(w, h) { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return [c, c.getContext("2d")]; }
function rondi(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const vec = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

export const DUREE_LANCEMENT = 30;
const T = { ouvre: 0.5, tape: 3.4, entree: 8.7, construit: 9.1, defile: 11.4, sort: 14.3, mur: 16.8, tel: 21.4, tourne: 24.2, fin: 27.0 };

// Clavier AZERTY : rangées de touches (une lettre par touche), la barre d'espace et Entrée
const RANGS = ["²&é\"'(-è_çà)=", "azertyuiop^$", "qsdfghjklmù*", "<wxcvbn,;:!"];

export function creerLancement(o) {
  const W = o.largeur ?? 1920, H = o.hauteur ?? 1080, vertical = H > W;
  const C = { fond: hex(o.couleurs?.fond, "#05080F"), accent: hex(o.couleurs?.accent, "#D9F96B"), lueur: hex(o.couleurs?.lueur, "#1765E8") };
  const F = o.police ?? "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
  const X = { murHaut: "Sites, logiciels, vidéos", murGrand: "Faits par Bingoo!", idee: "Le site de mon agence d'architecture d'intérieur à Annecy", debut: "Tout part d'une idée.", construit: "Bingoo! la construit.", vie: "Elle prend vie.", duo: ["Sur ordinateur.", "Et sur téléphone."], grand: "En ligne.", fin: "Donne vie à ton idée.", adresse: "bingoo.fr", nom: "Atelier Nord", ...(o.textes ?? {}) };
  if (!o.page) throw new Error("Lancement : il faut la page entière");

  const gl = document.createElement("canvas"); gl.width = W; gl.height = H;
  const rendu = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
  rendu.setPixelRatio(1); rendu.setSize(W, H, false); rendu.outputColorSpace = THREE.SRGBColorSpace; rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.05;
  rendu.setClearColor(C.fond);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(rendu); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(vertical ? 48 : 30, W / H, 0.1, 100);
  scene.add(new THREE.AmbientLight("#ffffff", 0.2));
  const cle = new THREE.DirectionalLight("#ffffff", 1.5); cle.position.set(3, 5, 6); scene.add(cle);
  const lisere = new THREE.DirectionalLight(C.lueur, 3.4); lisere.position.set(-5, 2, -6); scene.add(lisere);
  const trait = new THREE.SpotLight("#ffffff", 0, 30, 0.22, 0.6); trait.position.set(-8, 6, 6); scene.add(trait, trait.target);

  // ——— L'écran : une toile 2D redessinée à chaque image ———
  const SW = 1280, SH = 800; const [cEcran, gE] = toile(SW, SH); const tEcran = tex(cEcran);
  const page = o.page, kP = SW / page.width, HP = page.height * kP;
  const champ = o.champ; // capture du champ d'idée de Bingoo! (avec le texte effacé à la volée)
  function dessinerEcran(t) {
    gE.save(); gE.clearRect(0, 0, SW, SH);
    if (t < T.construit + 0.15) {
      // Le ciel de Bingoo!, le vrai champ, la phrase qui se tape
      const ciel = gE.createLinearGradient(0, 0, 0, SH); ciel.addColorStop(0, "#2a7de1"); ciel.addColorStop(1, "#cfe3f7"); gE.fillStyle = ciel; gE.fillRect(0, 0, SW, SH);
      if (champ) {
        const k = 1180 / champ.width, ox = (SW - 1180) / 2, oy = (SH - champ.height * k) / 2 + 20;
        gE.drawImage(champ, ox, oy, 1180, champ.height * k);
        const z = (x, y) => [ox + x * k, oy + y * k];
        // On efface le texte de la capture, puis on tape la phrase
        const [ax, ay] = z(112, 112); const [bx, by] = z(1500, 272); gE.fillStyle = "#fff"; gE.fillRect(ax, ay, bx - ax, by - ay);
        const n = Math.floor(clamp((t - T.tape) / (T.entree - 0.35 - T.tape)) * X.idee.length), txt = X.idee.slice(0, n);
        gE.font = `500 ${Math.round(34 * k)}px ${F}`; gE.fillStyle = "#111827";
        const [tx] = z(130, 0), maxw = 1340 * k, lignes = []; let l = "";
        txt.split(" ").forEach((m, i) => { const essai = l ? l + " " + m : m; if (gE.measureText(essai).width > maxw && l) { lignes.push(l); l = m; } else l = essai; });
        lignes.push(l);
        lignes.slice(0, 2).forEach((li, i) => { const [, ly] = z(0, 162 + i * 56); gE.fillText(li, tx, ly); });
        // Curseur qui clignote
        const der = lignes[Math.min(1, lignes.length - 1)] ?? "", [, cy] = z(0, 162 + Math.min(1, lignes.length - 1) * 56);
        if (t < T.entree && Math.floor(t * 2.2) % 2 === 0) { gE.fillStyle = "#1765E8"; gE.fillRect(tx + gE.measureText(der).width + 3, cy - 30 * k, 3, 38 * k); }
        // Le bouton « Construire mon idée » enfoncé au moment d'Entrée
        const kB = seg(t, T.entree, T.entree + 0.12) * (1 - seg(t, T.entree + 0.25, T.entree + 0.45));
        if (kB > 0) { const [px, py] = z(1098, 390), [qx, qy] = z(1502, 475); gE.fillStyle = `rgba(10,31,92,${0.28 * kB})`; rondi(gE, px, py, qx - px, qy - py, 22 * k); gE.fill(); }
      }
      // Fondu au blanc pendant le passage à la construction
      const kb = seg(t, T.entree + 0.25, T.construit + 0.15); if (kb > 0) { gE.fillStyle = `rgba(255,255,255,${kb})`; gE.fillRect(0, 0, SW, SH); }
    } else {
      // La page se construit de haut en bas (balayage lumineux), puis défile
      const def = douce(seg(t, T.defile, T.sort - 0.2)) * Math.max(0, Math.min(HP - SH, 2600 * kP)) * (1 - douce(seg(t, T.sort + 1.4, T.tel)));
      gE.fillStyle = "#fff"; gE.fillRect(0, 0, SW, SH);
      const kc = seg(t, T.construit, T.defile - 0.3), haut = kc * SH * 1.04;
      // Squelette clair sous le balayage
      gE.fillStyle = "#eef1f6"; for (let i = 0; i < 6; i++) rondi(gE, 80 + (i % 2) * 560, 120 + i * 110, i % 2 ? 480 : 520, 70, 14), gE.fill();
      gE.save(); gE.beginPath(); gE.rect(0, 0, SW, kc >= 1 ? SH : haut); gE.clip(); gE.drawImage(page, 0, def / kP, page.width, SH / kP, 0, 0, SW, SH); gE.restore();
      if (kc > 0 && kc < 1) { const gr = gE.createLinearGradient(0, haut - 60, 0, haut + 8); gr.addColorStop(0, "rgba(217,249,107,0)"); gr.addColorStop(1, "rgba(217,249,107,.95)"); gE.fillStyle = gr; gE.fillRect(0, haut - 60, SW, 68); }
    }
    gE.restore(); tEcran.needsUpdate = true;
  }

  // ——— L'ordinateur ———
  const alu = new THREE.MeshStandardMaterial({ color: "#c7cad1", metalness: 0.85, roughness: 0.32 });
  const ordi = new THREE.Group(); scene.add(ordi);
  const LW = 3.3, LD = 2.25;
  { const socle = new THREE.Mesh(new RoundedBoxGeometry(LW, 0.1, LD, 4, 0.05), alu); socle.position.y = 0.05; ordi.add(socle); }
  const fondClavier = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.86, LD * 0.47), new THREE.MeshStandardMaterial({ color: "#2b2e34", metalness: 0.4, roughness: 0.7 }));
  fondClavier.rotation.x = -Math.PI / 2; fondClavier.position.set(0, 0.1005, -0.3); ordi.add(fondClavier);
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.32, LD * 0.26), new THREE.MeshStandardMaterial({ color: "#b4b8bf", metalness: 0.75, roughness: 0.4 })); pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0.1005, 0.68); ordi.add(pave);
  const toucheMat = new THREE.MeshStandardMaterial({ color: "#1c1e23", metalness: 0.05, roughness: 0.85, envMapIntensity: 0.35 });
  const toucheOn = new THREE.MeshStandardMaterial({ color: C.accent, emissive: new THREE.Color(C.accent), emissiveIntensity: 1.3, roughness: 0.4, toneMapped: false });
  const KS = 0.19, KG = 0.026, touches = new Map(); const geoT = new RoundedBoxGeometry(KS, 0.035, KS * 0.92, 3, 0.02);
  const toucheEn = (ch, x, z, w = KS) => { const m = new THREE.Mesh(w === KS ? geoT : new RoundedBoxGeometry(w, 0.035, KS * 0.92, 3, 0.02), toucheMat); m.position.set(x, 0.118, z); ordi.add(m); if (ch) touches.set(ch, m); return m; };
  const x0 = -LW * 0.43 + KS / 2;
  RANGS.forEach((r, i) => [...r].forEach((ch, j) => toucheEn(ch, x0 + i * 0.06 + j * (KS + KG), -0.78 + i * (KS + KG))));
  toucheEn(" ", 0, -0.78 + 4 * (KS + KG), KS * 6 + KG * 5);
  const entree = toucheEn("\n", x0 + 12 * (KS + KG) + 0.03, -0.78 + 1.5 * (KS + KG), KS * 1.4); entree.scale.z = 2.1;
  // Ce qui n'est pas sur une touche (accents, majuscules) tombe sur une lettre proche
  const proche = { é: "é", è: "è", à: "à", ç: "ç", ù: "ù", "'": "'", ",": ",", ".": ";", â: "a", ê: "e", î: "i", ô: "o", û: "u", ë: "e", ï: "i" };
  const toucheDe = (ch) => touches.get(ch.toLowerCase()) ?? touches.get(proche[ch.toLowerCase()]) ?? touches.get("e");
  const charniere = new THREE.Group(); charniere.position.set(0, 0.1, -LD / 2 + 0.02); ordi.add(charniere);
  const capot = new THREE.Mesh(new RoundedBoxGeometry(LW, LW * 0.64, 0.06, 4, 0.04), alu); capot.position.set(0, LW * 0.32, -0.03); charniere.add(capot);
  const cadre = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.985, LW * 0.625), new THREE.MeshBasicMaterial({ color: "#050505" })); cadre.position.set(0, LW * 0.32, 0.002); charniere.add(cadre);
  const ecranMat = new THREE.MeshBasicMaterial({ map: tEcran, color: "#000000", toneMapped: false });
  const EW = LW * 0.93, EH = EW * 0.625;
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(EW, EH), ecranMat); ecran.position.set(0, LW * 0.325, 0.004); charniere.add(ecran);
  const lueurEcran = new THREE.PointLight("#cfe0ff", 0, 6); lueurEcran.position.set(0, LW * 0.33, 0.6); charniere.add(lueurEcran);

  // ——— Les blocs de la page qui sortent de l'écran ———
  const blocs = (o.blocs?.length ? o.blocs : [[0, 900], [900, 1700], [1700, 2600]]).slice(0, 3).map(([a, b], i) => {
    const h = Math.min(page.height, b) - a, [c, g] = toile(1200, 1200 * h / page.width); rondi(g, 0, 0, c.width, c.height, 26); g.save(); g.clip(); g.drawImage(page, 0, a, page.width, h, 0, 0, c.width, c.height); g.restore();
    const ww = 1.95, hh = ww * c.height / c.width;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, toneMapped: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m;
  });
  const CIBLES = vertical ? [[-0.9, 3.4, 0.6, 0.25], [0.95, 2.6, 1.0, -0.25], [-0.4, -0.3, 1.6, 0.15]] : [[-2.75, 2.35, 0.7, 0.38], [2.7, 2.7, 0.2, -0.32], [2.95, 0.85, 1.25, -0.45]];

  // ——— Le téléphone : cadre en titane, verre avec bordure noire et îlot, boutons, bloc photo au dos ———
  const titane = new THREE.MeshStandardMaterial({ color: "#9b9ea4", metalness: 0.95, roughness: 0.22 });
  const dos = new THREE.MeshStandardMaterial({ color: "#c9cbcf", metalness: 0.35, roughness: 0.55 });
  const tel = new THREE.Group(); scene.add(tel);
  const PW = 0.98, PH = 2.04, PD = 0.082;
  tel.add(new THREE.Mesh(new RoundedBoxGeometry(PW, PH, PD, 10, 0.15), titane));
  const arriere = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.965, PH * 0.982), dos); arriere.rotation.y = Math.PI; arriere.position.z = -PD / 2 - 0.0005; tel.add(arriere);
  const bloc = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.4, 0.03, 6, 0.08), titane); bloc.position.set(-0.22, 0.73, -PD / 2 - 0.012); tel.add(bloc);
  const lentille = new THREE.MeshStandardMaterial({ color: "#0b0d12", metalness: 0.6, roughness: 0.08 });
  [[-0.31, 0.82], [-0.31, 0.64], [-0.13, 0.73]].forEach(([x, y]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.035, 32), lentille); l.rotation.x = Math.PI / 2; l.position.set(x, y, -PD / 2 - 0.03); tel.add(l); });
  [[-PW / 2 - 0.004, 0.5, 0.11], [-PW / 2 - 0.004, 0.28, 0.2], [-PW / 2 - 0.004, 0.02, 0.2], [PW / 2 + 0.004, 0.35, 0.28]].forEach(([x, y, h]) => { const bt = new THREE.Mesh(new RoundedBoxGeometry(0.02, h, 0.03, 3, 0.009), titane); bt.position.set(x, y, 0); tel.add(bt); });
  // La face : verre noir, écran arrondi qui fait défiler la page téléphone, îlot
  const imTel = o.telephone ?? page; const [cTel, gTel] = toile(780, 1624); const tTel = tex(cTel);
  const kTelI = 736 / imTel.width, HT = imTel.height * kTelI;
  function dessinerTel(t) {
    gTel.clearRect(0, 0, 780, 1624); gTel.fillStyle = "#050506"; rondi(gTel, 0, 0, 780, 1624, 118); gTel.fill();
    const def = douce(seg(t, T.tel + 1.3, T.tourne + 1.6)) * Math.max(0, Math.min(HT - 1580, 2200));
    gTel.save(); rondi(gTel, 22, 22, 736, 1580, 98); gTel.clip(); gTel.fillStyle = "#fff"; gTel.fillRect(22, 22, 736, 1580); gTel.drawImage(imTel, 0, def / kTelI, imTel.width, 1580 / kTelI, 22, 22, 736, 1580);
    const reflet = gTel.createLinearGradient(0, 0, 780, 1624); reflet.addColorStop(0, "rgba(255,255,255,.10)"); reflet.addColorStop(0.35, "rgba(255,255,255,0)"); gTel.fillStyle = reflet; gTel.fillRect(0, 0, 780, 1624); gTel.restore();
    gTel.fillStyle = "#000"; rondi(gTel, 300, 46, 180, 52, 26); gTel.fill();
    tTel.needsUpdate = true;
  }
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.972, PH * 0.987), new THREE.MeshBasicMaterial({ map: tTel, transparent: true, toneMapped: false })); vitre.position.z = PD / 2 + 0.0006; tel.add(vitre);

  // ——— Le mur des réalisations (facultatif) : derrière les appareils, incliné, colonnes qui défilent ———
  const reals = (o.realisations ?? []).filter((e) => e?.img);
  const mur = new THREE.Group(); mur.visible = false; scene.add(mur); const murCartes = [];
  if (reals.length) {
    const cache = new Map(), carteT = (im) => { if (cache.has(im)) return cache.get(im); const [c, g] = toile(960, 600); rondi(g, 0, 0, 960, 600, 26); g.save(); g.clip(); const k = Math.max(960 / im.width, 600 / im.height); g.drawImage(im, 0, 0, im.width * k, im.height * k); g.restore(); const tt = tex(c); cache.set(im, tt); return tt; };
    for (let c = 0; c < 8; c++) for (let r = 0; r < 6; r++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.625), new THREE.MeshBasicMaterial({ map: carteT(reals[(c * 3 + r * 5) % reals.length].img), transparent: true, depthWrite: false, toneMapped: false })); m.userData = { c, r }; mur.add(m); murCartes.push(m); }
    mur.position.set(0, 1.6, -7.5); mur.rotation.set(-0.55, 0, 0.32); mur.scale.setScalar(1.25);
  }

  // Ombre au sol, halo de fond
  const [cO, gO] = toile(512, 256); gO.filter = "blur(30px)"; gO.fillStyle = "rgba(0,0,0,.9)"; gO.beginPath(); gO.ellipse(256, 128, 190, 60, 0, 0, Math.PI * 2); gO.fill();
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: tex(cO), transparent: true, depthWrite: false })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.001; scene.add(ombre);
  const [cH, gH] = toile(512, 512); { const r = gH.createRadialGradient(256, 256, 0, 256, 256, 256); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); gH.fillStyle = r; gH.fillRect(0, 0, 512, 512); }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ map: tex(cH), color: C.lueur, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })); halo.position.set(0, 1.5, -9); scene.add(halo);

  // Les frappes : l'instant de chaque lettre
  const frappes = [...X.idee].map((ch, i) => [T.tape + (i / X.idee.length) * (T.entree - 0.35 - T.tape), ch]);
  const centreEcran = new THREE.Vector3();

  function poser(t) {
    dessinerEcran(t); if (t > T.tel - 0.2) dessinerTel(t);
    // Capot qui s'ouvre, écran qui s'allume
    charniere.rotation.x = mix(Math.PI / 2 - 0.02, -0.26, douce(seg(t, T.ouvre, T.ouvre + 1.5)));
    const kAl = sortie(seg(t, T.ouvre + 1.2, T.ouvre + 1.9)); ecranMat.color.setScalar(kAl); lueurEcran.intensity = kAl * 2.2;
    // Touches : celle qui vient d'être frappée s'enfonce et s'allume un instant
    touches.forEach((m) => { m.material = toucheMat; m.position.y = 0.118; });
    for (const [t0, ch] of frappes) { const d = t - t0; if (d >= 0 && d < 0.16) { const m = ch === " " ? touches.get(" ") : toucheDe(ch); m.material = toucheOn; m.position.y = 0.118 - 0.016 * Math.sin((d / 0.16) * Math.PI); } }
    { const d = t - T.entree; if (d >= 0 && d < 0.45) { entree.material = toucheOn; entree.position.y = 0.118 - 0.02 * Math.sin(Math.min(1, d / 0.3) * Math.PI); } }
    // Les blocs sortent de l'écran et flottent ; ils repartent quand le téléphone arrive
    ecran.getWorldPosition(centreEcran);
    blocs.forEach((m, i) => {
      const k = douce(seg(t, T.sort + i * 0.35, T.sort + 1.3 + i * 0.35)), kr = reals.length ? douce(seg(t, T.mur - 0.5 + i * 0.12, T.mur + 0.5 + i * 0.12)) : douce(seg(t, T.tel + 0.2 + i * 0.1, T.tel + 1.2 + i * 0.1));
      m.visible = k > 0 && kr < 1;
      const c = CIBLES[i], dep = [centreEcran.x, centreEcran.y + (0.4 - i * 0.4), centreEcran.z + 0.02];
      const p = vec(dep, [c[0], c[1] + Math.sin(t * 1.1 + i) * 0.06, c[2]], k);
      m.position.set(...vec(p, reals.length ? [c[0] * 1.6, c[1] + 0.6, -7.5] : [c[0] * 2.4, c[1] + 1.2, c[2] - 2], kr));
      m.rotation.set(mix(-0.26, 0.05, k), mix(0, c[3], k) + Math.sin(t * 0.7 + i) * 0.03, 0);
      m.scale.setScalar(mix(0.55, 1, k)); m.material.opacity = Math.min(1, k * 3) * (1 - kr);
    });
    // Le mur : il monte derrière quand les blocs repartent, et s'efface avant le téléphone
    mur.visible = murCartes.length > 0 && t > T.mur - 0.6 && t < T.tel + 0.4;
    if (mur.visible) murCartes.forEach((m) => { const { c, r } = m.userData, sens = c % 2 ? 1 : -1, haut = 6 * 1.9;
      let y = (r - 2.5) * 1.9 + sens * (t - T.mur) * 0.45 + (c % 2) * 0.95; y = ((((y + haut / 2) % haut) + haut) % haut) - haut / 2;
      m.position.set((c - 3.5) * 2.88, y, 0);
      const a = sortie(seg(t, T.mur - 0.6 + (c + r) * 0.03, T.mur + 0.4 + (c + r) * 0.03)) * (1 - seg(t, T.tel - 0.5, T.tel + 0.3)); m.material.opacity = a; m.material.color.setScalar(0.62); });
    // L'ordinateur, puis le téléphone
    const kTel = douce(seg(t, T.tel, T.tel + 1.1)), kTour = douce(seg(t, T.tourne, T.fin + 0.4)), kFin = douce(seg(t, T.fin, T.fin + 1.4));
    ordi.rotation.y = mix(-0.7, 0, douce(seg(t, 0, T.tape))) + kTel * 0.02 + kTour * 0.55 - kFin * 0.2;
    ordi.position.set(mix(0, vertical ? -0.1 : -1.1, kTel) + kTour * (vertical ? 0 : 0.35), vertical ? kTel * 0.9 : 0, mix(0, -0.6, kTel));
    const kM = sortie(seg(t, T.tel, T.tel + 1.0));
    tel.visible = t > T.tel - 0.1;
    tel.position.set(vertical ? 0.55 : mix(2.6, 1.55, kM) - kTour * 0.25, mix(-1.8, 1.05, ressort(seg(t, T.tel, T.tel + 1.0))) - (vertical ? 0.9 : 0), mix(1.2, 0.9, kM));
    tel.rotation.set(mix(0.4, -0.05, kM), mix(-1.2, -0.32, kM) + kTour * 0.5 + Math.sin(t * 0.8) * 0.03, mix(0.25, 0.04, kM));
    // Caméra : large, puis au-dessus du clavier pendant la frappe, sur l'écran pendant la construction, recule pour la suite
    const P = [
      [0, [7.2, 3.0, 7.4], [0, 0.9, 0]],
      [T.tape - 0.4, [2.1, 3.3, 3.6], [0, 0.55, -0.5]],
      [T.entree - 0.3, [1.3, 2.9, 3.0], [0, 0.65, -0.6]],
      [T.construit + 0.6, [0, 1.5, 3.1], [0, 1.15, -1.35]],
      [T.sort - 0.2, [0, 1.62, 2.75], [0, 1.15, -1.35]],
      [T.sort + 1.6, [0.4, 2.3, 9.2], [0, 1.4, 0]],
      [T.mur + 0.8, [0.2, 3.0, 11.5], [0, 1.5, -2]],
      [T.tel - 0.3, [-0.5, 2.8, 11.0], [0, 1.4, -2]],
      [T.tel + 1.0, [-0.6, 2.2, 8.4], [-0.3, 1.1, 0]],
      [T.fin, [-2.2, 2.6, 8.6], [0, 1.1, 0]],
      [DUREE_LANCEMENT, [0, 3.4, 10.5], [0, 1.2, 0]],
    ];
    let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++;
    const k = douce(seg(t, P[i][0], P[i + 1][0]));
    const pos = vec(P[i][1], P[i + 1][1], k), vise = vec(P[i][2], P[i + 1][2], k);
    if (vertical) { pos[2] += 1.8; pos[1] += 0.4; }
    // Petit à-coup sur Entrée
    const choc = Math.sin(seg(t, T.entree, T.entree + 0.3) * Math.PI) * 0.08;
    cam.position.set(pos[0], pos[1] - choc, pos[2] - choc * 2); cam.lookAt(...vise);
    const kT = seg(t, T.tourne, T.tourne + 2.2); trait.intensity = Math.sin(kT * Math.PI) * 260; trait.position.set(mix(-8, 8, kT), 6, 6); trait.target.position.set(mix(-2, 2, kT), 1, 0);
    halo.material.opacity = 0.32 + 0.14 * Math.sin(t * 0.6); ombre.position.x = ordi.position.x;
  }

  // ——— Typographie ———
  const sortieC = document.createElement("canvas"); sortieC.width = W; sortieC.height = H; const ctx = sortieC.getContext("2d");
  const U = Math.min(W, H) / 1080, police = (p, s) => `${p} ${Math.round(s * U)}px ${F}`;
  function mots(txt, x, y, taille, t0, t, { poids = 700, couleur = "#fff", centre = false, pas = 0.08, accent = "", fin = null } = {}) {
    const ms = txt.split(" "); ctx.font = police(poids, taille); const esp = ctx.measureText(" ").width;
    const larg = ms.reduce((a, m) => a + ctx.measureText(m).width, 0) + esp * (ms.length - 1); let cx = centre ? x - larg / 2 : x;
    ms.forEach((m, i) => { const k = sortie(seg(t, t0 + i * pas, t0 + i * pas + 0.5)); const wm = ctx.measureText(m).width; if (k > 0) {
      let a = k, dy = (1 - k) * taille * U * 0.4, fl = (1 - k) * 12; if (fin != null) { const s = seg(t, fin, fin + 0.35); a *= 1 - s; fl += s * 10; }
      ctx.save(); ctx.globalAlpha = a; if (fl > 0.3) ctx.filter = `blur(${fl * U}px)`; ctx.fillStyle = accent && m.replace(/[.,!]/g, "") === accent.replace(/[.,!]/g, "") ? C.accent : couleur; ctx.fillText(m, cx, y + dy); ctx.restore(); }
      cx += wm + esp; });
  }
  function typo(t) {
    const g = vertical ? W * 0.08 : W * 0.07, haut = vertical ? H * 0.12 : H * 0.15;
    if (t > 0.6 && t < T.tape + 0.6) mots(X.debut, g, haut, vertical ? 76 : 72, 0.7, t, { accent: "idée", fin: T.tape + 0.1 });
    if (t > T.construit && t < T.defile + 2.4) {
      // En bas de l'image, sur un bandeau sombre : la caméra est alors sur l'écran
      const kb = seg(t, T.construit, T.construit + 0.4) * (1 - seg(t, T.defile + 1.9, T.defile + 2.3)), y0 = H * (vertical ? 0.8 : 0.74);
      const gr = ctx.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, "rgba(5,8,15,0)"); gr.addColorStop(0.45, `rgba(5,8,15,${0.85 * kb})`); gr.addColorStop(1, `rgba(5,8,15,${0.92 * kb})`); ctx.fillStyle = gr; ctx.fillRect(0, y0, W, H - y0);
      mots(X.construit, W / 2, H * (vertical ? 0.93 : 0.92), vertical ? 76 : 72, T.construit + 0.1, t, { centre: true, accent: "Bingoo!", fin: T.defile + 1.9 });
    }
    if (t > T.sort + 0.4 && t < (murCartes.length ? T.mur + 0.2 : T.tel + 0.4)) mots(X.vie, W / 2, vertical ? H * 0.1 : H * 0.14, vertical ? 92 : 96, T.sort + 0.6, t, { poids: 800, centre: true, accent: "vie", fin: murCartes.length ? T.mur - 0.3 : T.tel });
    if (murCartes.length && t > T.mur + 0.6 && t < T.tel + 0.2) {
      const k = sortie(seg(t, T.mur + 0.6, T.mur + 1.1)) * (1 - seg(t, T.tel - 0.6, T.tel - 0.1));
      const gv = ctx.createLinearGradient(0, 0, 0, H * 0.5); gv.addColorStop(0, `rgba(5,8,15,${0.85 * k})`); gv.addColorStop(1, "rgba(5,8,15,0)"); ctx.fillStyle = gv; ctx.fillRect(0, 0, W, H * 0.5);
      ctx.save(); ctx.globalAlpha = k; ctx.font = police(600, vertical ? 40 : 34); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.textAlign = "center"; ctx.fillText(X.murHaut, W / 2, H * (vertical ? 0.1 : 0.12)); ctx.restore();
      mots(X.murGrand, W / 2, H * (vertical ? 0.1 : 0.12) + (vertical ? 120 : 130) * U, vertical ? 104 : 140, T.mur + 0.8, t, { poids: 800, centre: true, accent: "Bingoo!", fin: T.tel - 0.6 });
    }
    if (t > T.tel + 0.6 && t < T.tourne + 0.6) {
      mots(X.duo[0], g, haut, vertical ? 66 : 62, T.tel + 0.7, t, { fin: T.tourne + 0.1 });
      mots(X.duo[1], g, haut + (vertical ? 80 : 76) * U, vertical ? 66 : 62, T.tel + 1.05, t, { couleur: "rgba(255,255,255,.55)", accent: "téléphone", fin: T.tourne + 0.2 });
    }
    if (t > T.tourne + 0.4 && t < T.fin + 0.5) {
      const k = ressort(seg(t, T.tourne + 0.4, T.tourne + 1.0)), a = seg(t, T.tourne + 0.4, T.tourne + 0.6) * (1 - seg(t, T.fin, T.fin + 0.4));
      ctx.save(); ctx.globalAlpha = a; ctx.font = police(800, (vertical ? 150 : 190) * mix(1.15, 1, k)); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText(X.grand, W / 2, H * 0.2); ctx.restore();
    }
    if (t > T.fin + 0.6) {
      const k = ressort(seg(t, T.fin + 0.6, T.fin + 1.3)), a = seg(t, T.fin + 0.6, T.fin + 0.9);
      ctx.save(); ctx.fillStyle = `rgba(5,8,15,${0.55 * a})`; ctx.fillRect(0, 0, W, H); ctx.restore();
      if (o.logo) { const lh = (vertical ? 210 : 190) * U * k, lw = lh * (o.logo.width / o.logo.height); ctx.save(); ctx.globalAlpha = a; ctx.drawImage(o.logo, W / 2 - lw / 2, H * 0.3 - lh / 2, lw, lh); ctx.restore(); }
      mots(X.fin, W / 2, H * 0.5, vertical ? 100 : 108, T.fin + 0.9, t, { poids: 800, centre: true, accent: "vie" });
      const ka = sortie(seg(t, T.fin + 1.6, T.fin + 2.1)); if (ka > 0) { ctx.save(); ctx.globalAlpha = ka; ctx.font = police(700, vertical ? 40 : 34); const tw = ctx.measureText(X.adresse).width, pw = tw + 70 * U, ph = 72 * U, yy = H * 0.58;
        ctx.fillStyle = C.accent; rondi(ctx, W / 2 - pw / 2, yy + (1 - ka) * 16 * U, pw, ph, ph / 2); ctx.fill(); ctx.fillStyle = C.fond; ctx.textAlign = "center"; ctx.fillText(X.adresse, W / 2, yy + ph * 0.66 + (1 - ka) * 16 * U); ctx.restore(); }
    }
  }
  function vignette() { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.6)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function dessinerA(t, fps = 30, apercu = false) {
    const n = apercu ? 1 : 4;
    for (let k = 0; k < n; k++) { poser(clamp(t + (n > 1 ? (k / (n - 1) - 0.5) * (0.8 / fps) : 0), 0, DUREE_LANCEMENT - 0.001)); rendu.render(scene, cam); ctx.globalAlpha = 1 / (k + 1); ctx.drawImage(gl, 0, 0); }
    ctx.globalAlpha = 1; ctx.filter = "none"; ctx.textAlign = "left"; vignette(); typo(t);
    const n0 = 1 - seg(t, 0, 0.5), n1 = seg(t, DUREE_LANCEMENT - 0.5, DUREE_LANCEMENT); if (n0 + n1 > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.max(n0, n1)})`; ctx.fillRect(0, 0, W, H); }
    return sortieC;
  }
  return { canvas: sortieC, dessinerA, duree: DUREE_LANCEMENT, liberer: () => { rendu.dispose(); pm.dispose(); tEcran.dispose(); tTel.dispose(); } };
}
