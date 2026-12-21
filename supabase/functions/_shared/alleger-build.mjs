// Bingoo Build — conversation envoyée à l'IA à chaque tour.
// 1) Allègement : hors des 4 derniers messages, le code des écrans et les longs résultats sont raccourcis.
// 2) Cache : le marqueur de cache est posé sur le dernier message DÉJÀ allégé. Ce préfixe ne changera plus,
//    donc au tour suivant l'IA le relit depuis le cache (10 % du prix) au lieu de le facturer en entier.
//    (Un marqueur sur le tout dernier message ne servirait jamais : ce message est raccourci au tour d'après.)

export const GARDE = 4;

// Toujours la même forme (liste de blocs) : un message ne doit pas changer d'écriture d'un tour à l'autre
const normaliser = (m) => {
  const blocs = Array.isArray(m.content) ? m.content : [{ type: "text", text: String(m.content ?? "…") }];
  return { ...m, content: m.role === "assistant" ? blocs.filter((b) => b.type !== "thinking" && b.type !== "redacted_thinking") : blocs };
};

function raccourcir(b) {
  if (b.type === "tool_use" && b.input && typeof b.input.code === "string") return { ...b, input: { ...b.input, code: "[code de l'écran enregistré dans Bingoo]" } };
  if (b.type === "tool_result" && typeof b.content === "string" && b.content.length > 1800) return { ...b, content: b.content.slice(0, 1800) + " […]" };
  return b;
}

export function alleger(messages, garde = GARDE) {
  const ms = messages.map(normaliser);
  const out = ms.map((m, i) => i >= ms.length - garde ? m : { ...m, content: m.content.map(raccourcir) });
  const stable = out.length - garde - 1;
  if (stable >= 0) {
    const m = out[stable];
    const blocs = m.content;
    if (blocs.length) out[stable] = { ...m, content: [...blocs.slice(0, -1), { ...blocs[blocs.length - 1], cache_control: { type: "ephemeral" } }] };
  }
  return out;
}
