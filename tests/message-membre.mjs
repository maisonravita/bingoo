import assert from "node:assert/strict";
import { messageMembre } from "../src/lib/messageMembre.js";
for (const t of ["IA : Your credit balance is too low to access the Anthropic API.", "Insufficient credits. Purchase credit packs to continue.", "Unexpected token < in JSON at position 0", "Edge Function returned a non-2xx status code", 'duplicate key value violates unique constraint "x"', ""]) assert.match(messageMembre(t), /réessaie/);
const vrai = "Le SMS n'est pas possible.\n\n-   **SMS :** Bingoo n'envoie pas de SMS.";
assert.equal(messageMembre(vrai), "Le SMS n'est pas possible. SMS : Bingoo n'envoie pas de SMS.");
assert.equal(messageMembre("Ton offre comprend 3 projets et ils sont déjà utilisés."), "Ton offre comprend 3 projets et ils sont déjà utilisés.");
console.log("message-membre : ok");
