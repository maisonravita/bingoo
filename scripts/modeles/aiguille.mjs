// Modèle « Aiguille » : studio de tatouage et piercing, d'après les maquettes de Jean (photo sombre, rouge vif, services en cartes, arches).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Aiguille", slug: "aiguille", metier: "Studio de tatouage et piercing", style: "Noir et rouge", marque: "AIGUILLE studio", bouton: "Réserver", email: "bonjour@aiguille-studio.fr",
  photo: "tattoo studio photography, colorful tattoos, moody dark light, high detail, no text, no logo, no watermark",
  theme: { rayon: 0, majuscules: true, polices: { titres: "Oswald", texte: "Inter", import: "family=Oswald:wght@600;700&family=Inter:wght@400;500", graisseTitre: 700 }, couleurs: { fond: "#141414", texte: "#F3F4EF", doux: "#A3A89F", accent: "#E8213F", surAccent: "#fff", carte: "#1C1C1C", doux2: "#181818", ligne: "#2C2C2C", sombre: "#050605" } },
  nav: [["Le studio", "studio"], ["Services", "services"], ["Styles", "styles"], ["Questions", "faq"]],
  hero: { type: "photo", centre: true, titre: "Studio de tatouage indépendant", texte: "Tatouage, piercing et retrait, par des artistes passionnés, au cœur de la ville.", bouton: "Réserver", ancre: "contact", bouton2: "Le studio", photo: "A tattoo artist in black gloves holding a tattoo machine, colorful tattoo on skin, dark blurred background", alt: "Un tatoueur en action" },
  sections: [
    { id: "studio", type: "duo", sous: "Le studio", titre: "Pourquoi nous choisir", texte: "Des tatoueurs expérimentés, des dessins originaux et un studio où l'on se sent bien.", points: [["Artistes professionnels", "Plus de 10 ans d'expérience."], ["Dessins sur mesure", "Jamais deux fois le même."]], photo: "Close-up of tattooed arms and hands with rings, colorful sleeve tattoos", alt: "Des bras tatoués" },
    { id: "services", type: "cartes", fond: "doux", sous: "Services", titre: "Nos services", colonnes: 3, cartes: [{ titre: "Tatouage", texte: "Toutes tailles, tous styles.", prix: "dès 60 €" }, { titre: "Piercing", texte: "Bijoux en titane.", prix: "dès 40 €" }, { titre: "Retrait au laser", texte: "Par séance.", prix: "dès 80 €" }] },
    { id: "styles", type: "cartes", sous: "Styles", titre: "Nos styles", colonnes: 3, cartes: [{ titre: "Traditionnel", texte: "Couleurs franches, traits épais.", photo: "A traditional colorful rose tattoo on an arm" }, { titre: "Noir et gris", texte: "Dégradés subtils, détails fins.", photo: "A black and grey tattoo being made, close-up" }, { titre: "Japonais", texte: "Grandes compositions, carpes et dragons.", photo: "A colorful Japanese style koi tattoo sleeve" }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je venir sans rendez-vous ?", "Oui pour les piercings, sur rendez-vous pour les tatouages."], ["Combien de temps pour cicatriser ?", "Deux à quatre semaines, avec nos conseils de soin."]] },
  ],
  fin: { titre: "Prêt pour votre prochain tatouage ?", texte: "Réservez en ligne ou passez au studio." },
});
