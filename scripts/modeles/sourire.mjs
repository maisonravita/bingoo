// Modèle « Sourire » : centre dentaire, d'après une maquette de Jean (photo pleine, trois cartes d'infos sur la photo, cercle de photo).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Sourire", slug: "sourire", metier: "Centre dentaire", style: "Bleu ciel", marque: "Sourire", bouton: "Prendre rendez-vous", email: "contact@sourire-dentaire.fr",
  photo: "bright dental care photography, natural smiles, clean, high detail, no text, no logo, no watermark",
  theme: { rayon: 4, polices: { titres: "Josefin Sans", texte: "Lato", import: "family=Josefin+Sans:wght@400;600&family=Lato:wght@400;700", graisseTitre: 600 }, couleurs: { fond: "#FFFFFF", texte: "#14253D", doux: "#5E6B7D", accent: "#1FA3D6", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F1F8FC", ligne: "#DDEBF3", sombre: "#14253D" } },
  nav: [["Soins", "soins"], ["Horaires", "horaires"], ["L'équipe", "equipe"], ["Questions", "faq"]],
  hero: { type: "photo", sur: "Des soins pour", titre: "Un nouveau sourire", texte: "Ouvert du lundi au samedi, urgences au 01 00 00 00 00.", bouton: "Prendre rendez-vous", ancre: "contact", bouton2: "Nos horaires", photo: "A joyful woman brushing her teeth with a bamboo toothbrush, close-up, teal background", alt: "Une femme qui se brosse les dents" },
  sections: [
    { id: "equipe", type: "duo", sous: "Votre santé dentaire", titre: "Nous prenons soin de votre santé dentaire", texte: "Une équipe de dentistes et d'assistantes attentives, pour toute la famille, dans un cabinet lumineux et rassurant.", points: [["Toute la famille", "Enfants et adultes."], ["Tiers payant", "Avec votre carte Vitale."]], photo: "A smiling dental assistant with a happy patient giving a thumbs up in a dental chair", alt: "Une patiente satisfaite" },
    { id: "soins", type: "cartes", fond: "doux", sous: "Soins", titre: "Nos spécialités", colonnes: 3, cartes: [{ titre: "Soins généraux", texte: "Contrôles, détartrage, caries." }, { titre: "Chirurgie", texte: "Extractions et implants." }, { titre: "Esthétique", texte: "Blanchiment, facettes, orthodontie." }] },
    { id: "horaires", type: "liste", sous: "Horaires", titre: "Quand nous trouver", lignes: [["Lundi - vendredi", "Sur rendez-vous", "9 h - 20 h"], ["Samedi", "Sur rendez-vous", "9 h - 13 h"], ["Urgences", "Appel le matin", "Reçues le jour même"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faut-il une ordonnance ?", "Non, prenez directement rendez-vous."], ["Acceptez-vous les nouveaux patients ?", "Oui, avec plaisir."]] },
  ],
  fin: { titre: "Un rendez-vous ?", texte: "En ligne en 1 minute, ou par téléphone." },
});
