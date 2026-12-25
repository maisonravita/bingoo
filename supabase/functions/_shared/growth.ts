// Croissance : préchauffage, boîte mail, équipe, CRM, agenda, abonnements Stripe.
import nodemailer from "npm:nodemailer@6.9.16";
import { HttpError } from "./http.ts";
import { admin, alerteJean, CREDITS_PRO_MOIS, env, log, PACKS, PERIODES, periodesDe, PLANS, PRIX_TTC, VENTE, VENTE_AVANT, EMAIL_ETUDIANT, type Prospect, type Workspace } from "./core.ts";

const APP = (ws: Workspace) => (ws.app_url || env("APP_URL", "https://bingoo.fr")).replace(/\/$/, "");
const today = () => new Date().toISOString().slice(0, 10);

// =====================================================================
// Préchauffage : montée progressive des envois sur 4 semaines
// =====================================================================
export const RAMP = [10, 20, 35, 50];
export function warmup(ws: Workspace) {
  // Santé de l'envoi : sans SPF ni DKIM (ou trop de rebonds), 5 par jour au plus tant que ce n'est pas corrigé
  const s = (ws as Workspace & { sante_envoi?: { limite?: number | null } }).sante_envoi;
  const limit = Math.min(ws.daily_limit || 10, typeof s?.limite === "number" ? s.limite : Infinity);
  if (!ws.warmup_started) return { week: 1, day: 0, cap: Math.min(RAMP[0], limit), done: false, ramp: RAMP };
  const days = Math.max(0, Math.floor((Date.now() - new Date(`${ws.warmup_started}T00:00:00Z`).getTime()) / 864e5));
  const week = Math.floor(days / 7);
  const done = week >= RAMP.length;
  return { week: Math.min(week + 1, RAMP.length), day: days + 1, cap: done ? limit : Math.min(RAMP[week], limit), done, ramp: RAMP };
}
export async function markWarmup(ws: Workspace) {
  if (ws.warmup_started) return;
  const d = today();
  await admin.from("workspaces").update({ warmup_started: d }).eq("id", ws.id).is("warmup_started", null);
  ws.warmup_started = d;
}

// =====================================================================
// Boîte mail (SMTP sécurisé, port 465, mot de passe d'application chiffré)
// =====================================================================
export const MAILBOXES: Record<string, { label: string; host: string; port: number; help: string }> = {
  gmail: { label: "Gmail / Google Workspace", host: "smtp.gmail.com", port: 465, help: "Active la validation en 2 étapes, puis crée un mot de passe d'application sur myaccount.google.com/apppasswords." },
  ovh: { label: "OVH (MX Plan, Email Pro)", host: "ssl0.ovh.net", port: 465, help: "Utilise le mot de passe de ta boîte e-mail OVH." },
  ionos: { label: "IONOS", host: "smtp.ionos.fr", port: 465, help: "Utilise le mot de passe de ta boîte e-mail IONOS." },
  zoho: { label: "Zoho Mail", host: "smtp.zoho.eu", port: 465, help: "Crée un mot de passe d'application dans Zoho (Sécurité → Mots de passe d'application)." },
  autre: { label: "Autre (SMTP SSL)", host: "", port: 465, help: "Indique le serveur SMTP SSL de ton hébergeur (port 465)." },
};

async function cryptoKey() {
  let { data } = await admin.from("app_secrets").select("value").eq("name", "mailbox_key").maybeSingle();
  if (!data) {
    const raw = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await admin.from("app_secrets").upsert({ name: "mailbox_key", value: raw }, { onConflict: "name", ignoreDuplicates: true });
    ({ data } = await admin.from("app_secrets").select("value").eq("name", "mailbox_key").single());
  }
  const bytes = new Uint8Array(data!.value.match(/.{2}/g)!.map((h: string) => parseInt(h, 16)));
  return await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function seal(text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cryptoKey(), new TextEncoder().encode(text)));
  return btoa(String.fromCharCode(...iv, ...ct));
}
export async function open(sealed: string) {
  const all = Uint8Array.from(atob(sealed), (c) => c.charCodeAt(0));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, await cryptoKey(), all.slice(12));
  return new TextDecoder().decode(pt);
}

function transport(host: string, port: number, user: string, pass: string) {
  return nodemailer.createTransport({ host, port, secure: true, auth: { user, pass }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000 });
}
function smtpError(e: unknown) {
  const m = String((e as Error)?.message ?? e);
  if (/auth|535|534|credentials|password|Username/i.test(m)) return "Identifiant ou mot de passe refusé. Pour Gmail, il faut un mot de passe d'application (pas ton mot de passe habituel).";
  if (/ENOTFOUND|getaddrinfo|resolve/i.test(m)) return "Serveur SMTP introuvable : vérifie son adresse.";
  if (/timeout|ETIMEDOUT|ECONNREFUSED|refused/i.test(m)) return "Le serveur ne répond pas sur le port 465 (SSL). Vérifie le serveur, ou contacte ton hébergeur.";
  return "Connexion impossible : " + m.slice(0, 160);
}

export async function saveMailbox(ws: Workspace, b: Record<string, unknown>) {
  const provider = MAILBOXES[String(b.provider)] ? String(b.provider) : "autre";
  const email = String(b.email ?? "").trim().toLowerCase();
  const pass = String(b.password ?? "").replace(/\s+/g, provider === "gmail" ? "" : " ").trim();
  const host = provider === "autre" ? String(b.host ?? "").trim().toLowerCase() : MAILBOXES[provider].host;
  const port = 465;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Adresse e-mail invalide");
  if (pass.length < 4) throw new HttpError(400, "Mot de passe manquant");
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) throw new HttpError(400, "Serveur SMTP invalide (ex. smtp.monhebergeur.fr)");
  if (/(outlook|office365|hotmail|live)\./.test(host) || /@(outlook|hotmail|live)\./.test(email)) throw new HttpError(400, "Microsoft n'accepte plus les mots de passe pour l'envoi : la connexion Outlook arrivera avec la connexion Microsoft. En attendant, utilise ton domaine d'envoi.");
  try { await transport(host, port, email, pass).verify(); } catch (e) { throw new HttpError(400, smtpError(e)); }
  const smtp = { host, port, user: email, pass: await seal(pass) };
  await admin.from("workspace_secrets").upsert({ workspace_id: ws.id, smtp, updated_at: new Date().toISOString() }, { onConflict: "workspace_id" });
  const integrations = { ...(ws.integrations ?? {}), mailbox: { ok: true, email, provider, at: new Date().toISOString() } };
  await admin.from("workspaces").update({ integrations, sender_email: email }).eq("id", ws.id);
  await log(ws.id, "integration", `Boîte mail connectée : ${email}`);
  return { ok: true, email, provider };
}
export async function removeMailbox(ws: Workspace) {
  if ((ws.integrations?.mailbox as { via?: string } | undefined)?.via === "oauth") {
    const { disconnectOauth } = await import("./oauth.ts");
    await disconnectOauth(ws, (ws.integrations?.mailbox as { provider?: string } | undefined)?.provider === "microsoft" ? "microsoft" : "google");
  }
  await admin.from("workspace_secrets").update({ smtp: {} }).eq("workspace_id", ws.id);
  const integrations = { ...(ws.integrations ?? {}) };
  delete integrations.mailbox;
  await admin.from("workspaces").update({ integrations }).eq("id", ws.id);
  return { ok: true };
}
export async function smtpSend(ws: Workspace, m: { from: string; to: string; replyTo: string; subject: string; text: string; html: string; headers?: Record<string, string>; attachments?: { filename: string; content: string; contentType: string }[]; messageId?: string; inReplyTo?: string; references?: string[] }) {
  const { secretsOf } = await import("./boites.ts");
  const s = (await secretsOf(ws)).smtp as { host?: string; port?: number; user?: string; pass?: string } | undefined;
  if (!s?.host || !s.pass) throw new HttpError(400, "Boîte mail déconnectée : reconnecte-la dans Réglages");
  try {
    const info = await transport(s.host, s.port ?? 465, s.user!, await open(s.pass)).sendMail({
      from: m.from, to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.text, html: m.html, headers: m.headers, attachments: m.attachments,
      ...(m.messageId ? { messageId: m.messageId } : {}), ...(m.inReplyTo ? { inReplyTo: m.inReplyTo, references: m.references } : {}),
    });
    return { id: String(info.messageId ?? "") };
  } catch (e) {
    if (/auth|535|534/i.test(String((e as Error).message))) await (await import("./boites.ts")).saveBox(ws, { integration: { ok: false } });
    throw new HttpError(502, "Envoi par ta boîte : " + smtpError(e));
  }
}

// =====================================================================
// Équipe
// =====================================================================
async function roleOf(wsId: string, userId: string) {
  const { data } = await admin.from("members").select("role").eq("workspace_id", wsId).eq("user_id", userId).maybeSingle();
  return data?.role ?? "";
}
async function requireAdmin(wsId: string, userId: string) {
  if (!["owner", "admin"].includes(await roleOf(wsId, userId))) throw new HttpError(403, "Seuls le propriétaire et les administrateurs peuvent gérer l'équipe");
}
export async function invite(ws: Workspace, userId: string, b: Record<string, unknown>) {
  await requireAdmin(ws.id, userId);
  const email = String(b.email ?? "").trim().toLowerCase().slice(0, 200);
  const role = b.role === "admin" ? "admin" : "member";
  const seats = PLANS[ws.plan ?? "essai"]?.seats ?? 1;
  const { count: members } = await admin.from("members").select("user_id", { count: "exact", head: true }).eq("workspace_id", ws.id);
  const { count: pending } = await admin.from("invites").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).is("used_at", null).gt("expires_at", new Date().toISOString());
  if ((members ?? 0) + (pending ?? 0) >= seats) throw new HttpError(402, `Ta formule ${PLANS[ws.plan]?.label ?? ""} comprend ${seats} utilisateur${seats > 1 ? "s" : ""} : passe à une formule supérieure pour inviter quelqu'un.`);
  const { data, error } = await admin.from("invites").insert({ workspace_id: ws.id, email, role, created_by: userId }).select("token").single();
  if (error) throw new HttpError(500, error.message);
  await log(ws.id, "equipe", `Invitation créée${email ? ` pour ${email}` : ""}`);
  const link = `${APP(ws)}/#/rejoindre/${data.token}`;
  let emailed = false;
  if (email) {
    try {
      const { sendSystem } = await import("./mail.ts");
      const { data: u } = await admin.auth.admin.getUserById(userId);
      await sendSystem({ to: email, replyTo: u?.user?.email ?? undefined, subject: `Invitation à rejoindre ${ws.profile?.nom || ws.name} sur Bingoo!`, text: `Bonjour,\n\n${u?.user?.email ?? "Ton équipe"} t'invite à rejoindre l'espace « ${ws.profile?.nom || ws.name} » sur Bingoo!, l'outil qui trouve et contacte les prospects.\n\nRejoindre l'équipe (lien valable 7 jours) :\n${link}\n\nÀ bientôt,\nBingoo!` });
      emailed = true;
    } catch (e) { console.error("invitation", e); }
  }
  return { link, emailed };
}
export async function revokeInvite(ws: Workspace, userId: string, id: string) {
  await requireAdmin(ws.id, userId);
  await admin.from("invites").delete().eq("id", id).eq("workspace_id", ws.id).is("used_at", null);
  return { ok: true };
}
export async function join(req: Request, token: string) {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(jwt);
  if (!u?.user) throw new HttpError(401, "Connecte-toi ou crée ton compte pour rejoindre l'équipe");
  if (!/^[0-9a-f-]{36}$/i.test(token)) throw new HttpError(404, "Invitation introuvable");
  const { data: inv } = await admin.from("invites").select("*").eq("token", token).maybeSingle();
  if (!inv || inv.used_at) throw new HttpError(404, "Cette invitation a déjà servi ou n'existe pas");
  if (new Date(inv.expires_at) < new Date()) throw new HttpError(410, "Cette invitation a expiré : demande un nouveau lien");
  if (inv.email && u.user.email?.toLowerCase() !== inv.email) throw new HttpError(403, `Cette invitation est réservée à ${inv.email}`);
  await admin.from("members").upsert({ workspace_id: inv.workspace_id, user_id: u.user.id, role: inv.role, email: u.user.email ?? "" }, { onConflict: "workspace_id,user_id", ignoreDuplicates: true });
  await admin.from("invites").update({ used_at: new Date().toISOString(), used_by: u.user.id }).eq("id", inv.id);
  await log(inv.workspace_id, "equipe", `${u.user.email} a rejoint l'équipe`);
  return { workspace_id: inv.workspace_id };
}
export async function setMember(ws: Workspace, userId: string, target: string, action: string) {
  await requireAdmin(ws.id, userId);
  const r = await roleOf(ws.id, target);
  if (!r) throw new HttpError(404, "Membre introuvable");
  if (r === "owner") throw new HttpError(400, "Le propriétaire ne peut pas être modifié");
  if (action === "remove") {
    await admin.from("members").delete().eq("workspace_id", ws.id).eq("user_id", target);
    await admin.from("prospects").update({ owner_id: null }).eq("workspace_id", ws.id).eq("owner_id", target);
  } else if (action === "admin" || action === "member") {
    await admin.from("members").update({ role: action }).eq("workspace_id", ws.id).eq("user_id", target);
  } else throw new HttpError(400, "Action inconnue");
  return { ok: true };
}
/** Répartit les prospects sans responsable entre les membres, à tour de rôle. */
export async function distribute(ws: Workspace, userId: string, b: Record<string, unknown>) {
  await requireAdmin(ws.id, userId);
  const { data: mem } = await admin.from("members").select("user_id").eq("workspace_id", ws.id).order("created_at");
  const users = (Array.isArray(b.users) && b.users.length ? (b.users as string[]) : (mem ?? []).map((m) => m.user_id)).filter((id) => (mem ?? []).some((m) => m.user_id === id));
  if (!users.length) throw new HttpError(400, "Aucun membre choisi");
  let q = admin.from("prospects").select("id").eq("workspace_id", ws.id).is("owner_id", null).not("status", "in", "(refus,ignore)");
  if (b.target) q = q.eq("target", String(b.target));
  const { data } = await q.order("score", { ascending: false, nullsFirst: false }).limit(Math.min(Number(b.count) || 200, 1000));
  const ids = (data ?? []).map((x) => x.id);
  for (let k = 0; k < users.length; k++) {
    const mine = ids.filter((_, i) => i % users.length === k);
    for (let i = 0; i < mine.length; i += 200) await admin.from("prospects").update({ owner_id: users[k] }).in("id", mine.slice(i, i + 200));
  }
  await log(ws.id, "equipe", `${ids.length} prospects répartis entre ${users.length} personne${users.length > 1 ? "s" : ""}`);
  return { assigned: ids.length };
}

// =====================================================================
// CRM : HubSpot et Pipedrive (clé fournie par le client)
// =====================================================================
export async function hub(token: string, path: string, method = "GET", body?: unknown) {
  const r = await fetch(`https://api.hubapi.com${path}`, { method, headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
}
// Pipedrive : jeton personnel (paramètre api_token) ou connexion en un clic (OAuth : en-tête Bearer, domaine du compte)
export type PdAuth = string | { token: string; base?: string; bearer: boolean };
export async function pipe(auth: PdAuth, path: string, method = "GET", body?: unknown) {
  const sep = path.includes("?") ? "&" : "?";
  const oauth = typeof auth !== "string" && auth.bearer;
  const tok = typeof auth === "string" ? auth : auth.token;
  const url = oauth ? `${(auth as { base?: string }).base ?? "https://api.pipedrive.com"}/api/v1${path}` : `https://api.pipedrive.com/v1${path}${sep}api_token=${encodeURIComponent(tok)}`;
  const r = await fetch(url, { method, headers: { "content-type": "application/json", ...(oauth ? { Authorization: `Bearer ${tok}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
}

export async function connectCrm(ws: Workspace, b: Record<string, unknown>) {
  const crm = String(b.crm);
  const token = String(b.token ?? "").trim();
  const integrations = { ...(ws.integrations ?? {}) } as Workspace["integrations"];
  if (b.remove) {
    const { data: sec } = await admin.from("workspace_secrets").select("oauth").eq("workspace_id", ws.id).maybeSingle();
    const oauth = { ...(sec?.oauth ?? {}) }; delete oauth[crm];
    if (crm === "hubspot") { delete integrations.hubspot; await admin.from("workspace_secrets").upsert({ workspace_id: ws.id, hubspot_token: "", oauth }, { onConflict: "workspace_id" }); }
    if (crm === "pipedrive") { delete integrations.pipedrive; await admin.from("workspace_secrets").upsert({ workspace_id: ws.id, pipedrive_token: "", oauth }, { onConflict: "workspace_id" }); }
    await admin.from("workspaces").update({ integrations }).eq("id", ws.id);
    return { ok: true };
  }
  if (token.length < 10) throw new HttpError(400, "Colle la clé d'accès de ton CRM");
  if (crm === "hubspot") {
    const r = await hub(token, "/account-info/v3/details");
    if (!r.ok) throw new HttpError(400, r.status === 401 ? "Clé HubSpot refusée : crée une application privée avec les accès CRM (contacts, entreprises, transactions) et copie son jeton." : `HubSpot : ${r.data?.message ?? r.status}`);
    await admin.from("workspace_secrets").upsert({ workspace_id: ws.id, hubspot_token: token }, { onConflict: "workspace_id" });
    integrations.hubspot = { ok: true, at: new Date().toISOString(), portal: String(r.data?.portalId ?? "") };
  } else if (crm === "pipedrive") {
    const r = await pipe(token, "/users/me");
    if (!r.ok || !r.data?.success) throw new HttpError(400, "Clé Pipedrive refusée : copie ton jeton API personnel (Paramètres personnels → API).");
    await admin.from("workspace_secrets").upsert({ workspace_id: ws.id, pipedrive_token: token, pipedrive_domain: String(r.data?.data?.company_domain ?? "") }, { onConflict: "workspace_id" });
    integrations.pipedrive = { ok: true, at: new Date().toISOString(), company: String(r.data?.data?.company_name ?? "") };
  } else throw new HttpError(400, "CRM inconnu");
  await admin.from("workspaces").update({ integrations }).eq("id", ws.id);
  await log(ws.id, "integration", `${crm === "hubspot" ? "HubSpot" : "Pipedrive"} connecté`);
  return { ok: true };
}

const SYNC_STATUSES = ["envoye", "repondu", "rdv", "client"];
const HS_STATUS: Record<string, string> = { envoye: "ATTEMPTED_TO_CONTACT", repondu: "CONNECTED", rdv: "OPEN_DEAL", client: "OPEN_DEAL" };
const splitName = (n: string) => { const p = n.trim().split(/\s+/); return { first: p[0] ?? "", last: p.slice(1).join(" ") }; };
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

async function pushHubspot(token: string, p: Prospect & { crm_ids: Record<string, string> }) {
  const ids = { ...p.crm_ids };
  const { first, last } = splitName(p.contact_name || "");
  if (!ids.hs_company) {
    const r = await hub(token, "/crm/v3/objects/companies", "POST", { properties: { name: p.org || p.name, domain: hostOf(p.website), city: p.city, zip: p.postal_code, address: p.address, phone: p.phone } });
    if (r.ok) ids.hs_company = String(r.data.id);
  }
  if (p.email) {
    const props = { email: p.email, firstname: first, lastname: last, company: p.name, phone: p.phone, website: p.website, city: p.city, jobtitle: p.contact_role, hs_lead_status: HS_STATUS[p.status] ?? "OPEN" };
    if (!ids.hs_contact) {
      let r = await hub(token, "/crm/v3/objects/contacts", "POST", { properties: props });
      if (r.status === 409) { const m = String(r.data?.message ?? "").match(/Existing ID:\s*(\d+)/); if (m) ids.hs_contact = m[1]; }
      else if (r.ok) ids.hs_contact = String(r.data.id);
      if (ids.hs_contact && ids.hs_company) r = await hub(token, `/crm/v4/objects/contacts/${ids.hs_contact}/associations/default/companies/${ids.hs_company}`, "PUT");
    } else await hub(token, `/crm/v3/objects/contacts/${ids.hs_contact}`, "PATCH", { properties: { hs_lead_status: props.hs_lead_status } });
  }
  if (["rdv", "client"].includes(p.status)) {
    const props = { dealname: `${p.name} – Bingoo!`, pipeline: "default", dealstage: p.status === "client" ? "closedwon" : "appointmentscheduled", ...(p.deal_value ? { amount: String(p.deal_value) } : {}) };
    if (!ids.hs_deal) {
      const assoc = [
        ...(ids.hs_contact ? [{ to: { id: ids.hs_contact }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 3 }] }] : []),
        ...(ids.hs_company ? [{ to: { id: ids.hs_company }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 5 }] }] : []),
      ];
      const r = await hub(token, "/crm/v3/objects/deals", "POST", { properties: props, associations: assoc });
      if (r.ok) ids.hs_deal = String(r.data.id);
    } else await hub(token, `/crm/v3/objects/deals/${ids.hs_deal}`, "PATCH", { properties: props });
  }
  return ids;
}

async function pushPipedrive(token: PdAuth, p: Prospect & { crm_ids: Record<string, string> }) {
  const ids = { ...p.crm_ids };
  if (!ids.pd_org) {
    const r = await pipe(token, "/organizations", "POST", { name: p.org || p.name, address: [p.address, p.postal_code, p.city].filter(Boolean).join(" ") });
    if (r.data?.success) ids.pd_org = String(r.data.data.id);
  }
  if (!ids.pd_person && (p.email || p.contact_name)) {
    const r = await pipe(token, "/persons", "POST", { name: p.contact_name || p.name, org_id: ids.pd_org ? Number(ids.pd_org) : undefined, email: p.email ? [{ value: p.email, primary: true }] : undefined, phone: p.phone ? [{ value: p.phone, primary: true }] : undefined });
    if (r.data?.success) ids.pd_person = String(r.data.data.id);
  }
  if (["rdv", "client"].includes(p.status)) {
    const body = { title: `${p.name} – Bingoo!`, org_id: ids.pd_org ? Number(ids.pd_org) : undefined, person_id: ids.pd_person ? Number(ids.pd_person) : undefined, value: p.deal_value ?? undefined, currency: "EUR", status: p.status === "client" ? "won" : "open" };
    if (!ids.pd_deal) { const r = await pipe(token, "/deals", "POST", body); if (r.data?.success) ids.pd_deal = String(r.data.data.id); }
    else await pipe(token, `/deals/${ids.pd_deal}`, "PUT", { status: body.status, value: body.value });
  }
  if (p.status === "repondu" && ids.pd_person && !ids.pd_note) {
    const r = await pipe(token, "/notes", "POST", { content: `A répondu à la prospection Bingoo! (${p.activity}, ${p.city}).`, person_id: Number(ids.pd_person), org_id: ids.pd_org ? Number(ids.pd_org) : undefined });
    if (r.data?.success) ids.pd_note = String(r.data.data.id);
  }
  return ids;
}

/** Envoie au CRM les prospects dont le statut a avancé depuis la dernière synchro. */
export async function syncCrm(ws: Workspace, max = 25) {
  if (!ws.integrations?.hubspot?.ok && !ws.integrations?.pipedrive?.ok) return { synced: 0 };
  const auth = await (await import("./crm-oauth.ts")).crmAuth(ws);
  const { data } = await admin.from("prospects").select("*").eq("workspace_id", ws.id).in("status", SYNC_STATUSES).order("updated_at", { ascending: false }).limit(300);
  const todo = (data ?? []).filter((p) => (p.crm_ids?.synced_status ?? "") !== p.status).slice(0, max);
  let n = 0;
  const errors: string[] = [];
  for (const p of todo) {
    let ids = { ...(p.crm_ids ?? {}) };
    try {
      if (auth.hubspot) ids = await pushHubspot(auth.hubspot.token, { ...p, crm_ids: ids });
      if (auth.pipedrive) ids = await pushPipedrive(auth.pipedrive, { ...p, crm_ids: ids });
      ids.synced_status = p.status;
      await admin.from("prospects").update({ crm_ids: ids }).eq("id", p.id);
      n++;
    } catch (e) { errors.push(String((e as Error).message).slice(0, 120)); }
  }
  if (n) await log(ws.id, "crm", `${n} fiche${n > 1 ? "s" : ""} envoyée${n > 1 ? "s" : ""} au CRM`);
  return { synced: n, errors: errors.slice(0, 3) };
}

/** Envoie une seule fiche au CRM (ex. depuis le Radar), quel que soit son statut. */
export async function pushOneToCrm(ws: Workspace, prospectId: string) {
  if (!ws.integrations?.hubspot?.ok && !ws.integrations?.pipedrive?.ok) throw new HttpError(400, "Aucun CRM connecté : branche HubSpot ou Pipedrive dans Réglages → Connexions");
  const auth = await (await import("./crm-oauth.ts")).crmAuth(ws);
  const { data: p } = await admin.from("prospects").select("*").eq("id", prospectId).eq("workspace_id", ws.id).single();
  if (!p) throw new HttpError(404, "Prospect introuvable");
  let ids = { ...(p.crm_ids ?? {}) };
  if (auth.hubspot) ids = await pushHubspot(auth.hubspot.token, { ...p, crm_ids: ids });
  if (auth.pipedrive) ids = await pushPipedrive(auth.pipedrive, { ...p, crm_ids: ids });
  await admin.from("prospects").update({ crm_ids: ids }).eq("id", p.id);
  await log(ws.id, "crm", `${p.name} envoyée au CRM depuis le Radar`);
  return { ok: true };
}

// =====================================================================
// Agenda : flux iCal à ajouter dans Google Agenda ou Outlook
// =====================================================================
export async function calendarFeed(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) throw new HttpError(404, "Agenda introuvable");
  const { data: ws } = await admin.from("workspaces").select("id, name, profile").eq("calendar_token", token).maybeSingle();
  if (!ws) throw new HttpError(404, "Agenda introuvable");
  const since = new Date(Date.now() - 60 * 864e5).toISOString();
  const { data: ms } = await admin.from("meetings").select("id, starts_at, ends_at, contact_name, contact_email, contact_phone, company, notes, status, updated_at:created_at")
    .eq("workspace_id", ws.id).gte("starts_at", since).order("starts_at").limit(500);
  const f = (d: string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const c = (s: string) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const fold = (line: string) => line.length <= 74 ? line : line.match(/.{1,73}/g)!.join("\r\n ");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bingoo//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${c(`Bingoo! · ${ws.profile?.nom || ws.name}`)}`, "X-WR-TIMEZONE:Europe/Paris", "REFRESH-INTERVAL;VALUE=DURATION:PT30M"];
  for (const m of ms ?? []) {
    lines.push("BEGIN:VEVENT", `UID:${m.id}@kairo`, `DTSTAMP:${f(m.updated_at)}`, `DTSTART:${f(m.starts_at)}`, `DTEND:${f(m.ends_at)}`,
      fold(`SUMMARY:${c(`RDV ${m.company} · ${m.contact_name}`)}`),
      fold(`DESCRIPTION:${c([`Contact : ${m.contact_name} <${m.contact_email}>`, m.contact_phone && `Téléphone : ${m.contact_phone}`, m.notes && `Notes : ${m.notes}`].filter(Boolean).join("\n"))}`),
      `STATUS:${m.status === "annule" ? "CANCELLED" : "CONFIRMED"}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// =====================================================================
// Abonnements Stripe
// =====================================================================
async function stripe(path: string, params?: Record<string, string>, method = "POST") {
  const key = env("STRIPE_SECRET_KEY");
  if (!key) throw new HttpError(503, "Le paiement en ligne n'est pas encore activé : contacte le support Bingoo!");
  const body = params ? new URLSearchParams(params).toString() : undefined;
  const r = await fetch(`https://api.stripe.com/v1${path}`, { method, headers: { Authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" }, body: method === "GET" ? undefined : body });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(502, "Paiement : " + (data?.error?.message ?? r.status));
  return data;
}

/** Argent réellement reçu depuis l'ouverture, frais déduits, remboursements et litiges en négatif : il fait grandir le budget du jour. Chaque ligne Stripe n'est comptée qu'une fois. */
export async function majEncaissements() {
  const { data: d } = await admin.from("app_secrets").select("value").eq("name", "budget_depuis").maybeSingle(); if (!d?.value) return null;
  const { lignesNettes } = await import("./capacite.mjs"), { data: der } = await admin.from("encaissements").select("at").order("at", { ascending: false }).limit(1).maybeSingle();
  const debut = Math.floor(Math.max(Date.parse(d.value), der ? Date.parse(der.at) - 2 * 3600e3 : 0) / 1000); let apres = "", n = 0;
  for (let i = 0; i < 50; i++) {
    const p = await stripe(`/balance_transactions?limit=100&created[gte]=${debut}&expand[]=data.source&expand[]=data.source.charge${apres ? `&starting_after=${apres}` : ""}`, undefined, "GET"), l = lignesNettes(p.data);
    const { data: ws, error } = l.length ? await admin.from("workspaces").select("id, stripe_customer").in("stripe_customer", [...new Set(l.map((x: any) => x.client))]) : { data: [], error: null }; if (error) throw error;
    const a = l.flatMap((x: any) => { const w = (ws ?? []).find((y: any) => y.stripe_customer === x.client); return w ? [{ id: x.id, workspace_id: w.id, net_eur: x.net_eur, at: x.at }] : []; });
    if (a.length) { const { error: e } = await admin.from("encaissements").upsert(a); if (e) throw e; n += a.length; }
    if (!p.has_more) break; apres = p.data?.at(-1)?.id ?? "";
  }
  return n;
}

/** Espace administrateur : argent encaissé et frais Stripe du mois (UTC), par espace. Rien n'est estimé. */
export async function encaissementsDuMois() {
  const { parClient } = await import("./marges.mjs");
  const d = new Date(), debut = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000), lignes: any[] = [];
  let apres = "", complet = false;
  for (let i = 0; i < 20 && !complet; i++) {
    const p = await stripe(`/balance_transactions?limit=100&created[gte]=${debut}&expand[]=data.source&expand[]=data.source.charge${apres ? `&starting_after=${apres}` : ""}`, undefined, "GET");
    lignes.push(...(p.data ?? [])); complet = !p.has_more; apres = p.data?.at(-1)?.id ?? "";
  }
  const clients = parClient(lignes) as Record<string, { encaisse: number; frais: number }>, espaces: Record<string, unknown> = {};
  const ids = Object.keys(clients);
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await admin.from("workspaces").select("id, stripe_customer").in("stripe_customer", ids.slice(i, i + 100));
    for (const w of data ?? []) espaces[w.id] = clients[w.stripe_customer];
  }
  return { espaces, complet };
}

export function plans() {
  return Object.entries(PLANS).filter(([k]) => VENTE.includes(k)).map(([key, p]) => ({ key, ...p, periodes: Object.entries(periodesDe(key)).map(([k, x]) => ({ key: k, ...x, total: Math.round(x.parMois * x.mois * 100) / 100 })) }));
}

export const ANNUAL_OFF = 0.2;
/** Places au prix fondateur déjà prises (abonnements Solo activés à ce prix). */
export async function founderSlots() {
  const { FOUNDER } = await import("./core.ts");
  const { count } = await admin.from("workspaces").select("id", { count: "exact", head: true }).eq("founder_price", true);
  const taken = count ?? 0;
  return { price: FOUNDER.price, places: FOUNDER.places, taken, left: Math.max(0, FOUNDER.places - taken) };
}
export async function checkout(ws: Workspace, userId: string, planKey: string, yearly = false, periodeKey = "mois", retour = "", accord = false) {
  await requireAdmin(ws.id, userId);
  const p = PLANS[planKey];
  if (!p || !p.price || !VENTE.includes(planKey)) throw new HttpError(400, "Formule inconnue");
  if (planKey === "student") {
    const { data: u } = await admin.auth.admin.getUserById(userId);
    if (!EMAIL_ETUDIANT.test(String(u?.user?.email ?? "").trim())) throw new HttpError(403, "L'offre Student Entrepreneur est réservée aux étudiants : crée ton compte avec l'adresse e-mail de ton école ou de ta fac, ou choisis Entrepreneur.");
  }
  // Jamais de paiement pour un projet que Bingoo ne sait pas livrer (ou qu'on ne peut pas vérifier maintenant)
  let delai = "";
  if (planKey === "bingoo_premium" && !(ws.plan === planKey && ["active", "trialing", "past_due"].includes(ws.plan_status))) {
    const { accesBuild, reserverPlace } = await import("./build-v1.ts"), { data: u } = await admin.auth.admin.getUserById(userId), adresse = u?.user?.email ?? "";
    const attendre = async (rang: number) => new HttpError(503, `${rang === 1 ? "Tu es le prochain" : `Tu es n° ${rang}`} sur la liste d'attente, gratuite. Bingoo préfère ne pas t'encaisser tant qu'il ne peut pas te livrer à temps : rien ne t'a été facturé et ton projet est gardé. Dès qu'une place se libère, tu reçois un e-mail à ${adresse} et elle t'est réservée 24 heures.`);
    // Bêta privée ou pause : personne ne paie pour une construction qui ne démarrerait pas, et personne n'est perdu
    const acces = await accesBuild(ws.id); if (!acces.achat) { const { data: r, error } = await admin.rpc("reserver_achat", { p_ws: ws.id, p_places: 0, p_email: adresse }); if (error) throw error; throw await attendre(Number((r as any)?.rang ?? 1)); }
    const { exigerLivrable } = await import("./faisabilite.ts");
    const demande = await exigerLivrable(ws, accord);
    if (demande) return demande;
    // Bingoo n'encaisse que ce qu'il peut construire : argent, crédits, stockage et délai sont réservés pendant le paiement (30 minutes)
    const place = await reserverPlace(ws.id, adresse);
    if (!place.ok) {
      await (await import("./alertes.ts")).alerterPanne("credit-premium", "des membres veulent payer Premium et attendent une place", `${place.detail}. ${place.rang} personne(s) sur la liste d'attente. Pour les servir, selon ce qui bloque : recharger HeyGen ou Anthropic, ou agrandir le stockage Supabase. Elles seront prévenues seules.`);
      throw await attendre(place.rang);
    }
    delai = (await import("./capacite.mjs")).texteDelai(place.minutes);
  }
  let customer = ws.stripe_customer;
  if (!customer) {
    const { data: u } = await admin.auth.admin.getUserById(userId);
    const c = await stripe("/customers", { email: u?.user?.email ?? "", name: ws.legal_name || ws.profile?.nom || ws.name, "metadata[workspace_id]": ws.id, "preferred_locales[0]": "fr" });
    customer = c.id;
    await admin.from("workspaces").update({ stripe_customer: customer }).eq("id", ws.id);
  }
  if (ws.stripe_subscription && ["active", "trialing", "past_due"].includes(ws.plan_status)) {
    // Déjà abonné à une autre formule en vente (Lancer → Lancer Pro) : on change l'abonnement en place, au prorata
    if (planKey !== ws.plan && (VENTE.includes(String(ws.plan)) || VENTE_AVANT.includes(String(ws.plan)))) {
      if (planKey === "student") throw new HttpError(400, "L'offre Student Entrepreneur se prend depuis un compte sans abonnement en cours.");
      return await changerFormule(ws, planKey, periodeKey);
    }
    return await portal(ws, userId);
  }
  // Prix fondateur : 19 € à vie tant qu'il reste des places (vérifié au paiement, pas seulement à l'affichage)
  const { FOUNDER } = await import("./core.ts");
  // Durée choisie (1, 3 ou 12 mois) ; les anciennes demandes « annuel » valent 12 mois
  const grille = periodesDe(planKey);
  const per = grille[yearly ? "an" : periodeKey] ?? grille.mois;
  const perKey = Object.keys(grille).find((k) => grille[k] === per) ?? "mois";
  const fondateur = planKey === FOUNDER.plan && per.mois === 1 && FOUNDER.price < per.parMois && ((ws as { founder_price?: boolean }).founder_price || (await founderSlots()).left > 0);
  const total = fondateur ? FOUNDER.price : Math.round(per.parMois * per.mois * 100) / 100;
  // Un paiement laissé ouvert dans un autre onglet se ferme : jamais deux abonnements payés pour le même espace
  const ouvertes = await stripe(`/checkout/sessions?customer=${encodeURIComponent(String(customer))}&status=open&limit=20`, undefined, "GET");
  for (const x of (ouvertes?.data ?? []) as any[]) if (x.mode === "subscription") await stripe(`/checkout/sessions/${x.id}/expire`, {}).catch((e: unknown) => console.error("paiement ouvert", e));
  const s = await stripe("/checkout/sessions", {
    mode: "subscription", customer, locale: "fr",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(Math.round(total * 100)),
    "line_items[0][price_data][recurring][interval]": per.mois === 12 ? "year" : "month",
    "line_items[0][price_data][recurring][interval_count]": per.mois === 3 ? "3" : "1",
    "line_items[0][price_data][product_data][name]": `Bingoo! ${p.label} · ${per.label}${fondateur ? " (prix fondateur, à vie)" : ""}`,
    "line_items[0][price_data][tax_behavior]": PRIX_TTC.includes(planKey) ? "inclusive" : "exclusive",
    "metadata[workspace_id]": ws.id, "metadata[plan]": planKey, "metadata[periode]": perKey, "metadata[fondateur]": fondateur ? "1" : "0",
    "subscription_data[metadata][workspace_id]": ws.id, "subscription_data[metadata][plan]": planKey, "subscription_data[metadata][periode]": perKey,
    ...(planKey === "bingoo_premium" ? { expires_at: String(Math.floor(Date.now() / 1000) + 31 * 60) } : {}),
    ...(delai ? { "custom_text[submit][message]": `Délai de livraison estimé en ce moment : ${delai} après ton paiement. C'est une estimation. Sans logiciel fonctionnel sous 72 heures, tu peux demander le remboursement intégral.` } : {}),
    allow_promotion_codes: "true", billing_address_collection: "required",
    "tax_id_collection[enabled]": "true", "customer_update[name]": "auto", "customer_update[address]": "auto",
    // Depuis « Trouver mon SaaS » : retour sur la révélation (le flou disparaît, la construction démarre)
    // retour « idee » : l'offre choisie juste après le compte, on revient sur l'idée pour répondre aux questions puis construire
    // 4 déc. 2026 (Jean) : retour « /chemin » = la page où était le client quand il a choisi de payer (atelier, projets…)
    success_url: /^\/[A-Za-z0-9/_-]{1,120}$/.test(retour) ? `${APP(ws)}/#${retour}?paiement=ok` : retour === "revelation" ? `${APP(ws)}/#/explorer/revelation?paiement=ok` : retour === "idee" ? `${APP(ws)}/#/explorer/idee?paiement=ok` : `${APP(ws)}/#/abonnement?paiement=ok`,
    cancel_url: /^\/[A-Za-z0-9/_-]{1,120}$/.test(retour) ? `${APP(ws)}/#/abonnement?paiement=annule` : retour === "revelation" ? `${APP(ws)}/#/explorer/trouver?paiement=annule` : retour === "idee" ? `${APP(ws)}/#/explorer/idee?paiement=annule` : `${APP(ws)}/#/abonnement?paiement=annule`,
  });
  return { url: s.url };
}

/** Passage d'une formule à l'autre sans repasser par le paiement : même durée, prix de la nouvelle formule,
 *  différence facturée tout de suite au prorata. Le webhook (metadata plan) confirme ensuite. */
async function changerFormule(ws: Workspace, planKey: string, periodeKey: string) {
  const p = PLANS[planKey];
  const sub = await stripe(`/subscriptions/${ws.stripe_subscription}`, undefined, "GET");
  const item = sub?.items?.data?.[0];
  if (!item?.id) throw new HttpError(400, "Abonnement introuvable chez Stripe");
  const grille = periodesDe(planKey);
  const perKey = (ws as { periode?: string }).periode && grille[(ws as { periode?: string }).periode!] ? (ws as { periode?: string }).periode! : (grille[periodeKey] ? periodeKey : "mois");
  const per = grille[perKey];
  const prod = await stripe("/products", { name: `Bingoo! ${p.label} · ${per.label}` });
  await stripe(`/subscriptions/${ws.stripe_subscription}`, {
    "items[0][id]": item.id,
    "items[0][price_data][currency]": "eur",
    "items[0][price_data][product]": prod.id,
    "items[0][price_data][unit_amount]": String(Math.round(per.parMois * per.mois * 100)),
    "items[0][price_data][recurring][interval]": per.mois === 12 ? "year" : "month",
    "items[0][price_data][recurring][interval_count]": per.mois === 3 ? "3" : "1",
    "items[0][price_data][tax_behavior]": PRIX_TTC.includes(planKey) ? "inclusive" : "exclusive",
    proration_behavior: "always_invoice",
    "metadata[plan]": planKey, "metadata[periode]": perKey, "metadata[workspace_id]": ws.id,
  });
  await admin.from("workspaces").update({ plan: planKey, periode: perKey }).eq("id", ws.id);
  await log(ws.id, "abonnement", `Passage à ${p.label}`);
  return { ok: true, change: planKey };
}

/** Pack de démarrage (paiement unique, 9,99 €) : un mois de Site ou de SaaS, ou 10 vidéos. Activé à la confirmation du paiement. */
export async function demarrage(ws: Workspace, userId: string, choix: string) {
  const { DEMARRAGE } = await import("./core.ts");
  if (!DEMARRAGE.choix[choix]) throw new HttpError(400, "Choisis ce que tu veux créer : un site, un SaaS ou des vidéos");
  if (ws.stripe_subscription && ["active", "trialing", "past_due"].includes(ws.plan_status)) throw new HttpError(400, "Tu as déjà un abonnement : le pack de démarrage sert à commencer.");
  let customer = ws.stripe_customer;
  if (!customer) {
    const { data: u } = await admin.auth.admin.getUserById(userId);
    const c = await stripe("/customers", { email: u?.user?.email ?? "", name: ws.legal_name || ws.profile?.nom || ws.name, "metadata[workspace_id]": ws.id, "preferred_locales[0]": "fr" });
    customer = c.id;
    await admin.from("workspaces").update({ stripe_customer: customer }).eq("id", ws.id);
  }
  const quoi = choix === "video" ? "10 vidéos motion design" : `ton ${choix === "site" ? "site" : "SaaS"} en ligne pendant 1 mois, 30 modifications et 5 vidéos`;
  const s = await stripe("/checkout/sessions", {
    mode: "payment", customer, locale: "fr",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(Math.round(DEMARRAGE.price * 100)),
    "line_items[0][price_data][product_data][name]": `Bingoo! Pack de démarrage : ${quoi}`,
    "line_items[0][price_data][tax_behavior]": "exclusive",
    "metadata[workspace_id]": ws.id, "metadata[kind]": "demarrage", "metadata[choix]": choix,
    "invoice_creation[enabled]": "true", billing_address_collection: "required", "tax_id_collection[enabled]": "true",
    "customer_update[name]": "auto", "customer_update[address]": "auto",
    success_url: `${APP(ws)}/#/abonnement?paiement=ok`, cancel_url: `${APP(ws)}/#/abonnement?paiement=annule`,
  });
  return { url: s.url };
}

/** Achat d'une recharge IA (paiement unique). Créditée à la confirmation du paiement par Stripe. */
export async function recharge(ws: Workspace, userId: string, packKey: string) {
  const p = PACKS[packKey];
  if (!p) throw new HttpError(400, "Recharge inconnue");
  let customer = ws.stripe_customer;
  if (!customer) {
    const { data: u } = await admin.auth.admin.getUserById(userId);
    const c = await stripe("/customers", { email: u?.user?.email ?? "", name: ws.legal_name || ws.profile?.nom || ws.name, "metadata[workspace_id]": ws.id, "preferred_locales[0]": "fr" });
    customer = c.id;
    await admin.from("workspaces").update({ stripe_customer: customer }).eq("id", ws.id);
  }
  const s = await stripe("/checkout/sessions", {
    mode: "payment", customer, locale: "fr",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(Math.round(p.price * 100)),
    "line_items[0][price_data][product_data][name]": `Bingoo! ${p.label} : ${p.work}`,
    "line_items[0][price_data][tax_behavior]": "exclusive",
    "metadata[workspace_id]": ws.id, "metadata[kind]": "recharge", "metadata[pack]": packKey,
    "invoice_creation[enabled]": "true", billing_address_collection: "required", "tax_id_collection[enabled]": "true",
    "customer_update[name]": "auto", "customer_update[address]": "auto",
    success_url: `${APP(ws)}/#/abonnement?recharge=${p.credits ? "credits" : p.prospects ? "prospects" : "ok"}`, cancel_url: `${APP(ws)}/#/abonnement?recharge=annule`,
  });
  return { url: s.url };
}

export async function portal(ws: Workspace, userId: string) {
  await requireAdmin(ws.id, userId);
  if (!ws.stripe_customer) throw new HttpError(400, "Aucun abonnement pour l'instant");
  const configuration = await configurationPortail().catch((e) => { console.error("portail", e); return ""; });
  const s = await stripe("/billing_portal/sessions", { customer: ws.stripe_customer, return_url: `${APP(ws)}/#/abonnement`, locale: "fr", ...(configuration ? { configuration } : {}) });
  return { url: s.url };
}

async function verifyStripe(raw: string, header: string) {
  const secret = env("STRIPE_WEBHOOK_SECRET");
  if (!secret) throw new HttpError(503, "Secret webhook Stripe manquant");
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  const sigs = header.split(",").filter((kv) => kv.startsWith("v1=")).map((kv) => kv.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) throw new HttpError(400, "Signature Stripe invalide");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!sigs.includes(hex)) throw new HttpError(400, "Signature Stripe invalide");
}

export async function stripeWebhook(req: Request) {
  const raw = await req.text();
  await verifyStripe(raw, req.headers.get("stripe-signature") ?? "");
  const ev = JSON.parse(raw);
  const o = ev.data?.object ?? {};
  const { abonnementFacture, autreAbonnement, espaceEvenement, finPeriode } = await import("./stripe-evenements.mjs");
  const wsId = espaceEvenement(o);
  const byCustomer = async () => (await admin.from("workspaces").select("id").eq("stripe_customer", String(o.customer ?? "")).maybeSingle()).data?.id ?? "";
  const id = wsId || await byCustomer();
  if (!id) return { skipped: "espace inconnu" };
  // Abonnement visé par l'événement (abonnement lui-même, ou facture) : un ancien abonnement ne touche jamais à l'offre en cours
  const subFacture = ev.type.startsWith("invoice.") ? abonnementFacture(o) : null;
  if (ev.type.startsWith("customer.subscription.") || subFacture) {
    const { data: w } = await admin.from("workspaces").select("stripe_subscription, plan_status").eq("id", id).maybeSingle();
    if (autreAbonnement({ courant: w?.stripe_subscription, statut: w?.plan_status, recu: subFacture ?? String(o.id ?? "") })) return { skipped: "autre abonnement que celui en cours" };
  }
  if (ev.type === "checkout.session.completed" && o.metadata?.kind === "demarrage") {
    // Pack de démarrage : une seule fois par paiement réglé (ref unique = session Stripe)
    if (o.payment_status !== "paid") return { skipped: "pack non réglé" };
    const { DEMARRAGE } = await import("./core.ts");
    const choix = String(o.metadata?.choix ?? "");
    if (!DEMARRAGE.choix[choix]) return { skipped: "choix inconnu" };
    const { data: deja } = await admin.from("activity").select("id").eq("workspace_id", id).eq("kind", "demarrage").ilike("summary", `%${String(o.id)}%`).maybeSingle();
    if (deja) return { ok: true, deja: true };
    if (choix === "video") await admin.from("credits").insert({ workspace_id: id, delta: DEMARRAGE.creditsVideo, motif: "Pack de démarrage : 10 vidéos", ref: String(o.id) });
    else {
      const fin = new Date(Date.now() + DEMARRAGE.jours * 864e5).toISOString().slice(0, 10);
      await admin.from("workspaces").update({ plan: choix, plan_status: "active", pack_ends: fin, trial_ends: null, stripe_customer: String(o.customer ?? "") }).eq("id", id).neq("plan", "fondateur");
    }
    await log(id, "demarrage", `Pack de démarrage ${DEMARRAGE.choix[choix]} payé (${String(o.id)})`);
    await alerteJean(`Bingoo! : pack de démarrage ${DEMARRAGE.choix[choix]} (9,99 €)`, `Un membre vient d'acheter le pack de démarrage ${DEMARRAGE.choix[choix]}.`).catch(() => {});
    return { ok: true };
  }
  if (ev.type === "checkout.session.completed" && o.metadata?.kind === "recharge") {
    // Recharge IA : créditée une seule fois par paiement, seulement s'il est réglé
    const p = PACKS[String(o.metadata?.pack ?? "")];
    if (!p || o.payment_status !== "paid") return { skipped: "recharge non réglée" };
    // Recharge de prospects : compteur du mois ; recharge IA : enveloppe
    // Crédits Bingoo! : une seule fois par paiement (ref unique = session Stripe)
    if (p.credits) {
      const { error } = await admin.from("credits").insert({ workspace_id: id, delta: p.credits, motif: `Achat : ${p.label}`, ref: String(o.id) });
      if (!error) await log(id, "abonnement", `${p.label} achetés`);
      return { ok: true };
    }
    const { error } = p.prospects
      ? await admin.from("prospect_topups").insert({ workspace_id: id, prospects: p.prospects, paid_eur: p.price, stripe_session: String(o.id) })
      : await admin.from("ai_topups").insert({ workspace_id: id, pack: String(o.metadata.pack), paid_eur: p.price, credit_eur: p.credit, stripe_session: String(o.id) });
    if (!error) await log(id, "abonnement", `${p.label} achetée : ${p.work}`);
    return { ok: true };
  }
  if (ev.type === "checkout.session.completed") {
    // Paiement différé (prélèvement SEPA…) : l'abonnement n'est activé qu'une fois réglé (invoice.paid ou async_payment_succeeded)
    const paid = o.payment_status === "paid" || o.payment_status === "no_payment_required";
    const plan = PLANS[String(o.metadata?.plan ?? "")] && !["essai", "fondateur"].includes(String(o.metadata?.plan)) ? String(o.metadata.plan) : "explorer_pro";
    if (!paid) {
      await admin.from("workspaces").update({ plan, plan_status: "incomplete", stripe_subscription: String(o.subscription ?? ""), stripe_customer: String(o.customer ?? ""), ...(o.metadata?.fondateur === "1" ? { founder_price: true } : {}) }).eq("id", id).neq("plan", "fondateur");
      await log(id, "abonnement", "Paiement en cours de validation : l'abonnement démarre dès qu'il est confirmé");
      return { ok: true, pending: true };
    }
    // Toute erreur ici remonte à Stripe, qui renvoie l'événement : un membre qui a payé ne reste jamais sans ses droits
    const { data: avant, error: lu } = await admin.from("workspaces").select("plan_status, stripe_subscription").eq("id", id).maybeSingle(); if (lu) throw lu;
    if (avant?.plan_status === "active" && avant.stripe_subscription && o.subscription && avant.stripe_subscription !== String(o.subscription)) await alerteJean("Bingoo! : deux abonnements pour le même espace", `L'espace ${id} avait déjà l'abonnement ${avant.stripe_subscription} et vient de payer ${String(o.subscription)}. Dans Stripe : résilier l'ancien et rembourser le doublon.`);
    const { error: droits } = await admin.from("workspaces").update({ plan, plan_status: "active", stripe_subscription: String(o.subscription ?? ""), stripe_customer: String(o.customer ?? ""), trial_ends: null, pack_ends: null, ...(["mois", "trimestre", "an"].includes(String(o.metadata?.periode ?? "")) ? { periode: String(o.metadata.periode) } : {}), ...(o.metadata?.fondateur === "1" ? { founder_price: true } : {}) }).eq("id", id); if (droits) throw droits;
    // Fin de période lue chez Stripe : les droits Premium en dépendent et l'événement « subscription » peut arriver avant ou être ignoré
    if (o.subscription) await stripe(`/subscriptions/${String(o.subscription)}`, undefined, "GET").then(async (s: any) => { const fin = finPeriode(s); if (!fin) throw new Error("Fin de période absente"); const { error } = await admin.from("workspaces").update({ period_end: fin }).eq("id", id); if (error) throw error; });
    // Bingoo Premium (et Build) : analyse, conception, construction puis vidéos de lancement s'enchaînent seules
    if (["bingoo_premium", "bingoo_build"].includes(plan)) await import("./auto-v1.ts").then((m) => m.demanderAuto(id));
    await admin.from("saas_relances").delete().eq("workspace_id", id).eq("type", "achat-ouvert"); await admin.from("attente_premium").delete().eq("workspace_id", id);
    // Même paiement annoncé deux fois par Stripe : ni second journal, ni second e-mail
    { const { error } = await admin.from("saas_relances").insert({ workspace_id: id, type: `paiement-${String(o.id)}`, at: new Date().toISOString() }); if (error?.code === "23505") return { ok: true, deja: true }; if (error) throw error; }
    await log(id, "abonnement", `Abonnement ${PLANS[o.metadata?.plan]?.label ?? ""} activé`);
    { const montant = Number(o.amount_total ?? 0) / 100; const { data: w } = await admin.from("workspaces").select("name").eq("id", id).maybeSingle();
      await alerteJean(`Bingoo! : nouvel abonnement ${PLANS[o.metadata?.plan]?.label ?? ""} (${montant.toLocaleString("fr-FR")} €)`,
        `${w?.name ?? "Un client"} vient de s'abonner à ${PLANS[o.metadata?.plan]?.label ?? "Bingoo!"} (${periodesDe(String(o.metadata?.plan ?? ""))[String(o.metadata?.periode ?? "")]?.label ?? "1 mois"}, ${montant.toLocaleString("fr-FR")} € encaissés).\n\nPense à recharger le crédit IA avec une partie de ce paiement pour que sa version puisse être construite, puis dis-le à Claude pour mettre le compteur à jour.`); }
  } else if (ev.type.startsWith("customer.subscription.")) {
    const status = ev.type === "customer.subscription.deleted" ? "canceled" : String(o.status ?? "active");
    const end = o.current_period_end ?? o.items?.data?.[0]?.current_period_end;
    await admin.from("workspaces").update({ plan_status: status, ...(o.metadata?.plan && status !== "canceled" ? { plan: o.metadata.plan } : {}), ...(["mois", "trimestre", "an"].includes(String(o.metadata?.periode ?? "")) ? { periode: String(o.metadata.periode) } : {}), stripe_subscription: String(o.id ?? ""), period_end: end ? new Date(end * 1000).toISOString() : null }).eq("id", id);
    if (status === "canceled") await log(id, "abonnement", "Abonnement arrêté");
  } else if (ev.type === "checkout.session.async_payment_succeeded") {
    await admin.from("workspaces").update({ plan_status: "active", trial_ends: null }).eq("id", id).neq("plan", "fondateur");
    await log(id, "abonnement", "Paiement confirmé : abonnement activé");
    { const { data: w } = await admin.from("workspaces").select("plan").eq("id", id).maybeSingle();
      if (["bingoo_premium", "bingoo_build"].includes(String(w?.plan))) await import("./auto-v1.ts").then((m) => m.demanderAuto(id)).catch((e) => console.error("auto v1", e)); }
    await alerteJean("Bingoo! : nouvel abonnement (paiement confirmé)", "Un paiement différé vient d'être confirmé : l'abonnement est actif. Pense à recharger le crédit IA avec une partie de ce paiement, puis dis-le à Claude.");
  } else if (ev.type === "checkout.session.async_payment_failed") {
    await admin.from("workspaces").update({ plan_status: "incomplete_expired" }).eq("id", id).neq("plan", "fondateur");
    await log(id, "abonnement", "Le paiement n'a pas abouti : choisis à nouveau ta formule");
  } else if (ev.type === "invoice.payment_failed" && subFacture) {
    await admin.from("workspaces").update({ plan_status: "past_due" }).eq("id", id);
    await log(id, "abonnement", "Paiement refusé : carte à mettre à jour");
    await relancesImpayes(id).catch((e) => console.error("relance impayé", e));
  } else if (ev.type === "invoice.paid" && subFacture) {
    await admin.from("workspaces").update({ plan_status: "active" }).eq("id", id).neq("plan", "fondateur");
    // 30 nov. 2026 (Jean) : Pro comprend 30 crédits chaque mois (360 d'un coup pour un an payé), une seule fois par facture
    const { data: w } = await admin.from("workspaces").select("plan, periode").eq("id", id).maybeSingle();
    if (w?.plan === "lancer_pro" && Number(o.amount_paid ?? 0) > 0) {
      // ref unique = la facture : jamais deux fois les crédits pour le même paiement (Stripe peut renvoyer l'événement)
      await admin.from("credits").upsert({ workspace_id: id, delta: w.periode === "an" ? CREDITS_PRO_MOIS * 12 : CREDITS_PRO_MOIS, motif: "Crédits compris dans Pro", ref: `pro-${String(o.id ?? "")}` }, { onConflict: "ref", ignoreDuplicates: true });
    }
  }
  return { ok: true };
}

/** Suppression de compte (RGPD) : arrête les abonnements des espaces dont la personne est seule membre, met leurs SaaS hors ligne,
 *  efface ces espaces et toutes leurs données, retire la personne des espaces partagés, puis supprime son compte. */
export async function supprimerCompte(userId: string) {
  const { data: ms } = await admin.from("members").select("workspace_id").eq("user_id", userId);
  for (const m of ms ?? []) {
    const { count } = await admin.from("members").select("user_id", { count: "exact", head: true }).eq("workspace_id", m.workspace_id);
    if ((count ?? 0) > 1) { await admin.from("members").delete().eq("workspace_id", m.workspace_id).eq("user_id", userId); continue; }
    const { data: ws } = await admin.from("workspaces").select("id, stripe_subscription, plan_status").eq("id", m.workspace_id).maybeSingle();
    if (ws?.stripe_subscription && ["active", "trialing", "past_due", "incomplete"].includes(String(ws.plan_status))) {
      await stripe(`/subscriptions/${ws.stripe_subscription}`, undefined, "DELETE").catch((e) => console.error("résiliation", e));
    }
    await admin.from("saas_apps").update({ statut: "retire", public: false }).eq("workspace_id", m.workspace_id);
    const { error } = await admin.from("workspaces").delete().eq("id", m.workspace_id);
    if (error) throw new HttpError(409, "Une vente de SaaS est en cours sur ton espace : termine-la ou écris au support pour supprimer ton compte.");
  }
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new HttpError(500, "La suppression du compte a échoué, réessaie ou écris au support.");
  return { ok: true };
}

/** Paiements refusés (tâche quotidienne) : trois e-mails au membre, le jour même, à J+3 (pause dans 2 jours) et à J+5 (pause,
 *  rien n'est effacé). Chacun n'est envoyé qu'une fois par incident (repéré par la date de début de l'impayé). */
export async function relancesImpayes(seulement?: string, apercu = false) {
  const { teamAddress, sendSystem } = await import("./mail.ts");
  const lien = "https://bingoo.fr/#/abonnement";
  let q = admin.from("workspaces").select("*").in("plan_status", ["past_due", "unpaid"]).not("impaye_depuis", "is", null).neq("plan", "fondateur");
  if (seulement) q = q.eq("id", seulement);
  const { data: wss } = await q.limit(500);
  const ETAPES = [
    { jour: 0, sujet: "Ton paiement Bingoo! n'est pas passé", corps: "Ton dernier paiement a été refusé par ta banque. Ça arrive souvent : carte expirée, plafond atteint ou nouvelle carte. Mets à jour ta carte en une minute pour que tout continue normalement." },
    { jour: 3, sujet: "Plus que 2 jours pour mettre à jour ta carte", corps: "Ton paiement n'est toujours pas passé. Dans 2 jours, Bingoo! et tes sites seront mis en pause. Une minute suffit pour l'éviter." },
    { jour: 5, sujet: "Bingoo! et tes sites sont en pause", corps: "Ton paiement n'est pas passé : Bingoo! et tes sites sont en pause. Rien n'est effacé. Mets à jour ta carte et tout revient tout de suite, tel que tu l'as laissé." },
  ];
  let envoyes = 0;
  for (const w of (wss ?? []) as any[]) {
    const jours = Math.floor((Date.now() - new Date(w.impaye_depuis).getTime()) / 864e5);
    const etape = [...ETAPES].reverse().find((e) => jours >= e.jour);
    if (!etape) continue;
    const type = `impaye-${etape.jour}-${String(w.impaye_depuis).slice(0, 10)}`;
    const { data: deja } = await admin.from("saas_relances").select("workspace_id").eq("workspace_id", w.id).eq("type", type).maybeSingle();
    if (deja && !apercu) continue;
    const to = await teamAddress(w as Workspace);
    if (!to) continue;
    const text = [etape.sujet, "", etape.corps, "", `Mettre à jour ma carte : ${lien}`, "(bouton « Factures, carte, résiliation »)", "", "Une question ? Réponds simplement à cet e-mail."].join("\n");
    const html = `<div style="font-family:Arial,sans-serif;color:#15161A;max-width:520px"><h2 style="margin:0 0 10px">${etape.sujet}</h2><p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:#3F3F46">${etape.corps}</p><p style="margin:0 0 18px"><a href="${lien}" style="background:#E0531F;color:#fff;padding:11px 18px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:15px">Mettre à jour ma carte</a></p><p style="margin:0;font-size:13px;color:#71717A">Sur la page Abonnement, bouton « Factures, carte, résiliation ». Une question ? Réponds simplement à cet e-mail.</p></div>`;
    if (apercu) return { apercus: ETAPES.map((e) => ({ sujet: e.sujet, html: html.replace(etape.sujet, e.sujet).replace(etape.corps, e.corps) })) };
    try {
      await sendSystem({ to, subject: etape.sujet, text, html, key: `${type}-${w.id}` });
      await admin.from("saas_relances").upsert({ workspace_id: w.id, type, at: new Date().toISOString() });
      envoyes++;
    } catch (e) { console.error("relance impayé", w.id, e); }
  }
  return { impayes: (wss ?? []).length, envoyes };
}

/** Arrêt de l'abonnement, avec des solutions avant de partir : pause d'un ou deux mois (une fois par an), passage de Pro à
 *  Essentiel (si un seul projet), un mois à moitié prix (une fois), puis l'arrêt en fin de période (et son annulation). */
const RAISONS_ARRET: Record<string, string> = { prix: "Trop cher pour moi", besoin: "Je n'en ai plus besoin", resultat: "Je ne suis pas content du résultat", temps: "Je n'ai pas le temps en ce moment", autre: "Autre raison" };
export async function arretAbonnement(ws: Workspace, userId: string, b: Record<string, unknown>) {
  await requireAdmin(ws.id, userId);
  const subId = ws.stripe_subscription;
  if (!subId || !["active", "trialing", "past_due"].includes(String(ws.plan_status))) throw new HttpError(400, "Aucun abonnement en cours");
  const sub = await stripe(`/subscriptions/${subId}`, undefined, "GET");
  const an = new Date().getUTCFullYear();
  const deja = async (type: string) => !!(await admin.from("saas_relances").select("workspace_id").eq("workspace_id", ws.id).eq("type", type).maybeSingle()).data;
  const marque = (type: string) => admin.from("saas_relances").upsert({ workspace_id: ws.id, type, at: new Date().toISOString() });
  const { count: projets } = await admin.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).in("statut", ["pret", "en_cours"]).not("slug", "like", "%-modele");
  const fin = Number(sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end ?? 0) * 1000;
  const etat = {
    plan: ws.plan, fin: fin ? new Date(fin).toISOString() : null,
    arret_prevu: !!sub.cancel_at_period_end, en_pause: !!sub.pause_collection, reprise: sub.pause_collection?.resumes_at ? new Date(sub.pause_collection.resumes_at * 1000).toISOString() : null,
    pause_possible: !(await deja(`pause-${an}`)) && !sub.pause_collection, remise_possible: !(await deja("remise-50")) && !sub.discount && !(sub.discounts ?? []).length,
    reduire_possible: ws.plan === "lancer_pro" && (projets ?? 0) <= 1, raisons: RAISONS_ARRET,
  };
  const action = String(b.action ?? "infos");
  const raison = RAISONS_ARRET[String(b.raison ?? "")] ? String(b.raison) : "autre";
  const precision = String(b.precision ?? "").slice(0, 500);
  const { data: w } = await admin.from("workspaces").select("name").eq("id", ws.id).maybeSingle();
  if (action === "infos") return etat;
  if (action === "pause") {
    if (!etat.pause_possible) throw new HttpError(400, "La pause n'est possible qu'une fois par an.");
    const mois = Number(b.mois) === 2 ? 2 : 1;
    const reprise = Math.floor((Math.max(Date.now(), fin) + mois * 30 * 864e5) / 1000);
    await stripe(`/subscriptions/${subId}`, { "pause_collection[behavior]": "void", "pause_collection[resumes_at]": String(reprise) });
    await marque(`pause-${an}`);
    await log(ws.id, "abonnement", `Abonnement en pause ${mois} mois (raison : ${RAISONS_ARRET[raison]})`);
    await alerteJean(`Bingoo! : pause de ${mois} mois au lieu d'un arrêt`, `${w?.name ?? "Un client"} voulait arrêter (${RAISONS_ARRET[raison]}${precision ? ` : ${precision}` : ""}) et a choisi une pause de ${mois} mois.`);
    return { ok: true, message: `C'est en pause : rien ne sera prélevé pendant ${mois} mois. Tes sites restent en ligne.`, reprise: new Date(reprise * 1000).toISOString() };
  }
  if (action === "reduire") {
    if (!etat.reduire_possible) throw new HttpError(400, "Passer à Essentiel n'est possible qu'avec un seul site ou logiciel.");
    const it = sub.items?.data?.[0];
    const per = periodesDe("explorer_pro")[String(ws.periode ?? "mois")] ?? periodesDe("explorer_pro").mois;
    const prix = Math.round(per.parMois * per.mois * 100);
    const price = await stripe("/prices", { currency: "eur", unit_amount: String(prix), "recurring[interval]": per.mois === 12 ? "year" : "month", "recurring[interval_count]": per.mois === 3 ? "3" : "1", "product_data[name]": `Bingoo! ${PLANS.explorer_pro.label} · ${per.label}`, tax_behavior: "exclusive" });
    await stripe(`/subscriptions/${subId}`, { "items[0][id]": it.id, "items[0][price]": price.id, proration_behavior: "none", "metadata[plan]": "explorer_pro" });
    await admin.from("workspaces").update({ plan: "explorer_pro" }).eq("id", ws.id);
    await log(ws.id, "abonnement", `Passage de Pro à Essentiel au lieu d'un arrêt (raison : ${RAISONS_ARRET[raison]})`);
    await alerteJean("Bingoo! : passage à Essentiel au lieu d'un arrêt", `${w?.name ?? "Un client"} voulait arrêter (${RAISONS_ARRET[raison]}${precision ? ` : ${precision}` : ""}) et est passé à Essentiel.`);
    return { ok: true, message: "Tu es passé à Essentiel. Le nouveau prix s'applique dès la prochaine échéance." };
  }
  if (action === "remise") {
    if (!etat.remise_possible) throw new HttpError(400, "Cette offre a déjà été utilisée.");
    const c = await stripe("/coupons", { percent_off: "50", duration: "once", name: "Un mois à moitié prix" });
    await stripe(`/subscriptions/${subId}`, { "discounts[0][coupon]": c.id });
    await marque("remise-50");
    await log(ws.id, "abonnement", `Prochain mois à moitié prix au lieu d'un arrêt (raison : ${RAISONS_ARRET[raison]})`);
    await alerteJean("Bingoo! : mois à moitié prix au lieu d'un arrêt", `${w?.name ?? "Un client"} voulait arrêter (${RAISONS_ARRET[raison]}${precision ? ` : ${precision}` : ""}) et a pris le mois à -50 %.`);
    return { ok: true, message: "C'est fait : ta prochaine échéance est à moitié prix." };
  }
  if (action === "arreter") {
    await stripe(`/subscriptions/${subId}`, { cancel_at_period_end: "true", "cancellation_details[comment]": `${RAISONS_ARRET[raison]}${precision ? ` : ${precision}` : ""}`.slice(0, 500) });
    await log(ws.id, "abonnement", `Arrêt prévu en fin de période (raison : ${RAISONS_ARRET[raison]}${precision ? ` : ${precision}` : ""})`);
    await alerteJean("Bingoo! : un client arrête son abonnement", `${w?.name ?? "Un client"} arrête ${PLANS[ws.plan ?? ""]?.label ?? ""} à la fin de sa période (${fin ? new Date(fin).toLocaleDateString("fr-FR") : "?"}).\nRaison : ${RAISONS_ARRET[raison]}${precision ? `\nPrécision : ${precision}` : ""}`);
    return { ok: true, message: `C'est noté : ton abonnement s'arrêtera le ${fin ? new Date(fin).toLocaleDateString("fr-FR") : "jour de ta prochaine échéance"}. D'ici là, tout reste ouvert.` };
  }
  if (action === "reprendre") {
    await stripe(`/subscriptions/${subId}`, { cancel_at_period_end: "false", ...(sub.pause_collection ? { pause_collection: "" } : {}) });
    await log(ws.id, "abonnement", "Abonnement repris");
    return { ok: true, message: "Ton abonnement continue normalement." };
  }
  throw new HttpError(400, "Action inconnue");
}

/** Portail Stripe sans bouton de résiliation (l'arrêt passe par Bingoo!, qui propose d'abord une pause ou une formule moins chère). */
async function configurationPortail() {
  const l = await stripe("/billing_portal/configurations?active=true&limit=100", undefined, "GET");
  const ok = (l.data ?? []).find((c: any) => c.metadata?.bingoo === "sans-resiliation");
  if (ok) return ok.id;
  const c = await stripe("/billing_portal/configurations", { "metadata[bingoo]": "sans-resiliation", "features[payment_method_update][enabled]": "true", "features[invoice_history][enabled]": "true", "features[customer_update][enabled]": "true", "features[customer_update][allowed_updates][0]": "email", "features[customer_update][allowed_updates][1]": "address", "features[customer_update][allowed_updates][2]": "tax_id", "features[subscription_cancel][enabled]": "false", "business_profile[headline]": "Bingoo! : factures et moyen de paiement" });
  return c.id;
}
