// Construit les deux versions de Business Lens à envoyer au Chrome Web Store (14 déc. 2026, Jean : « fais 2 versions ») :
//  - 1.0.0 « légère » : panneau latéral, page des tarifs, outils repérés, historique, Espion, devis fournisseurs.
//    Autorisations : activeTab, scripting, storage, sidePanel (pas d'accès à l'historique de navigation).
//  - 1.1.0 « complète » : en plus, la pastille « revenu vérifié » sur l'icône (autorisation tabs) et le clic droit sur une pub (contextMenus).
// Usage : node scripts/business-lens-zip.mjs [dossier de sortie]  → Business-Lens-1.0.0.zip et Business-Lens-1.1.0.zip
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const SRC = path.resolve("business-lens"), OUT = path.resolve(process.argv[2] ?? "dist-extension");
const FICHIERS = ["background.js", "session.js", "panel.html", "panel.css", "panel.js", "icon16.png", "icon48.png", "icon128.png"];
const base = JSON.parse(fs.readFileSync(path.join(SRC, "manifest.json"), "utf8"));
const versions = [
  { version: "1.0.0", complet: false, permissions: ["activeTab", "scripting", "storage", "sidePanel"] },
  { version: "1.1.0", complet: true, permissions: ["activeTab", "scripting", "storage", "sidePanel", "tabs", "contextMenus"] },
];
fs.mkdirSync(OUT, { recursive: true });
for (const v of versions) {
  const dir = path.join(OUT, `business-lens-${v.version}`);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  for (const f of FICHIERS) fs.copyFileSync(path.join(SRC, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, "config.js"), `self.LENS_COMPLET = ${v.complet};\n`);
  fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ ...base, version: v.version, permissions: v.permissions }, null, 2));
  const zip = path.join(OUT, `Business-Lens-${v.version}.zip`);
  fs.rmSync(zip, { force: true });
  execFileSync("zip", ["-qr", zip, "."], { cwd: dir });
  console.log(zip, fs.statSync(zip).size, "octets");
}
