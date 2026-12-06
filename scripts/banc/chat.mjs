// Simulateur du chat de l'atelier pour le banc d'essai : le même parcours que src/pages/Revelation.jsx (commandeSansIA),
// avec la vraie conversation (src/lib/conversation.js), le vrai exécuteur du serveur (atelier-commandes.ts) et la vraie page.
// Seule différence : les versions sont gardées en mémoire au lieu de la base (même règle : une version par demande).
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { comprendre } from "../../src/lib/conversation.js";

const MOD = process.env.BANC_MODULES || "/tmp/banc";
const RACINE = fileURLToPath(new URL("../..", import.meta.url));
let executer = null, serveurVideo = null;
/** Le serveur des vidéos sans IA (route video-creer avec sans_ia, route video-modifier-direct) : même code que le serveur */
async function chargerServeurVideo() {
  if (serveurVideo) return serveurVideo;
  const { writeFileSync } = await import("node:fs");
  writeFileSync(MOD + "/serveur-video.ts", `export { videoSansIA } from "${RACINE}supabase/functions/_shared/motion-recettes.ts";\nexport { appliquerCreation, scriptVerifie } from "${RACINE}supabase/functions/_shared/video-sans-ia.ts";\nexport { default as MODELES_VIDEO } from "${RACINE}supabase/functions/_shared/modeles-video.json";\n`);
  createRequire(MOD + "/package.json")("esbuild").buildSync({ entryPoints: [MOD + "/serveur-video.ts"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/serveur-video.mjs", logLevel: "error" });
  serveurVideo = await import(MOD + "/serveur-video.mjs?" + Date.now());
  return serveurVideo;
}
export const PREFIXE_IMAGES = "https://banc.supabase.co/storage/v1/object/public/apps/images/";
/** La route vidéo simulée : rend la vidéo enregistrée (nouvelle version), ou lève l'erreur du serveur */
async function routeVideo(s, dem, texte) {
  const S = await chargerServeurVideo(), logosOk = (u) => u.startsWith(PREFIXE_IMAGES);
  const appel = { route: dem.action === "creer" ? "video-creer" : "video-modifier-direct", sans_ia: dem.action === "creer" }; s.appelsServeur.push(appel);
  let v;
  if (dem.action === "creer") {
    const modele = dem.modele ? S.MODELES_VIDEO[dem.modele] : null;
    const produit = dem.app_id && s.faits.saas?.id === dem.app_id ? s.faits.saas : null;
    let sc = modele ? { ...modele, sans_ia: true } : S.videoSansIA(dem.texte ?? texte, dem.look ?? "", produit?.nom || dem.marque?.nom || undefined);
    sc = S.appliquerCreation(sc, { extras: dem.extras ?? {}, marque: dem.marque ?? {}, modele, logosOk });
    if (produit) sc.produit = { app_id: produit.id, slug: "saas" };
    v = { id: `vid${s.videos.length + 1}`, format: dem.format ?? "vertical", script: sc, texte: dem.texte ?? texte, at: new Date().toISOString() };
  } else {
    const v0 = s.videos.find((x) => x.id === dem.video_id); if (!v0) throw new Error("Vidéo introuvable");
    v = { id: `vid${s.videos.length + 1}`, format: dem.format ?? v0.format, script: S.scriptVerifie(v0.script, dem.script, logosOk), texte: v0.texte, at: new Date().toISOString() };
  }
  s.videos.unshift(v); return v;
}
let serveurSaas = null;
async function chargerServeurSaas() { if (serveurSaas) return serveurSaas; const { chargerServeur } = await import("./serveur-sans-ia.mjs"); serveurSaas = await chargerServeur([["saas-ops.ts", ["executerSaas"]], ["regles-donnees.ts", ["reglesDe", "conflitUnique", "perdantSimultane", "filtreDroits", "peutVoir", "archivable", "estArchivee"]]]); return serveurSaas; }
export { chargerServeurSaas };
/** Les fiches d'un logiciel (base en mémoire) : ses données d'exemple, dans l'espace du créateur (e1) et dans celui d'un client (e2) */
function lignesDe(spec) { const L = []; let k = 0; for (const [col, rows] of Object.entries(spec?.demo ?? {})) if (Array.isArray(rows)) for (const e of ["e1", "e2"]) rows.forEach((d, i) => L.push({ id: `${e}-${col}-${i}`, espace_id: e, col, data: structuredClone(d), at: new Date(Date.UTC(2026, 10, 1) + (k++) * 1000).toISOString() })); return L; }
async function chargerExecuteur() {
  if (executer) return executer;
  createRequire(MOD + "/package.json")("esbuild").buildSync({ entryPoints: [RACINE + "supabase/functions/_shared/atelier-commandes.ts"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/atelier-commandes.mjs", logLevel: "error" });
  ({ executer } = await import(MOD + "/atelier-commandes.mjs?" + Date.now()));
  return executer;
}

export async function nouvelleSession(banc, spec0, { coordonnees = {}, nom, metier } = {}) {
  const ex = await chargerExecuteur();
  const s = { spec: structuredClone(spec0), version: 1, versions: [], historique: [], retablir: [], attente: null, vue: "ordi", page: "accueil", selection: null, jointes: [], journal: [], publie: null,
    faits: { paiement: { branche: false, test: false, compte: null }, demandes: { total: 0, derniere: null, sur30j: 0 }, connexions: { adresses: 0 }, visites: { sur30j: 0, jours: 0 } } };
  s.banc = banc; s.lignes = spec0?.type && spec0.type !== "site" ? lignesDe(spec0) : null;
  s.videos = []; s.videoMemo = {}; s.appelsServeur = []; s.saasMemo = null;
  const faits = () => ({ ...s.faits, brouillon: !!s.publie, version: s.version, versions: s.versions.map((w) => ({ version: w.version, at: w.at })), videos: s.videos.slice(0, 6) });
  const garder = () => s.versions.push({ version: s.version, spec: structuredClone(s.spec), at: s.horloge ?? new Date().toISOString() });
  const site = () => ({ nom: nom ?? s.spec.nom ?? "", metier: metier ?? s.spec.site?.metier ?? "", coordonnees, integrations: s.spec.site?.integrations ?? {} });
  /** Affiche le projet tel qu'il est (vue et page courantes) et rend l'inventaire */
  s.voir = async ({ mobile = s.vue === "tel", page = s.page } = {}) => {
    const v = await banc.afficher(s.spec, { mobile });
    const inv = await banc.inventaire(v, page !== "accueil" ? page : null);
    return { v, inv };
  };
  /** Mesure quelque chose dans la page rendue (fonction évaluée dans la page du site) */
  s.mesurer = async (fn, arg, { mobile = false, page = "accueil" } = {}) => {
    const v = await banc.afficher(s.spec, { mobile }); if (page !== "accueil") await banc.inventaire(v, page);
    const r = await v.cadre().evaluate(fn, arg).catch((e) => "erreur " + e.message); await v.fermer(); return r;
  };
  /** Sélectionne un élément dans l'aperçu (outil Sélectionner) */
  s.selectionner = async (pred) => { const { v, inv } = await s.voir(); await v.fermer(); const e = inv.elements.find(pred); s.selection = e ? { cle: e.cle, el: e } : null; return e; };
  s.dire = async (texte, opts = {}) => {
    const estSite = s.spec.type === "site";
    let inv = null; if (estSite) { const x = await s.voir({ page: opts.page ?? s.page }); await x.v.fermer(); inv = x.inv; if (!inv) return { kind: "erreur", erreur: "aperçu muet" }; }
    if (!estSite) {
      const r0 = comprendre(texte, { spec: s.spec, faits: faits(), sujet: s.sujet, videoMemo: s.videoMemo, saasMemo: s.saasMemo, site: { nom: s.spec.nom ?? "", couleur: s.spec.couleur ?? null, logo: s.logo ?? null } });
      s.sujet = r0.sujet ?? null; if (r0.videoMemo) s.videoMemo = r0.videoMemo; s.saasMemo = r0.saasMemo ?? null;
      const tr = { texte, intention: r0.intention };
      if (r0.video) return executerVideoBanc(r0, tr);
      if (r0.saas) return executerSaasBanc(r0, tr);
      if (r0.erreur) return { kind: "erreur", erreur: r0.erreur, ...tr };
      if (r0.question && !r0.reponse) return { kind: "clarification", question: r0.question, choix: r0.choix ?? [], ...tr };
      return r0.reponse ? { kind: r0.manque ? "manque" : "question", reponse: r0.reponse, choix: r0.choix ?? [], ...tr } : { kind: "inconnu", ...tr };
    }
    const pages = (s.spec.site.pages ?? []).map((p) => ({ slug: p.slug, titre: p.titre, menu: p.menu !== false }));
    const ctx = { spec: s.spec, site: site(), inv, pages, cachees: (s.spec.site.page.sections ?? []).filter((x) => x.cache).map((x) => ({ id: x.id, titre: x.id })),
      selection: s.selection ? { cle: s.selection.cle } : null, force: opts.force ?? null, confirmeLiens: !!opts.confirmeLiens, jointes: s.jointes, historique: s.historique.slice(-8), attente: opts.sansAttente ? null : s.attente, publie: s.publie, faits: faits(), sujet: s.sujet };
    ctx.videoMemo = s.videoMemo; ctx.site = { ...ctx.site, couleur: s.spec.design?.couleurs?.accent ?? s.spec.design?.couleurs?.primary ?? s.spec.couleur ?? null, logo: s.logo ?? null };
    if (s.mesureVideo) ctx.mesureVideo = s.mesureVideo;
    const r = comprendre(texte, ctx); s.sujet = r.sujet ?? null; if (r.videoMemo) s.videoMemo = r.videoMemo;
    const trace = { texte, intention: r.intention };
    if (r.rejouer) { s.attente = null; if (r.apercu === "mobile") s.vue = "tel"; return s.dire(r.rejouer.texte ?? texte, { force: r.rejouer.force, page: r.rejouer.page, depuis: r.rejouer.depuis, confirmeLiens: !!r.rejouer.confirmeLiens, sansAttente: true, remplace: r.intention === "correction" }); }
    if (r.apercu && r.remesurer && !opts.apercuFait && (r.apercu === "mobile") !== (s.vue === "tel")) { s.vue = r.apercu === "mobile" ? "tel" : "ordi"; return s.dire(texte, { ...opts, sansAttente: true, apercuFait: true }); }
    if (r.apercu && !r.remesurer && (r.question || r.choix || r.reponse) && !r.ops?.length) s.vue = r.apercu === "mobile" ? "tel" : "ordi";
    if (r.annuler || r.retablir) {
      const x = (r.annuler ? s.historique : s.retablir).pop(); if (!x) return { kind: "info", info: "rien à annuler", ...trace };
      const cible = s.versions.find((w) => w.version === (r.annuler ? x.avant : x.apres)); if (!cible) return { kind: "erreur", erreur: "version absente", ...trace };
      garder(); s.spec = structuredClone(cible.spec); s.version++;
      (r.annuler ? s.retablir : s.historique).push(x); return { kind: r.annuler ? "annule" : "retabli", faits: x.faits, ...trace };
    }
    if (r.reponse && !r.ops && r.manque) return { kind: "manque", reponse: r.reponse, choix: r.choix ?? [], ...trace };
    if (r.reponse && !r.ops) { s.attente = r.choix?.length ? { texte, candidats: r.choix.map((c) => c.cle && inv.elements.find((e) => e.cle === c.cle)).filter(Boolean), choix: r.choix } : null; return { kind: "question", reponse: r.reponse, choix: r.choix ?? [], ...trace }; }
    if (r.choix || r.question) { const cand = (r.choix ?? []).map((c) => c.cle && inv.elements.find((e) => e.cle === c.cle)).filter(Boolean); s.attente = cand.length || r.choix?.length ? { texte: r.demande ?? texte, choix: r.choix ?? [], candidats: cand } : null; return { kind: "clarification", question: r.question ?? "Lequel ?", choix: r.choix ?? [], ...trace }; }
    s.attente = null;
    if (r.erreur) return { kind: "erreur", erreur: r.erreur, ...trace };
    if (r.video) return executerVideoBanc(r, trace);
    if (r.inconnu) return { kind: "inconnu", idees: r.idees ?? [], ...trace };
    if (!r.ops?.length && r.apercu) { s.vue = r.apercu === "mobile" ? "tel" : "ordi"; return { kind: "info", info: "aperçu", ...trace }; }
    if (!r.ops?.length) return { kind: "info", info: "rien à changer", ...trace };
    // Comme la route « commandes » : une version par demande ; « depuis » repart d'une version antérieure
    const base = opts.depuis ? s.versions.find((w) => w.version === opts.depuis)?.spec : s.spec;
    // Comme la route : publication d'un prix sur la seule version publiée ; source des parties à remettre comme avant
    const pub = r.ops.filter((o) => o.op === "publier-texte"), ops = r.ops.filter((o) => o.op !== "publier-texte");
    if (pub.length) { if (!s.publie) return { kind: "erreur", erreur: "pas de brouillon", ...trace }; try { s.publie = ex(s.publie, pub.map((o) => ({ op: "texte", avant: o.avant, apres: o.apres }))).spec; } catch (e) { return { kind: "erreur", erreur: String(e.message), ...trace }; } if (!ops.length) return { kind: "execute", faits: r.faits, ops: pub, publie: true, ...trace }; }
    for (const o of ops) if (o.op === "section-restaurer") o._source = s.versions.find((w) => w.version === o.version)?.spec ?? null;
    if (!base) return { kind: "erreur", erreur: "version d'origine absente", ...trace };
    let res; try { res = ex(base, ops); } catch (e) { const m = String(e.message); if (m.startsWith("LIENS:")) { const L = JSON.parse(m.slice(6)); s.attente = { texte, candidats: [], liens: true, choix: [{ label: "Supprimer quand même", texte, confirmeLiens: true }, { label: "Plutôt la retirer du menu", texte: texte.replace(/\b(supprime|efface|enl[eè]ve|vire)\b/i, "retire") + " du menu" }] }; return { kind: "clarification", question: `Cette page est reliée depuis ${L.length} endroit(s) du site. Si je la supprime, ces liens mèneront à l'accueil.`, choix: s.attente.choix, liens: L, ...trace }; } return { kind: "erreur", erreur: m, ...trace }; }
    const avant = s.version; garder(); s.spec = res.spec; s.version++;
    if (opts.remplace) s.historique.pop();
    const cible = r.ops.find((o) => o.cible)?.cible, elC = cible ? inv.elements.find((e) => e.section === cible.section && e.tag === cible.tag && e.index === cible.index) : null;
    s.historique.push({ avant: opts.depuis ?? avant, apres: s.version, version_avant: opts.depuis ?? avant, faits: r.faits, texte, ops: r.ops, cle: elC?.cle ?? null, candidats: [] }); s.retablir = [];
    if (r.apercu) s.vue = r.apercu === "mobile" ? "tel" : "ordi";
    return { kind: "execute", faits: r.faits, ops: r.ops, ...trace };
  };
  async function executerVideoBanc(r, trace) {
    const { verifierVideo } = await import("../../src/lib/videoChat.js");
    let v; try { v = await routeVideo(s, r.video, trace.texte); } catch (e) { return { kind: "erreur", erreur: String(e.message), ...trace }; }
    if (r.video.action === "modifier") s.videoMemo = { ...s.videoMemo, avant: r.video.video_id };
    const ecart = verifierVideo(r.video, v);
    return { kind: ecart ? "erreur" : "execute", faits: r.faits, video: v, ...(ecart ? { erreur: "écart : " + ecart } : {}), ...trace };
  }
  async function executerSaasBanc(r, trace) {
    const { executerSaas } = await chargerServeurSaas();
    try { const res = executerSaas(s.spec, s.lignes, r.saas.ops, { proprio: "e1" }); s.spec = res.spec; s.lignes = res.lignes; return { kind: "execute", faits: [...(r.faits ?? []), ...(res.constats ?? [])], saas: res, ...trace }; }
    catch (e) { return { kind: "erreur", erreur: String(e.message), ...trace }; }
  }
  return s;
}
