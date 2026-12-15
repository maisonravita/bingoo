// Deliberately narrow. Ordinary edits must stay in the local Studio engine.
export function intentionMemoire(text) {
  const t = text.trim();
  if (/^(?:maintenant[ ,]+)?(?:construis|construis-moi|applique|réalise) (?:les|mes|nos) décisions(?: confirmées)? sur\b/iu.test(t)) return "plan";
  if (/^(?:maintenant[ ,]+)?(?:construis|construis-moi|applique|réalise) (?:tout ce qu['’]on (?:vient de décider|a décidé)|(?:toutes )?(?:les|mes|nos) décisions(?: confirmées)?)[. !]*$/iu.test(t)) return "plan";
  if (/^je (?:confirme|remplace) [^:\n]*:/iu.test(t) ||
      /^(?:aide mémoire|comment mémoriser une décision|qu['’]a-t-on décidé|qu['’]est-ce qu['’]on a décidé|rappelle[- ]moi (?:nos|mes|les) décisions|mes décisions)\s*[?!.]?$/iu.test(t)) return "memoire";
  return null;
}

export function fileMemoire() {
  let tail = Promise.resolve();
  return (fn, workspace, project, text, screen) => {
    const run = tail.then(async () => {
      const intent = intentionMemoire(text);
      if (!workspace || !project || !intent) throw new Error("Projet ou commande manquante.");
      if (intent === "plan") {
        const plan = await fn("r/saas-app-plan", { workspace_id: workspace, app_id: project, demande: text });
        if (!Array.isArray(plan?.etapes) || !plan.etapes.length) throw new Error("Aucun plan à valider.");
        return { etat: "plan", plan, attente: { texte: text, ecran: screen, images: [], element: null, projetMemoire: project, espaceMemoire: workspace } };
      }
      const result = await fn("a/chat", { workspace_id: workspace, project_key: project, memory_only: true, messages: [{ role: "user", text }] });
      if (!result?.reply) throw new Error("Réponse de la mémoire indisponible.");
      return { etat: "reponse", sansIA: true, reponse: result.reply };
    });
    tail = run.catch(() => undefined);
    return run;
  };
}
