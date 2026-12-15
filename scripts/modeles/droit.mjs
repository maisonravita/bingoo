// Modèle « Droit » : cabinet juridique sobre, d'après une maquette de Jean (bleu marine, texte posé, photo de l'associé en bas).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Droit", slug: "droit", metier: "Cabinet d'avocats, conseil juridique", style: "Bleu marine et pierre", marque: "DROIT & ASSOCIÉS", bouton: "Prendre rendez-vous", email: "contact@droit-associes.fr",
  photo: "corporate portrait photography, calm beige office, soft light, high detail, no text, no logo, no watermark",
  theme: { rayon: 2, logoMaj: true, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#E9E6E1", texte: "#0F2448", doux: "#5B6476", accent: "#0F2448", surAccent: "#fff", carte: "#FFFFFF", doux2: "#DFDBD4", ligne: "#CFCAC2", sombre: "#0F2448" } },
  nav: [["Le cabinet", "cabinet"], ["Expertises", "expertises"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "sombre", sur: "Un droit clair. Une approche humaine.", titre: "Nous guidons, protégeons et défendons", texte: "Une expertise juridique solide et une façon moderne de travailler. Le droit doit être humain, pas transactionnel.", bouton: "Prendre rendez-vous", ancre: "contact", photo: "Abstract deep navy blue architectural shapes with soft light", alt: "Formes bleu marine" },
  sections: [
    { id: "cabinet", type: "duo", sous: "Le cabinet", titre: "Une force juridique qui ne crie pas", texte: "Un cabinet moderne à l'intégrité classique. Nous prenons le temps de vous expliquer vos droits avec des mots simples.", points: [["Réponse sous 24 h", "Par un avocat, pas un standard."], ["Honoraires annoncés", "Avant toute démarche."]], photo: "A smiling grey-haired lawyer in glasses and a suit against a light beige wall", alt: "L'associé du cabinet" },
    { id: "expertises", type: "cartes", fond: "doux", sous: "Expertises", titre: "Nos expertises", colonnes: 3, cartes: [{ titre: "Entreprises", texte: "Contrats, sociétés, contentieux." }, { titre: "Particuliers", texte: "Famille, immobilier, succession." }, { titre: "Travail", texte: "Salariés et employeurs." }] },
    { id: "demarche", type: "etapes", sous: "Démarche", titre: "Comment nous travaillons", etapes: [["Écoute", "Un premier rendez-vous sans engagement."], ["Stratégie", "Vos options, expliquées clairement."], ["Action", "Nous vous représentons à chaque étape."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je consulter en visio ?", "Oui, partout en France."], ["Le premier rendez-vous est-il payant ?", "Son prix est annoncé à la réservation."]] },
  ],
  fin: { titre: "Parlons de votre situation", texte: "Réservez un rendez-vous en ligne." },
});
