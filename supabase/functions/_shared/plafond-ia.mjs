// Protection globale des dépenses IA : la règle, sans accès réseau (testée dans tests/plafond-ia.mjs).
// Réglage : app_secrets « ia_plafond_jour » (euros par jour, minuit UTC à minuit UTC), modifiable sans redéploiement.
//   0          → toute l'IA est en pause
//   vide/faux  → 5 € (jamais « sans limite » par accident)
export const PLAFOND_DEFAUT = 5;
export const PART_TACHES_DE_FOND = 0.7; // les tâches de fond s'arrêtent avant, pour laisser la place aux membres
export const PART_ALERTE = 0.8;

export function lirePlafond(valeur) {
  if (valeur === null || valeur === undefined || String(valeur).trim() === "") return PLAFOND_DEFAUT;
  const n = Number(String(valeur).trim().replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : PLAFOND_DEFAUT;
}

/** { bloque, alerte: null | "80" | "stop" } */
export function decisionPlafond({ depense, plafond, live }) {
  if (!Number.isFinite(depense)) return { bloque: true, alerte: null }; // compteur illisible : on ne dépense pas à l'aveugle
  if (depense >= plafond) return { bloque: true, alerte: "stop" };
  const alerte = depense >= plafond * PART_ALERTE ? "80" : null;
  return { bloque: !live && depense >= plafond * PART_TACHES_DE_FOND, alerte };
}

/** L'alerte du jour a-t-elle déjà été envoyée ? (une par niveau et par jour UTC) */
export const dejaAlerte = (envoyeeLe, maintenant) => !!envoyeeLe && String(envoyeeLe).slice(0, 10) === String(maintenant).slice(0, 10);

/** Une pause de l'IA (plafond du jour, crédit vide, IA coupée) : on attend, ce n'est pas un échec du projet. */
export const MSG_PLAFOND_IA = "Pause de sécurité : le budget IA du jour de Bingoo! est atteint. Ton projet est conservé et reprend tout seul après minuit (heure UTC).";
/** Anthropic refuse parce que le compte ne peut plus payer : solde vide, limite de dépenses fixée dans la Console (400), ou plafond du palier (429). */
export const compteBloque = (msg) => /credit balance|reached your (?:specified )?(?:workspace )?API usage limits|enforced_spend_limit/i.test(String(msg ?? ""));
export const estPauseIA = (msg) => compteBloque(msg) || /pause de sécurité|est en pause quelques instants|credit balance|crédit ou le quota IA|insufficient credit|insufficient_quota|billing|authentication|x-api-key|ANTHROPIC_API_KEY manquante|Plafonds IA indisponibles/i.test(String(msg ?? ""));
