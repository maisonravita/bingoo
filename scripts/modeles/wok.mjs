// Modèle « Wok » : restaurant asiatique, d'après une maquette de Jean (rouge laqué, bol en grand, catégories en cartes). Photos générées : modèle seulement.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Wok", slug: "wok", metier: "Restaurant asiatique, ramen, nouilles", style: "Rouge laqué et crème", marque: "Bol d'Orient", bouton: "Réserver", email: "bonjour@bol-orient.fr",
  photo: "asian food photography, red lacquer table, top view, warm light, high detail, no text, no logo, no watermark",
  theme: { rayon: 4, polices: { titres: "Kanit", texte: "Inter", import: "family=Kanit:wght@500;600&family=Inter:wght@400;500", graisseTitre: 600 }, couleurs: { fond: "#F6EAD7", texte: "#2A0F0C", doux: "#76564C", accent: "#B3231C", surAccent: "#fff", carte: "#FFFFFF", doux2: "#EFE0C8", ligne: "#E2CFB1", sombre: "#9E1C16" } },
  nav: [["La carte", "carte"], ["Notre histoire", "histoire"], ["Horaires", "horaires"], ["Questions", "faq"]],
  hero: { type: "photo", centre: true, titre: "Le goût de l'Orient", texte: "Ramen, nouilles sautées et raviolis faits maison, servis dans le quartier depuis 2012.", bouton: "Voir la carte", ancre: "carte", bouton2: "Réserver", photo: "A bowl of ramen with sliced pork, soft eggs and scallions on a red table, top view with chopsticks and buns", alt: "Un bol de ramen" },
  sections: [
    { id: "carte", type: "cartes", fond: "sombre", sous: "La carte", titre: "Soupes, nouilles, raviolis", colonnes: 3, cartes: [{ titre: "Soupes", texte: "Ramen, pho, soupe miso", prix: "dès 12 €", photo: "A steaming bowl of pho with herbs, top view" }, { titre: "Nouilles", texte: "Sautées au wok, au bœuf ou au tofu", prix: "dès 11 €", photo: "Stir-fried noodles in a wok with vegetables" }, { titre: "Raviolis", texte: "Vapeur ou grillés, faits maison", prix: "dès 7 €", photo: "Steamed dumplings in a bamboo basket" }] },
    { id: "histoire", type: "duo", sous: "Notre histoire", titre: "Une cuisine de famille", texte: "Nos recettes viennent de la grand-mère du chef. Les bouillons mijotent douze heures, les raviolis sont pliés à la main chaque matin.", points: [["Bouillons maison", "Mijotés 12 heures."], ["Fait main", "Raviolis préparés chaque matin."]], photo: "A child eating soup with a spoon from a red bowl, warm light", alt: "Un enfant qui mange une soupe" },
    { id: "horaires", type: "liste", fond: "doux", sous: "Horaires", titre: "Quand venir", lignes: [["Lundi - vendredi", "Midi et soir", "11 h 30 - 22 h"], ["Samedi - dimanche", "Service continu", "12 h - 22 h 30"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Bon à savoir", questions: [["Faites-vous à emporter ?", "Oui, commandez en ligne ou par téléphone."], ["Avez-vous des plats sans gluten ?", "Oui, signalés sur la carte."]] },
  ],
  fin: { titre: "Une table ce soir ?", texte: "Réservez en ligne ou passez nous voir." },
});
