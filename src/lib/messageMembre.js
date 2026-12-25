// Ce qu'un membre lit quand quelque chose échoue : une phrase française qui dit où il en est, jamais le texte brut d'un service.
const TECHNIQUE = /credit balance|insufficient credits|anthropic|openai|heygen|billing|api key|\bJSON\b|undefined|\bnull\b|TypeError|ReferenceError|SyntaxError|unexpected (token|end)|duplicate key|violates|\bcolumn\b|\brelation "|fetch failed|failed to (fetch|send)|non-2xx|edge function|<!?(html|doctype)|\bat .+:\d+:\d+|\b(row|schema) .*(cache|security)|timed? ?out|\bstatus code\b|\b5\d\d\b.*(error|gateway)|gateway/i;
export function messageMembre(texte, defaut = "Bingoo n'a pas pu terminer cette action. Rien n'est perdu : réessaie dans un instant.") {
  const t = String(texte ?? "").replace(/\*\*|__|`|^#+\s*/gm, "").replace(/^\s*[-•]\s+/gm, "").replace(/\s+/g, " ").trim();
  return !t || TECHNIQUE.test(t) ? defaut : t.length > 600 ? t.slice(0, 600).replace(/[^.!?]*$/, "").trim() || t.slice(0, 600) : t;
}
