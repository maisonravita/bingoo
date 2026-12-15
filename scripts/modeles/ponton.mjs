// Modèle « Ponton » (2 déc. 2026) : location de bateaux, version claire, d'après une maquette envoyée par Jean (photo de
// port au coucher du soleil, titre centré en capitales, barre de réservation, bateaux en cartes). Textes originaux.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Ponton", slug: "ponton", metier: "Location de bateaux", style: "Ciel et marine", marque: "PONTON", bouton: "Réserver", email: "bonjour@ponton-location.fr",
  photo: "bright coastal photography, clear blue sky, turquoise water, summer, clean, high detail, no text, no logo, no brand name on the hull, no watermark",
  theme: { rayon: 22, logoMaj: true, majuscules: true, polices: { titres: "Josefin Sans", texte: "Source Sans 3", import: "family=Josefin+Sans:wght@400;600&family=Source+Sans+3:wght@400;600", graisseTitre: 600 }, couleurs: { fond: "#F4F8FC", texte: "#0F2A3D", doux: "#5B7385", accent: "#0F4C5C", surAccent: "#FFFFFF", carte: "#FFFFFF", doux2: "#E6EFF7", ligne: "#D5E2EC", sombre: "#0F2A3D", etiquette: "#2E7D91" } },
  nav: [["Nos bateaux", "bateaux"], ["L'expérience", "experience"], ["Escales", "escales"], ["Questions", "questions"]],
  hero: { type: "reservation", centre: true, titre: "La mer, à votre rythme", texte: "Bateaux à la journée ou à la semaine, avec ou sans skipper, au départ du port.", photo: "A white motor yacht moored at a sunny marina at sunset, palm tree and wooden deck in the foreground", alt: "Un bateau amarré au port au coucher du soleil", champs: [["Départ", "Port de plaisance"], ["Date", "jj/mm/aaaa"], ["Formule", "Journée"], ["Bateau", "Tous"]], resa: "Trouver un bateau" },
  sections: [
    { id: "bateaux", type: "cartes", sous: "Nos bateaux", titre: "Le bateau de votre prochaine escapade", colonnes: 4, ratio: "3 / 4", format: "portrait_4_3", cartes: [
      { titre: "Azur", texte: "Day-boat · 6 personnes", prix: "dès 390 € / jour", photo: "A small yacht at night with warm deck lights, seen from the stern" },
      { titre: "Écume", texte: "Yacht 14 m · 10 personnes", prix: "dès 1 800 € / jour", photo: "A white motor yacht on turquoise water seen from straight above" },
      { titre: "Horizon", texte: "Vedette 10 m · 8 personnes", prix: "dès 750 € / jour", photo: "A dark motor boat speeding on blue sea, aerial view" },
      { titre: "Dauphin", texte: "Voilier 12 m · 8 personnes", prix: "dès 650 € / jour", photo: "The teak deck and railing of a sailing boat with the sea behind" },
    ] },
    { id: "experience", type: "duo", fond: "doux", sous: "L'expérience", titre: "Une sortie en mer simple, du quai au retour", texte: "Nous préparons le bateau, vous expliquons tout au départ et restons joignables pendant toute la sortie.", points: [["Bateaux récents", "Entretenus après chaque sortie."], ["Accueil au ponton", "Prise en main de 20 minutes."]], photo: "The cockpit and steering wheel of a modern white boat, sea and sky in the background" },
    { id: "escales", type: "etapes", sous: "Escales", titre: "Des criques à découvrir", etapes: [["Les calanques", "À 40 minutes du port, eau turquoise."], ["L'île", "Plage de sable, déjeuner possible."], ["Le phare", "Pour le coucher de soleil."]] },
    { id: "questions", type: "faq", sous: "Questions", titre: "Vos questions", questions: [["Faut-il un permis ?", "Oui pour piloter un bateau de plus de 6 chevaux ; sinon, réservez avec skipper."], ["Combien de temps à l'avance réserver ?", "En été, deux à trois semaines ; hors saison, quelques jours suffisent."], ["Peut-on dormir à bord ?", "Oui sur les voiliers et le yacht, à la semaine."]] },
  ],
  fin: { titre: "Prêt à larguer les amarres ?", texte: "Choisissez la date et la formule : nous vous confirmons le bateau sous 24 heures." },
});
