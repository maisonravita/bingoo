import assert from "node:assert/strict";
import { controlesDesign } from "../src/lib/controlesDesign.js";
// Geometry supplied by a minimal DOM fixture; browser dimensions themselves are tested in the visual bank.
globalThis.innerWidth = 390;
globalThis.innerHeight = 844;
globalThis.scrollY = 0;
globalThis.document = { createElement: () => ({ getContext: () => null }), elementsFromPoint: () => [], documentElement: { scrollWidth: 390 } };
const style = { visibility: "visible", display: "block", opacity: "1", backgroundColor: "rgb(255,255,255)", backgroundImage: "none", color: "rgb(0,0,0)", fontSize: "16px", fontWeight: "400", overflowX: "visible", overflowY: "visible", textOverflow: "clip", position: "static", cursor: "pointer" };
globalThis.getComputedStyle = el => ({ ...style, ...el.css });
function el(tagName, innerText, options = {}) {
  const box = { width: 200, height: 24, left: 20, right: 220, top: 20, bottom: 44, ...options.box };
  return { tagName, innerText, nodeType: 1, childNodes: innerText ? [{ nodeType: 3, textContent: innerText }] : [], parentElement: null,
    getBoundingClientRect: () => box, getClientRects: () => [box], getAttribute: name => name === "alt" ? "Photo" : null, hasAttribute: name => name === "alt",
    matches: selector => selector.split(",").some(s => s.trim().toUpperCase() === tagName), closest: () => null, contains: () => false,
    clientWidth: 200, scrollWidth: 200, clientHeight: 24, scrollHeight: 24, ...options };
}
const audit = (...elements) => controlesDesign({ querySelectorAll: () => elements, innerText: elements.map(e => e.innerText).join(" ") });
const title = el("H1", "Votre agenda se remplit pendant que vous travaillez", { scrollHeight: 80, css: { overflowY: "hidden" } });
assert.ok(audit(title).some(m => /Texte coupé/.test(m)), "Un titre coupé verticalement doit être refusé");
assert.ok(!audit(el("H1", "Titre entier")).some(m => /Texte coupé/.test(m)));
const broken = el("IMG", "", { complete: true, naturalWidth: 0, currentSrc: "https://example.invalid/logo.png" });
assert.ok(audit(broken).some(m => /Image.*charg/.test(m)), "Une image cassée ne peut pas passer le contrôle");
const loading = el("IMG", "", { complete: false, naturalWidth: 0, currentSrc: "https://example.invalid/logo.png" });
assert.ok(!audit(loading).some(m => /Image.*charg/.test(m)), "Ne pas confondre chargement et échec");
const left = el("P", "Texte hors écran", { box: { left: -40, right: 160 } });
assert.ok(audit(left).some(m => /dépasse de l'écran/.test(m)), "Le contenu décalé à gauche doit être refusé");
console.log("design-engine : 5 cas de contrôle visuel validés");
