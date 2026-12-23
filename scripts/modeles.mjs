// Génère supabase/functions/_shared/modeles-code.ts à partir des écrans écrits à la main (modeles/<modele>/*.js)
import fs from "fs";
import path from "path";
import { calculer } from "../supabase/functions/_shared/composition.mjs"; // le même calcul est vérifié au serveur et joué dans la page
const racine = new URL("../modeles/", import.meta.url).pathname;
const out = {};
// modeles/_commun.js : éléments de design partagés par TOUS les modèles (cartes d'indicateurs, avatars, menus « ⋯ »…)
const global = fs.existsSync(path.join(racine, "_commun.js")) ? fs.readFileSync(path.join(racine, "_commun.js"), "utf8") + "\n" : "";
for (const m of fs.readdirSync(racine)) {
  const dir = path.join(racine, m);
  if (!fs.statSync(dir).isDirectory()) continue;
  // _commun.js (facultatif) : éléments de design partagés, ajoutés en tête de chaque écran du modèle
  const commun = global + (fs.existsSync(path.join(dir, "_commun.js")) ? fs.readFileSync(path.join(dir, "_commun.js"), "utf8") + "\n" : "");
  out[m] = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith(".js") && !f.startsWith("_")).map((f) => [f.replace(/\.js$/, ""), commun + fs.readFileSync(path.join(dir, f), "utf8")]));
}
fs.writeFileSync(new URL("../supabase/functions/_shared/modeles-code.ts", import.meta.url).pathname, `// Généré par scripts/modeles.mjs : ne pas modifier à la main (modifier modeles/<modele>/*.js puis relancer le script)\nexport const MODELES_CODE: Record<string, Record<string, string>> = ${JSON.stringify(out)};\n`);
// Début commun des 121 écrans de la bibliothèque : retiré quand un écran sert de référence à l'IA (8 000 caractères par appel sinon)
fs.writeFileSync(new URL("../supabase/functions/_shared/modeles-prelude.ts", import.meta.url).pathname, "// Généré par scripts/modeles.mjs (modeles/_commun.js)\nexport const PRELUDE = " + JSON.stringify(global) + ";\n");
// Le moteur Build v2 dispose de ses propres primitives : les anciens modèles gardent
// leur rendu historique tandis que les nouveaux SaaS bénéficient des améliorations.
const pro = fs.readFileSync(path.join(racine, "_pro.js"), "utf8") + "\n" + fs.readFileSync(path.join(racine, "_periode.js"), "utf8") + "\n//@familles\n" + fs.readFileSync(path.join(racine, "_familles.js"), "utf8") + "\n" + fs.readFileSync(path.join(racine, "_objets.js"), "utf8") + "\n";
fs.writeFileSync(new URL("../supabase/functions/_shared/modeles-commun.ts", import.meta.url).pathname, "// Généré par scripts/modeles.mjs (modeles/_pro.js) : composants professionnels donnés aux écrans écrits par l'IA\nexport const COMMUN = " + JSON.stringify(pro) + ";\n");
fs.writeFileSync(new URL("../src/lib/composantsPro.js", import.meta.url).pathname, "// Généré par scripts/modeles.mjs (modeles/_pro.js) : composants professionnels donnés aux écrans écrits par l'IA\nexport const COMMUN = " + JSON.stringify(pro) + ";\n");
fs.writeFileSync(new URL("../src/lib/socleCode.js", import.meta.url).pathname, "// Généré par scripts/modeles.mjs (modeles/_socle.js)\nexport const CODE_SOCLE = " + JSON.stringify(fs.readFileSync(path.join(racine, "_socle.js"), "utf8")) + ";\n");
fs.writeFileSync(new URL("../src/lib/siteProCode.js", import.meta.url).pathname, "// Généré par scripts/modeles.mjs (modeles/_site.js) : page de vente du Design Engine\nexport const CODE_SITE_PRO = " + JSON.stringify("const calculer = " + calculer.toString() + ";\n" + fs.readFileSync(path.join(racine, "_site.js"), "utf8")) + ";\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${Object.keys(v).length} écrans`).join(", "));

// Écrans de référence par métier, écrits avec le kit professionnel : donnés en exemple à l'IA, et joués par le robot (scripts/qualite/exemple.mjs)
{ const d = path.join(racine, "_metiers"), o = Object.fromEntries(fs.readdirSync(d).filter((f) => f.endsWith(".js")).sort().map((f) => [f.replace(/\.js$/, ""), fs.readFileSync(path.join(d, f), "utf8")]));
  fs.writeFileSync(new URL("../supabase/functions/_shared/modeles-metiers.ts", import.meta.url).pathname, "// Généré par scripts/modeles.mjs (modeles/_metiers)\nexport const METIERS_ECRANS: Record<string, string> = " + JSON.stringify(o) + ";\n"); }
