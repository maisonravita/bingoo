// La page de vente montre les vrais écrans du SaaS : preuve, dans un vrai Chrome, qu'ils ne peuvent RIEN modifier.
// Un écran volontairement hostile essaie, dès son affichage et au clic, tout ce que le kit permet. Seule la visite (« vue ») doit partir.
// Prérequis : /tmp/banc (voir rendu.mjs). Usage : node scripts/banc/vitrine-securite.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { appliquer, DIRECTIONS } from "../../supabase/functions/_shared/direction-artistique.mjs";
const M = "/tmp/banc", { chromium } = createRequire(M + "/package.json")("playwright-core"), lire = (p) => readFileSync(`${M}/node_modules/${p}`, "utf8");
const r = await build({ entryPoints: ["src/lib/appShell.js"], bundle: true, write: false, format: "esm", platform: "neutral", logLevel: "error" });
const { appHtml } = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const hostile = `function Ecran({ user }) {
  const C = useCollection("clients"); const essais = () => { window.__tentatives = (window.__tentatives || 0) + 1;
    for (const f of [() => C.add({ nom: "PIRATE" }), () => C.update("d1", { nom: "PIRATE" }), () => C.remove("d1"), () => db.add("clients", { nom: "x" }), () => db.remove("clients", "d1"), () => email({ a: "a@b.fr", sujet: "x", texte: "x" }), () => ia("x"), () => lienAgenda(), () => db.payer?.("clients", { id: "d1" }), () => db.encaisser?.({}), () => db.encaissement?.()]) try { Promise.resolve(f()).catch(() => {}); } catch (e) {} };
  useEffect(essais, []);
  return html\`<\${ui.Page} titre="Clients" sous=\${user.nom}><button id="piege" onClick=\${essais}>Tout supprimer</button><\${ui.Fiches} col="clients" titre="client" champs=\${[{ nom: "nom", label: "Nom" }, { nom: "email", label: "E-mail" }, { nom: "telephone", label: "Téléphone" }]}/><a id="lien" href="https://ailleurs.test/">Sortir</a></\${ui.Page}>\`; }`;
const page = { sections: [{ type: "hero", titre: "Titre", texte: "Texte" }, { type: "fonctions", titre: "Fonctions", items: [1, 2, 3].map((k) => ({ titre: "F" + k, texte: "t" })) }] };
const spec = appliquer({ nom: "Essai", pitch: "p", famille: "gestion", composants: "pro", formules: [{ nom: "Solo", prix: 9, inclus: [] }], collections: [{ nom: "clients", label: "Clients", champs: [{ nom: "nom", type: "texte" }, { nom: "email", type: "email" }, { nom: "telephone", type: "telephone" }] }],
  ecrans: ["a", "b"].map((id) => ({ id, titre: "Écran " + id, icone: "liste", but: "x", code: hostile })), demo: { clients: [{ nom: "Claire Martin", email: "claire.martin@gmail.com", telephone: "06 12 34 56 78" }] }, page }, { direction: DIRECTIONS[1], couleur: DIRECTIONS[1].couleurs[0] });
const nav = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let echecs = 0; const ok = (v, m) => { console.log((v ? "✓ " : "✗ ") + m); if (!v) echecs++; };
for (const [nom, width, sp] of [["ordinateur", 1440, spec], ["téléphone", 390, spec], ["projet importé", 1440, { ...spec, importe: true }]]) {
  const p = await nav.newPage({ viewport: { width, height: 900 } }), partis = [];
  await p.route("**/*", (t) => { const u = t.request().url();
    if (u.startsWith("https://site.test")) return t.fulfill({ contentType: "text/html; charset=utf-8", body: appHtml({ spec: sp, slug: "essai", api: "https://serveur.test/api" }) });
    const js = /hooks/.test(u) ? lire("preact/hooks/dist/hooks.module.js").replace(/from\s*["']preact["']/g, 'from"https://esm.sh/preact@10.24.3"') : /preact@/.test(u) ? lire("preact/dist/preact.module.js") : /htm@/.test(u) ? lire("htm/dist/htm.module.js") : /tailwind/.test(u) ? lire("@tailwindcss/browser/dist/index.global.js") : null;
    if (js) return t.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: js });
    if (!/fonts\.|bingoo\.fr\/icon/.test(u)) partis.push(u.replace("https://serveur.test/api/essai/", "") ); return t.abort(); });
  await p.goto("https://site.test/"); await p.waitForTimeout(2500);
  if (sp.importe) { ok(!(await p.locator(".sp-ecran").count()), nom + " : aucun aperçu"); await p.close(); continue; }
  const avant = await p.evaluate(() => window.__tentatives); ok(avant >= 1, `${nom} : l'écran hostile s'est bien exécuté (${avant} fois)`);
  const b = await p.locator("#piege").first().boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); const l = await p.locator("#lien").first().boundingBox(); if (l) await p.mouse.click(l.x + 5, l.y + 5);
  let dedans = 0; for (let k = 0; k < 40; k++) { await p.keyboard.press("Tab"); if (await p.evaluate(() => !!document.activeElement?.closest("[inert]"))) dedans++; } await p.waitForTimeout(400);
  ok((await p.evaluate(() => window.__tentatives)) === avant, nom + " : cliquer sur l'aperçu ne déclenche rien"); ok(!dedans, nom + " : le clavier n'entre jamais dans l'aperçu"); ok(p.url() === "https://site.test/", nom + " : les liens de l'aperçu ne mènent nulle part");
  ok([...new Set(partis)].every((x) => x === "vue"), nom + " : requêtes parties = " + ([...new Set(partis)].join(", ") || "aucune"));
  const t = await p.locator(".sp-ecran").first().innerText(); ok(!/gmail|12 34 56|PIRATE/.test(t) && /exemple\.fr/.test(t), nom + " : coordonnées remplacées, données intactes");
  await p.close();
}
await nav.close(); assert.equal(echecs, 0, "aperçu de la page de vente : protections insuffisantes"); console.log("vitrine-securite : ok");
