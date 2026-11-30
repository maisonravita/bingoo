// Modèle « Terre » : agence d'architecture, d'après la maquette « Terra cotta » (photo sombre plein cadre, titre immense, fiche du projet).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Terre", slug: "terre", metier: "Agence d'architecture", style: "Ciel d'orage et lin", marque: "TERRE architectes", bouton: "Demander un projet", email: "contact@terre-architectes.fr",
  photo: "architectural photography, moody dramatic sky, natural materials, high detail, no text, no logo, no watermark, no people",
  theme: { rayon: 18, logoMaj: true, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500", graisseTitre: 600 }, couleurs: { fond: "#F3EEE7", texte: "#1D1E1C", doux: "#6A6A64", accent: "#F3EEE7", surAccent: "#1D1E1C", carte: "#FFFFFF", doux2: "#E9E2D8", ligne: "#DDD5C9", sombre: "#1D1E1C" } },
  nav: [["Accueil", "hero"], ["Projets", "projets"], ["Démarche", "demarche"], ["Contact", "contact"]],
  hero: { type: "sombre", titre: "TERRE <em style=\"font-family:Georgia,serif;font-style:italic;text-transform:none\">cotta</em>", texte: "Une maison compacte sur pilotis, ouverte sur la steppe : l'architecture qui dialogue avec le paysage.", bouton: "Voir nos projets", ancre: "projets", pastille: ["Maison individuelle · 173 m²", "Livrée en 2025"], photo: "A modern concrete and dark wood house on stilts on a grassy hillside under a stormy sky, large glass windows", alt: "Une maison contemporaine sur une colline" },
  sections: [
    { id: "projets", type: "cartes", fond: "sombre", sous: "Projets", titre: "Des lieux pensés pour durer", colonnes: 3, cartes: [{ tag: "Maison", titre: "Maison des Pins", texte: "Bois, béton brut et lumière zénithale.", photo: "A minimalist wooden house in a pine forest at dusk" }, { tag: "Rénovation", titre: "Grange du Col", texte: "Une grange devenue maison familiale.", photo: "A renovated stone barn with large black window frames" }, { tag: "Bureaux", titre: "Atelier Nord", texte: "Des espaces de travail ouverts et calmes.", photo: "A bright minimalist office with concrete floor and plants" }] },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Du premier croquis aux clés", etapes: [["Écouter", "Vos envies, votre budget, votre terrain : on commence par une visite."], ["Dessiner", "Esquisses, plans et maquette 3D jusqu'à la version qui vous ressemble."], ["Construire", "Permis, choix des entreprises et suivi du chantier jusqu'à la livraison."]] },
    { id: "chiffres", type: "chiffres", sous: "En chiffres", titre: "Quinze ans de projets", chiffres: [["15", "années d'expérience"], ["82", "projets livrés"], ["6", "architectes"], ["3", "prix d'architecture"]] },
  ],
  fin: { titre: "Votre projet commence par une conversation", texte: "Parlez-nous de votre terrain ou de votre maison : premier rendez-vous offert." },
});
