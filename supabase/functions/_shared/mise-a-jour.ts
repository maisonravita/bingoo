/** La mise à jour proposée chaque mois aux sites vitrines (le membre choisit : rien n'est appliqué sans lui).
 *  Même liste que src/lib/miseAJour.js (page Mon site). */
export const MISES_A_JOUR: { titre: string; demande: string }[] = [
  { titre: "Souhaiter une bonne année", demande: "Ajoute en haut du site un bandeau discret « Bonne année ! » avec mes horaires de janvier." },
  { titre: "Une touche pour la Saint-Valentin", demande: "Ajoute en haut de la page un bandeau pour la Saint-Valentin avec une offre ou un message adapté à mon activité." },
  { titre: "Un premier écran de printemps", demande: "Remplace la photo du premier écran par une photo plus lumineuse, de printemps, en rapport avec mon activité." },
  { titre: "Répondre aux questions de tes clients", demande: "Ajoute une section « Questions fréquentes » avec les 4 questions que mes clients posent le plus, et des réponses courtes." },
  { titre: "Tes horaires des ponts de mai", demande: "Ajoute en haut du site un bandeau avec mes horaires pendant les ponts de mai." },
  { titre: "Tes horaires d'été", demande: "Ajoute en haut du site un bandeau avec mes horaires d'été et mes dates de congés." },
  { titre: "Une offre d'été", demande: "Ajoute une section qui met en avant une offre ou un service de l'été, avec un bouton pour me contacter." },
  { titre: "Annoncer ta rentrée", demande: "Ajoute en haut du site un bandeau qui annonce ma rentrée de septembre et mes nouveautés." },
  { titre: "Montrer tes avis clients", demande: "Ajoute une section « Ils nous font confiance » avec 3 avis de clients, présentés simplement." },
  { titre: "Mettre à jour tes services et tes prix", demande: "Relis la section de mes services et de mes prix et rends-la plus claire, avec un bouton de contact sous chaque service." },
  { titre: "Préparer les fêtes", demande: "Ajoute en haut du site un bandeau pour les fêtes avec mes horaires de fin d'année et mes offres de Noël." },
  { titre: "Ton site en version fêtes", demande: "Passe mon site en version fêtes : un bandeau « Joyeuses fêtes », mes horaires de fin d'année et une section d'idées cadeaux si ça concerne mon activité." },
];
export const miseAJourDuMois = (d = new Date()) => MISES_A_JOUR[d.getMonth()];
