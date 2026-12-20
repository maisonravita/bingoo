// Alertes au créateur d'un SaaS (V1) : il est prévenu par e-mail aux trois moments qui le font revenir dans Bingoo!
// — son SaaS est construit, son premier inscrit, son premier abonné payant. Une seule fois par SaaS et par moment
// (clé d'idempotence + marque dans saas_apps.lancement.alertes) ; une alerte qui échoue ne bloque jamais l'action.
import { admin } from "./core.ts";

const BUREAU = "https://www.bingoo.fr/#/explorer/bureau";
export type Moment = "pret" | "premier_inscrit" | "premier_abonne";

export function texteAlerte(moment: Moment, nom: string, verrouille: boolean): { subject: string; text: string } {
  if (moment === "pret") return verrouille
    ? { subject: `${nom} est construit`, text: `Ton IA a terminé : ${nom} est construit dans Bingoo!.\n\nTu peux le voir en vrai, sur ordinateur et sur téléphone, dans ton bureau (étape « Ton SaaS »). Il est visible par toi seul.\n\nPour le mettre en ligne, connecter ton Stripe et encaisser tes premiers clients, passe à Bingoo Pro (9,99 € par mois) depuis ton bureau : ton SaaS et ses données restent tels quels.\n\n${BUREAU}\n\nBingoo!` }
    : { subject: `${nom} est en ligne`, text: `Ton IA a terminé : ${nom} est en ligne.\n\nProchaine étape dans ton bureau : connecte ton Stripe (onglet « Encaisser ») pour recevoir les paiements de tes abonnés, puis suis ton plan pour tes 10 premiers clients.\n\nLe robot de Bingoo! vérifie chaque écran dans les 10 minutes : s'il trouve quelque chose à corriger, tu le verras dans ton bureau.\n\n${BUREAU}\n\nBingoo!` };
  if (moment === "premier_inscrit") return { subject: `${nom} a son premier inscrit`, text: `Quelqu'un vient de créer un compte sur ${nom}. C'est le premier.\n\nRegarde d'où il vient et continue ce qui a marché : ton plan pour tes 10 premiers clients est dans ton bureau.\n\n${BUREAU}\n\nBingoo!` };
  return { subject: `${nom} a son premier abonné payant`, text: `${nom} a son premier abonné payant. L'argent arrive directement sur ton Stripe.\n\nTes chiffres sont dans ton bureau (onglet « Tableau de bord »).\n\n${BUREAU}\n\nBingoo!` };
}

export async function alerterCreateur(appId: string, moment: Moment) {
  try {
    const { data: app } = await admin.from("saas_apps").select("id, workspace_id, spec, brouillon, lancement").eq("id", appId).single();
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
    const m = texteAlerte(moment, nom, !!verrou);
    await sendSystem({ to, ...m, key: `createur-${moment}-${appId}` });
    await admin.from("saas_apps").update({ lancement: { ...((app.lancement ?? {}) as any), alertes: { ...deja, [moment]: new Date().toISOString() } } }).eq("id", appId);
    return true;
  } catch (e) { console.error("alerte créateur", moment, e); return false; }
}
