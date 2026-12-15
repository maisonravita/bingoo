// Relève la configuration de chaque modèle fait avec la fabrique (thème, premier écran, blocs, textes d'exemple) dans
// supabase/functions/_shared/modeles-fabrique.json : le moteur de sites compose le site d'un membre avec ces blocs.
// Lancer après chaque nouveau modèle : node scripts/modeles/_configs.mjs
import fs from "node:fs";
import { CONFIGS } from "../../supabase/functions/_shared/fabrique.js";
const dir = new URL(".", import.meta.url).pathname;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".mjs") && !x.startsWith("_"))) await import(dir + f).catch(() => null);
const out = Object.fromEntries([...CONFIGS.entries()].sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(new URL("../../supabase/functions/_shared/modeles-fabrique.json", import.meta.url), JSON.stringify(out));
// La liste des modèles faits de blocs (petite : lue aussi par la page d'accueil) : ils passent devant les anciens
fs.writeFileSync(new URL("../../supabase/functions/_shared/modeles-fabrique-ids.json", import.meta.url), JSON.stringify(Object.keys(out).sort()));
console.log(Object.keys(out).length, "modèles,", Math.round(JSON.stringify(out).length / 1024), "Ko");
