// Explorer – vignettes : repère les captures TrustMRR assombries par le voile d'une bannière de cookies (13 déc. 2026, accord de Jean).
// Sans IA, sans navigateur : l'image est téléchargée, réduite, et sa couleur dominante est mesurée.
// Voile de cookies = la couleur la plus fréquente est un gris moyen peu saturé couvrant une grande part de l'image
// (une page claire voilée de noir à 50 % devient grise ; un site sombre reste presque noir, un site clair presque blanc).
// Écrit seulement saas.vignette_sombre et saas.vignette_lue_at ; l'Explorer affiche alors une carte de remplacement.
const court = (e) => String(e?.message ?? e).split(/[\n{:]/)[0].slice(0, 60);
const TOK = process.env.SUPABASE_ACCESS_TOKEN, REF = "fbsjbnnmzazylmquzryo";
const FIN = Date.now() + Number(process.env.MINUTES || 60) * 60_000;
async function q(sql, n = 0) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json", "User-Agent": "bingoo-ci" }, body: JSON.stringify({ query: sql }) });
  if ((r.status === 429 || r.status >= 500) && n < 6) { await new Promise((ok) => setTimeout(ok, 5000 * (n + 1))); return q(sql, n + 1); }
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}
const lit = (v) => (v == null ? "null" : "'" + String(v).replace(/'/g, "''") + "'");

// Mesure pure (testée) : pixels RGB à plat -> { voile, part, lum }
function mesurer(px) {
  const casiers = new Map();
  let n = 0;
  for (let i = 0; i + 2 < px.length; i += 3) {
    const cle = `${px[i] >> 4},${px[i + 1] >> 4},${px[i + 2] >> 4}`;
    casiers.set(cle, (casiers.get(cle) ?? 0) + 1); n++;
  }
  const [cle, nb] = [...casiers.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["0,0,0", 0];
  const [r, g, b] = cle.split(",").map((x) => Number(x) * 16 + 8);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b, sat = Math.max(r, g, b) - Math.min(r, g, b);
  const part = n ? nb / n : 0;
  return { voile: lum >= 70 && lum <= 175 && sat <= 30 && part >= 0.3, part: Math.round(part * 100) / 100, lum: Math.round(lum) };
}
module.exports = { mesurer };

async function controler(url) {
  const sharp = require("sharp");
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const { data } = await sharp(buf).resize(160, 100, { fit: "cover", position: "top" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return mesurer(data);
}

if (require.main === module) (async () => {
  const rows = await q(`select s.id, s.domaine, s.trustmrr->'captures'->0->>'url' u from public.saas s join public.explorer_reussites_v2 r using (domaine)
    where r.revenu_30j > 0 and s.trustmrr->'captures'->0->>'url' is not null and (s.vignette_lue_at is null or s.vignette_lue_at < now() - interval '30 days') limit 20000`);
  console.log("captures à contrôler :", rows.length);
  let i = 0, sombres = 0, erreurs = 0, lot = [];
  const vider = async () => {
    if (!lot.length) return; const l = lot; lot = [];
    await q(`update public.saas s set vignette_sombre = v.k, vignette_lue_at = now() from (values ${l.map((x) => `(${lit(x.id)}::uuid, ${x.k == null ? "null::boolean" : x.k})`).join(",")}) v(id, k) where s.id = v.id`).catch((e) => console.error("écriture", court(e)));
  };
  const ouvrier = async () => {
    while (i < rows.length && Date.now() < FIN) {
      const row = rows[i++];
      let k = null;
      try { const m = await controler(row.u); k = m.voile; if (k) { sombres++; console.log("voile", row.domaine, m.lum, m.part); } } catch { erreurs++; }
      lot.push({ id: row.id, k });
      if (lot.length >= 100) await vider();
    }
  };
  await Promise.all(Array.from({ length: 12 }, ouvrier));
  await vider();
  console.log("contrôlées :", i, "· voilées :", sombres, "· illisibles :", erreurs);
})().catch((e) => { console.error("arrêt :", court(e)); process.exit(1); });
