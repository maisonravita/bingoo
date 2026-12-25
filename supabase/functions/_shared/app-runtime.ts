// Moteur des SaaS construits par Bingoo! : comptes, équipes et données des applications générées.
// Appelé par la fonction publique « t » (chemin /t/app/<slug>/<action>), depuis l'application qui tourne dans un cadre isolé.
// - Données : partagées par les comptes d'un même espace (équipe), invisibles des autres espaces.
// - Mots de passe hachés (PBKDF2), jeton de session gardé haché.
// - Abonnements : encaissés sur le compte Stripe du créateur (sa clé, gardée côté serveur) ; l'abonnement vaut pour tout l'espace.
// - Pas de nombre maximal de comptes ; les inscriptions sont limitées par adresse IP (anti-abus).
// deno-lint-ignore-file no-explicit-any
// @ts-ignore module JS partagé
// @ts-ignore module JS partagé
import { finPeriode } from "./stripe-evenements.mjs";
// @ts-ignore module JS partagé (testé dans tests/signe.mjs)
import { signeSur } from "./signe.mjs";
// @ts-ignore module JS partagé (testé dans tests/conversion.mjs)
import { suiteEcheance } from "./echeances.ts";
import { etapesAbonnement } from "./conversion.mjs";
import { cleDeTest, ranger, relire } from "./stripe-evenements.mjs";
import { champJeton, completerLigne, memeConfirmation, DRAPEAU, JETON, lisibleParTous } from "./couverture.mjs";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.45.4";

const LIM = { inscriptionsParHeure: 15, rows: 20000, taille: 20000, mailsJourEspace: 100, mailsJourApp: 1000, fichiersEspace: 500, octetsFichier: 4_500_000 };
// Volume mensuel compris par créateur : _shared/quota-ia.mjs. Au-delà : sa propre clé, facturée à lui, jamais à Bingoo.
const IA_JOUR_APP = 60; // sans clé : un seul SaaS ne vide pas l'enveloppe commune
const IA_FERMEE = "L'assistant a atteint son quota du mois. L'éditeur de l'application peut le prolonger.";
const emailOk = (e: unknown) => /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(String(e ?? "").trim());
const hex32 = () => hex(crypto.getRandomValues(new Uint8Array(16)));

const cleCreateur = async (admin: SupabaseClient, appId: string): Promise<string | null> => {
  const { data } = await admin.rpc("saas_cle_lire", { p_app: appId, p_champ: "ia_cle" });
  return data && /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(data) ? data : null;
};
/** Volume compris du créateur (requêtes ET euros, tous ses SaaS) : refuse au bout, prévient le créateur une fois par mois à 80 %. */
async function volumeCompris(admin: SupabaseClient, app: any, refus: string) {
  const [{ data: w }, { data: bu, error }] = await Promise.all([admin.from("workspaces").select("plan").eq("id", app.workspace_id).maybeSingle(), admin.rpc("saas_ia_budget", { p_app: app.id })]);
  if (error || !bu) throw new Err(503, "L'assistant ne répond pas, réessaie dans un instant");
  const { quotaIa } = await import("./quota-ia.mjs");
  const q = quotaIa(w?.plan, bu);
  if (q.alerte) {
    const nom = String(app.spec?.nom ?? "ton SaaS").slice(0, 60);
    const { data: a } = await admin.rpc("saas_ia_prevenir", { p_ws: app.workspace_id, p_texte: `${q.fini ? "IA de tes SaaS en pause" : "Bientôt au bout de l'IA comprise"} : ${q.part} % utilisés ce mois-ci` });
    if (a) {
      const { sendSystem } = await import("./mail.ts");
      await sendSystem({ to: a, subject: q.fini ? "L'assistant IA de ton SaaS est en pause" : "Ton SaaS a utilisé 80 % de son IA comprise", key: `ia-quota-${app.workspace_id}-${new Date().toISOString().slice(0, 7)}`,
        text: `Bonjour,\n\nL'assistant IA de ${nom} est utilisé : ${q.part} % du volume compris dans ton abonnement ce mois-ci (${q.mois} requêtes sur ${q.inclus}).\n\n${q.fini ? "Il est en pause" : "Au bout, il se mettra en pause"} jusqu'au 1er du mois prochain. Pour que tes clients continuent sans coupure, branche ta propre clé Anthropic dans Bingoo : Mon SaaS, onglet Assistant IA. Anthropic te facturera alors directement cette consommation.\n\nL'équipe Bingoo` }).catch(() => null);
    }
  }
  if (q.fini) throw new Err(429, refus);
}
/** Appel sur la clé du créateur : rien n'est imputé à Bingoo!. */
async function iaSurSaCle(cle: string, prompt: string, json: boolean, max: number): Promise<unknown> {
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": cle, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: Deno.env.get("ANTHROPIC_FAST_MODEL") ?? "claude-haiku-5-5", max_tokens: max, messages: [{ role: "user", content: prompt + (json ? "\nRéponds uniquement en JSON valide." : "") }] }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Err(502, r.status === 401 ? "La clé de l'assistant de l'application n'est plus valable : préviens l'éditeur" : "L'assistant ne répond pas, réessaie dans un instant");
  const t = String(j.content?.[0]?.text ?? "").trim();
  if (!json) return t;
  try { return JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch { throw new Err(502, "Réponse illisible, réessaie"); }
}

/** Un e-mail vers un client final (tout de suite ou plus tard), dans les plafonds anti-abus. */
export async function programmerMail(admin: SupabaseClient, app: any, espace: string, m: any, signature: { nom?: string | null; email?: string | null }, garde?: Record<string, unknown>) {
  const a = String(m?.a ?? "").trim().toLowerCase();
  if (!emailOk(a)) throw new Err(400, "Adresse e-mail du destinataire invalide");
  const sujet = String(m?.sujet ?? "").trim().slice(0, 150), texte = String(m?.texte ?? "").trim().slice(0, 6000);
  if (!sujet || !texte) throw new Err(400, "Objet et texte de l'e-mail obligatoires");
  const quand = m?.quand ? new Date(m.quand) : new Date();
  if (isNaN(quand.getTime())) throw new Err(400, "Date d'envoi invalide");
  // Démo : l'envoi est simulé, rien ne part (sinon n'importe quel visiteur enverrait des e-mails depuis l'application)
  if (/@demo\.local$/.test(String(signature.email ?? ""))) return { ok: true, demo: true, a, sujet };
  // Adresses des données d'exemple : jamais d'envoi (ces domaines existent et appartiennent à d'autres)
  if (/@(exemple|example)\.(fr|com|org|net)$|@demo\.local$/.test(a)) throw new Err(400, "C'est une adresse d'exemple : remplacez-la par la vraie adresse de votre client");
  if (quand.getTime() > Date.now() + 400 * 864e5) throw new Err(400, "Date d'envoi trop lointaine");
  const jour = new Date(Date.now() - 864e5).toISOString();
  const [{ count: ce }, { count: ca }] = await Promise.all([
    admin.from("saas_app_envois").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("espace_id", espace).gte("at", jour),
    admin.from("saas_app_envois").select("id", { count: "exact", head: true }).eq("app_id", app.id).gte("at", jour),
  ]);
  // Sans domaine d'envoi à lui, l'app envoie depuis l'adresse partagée de Bingoo! : plafonds plus bas, pour qu'un seul abus
  // n'abîme pas la réputation d'envoi de toutes les applications
  const domPropre = app.email_dom?.statut === "ok";
  const limEspace = Math.min(domPropre ? LIM.mailsJourEspace : 30, await essaiEspace(admin, app, espace) ? ESSAI_MAILS : Infinity), limApp = domPropre ? LIM.mailsJourApp : 200;
  if ((ce ?? 0) >= limEspace || (ca ?? 0) >= limApp) throw new Err(429, domPropre ? "Limite d'e-mails atteinte pour aujourd'hui" : "Limite d'e-mails atteinte pour aujourd'hui, réessayez demain");
  const repeter = ["jour", "semaine", "mois"].includes(m?.repeter) ? m.repeter : null;
  const payload = { texte, bouton: String(m?.bouton ?? "").slice(0, 60), lien: /^https?:\/\//.test(String(m?.lien ?? "")) ? String(m.lien).slice(0, 500) : "", signature: String(signature.nom ?? "").slice(0, 80), repondre: emailOk(signature.email) && !/@demo\.local$/.test(String(signature.email)) ? signature.email : null, repeter, ...(garde ? { garde } : {}) };
  const { data } = await admin.from("saas_app_envois").insert({ app_id: app.id, espace_id: espace, a, sujet, quand: quand.toISOString(), payload }).select("id").single();
  if (quand.getTime() <= Date.now() + 60e3) {
    const { appEnvoisCron } = await import("./app-mails.ts");
    await appEnvoisCron(5, data!.id).catch((e) => console.error("envoi", e));
  }
  return { id: data!.id, quand: quand.toISOString() };
}

const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function pbkdf2(pass: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
const egal = (a: string, b: string) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
const estDemo = (email: string) => /@demo\.local$/.test(email);

class Err extends Error { constructor(public status: number, msg: string, public plus: Record<string, unknown> = {}) { super(msg); } }
const colOk = (c: unknown) => { const s = String(c ?? ""); if (!/^[a-z][a-z0-9_]{0,39}$/.test(s)) throw new Err(400, "Collection invalide"); return s; };
const propre = (d: unknown) => {
  if (!d || typeof d !== "object" || Array.isArray(d)) throw new Err(400, "Données invalides");
  const o = { ...(d as Record<string, unknown>) }; delete o.id; delete o.created_at; delete o.updated_at;
  if (JSON.stringify(o).length > LIM.taille) throw new Err(413, "Élément trop volumineux");
  return o;
};
// _exemple : ligne semée à la création du compte (donnée d'exemple), jamais montrée telle quelle à l'application
const ligne = (r: any) => { const { _exemple, _pour, ...d } = r.data ?? {}; return { ...d, id: r.id, created_at: r.at, updated_at: r.maj }; };
// Champs calculés par le serveur (auteur d'un élément partagé) : jamais enregistrés tels quels
// (et _exemple : une donnée d'exemple modifiée par le membre devient la sienne)
const sansCalcul = (d: any) => { const { _auteur, _auteur_id, _moi, _exemple, _pour, _recu, _paye, _paye_le, _paye_montant, _stripe, ...x } = d ?? {}; return x; };
// Une fiche réglée en ligne : la preuve du paiement et le montant restent tels quels (seul le serveur les écrit)
const MONTANTS = ["montant", "total", "prix_total", "prix", "tarif"];
const gardePaye = (cur: any, nouv: any) => { if (!cur?._paye) return { garde: {}, nouv }; const n = { ...(nouv ?? {}) }; for (const k of MONTANTS) delete n[k]; return { garde: { _paye: cur._paye, _paye_le: cur._paye_le, _paye_montant: cur._paye_montant, _stripe: cur._stripe }, nouv: n }; };

async function session(admin: SupabaseClient, user: any) {
  const jeton = hex(crypto.getRandomValues(new Uint8Array(32)));
  await admin.from("saas_app_users").update({ jeton: await sha(jeton) }).eq("id", user.id);
  return { token: jeton, user: { id: user.id, email: user.email, nom: user.nom } };
}

// ---------------------------------------------------------------- Prix (A/B) et abonnements (Stripe du créateur)
/** Prix d'une formule pour une variante : la variante B affiche les prix du test (écart en %). */
export const prixVariante = (prix: number, variante: string | null | undefined, ab: any) =>
  variante === "B" && ab?.actif && ab?.type !== "essai" ? Math.round(prix * (1 + Number(ab.ecart ?? 20) / 100)) : Number(prix);

async function stripe(key: string, path: string, params?: Record<string, string>, method = "POST") {
  const url = `https://api.stripe.com/v1/${path}${method === "GET" && params ? `?${new URLSearchParams(params)}` : ""}`;
  const r = await fetch(url, { method, headers: { authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" }, body: method === "GET" ? undefined : new URLSearchParams(params ?? {}) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Err(502, `Paiement indisponible : ${d?.error?.message ?? r.status}`);
  return d;
}
// API v2 de Stripe (comptes connectés) : JSON, version fixée
async function stripe2(key: string, path: string, corps?: unknown, method = "POST") {
  const r = await fetch(`https://api.stripe.com/v2/${path}`, { method, headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "stripe-version": "2026-01-28.clover" }, body: corps === undefined ? undefined : JSON.stringify(corps) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Err(502, `Paiement indisponible : ${d?.error?.message ?? r.status}`);
  return d;
}
const regleColApp = (app: any, col: string) => ((app?.spec as any)?.collections ?? []).find((c: any) => c?.nom === col);
const cleStripe = async (admin: SupabaseClient, appId: string) => (await admin.rpc("saas_cle_lire", { p_app: appId, p_champ: "stripe_key" })).data ?? null;
const ACTIF = ["active", "trialing", "past_due"];
const COLS = "id, email, nom, at, stripe_customer, abonnement, verifie_at, espace_id, role, variante, vu_at";

/** Un compte lu en base : ses abonnements de test ne comptent que si le SaaS est encore en mode test. */
const compteLu = (app: any, u: any) => u && { ...u, abonnement: relire(u.abonnement, app.paiement?.test === true) };

/** Accès de l'espace : application gratuite, compte de démo, abonnement en cours, ou essai pas encore terminé. */
function etat(app: any, titulaire: any) {
  const pay = app.paiement ?? {};
  // Test sur la durée d'essai : la variante B a sa propre durée (gardée même après le test pour ceux qui l'ont reçue)
  const jours = titulaire.variante === "B" && app.ab?.type === "essai" && app.ab?.essai_b != null && (app.ab?.actif || !app.ab?.historique) ? Number(app.ab.essai_b) : Number(pay.essai_jours ?? 14);
  const essaiFin = new Date(new Date(titulaire.at).getTime() + jours * 864e5).toISOString();
  const ab = titulaire.abonnement ?? null;
  const demo = estDemo(titulaire.email);
  const acces = !pay.actif || demo || ACTIF.includes(ab?.statut) || Date.now() < new Date(essaiFin).getTime();
  return { acces, payant: !!pay.actif && !demo, essai_fin: essaiFin, abonnement: ab };
}

// Mesure des conversions : ne bloque et ne ralentit jamais une action. Une étape déjà comptée par cette tâche n'est pas renvoyée ; la base garantit l'unicité.
const DEJA_MESURE = new Set<string>();
async function mesurer(admin: SupabaseClient, app: any, etape: string, user: string | null, o: { source?: string; variante?: string; cle?: string | null } = {}) {
  const k = `${user}|${o.cle ?? etape}`; if (user && DEJA_MESURE.has(k)) return;
  const { error } = await admin.rpc("saas_app_etape", { p_app: app.id, p_etape: etape, p_user: user, p_source: o.source ?? "direct", p_variante: o.variante ?? "A", p_cle: o.cle ?? null }).then((r) => r, (e) => ({ error: e }));
  if (!error && user) { if (DEJA_MESURE.size > 5000) DEJA_MESURE.clear(); DEJA_MESURE.add(k); }
}
/** La donnée qui prouve que le SaaS a servi : celle choisie à la conception, sinon celle que l'écran d'accueil montre, sinon la première. */
const colValeur = (app: any) => { const s = (app.spec ?? {}) as any; return s.valeur?.collection ?? s.accueil?.col ?? (s.collections ?? [])[0]?.nom ?? null; };

/** Premier paiement réussi d'un abonné : le créateur est prévenu (une seule fois par SaaS, voir createur-alertes.ts). */
async function premierPaiement(app: any, u: any, abonnement: any) {
  if (abonnement?.statut !== "active" || u.abonnement?.statut === "active" || estDemo(u.email)) return;
  const { alerterCreateur } = await import("./createur-alertes.ts");
  await alerterCreateur(app.id, "premier_abonne");
}

/** Relit l'abonnement chez Stripe (au retour du paiement, puis toutes les 10 minutes au plus). */
async function rafraichir(admin: SupabaseClient, app: any, u: any, force = false) {
  // Accès de précommande encore valable : rien à relire chez Stripe tant qu'il court
  if (u.abonnement?.precommande && (!u.abonnement.fin_periode || new Date(u.abonnement.fin_periode).getTime() > Date.now()) && !force) return u;
  if (!app.paiement?.actif || !u.stripe_customer) return u;
  if (!force && u.verifie_at && Date.now() - new Date(u.verifie_at).getTime() < 10 * 60e3) return u;
  const key = await cleStripe(admin, app.id);
  if (!key) return u; const test = cleDeTest(key);
  // Paiement unique (appli web) : l'accès est acquis dès qu'un paiement réussi existe pour cette app
  if (app.paiement?.modele === "unique") {
    if (u.abonnement?.unique && u.abonnement?.statut === "active") return u;
    try {
      const d = await stripe(key, "payment_intents", { customer: u.stripe_customer, limit: "20" }, "GET");
      const pi = ((d.data ?? []) as any[]).find((x) => x.status === "succeeded" && x.metadata?.app === app.slug);
      const abonnement = pi ? { statut: "active", formule: pi.metadata?.formule ?? null, montant: pi.amount_received / 100, unique: true, fin_periode: null, annule: false, depuis: pi.created ? new Date(pi.created * 1000).toISOString() : null } : u.abonnement ?? null;
      await admin.from("saas_app_users").update({ abonnement: ranger(abonnement, test), verifie_at: new Date().toISOString() }).eq("id", u.id);
      if (!test) await premierPaiement(app, u, abonnement);
      if (!test) for (const [e, cle] of etapesAbonnement(u.abonnement, abonnement)) await mesurer(admin, app, e, u.id, { cle });
      return { ...u, abonnement };
    } catch (e) { console.error("stripe", e); return u; }
  }
  try {
    const d = await stripe(key, "subscriptions", { customer: u.stripe_customer, status: "all", limit: "5" }, "GET");
    const subs = (d.data ?? []) as any[];
    const s = subs.find((x) => ACTIF.includes(x.status)) ?? subs[0];
    const it = s?.items?.data?.[0]?.price;
    const montant = it?.unit_amount != null ? (it.unit_amount / 100) * (it.recurring?.interval === "year" ? 1 / 12 : 1) : null;
    const abonnement = s ? { statut: s.status, formule: s.metadata?.formule ?? null, montant, fin_periode: finPeriode(s), annule: !!s.cancel_at_period_end, depuis: s.start_date ? new Date(s.start_date * 1000).toISOString() : null } : null;
    await admin.from("saas_app_users").update({ abonnement: ranger(abonnement, test), verifie_at: new Date().toISOString() }).eq("id", u.id);
    if (!test) await premierPaiement(app, u, abonnement); // un paiement de test n'est ni un premier abonné, ni une vente dans l'entonnoir
    if (!test) for (const [e, cle] of etapesAbonnement(u.abonnement, abonnement)) await mesurer(admin, app, e, u.id, { cle });
    return { ...u, abonnement };
  } catch (e) { console.error("stripe", e); return u; }
}

// Adresse de retour après paiement : l'adresse de l'application (lien Bingoo!, son domaine, ou là où le créateur héberge le code)
function retourOk(retour: string) {
  try {
    const u = new URL(retour);
    if (u.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(u.hostname)) return null;
    return u.toString();
  } catch { return null; }
}

// Les dates des exemples sont écrites le jour de la construction : on les recale autour d'aujourd'hui (sinon le planning
// de « cette semaine » est vide, et l'app paraît morte quelques semaines plus tard). Décalage = aujourd'hui − date médiane des exemples.
const RE_JOUR = /^(\d{4}-\d{2}-\d{2})(T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/;
export function recalerDemo(demo: Record<string, unknown[]>, ancre?: string | null): Record<string, unknown[]> {
  const jours: number[] = [];
  // Modèles faits main : les exemples sont générés autour du jour de construction (ancre) ; on décale du temps écoulé depuis
  const a = ancre ? Date.parse(String(ancre).slice(0, 10) + "T12:00:00Z") : NaN;
  if (!isNaN(a)) jours.push(a);
  const voir = (v: unknown) => { if (typeof v === "string") { const m = RE_JOUR.exec(v); if (m) { const t = Date.parse(m[1] + "T12:00:00Z"); if (!isNaN(t)) jours.push(t); } } };
  for (const xs of Object.values(demo)) for (const x of Array.isArray(xs) ? xs : []) if (x && typeof x === "object") Object.values(x as object).forEach(voir);
  if (!jours.length) return demo;
  jours.sort((a, b) => a - b);
  const auj = Date.parse(new Date().toISOString().slice(0, 10) + "T12:00:00Z");
  const dec = Math.round((auj - (isNaN(a) ? jours[Math.floor(jours.length / 2)] : a)) / 864e5) * 864e5;
  if (!dec) return demo;
  const decaler = (v: unknown) => { if (typeof v !== "string") return v; const m = RE_JOUR.exec(v); if (!m) return v; const t = Date.parse(m[1] + "T12:00:00Z"); if (isNaN(t)) return v; return new Date(t + dec).toISOString().slice(0, 10) + (m[2] ?? ""); };
  // Jusque dans les champs json (cartes d'un tableau, blocs d'un document…) : leurs dates restent centrées sur aujourd'hui
  const profond = (v: unknown, n = 0): unknown => n > 6 ? v : Array.isArray(v) ? v.map((y) => profond(y, n + 1)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as object).map(([c, y]) => [c, profond(y, n + 1)])) : decaler(v);
  return Object.fromEntries(Object.entries(demo).map(([k, xs]) => [k, Array.isArray(xs) ? xs.map((x) => x && typeof x === "object" && !Array.isArray(x) ? profond(x) : x) : xs]));
}

// Données d'exemple : chaque nouvel espace démarre avec une application vivante
// Espace fictif d'un voisin d'exemple : il « reçoit » les transactions d'exemple envoyées par le membre (personne ne s'y connecte)
const VOISIN_EXEMPLE = "00000000-0000-4000-8000-00000000b1e0";
async function semer(admin: SupabaseClient, app: any, userId: string) {
  // Collections « communauté » : leurs exemples ne sont vus QUE par le membre qui les reçoit (filtrés à la lecture),
  // sinon une place de marché neuve serait vide ; sur un site, jamais d'exemple partagé
  const partage = new Set(((app.spec?.collections ?? []) as any[]).filter((c) => c?.partage === true && Array.isArray(app.spec?.semer)).map((c) => c.nom));
  const parties = new Set(((app.spec?.collections ?? []) as any[]).filter((c) => c?.partage === "parties").map((c) => c.nom));
  // Site : seulement son vrai contenu de départ (services, horaires, coordonnées), jamais de fausses demandes de clients
  const semees = Array.isArray(app.spec?.semer) ? new Set(app.spec.semer as string[]) : null;
  const demo = Object.fromEntries(Object.entries(recalerDemo((app.spec?.demo ?? {}) as Record<string, unknown[]>, app.spec?.demo_ancre)).filter(([k]) => !partage.has(k) && (!semees || semees.has(k))));
  // Les liens entre exemples (client_id: "c1") pointent vers le champ ref : on les remplace par les vrais identifiants
  const refs = new Map<string, string>();
  const items = Object.entries(demo).flatMap(([col, xs]) => /^[a-z][a-z0-9_]{0,39}$/.test(col) && Array.isArray(xs)
    ? xs.slice(0, 60).filter((x) => x && typeof x === "object" && !Array.isArray(x)).map((x: any) => { const id = crypto.randomUUID(); if (x.ref != null) refs.set(String(x.ref), id); return { id, col, x }; }) : []);
  const rangCol = new Map<string, number>();
  const rows = items.map(({ id, col, x }, i) => {
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) if (k !== "ref" && k !== "id" && k !== "cree_le") data[k] = typeof v === "string" && refs.has(v) && /_id$/.test(k) ? refs.get(v) : v;
    // Marquée comme exemple (SaaS seulement : le contenu de départ d'un site est le vrai contenu du gérant) ; une modification par le membre la rend réelle
    if (!semees) data._exemple = true;
    // Transaction d'exemple (réservation, commande…) : elle vise un élément d'exemple du membre, il la voit comme reçue
    // Une sur deux est « envoyée » à un voisin d'exemple (côté locataire, acheteur…), sinon « Mes locations » ou « Mes commandes » paraîtraient vides
    if (parties.has(col)) data._pour = (rangCol.set(col, (rangCol.get(col) ?? -1) + 1).get(col)! % 2 === 1) ? VOISIN_EXEMPLE : userId;
    // cree_le (date d'exemple) : la ligne paraît créée ce jour-là (historique crédible dans les graphiques)
    const cree = typeof x.cree_le === "string" && !isNaN(Date.parse(x.cree_le)) ? new Date(Date.parse(x.cree_le.length === 10 ? x.cree_le + "T10:00:00Z" : x.cree_le) + (i % 9) * 3600e3).toISOString() : null;
    return { id, app_id: app.id, user_id: userId, espace_id: userId, col, data, at: cree ?? new Date(Date.now() - i * 3600e3 * 7).toISOString() };
  });
  if (rows.length) await admin.from("saas_app_rows").insert(rows);
}

/** Site : nombre de lignes d'une collection (chez le gérant et en attente de son accès), avec un filtre sur les données. */
async function compterSite(admin: SupabaseClient, appId: string, col: string, filtre: Record<string, string>, depuis?: string) {
  let a = admin.from("saas_app_rows").select("id", { count: "exact", head: true }).eq("app_id", appId).eq("col", col);
  let b = admin.from("saas_app_attente").select("id", { count: "exact", head: true }).eq("app_id", appId).eq("col", col);
  for (const [k, v] of Object.entries(filtre)) { a = a.eq(`data->>${k}`, v); b = b.eq(`data->>${k}`, v); }
  if (depuis) { a = a.gte("at", depuis); b = b.gte("at", depuis); }
  const [x, y] = await Promise.all([a, b]);
  return (x.count ?? 0) + (y.count ?? 0);
}
/** Site : range une demande ou une inscription chez le gérant, ou en attente de son accès. Une erreur n'est jamais tue. */
async function rangerSite(admin: SupabaseClient, appId: string, proprio: any, col: string, data: Record<string, unknown>) {
  const r = proprio
    ? await admin.from("saas_app_rows").insert({ app_id: appId, user_id: proprio.id, espace_id: proprio.id, col, data }).select("id, data").single()
    : await admin.from("saas_app_attente").insert({ app_id: appId, col, data }).select("id, data").single();
  if (r.error || !r.data) { console.error("site ranger", r.error?.message); throw new Err(500, "L'envoi n'a pas abouti, réessayez dans un instant"); }
  return r.data as { id: string; data: Record<string, unknown> };
}

/** Gérant d'un site : le premier compte titulaire (hors comptes de démonstration). */
async function proprioSite(admin: SupabaseClient, appId: string) {
  const { data } = await admin.from("saas_app_users").select("id, email, nom, espace_id").eq("app_id", appId).eq("role", "admin").not("email", "like", "%@demo.local").order("at").limit(5);
  return ((data ?? []) as any[]).find((u) => !u.espace_id || u.espace_id === u.id) ?? null;
}

// ---------------------------------------------------------------- Équipes : places selon la formule
/** Nombre de places de la formule (« 5 utilisateurs » dans ses avantages) ; null = sans limite. */
function places(app: any, titulaire: any): number | null {
  if (enEssai(app, titulaire)) return ESSAI_PLACES;
  if (!app.paiement?.actif || !["active", "trialing", "past_due"].includes(titulaire.abonnement?.statut)) return null;
  const f = (app.spec?.formules ?? []).find((x: any) => x.nom === titulaire.abonnement?.formule);
  for (const t0 of f?.inclus ?? []) {
    // « Plus de 5 utilisateurs » = pas de limite haute ; « de 2 à 5 utilisateurs » = 5
    if (/plus de|au-del[àa]|à partir de|illimit/i.test(String(t0))) continue;
    const t = String(t0).replace(/(\d+)\s*(?:à|-)\s*(\d+)/, "$2");
    const m = String(t).match(/(\d+)\s*(utilisateurs?|membres?|collaborateurs?|si[eè]ges?|comptes?|personnes?|intervenants?|praticiens?|employ[ée]s?|salari[ée]s?|techniciens?|agents?|places?)\b/i);
    if (m) return Number(m[1]);
    if (/(1|un) seul utilisateur|utilisateur unique/i.test(String(t))) return 1;
  }
  return null;
}
const ROLES = ["admin", "membre", "lecture"];

async function essaiEspace(admin: SupabaseClient, app: any, espace: string) { if (!app.paiement?.actif || !essaiReglable(app)) return false; const { data } = await admin.from("saas_app_users").select("abonnement").eq("id", espace).maybeSingle(); return enEssai(app, compteLu(app, data) ?? {}); }
// ---------------------------------------------------------------- Quotas : « 10 témoignages », « 40 000 mots par mois »…
const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const racine = (s: string) => sansAccent(s).replace(/[^a-z]/g, "").replace(/(aux|eaux|s|x)$/, "");
/** Essai des SaaS construits avec les règles métier : les fonctions de la formule du milieu, dans les volumes de la première. Le créateur choisit une autre formule ou un autre volume dans ses réglages de paiement. */
const essaiReglable = (app: any) => Number(app.spec?.metier?.version) >= 3, abonne = (t: any) => ["active", "trialing", "past_due"].includes(t?.abonnement?.statut), payantes = (fs: any[]) => [...(fs ?? [])].filter((x) => Number(x.prix) > 0).sort((a, b) => Number(a.prix) - Number(b.prix));
const formuleEssai = (fs: any[], pay: any) => { const p = payantes(fs); return p.find((x) => x.nom === pay?.essai_formule) ?? p[Math.floor(p.length / 2)] ?? null; };
const enEssai = (app: any, t: any) => !!app.paiement?.actif && essaiReglable(app) && !abonne(t) && !(app.spec?.formules ?? []).some((x: any) => Number(x.prix) === 0);
const ESSAI_FICHES = 200, ESSAI_PLACES = 3, ESSAI_MAILS = 20, ESSAI_IA = 15; // ce qui coûte à chaque usage reste borné tant que personne ne paie
/** La formule qui s'applique : celle de l'abonnement, sinon la formule gratuite (prix 0) s'il y en a une. */
function formuleDe(app: any, titulaire: any) {
  const fs = (app.spec?.formules ?? []) as any[];
  if (["active", "trialing", "past_due"].includes(titulaire?.abonnement?.statut)) return fs.find((x) => x.nom === titulaire.abonnement?.formule) ?? null;
  return fs.find((x) => Number(x.prix) === 0) ?? (essaiReglable(app) ? formuleEssai(fs, app.paiement) : null);
}
/** Une fonction vendue avec une formule supérieure (« responsable par tâche ») : le champ ou la donnée qui la porte est réservé. Rend la phrase à montrer, ou null. */
function horsFormule(app: any, titulaire: any, col: string, data: Record<string, unknown>, avant: Record<string, unknown> | null = null): string | null {
  if (!app.paiement?.actif || !(Number(app.spec?.metier?.version) >= 3)) return null;
  const f = formuleDe(app, titulaire), def = ((app.spec.collections ?? []) as any[]).find((c) => c.nom === col); if (!f || !def) return null;
  const parts = (x: any) => ((x.inclus ?? []) as string[]).flatMap((t) => String(t).split(/,| et |:/)).map((t) => t.trim()).filter((t) => t && !/\d|illimit/i.test(t)), mots = new Set(((f.inclus ?? []) as string[]).flatMap((t) => String(t).split(/[^\p{L}]+/u)).map(racine));
  for (const g of ((app.spec.formules ?? []) as any[]).filter((x) => Number(x.prix) > Number(f.prix)).sort((a, b) => Number(a.prix) - Number(b.prix))) for (const t of parts(g)) {
    const m = racine(t.split(/\s+/)[0]); if (m.length < 5 || mots.has(m)) continue;
    if (!avant && racine(col) === m) return `« ${def.label ?? col} » fait partie de la formule ${g.nom}.`;
    const c = (def.champs ?? []).find((x: any) => racine(x.nom) === m); if (c && String(data[c.nom] ?? "").trim() && String(data[c.nom]) !== String(avant?.[c.nom] ?? "")) return `« ${t.replace(/^./, (y) => y.toUpperCase())} » fait partie de la formule ${g.nom}.`;
  }
  return null;
}
/** Limite de la formule pour une collection (le nom de la limite ressemble au nom ou au libellé de la collection). */
type Quota = { max: number; mot: string; mois: boolean; formule: string };
function quota(app: any, titulaire: any, col: string): Quota | null {
  if (!app.paiement?.actif) return null;
  const f = formuleDe(app, titulaire), q = quotaDe(app, f, col); if (!enEssai(app, titulaire)) return q;
  const label = String((app.spec.collections ?? []).find((c: any) => c.nom === col)?.label ?? col).toLowerCase(), petit = quotaDe(app, payantes(app.spec.formules)[0], col), choisi = Number(app.paiement.essai_fiches) || 0;
  const max = Math.min(choisi || Math.max(3, petit?.max ?? ESSAI_FICHES), q?.max ?? Infinity);
  return { max, mot: q?.mot ?? label, mois: !choisi && !!(q ?? petit)?.mois, formule: "" };
}
function quotaDe(app: any, f: any, col: string): Quota | null {
  const def = ((app.spec?.collections ?? []) as any[]).find((c) => c.nom === col);
  if (!f || !def) return null;
  const noms = [col, ...String(col).split("_"), ...String(def.label ?? "").split(/\s+/)].map(racine).filter((x) => x.length >= 3);
  for (const t of (f.inclus ?? []) as string[]) {
    if (/illimit|plus de|au-del[àa]|à partir de/i.test(String(t))) continue;
    const m = String(t).replace(/(\d+)\s*(?:à|-)\s*(\d+)/, "$2").match(/(\d[\d\s\u202f.]*)\s+([a-zà-ÿ'’-]+)/i);
    if (!m) continue;
    const mot = racine(m[2]);
    if (mot.length < 3 || !noms.some((n) => n === mot || n.startsWith(mot) || mot.startsWith(n))) continue;
    const max = Number(m[1].replace(/[^\d]/g, ""));
    if (!Number.isFinite(max) || max <= 0) continue;
    return { max, mot: m[2], mois: /par mois|\/\s*mois|mensuel/i.test(String(t)), formule: String(f.nom) };
  }
  return null;
}
/** Règles du métier (spec.metier) : la phrase à montrer si l'enregistrement les contredit, sinon les données complétées par le serveur (montants, numéro, histoire). Les SaaS livrés avant n'ont pas de spec.metier. */
async function regleMetier(admin: SupabaseClient, app: any, espace: string, col: string, avant: Record<string, unknown> | null, apres: Record<string, unknown>, moi: { id: string; at?: string } | null = null): Promise<{ erreur: string | null; donnees: Record<string, unknown>; manque?: string[] }> {
  const metier = app.spec?.metier; if (!metier) return { erreur: null, donnees: apres };
  const [{ controler }, { deriverFamille, lecturesFamille, neuveCle }, { deriverExigences, lecturesExigences, champsManquants }] = await Promise.all([import("./metier.mjs"), import("./metier-familles.mjs"), import("./regles-metier.mjs")]), p = metier.periode?.col === col ? metier.periode : null, lieu = p && String(apres[p.ressource.champ] ?? "");
  const lire = (c: string) => admin.from("saas_app_rows").select("id, data, at").eq("app_id", app.id).eq("espace_id", espace).eq("col", c);
  // shortcut: 1 000 lignes relues à chaque enregistrement, à borner par date si un client dépasse ce volume
  const [v, l] = lieu ? await Promise.all([lire(col).eq(`data->>${p.ressource.champ}`, lieu).limit(1000), p.ressource.parId ? lire(p.ressource.col).eq("id", lieu).limit(1) : lire(p.ressource.col).eq(`data->>${p.ressource.nom}`, lieu).limit(1)]) : [{ data: [] }, { data: [] }];
  const lus = Object.fromEntries(await Promise.all(([...lecturesFamille(metier, col, apres), ...lecturesExigences(metier, col, apres, moi?.id ?? null)] as any[]).map(async (x) => { let q = lire(x.col); if (x.id) { if (!/^[0-9a-f-]{36}$/.test(x.id)) return [x.cle, []]; q = q.eq("id", x.id); } else if (x.champ) q = q.eq(`data->>${x.champ}`, x.valeur); return [x.cle, (await q.order("at", { ascending: false }).limit(1000)).data ?? []]; })));
  // Après coup (deux enregistrements au même instant) : seules les fiches plus anciennes comptent, une des deux reste donc toujours
  const anciens = (xs: any[]) => xs.filter((x) => !moi?.at || x.at < moi.at || (x.at === moi.at && x.id < moi.id));
  if (lus.memes) lus.memes = anciens(lus.memes);
  const erreur = controler(metier, col, { avant, apres, id: moi?.id ?? null, voisins: anciens((v.data ?? []) as any[]), ressource: ((l.data ?? []) as any[])[0]?.data ?? null, lus }) as string | null;
  if (!erreur && metier.echeance?.col === col) { const { deriverEcheance } = await import("./echeances.mjs"); apres = deriverEcheance(metier.echeance, col, { avant, apres }) as Record<string, unknown>; }
  // La fiche qui ouvre une page privée a toujours sa clé : le lien d'un e-mail n'est jamais vide
  { const k = (metier.cles ?? []).find((x: any) => x.col === col); if (k && !apres[k.jeton]) apres = { ...apres, [k.jeton]: neuveCle() }; }
  return { erreur, ...(erreur ? { manque: champsManquants(metier, col, { avant, apres }) as string[] } : {}), donnees: erreur ? apres : deriverExigences(metier, col, { avant, apres: deriverFamille(metier, col, { avant, apres, lus }) }) as Record<string, unknown> };
}
/** Deux factures émises au même instant auraient le même numéro : la plus récente prend le suivant. */
async function numeroUnique(admin: SupabaseClient, app: any, espace: string, col: string, ligne: any) {
  const f = Object.values(app.spec?.metier?.familles ?? {}).find((x: any) => x.col === col && x.lignes && x.numero) as any; if (!f || !ligne?.data?.[f.numero]) return ligne;
  for (let k = 0; k < 5; k++) {
    const { data } = await admin.from("saas_app_rows").select("id").eq("app_id", app.id).eq("espace_id", espace).eq("col", col).eq(`data->>${f.numero}`, String(ligne.data[f.numero])).order("id").limit(2);
    if ((data ?? []).length < 2 || (data as any)[0].id === ligne.id) return ligne;
    const m = await regleMetier(admin, app, espace, col, null, { ...ligne.data, [f.numero]: "" }), neuf = { ...ligne.data, [f.numero]: m.donnees[f.numero] };
    await admin.from("saas_app_rows").update({ data: neuf }).eq("id", ligne.id); ligne = { ...ligne, data: neuf };
  }
  return ligne;
}
/** Page ouverte par le lien d'un client : les lignes qui lui appartiennent, retrouvées par les liens entre données. null : la donnée n'est pas privée. rend : le champ voulu à la place de l'identifiant. */
async function lignesPrivees(admin: SupabaseClient, app: any, espace: string, page: any, col: string, jeton: string, rend: string | null = null): Promise<string[] | null> {
  if (!app.spec?.metier) return null; // SaaS livrés avant les règles métier : inchangés
  // Un vélo prêté, une chambre : le client ne voit que ce qui figure dans SES réservations, jamais tout le parc
  { const p = app.spec.metier.familles?.travaux && app.spec.metier.periode; if (p && col === p.ressource.col && p.ressource.parId && (page.lecture ?? []).includes(p.col)) { const x = await lignesPrivees(admin, app, espace, page, p.col, jeton, p.ressource.champ); if (x) return x.filter(Boolean); } }
  const { cheminPrive, cleFiche } = await import("./metier-familles.mjs"), fiche = cleFiche(app.spec, page, col) as string | null, { champActif, lienOuvert } = await import("./regles-metier.mjs"), chemin = (fiche ? [{ col, jeton: fiche, actif: champActif((app.spec.collections ?? []).find((c: any) => c.nom === col)) }] : cheminPrive(app.spec, page, col)) as any[] | null; if (!chemin) return null; if (jeton.length < 6) return [];
  const lire = (c: string) => admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", c), bout = chemin.at(-1);
  let L = ((await lire(bout.col).eq(`data->>${bout.jeton}`, jeton).limit(20)).data ?? []) as any[];
  L = L.filter((y) => lienOuvert(y.data, bout.actif)); // espace fermé par le professionnel : son lien ne montre plus rien et n'envoie plus rien
  for (const x of chemin.slice(0, -1).reverse()) { if (!L.length) return []; const l = x.lien, v = [...new Set(L.map((y) => l.parId ? y.id : String(y.data[l.nom] ?? "")).filter(Boolean))] as string[];
    // Deux clients du même nom, reliés par leur nom : impossible de savoir à qui est la ligne, elle n'est montrée à personne
    if (!l.parId && (((await lire(l.col).in(`data->>${l.nom}`, v).limit(v.length + 1)).data ?? []) as any[]).length > v.length) return [];
    L = v.length ? ((await lire(x.col).in(`data->>${l.champ}`, v).limit(1000)).data ?? []) as any[] : []; }
  return L.map((y) => rend ? String(y.data[rend] ?? "") : y.id);
}
/** La réponse d'un client à un contenu qui l'attendait. */
async function appliquerValidation(admin: SupabaseClient, app: any, espace: string, col: string, ligne: Record<string, unknown>) {
  const FM = app.spec?.metier?.familles; if (!FM?.contenus?.validation && !FM?.travaux?.reponse && !FM?.devis?.reponse) return; const { effetValidation } = await import("./metier-familles.mjs"), e = effetValidation(app.spec.metier, col, ligne) as any; if (!e) return;
  let q = admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", e.col); q = e.id ? q.eq("id", e.id) : q.eq(`data->>${e.champ}`, e.valeur);
  const x = ((await q.limit(1)).data as any)?.[0]; if (!x || x.data[e.statut] !== e.si) return;
  const neuf = { ...x.data, [e.statut]: e.vers, ...(e.plus ?? {}) }, { data: fait } = await admin.from("saas_app_rows").update({ data: neuf, maj: new Date().toISOString() }).eq("id", x.id).eq(`data->>${e.statut}`, e.si).select("id");
  if (fait?.length) await suiteTravaux(admin, app, espace, espace, e.col, x.data, { id: x.id, data: neuf }); // une seule des deux réponses simultanées passe ici
}
/** Travail chiffré : une ligne ajoutée ou retirée refait le total ; un devis accepté sort ses pièces du stock, une seule fois. */
async function suiteTravaux(admin: SupabaseClient, app: any, espace: string, userId: string, col: string, avant: any, ligne: any) {
  const f = app.spec?.metier?.familles?.travaux, s = app.spec?.metier?.familles?.stock; if (!f || ![f.col, f.postes.col].includes(col)) return;
  const p = f.postes, lire = (c: string) => admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", c), postes = async (v: string) => ((await lire(p.col).eq(`data->>${p.lien.champ}`, v).limit(500)).data ?? []) as any[];
  if (col === p.col) { const { totalPostes } = await import("./metier-familles.mjs"); for (const v of new Set([avant?.[p.lien.champ], ligne?.data?.[p.lien.champ]].filter(Boolean).map(String))) { const x = ((await (p.lien.parId ? lire(f.col).eq("id", v) : lire(f.col).eq(`data->>${f.nom}`, v)).limit(1)).data as any)?.[0]; if (x) await admin.from("saas_app_rows").update({ data: { ...x.data, [f.total]: totalPostes(f, (await postes(v)).map((y) => y.data)) }, maj: new Date().toISOString() }).eq("id", x.id); } return; }
  if (ligne.data[f.statut] !== f.accepte || avant?.[f.statut] === f.accepte || avant?.[f.accepte_le] || !p.piece || !s?.mouvements || p.piece.col !== s.col) return;
  const m = s.mouvements, auj = new Date().toISOString().slice(0, 10);
  for (const y of await postes(p.lien.parId ? ligne.id : String(ligne.data[f.nom]))) { const v = String(y.data[p.piece.champ] ?? ""), n = Number(y.data[p.quantite]) || 0; if (!v || n <= 0) continue;
    const art = ((await (p.piece.parId ? lire(s.col).eq("id", v) : lire(s.col).eq(`data->>${s.nom}`, v)).limit(1)).data as any)?.[0]; if (!art) continue; const q = Math.min(n, Math.max(0, Number(art.data[s.quantite]) || 0)), motif = `Devis accepté : ${ligne.data[f.nom]}${q < n ? ` (il manque ${n - q})` : ""}`; if (!q) continue;
    const mvt = { [m.lien.champ]: m.lien.parId ? art.id : art.data[s.nom], [m.type]: m.sortie, [m.quantite]: q, ...(m.date ? { [m.date]: auj } : {}), ...(m.motif ? { [m.motif]: motif } : {}) };
    try { await appliquerEffet(admin, app, espace, m.col, mvt); await admin.from("saas_app_rows").insert({ app_id: app.id, user_id: userId, espace_id: espace, col: m.col, data: mvt }); } catch (e) { console.error("sortie de stock", (e as Error).message); } } // l'accord du client n'est jamais perdu pour un article manquant
}
/** Un visiteur laisse son nom et son adresse avec sa demande : sa fiche est retrouvée ou créée, et la demande y est rattachée. */
async function rattacherVisiteur(admin: SupabaseClient, app: any, titulaire: any, espace: string, col: string, data: Record<string, unknown>) {
  const f = Object.values(app.spec?.metier?.familles ?? {}).find((x: any) => x.col === col) as any, k = f?.client; if (!k?.col || !k.email || String(data[k.champ] ?? "").trim()) return;
  const lu = (r: RegExp) => String(Object.entries(data).find(([n, v]) => r.test(n) && typeof v === "string" && v.trim())?.[1] ?? "").trim().slice(0, 200), mail = lu(/^(client_|contact_|votre_)?e?-?mail$/i).toLowerCase(), nom = lu(/^(client_|contact_|votre_)?nom(_complet)?$/i); if (!emailOk(mail)) return;
  const lire = () => admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", k.col); let c = ((await lire().eq(`data->>${k.email}`, mail).limit(1)).data as any)?.[0];
  if (!c) { try { await verifierQuota(admin, app, titulaire, espace, k.col, true); } catch { return; } const def = (app.spec.collections ?? []).find((x: any) => x.nom === k.col), jeton = (def?.champs ?? []).find((x: any) => /^(jeton|token|code_acces|cle_acces)(_|$)/.test(x.nom))?.nom; c = (await admin.from("saas_app_rows").insert({ app_id: app.id, user_id: espace, espace_id: espace, col: k.col, data: { [k.nom]: nom || mail, [k.email]: mail, ...(k.telephone ? { [k.telephone]: lu(/telephone|portable/i) } : {}), ...(jeton ? { [jeton]: crypto.randomUUID().replace(/-/g, "").slice(0, 24) } : {}) } }).select("id, data").single()).data; }
  if (c) data[k.champ] = k.parId ? (c as any).id : (c as any).data[k.nom];
}
/** Une affaire gagnée devient un client, une seule fois : même adresse ou même nom, la fiche existante est gardée. */
async function convertirAffaire(admin: SupabaseClient, app: any, titulaire: any, userId: string, espace: string, col: string, avant: any, ligne: any) {
  const c = app.spec?.metier?.conversion; if (!c || c.de !== col || ligne[c.champ] !== c.gagne || avant?.[c.champ] === c.gagne) return null;
  const d: Record<string, unknown> = Object.fromEntries(Object.entries(c.champs as Record<string, string>).map(([a, b]) => [a, ligne[b] ?? ""])); if (!String(d[c.nom] ?? "").trim()) d[c.nom] = d[c.email] ?? ""; if (!String(d[c.nom] ?? "").trim()) return null;
  const lire = () => admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", c.vers);
  for (const k of [c.email, c.nom]) if (k && String(d[k] ?? "").trim()) { const deja = ((await lire().eq(`data->>${k}`, String(d[k])).limit(1)).data as any)?.[0]; if (deja) return { id: deja.id, nom: String(deja.data[c.nom]), deja: true }; }
  try { await verifierQuota(admin, app, titulaire, espace, c.vers); } catch (e) { return { refus: (e as Error).message }; } // l'affaire reste gagnée, le message dit pourquoi la fiche manque
  if (c.jeton) d[c.jeton] = crypto.randomUUID().replace(/-/g, "").slice(0, 24); if (c.actif) d[c.actif] = true; if (c.depuis) d[c.depuis] = new Date().toISOString().slice(0, 10);
  const { data } = await admin.from("saas_app_rows").insert({ app_id: app.id, user_id: userId, espace_id: espace, col: c.vers, data: d }).select("id").single();
  return data ? { id: (data as any).id, nom: String(d[c.nom]) } : null;
}
/** Un mouvement de stock change la quantité de l'article, sans perdre celui qu'un collègue enregistre au même instant. */
async function appliquerEffet(admin: SupabaseClient, app: any, espace: string, col: string, ligne: Record<string, unknown>) {
  if (!app.spec?.metier?.familles?.stock) return;
  const { effetFamille } = await import("./metier-familles.mjs"), e = effetFamille(app.spec.metier, col, ligne) as any; if (!e) return;
  for (let k = 0; k < 6; k++) {
    let q = admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", e.col); q = e.id ? q.eq("id", e.id) : q.eq(`data->>${e.champ}`, e.valeur);
    const { data } = await q.limit(1), x = (data as any)?.[0]; if (!x) throw new Err(409, "Cet article n'existe plus.");
    const avant = Number(x.data[e.quantite]) || 0, apres = Math.round((avant + e.delta) * 1000) / 1000; if (apres < 0) throw new Err(409, `Il ne reste que ${avant} en stock.`);
    let w = admin.from("saas_app_rows").update({ data: { ...x.data, [e.quantite]: apres }, maj: new Date().toISOString() }).eq("id", x.id); w = x.data[e.quantite] == null ? w.is(`data->>${e.quantite}`, null) : w.eq(`data->>${e.quantite}`, String(x.data[e.quantite]));
    const { data: ok } = await w.select("id"); if (ok?.length) return;
  }
  throw new Err(409, "Cet article change en même temps ailleurs : réessayez.");
}
async function verifierQuota(admin: SupabaseClient, app: any, titulaire: any, espace: string, col: string, publicPage = false) {
  const q = quota(app, titulaire, col);
  if (!q) return;
  let r = admin.from("saas_app_rows").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("espace_id", espace).eq("col", col);
  if (q.mois) { const d = new Date(); r = r.gte("at", new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString()); }
  const { count } = await (essaiReglable(app) ? r.is("data->>_exemple", null) : r); // les exemples offerts ne mangent pas la limite
  if ((count ?? 0) < q.max) return;
  if (publicPage) throw new Err(403, "Cette page n'accepte plus d'envois pour le moment");
  if (!q.formule) throw new Err(403, `Votre essai va jusqu'à ${q.max.toLocaleString("fr-FR")} ${q.mot}${q.mois ? " par mois" : ""} : choisissez une formule pour continuer.`);
  throw new Err(403, `Votre formule ${q.formule} compte ${q.max.toLocaleString("fr-FR")} ${q.mot}${q.mois ? " par mois" : ""} : passez à la formule supérieure pour en ajouter.`);
}

// ---------------------------------------------------------------- Application installable (manifeste et icône)
const echap = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export async function appFichier(admin: SupabaseClient, slug: string, quoi: string): Promise<{ status: number; type: string; body: string }> {
  const { data: app } = await admin.from("saas_apps").select("slug, spec, domaine, domaine_statut, icones").eq("slug", slug).maybeSingle();
  const s = (app?.spec ?? {}) as any;
  if (!app || !s.ecrans?.length) return { status: 404, type: "text/plain", body: "introuvable" };
  const couleur = /^#[0-9a-f]{6}$/i.test(s.couleur ?? "") ? s.couleur : "#4F46E5";
  const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/t/app/${slug}`;
  if (quoi === "icone.svg") {
    const dessin = signeSur(s.signe);
    if (dessin) return { status: 200, type: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" color="#fff" fill="#fff"><rect width="512" height="512" rx="112" fill="${couleur}"/><g transform="translate(88 88) scale(7)">${dessin}</g></svg>` };
    return { status: 200, type: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${couleur}"/><text x="256" y="340" font-family="Inter,Arial,sans-serif" font-size="280" font-weight="800" fill="#fff" text-anchor="middle">${echap(String(s.nom ?? "S").slice(0, 1).toUpperCase())}</text></svg>` };
  }
  // Badge « revenu vérifié par Bingoo! » à poser sur son site (seulement si le créateur affiche son SaaS dans le monde)
  if (quoi === "badge.svg") {
    const { data: a } = await admin.from("saas_apps").select("id, public").eq("slug", slug).single();
    const { data: mrr } = a?.public ? await admin.rpc("saas_app_mrr", { p_app: a.id }) : { data: null };
    const txt = a?.public ? `${Math.round(Number(mrr ?? 0)).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")} € / mois` : "Construit avec Bingoo!";
    const w = 132 + txt.length * 7.4;
    return { status: 200, type: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="36" viewBox="0 0 ${Math.round(w)} 36"><rect width="100%" height="36" rx="10" fill="#15161A"/><rect x="4" y="4" width="28" height="28" rx="8" fill="${couleur}"/><text x="18" y="24" font-family="Inter,Arial,sans-serif" font-size="15" font-weight="800" fill="#fff" text-anchor="middle">${echap(String(s.nom ?? "S").slice(0, 1).toUpperCase())}</text><text x="40" y="15" font-family="Inter,Arial,sans-serif" font-size="9.5" fill="#F6A06B" font-weight="700">${a?.public ? "REVENU VÉRIFIÉ PAR BINGOO!" : echap(String(s.nom ?? ""))}</text><text x="40" y="28" font-family="Inter,Arial,sans-serif" font-size="12.5" fill="#fff" font-weight="800">${echap(txt)}</text></svg>` };
  }
  if (quoi === "manifest") {
    const propre = app.domaine_statut === "ok" && app.domaine;
    const debut = propre ? "/" : `/?app=${slug}#/app/${slug}`;
    const ic = (app.icones ?? {}) as any;
    // Icônes PNG (rendues par Bingoo! à la couleur de l'app) : exigées par Android et iOS ; l'SVG reste en secours
    const icons = [
      ...(ic.u192 ? [{ src: ic.u192, sizes: "192x192", type: "image/png", purpose: "any" }] : []),
      ...(ic.u512 ? [{ src: ic.u512, sizes: "512x512", type: "image/png", purpose: "any" }, { src: ic.u512, sizes: "512x512", type: "image/png", purpose: "maskable" }] : []),
      { src: `${base}/icone.svg`, sizes: "any", type: "image/svg+xml", purpose: "any" },
    ];
    // Raccourcis (appui long sur l'icône) : les premiers écrans de l'app
    const raccourci = (id: string) => propre ? `/?ecran=${id}` : `/?app=${slug}&ecran=${id}#/app/${slug}`;
    return { status: 200, type: "application/manifest+json", body: JSON.stringify({
      id: propre ? "/" : `/?app=${slug}`, name: s.nom, short_name: String(s.nom ?? "").slice(0, 12), description: s.pitch ?? "",
      start_url: debut, scope: "/", display: "standalone", display_override: ["standalone", "minimal-ui"], orientation: "any",
      background_color: "#F8FAFC", theme_color: couleur, lang: "fr", categories: ["business", "productivity"], icons,
      shortcuts: (s.ecrans ?? []).filter((e: any) => e.code).slice(0, 4).map((e: any) => ({ name: e.titre, url: raccourci(e.id), ...(ic.u192 ? { icons: [{ src: ic.u192, sizes: "192x192", type: "image/png" }] } : {}) })),
    }) };
  }
  return { status: 404, type: "text/plain", body: "introuvable" };
}

// ---------------------------------------------------------------- API
// Actions permises tant que le SaaS n'est pas en ligne (offre gratuite) : la démo animée et la lecture/écriture de ses
// données d'exemple (compte de démo jetable). Tout le reste (inscription, paiement, IA, e-mails, fichiers) attend l'abonnement.
/** La ligne préparée par l'équipe que cette réponse complète : par son lien personnel, ou, pour une confirmation (présence cochée), même personne, même date, même créneau.
 *  Sinon null, et la réponse est ajoutée. */
async function ligneAttendue(admin: SupabaseClient, app: any, espace: string, col: string, def: any, jeton: string, envoi: Record<string, any>) {
  const cle = champJeton(def); if (!cle) return null;
  const { champActif, lienOuvert } = await import("./regles-metier.mjs"), actif = champActif(def, !!app.spec?.metier), fiches = () => admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", col);
  const signer = (l: any) => {
    const complete = completerLigne(def, l.data, envoi); if (!complete) return null;
    if (l.data._repondu || JSON.stringify(complete) === JSON.stringify(l.data)) throw new Err(409, "Votre réponse est déjà enregistrée.");
    return { ligne: l, data: complete };
  };
  if (jeton.length >= 6) {
    const equipe = (((await fiches().eq(`data->>${cle}`, jeton).limit(3)).data ?? []) as any[]).filter((l) => l.data?._public !== true);
    if (equipe.length === 1) { if (!lienOuvert(equipe[0].data, actif)) throw new Err(403, "Ce lien n'est plus actif."); const x = signer(equipe[0]); if (x) return x; }
  }
  const date = ((def.champs ?? []) as any[]).find((c) => c.type === "date" && envoi[c.nom])?.nom; if (!date || !((def.champs ?? []) as any[]).some((c) => c.type === "booleen" && envoi[c.nom] === true)) return null;
  const memes = (((await fiches().eq(`data->>${date}`, String(envoi[date])).limit(300)).data ?? []) as any[]).filter((l) => memeConfirmation(def, l.data, envoi) && lienOuvert(l.data, actif));
  return memes.length === 1 ? signer(memes[0]) : memes.length ? (() => { throw new Err(409, "Votre réponse est déjà enregistrée."); })() : null;
}
export const ACTIONS_APERCU = new Set(["demo", "me", "list", "get", "add", "update", "remove", "logout", "vue", "site-info", "public-info", "public-list", "agenda", "tableur", "vider-exemples", "equipe"]);
export async function appApi(admin: SupabaseClient, req: Request, slug: string, action: string): Promise<{ status: number; body: unknown }> {
  try {
    if (!/^[a-z0-9-]{3,60}$/.test(slug)) throw new Err(404, "Application introuvable");
    const { data: app } = await admin.from("saas_apps").select("id, slug, workspace_id, spec, statut, paiement, domaine, domaine_statut, ab, email_dom, emails, validation, connexions, attente_validation").eq("slug", slug).maybeSingle();
    // Page de précommande (avant la construction) : seulement la liste d'attente et la précommande
    const enValidation = !!(app as any)?.validation?.actif && !(app?.spec as any)?.ecrans?.length;
    if (!app || (!(app.spec as any)?.ecrans?.length && !enValidation) || ["remplace", "retire"].includes(String(app.statut))) throw new Err(404, "Application introuvable");
    // Créateur dont l'abonnement Bingoo! est arrêté depuis plus de 5 jours : service en pause, données conservées
    if (action !== "vue") { const { data: susp } = await admin.rpc("saas_proprio_suspendu", { p_ws: app.workspace_id }); if (susp) throw new Err(503, "Ce service est momentanément indisponible."); }
    // Créateur en offre gratuite (V1) : le SaaS n'est pas encore en ligne. Seule la démo reste utilisable (aperçu du créateur
    // dans son bureau) : aucune vraie inscription, aucun paiement, aucun appel à l'IA, aucun envoi, aucun fichier.
    // Construit mais pas encore validé par son créateur : même règle, rien de réel avant « Publier »
    if (!ACTIONS_APERCU.has(action) && (app as any).attente_validation) throw new Err(503, "Ce SaaS n'est pas encore en ligne.");
    if (!ACTIONS_APERCU.has(action)) { const { data: verrou } = await admin.rpc("saas_app_verrouille", { p_ws: app.workspace_id }); if (verrou) throw new Err(503, "Ce SaaS n'est pas encore en ligne."); }
    const b = JSON.parse((await req.text()).slice(0, 60000) || "{}");
    const variante = b.variante === "B" && (app.ab as any)?.actif ? "B" : "A";

    // Visite de la page d'accueil (mesure du test de prix)
    // Visite de la page d'accueil : par source (lien de partage ?src=…) et, pendant un test de prix, par variante
    const source = String(b.source ?? "direct").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 30) || "direct";
    if (action === "vue") {
      await admin.rpc("saas_app_visite", { p_app: app.id, p_source: source });
      await mesurer(admin, app, "visite", null, { source, variante });
      if ((app.ab as any)?.actif) await admin.rpc("saas_app_vue", { p_app: app.id, p_var: variante });
      return { status: 200, body: { ok: true } };
    }

    // ---- Pages publiques (réservation, formulaire, avis…) : ouvertes sans compte par les clients d'un utilisateur de l'app
    if (action === "public-info" || action === "public-list" || action === "public-add" || action === "public-ia") {
      const page = ((app.spec as any)?.ecrans ?? []).find((e: any) => e.public && e.id === String(b.page ?? ""));
      const espace = String(b.espace ?? "");
      if (!page || !/^[0-9a-f-]{36}$/.test(espace)) throw new Err(404, "Page introuvable");
      const t = compteLu(app, (await admin.from("saas_app_users").select(COLS).eq("app_id", app.id).eq("id", espace).maybeSingle()).data);
      if (!t || (t.espace_id && t.espace_id !== t.id)) throw new Err(404, "Page introuvable");
      if (!etat(app, t).acces) throw new Err(402, "Cette page n'est pas disponible pour le moment");
      if (action === "public-info") return { status: 200, body: { nom: t.nom ?? "" } };
      // Outil IA public (générateur, correcteur, coach…) : seulement si la page le déclare, plafonné par visiteur et par application chaque jour
      if (action === "public-ia") {
        if (page.ia !== true) throw new Err(403, "Assistant non disponible sur cette page");
        const consigne = String(b.consigne ?? "").trim().slice(0, 1500);
        const texte = String(b.texte ?? "").slice(0, 6000);
        if (!consigne) throw new Err(400, "Consigne vide");
        const cle = await cleCreateur(admin, app.id);
        if (!cle) await volumeCompris(admin, app, "L'outil a atteint sa limite du mois, revenez bientôt.");
        const h = await sha(`${app.id}:ia:${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()}`);
        const visiteur = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
        const ok = (await admin.rpc("saas_app_ia_compter", { p_app: app.id, p_user: visiteur, p_max_user: 8, p_max_app: cle ? 5000 : IA_JOUR_APP })).data;
        if (!ok) throw new Err(429, "Limite d'utilisation atteinte pour aujourd'hui : créez un compte pour continuer.");
        const { ask, askJson } = await import("./core.ts");
        const { aiCtx } = await import("./ai-ctx.ts");
        const prompt = `Tu es l'outil en ligne « ${String((app.spec as any)?.nom ?? "").slice(0, 60)} » (${String((app.spec as any)?.pitch ?? "").slice(0, 200)}), page « ${String(page.titre ?? "").slice(0, 40)} ».
Réponds en français, directement, sans préambule. Refuse poliment toute demande sans rapport avec cet outil.
Consigne : ${consigne}${texte ? `\n\nTexte ou données fournis :\n"""\n${texte}\n"""` : ""}`;
        if (cle) return { status: 200, body: { resultat: await iaSurSaCle(cle, prompt, !!b.json, 1800) } };
        const ctxIa = { ws: null, feature: `app/ia-public/${slug}`.slice(0, 60), live: true };
        if (b.json) return { status: 200, body: { resultat: await aiCtx.run(ctxIa, () => askJson<unknown>(prompt + "\nRéponds uniquement en JSON valide.", { fast: true, maxTokens: 1800 })) } };
        return { status: 200, body: { resultat: (await aiCtx.run(ctxIa, () => ask(prompt, { fast: true, maxTokens: 1800 }))).trim() } };
      }
      const col = colOk(b.col);
      const def = ((app.spec as any)?.collections ?? []).find((c: any) => c.nom === col) ?? { champs: [] };
      if (action === "public-list") {
        if (!(page.lecture ?? []).includes(col)) throw new Err(403, "Lecture non autorisée");
        const champs = (def.champs ?? []) as any[];
        const drapeau = champs.find((c) => c.type === "booleen" && DRAPEAU.test(c.nom))?.nom;
        let q = admin.from("saas_app_rows").select("id, data, at, maj").eq("app_id", app.id).eq("espace_id", espace).eq("col", col);
        // Lien privé (dossier, sélection, devis d'UN client) : le tri se fait ici. Avant, tout partait et le navigateur cachait le reste.
        const chJeton = champs.find((c) => JETON.test(c.nom))?.nom, jeton = String(b.jeton ?? "").slice(0, 80);
        const parLien = !!chJeton && jeton.length >= 6;
        if (chJeton && !parLien && !drapeau) return { status: 200, body: [] };
        // Donnée rattachée à la fiche du client (ses projets, ses résultats) : seulement les siennes, et rien sans son lien
        const prives = parLien ? null : await lignesPrivees(admin, app, espace, page, col, jeton); if (prives) q = q.in("id", prives.length ? prives : ["00000000-0000-0000-0000-000000000000"]);
        if (parLien) q = q.eq(`data->>${chJeton}`, jeton);
        else if (drapeau) q = q.eq(`data->>${drapeau}`, "true");
        let { data } = await q.order("at", { ascending: false }).limit(300);
        if (parLien) { const { champActif, lienOuvert } = await import("./regles-metier.mjs"), a = champActif(def, !!app.spec?.metier); data = (data ?? []).filter((r: any) => lienOuvert(r.data, a)); }
        // Ce que d'autres visiteurs ont envoyé (réservations…) : seulement les champs utiles au calcul (dates, durées, statut), jamais leurs coordonnées
        const prive = new Set(champs.filter((c) => ["email", "telephone"].includes(c.type)).map((c) => c.nom));
        // Son propre lien : ses informations, sauf les coordonnées. Page ouverte à tous : la règle commune (couverture.mjs)
        const siens = parLien || !!prives, garde = siens ? (k: string) => !prive.has(k) && (parLien || !JETON.test(k)) && !/^_/.test(k) : lisibleParTous(app.spec, def); if (!garde) return { status: 200, body: [] };
        // Même par son propre lien, un client ne reçoit ni les notes ni les coûts du professionnel, ni un brouillon : la page les cachait, le navigateur les avait quand même
        const { champInterne, nonEnvoye } = await import("./metier-familles.mjs");
        return { status: 200, body: (data ?? []).filter((r: any) => !siens || !nonEnvoye(app.spec?.metier, col, r.data ?? {})).map((r: any) => ({ ...Object.fromEntries(Object.entries(r.data ?? {}).filter(([k]) => garde(k) && !(siens && champInterne(k)))), id: r.id, created_at: r.at })) };
      }
      if (![page.ecriture, ...(page.aussi ?? [])].includes(col)) throw new Err(403, "Envoi non autorisé");
      b.data = Object.fromEntries(Object.entries(propre(b.data)).filter(([k]) => !k.startsWith("_"))); // un visiteur ne pose jamais une marque interne (« payé », « exemple »…)
      const depuis = new Date(Date.now() - 3600e3).toISOString();
      const { count } = await admin.from("saas_app_rows").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("espace_id", espace).eq("data->>_public", "true").gte("at", depuis);
      if ((count ?? 0) >= 60) throw new Err(429, "Trop d'envois en ce moment, réessaie dans une heure");
      // Une même connexion : 10 envois par heure au plus (sinon les e-mails de confirmation deviendraient un relais de spam)
      const ip = await sha(`${app.id}:pub:${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()}`);
      const { count: parIp } = await admin.from("saas_app_rows").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("data->>_ip", ip).gte("at", depuis);
      if ((parIp ?? 0) >= 10) throw new Err(429, "Trop d'envois depuis cette connexion, réessaie dans une heure");
      await verifierQuota(admin, app, t, espace, col, true);
      { const { liensPrives } = await import("./metier-familles.mjs"); if (app.spec?.metier) for (const l of liensPrives(app.spec, page, col) as any[]) { const miens = await lignesPrivees(admin, app, espace, page, l.col, String(b.jeton ?? ""), l.parId ? null : l.nom); if (miens && !miens.includes(String((b.data as any)?.[l.champ] ?? ""))) { if (l.fiche && miens.length === 1) (b.data as any)[l.champ] = miens[0]; else throw new Err(403, "Cet élément n'est pas dans votre espace"); } } }
      // Règle d'unicité (un créneau = une réservation) : vérifiée avant, puis après l'enregistrement (deux visiteurs au même instant)
      const RGp = await import("./regles-donnees.ts"), rgp = RGp.reglesDe(app.spec), ru = (rgp.uniques ?? []).find((x) => x.col === col);
      const memes = async () => { if (!ru) return []; let q = admin.from("saas_app_rows").select("id, data, at").eq("app_id", app.id).eq("espace_id", espace).eq("col", col); for (const c of ru.champs.slice(0, 4)) q = q.eq(`data->>${c}`, String((b.data as any)?.[c] ?? "")); return ((await q.limit(20)).data ?? []) as any[]; };
      // Lien personnel d'une ligne préparée par l'équipe (présence à signer, avis demandé) : la réponse la complète, sans en créer une deuxième
      const attendue = await ligneAttendue(admin, app, espace, col, def, String(b.jeton ?? ""), propre(b.data));
      let r: any;
      if (!attendue) {
        { const m = await regleMetier(admin, app, espace, col, null, propre(b.data)); if (m.erreur) throw new Err(409, m.erreur.replace(/ \([^)]*\)\.$/, ".")); b.data = m.donnees; } // un visiteur ne voit jamais le nom d'un autre client
        if (ru && RGp.conflitUnique(rgp, col, propre(b.data), await memes())) throw new Err(409, "Ce créneau vient d'être pris, choisissez-en un autre.");
      }
      if (attendue) {
        const m = await regleMetier(admin, app, espace, col, attendue.ligne.data, attendue.data, { id: attendue.ligne.id }); if (m.erreur) throw new Err(409, m.erreur.replace(/ \([^)]*\)\.$/, "."));
        // « _repondu » absent dans la condition : deux envois au même instant n'en laissent passer qu'un
        ({ data: r } = await admin.from("saas_app_rows").update({ data: { ...m.donnees, _repondu: new Date().toISOString() }, maj: new Date().toISOString() }).eq("id", attendue.ligne.id).is("data->>_repondu", null).select("id, data, at, maj").maybeSingle());
        if (!r) throw new Err(409, "Votre réponse est déjà enregistrée.");
      } else ({ data: r } = await admin.from("saas_app_rows").insert({ app_id: app.id, user_id: espace, espace_id: espace, col, data: { ...propre(b.data), _public: true, _ip: ip } }).select("id, data, at, maj").single());
      if (ru && r && !attendue && RGp.perdantSimultane(rgp, col, r as any, await memes())) { await admin.from("saas_app_rows").delete().eq("id", (r as any).id); throw new Err(409, "Ce créneau vient d'être pris, choisissez-en un autre."); }
      if (r) { const d = { ...(r as any).data }; await rattacherVisiteur(admin, app, t, espace, col, d); if (JSON.stringify(d) !== JSON.stringify((r as any).data)) { await admin.from("saas_app_rows").update({ data: d }).eq("id", (r as any).id); (r as any).data = d; } await appliquerValidation(admin, app, espace, col, d); }
      await mesurer(admin, app, "premiere_valeur", espace); // un client a écrit au compte : le SaaS a servi
      const { mailRecu } = await import("./app-mails.ts");
      await mailRecu(app, slug, t, page, r!.id, (r!.data ?? {}) as Record<string, unknown>).catch((e) => console.error("recu", e));
      // Confirmation et rappels au visiteur : seulement à l'adresse qu'il vient de saisir
      const champMail = ((def.champs ?? []) as any[]).find((c) => c.type === "email")?.nom ?? Object.keys(r!.data ?? {}).find((k) => /e-?mail/i.test(k));
      const visiteur = champMail ? String((r!.data as any)?.[champMail] ?? "") : "";
      // Une même adresse : 2 demandes par heure au plus reçoivent des e-mails
      const { count: dejaVisiteur } = emailOk(visiteur) ? await admin.from("saas_app_envois").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("a", visiteur.toLowerCase()).gte("at", depuis) : { count: 0 };
      // (une demande = une confirmation + au plus deux rappels : 2 demandes par heure et par adresse)
      if (emailOk(visiteur) && (dejaVisiteur ?? 0) < 6) for (const m of (Array.isArray(b.mails) ? b.mails : []).slice(0, 3)) {
        await programmerMail(admin, app, espace, { ...m, a: visiteur, repeter: null }, { nom: t.nom, email: t.email }).catch((e) => console.error("mail visiteur", e?.message ?? e));
      }
      // Ligne préparée par l'équipe : le visiteur ne reçoit que ce qu'il a envoyé, jamais les notes internes
      return { status: 200, body: attendue ? { ...(b.data as object), id: r!.id, created_at: r!.at } : ligne(r) };
    }

    // ---- Site web : payer un service en ligne (le prix vient de la base, jamais du navigateur ; l'argent va sur le Stripe du commerçant)
    if (action === "site-payer") {
      const sp = (app.spec ?? {}) as any;
      if (sp.type !== "site") throw new Err(404, "Page introuvable");
      const key = await cleStripe(admin, app.id);
      if (!key) throw new Err(400, "Le paiement en ligne n'est pas activé sur ce site");
      const retour = retourOk(String(b.retour ?? ""));
      if (!retour) throw new Err(400, "Adresse de retour invalide");
      const proprio = await proprioSite(admin, app.id);
      // Un service seul, ou un panier (20 lignes au plus). Les prix sont toujours relus ici, jamais pris de la page.
      const demande: { service: string; quantite: number }[] = Array.isArray(b.panier) && b.panier.length
        ? b.panier.slice(0, 20).map((x: any) => ({ service: String(x?.service ?? ""), quantite: Math.max(1, Math.min(20, Math.round(Number(x?.quantite) || 1))) }))
        : [{ service: String(b.service ?? ""), quantite: 1 }];
      const lignes: { titre: string; prix: number; quantite: number }[] = [];
      for (const l of demande) {
        let svc: any = null;
        if (proprio && /^[0-9a-f-]{36}$/.test(l.service)) svc = (await admin.from("saas_app_rows").select("data").eq("app_id", app.id).eq("espace_id", proprio.id).eq("col", "services").eq("id", l.service).maybeSingle()).data?.data;
        else if (/^d\d+$/.test(l.service)) svc = ((sp.demo?.services ?? []) as any[])[Number(l.service.slice(1))];
        const prix = Number(svc?.prix);
        if (!svc || svc.visible === false || !(prix > 0) || prix > 10000 || svc.mois) throw new Err(400, demande.length > 1 ? "Un article du panier ne se paie plus en ligne : retirez-le et réessayez" : "Ce service ne se paie pas en ligne");
        lignes.push({ titre: String(svc.titre ?? "Service").slice(0, 80), prix, quantite: l.quantite });
      }
      const total = lignes.reduce((x, l) => x + l.prix * l.quantite, 0);
      if (!lignes.length || total > 20000) throw new Err(400, "Ce panier ne se paie pas en ligne : contactez-nous directement");
      const sep = retour.includes("?") ? "&" : "?";
      const articles: Record<string, string> = {};
      lignes.forEach((l, i) => {
        articles[`line_items[${i}][quantity]`] = String(l.quantite);
        articles[`line_items[${i}][price_data][currency]`] = "eur";
        articles[`line_items[${i}][price_data][unit_amount]`] = String(Math.round(l.prix * 100));
        articles[`line_items[${i}][price_data][product_data][name]`] = `${l.titre} · ${String(sp.nom ?? "").slice(0, 40)}`;
      });
      const detail = lignes.map((l) => `${l.quantite} × ${l.titre}`).join(", ").slice(0, 480);
      const sess = await stripe(key, "checkout/sessions", {
        mode: "payment", locale: "fr", ...articles,
        "metadata[app]": slug, "metadata[service]": detail,
        "payment_intent_data[metadata][app]": slug, "payment_intent_data[metadata][service]": detail,
        "invoice_creation[enabled]": "true", "phone_number_collection[enabled]": "true",
        success_url: `${retour}${sep}paiement=ok&session={CHECKOUT_SESSION_ID}`, cancel_url: retour,
      });
      return { status: 200, body: { url: sess.url } };
    }

    // ---- Site web : retour d'un paiement. Relu chez Stripe (jamais cru sur parole), rangé UNE fois chez le commerçant :
    // une commande payée devient une demande « payée » ; un acompte passe la demande liée à « acompte réglé ». E-mail au gérant.
    if (action === "site-paye") {
      const sp = (app.spec ?? {}) as any;
      if (sp.type !== "site") throw new Err(404, "Page introuvable");
      const key = await cleStripe(admin, app.id);
      const id = String(b.session ?? "");
      if (!key || !/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) throw new Err(400, "Paiement introuvable");
      const ss: any = await stripe(key, `checkout/sessions/${id}`, undefined, "GET");
      if (ss?.metadata?.app !== slug) throw new Err(404, "Paiement introuvable");
      if (ss.payment_status !== "paid") return { status: 200, body: { ok: false, statut: ss.payment_status } };
      const montant = Math.round(Number(ss.amount_total ?? 0)) / 100, cd = ss.customer_details ?? {};
      if ((await compterSite(admin, app.id, "demandes", { _stripe: id })) > 0) return { status: 200, body: { ok: true, montant, deja: true } };
      const proprio = await proprioSite(admin, app.id);
      let lignes = "", nom = String(cd.name ?? "Un client").slice(0, 80);
      const dem = String(ss.metadata?.demande ?? "");
      if (/^[0-9a-f-]{36}$/.test(dem)) {
        for (const t of ["saas_app_rows", "saas_app_attente"]) {
          const { data: r } = await admin.from(t).select("id, data").eq("app_id", app.id).eq("col", "demandes").eq("id", dem).maybeSingle();
          if (r) { await admin.from(t).update({ data: { ...(r.data as object), statut: "acompte réglé", acompte_paye: montant, _stripe: id } }).eq("id", r.id); nom = String((r.data as any)?.nom ?? nom); break; }
        }
        lignes = `Acompte réglé en ligne : ${montant.toFixed(2).replace(".", ",")} €${ss.metadata?.service ? `\nPour : ${ss.metadata.service}` : ""}`;
      } else {
        await rangerSite(admin, app.id, proprio, "demandes", { nom, email: String(cd.email ?? "").toLowerCase().slice(0, 160), telephone: String(cd.phone ?? "").slice(0, 30), service: String(ss.metadata?.service ?? "").slice(0, 300), montant, statut: "payée", message: "Commande payée en ligne", _public: true, _stripe: id });
        lignes = `Commande payée en ligne : ${montant.toFixed(2).replace(".", ",")} €\nArticles : ${ss.metadata?.service ?? "—"}\nDe : ${nom}${cd.email ? `\nE-mail : ${cd.email}` : ""}${cd.phone ? `\nTéléphone : ${cd.phone}` : ""}`;
      }
      try { if (proprio) { const { mailDemandeSite } = await import("./app-mails.ts"); await mailDemandeSite(app, slug, proprio, dem || id, lignes, nom); } } catch (e) { console.error("site paye mail", e); }
      { const { prevenir } = await import("./connexions.ts"); prevenir(admin, app as any, "demande", { paiement: montant, client: nom, detail: String(ss.metadata?.service ?? "") }); }
      return { status: 200, body: { ok: true, montant, acompte: !!dem } };
    }

    // ---- Site web (spec.type « site ») : son contenu vivant (services, horaires, coordonnées) et son formulaire de demande
    if (action === "site-info" || action === "site-contact") {
      const sp = (app.spec ?? {}) as any;
      if (sp.type !== "site") throw new Err(404, "Page introuvable");
      const proprio = await proprioSite(admin, app.id);
      if (action === "site-info") {
        const COLS_SITE = ["services", "horaires", "infos", "realisations"];
        let par: Record<string, any[]> = {};
        let inscrits: number | null = null;
        if (proprio) {
          const { data } = await admin.from("saas_app_rows").select("id, col, data, at").eq("app_id", app.id).eq("espace_id", proprio.id).in("col", COLS_SITE).limit(300);
          for (const r of (data ?? []) as any[]) (par[r.col] ??= []).push({ ...(r.data ?? {}), id: r.id });
        } else {
          // Avant l'accès du gérant : seulement le vrai contenu de départ (jamais de projets ni d'inscrits d'exemple)
          const semees = new Set(Array.isArray(sp.semer) ? sp.semer : ["services", "horaires", "infos"]);
          par = Object.fromEntries(COLS_SITE.filter((c) => semees.has(c)).map((c) => [c, ((sp.demo ?? {})[c] ?? []).map((x: any, i: number) => ({ ...x, id: `d${i}` }))]));
          // Audit du 3 déc. 2026 : avant que le gérant ait saisi ses infos, jamais d'e-mail ni de téléphone de départ :
          // ils venaient du modèle ou étaient inventés (« 05 59 00 00 00 »), et les clients écrivaient à une adresse inconnue
          par.infos = (par.infos ?? []).map((x: any) => ({ ...x, email: "", telephone: /(?:00){3}$/.test(String(x?.telephone ?? "").replace(/\D/g, "")) ? "" : x?.telephone ?? "" }));
        }
        // Page de lancement : le vrai nombre d'inscrits (affiché seulement à partir de 10)
        if (sp.site?.modele === "lancement") { const n = await compterSite(admin, app.id, "inscrits", {}); inscrits = n >= 10 ? n : null; }
        // Rendez-vous : les créneaux déjà demandés (jour et heure seulement, jamais qui), pour ne pas les proposer deux fois
        let pris: { date: string; heure: string }[] = [];
        if (sp.site?.demande === "rdv") {
          const auj = new Date().toISOString().slice(0, 10);
          const lus = await Promise.all(["saas_app_rows", "saas_app_attente"].map((t) => admin.from(t).select("data").eq("app_id", app.id).eq("col", "demandes").gte("data->>date_souhaitee", auj).limit(400)));
          pris = lus.flatMap((r) => (r.data ?? []) as any[]).map((r) => r.data ?? {}).filter((x) => x.heure && !/annul|refus/i.test(String(x.statut ?? ""))).map((x) => ({ date: String(x.date_souhaitee), heure: String(x.heure) }));
        }
        const nettoie = (x: any) => Object.fromEntries(Object.entries(x).filter(([k]) => !/^_|^ref$|^cree_le$/.test(k)));
        return { status: 200, body: {
          services: (par.services ?? []).filter((x) => x.visible !== false).sort((a, b) => (Number(a.ordre) || 0) - (Number(b.ordre) || 0)).slice(0, 30).map(nettoie),
          horaires: (par.horaires ?? []).sort((a, b) => (Number(a.jour) || 0) - (Number(b.jour) || 0)).slice(0, 7).map(nettoie),
          // Un numéro « … 00 00 00 » est un numéro d'exemple (modèle ou données de départ), jamais celui du gérant
          infos: ((x: any) => (/(?:00){3}$/.test(String(x.telephone ?? "").replace(/\D/g, "")) ? { ...x, telephone: "" } : x))(nettoie((par.infos ?? [])[0] ?? {})),
          realisations: (par.realisations ?? []).filter((x) => x.visible !== false && x.titre).sort((a, b) => (Number(a.ordre) || 0) - (Number(b.ordre) || 0)).slice(0, 40).map(nettoie),
          inscrits, pris,
          // Paiement en ligne possible : le commerçant a branché sa clé Stripe
          paiement_en_ligne: !!(await cleStripe(admin, app.id)),
        } };
      }
      // Demande envoyée depuis le site : rangée chez le gérant (ou mise de côté jusqu'à ce qu'il crée son accès), e-mail au gérant
      const d = (b.data && typeof b.data === "object" ? b.data : {}) as any;
      if (String(d.site_web ?? "").trim()) return { status: 200, body: { ok: true } }; // piège à robots
      // Page de lancement : une inscription à la liste d'attente (une seule fois par adresse)
      if (sp.site?.modele === "lancement") {
        const email = String(d.email ?? "").trim().toLowerCase().slice(0, 160), prenom = String(d.prenom ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
        if (!emailOk(email)) throw new Err(400, "Adresse e-mail invalide");
        const ipL = await sha(`${app.id}:site:${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()}`);
        if ((await compterSite(admin, app.id, "inscrits", { _ip: ipL }, new Date(Date.now() - 3600e3).toISOString())) >= 5) throw new Err(429, "Trop d'inscriptions depuis cette connexion, réessayez dans une heure");
        if (!(await compterSite(admin, app.id, "inscrits", { email }))) await rangerSite(admin, app.id, proprio, "inscrits", { email, ...(prenom ? { prenom } : {}), source, _public: true, _ip: ipL });
        return { status: 200, body: { ok: true } };
      }
      const t = (x: unknown, n: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
      const demande = { nom: t(d.nom, 80), email: t(d.email, 160).toLowerCase(), telephone: t(d.telephone, 30), service: t(d.service, 80), date_souhaitee: /^\d{4}-\d{2}-\d{2}$/.test(String(d.date_souhaitee ?? "")) ? String(d.date_souhaitee) : "", heure: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(d.heure ?? "")) ? String(d.heure) : "", message: String(d.message ?? "").trim().slice(0, 2000), statut: "nouvelle" };
      if (!demande.nom) throw new Err(400, "Indiquez votre nom");
      if (!emailOk(demande.email) && demande.telephone.replace(/\D/g, "").length < 9) throw new Err(400, "Indiquez votre e-mail ou votre téléphone pour qu'on puisse vous répondre");
      if (demande.email && !emailOk(demande.email)) throw new Err(400, "Adresse e-mail invalide");
      // Rendez-vous : un créneau (jour + heure) n'est donné qu'une fois ; l'heure sans jour n'a pas de sens
      if (demande.heure && !demande.date_souhaitee) demande.heure = "";
      if (demande.heure && (await compterSite(admin, app.id, "demandes", { date_souhaitee: demande.date_souhaitee, heure: demande.heure })) > 0) throw new Err(409, "Ce créneau vient d'être pris, choisissez une autre heure");
      const depuis = new Date(Date.now() - 3600e3).toISOString();
      const ip = await sha(`${app.id}:site:${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()}`);
      if ((await compterSite(admin, app.id, "demandes", { _ip: ip }, depuis)) >= 5) throw new Err(429, "Trop d'envois depuis cette connexion, réessayez dans une heure");
      if ((await compterSite(admin, app.id, "demandes", {}, depuis)) >= 60) throw new Err(429, "Trop d'envois en ce moment, réessayez dans une heure");
      // Pas encore de gérant : la demande attend, elle sera rattachée à son espace à la création de son accès
      { const { prevenir } = await import("./connexions.ts"); prevenir(admin, app as any, "demande", Object.fromEntries(Object.entries(demande).filter(([, v]) => v !== ""))); }
      // Acompte : demandé par le client sur un rendez-vous ou une réservation, si le commerçant a fixé un pourcentage
      // (Infos › acompte) et branché son Stripe ; le prix vient de la base, jamais de la page
      let acompte: { montant: number; service: string } | null = null;
      if (b.acompte === true && ["rdv", "reservation"].includes(String(sp.site?.demande ?? "")) && demande.service) {
        const key = await cleStripe(admin, app.id);
        if (key) {
          const lu = async (col: string) => proprio ? ((await admin.from("saas_app_rows").select("data").eq("app_id", app.id).eq("espace_id", proprio.id).eq("col", col).limit(60)).data ?? []).map((x: any) => x.data ?? {}) : ((sp.demo ?? {})[col] ?? []);
          const pct = Number(((await lu("infos"))[0] ?? {}).acompte);
          const svc = (await lu("services")).find((x: any) => String(x?.titre ?? "").slice(0, 80) === demande.service && x?.visible !== false);
          const prix = Number(svc?.prix);
          if (pct > 0 && pct <= 100 && prix > 0 && prix <= 10000) acompte = { montant: Math.max(1, Math.round(prix * pct) / 100), service: demande.service };
        }
      }
      const r = await rangerSite(admin, app.id, proprio, "demandes", { ...Object.fromEntries(Object.entries(demande).filter(([, v]) => v !== "")), statut: acompte ? "acompte en attente" : "nouvelle", ...(acompte ? { acompte: acompte.montant } : {}), _public: true, _ip: ip });
      const lignes = [`De : ${demande.nom}`, demande.email && `E-mail : ${demande.email}`, demande.telephone && `Téléphone : ${demande.telephone}`, demande.service && `Pour : ${demande.service}`, demande.date_souhaitee && `Date souhaitée : ${demande.date_souhaitee.split("-").reverse().join("/")}${demande.heure ? ` à ${demande.heure.replace(":", " h ")}` : ""}`, demande.message && `\n${demande.message}`].filter(Boolean).join("\n");
      // Ce que le site a apporté : le numéro de cette demande depuis la mise en ligne (« c'est la 12e »)
      const total = (await Promise.all(["saas_app_rows", "saas_app_attente"].map(async (t) => (await admin.from(t).select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("col", "demandes")).count ?? 0))).reduce((x, y) => x + y, 0);
      const rang = total > 1 ? `\n\nC'est la ${total}e demande reçue par ce site depuis sa mise en ligne.` : "\n\nC'est la toute première demande reçue par ce site. Bravo !";
      try {
        // Destinataire choisi dans l'atelier (« envoie les demandes à mon adresse pro ») : il reçoit les demandes à la place
        const dest = String(sp.site?.formulaire?.destinataire ?? "").trim();
        if (dest && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dest)) { const { mailDemandeSite } = await import("./app-mails.ts"); await mailDemandeSite(app, slug, { email: dest }, r.id, lignes + rang, demande.nom); }
        else if (proprio) { const { mailDemandeSite } = await import("./app-mails.ts"); await mailDemandeSite(app, slug, proprio, r.id, lignes + rang, demande.nom); }
        else {
          const { sendSystem, teamAddress } = await import("./mail.ts");
          const { data: w } = await admin.from("workspaces").select("*").eq("id", app.workspace_id).single();
          const to = w ? await teamAddress(w as any) : "";
          if (to) await sendSystem({ to, subject: `Nouvelle demande sur ${sp.nom ?? "ton site"} : ${demande.nom}`, text: `Ton site vient de recevoir une demande.\n\n${lignes}${rang}\n\n${demande.email ? "Réponds directement à cette personne par e-mail. " : ""}Pour retrouver toutes tes demandes au même endroit, crée ton accès gérant : bouton « Espace gérant » en bas de ton site, avec cette adresse e-mail.\n\nBingoo!`, replyTo: emailOk(demande.email) ? demande.email : undefined, key: `site-${r.id}` });
        }
      } catch (e) { console.error("site demande mail", e); }
      if (acompte) {
        const retour = retourOk(String(b.retour ?? ""));
        if (retour) {
          const key = (await cleStripe(admin, app.id))!, sep = retour.includes("?") ? "&" : "?";
          const sess = await stripe(key, "checkout/sessions", {
            mode: "payment", locale: "fr",
            "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur",
            "line_items[0][price_data][unit_amount]": String(Math.round(acompte.montant * 100)),
            "line_items[0][price_data][product_data][name]": `Acompte · ${acompte.service} · ${String(sp.nom ?? "").slice(0, 40)}`,
            "metadata[app]": slug, "metadata[demande]": r.id, "metadata[service]": `Acompte · ${acompte.service}`,
            "payment_intent_data[metadata][app]": slug, "payment_intent_data[metadata][demande]": r.id,
            ...(demande.email ? { customer_email: demande.email } : {}),
            "invoice_creation[enabled]": "true",
            success_url: `${retour}${sep}paiement=ok&session={CHECKOUT_SESSION_ID}`, cancel_url: `${retour}${sep}paiement=annule`,
          });
          return { status: 200, body: { ok: true, url: sess.url, acompte: acompte.montant } };
        }
      }
      return { status: 200, body: { ok: true } };
    }

    // ---- Site : un bouton de paiement à montant fixe (acompte, arrhes, bon cadeau), créé dans l'atelier
    if (action === "paiement-site") {
      const key = await cleStripe(admin, app.id);
      if (!key || !(app.paiement as any)?.actif) throw new Err(400, "Le paiement en ligne n'est pas encore ouvert sur ce site : contactez-nous.");
      const retour = retourOk(String(b.retour ?? ""));
      if (!retour) throw new Err(400, "Adresse de retour invalide");
      const { parametresPaiementSite } = await import("./paiement-site.ts");
      let p: Record<string, string>; try { p = parametresPaiementSite(app.spec, String(b.id ?? ""), slug, retour); } catch (e) { throw new Err(400, (e as Error).message); }
      const sess = await stripe(key, "checkout/sessions", p);
      return { status: 200, body: { url: sess.url } };
    }
    // ---- Validation avant construction : liste d'attente et précommandes (sans compte)
    if (action === "liste" || action === "precommande") {
      if (!(app as any).validation?.actif) throw new Err(400, "Les inscriptions sont fermées");
      const email = String(b.email ?? "").trim().toLowerCase().slice(0, 160);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Err(400, "Adresse e-mail invalide");
      const ip = await sha(`${app.id}:${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()}`);
      const { count } = await admin.from("saas_app_liste").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("ip", ip).gte("at", new Date(Date.now() - 3600e3).toISOString());
      if ((count ?? 0) >= 10) throw new Err(429, "Trop d'inscriptions depuis cette connexion, réessaie dans une heure");
      const ligne = { app_id: app.id, email, nom: String(b.nom ?? "").trim().slice(0, 80) || null, ip, source };
      if (action === "liste") {
        await admin.from("saas_app_liste").upsert(ligne, { onConflict: "app_id,email", ignoreDuplicates: true });
        return { status: 200, body: { ok: true } };
      }
      const f = ((app.spec as any)?.formules ?? [])[Number(b.formule)];
      if (!f || !(Number(f.prix) > 0)) throw new Err(400, "Formule introuvable");
      const key = await cleStripe(admin, app.id);
      if (!key || !(app.paiement as any)?.actif) throw new Err(400, "Les précommandes ouvrent bientôt : laissez votre e-mail pour être prévenu");
      const retour = retourOk(String(b.retour ?? ""));
      if (!retour) throw new Err(400, "Adresse de retour invalide");
      const remise = Math.max(0, Math.min(90, Number((app as any).validation?.remise ?? 30)));
      const unique = (app.paiement as any)?.modele === "unique";
      // Précommande : le premier mois (ou l'accès à vie) payé maintenant, avec la remise des premiers clients
      const prix = Math.round(Number(f.prix) * (1 - remise / 100) * 100) / 100;
      const sep = retour.includes("?") ? "&" : "?";
      const sess = await stripe(key, "checkout/sessions", {
        mode: "payment", customer_email: email, locale: "fr",
        "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur",
        "line_items[0][price_data][unit_amount]": String(Math.round(prix * 100)),
        "line_items[0][price_data][product_data][name]": `${(app.spec as any)?.nom ?? "Précommande"} ${f.nom} : précommande${unique ? " (accès à vie)" : " (premier mois)"} -${remise} %`.slice(0, 120),
        "payment_intent_data[metadata][app]": slug, "payment_intent_data[metadata][precommande]": "1", "payment_intent_data[metadata][formule]": String(f.nom).slice(0, 80),
        "metadata[app]": slug, "metadata[email]": email, "metadata[formule]": String(f.nom).slice(0, 80),
        success_url: `${retour}${sep}precommande={CHECKOUT_SESSION_ID}`, cancel_url: retour,
      });
      await admin.from("saas_app_liste").upsert({ ...ligne, formule: String(f.nom).slice(0, 80), session: sess.id }, { onConflict: "app_id,email" });
      return { status: 200, body: { url: sess.url } };
    }
    if (action === "precommande-ok") {
      const id = String(b.session ?? "");
      if (!/^cs_[A-Za-z0-9_]{10,}$/.test(id)) throw new Err(400, "Paiement introuvable");
      const key = await cleStripe(admin, app.id);
      if (!key) throw new Err(400, "Paiement introuvable");
      const sess = await stripe(key, `checkout/sessions/${id}`, {}, "GET");
      if (sess?.metadata?.app !== slug) throw new Err(400, "Paiement introuvable");
      const paye = sess.payment_status === "paid";
      if (paye) await admin.from("saas_app_liste").update({ precommande: true, montant: (sess.amount_total ?? 0) / 100, paye_at: new Date().toISOString() }).eq("app_id", app.id).eq("session", id).is("paye_at", null);
      return { status: 200, body: { paye } };
    }
    if (enValidation) throw new Err(400, "L'application ouvre bientôt : laissez votre e-mail pour être prévenu");

    if (action === "signup" || action === "login" || action === "demo") {
      let email = String(b.email ?? "").trim().toLowerCase().slice(0, 160);
      let pass = String(b.password ?? "");
      if (action === "demo") { email = `demo-${hex(crypto.getRandomValues(new Uint8Array(6)))}@demo.local`; pass = hex(crypto.getRandomValues(new Uint8Array(16))); }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Err(400, "Adresse e-mail invalide");
      if (pass.length < 8) throw new Err(400, "Mot de passe : 8 caractères au moins");
      if (action === "login") {
        const { data: u } = await admin.from("saas_app_users").select("id, email, nom, pass").eq("app_id", app.id).eq("email", email).maybeSingle();
        const [salt, h] = String(u?.pass ?? ":").split(":");
        if (!u || !egal(await pbkdf2(pass, salt), h)) throw new Err(401, "E-mail ou mot de passe incorrect");
        return { status: 200, body: await session(admin, u) };
      }
      // Site web : un seul espace, celui du gérant (le membre Bingoo!, avec l'une des adresses de son compte) ; ensuite seulement sur invitation
      const estSite = (app.spec as any)?.type === "site";
      if (estSite && action === "signup" && !b.invite) {
        if (await proprioSite(admin, app.id)) throw new Err(403, "L'espace gérant de ce site existe déjà : connectez-vous, ou demandez une invitation au gérant.");
        const { data: ms } = await admin.from("members").select("email").eq("workspace_id", app.workspace_id);
        const { data: w } = await admin.from("workspaces").select("*").eq("id", app.workspace_id).single();
        const { teamAddress } = await import("./mail.ts");
        const permis = new Set([...(ms ?? []).map((m: any) => String(m.email ?? "").toLowerCase()), String(w ? await teamAddress(w as any) : "").toLowerCase()].filter(Boolean));
        if (!permis.has(email)) throw new Err(403, "L'espace gérant se crée avec l'adresse e-mail de ton compte Bingoo!.");
      }
      // Anti-abus : nombre d'inscriptions par adresse IP et par heure (l'adresse est gardée hachée)
      const ip = await sha(`${app.id}:${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()}`);
      const { count } = await admin.from("saas_app_users").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("ip", ip).gte("at", new Date(Date.now() - 3600e3).toISOString());
      if ((count ?? 0) >= LIM.inscriptionsParHeure) throw new Err(429, "Trop d'inscriptions depuis cette connexion, réessaie dans une heure");
      // Invitation : le nouveau compte rejoint l'espace (l'équipe) de celui qui l'a invité
      let invite: any = null;
      if (b.invite && action === "signup") {
        ({ data: invite } = await admin.from("saas_app_invites").select("code, espace_id, utilise_at, role, at").eq("app_id", app.id).eq("code", String(b.invite)).maybeSingle());
        if (!invite || invite.utilise_at || Date.now() - new Date(invite.at).getTime() > 14 * 864e5) throw new Err(400, "Cette invitation n'est plus valable : demande un nouveau lien");
        const { data: tit } = await admin.from("saas_app_users").select("abonnement").eq("id", invite.espace_id).maybeSingle();
        const max = places(app, compteLu(app, tit) ?? {});
        const { count: deja } = await admin.from("saas_app_users").select("id", { count: "exact", head: true }).eq("espace_id", invite.espace_id);
        if (max != null && (deja ?? 0) >= max) throw new Err(403, `L'équipe a déjà ses ${max} places : demande à l'administrateur de passer à une formule supérieure`);
      }
      const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      const nom = String(b.nom ?? "").trim().slice(0, 80) || (action === "demo" ? "Invité" : email.split("@")[0]);
      const id = crypto.randomUUID();
      const { data: u, error } = await admin.from("saas_app_users").insert({
        id, app_id: app.id, email, nom, ip, variante, source: action === "demo" ? null : source, pass: `${salt}:${await pbkdf2(pass, salt)}`,
        espace_id: invite?.espace_id ?? id, role: invite ? (ROLES.includes(invite.role) ? invite.role : "membre") : "admin",
      }).select("id, email, nom").single();
      if (error) throw new Err(409, "Un compte existe déjà avec cette adresse");
      if (invite) await admin.from("saas_app_invites").update({ utilise_at: new Date().toISOString() }).eq("code", invite.code);
      else {
        await semer(admin, app, u.id);
        // Site : les demandes reçues avant la création de l'accès gérant lui reviennent
        if ((app.spec as any)?.type === "site") {
          const { data: att } = await admin.from("saas_app_attente").select("id, col, data, at").eq("app_id", app.id).limit(2000);
          if (att?.length) {
            const { error: ea } = await admin.from("saas_app_rows").insert(att.map((x: any) => ({ app_id: app.id, user_id: u.id, espace_id: u.id, col: x.col, data: x.data, at: x.at })));
            if (!ea) await admin.from("saas_app_attente").delete().in("id", att.map((x: any) => x.id));
            else console.error("site rattachement", ea.message);
          }
        }
      }
      // Précommande payée avant l'ouverture : l'accès est activé (un mois, ou à vie en paiement unique)
      if (action === "signup") {
        const { data: pc } = await admin.from("saas_app_liste").select("formule, montant, paye_at").eq("app_id", app.id).eq("email", email).eq("precommande", true).maybeSingle();
        if (pc?.paye_at) {
          const unique = (app.paiement as any)?.modele === "unique";
          const fin = unique ? null : new Date(Math.max(Date.now(), new Date(pc.paye_at).getTime()) + 31 * 864e5).toISOString();
          await admin.from("saas_app_users").update({ abonnement: { statut: "active", formule: pc.formule, montant: pc.montant, precommande: true, unique, fin_periode: fin, annule: false } }).eq("id", u.id);
        }
      }
      if (action === "signup" && !invite) {
        await mesurer(admin, app, "inscription", u.id);
        // Premier vrai inscrit (hors comptes de démo) : le créateur est prévenu
        const { count } = await admin.from("saas_app_users").select("id", { count: "exact", head: true }).eq("app_id", app.id).not("email", "like", "demo-%@demo.local");
        if (count === 1) { const { alerterCreateur } = await import("./createur-alertes.ts"); await alerterCreateur(app.id, "premier_inscrit"); }
      }
      if (action === "signup") {
        const { mailBienvenue } = await import("./app-mails.ts");
        await mailBienvenue(app, slug, { ...u, at: new Date().toISOString() }, !!invite).catch((e) => console.error("bienvenue", e));
      }
      return { status: 200, body: await session(admin, u) };
    }

    // Toutes les autres actions demandent une session
    const jeton = String(req.headers.get("x-app-token") ?? "");
    if (jeton.length !== 64) throw new Err(401, "Session expirée, reconnectez-vous");
    const { data: u0 } = await admin.from("saas_app_users").select(COLS).eq("app_id", app.id).eq("jeton", await sha(jeton)).maybeSingle();
    if (!u0) throw new Err(401, "Session expirée, reconnectez-vous");
    if (action === "logout") { await admin.from("saas_app_users").update({ jeton: null }).eq("id", u0.id); return { status: 200, body: { ok: true } }; }
    const espace = u0.espace_id ?? u0.id;
    // Le titulaire de l'espace porte l'essai et l'abonnement de toute l'équipe
    const t0 = compteLu(app, espace === u0.id ? u0 : (await admin.from("saas_app_users").select(COLS).eq("id", espace).maybeSingle()).data ?? u0);
    const titulaire = await rafraichir(admin, app, t0, action === "me" && b.verifier === true);
    const user = { id: u0.id, email: u0.email, nom: u0.nom, role: u0.role ?? "admin" };
    const et = etat(app, titulaire);
    const rows = () => admin.from("saas_app_rows").select("id, data, at, maj").eq("app_id", app.id).eq("espace_id", espace);
    // Collections « communauté » (partage: true) : lisibles par tous les comptes de l'application (classements, défis, fil, entraide),
    // chacun ne modifie et ne supprime que ce qu'il a publié ; seuls le prénom de l'auteur et ses données publiées sont visibles, jamais son e-mail
    const partagee = (col: string) => !!((app.spec as any)?.collections ?? []).find((c: any) => c.nom === col && c.partage === true);
    const rowsPartage = () => admin.from("saas_app_rows").select("id, data, at, maj, espace_id, user_id").eq("app_id", app.id);
    const auteurs = async (xs: any[]) => {
      const ids = [...new Set(xs.map((r) => r.user_id).filter(Boolean))];
      const { data } = ids.length ? await admin.from("saas_app_users").select("id, nom, email").eq("app_id", app.id).in("id", ids.slice(0, 1000)) : { data: [] };
      const noms = new Map((data ?? []).map((u: any) => [u.id, (String(u.nom ?? "").trim().split(/\s+/)[0] || String(u.email ?? "").split("@")[0].replace(/[._-]+/g, " ").split(" ")[0] || "Membre").slice(0, 30)]));
      // Exemples d'une place de marché : une sur deux paraît publiée par un voisin, pour que « Rechercher » et « Réserver » aient de quoi montrer
      const VOISINS = ["Léa", "Hugo", "Nora", "Malik", "Inès", "Paul"];
      return xs.map((r, i) => { const ex = (r.data as any)?._exemple === true && r.espace_id === espace && i % 2 === 1;
        return { ...ligne(r), _auteur: ex ? VOISINS[i % VOISINS.length] : noms.get(r.user_id) ?? "Membre", _auteur_id: ex ? `exemple-${i % VOISINS.length}` : r.user_id, _moi: r.espace_id === espace && !ex }; });
    };
    if (!u0.vu_at || Date.now() - new Date(u0.vu_at).getTime() > 3600e3) await admin.from("saas_app_users").update({ vu_at: new Date().toISOString() }).eq("id", u0.id);
    // Étapes que seul l'écran connaît : accueil et offre. Tout le reste est constaté par le serveur.
    if (action === "etape") { const e = String(b.etape ?? ""); if (["accueil_commence", "offre_vue"].includes(e) && espace === u0.id) await mesurer(admin, app, e, u0.id); return { status: 200, body: { ok: true } }; }
    if (espace === u0.id) { const j = (Date.now() - new Date(u0.at).getTime()) / 864e5; for (const n of [1, 7, 30]) if (j >= n && j < n + 60) await mesurer(admin, app, `retour_${n}`, u0.id); }

    if (action === "me") {
      // Données d'exemple encore présentes dans l'espace : l'application l'affiche (et propose de les vider) à l'administrateur
      const { count: exemples } = user.role === "admin" ? await admin.from("saas_app_rows").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("espace_id", espace).eq("data->>_exemple", "true") : { count: 0 };
      const membres = !!(app.paiement as any)?.membres && !!(await cleStripe(admin, app.id));
      return { status: 200, body: { user, ...et, espace, variante: titulaire.variante ?? "A", exemples: exemples ?? 0, paiements_membres: membres } };
    }
    if (action === "vider-exemples") {
      if (user.role !== "admin") throw new Err(403, "Seul l'administrateur de l'espace peut vider les exemples");
      const { error } = await admin.from("saas_app_rows").delete().eq("app_id", app.id).eq("espace_id", espace).eq("data->>_exemple", "true");
      if (error) throw new Err(500, "Les exemples n'ont pas pu être vidés, réessayez");
      return { status: 200, body: { ok: true } };
    }

    if (action === "checkout" || action === "portail") {
      if (!et.payant) throw new Err(400, "Cette application est gratuite");
      if (user.role !== "admin") throw new Err(403, "Seul l'administrateur de l'espace gère l'abonnement");
      const key = await cleStripe(admin, app.id);
      if (!key) throw new Err(400, "Le paiement n'est pas encore configuré");
      const retour = retourOk(String(b.retour ?? ""));
      if (!retour) throw new Err(400, "Adresse de retour invalide");
      // Le créateur a arrêté Bingoo : on n'encaisse plus personne pour un service qui va fermer
      if (action === "checkout" && (await admin.rpc("saas_proprio_arrete", { p_ws: app.workspace_id })).data) throw new Err(503, "Les nouveaux abonnements sont fermés pour le moment. Rien ne vous a été facturé.");
      if (action !== "portail" && !cleDeTest(key)) await mesurer(admin, app, "paiement_ouvert", titulaire.id);
      let customer = titulaire.stripe_customer;
      if (!customer) {
        customer = (await stripe(key, "customers", { email: titulaire.email, name: titulaire.nom ?? "", "metadata[app]": slug, "metadata[compte]": titulaire.id })).id;
        await admin.from("saas_app_users").update({ stripe_customer: customer }).eq("id", titulaire.id);
      }
      if (action === "portail") return { status: 200, body: { url: (await stripe(key, "billing_portal/sessions", { customer, return_url: retour })).url } };
      const f = ((app.spec as any)?.formules ?? [])[Number(b.formule)];
      if (!f || !(Number(f.prix) > 0)) throw new Err(400, "Formule introuvable");
      const prix = prixVariante(Number(f.prix), titulaire.variante, app.ab);
      const sep = retour.includes("?") ? "&" : "?";
      if (app.paiement?.modele === "unique") {
        const sess = await stripe(key, "checkout/sessions", {
          mode: "payment", customer, client_reference_id: titulaire.id, locale: "fr",
          "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur",
          "line_items[0][price_data][unit_amount]": String(Math.round(prix * 100)),
          "line_items[0][price_data][product_data][name]": `${(app.spec as any)?.nom ?? "Accès"} ${f.nom} (accès à vie)`.slice(0, 120),
          "payment_intent_data[metadata][formule]": String(f.nom).slice(0, 80), "payment_intent_data[metadata][app]": slug, "payment_intent_data[metadata][compte]": titulaire.id,
          "invoice_creation[enabled]": "true", allow_promotion_codes: "true",
          success_url: `${retour}${sep}paiement=ok`, cancel_url: retour,
        });
        return { status: 200, body: { url: sess.url } };
      }
      const sess = await stripe(key, "checkout/sessions", {
        mode: "subscription", customer, client_reference_id: titulaire.id, locale: "fr",
        "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur",
        "line_items[0][price_data][unit_amount]": String(Math.round(prix * 100)),
        "line_items[0][price_data][recurring][interval]": "month",
        "line_items[0][price_data][product_data][name]": `${(app.spec as any)?.nom ?? "Abonnement"} ${f.nom}`.slice(0, 120),
        "subscription_data[metadata][formule]": String(f.nom).slice(0, 80), "subscription_data[metadata][app]": slug, "subscription_data[metadata][variante]": titulaire.variante ?? "A",
        allow_promotion_codes: "true",
        success_url: `${retour}${sep}paiement=ok`, cancel_url: retour,
      });
      return { status: 200, body: { url: sess.url } };
    }
    // Essai terminé sans abonnement : seuls la lecture du compte et le paiement restent possibles
    if (!et.acces) throw new Err(402, "Votre essai est terminé : choisissez une formule pour continuer");

    // ---- Paiements entre membres (place de marché) : Stripe Connect sur le compte Stripe du créateur.
    // Le membre qui reçoit ouvre son compte Express (Stripe vérifie son identité) ; celui qui paie règle par carte,
    // l'argent va directement au membre, le créateur garde sa commission. Le montant est celui de la fiche que les deux voient.
    if (action === "encaisser" || action === "encaisser-etat" || action === "payer-membre" || action === "paye-membre") {
      const pay = (app.paiement ?? {}) as any;
      const key = await cleStripe(admin, app.id);
      if (!key || !pay.membres) throw new Err(400, "Les paiements entre membres ne sont pas activés sur cette application");
      if (estDemo(user.email)) throw new Err(403, "Créez un vrai compte pour payer ou recevoir des paiements");
      const compteDe = async (esp: string) => (await admin.from("saas_app_comptes").select("acct, pret").eq("app_id", app.id).eq("espace_id", esp).maybeSingle()).data as any;
      const pret = async (c: any, esp: string) => {
        if (!c?.acct) return false;
        if (c.pret) return true;
        const a = await stripe2(key, `core/accounts/${c.acct}?include=configuration.recipient`, undefined, "GET");
        const ok = a?.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status === "active";
        if (ok) await admin.from("saas_app_comptes").update({ pret: true, maj: new Date().toISOString() }).eq("app_id", app.id).eq("espace_id", esp);
        return ok;
      };
      if (action === "encaisser-etat") { const c = await compteDe(espace); const pk = /^(sk|rk)_test_/.test(key) ? null : (await admin.from("saas_app_secrets").select("stripe_pk").eq("app_id", app.id).maybeSingle()).data?.stripe_pk ?? null; return { status: 200, body: { branche: !!c?.acct, pret: await pret(c, espace), commission: Number(pay.commission ?? 10) || 0, pk } }; }
      // Retour de Stripe (paye-membre) : pas d'adresse de retour à donner
      const retour = action === "paye-membre" ? "" : retourOk(String(b.retour ?? ""));
      if (action !== "paye-membre" && !retour) throw new Err(400, "Adresse de retour invalide");
      const sep = retour.includes("?") ? "&" : "?";
      if (action === "encaisser") {
        let c = await compteDe(espace);
        if (!c?.acct) {
          let a: any;
          try {
            // Plateforme française : l'identité du membre passe par un jeton de compte (fait dans son navigateur avec la clé
            // publique en réel ; en mode test, Stripe accepte qu'il soit fait par le serveur)
            let jeton = /^(accttok|acct_tok|ct)_[A-Za-z0-9_]{8,200}$/.test(String(b.jeton ?? "")) ? String(b.jeton) : "";
            if (!jeton && /^(sk|rk)_test_/.test(key)) jeton = (await stripe2(key, "core/account_tokens", { contact_email: user.email, display_name: String(user.nom || user.email).slice(0, 80) })).id;
            if (!jeton) throw new Err(400, "Jeton de compte manquant");
            a = await stripe2(key, "core/accounts", {
              account_token: jeton, identity: { country: "fr" }, dashboard: "full",
              defaults: { responsibilities: { fees_collector: "stripe", losses_collector: "stripe" } },
              configuration: { merchant: { capabilities: { card_payments: { requested: true } } }, recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
              metadata: { app: slug, espace },
            });
          } catch (e) {
            if (e instanceof Err && e.status === 400) throw e;
            console.error("connect", app.id, String((e as Error).message).slice(0, 400));
            throw new Err(400, "Le créateur de l'application doit d'abord activer Stripe Connect sur son compte Stripe pour que les membres puissent recevoir des paiements.");
          }
          await admin.from("saas_app_comptes").upsert({ app_id: app.id, espace_id: espace, acct: a.id, pret: false });
          c = { acct: a.id, pret: false };
        }
        if (await pret(c, espace)) { try { return { status: 200, body: { url: (await stripe(key, `accounts/${c.acct}/login_links`, {})).url, pret: true } }; } catch { /* sinon, le formulaire de mise à jour */ } }
        const l = await stripe2(key, "core/account_links", { account: c.acct, use_case: { type: "account_onboarding", account_onboarding: { configurations: ["merchant", "recipient"], refresh_url: retour, return_url: `${retour}${sep}encaisser=ok` } } });
        return { status: 200, body: { url: l.url, pret: false } };
      }
      const montantDe = (d: any) => { for (const k of MONTANTS) { const n = Number(d?.[k]); if (n > 0) return Math.round(n * 100) / 100; } return 0; };
      if (action === "payer-membre") {
        const col = String(b.col ?? ""), id = String(b.id ?? "");
        if (regleColApp(app, col)?.partage !== "parties" || !/^[0-9a-f-]{36}$/.test(id)) throw new Err(400, "Cette fiche ne se paie pas en ligne");
        const { data: r } = await admin.from("saas_app_rows").select("id, espace_id, data").eq("app_id", app.id).eq("col", col).eq("id", id).maybeSingle();
        const d = ((r as any)?.data ?? {}) as any;
        if (!r) throw new Err(404, "Fiche introuvable");
        if (d._exemple) throw new Err(400, "C'est une fiche d'exemple : elle ne se paie pas. Les vraies réservations, elles, se règlent ici.");
        // L'autre partie de la fiche reçoit l'argent ; celui qui paie est forcément l'une des deux
        const receveur = r.espace_id === espace ? String(d._pour ?? "") : d._pour === espace ? r.espace_id : "";
        if (!receveur || receveur === espace) throw new Err(403, "Vous ne pouvez pas régler cette fiche");
        if (d._paye) throw new Err(409, "Cette fiche est déjà réglée");
        const montant = montantDe(d);
        if (!(montant >= 1)) throw new Err(400, "Aucun montant à régler sur cette fiche");
        const c = await compteDe(receveur);
        if (!(await pret(c, receveur))) throw new Err(409, "Ce membre n'a pas encore activé la réception des paiements");
        const pct = Math.max(0, Math.min(50, Number(pay.commission ?? 10) || 0)), frais = Math.round(montant * pct);
        // Le libellé du paiement : la fiche, sinon l'élément qu'elle vise (l'outil loué, le logement réservé…)
        const vers = regleColApp(app, col)?.vers, visee = vers && d[`${vers}_id`] ? (await admin.from("saas_app_rows").select("data").eq("app_id", app.id).eq("col", vers).eq("id", String(d[`${vers}_id`])).maybeSingle()).data?.data as any : null;
        const nom = String(d.titre ?? d.nom ?? d.objet ?? visee?.titre ?? visee?.nom ?? regleColApp(app, col)?.label ?? col).slice(0, 100);
        const sess = await stripe(key, "checkout/sessions", {
          mode: "payment", locale: "fr", customer_email: user.email,
          // Toujours en euros : le montant payé est celui que les deux membres voient
          "adaptive_pricing[enabled]": "false",
          "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur",
          "line_items[0][price_data][unit_amount]": String(Math.round(montant * 100)),
          "line_items[0][price_data][product_data][name]": nom || "Règlement",
          ...(frais > 0 ? { "payment_intent_data[application_fee_amount]": String(frais) } : {}),
          "payment_intent_data[transfer_data][destination]": c.acct,
          "metadata[app]": slug, "metadata[col]": col, "metadata[fiche]": id, "metadata[payeur]": espace,
          success_url: `${retour}${sep}paiement=ok&session={CHECKOUT_SESSION_ID}`, cancel_url: retour,
        });
        return { status: 200, body: { url: sess.url } };
      }
      // paye-membre : retour de Stripe, relu chez Stripe avant de marquer la fiche réglée (une seule fois)
      const sid = String(b.session ?? "");
      if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(sid)) throw new Err(400, "Session de paiement invalide");
      const ss = await stripe(key, `checkout/sessions/${sid}`, undefined, "GET");
      const m = ss.metadata ?? {};
      // Relu chez Stripe : payé et pour cette application (qui revient de Stripe importe peu, le fait est vrai pour les deux membres)
      if (m.app !== slug || !m.fiche || ss.payment_status !== "paid") throw new Err(400, "Paiement non reconnu");
      const { data: r } = await admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("col", m.col).eq("id", m.fiche).maybeSingle();
      if (!r) throw new Err(404, "Fiche introuvable");
      const montant = (Number(ss.amount_total) || 0) / 100;
      if (!(r.data as any)?._paye) await admin.from("saas_app_rows").update({ data: { ...(r.data as any), _paye: true, _paye_le: new Date().toISOString(), _paye_montant: montant, _stripe: sid }, maj: new Date().toISOString() }).eq("id", r.id);
      return { status: 200, body: { ok: true, montant, col: m.col, id: m.fiche } };
    }
    // ---- Mon compte
    if (action === "compte") {
      const nom = String(b.nom ?? "").trim().slice(0, 80);
      if (!nom) throw new Err(400, "Indiquez votre nom");
      await admin.from("saas_app_users").update({ nom }).eq("id", user.id);
      return { status: 200, body: { ok: true } };
    }
    if (action === "motdepasse") {
      const { data: me } = await admin.from("saas_app_users").select("pass").eq("id", user.id).single();
      const [salt, h] = String(me?.pass ?? ":").split(":");
      if (!egal(await pbkdf2(String(b.ancien ?? ""), salt), h)) throw new Err(400, "Mot de passe actuel incorrect");
      if (String(b.nouveau ?? "").length < 8) throw new Err(400, "Nouveau mot de passe : 8 caractères au moins");
      const sel = hex(crypto.getRandomValues(new Uint8Array(16)));
      await admin.from("saas_app_users").update({ pass: `${sel}:${await pbkdf2(String(b.nouveau), sel)}` }).eq("id", user.id);
      return { status: 200, body: { ok: true } };
    }

    // ---- Équipe : invitations (lien ou e-mail), rôles (administrateur, membre, lecture seule), places de la formule
    const estAdmin = user.role === "admin";
    if (action === "equipe") {
      const [{ data }, { data: inv }] = await Promise.all([
        admin.from("saas_app_users").select("id, nom, email, role, at, vu_at").eq("app_id", app.id).eq("espace_id", espace).order("at"),
        estAdmin ? admin.from("saas_app_invites").select("code, email, role, at").eq("espace_id", espace).is("utilise_at", null).gte("at", new Date(Date.now() - 14 * 864e5).toISOString()).order("at", { ascending: false }) : Promise.resolve({ data: [] }),
      ]);
      return { status: 200, body: { membres: (data ?? []).map((m: any) => ({ ...m, moi: m.id === user.id, titulaire: m.id === espace })), invitations: inv ?? [], places: places(app, titulaire), role: user.role } };
    }
    if (action === "inviter") {
      if (!estAdmin) throw new Err(403, "Seul un administrateur peut inviter");
      const max = places(app, titulaire);
      const [{ count }, { count: attente }] = await Promise.all([
        admin.from("saas_app_users").select("id", { count: "exact", head: true }).eq("espace_id", espace),
        admin.from("saas_app_invites").select("code", { count: "exact", head: true }).eq("espace_id", espace).is("utilise_at", null).gte("at", new Date(Date.now() - 14 * 864e5).toISOString()),
      ]);
      if ((count ?? 0) >= (max ?? 50)) throw new Err(403, max != null ? `Votre formule compte ${max} place${max > 1 ? "s" : ""} : passe à une formule supérieure pour inviter plus de monde` : "50 membres au plus par espace");
      if ((attente ?? 0) >= 30) throw new Err(429, "Trop d'invitations en attente");
      const email = String(b.email ?? "").trim().toLowerCase().slice(0, 160);
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Err(400, "Adresse e-mail invalide");
      const role = ROLES.includes(b.role) ? b.role : "membre";
      const code = hex(crypto.getRandomValues(new Uint8Array(12)));
      await admin.from("saas_app_invites").insert({ code, app_id: app.id, espace_id: espace, par: user.id, email: email || null, role });
      const retour = retourOk(String(b.retour ?? ""));
      if (email && retour) {
        const lien = `${retour}${retour.includes("?") ? "&" : "?"}invite=${code}`;
        const { mailInvitation } = await import("./app-mails.ts");
        await mailInvitation(app, slug, email, user.nom ?? "Un collègue", lien, code).catch((e) => console.error("invitation", e));
      }
      return { status: 200, body: { code } };
    }
    if (action === "revoquer") {
      if (!estAdmin) throw new Err(403, "Seul un administrateur peut annuler une invitation");
      await admin.from("saas_app_invites").delete().eq("espace_id", espace).eq("code", String(b.code ?? "")).is("utilise_at", null);
      return { status: 200, body: { ok: true } };
    }
    if (action === "role") {
      if (!estAdmin) throw new Err(403, "Seul un administrateur peut changer les rôles");
      const role = ROLES.includes(b.role) ? b.role : null;
      if (!role || String(b.id) === espace) throw new Err(400, "Le titulaire de l'espace reste administrateur");
      await admin.from("saas_app_users").update({ role }).eq("app_id", app.id).eq("espace_id", espace).eq("id", String(b.id));
      return { status: 200, body: { ok: true } };
    }
    if (action === "retirer") {
      if (!estAdmin) throw new Err(403, "Seul un administrateur peut retirer un membre");
      if (String(b.id) === espace) throw new Err(400, "Le titulaire de l'espace ne peut pas être retiré");
      await admin.from("saas_app_users").delete().eq("app_id", app.id).eq("espace_id", espace).eq("id", String(b.id));
      return { status: 200, body: { ok: true } };
    }
    if (action === "quitter") {
      if (user.id === espace) throw new Err(400, "Le titulaire ne peut pas quitter son propre espace");
      await admin.from("saas_app_users").update({ espace_id: user.id, role: "admin" }).eq("id", user.id);
      return { status: 200, body: { ok: true } };
    }
    // Lecture seule : consultation des données, pas de modification
    if (["add", "update", "remove"].includes(action) && user.role === "lecture") throw new Err(403, "Votre accès est en lecture seule : demandez à un administrateur de changer votre rôle");

    // ---- E-mails aux clients de l'utilisateur (confirmation, rappel, relance), tout de suite ou à une date
    if (action === "mail") {
      if (user.role === "lecture") throw new Err(403, "Votre accès est en lecture seule");
      return { status: 200, body: await programmerMail(admin, app, espace, b, { nom: u0.nom, email: u0.email }) };
    }
    if (action === "mail-annuler") {
      await admin.from("saas_app_envois").update({ statut: "annule" }).eq("app_id", app.id).eq("espace_id", espace).eq("id", String(b.id ?? "")).eq("statut", "attente");
      return { status: 200, body: { ok: true } };
    }
    if (action === "mails") {
      const { data } = await admin.from("saas_app_envois").select("id, a, sujet, statut, quand, envoye_at, erreur").eq("app_id", app.id).eq("espace_id", espace).order("quand", { ascending: false }).limit(200);
      return { status: 200, body: data ?? [] };
    }
    // ---- Fichiers (photos, PDF, logos) : 4,5 Mo au plus, servis par une adresse impossible à deviner
    if (action === "upload") {
      if (user.role === "lecture") throw new Err(403, "Votre accès est en lecture seule");
      const brut = String(b.data ?? "").replace(/^data:[^,]*,/, "");
      const bin = Uint8Array.from(atob(brut), (c) => c.charCodeAt(0));
      if (!bin.length) throw new Err(400, "Fichier vide");
      if (bin.length > LIM.octetsFichier) throw new Err(413, "Fichier trop lourd (4,5 Mo au plus)");
      const { count } = await admin.from("saas_app_fichiers").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("espace_id", espace);
      if ((count ?? 0) >= LIM.fichiersEspace) throw new Err(403, "Limite de fichiers atteinte pour cet espace");
      const type = /^[a-z]+\/[a-z0-9.+-]+$/i.test(String(b.type ?? "")) ? String(b.type) : "application/octet-stream";
      if (/html|javascript|svg/i.test(type)) throw new Err(400, "Type de fichier non accepté");
      const id = hex32(), chemin = `${app.id}/${espace}/${id}`;
      const { error } = await admin.storage.from("app-fichiers").upload(chemin, bin, { contentType: type, upsert: false });
      if (error) throw new Err(500, "Envoi du fichier impossible, réessaie");
      const nom = String(b.nom ?? "fichier").replace(/[\\/<>"]/g, "").slice(0, 120) || "fichier";
      await admin.from("saas_app_fichiers").insert({ id, app_id: app.id, espace_id: espace, nom, type, taille: bin.length, chemin });
      return { status: 200, body: { id, nom, type, taille: bin.length, url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/t/app/${slug}/f/${id}` } };
    }
    // ---- Agenda : un lien d'abonnement (Google Agenda, Outlook, Apple) pour l'espace
    // ---- Agenda et tableur : des liens d'abonnement (Google Agenda, Outlook, Apple ; Google Sheets, Excel) pour l'espace, mis à jour tout seuls
    if (action === "agenda" || action === "tableur") {
      if (action === "agenda" && !agendaDe(app.spec)) throw new Err(400, "Cette application n'a pas de dates à mettre dans un agenda");
      let { data: a } = await admin.from("saas_app_agendas").select("jeton").eq("espace_id", espace).eq("app_id", app.id).maybeSingle();
      if (!a) ({ data: a } = await admin.from("saas_app_agendas").insert({ espace_id: espace, app_id: app.id, jeton: hex32() }).select("jeton").single());
      const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/t/app/${slug}`;
      if (action === "agenda") return { status: 200, body: { url: `${base}/agenda/${a!.jeton}.ics` } };
      const col = colOk(b.col);
      return { status: 200, body: { url: `${base}/tableur/${a!.jeton}/${col}.csv` } };
    }

    // ---- IA de l'application (rédiger, résumer, analyser…) : plafonnée par compte et par application chaque jour
    if (action === "ia") {
      if (!et.acces) throw new Err(402, "Votre essai est terminé : abonnez-vous pour continuer");
      const consigne = String(b.consigne ?? "").trim().slice(0, 2000);
      const texte = String(b.texte ?? "").slice(0, 12000);
      if (!consigne) throw new Err(400, "Consigne vide");
      // Quota inclus chaque mois selon la formule du créateur ; au-delà, sa propre clé d'IA (s'il l'a branchée)
      const cle = await cleCreateur(admin, app.id);
      if (!cle) await volumeCompris(admin, app, IA_FERMEE);
      const ok = (await admin.rpc("saas_app_ia_compter", { p_app: app.id, p_user: u0.id, p_max_user: estDemo(u0.email) ? 5 : enEssai(app, titulaire) ? ESSAI_IA : cle ? 500 : 40, p_max_app: cle ? 20000 : IA_JOUR_APP })).data;
      if (!ok) throw new Err(429, "Limite d'utilisation de l'assistant atteinte pour aujourd'hui, réessaie demain");
      const { ask, askJson } = await import("./core.ts");
      const { aiCtx } = await import("./ai-ctx.ts");
      const prompt = `Tu es l'assistant intégré de l'application « ${String(app.spec?.nom ?? "").slice(0, 60)} » (${String(app.spec?.pitch ?? "").slice(0, 200)}).
Réponds en français, directement, sans préambule ni commentaire sur toi-même.
Consigne : ${consigne}${texte ? `\n\nTexte ou données fournis :\n"""\n${texte}\n"""` : ""}`;
      if (cle) return { status: 200, body: { resultat: await iaSurSaCle(cle, prompt, !!b.json, 2500) } };
      const ctxIa = { ws: null, feature: `app/ia/${slug}`.slice(0, 60), live: true };
      if (b.json) return { status: 200, body: { resultat: await aiCtx.run(ctxIa, () => askJson<unknown>(prompt + "\nRéponds uniquement en JSON valide.", { fast: true, maxTokens: 2500 })) } };
      return { status: 200, body: { resultat: (await aiCtx.run(ctxIa, () => ask(prompt, { fast: true, maxTokens: 2500 }))).trim() } };
    }

    // ---- Données de l'espace
    // Transactions entre deux membres (partage: "parties") : réservation, commande, demande, message ou avis qui vise un élément
    // d'une collection partagée. Visible par son auteur ET par le propriétaire de l'élément visé (champ serveur _pour), par personne d'autre.
    const regleCol = (col: string) => ((app.spec as any)?.collections ?? []).find((c: any) => c.nom === col);
    const parties = (col: string) => regleCol(col)?.partage === "parties";
    const lesParties = (q: any) => q.or(`espace_id.eq.${espace},data->>_pour.eq.${espace}`);
    const avecRecu = async (xs: any[]) => (await auteurs(xs)).map((x: any, i: number) => ({ ...x, _recu: (xs[i]?.data as any)?._pour === espace && (xs[i]?.espace_id !== espace || (xs[i]?.data as any)?._exemple === true) }));
    if (action === "list" && parties(colOk(b.col))) {
      let q = lesParties(rowsPartage().eq("col", colOk(b.col)));
      for (const [k, v] of Object.entries(b.where ?? {}).slice(0, 5)) if (/^[a-z][a-z0-9_]{0,39}$/.test(k) && ["string", "number", "boolean"].includes(typeof v)) q = q.eq(`data->>${k}`, String(v));
      const { data } = await q.order("at", { ascending: false }).limit(Math.min(1000, Number(b.limit) || 500));
      return { status: 200, body: await avecRecu(data ?? []) };
    }
    if (action === "get" && parties(colOk(b.col))) {
      const { data } = await lesParties(rowsPartage().eq("col", colOk(b.col)).eq("id", String(b.id))).maybeSingle();
      if (!data) throw new Err(404, "Élément introuvable");
      return { status: 200, body: (await avecRecu([data]))[0] };
    }
    if (action === "list" && partagee(colOk(b.col))) {
      // Les exemples d'une collection partagée ne sont vus que par le membre qui les a reçus
      let q = rowsPartage().eq("col", colOk(b.col)).or(`espace_id.eq.${espace},data->>_exemple.is.null`);
      for (const [k, v] of Object.entries(b.where ?? {}).slice(0, 5)) if (/^[a-z][a-z0-9_]{0,39}$/.test(k) && ["string", "number", "boolean"].includes(typeof v)) q = q.eq(`data->>${k}`, String(v));
      const { data } = await q.order("at", { ascending: false }).limit(Math.min(1000, Number(b.limit) || 500));
      return { status: 200, body: await auteurs(data ?? []) };
    }
    if (action === "get" && partagee(colOk(b.col))) {
      const { data } = await rowsPartage().eq("col", colOk(b.col)).eq("id", String(b.id)).maybeSingle();
      if (!data) throw new Err(404, "Élément introuvable");
      return { status: 200, body: (await auteurs([data]))[0] };
    }
    // Règles de données déclarées dans le projet (droits par membre, archives, unicité) : appliquées ici, pas par l'écran
    const RG = await import("./regles-donnees.ts"), regles = RG.reglesDe(app.spec);
    const droitsDe = (col: string) => RG.filtreDroits(regles, col, user as any);
    const unique = async (col: string, data: Record<string, unknown>, sauf?: string) => {
      const r = (regles.uniques ?? []).find((x) => x.col === col); if (!r) return null;
      let q = rows().eq("col", col); for (const c of r.champs.slice(0, 4)) q = q.eq(`data->>${c}`, String(data[c] ?? ""));
      const { data: L } = await q.limit(20); return RG.conflitUnique(regles, col, data, (L ?? []) as any, sauf);
    };
    if (action === "list") {
      let q = rows().eq("col", colOk(b.col));
      { const f = droitsDe(colOk(b.col)); if (f) q = q.eq(`data->>${f.champ}`, f.valeur); }
      if (RG.archivable(regles, colOk(b.col)) && !b.archives) q = q.or("data->>_archive.is.null,data->>_archive.neq.true");
      for (const [k, v] of Object.entries(b.where ?? {}).slice(0, 5)) if (/^[a-z][a-z0-9_]{0,39}$/.test(k) && ["string", "number", "boolean"].includes(typeof v)) q = q.eq(`data->>${k}`, String(v));
      const { data } = await q.order("at", { ascending: false }).limit(Math.min(1000, Number(b.limit) || 500));
      return { status: 200, body: (data ?? []).map(ligne) };
    }
    if (action === "get") {
      const { data } = await rows().eq("col", colOk(b.col)).eq("id", String(b.id)).maybeSingle();
      if (!data || !RG.peutVoir(droitsDe(colOk(b.col)), (data as any).data)) throw new Err(404, "Élément introuvable");
      return { status: 200, body: ligne(data) };
    }
    // Automatisations du logiciel (déclaratives) : jouées côté serveur, dans l'espace de l'utilisateur
    const autos = async (evenement: "fiche_creee" | "fiche_modifiee", col: string, row: { id: string; data: Record<string, unknown> }, avant?: Record<string, unknown>) => {
      const { lancerAutos } = await import("./automatisations.ts");
      return await lancerAutos({ admin, app, evenement, col, row, avant, espace, userId: user.id, limite: LIM.rows,
        email: async (sujet, texte, cle) => { const { mailAutomatisation } = await import("./app-mails.ts"); await mailAutomatisation(app, slug, titulaire as any, sujet, texte, cle); },
        client: (m) => programmerMail(admin, app, espace, m, { nom: titulaire.nom, email: titulaire.email }, m.garde) });
    };
    if (action === "add") {
      const col = colOk(b.col);
      // Même indicateur, même client, même mois : la saisie corrige la valeur au lieu d'en ajouter une seconde
      if ((app.spec as any)?.metier?.mois) { const f = (app.spec as any).metier.familles.mesures; if (f?.col === col) { const { aRemplacer } = await import("./regles-metier.mjs"), x = propre(b.data), id = aRemplacer((app.spec as any).metier, col, x, ((await rows().eq("col", col).eq(`data->>${f.indicateur}`, String((x as any)[f.indicateur] ?? "")).limit(1000)).data ?? []) as any[]); if (id) { const { data } = await admin.from("saas_app_rows").update({ data: sansCalcul(x), maj: new Date().toISOString() }).eq("id", id).select("id, data, at, maj").single(); return { status: 200, body: ligne(data) }; } } }
      const { count } = await admin.from("saas_app_rows").select("id", { count: "exact", head: true }).eq("app_id", app.id).eq("espace_id", espace);
      if ((count ?? 0) >= LIM.rows) throw new Err(403, "Limite de données atteinte pour cet espace");
      await verifierQuota(admin, app, titulaire, espace, col);
      let donnees: Record<string, unknown> = sansCalcul(propre(b.data));
      if (parties(col)) {
        // L'élément visé doit exister dans la collection partagée : son propriétaire devient l'autre partie
        const vers = String(regleCol(col)?.vers ?? ""), ref = String((donnees as any)[`${vers}_id`] ?? "");
        if (!vers || !ref) throw new Err(400, "Il manque l'élément concerné");
        const { data: cible } = await rowsPartage().eq("col", vers).eq("id", ref).maybeSingle();
        if (!cible) throw new Err(404, "L'élément concerné n'existe plus");
        // Règle de toute place de marché : on ne réserve pas, n'achète pas et ne note pas son propre élément
        // (un exemple de l'espace reste permis, pour essayer l'application)
        if ((cible as any).espace_id === espace && (cible as any).data?._exemple !== true) throw new Err(400, `C'est votre propre ${String(regleCol(vers)?.label ?? "élément").toLowerCase().replace(/s$/, "")} : choisissez celui d'un autre membre.`);
        donnees = { ...donnees, _pour: (cible as any).espace_id };
      }
      { const c = await unique(col, donnees); if (c) throw new Err(409, `Déjà pris : une autre fiche a les mêmes ${c.regle.champs.join(" et ")}.`); }
      { const h = horsFormule(app, titulaire, col, donnees); if (h) throw new Err(403, h); }
      { const m = await regleMetier(admin, app, espace, col, null, donnees); if (m.erreur) throw new Err(409, m.erreur, m.manque?.length ? { manque: m.manque } : {}); donnees = m.donnees; }
      const { data } = await admin.from("saas_app_rows").insert({ app_id: app.id, user_id: user.id, espace_id: espace, col, data: donnees }).select("id, data, at, maj, espace_id, user_id").single();
      let cree: any = null;
      if (data && (app.spec as any)?.metier) {
        const annuler = async (m: string) => { await admin.from("saas_app_rows").delete().eq("id", (data as any).id); throw new Err(409, m); };
        const m = await regleMetier(admin, app, espace, col, null, donnees, data as any); if (m.erreur) await annuler(m.erreur);
        await appliquerValidation(admin, app, espace, col, donnees); // accord reçu au téléphone et noté par le professionnel : même effet que celui du client
        cree = await convertirAffaire(admin, app, titulaire, user.id, espace, col, null, donnees); await suiteTravaux(admin, app, espace, user.id, col, null, data); await suiteEcheance(admin, app, espace, user.id, col, null, data);
        await appliquerEffet(admin, app, espace, col, donnees).catch((e) => annuler(e instanceof Err ? e.message : "Le stock n'a pas pu être mis à jour."));
        Object.assign(data as any, await numeroUnique(admin, app, espace, col, data));
      }
      // Deux enregistrements au même instant : la fiche la plus ancienne reste, l'autre est retirée et refusée
      if (data && (regles.uniques ?? []).some((x) => x.col === col)) { const r = (regles.uniques ?? []).find((x) => x.col === col)!; let q = rows().eq("col", col); for (const c of r.champs.slice(0, 4)) q = q.eq(`data->>${c}`, String((donnees as any)[c] ?? "")); const { data: L } = await q.limit(20);
        if (RG.perdantSimultane(regles, col, data as any, (L ?? []) as any)) { await admin.from("saas_app_rows").delete().eq("id", (data as any).id); throw new Err(409, `Déjà pris : une autre fiche vient d'être enregistrée avec les mêmes ${r.champs.join(" et ")}.`); } }
      if (data && ((app.spec as any)?.automatisations ?? []).length) (data as any).data = await autos("fiche_creee", col, data as any);
      if ((app as any).connexions?.liste?.length) { const { prevenir } = await import("./connexions.ts"); prevenir(admin, app as any, "fiche_creee", { id: data?.id, ...((data?.data as object) ?? {}) }, col); }
      // Première ligne à lui (les données d'exemple ne passent pas par ici) : il a quitté l'accueil
      await mesurer(admin, app, "accueil_termine", espace);
      if (col === colValeur(app)) await mesurer(admin, app, "premiere_valeur", espace);
      return { status: 200, body: partagee(col) ? (await auteurs([data]))[0] : parties(col) ? (await avecRecu([data]))[0] : { ...ligne(data), ...(cree ? { _cree: cree } : {}) } };
    }
    if (action === "update") {
      const col = colOk(b.col);
      // Transaction : son auteur ET le propriétaire de l'élément visé peuvent la faire avancer (accepter, refuser, terminer…)
      const { data: cur } = parties(col) ? await lesParties(rowsPartage().eq("col", col).eq("id", String(b.id))).maybeSingle() : await rows().eq("col", col).eq("id", String(b.id)).maybeSingle();
      if (!cur || !RG.peutVoir(droitsDe(col), cur.data as any)) throw new Err(404, "Élément introuvable");
      { const c = await unique(col, { ...(cur.data as object), ...propre(b.data) }, cur.id); if (c) throw new Err(409, `Déjà pris : une autre fiche a les mêmes ${c.regle.champs.join(" et ")}.`); }
      const gp = gardePaye(cur.data, propre(b.data));
      { const h = horsFormule(app, titulaire, col, gp.nouv as any, cur.data as any); if (h) throw new Err(403, h); }
      { const m = await regleMetier(admin, app, espace, col, cur.data as any, { ...(cur.data as object), ...gp.nouv }, { id: cur.id }); if (m.erreur) throw new Err(409, m.erreur, m.manque?.length ? { manque: m.manque } : {}); gp.nouv = m.donnees; }
      const garde = { ...(parties(col) ? { _pour: (cur.data as any)?._pour } : {}), ...gp.garde };
      const { data } = await admin.from("saas_app_rows").update({ data: { ...sansCalcul(propre({ ...(cur.data as object), ...gp.nouv })), ...garde }, maj: new Date().toISOString() }).eq("id", cur.id).select("id, data, at, maj").single();
      if (data) Object.assign(data as any, await numeroUnique(admin, app, espace, col, data));
      const cree = data ? await convertirAffaire(admin, app, titulaire, user.id, espace, col, cur.data, (data as any).data) : null; if (data) { await suiteTravaux(admin, app, espace, user.id, col, cur.data, data); await suiteEcheance(admin, app, espace, user.id, col, cur.data, data); }
      if (data && ((app.spec as any)?.automatisations ?? []).length) (data as any).data = await autos("fiche_modifiee", col, data as any, cur.data as any);
      if ((app as any).connexions?.liste?.length) { const { prevenir } = await import("./connexions.ts"); prevenir(admin, app as any, "fiche_modifiee", { id: data?.id, ...((data?.data as object) ?? {}) }, col); }
      return { status: 200, body: { ...ligne(data), ...(cree ? { _cree: cree } : {}) } };
    }
    if (action === "remove") {
      let effacee: any = null;
      { const f = droitsDe(colOk(b.col)); if (f) { const { data: cur } = await rows().eq("col", colOk(b.col)).eq("id", String(b.id)).maybeSingle(); if (!cur || !RG.peutVoir(f, (cur as any).data)) throw new Err(404, "Élément introuvable"); } }
      if ((app.spec as any)?.metier) { const { data: cur } = await rows().eq("col", colOk(b.col)).eq("id", String(b.id)).maybeSingle(), { refusSuppression } = await import("./metier-familles.mjs"), m = cur && (cur as any).data?._exemple !== true ? refusSuppression((app.spec as any).metier, colOk(b.col), (cur as any).data) : null; if (m) throw new Err(409, m); effacee = (cur as any)?.data; if (effacee && colOk(b.col) === (app.spec as any).metier.familles?.travaux?.postes.col) { const v = await regleMetier(admin, app, espace, colOk(b.col), effacee, effacee, { id: String(b.id) }); if (/devis/.test(v.erreur ?? "")) throw new Err(409, v.erreur!); } }
      await admin.from("saas_app_rows").delete().eq("app_id", app.id).eq("espace_id", espace).eq("col", colOk(b.col)).eq("id", String(b.id)); if (effacee) await suiteTravaux(admin, app, espace, user.id, colOk(b.col), effacee, null);
      return { status: 200, body: { ok: true } };
    }
    throw new Err(404, "Action inconnue");
  } catch (e) {
    if (e instanceof Err) return { status: e.status, body: { error: e.message, ...e.plus } };
    if (e instanceof SyntaxError) return { status: 400, body: { error: "Requête invalide" } };
    console.error("app", e);
    return { status: 500, body: { error: "Erreur du serveur, réessaie" } };
  }
}


/** Fichier d'une application (adresse impossible à deviner). */
export async function appFichierUtilisateur(admin: SupabaseClient, slug: string, id: string) {
  if (!/^[0-9a-f]{32}$/.test(id)) return null;
  const { data: app } = await admin.from("saas_apps").select("id").eq("slug", slug).maybeSingle();
  if (!app) return null;
  const { data: f } = await admin.from("saas_app_fichiers").select("chemin, type, nom").eq("id", id).eq("app_id", app.id).maybeSingle();
  if (!f) return null;
  const { data } = await admin.storage.from("app-fichiers").download(f.chemin);
  return data ? { blob: data, type: f.type ?? "application/octet-stream", nom: f.nom ?? "fichier" } : null;
}

/** L'agenda d'une application : celui que le créateur a décrit, sinon la première collection qui porte une date
 *  (demandes d'un site : date souhaitée et heure ; réservations : date de début et de fin…). */
export function agendaDe(spec: any): { collection: string; champ_date: string; champ_heure?: string; champ_fin?: string; champs_titre: string[]; duree?: any } | null {
  if (spec?.agenda?.collection) return { ...spec.agenda, champs_titre: Array.isArray(spec.agenda.champs_titre) ? spec.agenda.champs_titre : [spec.agenda.champ_titre].filter(Boolean) };
  const cols = (spec?.collections ?? []) as any[];
  const ordre = ["date_souhaitee", "date_debut", "date", "debut", "date_rdv", "jour", "date_reservation", "echeance", "date_limite"];
  for (const c of [...cols].sort((a, b) => Number(!(a.champs ?? []).some((x: any) => ordre.includes(x.nom))) - Number(!(b.champs ?? []).some((x: any) => ordre.includes(x.nom))))) {
    const ch = (c.champs ?? []) as any[], dates = ch.filter((x) => x.type === "date" || ordre.includes(x.nom));
    if (!dates.length) continue;
    const date = dates.find((x) => ordre.includes(x.nom)) ?? dates[0];
    const fin = ch.find((x) => x.nom !== date.nom && /^(date_)?(fin|retour|depart|sortie)/.test(x.nom));
    const heure = ch.find((x) => /^heure(_debut)?$/.test(x.nom));
    const titres = ["titre", "nom", "service", "objet", "client", "prenom", "sujet"].filter((k) => ch.some((x) => x.nom === k)).slice(0, 2);
    return { collection: c.nom, champ_date: date.nom, champ_heure: heure?.nom ?? "heure", ...(fin ? { champ_fin: fin.nom } : {}), champs_titre: titres.length ? titres : [ch.find((x) => x.type === "texte")?.nom].filter(Boolean) as string[], ...(ch.some((x) => x.nom === "duree") ? { duree: "duree" } : {}) };
  }
  return null;
}
/** Les fiches d'un espace dans une collection : les siennes, et pour une transaction les reçues ; jamais les exemples. */
async function fichesEspace(admin: SupabaseClient, app: any, espace: string, col: string) {
  const parties = ((app.spec as any)?.collections ?? []).find((c: any) => c.nom === col)?.partage === "parties";
  const q = admin.from("saas_app_rows").select("id, data, at").eq("app_id", app.id).eq("col", col);
  const { data } = await (parties ? q.or(`espace_id.eq.${espace},data->>_pour.eq.${espace}`) : q.eq("espace_id", espace)).order("at", { ascending: false }).limit(3000);
  return ((data ?? []) as any[]).filter((r) => r.data?._exemple !== true);
}
async function espaceDuJeton(admin: SupabaseClient, slug: string, jeton: string) {
  if (!/^[0-9a-f]{32}$/.test(jeton)) return null;
  const { data: app } = await admin.from("saas_apps").select("id, spec").eq("slug", slug).maybeSingle();
  if (!app) return null;
  const { data: a } = await admin.from("saas_app_agendas").select("espace_id").eq("jeton", jeton).eq("app_id", app.id).maybeSingle();
  return a ? { app, espace: a.espace_id as string } : null;
}

/** Flux iCalendar d'un espace (abonnement depuis Google Agenda, Outlook, Apple). */
export async function appAgendaIcs(admin: SupabaseClient, slug: string, jeton: string) {
  const t = await espaceDuJeton(admin, slug, jeton);
  const ag = t && agendaDe(t.app.spec);
  if (!t || !ag) return null;
  const { app } = t;
  const rows = await fichesEspace(admin, app, t.espace, ag.collection);
  const esc = (x: unknown) => String(x ?? "").replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => "\\" + c).replace(/\r?\n/g, "\\n").slice(0, 900);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const jourPlus = (j: string, n: number) => { const d = new Date(`${j}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10).replace(/-/g, ""); };
  const evts: string[] = [];
  for (const r of rows) {
    const d = r.data ?? {};
    if (/annul|refus/i.test(String(d.statut ?? ""))) continue;
    const jour = String(d[ag.champ_date] ?? "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jour)) continue;
    const heure = ag.champ_heure && /^\d{1,2}[:h]\d{2}/.test(String(d[ag.champ_heure] ?? "")) ? String(d[ag.champ_heure]).replace("h", ":").slice(0, 5).padStart(5, "0") : null;
    const titre = ag.champs_titre.map((k: string) => d[k]).filter(Boolean).join(" · ") || (app.spec as any)?.nom;
    const desc = Object.entries(d).filter(([k, v]) => !/^_/.test(k) && v !== null && v !== "" && typeof v !== "object" && !ag.champs_titre.includes(k)).slice(0, 10).map(([k, v]) => `${k.replace(/_/g, " ")} : ${v}`).join("\n");
    const tete = `BEGIN:VEVENT\r\nUID:${r.id}@${slug}\r\nDTSTAMP:${fmt(new Date())}\r\n`, pied = `SUMMARY:${esc(titre)}\r\nDESCRIPTION:${esc(desc)}\r\nEND:VEVENT`;
    if (heure) {
      const off = (new Date(`${jour}T12:00:00Z`).toLocaleString("en-US", { timeZone: "Europe/Paris", timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)/)?.[1] ?? "+1").padStart(2, "+");
      const debut = new Date(`${jour}T${heure}:00${off[0]}${off.slice(1).padStart(2, "0")}:00`);
      const mn = Number(typeof ag.duree === "string" ? String(d[ag.duree] ?? "").match(/\d+/)?.[0] : ag.duree) || 60;
      evts.push(`${tete}DTSTART:${fmt(debut)}\r\nDTEND:${fmt(new Date(debut.getTime() + mn * 60e3))}\r\n${pied}`);
    } else {
      const fin = ag.champ_fin ? String(d[ag.champ_fin] ?? "").slice(0, 10) : "";
      const fin2 = /^\d{4}-\d{2}-\d{2}$/.test(fin) && fin >= jour ? jourPlus(fin, 1) : jourPlus(jour, 1);
      evts.push(`${tete}DTSTART;VALUE=DATE:${jour.replace(/-/g, "")}\r\nDTEND;VALUE=DATE:${fin2}\r\n${pied}`);
    }
  }
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Bingoo//${slug}//FR\r\nX-WR-CALNAME:${esc((app.spec as any)?.nom)}\r\nX-PUBLISHED-TTL:PT15M\r\n${evts.join("\r\n")}${evts.length ? "\r\n" : ""}END:VCALENDAR\r\n`;
}

/** Une collection en CSV (virgules, UTF-8) pour Google Sheets : =IMPORTDATA("lien"), mis à jour tout seul. */
export async function appTableurCsv(admin: SupabaseClient, slug: string, jeton: string, col: string) {
  const t = await espaceDuJeton(admin, slug, jeton);
  const c = t && ((t.app.spec as any)?.collections ?? []).find((x: any) => x.nom === col);
  if (!t || !c) return null;
  const rows = await fichesEspace(admin, t.app, t.espace, col);
  // Les champs déclarés, puis ceux que les fiches portent en plus (l'heure d'un rendez-vous, par exemple)
  const decl = ((c.champs ?? []) as any[]).map((x) => x.nom);
  const plus = [...new Set(rows.flatMap((r) => Object.keys(r.data ?? {})))].filter((k) => !/^_/.test(k) && !decl.includes(k) && !["id", "ref", "cree_le"].includes(k)).slice(0, 12);
  const ch = [...decl, ...plus];
  const cel = (v: unknown) => { let s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [[...ch, "cree_le"].map(cel).join(","), ...rows.map((r) => [...ch.map((k) => r.data?.[k]), String(r.at ?? "").slice(0, 16).replace("T", " ")].map(cel).join(","))].join("\r\n") + "\r\n";
}
