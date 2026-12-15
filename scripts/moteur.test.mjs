// Tests du moteur central de l'atelier (9 déc. 2026) : identifiants stables, exécution par identifiant, réversibilité.
// Sans base, sans réseau, sans IA. Lancer : node scripts/moteur.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { RESTO, SALON } from "./banc/projets.mjs";
import { poserIds, poserIdsSpec, retirerIds, balises, sectionsDuSite } from "../src/lib/atelierIds.js";

const dir = mkdtempSync(join(tmpdir(), "moteur-"));
await build({ entryPoints: ["supabase/functions/_shared/atelier-commandes.ts"], bundle: true, format: "esm", platform: "neutral", outfile: join(dir, "ac.mjs"), logLevel: "error" });
const { executer } = await import(pathToFileURL(join(dir, "ac.mjs")).href);
await build({ entryPoints: ["supabase/functions/_shared/atelier-historique.ts"], bundle: true, format: "esm", platform: "neutral", outfile: join(dir, "ah.mjs"), logLevel: "error" });
const { historiqueDe, nettoyer, annuler, ConflitAnnulation } = await import(pathToFileURL(join(dir, "ah.mjs")).href);

const tousIds = (spec) => sectionsDuSite(spec).flatMap(({ section }) => balises(section.html).map((b) => b.bx));
const sansIds = (h) => h.replace(/\sdata-bx="[a-z0-9]+"/gi, "");
const element = (spec, filtre) => {
  for (const { page, section } of sectionsDuSite(spec)) for (const b of balises(section.html)) {
    const tag = section.html.slice(b.debut, b.fin);
    if (filtre(b, tag, section)) return { page, section: section.id, tag: b.nom, bx: b.bx, html: tag };
  }
  return null;
};

for (const [nom, projet] of [["restaurant", RESTO], ["salon", SALON]]) {
  test(`${nom} : identifiants déterministes, uniques, et sans effet sur le HTML`, () => {
    const spec = projet(), a = poserIdsSpec(spec), b = poserIdsSpec(spec);
    assert.deepEqual(a, b, "deux calculs donnent les mêmes identifiants (aperçu = serveur)");
    const ids = tousIds(a);
    assert.ok(ids.length > 20, "des éléments ont reçu un identifiant");
    assert.ok(ids.every(Boolean), "chaque élément a un identifiant");
    assert.equal(new Set(ids).size, ids.length, "aucun identifiant en double");
    for (const { section } of sectionsDuSite(a)) {
      const avant = sectionsDuSite(spec).find((x) => x.section.id === section.id).section.html;
      assert.equal(sansIds(section.html), sansIds(avant), `section ${section.id} : seul l'attribut data-bx a été ajouté`);
      for (const m of section.html.matchAll(/<(style|script)\b[\s\S]*?<\/\1>/gi)) assert.ok(!/data-bx/.test(m[0]), "rien n'est posé dans <style> ou <script>");
    }
    assert.deepEqual(poserIdsSpec(a), a, "reposer les identifiants ne change rien (idempotent)");
  });

  test(`${nom} : retour en arrière exact`, () => {
    const spec = projet();
    assert.deepEqual(retirerIds(poserIdsSpec(spec)), retirerIds(spec), "retirer les identifiants rend le HTML d'origine");
  });

  test(`${nom} : les identifiants ne changent pas après une modification`, () => {
    const spec = poserIdsSpec(projet()), avant = tousIds(spec);
    const h1 = element(spec, (b) => b.nom === "h1");
    const r = executer(spec, [{ op: "style", cible: { page: h1.page, section: h1.section, tag: "h1", index: 0, bx: h1.bx }, media: "tout", css: { couleur: "#123456" } }]);
    assert.deepEqual(tousIds(r.spec), avant, "mêmes identifiants, même ordre");
    assert.ok(r.spec.site.styles.some((x) => x.bx === h1.bx && x.css?.couleur === "#123456"), "le style est rattaché à l'identifiant");
  });
}

test("le serveur retrouve les identifiants calculés par l'aperçu sur un site jamais converti", () => {
  const brut = RESTO(), apercu = poserIdsSpec(brut);
  const h1 = element(apercu, (b) => b.nom === "h1");
  // Le serveur reçoit la spec SANS identifiants (jamais modifiée) et la cible avec l'identifiant vu dans l'aperçu
  const r = executer(brut, [{ op: "style", cible: { page: h1.page, section: h1.section, tag: "h1", index: 99, bx: h1.bx }, media: "tout", css: { taille: 40 } }]);
  assert.ok(r.spec.site.styles.some((x) => x.bx === h1.bx), "même identifiant des deux côtés");
});

test("une cible par identifiant reste juste quand deux éléments ont le même texte", () => {
  const spec = poserIdsSpec(RESTO());
  const sec = sectionsDuSite(spec)[1].section;
  sec.html = sec.html.replace(/<\/section>\s*$/i, `<p data-bx="aaaaa1">Pareil</p><p data-bx="aaaaa2">Pareil</p></section>`);
  const r = executer(spec, [{ op: "texte", cible: { section: sec.id, tag: "p", index: 0, texte: "Pareil", bx: "aaaaa2" }, avant: "Pareil", apres: "Second" }]);
  const h = sectionsDuSite(r.spec).find((x) => x.section.id === sec.id).section.html;
  assert.match(h, /data-bx="aaaaa1">Pareil</, "le premier n'a pas bougé");
  assert.match(h, /data-bx="aaaaa2">Second</, "le second a changé");
});

test("un identifiant disparu est refusé clairement, sans modification partielle", () => {
  const spec = poserIdsSpec(RESTO());
  assert.throws(() => executer(spec, [{ op: "style", cible: { section: "hero", tag: "h1", index: 0, bx: "zzzzzz" }, media: "tout", css: { taille: 30 } }]), /n'existe plus/);
});

test("une partie dupliquée reçoit de nouveaux identifiants et garde l'allure de l'original", () => {
  let spec = poserIdsSpec(RESTO());
  const sec = sectionsDuSite(spec).find((x) => x.section.id !== "nav" && /<h2/i.test(x.section.html)).section;
  const h2 = element(spec, (b, _t, s) => s.id === sec.id && b.nom === "h2");
  spec = executer(spec, [{ op: "style", cible: { section: sec.id, tag: "h2", index: 0, bx: h2.bx }, media: "tout", css: { couleur: "#AA0000" } }]).spec;
  const r = executer(spec, [{ op: "section-dupliquer", id: sec.id }]);
  const ids = tousIds(r.spec);
  assert.equal(new Set(ids).size, ids.length, "aucun identifiant en double après la copie");
  const copie = sectionsDuSite(r.spec).find((x) => x.section.id === `${sec.id}-2`)?.section;
  assert.ok(copie, "la copie existe");
  const h2c = balises(copie.html).find((b) => b.nom === "h2").bx;
  assert.notEqual(h2c, h2.bx);
  assert.ok(r.spec.site.styles.some((x) => x.bx === h2c && x.css?.couleur === "#AA0000"), "la copie garde la couleur posée sur l'original");
});

test("svg : seule la balise svg reçoit un identifiant, jamais son dessin", () => {
  const h = poserIds('<div><svg viewBox="0 0 2 2"><path d="M0 0"/><circle r="1"/></svg><p>x</p></div>', "t");
  assert.equal((h.match(/data-bx/g) ?? []).length, 3);
  assert.ok(!/<path[^>]*data-bx/.test(h) && !/<circle[^>]*data-bx/.test(h));
});

test("historique : seulement les cibles touchées, aucune donnée sensible", () => {
  const spec = RESTO();
  spec.site.integrations = { calendly: "https://calendly.com/x", stripe_cle: "sk_live_51Habcdef" };
  spec.paiement = { secret: "whsec_abcdef123" };
  const avant = poserIdsSpec(spec), h1 = element(avant, (b) => b.nom === "h1");
  const sec = sectionsDuSite(avant)[1].section;
  sec.html = sec.html.replace("</section>", '<p>Notre clé sk_live_51Hxyz123 et whsec_9988aa</p></section>');
  const ops = [{ op: "style", cible: { section: h1.section, tag: "h1", index: 0, bx: h1.bx }, media: "tout", css: { couleur: "#AA0000" } }, { op: "section-masquer", page: "accueil", id: sec.id }, { op: "section-restaurer", version: 3, _source: avant }];
  const apres = executer(avant, ops.slice(0, 2)).spec;
  const h = historiqueDe(avant, apres, ops), tout = JSON.stringify(h);
  assert.ok(h.cibles.includes(`style:bx:${h1.bx}`) && h.cibles.includes("place:" + sec.id), h.cibles.join(","));
  assert.ok(!/sk_live_|whsec_|calendly|integrations|"paiement"|_source/.test(tout), "ni clé, ni intégration, ni réglage de paiement, ni copie du site");
  assert.equal(h.apres[`style:bx:${h1.bx}`][0].css.couleur, "#AA0000");
  assert.equal(h.avant["place:" + sec.id].cache, false); assert.equal(h.apres["place:" + sec.id].cache, true);
  assert.ok(tout.length < 60000, "taille raisonnable");
  assert.equal(nettoyer({ a: "rk_live_abc123", integrations: { x: 1 } }).a, "[retiré]");
});

// Stabilité des identifiants dans tous les cas : déplacer, supprimer, dupliquer, annuler (retour à une version), recharger
test("identifiants stables : déplacement, suppression, duplication, annulation, rechargement", () => {
  const v1 = poserIdsSpec(SALON()), ids1 = tousIds(v1);
  const secs = sectionsDuSite(v1).map((x) => x.section).filter((x) => x.id !== "nav");
  const p = element(v1, (b, t, s) => b.nom === "p" && s.id === secs[0].id), h = element(v1, (b) => b.nom === "h1");
  // Déplacer un élément : tous les identifiants restent, celui de l'élément déplacé compris
  const v2 = executer(v1, [{ op: "element-deplacer", cible: { section: p.section, tag: "p", index: 0, bx: p.bx }, vers: { cible: { section: h.section, tag: "h1", index: 0, bx: h.bx }, ou: "avant" } }]).spec;
  assert.deepEqual([...tousIds(v2)].sort(), [...ids1].sort(), "déplacer un élément ne change aucun identifiant");
  // Déplacer une partie
  const v3 = executer(v2, [{ op: "section-deplacer", page: "accueil", id: secs[0].id, vers: "bas" }]).spec;
  assert.deepEqual([...tousIds(v3)].sort(), [...ids1].sort(), "déplacer une partie ne change aucun identifiant");
  // Supprimer un élément : seuls disparaissent les identifiants de l'élément supprimé (et de ce qu'il contient)
  const v4 = executer(v3, [{ op: "element-supprimer", cible: { section: h.section, tag: "h1", index: 0, bx: h.bx } }]).spec;
  const partis = ids1.filter((x) => !tousIds(v4).includes(x));
  assert.ok(partis.includes(h.bx) && partis.length <= 5, `seul l'élément supprimé perd son identifiant (${partis.length})`);
  assert.ok(tousIds(v4).every((x) => ids1.includes(x)), "aucun nouvel identifiant n'apparaît");
  // Dupliquer : l'original garde le sien, la copie en reçoit de nouveaux, jamais en double
  const v5 = executer(v4, [{ op: "element-dupliquer", cible: { section: p.section, tag: "p", index: 0, bx: p.bx } }]).spec;
  const ids5 = tousIds(v5); assert.equal(new Set(ids5).size, ids5.length); assert.ok(ids5.includes(p.bx));
  // Annuler = revenir à une version enregistrée : exactement les identifiants de cette version
  const restaure = structuredClone(v2);
  assert.deepEqual(tousIds(poserIdsSpec(restaure)), tousIds(v2), "après annulation, les identifiants sont ceux d'avant");
  // Rechargement : l'aperçu recalcule à partir de la version enregistrée et retrouve les mêmes
  assert.deepEqual(tousIds(poserIdsSpec(JSON.parse(JSON.stringify(v5)))), ids5, "après rechargement, mêmes identifiants");
  // Une modification après une annulation vise toujours le bon élément
  const v6 = executer(restaure, [{ op: "style", cible: { section: p.section, tag: "p", index: 0, bx: p.bx }, media: "tout", css: { couleur: "#00AA00" } }]).spec;
  assert.ok(v6.site.styles.some((r) => r.bx === p.bx && r.css.couleur === "#00AA00"));
});

test("site repassé à l'ancien moteur (moteur « ancien ») : comportement d'avant (aucun identifiant ajouté)", () => {
  const spec = RESTO(); spec.site.moteur = "ancien";
  assert.ok(!JSON.stringify(spec).includes("data-bx"));
  const sec = sectionsDuSite(spec).find((x) => /<h2/i.test(x.section.html)).section;
  const r = executer(spec, [{ op: "style", cible: { section: sec.id, tag: "h2", index: 0 }, media: "tout", css: { couleur: "#AA0000" } }, { op: "section-dupliquer", id: sec.id }]);
  const n = (JSON.stringify(r.spec).match(/data-bx=/g) ?? []).length;
  assert.equal(n, 1, "seul l'élément retouché reçoit un identifiant, comme avant le moteur central ; la copie n'en a pas");
});

// ───── Annulation individuelle
const jsonb = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().reverse().map((x) => [x, v[x]])) : v)));
function journal() { const L = []; return { L, faire(spec, ops) { const r = executer(spec, ops).spec, h = historiqueDe(spec, r, ops); L.push(jsonb(h)); return r; } }; }
const textePartie = (spec, id) => sectionsDuSite(spec).find((x) => x.section.id === id)?.section.html ?? "";

test("annuler une action précise garde les suivantes qui touchent d'autres éléments", () => {
  const j = journal(); let s = poserIdsSpec(SALON());
  const h1 = element(s, (b) => b.nom === "h1"), p = element(s, (b, t, sec) => b.nom === "p" && sec.id !== h1.section);
  s = j.faire(s, [{ op: "style", cible: { section: h1.section, tag: "h1", index: 0, bx: h1.bx }, media: "tout", css: { couleur: "#AA0000" } }]);
  const avantTexte = textePartie(s, p.section);
  s = j.faire(s, [{ op: "texte", cible: { section: p.section, tag: "p", index: 0, bx: p.bx, texte: "" }, avant: "", apres: "Texte gardé" }].map((o) => ({ ...o, avant: (sectionsDuSite(s).find((x) => x.section.id === p.section).section.html.match(new RegExp(`data-bx="${p.bx}"[^>]*>([^<]{3,})`)) ?? [])[1] ?? "x" })));
  assert.ok(textePartie(s, p.section) !== avantTexte, "le texte a bien changé");
  const s2 = annuler(s, j.L[0]);
  assert.ok(!(s2.site.styles ?? []).some((r) => r.bx === h1.bx), "la couleur du titre est annulée");
  assert.equal(textePartie(s2, p.section), textePartie(s, p.section), "le texte modifié ensuite est gardé");
});

test("annuler une action dont l'élément a été retouché depuis : conflit, rien ne change", () => {
  const j = journal(); let s = poserIdsSpec(SALON()); const h1 = element(s, (b) => b.nom === "h1"), c = { section: h1.section, tag: "h1", index: 0, bx: h1.bx };
  s = j.faire(s, [{ op: "style", cible: c, media: "tout", css: { couleur: "#AA0000" } }]);
  s = j.faire(s, [{ op: "style", cible: c, media: "tout", css: { couleur: "#0000AA" } }]);
  assert.throws(() => annuler(s, j.L[0]), (e) => e instanceof ConflitAnnulation && e.cibles.includes(`style:bx:${h1.bx}`));
  // On annule d'abord la plus récente, puis la première : tout revient comme au début
  const s1 = annuler(s, j.L[1]), s0 = annuler(s1, j.L[0]);
  assert.ok(!(s0.site.styles ?? []).some((r) => r.bx === h1.bx));
});

test("annuler : partie supprimée, déplacée, masquée, dupliquée, ajoutée — chacune revient exactement", () => {
  const base = poserIdsSpec(RESTO()), secs = base.site.page.sections.map((x) => x.id), id = secs[2], id2 = secs[3];
  for (const ops of [[{ op: "section-supprimer", page: "accueil", id }], [{ op: "section-deplacer", page: "accueil", id, vers: "bas" }], [{ op: "section-masquer", page: "accueil", id }], [{ op: "section-dupliquer", page: "accueil", id: id2 }]]) {
    const j = journal(); const s = j.faire(base, ops);
    assert.deepEqual(annuler(s, j.L[0]).site.page.sections, base.site.page.sections, ops[0].op);
  }
});

test("annuler : pages (ajouter, renommer, supprimer, déplacer) et réglages (couleur du site, formulaire)", () => {
  let base = poserIdsSpec(executer(SALON(), [{ op: "page-ajouter", titre: "Tarifs", menu: true }, { op: "page-ajouter", titre: "Équipe", menu: true }]).spec);
  for (const ops of [[{ op: "page-ajouter", titre: "Contact" }], [{ op: "page-renommer", slug: "tarifs", titre: "Prix" }], [{ op: "page-supprimer", slug: "tarifs", liens: "retirer" }], [{ op: "page-deplacer", slug: "equipe", ref: "tarifs", ou: "avant" }], [{ op: "formulaire", sans: ["telephone"], merci: "Merci !" }], [{ op: "reglage", police: "Montserrat" }]]) {
    const j = journal(); const s = j.faire(base, ops);
    const r = annuler(s, j.L[0]);
    assert.deepEqual(jsonb(r), jsonb(base), ops[0].op);
  }
});

test("annuler une annulation remet l'action (rétablir)", () => {
  const j = journal(); const base = poserIdsSpec(RESTO()), id = base.site.page.sections[2].id;
  const s = j.faire(base, [{ op: "section-masquer", page: "accueil", id }]);
  const r = annuler(s, j.L[0]); const h = jsonb(historiqueDe(s, r, [])); const re = annuler(r, h);
  assert.deepEqual(jsonb(re.site.page.sections), jsonb(s.site.page.sections));
});

test("annuler le changement de couleur du site (couleur remplacée dans toutes les parties)", () => {
  const base = poserIdsSpec(SALON()), html = JSON.stringify(base.site.page.sections), ancien = (html.match(/#[0-9a-fA-F]{6}/g) ?? []).find((x) => (html.split(x).length > 3));
  assert.ok(ancien, "une couleur d'accent présente dans le site");
  const j = journal(); const s = j.faire(base, [{ op: "reglage", couleur: "#1D4ED8", ancien }]);
  assert.notDeepEqual(s.site.page.sections, base.site.page.sections);
  assert.deepEqual(jsonb(annuler(s, j.L[0])), jsonb(base));
});
