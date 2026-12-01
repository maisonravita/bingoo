// Modèle « Cuivre » : plombier chauffagiste, d'après une maquette de Jean (photo de l'artisan, services en cartes, accent corail).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Cuivre", slug: "cuivre", metier: "Plombier, chauffagiste", style: "Bleu nuit et corail", marque: "Cuivre plomberie", bouton: "Devis gratuit", email: "contact@cuivre-plomberie.fr",
  photo: "professional plumber photography, bright bathroom, copper pipes, natural light, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 22, polices: { titres: "Plus Jakarta Sans", texte: "Plus Jakarta Sans", import: "family=Plus+Jakarta+Sans:wght@500;700", graisseTitre: 700 }, couleurs: { fond: "#FFFFFF", texte: "#14203A", doux: "#5A6478", accent: "#F0714A", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F2F4F8", ligne: "#E3E7EE", sombre: "#14203A" } },
  nav: [["Services", "services"], ["Pourquoi nous", "pourquoi"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "photo", sur: "Intervention en 2 h", titre: "Votre plombier, vite et bien", texte: "Fuites, chauffe-eau, salle de bain : un artisan qualifié chez vous dans la journée, avec un devis clair avant de commencer.", bouton: "Demander un devis", ancre: "contact", bouton2: "Nos services", photo: "A plumber in a blue cap and overalls fixing copper pipes on a white tiled wall, bright light", alt: "Un plombier au travail" },
  sections: [
    { id: "services", type: "cartes", sous: "Services", titre: "Ce que nous faisons", colonnes: 3, cartes: [{ titre: "Dépannage et fuites", texte: "Recherche de fuite, débouchage, réparation.", photo: "Close-up of copper pipes and fittings, clean" }, { titre: "Salle de bain", texte: "Rénovation complète ou remplacement d'équipements.", photo: "A modern white bathroom sink with a chrome faucet" }, { titre: "Chauffe-eau et chauffage", texte: "Installation, entretien et remplacement.", photo: "A technician checking a wall-mounted boiler" }] },
    { id: "pourquoi", type: "chiffres", fond: "doux", sous: "Pourquoi nous", titre: "Un artisan de confiance", chiffres: [["15 ans", "d'expérience"], ["2 h", "délai d'intervention"], ["4,9/5", "avis clients"], ["10 ans", "garantie décennale"]] },
    { id: "tarifs", type: "liste", sous: "Tarifs", titre: "Des prix annoncés à l'avance", lignes: [["Déplacement", "Dans la ville et les environs", "39 €"], ["Débouchage", "Évier, lavabo, WC", "dès 89 €"], ["Recherche de fuite", "Sans casse", "dès 120 €"], ["Pose de chauffe-eau", "Hors matériel", "dès 290 €"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Intervenez-vous le week-end ?", "Oui, pour les urgences, 7 jours sur 7."], ["Le devis est-il gratuit ?", "Oui, toujours, et sans engagement."]] },
  ],
  fin: { titre: "Une fuite ? Un projet ?", texte: "Appelez-nous ou demandez un devis : réponse dans l'heure." },
});
