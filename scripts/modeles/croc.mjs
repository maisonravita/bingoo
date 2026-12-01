// Modèle « Croc » : street food multi-catégories, livraison rapide, d'après une maquette de Jean (bordeaux, titre en capitales, catégories colorées).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Croc", slug: "croc", metier: "Street food, snack, livraison rapide", style: "Bordeaux et couleurs pop", marque: "CROC", bouton: "Commander", email: "hello@croc-food.fr",
  photo: "vibrant street food photography, people eating burgers pizza wraps, colorful, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 18, majuscules: true, polices: { titres: "Anton", texte: "Inter", import: "family=Anton&family=Inter:wght@400;500;600", graisseTitre: 400 }, couleurs: { fond: "#FFFBF2", texte: "#4A0D12", doux: "#7A5A55", accent: "#F47B2A", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F4EDE0", ligne: "#EADFCC", sombre: "#4A0D12" } },
  nav: [["Menu", "menu"], ["Offres", "offres"], ["Avis", "avis"], ["Questions", "faq"]],
  hero: { type: "sombre", centre: true, sur: "Livré en 25 minutes ou moins", titre: "Envie. Commande. Dévore.", texte: "Burgers, pizzas, wraps, poulet et bols, préparés minute et livrés chauds.", bouton: "Commander", ancre: "menu", bouton2: "Voir les offres", photo: "A collage-like scene of people biting into burgers, pizza and wraps, vivid colors", alt: "Des gens qui mangent" },
  sections: [
    { id: "menu", type: "cartes", sous: "Menu", titre: "Choisissez votre envie", cartes: [{ titre: "Burgers", texte: "Double smash, cheddar", prix: "11,50 €", photo: "A double smash burger on an orange background" }, { titre: "Pizzas", texte: "Pâte fine, cuisson minute", prix: "dès 10 €", photo: "A woman biting into a pepperoni pizza slice" }, { titre: "Wraps", texte: "Poulet, crudités, sauce maison", prix: "9 €", photo: "A woman eating a wrap in front of a car" }, { titre: "Poulet", texte: "Croustillant, 6 morceaux", prix: "8,50 €", photo: "Crispy fried chicken with sauce close-up" }] },
    { id: "avis", type: "chiffres", fond: "doux", sous: "Pourquoi nous", titre: "Ce qu'on vous promet", chiffres: [["50 000", "clients régalés"], ["0", "additif artificiel"], ["25 min", "chaud chez vous"]] },
    { id: "offres", type: "etapes", sous: "Comment ça marche", titre: "Choisis, commande, savoure", etapes: [["Choisis", "Ajoute tes plats au panier."], ["Attends", "On prépare et on livre en 25 minutes."], ["Savoure", "Chaud, frais, sans regret."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Quelle zone de livraison ?", "Toute la ville, de 11 h à minuit."], ["Des options végétariennes ?", "Oui, dans chaque catégorie."]] },
  ],
  fin: { titre: "Tu as faim ?", texte: "Commande maintenant, c'est chez toi dans 25 minutes." },
});
