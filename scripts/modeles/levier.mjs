// Modèle « Levier » : conseil en stratégie, d'après une maquette de Jean (fond vert profond, portrait souriant, accent vert vif).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Levier", slug: "levier", metier: "Consultant, conseil en stratégie", style: "Vert forêt et vert vif", marque: "Levier", bouton: "Réserver un appel", email: "bonjour@levier-conseil.fr",
  photo: "professional business portrait photography, deep green tones, soft light, high detail, no text, no logo, no watermark",
  theme: { rayon: 6, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#0F1D12", texte: "#F3F4EF", doux: "#A3A89F", accent: "#A6F56B", surAccent: "#0F1D12", carte: "#16261A", doux2: "#132116", ligne: "#26392A", sombre: "#050605" } },
  nav: [["Accompagnement", "accompagnement"], ["Résultats", "resultats"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "split", titre: "Le conseil qui fait avancer votre entreprise", texte: "Ensemble, nous construisons une stratégie concrète pour une croissance mesurable.", bouton: "Réserver un appel", ancre: "contact", photo: "A smiling consultant with glasses and a dark sweater sitting, dark green gradient background", alt: "Le consultant" },
  sections: [
    { id: "accompagnement", type: "cartes", sous: "Accompagnement", titre: "Où je vous aide", colonnes: 3, cartes: [{ titre: "Stratégie", texte: "Où aller, et dans quel ordre." }, { titre: "Organisation", texte: "Des équipes et des process qui suivent." }, { titre: "Croissance", texte: "Nouveaux marchés, nouvelles offres." }] },
    { id: "resultats", type: "chiffres", fond: "doux", sous: "Résultats", titre: "Des résultats mesurables", chiffres: [["+24 %", "de marge en moyenne"], ["60", "entreprises accompagnées"], ["12 ans", "d'expérience"]] },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Comment on travaille", etapes: [["Diagnostic", "Deux semaines pour comprendre."], ["Feuille de route", "Des actions claires et chiffrées."], ["Mise en œuvre", "Je reste à vos côtés."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Travaillez-vous avec les PME ?", "Oui, de 10 à 500 salariés."], ["Combien de temps dure une mission ?", "De 3 à 6 mois en général."]] },
  ],
  fin: { titre: "Parlons de vos objectifs", texte: "Un premier appel de 30 minutes, offert." },
});
