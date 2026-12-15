// Modèle « Écarlate » : studio photo de mode, d'après la maquette « Lume Studio » (titre géant rouge, portfolio en mosaïque).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Écarlate", slug: "ecarlate", metier: "Studio photo mode et portrait", style: "Rouge vif sur blanc", marque: "©ÉCARLATE", bouton: "Réserver une séance", email: "studio@ecarlate.fr",
  photo: "fashion editorial photography, black and white with touches of red, studio light, high detail, no text, no logo, no watermark",
  theme: { rayon: 0, polices: { titres: "Archivo", texte: "Nunito Sans", import: "family=Archivo:wght@500;700;800&family=Nunito+Sans:wght@400;600", graisseTitre: 700 }, couleurs: { fond: "#F7F6F4", texte: "#111111", doux: "#5F5F5F", accent: "#E0301E", carte: "#FFFFFF", doux2: "#EFEDEA", ligne: "#E2DFDA", sombre: "#141313" } },
  nav: [["Accueil", "hero"], ["Portfolio", "portfolio"], ["Services", "services"], ["Contact", "contact"]],
  hero: { type: "geant", titre: "ÉCARLATE", couleurTitre: "#E0301E", mots: ["[Portrait]", "[Mode]", "[Studio]"], texte: "Un studio photo pour les marques et les personnes qui veulent des images qui ont du caractère.", bouton: "Voir le portfolio", ancre: "portfolio", photo: "A woman in a black tailored suit sitting on the floor of a white studio, black and white, editorial pose", alt: "Portrait de mode en studio" },
  sections: [
    { id: "bandeau", type: "bandeau", mots: ["Casser les codes", "Portrait", "Mode", "Campagnes"] },
    { id: "portfolio", type: "galerie", sous: "[Portfolio]", titre: "Nos dernières images", centre: true, photos: ["A model walking in a black suit, black and white studio photo", "Close portrait of a woman with a red light across her face", "Black leather shoes and a white bag on a studio floor, still life", "A man in a black turtleneck in profile, high contrast", "Pearls and black fabric, close-up still life"] },
    { id: "services", type: "cartes", sous: "[Services]", titre: "Pour les femmes, les marques et les créateurs", colonnes: 3, ratio: "4 / 3", format: "landscape_4_3", cartes: [{ titre: "Portrait", texte: "Une séance guidée, retouches comprises.", prix: "dès 190 €", photo: "A woman laughing during a studio portrait session, soft black and white" }, { titre: "Campagne de marque", texte: "Direction artistique, shooting et images prêtes à publier.", prix: "sur devis", photo: "Clothing on a rail in a photo studio with lights" }, { titre: "Lookbook", texte: "Vos collections photographiées comme en magazine.", prix: "dès 650 €", photo: "A model in a red coat against a white background" }] },
  ],
  fin: { titre: "Une idée d'image ? Parlons-en.", texte: "Décrivez votre projet, nous revenons vers vous sous 48 h avec une proposition." },
});
