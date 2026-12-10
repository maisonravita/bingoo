// deno-lint-ignore-file no-explicit-any
// Historique du moteur central (9 déc. 2026) : ce qu'une opération a changé, et comment l'annuler seule.
//
// Le changement est calculé en comparant le site avant et après (quelle que soit l'opération) et découpé en « cibles » :
//   el:<bx>        un élément dont le contenu a changé (le plus profond possible : un texte changé ne touche pas son bloc)
//   partie:<id>    une partie ajoutée, supprimée, ou dont la structure a changé (éléments ajoutés ou retirés)
//   place:<id>     la page et le rang d'une partie, et son état masqué (déplacer une partie ne touche pas son contenu)
//   page:<slug>    une page en plus (titre, rang, menu) ajoutée, supprimée ou modifiée
//   style:<clé>    les règles de style de l'atelier d'un élément (bx) ou d'un genre d'éléments
//   reglages       couleur, polices, formulaire et autres réglages du site
// Annuler une action = remettre l'état « avant » de chacune de ses cibles, si elles sont toujours dans l'état « après ».
// Sinon, l'action est en conflit avec des actions plus récentes qui ont touché les mêmes cibles : rien n'est changé.
//
// Jamais de clé, de jeton, de réglage de paiement, d'intégration ou de donnée de visiteur dans l'historique.
import { balises, poserIdsSpec } from "../../../src/lib/atelierIds.js";

const SECRET = /(sk_(live|test)_[0-9a-z]+|rk_(live|test)_[0-9a-z]+|whsec_[0-9a-z]+|service_role|eyJ[a-z0-9_-]{10,}\.[a-z0-9_-]{10,}\.[a-z0-9_-]+|-----begin [a-z ]*private key-----)/gi;
const CHAMPS_INTERDITS = new Set(["integrations", "paiement", "connexions", "secrets", "cles", "token", "jeton", "_source", "stripe", "github", "emails", "email_dom"]);
const RETIRE = "[retiré]";
const TAILLE_MAX = 350_000; // au-delà, l'action n'est pas annulable seule (l'annulation par version reste possible)

/** Retire toute valeur secrète et tout champ interdit, à n'importe quelle profondeur */
export function nettoyer(v: any, prof = 0): any {
  if (prof > 14) return null;
  if (typeof v === "string") return v.replace(SECRET, RETIRE);
  if (Array.isArray(v)) return v.map((x) => nettoyer(x, prof + 1));
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) if (!CHAMPS_INTERDITS.has(k)) o[k] = nettoyer(x, prof + 1); return o; }
  return v;
}
/** Forme canonique (clés triées) : la base (jsonb) ne garde pas l'ordre des clés */
const canon = (v: any): any => Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => [k, canon(v[k])])) : v;
const egal = (a: any, b: any) => JSON.stringify(canon(a ?? null)) === JSON.stringify(canon(b ?? null));
const VIDES = /^(img|input|br|hr|source|meta|link|wbr|area|col|embed|param|track)$/i;

/** Fin de l'élément ouvert en « debut » (balise de même nom, imbrication comptée) */
function finDe(html: string, b: { debut: number; fin: number; nom: string }) {
  if (VIDES.test(b.nom) || /\/>$/.test(html.slice(b.debut, b.fin))) return b.fin;
  const masque = html.replace(/<!--[\s\S]*?-->|<(style|script)\b[\s\S]*?<\/\1\s*>/gi, (m) => " ".repeat(m.length));
  const re = new RegExp(`<${b.nom}\\b[^>]*>|</${b.nom}\\s*>`, "gi"); re.lastIndex = b.fin; let prof = 1, m: RegExpExecArray | null;
  while ((m = re.exec(masque))) { prof += m[0][1] === "/" ? -1 : 1; if (!prof) return m.index + m[0].length; }
  return html.length;
}
/** Les éléments identifiés d'une partie : bx → { debut, fin, html } */
function elementsDe(html: string) {
  const out = new Map<string, { debut: number; fin: number; html: string }>();
  for (const b of balises(html)) if (b.bx) { const fin = finDe(html, b); out.set(b.bx, { debut: b.debut, fin, html: html.slice(b.debut, fin) }); }
  return out;
}

/** Tout ce qui compte dans un site, rangé par cible */
function etat(spec0: any) {
  const spec = poserIdsSpec(spec0) ?? {}, s = spec.site ?? {};
  const pages: Record<string, any> = {}, parties: Record<string, any> = {}, places: Record<string, any> = {};
  const P = [{ slug: "accueil", sections: s.page?.sections ?? [] }, ...((s.pages ?? []) as any[]).map((p) => ({ slug: p.slug, sections: p.sections ?? [] }))];
  ((s.pages ?? []) as any[]).forEach((p, rang) => { const { sections: _s, ...reste } = p ?? {}; pages[p.slug] = { ...reste, rang }; });
  for (const p of P) p.sections.forEach((x: any, rang: number) => {
    if (!x?.id) return; const { cache, ...sec } = x;
    parties[x.id] = sec; places[x.id] = { page: p.slug, rang, cache: !!cache };
  });
  const styles: Record<string, any[]> = {};
  for (const r of (s.styles ?? []) as any[]) { const k = r?.bx ? `bx:${r.bx}` : `genre:${r?.global ?? ""}:${r?.page ?? ""}`; (styles[k] ??= []).push(r); }
  const { site: _site, ...haut } = spec, { page: pg, pages: _pgs, styles: _st, ...autres } = s;
  const { sections: _secs, ...pageReste } = pg ?? {};
  const reglages = { haut, site: autres, accueil: pageReste };
  return { spec, pages, parties, places, styles, reglages };
}

/** Le changement entre deux états du site, en cibles (avec leur état avant et après) */
export function difference(avant0: any, apres0: any) {
  const A = etat(avant0), B = etat(apres0), cibles: string[] = [], av: Record<string, any> = {}, ap: Record<string, any> = {};
  const noter = (k: string, x: any, y: any) => { if (!egal(x, y)) { cibles.push(k); av[k] = x ?? null; ap[k] = y ?? null; } };
  for (const slug of new Set([...Object.keys(A.pages), ...Object.keys(B.pages)])) noter(`page:${slug}`, A.pages[slug], B.pages[slug]);
  for (const id of new Set([...Object.keys(A.parties), ...Object.keys(B.parties)])) {
    noter(`place:${id}`, A.places[id], B.places[id]);
    const x = A.parties[id], y = B.parties[id];
    if (egal(x, y)) continue;
    if (x && y && egal({ ...x, html: null }, { ...y, html: null })) {
      // Même partie, contenu changé : au niveau des éléments si aucun n'a été ajouté ni retiré
      const ex = elementsDe(String(x.html ?? "")), ey = elementsDe(String(y.html ?? ""));
      if (ex.size === ey.size && [...ex.keys()].every((k) => ey.has(k))) {
        const changes = [...ex.keys()].filter((k) => ex.get(k)!.html !== ey.get(k)!.html);
        // Les plus profonds : ceux qui ne contiennent aucun autre élément changé
        const profonds = changes.filter((k) => !changes.some((j) => j !== k && ex.get(j)!.debut > ex.get(k)!.debut && ex.get(j)!.fin <= ex.get(k)!.fin));
        let ok = profonds.length > 0;
        // Le reste du HTML (hors éléments changés) doit être identique, sinon on travaille sur la partie entière
        if (ok) { let hx = String(x.html), hy = String(y.html); for (const k of profonds) { hx = hx.replace(ex.get(k)!.html, `\u0000${k}\u0000`); hy = hy.replace(ey.get(k)!.html, `\u0000${k}\u0000`); } ok = hx === hy; }
        if (ok) { for (const k of profonds) noter(`el:${k}`, { partie: id, html: ex.get(k)!.html }, { partie: id, html: ey.get(k)!.html }); continue; }
      }
    }
    noter(`partie:${id}`, x, y);
  }
  for (const k of new Set([...Object.keys(A.styles), ...Object.keys(B.styles)])) noter(`style:${k}`, A.styles[k], B.styles[k]);
  noter("reglages", A.reglages, B.reglages);
  const av2 = nettoyer(av), ap2 = nettoyer(ap);
  const trop = JSON.stringify(av2).length + JSON.stringify(ap2).length > TAILLE_MAX;
  // Une valeur secrète retirée rendrait la restauration fausse : l'action reste visible mais ne s'annule pas seule
  const retire = JSON.stringify(av2).includes(RETIRE);
  return trop || retire ? { cibles: cibles.slice(0, 200), avant: { non_annulable: trop ? "trop_grand" : "donnees_retirees" }, apres: {} } : { cibles: cibles.slice(0, 200), avant: av2, apres: ap2 };
}

/** Ce que la route enregistre (cibles, états, opérations nettoyées) */
export function historiqueDe(avant: any, apres: any, ops: any[]) {
  const d = difference(avant, apres);
  return { ...d, ops: nettoyer((ops ?? []).map((o: any) => { const { _source, _remplaces, ...r } = o ?? {}; return r; })) };
}

export class ConflitAnnulation extends Error { constructor(public cibles: string[]) { super("conflit"); } }

/**
 * Annule une action : chaque cible revient à son état « avant », à condition d'être encore dans l'état « après ».
 * Rend le nouveau site, ou lève ConflitAnnulation avec les cibles modifiées depuis par d'autres actions.
 */
export function annuler(specCourant: any, op: { cibles: string[]; avant: any; apres: any }) {
  if (op?.avant?.non_annulable) throw new ConflitAnnulation([op.avant.non_annulable]);
  const C = etat(specCourant), conflits: string[] = [];
  const actuel = (k: string): any => {
    const [t, ...r] = k.split(":"), id = r.join(":");
    if (t === "page") return C.pages[id] ?? null;
    if (t === "place") return C.places[id] ?? null;
    if (t === "partie") return C.parties[id] ?? null;
    if (t === "style") return C.styles[id] ?? null;
    if (t === "reglages") return C.reglages;
    if (t === "el") { const v = op.apres?.[k] ?? op.avant?.[k]; const sec = C.parties[v?.partie]; const e = sec ? elementsDe(String(sec.html ?? "")).get(id) : null; return e ? { partie: v.partie, html: e.html } : null; }
    return undefined;
  };
  for (const k of op.cibles ?? []) if (!egal(nettoyer(actuel(k)), op.apres?.[k])) conflits.push(k);
  if (conflits.length) throw new ConflitAnnulation(conflits);

  const spec = structuredClone(C.spec), site = (spec.site ??= {});
  site.page ??= { sections: [] }; site.page.sections ??= []; site.pages ??= [];
  const pageRef = (slug: string) => slug === "accueil" ? site.page : site.pages.find((p: any) => p.slug === slug);
  const retirerPartie = (id: string) => { for (const p of [site.page, ...site.pages]) { const i = (p.sections ?? []).findIndex((x: any) => x.id === id); if (i >= 0) return p.sections.splice(i, 1)[0]; } return null; };
  const RANG = ["reglages", "page", "partie", "place", "el", "style"];
  const ordre = (op.cibles ?? []).slice().sort((a, b) => RANG.indexOf(a.split(":")[0]) - RANG.indexOf(b.split(":")[0]));
  for (const k of ordre) {
    const [t, ...r] = k.split(":"), id = r.join(":"), avant = op.avant?.[k] ?? null;
    if (t === "reglages") {
      const garder = { page: site.page, pages: site.pages, styles: site.styles }, interdits: any = {}, interditsHaut: any = {};
      for (const f of CHAMPS_INTERDITS) { if (C.spec?.site?.[f] !== undefined) interdits[f] = C.spec.site[f]; if (C.spec?.[f] !== undefined) interditsHaut[f] = C.spec[f]; }
      const nouveau = { ...structuredClone(avant?.site ?? {}), ...interdits, page: { ...structuredClone(avant?.accueil ?? {}), sections: garder.page.sections }, pages: garder.pages, ...(garder.styles ? { styles: garder.styles } : {}) };
      for (const f of Object.keys(spec)) delete spec[f];
      Object.assign(spec, structuredClone(avant?.haut ?? {}), interditsHaut);
      // Le même objet « site » est gardé (les étapes suivantes s'y réfèrent)
      for (const f of Object.keys(site)) delete site[f];
      Object.assign(site, nouveau); spec.site = site;
    } else if (t === "page") {
      const i = site.pages.findIndex((p: any) => p.slug === id);
      if (!avant) { if (i >= 0) site.pages.splice(i, 1); }
      else { const { rang, ...p } = avant; const sections = i >= 0 ? site.pages[i].sections : []; if (i >= 0) site.pages.splice(i, 1); site.pages.splice(Math.min(rang, site.pages.length), 0, { ...p, sections: sections ?? [] }); }
    } else if (t === "partie") {
      retirerPartie(id);
      if (avant) { const pl = op.avant?.[`place:${id}`] ?? C.places[id] ?? { page: "accueil", rang: 0, cache: false }; const p = pageRef(pl.page) ?? site.page; p.sections ??= []; p.sections.splice(Math.min(pl.rang, p.sections.length), 0, { ...structuredClone(avant), ...(pl.cache ? { cache: true } : {}) }); }
    } else if (t === "place") {
      if (!avant) continue; // partie ajoutée : déjà retirée par sa cible « partie »
      const x = retirerPartie(id); if (!x) continue;
      delete x.cache; if (avant.cache) x.cache = true;
      const p = pageRef(avant.page) ?? site.page; p.sections ??= []; p.sections.splice(Math.min(avant.rang, p.sections.length), 0, x);
    } else if (t === "el") {
      const pl = (op.apres?.[k] ?? avant)?.partie, sec = [site.page, ...site.pages].flatMap((p: any) => p.sections ?? []).find((x: any) => x.id === pl);
      if (!sec || !avant) continue;
      const e = elementsDe(String(sec.html)).get(id); if (!e) continue;
      sec.html = String(sec.html).slice(0, e.debut) + avant.html + String(sec.html).slice(e.fin);
    } else if (t === "style") {
      const cle = (r2: any) => (r2?.bx ? `bx:${r2.bx}` : `genre:${r2?.global ?? ""}:${r2?.page ?? ""}`);
      site.styles = (site.styles ?? []).filter((r2: any) => cle(r2) !== id).concat(structuredClone(avant ?? []));
    }
  }
  // Rien n'est ajouté qui n'existait pas (une liste de pages vide reste absente)
  if (C.spec?.site?.pages === undefined && Array.isArray(site.pages) && !site.pages.length) delete site.pages;
  return poserIdsSpec(spec);
}
