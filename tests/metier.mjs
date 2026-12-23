// Règles du métier : états, doublons, exemples, écrans composés, promesses. Pensio (vraie construction) sert de référence, une location de vélos prouve que rien n'est propre aux chiens.
import assert from "node:assert/strict"; import fs from "node:fs";
import { accorderDemo, chevauche, controler, cycleDe, etatsPossibles, metierDe } from "../supabase/functions/_shared/metier.mjs";
import { codeAccueil, composerEcran, planAccueil } from "../supabase/functions/_shared/accueil-metier.mjs";
import { usages } from "../supabase/functions/_shared/couverture.mjs";
import { completude, contratParcours, retirerPromesses } from "../supabase/functions/_shared/parcours.mjs";
const P = JSON.parse(fs.readFileSync("scripts/preprod/reprise.json", "utf8")).brouillon, m = metierDe(P), p = m.periode;
assert.deepEqual([p.col, p.ressource.col, p.sujet.col, p.contact.col, p.demandes.col], ["sejours", "box", "chiens", "proprietaires", "demandes_sejour"]);
// Ce que Pensio laissait passer
const pas = (a, b) => controler(m, "sejours", { avant: { statut: a }, apres: { statut: b } });
assert.match(pas("Terminé", "Refusé"), /ne peut pas passer/); assert.match(pas("Refusé", "Annulé"), /ne peut pas/); assert.match(pas("Demande", "Terminé"), /« Confirmé »/);
assert.equal(pas("En cours", "Terminé"), null); assert.equal(pas("Terminé", "En cours"), null, "on corrige d'un pas");
const s = (o) => ({ box: "Box 1", chien: "Rex", date_arrivee: "2027-01-10", date_depart: "2027-01-15", statut: "Confirmé", ...o }), voisins = [{ id: "a", data: s() }], ressource = { nom: "Box 1", actif: true }, poser = (o, r = ressource) => controler(m, "sejours", { apres: s(o), voisins, ressource: r });
assert.match(poser({}), /déjà pris du 10\/01\/2027 au 15\/01\/2027 \(Rex\)/); assert.equal(poser({ date_arrivee: "2027-01-15", date_depart: "2027-01-18" }), null, "arrivée le jour d'un départ");
assert.match(poser({ statut: "Demande" }), /déjà pris/); assert.equal(poser({ statut: "Annulé" }), null); assert.match(poser({ date_depart: "2027-01-10" }), /après la date de début/);
assert.match(poser({ date_arrivee: "2027-02-01", date_depart: "2027-02-02" }, { nom: "Box 1", actif: false }), /pas en service/); assert.equal(controler(m, "sejours", { id: "a", avant: s(), apres: s({ remarques: "ok" }), voisins, ressource }), null, "une remarque ne rejuge pas les dates");
// Un suivi commercial peut sauter des étapes ; une transition écrite par la conception est stricte
const crm = { collections: [{ nom: "affaires", champs: [{ nom: "titre", type: "texte" }, { nom: "etape", type: "choix", valeurs: ["Nouveau", "Contacté", "Proposition", "Gagné", "Perdu"] }] }], ecrans: [] }, mc = metierDe(crm);
assert.equal(controler(mc, "affaires", { avant: { etape: "Nouveau" }, apres: { etape: "Gagné" } }), null); assert.match(controler(mc, "affaires", { avant: { etape: "Perdu" }, apres: { etape: "Gagné" } }), /ne peut pas/); assert.equal(mc.periode, null);
assert.match(controler(metierDe(crm, [{ collection: "affaires", de: "Nouveau", vers: "Contacté" }]), "affaires", { avant: { etape: "Nouveau" }, apres: { etape: "Gagné" } }), /ne peut pas/);
assert.deepEqual(cycleDe(["À faire", "Fait"]).suites, { "À faire": ["Fait"], Fait: [] }); assert.deepEqual(etatsPossibles(m.cycles.sejours, "Confirmé"), ["Confirmé", "En cours", "Annulé", "Demande"]);
// Exemples : aucun doublon, aucun faux lien, montants justes
const { demo } = accorderDemo(P, m), L = demo.sejours.filter((x) => !["Refusé", "Annulé"].includes(x.statut));
for (const a of L) for (const b of L) assert.ok(a === b || a.box !== b.box || !chevauche(p, a, b), `${a.chien} et ${b.chien} dans ${a.box}`);
assert.equal(demo.reglages_pension[0].lien_page_publique, ""); assert.ok(L.every((x) => demo.box.find((b) => b.nom === x.box).actif !== false));
// Écrans composés sans IA, reconnus par le contrôle de couverture
const spec = { ...P, metier: m, demo }, roles = P.qualite.roles, code = (id) => composerEcran(spec, P.ecrans.find((e) => e.id === id), roles[id]);
assert.equal(planAccueil(spec).forme, "periode"); assert.match(code("planning"), /vue="planning"/); assert.match(code("sejours"), /vue="suivi"/); assert.match(code("chiens"), /Dossiers} col="chiens" lie="proprietaires"/); assert.match(code("reglages"), /Dossiers} col="box"[\s\S]*Reglages} col="reglages_pension"/); assert.equal(code("pub_demande_sejour"), null);
assert.ok(usages(code("chiens")).cree.has("proprietaires")); assert.ok(usages(code("sejours")).lit.has("demandes_sejour"));
const fini = { ...spec, ecrans: P.ecrans.map((e) => ({ ...e, code: code(e.id) ?? e.code })) }; fini.ecrans[0].code = codeAccueil(planAccueil(spec)); const contrat = contratParcours(fini, P.qualite);
assert.deepEqual(completude(fini, contrat).manques, []); assert.equal(completude({ ...fini, ecrans: fini.ecrans.map((e) => e.id === "chiens" ? { ...e, code: "// Écran de secours composé par Bingoo, sans IA\n" + e.code } : e) }, contrat).manques[0].ecran, "chiens");
// Une promesse sans preuve disparaît ; avec la règle, elle reste
const texte = (x) => JSON.stringify([x.page, x.atouts, x.faq]), sans = retirerPromesses({ ...fini, metier: null, ecrans: P.ecrans.map((e) => ({ ...e, code: e.code || "function Ecran(){}" })) }, contrat); assert.ok(!/reconna[iî]t/.test(texte(sans.spec)) && !/en double/.test(texte(sans.spec))); assert.ok(sans.retires.length > 3);
assert.match(texte(retirerPromesses(fini, contrat).spec), /en double/);
// Même moteur, autre métier : location de vélos à la journée, liée par identifiant
const velo = { collections: [{ nom: "velos", label: "Vélos", champs: [{ nom: "nom", type: "texte" }, { nom: "tarif_jour", type: "montant" }] }, { nom: "clients", label: "Clients", champs: [{ nom: "nom", type: "texte" }, { nom: "email", type: "email" }] }, { nom: "locations", label: "Locations", champs: [{ nom: "velo_id", type: "texte" }, { nom: "client_id", type: "texte" }, { nom: "date_debut", type: "date" }, { nom: "date_fin", type: "date" }, { nom: "statut", type: "choix", valeurs: ["Réservée", "En cours", "Rendue", "Annulée"] }] }], ecrans: [{ id: "accueil", titre: "Aujourd'hui" }, { id: "locations", titre: "Calendrier" }] }, mv = metierDe(velo);
assert.equal(mv.periode.ressource.parId, true); assert.equal(mv.periode.nuits, false); assert.equal(mv.periode.demande, null);
assert.match(controler(mv, "locations", { apres: { velo_id: "v", date_debut: "2027-01-05", date_fin: "2027-01-06", statut: "Réservée" }, voisins: [{ id: "x", data: { velo_id: "v", date_debut: "2027-01-01", date_fin: "2027-01-05", statut: "Réservée" } }], ressource: { nom: "Gravel" } }), /Gravel est déjà pris/, "à la journée, le jour du retour est pris");
console.log("metier : ok");
