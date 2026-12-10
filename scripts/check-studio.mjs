// Contrats déterministes du Studio Bingoo.
// Un geste manuel doit produire le même vocabulaire d'opérations que Mingoo,
// afin que sélection, propriétés, responsive, structure et historique restent compatibles.
import {
  opTexte, opsOrdre, opStyle, opLien, opDupliquer, opSupprimer,
  opDeplacerElement, opPageAjouter, opPageRenommer, opPageDupliquer,
  opPageSupprimer, opPageDeplacer, opAccueil, opMenuRetirer,
  opMenuAjouterPage, opStyleGlobal,
} from "../src/lib/operationsManuelles.js";

let failed = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const ko = (m, r) => { failed++; console.log(`  ✗ ${m} — ${JSON.stringify(r)}`); };
const test = (nom, fn) => { try { const r = fn(); r ? ok(nom) : ko(nom, r); } catch (e) { ko(nom, e.message); } };

const el = { page:"accueil", section:"hero", tag:"h1", bx:"hero1", texte:"Ancien titre", description:"Titre principal", index:0 };

test("édition directe du texte", () => {
  const r = opTexte({ ...el, avant:"Ancien titre", apres:"Nouveau titre" });
  return r?.op === "texte" && r.cible.bx === "hero1" && r.apres === "Nouveau titre";
});
test("style manuel précis", () => {
  const r = opStyle(el, { couleur:"#112233", taille:42, align:"center", padding:24 });
  return r?.op === "style" && r.css.couleur === "#112233" && r.css.taille === 42 && r.css.align === "center" && r.css.padding === 24;
});
test("style téléphone isolé", () => {
  const r = opStyle(el, { taille:30 }, "mobile");
  return r?.media === "mobile" && r.css.taille === 30;
});
test("style ordinateur isolé", () => {
  const r = opStyle(el, { taille:54 }, "ordi");
  return r?.media === "ordi" && r.css.taille === 54;
});
test("duplication et suppression ciblées", () => opDupliquer(el)?.cible.bx === "hero1" && opSupprimer(el)?.cible.bx === "hero1");
test("lien ciblé", () => opLien(el, "/contact")?.href === "/contact");
test("déplacement d'élément", () => {
  const r = opDeplacerElement(el, { ...el, bx:"cta1", texte:"CTA" }, "apres");
  return r?.op === "element-deplacer" && r.vers.ou === "apres" && r.vers.cible.bx === "cta1";
});
test("réorganisation des sections", () => {
  const r = opsOrdre(["hero","services","contact"], ["hero","contact","services"]);
  return Array.isArray(r) && r.length === 1 && r[0].op === "section-deplacer" && r[0].id === "contact";
});
test("gestion complète des pages", () =>
  opPageAjouter("Tarifs").op === "page-ajouter" &&
  opPageRenommer("tarifs","Nos tarifs").op === "page-renommer" &&
  opPageDupliquer("tarifs").op === "page-dupliquer" &&
  opPageSupprimer("tarifs").op === "page-supprimer" &&
  opPageDeplacer("contact","tarifs","avant").ou === "avant" &&
  opAccueil("accueil-2").op === "accueil"
);
test("navigation du site", () =>
  opMenuRetirer("tarifs").op === "menu-retirer" &&
  opMenuAjouterPage("tarifs","accueil").op === "menu-ajouter"
);
test("style global et responsive", () => {
  const r = opStyleGlobal("boutons", { arrondi:20 }, "accueil", "mobile");
  return r.op === "style-global" && r.media === "mobile" && r.page === "accueil" && r.css.arrondi === 20;
});

// Garde-fous : un geste ambigu ou invalide ne doit jamais cibler au hasard.
test("texte identique ignoré", () => opTexte({ ...el, avant:"Même", apres:"Même" }) === null);
test("élément sans identifiant refusé pour style", () => opStyle({ ...el, bx:null }, { taille:20 }) === null);
test("couleur invalide neutralisée", () => opStyle(el, { couleur:"rouge" })?.css.couleur === null);
test("ordre incohérent refusé", () => opsOrdre(["a","b"], ["a","c"]) === null);

if (failed) process.exit(1);
