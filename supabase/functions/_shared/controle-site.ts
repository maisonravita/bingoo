// Contrôle automatique d'une page publique, SANS IA (13 déc. 2026, simulation du parcours « J'ai déjà un site » :
// le diagnostic sans crédit était un exemple inventé, « Rendre la demande de démo plus visible » pour une boulangerie).
// Ici, chaque constat vient de la vraie page lue (HTML) : rien n'est deviné. Ce qui demande de comprendre le métier
// (concurrents, publicités, textes) reste pour l'analyse complète de Mingoo.

export type Constat = { titre: string; detail: string; action?: string; verification?: string; source?: string; poids: number };
export type Controle = { ok: Constat[]; aCorriger: Constat[]; conversion: Constat[]; nonVerifies: string[]; points: number; resume: string };

const sansBalises = (h: string) => h.replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const attr = (balise: string, nom: string) => (balise.match(new RegExp(`\\b${nom}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i")) ?? [])
  .slice(2).find((x) => x !== undefined) ?? "";
const meta = (html: string, nom: string) => {
  for (const m of html.match(/<meta\b[^>]*>/gi) ?? []) if ([attr(m, "name"), attr(m, "property")].some((x) => x.toLowerCase() === nom)) return attr(m, "content").trim();
  return "";
};

/** Contrôle d'une page : html = la page lue, url = son adresse finale, ms = temps de réponse, octets = taille lue. */
export function controlerSite(html: string, url: string, ms = 0, octets = html.length): Controle {
  const ok: Constat[] = [], aCorriger: Constat[] = [], conversion: Constat[] = [], nonVerifies: string[] = [];
  const bon = (titre: string, detail: string) => ok.push({ titre, detail, source: url, poids: 0 });
  const mal = (poids: number, titre: string, detail: string, action: string, verification: string, versConversion = false) => {
    const c = { titre, detail, action, verification, source: url, poids };
    aCorriger.push(c);
    if (versConversion) conversion.push(c);
  };
  const texte = sansBalises(html), u = new URL(url);
  const liens = (html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) ?? []).map((a) => ({ href: attr(a, "href"), texte: sansBalises(a).toLowerCase() }));
  const titre = sansBalises((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? "");
  const description = meta(html, "description");
  const h1 = (html.match(/<h1\b[\s\S]*?<\/h1>/gi) ?? []).map(sansBalises).filter(Boolean);
  const viewport = meta(html, "viewport");
  const images = html.match(/<img\b[^>]*>/gi) ?? [];
  const sansAlt = images.filter((i) => !/\balt\s*=/i.test(i)).length;
  const tel = liens.some((l) => /^tel:/i.test(l.href)), mail = liens.some((l) => /^mailto:/i.test(l.href));
  const whatsapp = liens.some((l) => /wa\.me|whatsapp/i.test(l.href));
  const formulaire = /<form\b/i.test(html);
  const ACTION = /r[ée]serv|rendez-vous|\brdv\b|devis|command|contact|appel|acheter|panier|essai|d[ée]mo|inscri|book|order|buy|shop/i;
  const boutonAction = liens.some((l) => ACTION.test(l.texte)) || (html.match(/<button\b[\s\S]*?<\/button>/gi) ?? []).some((b) => ACTION.test(sansBalises(b)));
  const mentions = liens.some((l) => /mentions|l[ée]gal|cgv|confidentialit|privacy/i.test(l.texte + " " + l.href));
  const ogImage = meta(html, "og:image");
  const schema = /application\/ld\+json/i.test(html);
  const telTexte = /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/.test(texte);
  // Page affichée par JavaScript (React, Vue, Wix, Webflow…) : le texte n'existe qu'après chargement dans le navigateur.
  // Bingoo! lit le code envoyé par le serveur, sans navigateur : ces points-là ne sont pas jugés (paul.fr, 13 déc.).
  const parJs = texte.length < 600 && (html.match(/<script\b/gi) ?? []).length >= 1;
  const contenu = (nom: string, f: () => void) => { if (parJs) nonVerifies.push(nom); else f(); };

  if (u.protocol === "https:") bon("Adresse sécurisée", "La page s'ouvre en https : le navigateur n'affiche pas « non sécurisé ».");
  else mal(9, "Adresse non sécurisée", "La page s'ouvre en http : beaucoup de navigateurs affichent « non sécurisé ».", "Activer le certificat https chez ton hébergeur et rediriger http vers https.", "Ouvrir le site : un cadenas doit apparaître à côté de l'adresse.");
  if (viewport) bon("Adapté au téléphone", "La page déclare son affichage mobile (balise viewport).");
  else mal(9, "Pas prévu pour le téléphone", "La page ne déclare pas d'affichage mobile : sur téléphone, le texte risque d'être minuscule.", "Ajouter la balise viewport et vérifier la mise en page mobile.", "Ouvrir le site sur ton téléphone sans zoomer.");
  contenu("le bouton d'action", () => { if (boutonAction) bon("Une action visible", "La page propose une action claire (réserver, commander, demander un devis, contacter…).");
  else mal(8, "Aucune action claire", "Aucun lien ni bouton ne dit au visiteur quoi faire (réserver, commander, devis, contact…).", "Ajouter un bouton principal qui dit exactement l'action attendue, dès le haut de la page.", "Sur téléphone, le bouton doit se voir sans faire défiler.", true); });
  contenu("les moyens de contact", () => { if (tel || whatsapp) bon("Joignable en un clic", tel ? "Un numéro cliquable permet d'appeler directement." : "Un lien WhatsApp permet d'écrire directement.");
  else if (telTexte) mal(6, "Numéro non cliquable", "Un numéro est écrit, mais il faut le recopier pour appeler.", "Transformer le numéro en lien d'appel (tel:).", "Sur téléphone, toucher le numéro doit lancer l'appel.", true);
  else if (!mail && !formulaire) mal(7, "Aucun moyen de contact sur la page", "Ni téléphone, ni e-mail, ni formulaire sur la page d'accueil.", "Ajouter au moins un moyen de contact visible : téléphone cliquable, formulaire ou e-mail.", "Un visiteur doit pouvoir te joindre depuis l'accueil.", true); });
  if (formulaire) bon("Un formulaire", "La page contient un formulaire : le visiteur peut laisser une demande sans quitter le site.");
  if (titre.length >= 10 && titre.length <= 70) bon("Titre de page", `« ${titre.slice(0, 70)} » : c'est ce qui s'affiche dans Google.`);
  else mal(5, titre ? "Titre de page trop " + (titre.length < 10 ? "court" : "long") : "Pas de titre de page", titre ? `« ${titre.slice(0, 90)} » (${titre.length} caractères) : Google affiche environ 60 caractères.` : "Google n'a pas de titre à afficher pour cette page.", "Écrire un titre de 30 à 60 caractères : ton métier, ta ville, ton nom.", "Taper le nom du site dans Google et relire le titre affiché.");
  if (description.length >= 50) bon("Description pour Google", "La page a une description : Google peut l'afficher sous le titre.");
  else mal(4, "Pas de description pour Google", "Sans description, Google choisit lui-même un extrait de la page.", "Écrire une description de 120 à 155 caractères : ce que tu fais, pour qui, où.", "Relire l'extrait affiché par Google dans quelques jours.");
  contenu("le titre principal", () => { if (h1.length === 1) bon("Un titre principal", `« ${h1[0].slice(0, 80)} »`);
  else if (!h1.length) mal(4, "Pas de titre principal dans le code", "Aucun titre principal (h1) dans le code de la page : Google et les lecteurs d'écran comprennent moins bien le sujet. S'il apparaît seulement après chargement, Google peut ne pas le voir.", "Mettre la phrase d'accroche en titre principal (h1) dans la page elle-même.", "Il doit y avoir un seul titre principal par page."); });
  contenu("les images", () => { if (images.length && sansAlt > images.length / 2) mal(3, "Images sans description", `${sansAlt} image(s) sur ${images.length} n'ont pas de texte de remplacement.`, "Décrire chaque image utile en quelques mots (attribut alt).", "Relancer ce contrôle : le nombre doit baisser."); });
  if (ms > 4000) mal(6, "Page lente", `La page a mis ${(ms / 1000).toFixed(1)} s à répondre.`, "Alléger les images et vérifier l'hébergement.", "Recharger la page sur téléphone en 4G : moins de 3 s.", true);
  else if (ms > 0) bon("Réponse rapide", `La page a répondu en ${(ms / 1000).toFixed(1)} s.`);
  if (octets > 1_200_000) mal(3, "Page lourde", `La page fait ${(octets / 1e6).toFixed(1)} Mo de code avant même les images.`, "Retirer les extensions et scripts inutiles.", "Relancer ce contrôle.");
  contenu("les mentions légales", () => { if (mentions) bon("Mentions légales", "Un lien vers les mentions légales ou la confidentialité est présent.");
  else mal(5, "Pas de mentions légales visibles", "Aucun lien vers les mentions légales ou la politique de confidentialité sur l'accueil (obligatoires pour un site professionnel en France).", "Ajouter un lien « Mentions légales » en bas de page.", "Le lien doit être visible en bas de chaque page."); });
  if (ogImage) bon("Belle image au partage", "Quand on partage le lien (WhatsApp, Facebook…), une image s'affiche.");
  else mal(2, "Pas d'image au partage", "Partagé sur WhatsApp ou Facebook, le lien s'affiche sans image.", "Ajouter une image de partage (balise og:image).", "Envoyer le lien à toi-même sur WhatsApp.");
  if (schema) bon("Fiche lisible par Google", "La page décrit l'entreprise dans un format que Google comprend (données structurées).");

  aCorriger.sort((a, b) => b.poids - a.poids);
  const points = ok.length + aCorriger.length;
  const resume = (aCorriger.length
    ? `${ok.length} point${ok.length > 1 ? "s" : ""} en ordre sur ${points}. Le plus important à corriger : ${aCorriger[0].titre.toLowerCase()}.`
    : `Les ${points} points contrôlés sont en ordre.`)
    + (nonVerifies.length ? ` Cette page s'affiche par JavaScript : ${nonVerifies.join(", ")} n'ont pas pu être vérifiés sans navigateur.` : "");
  return { ok, aCorriger, conversion, nonVerifies, points, resume };
}
