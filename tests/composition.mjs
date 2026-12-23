import assert from "node:assert/strict"; import { calculer, calculSur, composer, distance, DISTANCE_MAX, AXES, GRILLES, nuancer, paireDe } from "../supabase/functions/_shared/composition.mjs"; import { appliquer, candidats, choisir, contraste, DIRECTIONS } from "../supabase/functions/_shared/direction-artistique.mjs"; import { codeAccueil, planAccueil } from "../supabase/functions/_shared/accueil-metier.mjs";
assert.deepEqual(Object.keys(GRILLES).sort(), DIRECTIONS.map((d) => d.id).sort());
for (const [u, g] of Object.entries(GRILLES)) for (const [k, l] of Object.entries(g)) for (const v of l.split(" ")) assert.ok(AXES[k].choix.includes(v), `${u}.${k} : ${v} n'existe pas`);
// 600 SaaS à la suite, métiers mélangés : aucun ne reprend la page d'un de ses 12 voisins, tous sont lisibles
const metiers = ["devis pour artisans", "salon de coiffure", "cabinet d'avocats", "patients et praticien", "restaurant", "créateurs de vidéo", "école et élèves", "club de sport", "prospects et vente", "loyers et logement", "surveillance technique", "notes et documents"];
let recents = [], min = 99, somme = 0, n = 0; const vus = new Set();
for (let i = 0; i < 600; i++) {
  const nom = "Marque" + i * 7, s = appliquer({ nom }, { ...choisir({ texte: metiers[i % 12], nom, recents }), recents }), K = s.design.couleurs;
  assert.ok(contraste(K.primary, "#FFFFFF") >= 4.5 && contraste(K.seconde, "#FFFFFF") >= 4.5, nom + " : texte blanc illisible"); assert.ok(contraste(K.foreground, K.background) >= 7 && contraste(K.muted_foreground, K.background) >= 4.5, nom + " : texte trop pâle");
  if (recents.length) { const d = Math.min(...recents.map((r) => distance(r.compo, s.compo))); min = Math.min(min, d); somme += d; n++; }
  vus.add(JSON.stringify([s.compo, K.primary, s.design.polices])); recents = [{ id: s.direction.id, couleur: s.couleur, compo: s.compo }, ...recents].slice(0, 12);
}
assert.equal(vus.size, 600, "deux SaaS identiques"); assert.ok(min >= 12, "voisins trop proches : " + min);
assert.deepEqual(composer({ univers: "club", nom: "Mêlée" }), composer({ univers: "club", nom: "Mêlée" })); assert.match(nuancer("#1D4E89", "x"), /^#[0-9A-F]{6}$/); assert.ok(paireDe("salon", "x").titres);
// Calcul du simulateur : juste, et fermé à tout le reste
assert.equal(calculer("a*b/100+2*(a-1)", { a: 5, b: 40 }), 10); for (const f of ["constructor", "a.b", "a;1", "a**2", "alert(1)", "(a", "1/0", "", "a b"]) assert.equal(calculer(f, { a: 1, b: 2 }), null, f);
assert.equal(calculSur({ entrees: [{ cle: "x", label: "X", min: 0, max: 10, defaut: 3 }], resultats: [{ label: "R", formule: "x*y" }] }), null); assert.equal(calculSur({ entrees: [{ cle: "x", label: "X", min: 0, max: 10, defaut: 30 }], resultats: [{ label: "R", formule: "x*2" }] }).entrees[0].defaut, 10);
// Accueil déduit de la forme des données
const c = (nom, ...f) => ({ nom, champs: f.map((x) => { const [nom, type, v] = x.split(":"); return { nom, type: type ?? "texte", ...(v ? { valeurs: v.split("/") } : {}) }; }) });
const cas = { journee: [c("visites", "client_nom", "date:date", "heure", "technicien")], grille: [c("loyers", "bien_nom", "mois", "montant:nombre", "statut:choix:attente/paye")], seuils: [c("articles", "nom", "quantite:nombre", "seuil:nombre")], file: [c("tickets", "sujet", "message", "statut:choix:ouvert/resolu")], jauges: [c("dates", "titre", "date:date", "places:nombre"), c("billets", "date_id", "nom")], dossiers: [c("chantiers", "nom"), c("taches", "chantier_id", "titre", "date:date", "fait:booleen")], etapes: [c("affaires", "nom", "statut:choix:a/b/c/d")], echeances: [c("membres", "nom", "fin:date")] };
for (const [forme, collections] of Object.entries(cas)) { const p = planAccueil({ collections, ecrans: [{ id: "accueil", titre: "Accueil" }, { id: collections[0].nom, titre: collections[0].nom }] }); assert.equal(p?.forme, forme); assert.equal(p.ecran, collections[0].nom); new Function("html", "Accueil", codeAccueil(p)); }
assert.equal(planAccueil({ collections: [c("idees", "texte")], ecrans: [] }), null, "forme inconnue : l'écran reste à écrire");
console.log(`composition : ok, 600 SaaS tous différents, distance au plus proche voisin ${min} à ${DISTANCE_MAX} (moyenne ${(somme / n).toFixed(1)})`);
// Une classe Tailwind mal formée ne produit aucun style et passe inaperçue (« @2@5xl:grid-cols-3 »)
const { readFileSync: lireF } = await import("node:fs"); for (const f of ["_pro", "_site", "_socle"]) assert.deepEqual(lireF(`modeles/${f}.js`, "utf8").match(/@\d*[a-z]*@[^ "]*:/g), null, f + " : classe mal formée");
for (let i = 0; i < 400; i++) for (const univers of Object.keys(GRILLES)) { const c = composer({ univers, nom: "n" + i }); assert.ok(!(c.cadre === "couverture" && c.matiere === "trait"), "texte illisible sur la façade"); }
