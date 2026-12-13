// Registre des connecteurs (lot C6) : une seule liste de ce que Mingoo sait faire avec chaque service, et de ce qui bloque.
// L'état « connecté » vient de l'espace (workspaces.integrations, connexions sortantes) ; le registre ne contient aucune clé.
// Règle : un service n'est « disponible » qu'une fois son code en place et testé ; sinon « bientôt », avec la raison réelle.

export type Statut = "disponible" | "bientot";
export type Connecteur = { id: string; nom: string; categorie: string; statut: Statut; mingoo: string; blocage?: string };

export const CONNECTEURS: Connecteur[] = [
  { id: "gmail", nom: "Gmail", categorie: "E-mail", statut: "disponible", mingoo: "Envoie depuis ta boîte les demandes de devis que tu as validées." , blocage: "Google peut demander la vérification de l'application au-delà d'un petit nombre d'utilisateurs (demande à déposer)." },
  { id: "outlook", nom: "Outlook", categorie: "E-mail", statut: "disponible", mingoo: "Envoie depuis ta boîte les demandes de devis que tu as validées." },
  { id: "smtp", nom: "Autre boîte mail (SMTP)", categorie: "E-mail", statut: "disponible", mingoo: "Envoie depuis ta boîte les demandes de devis que tu as validées." },
  { id: "webhook", nom: "Zapier, Make, n8n ou ton serveur", categorie: "Automatisation", statut: "disponible", mingoo: "Prévient ton outil à chaque demande reçue ou fiche modifiée dans tes projets." },
  { id: "slack", nom: "Slack, Google Chat, Teams", categorie: "Messagerie d'équipe", statut: "disponible", mingoo: "Poste un message à chaque événement de tes projets." },
  { id: "airtable", nom: "Airtable", categorie: "Données", statut: "disponible", mingoo: "Ajoute une ligne à chaque demande reçue." },
  { id: "meta_ads_library", nom: "Bibliothèque publicitaire Meta", categorie: "Publicité", statut: "bientot", mingoo: "Analyse les publicités de tes concurrents (dates exactes, portée).", blocage: "Clé d'accès Meta à obtenir (vérification d'identité)." },
  { id: "meta_ads", nom: "Meta Ads (Facebook, Instagram)", categorie: "Publicité", statut: "bientot", mingoo: "Lancer et piloter tes campagnes dans ton budget.", blocage: "Revue de l'application et vérification d'entreprise par Meta." },
  { id: "google_ads", nom: "Google Ads", categorie: "Publicité", statut: "bientot", mingoo: "Lancer et piloter tes campagnes.", blocage: "Accès de base à l'API Google Ads à obtenir." },
  { id: "tiktok", nom: "TikTok", categorie: "Publicité", statut: "bientot", mingoo: "Étudier les publicités du marché européen.", blocage: "Candidature à la Commercial Content API de TikTok." },
  { id: "whatsapp", nom: "WhatsApp Business", categorie: "Messagerie", statut: "bientot", mingoo: "Répondre à tes clients qui t'écrivent.", blocage: "Compte WhatsApp Business validé, modèles de messages approuvés ; un premier message exige l'accord du destinataire." },
  { id: "instagram", nom: "Instagram et Facebook (publications)", categorie: "Réseaux sociaux", statut: "bientot", mingoo: "Programmer tes publications.", blocage: "Revue de l'application par Meta." },
  { id: "linkedin", nom: "LinkedIn", categorie: "Réseaux sociaux", statut: "bientot", mingoo: "Publier sur ta page.", blocage: "Accès partenaire LinkedIn." },
  { id: "shopify", nom: "Shopify", categorie: "Boutique", statut: "bientot", mingoo: "Lire tes ventes et tes stocks pour le suivi de ton activité.", blocage: "Application Shopify à créer et faire valider." },
  { id: "google_analytics", nom: "Google Analytics et Search Console", categorie: "Mesure", statut: "bientot", mingoo: "Mesurer les visites et le référencement de ton site.", blocage: "Vérification de l'application par Google." },
];

type Ws = { integrations?: { mailbox?: { ok?: boolean; email?: string; provider?: string; via?: string } | null } | null };
/** État de chaque connecteur pour un espace : disponible et connecté, disponible à connecter, ou bientôt (avec la raison). */
export function etatConnecteurs(ws: Ws, connexions: { url: string }[] = []) {
  const box = ws.integrations?.mailbox;
  const fournisseur = box?.via === "oauth" ? (box.provider === "google" ? "gmail" : box.provider === "microsoft" ? "outlook" : null) : box ? "smtp" : null;
  const urls = connexions.map((c) => c.url);
  const estChat = (u: string) => /hooks\.slack\.com|chat\.googleapis\.com|webhook\.office\.com/.test(u);
  return CONNECTEURS.map((c) => {
    let connecte = false, detail: string | null = null;
    if (c.id === fournisseur) { connecte = !!box?.ok; detail = box?.ok ? box.email ?? null : "Déconnecté : reconnecte ta boîte"; }
    if (c.id === "slack") connecte = urls.some(estChat);
    if (c.id === "webhook") connecte = urls.some((u) => !estChat(u) && !/airtable/.test(u));
    return { ...c, connecte, detail };
  });
}

/** Une boîte d'envoi utilisable pour les demandes de devis ? (sinon : le message à afficher) */
export function boitePrete(ws: Ws): true | string {
  const box = ws.integrations?.mailbox;
  if (!box) return "Connecte ta boîte Gmail ou Outlook dans Intégrations : les demandes partent de ton adresse, pas de celle de Bingoo!.";
  if (!box.ok) return "Ta boîte mail est déconnectée : reconnecte-la dans Intégrations.";
  return true;
}

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;
/** Message prêt à partir pour une demande validée. RangeError = envoi refusé (message affichable). */
export function messageDemande(d: { statut: string; contact: string | null; objet: string; message: string }, signature: string) {
  if (d.statut === "envoyee") throw new RangeError("Cette demande est déjà partie.");
  if (d.statut !== "validee") throw new RangeError("Valide d'abord la demande : rien ne part sans ton accord.");
  const to = String(d.contact ?? "").trim();
  if (!EMAIL.test(to)) throw new RangeError("Ce contact n'a pas d'adresse e-mail publique : passe par son formulaire ou son téléphone, le message est prêt à copier.");
  return { to, subject: d.objet.trim().slice(0, 200), text: `${d.message.trim()}\n\n${signature.trim()}` };
}
