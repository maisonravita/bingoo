// Relais éphémère : laisse l'essai utiliser la clé IA déjà rangée dans Supabase SANS jamais la lire ni la copier.
// Mis en ligne par construction-essai.yml juste avant l'essai, supprimé juste après. Ne touche à aucune table.
const EMPREINTE = "__EMPREINTE__", FIN = Number("__FIN__"), MODELES = ["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"];
const hex = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join("");
let appels = 0; // la caisse de l'essai tient le plafond en euros ; ici, une seconde limite si le jeton fuyait
Deno.serve(async (req) => {
  if (Date.now() > FIN || await hex(req.headers.get("x-essai") ?? "") !== EMPREINTE) return new Response("{}", { status: 404 });
  const cle = Deno.env.get("ANTHROPIC_API_KEY") || Deno.env.get("ANTHROPIC_API_KEY_KAIRO"); // même lecture que core.ts
  if (!cle) return new Response('{"error":{"message":"clé absente"}}', { status: 500 });
  const entetes = { "x-api-key": cle, "anthropic-version": "2023-06-01", "content-type": "application/json" };
  // Gratuit : la clé est-elle acceptée ?
  if (req.method === "GET") { const r = await fetch("https://api.anthropic.com/v1/models?limit=100", { headers: entetes }); return new Response(await r.text(), { status: r.status }); }
  const corps = await req.text(), b = JSON.parse(corps);
  if (!MODELES.some((m) => String(b.model).startsWith(m)) || !(b.max_tokens <= 32000)) return new Response('{"error":{"message":"hors essai"}}', { status: 400 });
  if (++appels > 80) return new Response('{"error":{"message":"essai terminé"}}', { status: 429 });
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: entetes, body: corps });
  return new Response(r.body, { status: r.status, headers: { "content-type": r.headers.get("content-type") ?? "application/json" } });
});
