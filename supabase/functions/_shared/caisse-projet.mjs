// Caisse d'un projet (23 déc. 2026) : avant CHAQUE requête à l'IA, son prix maximal est réservé en base, sous verrou. Rien ne part si la réserve
// ne tient pas dans le plafond : deux appels parallèles ne peuvent donc pas dépasser ensemble. Après la réponse, la réserve devient le prix réel ;
// si la tâche est tuée ou si le réseau coupe, elle reste comptée au maximum. SQL : migration 20261223090000_cout_par_projet.
export const PLAFOND_PROJET = 1.5; // € par projet, réglable : app_secrets « build_plafond_eur »
export const RESERVE_REVUE = 0.12; // gardé jusqu'à la fin pour la revue visuelle, dont le prix maximal est de 0,11 €
export const MSG_PLAFOND_PROJET = "Le plafond de dépense de ce projet est atteint.";
const SIGNES_PAR_JETON = 2.5; // prudent : le français et le code font plutôt 3 à 4 signes par jeton
const JETONS_IMAGE = 5000, JETONS_RECHERCHE = 8000;

/** Le plus que cette requête puisse coûter, en euros. prix(model, usage) : le même calcul que la dépense réelle (aiCost). */
export function coutMaximal(corps, prix) {
  let images = 0;
  const texte = JSON.stringify(corps, (k, v) => { if (v?.type === "image") { images++; return ""; } return v; });
  const recherches = (corps.tools ?? []).reduce((t, x) => t + (/^web_/.test(x?.type ?? "") || x?.name === "web_search" ? Number(x.max_uses ?? 8) : 0), 0);
  return prix(String(corps.model), { cache_creation_input_tokens: Math.ceil(texte.length / SIGNES_PAR_JETON), input_tokens: images * JETONS_IMAGE + recherches * JETONS_RECHERCHE, output_tokens: Number(corps.max_tokens) || 0, server_tool_use: { web_search_requests: recherches } });
}

/** rpc(nom, arguments) → { data, error }. refuser(statut, message) construit l'erreur du serveur. */
export function ouvrirCaisse({ rpc, prix, refuser }) {
  return {
    /** Réserve ; rend l'identifiant de la réserve, ou null si l'appel n'appartient à aucun projet. */
    async engager(corps, ws, contexte) {
      if (!contexte?.projet) return null;
      const plafond = contexte.plafond == null ? null : contexte.phase === "revue" ? contexte.plafond : contexte.plafond - RESERVE_REVUE;
      const { data, error } = await rpc("ia_reserver", { p_ws: ws ?? null, p_projet: contexte.projet, p_montant: coutMaximal(corps, prix), p_plafond: plafond, p_phase: contexte.phase ?? null, p_cible: contexte.cible ?? null }).then((r) => r, (e) => ({ error: e }));
      // Migration pas encore passée : les chemins d'avant continuent, une construction plafonnée ne part jamais sans compteur
      if (error) { if (["PGRST202", "42883"].includes(error.code) && !contexte.strict) return null; throw refuser(503, "Le compteur de dépenses est indisponible : rien n'est lancé."); }
      if (!data) throw refuser(402, MSG_PLAFOND_PROJET);
      return data;
    },
    /** Remplace la réserve par le prix réel. En cas d'échec, la réserve reste au maximum : on se trompe toujours du bon côté. */
    async regler(id, cout, coupe = false) {
      if (!id) return;
      for (let k = 0; k < 2; k++) { const { error } = await rpc("ia_regler", { p_id: id, p_cout: cout, p_coupe: coupe }).then((r) => r, (e) => ({ error: e })); if (!error) return; }
      console.error("caisse : réserve laissée au maximum", id);
    },
  };
}
