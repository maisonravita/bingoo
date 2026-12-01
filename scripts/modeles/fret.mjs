// Modèle « Fret » : transport et logistique, d'après une maquette de Jean (rouge vif, camion en grand, services en grille).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Fret", slug: "fret", metier: "Transport, logistique, transitaire", style: "Blanc et rouge", marque: "FRET", bouton: "Demander un tarif", email: "contact@fret-logistique.fr",
  photo: "logistics photography, red trucks, warehouse, clean white background, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 14, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600&family=Inter:wght@400;500", graisseTitre: 500 }, couleurs: { fond: "#FFFFFF", texte: "#111111", doux: "#5F5F5F", accent: "#E2231A", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F3F3F3", ligne: "#E5E5E5", sombre: "#111111" } },
  nav: [["Services", "services"], ["Réseau", "reseau"], ["Suivi", "suivi"], ["Questions", "faq"]],
  hero: { type: "split", titre: "Votre marchandise. Notre mission.", texte: "Transport routier, ferroviaire, aérien et maritime, avec un suivi en temps réel de chaque envoi.", bouton: "Demander un tarif", ancre: "contact", bouton2: "Suivre un envoi", photo: "A shiny red semi truck with trailer on a white background, three-quarter view", alt: "Un camion rouge" },
  sections: [
    { id: "services", type: "cartes", fond: "doux", sous: "Services", titre: "Tous les modes de transport", cartes: [{ titre: "Route", texte: "Lots complets et groupage." }, { titre: "Rail", texte: "Moins de CO2 sur les longues distances." }, { titre: "Air", texte: "Pour les envois urgents." }, { titre: "Mer", texte: "Conteneurs dans le monde entier." }] },
    { id: "reseau", type: "chiffres", sous: "Réseau", titre: "Un réseau qui livre partout", chiffres: [["120", "agences dans le monde"], ["99,2 %", "de livraisons à l'heure"], ["12 M", "colis par an"], ["365 j", "d'activité"]] },
    { id: "suivi", type: "duo", fond: "doux", sous: "Suivi", titre: "Vos envois, en temps réel", texte: "Un espace client pour réserver, suivre et télécharger vos documents de transport, et un interlocuteur dédié joignable par téléphone.", points: [["Espace client", "Suivi et documents en ligne."], ["Douane", "Nous nous occupons des formalités."]], photo: "An aerial view of a warehouse loading dock with red trucks lined up, stylized clean", alt: "Un entrepôt logistique" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Travaillez-vous avec les petites entreprises ?", "Oui, dès une palette."], ["Combien coûte un transport ?", "Demandez un tarif : réponse dans la journée."]] },
  ],
  fin: { titre: "Un envoi à organiser ?", texte: "Recevez un tarif dans la journée." },
});
