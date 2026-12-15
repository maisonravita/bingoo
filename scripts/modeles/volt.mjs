// Modèle « Volt » : électricien, d'après une maquette de Jean (photo à droite, titre en capitales avec accent orange, formulaire sombre).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Volt", slug: "volt", metier: "Électricien", style: "Crème et orange", marque: "VOLT électricité", bouton: "Devis gratuit", email: "contact@volt-electricite.fr",
  photo: "professional electrician photography, natural light, safety helmet, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 6, majuscules: true, polices: { titres: "Archivo", texte: "Inter", import: "family=Archivo:wght@600;800&family=Inter:wght@400;500", graisseTitre: 800 }, couleurs: { fond: "#FBF8F3", texte: "#141414", doux: "#5F5F5F", accent: "#F26A1B", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F2EDE4", ligne: "#E5DED2", sombre: "#141414" } },
  nav: [["Services", "services"], ["L'entreprise", "entreprise"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "split", sur: "Travaux garantis", titre: "Votre électricien pour la maison et l'entreprise", texte: "Installation, mise aux normes et dépannage par des électriciens qualifiés près de chez vous.", bouton: "Demander un devis", ancre: "contact", bouton2: "Nos services", photo: "An electrician in a blue helmet working on ceiling wires, plaid shirt, bright light", alt: "Un électricien au travail" },
  sections: [
    { id: "services", type: "cartes", sous: "Services", titre: "Tous vos travaux électriques", cartes: [{ titre: "Mise aux normes", texte: "Tableau, prises, terre." }, { titre: "Rénovation", texte: "Installation complète." }, { titre: "Dépannage", texte: "Panne, court-circuit." }, { titre: "Bornes de recharge", texte: "Pour votre voiture électrique." }] },
    { id: "entreprise", type: "duo", fond: "doux", sous: "L'entreprise", titre: "Fiables, à l'heure, et clairs sur les prix", texte: "Une équipe d'électriciens qualifiés qui intervient chez les particuliers et les professionnels, avec un devis détaillé et une garantie sur chaque chantier.", points: [["Électriciens qualifiés", "Formés et assurés."], ["Garantie", "Sur toutes nos installations."]], photo: "A smiling electrician in a white helmet and safety vest holding a cable, workshop", alt: "Un électricien souriant" },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Comment ça se passe", etapes: [["Vous nous appelez", "Un conseiller comprend votre besoin."], ["Devis gratuit", "Envoyé sous 24 h, sans surprise."], ["Intervention", "À la date choisie, chantier propre."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Faites-vous les diagnostics ?", "Nous corrigeons les défauts relevés par un diagnostic et délivrons une attestation."], ["Travaillez-vous pour les entreprises ?", "Oui, bureaux, commerces et locaux."]] },
  ],
  fin: { titre: "Un projet électrique ?", texte: "Décrivez vos travaux : devis gratuit sous 24 h." },
});
