// Modèle « Soie » (1er déc. 2026) : salon de coiffure haut de gamme, d'après la maquette « Salonix » de Jean (photo arrondie
// dans la page, tons bronze, grand titre, carte de la prestation la plus demandée). Textes originaux, aucune marque reprise.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Soie", slug: "soie", metier: "Salon de coiffure haut de gamme", style: "Bronze et lumière", marque: "SOIE", bouton: "Prendre rendez-vous", email: "bonjour@soie-salon.fr",
  photo: "luxury hair salon photography, warm bronze and beige tones, soft light, high detail, no text, no logo, no watermark",
  theme: { rayon: 22, logoMaj: true, polices: { titres: "Manrope", texte: "Manrope", import: "family=Manrope:wght@400;500;600;700;800", graisseTitre: 700 }, couleurs: { fond: "#F5EFE8", texte: "#2A211B", doux: "#7A6B60", accent: "#2A211B", surAccent: "#fff", carte: "#FFFFFF", doux2: "#EDE3D8", ligne: "#E3D7CA", sombre: "#2A211B" } },
  nav: [["Accueil", "hero"], ["Prestations", "prestations"], ["Le salon", "salon"], ["Tarifs", "tarifs"]],
  hero: { type: "carte", sur: "#01 · Salon de coiffure", titre: "SOIE", texte: "Des coupes et des couleurs pensées pour votre texture de cheveux, votre style et le temps que vous voulez y passer le matin.", bouton: "Voir les prestations", ancre: "prestations", bouton2: "Nous appeler", pastille: ["Brushing soyeux", "La prestation la plus demandée · dès 45 €"], photo: "A woman with an elegant bun seen in profile sitting in a beige salon chair in a minimalist warm-lit hair salon, beige marble walls", alt: "Une cliente dans un fauteuil de salon de coiffure" },
  sections: [
    { id: "prestations", type: "cartes", sous: "Prestations", titre: "Ce que nous faisons de mieux", cartes: [
      { titre: "Coupe et coiffage", texte: "Diagnostic, shampoing soin, coupe et coiffage sur mesure.", prix: "dès 55 €", photo: "Close-up of a hairdresser cutting long brown hair with scissors, warm light" },
      { titre: "Couleur et balayage", texte: "Des reflets naturels, pensés avec vous et pour votre teint.", prix: "dès 85 €", photo: "Long wavy hair with natural caramel balayage seen from behind, warm salon light" },
      { titre: "Soins profonds", texte: "Rituels nourrissants pour des cheveux souples et brillants.", prix: "dès 35 €", photo: "Hands massaging a hair mask into long hair at a salon wash basin" },
      { titre: "Coiffure d'événement", texte: "Chignons et ondulations pour vos grands jours.", prix: "dès 70 €", photo: "An elegant low bridal bun with small pearl pins seen from behind" } ] },
    { id: "salon", type: "duo", fond: "doux", sous: "Le salon", titre: "Un lieu calme, rien que pour vous", texte: "Ici, pas de musique trop forte ni de rendez-vous qui s'enchaînent : nous prenons le temps de vous écouter, de vous conseiller et de vous montrer comment refaire votre coiffure chez vous.", points: [["Conseil personnalisé", "Un vrai diagnostic avant chaque prestation."], ["Produits choisis", "Des soins doux, adaptés à chaque type de cheveux."], ["Sur rendez-vous", "Pour ne jamais vous faire attendre."]], photo: "A calm minimalist hair salon interior with two beige chairs, round mirrors and dried flowers, warm light", alt: "L'intérieur du salon" },
    { id: "tarifs", type: "liste", sous: "Tarifs", titre: "Nos prix, sans surprise", lignes: [["Coupe femme", "Shampoing, coupe, coiffage", "55 €"], ["Coupe homme", "Shampoing, coupe, finitions", "32 €"], ["Brushing", "Cheveux courts à longs", "dès 45 €"], ["Couleur", "Racines ou complète", "dès 65 €"], ["Balayage", "Avec patine", "dès 110 €"], ["Soin profond", "Masque et massage", "35 €"]] },
  ],
  fin: { titre: "Votre prochaine coupe commence ici", texte: "Réservez votre rendez-vous : nous vous confirmons le créneau dans la journée.", bouton: "Prendre rendez-vous" },
});
