// Lecture au fil de l'eau d'une réponse de l'IA. Une tâche serveur est coupée au bout d'environ 150 secondes : une réponse trop longue
// était perdue en entier puis redemandée sans fin (22 déc. 2026). Ici, tout bloc terminé avant l'échéance est gardé.
export function creerFlux() {
  const blocs = new Map(); let arret = null, usage = {}, lettres = 0, reste = "", erreur = null;
  const evenement = (e) => {
    if (e.type === "message_start") usage = { ...(e.message?.usage ?? {}) };
    else if (e.type === "content_block_start") blocs.set(e.index, { bloc: { ...e.content_block }, json: "", fini: false });
    else if (e.type === "content_block_delta") {
      const b = blocs.get(e.index); if (!b) return;
      if (e.delta?.type === "text_delta") { b.bloc.text = (b.bloc.text ?? "") + e.delta.text; lettres += e.delta.text.length; }
      if (e.delta?.type === "input_json_delta") { b.json += e.delta.partial_json; lettres += e.delta.partial_json.length; }
    } else if (e.type === "content_block_stop") {
      const b = blocs.get(e.index); if (!b) return;
      if (b.bloc.type === "tool_use") { try { b.bloc.input = b.json ? JSON.parse(b.json) : {}; b.fini = true; } catch { b.fini = false; } } else b.fini = true;
    } else if (e.type === "message_delta") { arret = e.delta?.stop_reason ?? arret; usage = { ...usage, ...(e.usage ?? {}) }; }
    else if (e.type === "error") erreur = e.error?.message ?? "flux interrompu";
  };
  return {
    lire(texte) {
      reste += texte; const lignes = reste.split("\n"); reste = lignes.pop() ?? "";
      for (const l of lignes) if (l.startsWith("data:")) { try { evenement(JSON.parse(l.slice(5))); } catch { /* ligne partielle ou vide */ } }
    },
    resultat() {
      const coupe = !arret;
      const tous = [...blocs.entries()].sort((a, b) => a[0] - b[0]).map(([, b]) => b);
      return { content: tous.filter((b) => b.fini).map((b) => b.bloc), stop_reason: arret ?? "coupe", coupe, inacheves: tous.filter((b) => !b.fini).length, erreur,
        // Réponse coupée : la sortie n'a pas été annoncée par l'API, on la compte d'après ce qui est arrivé (elle est facturée)
        usage: coupe ? { ...usage, output_tokens: Math.max(Number(usage.output_tokens) || 0, Math.ceil(lettres / 2.5)) } : usage };
    },
  };
}
