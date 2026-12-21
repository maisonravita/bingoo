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
