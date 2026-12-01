// Modèle « Crampon » : académie de football, d'après une maquette de Jean (fond nuit et pelouse, titre en capitales, programmes par âge).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Crampon", slug: "crampon", metier: "Académie de football, école de foot", style: "Nuit de stade et citron", marque: "CRAMPON", bouton: "Séance d'essai", email: "contact@crampon-academie.fr",
  photo: "football photography at night under stadium floodlights, green pitch, dramatic, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 16, majuscules: true, polices: { titres: "Anton", texte: "Inter", import: "family=Anton&family=Inter:wght@400;500;600", graisseTitre: 400 }, couleurs: { fond: "#0E120F", texte: "#F3F4EF", doux: "#A3A89F", accent: "#B6F03B", surAccent: "#0E120F", carte: "#161B17", doux2: "#121712", ligne: "#2B342C", sombre: "#050605" } },
  nav: [["Programmes", "programmes"], ["Pourquoi nous", "pourquoi"], ["Galerie", "galerie"], ["Questions", "faq"]],
  hero: { type: "split", sur: "Rêver grand. S'entraîner dur.", titre: "Deviens footballeur", texte: "Entraînements encadrés, matchs et suivi des progrès pour la prochaine génération de joueurs.", bouton: "Réserver une séance d'essai", ancre: "programmes", photo: "A young football player in a black kit dribbling the ball on a pitch at night under floodlights", alt: "Un jeune joueur balle au pied" },
  sections: [
    { id: "programmes", type: "cartes", sous: "Programmes", titre: "Un programme pour chaque âge", cartes: [{ tag: "4-7 ans", titre: "Éveil", texte: "Apprendre en s'amusant.", photo: "Small kids playing football on a green pitch, joyful" }, { tag: "8-12 ans", titre: "Juniors", texte: "Technique et esprit d'équipe.", photo: "Kids in green and black kits running with a ball" }, { tag: "13-17 ans", titre: "Élite jeunes", texte: "Préparation aux sélections.", photo: "Teenage football players training intensely at night" }, { tag: "18 ans et +", titre: "Adultes", texte: "Haut niveau et compétition.", photo: "An adult football player from behind wearing a black jersey under floodlights" }] },
    { id: "pourquoi", type: "chiffres", fond: "doux", sous: "Pourquoi nous", titre: "Des joueurs confiants et disciplinés", chiffres: [["2 500", "joueurs formés"], ["200", "tournois joués"], ["15 ans", "d'expérience"]] },
    { id: "galerie", type: "galerie", sous: "Galerie", titre: "La vie de l'académie", photos: ["A youth football team huddle on a pitch at night", "Young players lifting a trophy with confetti", "An empty football stadium at night with lights on", "A young player striking the ball, dramatic light", "Football boots and a ball on the grass, close-up"] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions des parents", questions: [["La séance d'essai est-elle gratuite ?", "Oui, une séance offerte pour tous les âges."], ["Faut-il un équipement ?", "Des crampons et des protège-tibias suffisent pour commencer."]] },
  ],
  fin: { titre: "Prêt pour le premier pas ?", texte: "Réservez une séance d'essai gratuite." },
});
