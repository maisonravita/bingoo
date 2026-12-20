// Contenu organique, étape par étape (« Tes 10 premiers clients »). Chaque étape tient en une idée, avec un exemple à dire ou à faire.
// L'exemple de vidéo virale n'est pas hébergé par Bingoo : on l'intègre depuis sa plateforme d'origine (lecteur officiel) avec le lien vers l'original.
// `t` : moment de la vidéo d'exemple qui illustre l'étape (texte affiché, ex. "0:02"), null si non renseigné.
export const EXEMPLE_ORGANIQUE = null; // ex. { url: "https://www.tiktok.com/@compte/video/123…", auteur: "@compte", vues: "2,4 M de vues" }

// Lecteur officiel de la plateforme d'origine (la vidéo reste hébergée chez elle).
export function lecteurOrigine(url) {
  if (!url) return null;
  let m = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  if (m) return { plateforme: "TikTok", src: `https://www.tiktok.com/embed/v2/${m[1]}` };
  m = url.match(/youtube\.com\/shorts\/([\w-]{6,})/) || url.match(/youtu\.be\/([\w-]{6,})/);
  if (m) return { plateforme: "YouTube", src: `https://www.youtube.com/embed/${m[1]}` };
  m = url.match(/instagram\.com\/(?:reel|p)\/([\w-]+)/);
  if (m) return { plateforme: "Instagram", src: `https://www.instagram.com/reel/${m[1]}/embed` };
  return { plateforme: "la plateforme d'origine", src: null };
}
export const ETAPES_ORGANIQUE = [
  { titre: "Trouve ton angle", texte: "Pars d'un problème que ta clientèle vit chaque semaine.", exemple: "« Tu passes 2 heures par semaine à relancer tes clients ? »", t: null },
  { titre: "Accroche en 2 secondes", texte: "Dis le problème dès la première phrase, en regardant la caméra.", exemple: "« Arrête de relancer tes clients à la main. »", t: null },
  { titre: "Montre la solution", texte: "Montre ton SaaS qui règle le problème, en capture d'écran, en moins de 20 secondes.", exemple: "« Je clique ici… et la relance part toute seule. »", t: null },
  { titre: "Termine par une action", texte: "Dis exactement quoi faire ensuite.", exemple: "« Lien dans ma bio : 14 jours d'essai gratuit. »", t: null },
  { titre: "Publie partout", texte: "Publie la même vidéo sur TikTok, Instagram Reels et YouTube Shorts.", exemple: "Sans le logo d'une autre plateforme : télécharge la vidéo d'origine, pas celle de TikTok.", t: null },
  { titre: "3 vidéos par jour", texte: "Recommence 3 fois par jour, pendant 30 jours, sans t'arrêter.", exemple: "Matin : le problème. Midi : une démo. Soir : les coulisses.", t: null },
  { titre: "Garde ce qui marche", texte: "Après 30 jours, regarde tes 3 vidéos les plus vues.", exemple: "Refais le même angle, avec une autre accroche, 10 fois de suite.", t: null },
];
export const IDEES_ORGANIQUE = [
  "Le problème, puis ton SaaS qui le règle en 15 secondes",
  "Démo d'une seule fonction, du clic au résultat",
  "Avant / après : sans ton SaaS, puis avec",
  "Réponse en vidéo à une question ou un commentaire",
  "Les coulisses : tu construis ton SaaS, tes chiffres, tes premiers clients",
  "Une erreur fréquente de ta clientèle et comment l'éviter",
];
