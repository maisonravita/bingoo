// Relevé de nuit du trafic Supabase des dernières 24 heures (les journaux ne sont gardés qu'un jour). Fichiers : poids réel des réponses. API : estimé, 2 Ko par appel plus un quart des lectures lourdes
// (étalonné sur le tableau de bord le 25 déc. 2026). Rangé dans app_secrets « conso_trafic » ; les alertes partent de r/limites-base.
const REF = "fbsjbnnmzazylmquzryo", H = { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, "content-type": "application/json" };
const q = async (query) => { const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: H, body: JSON.stringify({ query }) }); if (!r.ok) throw new Error(`base ${r.status}`); return r.json(); };
const fin = new Date(), debut = new Date(fin - 24 * 3600e3 + 60e3);
const sql = "select m.response[safe_offset(0)].headers[safe_offset(0)].cf_cache_status as c, count(*) as n, sum(cast(m.response[safe_offset(0)].headers[safe_offset(0)].content_length as int64)) as o from edge_logs cross join unnest(metadata) as m group by c";
const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/analytics/endpoints/logs.all?${new URLSearchParams({ sql, iso_timestamp_start: debut.toISOString(), iso_timestamp_end: fin.toISOString() })}`, { headers: H }), d = await r.json().catch(() => ({}));
if (!r.ok || d.error || !Array.isArray(d.result)) throw new Error(`journaux ${r.status} ${JSON.stringify(d.error ?? d.message ?? "").slice(0, 300)}`);
const mo = (f) => d.result.filter(f).reduce((t, x) => t + Number(x.o || 0), 0) / 1048576, appels = d.result.reduce((t, x) => t + Number(x.n), 0), [{ lourd, avant }] = await q("select bingoo_lectures_lourdes() as lourd, (select value from app_secrets where name = 'conso_trafic') as avant");
const c = JSON.parse(avant ?? "{}"), delta = c.lourd != null && Number(lourd) >= c.lourd ? Number(lourd) - c.lourd : 0, jour = fin.toISOString().slice(0, 10), api = appels * 2 / 1024 + delta / 4;
c.jours = Object.fromEntries(Object.entries({ ...(c.jours ?? {}), [jour]: { direct: Math.round(mo((x) => x.c !== "HIT") + api), cache: Math.round(mo((x) => x.c === "HIT")), api: Math.round(api), appels } }).sort().slice(-40)); c.lourd = Number(lourd);
await q(`insert into app_secrets (name, value) values ('conso_trafic', '${JSON.stringify(c)}') on conflict (name) do update set value = excluded.value`); console.log(jour, c.jours[jour]);
