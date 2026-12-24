// Ouverture progressive (23 déc. 2026) : qui peut construire, et l'arrêt d'urgence. Réglé dans l'administration, sans redéployer.
// app_secrets « build_acces » : ouvert (défaut) | beta (liste « build_beta ») | pause (plus rien ne démarre ni n'avance, rien n'est perdu)
export const MSG_PAUSE = "Les constructions sont en pause le temps d'une vérification. Ton projet est conservé et reprendra tout seul.";
export const MSG_BETA = "Bingoo ouvre la construction à quelques membres à la fois. Ta place n'est pas encore ouverte : rien ne t'a été facturé.";
const propre = (e) => String(e ?? "").trim().toLowerCase();
export const emailsDe = (texte) => [...new Set(String(texte ?? "").split(/[\s,;]+/).map(propre).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
/** ok : peut construire. neuf : avec le nouveau moteur. achat : peut acheter Premium. abonne : son offre en cours comprend déjà la construction, la bêta ne la lui retire pas. Une valeur inconnue ferme au lieu d'ouvrir. */
export function decisionAcces({ mode, liste, emails = [], correction = false, abonne = false }) {
  const m = propre(mode) || "ouvert";
  if (m === "ouvert") return { ok: true, neuf: !!propre(mode), achat: true, message: null }; // sans réglage : comme avant ; « Ouvrir à tous » : le nouveau moteur pour tous
  if (m !== "beta") return { ok: false, neuf: false, achat: false, message: MSG_PAUSE };
  const invite = emails.map(propre).some((e) => emailsDe(liste).includes(e));
  return invite ? { ok: true, neuf: true, achat: true, message: null } : { ok: correction || abonne, neuf: false, achat: false, message: correction || abonne ? null : MSG_BETA }; // corriger un SaaS déjà livré reste possible
}

// File d'attente (24 déc. 2026) : assez de constructions à la fois pour aller vite, jamais plus que la charge et le budget n'en supportent
export const SIMULTANEES = 2;
/** Qui avance, qui attend. Une construction commencée garde sa place ; une construction en pause longue (IA indisponible) la rend. */
export function filePrete(jobs, max = SIMULTANEES, maintenant = Date.now()) {
  const verrou = (j) => j.verrou ? Date.parse(j.verrou) : 0, enCours = (j) => !!j.app_id || Number(j.tours) > 0 || verrou(j) > maintenant;
  const presents = (jobs ?? []).filter((j) => verrou(j) <= maintenant + 4 * 60e3).sort((a, b) => enCours(b) - enCours(a) || Date.parse(a.cree) - Date.parse(b.cree));
  return { actives: presents.slice(0, max), attente: presents.slice(max).map((j, i) => ({ id: j.id, avant: i + max, etape: j.etape })) };
}
export const texteFile = (avant) => `En file d'attente : ${avant} construction${avant > 1 ? "s" : ""} avant la tienne`;
/** Les trois vidéos de lancement d'un nouveau client : 3 × 20 s à 0,05 $ la seconde (HeyGen, 24 déc. 2026), avec une marge pour les voix lentes. */
export const VIDEOS_CLIENT_USD = 3.6;
/** Combien de nouvelles constructions peuvent encore être vendues, au prix maximal chacune. solde null : aucun crédit déclaré, on ne vend pas. */
export const placesPremium = ({ solde, jour, besoin, attente }) => solde == null || !(besoin > 0) ? 0 : Math.max(0, Math.floor((Math.min(solde, jour) + 1e-6) / besoin) - attente);
