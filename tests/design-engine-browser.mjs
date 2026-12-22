import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { controlesDesign } from "../src/lib/controlesDesign.js";
// La machine d'intégration n'a pas les navigateurs de Playwright, mais elle a Chrome
const req = createRequire(import.meta.url);
let chromium; try { ({ chromium } = req("playwright")); } catch { ({ chromium } = req("playwright-core")); }
const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
try {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    try {
      const fixture = async markup => {
        await page.setContent('<style>body{margin:0;background:white;color:#111;font:16px sans-serif}main{padding:16px} h1{font-size:30px;line-height:36px;margin:0}p{margin:0}</style><main id="zone">'+markup+'</main>');
        return page.evaluate(({ code }) => new Function("return ("+code+")")()(document.querySelector("#zone")), { code: controlesDesign.toString() });
      };
      assert.ok((await fixture('<h1 style="height:16px;overflow:hidden">Votre agenda de réservation</h1>')).some(x => /Texte coupé/.test(x)), "Titre tronqué à "+width);
      assert.ok((await fixture('<img alt="Logo du SaaS" width="100" height="70" src="data:image/png;base64,invalid">')).some(x => /Image non chargée/.test(x)), "Image cassée à "+width);
      assert.ok((await fixture('<p style="position:relative;left:-42px;width:220px">Contenu hors écran</p>')).some(x => /dépasse de l’écran|dépasse de l'écran/.test(x)), "Débordement gauche à "+width);
      assert.deepEqual(await fixture('<h1>Mon agenda</h1><p style="margin-top:16px">Vos rendez-vous à venir.</p>'), [], "Rendu sain à "+width);
      console.log("Contrôle visuel Chromium : "+width+" px");
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
