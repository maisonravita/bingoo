import assert from "node:assert/strict";
import { correspondanceValide, estModeleType, conceptionAReprendre } from "../supabase/functions/_shared/conformite-conception.mjs";

const MODELES = { analyse: { ecrans: [["Tableau de bord", ""], ["Rapports", ""], ["Sources", ""], ["Alertes", ""]] } };

// Le cas réel d'Alvorieo (20/12) : conception par règles, modèle « analyse », sans correspondance → Build doit la refaire
const alvorieo = { source: "regles", famille: "analyse", ecrans: [{ titre: "Tableau de bord" }, { titre: "Alertes" }, { titre: "Rapports" }, { titre: "Sources" }] };
assert.equal(conceptionAReprendre(alvorieo, "build"), true);
assert.equal(estModeleType(alvorieo.ecrans, MODELES), true);
// Pro et Gratuit : l'IA du membre construit, pas de blocage côté Bingoo
assert.equal(conceptionAReprendre(alvorieo, "pro"), false);

// Conception IA sans correspondance : refusée aussi
assert.equal(conceptionAReprendre({ source: "ia", ecrans: [{ titre: "Explorer" }], correspondance: [] }, "build"), true);

// Conception IA fidèle à Second Dot : acceptée
const fidele = {
  source: "ia", ecrans: [{ titre: "Explorateur d'entreprises" }, { titre: "Dépôts SEC" }, { titre: "Clés d'API" }],
  correspondance: [
    { original: "Point-in-time SEC fundamentals", chez_nous: "Écran Explorateur : fondamentaux datés par société" },
    { original: "Filings with source links", chez_nous: "Écran Dépôts : chaque valeur renvoie à son dépôt" },
    { original: "REST + MCP API, free tier", chez_nous: "Écran Clés d'API : clé gratuite, quotas par formule" },
  ],
};
assert.equal(conceptionAReprendre(fidele, "build"), false);
assert.equal(estModeleType(fidele.ecrans, MODELES), false);

// Correspondance : doublons et lignes vides ne comptent pas
assert.equal(correspondanceValide([{ original: "Alertes", chez_nous: "Alertes e-mail" }, { original: "alertes", chez_nous: "x encore" }, { original: "", chez_nous: "rien" }]), null);
assert.equal(correspondanceValide(fidele.correspondance).length, 3);

console.log("conformite-conception : ok");

// 23 déc. 2026 : une réponse correcte mais de forme un peu différente se lit ; un vrai manque est nommé
import { defautsConception, lireConception, lirePrix } from "../supabase/functions/_shared/conformite-conception.mjs";
assert.deepEqual(["49 €/mois", 49, "1 200,50 €", { mensuel: 39 }, "sur devis"].map(lirePrix), [49, 49, 1200.5, 39, NaN]);
const lue = lireConception({ conception: { qui_paie: ["Les organismes", "de formation"], ecrans: [{ id: "a", nom: "Sessions", description: "Planning" }, "Stagiaires : le carnet"], formules: { Solo: { prix: "39 €" } }, donnees: { sessions: { champs: { intitule: "texte" } } }, correspondance: ["Émargement → feuille de présence", ["Catalogue", "Page des sessions"], { fonction: "Conventions", ecran: "Écran Conventions" }] } });
assert.deepEqual(lue.ecrans.map((e) => e.titre), ["Sessions", "Stagiaires"]); assert.deepEqual([lue.formules[0].nom, lue.formules[0].prix], ["Solo", 39]); assert.deepEqual(lue.donnees[0].champs[0], { nom: "intitule", type: "texte" }); assert.deepEqual(defautsConception(lue, MODELES), []);
assert.deepEqual(lireConception({ ...fidele, formules: [{ nom: "Pro", prix: 29 }] }).correspondance, fidele.correspondance, "la forme attendue n'est pas modifiée");
assert.equal(defautsConception(lireConception({ ecrans: alvorieo.ecrans, qui_paie: "x", formules: [], donnees: [], correspondance: [] }), MODELES).length, 4); assert.equal(lireConception("non"), null);
console.log("lecture tolérante : ok");
