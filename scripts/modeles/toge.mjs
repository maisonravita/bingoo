// Modèle « Toge » : avocat, d'après les maquettes de Jean (photo chaude plein cadre, serif, accent or ; bloc bleu marine sobre).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Toge", slug: "toge", metier: "Avocat, cabinet juridique", style: "Brun chaud et or", marque: "TOGE", bouton: "Me contacter", email: "cabinet@toge-avocat.fr",
  photo: "warm portrait photography of a lawyer in an office, golden light, high detail, no text, no logo, no watermark",
  theme: { rayon: 18, polices: { titres: "Playfair Display", serif: true, texte: "Inter", import: "family=Playfair+Display:wght@500;700&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#FBF7EC", texte: "#1D1A14", doux: "#6A6256", accent: "#F4C93A", surAccent: "#1D1A14", carte: "#FFFFFF", doux2: "#F1EBDC", ligne: "#E4DCC8", sombre: "#14213D" } },
  nav: [["Expertises", "expertises"], ["Démarche", "demarche"], ["Avis", "avis"], ["Questions", "faq"]],
  hero: { type: "carte", titre: "La justice, avec précision", texte: "Des conseils juridiques adaptés à votre situation et à vos objectifs.", bouton: "Prendre rendez-vous", ancre: "contact", pastille: ["4 000 dossiers", "traités depuis 2008"], photo: "A smiling male lawyer in a dark blazer sitting in a warm wood-paneled office, golden bokeh", alt: "L'avocat dans son bureau" },
  sections: [
    { id: "expertises", type: "cartes", sous: "Expertises", titre: "Une force juridique qui ne crie pas", colonnes: 3, cartes: [{ titre: "Conseil", texte: "Avant de signer, avant de décider." }, { titre: "Négociation", texte: "Trouver un accord sans procès." }, { titre: "Défense", texte: "Devant toutes les juridictions." }] },
    { id: "demarche", type: "etapes", fond: "doux", sous: "Démarche", titre: "Comment je travaille", etapes: [["Écouter", "Un premier rendez-vous pour comprendre."], ["Conseiller", "Vos options, leurs risques, leur coût."], ["Agir", "Je vous représente et vous tiens informé."]] },
    { id: "avis", type: "chiffres", sous: "Avis", titre: "Ce que disent mes clients", chiffres: [["4,9/5", "note moyenne"], ["92 %", "recommandent le cabinet"], ["24 h", "délai de réponse"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Combien coûte un premier rendez-vous ?", "Le tarif est annoncé à la prise de rendez-vous."], ["Le secret professionnel est-il garanti ?", "Toujours, dès le premier échange."]] },
  ],
  fin: { titre: "Une question juridique ?", texte: "Écrivez-moi, je vous réponds sous 24 h." },
});
