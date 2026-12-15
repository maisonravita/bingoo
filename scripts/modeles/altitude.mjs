// Modèle « Altitude » : services techniques par drone, industrie, d'après une maquette de Jean (photo d'éoliennes, nom en grand en bas).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Altitude", slug: "altitude", metier: "Inspection par drone, services techniques, industrie, énergie", style: "Gris clair et bleu", marque: "Altitude", bouton: "Nous contacter", email: "contact@altitude-inspection.fr",
  photo: "industrial photography, wind turbines at dusk, engineers in hard hats, drone, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 6, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#ECECEA", texte: "#121417", doux: "#5C6066", accent: "#1E88E5", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E2E3E1", ligne: "#D3D5D2", sombre: "#121417" } },
  nav: [["Thermographie", "services"], ["Relevés aériens", "releves"], ["À propos", "apropos"], ["Questions", "faq"]],
  hero: { type: "photo", titre: "La précision vue d'en haut", texte: "Thermographie et relevés aériens par drone pour l'énergie, le bâtiment et l'industrie.", bouton: "Nos services", ancre: "services", photo: "Two engineers in hard hats and high-visibility jackets watching a drone near wind turbines at dusk", alt: "Deux ingénieurs et un drone" },
  sections: [
    { id: "services", type: "cartes", sous: "Services", titre: "Ce que nous inspectons", colonnes: 3, cartes: [{ titre: "Éoliennes", texte: "Pales, mâts, nacelles.", photo: "A drone flying near a wind turbine blade" }, { titre: "Toitures et façades", texte: "Pertes de chaleur, fissures.", photo: "A thermal-looking view of a building roof, abstract" }, { titre: "Panneaux solaires", texte: "Cellules défectueuses.", photo: "Rows of solar panels in a field from above" }] },
    { id: "releves", type: "etapes", fond: "doux", sous: "Relevés aériens", titre: "Du vol au rapport", etapes: [["Vol", "Des pilotes certifiés, en sécurité."], ["Analyse", "Images thermiques et 3D."], ["Rapport", "Des recommandations claires sous 5 jours."]] },
    { id: "apropos", type: "chiffres", sous: "À propos", titre: "Une équipe certifiée", chiffres: [["1 800", "inspections"], ["12", "pilotes certifiés"], ["5 j", "pour recevoir le rapport"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Intervenez-vous partout en France ?", "Oui, avec des équipes dans 6 régions."], ["Avez-vous les autorisations de vol ?", "Oui, toutes nos missions sont déclarées."]] },
  ],
  fin: { titre: "Un site à inspecter ?", texte: "Décrivez votre besoin, devis sous 48 h." },
});
