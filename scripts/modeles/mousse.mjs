// Modèle « Mousse » : agence créative, identité et sites, d'après une maquette de Jean (nom géant vert sauge, photo d'équipe en réunion).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Mousse", slug: "mousse", metier: "Agence créative, identité de marque, agence de communication", style: "Sauge et vert sapin", marque: "MOUSSE", bouton: "Lancer un projet", email: "hello@mousse-studio.fr",
  photo: "corporate creative agency photography, team meeting, sage green walls, soft light, high detail, no text, no logo, no watermark",
  theme: { rayon: 6, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#F1F2EE", texte: "#17211A", doux: "#5E665F", accent: "#1F4A2C", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E6E9E2", ligne: "#D7DCD3", sombre: "#1F4A2C" } },
  nav: [["Services", "services"], ["Réalisations", "realisations"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "geant", titre: "mousse studio", couleurTitre: "#A9B4A6", mots: ["Identité", "Sites web", "Campagnes"], texte: "Nous créons des identités de marque et des sites qui transforment votre public en clients fidèles.", bouton: "Lancer un projet", ancre: "contact", photo: "A man in a green cardigan presenting standing at the end of a meeting table with colleagues, sage green wall", alt: "Une réunion d'équipe" },
  sections: [
    { id: "services", type: "cartes", sous: "Services", titre: "Ce que nous faisons", colonnes: 3, cartes: [{ titre: "Identité de marque", texte: "Nom, logo, couleurs, ton." }, { titre: "Sites web", texte: "Rapides, beaux, et qui vendent." }, { titre: "Campagnes", texte: "Réseaux sociaux et publicité." }] },
    { id: "realisations", type: "galerie", fond: "doux", sous: "Réalisations", titre: "Quelques projets", photos: ["A brand identity mockup on paper cards, sage green", "A laptop showing an elegant website on a desk, minimal", "Branded packaging boxes on a green background", "A team sketching logos on paper", "A billboard poster mockup in a city street, abstract design"] },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Du brief au lancement", etapes: [["Comprendre", "Votre marché, vos clients, vos ambitions."], ["Créer", "Des pistes, puis la bonne."], ["Lancer", "Site en ligne, campagne prête."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Combien coûte une identité ?", "À partir de 3 500 € HT, selon le projet."], ["Combien de temps ?", "De 4 à 8 semaines."]] },
  ],
  fin: { titre: "Une marque à faire grandir ?", texte: "Racontez-nous votre projet, réponse sous 48 h." },
});
