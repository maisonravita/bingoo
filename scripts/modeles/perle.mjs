// Modèle « Perle » : bijouterie créatrice, d'après une maquette de Jean (rose poudré et bordeaux, serif italique, bijoux en grille).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Perle", slug: "perle", metier: "Bijouterie, créatrice de bijoux", style: "Rose poudré et bordeaux", marque: "Perle", bouton: "La boutique", email: "bonjour@perle-bijoux.fr",
  photo: "jewelry product photography, sculptural silver jewelry, dusty pink and burgundy background, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 22, polices: { titres: "Libre Caslon Text", serif: true, texte: "Inter", import: "family=Libre+Caslon+Text:ital@0;1&family=Inter:wght@400;500", graisseTitre: 400 }, couleurs: { fond: "#F4EFEE", texte: "#1F1416", doux: "#6E5F61", accent: "#5C1A24", surAccent: "#fff", carte: "#FFFFFF", doux2: "#ECE3E2", ligne: "#DFD3D2", sombre: "#2B0E13" } },
  nav: [["Catalogue", "selection"], ["Collections", "collection"], ["Livraison", "faq"], ["Boutiques", "contact"]],
  hero: { type: "photo", titre: "<em>Élégance</em> sculpturale", texte: "Des pièces fortes où le design rencontre un savoir-faire sans défaut.", bouton: "Découvrir", ancre: "selection", photo: "A close-up of a woman's face with fingers wearing sculptural silver rings, warm dark tones", alt: "Une main avec des bagues en argent" },
  sections: [
    { id: "selection", type: "cartes", sous: "Meilleures ventes", titre: "Nos pièces préférées", cartes: [{ titre: "Pendants gouttes", texte: "Argent 925", prix: "240 €", photo: "Sculptural silver drop earrings on a light pink background" }, { titre: "Bague fluide", texte: "Argent 925", prix: "185 €", photo: "A chunky organic silver ring on a light pink background" }, { titre: "Pendentif liquide", texte: "Argent 925", prix: "160 €", photo: "A fluid silver pendant necklace on a light pink background" }, { titre: "Créoles", texte: "Argent 925", prix: "145 €", photo: "Organic silver hoop earrings on a light pink background" }] },
    { id: "collection", type: "duo", fond: "doux", sous: "Collection", titre: "Baroque moderne", texte: "Des perles naturelles, imparfaites et uniques, mariées à un métal sculpté à la main. Chaque bijou est fait dans notre atelier.", points: [["Argent 925", "Rhodié, ne noircit pas."], ["Fait main", "Dans notre atelier à Paris."]], photo: "Baroque pearl earrings resting in an open oyster shell on a deep burgundy background", alt: "Des boucles d'oreilles en perle" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Quels sont les délais ?", "Expédition sous 48 h, ou 3 semaines pour une pièce sur mesure."], ["Comment connaître ma taille de bague ?", "Un guide des tailles est sur chaque fiche."]] },
  ],
  fin: { titre: "Une pièce qui vous ressemble", texte: "Livraison offerte et écrin cadeau." },
});
