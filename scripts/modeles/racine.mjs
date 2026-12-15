// Modèle « Racine » : association de quartier, club ou collectif (1er déc. 2026, deuxième modèle association à côté d'Entraide).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Racine", slug: "racine", metier: "Association, collectif local", style: "Vert sauge et terracotta", marque: "Racine", bouton: "Adhérer", email: "bonjour@association-racine.fr",
  photo: "warm community photography, volunteers outdoors, natural light, high detail, no text, no logo, no watermark",
  theme: { rayon: 16, polices: { titres: "Fraunces", serif: true, texte: "Nunito Sans", import: "family=Fraunces:wght@500;700&family=Nunito+Sans:wght@400;600;700", graisseTitre: 600 }, couleurs: { fond: "#F4F1EA", texte: "#23301F", doux: "#5E6A58", accent: "#C8623E", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E6E8DA", ligne: "#DAD6C8", sombre: "#2E3D29" } },
  nav: [["Nos actions", "actions"], ["Agenda", "agenda"], ["Adhésion", "adhesion"], ["Questions", "faq"]],
  hero: { type: "carte", sur: "Association loi 1901", titre: "Faire vivre le quartier, ensemble", texte: "Jardin partagé, repair café, sorties pour les familles : chacun donne ce qu'il peut, une heure ou une idée.", bouton: "Adhérer", ancre: "adhesion", bouton2: "Voir l'agenda", photo: "Volunteers planting vegetables together in a community garden", alt: "Des bénévoles dans un jardin partagé" },
  sections: [
    { id: "actions", type: "duo", sous: "Nos actions", titre: "Ce que nous faisons toute l'année", texte: "Un jardin partagé ouvert à tous, un atelier de réparation chaque mois et des sorties à petit prix pour les familles du quartier.", photo: "Volunteers repairing a bicycle together", points: [["Jardin partagé", "Tous les samedis matin"], ["Repair café", "Le premier dimanche du mois"], ["Sorties familles", "Pendant les vacances scolaires"]] },
    { id: "agenda", type: "etapes", fond: "doux", sous: "Agenda", titre: "Les prochains rendez-vous", etapes: [["Samedi 10 h", "Plantations au jardin"], ["Dimanche 14 h", "Repair café à la salle des fêtes"], ["Mercredi 18 h", "Réunion ouverte des bénévoles"]] },
    { id: "adhesion", type: "prix", sous: "Adhésion", titre: "Rejoignez-nous", offres: [{ nom: "Adhésion solidaire", prix: "5 €", unite: " par an", points: ["Accès à toutes les activités", "Vote à l'assemblée générale"] }, { nom: "Adhésion famille", prix: "15 €", unite: " par an", points: ["Pour tout le foyer", "Sorties à prix réduit"] }, { nom: "Bienfaiteur", prix: "50 €", unite: " par an", points: ["Soutient nos actions", "Reçu fiscal"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faut-il être du quartier ?", "Non, tout le monde est bienvenu."], ["Puis-je aider sans adhérer ?", "Oui, venez simplement à un rendez-vous."]] },
  ],
  fin: { titre: "Une heure, une idée, un coup de main ?", texte: "Écrivez-nous, on vous répond dans la semaine." },
});
