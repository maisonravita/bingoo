// Modèle « Objectif » : portfolio de photographe, d'après une maquette de Jean (noir, « PORTFOLIO » en grand, parcours en cartes).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Objectif", slug: "objectif", metier: "Portfolio de photographe, vidéaste indépendant", style: "Noir et blanc", marque: "Gabriel Roux", bouton: "Travailler ensemble", email: "contact@gabrielroux.photo",
  photo: "editorial photography, fashion portraits with red light, urban, high detail, no text, no logo, no watermark",
  theme: { rayon: 14, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#111113", texte: "#F3F4EF", doux: "#A3A89F", accent: "#F3F4EF", surAccent: "#111113", carte: "#1B1B1E", doux2: "#161618", ligne: "#2A2A2E", sombre: "#050605" } },
  nav: [["Photo", "galerie"], ["Vidéo", "services"], ["Parcours", "parcours"], ["Contact", "contact"]],
  hero: { type: "split", sur: "Disponible", titre: "PORTFOLIO", texte: "Un voyage en images : chaque photo raconte une histoire et capture la beauté d'un instant.", bouton: "Travailler ensemble", ancre: "contact", photo: "Three fashion models in sunglasses with dramatic red light, editorial", alt: "Une photo de mode" },
  sections: [
    { id: "apropos", type: "duo", sous: "À propos", titre: "Je suis Gabriel", texte: "Photographe passionné, je capte les émotions vraies et les moments qu'on n'oublie pas, avec créativité et soin.", photo: "A photographer in a yellow cap sitting on a bench on a hill above a city, holding a camera", alt: "Le photographe" },
    { id: "chiffres", type: "chiffres", sous: "En chiffres", titre: "Quatorze ans derrière l'objectif", chiffres: [["14 ans", "d'expérience"], ["150", "projets livrés"], ["50", "clients satisfaits"]] },
    { id: "galerie", type: "galerie", sous: "Photo", titre: "Images choisies", photos: ["A fashion portrait with red light", "A street portrait at golden hour", "A couple laughing in a city", "A dancer in motion, black and white", "A product photo of sneakers on concrete"] },
    { id: "parcours", type: "liste", sous: "Parcours", titre: "Les temps forts", lignes: [["Studio Lumière", "Photographe portrait", "2023 - aujourd'hui"], ["Instants Créatifs", "Photographe événementiel", "2020 - 2023"], ["Agence Moments", "Photographe événementiel", "2017 - 2020"]] },
  ],
  fin: { titre: "Une séance, un projet ?", texte: "Écrivez-moi, je vous réponds rapidement." },
});
