// Règles sans réseau du contrôle « livrable ou pas » et de la reprise des constructions (tests/faisabilite.mjs).
const texte = (v, n) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "";

export const parIdee = (d) => d?.intent === "idee_personnelle" && texte(d?.idea, 400).length >= 15;
/** Ce qui distingue deux projets d'un même membre (dossiers_projet.reference) : son idée s'il part d'elle, sinon l'entreprise d'inspiration. */
export const refProjet = (d) => { const domaine = texte(d?.inspiration?.domaine, 120).toLowerCase(), idee = texte(d?.idea, 290).toLowerCase(); return parIdee(d) || (!domaine && idee) ? "idee:" + idee : domaine; };
/** Clé stable du projet choisi : le SaaS d'inspiration, sinon l'idée ; null sans projet. */
export function cleProjet(d) {
  // Parti de sa propre idée : c'est elle qu'on vérifie, même si un SaaS du catalogue lui sert d'exemple
  if (parIdee(d)) return "i:" + texte(d.idea, 400).toLowerCase();
  const domaine = texte(d?.inspiration?.domaine, 120).toLowerCase();
  if (domaine) return "d:" + domaine;
  const idee = texte(d?.idea, 400).toLowerCase();
  return idee ? "i:" + idee : null;
}
export const MSG_VERIF_INDISPONIBLE = "Avant de te faire payer, Bingoo vérifie qu'il sait construire ton projet. Cette vérification est indisponible pour le moment : réessaie un peu plus tard. Rien n'a été débité.";
export function refusProjet(v, avantPaiement) {
  return `Bingoo ne sait pas encore livrer une version complète de ${v.nom}${v.raison ? ` : ${v.raison.replace(/[.\s]+$/, "")}` : ""}. Choisis une autre opportunité : ${avantPaiement ? "rien n'a été débité" : "rien n'a été décompté de ton mois"}.`;
}

export const NIVEAUX = ["constructible", "adaptable", "non_constructible"];
/** Réponse de l'IA contrôlée. Une version adaptable sans description de ce qui sera livré n'est pas vendable : non constructible. */
export function lireVerdict(r) {
  if (!r || !NIVEAUX.includes(r.niveau)) return null;
  const raison = r.niveau === "constructible" ? "" : texte(r.raison, 200), adaptation = r.niveau === "adaptable" ? texte(r.adaptation, 300) : "";
  if (r.niveau === "adaptable" && adaptation.length < 20) return { niveau: "non_constructible", raison, adaptation: "" };
  return { niveau: r.niveau, raison, adaptation };
}
export const texteAdaptation = (v) => `${v.nom === "ton idée" ? "Bingoo ne sait pas encore tout faire dans ton idée" : `Bingoo ne reproduit pas tout ${v.nom}`}${v.raison ? ` (${v.raison.replace(/[.\s]+$/, "")})` : ""}. Il te livrera une version simplifiée et originale : ${v.adaptation}`;

export const REPRISES_MAX = 2;
/** Reprise d'une construction en échec : automatique 2 fois, puis seulement si l'administrateur la demande. */
export function decisionReprise({ reprises = 0, demandee = false, alerte = false }) {
  if (demandee) return "reprendre";
  if (reprises < REPRISES_MAX) return "reprendre";
  return alerte ? "attendre" : "alerter";
}
/** Conversation prête à repartir : jamais d'outil sans réponse, et une consigne qui dit quoi finir. */
export function messagesReprise(messages, erreur) {
  const m = Array.isArray(messages) ? [...messages] : [];
  const d = m[m.length - 1];
  const outilsEnAttente = d?.role === "assistant" && Array.isArray(d.content) && d.content.some((x) => x?.type === "tool_use");
  if (outilsEnAttente) return m; // les outils du dernier tour sont rejoués d'abord
  const consigne = `La construction s'est arrêtée${erreur ? ` : ${String(erreur).slice(0, 400)}` : ""}. Reprends là où tu en es, sans recréer le SaaS : voir_saas te dit ce qui manque ou ne marche pas. Termine tous les écrans et toutes les pages, utiles et soignés, fidèles au dossier.`;
  if (d?.role === "user") {
    const contenu = Array.isArray(d.content) ? d.content : [{ type: "text", text: String(d.content ?? "") }];
    m[m.length - 1] = { role: "user", content: [...contenu, { type: "text", text: consigne }] };
  } else m.push({ role: "user", content: consigne });
  return m;
}
