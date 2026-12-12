// Banc créatif (lot C9) : note les créations de Bingoo! avec le même calcul que l'audit Mingoo (constats mesurés, note sur 100,
// aucune IA), puis range les défauts par type de création pour le lot D10 (finitions du Studio).
// Volet A (sans IA, dès maintenant) : les créations déjà construites, auditées par le robot « audit-sites » (vrai Chrome, ordinateur + iPhone).
// Volet B (avec IA, après recharge) : les scénarios de creatif-scenarios.json, construits puis audités de la même façon.
// Usage : node scripts/banc/creatif.mjs [fichier.json]   (sans fichier : lecture en base avec SUPABASE_ACCESS_TOKEN)
// Sortie : rapport Markdown sur la sortie standard (+ banc-creatif.json à côté du fichier d'entrée).
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "banc-creatif-"));
await build({ stdin: { contents: `export { constats, note } from "./supabase/functions/_shared/mingoo-audit.ts";`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, format: "esm", platform: "node", outfile: join(dir, "a.mjs"), logLevel: "error",
  plugins: [{ name: "vide", setup(b) { b.onResolve({ filter: /core\.ts$|mingoo-presence\.ts$/ }, (a) => ({ path: a.path, namespace: "vide" })); b.onLoad({ filter: /.*/, namespace: "vide" }, () => ({ contents: "export const admin={};export const quota=()=>0;export const publicPage=()=>null;", loader: "js" })); } }] });
const { constats, note } = await import(pathToFileURL(join(dir, "a.mjs")).href);

async function lireBase() {
  const tok = process.env.SUPABASE_ACCESS_TOKEN; if (!tok) throw new Error("SUPABASE_ACCESS_TOKEN absent (ou donner un fichier JSON)");
  const r = await fetch("https://api.supabase.com/v1/projects/fbsjbnnmzazylmquzryo/database/query", { method: "POST", headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: "select nom, url, statut, erreur, resultat from mingoo_audits_v1 where nom like 'Banc C9%' order by demande_at" }) });
  if (!r.ok) throw new Error("lecture impossible " + r.status);
  return r.json();
}

/** Agrège les audits : note par création, moyenne par type, défauts les plus fréquents (ce que D10 doit corriger d'abord). */
export function agreger(lignes) {
  const parType = new Map(), defauts = new Map(), creations = [];
  for (const l of lignes) {
    const type = (String(l.nom).match(/^Banc C9 · ([^·]+) ·/) ?? [])[1]?.trim() ?? "autre";
    if (l.statut !== "fait") { creations.push({ type, nom: l.nom, url: l.url, note: null, etat: l.statut === "erreur" ? `erreur : ${l.erreur}` : l.statut }); continue; }
    const c = constats(l.resultat), n = note(c);
    creations.push({ type, nom: l.nom, url: l.url, note: n, bloquants: c.filter((k) => k.niveau === "bloquant").map((k) => k.texte) });
    const t = parType.get(type) ?? { notes: [], total: 0 }; t.notes.push(n); parType.set(type, t);
    for (const k of c) { const cle = `${type} | ${k.niveau} | ${k.axe} | ${k.texte}`; defauts.set(cle, (defauts.get(cle) ?? 0) + 1); }
  }
  const types = [...parType].map(([type, t]) => ({ type, audits: t.notes.length, moyenne: Math.round(t.notes.reduce((a, b) => a + b, 0) / t.notes.length), min: Math.min(...t.notes) }));
  const priorites = [...defauts].map(([cle, n]) => { const [type, niveau, axe, texte] = cle.split(" | "); return { type, niveau, axe, texte, n }; })
    .sort((a, b) => ({ bloquant: 0, important: 1, conseil: 2 }[a.niveau] - { bloquant: 0, important: 1, conseil: 2 }[b.niveau]) || b.n - a.n);
  return { types, priorites, creations, en_attente: creations.filter((c) => c.note === null && !String(c.etat).startsWith("erreur")).length };
}

export function markdown(a) {
  return [`# Banc créatif — ${new Date().toISOString().slice(0, 10)}`, "",
    "| Type | Créations notées | Note moyenne /100 | Plus basse |", "| --- | --- | --- | --- |",
    ...a.types.map((t) => `| ${t.type} | ${t.audits} | ${t.moyenne} | ${t.min} |`), "",
    a.en_attente ? `${a.en_attente} audit(s) encore en attente du robot.` : "", "",
    "## Défauts à corriger (lot D10), du plus grave au plus fréquent", "",
    "| Type | Gravité | Axe | Défaut | Créations touchées |", "| --- | --- | --- | --- | --- |",
    ...a.priorites.map((p) => `| ${p.type} | ${p.niveau} | ${p.axe} | ${p.texte} | ${p.n} |`), "",
    "## Détail", "", ...a.creations.map((c) => `- ${c.nom} — ${c.note ?? c.etat}${c.note !== null ? "/100" : ""} — ${c.url}`)].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fichier = process.argv[2];
  const lignes = fichier ? JSON.parse(readFileSync(fichier, "utf8")) : await lireBase();
  const a = agreger(lignes);
  if (fichier) writeFileSync(fichier.replace(/\.json$/, "") + ".banc-creatif.json", JSON.stringify(a, null, 1));
  console.log(markdown(a));
}
