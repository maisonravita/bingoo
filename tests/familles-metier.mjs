// Règles des huit familles, jouées contre le vrai serveur des SaaS (base en mémoire) : aucune IA, aucune donnée réelle.
import assert from "node:assert/strict"; import { temoins } from "../scripts/qualite/familles.mjs"; import { serveurMemoire } from "../scripts/qualite/serveur-memoire.mjs"; import { usages } from "../supabase/functions/_shared/couverture.mjs";
const T = Object.fromEntries(temoins().map((t) => [t.cle, t])), jour = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const ouvrir = async (cle) => { const S = await serveurMemoire(T[cle].spec), tok = (await S.appeler("demo", {}, null)).body.token, a = async (n, b) => { const r = await S.appeler(n, b, tok); return r.status === 200 ? r.body : { erreur: r.body?.error ?? String(r.status) }; }; return { a, add: (col, data) => a("add", { col, data }), maj: (col, id, data) => a("update", { col, id, data }), lire: (col) => a("list", { col }), oter: (col, id) => a("remove", { col, id }) }; };
// Assemblage : chaque écran a un code et rien de vrai n'est retiré de la page de vente
for (const t of Object.values(T)) { assert.ok(t.spec.ecrans.every((e) => e.code), t.cle + " : écran sans code"); assert.deepEqual(t.retires, [], t.cle); }
assert.equal(new Set(Object.values(T).map((t) => [t.spec.direction.id, t.spec.compo.cadre, t.spec.compo.ouverture, t.spec.couleur].join())).size, 9, "neuf identités distinctes");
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
{ // Plusieurs familles réunies : résultats par client, espace privé étanche, validation qui fait avancer le contenu
  const sp = T.multi.spec, f = sp.metier.familles, pub = sp.ecrans.find((e) => e.public); assert.deepEqual(Object.keys(f).sort(), ["affaires", "contenus", "mesures", "projets"]); assert.equal(f.affaires.col, "prospects"); assert.equal(f.contenus.programme, "Programmé"); assert.equal(pub.ecriture, "validations"); assert.match(pub.code, /EspacePrive/);
  assert.equal(sp.demo.mesures.length, 24, "les relevés d'un client n'effacent pas ceux d'un autre");
  const S = await serveurMemoire(sp), r0 = (await S.appeler("signup", { email: "agence@example.fr", password: "Client-Essai-9", nom: "Agence" }, null)).body, tok = r0.token, espace = (await S.appeler("me", {}, tok)).body.espace, a = async (n, b, t = tok) => { const r = await S.appeler(n, b, t); return r.status === 200 ? r.body : { erreur: r.body?.error ?? String(r.status), statut: r.status }; }, add = (col, data) => a("add", { col, data }), vu = (col, jeton) => a("public-list", { page: pub.id, espace, col, jeton }, null);
  const c1 = await add("clients", { nom: "Client Un", email: "un@example.fr", jeton: "cle-un-123456" }), c2 = await add("clients", { nom: "Client Deux", email: "deux@example.fr", jeton: "cle-deux-12345" }); assert.ok(c1.id && c2.id, c1.erreur);
  const p1 = await add("projets", { nom: "Projet Un", client_id: c1.id, statut: "En cours" }), p2 = await add("projets", { nom: "Projet Deux", client_id: c2.id, statut: "En cours" }); await add("taches", { titre: "Tâche Un", projet_id: p1.id, statut: "À faire" }); await add("taches", { titre: "Tâche Deux", projet_id: p2.id, statut: "À faire" });
  const k1 = await add("publications", { titre: "Texte Un", texte: "Bonjour", client_id: c1.id, canal: "Instagram", date_publication: jour(5), statut: "À valider" }), k2 = await add("publications", { titre: "Texte Deux", texte: "Bonjour", client_id: c2.id, canal: "Instagram", date_publication: jour(5), statut: "À valider" });
  for (const c of [c1, c2]) assert.ok((await add("mesures", { client_id: c.id, indicateur: "Visites", valeur: 10, date: jour(0) })).id, "même indicateur, même jour, autre client"); assert.match((await add("mesures", { client_id: c1.id, indicateur: "Visites", valeur: 11, date: jour(0) })).erreur, /déjà un relevé/);
  for (const col of ["clients", "projets", "taches", "publications", "mesures"]) { assert.equal((await vu(col, "cle-un-123456")).length, 1, col + " : seulement ce qui est au client"); assert.deepEqual(await vu(col, "cle-inconnue-0"), [], col); assert.deepEqual(await vu(col), [], col + " sans lien"); }
  assert.equal((await vu("taches", "cle-un-123456"))[0].titre, "Tâche Un"); assert.equal((await vu("clients", "cle-un-123456"))[0].email, undefined);
  const dire = (id, decision, jeton) => a("public-add", { page: pub.id, espace, col: "validations", jeton, data: { publication_id: id, decision, commentaire: "Parfait" } }, null);
  assert.equal((await dire(k2.id, "Validé", "cle-un-123456")).statut, 403, "le contenu d'un autre client"); assert.equal((await dire(k1.id, "Validé")).statut, 403, "sans lien"); assert.ok((await dire(k1.id, "Validé", "cle-un-123456")).id); assert.ok((await dire(k2.id, "À revoir", "cle-deux-12345")).id);
  const P = await a("list", { col: "publications" }); assert.equal(P.find((x) => x.id === k1.id).statut, "Programmé"); assert.equal(P.find((x) => x.id === k2.id).statut, "Brouillon");
}
{ // Une offre publiée reste ouverte à tous : on postule sans lien privé (cas de Kelvo)
  const { cheminPrive, liensPrives } = await import("../supabase/functions/_shared/metier-familles.mjs"), C = (nom, ...f) => ({ nom, champs: f.map(([n, type]) => ({ nom: n, type })) }), page = { lecture: ["postes", "candidatures"], ecriture: "candidatures" };
  const spec = (en_ligne) => ({ collections: [C("postes", ["intitule", "texte"], ["jeton_client", "texte"], ...(en_ligne ? [["publie_en_ligne", "booleen"]] : [])), C("candidatures", ["poste", "texte"], ["nom", "texte"])] });
  assert.equal(cheminPrive(spec(true), page, "candidatures"), null); assert.deepEqual(liensPrives(spec(true), page, "candidatures"), []); assert.equal(liensPrives(spec(false), page, "candidatures").length, 1);
}
assert.ok(usages(T.formation.spec.ecrans.find((e) => e.id === "cours").code).cree.has("progressions"));
console.log("familles : ok"); process.exit(0);
