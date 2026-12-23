// Bingoo Quality Engine : contrat, promesses, correction sans IA, verdict, et le VRAI serveur en mémoire (isolation, droits, liens privés).
import assert from "node:assert/strict"; import fs from "node:fs";
import { completer, contratParcours, ordreNaturel, refusDeLivraison, relations, relierPromesses, retirerPromesses, verdict } from "../supabase/functions/_shared/parcours.mjs";
import { metierDe } from "../supabase/functions/_shared/metiers.mjs"; import { usages } from "../supabase/functions/_shared/couverture.mjs";
import { baseMemoire, serveurMemoire } from "../scripts/qualite/serveur-memoire.mjs";
// Un Kelvo en réduction : on crée des clients, personne ne crée de poste, le client reçoit un lien et sa réponse n'arrive nulle part
const spec = { nom: "Essai", pitch: "Recrutement", cible: "Cabinets", composants: "pro", demo: { clients: [{ nom: "Maison Test" }, { nom: "Autre" }], postes: [{ intitule: "Chef", client: "Maison Test", jeton: "poste-aaa-111" }, { intitule: "Second", client: "Autre", jeton: "poste-bbb-222" }] },
  collections: [{ nom: "postes", label: "Postes", champs: [{ nom: "intitule", type: "texte" }, { nom: "client", type: "texte" }, { nom: "statut", type: "choix", valeurs: ["Ouvert", "Pourvu"] }, { nom: "jeton", type: "texte" }] }, { nom: "clients", label: "Clients", champs: [{ nom: "nom", type: "texte" }] }, { nom: "reponses", label: "Réponses", champs: [{ nom: "avis", type: "texte" }] }],
  ecrans: [{ id: "accueil", titre: "Tableau de bord", code: 'const P = useCollection("postes")' }, { id: "clients", titre: "Clients", code: 'const C = useCollection("clients"); C.add({}); email({ a: 1 })' }, { id: "pub_avis", titre: "Sélection pour le client", public: true, lecture: ["postes"], ecriture: "reponses", code: 'db.add("reponses", {})' }],
  page: { sections: [{ type: "hero", titre: "A", texte: "Simple." }, { type: "fonctions", titre: "B", items: [{ titre: "Vos clients", texte: "Une fiche par client." }, { titre: "Postes", texte: "Suivez vos postes. Un rappel vous prévient." }, { titre: "Licorne", texte: "Une fonction que rien ne porte." }] }] }, formules: [{ nom: "Pro", inclus: ["Signature électronique", "Clients illimités"] }], atouts: [], faq: [] };
assert.deepEqual(ordreNaturel(spec).slice(0, 2), ["clients", "postes"], "le client se crée avant son poste"); assert.deepEqual(relations(spec.collections[0], spec.collections), [{ champ: "client", vers: "clients", parId: false }]);
const c = contratParcours(spec, { fonctions: ["Suivi des postes ouverts"], metier: [{ titre: "Inventé", fonction: "x", etapes: [{ faire: "creer", collection: "licornes" }] }] }), ids = c.map((p) => p.id);
for (const id of ["compte", "creer:clients", "creer:postes", "changer:postes", "lien:postes", "recevoir:reponses", "email:clients", "isolation", "permissions"]) assert.ok(ids.includes(id), "parcours attendu : " + id);
assert.ok(!c.some((p) => p.titre === "Inventé"), "un parcours sans étape prouvable n'entre pas dans le contrat"); assert.ok(c.some((p) => p.type === "metier" && p.suite.includes("creer:postes")), "chaque fonction promise a son parcours");
// Promesses
const avant = relierPromesses(spec, c), t = (x) => avant.find((p) => p.texte.includes(x)); assert.equal(t("Signature").tenue, false); assert.equal(t("Licorne").tenue, false); assert.ok(t("Une fiche par client").parcours.includes("creer:clients"));
assert.equal(relierPromesses(spec, c, { "creer:postes": false }).find((p) => p.texte.includes("Suivez vos postes")).tenue, false, "une promesse dont le parcours échoue n'est pas tenue");
const net = retirerPromesses(spec, c); assert.deepEqual(net.spec.formules[0].inclus, ["Clients illimités"]); assert.equal(net.spec.page.sections[1].items.length, 2); assert.equal(net.spec.page.sections[1].items[1].texte, "Suivez vos postes.");
// Correction sans IA, puis verdict
const r = completer(spec, ["creer:postes", "changer:postes", "lien:postes", "recevoir:reponses", "isolation"], c), poses = Object.values(r.spec.complements).flat(); assert.deepEqual(poses.map((x) => x.col).sort(), ["postes", "reponses"], "un onglet par donnée, jamais deux"); assert.equal(poses.find((x) => x.col === "reponses").recu, true);
const tout = c.map((p) => ({ id: p.id, ok: true })); assert.equal(verdict(c, tout, 3).ok, true); assert.equal(verdict(c, tout.slice(1), 3).ok, false, "un parcours non joué bloque"); assert.equal(verdict([], [], 1).ok, false);
assert.equal(refusDeLivraison({ version: 1, spec: {} }), null, "les SaaS sans contrat gardent leur règle"); const app = (v) => ({ version: 3, spec: { parcours: c }, verif: v });
assert.ok(refusDeLivraison(app(null))); assert.ok(refusDeLivraison(app({ parcours: verdict(c, tout, 2) })), "résultat d'une ancienne version : refusé"); assert.ok(/retenue/.test(refusDeLivraison(app({ parcours: verdict(c, tout.map((x) => ({ ...x, ok: x.id !== "isolation" })), 3) })))); assert.equal(refusDeLivraison(app({ parcours: verdict(c, tout, 3) })), null);
assert.ok(usages('const { rows } = useCollection("x"); const a = useCollection("y"); a.update(1, {})').modifie.has("y")); assert.ok(usages('<${Gestion} col="relances"/>').cree.has("relances"));
assert.equal(metierDe("Sessions, stagiaires et émargement pour un organisme de formation")?.id, "formation"); assert.equal(metierDe("candidats et recrutement")?.id, "recrutement"); assert.equal(metierDe("zzz"), null);
// Le vrai serveur, base en mémoire
const S = await serveurMemoire(spec), a = (await S.appeler("signup", { email: "a@essai-bingoo.fr", password: "motdepasse1", nom: "A" })).body.token, b = (await S.appeler("signup", { email: "b@essai-bingoo.fr", password: "motdepasse1", nom: "B" })).body.token, e = (await S.appeler("me", {}, a)).body.espace;
const x = (await S.appeler("add", { col: "clients", data: { nom: "Secret" } }, a)).body; assert.equal((await S.appeler("get", { col: "clients", id: x.id }, a)).body.nom, "Secret");
assert.equal((await S.appeler("get", { col: "clients", id: x.id }, b)).status, 404); await S.appeler("remove", { col: "clients", id: x.id }, b); assert.equal((await S.appeler("get", { col: "clients", id: x.id }, a)).status, 200, "un autre client ne supprime rien");
assert.equal((await S.appeler("list", { col: "clients" })).status, 401); const code = (await S.appeler("inviter", { role: "lecture" }, a)).body.code, l = (await S.appeler("signup", { email: "l@essai-bingoo.fr", password: "motdepasse1", invite: code })).body.token; assert.equal((await S.appeler("add", { col: "clients", data: { nom: "x" } }, l)).status, 403);
const lien = async (jeton) => (await S.appeler("public-list", { page: "pub_avis", espace: e, col: "postes", jeton })).body; assert.equal((await lien()).length, 0); assert.equal((await lien("poste-zzz-999")).length, 0); assert.deepEqual((await lien("poste-aaa-111")).map((p) => p.intitule), ["Chef"], "un lien, un client");
assert.equal((await S.appeler("public-list", { page: "pub_avis", espace: e, col: "clients" })).status, 403); assert.throws(() => baseMemoire().from("x").select().or("illisible"), "la base d'essai refuse ce qu'elle ne connaît pas");
// Le verrou est posé côté serveur, et la nouvelle méthode reste réservée au compte d'essai tant qu'elle n'est pas prouvée
assert.match(fs.readFileSync("supabase/functions/v/index.ts", "utf8"), /refusDeLivraison\(app\)/); assert.match(fs.readFileSync("scripts/verif-apps.mjs", "utf8"), /jouerContrat\(a\)/);
console.log("parcours : ok");

// 23 déc. 2026 : vraie panne, limite du robot, défaut esthétique
import { esthetique, natureEchec } from "../supabase/functions/_shared/parcours.mjs";
const cas = { type: "creer", erreur: "Personne ne peut créer « Sessions » : aucun bouton ni formulaire ne l'enregistre, sur aucun écran.", dansLeCode: true, serveurAccepte: true, refus: false, erreurPage: false };
assert.equal(natureEchec(cas), "limite");
for (const x of [{ dansLeCode: false }, { serveurAccepte: false }, { refus: true }, { erreurPage: true }, { type: "isolation" }, { type: "permissions" }, { erreur: "« Sessions » est enregistré, mais introuvable à l'écran après rechargement de la page." }, { erreur: "Le lien d'un client montre les fiches d'un autre." }]) assert.equal(natureEchec({ ...cas, ...x }), "defaillance", JSON.stringify(x));
{ const avec = (ids, nature) => verdict(c, c.map((p) => ({ id: p.id, ok: !ids.includes(p.id), ...(ids.includes(p.id) ? { nature } : {}) })), 3), un = c.find((p) => p.essentiel && p.type === "creer").id;
  const l = avec([un], "limite"); assert.equal(l.ok, true); assert.equal(l.limites.length, 1, "jamais caché"); assert.equal(refusDeLivraison(app({ parcours: l })), null);
  assert.equal(avec([un], "defaillance").ok, false); assert.equal(avec(c.map((p) => p.id), "limite").ok, false, "trop de doutes : la livraison reste fermée"); }
assert.equal(esthetique("Finition : contraste trop faible."), true); assert.equal(esthetique("Page publique : contraste insuffisant — Titre"), true); assert.equal(esthetique("Finition : petit ; Téléphone : L'écran est presque vide"), false); assert.equal(esthetique("Un clic provoque une erreur : x"), false); assert.equal(esthetique(null), false);
console.log("nature des défauts : ok");
