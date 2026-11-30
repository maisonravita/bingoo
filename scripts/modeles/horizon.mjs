// Modèle « Horizon » : agence de voyages, d'après une maquette voyage de Jean (Bleu océan). Textes originaux, aucune marque reprise.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Horizon", slug: "horizon", metier: "Agence de voyages", style: "Bleu océan", marque: "Horizon", bouton: "Préparer mon voyage", email: "bonjour@horizon-voyages.fr",
  photo: "travel photography, golden natural light, breathtaking landscape, high detail, no text, no logo, no watermark",
  theme: { rayon: 26, polices: { titres: "Plus Jakarta Sans", serif: false, texte: "Inter", import: "family=Plus+Jakarta+Sans:wght@500;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F5F7FA", texte: "#14201C", doux: "#5E6964", accent: "#1D4ED8", carte: "#FFFFFF", doux2: "#EDEBE4", ligne: "#E0DDD4", sombre: "#14201C" } },
  nav: [["Destinations", "destinations"], ["Voyager avec nous", "apropos"], ["Avis", "chiffres"], ["Questions", "faq"]],
  hero: { type: "carte", centre: false, sur: "Agence de voyages", titre: "Le monde est à vous", texte: "Vols, hôtels et visites réunis dans un seul voyage, au meilleur prix.", bouton: "Voir les destinations", ancre: "destinations", bouton2: "Nous écrire", photo: "A small boat on crystal clear water between limestone cliffs", alt: "Un paysage de voyage" },
  sections: [
    { id: "destinations", type: "cartes", sous: "Destinations", titre: "Nos voyages du moment", cartes: [{ titre: "Îles grecques", texte: "10 jours · villages blancs et criques", prix: "dès 1 490 €", photo: "White houses above a turquoise bay in the Greek islands" }, { titre: "Japon", texte: "14 jours · temples et campagne", prix: "dès 3 200 €", photo: "A red temple among autumn trees in Japan" }, { titre: "Islande", texte: "8 jours · cascades et glaciers", prix: "dès 2 150 €", photo: "A tall waterfall in a green valley in Iceland" }, { titre: "Maroc", texte: "7 jours · désert et riads", prix: "dès 980 €", photo: "Sand dunes at sunset in the Moroccan desert" }] },
    { id: "apropos", type: "duo", fond: "doux", sous: "Voyager avec nous", titre: "Des voyages faits pour vous", texte: "Dites-nous ce qui vous fait rêver : nous préparons l'itinéraire, les hébergements et les visites, et restons joignables pendant tout le séjour.", points: [["Sur mesure", "Chaque voyage est construit avec vous."], ["Assistance 7j/7", "Un contact pendant tout le voyage."]], photo: "A traveler with a backpack looking at mountains at sunrise", alt: "Une voyageuse face aux montagnes" },
    { id: "chiffres", type: "chiffres", sous: "Avis", titre: "Ils sont partis avec nous", chiffres: [["2 400", "voyageurs l'an dernier"], ["4,8/5", "note moyenne"], ["40", "pays proposés"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Avant de partir", questions: [["Combien de temps à l'avance réserver ?", "Trois à six mois pour les destinations lointaines."], ["Les vols sont-ils compris ?", "Oui, sauf mention contraire dans le devis."]] },
  ],
  fin: { titre: "Où partez-vous ensuite ?", texte: "Écrivez-nous vos envies : un devis personnalisé sous 48 h." },
});
