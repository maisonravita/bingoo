import assert from "node:assert/strict";
import { creerFlux } from "../supabase/functions/_shared/flux-ia.mjs";
const ev = (o) => `event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`;
const debut = ev({ type: "message_start", message: { usage: { input_tokens: 10, output_tokens: 1 } } });
const outil = (i, json, fin = true) => ev({ type: "content_block_start", index: i, content_block: { type: "tool_use", id: "t" + i, name: "ecrire_ecran", input: {} } }) + ev({ type: "content_block_delta", index: i, delta: { type: "input_json_delta", partial_json: json } }) + (fin ? ev({ type: "content_block_stop", index: i }) : "");
let f = creerFlux(); const tout = debut + outil(0, '{"ecran_id":"a","code":"é1"}') + outil(1, '{"ecran_id":"b","co', false);
for (let i = 0; i < tout.length; i += 7) f.lire(tout.slice(i, i + 7)); // morceaux quelconques
let r = f.resultat(); assert.equal(r.content.length, 1); assert.equal(r.content[0].input.code, "é1"); assert.ok(r.coupe && r.inacheves === 1 && r.usage.output_tokens > 10 && r.usage.input_tokens === 10);
f = creerFlux(); f.lire(debut + outil(0, '{"a":1}') + ev({ type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 42 } })); r = f.resultat();
assert.ok(!r.coupe && r.stop_reason === "tool_use" && r.usage.output_tokens === 42);
f = creerFlux(); f.lire(debut + outil(0, '{"a":') + ev({ type: "message_delta", delta: { stop_reason: "max_tokens" }, usage: { output_tokens: 9 } })); assert.equal(f.resultat().content.length, 0, "outil tronqué : jamais exécuté");
console.log("flux-ia OK");
