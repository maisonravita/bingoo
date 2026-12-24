// Copie d'appoint, en attendant Cloudflare R2 : la sauvegarde CHIFFRÉE, en morceaux de 45 Mo, dans un seau privé de Supabase.
// Protège d'une suppression ou d'une erreur dans la base ; ne protège PAS de la perte du projet Supabase (il faut R2 pour ça).
import fs from "node:fs";
const REF = "fbsjbnnmzazylmquzryo", TOK = process.env.SUPABASE_ACCESS_TOKEN, SEAU = "sauvegardes", LEGERE = /-membres-/.test(process.argv[2]), GARDER = LEGERE ? 7 : 2;
const base = `https://${REF}.supabase.co/storage/v1`, fichier = process.argv[2];
const cles = await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${TOK}` } })).json();
const cle = cles.find?.((x) => x.name === "service_role")?.api_key; if (!cle) throw new Error("clé de service introuvable");
const h = { Authorization: `Bearer ${cle}` };
const api = async (m, u, corps, plus = {}) => { const r = await fetch(base + u, { method: m, headers: { ...h, ...(corps && !(corps instanceof Buffer) ? { "content-type": "application/json" } : {}), ...plus }, body: corps instanceof Buffer ? corps : corps ? JSON.stringify(corps) : undefined }); return { ok: r.ok, status: r.status, data: await r.json().catch(() => null) }; };
let s = await api("GET", `/bucket/${SEAU}`);
if (!s.ok) s = await api("POST", "/bucket", { id: SEAU, name: SEAU, public: false });
const verif = await api("GET", `/bucket/${SEAU}`); if (!verif.ok || verif.data.public !== false) throw new Error("le seau n'est pas privé : rien n'est déposé");
const dossier = fichier.split("/").pop(), octets = fs.readFileSync(fichier), T = 45 * 1024 * 1024; let n = 0;
for (let i = 0; i < octets.length; i += T) { const r = await api("POST", `/object/${SEAU}/${dossier}/partie-${String(++n).padStart(3, "0")}`, octets.subarray(i, i + T), { "content-type": "application/octet-stream", "x-upsert": "true" }); if (!r.ok) throw new Error(`dépôt ${r.status} ${JSON.stringify(r.data)}`); }
// Relecture : ce qui est rangé est bien ce qui a été envoyé
let relu = 0; const l = await api("POST", `/object/list/${SEAU}`, { prefix: dossier, limit: 100 }); for (const o of l.data ?? []) relu += Number(o.metadata?.size ?? 0);
if (relu !== octets.length) throw new Error(`relecture : ${relu} octets au lieu de ${octets.length}`);
const tous = ((await api("POST", `/object/list/${SEAU}`, { prefix: "", limit: 100 })).data ?? []).map((x) => x.name).filter((x) => (LEGERE ? /^bingoo-membres-/ : /^bingoo-\d{4}/).test(x)).sort().reverse();
for (const vieux of tous.slice(GARDER)) { const f = (await api("POST", `/object/list/${SEAU}`, { prefix: vieux, limit: 100 })).data ?? []; await api("DELETE", `/object/${SEAU}`, { prefixes: f.map((x) => `${vieux}/${x.name}`) }); }
console.log(`${(octets.length / 1e6).toFixed(1)} Mo en ${n} partie(s), relus et conformes ; copies gardées : ${Math.min(tous.length, GARDER)}`);
