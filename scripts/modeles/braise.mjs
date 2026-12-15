// Modèle « Braise » : pizzeria au feu de bois, d'après une maquette de Jean (orange vif et crème, titre en capitales, pizzas en cartes).
// Photos générées : sur le modèle seulement, jamais sur le site d'un vrai restaurant.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Braise", slug: "braise", metier: "Pizzeria, feu de bois", style: "Orange brique et crème", marque: "BRAISE pizzeria", bouton: "Commander", email: "bonjour@braise-pizza.fr",
  photo: "food photography of wood-fired pizza, warm light, rustic, high detail, no text, no logo, no watermark",
  theme: { rayon: 18, majuscules: true, polices: { titres: "Bebas Neue", texte: "DM Sans", import: "family=Bebas+Neue&family=DM+Sans:wght@400;500;700", graisseTitre: 400 }, couleurs: { fond: "#EFE9DA", texte: "#3A1505", doux: "#7A5A48", accent: "#E8470F", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E5DDC9", ligne: "#D9CFB7", sombre: "#E8470F" } },
  nav: [["La carte", "carte"], ["Offres", "offres"], ["Nous trouver", "infos"], ["Questions", "faq"]],
  hero: { type: "split", titre: "Chaque bouchée est une fête", texte: "Pâte maturée 48 h, cuisson au feu de bois, sur place, à emporter ou livrée chez vous.", bouton: "Voir la carte", ancre: "carte", bouton2: "Commander", photo: "A wood-fired pizza with tomatoes and basil on a wooden board, slices cut, top view, orange background", alt: "Une pizza au feu de bois" },
  sections: [
    { id: "carte", type: "cartes", sous: "La carte", titre: "Nos pizzas", cartes: [{ titre: "Margherita", texte: "Tomate, mozzarella, basilic", prix: "11 €", photo: "A margherita pizza fresh from a wood oven" }, { titre: "Reine", texte: "Jambon, champignons", prix: "13 €", photo: "A ham and mushroom pizza on a wooden peel" }, { titre: "Quatre fromages", texte: "Mozzarella, gorgonzola, comté, chèvre", prix: "14 €", photo: "A four cheese pizza with melting cheese pull" }, { titre: "Diavola", texte: "Salami piquant, olives", prix: "14 €", photo: "A spicy salami pizza with olives, rustic table" }] },
    { id: "offres", type: "duo", fond: "doux", sous: "Notre four", titre: "Le goût du feu de bois", texte: "Notre four chauffe à 450 °C : la pâte cuit en 90 secondes, croustillante dehors et moelleuse dedans. Les produits viennent d'Italie et des producteurs du coin.", points: [["Pâte maison", "Maturée 48 heures."], ["Mardi", "Deuxième pizza à moitié prix."]], photo: "A pizzaiolo sliding a pizza into a glowing wood-fired oven", alt: "Le four à bois" },
    { id: "infos", type: "liste", sous: "Nous trouver", titre: "Horaires", lignes: [["Mardi - jeudi", "Sur place et à emporter", "18 h - 22 h"], ["Vendredi - samedi", "Sur place et à emporter", "18 h - 23 h"], ["Dimanche", "Midi et soir", "12 h - 14 h, 18 h - 22 h"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Bon à savoir", questions: [["Livrez-vous ?", "Oui, dans un rayon de 5 km."], ["Avez-vous des pizzas végétariennes ?", "Oui, quatre sur la carte."]] },
  ],
  fin: { titre: "Une envie de pizza ?", texte: "Commandez en ligne, prête en 15 minutes." },
});
