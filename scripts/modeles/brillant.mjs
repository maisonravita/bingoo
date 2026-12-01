// Modèle « Brillant » : nettoyage de bureaux et de commerces, d'après une maquette de Jean (photo sombre, carte de devis jaune).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Brillant", slug: "brillant", metier: "Nettoyage professionnel, bureaux, commerces", style: "Nuit et jaune", marque: "Brillant", bouton: "Devis gratuit", email: "contact@brillant-proprete.fr",
  photo: "professional commercial cleaning photography, offices, moody light, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 26, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#F2F2F2", texte: "#111827", doux: "#5B6270", accent: "#F5DD0A", surAccent: "#111827", carte: "#FFFFFF", doux2: "#E9E9E9", ligne: "#DDDDDD", sombre: "#111827" } },
  nav: [["Espaces", "espaces"], ["Pourquoi nous", "pourquoi"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "carte", sur: "200 entreprises nous font confiance", titre: "Un espace propre commence ici", texte: "Nettoyage de bureaux, de commerces et de locaux professionnels, fait correctement, à chaque passage.", bouton: "Devis gratuit", ancre: "contact", pastille: ["-12 % la première fois", "-24 % pour les contrats réguliers"], photo: "A person in yellow gloves vacuuming a wooden office floor, dark moody kitchen background", alt: "Un agent d'entretien au travail" },
  sections: [
    { id: "espaces", type: "cartes", sous: "Espaces", titre: "Les espaces dont nous nous occupons", colonnes: 3, cartes: [{ titre: "Domiciles", texte: "Appartements et maisons." }, { titre: "Bureaux", texte: "Un lieu de travail sain et agréable." }, { titre: "Commerces", texte: "Boutiques, cabinets, showrooms." }] },
    { id: "pourquoi", type: "duo", fond: "doux", sous: "Pourquoi nous", titre: "Pour des lieux sains, en toute tranquillité", texte: "Des équipes formées, encadrées et assurées, qui passent tôt le matin ou le soir pour ne jamais gêner votre activité.", points: [["Horaires décalés", "Avant l'ouverture ou après la fermeture."], ["Contrôle qualité", "Un responsable passe chaque mois."]], photo: "A smiling cleaner in a dark uniform holding a mop and a blue bucket in a modern office", alt: "Un agent de nettoyage" },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Comment ça se passe", etapes: [["Visite", "Nous passons voir vos locaux."], ["Devis", "Un prix fixe par mois, sous 48 h."], ["Démarrage", "Dès la semaine suivante."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Fournissez-vous les produits ?", "Oui, produits et matériel compris."], ["Peut-on arrêter le contrat ?", "Oui, avec un mois de préavis."]] },
  ],
  fin: { titre: "Des locaux impeccables, sans y penser", texte: "Demandez un devis gratuit, réponse sous 48 h." },
});
