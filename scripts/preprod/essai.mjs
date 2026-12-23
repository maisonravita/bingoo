// Préproduction isolée : le vrai code sur un vrai Supabase vide. Aucune donnée, aucun secret, aucun SaaS de la production. Lancé par .github/workflows/preprod.yml.
// Chaque preuve dit si elle est RÉELLE (service de test joint) ou SIMULÉE (service imité). Une preuve simulée ne vaut jamais encaissement ni réception.
import assert from "node:assert/strict"; import { createHmac, randomUUID } from "node:crypto"; import { writeFileSync } from "node:fs";
const url = process.env.SUPABASE_URL; if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url ?? "")) throw new Error("Préproduction locale uniquement : " + url);
const STRIPE = String(process.env.STRIPE_TEST_KEY ?? "").trim(); if (STRIPE && !/^(sk|rk)_test_/.test(STRIPE)) throw new Error("Clé Stripe de test uniquement.");
const RESEND = String(process.env.RESEND_ESSAI ?? "").trim(), SECRET = "whsec_preprod_essai"; // secret local, inventé pour cette base
const E = { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY: "fausse", RESEND_API_KEY: RESEND || "fausse", STRIPE_SECRET_KEY: STRIPE || "sk_test_fausse", STRIPE_WEBHOOK_SECRET: SECRET, ROBOT_EMAILS: "oui" };
globalThis.Deno = { env: { get: (k) => E[k] } }; globalThis.EdgeRuntime = { waitUntil: (p) => p?.catch?.(() => null) };
const vrai = globalThis.fetch, courriers = [], ia = { suite: [], facture: 0, demandes: 0, enVol: 0, pic: 0 }; let repondreIA = null, abonnementsStripe = {};
const js = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json" } }), PRIX = (u) => ((u.input_tokens ?? 0) * 3 + (u.output_tokens ?? 0) * 15) / 1e6 * 0.92;
globalThis.fetch = async (u, o = {}) => {
  const a = String(u?.url ?? u);
  if (a.startsWith("https://api.anthropic.com/")) return await fausseIA(JSON.parse(o.body), o.signal);
  if (a.startsWith("https://api.resend.com/")) { const c = JSON.parse(o.body ?? "{}"); if (o.method === "POST" && a.endsWith("/emails")) courriers.push(c); return RESEND ? vrai(u, o) : js({ id: randomUUID() }); }
  if (a.startsWith("https://api.stripe.com/")) { if (STRIPE) return vrai(u, o); const s = /subscriptions\/([^?]+)/.exec(a)?.[1]; return s && abonnementsStripe[s] ? js(abonnementsStripe[s]) : js({ data: [] }); }
  if (a.startsWith(url)) return vrai(u, o);
  return js({ message: "hors préproduction : " + new URL(a).host }, 503);
};
// Fausse IA : même protocole que la vraie (flux d'événements), avec les pannes de la vraie vie. « facture » = ce qu'un fournisseur aurait fait payer.
async function fausseIA(corps, signal) {
  ia.demandes++; ia.enVol++; ia.pic = Math.max(ia.pic, ia.enVol); await new Promise((r) => setTimeout(r, 25)); ia.enVol--;
  const panne = ia.suite.shift(), usage = { input_tokens: Math.ceil(JSON.stringify(corps).length / 3.5), output_tokens: 0 };
  if (panne === "surcharge") return js({ error: { message: "Overloaded" } }, 529);
  if (panne === "reseau") { ia.facture += PRIX({ ...usage, output_tokens: 1500 }); throw new TypeError("fetch failed"); } // la réponse s'est perdue, mais elle est payée
  const m = panne === "limite" ? { stop_reason: "max_tokens", content: [{ type: "text", text: "a".repeat(200) }] } : repondreIA(corps), texte = JSON.stringify(m.content);
  usage.output_tokens = panne === "limite" ? corps.max_tokens : Math.min(corps.max_tokens, Math.ceil(texte.length / 3.5));
  if (!corps.stream) { ia.facture += PRIX(usage); return js({ ...m, usage }); }
  const ev = [{ type: "message_start", message: { usage: { input_tokens: usage.input_tokens, output_tokens: 1 } } }];
  m.content.forEach((b, index) => { const outil = b.type === "tool_use", t = outil ? JSON.stringify(b.input) : b.text; ev.push({ type: "content_block_start", index, content_block: outil ? { type: "tool_use", id: "t", name: b.name, input: {} } : { type: "text", text: "" } }); for (let i = 0; i < t.length; i += 400) ev.push({ type: "content_block_delta", index, delta: outil ? { type: "input_json_delta", partial_json: t.slice(i, i + 400) } : { type: "text_delta", text: t.slice(i, i + 400) } }); ev.push({ type: "content_block_stop", index }); });
  ev.push({ type: "message_delta", delta: { stop_reason: m.stop_reason }, usage: { output_tokens: usage.output_tokens } });
  const vus = panne === "coupure" ? ev.slice(0, Math.ceil(ev.length / 2)) : ev; ia.facture += PRIX({ ...usage, output_tokens: panne === "coupure" ? usage.output_tokens / 2 : usage.output_tokens });
  return new Response(new ReadableStream({ start(c) { for (const e of vus) c.enqueue(new TextEncoder().encode("data: " + JSON.stringify(e) + "\n\n")); panne === "coupure" ? c.error(new Error("connexion coupée")) : c.close(); } }), { status: 200 });
}
const { charger } = await import("./serveur.mjs"), { exemple } = await import("../qualite/exemple.mjs");
const V = await charger(`export { admin, iaMessages, askJson, plafondProjet, cleAvant } from "./supabase/functions/_shared/core.ts"; export { aiCtx } from "./supabase/functions/_shared/ai-ctx.ts"; export { appApi } from "./supabase/functions/_shared/app-runtime.ts"; export { appEnvoisCron, appMailsCron } from "./supabase/functions/_shared/app-mails.ts"; export { stripeWebhook } from "./supabase/functions/_shared/growth.ts"; export { avancerBuild } from "./supabase/functions/_shared/build-v1.ts"; export { SPEC } from "./supabase/functions/_shared/modeles.ts";`);
const base = V.admin, bien = async (r) => { const x = await r; if (x.error) throw new Error(JSON.stringify(x.error)); return x.data; }, rapport = []; let ko = 0;
const preuve = async (titre, nature, f) => { const t = Date.now(); try { const d = await f(); rapport.push({ titre, nature, ok: true, detail: d }); console.log(`✓ [${nature}] ${titre} : ${d} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { ko++; rapport.push({ titre, nature, ok: false, detail: String(e?.message ?? e).slice(0, 400) }); console.log(`✗ [${nature}] ${titre} : ${String(e?.stack ?? e).slice(0, 900)}`); } };
const espace = async (x = {}) => (await bien(base.from("workspaces").insert({ name: "Préproduction", plan: "bingoo_build", plan_status: "active", stripe_subscription: "sub_" + randomUUID().slice(0, 8), period_end: new Date(Date.now() + 30 * 864e5).toISOString(), ...x }).select("id").single())).id;

// ---------------------------------------------------------------- 1. Un SaaS livré : comptes, données, e-mails
const ws = await espace(), modele = (await bien(base.from("saas").insert({ domaine: "idee.bingoo.fr", nom: "Projets sans original", source: "preprod" }).select("id").single())).id, projet = (await bien(base.from("saas_projets").insert({ workspace_id: ws, saas_id: modele, data: {} }).select("id").single())).id, slug = "preprod-" + randomUUID().slice(0, 6), spec = exemple();
const appId = (await bien(base.from("saas_apps").insert({ projet_id: projet, workspace_id: ws, slug, statut: "pret", spec, version: 1, paiement: { actif: true, essai_jours: 14 } }).select("id").single())).id; let ip = 0;
const appeler = (action, corps = {}, jeton) => V.appApi(base, new Request("https://preprod.test/api", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.1.0.${++ip}`, ...(jeton ? { "x-app-token": jeton } : {}) }, body: JSON.stringify(corps) }), slug, action);
const adr = (n) => `robot-${n}@maisonravita.fr`, compte = async (n) => { const r = await appeler("signup", { email: adr(n), password: "Robot-Essai-9", nom: n }); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.token; };
const col = spec.collections[0].nom, champ = spec.collections[0].champs[0].nom; let alice, bruno;
await preuve("Comptes étanches et données gardées", "RÉEL", async () => {
  alice = await compte("alice"); bruno = await compte("bruno"); const l = await appeler("add", { col, data: { [champ]: "Réservé à Alice" } }, alice); assert.equal(l.status, 200, JSON.stringify(l.body));
  const voit = async (t) => (await appeler("list", { col }, t)).body.some((x) => x.id === l.body.id); assert.ok(await voit(alice)); assert.ok(!(await voit(bruno)));
  for (const [a, c] of [["update", { col, id: l.body.id, data: { [champ]: "Volé" } }], ["remove", { col, id: l.body.id }], ["get", { col, id: l.body.id }]]) { const r = await appeler(a, c, bruno).catch((e) => ({ status: e.status ?? 500 })); assert.notEqual(r.body?.[champ], "Réservé à Alice"); }
  await appeler("logout", {}, alice); alice = (await appeler("login", { email: adr("alice"), password: "Robot-Essai-9" })).body.token; assert.ok(await voit(alice)); return "lecture, modification et suppression refusées à l'autre compte ; données retrouvées après reconnexion";
});
await preuve("E-mails écrits par le vrai code", RESEND ? "RÉEL" : "SIMULÉ", async () => {
  const dire = async (corps) => { const r = await appeler("mail", corps, alice); assert.equal(r.status, 200, JSON.stringify(r.body)); };
  await dire({ a: adr("client"), sujet: "Rendez-vous confirmé", texte: "Bonjour Marie, votre rendez-vous est confirmé pour demain à 10 h." });
  await dire({ a: adr("client"), sujet: "Rappel programmé", texte: "Bonjour Marie,\n\nNous vous attendons demain.", quand: new Date(Date.now() + 864e5).toISOString() });
  await V.appEnvoisCron(); const lignes = await bien(base.from("saas_app_envois").select("sujet, statut, erreur").eq("app_id", appId)); assert.equal(lignes.find((x) => /confirm/.test(x.sujet)).statut, "envoye", JSON.stringify(lignes)); assert.equal(lignes.find((x) => /Rappel/.test(x.sujet)).statut, "attente", "un rappel attend son heure");
  await appeler("inviter", { email: adr("invite"), role: "membre", retour: "https://preprod.test/" }, alice);
  // Fin d'essai, paiement confirmé et paiement refusé : dates et états posés en base, envois décidés par la tâche de production
  await bien(base.from("saas_app_users").update({ at: new Date(Date.now() - 11.5 * 864e5).toISOString() }).eq("email", adr("alice")));
  await V.appMailsCron(); await bien(base.from("saas_app_users").update({ abonnement: { statut: "active", formule: "Pro" } }).eq("email", adr("alice"))); await V.appMailsCron(); await bien(base.from("saas_app_users").update({ abonnement: { statut: "past_due", formule: "Pro" } }).eq("email", adr("alice"))); await V.appMailsCron();
  const n = courriers.length; await V.appMailsCron(); assert.equal(courriers.length, n, "aucun e-mail en double"); for (const c of courriers) { assert.ok(c.subject && c.html && c.text, "e-mail incomplet"); assert.ok(!/\{\w+\}|undefined|null/.test(c.subject + c.text), "trou dans le texte : " + c.subject); assert.ok(c.to.every((x) => /^robot-/.test(x)), "destinataire inattendu"); }
  await bien(base.from("saas_app_users").update({ abonnement: null }).eq("email", adr("alice"))); return `${courriers.length} e-mails, sans doublon ni texte à trou : ${courriers.map((c) => c.subject).join(" | ")}`;
});

// ---------------------------------------------------------------- 2. Budget : toutes les pannes, puis une construction entière
const engages = async (p) => bien(base.from("ia_engagements").select("phase, reserve_eur, cout_eur, coupe").eq("projet", p)), somme = (l) => l.reduce((t, x) => t + Number(x.cout_eur ?? x.reserve_eur), 0);
await preuve("Budget : erreurs, coupures et reprises", "RÉEL sur la base, IA fausse", async () => {
  repondreIA = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: "Réponse d'essai. ".repeat(120) }] }); const p = randomUUID(); ia.facture = 0;
  const appel = (suite, echeance = 0) => { ia.suite = suite; return V.aiCtx.run({ ws, feature: "build/v1", live: true, contexte: { projet: p, phase: "ecran", cible: "a", plafond: 1.5, strict: true } }, () => V.iaMessages({ system: "s", messages: [{ role: "user", content: "x".repeat(4000) }], max_tokens: 2000 }, echeance ? Date.now() + echeance : 0)).catch((e) => { refus.push(String(e.message)); return e; }); }, refus = [];
  for (const [s, d] of [[[]], [["surcharge"]], [["reseau"]], [["limite"]], [[], 60e3], [["coupure"], 60e3], [["reseau"], 60e3], [["surcharge"], 60e3]]) await appel(s, d);
  const l = await engages(p), t = somme(l); assert.ok(t >= ia.facture, `compté ${t}, facturé ${ia.facture}`); assert.equal(l.filter((x) => x.cout_eur == null).length, 2, "les deux réponses perdues restent au prix maximal " + JSON.stringify({ l, refus }));
  return `8 situations, ${l.length} réserves : ${t.toFixed(4)} € comptés pour ${ia.facture.toFixed(4)} € qui auraient été facturés`;
});
const construire = async (depenseAvant, pannes = []) => {
  const w = await espace(), ref = V.SPEC.crm({}), prives = ref.ecrans.filter((e) => !e.public), pub = ref.ecrans.find((e) => e.public), propre = (c) => c.slice(c.lastIndexOf("function Ecran"));
  const conception = { concept: "Un suivi commercial simple pour les artisans.", clientele: "Artisans", qui_paie: "L'entreprise", famille: "crm", formules: [{ nom: "Solo", prix: 19, pour: "Seul", inclus: ["Tout"] }], fonctions_cles: ["Pipeline"], ameliorations: [], ecrans: prives.map((e) => ({ id: e.id, titre: e.titre, but: e.but })), pages_publiques: [{ id: pub.id.replace("pub_", ""), titre: pub.titre, but: pub.but }], donnees: ref.collections };
  const dossier = (await bien(base.from("dossiers_projet").insert({ workspace_id: w, origine: "lens", concept: conception.concept, brouillon: { projectName: "Relevia", conception } }).select("id").single())).id;
  if (depenseAvant) await bien(base.from("ia_engagements").insert({ workspace_id: w, projet: V.cleAvant(w, null), phase: "analyse", reserve_eur: depenseAvant, cout_eur: depenseAvant }));
  const job = (await bien(base.from("build_v1_jobs").insert({ workspace_id: w, dossier_id: dossier, statut: "en_cours", plan: { methode: 2, nom: "Relevia" } }).select("id").single())).id; Object.assign(ia, { demandes: 0, facture: 0, pic: 0, suite: [...pannes] });
  repondreIA = (b) => { const outil = b.tools?.[0]?.name, u = (input) => ({ stop_reason: "tool_use", content: [{ type: "tool_use", name: outil, input }] });
    if (outil === "poser_la_structure") return u({ ecrans: prives.map((e) => ({ id: e.id, icone: e.icone, reference: "crm/" + e.id, intention: "Voir l'essentiel.", gere: { contacts: ["contacts"], pipeline: ["affaires"], taches: ["taches"] }[e.id] ?? [] })), pages_publiques: [{ id: pub.id.replace("pub_", ""), lecture: [], ecriture: "contacts", reference: "crm/" + pub.id, intention: "Recevoir une demande." }], collections: [], parcours: [{ fonction: "Pipeline", titre: "Suivre une affaire", etapes: [{ faire: "creer", collection: "affaires" }] }], demo: ref.demo ?? {} });
    if (outil === "poser_la_direction") return u({ direction: "atelier", couleur: "#1D4E89", slogan: "Vos devis suivis", sections: [{ type: "hero", titre: "Vos devis ne dorment plus", texte: "Relancez à temps." }], atouts: [], faq: [] });
    const id = /ÉCRAN À ÉCRIRE : (\w+)/.exec(JSON.stringify(b.messages))?.[1], e = ref.ecrans.find((x) => x.id === id); return { stop_reason: "end_turn", content: [{ type: "text", text: e ? "```js\n" + propre(e.code) + "\n```" : "Oui." }] }; };
  let n = 0, j; do { await bien(base.from("build_v1_jobs").update({ verrou: null }).eq("id", job)); await V.avancerBuild(job); j = await bien(base.from("build_v1_jobs").select("statut, erreur, app_id, journal").eq("id", job).single()); } while (j.statut === "en_cours" && ++n < 8);
  const l = await engages(job); return { ...j, passages: n + 1, engages: l, compte: somme(l), app: j.app_id ? await bien(base.from("saas_apps").select("spec, brouillon, slug").eq("id", j.app_id).single()) : null };
};
await preuve("Construction complète, nouvelle méthode", "RÉEL sur la base, IA fausse", async () => { const r = await construire(0.4); assert.equal(r.statut, "fini", r.erreur + JSON.stringify(r.journal)); assert.ok(r.app.spec.ecrans.every((e) => e.code)); assert.ok(r.compte <= 1.5 && r.compte >= 0.4 + ia.facture - 1e-6, `${r.compte} / ${ia.facture}`); return `${r.app.spec.ecrans.length} écrans écrits en ${r.passages} passage, ${ia.demandes} appels, ${ia.pic} ensemble, ${r.compte.toFixed(3)} € comptés (dont 0,40 € d'analyse)`; });
await preuve("Construction avec pannes de l'IA", "RÉEL sur la base, IA fausse", async () => { const r = await construire(0.3, ["surcharge", null, null, "coupure", "reseau", "surcharge"]); assert.equal(r.statut, "fini", r.erreur + JSON.stringify(r.journal)); assert.ok(r.compte <= 1.5 && r.compte >= 0.3 + ia.facture - 1e-6); return `finie malgré 4 pannes en ${r.passages} passage(s), ${r.compte.toFixed(3)} € comptés, ${ia.facture.toFixed(3)} € facturables`; });
await preuve("Arrêt au plafond, travail gardé", "RÉEL sur la base, IA fausse", async () => { const r = await construire(1.12); assert.equal(r.statut, "erreur"); assert.match(r.erreur, /plafond/); assert.ok(r.compte <= 1.5); return `« ${r.erreur} » ; ${r.compte.toFixed(3)} € comptés`; });

// ---------------------------------------------------------------- 3. Stripe : webhook de Bingoo, droits d'accès, renouvellement
const signer = (ev, secret = SECRET, t = Math.floor(Date.now() / 1000)) => { const brut = JSON.stringify(ev); return new Request("https://preprod.test/stripe", { method: "POST", headers: { "stripe-signature": `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${brut}`).digest("hex")}` }, body: brut }); };
const etatWs = (id) => bien(base.from("workspaces").select("plan, plan_status, period_end, stripe_subscription").eq("id", id).single()), droit = async (id) => (await bien(base.rpc("bingoo_v1_plan", { p_ws: id })));
await preuve("Webhook : signature, activation, refus, renouvellement, résiliation", "SIMULÉ (événements construits)", async () => {
  const id = await espace({ plan: "essai", plan_status: "trialing", stripe_subscription: "", period_end: null }), S = "sub_essai1", jour = Math.floor(Date.now() / 1000), sub = (x = {}) => ({ id: S, object: "subscription", status: "active", metadata: { workspace_id: id, plan: "bingoo_build", periode: "mois" }, items: { data: [{ current_period_end: jour + 30 * 86400 }] }, ...x }), facture = (x = {}) => ({ id: "in_1", object: "invoice", amount_paid: 3499, parent: { subscription_details: { subscription: S, metadata: { workspace_id: id } } }, ...x });
  const envoyer = (type, object) => V.stripeWebhook(signer({ id: "evt_" + randomUUID().slice(0, 8), type, data: { object } })); abonnementsStripe[S] = sub();
  await assert.rejects(V.stripeWebhook(signer({ type: "invoice.paid", data: { object: facture() } }, "whsec_faux")), /Signature/); await assert.rejects(V.stripeWebhook(signer({ type: "invoice.paid", data: { object: facture() } }, SECRET, jour - 900)), /Signature/); assert.equal((await etatWs(id)).plan, "essai", "une fausse signature n'ouvre rien");
  await envoyer("checkout.session.completed", { id: "cs_1", customer: "cus_1", subscription: S, payment_status: "unpaid", metadata: { workspace_id: id, plan: "bingoo_build", periode: "mois" } }); assert.equal((await etatWs(id)).plan_status, "incomplete", "non payé : pas d'accès"); const avant = await droit(id);
  await envoyer("checkout.session.completed", { id: "cs_1", customer: "cus_1", subscription: S, payment_status: "paid", amount_total: 3499, metadata: { workspace_id: id, plan: "bingoo_build", periode: "mois" } }); let e = await etatWs(id); assert.equal(e.plan_status, "active"); assert.ok(e.period_end); const ouvert = await droit(id); assert.notDeepEqual(ouvert, avant, "le paiement ouvre les droits");
  await envoyer("invoice.payment_failed", facture({ id: "in_2" })); assert.equal((await etatWs(id)).plan_status, "past_due"); await envoyer("invoice.paid", facture({ id: "in_2" })); assert.equal((await etatWs(id)).plan_status, "active");
  await envoyer("customer.subscription.updated", sub({ items: { data: [{ current_period_end: jour + 60 * 86400 }] } })); assert.ok(Date.parse((await etatWs(id)).period_end) > Date.parse(e.period_end), "le renouvellement repousse l'échéance");
  await envoyer("customer.subscription.deleted", sub({ id: "sub_ancien", status: "canceled" })); assert.equal((await etatWs(id)).plan_status, "active", "la fin d'un ancien abonnement ne coupe rien"); await envoyer("customer.subscription.deleted", sub({ status: "canceled" })); e = await etatWs(id); assert.equal(e.plan_status, "canceled"); const fin = await droit(id);
  return `signature fausse ou trop vieille refusée ; droits avant ${JSON.stringify(avant)}, payés ${JSON.stringify(ouvert)}, résiliés ${JSON.stringify(fin)} (échéance déjà payée : ${e.period_end})`;
});
if (STRIPE) {
  const api = async (m, c, p) => { const r = await vrai("https://api.stripe.com/v1/" + c, { method: m, headers: { authorization: "Bearer " + STRIPE, "content-type": "application/x-www-form-urlencoded" }, body: p ? new URLSearchParams(p) : undefined }), d = await r.json(); if (!r.ok) throw Object.assign(new Error("Stripe " + c + " : " + d.error?.message), { code: d.error?.code }); assert.notEqual(d.livemode, true, "mode réel interdit"); return d; };
  await preuve("Vrai Stripe : paiement, renouvellement, refus, résiliation, vrais événements au webhook", "RÉEL (mode test)", async () => {
    const id = await espace({ plan: "essai", plan_status: "trialing", stripe_subscription: "", period_end: null }), t0 = Math.floor(Date.now() / 1000), horloge = await api("POST", "test_helpers/test_clocks", { frozen_time: t0, name: "Bingoo préproduction" });
    try {
      const client = await api("POST", "customers", { email: adr("stripe"), test_clock: horloge.id }), carte = async (pm) => { const c = await api("POST", `payment_methods/${pm}/attach`, { customer: client.id }); await api("POST", "customers/" + client.id, { "invoice_settings[default_payment_method]": c.id }); };
      await carte("pm_card_visa"); const prod = await api("POST", "products", { name: "Essai Bingoo" }), prix = await api("POST", "prices", { product: prod.id, currency: "eur", unit_amount: 1900, "recurring[interval]": "month" });
      const M = { "metadata[workspace_id]": id, "metadata[plan]": "bingoo_build", "metadata[periode]": "mois" }, s = await api("POST", "subscriptions", { customer: client.id, "items[0][price]": prix.id, ...M }); assert.equal(s.status, "active");
      const vus = new Set(), rejouer = async () => { const l = (await api("GET", `events?limit=100&created[gte]=${t0 - 60}`)).data.filter((e) => !vus.has(e.id) && (e.data.object.customer === client.id) && /^(invoice\.(paid|payment_failed)|customer\.subscription\.)/.test(e.type)).reverse(); for (const e of l) { vus.add(e.id); await V.stripeWebhook(signer(e)); } return l.map((e) => e.type); };
      const avancer = async (jours) => { const cible = (avancer.t ??= t0); avancer.t = cible + jours * 86400; await api("POST", `test_helpers/test_clocks/${horloge.id}/advance`, { frozen_time: avancer.t }); for (let k = 0; k < 60; k++) { if ((await api("GET", "test_helpers/test_clocks/" + horloge.id)).status === "ready") return; await new Promise((r) => setTimeout(r, 2000)); } throw new Error("horloge Stripe bloquée"); };
      const recus = [await rejouer()]; const e1 = await etatWs(id); assert.equal(e1.plan_status, "active"); await avancer(32); recus.push(await rejouer()); const e2 = await etatWs(id); assert.equal(e2.plan_status, "active"); assert.ok(e2.period_end > e1.period_end, "renouvelé");
      await carte("pm_card_chargeCustomerFail"); await avancer(31); recus.push(await rejouer()); assert.equal((await etatWs(id)).plan_status, "past_due", "carte refusée au renouvellement"); await api("DELETE", "subscriptions/" + s.id); recus.push(await rejouer()); assert.equal((await etatWs(id)).plan_status, "canceled");
      return `horloge de test avancée de 63 jours ; événements réels reçus : ${recus.map((x) => x.join("+")).join(" puis ")}`;
    } finally { await api("DELETE", "test_helpers/test_clocks/" + horloge.id).catch(() => null); }
  });
} else console.log("– Vrai Stripe : NON JOUÉ, secret STRIPE_TEST_KEY absent.");
writeFileSync("preprod-rapport.json", JSON.stringify({ le: new Date().toISOString(), rapport, courriers: courriers.map(({ from, to, subject, text, html }) => ({ from, to, subject, text, html })) }, null, 1)); console.log(`\n${rapport.length - ko} preuves réussies, ${ko} en échec`); process.exit(ko ? 1 : 0);
