// Modèle « Capuche » : streetwear, marque de vêtements, d'après une maquette de Jean (gris, sweat orange en grand, fiche produit sur verre).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Capuche", slug: "capuche", metier: "Streetwear, marque de vêtements, sweats", style: "Gris béton et orange", marque: "CAPUCHE", bouton: "La boutique", email: "hello@capuche-studio.fr",
  photo: "streetwear fashion photography, model in an orange hoodie and sunglasses, grey studio, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 22, polices: { titres: "Outfit", texte: "Outfit", import: "family=Outfit:wght@400;500;600", graisseTitre: 500 }, couleurs: { fond: "#E3E3E3", texte: "#141414", doux: "#5D5D5D", accent: "#F0571E", surAccent: "#fff", carte: "#FFFFFF", doux2: "#D7D7D7", ligne: "#C9C9C9", sombre: "#141414" } },
  nav: [["Nouveautés", "nouveautes"], ["Homme", "selection"], ["Femme", "selection"], ["Questions", "faq"]],
  hero: { type: "split", sur: "Nouveau", titre: "Le sweat orange « Cicatrices »", texte: "Un sweat qui parle des combats que personne ne voit, cousu à partir de morceaux de vie. 89 €.", bouton: "Ajouter au panier", ancre: "selection", bouton2: "S'inscrire à la newsletter", photo: "A young man in sunglasses wearing an oversized orange and black graphic hoodie, side profile, grey background", alt: "Un sweat orange" },
  sections: [
    { id: "selection", type: "cartes", sous: "La collection", titre: "Toute la collection", cartes: [{ titre: "Sweat orange", prix: "89 €", photo: "An orange hoodie on a grey background" }, { titre: "Sweat blanc", prix: "85 €", photo: "A white graphic hoodie on a grey background" }, { titre: "Veste bleue", prix: "120 €", photo: "A blue workwear jacket on a grey background" }, { titre: "Sweat marron", prix: "85 €", photo: "A brown hoodie on a grey background" }] },
    { id: "nouveautes", type: "duo", fond: "sombre", sous: "La marque", titre: "Des vêtements qui ont quelque chose à dire", texte: "Chaque pièce est dessinée à Paris et fabriquée en petites séries au Portugal. Quand c'est parti, c'est parti.", points: [["Petites séries", "Jamais réédités."], ["Coton bio", "Lourd, 450 g."]], photo: "A model in a black hoodie walking in a concrete street, editorial", alt: "Un mannequin dans la rue" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Comment taillent vos sweats ?", "Coupe ample : prenez votre taille habituelle."], ["Livrez-vous à l'étranger ?", "Oui, dans toute l'Europe."]] },
  ],
  fin: { titre: "Ne ratez pas la prochaine série", texte: "Inscrivez-vous pour être prévenu en premier." },
});
