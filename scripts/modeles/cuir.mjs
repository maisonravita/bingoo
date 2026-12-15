// Modèle « Cuir » : maroquinerie et vestes en cuir, d'après une maquette de Jean (photo de cuir en gros plan, chiffres, meilleures ventes, bandeau défilant).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Cuir", slug: "cuir", metier: "Maroquinerie, sacs, vestes en cuir", style: "Brun cuir et blanc", marque: "L'Atelier du Cuir", bouton: "La collection", email: "contact@atelier-cuir.fr",
  photo: "leather goods photography, rich brown leather texture, moody warm light, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 4, polices: { titres: "Syne", texte: "Inter", import: "family=Syne:wght@600;700&family=Inter:wght@400;500", graisseTitre: 700 }, couleurs: { fond: "#FFFFFF", texte: "#1E1210", doux: "#6A5752", accent: "#3A1D15", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F4EEEB", ligne: "#E6DCD7", sombre: "#3A1D15" } },
  nav: [["Sacs", "selection"], ["Vestes", "vestes"], ["L'atelier", "chiffres"], ["Questions", "faq"]],
  hero: { type: "carte", centre: true, titre: "Cuir, style, présence", texte: "Le cuir réinterprété pour une allure moderne et affirmée.", bouton: "Voir la collection", ancre: "selection", photo: "A close-up of rich brown leather texture with stitching, dramatic light", alt: "Du cuir en gros plan" },
  sections: [
    { id: "chiffres", type: "chiffres", sous: "L'atelier", titre: "Quelques chiffres", chiffres: [["11 ans", "de savoir-faire"], ["830", "clients"], ["4", "artisans"], ["98 %", "de clients ravis"]] },
    { id: "selection", type: "cartes", sous: "Meilleures ventes", titre: "Les plus aimés de la semaine", colonnes: 3, cartes: [{ tag: "-40 %", titre: "Sac cabas noir", prix: "240 €", photo: "A black leather tote bag on a white background" }, { titre: "Sac seau camel", prix: "260 €", photo: "A camel leather bucket bag on a white background" }, { titre: "Cabas cognac", prix: "290 €", photo: "A cognac brown leather tote bag on a white background" }] },
    { id: "bandeau", type: "bandeau", mots: ["Livraison offerte", "Cuir véritable", "Paiement en 3 fois"] },
    { id: "vestes", type: "cartes", sous: "Vestes", titre: "Vestes en cuir", colonnes: 3, cartes: [{ titre: "Blouson aviateur", prix: "390 €", photo: "A man in a brown leather jacket with shearling collar, white background" }, { titre: "Perfecto noir", prix: "420 €", photo: "A man in a black leather jacket and sunglasses, white background" }, { titre: "Veste camel", prix: "380 €", photo: "A man in a camel leather jacket, white background" }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Le cuir est-il véritable ?", "Oui, cuir pleine fleur, tanné en Europe."], ["Peut-on retourner un article ?", "Oui, sous 30 jours."]] },
  ],
  fin: { titre: "Une pièce faite pour durer", texte: "Livraison offerte et retours gratuits." },
});
