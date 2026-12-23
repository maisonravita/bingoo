// Ouverture progressive (23 déc. 2026) : qui peut construire, et l'arrêt d'urgence. Réglé dans l'administration, sans redéployer.
// app_secrets « build_acces » : ouvert (défaut) | beta (liste « build_beta ») | pause (plus rien ne démarre ni n'avance, rien n'est perdu)
export const MSG_PAUSE = "Les constructions sont en pause le temps d'une vérification. Ton projet est conservé et reprendra tout seul.";
export const MSG_BETA = "Bingoo ouvre la construction à quelques membres à la fois. Ta place n'est pas encore ouverte : rien ne t'a été facturé.";
const propre = (e) => String(e ?? "").trim().toLowerCase();
export const emailsDe = (texte) => [...new Set(String(texte ?? "").split(/[\s,;]+/).map(propre).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
/** ok : peut construire. neuf : avec le nouveau moteur. Une valeur inconnue ferme au lieu d'ouvrir. */
export function decisionAcces({ mode, liste, emails = [], correction = false }) {
  const m = propre(mode) || "ouvert";
  if (m === "ouvert") return { ok: true, neuf: !!propre(mode), message: null }; // sans réglage : comme avant ; « Ouvrir à tous » : le nouveau moteur pour tous
  if (m !== "beta") return { ok: false, neuf: false, message: MSG_PAUSE };
  const invite = emails.map(propre).some((e) => emailsDe(liste).includes(e));
  return invite ? { ok: true, neuf: true, message: null } : { ok: correction, neuf: false, message: correction ? null : MSG_BETA }; // corriger un SaaS déjà livré reste possible
}
