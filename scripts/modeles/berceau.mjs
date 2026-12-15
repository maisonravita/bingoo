// Modèle « Berceau » : crèche, micro-crèche, assistante maternelle (1er déc. 2026, deuxième modèle petite enfance à côté de Préau).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Berceau", slug: "berceau", metier: "Crèche, micro-crèche", style: "Pêche et bleu doux", marque: "Micro-crèche Berceau", bouton: "Demander une place", email: "contact@creche-berceau.fr",
  photo: "soft childcare photography, bright nursery, wooden toys, natural light, high detail, no text, no logo, no watermark",
  theme: { rayon: 28, polices: { titres: "Quicksand", texte: "Nunito", import: "family=Quicksand:wght@600;700&family=Nunito:wght@400;600;700", graisseTitre: 700 }, couleurs: { fond: "#FFF8F2", texte: "#2B3550", doux: "#6A7186", accent: "#F28C6B", surAccent: "#fff", carte: "#FFFFFF", doux2: "#EAF1FA", ligne: "#F0E2D6", sombre: "#2B3550" } },
  nav: [["La crèche", "creche"], ["Une journée", "journee"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "split", sur: "10 berceaux, de 10 semaines à 3 ans", titre: "Grandir en douceur, à deux pas de chez vous", texte: "Une petite équipe diplômée, des repas faits maison et un jardin : votre enfant est accueilli comme à la maison.", bouton: "Demander une place", ancre: "contact", bouton2: "Une journée chez nous", photo: "Toddlers playing with wooden toys in a bright nursery", alt: "Des tout-petits qui jouent" },
  sections: [
    { id: "creche", type: "cartes", sous: "La crèche", titre: "Ce qui fait la différence", colonnes: 3, cartes: [{ titre: "Petits groupes", texte: "10 enfants, 4 professionnelles diplômées.", photo: "A caregiver reading a book to toddlers" }, { titre: "Repas maison", texte: "Cuisinés sur place, produits frais et de saison.", photo: "Toddler eating vegetables at a small table" }, { titre: "Jardin", texte: "Sortie dehors tous les jours, quand il fait beau.", photo: "Toddlers playing outside on grass" }] },
    { id: "journee", type: "etapes", fond: "doux", sous: "Une journée", titre: "Le rythme de votre enfant", etapes: [["8 h", "Accueil en douceur"], ["11 h 30", "Repas"], ["13 h", "Sieste"], ["16 h", "Goûter et jeux"]] },
    { id: "tarifs", type: "liste", sous: "Tarifs", titre: "Tarifs et aides", lignes: [["Prestation PAJE", "Aide de la CAF selon vos revenus", "déduite"], ["Crédit d'impôt", "50 % des frais restants", "inclus"], ["Reste à charge moyen", "Pour un temps plein", "dès 2 € / h"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Quand faut-il s'inscrire ?", "Dès le 6e mois de grossesse, idéalement."], ["Y a-t-il une période d'adaptation ?", "Oui, une semaine en douceur, avec vous."]] },
  ],
  fin: { titre: "Une place pour votre enfant ?", texte: "Écrivez-nous, nous organisons une visite avec vous." },
});
