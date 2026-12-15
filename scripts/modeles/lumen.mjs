// Modèle « Lumen » : centre médical et imagerie, d'après une maquette de Jean (blanc, vert tendre, grand visuel anatomique).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Lumen", slug: "lumen", metier: "Centre médical, imagerie, clinique", style: "Blanc et vert d'eau", marque: "Lumen santé", bouton: "Prendre rendez-vous", email: "accueil@lumen-sante.fr",
  photo: "clean modern medical photography, soft light, white and pale green, high detail, no text, no logo, no watermark",
  theme: { rayon: 30, polices: { titres: "Plus Jakarta Sans", texte: "Plus Jakarta Sans", import: "family=Plus+Jakarta+Sans:wght@500;700", graisseTitre: 700 }, couleurs: { fond: "#F6F7F4", texte: "#1B1D1F", doux: "#6B6F73", accent: "#1B1D1F", surAccent: "#fff", carte: "#FFFFFF", doux2: "#EEF4D8", ligne: "#E3E6DF", sombre: "#1B1D1F" } },
  nav: [["Examens", "examens"], ["Spécialistes", "specialistes"], ["Votre venue", "venue"], ["Questions", "faq"]],
  hero: { type: "carte", sur: "Centre médical", titre: "Diagnostiquer et suivre, au même endroit", texte: "IRM, scanner, échographie et consultations de spécialistes, avec des résultats en ligne.", bouton: "Prendre rendez-vous", ancre: "contact", bouton2: "Nos examens", photo: "A modern bright MRI room with a white scanner, soft green light", alt: "Une salle d'IRM" },
  sections: [
    { id: "examens", type: "cartes", sous: "Examens", titre: "Nos examens", colonnes: 3, cartes: [{ titre: "IRM et scanner", texte: "Rendez-vous sous 7 jours.", photo: "A white MRI scanner in a clean room" }, { titre: "Échographie", texte: "Sans attente, sur rendez-vous.", photo: "An ultrasound machine in a bright exam room" }, { titre: "Téléconsultation", texte: "Avec nos médecins, en vidéo.", photo: "A smiling female doctor in a white coat on a video call" }] },
    { id: "specialistes", type: "chiffres", fond: "doux", sous: "Spécialistes", titre: "Une équipe complète", chiffres: [["25", "médecins"], ["12", "spécialités"], ["48 h", "pour vos résultats"]] },
    { id: "venue", type: "etapes", sous: "Votre venue", titre: "Le jour de l'examen", etapes: [["Réservez", "En ligne ou par téléphone."], ["Venez", "Avec votre ordonnance et votre carte Vitale."], ["Recevez", "Vos résultats en ligne sous 48 h."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faut-il une ordonnance ?", "Oui pour l'imagerie, non pour les consultations."], ["Le parking est-il gratuit ?", "Oui, pour nos patients."]] },
  ],
  fin: { titre: "Besoin d'un examen ?", texte: "Prenez rendez-vous en ligne en quelques clics." },
});
