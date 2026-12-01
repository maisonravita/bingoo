// Modèle « Cartable » : école en ligne, soutien scolaire, d'après une maquette de Jean (fond sombre, portraits dans des pilules colorées).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Cartable", slug: "cartable", metier: "École en ligne, soutien scolaire, cours particuliers", style: "Nuit et couleurs vives", marque: "Cartable", bouton: "Commencer", email: "bonjour@cartable-ecole.fr",
  photo: "colorful portraits of smiling students holding books, vivid solid color backgrounds, high detail, no text, no logo, no watermark",
  theme: { rayon: 24, polices: { titres: "Poppins", texte: "Poppins", import: "family=Poppins:wght@500;600;700", graisseTitre: 600 }, couleurs: { fond: "#17141D", texte: "#F3F4EF", doux: "#A3A89F", accent: "#3BA3F2", surAccent: "#fff", carte: "#221E2A", doux2: "#1D1924", ligne: "#332E3D", sombre: "#050605" } },
  nav: [["Matières", "matieres"], ["Niveaux", "niveaux"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "split", titre: "L'école en ligne qui donne confiance", texte: "Des profs diplômés en visio, des exercices corrigés et un suivi chaque semaine, du CP à la terminale.", bouton: "Commencer aujourd'hui", ancre: "tarifs", bouton2: "S'inscrire", photo: "A grid of smiling young students holding books, each on a different bright color background in rounded pill shapes", alt: "Des élèves souriants" },
  sections: [
    { id: "niveaux", type: "cartes", sous: "Niveaux", titre: "Choisissez votre niveau", colonnes: 3, cartes: [{ titre: "Primaire", texte: "Lecture, calcul, méthode." }, { titre: "Collège", texte: "Maths, français, anglais, brevet." }, { titre: "Lycée", texte: "Spécialités, bac, orientation." }] },
    { id: "matieres", type: "chiffres", fond: "doux", sous: "Résultats", titre: "Des progrès qui se voient", chiffres: [["+3 points", "de moyenne en un trimestre"], ["450", "profs diplômés"], ["4,8/5", "avis des parents"]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Des formules simples", offres: [{ nom: "Exercices", prix: "19 €", unite: " / mois", points: ["Exercices corrigés", "Toutes les matières", "Sans engagement"] }, { nom: "Suivi", prix: "59 €", unite: " / mois", points: ["1 cours en visio par semaine", "Exercices illimités", "Bilan mensuel aux parents"] }, { nom: "Intensif", prix: "119 €", unite: " / mois", points: ["3 cours par semaine", "Préparation brevet ou bac", "Prof attitré"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Les cours sont-ils déductibles des impôts ?", "Oui, 50 % de crédit d'impôt sur les cours particuliers."], ["Peut-on changer de prof ?", "Oui, à tout moment."]] },
  ],
  fin: { titre: "Un premier cours offert", texte: "Inscrivez votre enfant et testez sans engagement." },
});
