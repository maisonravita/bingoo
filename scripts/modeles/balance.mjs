// Modèle « Balance » : cabinet d'avocats, d'après une maquette de Jean (gris clair, capitales, statue de la justice, accent orange).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Balance", slug: "balance", metier: "Cabinet d'avocats", style: "Gris perle et orange", marque: "Balance avocats", bouton: "Prendre rendez-vous", email: "contact@balance-avocats.fr",
  photo: "elegant law firm photography, bronze justice statue, soft grey studio light, high detail, no text, no logo, no watermark",
  theme: { rayon: 12, majuscules: true, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@600;700&family=Inter:wght@400;500", graisseTitre: 600 }, couleurs: { fond: "#ECECEC", texte: "#1C1C1C", doux: "#5F5F5F", accent: "#F26522", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E2E2E2", ligne: "#D5D5D5", sombre: "#1C1C1C" } },
  nav: [["Domaines", "domaines"], ["Le cabinet", "cabinet"], ["Honoraires", "honoraires"], ["Questions", "faq"]],
  hero: { type: "split", sur: "Avocats au barreau", titre: "Vos affaires juridiques, traitées avec assurance", texte: "Une équipe d'avocats engagée pour défendre vos droits et sécuriser vos projets.", bouton: "Prendre rendez-vous", ancre: "contact", bouton2: "Nos domaines", photo: "A bronze statue of blindfolded Lady Justice holding scales, soft grey background", alt: "La statue de la justice" },
  sections: [
    { id: "domaines", type: "cartes", sous: "Domaines", titre: "Nos domaines d'intervention", cartes: [{ titre: "Droit de la famille", texte: "Divorce, garde, succession." }, { titre: "Droit du travail", texte: "Licenciement, prud'hommes." }, { titre: "Droit des affaires", texte: "Contrats, création, litiges." }, { titre: "Droit immobilier", texte: "Bail, vente, copropriété." }] },
    { id: "cabinet", type: "chiffres", fond: "doux", sous: "Le cabinet", titre: "Une expérience qui rassure", chiffres: [["20 ans", "d'exercice"], ["2 800", "dossiers suivis"], ["6", "avocats associés"]] },
    { id: "honoraires", type: "liste", sous: "Honoraires", titre: "Des honoraires annoncés", lignes: [["Première consultation", "45 minutes, au cabinet ou en visio", "90 €"], ["Rédaction d'acte", "Selon la complexité", "sur devis"], ["Procédure", "Convention d'honoraires signée", "sur devis"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Acceptez-vous l'aide juridictionnelle ?", "Oui, selon vos ressources."], ["Peut-on consulter à distance ?", "Oui, en visio ou par téléphone."]] },
  ],
  fin: { titre: "Parlons de votre situation", texte: "Premier échange sous 48 h, en toute confidentialité." },
});
