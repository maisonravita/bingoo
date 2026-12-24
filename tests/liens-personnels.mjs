// Réponses par lien personnel et pages ouvertes à tous, jouées contre le vrai serveur des SaaS (base en mémoire).
import assert from "node:assert/strict"; import { serveurMemoire } from "../scripts/qualite/serveur-memoire.mjs"; import { fichierDePersonnes } from "../supabase/functions/_shared/couverture.mjs";
const C = (nom, champs) => ({ nom, champs: champs.split(" ").map((x) => { const [n, type] = x.split(":"); return { nom: n, type: type ?? "texte" }; }) });
const spec = (extra = {}) => ({ nom: "Essai", collections: [C("stagiaires", "nom prenom email:email"), C("sessions", "formation formateur date_debut:date"), C("presences", "inscription date:date demi_journee:choix present:booleen signe_le:date note_interne jeton"), C("equipiers", "nom metier email:email"), C("rendez_vous", "client_nom client_email:email prestation_id date:date heure"), C("fiches", "nom ville email:email publie:booleen")],
  ecrans: [{ id: "accueil", titre: "Accueil", code: "" }, { id: "pub_sign", titre: "Émargement", public: true, lecture: ["stagiaires", "sessions", "presences", "equipiers", "fiches"], ecriture: "presences", code: "" }, { id: "pub_rdv", titre: "Réserver", public: true, lecture: ["rendez_vous"], ecriture: "rendez_vous", code: "" }], ...extra });
for (const [nom, sp] of [["SaaS ancien", spec()], ["SaaS du nouveau moteur", spec({ metier: {} })]]) {
  const S = await serveurMemoire(sp), r0 = (await S.appeler("signup", { email: "org@example.fr", password: "Client-Essai-9", nom: "Org" }, null)).body, espace = (await S.appeler("me", {}, r0.token)).body.espace;
  const add = async (col, data) => (await S.appeler("add", { col, data }, r0.token)).body, signer = (data, jeton) => S.appeler("public-add", { page: "pub_sign", espace, col: "presences", jeton, data }), P = () => S.lignes("presences", espace).map((l) => l.data);
  const vu = async (page, col, jeton) => (await S.appeler("public-list", { page, espace, col, jeton })).body;
  const base = { inscription: "Julie Martin", date: "2026-12-24", demi_journee: "Matin", present: true, signe_le: "2026-12-24" };
  await add("presences", { ...base, present: false, signe_le: "", note_interne: "fragile", jeton: "pre-julie1" });
  const r = await signer({ ...base, jeton: "pre-julie1", _paye: true }, "pre-julie1"); assert.equal(r.status, 200, nom + JSON.stringify(r.body)); assert.equal(r.body.note_interne, undefined, "les notes internes ne partent pas chez le visiteur");
  assert.equal(P().length, 1, nom + " : une seule ligne"); assert.equal(P()[0].present, true); assert.equal(P()[0].note_interne, "fragile"); assert.equal(P()[0]._paye, undefined, "marque interne refusée");
  assert.equal((await signer({ ...base, jeton: "pre-julie1" }, "pre-julie1")).status, 409, "deux signatures"); assert.equal((await signer({ ...base, inscription: "martin julie", jeton: "pre-hasard" })).status, 409, "même personne, sans son lien"); assert.equal(P().length, 1);
  assert.equal((await signer({ ...base, demi_journee: "Après-midi", jeton: "pre-julie1" }, "pre-julie1")).status, 200); assert.equal(P().length, 2, "l'autre demi-journée est une autre ligne");
  await add("presences", { ...base, inscription: "Ana Diaz", present: false, signe_le: "", jeton: "pre-ana001" }); assert.equal((await signer({ ...base, inscription: "Ana Diaz", jeton: "pre-hasard" })).status, 200); assert.equal(P().filter((x) => x.inscription === "Ana Diaz").length, 1, "page ouverte : la ligne préparée est signée");
  const deux = await Promise.all([1, 2].map(() => signer({ ...base, inscription: "Bob Petit" }))); assert.ok(deux.some((x) => x.status === 200));
  // Pages ouvertes à tous
  await add("stagiaires", { nom: "Martin", prenom: "Julie", email: "julie@example.fr" }); await add("sessions", { formation: "Excel", formateur: "Karim Haddad", date_debut: "2026-12-24" }); await add("equipiers", { nom: "Karim Haddad", metier: "Formateur", email: "k@example.fr" });
  await add("fiches", { nom: "Le Fournil", ville: "Lyon", email: "f@example.fr", publie: true }); await add("fiches", { nom: "Caché", ville: "Lyon", publie: false }); await add("rendez_vous", { client_nom: "Julie Martin", client_email: "julie@example.fr", prestation_id: "p1", date: "2026-12-30", heure: "10:00" });
  assert.deepEqual(await vu("pub_sign", "stagiaires"), [], nom + " : fichier de personnes fermé"); assert.deepEqual(await vu("pub_sign", "presences"), []);
  const s = await vu("pub_sign", "sessions"); assert.equal(s[0].formateur, "Karim Haddad"); const e = await vu("pub_sign", "equipiers"); assert.equal(e[0].nom, "Karim Haddad", "l'équipe reste présentée"); assert.equal(e[0].email, undefined);
  const f = await vu("pub_sign", "fiches"); assert.deepEqual(f.map((x) => x.nom), ["Le Fournil"], "annuaire publié : ouvert"); assert.equal(f[0].email, undefined);
  const v = await vu("pub_rdv", "rendez_vous"); assert.equal(v[0].heure, "10:00", "le créneau pris reste calculable"); assert.ok(!/Julie|example/.test(JSON.stringify(v)), JSON.stringify(v));
}
for (const n of ["stagiaires", "patients", "eleves", "candidats"]) assert.ok(fichierDePersonnes(C(n, "nom")), n);
for (const n of ["services", "membres", "formules", "praticiens"]) assert.ok(!fichierDePersonnes(C(n, "nom fonction")), n);
console.log("Liens personnels et pages publiques : OK (SaaS anciens et nouveaux)");
