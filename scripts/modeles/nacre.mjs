// Modèle « Nacre » : cabinet dentaire, d'après une maquette de Jean (blanc et lavande, grand titre, image d'implant).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Nacre", slug: "nacre", metier: "Cabinet dentaire", style: "Blanc et lavande", marque: "Nacre dentaire", bouton: "Prendre rendez-vous", email: "accueil@nacre-dentaire.fr",
  photo: "clean dental clinic photography, soft lavender light, white, high detail, no text, no logo, no watermark",
  theme: { rayon: 28, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#F7F7FA", texte: "#111216", doux: "#62646E", accent: "#6E83F0", surAccent: "#fff", carte: "#FFFFFF", doux2: "#EEF0FB", ligne: "#E2E5F3", sombre: "#111216" } },
  nav: [["Soins", "soins"], ["Le cabinet", "cabinet"], ["Votre visite", "visite"], ["Questions", "faq"]],
  hero: { type: "split", sur: "Nouveaux patients bienvenus", titre: "Des soins dentaires, en toute simplicité", texte: "Des soins pensés pour votre confort et votre santé sur le long terme, avec des explications claires à chaque étape.", bouton: "Prendre rendez-vous", ancre: "contact", photo: "A 3D render of a white dental implant crown among glossy white teeth, soft lavender gradient light", alt: "Une couronne dentaire" },
  sections: [
    { id: "soins", type: "cartes", sous: "Soins", titre: "Nos soins", cartes: [{ titre: "Soins courants", texte: "Contrôle, détartrage, caries." }, { titre: "Implants", texte: "Remplacer une dent durablement." }, { titre: "Orthodontie", texte: "Aligneurs transparents, enfants et adultes." }, { titre: "Blanchiment", texte: "Un sourire plus lumineux, en douceur." }] },
    { id: "cabinet", type: "duo", fond: "doux", sous: "Le cabinet", titre: "Un cabinet calme et moderne", texte: "Matériel récent, radiographie à faible dose et une équipe qui prend le temps : on vous explique tout avant de commencer.", points: [["Rendez-vous rapides", "Urgences reçues dans la journée."], ["Tiers payant", "Avec la plupart des mutuelles."]], photo: "A bright modern dental treatment room with a white chair and soft light", alt: "La salle de soins" },
    { id: "visite", type: "etapes", sous: "Votre visite", titre: "Comment se passe la première visite", etapes: [["Bilan", "Examen et radio, 30 minutes."], ["Plan de soins", "Un devis clair, sans surprise."], ["Soins", "Aux dates qui vous arrangent."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Prenez-vous les urgences ?", "Oui, appelez le cabinet le matin : nous vous recevons dans la journée."], ["Les enfants sont-ils suivis ?", "Oui, dès 3 ans."]] },
  ],
  fin: { titre: "Prenez soin de votre sourire", texte: "Prenez rendez-vous en ligne ou par téléphone." },
});
