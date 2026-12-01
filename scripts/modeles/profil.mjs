// Modèle « Profil » : portfolio personnel, CV en ligne, d'après une maquette de Jean (violet et vert anis, portrait en N&B, bandeau de compétences).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Profil", slug: "profil", metier: "Portfolio personnel, CV en ligne, freelance", style: "Violet et anis", marque: "Camille.", bouton: "Me contacter", email: "bonjour@camille-design.fr",
  photo: "personal branding portrait photography, black and white, smiling, studio, high detail, no text, no logo, no watermark",
  theme: { rayon: 999, polices: { titres: "Poppins", texte: "Poppins", import: "family=Poppins:wght@500;600", graisseTitre: 600 }, couleurs: { fond: "#FFFFFF", texte: "#1C1A33", doux: "#5F5D75", accent: "#5B3FC4", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F1EFFA", ligne: "#E4E0F3", sombre: "#4D35A9" } },
  nav: [["Services", "services"], ["Parcours", "parcours"], ["Projets", "projets"], ["Contact", "contact"]],
  hero: { type: "split", sur: "Bonjour", titre: "Je suis Camille, designer produit", texte: "J'aide les entreprises à créer des applis et des sites simples à utiliser et agréables à regarder.", bouton: "Voir mes projets", ancre: "projets", bouton2: "Me contacter", photo: "A smiling woman with curly hair resting her chin on her hand, black and white portrait on a purple shape", alt: "Portrait de Camille" },
  sections: [
    { id: "bandeau", type: "bandeau", fond: "accent", mots: ["Design web", "Design d'appli", "Tableaux de bord", "Maquettes", "Recherche utilisateur"] },
    { id: "services", type: "cartes", fond: "sombre", sous: "Services", titre: "Ce que je fais", colonnes: 3, cartes: [{ titre: "Design UX/UI", texte: "Des parcours clairs, testés avec de vrais utilisateurs." }, { titre: "Design d'appli", texte: "iOS, Android, et appli web." }, { titre: "Design web", texte: "Sites vitrines et pages de vente." }] },
    { id: "parcours", type: "chiffres", sous: "Parcours", titre: "Qui est Camille ?", chiffres: [["18 ans", "d'expérience"], ["600", "projets livrés"], ["50", "secteurs d'activité"]] },
    { id: "projets", type: "galerie", fond: "doux", sous: "Projets", titre: "Quelques projets", photos: ["A mobile app design mockup on a purple background, abstract", "A dashboard interface shown on a laptop, blurred", "Design sketches and sticky notes on a wall", "A website mockup on a tablet, minimal", "A designer working at a desk with two screens"] },
  ],
  fin: { titre: "Un projet à imaginer ensemble ?", texte: "Écrivez-moi, je réponds sous 24 h." },
});
