// Modèle « Museau » : clinique vétérinaire, d'après une maquette de Jean (nom géant, chien et chat sur fond bleu vif, services numérotés).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Museau", slug: "museau", metier: "Vétérinaire, clinique vétérinaire", style: "Bleu vif et citron", marque: "Museau", bouton: "Prendre rendez-vous", email: "accueil@museau-veto.fr",
  photo: "bright pet photography, dog and cat on a vivid blue background, studio light, high detail, no text, no logo, no watermark",
  theme: { rayon: 26, polices: { titres: "Urbanist", texte: "Inter", import: "family=Urbanist:wght@500;700&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#F1F2F4", texte: "#0D0F14", doux: "#5B6070", accent: "#1662F0", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E6ECF8", ligne: "#DDE2EC", sombre: "#0F4FD6" } },
  nav: [["La clinique", "clinique"], ["Services", "services"], ["Urgences", "urgences"], ["Questions", "faq"]],
  hero: { type: "geant", titre: "Clinique Museau", couleurTitre: "#0D0F14", mots: ["Chiens", "Chats", "NAC"], texte: "Des diagnostics modernes et des soins attentionnés, pour que vos animaux vivent plus longtemps et en bonne santé.", bouton: "Prendre rendez-vous", ancre: "contact", bouton2: "Nos services", photo: "A happy dark spaniel dog and a grey cat lying side by side on a vivid blue background", alt: "Un chien et un chat" },
  sections: [
    { id: "clinique", type: "chiffres", sous: "La clinique", titre: "La technologie au service de vos animaux", chiffres: [["24/7", "urgences"], ["15 ans", "d'expérience"], ["12 500", "animaux soignés"]] },
    { id: "services", type: "cartes", fond: "sombre", sous: "Services", titre: "Nos soins", cartes: [{ tag: "01", titre: "Imagerie", texte: "Radio et échographie sur place." }, { tag: "02", titre: "Chirurgie", texte: "Stérilisation et opérations." }, { tag: "03", titre: "Médecine", texte: "Suivi des maladies chroniques." }, { tag: "04", titre: "Prévention", texte: "Vaccins, puces, bilans." }] },
    { id: "urgences", type: "duo", sous: "Urgences", titre: "Une urgence ? Appelez-nous", texte: "Un vétérinaire répond jour et nuit. Nous vous disons tout de suite s'il faut venir et vous préparons l'arrivée de votre animal.", points: [["Jour et nuit", "Un vétérinaire de garde."], ["Parking", "Devant la clinique."]], photo: "A fluffy white poodle puppy in a green knit sweater, happy, studio", alt: "Un chiot" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Soignez-vous les lapins et les oiseaux ?", "Oui, un vétérinaire est formé aux NAC."], ["Peut-on payer en plusieurs fois ?", "Oui, pour les chirurgies."]] },
  ],
  fin: { titre: "Prenez soin de lui", texte: "Rendez-vous en ligne, ou appelez la clinique." },
});
