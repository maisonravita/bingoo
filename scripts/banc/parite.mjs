// Parité geste manuel / Mingoo (9 déc. 2026, moteur central). Pour chaque opération prise en charge, la même demande est
// faite deux fois sur le même site : par le chat de l'atelier (parcours réel du banc : aperçu, inventaire, conversation,
// moteur de commandes) et par le geste manuel équivalent (src/lib/operationsManuelles.js). Le site obtenu doit être
// IDENTIQUE. Sans IA. Lancer : node scripts/banc/parite.mjs   (code de sortie 1 au moindre écart)
import { createRequire } from "node:module";
import { ouvrirBanc } from "./rendu.mjs";
import { nouvelleSession } from "./chat.mjs";
import { RESTO, SALON } from "./projets.mjs";
import { opTexte, opStyle, opsOrdre } from "../../src/lib/operationsManuelles.js";

const MOD = process.env.BANC_MODULES || "/tmp/banc";
createRequire(MOD + "/package.json")("esbuild").buildSync({ entryPoints: ["supabase/functions/_shared/atelier-commandes.ts"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/parite-ac.mjs", logLevel: "error" });
const { executer } = await import(MOD + "/parite-ac.mjs?" + Date.now());

const banc = await ouvrirBanc();
const inventaire = async (spec) => { const s = await nouvelleSession(banc, spec); const { v, inv } = await s.voir(); await v.fermer(); return inv; };
// Le site enregistré : tout ce qui est rendu (pages, sections, styles, réglages). Les phrases « fait » ne sont pas enregistrées.
const site = (spec) => JSON.stringify(spec.site) + JSON.stringify({ couleur: spec.couleur ?? null, police: spec.police ?? null, police_titres: spec.police_titres ?? null });

const CAS = [
  { nom: "texte d'un titre", p: RESTO, choisir: (E) => E.find((e) => e.type === "titre" && e.niveau === 1),
    chat: (e) => `remplace « ${e.texte} » par « Le goût en grand »`, manuel: (e) => [opTexte({ page: e.page, section: e.section, tag: e.tag, bx: e.bx, avant: e.texte, apres: "Le goût en grand" })] },
  { nom: "couleur du texte", p: SALON, choisir: (E) => E.find((e) => e.type === "titre" && e.niveau === 1),
    chat: () => "mets ça en rouge", manuel: (e, ops) => [opStyle(e, { couleur: ops.find((o) => o.op === "style")?.css?.couleur })] },
  { nom: "fond d'un bouton (texte rendu lisible par le moteur)", p: SALON, choisir: (E) => E.find((e) => e.type === "bouton" && !e.dansMenu),
    chat: () => "mets le fond de ça en noir", manuel: (e, ops) => [opStyle(e, { fond: ops.find((o) => o.op === "style")?.css?.fond })] },
  { nom: "taille précise", p: RESTO, choisir: (E) => E.find((e) => e.type === "titre" && e.niveau === 2),
    chat: () => "mets ça en 40 px", manuel: (e) => [opStyle(e, { taille: 40 })] },
  { nom: "mettre en gras", p: SALON, choisir: (E) => E.find((e) => e.tag === "p" && e.texte?.length > 20),
    chat: () => "mets ça en gras", manuel: (e) => [opStyle(e, { gras: true })] },
  { nom: "ordre des parties", p: RESTO, choisir: (E) => E.find((e) => e.type === "section" && !e.dansMenu && !e.dansPied),
    chat: (e, _o, S) => { const L = S.filter((x) => !x.menu && !x.pied); return `déplace la partie ${L[0].titre} après la partie ${L[1].titre}`; },
    manuel: (e, _o, S, spec) => { const avant = spec.site.page.sections.map((x) => x.id), L = S.filter((x) => !x.menu && !x.pied); const apres = avant.filter((x) => x !== L[0].id); apres.splice(apres.indexOf(L[1].id) + 1, 0, L[0].id); return opsOrdre(avant, apres); } },
];

let ko = 0;
for (const c of CAS) {
  const spec = c.p(), inv = await inventaire(spec), e = c.choisir(inv.elements);
  if (!e) { console.log(`✗ ${c.nom} : élément de départ introuvable`); ko++; continue; }
  // 1. Par le chat (parcours réel)
  const s = await nouvelleSession(banc, spec); s.selection = { cle: e.cle, el: e };
  const phrase = c.chat(e, null, inv.sections);
  const r = await s.dire(phrase);
  if (r.kind !== "execute") { console.log(`✗ ${c.nom} : le chat n'a pas exécuté « ${phrase} » (${r.kind} ${r.question ?? r.erreur ?? ""})`); ko++; continue; }
  // 2. Par le geste manuel équivalent, sur le même site de départ
  const ops = c.manuel(e, r.ops ?? [], inv.sections, spec);
  if (!ops?.length || ops.some((o) => !o)) { console.log(`✗ ${c.nom} : geste manuel non traduit`); ko++; continue; }
  let m; try { m = executer(spec, ops).spec; } catch (x) { console.log(`✗ ${c.nom} : geste manuel refusé (${x.message})`); ko++; continue; }
  const pareil = site(m) === site(s.spec);
  console.log(`${pareil ? "✓" : "✗"} ${c.nom} : « ${phrase} »${pareil ? "" : `\n   chat   : ${JSON.stringify(r.ops).slice(0, 300)}\n   manuel : ${JSON.stringify(ops).slice(0, 300)}`}`);
  if (!pareil) ko++;
}
await banc.fermer();
console.log(`\nPARITÉ : ${CAS.length - ko}/${CAS.length}`);
process.exit(ko ? 1 : 0);
