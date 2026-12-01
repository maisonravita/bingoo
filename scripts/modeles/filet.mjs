// Modèle « Filet » : club de tennis, d'après une maquette de Jean (court vu du ciel, titre centré, chiffres en bas).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Filet", slug: "filet", metier: "Club de tennis", style: "Bleu court et citron", marque: "Filet", bouton: "Réserver un court", email: "contact@filet-tennis.fr",
  photo: "tennis photography, blue hard court seen from above, sunny shadows, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 22, polices: { titres: "Plus Jakarta Sans", texte: "Plus Jakarta Sans", import: "family=Plus+Jakarta+Sans:wght@500;700", graisseTitre: 700 }, couleurs: { fond: "#F2F5FA", texte: "#13233F", doux: "#5D6B82", accent: "#D7F04A", surAccent: "#13233F", carte: "#FFFFFF", doux2: "#E4EAF4", ligne: "#D6DEEB", sombre: "#1B3A73" } },
  nav: [["Le club", "chiffres"], ["Cours", "cours"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "photo", centre: true, sur: "Courts disponibles", titre: "Servir. Gagner. Recommencer.", texte: "Réservez un court, trouvez un coach et suivez vos progrès, au même endroit.", bouton: "Réserver un court", ancre: "tarifs", bouton2: "Voir les cours", photo: "Aerial view of two tennis players on a blue hard court with long sunny shadows", alt: "Deux joueurs sur un court bleu" },
  sections: [
    { id: "chiffres", type: "chiffres", sous: "Le club", titre: "Un club pour tous les niveaux", chiffres: [["2 400", "membres"], ["12", "courts"], ["40", "coachs"], ["98 %", "de membres satisfaits"]] },
    { id: "cours", type: "cartes", fond: "doux", sous: "Cours", titre: "Progressez à votre rythme", colonnes: 3, cartes: [{ titre: "École de tennis", texte: "Pour les enfants dès 5 ans.", photo: "A child learning tennis with a coach on a blue court" }, { titre: "Cours adultes", texte: "En groupe de 4, tous niveaux.", photo: "Adults practicing forehands on a hard court, sunny" }, { titre: "Leçons privées", texte: "Avec un coach, à l'heure.", photo: "A tennis coach feeding balls to a player, close-up" }] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Jouer quand vous voulez", offres: [{ nom: "À l'heure", prix: "18 €", unite: " / heure", points: ["Sans adhésion", "Réservation en ligne", "Éclairage compris"] }, { nom: "Membre", prix: "39 €", unite: " / mois", points: ["Courts illimités", "Réservation 7 jours avant", "Tournois internes"] }, { nom: "Membre + cours", prix: "79 €", unite: " / mois", points: ["Tout Membre", "1 cours collectif par semaine", "Prêt de raquette"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faut-il être membre pour réserver ?", "Non, vous pouvez réserver à l'heure."], ["Prêtez-vous des raquettes ?", "Oui, à l'accueil, gratuitement."]] },
  ],
  fin: { titre: "Prêt à jouer ?", texte: "Réservez votre court en ligne en une minute." },
});
