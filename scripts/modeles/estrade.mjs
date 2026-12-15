// Modèle « Estrade » : événements, conférences, formations, d'après une maquette de Jean (fond noir, titre géant jaune, conférencier).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Estrade", slug: "estrade", metier: "Conférences, événements, ateliers, webinaires", style: "Noir et jaune", marque: "ESTRADE", bouton: "Réserver ma place", email: "contact@estrade-events.fr",
  photo: "conference event photography, speaker on stage, dark auditorium, dramatic stage light, high detail, no text, no logo, no watermark",
  theme: { rayon: 14, majuscules: true, polices: { titres: "Anton", texte: "Inter", import: "family=Anton&family=Inter:wght@400;500;600", graisseTitre: 400 }, couleurs: { fond: "#0C0C0C", texte: "#F3F4EF", doux: "#A3A89F", accent: "#F2EA3C", surAccent: "#0C0C0C", carte: "#171717", doux2: "#121212", ligne: "#2A2A2A", sombre: "#050605" } },
  nav: [["Programme", "programme"], ["Intervenants", "intervenants"], ["Billets", "billets"], ["Questions", "faq"]],
  hero: { type: "photo", titre: "Découvrir et partager", texte: "Conférences, ateliers et webinaires pour apprendre des meilleurs, en salle ou en ligne.", bouton: "Réserver ma place", ancre: "billets", pastille: ["Prochain événement", "Le 14 mars, à Paris et en ligne"], photo: "A speaker in glasses and a blazer gesturing while talking on a dark stage with a screen behind", alt: "Un conférencier sur scène" },
  sections: [
    { id: "programme", type: "liste", sous: "Programme", titre: "La journée", lignes: [["Accueil", "Café et rencontres", "9 h"], ["Conférence d'ouverture", "Grande salle", "9 h 30"], ["Ateliers", "En petits groupes", "11 h"], ["Table ronde", "Questions du public", "15 h"]] },
    { id: "intervenants", type: "cartes", fond: "doux", sous: "Intervenants", titre: "Ils montent sur scène", colonnes: 3, cartes: [{ titre: "Marketing", texte: "Publicité en ligne, réseaux.", photo: "A woman speaking on a stage with a microphone, spotlight" }, { titre: "Entrepreneuriat", texte: "Lancer et faire grandir.", photo: "A man presenting in front of a large screen" }, { titre: "Innovation", texte: "Ce qui change cette année.", photo: "A panel of speakers sitting on stage" }] },
    { id: "billets", type: "prix", sous: "Billets", titre: "Réservez votre place", offres: [{ nom: "En ligne", prix: "29 €", points: ["Toutes les conférences en direct", "Replays 30 jours"] }, { nom: "Sur place", prix: "89 €", points: ["Conférences et ateliers", "Déjeuner compris", "Replays 30 jours"] }, { nom: "VIP", prix: "190 €", points: ["Tout Sur place", "Rencontre avec les intervenants", "Places réservées"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Les billets sont-ils remboursables ?", "Oui, jusqu'à 7 jours avant l'événement."], ["Y aura-t-il des replays ?", "Oui, pendant 30 jours."]] },
  ],
  fin: { titre: "Rejoignez la prochaine édition", texte: "Les places sont limitées." },
});
