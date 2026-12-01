// Modèle « Dandy » : boutique de mode homme, d'après une maquette de Jean (crème, produit en grand, sélection en cartes, bandeau golf).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Dandy", slug: "dandy", metier: "Boutique de vêtements homme, prêt-à-porter", style: "Crème et vert sapin", marque: "Dandy", bouton: "La boutique", email: "bonjour@dandy-mode.fr",
  photo: "menswear e-commerce photography, cream studio background, natural light, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 8, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#F3F1EC", texte: "#1C1E1B", doux: "#64665F", accent: "#1C1E1B", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E9E6DF", ligne: "#DDD9D0", sombre: "#2B3326" } },
  nav: [["Homme", "selection"], ["Nouveautés", "nouveautes"], ["Livraison", "faq"], ["Contact", "contact"]],
  hero: { type: "split", sur: "Nouveau", titre: "Le polo premium", texte: "Coton premium, coupe ajustée : le juste équilibre entre confort et allure, du week-end au bureau. 89 €.", bouton: "Ajouter au panier", ancre: "selection", bouton2: "Toute la collection", photo: "A man in sunglasses wearing a pink polo shirt and cream trousers holding a canvas bag, light studio", alt: "Un homme en polo rose" },
  sections: [
    { id: "selection", type: "cartes", sous: "Meilleures ventes", titre: "Notre sélection pour vous", cartes: [{ titre: "T-shirt classique", prix: "45 €", photo: "A cream crew neck t-shirt on a light background, product shot" }, { titre: "Chino droit", prix: "79 €", photo: "Beige chino trousers folded, product shot" }, { titre: "Baskets cuir", prix: "120 €", photo: "White leather sneakers, product shot" }, { titre: "Polo de golf", prix: "75 €", photo: "A dark green polo shirt, product shot" }] },
    { id: "nouveautes", type: "duo", fond: "sombre", sous: "Les essentiels", titre: "Le style, sur le parcours et ailleurs", texte: "Des pièces de qualité pour l'homme d'aujourd'hui : simples, durables et faciles à porter ensemble.", points: [["Livraison offerte", "Dès 100 € d'achat."], ["Retours faciles", "Sous 30 jours."]], photo: "A golf bag with clubs and a white towel on a green course, blurred", alt: "Un sac de golf" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Quels sont les délais de livraison ?", "2 à 4 jours ouvrés en France."], ["Comment choisir ma taille ?", "Un guide des tailles est sur chaque fiche."]] },
  ],
  fin: { titre: "Recevez nos nouveautés", texte: "Inscrivez-vous : -10 % sur votre première commande." },
});
