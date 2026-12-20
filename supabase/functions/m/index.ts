// Mission pilotée : étapes lancées depuis l'écran Mission et tâche planifiée (jours ouvrés).
import { HttpError, json, readJson, wrap } from "../_shared/http.ts";
import { admin, env, log, planOk, quota, requireMember, setAi, type Prospect, type Target } from "../_shared/core.ts";
import { draft, enrich, followups, mxOk, reconcileStuck, sendOne } from "../_shared/agents.ts";
import { canSend } from "../_shared/mail.ts";
import { warmup } from "../_shared/growth.ts";
import { radarToProspect } from "../_shared/radar.ts";
import { prepareOpp } from "../_shared/radar-plus.ts";
import { autopilot } from "../_shared/autopilot.ts";
import { siteContacts } from "../_shared/deep.ts";
import { siteSignals } from "../_shared/sitesignals.ts";
import { missionPilotCron, missionStep, type Mission } from "../_shared/mission.ts";

// Secrets gardés 5 min en mémoire : chaque tâche planifiée relisait la table (≈ 4 000 lectures par jour, autant de journaux)
const SECRETS_CACHE = new Map<string, { v: unknown; t: number }>();
async function lireSecret(name: string) {
  const c = SECRETS_CACHE.get(name);
  if (c && Date.now() - c.t < 300_000) return c.v as string | undefined;
  const { data } = await admin.from("app_secrets").select("value").eq("name", name).maybeSingle();
  if (data?.value) SECRETS_CACHE.set(name, { v: data.value, t: Date.now() });
  return data?.value as string | undefined;
}
async function secret(name: string) {
  const data = { value: await lireSecret(name) };
  // Fermé par défaut : sans secret configuré, aucune requête ne passe (jamais "" === "")
  return String(data?.value ?? "") || `absent-${crypto.randomUUID()}`;
}

const routes: Record<string, (req: Request, b: Record<string, unknown>) => Promise<unknown>> = {
  // « Ton équipe cette nuit » : une ville construite par un client (OpenStreetMap), vérifiée puis gardée pour tous
  async "qg-ville"(req, b) {
    await requireMember(req, b.workspace_id);
    const key = String(b.key ?? "");
    if (!/^v1_-?\d{1,3}\.\d{2}_-?\d{1,3}\.\d{2}_\d{3,4}$/.test(key)) throw new HttpError(400, "Clé de ville invalide");
    const gz = Uint8Array.from(atob(String(b.gz ?? "")), (c) => c.charCodeAt(0));
    if (gz.length < 100 || gz.length > 12_000_000) throw new HttpError(400, "Ville trop grande");
    const path = `${key}.json.gz`;
    const { data: had } = await admin.storage.from("qg-villes").list("", { search: path, limit: 1 });
    if (had?.some((f) => f.name === path)) return { ok: true, deja: true };
    const text = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    const v = JSON.parse(text);
    const num = (x: unknown) => typeof x === "number" && Number.isFinite(x);
    const okB = Array.isArray(v?.batiments) && v.batiments.length <= 200_000 && v.batiments.every((x: { id?: unknown; h?: unknown; rings?: unknown }) =>
      typeof x?.id === "string" && num(x.h) && Array.isArray(x.rings) && (x.rings as unknown[]).every((r) => Array.isArray(r) && (r as unknown[]).length <= 4000 && (r as unknown[]).every(num)));
    const okA = Array.isArray(v?.arbres) && v.arbres.length <= 200_000 && v.arbres.every((t: unknown) => Array.isArray(t) && t.length === 2 && t.every(num));
    if (!okB || !okA) throw new HttpError(400, "Ville illisible");
    const { error } = await admin.storage.from("qg-villes").upload(path, gz, { contentType: "application/gzip", upsert: false });
    if (error && !/exists/i.test(error.message)) throw new HttpError(500, error.message);
    return { ok: true };
  },
  async step(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    const { data: m } = await admin.from("missions").select("*").eq("id", String(b.mission_id ?? "")).eq("workspace_id", ws.id).single();
    if (!m) throw new HttpError(404, "Mission introuvable");
    return await missionStep(ws, m as Mission);
  },
  // Enquête (lecture gratuite du site, puis recherche web) : mêmes réponses que l'ancienne route « enrich »
  async enrich(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    const n = await quota(ws.id, "enquete", 40, Math.min(Math.max(Number(b.count) || 3, 1), 4));
    let q = admin.from("prospects").select("*").eq("workspace_id", ws.id).is("enriched_at", null).in("status", ["nouveau"]);
    if (Array.isArray(b.ids) && b.ids.length) q = q.in("id", (b.ids as string[]).slice(0, 4));
    const { data } = await q.order("created_at", { ascending: true }).limit(60);
    const order = new Map(((ws.targets ?? []) as Target[]).map((t, i) => [t.id, i]));
    const batch = ((data ?? []) as Prospect[]).sort((a, c) => (order.get(a.target) ?? 9) - (order.get(c.target) ?? 9)).slice(0, n);
    if (!batch.length) return { done: 0, found: 0, remaining: 0 };
    const res = await Promise.allSettled(batch.map((p) => enrich(p, ((ws.targets ?? []) as Target[]).find((x) => x.id === p.target)?.interlocuteur ?? "")));
    const okN = res.filter((r) => r.status === "fulfilled" && r.value.email).length;
    for (let i = 0; i < batch.length; i++) {
      const r = res[i];
      const v = r.status === "fulfilled" ? r.value as { email: string; via?: string } : null;
      await log(ws.id, "enquete", `${batch[i].name} : ${v?.email ? (v.via === "site" ? "e-mail trouvé sur son site" : "e-mail trouvé") : "rien trouvé"}`);
    }
    if (res.every((r) => r.status === "rejected")) throw (res[0] as PromiseRejectedResult).reason;
    const { count } = await admin.from("prospects").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).is("enriched_at", null);
    return { done: batch.length, found: okN, remaining: count ?? 0 };
  },
  // Radar → contact prêt : fiche, coordonnées et e-mail rédigé à partir du signal (brouillon dans « À valider », jamais envoyé ici)
  async prepare(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    return await prepareOpp(ws, String(b.id ?? ""));
  },
  // Préparer un prospect déjà en base : enquête si besoin, puis brouillon (jamais d'envoi)
  async "prospect-prepare"(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    const load = async () => (await admin.from("prospects").select("*").eq("id", String(b.id ?? "")).eq("workspace_id", ws.id).single()).data as Prospect | null;
    let p = await load();
    if (!p) throw new HttpError(404, "Prospect introuvable");
    if (!p.enriched_at && !p.email) {
      await quota(ws.id, "enquete", 40);
      const e = await enrich(p, ((ws.targets ?? []) as Target[]).find((x) => x.id === p!.target)?.interlocuteur ?? "");
      await log(ws.id, "enquete", `${p.name} : ${e.email ? "e-mail trouvé" : "rien trouvé"} (assistant)`);
      p = (await load())!;
    }
    const last = async () => (await admin.from("messages").select("id, subject, body, status").eq("prospect_id", p!.id).eq("step", 0).order("created_at", { ascending: false }).limit(1)).data?.[0] ?? null;
    let msg = await last();
    if (!msg && p.email && ws.sender_name) {
      await quota(ws.id, "redaction", 80);
      await draft(ws, p);
      await log(ws.id, "redaction", `E-mail rédigé pour ${p.name} (assistant)`);
      msg = await last();
    }
    return { prospect: { id: p.id, name: p.name, email: p.email, phone: p.phone, contact_name: p.contact_name }, message: msg, reason: !p.email ? "no_email" : !ws.sender_name ? "no_sender" : null };
  },
  // Envoi d'un e-mail validé : contrôle du domaine de l'adresse, puis limites du jour
  async send(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    return await envoyerValide(ws, String(b.message_id ?? ""));
  },
  // Lien de l'e-mail du matin : lecture (sans rien envoyer), puis envoi seulement sur confirmation explicite dans la page
  async "lien-envoi"(_req, b) {
    const { lireLien, marquerUtilise } = await import("../_shared/matin.ts");
    const t = String(b.t ?? "");
    const r = await lireLien(t);
    if (!r) throw new HttpError(404, "Ce lien n'est pas valide.");
    if (r.etat !== "ok") return { etat: r.etat };
    const { data: ws } = await admin.from("workspaces").select("*").eq("id", r.l.workspace_id).single();
    if (!ws) throw new HttpError(404, "Espace introuvable");
    // Réponse préparée à un prospect qui a répondu (alerte « prospect chaud »)
    if (r.r) {
      const pr = (r.r.prospects ?? {}) as Prospect;
      if (b.confirmer !== true) return { etat: "ok", type: "reponse", espace: ws.profile?.nom || ws.name, recu: { de: r.r.from_name || r.r.from_email, texte: r.r.body, resume: r.r.summary }, message: { subject: r.r.reply_subject, body: r.r.reply_body }, prospect: { name: pr.name || r.r.from_email, contact_name: pr.contact_name, email: r.r.from_email, city: pr.city, signals: pr.signals } };
      const subject = String(b.subject ?? r.r.reply_subject).slice(0, 200).trim() || r.r.reply_subject;
      const body = String(b.body ?? r.r.reply_body).slice(0, 8000).trim() || r.r.reply_body;
      await marquerUtilise(t);
      const { sendReply } = await import("../_shared/pro.ts");
      await sendReply(ws, r.r.id, subject, body);
      return { etat: "envoye", type: "reponse" };
    }
    const p = (r.m!.prospects ?? {}) as Prospect;
    if (b.confirmer !== true) return { etat: "ok", espace: ws.profile?.nom || ws.name, message: { subject: r.m!.subject, body: r.m!.body }, prospect: { name: p.name, contact_name: p.contact_name, contact_role: p.contact_role, contact_source: p.contact_source, email: p.email, city: p.city, signals: p.signals } };
    await marquerUtilise(t);
    const res = await envoyerValide(ws, r.m!.id);
    return { etat: "envoye", ...res as Record<string, unknown> };
  },
  async "matin-cron"(req, b) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    const { matinCron, emailMatin } = await import("../_shared/matin.ts");
    if (b.workspace_id) { const { data: ws } = await admin.from("workspaces").select("*").eq("id", String(b.workspace_id)).single(); return await emailMatin(ws, b.dry === true); }
    return await matinCron(b.dry === true);
  },
};

/** Envoi d'un message validé par le client (bouton « Envoyer » de l'app ou confirmation depuis l'e-mail du matin). */
async function envoyerValide(ws: any, messageId: string) {
    await (await import("../_shared/boites.ts")).peutEnvoyer(ws);
    const { data: msg } = await admin.from("messages").select("id, prospect_id, prospects(email, name)").eq("id", messageId).eq("workspace_id", ws.id).single();
    if (!msg) throw new HttpError(404, "Message introuvable");
    const pr = (msg as unknown as { prospects: { email: string; name: string } | null }).prospects;
    if (pr?.email && !(await mxOk(pr.email))) {
      await admin.from("messages").update({ status: "ignore", error: "Le domaine de l'adresse ne reçoit pas de courrier" }).eq("id", msg.id);
      await admin.from("prospects").update({ email: "", status: "sans_email", channel: "", enrich_note: `Adresse ${pr.email} écartée : son domaine ne reçoit pas de courrier` }).eq("id", msg.prospect_id);
      await log(ws.id, "envoi", `${pr.name} : adresse invalide écartée avant l'envoi`);
      return { id: msg.id, skipped: "adresse invalide : son domaine ne reçoit pas de courrier. Le prospect repart en enquête." };
    }
    const since = new Date(); since.setHours(0, 0, 0, 0);
    const { count } = await admin.from("messages").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).eq("status", "envoye").gte("sent_at", since.toISOString());
    const cap = warmup(ws).cap * await (await import("../_shared/boites.ts")).nbBoites(ws);
    if ((count ?? 0) >= cap) throw new HttpError(429, warmup(ws).cap < ws.daily_limit
      ? `Préchauffage en cours : ${cap} envois maximum aujourd'hui. La limite monte chaque semaine pour protéger ta réputation d'expéditeur.`
      : `Limite de ${cap} envois par jour atteinte : la suite partira demain (ça protège ton domaine)`);
    const r = await sendOne(ws, msg.id);
    if ((r as { sent?: boolean }).sent) await log(ws.id, "envoi", "E-mail envoyé");
    return { ...r, sent_today: (count ?? 0) + ((r as { sent?: boolean }).sent ? 1 : 0), limit: cap };
}

const routes2: Record<string, (req: Request, b: Record<string, unknown>) => Promise<unknown>> = {
  // Contrôle quotidien de la plateforme : incidents envoyés par e-mail si une adresse d'alerte est configurée
  async health(req) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    await reconcileStuck();
    const { data: incidents } = await admin.rpc("platform_incidents");
    const list = (incidents ?? []) as string[];
    const to = await secret("alert_email");
    if (!list.length || !to) return { incidents: list.length, emailed: false };
    const key = env("RESEND_API_KEY");
    const from = `Alertes <alertes@${env("PLATFORM_REPLY_DOMAIN", "maisonravita.fr")}>`;
    const text = `${list.length} point${list.length > 1 ? "s" : ""} à vérifier :\n\n${list.map((x) => `- ${x}`).join("\n")}\n\nDétails dans le tableau de bord administrateur.`;
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ from, to: [to], subject: `Alerte plateforme : ${list.length} incident${list.length > 1 ? "s" : ""}`, text }) });
    return { incidents: list.length, emailed: r.ok };
  },
  // Petit appel IA de contrôle (toutes les 2 h) : le bilan de santé « L'IA répond » mesure la disponibilité réelle
  // de l'IA, et non l'absence d'utilisateurs. Coût : une poignée de jetons sur le modèle rapide.
  async "ia-ping"(req) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    setAi({ feature: "sante/ping", essential: true, live: true });
    const { ask } = await import("../_shared/core.ts");
    const r = await ask("Réponds uniquement par le mot : ok", { fast: true, maxTokens: 5 });
    return { ok: /ok/i.test(r) };
  },
  // Pilote automatique de l'espace (remplace k/autopilot) : envois, relances, réserve de brouillons, rappels
  async autopilot(req) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    const out: Record<string, unknown> = { envois_interrompus: await reconcileStuck() };
    const { data: list } = await admin.from("workspaces").select("*").eq("autonomy", "auto").eq("onboarded", true);
    for (const ws of (list ?? []).filter((w) => planOk(w))) {
      setAi({ ws: ws.id });
      try { out[ws.id] = await autopilot(ws, ""); } catch (e) { out[ws.id] = { error: (e as Error).message }; }
    }
    // Mode « à valider » : les relances J+5 / J+12 sont préparées aussi, en brouillon (elles ne partent qu'après validation)
    const { data: manual } = await admin.from("workspaces").select("*").neq("autonomy", "auto").eq("onboarded", true);
    for (const ws of (manual ?? []).filter((w) => planOk(w))) {
      setAi({ ws: ws.id });
      try { const r = await followups(ws); if (r.created) out[`relances_${ws.id}`] = r.created; } catch (e) { out[`relances_${ws.id}`] = { error: (e as Error).message }; }
      // Les contacts des meilleurs prospects sont cherchés aussi en mode « à valider » (rien n'est envoyé), dans l'enveloppe IA du mois
      try {
        const { aiRoom } = await import("../_shared/core.ts");
        if (await aiRoom(ws.id, 0.6)) { const rep: Record<string, number> = {}; await (await import("../_shared/autopilot.ts")).rechercheContacts(ws, rep, { reserve: 40, parJour: 30, parPassage: 3, origine: "recherche de jour" }); if (rep.enquetes) out[`contacts_${ws.id}`] = rep.enquetes; }
      } catch (e) { out[`contacts_${ws.id}`] = { error: (e as Error).message }; }
      // … et une petite réserve de messages rédigés (8), à valider : le client n'ouvre jamais un « Aujourd'hui » vide
      try {
        const { aiRoom } = await import("../_shared/core.ts");
        const { count: brouillons } = await admin.from("messages").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).eq("status", "brouillon").eq("step", 0);
        if ((brouillons ?? 0) < 5 && ws.sender_name && await aiRoom(ws.id, 0.6)) {
          const { aEcrire } = await import("../_shared/agents.ts");
          const ready = await aEcrire(ws.id, 2, (q) => q.is("mission_id", null));
          for (const p of ready) { try { await draft(ws, p as Prospect); } catch { continue; } await log(ws.id, "redaction", `${p.name} : message rédigé, à valider`); out[`rediges_${ws.id}`] = ((out[`rediges_${ws.id}`] as number) ?? 0) + 1; }
        }
      } catch (e) { out[`rediges_${ws.id}`] = { error: (e as Error).message }; }
    }
    return out;
  },
  // Diagnostic (clé de tâche) : où en est le crédit IA depuis la dernière recharge
  async "ia-solde"(req) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    const { iaSolde } = await import("../_shared/core.ts");
    return (await iaSolde()) ?? { info: "aucun crédit déclaré" };
  },
  // Diagnostic (clé de tâche) : Stripe est-il branché en réel ? Ne renvoie jamais la clé, seulement le mode.
  async "stripe-mode"(req) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    const k = env("STRIPE_SECRET_KEY") ?? "", w = env("STRIPE_WEBHOOK_SECRET") ?? "";
    const mode = !k ? "absente" : /^(sk|rk)_live_/.test(k) ? "reel" : /^(sk|rk)_test_/.test(k) ? "test" : "inconnu";
    let compte: Record<string, unknown> = {};
    if (k) {
      const r = await fetch("https://api.stripe.com/v1/account", { headers: { Authorization: `Bearer ${k}` } });
      const a = await r.json().catch(() => ({}));
      compte = { ok: r.ok, paiements_actives: a.charges_enabled ?? null, virements_actives: a.payouts_enabled ?? null, pays: a.country ?? null, infos_manquantes: (a.requirements?.currently_due ?? []).length };
    }
    const { count: abonnes } = await admin.from("workspaces").select("id", { count: "exact", head: true }).not("stripe_subscription", "is", null);
    return { mode, webhook: !!w, compte, abonnes };
  },
  // Diagnostic (clé de tâche) : ce que Bingoo lit sur un site
  async probe(req, b) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    const sc = await siteContacts(String(b.url ?? ""));
    return { emails: sc.emails, phones: sc.phones, form: sc.form, signals: await siteSignals(sc.origin, sc.home) };
  },
  // Salle de pilotage : objectif, anneaux, pipeline estimé, part de marché, comptes stratégiques, priorités du matin
  async pilotage(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    return await (await import("../_shared/pilotage.ts")).pilotage(ws, { carte: b.carte === true });
  },
  // Réglages de la salle de pilotage (objectif de rendez-vous, valeur d'un client, part des rendez-vous qui signent)
  async "pilotage-reglages"(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    const num = (v: unknown, lo: number, hi: number) => (v === null || v === "" || v === undefined ? null : Math.max(lo, Math.min(hi, Math.round(Number(v)))));
    const cur = (ws as { pilotage?: Record<string, unknown> }).pilotage ?? {};
    const next = { ...cur, ...("objectif_rdv" in b ? { objectif_rdv: num(b.objectif_rdv, 1, 200) } : {}), ...("valeur_client" in b ? { valeur_client: num(b.valeur_client, 0, 10_000_000) } : {}), ...("taux_signature" in b ? { taux_signature: num(b.taux_signature, 0, 100) } : {}) };
    await admin.from("workspaces").update({ pilotage: next }).eq("id", ws.id);
    return { ok: true, reglages: next };
  },
  // Séquence de relances : étapes, délais, canal, condition, texte (facultatif)
  async sequence(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    const raw = Array.isArray(b.etapes) ? (b.etapes as Record<string, unknown>[]) : [];
    const etapes = raw.slice(0, 6).map((e) => ({
      apres: Math.max(1, Math.min(90, Math.round(Number(e.apres) || 0))),
      canal: ["email", "linkedin", "appel"].includes(String(e.canal)) ? String(e.canal) : "email",
      si: ["toujours", "linkedin_connu", "telephone_connu"].includes(String(e.si)) ? String(e.si) : "toujours",
      texte: String(e.texte ?? "").slice(0, 1500),
    })).sort((x, y) => x.apres - y.apres);
    await admin.from("workspaces").update({ sequence: etapes.length ? { etapes } : null }).eq("id", ws.id);
    return { ok: true, etapes };
  },
  // Ce que Bingoo! a appris de tes résultats (statistiques sur tes données, sans IA)
  async appris(req, b) {
    const { ws } = await requireMember(req, b.workspace_id);
    const { appris } = await import("../_shared/appris.ts");
    return await appris(ws, 1);
  },
  // Notifications sur le téléphone : la clé publique du serveur, puis l'abonnement de cet appareil
  async "push-cle"(req, b) {
    await requireMember(req, b.workspace_id);
    return { cle: (await (await import("../_shared/push.ts")).vapid()).publicKey };
  },
  async "push-abonner"(req, b) {
    const { ws, userId } = await requireMember(req, b.workspace_id);
    const s = (b.sub ?? {}) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    const endpoint = String(s.endpoint ?? "");
    if (!/^https:\/\/[^\s]{10,900}$/.test(endpoint) || !s.keys?.p256dh || !s.keys?.auth) throw new HttpError(400, "Abonnement invalide");
    if (b.retirer) { await admin.from("push_subs").delete().eq("workspace_id", ws.id).eq("endpoint", endpoint); return { ok: true }; }
    await admin.from("push_subs").upsert({ workspace_id: ws.id, user_id: userId, endpoint, p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100), appareil: String(b.appareil ?? "").slice(0, 80) || null }, { onConflict: "workspace_id,endpoint" });
    if (b.essai) return { ok: true, ...(await (await import("../_shared/push.ts")).pushWorkspace(ws.id, { title: "Bingoo! est branché", body: "Tu recevras ici les réponses chaudes, avec la réponse déjà prête.", url: "/reponses", tag: "essai" }, endpoint)) };
    return { ok: true };
  },
  // Carte de l'équipe : prospects placés, zones calculées, villes téléchargées à l'avance (toutes les 15 minutes)
  async "qg-prepa"(req) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    return await (await import("../_shared/qg-prepa.ts")).qgPrepa();
  },
  async cron(req) {
    if ((req.headers.get("x-cron-key") ?? "") !== (await secret("cron_key"))) throw new HttpError(401, "Clé invalide");
    return await missionPilotCron();
  },
};

Deno.serve(wrap(async (req) => {
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  const nom = parts[parts.indexOf("m") + 1] ?? "";
  // Outils de l'ancien Bingoo (prospection, outils gratuits, pages publiques de devis/rendez-vous) : retirés
  if (["lien-envoi"].includes(nom)) throw new HttpError(410, "Cette fonction a été retirée de Bingoo!.");
  const h = routes[nom] ?? routes2[nom];
  if (!h) throw new HttpError(404, "Action inconnue");
  if (req.method !== "POST") throw new HttpError(405, "POST attendu");
  return json(await h(req, await readJson(req)));
}));
