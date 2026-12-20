import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { lireZip, trierSite, trierSources, nomDuZip, typeDe } from "../src/lib/importZip.js";

const zip = zipSync({
  "projet/package.json": strToU8('{"name":"x"}'),
  "projet/package-lock.json": strToU8("{}"),
  "projet/index.html": strToU8('<script type="module" src="/src/main.jsx"></script>'),
  "projet/src/main.jsx": strToU8("export default 1"),
  "projet/node_modules/react/index.js": strToU8("x"),
  "projet/dist/index.html": strToU8('<html><head></head><body><script src="./assets/a.js"></script></body></html>'),
  "projet/dist/assets/a.js": strToU8("console.log(1)"),
  "projet/dist/logo.png": new Uint8Array([1, 2, 3]),
  "__MACOSX/projet/._x": strToU8("x"),
});
const fichiers = lireZip(zip);
assert.ok(!fichiers.some((f) => f.chemin.includes("node_modules") || f.chemin.includes("__MACOSX")));

const site = trierSite(fichiers);
assert.equal(site.racine, "projet/dist/");
assert.deepEqual(site.fichiers.map((f) => f.chemin).sort(), ["assets/a.js", "index.html", "logo.png"]);
assert.equal(site.nonCompile, false);
assert.equal(typeDe("a.JS"), "application/javascript");

// Sans dossier compilé : l'index.html racine est pris, et signalé comme non compilé
const brut = trierSite(lireZip(zipSync({ "index.html": strToU8('<script type="module" src="/src/main.tsx"></script>'), "src/main.tsx": strToU8("x") })));
assert.equal(brut.nonCompile, true);
assert.throws(() => trierSite(lireZip(zipSync({ "a.js": strToU8("x") }))), /index\.html/);

const sources = trierSources(fichiers);
const chemins = sources.fichiers.map((f) => f.chemin);
assert.ok(chemins.includes("projet/src/main.jsx") && chemins.includes("projet/package.json"));
assert.ok(!chemins.some((c) => c.includes("lock") || c.includes("/dist/")));
assert.equal(chemins[0], "projet/src/main.jsx");

assert.equal(nomDuZip("mon-super_projet.zip"), "mon super projet");
assert.throws(() => lireZip(new Uint8Array([1, 2, 3])), /ZIP/);
console.log("import-zip : ok");
