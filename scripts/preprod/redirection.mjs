// Chargé avant le vrai robot (scripts/verif-apps.mjs) : ses adresses de production mènent à la base vide de cette machine. Le robot lui-même n'est pas modifié.
const BANC = process.env.BANC_URL, vrai = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => {
  const a = String(u?.url ?? u);
  if (a.startsWith("https://api.supabase.com/")) return /\/database\/query$/.test(a) ? vrai(BANC + "/__sql", { method: "POST", body: o.body }) : /\/api-keys/.test(a) ? new Response(JSON.stringify([{ name: "service_role", api_key: process.env.CLE_LOCALE }])) : new Response("{}", { status: 404 });
  const m = /^https:\/\/fbsjbnnmzazylmquzryo\.supabase\.co(\/.*)$/.exec(a); if (m) return vrai(BANC + m[1], o);
  if (/bingoo\.fr/.test(a)) return new Response("", { status: 404 }); // la production n'est jamais ouverte
  return vrai(u, o);
};
