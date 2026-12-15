// Modèle « Parc » (2 déc. 2026) : agence de location de voitures et d'utilitaires, sur la mise en page des maquettes de
// location de bateaux envoyées par Jean (grande photo, titre, barre de réservation posée dessous, flotte en cartes avec prix).
// Textes originaux, aucune marque reprise (ni sur les voitures, ni dans les textes).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Parc", slug: "parc", metier: "Location de voitures et d'utilitaires", style: "Graphite et vert", marque: "PARC", bouton: "Réserver", email: "agence@parc-location.fr",
  photo: "automotive photography, clean modern cars, natural daylight, sharp, high detail, no text, no logo, no brand badge, no license plate, no watermark",
  theme: { rayon: 16, logoMaj: true, polices: { titres: "Space Grotesk", texte: "Inter", import: "family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600", graisseTitre: 600 }, couleurs: { fond: "#F5F6F4", texte: "#15181A", doux: "#5F666B", accent: "#0E7C5A", surAccent: "#FFFFFF", carte: "#FFFFFF", doux2: "#ECEEEA", ligne: "#DCDFDA", sombre: "#15181A", etiquette: "#0E7C5A" } },
  nav: [["Nos véhicules", "vehicules"], ["Conditions", "conditions"], ["Agence", "comment"], ["Questions", "questions"]],
  hero: { type: "reservation", titre: "Louez la voiture qu'il vous faut", texte: "Citadines, SUV et utilitaires, à l'heure, à la journée ou au mois. Prêts à partir, kilométrage clair, sans surprise au retour.", photo: "A row of clean modern rental cars, a compact car, an SUV and a white van, parked in front of a bright modern rental agency on a sunny day", alt: "Des voitures de location devant l'agence", champs: [["Agence", "Centre-ville"], ["Véhicule", "Tous"], ["Départ", "Choisir une date"], ["Retour", "Choisir une date"]], resa: "Voir les prix" },
  sections: [
    { id: "vehicules", type: "cartes", sous: "Nos véhicules", titre: "Choisissez votre véhicule", colonnes: 4, ratio: "4 / 3", format: "landscape_4_3", cartes: [
      { titre: "Citadine", texte: "5 places · boîte manuelle · idéale en ville", prix: "dès 39 € / jour", photo: "A small white city car parked on a clean street, three quarter front view" },
      { titre: "SUV", texte: "5 places · boîte automatique · grand coffre", prix: "dès 69 € / jour", photo: "A grey family SUV parked on a mountain road viewpoint, three quarter view" },
      { titre: "Monospace", texte: "7 places · pour les familles et les groupes", prix: "dès 89 € / jour", photo: "A dark blue seven seat minivan parked near a beach parking lot" },
      { titre: "Utilitaire 12 m³", texte: "Permis B · idéal pour un déménagement", prix: "dès 59 € / jour", photo: "A white cargo van with open rear doors in front of a residential building" },
    ] },
    { id: "conditions", type: "liste", fond: "doux", sous: "Conditions", titre: "Ce qu'il faut pour louer", lignes: [["Permis", "Depuis au moins 2 ans, en cours de validité.", "obligatoire"], ["Caution", "Bloquée sur votre carte, rendue au retour.", "dès 500 €"], ["Kilométrage", "200 km par jour inclus, puis au kilomètre.", "0,25 € / km"], ["Second conducteur", "À ajouter au contrat avant le départ.", "5 € / jour"]] },
    { id: "comment", type: "etapes", sous: "Comment ça marche", titre: "Trois étapes, et vous roulez", etapes: [["Vous réservez", "Le véhicule, les dates, l'agence de départ."], ["Vous passez à l'agence", "Permis, carte bancaire, état des lieux en 10 minutes."], ["Vous rendez le véhicule", "Au même endroit, avec le même niveau de carburant."]] },
    { id: "questions", type: "faq", fond: "doux", sous: "Questions", titre: "Vos questions", questions: [["Peut-on louer pour quelques heures ?", "Oui, les utilitaires se louent dès 4 heures, idéal pour un petit déménagement."], ["L'assurance est-elle comprise ?", "Oui, avec une franchise ; une option la réduit."], ["Et si je rends le véhicule en retard ?", "Prévenez-nous : une heure de retard est tolérée, au-delà une journée est comptée."]] },
  ],
  fin: { titre: "Réservez votre véhicule", texte: "Dites-nous les dates et le véhicule : nous vous confirmons la disponibilité et le prix." },
});
