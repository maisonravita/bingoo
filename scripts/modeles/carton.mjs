// Modèle « Carton » : déménageur, d'après une maquette de Jean (rouge et noir, titre capitales sur photo de camion, services en cartes).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Carton", slug: "carton", metier: "Déménagement, déménageur", style: "Rouge et noir", marque: "CARTON déménagement", bouton: "Devis gratuit", email: "contact@carton-demenagement.fr",
  photo: "moving company photography, movers carrying boxes, red truck, daylight, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 18, majuscules: true, polices: { titres: "Oswald", texte: "Inter", import: "family=Oswald:wght@500;600&family=Inter:wght@400;500", graisseTitre: 600 }, couleurs: { fond: "#FBF7F4", texte: "#151515", doux: "#61595A", accent: "#D6202F", surAccent: "#fff", carte: "#FFFFFF", doux2: "#FBEFF0", ligne: "#EDDCDD", sombre: "#151515" } },
  nav: [["Services", "services"], ["Pourquoi nous", "pourquoi"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "photo", titre: "Déménagez sans stress", texte: "Particuliers et entreprises : un déménagement rapide, soigné et au juste prix.", bouton: "Demander un devis", ancre: "contact", pastille: ["20 000 déménagements", "réalisés avec soin"], photo: "A red moving truck parked on a cobblestone street in front of houses, cardboard boxes", alt: "Un camion de déménagement" },
  sections: [
    { id: "pourquoi", type: "duo", sous: "Pourquoi nous", titre: "Votre partenaire de déménagement", texte: "Que ce soit pour votre logement, vos bureaux ou un seul meuble, notre équipe s'occupe de tout avec soin et vous tient informé.", points: [["Disponible 7j/7", "Pour répondre à vos questions."], ["Horaires souples", "Y compris le samedi."], ["Assurance comprise", "Vos biens sont couverts."]], photo: "A smiling mover in a red shirt and blue overalls on the phone holding a cardboard box", alt: "Un déménageur souriant" },
    { id: "services", type: "cartes", fond: "doux", sous: "Services", titre: "Nos services de déménagement", cartes: [{ titre: "Logement", texte: "Studio ou maison.", photo: "Movers carrying a sofa into a house" }, { titre: "Bureaux", texte: "Week-end compris.", photo: "Movers packing office equipment in boxes" }, { titre: "Emballage", texte: "On emballe tout pour vous.", photo: "Cardboard boxes being taped in an empty room" }, { titre: "Longue distance", texte: "Partout en France.", photo: "A red truck on a highway at sunset" }] },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Comment ça marche", etapes: [["Devis", "En ligne ou après visite."], ["Préparation", "Cartons livrés chez vous."], ["Jour J", "On charge, on transporte, on installe."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Fournissez-vous les cartons ?", "Oui, livrés gratuitement avant le jour J."], ["Combien de temps à l'avance réserver ?", "Trois semaines en moyenne, plus en été."]] },
  ],
  fin: { titre: "Un déménagement en vue ?", texte: "Devis gratuit en 2 minutes." },
});
