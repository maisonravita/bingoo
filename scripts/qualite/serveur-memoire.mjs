// Le VRAI serveur des SaaS (supabase/functions/_shared/app-runtime.ts), avec une base en mémoire à la place de Postgres.
// Rien n'est imité : inscriptions, rôles, isolation des espaces, pages publiques et liens privés passent par le code de production.
// Seuls sont remplacés : la base, l'envoi d'e-mails et l'IA (aucun crédit, aucun message ne part).
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const RACINE = join(dirname(fileURLToPath(import.meta.url)), "../..");

const lire = (l, champ) => { const m = /^(\w+)->>(\w+)$/.exec(champ); const v = m ? l[m[1]]?.[m[2]] : l[champ]; return m ? (v == null ? null : typeof v === "object" ? JSON.stringify(v) : String(v)) : v ?? null; };
const motif = (m) => new RegExp("^" + String(m).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i");
const OPS = {
  eq: (v, x) => v != null && String(v) === String(x), neq: (v, x) => v != null && String(v) !== String(x), is: (v, x) => (x === null || x === "null" ? v == null : String(v) === String(x)),
  gte: (v, x) => v != null && v >= x, lte: (v, x) => v != null && v <= x, gt: (v, x) => v != null && v > x, lt: (v, x) => v != null && v < x, like: (v, x) => v != null && motif(x).test(v), in: (v, x) => x.map(String).includes(String(v)),
};
const copie = (x) => x === undefined ? null : JSON.parse(JSON.stringify(x));

/** Client de base en mémoire : la partie de l'API Supabase utilisée par app-runtime.ts. Une opération inconnue lève une erreur (jamais un faux succès). */
export function baseMemoire(tables = {}, rpc = {}) {
  let tic = Date.now();
  const T = (n) => (tables[n] ??= []);
  const from = (nom) => {
    let op = "select", valeur, filtres = [], tri = [], max = null, compte = false, tete = false, rendre = false, un = null;
    const faire = () => {
      const L = T(nom), garde = (l) => filtres.every((f) => f(l));
      let r;
      if (op === "insert") { r = (Array.isArray(valeur) ? valeur : [valeur]).map((v) => { tic = Math.max(tic + 1, Date.now()); const l = { id: crypto.randomUUID(), at: new Date(tic).toISOString(), maj: null, ...copie(v) }; if (nom === "saas_app_users" && L.some((u) => u.app_id === l.app_id && u.email === l.email)) throw { code: "23505", message: "duplicate" }; L.push(l); return l; }); }
      else r = L.filter(garde);
      if (op === "update") r.forEach((l) => Object.assign(l, copie(valeur)));
      if (op === "delete") tables[nom] = L.filter((l) => !r.includes(l));
      const n = r.length;
      if (op === "select") { r = r.slice(); for (const [c, asc] of tri.slice().reverse()) r.sort((a, b) => (lire(a, c) > lire(b, c) ? 1 : lire(a, c) < lire(b, c) ? -1 : 0) * (asc ? 1 : -1)); if (max != null) r = r.slice(0, max); }
      const count = compte ? n : null;
      if (tete) return { data: null, error: null, count };
      if (un) return r.length === 1 || (un === "peut" && !r.length) ? { data: copie(r[0] ?? null), error: null, count } : { data: null, error: { message: r.length + " lignes" }, count };
      return { data: op === "select" || rendre ? copie(r) : null, error: null, count };
    };
    const q = {
      select(_c, o) { if (op === "select") { compte = o?.count === "exact"; tete = !!o?.head; } else rendre = true; return q; },
      insert(v) { op = "insert"; valeur = v; return q; }, update(v) { op = "update"; valeur = v; return q; }, delete() { op = "delete"; return q; },
      or(t) { const fs = t.split(",").map((x) => { const m = /^(.+?)\.(eq|neq|is|gte|lte|like)\.(.*)$/.exec(x); if (!m) throw new Error("or illisible : " + x); return (l) => OPS[m[2]](lire(l, m[1]), m[3]); }); filtres.push((l) => fs.some((f) => f(l))); return q; },
      not(c, o, v) { filtres.push((l) => lire(l, c) != null && !OPS[o](lire(l, c), v)); return q; },
      order(c, o) { tri.push([c, o?.ascending !== false]); return q; }, limit(n) { max = n; return q; },
      single() { un = "seul"; return q; }, maybeSingle() { un = "peut"; return q; },
      then(ok, ko) { return new Promise((r) => { try { r(faire()); } catch (e) { r({ data: null, error: e, count: null }); } }).then(ok, ko); },
    };
    for (const o of Object.keys(OPS)) q[o] = (c, v) => { filtres.push((l) => OPS[o](lire(l, c), v)); return q; };
    return q;
  };
  return { tables, from, rpc: async (n) => ({ data: n in rpc ? rpc[n] : null, error: null }), storage: { from: () => ({ upload: async () => ({ error: null }), download: async () => ({ data: null }) }) } };
}

// Réponse d'essai de l'IA d'un SaaS : la forme demandée dans la consigne, remplie de valeurs d'essai (aucun appel, aucun crédit)
globalThis.__IA_ESSAI = (p) => { const o = {}, t = String(p ?? ""), bloc = /\{[\s\S]*\}/.exec(t)?.[0] ?? t; for (const m of bloc.matchAll(/["']?([a-z_][a-z0-9_]{1,30})["']?\s*:\s*([^,}\n]{0,80})/gi)) { const d = m[2]; o[m[1]] ??= /^\s*\[/.test(d) ? [] : /nombre|\b0\b|\d+\s*(?:à|-)\s*\d+|number|score/i.test(d + m[1]) ? 70 : /true|false|bool/i.test(d) ? true : "Texte d'essai rédigé par le robot."; } return o; };
let charge = null;
export const vraiServeur = () => charge ??= (async () => {
  const r = await build({ entryPoints: [join(RACINE, "supabase/functions/_shared/app-runtime.ts")], bundle: true, write: false, format: "esm", platform: "node", logLevel: "error", external: ["npm:*"],
    plugins: [{ name: "dehors", setup(b) {
      // E-mails, IA, paiement, messagerie : remplacés par une trace. Le reste du serveur est le vrai code.
      b.onLoad({ filter: /_shared\/(core|ai-ctx|app-mails|mail|createur-alertes|connexions|automatisations)\.ts$/ }, async (a) => {
        const f = a.path.split("/").pop(), src = (await import("node:fs")).readFileSync(a.path, "utf8");
        const noms = [...src.matchAll(/^export (?:async )?(?:const|let|function|class) (\w+)/gm)].map((m) => m[1]);
        const trace = `const t=(n)=>async(...a)=>{(globalThis.__DEHORS??=[]).push(n);return ${f === "automatisations.ts" ? "a[0]?.row?.data" : "null"}};`;
        return { contents: trace + noms.map((n) => `export const ${n}=${n === "aiCtx" ? "{run:(_c,f)=>f()}" : n === "ask" ? `async()=>"Texte d'essai."` : n === "askJson" ? "async(p)=>globalThis.__IA_ESSAI(p)" : `t("${f}:${n}")`};`).join("\n"), loader: "js" };
      });
    } }] });
  globalThis.Deno ??= { env: { get: () => undefined } };
  return await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
})();

// Stripe d'essai, en mémoire : mêmes adresses, mêmes champs exigés, mêmes réponses que l'API pour ce qu'un abonnement utilise. Aucun argent, aucun réseau.
// Avec STRIPE_TEST_KEY (clé de test uniquement), le même parcours appelle le vrai Stripe : c'est la seule preuve qui compte dans la note.
export const CLE_STRIPE = (() => { const k = String(process.env.STRIPE_TEST_KEY ?? "").trim(); if (k && !/^(sk|rk)_test_[A-Za-z0-9]{20,}$/.test(k)) throw new Error("STRIPE_TEST_KEY : seule une clé de test (sk_test_ ou rk_test_) est acceptée, jamais une clé réelle."); return k; })();
const vraiFetch = globalThis.fetch, comptes = new Map();
globalThis.fetch = async (u, o = {}) => {
  const url = new URL(typeof u === "string" ? u : u.url); if (url.hostname !== "api.stripe.com") return vraiFetch(u, o);
  if (CLE_STRIPE && String(new Headers(o.headers).get("authorization") ?? "").endsWith(CLE_STRIPE)) {
    const r = await vraiFetch(u, o), d = await r.clone().json().catch(() => ({}));
    if (d.livemode === true) throw new Error("Stripe a répondu en mode réel : essai arrêté.");
    if (r.ok && url.pathname === "/v1/checkout/sessions" && o.method === "POST") comptes.get(CLE_STRIPE)?.sessions.push({ ...d, params: Object.fromEntries(new URLSearchParams(String(o.body ?? ""))) });
    return r;
  }
  const rendre = (d, status = 200) => new Response(JSON.stringify(d), { status }), refuser = (message, status = 400) => rendre({ error: { message } }, status);
  const K = comptes.get(String(new Headers(o.headers).get("authorization") ?? "").replace("Bearer ", "")); if (!K) return refuser("Invalid API Key provided", 401);
  const chemin = url.pathname.replace("/v1/", ""), p = Object.fromEntries(new URLSearchParams(o.method === "GET" ? url.search : String(o.body ?? "")));
  if (chemin === "customers") { if (!p.email) return refuser("Missing email"); const c = { id: "cus_" + crypto.randomUUID().slice(0, 14), ...p }; K.clients.push(c); return rendre(c); }
  if (p.customer && !K.clients.some((c) => c.id === p.customer)) return refuser("No such customer: " + p.customer);
  if (chemin === "checkout/sessions") {
    for (const c of ["mode", "customer", "success_url", "cancel_url", "line_items[0][quantity]", "line_items[0][price_data][currency]", "line_items[0][price_data][unit_amount]", "line_items[0][price_data][product_data][name]", ...(p.mode === "subscription" ? ["line_items[0][price_data][recurring][interval]"] : [])]) if (!p[c]) return refuser("Missing required param: " + c);
    const s = { id: "cs_test_" + crypto.randomUUID().slice(0, 14), url: "https://checkout.stripe.test/" + K.sessions.length, params: p }; K.sessions.push(s); return rendre(s);
  }
  if (chemin === "billing_portal/sessions") return rendre({ url: "https://checkout.stripe.test/portail" });
  if (chemin === "subscriptions") return rendre({ data: K.abonnements.filter((a) => a.customer === p.customer) });
  return refuser("Unrecognized request URL: " + chemin, 404);
};
/** Vrai Stripe, mode test : la carte de test officielle (pm_card_visa) paie la formule de la session ouverte par le SaaS. Aucun argent. */
function stripeReel(app, rpc) {
  const K = { clients: [], sessions: [], abonnements: [] }; comptes.set(CLE_STRIPE, K); rpc.saas_cle_lire = CLE_STRIPE; app.paiement = { actif: true, essai_jours: 14 };
  const api = async (methode, chemin, p) => { const r = await vraiFetch("https://api.stripe.com/v1/" + chemin, { method: methode, headers: { authorization: `Bearer ${CLE_STRIPE}`, "content-type": "application/x-www-form-urlencoded" }, body: p ? new URLSearchParams(p) : undefined }), d = await r.json(); if (!r.ok) throw Object.assign(new Error("Stripe : " + (d.error?.message ?? r.status)), { code: d.error?.code }); if (d.livemode === true) throw new Error("Stripe a répondu en mode réel : essai arrêté."); return d; };
  const abonner = async ({ params: p }, carte) => {
    const pm = await api("POST", `payment_methods/${carte}/attach`, { customer: p.customer }), produit = await api("POST", "products", { name: "Essai Bingoo, " + p["line_items[0][price_data][product_data][name]"] });
    return await api("POST", "subscriptions", { customer: p.customer, default_payment_method: pm.id, payment_behavior: "allow_incomplete", "items[0][price_data][currency]": "eur", "items[0][price_data][product]": produit.id, "items[0][price_data][unit_amount]": p["line_items[0][price_data][unit_amount]"], "items[0][price_data][recurring][interval]": p["line_items[0][price_data][recurring][interval]"], ...Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith("subscription_data[metadata]")).map(([k, v]) => [k.replace("subscription_data", ""), v]).map(([k, v]) => ["metadata" + k.slice("[metadata]".length), v])) });
  };
  return { ...K, reel: true, payer: (s) => abonner(s, "pm_card_visa"), refuser: (s) => abonner(s, "pm_card_chargeCustomerFail"), resilier: (a) => api("DELETE", "subscriptions/" + a.id), session: (s) => api("GET", "checkout/sessions/" + s.id),
    debrancher: async () => { for (const c of new Set(K.sessions.map((s) => s.params.customer))) await api("DELETE", "customers/" + c).catch(() => null); comptes.delete(CLE_STRIPE); delete rpc.saas_cle_lire; app.paiement = null; } };
}
/** Branche le paiement d'essai sur un SaaS en mémoire. payer(session) : ce que Stripe ferait quand la carte passe. */
function stripeEssai(app, rpc) {
  const cle = "sk_test_" + crypto.randomUUID().replace(/-/g, ""), K = { clients: [], sessions: [], abonnements: [] }; comptes.set(cle, K); rpc.saas_cle_lire = cle; app.paiement = { actif: true, essai_jours: 14 };
  return { ...K, payer: ({ params: p }) => { const jour = Math.floor(Date.now() / 1000), a = { id: "sub_" + crypto.randomUUID().slice(0, 14), customer: p.customer, status: "active", metadata: { formule: p["subscription_data[metadata][formule]"] }, start_date: jour, cancel_at_period_end: false, items: { data: [{ current_period_end: jour + 30 * 86400, price: { unit_amount: Number(p["line_items[0][price_data][unit_amount]"]), recurring: { interval: "month" } } }] } }; K.abonnements.push(a); return a; }, resilier: (a) => { a.status = "canceled"; },
    debrancher: () => { comptes.delete(cle); delete rpc.saas_cle_lire; app.paiement = null; } };
}

/** Un SaaS servi par le vrai code, en mémoire. appeler(action, corps, jeton) → { status, body } ; journal = tout ce qui est passé. */
export async function serveurMemoire(spec, { slug = "essai-qualite", paiement = null } = {}) {
  const { appApi } = await vraiServeur();
  const app = { id: crypto.randomUUID(), slug, workspace_id: crypto.randomUUID(), spec, statut: "pret", paiement, domaine: null, domaine_statut: null, ab: null, email_dom: null, emails: null, validation: null, connexions: null, attente_validation: false };
  const rpc = { saas_proprio_suspendu: false, saas_app_verrouille: false, saas_app_ia_compter: true, saas_ia_budget: { mois: 0, eur: 0, budget: 2 } }, base = baseMemoire({ saas_apps: [app] }, rpc);
  const journal = []; let ip = 0;
  const appeler = async (action, corps = {}, jeton = null, o = {}) => {
    const req = new Request("https://serveur.test/api", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": o.ip ?? `10.0.0.${++ip % 250}`, ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) });
    const r = await appApi(base, req, slug, action);
    journal.push({ action, corps, status: r.status, body: r.body, jeton });
    return r;
  };
  return { app, base, journal, appeler, stripe: () => (CLE_STRIPE ? stripeReel : stripeEssai)(app, rpc), lignes: (col, espace) => (base.tables.saas_app_rows ?? []).filter((l) => (!col || l.col === col) && (!espace || l.espace_id === espace)) };
}
