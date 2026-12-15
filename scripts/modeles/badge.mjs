// Modèle « Badge » : portfolio de designer, d'après une maquette de Jean (fond gris bleuté, titre énorme, carte badge avec portrait).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Badge", slug: "badge", metier: "Portfolio de designer, créatif indépendant", style: "Gris bleuté", marque: "Léo Martin", bouton: "Travaillons ensemble", email: "hello@leomartin.design",
  photo: "minimal portrait photography, designer with glasses and beanie, black and white, high detail, no text, no logo, no watermark",
  theme: { rayon: 12, majuscules: true, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@700;800&family=Inter:wght@400;500", graisseTitre: 800 }, couleurs: { fond: "#C9D2DA", texte: "#111418", doux: "#4B545E", accent: "#111418", surAccent: "#fff", carte: "#FFFFFF", doux2: "#BCC6CF", ligne: "#AEB9C3", sombre: "#111418" } },
  nav: [["Projets", "projets"], ["Services", "services"], ["Parcours", "parcours"], ["Contact", "contact"]],
  hero: { type: "geant", titre: "DESIGNER", couleurTitre: "#111418", mots: ["Design web", "UI/UX", "Sites sur mesure"], texte: "Je crée des expériences numériques avec précision et intention.", bouton: "Voir les projets", ancre: "projets", photo: "A black and white portrait of a smiling man in glasses and a beanie on an ID badge hanging from a blue lanyard, grey blue background", alt: "Portrait sur un badge" },
  sections: [
    { id: "projets", type: "cartes", sous: "Projets", titre: "Projets choisis", colonnes: 3, ratio: "4 / 3", format: "landscape_4_3", cartes: [{ tag: "Site", titre: "Studio d'architecture", photo: "A minimal architecture website on a laptop, grey" }, { tag: "Appli", titre: "Appli de sport", photo: "A sports app on a phone held in hand, blurred" }, { tag: "Marque", titre: "Café torréfacteur", photo: "Coffee bag packaging with minimal design" }] },
    { id: "services", type: "etapes", fond: "doux", sous: "Services", titre: "Comment je travaille", etapes: [["Découverte", "Un appel pour comprendre le projet."], ["Design", "Des maquettes, puis le site."], ["Mise en ligne", "Formation pour le mettre à jour."]] },
    { id: "parcours", type: "chiffres", sous: "Parcours", titre: "En quelques chiffres", chiffres: [["9 ans", "d'expérience"], ["120", "sites livrés"], ["5/5", "avis clients"]] },
  ],
  fin: { titre: "On travaille ensemble ?", texte: "Disponible pour de nouveaux projets." },
});
