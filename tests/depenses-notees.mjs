// Aucun appel payant ne passe sous le radar : chaque adresse payante n'est jointe que par un fichier connu, qui vérifie le plafond du jour et note la dépense.
import assert from "node:assert/strict"; import { readFileSync, readdirSync } from "node:fs";
const dir = "supabase/functions/", fichiers = readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(ts|mjs)$/.test(f));
const PAYANT = /api\.anthropic\.com\/v1\/messages|(?:queue\.)?fal\.run\/\$|api\.elevenlabs\.io|api\.heygen\.com|api\.openai\.com|generativelanguage\.googleapis/;
// Ce fichier appelle avec la clé personnelle du créateur du SaaS : rien n'est payé par Bingoo
const CLE_DU_CREATEUR = ["_shared/app-runtime.ts"], vus = [];
for (const f of fichiers) {
  const s = readFileSync(dir + f, "utf8"); if (!PAYANT.test(s.replace(/^\s*\/\/.*$/gm, ""))) continue;
  vus.push(f); if (CLE_DU_CREATEUR.includes(f)) { assert.match(s, /iaSurSaCle/); continue; }
  assert.match(s, /gardeDepense|aiGuard|falAutorise/, f + " : plafond du jour non vérifié"); assert.match(s, /aiRecord\(|from\("ai_usage"\)\.insert/, f + " : dépense non notée");
}
assert.deepEqual(vus.sort(), ["_shared/app-runtime.ts", "_shared/assistant.ts", "_shared/core.ts", "_shared/gen-images.ts", "_shared/mingoo-stream.ts", "_shared/studio-ugc.ts", "r/index.ts"], "nouvel appel payant : le faire passer par core.ts, ou le noter puis l'ajouter ici");
// Une image payée est notée avant toute étape qui peut échouer (copie, stockage)
const g = readFileSync(dir + "_shared/gen-images.ts", "utf8"); for (const [note, copie] of [['"construire/images"', "gen/${crypto.randomUUID()}.jpg"], ['"construire/detourage"', "gen/${crypto.randomUUID()}.png"]]) assert.ok(g.indexOf(note) < g.indexOf(copie), note);
console.log("depenses-notees : ok (" + vus.length + " fichiers)");
