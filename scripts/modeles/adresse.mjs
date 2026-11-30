// Modèle « Adresse » : agence immobilière, d'après la maquette « real estate » (photo arrondie, recherche de biens, biens en cartes).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Adresse", slug: "adresse", metier: "Agence immobilière", style: "Pierre et ciel clair", marque: "Adresse", bouton: "Estimer mon bien", email: "contact@adresse-immo.fr",
  photo: "real estate photography, bright daylight, modern homes, high detail, no text, no logo, no watermark, no people",
  theme: { rayon: 24, polices: { titres: "Plus Jakarta Sans", texte: "Plus Jakarta Sans", import: "family=Plus+Jakarta+Sans:wght@400;500;600;700", graisseTitre: 600 }, couleurs: { fond: "#F6F6F3", texte: "#151A17", doux: "#626A64", accent: "#1F4D3A", carte: "#FFFFFF", doux2: "#ECEEE8", ligne: "#E1E4DD", sombre: "#151A17" } },
  nav: [["Acheter", "biens"], ["Vendre", "vendre"], ["L'agence", "chiffres"], ["Questions", "faq"]],
  hero: { type: "carte", sur: "Agence immobilière locale", titre: "Trouvez la maison qui vous ressemble", texte: "Achat, vente et estimation : une équipe qui connaît chaque rue du quartier.", bouton: "Voir les biens", ancre: "biens", bouton2: "Estimer mon bien", pastille: ["128 biens vendus", "cette année, en moyenne en 54 jours"], photo: "A modern white house with large windows and a lawn under a clear blue sky", alt: "Une maison contemporaine" },
  sections: [
    { id: "biens", type: "cartes", sous: "À vendre", titre: "Nos biens du moment", colonnes: 3, ratio: "4 / 3", format: "landscape_4_3", cartes: [{ tag: "Nouveau", titre: "Maison familiale · 5 pièces", texte: "142 m² · jardin 600 m² · 4 chambres", prix: "485 000 €", photo: "A bright family house with a garden and a terrace" }, { titre: "Appartement lumineux · 3 pièces", texte: "68 m² · balcon · 3e étage avec ascenseur", prix: "312 000 €", photo: "A bright apartment living room with large windows and wooden floor" }, { titre: "Villa avec piscine · 6 pièces", texte: "210 m² · piscine · vue dégagée", prix: "890 000 €", photo: "A contemporary villa with a swimming pool at sunset" }] },
    { id: "vendre", type: "etapes", fond: "doux", sous: "Vendre", titre: "Vendre sereinement, en trois temps", etapes: [["Estimation offerte", "Un prix juste, basé sur les ventes récentes du quartier."], ["Mise en valeur", "Photos professionnelles, visite virtuelle et diffusion large."], ["Jusqu'à la signature", "Visites, négociation et suivi chez le notaire."]] },
    { id: "chiffres", type: "chiffres", sous: "L'agence", titre: "Une équipe d'ici", chiffres: [["18", "ans dans le quartier"], ["128", "ventes cette année"], ["54 j", "délai moyen de vente"], ["4,9/5", "avis clients"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Vos questions", questions: [["L'estimation est-elle vraiment gratuite ?", "Oui, sans engagement, chez vous ou en agence."], ["Quels sont vos honoraires ?", "Ils sont affichés en agence et sur chaque annonce."]] },
  ],
  fin: { titre: "Combien vaut votre bien ?", texte: "Demandez une estimation : un conseiller vous rappelle sous 24 h." },
});
