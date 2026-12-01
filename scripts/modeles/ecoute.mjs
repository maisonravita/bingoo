// Modèle « Écoute » : psychologue, psychothérapeute en cabinet (1er déc. 2026, deuxième modèle à côté d'Apaise).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Écoute", slug: "ecoute", metier: "Psychologue, psychothérapeute", style: "Lin et bleu ardoise", marque: "Claire Dumas, psychologue", bouton: "Prendre rendez-vous", email: "cabinet@claire-dumas-psy.fr",
  photo: "calm therapy office photography, soft daylight, plants, linen, high detail, no text, no logo, no watermark",
  theme: { rayon: 10, polices: { titres: "Lora", serif: true, texte: "Source Sans 3", import: "family=Lora:wght@500;600&family=Source+Sans+3:wght@400;600", graisseTitre: 500 }, couleurs: { fond: "#F6F3EE", texte: "#26323F", doux: "#626C77", accent: "#46607A", surAccent: "#fff", carte: "#FFFFFF", doux2: "#ECE7DF", ligne: "#DED7CC", sombre: "#26323F" } },
  nav: [["Accompagnement", "accompagnement"], ["Séance", "seance"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "fondu", sur: "Cabinet à Nantes et en visio", titre: "Un espace pour déposer", titre2: "ce qui pèse.", mention: "Premier échange de 15 minutes offert", carte: ["Prochain créneau libre", "Jeudi 18 h · au cabinet ou en visio"], texte: "Anxiété, épuisement, deuil, difficultés de couple : un accompagnement à votre rythme, sans jugement.", bouton: "Prendre rendez-vous", ancre: "contact", bouton2: "Comment se passe une séance", photo: "A calm therapy room with two armchairs, plants and soft daylight", alt: "Un cabinet calme et lumineux" },
  sections: [
    { id: "accompagnement", type: "cartes", sous: "Accompagnement", titre: "Pour qui ?", colonnes: 3, cartes: [{ titre: "Adultes", texte: "Stress, anxiété, transitions de vie.", photo: "A woman looking out a window calmly with a cup of tea" }, { titre: "Couples", texte: "Retrouver le dialogue.", photo: "Two cups of tea on a wooden table in soft light" }, { titre: "Adolescents", texte: "Un lieu neutre pour en parler.", photo: "A notebook and pen on a linen sofa" }] },
    { id: "seance", type: "etapes", fond: "doux", sous: "Séance", titre: "Comment ça se passe", etapes: [["Premier échange", "15 minutes au téléphone, gratuit"], ["Première séance", "On fait le point ensemble"], ["Suivi", "Au rythme qui vous convient"]] },
    { id: "tarifs", type: "liste", sous: "Tarifs", titre: "Tarifs", lignes: [["Séance individuelle", "50 minutes", "65 €"], ["Séance de couple", "1 h 15", "85 €"], ["Mon soutien psy", "Remboursée par l'Assurance maladie", "50 €"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Les séances en visio sont-elles possibles ?", "Oui, avec la même confidentialité."], ["Combien de séances faut-il ?", "Cela dépend de chacun, on en parle ensemble."]] },
  ],
  fin: { titre: "Envie d'en parler ?", texte: "Prenez rendez-vous en ligne, ou appelez le cabinet." },
});
