// Modèle « Accord » : musicien, groupe, chanteur ou professeur de musique (1er déc. 2026).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Accord", slug: "accord", metier: "Musicien, groupe, cours de musique", style: "Noir et bordeaux", marque: "Lina Morel", bouton: "Me contacter", email: "contact@linamorel.fr",
  photo: "moody music photography, warm stage light, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 4, polices: { titres: "Playfair Display", serif: true, texte: "Work Sans", import: "family=Playfair+Display:wght@600;700&family=Work+Sans:wght@400;500", graisseTitre: 700 }, couleurs: { fond: "#121012", texte: "#F3EDE8", doux: "#A69C97", accent: "#B23A48", surAccent: "#fff", carte: "#1D1A1D", doux2: "#1A171A", ligne: "#2E292E", sombre: "#0A090A" } },
  nav: [["Musique", "musique"], ["Concerts", "concerts"], ["Cours", "cours"], ["Questions", "faq"]],
  hero: { type: "photo", sur: "Piano et voix", titre: "Des chansons qui restent", texte: "Concerts, mariages, événements privés et cours de piano pour tous les niveaux.", bouton: "Réserver une date", ancre: "contact", bouton2: "Écouter", photo: "A female singer playing piano on stage under warm spotlight", alt: "Une chanteuse au piano" },
  sections: [
    { id: "musique", type: "galerie", sous: "Musique", titre: "Sur scène et en studio", photos: ["A piano keyboard close up in warm light", "A microphone on a stage with bokeh lights", "A small concert audience in a dim venue", "Sheet music on a piano"] },
    { id: "concerts", type: "liste", fond: "doux", sous: "Concerts", titre: "Prochaines dates", lignes: [["12 décembre", "Café-concert, Lyon", "Complet"], ["20 décembre", "Concert de Noël, Annecy", "Billets"], ["15 janvier", "Scène ouverte, Grenoble", "Gratuit"]] },
    { id: "cours", type: "prix", sous: "Cours", titre: "Cours de piano et de chant", offres: [{ nom: "Cours d'essai", prix: "20 €", unite: " · 45 min", points: ["Bilan de niveau", "Sans engagement"] }, { nom: "Forfait mensuel", prix: "120 €", unite: " · 4 cours", points: ["Piano ou chant", "Partitions fournies"] }, { nom: "Événement privé", prix: "Sur devis", unite: "", points: ["Mariage, soirée, cérémonie", "Matériel son inclus"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Jouez-vous pour les mariages ?", "Oui, cérémonie, cocktail et soirée."], ["Les cours sont-ils pour débutants ?", "Oui, de 7 à 77 ans."]] },
  ],
  fin: { titre: "Une date, un projet, un cours ?", texte: "Écrivez-moi, je réponds sous 48 h." },
});
