// Un e-mail automatique écrit sur une seule ligne part tout de suite ; un e-mail sans contenu ouvre la relecture (22 déc. 2026)
import assert from "node:assert/strict";
import { build } from "esbuild";
const r = await build({ entryPoints: ["src/lib/appShell.js"], bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const { appHtml } = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const page = appHtml({ spec: { nom: "Essai", collections: [], ecrans: [{ id: "a", titre: "A", code: "return null" }] }, appId: "x", api: "https://x.test", slug: "x" });
const ligne = (d) => { const l = page.split("\n").find((x) => x.startsWith(d)); assert.ok(l, d + " introuvable dans la page livrée"); return l; };
// Les deux vraies lignes de la page livrée au client, avec un envoi et une relecture simulés
const essai = async (m) => { const vu = []; await new Function("B", "relire", "envoyerMail", ligne("const mailVide =") + "\n" + ligne("const email =") + "\nreturn email;")({}, async (x) => (vu.push("relecture"), x), async () => vu.push("envoi"))(m); return vu.join("+"); };
const direct = ["Bonjour Marie, votre rendez-vous est confirmé pour demain à 10 h.", "Bonjour Marie. Votre rendez-vous est confirmé pour demain à 10 h.", "Bonjour Marie votre rendez-vous de demain est confirmé, à bientôt", "Bonjour,\n\nVotre facture est disponible dans votre espace.\n\nCordialement", "Votre facture est disponible dans votre espace."];
const vides = ["", "Bonjour", "Bonjour Marie,\n\n\n\nCordialement,\nLe Cabinet", "Bonjour Dr. Jean-Philippe Delacroix,\n\nCordialement", "Bonjour Marie Dupont\n\nCordialement, l'équipe du salon"];
for (const texte of direct) assert.equal(await essai({ a: "m@x.fr", texte }), "envoi", texte);
for (const texte of vides) assert.equal(await essai({ a: "m@x.fr", texte }), "relecture+envoi", texte);
assert.equal(await essai({ texte: "", quand: "2027-01-01" }), "envoi", "un e-mail programmé ne passe jamais par la relecture");
console.log("e-mail sur une ligne : OK");
