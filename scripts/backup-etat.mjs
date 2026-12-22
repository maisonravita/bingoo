// Dernier état de la sauvegarde, lu par la page administrateur (app_secrets « sauvegarde_etat »). Jamais de donnée, seulement des totaux.
import fs from "node:fs";
const REF = "fbsjbnnmzazylmquzryo", TOK = process.env.SUPABASE_ACCESS_TOKEN;
const [verifiee, format, lieu, octets] = process.argv.slice(2);
const v = fs.existsSync("verif.txt") ? fs.readFileSync("verif.txt", "utf8") : "";
const n = (re) => Number((v.match(re) ?? [])[1] ?? 0) || null;
const etat = { at: new Date().toISOString(), verifiee: verifiee === "oui", format, lieu, octets: Number(octets) || null, comptes: format === "complet", tables: n(/tables conformes : (\d+)/), ecarts: n(/en écart : (\d+)/), lignes: n(/lignes restaurées : (\d+)/) };
const sql = `insert into app_secrets(name, value) values ('sauvegarde_etat', '${JSON.stringify(etat).replace(/'/g, "''")}') on conflict (name) do update set value = excluded.value`;
const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json", "User-Agent": "bingoo-ci" }, body: JSON.stringify({ query: sql }) });
console.log(r.ok ? "état de la sauvegarde enregistré" : `état non enregistré (${r.status})`);
