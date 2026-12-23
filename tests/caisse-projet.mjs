// Plafond par projet, éprouvé sur un vrai PostgreSQL avec la vraie migration : appels parallèles, coupures, reprises, toutes les phases (23 déc. 2026)
// Sans PostgreSQL sur la machine, seule la partie sans base est jouée (dite clairement dans la sortie).
import assert from "node:assert/strict";
import { execFileSync, execFile } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { promisify } from "node:util";
import { coutMaximal, MSG_PLAFOND_PROJET, ouvrirCaisse, PLAFOND_PROJET, RESERVE_REVUE } from "../supabase/functions/_shared/caisse-projet.mjs";
const prix = (_m, u) => ((u.input_tokens ?? 0) + 1.25 * (u.cache_creation_input_tokens ?? 0)) * 2.76e-6 + (u.output_tokens ?? 0) * 1.38e-5 + (u.server_tool_use?.web_search_requests ?? 0) * 0.0092;
const refuser = (status, m) => Object.assign(new Error(m), { status });
const corps = (max_tokens, texte = "x".repeat(8000)) => ({ model: "claude-sonnet", max_tokens, messages: [{ role: "user", content: texte }] });
// Le maximum couvre toujours le réel : texte, images, recherches web
assert.ok(coutMaximal(corps(12000), prix) > 12000 * 1.38e-5); assert.ok(coutMaximal({ ...corps(700), messages: [{ role: "user", content: [{ type: "image", source: {} }, { type: "image", source: {} }] }] }, prix) > 2 * 5000 * 2.76e-6);
assert.ok(coutMaximal({ ...corps(3000), max_tokens: 1500, messages: [{ role: "user", content: [...Array(5)].map(() => ({ type: "image", source: { url: "https://x.test/image.jpg" } })) }, { role: "user", content: "x".repeat(2500) }] }, prix) <= RESERVE_REVUE, "la revue visuelle tient toujours dans ce qui lui est gardé");
// Migration absente : l'ancien chemin continue, une construction plafonnée refuse ; compteur en panne : tout le monde refuse
{ const c = (code) => ouvrirCaisse({ rpc: async () => ({ error: { code } }), prix, refuser });
  assert.equal(await c("PGRST202").engager(corps(10), "w", { projet: "p", plafond: 1.5 }), null); await assert.rejects(c("PGRST202").engager(corps(10), "w", { projet: "p", plafond: 1.5, strict: true }), { status: 503 });
  await assert.rejects(c("57014").engager(corps(10), "w", { projet: "p", plafond: 1.5 }), { status: 503 }); assert.equal(await c("57014").engager(corps(10), "w", null), null); }

const bin = existsSync("/usr/lib/postgresql") ? "/usr/lib/postgresql/" + readdirSync("/usr/lib/postgresql").sort().at(-1) + "/bin/" : null;
if (!bin) { console.log("caisse d'un projet : OK sans base (PostgreSQL absent : appels parallèles non éprouvés ici)"); process.exit(0); }
const racine = process.getuid() === 0, dossier = mkdtempSync("/tmp/caisse-"), port = 55000 + (process.pid % 9000), comme = (cmd, args) => racine ? ["runuser", ["-u", "postgres", "--", cmd, ...args]] : [cmd, args];
if (racine) { chmodSync(dossier, 0o777); execFileSync("chown", ["postgres", dossier]); }
const lancer = (cmd, args, o = {}) => { const [c, a] = comme(bin + cmd, args); return execFileSync(c, a, { stdio: ["pipe", "pipe", "pipe"], ...o }); };
const psql = async (sql) => { const [c, a] = comme(bin + "psql", ["-h", dossier, "-p", String(port), "-U", "postgres", "-qAtX", "-v", "ON_ERROR_STOP=1", "-c", sql]); return (await promisify(execFile)(c, a)).stdout.trim(); };
try {
  lancer("initdb", ["-D", dossier + "/d", "-U", "postgres", "-A", "trust"]); lancer("pg_ctl", ["-D", dossier + "/d", "-w", "-l", dossier + "/log", "-o", `-p ${port} -k ${dossier} -h ''`, "start"], { stdio: "ignore" });
  const M = readFileSync("supabase/migrations/20261223090000_cout_par_projet.sql", "utf8"), R = readFileSync("supabase/rollback/20261223090000_cout_par_projet.sql", "utf8");
  await psql("create role anon; create role authenticated; create role service_role; create table public.ai_usage (id bigint generated always as identity, cost_eur numeric);");
  await psql(M); await psql(M); // rejouable
  const t = (v) => v == null ? "null" : typeof v === "string" ? `'${v}'` : String(v), rpc = async (nom, a) => { try { const d = await psql(`select public.${nom}(${Object.entries(a).map(([k, v]) => `${k} => ${t(v)}`).join(", ")})`); return { data: d || null, error: null }; } catch (e) { return { error: { code: "X", message: String(e.stderr) } }; } };
  const caisse = ouvrirCaisse({ rpc, prix, refuser }), W = "00000000-0000-0000-0000-000000000001", total = async (p) => Number(await psql(`select coalesce(sum(coalesce(cout_eur, reserve_eur)), 0) from public.ia_engagements where projet = '${p}'`));
  const ctx = (projet, phase = "ecran") => ({ projet, phase, cible: "a", plafond: PLAFOND_PROJET, strict: true });
  // 30 appels lancés d'un coup : ceux qui passent tiennent ensemble dans le plafond, les autres ne partent pas
  const essais = await Promise.allSettled([...Array(30)].map(() => caisse.engager(corps(12000), W, ctx("p1")))), partis = essais.filter((x) => x.status === "fulfilled").map((x) => x.value), m = coutMaximal(corps(12000), prix);
  assert.equal(partis.length, Math.floor((PLAFOND_PROJET - RESERVE_REVUE) / m)); assert.ok(essais.filter((x) => x.status === "rejected").every((x) => x.reason.message === MSG_PLAFOND_PROJET)); assert.ok(await total("p1") <= PLAFOND_PROJET - RESERVE_REVUE);
  // Réglés à leur vrai prix, ils rendent la différence ; régler deux fois ne change rien ; un appel jamais réglé (tâche tuée) reste compté au maximum
  for (const id of partis.slice(1)) await caisse.regler(id, 0.07); await caisse.regler(partis[1], 0);
  assert.ok(Math.abs(await total("p1") - (m + 0.07 * (partis.length - 1))) < 1e-6);
  // La revue visuelle garde sa part, même quand l'écriture ne peut plus rien lancer ; après elle, plus rien ne passe
  while (await caisse.engager(corps(3000), W, ctx("p1")).then(() => true, () => false)); assert.ok(await caisse.engager(corps(1500), W, ctx("p1", "revue"))); assert.ok(await total("p1") <= PLAFOND_PROJET);
  // Analyse et conception, faites avant, entrent dans le plafond de la construction
  const a = await caisse.engager(corps(16000), W, ctx("avant:w:x.fr", "analyse")); await caisse.regler(a, 1.2); const b = await caisse.engager(corps(7000), W, ctx("avant:w:x.fr", "conception")); await caisse.regler(b, 0.1);
  assert.equal(Number((await rpc("ia_rattacher", { p_ws: W, p_de: "avant:w:x.fr", p_vers: "p2" })).data), 1.3); await assert.rejects(caisse.engager(corps(12000), W, ctx("p2")), { status: 402 }); assert.equal(await total("avant:w:x.fr"), 0, "le projet suivant repart de zéro");
  // Personne d'autre que le serveur ne touche à la caisse
  for (const role of ["anon", "authenticated"]) await assert.rejects(psql(`set role ${role}; select public.ia_regler(gen_random_uuid(), 0)`), /permission denied/);
  await psql(R); await psql("select id, cost_eur from public.ai_usage"); await assert.rejects(psql("select 1 from public.ia_engagements")); await psql(M);
  console.log(`caisse d'un projet : OK sur PostgreSQL (30 appels parallèles demandés, ${partis.length} partis, ${PLAFOND_PROJET} € jamais dépassés ; coupure, reprise, retour arrière)`);
} finally { try { lancer("pg_ctl", ["-D", dossier + "/d", "-m", "immediate", "stop"], { stdio: "ignore" }); } catch { /* jamais démarré */ } rmSync(dossier, { recursive: true, force: true }); }
