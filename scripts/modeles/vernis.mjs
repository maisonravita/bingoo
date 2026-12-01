// Modèle « Vernis » : onglerie, nail studio, d'après les maquettes de Jean (brun profond et rose poudré, nom géant, liste de prix).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Vernis", slug: "vernis", metier: "Onglerie, prothésiste ongulaire, nail art", style: "Chocolat et rose poudré", marque: "VERNIS studio", bouton: "Réserver", email: "bonjour@vernis-studio.fr",
  photo: "elegant nail salon photography, manicured nude nails, warm soft light, high detail, no text, no logo, no watermark",
  theme: { rayon: 14, polices: { titres: "Manrope", texte: "Manrope", import: "family=Manrope:wght@400;500;600", graisseTitre: 500 }, couleurs: { fond: "#FCEDE6", texte: "#2B1A16", doux: "#7A615A", accent: "#B9533A", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F6E1D8", ligne: "#EBD2C7", sombre: "#2B1A16" } },
  nav: [["Le studio", "studio"], ["Tarifs", "tarifs"], ["Créations", "creations"], ["Questions", "faq"]],
  hero: { type: "photo", titre: "VERNIS STUDIO", texte: "Nous prenons soin de vos ongles, vous prenez soin de ce qui compte.", bouton: "Réserver", ancre: "contact", photo: "A close-up of a woman's face and hand with nude manicured nails touching her lips, warm brown tones", alt: "Une main manucurée" },
  sections: [
    { id: "studio", type: "duo", sous: "Le studio", titre: "Des manucures dont vous allez tomber amoureuse", texte: "Un lieu calme et chaleureux, des prothésistes passionnées et des poses qui tiennent jusqu'à 4 semaines.", points: [["Tenue longue durée", "Jusqu'à 4 semaines sans éclat."], ["Rendez-vous rapide", "Dès 50 minutes."]], photo: "A cozy pink and beige nail salon interior with arched shelves of nail polish", alt: "Le studio" },
    { id: "tarifs", type: "liste", fond: "sombre", sous: "Tarifs", titre: "Des soins premium à prix justes", lignes: [["Manucure classique", "Limage, cuticules, vernis", "25 €"], ["Semi-permanent", "Tenue 3 semaines", "40 €"], ["Renforcement", "Gel sur ongle naturel", "dès 15 €"], ["Extensions", "Gel ou capsules", "dès 70 €"], ["Nail art", "Par ongle", "dès 3 €"]] },
    { id: "creations", type: "galerie", sous: "Créations", titre: "Nos dernières créations", photos: ["Colorful nail art on a hand holding a sweater sleeve", "Dark burgundy almond nails on a knit background", "Glitter gold nails with bokeh lights", "Nude french manicure on a white fabric", "Red and black graphic nail art"] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faut-il réserver ?", "Oui, de préférence, en ligne ou par téléphone."], ["Une première visite ?", "-10 % sur votre premier rendez-vous."]] },
  ],
  fin: { titre: "Envie de jolies mains ?", texte: "Réservez votre créneau en ligne en 1 minute." },
});
