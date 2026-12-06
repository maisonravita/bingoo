// Simulateur du chat de l'atelier pour le banc d'essai : le même parcours que src/pages/Revelation.jsx (commandeSansIA),
// avec la vraie conversation (src/lib/conversation.js), le vrai exécuteur du serveur (atelier-commandes.ts) et la vraie page.
// Seule différence : les versions sont gardées en mémoire au lieu de la base (même règle : une version par demande).
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { comprendre } from "../../src/lib/conversation.js";

const MOD = process.env.BANC_MODULES || "/tmp/banc";
const RACINE = fileURLToPath(new URL("../..", import.meta.url));
let executer = null;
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
  const faits = () => ({ ...s.faits, brouillon: !!s.publie, version: s.version, versions: s.versions.map((w) => ({ version: w.version, at: w.at })) });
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
    if (!estSite) { const r0 = comprendre(texte, { spec: s.spec, faits: faits() }); return r0.reponse ? { kind: r0.manque ? "manque" : "question", reponse: r0.reponse, choix: r0.choix ?? [], intention: r0.intention, texte } : { kind: "inconnu", texte }; }
    const pages = (s.spec.site.pages ?? []).map((p) => ({ slug: p.slug, titre: p.titre, menu: p.menu !== false }));
    const ctx = { spec: s.spec, site: site(), inv, pages, cachees: (s.spec.site.page.sections ?? []).filter((x) => x.cache).map((x) => ({ id: x.id, titre: x.id })),
      selection: s.selection ? { cle: s.selection.cle } : null, force: opts.force ?? null, confirmeLiens: !!opts.confirmeLiens, jointes: s.jointes, historique: s.historique.slice(-8), attente: opts.sansAttente ? null : s.attente, publie: s.publie, faits: faits(), sujet: s.sujet };
    const r = comprendre(texte, ctx); s.sujet = r.sujet ?? null;
    const trace = { texte, intention: r.intention };
    if (r.rejouer) { s.attente = null; if (r.apercu === "mobile") s.vue = "tel"; return s.dire(r.rejouer.texte ?? texte, { force: r.rejouer.force, page: r.rejouer.page, depuis: r.rejouer.depuis, sansAttente: true, remplace: r.intention === "correction" }); }
    if (r.apercu && r.remesurer && !opts.apercuFait && (r.apercu === "mobile") !== (s.vue === "tel")) { s.vue = r.apercu === "mobile" ? "tel" : "ordi"; return s.dire(texte, { ...opts, sansAttente: true, apercuFait: true }); }
    if (r.apercu && !r.remesurer && (r.question || r.choix || r.reponse) && !r.ops?.length) s.vue = r.apercu === "mobile" ? "tel" : "ordi";
    if (r.annuler || r.retablir) {
      const x = (r.annuler ? s.historique : s.retablir).pop(); if (!x) return { kind: "info", info: "rien à annuler", ...trace };
      const cible = s.versions.find((w) => w.version === (r.annuler ? x.avant : x.apres)); if (!cible) return { kind: "erreur", erreur: "version absente", ...trace };
      garder(); s.spec = structuredClone(cible.spec); s.version++;
      (r.annuler ? s.retablir : s.historique).push(x); return { kind: r.annuler ? "annule" : "retabli", faits: x.faits, ...trace };
    }
    if (r.reponse && !r.ops && r.manque) return { kind: "manque", reponse: r.reponse, choix: r.choix ?? [], ...trace };
    if (r.reponse && !r.ops) { s.attente = r.choix?.some((c) => c.cle) ? { texte, candidats: r.choix.map((c) => inv.elements.find((e) => e.cle === c.cle)).filter(Boolean) } : null; return { kind: "question", reponse: r.reponse, choix: r.choix ?? [], ...trace }; }
    if (r.choix || r.question) { const cand = (r.choix ?? []).map((c) => c.cle && inv.elements.find((e) => e.cle === c.cle)).filter(Boolean); s.attente = cand.length ? { texte: r.demande ?? texte, candidats: cand } : null; return { kind: "clarification", question: r.question ?? "Lequel ?", choix: r.choix ?? [], ...trace }; }
    s.attente = null;
    if (r.erreur) return { kind: "erreur", erreur: r.erreur, ...trace };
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
    let res; try { res = ex(base, ops); } catch (e) { const m = String(e.message); if (m.startsWith("LIENS:")) return { kind: "clarification", question: "liens", liens: JSON.parse(m.slice(6)), ...trace }; return { kind: "erreur", erreur: m, ...trace }; }
    const avant = s.version; garder(); s.spec = res.spec; s.version++;
    if (opts.remplace) s.historique.pop();
    const cible = r.ops.find((o) => o.cible)?.cible, elC = cible ? inv.elements.find((e) => e.section === cible.section && e.tag === cible.tag && e.index === cible.index) : null;
    s.historique.push({ avant: opts.depuis ?? avant, apres: s.version, version_avant: opts.depuis ?? avant, faits: r.faits, texte, ops: r.ops, cle: elC?.cle ?? null, candidats: [] }); s.retablir = [];
    if (r.apercu) s.vue = r.apercu === "mobile" ? "tel" : "ordi";
    return { kind: "execute", faits: r.faits, ops: r.ops, ...trace };
  };
  return s;
}
