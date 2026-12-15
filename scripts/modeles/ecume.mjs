// Modèle « Écume » : bijoux fins, d'après une maquette de Jean (photo de bord de mer, blanc, nouveautés et catégories en grille).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Écume", slug: "ecume", metier: "Bijoux fins, joaillerie, bagues de fiançailles", style: "Bleu mer et blanc", marque: "ÉCUME", bouton: "Le catalogue", email: "bonjour@ecume-bijoux.fr",
  photo: "summer jewelry editorial photography, sea and sunlight, golden skin, natural, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 0, logoMaj: true, polices: { titres: "Manrope", texte: "Manrope", import: "family=Manrope:wght@400;500", graisseTitre: 400 }, couleurs: { fond: "#FFFFFF", texte: "#1A1A1A", doux: "#6A6A6A", accent: "#1A1A1A", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F5F5F5", ligne: "#E8E8E8", sombre: "#1A1A1A" } },
  nav: [["Catalogue", "nouveautes"], ["La marque", "marque"], ["Sur mesure", "faq"], ["Contact", "contact"]],
  hero: { type: "photo", centre: true, titre: "Des bijoux qui deviennent vous", texte: "Or, argent et pierres fines, à porter tous les jours.", bouton: "Voir le catalogue", ancre: "nouveautes", photo: "A woman floating in clear sea water with a hand wearing gold rings over her face, sunlight", alt: "Une femme dans l'eau avec des bagues" },
  sections: [
    { id: "nouveautes", type: "cartes", sous: "Nouveautés", titre: "Les nouveautés", cartes: [{ titre: "Bague Mini", prix: "129 €", photo: "Hands holding a seashell wearing a gold ring, sea background" }, { titre: "Bracelet Mini", prix: "129 €", photo: "A delicate gold chain bracelet on a white background" }, { titre: "Boucles Mini", prix: "129 €", photo: "Silver hoop earrings with small stones on a white background" }, { titre: "Pendentif Mini", prix: "129 €", photo: "A rose gold clover pendant necklace on a white background" }] },
    { id: "marque", type: "duo", fond: "doux", sous: "La marque", titre: "Pensés au bord de la mer", texte: "Des bijoux fins, inspirés par la lumière de l'été, fabriqués en France dans des métaux recyclés.", points: [["Métaux recyclés", "Or 18 carats et argent 925."], ["Sur mesure", "Bagues de fiançailles à votre idée."]], photo: "A woman with windswept hair wearing a shell earring by the sea", alt: "Une femme au bord de la mer" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faites-vous des bagues de fiançailles ?", "Oui, sur mesure, sur rendez-vous."], ["La livraison est-elle assurée ?", "Oui, toujours, et offerte."]] },
  ],
  fin: { titre: "Un bijou pour une occasion ?", texte: "Écrivez-nous, nous vous conseillons." },
});
