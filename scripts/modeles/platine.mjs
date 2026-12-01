// Modèle « Platine » : DJ, soirées, animation (1er déc. 2026).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Platine", slug: "platine", metier: "DJ, animation de soirées", style: "Noir et violet néon", marque: "DJ PLATINE", bouton: "Demander un devis", email: "booking@dj-platine.fr",
  photo: "vibrant nightlife photography, neon purple light, crowd, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 12, majuscules: true, logoMaj: true, polices: { titres: "Anton", texte: "Manrope", import: "family=Anton&family=Manrope:wght@400;600;700", graisseTitre: 400 }, couleurs: { fond: "#0B0912", texte: "#F5F2FF", doux: "#A49DBA", accent: "#A855F7", surAccent: "#fff", carte: "#16121F", doux2: "#120E1A", ligne: "#2A2338", sombre: "#060509" } },
  nav: [["Prestations", "prestations"], ["Formules", "formules"], ["Déroulé", "deroule"], ["Questions", "faq"]],
  hero: { type: "geant", titre: "PLATINE", couleurTitre: "#A855F7", fondSombre: true, mots: ["Mariages", "Soirées privées", "Entreprises"], texte: "Un DJ qui lit la salle : la bonne musique au bon moment, du cocktail à la dernière danse.", bouton: "Voir les formules", ancre: "formules", bouton2: "Demander un devis", photo: "A DJ mixing on turntables with purple lights and a dancing crowd", alt: "Un DJ en soirée" },
  sections: [
    { id: "prestations", type: "cartes", sous: "Prestations", titre: "Pour chaque soirée", colonnes: 3, cartes: [{ titre: "Mariages", texte: "Cérémonie, cocktail, ouverture de bal.", photo: "Wedding guests dancing at night" }, { titre: "Soirées privées", texte: "Anniversaires, fêtes de famille, 30 ans.", photo: "People dancing at a private party with colorful lights" }, { titre: "Entreprises", texte: "Séminaires, soirées de fin d'année.", photo: "A corporate event party with stage lights" }] },
    { id: "formules", type: "prix", fond: "doux", sous: "Formules", titre: "Son et lumière compris", offres: [{ nom: "Essentiel", prix: "490 €", unite: " · 5 h", points: ["Sono jusqu'à 100 personnes", "Lumières d'ambiance"] }, { nom: "Mariage", prix: "890 €", unite: " · jusqu’à 3 h", points: ["Cérémonie et soirée", "Micro sans fil, piste lumineuse"] }, { nom: "Grand événement", prix: "Sur devis", unite: "", points: ["Jusqu'à 500 personnes", "Écrans et effets"] }] },
    { id: "deroule", type: "etapes", sous: "Déroulé", titre: "Comment ça se passe", etapes: [["On échange", "Vos goûts, vos interdits"], ["La playlist", "Préparée avec vous"], ["L'installation", "2 h avant les invités"], ["La soirée", "Jusqu'à la dernière danse"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Peut-on choisir les morceaux ?", "Oui, et aussi ceux à ne jamais passer."], ["Vous déplacez-vous loin ?", "Partout en France, frais de route en plus."]] },
  ],
  fin: { titre: "Votre date est libre ?", texte: "Demandez un devis, réponse sous 24 h." },
});
