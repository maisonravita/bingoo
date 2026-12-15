// Modèle « Neurone » : cabinet de conseil en IA, d'après la maquette « TQA » (fond sombre, titre centré, étapes, offres).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Neurone", slug: "neurone", metier: "Conseil en intelligence artificielle", style: "Nuit bleue", marque: "Neurone", bouton: "Réserver un appel", email: "contact@neurone-conseil.fr",
  photo: "abstract dark blue technology photography, soft light trails, professional, high detail, no text, no logo, no watermark, no screen",
  theme: { rayon: 18, polices: { titres: "Space Grotesk", texte: "Inter", import: "family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600", graisseTitre: 600 }, couleurs: { fond: "#F5F7FB", texte: "#0D1320", doux: "#5B6475", accent: "#3D6BFF", carte: "#FFFFFF", doux2: "#EAEFF8", ligne: "#DCE3EF", sombre: "#0D1320" } },
  nav: [["Approche", "approche"], ["Offres", "offres"], ["Impact", "impact"], ["Questions", "faq"]],
  hero: { type: "sombre", centre: true, sur: "Conseil en IA pour PME", titre: "L'IA qui fait gagner du temps à vos équipes", texte: "Nous repérons les tâches à automatiser, mettons en place les bons outils et formons vos équipes.", bouton: "Notre approche", ancre: "approche", bouton2: "Réserver un appel", photo: "Abstract flowing blue light lines over a dark background, depth of field", alt: "Lignes de lumière bleue" },
  sections: [
    { id: "approche", type: "etapes", sous: "Approche", titre: "Trois étapes, des résultats concrets", centre: true, etapes: [["Diagnostic", "Deux jours pour repérer ce qui prend du temps et peut être automatisé."], ["Mise en place", "Les bons outils, branchés sur vos logiciels existants."], ["Formation", "Vos équipes savent s'en servir et l'améliorer seules."]] },
    { id: "offres", type: "prix", fond: "doux", sous: "Offres", titre: "Choisissez votre accompagnement", offres: [{ nom: "Diagnostic", prix: "2 400 €", unite: " HT", points: ["Deux jours d'atelier", "Carte des tâches à automatiser", "Plan d'action chiffré"] }, { nom: "Accompagnement", prix: "1 900 €", unite: " / mois", points: ["Mise en place des outils", "Un consultant dédié", "Bilan mensuel"] }, { nom: "Formation", prix: "1 200 €", unite: " / jour", points: ["Jusqu'à 10 personnes", "Exercices sur vos cas", "Supports fournis"] }] },
    { id: "impact", type: "chiffres", sous: "Impact", titre: "Ce que nos clients gagnent", chiffres: [["6 h", "gagnées par personne et par semaine"], ["35", "entreprises accompagnées"], ["3 mois", "pour être autonome"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", centre: true, questions: [["Nos données restent-elles chez nous ?", "Oui : nous choisissons avec vous des outils qui respectent vos règles."], ["Faut-il une équipe technique ?", "Non, nous travaillons avec les outils que vous utilisez déjà."]] },
  ],
  fin: { titre: "Par où commencer avec l'IA ?", texte: "Un appel de 30 minutes, offert, pour repérer vos premiers gains." },
});
