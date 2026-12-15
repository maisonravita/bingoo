// Modèle « Pointe » : école de danse, d'après une maquette de Jean (photo de danseuses au coucher du soleil, titre centré).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Pointe", slug: "pointe", metier: "École de danse, cours de danse", style: "Crépuscule et ivoire", marque: "● Pointe", bouton: "Cours d'essai offert", email: "bonjour@pointe-danse.fr",
  photo: "dance photography, dancers in white costumes at golden hour, graceful motion, high detail, no text, no logo, no watermark",
  theme: { rayon: 999, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@400;500&family=Inter:wght@400;500", graisseTitre: 400 }, couleurs: { fond: "#F7F2EC", texte: "#1C1A18", doux: "#6A645D", accent: "#1C1A18", surAccent: "#fff", carte: "#FFFFFF", doux2: "#EFE7DD", ligne: "#E2D8CB", sombre: "#1C1A18" } },
  nav: [["Disciplines", "disciplines"], ["Planning", "planning"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "photo", centre: true, sur: "École de danse", titre: "Apprendre à bouger librement", texte: "Classique, contemporain, jazz et hip-hop pour tous les âges, du premier plié au gala.", bouton: "Cours d'essai offert", ancre: "contact", bouton2: "Voir le planning", photo: "Ballet dancers in white romantic tutus dancing outdoors at sunset by the sea", alt: "Des danseuses au coucher du soleil" },
  sections: [
    { id: "disciplines", type: "cartes", sous: "Disciplines", titre: "Quatre disciplines, tous les niveaux", cartes: [{ titre: "Classique", texte: "Dès 4 ans.", photo: "A young ballet student at the barre, soft light" }, { titre: "Contemporain", texte: "Ados et adultes.", photo: "A contemporary dancer mid-leap in a bright studio" }, { titre: "Jazz", texte: "Énergie et rythme.", photo: "Jazz dancers in a group pose, warm studio" }, { titre: "Hip-hop", texte: "Dès 8 ans.", photo: "A teen breakdancer on a studio floor" }] },
    { id: "planning", type: "liste", fond: "doux", sous: "Planning", titre: "Les cours de la semaine", lignes: [["Éveil 4-6 ans", "Mercredi", "10 h"], ["Classique enfants", "Mercredi et samedi", "14 h"], ["Contemporain ados", "Mardi", "18 h"], ["Adultes tous niveaux", "Jeudi", "19 h 30"]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "L'année de danse", offres: [{ nom: "1 cours / semaine", prix: "390 €", unite: " / an", points: ["Une discipline", "Gala de fin d'année", "Paiement en 3 fois"] }, { nom: "2 cours / semaine", prix: "620 €", unite: " / an", points: ["Deux disciplines", "Gala de fin d'année", "Stage de printemps -20 %"] }, { nom: "Illimité", prix: "890 €", unite: " / an", points: ["Tous les cours", "Gala et concours", "Cours particulier offert"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faut-il une tenue particulière ?", "Une tenue souple suffit pour l'essai."], ["Peut-on commencer en cours d'année ?", "Oui, au prorata."]] },
  ],
  fin: { titre: "Venez danser avec nous", texte: "Réservez votre cours d'essai gratuit." },
});
