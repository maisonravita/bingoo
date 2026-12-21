import assert from "node:assert/strict";
import { alleger } from "../supabase/functions/_shared/alleger-build.mjs";

// Simule une construction : à chaque tour l'IA écrit un écran (gros code), Bingoo répond par un résultat
const code = (n) => "x".repeat(6000) + n;
let msgs = [{ role: "user", content: "Construis le SaaS du dossier." }];
const envois = [];
for (let t = 0; t < 10; t++) {
  msgs = [...msgs,
    { role: "assistant", content: [{ type: "text", text: "Écran " + t }, { type: "tool_use", id: "u" + t, name: "ecrire_ecran", input: { ecran_id: "e" + t, code: code(t) } }] },
    { role: "user", content: [{ type: "tool_result", tool_use_id: "u" + t, content: "ok ".repeat(1000) + t }] }];
  envois.push(alleger(msgs));
}

const marqueurs = (m) => m.flatMap((x, i) => (Array.isArray(x.content) ? x.content : []).filter((b) => b.cache_control).map(() => i));
const sansCache = (m) => JSON.stringify(m.map((x) => ({ ...x, content: Array.isArray(x.content) ? x.content.map(({ cache_control, ...b }) => b) : x.content })));

for (let t = 1; t < envois.length; t++) {
  const avant = envois[t - 1], apres = envois[t];
  // Un seul marqueur par envoi (plus celui du système : 2 sur 4 autorisés)
  assert.equal(marqueurs(apres).length, 1);
  const i = marqueurs(avant)[0];
  // Le préfixe mis en cache au tour d'avant est strictement identique au tour d'après : le cache sert
  assert.equal(sansCache(apres.slice(0, i + 1)), sansCache(avant.slice(0, i + 1)), "préfixe modifié au tour " + t);
  // Les 4 derniers messages gardent leur code complet
  assert.ok(JSON.stringify(apres.slice(-4)).includes(code(t)));
}
// Proportion du texte envoyé qui est relu depuis le cache au dernier tour
const dernier = envois.at(-1), j = marqueurs(dernier)[0];
const part = JSON.stringify(dernier.slice(0, j + 1)).length / JSON.stringify(dernier).length;
console.log(`alleger-build : ok (préfixe stable d'un tour à l'autre ; ${Math.round(part * 100)} % de la conversation relue depuis le cache au 10e tour)`);
