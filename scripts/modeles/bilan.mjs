// Modèle « Bilan » : expert-comptable, conseil financier, d'après une maquette de Jean (photo de bureau en verre, titre sobre, encart blanc).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Bilan", slug: "bilan", metier: "Expert-comptable, conseil financier", style: "Verre et ardoise", marque: "Bilan conseil", bouton: "Prendre rendez-vous", email: "contact@bilan-conseil.fr",
  photo: "corporate office photography, glass and concrete, daylight, calm, high detail, no text, no logo, no watermark",
  theme: { rayon: 16, polices: { titres: "DM Sans", texte: "DM Sans", import: "family=DM+Sans:wght@500;700", graisseTitre: 500 }, couleurs: { fond: "#F5F6F7", texte: "#16191D", doux: "#62676E", accent: "#16191D", surAccent: "#fff", carte: "#FFFFFF", doux2: "#ECEEF0", ligne: "#DFE2E6", sombre: "#16191D" } },
  nav: [["Missions", "missions"], ["Tarifs", "tarifs"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "photo", titre: "Des conseils précis, des décisions sereines", texte: "Comptabilité, fiscalité et conseil pour les indépendants, les commerçants et les PME.", bouton: "Trouver mon conseiller", ancre: "missions", bouton2: "Nos tarifs", pastille: ["Clarté stratégique", "Des chiffres qui aident à décider"], photo: "A senior businessman reading on a laptop in a modern glass office, soft daylight", alt: "Un conseiller dans son bureau" },
  sections: [
    { id: "missions", type: "cartes", sous: "Missions", titre: "Ce que nous prenons en charge", cartes: [{ titre: "Comptabilité", texte: "Saisie, bilan, liasse fiscale." }, { titre: "Social", texte: "Fiches de paie, déclarations." }, { titre: "Création", texte: "Statut, business plan, démarches." }, { titre: "Conseil", texte: "Rémunération, optimisation, prévisions." }] },
    { id: "tarifs", type: "prix", fond: "doux", sous: "Tarifs", titre: "Des forfaits mensuels clairs", offres: [{ nom: "Indépendant", prix: "79 €", unite: " HT / mois", points: ["Micro et BNC", "Déclarations comprises", "Appli de notes de frais"] }, { nom: "Société", prix: "190 €", unite: " HT / mois", points: ["SAS, SARL", "Bilan et liasse", "Un expert dédié"] }, { nom: "Société + paie", prix: "260 €", unite: " HT / mois", points: ["Tout Société", "Jusqu'à 3 salariés", "Conseil trimestriel"] }] },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Changer d'expert-comptable, simplement", etapes: [["Rendez-vous", "On fait le point sur votre activité."], ["Lettre de mission", "Un prix fixe, signé en ligne."], ["Reprise", "On s'occupe de tout avec votre ancien cabinet."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Peut-on tout faire à distance ?", "Oui, documents et rendez-vous en ligne."], ["Puis-je changer en cours d'année ?", "Oui, nous reprenons le dossier."]] },
  ],
  fin: { titre: "Un expert-comptable qui répond", texte: "Premier rendez-vous offert, réponse sous 24 h." },
});
