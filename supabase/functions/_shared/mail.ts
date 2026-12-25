// Envoi par l'API Resend, depuis le domaine vérifié de l'espace.
import { HttpError } from "./http.ts";
import { admin, env, PLATFORM_DOMAIN, type Workspace } from "./core.ts";
import { smtpSend } from "./growth.ts";
import { gmailSend, outlookSend } from "./oauth.ts";

export async function resend(path: string, method = "GET", body?: unknown, extra: Record<string, string> = {}) {
  const key = env("RESEND_API_KEY");
  if (!key) throw new HttpError(500, "Clé RESEND_API_KEY manquante dans les secrets Supabase");
  // Les robots de test ne consomment pas le quota d'e-mails (100 par jour, envois ET réceptions) des vrais clients
  const dest = (body as any)?.to; const tous = (Array.isArray(dest) ? dest : dest ? [dest] : []).map((x: unknown) => String(x).toLowerCase());
  if (method === "POST" && /^\/emails/.test(path) && tous.length && tous.every((x: string) => /(^|<)robot[-+.][^@]*@maisonravita\.fr>?$/.test(x)) && env("ROBOT_EMAILS") !== "oui") return { ok: true, status: 200, data: { id: "robot-non-envoye" } };
  const envoi = method === "POST" && path === "/emails";
  let res: Response | null = null;
  try {
    res = await fetch(`https://api.resend.com${path}`, {
      method, headers: { Authorization: `Bearer ${key}`, "content-type": "application/json", ...extra },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) { if (!envoi) throw e; }
  const data = res ? await res.json().catch(() => ({})) : {};
  // Offre gratuite Resend : 100 e-mails par jour, 3 000 par mois. Prévenu à 80 %, avant que les suivants attendent (l'alerte se tait 3 heures : pas de boucle)
  const jour = Number(res?.headers.get("x-resend-daily-quota")), mois = Number(res?.headers.get("x-resend-monthly-quota"));
  if (envoi && (jour >= 80 && jour <= 100 || mois >= 2400 && mois <= 3000)) await import("./alertes.ts").then((m) => m.alerterPanne("resend", "Resend : limite d'e-mails en vue", `${jour || "?"} e-mails aujourd'hui sur 100, ${mois || "?"} ce mois-ci sur 3 000. Au-delà, les e-mails attendent au lieu de partir.`)).catch(() => null);
  // Resend refuse un moment (quota du jour atteint, trop d'envois d'un coup, panne) : l'e-mail n'est pas perdu, il attend
  // et la tâche planifiée le renvoie (même clé d'idempotence : jamais de doublon). Pour l'appelant, il est parti.
  if (envoi && (!res || res.status === 429 || res.status >= 500)) {
    await admin.from("mails_attente").insert({ corps: body, extra, derniere_erreur: res ? `${res.status} ${String((data as any)?.message ?? "").slice(0, 200)}` : "Resend injoignable" }).then(() => null, (e: unknown) => console.error("mails_attente", e));
    console.warn("e-mail mis en attente", res?.status ?? "réseau");
    return { ok: true, status: 202, data: { id: "", attente: true } };
  }
  return { ok: !!res?.ok, status: res?.status ?? 0, data };
}

/** Renvoie les e-mails en attente (appelé toutes les 5 minutes). Délais croissants ; après 12 essais, l'équipe est prévenue. */
export async function renvoyerMailsAttente() {
  const key = env("RESEND_API_KEY");
  if (!key) return { renvoyes: 0, restent: 0 };
  const { data } = await admin.from("mails_attente").select("id, corps, extra, essais").eq("statut", "attente").lte("prochain", new Date().toISOString()).order("id").limit(40);
  let renvoyes = 0;
  for (const m of (data ?? []) as any[]) {
    let res: Response | null = null, msg = "";
    try { res = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "content-type": "application/json", ...(m.extra ?? {}) }, body: JSON.stringify(m.corps) }); msg = String(((await res.json().catch(() => ({}))) as any)?.message ?? ""); } catch { msg = "Resend injoignable"; }
    if (res?.ok) { await admin.from("mails_attente").delete().eq("id", m.id); renvoyes++; continue; }
    // Refus définitif (adresse invalide, domaine non vérifié…) : inutile d'insister
    const definitif = !!res && res.status < 500 && res.status !== 429;
    const essais = m.essais + 1, attente = [5, 15, 30, 60, 120, 240, 360, 480, 720, 720, 720, 720][Math.min(essais - 1, 11)];
    const fin = definitif || essais >= 12;
    await admin.from("mails_attente").update({ essais, statut: fin ? "echec" : "attente", prochain: new Date(Date.now() + attente * 60e3).toISOString(), derniere_erreur: `${res?.status ?? 0} ${msg}`.slice(0, 240) }).eq("id", m.id);
    if (fin) await admin.from("admin_alertes").insert({ texte: `E-mail non envoyé après ${essais} essai(s) : « ${String(m.corps?.subject ?? "").slice(0, 80)} » (${res?.status ?? 0} ${msg.slice(0, 120)})` }).then(() => null, () => null);
    if (res?.status === 429) break; // quota toujours atteint : les suivants attendront le prochain passage
  }
  const { count } = await admin.from("mails_attente").select("id", { count: "exact", head: true }).eq("statut", "attente");
  return { renvoyes, restent: count ?? 0 };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s)));

export function brand(ws: Workspace) { return ws.profile?.nom || ws.name || "Notre entreprise"; }
export function signature(ws: Workspace) { return ws.signature?.trim() || `${ws.sender_name}\n${brand(ws)}`; }

/** Adresse de réponse : suivie par la machine si le domaine de réponse est actif. */
export function replyAddress(ws: Workspace, token?: string) {
  if (!token) return ws.integrations?.mailbox?.ok ? ws.integrations.mailbox.email : ws.sender_email;
  if (ws.reply_status === "verified" && ws.reply_domain) return `r-${token}@${ws.reply_domain}`;
  const platform = PLATFORM_DOMAIN();
  return platform ? `r-${token}@${platform}` : ws.integrations?.mailbox?.ok ? ws.integrations.mailbox.email : ws.sender_email;
}

/** Adresse où prévenir l'équipe : l'expéditeur, sinon le propriétaire de l'espace. */
export async function teamAddress(ws: Workspace) {
  if (ws.integrations?.mailbox?.ok) return ws.integrations.mailbox.email;
  if (ws.sender_email) return ws.sender_email;
  const { data } = await admin.from("members").select("email").eq("workspace_id", ws.id).eq("role", "owner").limit(1).maybeSingle();
  return data?.email ?? "";
}

/** E-mail de service envoyé par Bingoo! (notifications, invitations), depuis le domaine de la plateforme. */
export async function sendSystem(m: { to: string; subject: string; text: string; html?: string; replyTo?: string; fromName?: string; ics?: string; key?: string }) {
  const from = env("SYSTEM_FROM", `notifications@${PLATFORM_DOMAIN()}`);
  const r = await resend("/emails", "POST", {
    from: `${m.fromName ?? "Bingoo!"} <${from}>`, to: [m.to], reply_to: m.replyTo, subject: m.subject, text: m.text, ...(m.html ? { html: m.html } : {}),
    attachments: m.ics ? [{ filename: "invitation.ics", content: b64(m.ics), content_type: "text/calendar; method=REQUEST" }] : undefined,
  }, m.key ? { "Idempotency-Key": `bingoo-${m.key}` } : {});
  if (!r.ok) throw new HttpError(502, "Notification : " + (r.data?.message ?? r.status));
  return { id: String(r.data?.id ?? "") };
}

export function canSend(ws: Workspace) {
  if (ws.integrations?.mailbox?.ok) {
    if (!ws.postal_address) throw new HttpError(400, "Ajoute l'adresse postale de l'entreprise dans Réglages (obligatoire en pied de mail)");
    return;
  }
  if (ws.integrations?.mailbox && !ws.integrations.mailbox.ok) throw new HttpError(400, "Ta boîte mail a été déconnectée (mot de passe changé ?) : reconnecte-la dans Réglages");
  if (ws.domain_status !== "verified") throw new HttpError(400, "Ton domaine d'envoi n'est pas encore vérifié (Réglages → Domaine)");
  if (!ws.sender_email.toLowerCase().endsWith("@" + ws.domain)) throw new HttpError(400, `L'adresse d'expédition doit se terminer par @${ws.domain}`);
  if (!ws.postal_address) throw new HttpError(400, "Ajoute l'adresse postale de l'entreprise dans Réglages (obligatoire en pied de mail)");
}

/** Identifiant de message stable : le même e-mail renvoyé par erreur porte le même identifiant (doublon reconnaissable). */
export function messageIdFor(key: string, from: string) {
  return `<bingoo-${key}@${(from.split("@")[1] ?? "bingoo.local").replace(/[>\s]/g, "")}>`;
}

/** key : identifiant du message en base. Garantit qu'un même e-mail n'est accepté qu'une fois par Resend (24 h)
 *  et qu'il porte toujours le même Message-ID (rapprochement des réponses et des rebonds dans la boîte). */
export async function sendMail(ws: Workspace, m: { to: string; subject: string; text: string; replyTo?: string; prospecting?: boolean; ics?: string; fromName?: string; key?: string; parentKey?: string }) {
  // L'ancien Bingoo (prospection par e-mail) a été retiré : plus aucun e-mail ne part vers des prospects,
  // sauf si l'interrupteur app_secrets « prospection_envois » est remis sur « on ».
  const { data: interrupteur } = await admin.from("app_secrets").select("value").eq("name", "prospection_envois").maybeSingle();
  if (interrupteur?.value !== "on") throw new HttpError(410, "Les envois de prospection ont été retirés de Bingoo!.");
  const footer = m.prospecting
    ? `${brand(ws)}${ws.postal_address ? ` · ${ws.postal_address}` : ""}\nPour ne plus recevoir de messages de notre part, répondez simplement « STOP »${ws.app_url ? ` ou rendez-vous sur ${ws.app_url.replace(/\/$/, "")}/#/opposition` : ""}.`
    : "";
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1a1a1a">${m.text.split(/\n{2,}/).map((x) => `<p style="margin:0 0 14px">${esc(x).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, "<br>")}</p>`).join("")}${footer ? `<p style="margin:28px 0 0;font-size:12px;color:#888">${esc(footer).replace(/\n/g, "<br>")}</p>` : ""}</div>`;
  const text = footer ? `${m.text}\n\n--\n${footer}` : m.text;
  if (ws.integrations?.mailbox?.ok) {
    const viaOauth = (ws.integrations.mailbox as { via?: string }).via === "oauth";
    const viaGoogle = viaOauth && ws.integrations.mailbox.provider === "google", viaMicrosoft = viaOauth && ws.integrations.mailbox.provider === "microsoft";
    return await (viaGoogle ? gmailSend : viaMicrosoft ? outlookSend : smtpSend)(ws, {
      from: `${m.fromName ?? ws.sender_name} <${ws.integrations.mailbox.email}>`, to: m.to,
      replyTo: m.replyTo ?? ws.integrations.mailbox.email, subject: m.subject, text, html,
      headers: m.prospecting ? { "List-Unsubscribe": `<mailto:${m.replyTo ?? ws.integrations.mailbox.email}?subject=STOP>` } : undefined,
      attachments: m.ics ? [{ filename: "invitation.ics", content: m.ics, contentType: "text/calendar; method=REQUEST" }] : undefined,
      messageId: m.key ? messageIdFor(m.key, ws.integrations.mailbox.email) : undefined,
      // Relance : dans le même fil que le premier message (le prospect et sa messagerie la voient comme une suite)
      ...(m.parentKey ? { inReplyTo: messageIdFor(m.parentKey, ws.integrations.mailbox.email), references: [messageIdFor(m.parentKey, ws.integrations.mailbox.email)] } : {}),
    });
  }
  const r = await resend("/emails", "POST", {
    from: `${m.fromName ?? ws.sender_name} <${ws.sender_email}>`,
    to: [m.to],
    reply_to: m.replyTo ?? ws.sender_email,
    subject: m.subject,
    text,
    html,
    headers: m.prospecting ? { "List-Unsubscribe": `<mailto:${m.replyTo ?? ws.sender_email}?subject=STOP>` } : undefined,
    attachments: m.ics ? [{ filename: "invitation.ics", content: b64(m.ics), content_type: "text/calendar; method=REQUEST" }] : undefined,
  }, m.key ? { "Idempotency-Key": `bingoo-${m.key}` } : {});
  if (!r.ok) throw new HttpError(502, "Envoi : " + (r.data?.message ?? r.status));
  return { id: String(r.data?.id ?? "") };
}

export function buildIcs(o: { uid: string; start: Date; end: Date; summary: string; description: string; location: string; organizerName: string; organizerEmail: string; attendeeName: string; attendeeEmail: string }) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const c = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bingoo//FR", "METHOD:REQUEST", "BEGIN:VEVENT",
    `UID:${o.uid}@kairo`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(o.start)}`, `DTEND:${f(o.end)}`,
    `SUMMARY:${c(o.summary)}`, `DESCRIPTION:${c(o.description)}`, `LOCATION:${c(o.location)}`,
    `ORGANIZER;CN=${c(o.organizerName)}:mailto:${o.organizerEmail}`,
    `ATTENDEE;CN=${c(o.attendeeName || o.attendeeEmail)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${o.attendeeEmail}`,
    "STATUS:CONFIRMED", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
