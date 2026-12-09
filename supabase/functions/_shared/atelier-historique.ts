// deno-lint-ignore-file no-explicit-any
// Historique du moteur central (9 déc. 2026) : ce qu'une opération a changé, réduit au strict nécessaire pour l'afficher et
// l'annuler. Jamais de clé, de jeton, de réglage de paiement, d'intégration ou de donnée de visiteur : seulement les éléments
// touchés (leur HTML), leurs styles d'atelier, l'ordre et l'état des parties, les titres des pages, les réglages visibles.
import { balises, sectionsDuSite, poserIdsSpec } from "../../../src/lib/atelierIds.js";

const SECRET = /(sk_(live|test)_[0-9a-z]+|rk_(live|test)_[0-9a-z]+|whsec_[0-9a-z]+|service_role|eyJ[a-z0-9_-]{10,}\.[a-z0-9_-]{10,}\.[a-z0-9_-]+|-----begin [a-z ]*private key-----)/gi;
const CHAMPS_INTERDITS = new Set(["integrations", "paiement", "connexions", "secrets", "cles", "token", "jeton", "_source", "stripe", "github", "emails", "email_dom"]);

/** Retire toute valeur secrète et tout champ interdit, à n'importe quelle profondeur */
export function nettoyer(v: any, prof = 0): any {
  if (prof > 12) return null;
  if (typeof v === "string") return v.replace(SECRET, "[retiré]");
  if (Array.isArray(v)) return v.map((x) => nettoyer(x, prof + 1));
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) if (!CHAMPS_INTERDITS.has(k)) o[k] = nettoyer(x, prof + 1); return o; }
  return v;
}

const court = (t: string, n: number) => (t.length > n ? t.slice(0, n) : t);
function elementHtml(spec: any, bx: string): string | null {
  for (const { section } of sectionsDuSite(spec)) {
    const b = balises(section.html).find((x: any) => x.bx === bx); if (!b) continue;
    // Jusqu'à la balise fermante correspondante (même nom, imbrication comptée)
    const nom = b.nom, re = new RegExp(`<${nom}\\b[^>]*>|</${nom}\\s*>`, "gi"); re.lastIndex = b.fin; let prof = 1, m: RegExpExecArray | null, fin = b.fin;
    if (!/^(img|input|br|hr|source|meta|link)$/.test(nom) && !/\/>$/.test(section.html.slice(b.debut, b.fin))) while ((m = re.exec(section.html))) { prof += m[0][1] === "/" ? -1 : 1; if (!prof) { fin = m.index + m[0].length; break; } }
    return court(section.html.slice(b.debut, fin), 8000);
  }
  return null;
}
function etatSection(spec: any, id: string) {
  const P = [{ slug: "accueil", s: spec?.site?.page?.sections ?? [] }, ...((spec?.site?.pages ?? []) as any[]).map((p) => ({ slug: p.slug, s: p.sections ?? [] }))];
  for (const p of P) { const i = p.s.findIndex((x: any) => x?.id === id); if (i >= 0) return { page: p.slug, rang: i, cache: !!p.s[i].cache, html: court(String(p.s[i].html ?? ""), 30000) }; }
  return null;
}
const etatPage = (spec: any, slug: string) => { const p = (spec?.site?.pages ?? []).find((x: any) => x?.slug === slug); return p ? { titre: p.titre, rang: spec.site.pages.indexOf(p), sections: (p.sections ?? []).map((x: any) => x.id) } : null; };
const stylesDe = (spec: any, bx: string) => (spec?.site?.styles ?? []).filter((r: any) => r?.bx === bx);

/** Ce qu'il faut garder d'une opération : les cibles, leur état avant et après, les opérations nettoyées */
export function historiqueDe(avant0: any, apres: any, ops: any[]) {
  const avant = poserIdsSpec(avant0); // mêmes identifiants que ceux que le moteur a posés avant d'exécuter
  const cibles = new Set<string>(), A: Record<string, any> = {}, B: Record<string, any> = {};
  for (const op of ops ?? []) {
    const bx = op?.cible?.bx ?? null;
    if (bx) { cibles.add(bx); A[bx] = { html: elementHtml(avant, bx), styles: stylesDe(avant, bx) }; B[bx] = { html: elementHtml(apres, bx), styles: stylesDe(apres, bx) }; }
    const sid = String(op?.op ?? "").startsWith("section-") ? op.id : op?.section && !bx ? op.section : null;
    if (sid) { const k = "partie:" + sid; cibles.add(k); A[k] = etatSection(avant, sid); B[k] = etatSection(apres, sid); }
    if (String(op?.op ?? "").startsWith("page-") || String(op?.op ?? "").startsWith("menu-")) { const sl = op.slug ?? op.page ?? null; if (sl) { const k = "page:" + sl; cibles.add(k); A[k] = etatPage(avant, sl); B[k] = etatPage(apres, sl); } }
    if (op?.op === "reglage" || op?.op === "style-global") { cibles.add("reglages"); const r = (s: any) => ({ couleur: s?.couleur ?? null, police: s?.police ?? null, police_titres: s?.police_titres ?? null }); A.reglages = r(avant); B.reglages = r(apres); }
    if (op?.op === "formulaire") { cibles.add("formulaire"); A.formulaire = avant?.site?.formulaire ?? null; B.formulaire = apres?.site?.formulaire ?? null; }
  }
  return { cibles: [...cibles].slice(0, 200), avant: nettoyer(A), apres: nettoyer(B), ops: nettoyer((ops ?? []).map((o: any) => { const { _source, _remplaces, ...r } = o ?? {}; return r; })) };
}
