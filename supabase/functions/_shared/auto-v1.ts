// Bingoo Premium : après le paiement, tout s'enchaîne côté serveur, même page fermée.
//   analyse de l'original page par page → conception → construction → 3 vidéos UGC de lancement (sur le SaaS construit).
// Une seule fois par projet, sans doublon : chaque étape vérifie ce qui existe déjà avant de dépenser de l'IA.
// Appelé par la minute (workspaces marqués « auto » au paiement) et à l'ouverture de Mon bureau.
import { admin, alerteJean, estPanneIA, iaDisponible, type Workspace } from "./core.ts";
import { regimeV1 } from "./bingoo-v1-access.mjs";

type Auto = { scripts?: { n: number; essais: number }; info?: string; conceptions?: { cle: string; n: number }; refus?: string | null; essais?: number; demande?: string; etat?: string; videos?: string[]; maj?: string; erreur?: string };
const VIDEOS_LANCEMENT = 3, ESSAIS_SCRIPT = 3, DUREE_PASSAGE = 50e3; // rien de nouveau n'est commencé après 50 s : le passage suivant est déjà là

async function noter(ws: Workspace, auto: Auto) {
  const { data: frais } = await admin.from("workspaces").select("profile").eq("id", ws.id).single();
  const p = ((frais as any)?.profile ?? {}) as any;
  const initial = (ws.profile as any)?.onboarding_v1 ?? {};
  const courant = p.onboarding_v1 ?? {};
  if (String(initial.inspiration?.domaine ?? "") !== String(courant.inspiration?.domaine ?? "") || String(initial.idea ?? "") !== String(courant.idea ?? "") || initial.auto?.demande !== courant.auto?.demande) throw new Error("Le projet actif a changé : reprise au prochain passage.");
  const profil = { ...p, onboarding_v1: { ...(p.onboarding_v1 ?? {}), auto: { ...(p.onboarding_v1?.auto ?? {}), ...auto, maj: new Date().toISOString() } } };
  await admin.from("workspaces").update({ profile: profil }).eq("id", ws.id);
  (ws as any).profile = profil;
}

const cleVerrou = (id: string) => `verrou_auto_${id}`;
async function prendreVerrou(id: string): Promise<boolean> {
  const name = cleVerrou(id), value = new Date().toISOString();
  const { error } = await admin.from("app_secrets").insert({ name, value });
  if (!error) return true;
  // Verrou oublié par une tâche coupée : repris au bout de 4 minutes
  const { data } = await admin.from("app_secrets").update({ value }).eq("name", name).lt("value", new Date(Date.now() - 4 * 60e3).toISOString()).select("name").maybeSingle();
  return !!data;
}
const rendreVerrou = (id: string) => admin.from("app_secrets").delete().eq("name", cleVerrou(id)).then(() => null, () => null);

/** Fait avancer le lancement automatique d'un espace d'un cran ; renvoie l'état. */
export async function demarrerAuto(ws: Workspace): Promise<string> {
  const etat = (ws.profile as any)?.onboarding_v1?.auto as Auto | undefined;
  if (!etat?.demande || ["fini", "erreur", "stop"].includes(String(etat.etat))) return String(etat?.etat ?? "aucun");
  // Le bureau ouvert et la minute arrivent ensemble : sans verrou, conception et scripts étaient faits et payés deux fois (22 déc. 2026).
  // L'espace est relu une fois le verrou pris : l'autre tâche vient peut-être de le faire avancer.
  if (!(await prendreVerrou(ws.id))) return String(etat.etat ?? "analyse");
  try {
    const { data: frais } = await admin.from("workspaces").select("*").eq("id", ws.id).single();
    return await etapeAuto((frais ?? ws) as Workspace);
  } finally { await rendreVerrou(ws.id); }
}

async function etapeAuto(ws: Workspace): Promise<string> {
  const d = ((ws.profile as any)?.onboarding_v1 ?? {}) as any;
  const auto: Auto = d.auto ?? {};
  if (!auto.demande || ["fini", "erreur", "stop"].includes(String(auto.etat))) return String(auto.etat ?? "aucun");
  if (regimeV1(ws) !== "build") return "hors_offre";
  if (!(d.inspiration || d.idea)) { await noter(ws, { etat: "projet_a_choisir" }); return "projet_a_choisir"; }

  // Projet déjà refusé (non livrable) : on attend que le membre en choisisse un autre, sans rien dépenser
  const { cleProjet } = await import("./faisabilite-regles.mjs");
  const cle = cleProjet(d);
  if (auto.etat === "projet_a_choisir" && auto.refus && auto.refus === cle) return "projet_a_choisir";
  const { projetActif } = await import("./projet-actif.mjs");
  const { job, app } = await projetActif(admin, ws.id, d);
  // 1. Construction : jamais deux fois (une construction existe déjà, quelle que soit son issue)
  if (!job && !app) {
    if (["construction", "videos", "rendus"].includes(String(auto.etat))) { await noter(ws, { etat: "erreur", erreur: "Impossible de retrouver le SaaS lié à ce projet. Vérifie ton dossier avant une nouvelle construction." }); return "erreur"; }
    // IA indisponible : on attend sans rien tenter (vérifié au plus toutes les 10 minutes), jamais une erreur définitive
    if (auto.etat === "pause" && Date.now() - new Date(String(auto.maj ?? 0)).getTime() < 10 * 60e3) return "pause";
    { const { accesBuild } = await import("./build-v1.ts"), a = await accesBuild(ws.id); if (!a.ok) { await noter(ws, { etat: "pause", erreur: a.message! }); return "pause"; } }
    if (!(await iaDisponible(ws.id))) { await noter(ws, { etat: "pause" }); return "pause"; }
    const n = auto.conceptions?.cle === cle ? auto.conceptions.n : 0;
    try {
      const { verifierProjet } = await import("./faisabilite.ts");
      // Une conception déjà validée par l'IA vaut accord ; sinon on vérifie avant d'analyser et de construire
      const v = d.conception?.source === "ia" && String(d.conception.pour ?? "").startsWith(`${String(d.inspiration?.domaine ?? "").toLowerCase()}|`) ? null : await verifierProjet(d);
      if (v && !v.ok) { const { refusProjet } = await import("./faisabilite-regles.mjs"); await noter(ws, { etat: "projet_a_choisir", refus: v.cle, erreur: refusProjet(v, false) }); return "projet_a_choisir"; }
      if (auto.refus || auto.erreur) await noter(ws, { refus: null, erreur: "" });
      const { conceptionV1 } = await import("./conception-v1.ts");
      // Compté AVANT de payer : une tâche coupée par le serveur ne laisse sinon aucune trace, et l'essai recommençait sans fin (23 déc. 2026)
      const { data: lue } = d.inspiration?.domaine ? await admin.from("saas_decortique").select("statut").eq("domaine", String(d.inspiration.domaine).toLowerCase()).maybeSingle() : { data: { statut: "fait" } };
      if (n >= 3) { const refus = Object.assign(new Error("Bingoo n'a pas réussi à concevoir ce SaaS. L'équipe est prévenue ; choisis un autre SaaS ou réessaie plus tard."), { status: 402 }); throw refus; }
      if ((lue as any)?.statut === "fait") await noter(ws, { conceptions: { cle, n: n + 1 } });
      const res = await conceptionV1(ws);
      if (res.analyse) { await noter(ws, { etat: "analyse" }); return "analyse"; }
      // Refusée deux fois par le contrôle : lancerBuild la referait (et la repaierait) aussitôt pour rien
      if (res.conception.source !== "ia") throw new Error("Conception pas encore assez fidèle à l'original.");
      const { lancerBuild } = await import("./build-v1.ts");
      await lancerBuild(ws, { dossier_id: res.dossier_id });
      await noter(ws, { etat: "construction" });
      return "construction";
    } catch (e) {
      // IA en panne : l'essai ne compte pas
      if (estPanneIA(e) || (e as any)?.status === 503) { await noter(ws, { etat: "pause", conceptions: { cle, n } }); return "pause"; }
      const msg = (e as Error)?.message ?? String(e);
      // Conception pas assez fidèle, plafond du mois… : on s'arrête et Mon bureau dit quoi faire (pas de nouvel essai payant en boucle)
      const essais = Number(auto.essais ?? 0) + 1;
      if ((e as any)?.status !== 402 && essais < 2) { await noter(ws, { etat: "pause", essais }); return "pause"; }
      await noter(ws, { etat: "erreur", essais, erreur: msg.slice(0, 300) });
      await admin.from("admin_alertes").insert({ workspace_id: ws.id, texte: `Lancement arrêté avant la construction : « ${String(d.projectName ?? "projet").slice(0, 60)} ». ${msg.slice(0, 200)}` }).then(() => null, () => null);
      await alerteJean(`Bingoo! : un lancement s'est arrêté`, `« ${String(d.projectName ?? "projet").slice(0, 60)} » s'est arrêté avant la construction.\n\n${msg.slice(0, 300)}\n\nAdministration : bingoo.fr/#/admin`);
      return "erreur";
    }
  }
  if (job?.statut === "en_cours" || app?.statut === "en_cours") { if (auto.etat !== "construction") await noter(ws, { etat: "construction" }); return "construction"; }
  if ((job && job.statut !== "fini") || app?.statut !== "pret") { await noter(ws, { etat: "erreur", erreur: "La construction s'est arrêtée : relance-la depuis Mon bureau." }); return "erreur"; }

  // 2. Trois vidéos UGC de lancement, écrites sur le SaaS réellement construit (ses écrans), une seule fois
  const faites = auto.videos ?? [];
  const { ecrireScript, rendreAvatar, suivreRendus } = await import("./studio-ugc.ts");
  if (faites.length >= VIDEOS_LANCEMENT) {
    // Les rendus avatar se terminent chez HeyGen : on les relève ici (membre absent) ; le montage avec les vrais écrans suit (GitHub Actions)
    await suivreRendus(ws.id).catch(() => {});
    const { data: rendus, error } = await admin.from("ugc_videos").select("id, statut, montage_url, montage_erreur, reprises, erreur, maj").eq("workspace_id", ws.id).in("id", faites).eq("script->>projet_app_id", app.id);
    if (error || (rendus ?? []).length !== VIDEOS_LANCEMENT) { await noter(ws, { etat: "erreur", erreur: "Vidéos de lancement à vérifier dans Studio UGC." }); return "erreur"; }
    if ((rendus ?? []).some((v: any) => v.statut === "pret" && !v.montage_url && !v.montage_erreur)) { const { lancerTache } = await import("./robots.ts"); await lancerTache(admin, "ugc-montage.yml", 10).catch(() => null); }
    // Service d'avatar sans crédit : le script est gardé et le rendu retenté chaque heure. C'est à Bingoo de recharger, pas au membre d'intervenir.
    const { avatarOccupe, sansCreditAvatar } = await import("./lecteur-pages.mjs");
    const attente = (rendus ?? []).filter((v: any) => v.statut === "script" && (sansCreditAvatar(v.erreur) || avatarOccupe(v.erreur)));
    if (attente.length) {
      for (const v of attente as any[]) if (Date.now() - Date.parse(v.maj ?? 0) > (avatarOccupe(v.erreur) ? 60e3 : 3600e3)) await rendreAvatar(ws.id, String(v.id)).catch(() => null);
      if (auto.etat !== "rendus") await noter(ws, { etat: "rendus" });
      return "rendus";
    }
    if ((rendus ?? []).some((v: any) => v.statut === "rendu_en_cours" || (v.statut === "pret" && !v.montage_url && (!v.montage_erreur || (/^À refaire/.test(v.montage_erreur) && !v.reprises))))) { if (auto.etat !== "rendus") await noter(ws, { etat: "rendus" }); return "rendus"; }
    if (!(rendus ?? []).every((v: any) => v.statut === "pret" && v.montage_url)) { await noter(ws, { etat: "erreur", erreur: "Certaines vidéos nécessitent une intervention dans Studio UGC." }); await alerteJean("Bingoo! : vidéo de lancement en échec", `Espace ${ws.id} : ${(rendus ?? []).map((v: any) => String(v.montage_erreur ?? v.erreur ?? v.statut)).join(" ; ").slice(0, 400)}. Le SaaS est livré ; le membre peut relancer la vidéo depuis Studio UGC.`); return "erreur"; }
    // Vérifiées une par une au montage, puis ensemble : même visage, trois angles, trois gestes réels
    const { data: lot } = await admin.from("ugc_videos").select("script").in("id", faites), { verifierLot } = await import("./script-ugc.mjs"), ecarts = verifierLot(lot ?? []) as string[];
    if (ecarts.length) await alerteJean("Bingoo! : trois vidéos trop proches", `Espace ${ws.id} : ${ecarts.join(" ; ")}. Elles sont livrées ; à regarder.`);
    await noter(ws, { etat: "fini" }); return "fini";
  }
  // Les gestes réels du SaaS (relevés par le robot après ses essais) avant d'écrire : sans eux, la voix et l'image peuvent se contredire. Trois quarts d'heure au plus.
  const { data: rel } = await admin.from("saas_apps").select("demos, maj").eq("id", app.id).maybeSingle();
  if ((rel?.demos as any)?.version !== app.version && Date.now() - Date.parse(String(rel?.maj ?? 0)) < 45 * 60e3) { if (auto.etat !== "videos") await noter(ws, { etat: "videos" }); return "videos"; }
  const angles = ["LA PERTE : ce que le problème fait perdre (un client, de l'argent, une date), puis le geste qui l'évite", "LE GAIN DE TEMPS : la corvée répétée chaque semaine, avant / après, réglée en un geste", "LE CLIENT FINAL ou L'OBJECTION : ce que le client du professionnel vit de son côté, ou la raison qui fait hésiter, levée par un geste dans le logiciel"];
  // Un script illisible était redemandé chaque minute, et payé à chaque fois (24 déc. 2026) : trois essais par vidéo, comptés avant de payer
  if (!(await iaDisponible(ws.id))) { if (auto.etat !== "videos") await noter(ws, { etat: "videos" }); return "videos"; }
  const essais = auto.scripts?.n === faites.length ? auto.scripts.essais : 0;
  if (essais >= ESSAIS_SCRIPT) {
    await noter(ws, { etat: "fini", erreur: "", info: "Ton SaaS est prêt. Une de tes vidéos de lancement n'a pas pu être écrite : lance-la depuis Studio UGC." });
    await alerteJean("Bingoo! : vidéo de lancement non écrite", `Espace ${ws.id} : le script n° ${faites.length + 1} a échoué ${ESSAIS_SCRIPT} fois. Le SaaS est livré ; le membre peut relancer la vidéo depuis Studio UGC.`);
    return "fini";
  }
  if (!faites.length) { const { preparerPresentateur } = await import("./studio-ugc.ts"); if (await preparerPresentateur(ws, app).catch((e) => { console.warn("présentateur :", (e as Error)?.message); return false; })) { if (auto.etat !== "videos") await noter(ws, { etat: "videos" }); return "videos"; } }
  await noter(ws, { etat: "videos", scripts: { n: faites.length, essais: essais + 1 } });
  try {
    // La deuxième vidéo garde le présentateur de la première, même si le membre a ouvert un autre projet entre-temps
    const { data: premiere } = faites.length ? await admin.from("ugc_videos").select("script").eq("id", faites[0]).eq("workspace_id", ws.id).maybeSingle() : { data: null };
    const { video } = await ecrireScript(ws, { angle: angles[faites.length] ?? angles[0], ...(premiere ? { presentateur: (premiere as any).script?.presentateur ?? null } : {}) }) as any;
    const ids = [...faites, String(video.id)];
    await noter(ws, { etat: ids.length >= VIDEOS_LANCEMENT ? "rendus" : "videos", videos: ids });
    // Rendu par avatar si le service est branché ; sinon le script est prêt à tourner soi-même
    await rendreAvatar(ws.id, String(video.id)).catch((e) => console.warn("avatar lancement :", (e as Error)?.message));
    return ids.length >= VIDEOS_LANCEMENT ? "rendus" : "videos";
  } catch (e) {
    // IA en pause : les vidéos restent à faire, la minute suivante réessaie sans rien dépenser
    if ((e as any)?.status === 503) { await noter(ws, { etat: "videos", scripts: { n: faites.length, essais } }); return "videos"; }
    if (estPanneIA(e)) return "videos"; // l'essai a pu être payé : il compte
    // Vidéos du mois déjà utilisées (2e projet) : le SaaS est livré, ce n'est pas un échec
    if ((e as any)?.status === 402) { await noter(ws, { etat: "fini", erreur: null, info: "Tes vidéos UGC du mois sont déjà utilisées : crée celles de ce projet le mois prochain dans Studio UGC." }); return "fini"; }
    await noter(ws, { etat: "erreur", erreur: ((e as Error)?.message ?? "").slice(0, 200) });
    await alerteJean("Bingoo! : vidéo de lancement en échec", `Espace ${ws.id} : ${((e as Error)?.message ?? "").slice(0, 300)}. Le SaaS est livré ; le membre peut relancer la vidéo depuis Studio UGC.`);
    return "erreur";
  }
}

/** Minute : tous les espaces dont le lancement est en cours, huit à la fois, dans un ordre tiré au sort. Avant (25 déc. 2026), les 25 plus anciens passaient l'un après l'autre :
 *  25 clients en construction suffisaient à bloquer le 26e. Le verrou par espace empêche deux passages de payer la même étape. */
export async function autoCron() {
  const { data } = await admin.from("workspaces").select("id")
    .not("profile->onboarding_v1->auto->>demande", "is", null)
    .not("profile->onboarding_v1->auto->>etat", "in", "(fini,erreur,stop,hors_offre,projet_a_choisir)").limit(1000);
  const out: Record<string, string> = {}, file = (data ?? []).map((x: any) => ({ id: x.id as string, r: Math.random() })).sort((a, b) => a.r - b.r), fin = Date.now() + DUREE_PASSAGE;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let x = file.pop(); x && Date.now() < fin; x = file.pop()) {
      try { const { data: ws } = await admin.from("workspaces").select("*").eq("id", x.id).single(); out[x.id] = await demarrerAuto(ws as Workspace); } catch (e) { out[x.id] = "erreur: " + String((e as Error)?.message).slice(0, 80); }
    }
  }));
  return out;
}

/** Au paiement d'une offre qui construit (Premium, Build) : le lancement automatique est demandé. */
export async function demanderAuto(wsId: string) {
  const { data: w, error: lu } = await admin.from("workspaces").select("profile").eq("id", wsId).single(); if (lu) throw lu;
  const p = ((w as any)?.profile ?? {}) as any;
  if (p.onboarding_v1?.auto?.demande) return;
  const profil = { ...p, onboarding_v1: { ...(p.onboarding_v1 ?? {}), auto: { demande: new Date().toISOString(), etat: "attente" } } };
  const { error } = await admin.from("workspaces").update({ profile: profil }).eq("id", wsId); if (error) throw error;
}

/** Bouton « Lancer » du membre : le lancement automatique reprend là où il en est (analyse et conception déjà payées gardées). */
export async function relancerAuto(ws: Workspace) {
  const p = (ws.profile ?? {}) as any, etat = p.onboarding_v1?.auto;
  if (etat?.demande && !["fini", "erreur", "stop", "hors_offre", "projet_a_choisir"].includes(String(etat.etat ?? ""))) return;
  const { error } = await admin.from("workspaces").update({ profile: { ...p, onboarding_v1: { ...(p.onboarding_v1 ?? {}), auto: { demande: new Date().toISOString(), etat: "attente" } } } }).eq("id", ws.id);
  if (error) throw error;
}
