// Modèle « Reel » : agence réseaux sociaux, d'après la maquette « Any/Day » (titre géant, mots-clés, couleurs vives).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Reel", slug: "reel", metier: "Agence réseaux sociaux et contenus", style: "Lilas et encre", marque: "reel/", bouton: "Parlons de vous", email: "hello@reel-agence.fr",
  photo: "colorful social media content creation photography, young creators, vivid lilac and orange tones, high detail, no text, no logo, no watermark, no phone screen content",
  theme: { rayon: 28, polices: { titres: "Bricolage Grotesque", texte: "Inter", import: "family=Bricolage+Grotesque:wght@500;700;800&family=Inter:wght@400;500;600", graisseTitre: 800 }, couleurs: { fond: "#F4F0FF", texte: "#14111F", doux: "#5E5872", accent: "#FF5A1F", carte: "#FFFFFF", doux2: "#E9E2FF", ligne: "#DDD4FA", sombre: "#14111F" } },
  nav: [["Services", "services"], ["Méthode", "methode"], ["Résultats", "resultats"], ["Questions", "faq"]],
  hero: { type: "geant", titre: "reel/agence", mots: ["Stratégie", "Contenus", "Communauté", "Publicité"], texte: "Nous créons les vidéos, les posts et les campagnes qui font parler de votre marque, chaque semaine.", bouton: "Voir nos services", ancre: "services", bouton2: "Parlons de vous", photo: "A young woman filming a short video with a ring light in a colorful studio, lilac background", alt: "Tournage d'une vidéo courte" },
  sections: [
    { id: "bandeau", type: "bandeau", fond: "accent", mots: ["Vidéos courtes", "Posts", "Stories", "Influence", "Publicité"] },
    { id: "services", type: "cartes", sous: "Services", titre: "Tout ce qu'il faut pour exister en ligne", cartes: [{ titre: "Stratégie", texte: "Ligne éditoriale, calendrier et objectifs clairs." }, { titre: "Création", texte: "Tournage, montage et visuels, chaque semaine." }, { titre: "Communauté", texte: "Réponses aux messages et animation au quotidien." }, { titre: "Publicité", texte: "Campagnes ciblées et suivies chaque mois." }] },
    { id: "methode", type: "duo", fond: "sombre", sous: "Méthode", titre: "Un studio, une équipe, un rythme", texte: "Chaque mois, nous tournons vos contenus en une demi-journée, puis nous les publions au bon moment avec un bilan clair de ce qui marche.", points: [["Un tournage par mois", "Dans nos studios ou chez vous."], ["Un bilan chiffré", "Vues, abonnés et demandes de contact."]], photo: "A small creative team brainstorming around a table with sticky notes and a camera, colorful office", alt: "L'équipe en réunion" },
    { id: "resultats", type: "chiffres", sous: "Résultats", titre: "Ce que nos clients obtiennent", chiffres: [["x3", "vues en six mois"], ["40", "marques accompagnées"], ["12", "créateurs dans l'équipe"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Avant de commencer", questions: [["Combien de temps avant les premiers résultats ?", "Deux à trois mois pour voir une vraie tendance."], ["Faut-il un engagement ?", "Trois mois pour démarrer, puis au mois."]] },
  ],
  fin: { titre: "Prêt à faire parler de vous ?", texte: "Un appel de 20 minutes pour voir ce que l'on peut faire ensemble." },
});
