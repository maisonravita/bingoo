// Les vidéos depuis le chat de l'atelier, sans IA : créer une vidéo (recette de l'allure, ou montage complet d'un modèle de la
// galerie), et la retoucher scène par scène (textes, durées, ordre, format, musique, transitions, couleurs et logo).
// Rien n'est enregistré ici : on rend le nouveau scénario (la « timeline »), le serveur le vérifie et en fait une nouvelle version.
import { MODELES_MOTION } from "./galerieVideo.js";

// Mêmes durées et mêmes bornes que le lecteur (src/lib/motion.js)
const DUREES = { telephone: 3.8, personnage: 3.8, image: 3.2, ecran_vitre: 3.2, ecran_zoom: 3.4, ecran_cascade: 3.2, ecran_defile: 3.4, ecran_split: 3, ecran_mur: 3, ecran_curseur: 3.4, ecran_telephone: 3.2, impact: 1.4, liste: 3.2, choix: 3, rature: 2.8, mots: 2.6, objet: 3.2, pilules: 3.2, compteur: 2.8, barres: 3, pastille: 1.8, cartes: 2.8, aplat: 2.2, logo: 3 };
export const MIN_SCENE = 0.8, MAX_SCENE = 5;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dureeScene = (s) => clamp(Number(s?.duree) || DUREES[s?.type] || 2.6, MIN_SCENE, MAX_SCENE);
export const dureeTotale = (sc) => +(sc?.scenes ?? []).reduce((a, s) => a + dureeScene(s), 0).toFixed(3);
const r2 = (x) => Math.round(x * 100) / 100;
const s1 = (x) => (Number.isInteger(x) ? String(x) : String(r2(x)).replace(".", ","));
const FORMATS = { vertical: "vertical (9:16)", carre: "carré (1:1)", paysage: "paysage (16:9)" };
const RANGS = { premiere: 1, premier: 1, "1re": 1, "1ere": 1, deuxieme: 2, seconde: 2, second: 2, "2e": 2, troisieme: 3, "3e": 3, quatrieme: 4, "4e": 4, cinquieme: 5, "5e": 5, sixieme: 6, "6e": 6, septieme: 7, "7e": 7, huitieme: 8, "8e": 8 };
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, soixante: 60 };
const nombreDe = (x) => (x == null ? null : /^\d+([.,]\d+)?$/.test(x) ? Number(String(x).replace(",", ".")) : NOMBRES[x] ?? null);
const cite = (brut) => [...String(brut).matchAll(/[«“"]\s*([^»”"]+?)\s*[»”"]/g)].map((m) => m[1]);
const sansAcc = (x) => String(x ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Le texte principal d'une scène (ce que l'on voit en grand) */
const texteDe = (s) => String(s?.texte ?? (s?.items ?? []).map((x) => (typeof x === "string" ? x : x?.texte)).filter(Boolean).join(" · ") ?? "");
const premiereTexte = (sc) => (sc.scenes ?? []).findIndex((s) => String(s?.texte ?? "").trim().length > 0);
const copie = (x) => JSON.parse(JSON.stringify(x));
const decrireScene = (s, i) => `scène ${i + 1} (${s.type}${texteDe(s) ? ` « ${texteDe(s).slice(0, 40)} »` : ""}, ${s1(dureeScene(s))} s)`;

/** Les durées des scènes ajustées pour une durée totale exacte. Les scènes de `fixes` gardent la leur ; les autres
 *  s'allongent ou raccourcissent ensemble, sans passer sous 0,8 s ni au-dessus de 5 s. null si c'est impossible. */
export function fixerDuree(scenes, total, fixes = new Set()) {
  const L = scenes.map((s) => dureeScene(s)), libres = L.map((_, i) => i).filter((i) => !fixes.has(i));
  const reste = total - [...fixes].reduce((a, i) => a + L[i], 0);
  if (!libres.length || reste < libres.length * MIN_SCENE - 1e-9 || reste > libres.length * MAX_SCENE + 1e-9) return null;
  // Mise à l'échelle, puis on bloque les scènes qui touchent une borne et on répartit le reste sur les autres
  const D = [...L]; let ouvertes = [...libres];
  for (let k = 0; k < 12 && ouvertes.length; k++) {
    const dispo = reste - libres.filter((i) => !ouvertes.includes(i)).reduce((a, i) => a + D[i], 0);
    const somme = ouvertes.reduce((a, i) => a + L[i], 0);
    let bloque = false;
    for (const i of ouvertes) { D[i] = L[i] * dispo / somme; if (D[i] < MIN_SCENE) { D[i] = MIN_SCENE; bloque = true; } else if (D[i] > MAX_SCENE) { D[i] = MAX_SCENE; bloque = true; } }
    if (!bloque) break;
    ouvertes = ouvertes.filter((i) => D[i] > MIN_SCENE && D[i] < MAX_SCENE);
  }
  // Arrondi au centième, l'écart d'arrondi va à la plus longue scène libre : la somme tombe pile
  for (const i of libres) D[i] = r2(D[i]);
  const ecart = r2(total - D.reduce((a, x) => a + x, 0)); const j = [...libres].sort((a, b) => D[b] - D[a])[0]; D[j] = r2(D[j] + ecart);
  if (D.some((x) => x < MIN_SCENE - 1e-9 || x > MAX_SCENE + 1e-9)) return null;
  return scenes.map((s, i) => ({ ...s, duree: D[i] }));
}

/** Des versions plus courtes d'une accroche, sans inventer de mots : on retire, on ne réécrit pas */
export function accrochesPlusCourtes(t, accent = "") {
  const T = String(t ?? "").trim(); if (!T) return [];
  const fin = /[?!.]$/.test(T) ? T.slice(-1) : "";
  const mots = T.replace(/[?!.]$/, "").split(/\s+/);
  const ouverture = /^(encore|toujours|vraiment|tellement|aussi|alors|et|mais|enfin|bref|oui|non)$/i;
  const V = [];
  if (mots.length > 2 && ouverture.test(mots[0])) V.push(mots.slice(1).join(" ").replace(/^./, (c) => c.toUpperCase()) + fin);
  // Sans son complément (« On s'occupe de vous » → « On s'occupe »)
  const prep = mots.map((m, i) => (i >= 2 && /^(de|du|des|pour|avec|a|à|dans|chez|sur|en)$/i.test(m) ? i : -1)).filter((i) => i > 0).pop();
  if (prep) V.push(mots.slice(0, prep).join(" ").replace(/[,;:]$/, "") + (fin === "?" ? " ?" : fin || "."));
  if (accent && sansAcc(T).includes(sansAcc(accent)) && accent.split(/\s+/).length < mots.length && accent.replace(/[^\p{L}]/gu, "").length >= 6) V.push(accent.replace(/^./, (c) => c.toUpperCase()) + (fin === "?" ? " ?" : fin || "."));
  if (mots.length > 5) V.push(mots.slice(0, 4).join(" ").replace(/[,;:]$/, "") + (fin === "?" ? " ?" : "…"));
  return [...new Set(V)].filter((x) => x.length < T.length && x.replace(/[^\p{L}]/gu, "").length >= 3).slice(0, 3);
}

// Ce qui, dans une phrase, désigne la vidéo (et pas le site)
export const PARLE_VIDEO = /\b(video|videos|pub|story|stories|reel|motion|montage|scenes?|transitions?|mp4|webm|export|exporter|compteur|musique|format carre|en carre|feed instagram|timeline|accroche du debut)\b/;
const CREER2 = /\b(fais|faire|cree|creer|fabrique|genere|realise|monte|prepare)(-moi)?\s+(?:[a-z']+\s+){0,3}(une|un|ma|la)\s+(nouvelle\s+|autre\s+|petite\s+)?(video|pub|story|montage|reel|clip)\b|^(une|un|ma|nouvelle) (nouvelle |petite )?(video|pub|story|montage|reel|clip)\b/;
const CREER = /^(fais|fait|cree|fabrique|genere|lance|realise|monte|prepare|reproduis|refais|je veux|je voudrais|il me faut|j'aimerais|tu peux|peux-tu|tu pourrais)\b.*\b(video|videos|pub|story|montage|reel|clip|galerie)\b/;

function galerieDe(d) {
  return MODELES_MOTION.find((m) => m.genre !== "site" && new RegExp(`\\b${sansAcc(m.nom)}\\b`).test(d)) ?? null;
}

/** Ce que veut dire une phrase sur les vidéos. ctx.faits.videos : les vidéos de l'espace (la plus récente d'abord) ;
 *  ctx.site : { nom, couleur, logo } du projet ouvert ; ctx.videoMemo : la demande vidéo précédente et la question en attente. */
export function comprendreVideo(d, brut, ctx = {}) {
  const memo = ctx.videoMemo ?? {}, v0 = ctx.faits?.videos?.[0] ?? null, site = ctx.site ?? {};
  const dq = d.replace(/[«“"][^»”"]*[»”"]/g, " ");
  const enSuite = ctx.sujet === "video" && !/\b(bouton|page|section|partie|formulaire|menu du site|titre du site)\b/.test(dq);
  if (!PARLE_VIDEO.test(dq) && !enSuite && !memo.attente) return null;
  const garde = (x, extra = {}) => ({ sujet: "video", videoMemo: { derniere: x.derniere ?? memo.derniere ?? null, attente: x.attente ?? null, ...extra }, ...x });

  // ── « Annule » juste après une retouche de vidéo : la version d'avant revient (comme nouvelle version)
  if (ctx.sujet === "video" && /^(annule|defais|reviens en arriere|remets comme avant)\b/.test(d) && memo.avant && v0) {
    const b = ctx.faits?.videos?.find((x) => x.id === memo.avant);
    if (b) return { sujet: "video", videoMemo: { derniere: null, attente: null, avant: v0.id }, intention: "annuler", video: { action: "modifier", video_id: v0.id, script: copie(b.script), format: b.format }, faits: ["la vidéo est revenue à la version d'avant"] };
  }
  // ── Une réponse à la question posée juste avant
  if (memo.attente?.quoi === "compteur") {
    const n = (brut.match(/(\d[\d  .]*\d|\d)/) ?? [])[1];
    if (n) return modifier(v0, `compteur ${n}`, (sc) => ajouterCompteur(sc, n.trim(), memo.attente.legende), memo, site);
    if (!/^(non|annule|laisse)/.test(d)) return garde({ question: "Il me faut le nombre exact (je n'invente pas de chiffre) : combien de clients ?", choix: [{ label: "Écrire le nombre", remplir: "" }], attente: memo.attente });
    return garde({ reponse: "D'accord, pas de compteur.", attente: null });
  }
  if (memo.attente?.quoi === "galerie") {
    const m = galerieDe(d) ?? MODELES_MOTION.find((x) => x.f === brut.trim());
    if (m) return creerDepuis(m, site, memo, brut);
  }

  // ── Les questions : l'export, le MP4, les crédits
  const question = /\?\s*$/.test(brut) || /^(pourquoi|est-ce|comment|j'ai perdu|je dois)\b/.test(d);
  if (question && /\b(mp4|export|exporte|telecharg)\w*\b/.test(d) && /\b(coupe|coupee|depasse|tronque|mange)\b/.test(d)) return garde({ ...diagnosticCoupe(v0, ctx), intention: "question" });
  if (question && /\b(export|exporte|telecharg)\w*\b/.test(d) && /\b(plante|echoue|rate|bloque|crash|recommencer|perdu)\w*\b/.test(d)) return garde({ ...repriseExport(v0, ctx), intention: "question" });
  if (question && /\bcredits?\b/.test(d) && /\b(video|echoue|rate|plante|perdu)\b/.test(d)) return garde({ ...creditsVideo(ctx), intention: "question" });

  // ── Créer une vidéo
  const g = galerieDe(d);
  if (/\b(cette|celle|la meme) video de la galerie\b|\bvideo de la galerie\b|\breproduis\b.*\b(galerie|modele)\b/.test(d) && !g) {
    const L = MODELES_MOTION.filter((m) => m.genre !== "site");
    return garde({ question: "Laquelle ? Seules Atelio et Trame ont leur montage complet (mêmes scènes, durées, police et transitions) ; pour les autres, je reprends l'allure et j'écris les scènes pour ton activité.", choix: [...L.filter((m) => m.genre === "script"), ...L.filter((m) => m.genre === "style").slice(0, 6)].map((m) => ({ label: `${m.nom}${m.genre === "script" ? " (montage complet)" : " (allure)"}`, texte: m.nom })), attente: { quoi: "galerie" }, intention: "action" });
  }
  if (g && (/\b(meme|pareil|reproduis|refais|comme|facon|style)\b/.test(d) || /\b(le|son|ce) (montage|modele|allure|style) (d'|de |du )/.test(d))) return creerDepuis(g, site, memo, brut);
  const creation = (CREER.test(d) || CREER2.test(d)) && !/\b(pareil|plus court|termine|accroche|scene)\b/.test(dq);
  // « Je veux dix secondes pile pour une story » avec une vidéo déjà là : c'est une retouche, pas une nouvelle vidéo
  if (creation && !(v0 && !/\b(une|nouvelle|autre|un) (nouvelle |autre )?(video|pub|montage|clip|reel)\b/.test(d))) return creerSimple(d, brut, ctx, memo);

  // ── Retoucher la vidéo en cours
  if (!v0 && !/\b(video|videos|pub|story|stories|reel|montage|mp4|scenes?|transitions?|motion)\b/.test(dq)) return null;
  if (!v0) return garde({ reponse: "Tu n'as pas encore de vidéo à retoucher. Décris celle que tu veux (« fais une pub verticale pour… ») et je la crée.", intention: "question" });
  if (/^(retouche|modifie|change|ameliore)\b.*\bvideo\b/.test(d) && d.split(" ").length <= 6) {
    const sc = v0.script ?? {};
    return garde({ reponse: `Ta vidéo « ${sc.nom ?? "sans nom"} » : ${(sc.scenes ?? []).length} scènes, ${s1(dureeTotale(sc))} s, format ${FORMATS[v0.format] ?? v0.format}. Dis-moi quoi changer : un texte (« écris … sur la scène 3 »), la fin, la durée, le format, la musique, une transition, l'ordre des scènes, les couleurs ou le logo.`, intention: "question" });
  }
  // « Fais pareil, mais… » : la demande précédente est rejouée avec la nouvelle contrainte
  if (/^(fais|fait|refais) (pareil|la meme chose|de meme)\b|^(pareil|idem|meme chose|la meme chose)\b/.test(d) && memo.derniere) {
    const contrainte = d.replace(/^(fais|fait|refais) (pareil|la meme chose|de meme)|^(pareil|idem|meme chose|la meme chose)/, "").replace(/^[\s,]*(mais|et)\s+/, "");
    // La demande précédente est déjà dans la dernière version : on repart de la version d'avant, pour ne pas la faire deux fois
    const base = (memo.avant && ctx.faits?.videos?.find((x) => x.id === memo.avant)) || v0;
    const r = retoucher(base, `${memo.derniere} ; ${contrainte}`, brut, ctx, memo, true);
    return r.rien ? garde({ reponse: "Je n'ai pas compris quoi changer en plus.", intention: "question" }) : r;
  }
  const r = retoucher(v0, d, brut, ctx, memo, false);
  if (r.rien) return PARLE_VIDEO.test(dq) ? garde({ reponse: "Je n'ai pas compris quoi changer dans la vidéo. Je sais : écrire un texte sur une scène, changer la fin, la durée, le format, la musique, les transitions, l'ordre des scènes, ajouter un compteur, les couleurs et le logo.", intention: "question" }) : null;
  return r;
}

function creerDepuis(m, site, memo, brut) {
  const r = { video: { action: "creer", ...(m.genre === "script" ? { modele: m.f } : { look: m.look }), marque: { nom: site.nom || null, couleur: site.couleur || null, logo: site.logo || null }, format: "vertical" },
    faits: [m.genre === "script" ? `vidéo créée sur le montage complet de « ${m.nom} » (mêmes scènes, ordre, durées, police et transitions), avec ${site.nom ? `le nom « ${site.nom} »` : "ton nom"}${site.couleur ? ", ta couleur" : ""}${site.logo ? " et ton logo" : ""}` : `vidéo créée dans l'allure « ${m.nom} » (le montage de ce modèle n'est pas gardé : les scènes sont écrites pour ton activité)`], intention: "action" };
  return { ...r, sujet: "video", videoMemo: { derniere: null, attente: null } };
}

function creerSimple(d, brut, ctx, memo) {
  const site = { ...(ctx.site ?? {}) }, extras = {}, faits = [];
  const format = /\b(carre|1:1|feed)\b/.test(d) ? "carre" : /\b(paysage|horizontal|16:9|youtube)\b/.test(d) ? "paysage" : "vertical";
  // Le prix mis en avant : la phrase exacte qui l'entoure (« le menu à 9 € »)
  const p = brut.match(/(?:(le|la|les|l')\s*)?([\p{L}' -]{2,30}?)\s+(?:à|a|pour|dès|des)\s+(\d+(?:[.,]\d{1,2})?\s?(?:€|euros?)(?:\s?\/\s?\p{L}+)?)/u);
  if (p) { const quoi = `${p[1] ? `${p[1]}${p[1].endsWith("'") ? "" : " "}` : ""}${p[2].trim()}`.replace(/^(mets|met|avec|et)\s+/i, ""); extras.prix = { texte: `${quoi.replace(/^./, (c) => c.toUpperCase())} à`, valeur: p[3].replace(/\s?euros?/, " €").replace(/(\d)€/, "$1 €") }; faits.push(`le prix exact « ${extras.prix.valeur} » a sa propre scène, en grand (« ${extras.prix.texte} ${extras.prix.valeur} »)`); }
  const sec = d.match(/\b(\d+|dix|quinze|vingt|trente)\s*(?:s|sec|secondes?)\b/); if (sec) { extras.duree = nombreDe(sec[1]); faits.push(`durée ${extras.duree} s pile`); }
  if (/\b(pas de|sans) musique\b/.test(d)) { extras.sansMusique = true; faits.push("sans musique"); }
  // Ses vrais écrans : ceux de son SaaS construit par Bingoo! (sinon on le dit, sans fausse capture)
  let app = null;
  if (/\b(vrais? ecrans?|captures?|mon (saas|logiciel|appli|application|outil))\b/.test(d)) {
    const s = ctx.faits?.saas;
    if (!s?.id || !(s.ecrans ?? []).length) return { sujet: "video", videoMemo: { derniere: null, attente: null }, question: "Je ne trouve pas de logiciel construit par Bingoo! dans ton espace, donc pas de vrais écrans à filmer. Tu veux une vidéo sans écrans (texte animé, formes, couleurs, logo) ?", choix: [{ label: "Oui, sans écrans", texte: "fais une vidéo propre sans photos" }], intention: "action" };
    app = s.id; extras.ecrans = s.ecrans.slice(0, 3); site.nomVideo = s.nom; faits.push(`les vrais écrans de « ${s.nom} » sont filmés : ${extras.ecrans.join(", ")}`);
  }
  const sansPhotos = /\b(pas de photos?|sans photos?|j'ai pas de photos?|aucune photo)\b/.test(d);
  if (sansPhotos) faits.push("sans photo : texte animé, formes, couleurs" + (site.logo ? " et ton logo" : ""));
  return { sujet: "video", videoMemo: { derniere: null, attente: null }, intention: "action",
    video: { action: "creer", texte: brut, format, ...(app ? { app_id: app } : {}), extras, marque: { nom: site.nomVideo || site.nom || null, couleur: app ? null : site.couleur || null, logo: site.logo || null } },
    faits: [`vidéo ${FORMATS[format]} créée${site.nomVideo || site.nom ? ` pour « ${site.nomVideo || site.nom} »` : ""}`, ...faits] };
}

function ajouterCompteur(sc, n, legende = "clients") {
  const i = Math.max(0, (sc.scenes ?? []).length - 1); // juste avant la fin
  sc.scenes.splice(i, 0, { type: "compteur", valeur: String(n), suffixe: "", legende: String(legende).slice(0, 30) });
  return `compteur « ${n} ${legende} » ajouté avant la dernière scène`;
}

function modifier(v0, derniere, f, memo, site, extra = {}) {
  if (!v0) return { sujet: "video", reponse: "Tu n'as pas encore de vidéo à retoucher.", intention: "question" };
  const sc = copie(v0.script ?? {}); sc.scenes = sc.scenes ?? [];
  let format = v0.format; const faits = [];
  const res = f(sc, (x) => { format = x; });
  if (res?.rien) return { rien: true };
  if (res && typeof res === "object" && (res.question || res.reponse || res.erreur)) return { sujet: "video", videoMemo: { derniere: memo.derniere ?? null, attente: res.attente ?? null }, ...res, intention: res.intention ?? "action" };
  faits.push(...[].concat(res).filter(Boolean));
  // Une durée totale imposée (« toujours 20 secondes ») tient après chaque retouche
  if (sc.duree_cible && Math.abs(dureeTotale(sc) - sc.duree_cible) > 0.009) {
    const fixes = new Set(sc.scenes.map((s, i) => (s._fixe ? i : -1)).filter((i) => i >= 0));
    const n = fixerDuree(sc.scenes, sc.duree_cible, fixes);
    if (!n) return { sujet: "video", erreur: `La vidéo doit durer ${s1(sc.duree_cible)} s, mais avec ce changement les autres scènes passeraient sous 0,8 s : je n'ai rien changé.`, intention: "action" };
    sc.scenes = n; faits.push(`durée totale gardée à ${s1(sc.duree_cible)} s (les autres scènes ajustées, aucune sous 0,8 s)`);
  }
  sc.scenes = sc.scenes.map(({ _fixe, ...s }) => s);
  return { sujet: "video", videoMemo: { derniere, attente: null, avant: v0.id }, intention: "action", video: { action: "modifier", video_id: v0.id, script: sc, format }, faits, ...extra };
}

function retoucher(v0, d, brut, ctx, memo, pareil) {
  const site = ctx.site ?? {}, cites = cite(brut);
  return modifier(v0, d, (sc, setFormat) => {
    const faits = [], S = sc.scenes;
    const parts = pareil ? d.split(" ; ") : [d];
    for (const p of parts) {
      // Couleurs et logo du site
      if (/\b(couleurs?|palette)\b.*\b(site|projet|marque)\b|\baux couleurs\b/.test(p)) {
        if (!site.couleur) return { reponse: "Je ne trouve pas la couleur de ton site.", intention: "question" };
        sc.couleur = site.couleur; faits.push(`couleur de la vidéo : celle du site (${site.couleur})`);
      }
      if (/\blogo\b/.test(p) && /\b(aussi|ajoute|mets|tu l'as|le logo|mon logo)\b/.test(p) && !/\b(seconde|plus long|plus longtemps|reste|garde)\b/.test(p)) {
        if (!site.logo) return { reponse: "Je ne trouve pas de logo dans ton espace : ajoute-le dans « Style et coordonnées » (ou l'onglet Vidéos), il entrera dans la vidéo.", intention: "question" };
        sc.logo = site.logo; faits.push("ton logo est dans la vidéo (en petit en haut, en grand à la fin)");
      }
      // Musique
      if (/\b(pas de|sans|enleve|retire|coupe|supprime) (la )?musique\b|\bsilencieu/.test(p)) { sc.musique = "aucune"; faits.push("musique retirée (les animations restent ; l'export sera silencieux)"); }
      else if (/\b(remets|ajoute|avec) (la |de la )?musique\b/.test(p)) { delete sc.musique; faits.push("musique remise"); }
      // Format
      const fmt = /\b(carre|1:1|feed instagram)\b/.test(p) ? "carre" : /\b(vertical|9:16|story|stories|reel)\b/.test(p) && /\b(passe|mets|en|format)\b/.test(p) && !/\bsecondes?\b/.test(p) ? "vertical" : /\b(paysage|horizontal|16:9)\b/.test(p) ? "paysage" : null;
      if (fmt) { setFormat(fmt); faits.push(`format ${FORMATS[fmt]} : la même vidéo est recomposée pour cet écran`); }
      // Termine par « … »
      if (/\b(termine|finis|fini|finir|terminer|fin)\b/.test(p) && cites.length) {
        const der = S[S.length - 1];
        if (der?.type === "logo") { der.texte = cites[0]; faits.push(`dernière scène : « ${cites[0]} »`); }
        else { S.push({ type: "logo", texte: cites[0] }); faits.push(`nouvelle dernière scène : « ${cites[0]} »`); }
      }
      // Un texte sur une scène précise
      const rang = p.match(/\b(?:sur |dans |a )?la (premiere|1re|1ere|deuxieme|seconde|2e|troisieme|3e|quatrieme|4e|cinquieme|5e|sixieme|6e|septieme|7e|huitieme|8e|derniere) scene\b|\bscene (\d+)\b/);
      if (rang && cites.length && /\b(ecris|mets|remplace|change|texte|dire|dise|affiche|doit)\b/.test(p)) {
        const k = rang[1] === "derniere" ? S.length - 1 : (RANGS[rang[1]] ?? Number(rang[2])) - 1, s = S[k];
        if (!s) return { erreur: `La vidéo n'a que ${S.length} scènes.` };
        const autres = [s.avant && ["avant", s.avant], (s.items ?? []).length && ["items", texteDe({ items: s.items })]].filter(Boolean);
        if (autres.length && !/\b(petit|grand|principal|liste)\b/.test(p)) return { question: `La scène ${k + 1} a plusieurs textes. Lequel remplacer par « ${cites[0]} » ?`, choix: [{ label: `Le texte principal « ${String(s.texte ?? "").slice(0, 40)} »`, texte: `écris « ${cites[0]} » sur la scène ${k + 1}, texte principal` }, ...autres.map(([c, t]) => ({ label: `${c === "avant" ? "Le petit texte" : "La liste"} « ${String(t).slice(0, 40)} »`, texte: `écris « ${cites[0]} » sur la scène ${k + 1}, ${c === "avant" ? "petit texte" : "liste"}` }))] };
        if (/\bpetit texte\b/.test(p)) s.avant = cites[0]; else if (/\bliste\b/.test(p)) s.items = [{ texte: cites[0] }]; else s.texte = cites[0];
        if (s.accent && !sansAcc(cites[0]).includes(sansAcc(s.accent))) delete s.accent;
        faits.push(`scène ${k + 1} (${s.type}) : « ${cites[0]} »`);
      }
      // L'accroche (le premier texte)
      if (/\baccroche\b|\bpremiere phrase\b|\bdebut\b/.test(p)) {
        const k = premiereTexte(sc), s = S[k];
        if (s && cites.length && /\b(remplace|mets|ecris|par)\b/.test(p)) { s.texte = cites[0]; if (s.accent && !sansAcc(cites[0]).includes(sansAcc(s.accent))) delete s.accent; faits.push(`accroche (scène ${k + 1}) : « ${cites[0]} »`); }
        else if (s && /\b(court|courte|longue|long|raccourci)\w*\b/.test(p)) {
          const V = accrochesPlusCourtes(s.texte, s.accent);
          if (!V.length) return { reponse: `L'accroche « ${s.texte} » est déjà courte : je ne peux pas l'écourter sans changer son sens. Écris celle que tu veux (« remplace l'accroche par « … » »).`, intention: "question" };
          return { question: `L'accroche actuelle (scène ${k + 1}, ${s1(dureeScene(s))} s) : « ${s.texte} ». Plus court :`, choix: [...V.map((x) => ({ label: x, texte: `remplace l'accroche par « ${x} »` })), { label: "J'écris la mienne", remplir: "remplace l'accroche par « " }] };
        }
      }
      // Le logo plus longtemps à la fin
      const plus = p.match(/\blogo\b.*\b(\d+(?:[.,]\d+)?|une|deux) secondes? de plus\b|\blogo\b.*\b(plus longtemps|plus long)\b/);
      if (plus) {
        const k = S.map((s) => s.type).lastIndexOf("logo"); if (k < 0) return { erreur: "La vidéo n'a pas de scène de logo à la fin." };
        const ajout = nombreDe(plus[1]) ?? 1, avant = dureeScene(S[k]), apres = Math.min(MAX_SCENE, r2(avant + ajout));
        S[k] = { ...S[k], duree: apres, _fixe: true }; sc.durees_fixes = true;
        faits.push(`logo de fin : ${s1(avant)} s → ${s1(apres)} s${apres < avant + ajout ? " (5 s au plus par scène)" : ""}`);
        if (!sc.duree_cible && parts.length === 1) faits.push(`durée totale : ${s1(dureeTotale({ scenes: S }) - (apres - avant))} s → ${s1(dureeTotale({ scenes: S }))} s`);
      }
      // La durée totale
      const dur = p.match(/\b(\d+(?:[.,]\d+)?|dix|quinze|vingt|trente)\s*(?:s|sec|secondes?)\b/);
      if (dur && /\b(pile|dure|durer|fasse|duree|pour une story|exactement|toujours|au total)\b/.test(p) && !plus) {
        const N = nombreDe(dur[1]);
        const fixes = new Set(S.map((s, i) => (s._fixe ? i : -1)).filter((i) => i >= 0));
        const n = fixerDuree(S, N, fixes);
        if (!n) { const mn = r2(S.length * MIN_SCENE), mx = r2(S.length * MAX_SCENE); return { reponse: `${N} s n'est pas possible avec ${S.length} scènes : entre ${s1(mn)} s et ${s1(mx)} s (chaque scène dure de 0,8 à 5 s). Je n'ai rien changé.`, intention: "question" }; }
        S.splice(0, S.length, ...n); sc.durees_fixes = true;
        if (/\b(toujours|rester|reste|garde|en permanence|quoi qu.il arrive)\b/.test(p)) sc.duree_cible = N; else delete sc.duree_cible;
        faits.push(`durée totale : ${s1(N)} s pile${sc.duree_cible ? " (gardée à chaque retouche)" : ""} ; ${S.map((s, i) => `scène ${i + 1} ${s1(s.duree)} s`).join(", ")}`);
      }
      // L'ordre des scènes
      const ech = p.match(/\b(?:change|intervertis|inverse|echange|permute)\w*\b.*\b(?:deux premieres scenes|scenes? 1 et 2|premiere et (?:la )?deuxieme scenes?)\b/) ? [0, 1] : (() => { const m = p.match(/\b(?:intervertis|inverse|echange|permute|change)\w*\b.*\bscenes? (\d+) et (?:la )?(?:scene )?(\d+)\b/); return m ? [Number(m[1]) - 1, Number(m[2]) - 1] : null; })();
      if (ech) {
        const [a, b] = ech; if (!S[a] || !S[b]) return { erreur: `La vidéo n'a que ${S.length} scènes.` };
        [S[a], S[b]] = [S[b], S[a]];
        faits.push(`scènes ${a + 1} et ${b + 1} échangées ; la musique démarre toujours à 0 s (sa piste ne bouge pas)`);
      }
      // Les transitions
      if (/\bfondu\b/.test(p)) {
        const avant = S.filter((s) => s.transition && s.transition !== "fondu").length;
        S.forEach((s) => { s.transition = "fondu"; }); sc.transition = "fondu";
        faits.push(`transitions en fondu enchaîné sur les ${S.length} scènes${avant ? ` (${avant} transition${avant > 1 ? "s" : ""} « vague » remplacée${avant > 1 ? "s" : ""})` : " (les coupes sèches et éclairs remplacés)"}`);
      }
      // Un compteur
      if (/\bcompteur\b/.test(p)) {
        const n = (brut.match(/(\d[\d  .]*\d|\d)\s*(clients?|commandes?|avis|ans|repas)?/) ?? []);
        const legende = (p.match(/\bnombre de (\w+)/) ?? [])[1] ?? n[2] ?? "clients";
        if (!n[1]) return { question: `Combien de ${legende} ? Je mets le chiffre exact que tu me donnes, je n'en invente pas.`, choix: [{ label: "Écrire le nombre", remplir: "" }], attente: { quoi: "compteur", legende } };
        faits.push(ajouterCompteur(sc, n[1].trim(), legende));
      }
    }
    if (!faits.length) return { rien: true };
    return faits;
  }, memo, site);
}

// ── Réponses aux questions, à partir de ce qui est enregistré
function diagnosticCoupe(v0, ctx) {
  if (!v0) return { reponse: "Je ne trouve pas de vidéo dans ton espace." };
  const sc = v0.script ?? {}, dims = { vertical: "1080×1920", carre: "1080×1080", paysage: "1920×1080" }[v0.format] ?? "?";
  const longs = (sc.scenes ?? []).map((s, i) => [i, texteDe(s)]).filter(([, t]) => t.length > 0).sort((a, b) => b[1].length - a[1].length).slice(0, 2);
  const m = ctx.mesureVideo; // mesure faite dans le navigateur (police chargée ou non, textes qui touchent le bord)
  const lignes = [`L'aperçu et le MP4 sont dessinés par le même moteur, au même format : ${FORMATS[v0.format] ?? v0.format}, ${dims}.`];
  if (m) {
    lignes.push(m.policeChargee ? `La police « ${m.police} » est chargée dans ton navigateur.` : `La police « ${m.police} » n'était pas chargée : le texte est alors dessiné dans une police de secours, plus large.`);
    lignes.push(m.coupees.length ? `Avec la police de secours, ${m.coupees.map((i) => `la scène ${i + 1}`).join(", ")} touche${m.coupees.length > 1 ? "nt" : ""} le bord : c'est ce qui se coupe dans le MP4.` : "Aucune scène ne touche le bord, avec la bonne police comme avec la police de secours.");
  }
  if (longs.length) lignes.push(`Les textes les plus longs : ${longs.map(([i, t]) => `scène ${i + 1} « ${t.slice(0, 50)} » (${t.length} caractères)`).join(" ; ")}.`);
  lignes.push("Réexporte maintenant : l'export attend que la police soit chargée.");
  return { reponse: lignes.join("\n"), choix: [{ label: "Réexporter le MP4", action: "exporter-video" }, ...(longs[0] ? [{ label: `Raccourcir la scène ${longs[0][0] + 1}`, remplir: `écris « » sur la scène ${longs[0][0] + 1}` }] : [])] };
}
function repriseExport(v0, ctx) {
  if (!v0) return { reponse: "Je ne trouve pas de vidéo dans ton espace : rien n'est perdu, mais il n'y a rien à reprendre." };
  const n = ctx.faits?.videos?.length ?? 1, quand = v0.at ? new Date(v0.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "";
  return { reponse: `Non. Ta vidéo « ${v0.script?.nom ?? "sans nom"} » est enregistrée (dernière version${quand ? ` du ${quand}` : ""}, ${(v0.script?.scenes ?? []).length} scènes, ${s1(dureeTotale(v0.script))} s ; ${n} version${n > 1 ? "s" : ""} gardée${n > 1 ? "s" : ""}). Seul le fichier est à refaire : l'export repart de cette version, rien n'est à réécrire. Un export raté ne coûte rien.`, choix: [{ label: "Relancer l'export", action: "exporter-video" }] };
}
function creditsVideo(ctx) {
  const c = ctx.faits?.creditsVideo;
  if (!c) return { reponse: "Je ne peux pas lire tes mouvements de crédits d'ici. Ils sont dans Abonnement, rubrique « Crédits »." };
  const L = [];
  if (!c.pris.length) L.push(`Aucun crédit n'a été pris pour une vidéo ces 30 derniers jours (tes vidéos du mois sont comprises dans ta formule : ${c.comprises.utilisees} sur ${c.comprises.total}).`);
  else {
    L.push(`Ces 30 derniers jours : ${c.pris.length} vidéo${c.pris.length > 1 ? "s" : ""} payée${c.pris.length > 1 ? "s" : ""} en crédits (${c.pris.reduce((a, x) => a + x.montant, 0)} crédits).`);
    L.push(c.rendus.length ? `${c.rendus.length} ${c.rendus.length > 1 ? "ont été rendues" : "a été rendue"} automatiquement après un échec (${c.rendus.reduce((a, x) => a + x.montant, 0)} crédits), le ${c.rendus.map((x) => new Date(x.at).toLocaleDateString("fr-FR")).join(", ")}.` : "Aucun échec de création noté : rien n'était à rendre.");
  }
  L.push("Un export (le fichier MP4) ne coûte jamais de crédit, même raté ; seule la création d'une vidéo au-delà de ta formule en coûte, rendus si elle échoue.");
  return { reponse: L.join("\n") };
}

/** Ce qui a été enregistré correspond-il à ce qui était demandé ? Rend l'écart (texte) ou null. */
export function verifierVideo(dem, v) {
  if (!v?.script?.scenes) return "la vidéo enregistrée est illisible";
  const sc = v.script, E = [];
  if (dem.format && v.format !== dem.format) E.push(`format ${v.format} au lieu de ${dem.format}`);
  if (dem.action === "modifier") {
    const a = dem.script.scenes, b = sc.scenes;
    if (a.length !== b.length) E.push(`${b.length} scènes au lieu de ${a.length}`);
    else a.forEach((x, i) => { if ((x.texte ?? "") !== (b[i].texte ?? "")) E.push(`texte de la scène ${i + 1}`); if (x.type !== b[i].type) E.push(`ordre des scènes`); if (Math.abs(dureeScene(x) - dureeScene(b[i])) > 0.011) E.push(`durée de la scène ${i + 1}`); if ((x.transition ?? null) !== (b[i].transition ?? null)) E.push(`transition de la scène ${i + 1}`); });
    if ((dem.script.musique ?? null) !== (sc.musique ?? null)) E.push("musique");
    if (dem.script.couleur && dem.script.couleur !== sc.couleur) E.push("couleur");
    if (dem.script.logo && dem.script.logo !== sc.logo) E.push("logo");
  } else {
    const ex = dem.extras ?? {};
    if (ex.prix?.valeur && !sc.scenes.some((x) => String(x.texte ?? "").includes(ex.prix.valeur))) E.push(`le prix ${ex.prix.valeur} n'a pas de scène`);
    if (ex.duree && Math.abs(dureeTotale(sc) - ex.duree) > 0.011) E.push(`durée ${dureeTotale(sc)} s au lieu de ${ex.duree} s`);
    if (ex.sansMusique && sc.musique !== "aucune") E.push("la musique est encore là");
    if (dem.marque?.nom && sc.nom !== dem.marque.nom) E.push(`le nom est « ${sc.nom} »`);
  }
  return E.length ? [...new Set(E)].join(", ") : null;
}
