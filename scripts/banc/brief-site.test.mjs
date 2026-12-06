import test from "node:test";
import assert from "node:assert/strict";
import { brouillonSiteSansIA as brief } from "../../supabase/functions/_shared/brief-site.ts";

test("Location vague puis réponse libre avec métier, ville, prix et action", () => {
  const idee = "Je fais de la location, tu peux me faire un site ?";
  const question = brief(idee).questions[0].q;
  const resultat = brief(idee, [question + " → Des voitures à Lyon, dès 45 €/jour, je veux qu’on m’appelle pour réserver."]);
  assert.equal(resultat.modeles_proches[0], "parc");
  assert.match(resultat.accroche, /voitures à Lyon/);
  assert.equal(resultat.services[0].prix, "dès 45 €/jour");
  assert.equal(resultat.cta, "Appeler pour réserver");
});

test("Le nautisme conserve un modèle de bateaux", () => {
  const resultat = brief("Je loue des bateaux à Cannes pour la journée.");
  assert.equal(resultat.modeles_proches[0], "large");
  assert.deepEqual(resultat.services, []);
});

test("Nom du restaurant et prix décimal exact", () => {
  const resultat = brief("Crousty One, resto de riz croustillant. Le menu est à 10,50 €.");
  assert.equal(resultat.nom, "Crousty One");
  assert.equal(resultat.services[0].prix, "10,50 €");
});

test("Un changement de modèle conserve les prestations sans inventer de tarifs", () => {
  const idee = "Salon de coiffure. Prestations : Coupe, Brushing et Coloration.";
  const initial = brief(idee);
  const autre = brief(idee, [], "atelier-meche");
  assert.equal(autre.modeles_proches[0], "atelier-meche");
  assert.deepEqual(initial.services, autre.services);
  assert.deepEqual(initial.services.map(s => [s.titre, s.prix]), [["Coupe", ""], ["Brushing", ""], ["Coloration", ""]]);
});
