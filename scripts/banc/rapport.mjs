// Le rapport du banc (docs/banc-conversation.md) : statut du premier rapport, statut final, résultat observé, pour chacun
// des 100 numéros, avec les reformulations et les variantes tenues à part.
// node scripts/banc/rapport.mjs <bilan final.json> <version> <environnement> [notes.json]
import { readFileSync, writeFileSync } from "node:fs";
const [, , fFinal, version, env, fNotes] = process.argv;
const I = JSON.parse(readFileSync(new URL("./bilan-initial.json", import.meta.url), "utf8")).bilan, F = JSON.parse(readFileSync(fFinal, "utf8"));
const N = fNotes ? JSON.parse(readFileSync(fNotes, "utf8")) : {};
const ini = new Map(I.map((x) => [x.n, x])), fin = new Map(F.bilan.map((x) => [x.n, x]));
const e = (x, n = 170) => String(x ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").trim().slice(0, n);
const aboutit = (x) => x && x.ok && ["exécuté et vérifié", "question correctement résolue"].includes(x.statut);
const manques = I.filter((x) => x.statut === "capacité manquante"), clarifs = I.filter((x) => x.statut === "clarification pertinente"), creation = I.filter((x) => x.g === "B");
const nManques = manques.filter((x) => aboutit(fin.get(x.n))).length, nClar = clarifs.filter((x) => fin.get(x.n)?.clarification?.aboutie || (aboutit(fin.get(x.n)) && fin.get(x.n)?.premier)).length;
const nCrea = creation.filter((x) => aboutit(fin.get(x.n))).length;
const tous = F.bilan.filter((x) => x.n <= 100), aTort = tous.filter((x) => x.aTort || x.reformulation?.aTort || x.tenue?.aTort);
const re = tous.filter((x) => x.reformulation), te = tous.filter((x) => x.tenue);
let o = `# Banc de conversation de l'atelier : 100 demandes, sans IA\n\n`;
o += `## Bilan\n\n`;
o += `- **Capacités manquantes du premier rapport qui fonctionnent maintenant : ${nManques} sur ${manques.length}.**\n`;
o += `- **Clarifications qui aboutissent au résultat demandé après la réponse du client : ${nClar} sur ${clarifs.length}.**\n`;
o += `- **Créations de site vérifiées : ${nCrea} sur ${creation.length}.**\n`;
o += `- **Modifications à tort : ${aTort.length}. Tentatives d'appel à l'IA : ${F.appelsIA}.**\n`;
o += `- Statut final des 100 : ${["exécuté et vérifié", "question correctement résolue", "clarification pertinente", "capacité manquante", "échec", "non testé"].map((s) => `${s} ${tous.filter((x) => x.statut === s).length}`).join(" · ")}.\n`;
o += `- Reformulations (une par numéro, écrites avec les scénarios) : ${re.filter((x) => x.reformulation.ok).length} sur ${re.length}. Variantes tenues à part (écrites après les règles, jamais utilisées pour les corriger) : ${te.filter((x) => x.tenue.ok).length} sur ${te.length}.\n\n`;
o += `Vérifié sur la version \`${version}\` (branche main), environnement : ${env}.\n\n`;
if (N.avant) o += N.avant + "\n\n";
o += `## Les 100 numéros\n\nStatut initial = premier rapport (6 déc. 2026, 16 h). Pour une clarification : la question était-elle pertinente, et la demande a-t-elle abouti après la réponse du client.\n\n`;
o += `| # | Gr. | Demande | Statut initial | Statut final | Résultat observé | Clarification (pertinente / aboutie) | Reformulation | Variante tenue à part |\n|---|---|---|---|---|---|---|---|---|\n`;
for (const n of [...new Set([...ini.keys(), ...fin.keys()])].filter((k) => k <= 100).sort((a, b) => a - b)) {
  const a = ini.get(n), b = fin.get(n);
  const cl = b?.clarification ? `« ${e(b.clarification.question, 70)} » → client : « ${e(b.clarification.reponseClient, 50)} » ; pertinente ${b.clarification.pertinente ? "oui" : "non"} ; aboutie ${b.clarification.aboutie ? "oui" : "non"}` : "—";
  o += `| ${n} | ${b?.g ?? a?.g} | ${e(b?.message ?? a?.message, 90)} | ${a?.statut ?? "—"} | ${b?.statut ?? "—"} | ${e(b?.detail ?? N[n])} | ${cl} | ${b?.reformulation ? `${b.reformulation.ok ? "✓" : "✗"} « ${e(b.reformulation.message, 60)} »` : "—"} | ${b?.tenue ? `${b.tenue.ok ? "✓" : "✗"} « ${e(b.tenue.message, 60)} »${b.tenue.ok ? "" : ` : ${e(b.tenue.detail, 90)}`}` : "—"} |\n`;
}
const ex = fin.get(101); if (ex) o += `\n**Exemple du brief** (« Mets Réserver en orange » → « Celui sous les tarifs, juste sur téléphone ») : ${ex.statut} — ${e(ex.detail, 300)}.\n`;
o += `\n## Modifications à tort\n\n${aTort.length ? aTort.map((x) => `- ${x.n} : ${e(x.detail)}`).join("\n") : "Aucune. Contrôle : sur chaque question, clarification ou capacité manquante, le projet, la version publiée, les vidéos et les fiches des logiciels sont comparés avant et après ; pendant une clarification, rien ne doit changer avant la réponse du client."}\n`;
if (N.apres) o += `\n${N.apres}\n`;
writeFileSync(new URL("../../docs/banc-conversation.md", import.meta.url), o);
console.log(`rapport écrit : manques ${nManques}/${manques.length}, clarifications ${nClar}/${clarifs.length}, création ${nCrea}/${creation.length}, à tort ${aTort.length}, IA ${F.appelsIA}`);
