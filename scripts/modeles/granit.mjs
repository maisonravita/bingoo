// Modèle « Granit » : marbrerie funéraire, monuments, d'après une maquette de Jean (ardoise, monuments en granit, galerie).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Granit", slug: "granit", metier: "Marbrerie funéraire, monuments, gravure sur pierre", style: "Ardoise et pierre", marque: "Granit marbrerie", bouton: "Demander un devis", email: "contact@granit-marbrerie.fr",
  photo: "dignified stone monument photography, polished black granite, soft studio light, high detail, no text, no logo, no watermark",
  theme: { rayon: 4, polices: { titres: "Montserrat", texte: "Montserrat", import: "family=Montserrat:wght@400;500;600", graisseTitre: 500 }, couleurs: { fond: "#1C2029", texte: "#F3F4EF", doux: "#A3A89F", accent: "#C9CDD4", surAccent: "#1C2029", carte: "#252A35", doux2: "#21252F", ligne: "#353B48", sombre: "#050605" } },
  nav: [["Monuments", "monuments"], ["Gravure", "gravure"], ["Atelier", "atelier"], ["Questions", "faq"]],
  hero: { type: "sombre", centre: true, titre: "Des monuments faits pour durer", texte: "Monuments en granit et en marbre, gravure et entretien de sépultures, depuis notre atelier.", bouton: "Demander un devis", ancre: "contact", photo: "A polished black granite headstone with a carved wave edge on a stone surface, soft light, dark background", alt: "Un monument en granit" },
  sections: [
    { id: "monuments", type: "cartes", sous: "Monuments", titre: "Nos réalisations", colonnes: 3, cartes: [{ titre: "Granit poli", texte: "Noir, gris, rose.", photo: "A polished black granite headstone, studio light" }, { titre: "Marbre", texte: "Blanc ou gris veiné.", photo: "A white marble headstone with carved leaves" }, { titre: "Entourages", texte: "Fer forgé et pierre.", photo: "A wrought iron grave fence, elegant" }] },
    { id: "gravure", type: "duo", fond: "doux", sous: "Gravure", titre: "Une gravure soignée, à la main", texte: "Noms, dates, motifs ou portraits : nos graveurs travaillent la pierre avec précision, sur place ou en atelier.", points: [["Gravure sur place", "Dans tous les cimetières de la région."], ["Motifs sur mesure", "Fleurs, symboles, portraits."]], photo: "A hand engraving letters into black granite with a tool, close-up", alt: "Une gravure sur pierre" },
    { id: "atelier", type: "galerie", sous: "Atelier", titre: "Notre atelier", photos: ["Stone slabs stacked in a workshop", "A stone carving workshop with machines", "Granite blocks in a quarry yard", "A craftsman polishing a granite slab", "Finished headstones in a showroom"] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Quel délai pour un monument ?", "Huit à douze semaines selon la pierre."], ["Entretenez-vous les tombes ?", "Oui, nettoyage et fleurissement à l'année."]] },
  ],
  fin: { titre: "Un projet de monument ?", texte: "Venez nous voir ou demandez un devis." },
});
