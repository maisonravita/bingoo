// Modèle « Berline » (1er déc. 2026) : VTC premium et location avec chauffeur, d'après une maquette envoyée par Jean (fond
// noir, berline noire en grand, deuxième ligne de titre dorée, avantages en cartes sombres, catégories de véhicules en
// photos). Textes originaux, aucune marque ni modèle de voiture cité.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Berline", slug: "berline", metier: "VTC premium, chauffeur privé", style: "Noir et or", marque: "BERLINE", bouton: "Réserver", email: "contact@berline-vtc.fr",
  photo: "luxury black car photography, dark moody background, warm golden light, high detail, no text, no logo, no brand badge, no license plate, no watermark",
  theme: { rayon: 16, logoMaj: true, polices: { titres: "Manrope", texte: "Manrope", import: "family=Manrope:wght@400;500;600;700", graisseTitre: 500 }, couleurs: { fond: "#0E0E0E", texte: "#F3F0EA", doux: "#A39D93", accent: "#C9A15A", surAccent: "#111111", carte: "#171717", doux2: "#141414", ligne: "#2A2A2A", sombre: "#060606" } },
  nav: [["Accueil", "hero"], ["Véhicules", "vehicules"], ["Avantages", "avantages"], ["Questions", "questions"]],
  hero: { type: "fondu", romain: true, sur: "Chauffeurs privés, berlines et vans", titre: "Voyagez mieux.", titre2: "Payez juste.", texte: "Un chauffeur privé et une voiture haut de gamme, pour vos trajets, vos rendez-vous et vos soirées.", bouton: "Voir les véhicules", ancre: "vehicules", bouton2: "Réserver", photo: "A shiny black luxury sedan parked on a dark road at dusk, dramatic golden backlight, front three-quarter view", alt: "Une berline noire au crépuscule", carte: ["Prix fixe", "annoncé avant le départ"] },
  sections: [
    { id: "avantages", type: "cartes", sous: "Pourquoi nous", titre: "Plus qu'un simple trajet", colonnes: 4, cartes: [
      { titre: "Prix fixe", texte: "Le prix est annoncé avant de partir, sans surprise." },
      { titre: "Ponctualité", texte: "Le chauffeur est là cinq minutes avant l'heure." },
      { titre: "Confort", texte: "Voitures récentes, eau fraîche et chargeurs à bord." },
      { titre: "7 j / 7", texte: "Jour et nuit, sur réservation." },
    ] },
    { id: "vehicules", type: "cartes", fond: "doux", sous: "Nos véhicules", titre: "La voiture qu'il vous faut", colonnes: 3, ratio: "4 / 3", format: "landscape_4_3", cartes: [
      { titre: "Berline", texte: "Jusqu'à 3 passagers, pour vos rendez-vous et vos trajets.", prix: "dès 45 €", photo: "A black luxury sedan in a dark studio with soft golden rim light" },
      { titre: "Van", texte: "Jusqu'à 7 passagers et leurs bagages, pour les familles et les groupes.", prix: "dès 70 €", photo: "A black passenger van parked in a dark garage with warm lights" },
      { titre: "Classe affaires", texte: "Pour vos clients et vos événements, chauffeur en costume.", prix: "Sur demande", photo: "A chauffeur in a dark suit holding the rear door of a black car open at night" },
    ] },
    { id: "promesse", type: "manifeste", sous: "Notre engagement", titre: "Chaque trajet doit être *aussi agréable* que l'arrivée.", texte: "Nos chauffeurs connaissent la ville et respectent votre temps." },
    { id: "reserver", type: "etapes", fond: "doux", sous: "Réserver", titre: "En trois étapes", etapes: [["Votre trajet", "Départ, arrivée, date et heure."], ["Votre véhicule", "Berline, van ou classe affaires."], ["Confirmation", "Le prix et le nom de votre chauffeur."]] },
    { id: "questions", type: "faq", sous: "Questions", titre: "Vos questions", questions: [["Faut-il réserver à l'avance ?", "Oui, de préférence la veille pour un aéroport."], ["Le prix est-il définitif ?", "Oui, le prix annoncé est celui que vous payez."], ["Faites-vous les longues distances ?", "Oui, partout en France, sur devis."]] },
  ],
  fin: { titre: "Votre chauffeur vous attend", texte: "Indiquez votre trajet, nous vous confirmons le prix et le véhicule dans l'heure." },
});
