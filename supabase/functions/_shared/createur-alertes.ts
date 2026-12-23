// Alertes au créateur d'un SaaS (V1) : il est prévenu par e-mail aux trois moments qui le font revenir dans Bingoo!
// — son SaaS est construit, son premier inscrit, son premier abonné payant. Une seule fois par SaaS et par moment
// (clé d'idempotence + marque dans saas_apps.lancement.alertes) ; une alerte qui échoue ne bloque jamais l'action.
import { admin } from "./core.ts";

const BUREAU = "https://www.bingoo.fr/#/explorer/bureau";
export type Moment = "pret" | "premier_inscrit" | "premier_abonne";

export function texteAlerte(moment: Moment, nom: string, verrouille: boolean, aValider = false): { subject: string; text: string } {
  // Construit par Bingoo : rien n'est public tant que les parcours ne passent pas et que le créateur n'a pas publié
  if (moment === "pret" && aValider && !verrouille) return { subject: `${nom} est construit`, text: `${nom} est construit. Bingoo! essaie maintenant chaque écran comme le ferait un client et corrige ce qui ne marche pas.\n\nTu peux déjà le voir dans ton bureau (étape « Ton SaaS »). Il est visible par toi seul : c'est toi qui le publies, une fois les essais réussis.\n\n${BUREAU}\n\nBingoo!` };
  if (moment === "pret") return verrouille
    ? { subject: `${nom} est construit`, text: `Ton IA a terminé : ${nom} est construit dans Bingoo!.\n\nTu peux le voir en vrai, sur ordinateur et sur téléphone, dans ton bureau (étape « Ton SaaS »). Il est visible par toi seul.\n\nPour le mettre en ligne, connecter ton Stripe et encaisser tes premiers clients, passe à Bingoo Premium (29,99 € par mois) depuis ton bureau : ton SaaS et ses données restent tels quels.\n\n${BUREAU}\n\nBingoo!` }
    : { subject: `${nom} est en ligne`, text: `Ton IA a terminé : ${nom} est en ligne.\n\nProchaine étape dans ton bureau : connecte ton Stripe (onglet « Encaisser ») pour recevoir les paiements de tes abonnés, puis suis ton plan pour tes 10 premiers clients.\n\nLe robot de Bingoo! vérifie chaque écran dans les 15 minutes : s'il trouve quelque chose à corriger, tu le verras dans ton bureau.\n\n${BUREAU}\n\nBingoo!` };
  if (moment === "premier_inscrit") return { subject: `${nom} a son premier inscrit`, text: `Quelqu'un vient de créer un compte sur ${nom}. C'est le premier.\n\nRegarde d'où il vient et continue ce qui a marché : ton plan pour tes 10 premiers clients est dans ton bureau.\n\n${BUREAU}\n\nBingoo!` };
  return { subject: `${nom} a son premier abonné payant`, text: `${nom} a son premier abonné payant. L'argent arrive directement sur ton Stripe.\n\nTes chiffres sont dans ton bureau (onglet « Tableau de bord »).\n\n${BUREAU}\n\nBingoo!` };
}

export async function alerterCreateur(appId: string, moment: Moment) {
  try {
    const { data: app } = await admin.from("saas_apps").select("id, workspace_id, spec, brouillon, lancement, attente_validation").eq("id", appId).single();
    if (!app) return false;
    const deja = ((app.lancement as any)?.alertes ?? {}) as Record<string, string>;
    if (deja[moment]) return false;
    const { data: w } = await admin.from("workspaces").select("*").eq("id", app.workspace_id).single();
    if (!w || (w as any).bingoo_generation !== "v1") return false; // les anciens comptes ont leurs propres e-mails
    const { data: verrou } = await admin.rpc("saas_app_verrouille", { p_ws: app.workspace_id });
    const nom = String(((app.spec ?? app.brouillon) as any)?.nom ?? "Ton SaaS");
    const { sendSystem, teamAddress } = await import("./mail.ts");
    const to = await teamAddress(w as never);
    if (!to) return false;
    const m = texteAlerte(moment, nom, !!verrou, !!(app as any).attente_validation);
    await sendSystem({ to, ...m, key: `createur-${moment}-${appId}` });
    await admin.from("saas_apps").update({ lancement: { ...((app.lancement ?? {}) as any), alertes: { ...deja, [moment]: new Date().toISOString() } } }).eq("id", appId);
    return true;
  } catch (e) { console.error("alerte créateur", moment, e); return false; }
}

// ---------------------------------------------------------------- Relances (une seule par type et par espace, jamais plus)
// « construire » : projet préparé (idée ou SaaS d'origine) depuis plus de 24 h, aucun SaaS commencé.
// « en_ligne » : SaaS construit depuis plus de 3 jours, toujours pas en ligne (offre gratuite).
// Envoyées en journée (9 h – 20 h, heure de Paris) ; la relance est notée dans activity et ne repart jamais.
export function texteRelance(type: "construire" | "en_ligne", nom: string): { subject: string; text: string } {
  if (type === "construire") return { subject: `${nom} t'attend`, text: `Tu as préparé ${nom} sur Bingoo!, mais sa construction n'a pas encore commencé.\n\nIl te reste 3 étapes, dans ton bureau :\n1. Branche Bingoo! à ton IA : ChatGPT, Claude, ou Le Chat de Mistral (gratuit).\n2. Clique sur « Construire avec… » : ton IA construit ton SaaS écran par écran.\n3. Regarde-le apparaître, sur ordinateur et sur téléphone.\n\nC'est gratuit : tu ne paies que pour le mettre en ligne.\n\n${BUREAU}\n\nTu ne recevras pas d'autre rappel.\nBingoo!` };
  return { subject: `${nom} est prêt : il ne manque que la mise en ligne`, text: `${nom} est construit depuis quelques jours, mais il n'est visible que par toi.\n\nAvec Bingoo Premium (29,99 € par mois) :\n- ton adresse publique à partager,\n- ton Stripe connecté pour encaisser tes abonnés,\n- ton plan pour trouver tes 10 premiers clients.\n\nTon SaaS et ses données restent tels quels : rien n'est à refaire.\n\n${BUREAU}\n\nTu ne recevras pas d'autre rappel.\nBingoo!` };
}

export function heureDeRelance(d = new Date()) {
  // formatToParts : en français, format() donne « 12 h », pas un nombre
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).formatToParts(d).find((p) => p.type === "hour")?.value);
  return h >= 9 && h < 20;
}

export async function relancesV1(max = 40) {
  if (!heureDeRelance()) return { hors_horaires: true };
  const { sendSystem, teamAddress } = await import("./mail.ts");
  const deja = async (ws: string, type: string) => ((await admin.from("activity").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("kind", `relance_v1_${type}`)).count ?? 0) > 0;
  const envoyer = async (w: any, type: "construire" | "en_ligne", nom: string) => {
    const to = await teamAddress(w as never);
    if (!to || /@(demo\.local|maisonravita\.fr)$/.test(to)) return false;
    await sendSystem({ to, ...texteRelance(type, nom), key: `relance-v1-${type}-${w.id}` });
    await admin.from("activity").insert({ workspace_id: w.id, kind: `relance_v1_${type}`, summary: nom });
    return true;
  };
  const out = { construire: 0, en_ligne: 0 };
  // 1. Projet préparé, rien construit
  const { data: wss } = await admin.from("workspaces").select("*").eq("bingoo_generation", "v1")
    .lt("created_at", new Date(Date.now() - 864e5).toISOString()).gt("created_at", new Date(Date.now() - 14 * 864e5).toISOString()).limit(500);
  for (const w of (wss ?? []) as any[]) {
    if (out.construire + out.en_ligne >= max) break;
    const d = w.profile?.onboarding_v1 ?? {};
    if (!d.inspiration && !d.idea) continue;
    const { count } = await admin.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", w.id);
    if (count || await deja(w.id, "construire")) continue;
    try { if (await envoyer(w, "construire", String(d.projectName || "Ton SaaS"))) out.construire++; } catch (e) { console.error("relance construire", e); }
  }
  // 2. SaaS construit depuis plus de 3 jours, pas en ligne
  const { data: apps } = await admin.from("saas_apps").select("id, workspace_id, spec, lancement").eq("statut", "pret")
    .lt("lancement->alertes->>pret", new Date(Date.now() - 3 * 864e5).toISOString()).limit(200);
  for (const a of (apps ?? []) as any[]) {
    if (out.construire + out.en_ligne >= max) break;
    const { data: verrou } = await admin.rpc("saas_app_verrouille", { p_ws: a.workspace_id });
    if (!verrou || await deja(a.workspace_id, "en_ligne")) continue;
    const { data: w } = await admin.from("workspaces").select("*").eq("id", a.workspace_id).single();
    try { if (w && await envoyer(w, "en_ligne", String(a.spec?.nom ?? "Ton SaaS"))) out.en_ligne++; } catch (e) { console.error("relance en ligne", e); }
  }
  return out;
}
