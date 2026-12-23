// Règles des huit familles, jouées contre le vrai serveur des SaaS (base en mémoire) : aucune IA, aucune donnée réelle.
import assert from "node:assert/strict"; import { temoins } from "../scripts/qualite/familles.mjs"; import { serveurMemoire } from "../scripts/qualite/serveur-memoire.mjs"; import { usages } from "../supabase/functions/_shared/couverture.mjs";
const T = Object.fromEntries(temoins().map((t) => [t.cle, t])), jour = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const ouvrir = async (cle) => { const S = await serveurMemoire(T[cle].spec), tok = (await S.appeler("demo", {}, null)).body.token, a = async (n, b) => { const r = await S.appeler(n, b, tok); return r.status === 200 ? r.body : { erreur: r.body?.error ?? String(r.status) }; }; return { a, add: (col, data) => a("add", { col, data }), maj: (col, id, data) => a("update", { col, id, data }), lire: (col) => a("list", { col }), oter: (col, id) => a("remove", { col, id }) }; };
// Assemblage : chaque écran a un code et rien de vrai n'est retiré de la page de vente
for (const t of Object.values(T)) { assert.ok(t.spec.ecrans.every((e) => e.code), t.cle + " : écran sans code"); assert.deepEqual(t.retires, [], t.cle); }
assert.equal(new Set(Object.values(T).map((t) => [t.spec.direction.id, t.spec.compo.cadre, t.spec.compo.ouverture, t.spec.couleur].join())).size, 8, "huit identités distinctes");
{ // Rendez-vous
  const { add, maj } = await ouvrir("rendezvous"), r = { patient: "Test", soin: "Séance", date: jour(40), heure: "10:00", duree: 45, statut: "Confirmé", praticien: "Julie Perrin" }, un = await add("rendez_vous", r); assert.ok(un.id, un.erreur);
  assert.match((await add("rendez_vous", { ...r, heure: "10:30" })).erreur ?? "", /déjà/); assert.ok((await add("rendez_vous", { ...r, heure: "10:45" })).id, "juste après : libre"); assert.ok((await add("rendez_vous", { ...r, praticien: "Karim Haddad" })).id, "autre praticien : libre");
  assert.ok(!(await maj("rendez_vous", un.id, { statut: "Annulé" })).erreur); assert.ok((await add("rendez_vous", r)).id, "créneau annulé : libre");
  assert.equal(T.rendezvous.spec.metier.familles.rendezvous.confirme, "Confirmé");
}
{ // Recrutement : refusable à toute étape
  const c = T.recrutement.spec.metier.cycles.candidatures.suites; assert.ok(c.Entretien.includes("Refusé") && c["Présenté"].includes("Refusé")); assert.deepEqual(c["Refusé"], []);
}
{ // Stock : la quantité suit les mouvements, jamais sous zéro, un mouvement ne se réécrit pas
  const { add, maj, lire, oter } = await ouvrir("stock"), p = (await lire("produits")).find((x) => x.quantite > 5), q = async () => (await lire("produits")).find((x) => x.id === p.id).quantite, m = { produit_id: p.id, date: jour(0), motif: "Test" };
  const e = await add("mouvements_stock", { ...m, type: "Entrée", quantite: 3 }); assert.ok(e.id, e.erreur); assert.equal(await q(), p.quantite + 3); await add("mouvements_stock", { ...m, type: "Sortie", quantite: 2 }); assert.equal(await q(), p.quantite + 1);
  assert.match((await add("mouvements_stock", { ...m, type: "Sortie", quantite: 9999 })).erreur, /Il ne reste que/); assert.equal(await q(), p.quantite + 1); assert.match((await maj("mouvements_stock", e.id, { quantite: 50 })).erreur, /inverse/); assert.match((await oter("mouvements_stock", e.id)).erreur, /inverse/);
}
{ // Factures : montants et numéros du serveur, contenu figé une fois émise
  const { add, maj, oter } = await ouvrir("facturation"), f = { client: "Léa Fontaine", objet: "Test", date: jour(0), echeance: jour(30), tva: 20, statut: "Brouillon", montant: 1, lignes: [{ libelle: "Pose", quantite: 3, prix: 100.1 }] };
  const b = await add("factures", f); assert.ok(b.id, b.erreur); assert.equal(b.montant, 360.36, "le total envoyé par le navigateur est ignoré"); assert.ok(!b.numero, "un brouillon n'a pas de numéro");
  const n1 = await maj("factures", b.id, { statut: "Envoyée" }), n2 = await add("factures", { ...f, statut: "Envoyée" }); assert.match(n1.numero, /^F-\d{4}-\d{4}$/); assert.equal(Number(n2.numero.slice(-4)), Number(n1.numero.slice(-4)) + 1, "numéros à la suite");
  assert.match((await maj("factures", b.id, { lignes: [{ libelle: "x", quantite: 1, prix: 1 }] })).erreur, /ne change plus/); assert.match((await maj("factures", b.id, { statut: "Brouillon" })).erreur, /./); assert.match((await oter("factures", b.id)).erreur, /ne se supprime pas/); assert.match((await add("factures", { ...f, lignes: [], montant: 0, statut: "Envoyée" })).erreur, /au moins une ligne/);
  const p = await maj("factures", b.id, { statut: "Payée" }); assert.equal(p.payee_le?.slice(0, 10), jour(0), p.erreur);
}
{ // Formation : places comptées, personne inscrit deux fois, une annulation rend la place
  const { add, maj } = await ouvrir("formation"), s = await add("sessions", { titre: "Session test", date: jour(20), heure: "09:00", places: 1, lieu: "Lyon" }), i = { session: "Session test", participant: "Ana", email: "ana@example.fr", statut: "Inscrit" }; assert.ok(s.id, s.erreur);
  const a = await add("inscriptions", i); assert.ok(a.id, a.erreur); assert.match((await add("inscriptions", { ...i, participant: "Bob" })).erreur, /complet/); assert.match((await add("inscriptions", { ...i, statut: "Demande reçue" })).erreur, /déjà inscrite/);
  assert.ok(!(await maj("inscriptions", a.id, { statut: "Annulé" })).erreur); assert.ok((await add("inscriptions", { ...i, participant: "Bob" })).id, "place rendue");
}
{ // Adhérents : une adresse, une fiche
  const { add, lire } = await ouvrir("membres"), x = (await lire("adherents"))[0]; assert.match((await add("adherents", { nom: "Autre", email: x.email.toUpperCase(), date_debut: jour(0), date_fin: jour(365) })).erreur ?? "", /déjà/); assert.match((await add("adherents", { nom: "Zoé", email: "zoe@example.fr", date_debut: jour(10), date_fin: jour(0) })).erreur ?? "", /./); assert.equal((await add("adherents", { nom: "Ali", email: " Ali@Example.FR ", date_debut: jour(0), date_fin: jour(365) })).email, "ali@example.fr");
}
{ // Le kit voyage dès qu'un écran l'emploie : sans famille mais avec « Reglages », Pensio ouvrait un écran cassé
  const { build } = await import("esbuild"), r = await build({ entryPoints: ["src/lib/appShell.js"], bundle: true, write: false, format: "esm", platform: "neutral", logLevel: "error" }), { utiliseFamilles } = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
  assert.ok(utiliseFamilles({ ecrans: [{ code: "html`<${Reglages} col=\"x\"/>`" }] })); assert.ok(!utiliseFamilles({ ecrans: [{ code: "html`<${Reservations}/>`" }] })); for (const t of Object.values(T)) assert.ok(utiliseFamilles(t.spec), t.cle);
}
assert.ok(usages(T.formation.spec.ecrans.find((e) => e.id === "cours").code).cree.has("progressions"));
console.log("familles : ok"); process.exit(0);
