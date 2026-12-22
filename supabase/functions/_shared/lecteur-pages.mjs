// Attente du lecteur de pages : on le lance tout de suite, on l'attend 12 minutes, puis on construit sans lui. Jamais de projet bloqué.
export const ATTENTE_MAX = 12 * 60e3, RELANCE = 6 * 60e3;
export function decisionLecteur({ demande, dernier, maintenant }) {
  const d = Date.parse(demande ?? "") || maintenant, l = Date.parse(dernier ?? "") || 0;
  const lancePourLui = l >= d; // un lecteur est parti après sa demande
  if (lancePourLui && maintenant - d > ATTENTE_MAX && maintenant - l > RELANCE) return "abandonner";
  if (!lancePourLui || maintenant - l > RELANCE) return "lancer";
  return "attendre";
}
/** Refus du service d'avatar faute de crédit (et non une vidéo ratée). */
export const sansCreditAvatar = (e) => /balance|insufficient|credit|payment|402/i.test(String(e ?? ""));

/** Présentateur HeyGen choisi avant le paiement, ou null si le membre a laissé Bingoo choisir. */
export function presentateurDe(profil) {
  const id = profil?.onboarding_v1?.avatarUgc?.id;
  return typeof id === "string" && /^groupe:[a-z0-9]{6,64}$/i.test(id) ? id : null;
}
