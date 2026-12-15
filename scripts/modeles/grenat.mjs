// Modèle « Grenat » (1er déc. 2026) : cave à vins, d'après une maquette envoyée par Jean (fond blanc, grand mot pâle
// en filigrane, vin versé dans un verre à gauche, titre à empattements vert sapin, boutons rouge brique plein et contour,
// fines lignes ondulées). Textes originaux, aucune marque reprise.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Grenat", slug: "grenat", metier: "Cave à vins, caviste", style: "Grenat et vert sapin", marque: "Grenat", bouton: "Nous rendre visite", email: "cave@grenat-vins.fr",
  photo: "wine photography, clean white background, crisp studio light, deep red wine, high detail, no text, no logo, no label, no watermark",
  theme: { rayon: 22, polices: { titres: "Playfair Display", texte: "Nunito Sans", import: "family=Playfair+Display:wght@400;500;600&family=Nunito+Sans:wght@400;600;700", graisseTitre: 500 }, couleurs: { fond: "#FFFFFF", texte: "#1F3B3D", doux: "#5E6E70", accent: "#C8401A", surAccent: "#FFFFFF", carte: "#FFFFFF", doux2: "#F1F3F3", ligne: "#E2E7E7", sombre: "#1F3B3D" } },
  nav: [["Accueil", "hero"], ["Nos vins", "vins"], ["Coffrets", "coffrets"], ["La cave", "cave"]],
  hero: { type: "filigrane", mot: "VIN", sur: "L'art de vivre", titre: "Grenat", texte: "Des vins choisis pour vous", bouton: "Nos vins", ancre: "vins", bouton2: "Les coffrets", photo: "Red wine being poured from a dark bottle into a wine glass with a splash, isolated on a pure white background", alt: "Vin rouge versé dans un verre" },
  sections: [
    { id: "vins", type: "cartes", sous: "Sélection du moment", titre: "Nos vins préférés", colonnes: 3, ratio: "4 / 5", format: "portrait_4_3", cartes: [
      { titre: "Rouge de garde", texte: "Un rouge profond, aux tanins fondus, pour les viandes et les fromages affinés.", prix: "24 €", photo: "A dark bottle of red wine without label next to a glass of red wine, white background" },
      { titre: "Blanc de soif", texte: "Frais et minéral, à servir bien frais avec les poissons et l'apéritif.", prix: "16 €", photo: "A glass of white wine next to a bottle without label, white background, soft light" },
      { titre: "Rosé de l'été", texte: "Léger et fruité, il accompagne les repas en terrasse.", prix: "13 €", photo: "A glass of rosé wine with condensation on a white background" },
    ] },
    { id: "cave", type: "duo", fond: "doux", sous: "La cave", titre: "Un caviste qui goûte tout", texte: "Chaque bouteille de la cave a été dégustée avant d'entrer en rayon. Nous travaillons avec des domaines familiaux et vous conseillons selon votre repas, votre budget et vos envies.", photo: "Rows of wine bottles lying in wooden racks in a bright wine shop", points: [["Conseil sur mesure", "Un accord mets et vins en deux minutes."], ["Petits domaines", "Des vignerons que nous connaissons."], ["Dégustations", "Le samedi, à la cave."]] },
    { id: "coffrets", type: "liste", sous: "Coffrets", titre: "Offrir du vin", lignes: [["Coffret découverte", "Trois bouteilles choisies par la cave.", "45 €"], ["Coffret grands rouges", "Trois rouges de garde, en caisse bois.", "89 €"], ["Coffret apéritif", "Un blanc, un rosé et des gourmandises salées.", "39 €"], ["Carte cadeau", "Le montant de votre choix.", "Dès 20 €"]] },
    { id: "venir", type: "etapes", sous: "Comment ça marche", titre: "Commander en toute simplicité", etapes: [["Choisissez", "En cave ou par message."], ["Réservez", "Nous préparons vos bouteilles."], ["Récupérez", "Retrait à la cave ou livraison en ville."]] },
    { id: "questions", type: "faq", fond: "doux", sous: "Questions", titre: "Vos questions", questions: [["Livrez-vous ?", "Oui, en ville, à partir de six bouteilles."], ["Proposez-vous des dégustations ?", "Chaque samedi après-midi, sans réservation."], ["Puis-je commander pour un événement ?", "Oui, nous préparons les vins de vos mariages et anniversaires."]] },
  ],
  fin: { titre: "Passez nous voir à la cave", texte: "Un conseil, une commande ou un coffret : écrivez-nous, nous vous répondons dans la journée." },
});
