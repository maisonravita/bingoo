// Modèle « Encre » : salon de tatouage, d'après une maquette de Jean (noir, nom énorme blanc derrière un dos tatoué).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Encre", slug: "encre", metier: "Tatoueur, salon de tatouage", style: "Noir et blanc", marque: "ENCRE tattoo studio", bouton: "Réserver une consultation", email: "studio@encre-tattoo.fr",
  photo: "black and white tattoo photography, dramatic studio lighting, high contrast, high detail, no text, no logo, no watermark",
  theme: { rayon: 0, majuscules: true, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@600;700&family=Inter:wght@400;500", graisseTitre: 600 }, couleurs: { fond: "#060606", texte: "#F3F4EF", doux: "#A3A89F", accent: "#F3F4EF", surAccent: "#060606", carte: "#121212", doux2: "#0E0E0E", ligne: "#262626", sombre: "#050605" } },
  nav: [["Réalisations", "realisations"], ["Services", "services"], ["L'équipe", "equipe"], ["Questions", "faq"]],
  hero: { type: "geant", titre: "ENCRE", couleurTitre: "#F3F4EF", mots: ["Réaliste", "Noir et gris", "Sur mesure"], texte: "Chaque trait que je dessine porte une part de moi. Le tatouage, ce n'est pas mon métier : c'est ce qui me fait vivre.", bouton: "Voir les réalisations", ancre: "realisations", photo: "The back of a man with a large detailed black and grey classical statue tattoo, hands behind head, black background", alt: "Un dos tatoué" },
  sections: [
    { id: "realisations", type: "galerie", sous: "Réalisations", titre: "Quelques pièces", photos: ["A black and grey sleeve tattoo on a forearm, studio light", "A fine line botanical tattoo on a wrist", "A realistic portrait tattoo on a calf", "A geometric tattoo on a shoulder, black and white", "A tattoo artist's hands working with a machine, black and white"] },
    { id: "services", type: "liste", fond: "doux", sous: "Services", titre: "Tarifs indicatifs", lignes: [["Petite pièce", "Jusqu'à 5 cm", "dès 80 €"], ["Pièce moyenne", "Avant-bras, mollet", "dès 250 €"], ["Grande pièce", "Dos, manche, à la séance", "dès 450 €"], ["Consultation", "Dessin et devis", "offerte"]] },
    { id: "equipe", type: "duo", sous: "L'équipe", titre: "Un studio, trois artistes", texte: "Trois tatoueurs aux styles différents, un studio privé et une hygiène stricte. On prend le temps de dessiner avec vous.", points: [["Hygiène", "Matériel stérile à usage unique."], ["Sur rendez-vous", "Studio privé, sans attente."]], photo: "A tattoo artist in black gloves concentrating while tattooing, black and white", alt: "Un tatoueur au travail" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faut-il verser un acompte ?", "Oui, pour réserver la séance, déduit du prix."], ["Quel âge minimum ?", "18 ans."]] },
  ],
  fin: { titre: "Un projet de tatouage ?", texte: "Envoyez votre idée, on en parle en consultation." },
});
