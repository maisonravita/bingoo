// Modèle « Toison » : toiletteur canin à domicile, d'après une maquette de Jean (crème, serif élégant, caniche, ronds de photos).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Toison", slug: "toison", metier: "Toiletteur, toilettage canin", style: "Crème et bleu nuit", marque: "Toison", bouton: "Réserver", email: "bonjour@toison-toilettage.fr",
  photo: "elegant dog grooming photography, cream background, soft light, high detail, no text, no logo, no watermark",
  theme: { rayon: 999, polices: { titres: "Cormorant Garamond", serif: true, texte: "Lato", import: "family=Cormorant+Garamond:wght@500;600&family=Lato:wght@400;700", graisseTitre: 600 }, couleurs: { fond: "#F8F4EE", texte: "#1A2235", doux: "#626878", accent: "#1A2235", surAccent: "#fff", carte: "#FFFFFF", doux2: "#EFE8DE", ligne: "#E2D9CC", sombre: "#1A2235" } },
  nav: [["Prestations", "prestations"], ["Pourquoi nous", "pourquoi"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "split", titre: "Un toilettage élégant, chez vous", texte: "Le salon vient à votre porte : moins de stress pour votre chien, plus de temps pour vous.", bouton: "Réserver un rendez-vous", ancre: "contact", bouton2: "Fiche nouveau client", photo: "A small shih tzu dog wrapped in a white towel after a bath, beige background", alt: "Un petit chien dans une serviette" },
  sections: [
    { id: "pourquoi", type: "cartes", sous: "Pourquoi nous", titre: "Pourquoi choisir Toison ?", colonnes: 3, ratio: "1 / 1", cartes: [{ titre: "À votre porte", texte: "Le salon mobile se gare devant chez vous.", photo: "A small white dog sitting at a front door, soft light" }, { titre: "Toiletteuse diplômée", texte: "Formée aux premiers secours canins.", photo: "A smiling female groomer hugging a golden retriever" }, { titre: "Soins sur mesure", texte: "Shampoing adapté à chaque pelage.", photo: "A dog with a towel on its head, cute" }] },
    { id: "tarifs", type: "liste", fond: "doux", sous: "Tarifs", titre: "Nos prestations", lignes: [["Bain et séchage", "Petit chien", "dès 35 €"], ["Toilettage complet", "Coupe, griffes, oreilles", "dès 55 €"], ["Épilation", "Races à poil dur", "dès 60 €"], ["Déplacement", "Dans un rayon de 15 km", "offert"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Combien de temps dure un toilettage ?", "Entre 1 h et 2 h selon la taille et le pelage."], ["Faut-il de l'eau ou de l'électricité ?", "Non, le camion est autonome."]] },
  ],
  fin: { titre: "Un chien tout beau, sans bouger", texte: "Réservez votre créneau en ligne." },
});
