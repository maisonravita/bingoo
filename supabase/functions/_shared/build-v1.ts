// Bingoo Build (V1) : Bingoo construit lui-même le SaaS du membre, avec exactement les mêmes outils que l'IA connectée
// d'un membre Pro (creer_saas, ecrire_ecran…). Même contrôle du code, même hébergement, même robot de vérification :
// la seule différence est qui tient le clavier. La conversation est gardée en base et avance par tours
// (r/build-v1-tour, relancé chaque minute par cron_minute tant qu'une construction est en cours).
// @ts-ignore module JS partagé
import { MSG_PLAFOND_PROJET } from "./caisse-projet.mjs";
import { admin, iaMessages } from "./core.ts";
import { HttpError } from "./http.ts";
import { aiCtx } from "./ai-ctx.ts";
// @ts-ignore module JS partagé (testé dans tests/alleger-build.mjs)
import { alleger } from "./alleger-build.mjs";
// @ts-ignore module JS partagé
import { auditStructure, specCreation } from "./qualite-v1.mjs";
import { appelerConstruire, OUTILS_CONSTRUIRE } from "./mcp-construire.ts";

const OUTILS_BUILD = ["ouvrir_dossier", "noter_decision", "creer_saas", "ecrire_ecran", "modifier_saas", "voir_saas", "mes_saas"];
const TOURS_MAX = 45;
const BUDGET_MS = 45_000; // on n'entame plus de tour après 45 s : un tour (un écran écrit) peut prendre plus d'une minute
const VERROU_MS = 4 * 60_000;
const ECHEANCE_MS = 118_000; // une tâche serveur est coupée vers 150 s : au-delà, on garde ce qui est écrit et la suite part au tour suivant
const COUPES_MAX = 4;

// deno-lint-ignore no-explicit-any
type Msg = { role: "user" | "assistant"; content: any };

// Projet importé en ZIP (« le refaire dans Bingoo ») : Bingoo lit les fichiers du membre à la demande
const OUTIL_IMPORT = { name: "lire_fichier_import", description: "Lit un fichier du projet importé par le membre (chemin exact tel que listé). Lis d'abord les fichiers qui décrivent les écrans, les données et les textes.", input_schema: { type: "object", properties: { chemin: { type: "string" } }, required: ["chemin"] } };
const outils = (avecImport = false) => [...OUTILS_CONSTRUIRE.filter((o) => OUTILS_BUILD.includes(o.name)).map((o) => ({ name: o.name, description: o.description, input_schema: o.inputSchema })), ...(avecImport ? [OUTIL_IMPORT] : [])];

/** Ce que l'IA doit savoir pour modifier un SaaS construit par Bingoo : les mêmes composants que ceux de ses écrans, les pages privées et les automatisations. */
async function consigneModification() {
  const [{ KIT }, { DOC_PUBLIC }] = await Promise.all([import("./build-v2.ts"), import("./app-build.ts")]);
  return `Tu es Bingoo, le développeur personnel du membre. Tu modifies son SaaS déjà construit, avec les outils fournis. Le membre n'est pas là pour répondre et n'est pas technique.
- Lis avant d'écrire : voir_saas, puis l'écran concerné. Un écran composé par Bingoo tient en peu de lignes : garde ses composants et ajoute autour, ne réécris jamais ce qu'ils font déjà.
- Un nouveau champ se pose avec modifier_saas (ajouter_champs, avec son label). Un écran composé par Bingoo l'affiche et le fait remplir tout seul : ne réécris pas l'écran pour ça. Un écran écrit à la main : ajoute-le au formulaire et à la fiche.
- Espace client : si une page « pub_ » existe déjà et lit les clients, c'est lui ; il montre seul les devis à accepter, les factures, les rendez-vous, les projets et les contenus à valider. Ajoute au besoin la collection à lire, ne le réécris pas. Sinon ajoute UNE page publique qui lit la collection des clients et ce qui leur est rattaché : Bingoo pose les liens privés. Le client n'a pas de mot de passe. Jamais une page qui montrerait les données d'un autre client.
- Un lien dans un e-mail s'écrit {{lien}} : n'invente jamais une adresse.
- Ce qui ne peut pas être fait, ou seulement en partie : une ligne à la fin, qui commence par « Pas fait : ». Bingoo constate le reste lui-même.
- Automatisation (relance, rappel, tâche créée seule) : modifier_saas avec automatisations. Jamais un bouton qui fait semblant.
- Ce que Bingoo ne sait pas faire (SMS, connexion à un autre logiciel, application mobile, génération d'images, paiement par le client final hors Stripe) : dis-le, ne le simule pas.
- Un écran par réponse. Si un outil renvoie une erreur, corrige et renvoie. N'annonce que ce que les outils ont confirmé.

${KIT}

PAGES PUBLIQUES (écrans dont l'id commence par pub_)
${DOC_PUBLIC({ lecture: ["<collections en lecture>"], ecriture: "<collection en écriture>" })}`;
}
async function consigne(wsId: string) {
  const guide = await appelerConstruire(wsId, "guide_construction", {});
  const texte = typeof guide === "string" ? guide : String((guide as Record<string, unknown>)?.guide ?? JSON.stringify(guide));
  return `Tu es Bingoo, et tu construis toi-même le SaaS d'un membre de Bingoo Build, de bout en bout, sans lui parler pendant la construction.
Règles propres à Bingoo Build :
- Tu ne poses AUCUNE question : le membre n'est pas là. Quand une décision manque, prends la plus raisonnable pour sa clientèle et note-la avec noter_decision.
- La conception du dossier est validée par le membre : construis-la telle quelle (collections, écrans, pages publiques, formules), sans en retirer.
- Écris chaque écran et chaque page publique avec ecrire_ecran jusqu'à la mise en ligne, avec le même soin qu'un produit vendu : chaque bouton fait quelque chose de réel. Écris UN écran par réponse (deux seulement s’ils sont courts) : une réponse trop longue est coupée. Ne fais pas de tour de commentaire entre deux écritures. Consulte voir_saas quand il manque une information ou pour vérifier le résultat final.
- Si ecrire_ecran renvoie une erreur, corrige et renvoie l'écran. Ne t'arrête que quand le SaaS est en ligne (ou si c'est techniquement impossible : dis pourquoi en une phrase).
- À la fin, résume en 3 phrases simples, en français, ce qui a été construit. Jamais le nom ni les textes du produit d'origine.

${texte}`;
}

/** Le SaaS existe déjà : ses utilisateurs et leurs données comptent plus que la demande. */
const demandeModification = (appId: string, nom: string, correction: string) => `Le SaaS « ${nom} » est construit (app_id ${appId}). Ouvre-le avec voir_saas, puis ouvre chaque écran concerné avec voir_saas (ecran_id) avant de le réécrire.
${correction === "robot" ? "Corrige ce que le robot de vérification signale." : `Voici ce que demande son créateur, avec ses mots : « ${correction} »`}
- Fais cette modification partout où elle a un effet (écrans, page de présentation, formules, champs), et rien d'autre : garde le reste du code, le style et les textes tels quels.
- Écran : ecrire_ecran avec le code complet de l'écran. Nouvel écran, nouveau champ, texte de présentation, formule : modifier_saas.
- Ne retire jamais une collection, un champ ou un écran que la demande ne vise pas : de vrais clients peuvent y avoir des données.
- Si une partie seulement est faisable, fais-la et dis franchement ce qui ne l'est pas.
- Si c'est impossible, ne change rien et explique pourquoi en une phrase simple, avec ce que tu proposes à la place. Sinon, termine par une ou deux phrases simples qui disent ce qui a changé et où le voir.`;
function demandeInitiale(dossierId: string | null, nom: string, offre = "") {
  const sienne = offre ? `\nL'OFFRE DU MEMBRE, avec ses mots (prioritaire : si la conception du dossier la contredit, c'est son offre qui compte ; adapte écrans, textes, formules et prix pour la respecter, et note chaque adaptation avec noter_decision) : « ${offre} »` : "";
  return `Ouvre le dossier ${dossierId} (ouvrir_dossier). Construis « ${nom} » tel que conçu : creer_saas avec ce dossier_id (ses collections, ses écrans, ses pages publiques, ses formules, et une page de présentation sur mesure qui suit structure_page_origine du dossier, avec des textes originaux), puis ecrire_ecran pour chaque écran et chaque page publique jusqu'à la mise en ligne.${sienne}`;
}

// Garde la conversation légère : le code des écrans déjà enregistrés et les longues réponses d'outils anciennes sont résumés
const etapeDe = (nom: string, input: Record<string, unknown>) =>
  nom === "creer_saas" ? "Création du SaaS et de ses données" : nom === "ecrire_ecran" ? `Écriture de l'écran ${String(input?.ecran_id ?? "").replace(/^pub_/, "public · ")}` :
  nom === "lire_fichier_import" ? "Lecture de ton projet importé" : nom === "modifier_saas" ? "Ajustements du SaaS" : nom === "voir_saas" || nom === "mes_saas" ? "Relecture du SaaS" : nom === "ouvrir_dossier" ? "Lecture de ta conception" : "Construction";

/** Réglage d'ouverture lu en base : bêta privée, pause d'urgence. */
export async function accesBuild(wsId: string | null, correction = false) {
  const { decisionAcces } = await import("./acces-build.mjs"), { data, error } = await admin.from("app_secrets").select("name, value").in("name", ["build_acces", "build_beta"]);
  if (error) throw new HttpError(503, "Vérification impossible pour l'instant, réessaie dans une minute.");
  const v = (n: string) => (data ?? []).find((x: any) => x.name === n)?.value, emails: string[] = []; let abonne = false;
  // L'adresse du compte de connexion, jamais celle qu'un membre peut écrire lui-même
  if (wsId && v("build_acces") === "beta") { const { data: w } = await admin.from("workspaces").select("*").eq("id", wsId).maybeSingle(), u = w?.created_by ? (await admin.auth.admin.getUserById(w.created_by)).data?.user : null; if (u?.email) emails.push(u.email); abonne = (await import("./bingoo-v1-access.mjs")).regimeV1(w) === "build"; }
  return decisionAcces({ mode: v("build_acces"), liste: v("build_beta"), emails, correction, abonne }) as { ok: boolean; neuf: boolean; achat: boolean; message: string | null };
}
/** Le membre lance la construction par Bingoo (ou une correction d'un SaaS déjà construit). */
// deno-lint-ignore no-explicit-any
export async function lancerBuild(ws: any, b: any) {
  const { data: cours } = await admin.from("build_v1_jobs").select("id").eq("workspace_id", ws.id).eq("statut", "en_cours").maybeSingle();
  if (cours) return { id: cours.id, deja: true };
  const d = ws.profile?.onboarding_v1 ?? {};
  const nom = String(d.projectName || d.conception?.nom || "Mon SaaS").slice(0, 60);
  const correction = typeof b.correction === "string" && b.correction.trim() ? b.correction.trim().slice(0, 1000) : null;
  const dossierId = typeof b.dossier_id === "string" && b.dossier_id ? b.dossier_id.slice(0, 80) : null;
  const acces = await accesBuild(ws.id, !!correction); if (!acces.ok) throw new HttpError(403, acces.message!);
  // Modification : toujours un SaaS précis de cet espace, déjà construit
  let cible: any = null;
  if (correction) {
    let q = admin.from("saas_apps").select("id, spec, version, verif, publie, attente_validation").eq("workspace_id", ws.id).eq("statut", "pret"); if (typeof b.app_id === "string") q = q.eq("id", b.app_id);
    const { data } = await q.order("at", { ascending: false }).limit(1).maybeSingle(); cible = data; if (!cible?.spec) throw new HttpError(404, "SaaS introuvable : il doit être construit avant d'être modifié.");
    // Une modification à la fois : la précédente doit avoir passé les essais du robot (30 minutes au plus)
    const enTest = cible.verif?.atelier; if (enTest && Date.now() - Date.parse(enTest.debut) < 30 * 60e3) throw new HttpError(409, "Bingoo essaie encore ta modification précédente. Attends la fin du contrôle, quelques minutes, puis renvoie ta demande.");
  }
  const importId = !correction && typeof b.import_id === "string" && /^[0-9a-f-]{36}$/i.test(b.import_id) ? b.import_id : null;
  // Enveloppe IA du mois du membre (corrections comprises : elles sont illimitées en nombre). Vérifiée au lancement seulement :
  // une construction commencée va toujours au bout.
  { const { aiBalance, aiBudget, aiSpent } = await import("./core.ts");
    const [depense, budget, recharge] = await Promise.all([aiSpent(ws.id), aiBudget(ws.id), aiBalance(ws.id)]);
    if (depense >= budget + recharge) throw new HttpError(402, "Tu as atteint la limite d'utilisation de ce mois (constructions et corrections). Ton SaaS reste en ligne ; la limite repart le 1er du mois."); }
  let contenu: string;
  let dossier = dossierId;
  if (importId) {
    const { data: imp } = await admin.from("imports_zip").select("id, nom, mode").eq("id", importId).eq("workspace_id", ws.id).eq("mode", "refaire").maybeSingle();
    if (!imp) throw new HttpError(404, "Import introuvable.");
    const { sourcesImport } = await import("./import-zip.ts");
    const liste = await sourcesImport(ws.id, importId);
    contenu = `Le membre a importé le code d'un projet qu'il a fait ailleurs : « ${imp.nom} ». C'est SON projet : garde son nom, ses textes, ses écrans, ses données et ses parcours. Reconstruis-le en SaaS Bingoo (creer_saas sans dossier_id, puis ecrire_ecran pour chaque écran et chaque page publique jusqu'à la mise en ligne), avec le kit Bingoo : les comptes, les paiements et l'hébergement sont fournis par Bingoo, ne les recode pas.
Lis les fichiers utiles avec lire_fichier_import (pas besoin de tout lire : les écrans, les modèles de données, les textes). Fichiers du projet :
${liste.map((f) => `- ${f.chemin} (${f.contenu.length} caractères)`).join("\n").slice(0, 12000)}${d.offre ? `\nL'OFFRE DU MEMBRE, avec ses mots (prioritaire) : « ${String(d.offre).slice(0, 1500)} »` : ""}`;
  } else if (correction) contenu = demandeModification(cible.id, String(cible.spec.nom ?? nom), correction);
  else {
    if (!dossierId) throw new HttpError(400, "Ta conception n'est pas encore prête : attends qu'elle s'affiche à l'étape 1.");
    {
      // Garde-fou : Bingoo Build ne construit jamais sur une conception par règles ou sans correspondance avec l'original.
      // conceptionV1 la refait d'abord par l'IA si besoin (cas d'Alvorieo, conçu par modèle type puis construit hors sujet).
      const { conceptionV1 } = await import("./conception-v1.ts");
      const { conceptionAReprendre } = await import("./conformite-conception.mjs");
      const { regimeV1 } = await import("./bingoo-v1-access.mjs");
      const regime = regimeV1(ws);
      const prete = await conceptionV1(ws);
      if (prete.analyse) throw new HttpError(409, `Bingoo analyse encore ${prete.analyse.nom} page par page (${prete.analyse.pages ? prete.analyse.pages + " pages lues" : "quelques minutes"}) : la construction démarrera sur cette analyse. Rien n'a été facturé.`);
      if (conceptionAReprendre(prete.conception, regime)) throw new HttpError(409, "Bingoo n'a pas réussi à concevoir un SaaS fidèle à l'original : rien n'a été construit ni facturé. Clique « Proposer une autre conception » à l'étape 1, puis relance.");
      dossier = prete.dossier_id;
      // Construction échouée du même projet : elle reprend où elle s'est arrêtée (écrans finis gardés), sous le même plafond
      const { data: echec } = await admin.from("build_v1_jobs").select("id, statut, dossier_id, cree").eq("workspace_id", ws.id).order("cree", { ascending: false }).limit(1).maybeSingle();
      if (echec?.statut === "erreur" && echec.dossier_id === dossier && Date.parse(echec.cree) >= Date.parse(String((prete.conception as any)?.at ?? 0))) {
        const { error } = await admin.from("build_v1_jobs").update({ reprise_demandee: true }).eq("id", echec.id).eq("statut", "erreur"); if (error) throw new HttpError(500, error.message);
        await reprendreEchecs(); await relancerTour(); return { id: echec.id, reprise: true };
      }
    }
    contenu = demandeInitiale(dossier, nom, String(d.offre ?? "").slice(0, 1500));
  }
  // Constructions complètes du mois (coût IA réel ≈ 1,65 € chacune) : plafond de l'offre ; les corrections ne comptent pas
  if (!correction) {
    const { regimeV1 } = await import("./bingoo-v1-access.mjs");
    const { data: plaf } = await admin.rpc("bingoo_v1_plafonds", { p_formule: regimeV1(ws) });
    const max = Number((plaf as any)?.constructions ?? 0);
    const debut = new Date(); debut.setUTCDate(1); debut.setUTCHours(0, 0, 0, 0);
    const { count } = await admin.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).not("statut", "in", "(remplace,erreur)").gte("at", debut.toISOString());
    if (max && (count ?? 0) >= max) throw new HttpError(402, `Ton offre comprend ${max} constructions complètes par mois et elles sont utilisées : fais évoluer ton SaaS avec une correction, ou attends le 1er du mois.`);
  }
  // Précharge le dossier avec le même outil : un tour IA de moins, sans retirer une donnée.
  const messages: Msg[] = [{ role: "user", content: contenu }];
  // Méthode v2 : construction neuve d'une conception validée. L'offre écrite par le membre est déjà dans la conception. Import ou correction : conversation.
  // Interrupteur (app_secrets.build_methode) : « 2 » pour tous, « essai:<espace> » pour un seul, coupée par défaut, on revient à la méthode conversationnelle sans redéployer.
  const { data: methode } = await admin.from("app_secrets").select("value").eq("name", "build_methode").maybeSingle();
  const v2 = (acces.neuf || methode?.value === "2" || methode?.value === `essai:${ws.id}`) && !correction && !importId && !!dossier;
  if (!v2 && !correction && !importId && dossier) {
    const resultat = await appelerConstruire(ws.id,"ouvrir_dossier",{dossier_id:dossier});
    const outilId = "toolu_bingoo_dossier_initial";
    messages.push({role:"assistant",content:[{type:"tool_use",id:outilId,name:"ouvrir_dossier",input:{dossier_id:dossier}}]}, {role:"user",content:[{type:"tool_result",tool_use_id:outilId,content:JSON.stringify(resultat??null).slice(0,20000)}]});
  }
  const { data: job, error } = await admin.from("build_v1_jobs").insert({ workspace_id: ws.id, dossier_id: correction ? null : dossier, import_id: importId, messages, ...(v2 ? { plan: { methode: 2, nom } } : {}),
    // La version d'avant est gardée : le membre peut y revenir d'un clic
    ...(correction ? { app_id: cible.id, plan: { modification: correction.slice(0, 300), avant: { version: cible.version, spec: cible.spec, reste: cible.verif?.reste ?? [], masque: !cible.attente_validation } } } : {}), etape: importId ? "Lecture de ton projet importé" : correction ? "Lecture de ta demande" : "Lecture de ta conception" }).select("id").single();
  // Deux lancements simultanés (paiement, bureau, minute) : la base n'accepte qu'une construction en cours par espace
  if (error?.code === "23505") { const { data: deja } = await admin.from("build_v1_jobs").select("id").eq("workspace_id", ws.id).eq("statut", "en_cours").maybeSingle(); if (deja) return { id: deja.id, deja: true }; }
  if (importId && job) await admin.from("imports_zip").update({ job_id: job.id }).eq("id", importId);
  if (error) throw new HttpError(500, error.message);
  await admin.from("activity").insert({ workspace_id: ws.id, kind: "build_v1", summary: correction ? `Bingoo modifie « ${String(cible.spec.nom ?? nom)} »` : `Bingoo construit « ${nom} »` }).then(() => null, () => null);
  // La construction avance dans sa propre tâche, chaque minute : ici, la conception a déjà consommé une partie du temps permis
  // SaaS déjà publié : ses clients gardent la version qui marche jusqu'à ce que le robot ait validé la nouvelle
  if (correction && !cible.attente_validation && !cible.publie) await admin.from("saas_apps").update({ publie: cible.spec, publie_at: new Date().toISOString() }).eq("id", cible.id);
  if (v2 || correction) await relancerTour();
  return { id: job!.id };
}

/** Modification non aboutie (arrêt, échec, refus) : le SaaS redevient exactement celui d'avant, jamais une moitié de changement. */
async function rendreVersion(appId: string, avant: any) {
  const { data: app } = await admin.from("saas_apps").select("version, verif").eq("id", appId).maybeSingle(); if (!app) return;
  const { atelier: _, ...verif } = (app.verif ?? {}) as any;
  await admin.from("saas_apps").update({ ...(Number(app.version) !== Number(avant.version) ? { spec: avant.spec, version: (app.version ?? 1) + 1 } : {}), verif, ...(avant.masque ? { publie: null } : {}), maj: new Date().toISOString() }).eq("id", appId);
}
/** Modification écrite : le robot rejoue tout, répare, et remet seul la version d'avant si quelque chose qui marchait ne marche plus. */
async function confierAuRobot(appId: string, plan: any) {
  const { data: app } = await admin.from("saas_apps").select("verif").eq("id", appId).single(), v = (app?.verif ?? {}) as any;
  await admin.from("saas_apps").update({ verif: { ...v, phase: "en_cours", essais: {}, dernieres: {}, en_reparation: [], passages: 0, injouable: 0, atelier: { version_avant: plan.avant.version, titre: plan.modification, reste_avant: plan.avant.reste ?? [], masque: !!plan.avant.masque, debut: new Date().toISOString() } } }).eq("id", appId);
  const { lancerRobotVerif } = await import("./robots.ts"); await lancerRobotVerif(5).catch(() => null);
}

/** Revenir à la version d'avant la dernière modification. Les données des utilisateurs ne bougent pas ; le robot rejoue tout. */
export async function annulerModification(wsId: string, jobId: string) {
  const { data: j } = await admin.from("build_v1_jobs").select("id, app_id, statut, plan").eq("workspace_id", wsId).eq("id", jobId).maybeSingle(), plan = (j as any)?.plan;
  if (!plan?.avant?.spec || !j?.app_id) throw new HttpError(404, "Aucune version précédente à reprendre.");
  if (j.statut === "en_cours") throw new HttpError(409, "La modification est en cours : arrête-la d'abord.");
  await rendreVersion(j.app_id, plan.avant);
  await admin.from("build_v1_jobs").update({ plan: { modification: plan.modification, annulee: true }, etape: "Version précédente remise", maj: new Date().toISOString() }).eq("id", j.id);
  return { ok: true };
}

export async function etatBuild(wsId: string) {
  const { data } = await admin.from("build_v1_jobs").select("id, statut, tours, etape, app_id, erreur, cree, maj, journal").eq("workspace_id", wsId).order("cree", { ascending: false }).limit(1).maybeSingle();
  return { job: data ?? null };
}

export async function arreterBuild(wsId: string) {
  const { data } = await admin.from("build_v1_jobs").update({ statut: "arrete", verrou: null, maj: new Date().toISOString() }).eq("workspace_id", wsId).eq("statut", "en_cours").select("app_id, plan");
  for (const j of (data ?? []) as any[]) if (j.plan?.avant && j.app_id) await rendreVersion(j.app_id, j.plan.avant);
  return { ok: true };
}

/** Constructions en échec : Bingoo les reprend seul (2 fois), puis prévient l'administrateur. Jamais décomptées du mois du membre. */
export async function reprendreEchecs() {
  const { decisionReprise, messagesReprise } = await import("./faisabilite-regles.mjs");
  const { MSG_PAUSE } = await import("./acces-build.mjs"); if ((await accesBuild(null)).message === MSG_PAUSE) return 0;
  const avant = new Date(Date.now() - 2 * 60_000).toISOString(), depuis = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const { data } = await admin.from("build_v1_jobs").select("id, workspace_id, dossier_id, messages, erreur, reprises, reprise_demandee, alerte_at, cree, plan")
    .eq("statut", "erreur").is("alerte_at", null).lt("maj", avant).gt("cree", depuis).order("maj").limit(3);
  const { data: demandees } = await admin.from("build_v1_jobs").select("id, workspace_id, dossier_id, messages, erreur, reprises, reprise_demandee, alerte_at, cree, plan").eq("statut", "erreur").eq("reprise_demandee", true).limit(3);
  const liste = [...new Map([...(demandees ?? []), ...(data ?? [])].map((x) => [x.id, x])).values()];
  if (!liste.length) return 0;
  const { iaDisponible } = await import("./core.ts");
  let n = 0;
  for (const j of liste) {
    // Une construction plus récente du même projet a pris le relais : rien à reprendre
    const { count: plusRecent } = await admin.from("build_v1_jobs").select("id", { count: "exact", head: true }).eq("workspace_id", j.workspace_id).gt("cree", j.cree);
    if (plusRecent && !j.reprise_demandee) { await admin.from("build_v1_jobs").update({ alerte_at: new Date().toISOString() }).eq("id", j.id); continue; }
    const { data: w } = await admin.from("workspaces").select("*").eq("id", j.workspace_id).maybeSingle();
    const { regimeV1 } = await import("./bingoo-v1-access.mjs");
    if (!w || regimeV1(w) !== "build") continue;
    const d = decisionReprise({ reprises: j.reprises ?? 0, demandee: !!j.reprise_demandee, alerte: !!j.alerte_at });
    if (d === "attendre") continue;
    const nom = String((w as any).profile?.onboarding_v1?.projectName ?? "un projet").slice(0, 60);
    if (d === "alerter") {
      await admin.from("build_v1_jobs").update({ alerte_at: new Date().toISOString() }).eq("id", j.id);
      const { alerteJean } = await import("./core.ts");
      await admin.from("admin_alertes").insert({ workspace_id: j.workspace_id, texte: `Construction à reprendre : « ${nom} » a échoué après ${j.reprises} reprises automatiques. ${String(j.erreur ?? "").slice(0, 200)}` }).then(() => null, () => null);
      await alerteJean(`Bingoo! : « ${nom} » n'arrive pas à se construire`, `Un membre qui paie attend « ${nom} ». Bingoo! a déjà repris la construction ${j.reprises} fois sans succès.\n\nDernière erreur : ${String(j.erreur ?? "inconnue").slice(0, 300)}\n\nOuvre l'administration (bingoo.fr/#/admin) pour la relancer ou contacter le membre.`);
      continue;
    }
    if (!(await iaDisponible(j.workspace_id))) continue;
    const { data: ok, error } = await admin.from("build_v1_jobs").update({ statut: "en_cours", etape: "Reprise de la construction", tours: 0, erreur: null, verrou: null, alerte_at: null,
      messages: messagesReprise(j.messages, j.erreur), ...((j as any).plan ? { plan: { ...(j as any).plan, essais: {}, rates: 0 } } : {}), reprises: (j.reprises ?? 0) + 1, reprise_demandee: false, maj: new Date().toISOString() }).eq("id", j.id).eq("statut", "erreur").select("id").maybeSingle();
    if (error || !ok) continue;
    n++;
    // Le lancement automatique (vidéos comprises) repart avec elle
    const p = (w as any).profile ?? {};
    if (p.onboarding_v1?.auto?.demande && p.onboarding_v1.auto.etat === "erreur") {
      const { data: frais } = await admin.from("workspaces").select("profile").eq("id", j.workspace_id).single();
      const q = (frais as any)?.profile ?? p;
      if (q.onboarding_v1?.auto) await admin.from("workspaces").update({ profile: { ...q, onboarding_v1: { ...q.onboarding_v1, auto: { ...q.onboarding_v1.auto, etat: "construction", erreur: null, maj: new Date().toISOString() } } } }).eq("id", j.workspace_id);
    }
  }
  return n;
}

/** Plafond de l'ancienne méthode, en euros : app_secrets « build_v1_plafond_eur », 2 € par défaut (mesuré : 0,80 à 1,26 € aux tarifs officiels). 0 = sans plafond. */
async function plafondAncien(): Promise<number | undefined> {
  const { data } = await admin.from("app_secrets").select("value").eq("name", "build_v1_plafond_eur").maybeSingle();
  const v = data?.value == null ? 2 : Number(String(data.value).replace(",", ".")); return v > 0 ? v : undefined;
}
/** Plafond d'une modification demandée par un membre : app_secrets « build_modif_plafond_eur », 1 € par défaut. */
async function plafondModif(): Promise<number> {
  const { data } = await admin.from("app_secrets").select("value").eq("name", "build_modif_plafond_eur").maybeSingle();
  return Number(String(data?.value ?? "").replace(",", ".")) || 1;
}
/** Fait avancer une construction (celle donnée, sinon la plus ancienne en attente). Appelé par la minute et au lancement. */
export async function avancerBuild(id: string | null = null, minute = false) {
  const maintenant = new Date().toISOString();
  // Arrêt d'urgence : rien n'avance, chaque projet garde ce qui est déjà payé et repart à la réouverture
  { const { MSG_PAUSE } = await import("./acces-build.mjs"); if ((await accesBuild(null)).message === MSG_PAUSE) { await admin.from("build_v1_jobs").update({ erreur: MSG_PAUSE }).eq("statut", "en_cours").is("erreur", null); return { pause: true }; }
    await admin.from("build_v1_jobs").update({ erreur: null }).eq("statut", "en_cours").eq("erreur", MSG_PAUSE); }
  let cand: { id: string } | null | undefined;
  if (id) cand = (await admin.from("build_v1_jobs").select("id").eq("id", id).eq("statut", "en_cours").or(`verrou.is.null,verrou.lt.${maintenant}`).maybeSingle()).data;
  else {
    const { filePrete, texteFile } = await import("./acces-build.mjs"), { MINUTES_PROJET, simultaneesPour, SIMULTANEES_MAX, texteAttente } = await import("./capacite.mjs");
    const [{ data: jobs }, { data: reglage }] = await Promise.all([admin.from("build_v1_jobs").select("id, cree, maj, verrou, app_id, tours, etape").eq("statut", "en_cours").order("cree").limit(500), admin.from("app_secrets").select("name, value").in("name", ["build_simultanes", "ia_panne_at"])]);
    // Le nombre monte avec la file et redescend à un dès que l'IA refuse (« build_simultanes » : le maximum)
    const reg = (k: string) => (reglage as any[] ?? []).find((x) => x.name === k)?.value, places = simultaneesPour({ total: jobs?.length ?? 0, panneRecente: Date.now() - Date.parse(reg("ia_panne_at") ?? "") < 15 * 60e3, max: Math.max(1, Number(reg("build_simultanes")) || SIMULTANEES_MAX) });
    const file = filePrete(jobs ?? [], places), etapeFile = (avant: number) => texteFile(avant, texteAttente(Math.ceil((avant + 1) / places) * MINUTES_PROJET));
    // Le membre voit sa place avancer ; « maj » reste intact, rien d'autre ne bouge tant que son tour n'est pas venu
    for (const x of file.attente) if (x.etape !== etapeFile(x.avant)) await admin.from("build_v1_jobs").update({ etape: etapeFile(x.avant) }).eq("id", x.id).eq("statut", "en_cours").is("app_id", null);
    const libres = file.actives.filter((j: any) => !j.verrou || Date.parse(j.verrou) < Date.now()).sort((a: any, b: any) => Date.parse(a.maj) - Date.parse(b.maj));
    cand = libres[0];
    // La minute remplit toutes les places libres d'un coup ; une suite n'en ouvre jamais d'autre (pas d'appels en cascade)
    if (minute) for (let k = 1; k < libres.length; k++) await relancerTour();
  }
  if (!cand) return { rien: true };
  // Prise du verrou : si une autre exécution vient de le prendre, on s'arrête
  const { data: pris } = await admin.from("build_v1_jobs").update({ verrou: new Date(Date.now() + VERROU_MS).toISOString() })
    .eq("id", cand.id).eq("statut", "en_cours").or(`verrou.is.null,verrou.lt.${maintenant}`).select("id, workspace_id, plan").maybeSingle();
  if (!pris) return { rien: true };
  return await aiCtx.run({ ws: pris.workspace_id, feature: "build/v1", live: true, contexte: { projet: pris.id, phase: "ecran", plafond: (pris as any).plan?.methode === 2 ? undefined : (pris as any).plan?.avant ? await plafondModif() : await plafondAncien() } }, async () => {
    if ((pris as any).plan?.avant) {
      const r = await tours(pris.id, pris.workspace_id), { data: j } = await admin.from("build_v1_jobs").select("statut, app_id, plan, erreur").eq("id", pris.id).single() as any;
      if (j?.statut === "fini") {
        // Remise d'aplomb sans IA, puis compte rendu tiré des deux versions : ce que le membre lit est ce qui a changé, pas ce que l'IA croit avoir fait
        const { data: a } = await admin.from("saas_apps").select("spec, version").eq("id", j.app_id).single() as any, { consolider, constat, pertes } = await import("./consolider.mjs"), avant = j.plan.avant.spec, c = consolider(a.spec, avant) as any, perdu = pertes(avant, c.spec, j.plan.modification) as string[];
        if (perdu.length) { await rendreVersion(j.app_id, j.plan.avant); await admin.from("build_v1_jobs").update({ statut: "arrete", etape: "Aucun changement", erreur: `Cette modification aurait fait perdre ${perdu.slice(0, 3).join(", ")} : ton SaaS n'a pas changé. Reformule ta demande, ou découpe-la en deux.` }).eq("id", pris.id); return r; }
        if (JSON.stringify(c.spec) !== JSON.stringify(a.spec)) await admin.from("saas_apps").update({ spec: c.spec, version: (a.version ?? 1) + 1, maj: new Date().toISOString() }).eq("id", j.app_id);
        const { data: k } = await admin.from("build_v1_jobs").select("journal").eq("id", pris.id).single() as any, J = (k?.journal ?? []) as any[], dit = String(J.findLast((x) => x.fin)?.fin ?? ""), faits = constat((consolider(avant) as any).spec, c.spec) as string[], pas = /pas fait\s*:\s*([^\n]+)/i.exec(dit)?.[1];
        await admin.from("build_v1_jobs").update({ journal: [...J.filter((x) => !x.fin), { t: Date.now(), fin: [...faits, ...(pas ? [`Pas fait : ${pas.trim()}`] : [])].join("\n") || "Rien n'a changé dans ton SaaS.", dit_ia: dit.slice(0, 600) }] }).eq("id", pris.id);
        await confierAuRobot(j.app_id, j.plan);
      }
      // Un échec ne se reprend pas en payant de nouveau : rien n'a changé, et le membre sait quoi faire
      else if (j && ["erreur", "arrete"].includes(j.statut)) { await rendreVersion(j.app_id, j.plan.avant); if (j.statut === "erreur") await admin.from("build_v1_jobs").update({ statut: "arrete", etape: "Aucun changement", erreur: "Cette demande est trop grande pour être faite d'un coup : ton SaaS n'a pas changé. Découpe-la en deux demandes plus simples." }).eq("id", pris.id); }
      else if ((r as any)?.suite) await relancerTour();
      return r;
    }
    if ((pris as any).plan?.methode !== 2) return await tours(pris.id, pris.workspace_id);
    const { toursV2 } = await import("./build-v2.ts");
    const r = await toursV2(pris.id, pris.workspace_id);
    if (r.suite) await relancerTour(); // la suite part tout de suite, sans attendre la minute
    return r;
  });
}

/** Où en est Bingoo, tous clients confondus : argent autorisé, comptes fournisseurs, projets déjà promis. wsId : l'espace qui veut payer, compté à part. */
export async function etatCapacite(wsId = "00000000-0000-0000-0000-000000000000") {
  const { aiSpent, budgetDuJour, iaSolde, plafondProjet } = await import("./core.ts"), { VIDEOS_CLIENT_USD } = await import("./acces-build.mjs"), { soldeAvatar } = await import("./studio-ugc.ts"), { SIMULTANEES_MAX } = await import("./capacite.mjs");
  const combien = async (q: any) => { const { count, error } = await q; if (error) throw error; return count ?? 0; }, tete = { count: "exact" as const, head: true };
  const [avatar, videos, solde, depense, budget, coutIA, reglage, stockage, enCours, echecs, lancements, paiements] = await Promise.all([soldeAvatar(), combien(admin.from("workspaces").select("id", tete).eq("plan_status", "active").in("profile->onboarding_v1->auto->>etat", ["videos", "rendus"]).neq("id", wsId)), iaSolde(), aiSpent(null), budgetDuJour(), plafondProjet(), admin.from("app_secrets").select("value").eq("name", "build_simultanes").maybeSingle(), espaceStockage(),
    combien(admin.from("build_v1_jobs").select("id", tete).eq("statut", "en_cours")), combien(admin.from("build_v1_jobs").select("id", tete).eq("statut", "erreur").is("alerte_at", null).gt("cree", new Date(Date.now() - 14 * 864e5).toISOString())),
    combien(admin.from("workspaces").select("id", tete).eq("plan_status", "active").in("profile->onboarding_v1->auto->>etat", ["attente", "analyse", "conception", "pause"]).neq("id", wsId)),
    combien(admin.from("saas_relances").select("workspace_id", tete).eq("type", "achat-ouvert").gt("at", new Date(Date.now() - 32 * 60e3).toISOString()).neq("workspace_id", wsId))]);
  // Exception accordée par Jean pour l'examen final (app_secrets « heygen_exception_usd ») : sans effet dès que l'achat est ouvert à tous
  const { data: exc } = await admin.from("app_secrets").select("name, value").in("name", ["heygen_exception_usd", "build_acces"]), regle = (n: string) => (exc ?? []).find((x: any) => x.name === n)?.value;
  const avatarClient = regle("build_acces") === "beta" && Number(regle("heygen_exception_usd")) >= 3.6 ? Number(regle("heygen_exception_usd")) : VIDEOS_CLIENT_USD;
  return { avatar, videos, solde: solde?.restant ?? null, limite: solde?.credit ?? null, depense, budget, coutIA, cout: coutIA + avatarClient * 0.94, avatarClient, stockage, max: Math.max(1, Number(reglage.data?.value) || SIMULTANEES_MAX), attente: enCours + echecs + lancements + paiements, paiements };
}
/** Fichiers rangés et maximum de l'offre Supabase, en Mo (app_secrets « stockage_max_mo », 1 000 sur l'offre gratuite). */
async function espaceStockage() {
  const [{ data: pris, error }, { data: m }] = await Promise.all([admin.rpc("bingoo_stockage_mo"), admin.from("app_secrets").select("value").eq("name", "stockage_max_mo").maybeSingle()]);
  return error ? null : { pris: Number(pris ?? 0), max: Number(m?.value) || 1000 };
}
/** Clients que Bingoo peut encore livrer et payer, paiements déjà ouverts compris. Une demande groupée ne se compte jamais deux fois : la place se prend en base (reserver_achat). */
export async function placesOuvertes(wsId?: string) {
  const { iaDisponible } = await import("./core.ts"), { delaiMinutes, peutVendre, placesRestantes } = await import("./capacite.mjs"), e = await etatCapacite(wsId), hors = { ...e, attente: e.attente - e.paiements, paiements: 0 }, ia = await iaDisponible(wsId ?? null);
  const places = ia ? placesRestantes(hors) : 0, v = peutVendre({ ...hors, attente: hors.attente + places, paiements: places });
  return { places, etat: e, minutes: delaiMinutes(e.attente, e.max), detail: `ce qui bloque : ${ia ? v.raison ?? "rien" : "IA indisponible"} ; ${places} place(s) ; ${e.attente} projet(s) déjà promis ; budget du jour ${e.budget.plafond.toFixed(2)} € dont ${e.depense.toFixed(2)} € dépensés, plafond global ${e.budget.global ?? "non fixé"} ; Anthropic ${e.solde == null ? "non déclaré" : e.solde.toFixed(2) + " €"} ; HeyGen ${e.avatar == null ? "non lu" : e.avatar === Infinity ? "recharge automatique" : e.avatar.toFixed(2) + " $"} ; stockage ${e.stockage ? `${Math.round(e.stockage.pris)} Mo sur ${e.stockage.max}` : "non lu"} ; ${e.cout.toFixed(2)} € retenus par client` };
}
/** Réserve la place avant d'ouvrir le paiement (30 minutes), sinon inscrit gratuitement sur la liste d'attente et rend le rang. */
export async function reserverPlace(wsId: string, email: string) {
  const p = await placesOuvertes(wsId), { data, error } = await admin.rpc("reserver_achat", { p_ws: wsId, p_places: p.places, p_email: email }); if (error) throw error;
  return { ...p, ok: !!(data as any)?.ok, rang: Number((data as any)?.rang ?? 0) };
}

/** Un nouveau passage, dans sa propre tâche (la minute planifiée reste le secours). */
export async function relancerTour() {
  const { data } = await admin.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle();
  if (!data?.value) return;
  await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/r/build-v1-tour`, { method: "POST", headers: { "x-cron-key": String(data.value), "content-type": "application/json" }, body: '{"suite":1}', signal: AbortSignal.timeout(8000) }).then((x) => x.body?.cancel(), () => null);
}

async function tours(jobId: string, wsId: string) {
  const debut = Date.now();
  const { data: j0 } = await admin.from("build_v1_jobs").select("import_id, dossier_id, messages, app_id, plan").eq("id", jobId).single();
  const modif = !!(j0 as any)?.plan?.modification, systeme = modif ? await consigneModification() : await consigne(wsId);
  const importId = (j0?.import_id as string | null) ?? null;
  // Le membre peut remplacer sa conception par sa propre offre : ne pas imposer l'ancienne structure.
  const standard = !importId && j0?.dossier_id && String(j0?.messages?.[0]?.content ?? "").startsWith("Ouvre le dossier ") && !String(j0?.messages?.[0]?.content ?? "").includes("L'OFFRE DU MEMBRE");
  const { data: dossier } = standard ? await admin.from("dossiers_projet").select("brouillon").eq("id", j0!.dossier_id).eq("workspace_id", wsId).maybeSingle() : { data: null };
  const plan = dossier?.brouillon?.conception?.source === "ia" && !dossier?.brouillon?.offre ? dossier.brouillon.conception : null;
  const tools = outils(!!importId);
  let relances = 0;
  for (;;) {
    const { data: job } = await admin.from("build_v1_jobs").select("statut, messages, tours, app_id, journal").eq("id", jobId).single();
    if (!job || job.statut !== "en_cours") return { fini: true };
    let messages = (job.messages ?? []) as Msg[];
    const journal = (job.journal ?? []) as unknown[];
    let appId = job.app_id as string | null;
    if (job.tours >= TOURS_MAX) {
      await admin.from("build_v1_jobs").update({ statut: "erreur", erreur: "La construction a demandé plus d'étapes que prévu. Relance-la : elle reprend là où elle en est.", verrou: null, maj: new Date().toISOString() }).eq("id", jobId);
      return { fini: true };
    }
    const dernier = messages[messages.length - 1];
    // Reprise après une coupure pendant l'exécution des outils : les outils du dernier tour sont rejoués
    const aRejouer = dernier?.role === "assistant" && Array.isArray(dernier.content) && dernier.content.some((x: Record<string, unknown>) => x.type === "tool_use");
    let reponse: { content: Record<string, unknown>[]; stop_reason: string } | null = null;
    if (!aRejouer) {
      try {
        reponse = await iaMessages({ system: [{ type: "text", text: systeme, cache_control: { type: "ephemeral" } }], tools, messages: alleger(messages), max_tokens: 14000 }, debut + ECHEANCE_MS);
      } catch (e) {
        const msg = (e as Error)?.message ?? String(e);
        // Une panne de facturation ou de quota ne doit pas marteler le fournisseur chaque minute.
        // On garde la conversation et l'app intactes ; aucune nouvelle construction n'est créée.
        const { estPauseIA, MSG_PLAFOND_IA } = await import("./plafond-ia.mjs");
        // Plafond du projet : attendre n'y changerait rien. On s'arrête net, avec ce qui est déjà écrit.
        if (msg === MSG_PLAFOND_PROJET) {
          await admin.from("build_v1_jobs").update({ statut: "erreur", erreur: "Construction arrêtée : l'étape suivante aurait dépassé le budget de ce projet. Ce qui est écrit est gardé.", verrou: null, maj: new Date().toISOString() }).eq("id", jobId).eq("statut", "en_cours");
          return { fini: true };
        }
        const creditBloque = (e instanceof HttpError && e.status === 402) || estPauseIA(msg);
        const delai = creditBloque ? 30 * 60_000 : 5 * 60_000;
        const erreur = msg === MSG_PLAFOND_IA ? "Construction en pause : le budget IA du jour de Bingoo est atteint. Ton projet est conservé et reprend tout seul." : creditBloque ? "Construction en pause : le crédit ou le quota IA est indisponible. Ton projet est conservé." : "Construction en pause temporaire : Bingoo réessaiera automatiquement.";
        await admin.from("build_v1_jobs").update({ verrou: new Date(Date.now() + delai).toISOString(), erreur, maj: new Date().toISOString() }).eq("id", jobId).eq("statut", "en_cours");
        return { pause: erreur };
      }
      // Les blocs de réflexion signés ne se renvoient pas dans une conversation allégée (l'API les refuse) : on ne garde que texte et outils
      // Rien d'entier avant l'échéance (ou outil tronqué) : on redemande plus court, un nombre limité de fois, au lieu de tourner sans fin
      const r = reponse as any;
      if ((r?.coupe || r?.stop_reason === "max_tokens") && !(r.content ?? []).some((b: Record<string, unknown>) => b.type === "tool_use")) {
        const coupes = journal.filter((x) => (x as Record<string, unknown>)?.coupe).length + 1;
        const trop = coupes >= COUPES_MAX;
        const { data: frais } = await admin.from("build_v1_jobs").select("journal").eq("id", jobId).single();
        await admin.from("build_v1_jobs").update({ messages: [...messages, { role: "user", content: "Ta réponse était trop longue : elle a été coupée et rien n'a été enregistré. Fais une seule action maintenant, avec un code plus court (un seul écran, sans commentaire)." }],
          journal: [...((frais?.journal ?? journal) as unknown[]), { t: Date.now(), coupe: true }].slice(-200), tours: job.tours + 1, verrou: null, maj: new Date().toISOString(),
          ...(trop ? { statut: "erreur", erreur: "Un écran est trop long à écrire d'un seul coup. Bingoo reprend la construction." } : {}) }).eq("id", jobId).eq("statut", "en_cours");
        return trop ? { fini: true } : { suite: true };
      }
      const contenu = (reponse!.content ?? []).filter((b: Record<string, unknown>) => b.type !== "thinking" && b.type !== "redacted_thinking");
      messages = [...messages, { role: "assistant", content: contenu.length ? contenu : [{ type: "text", text: "…" }] }];
      await admin.from("build_v1_jobs").update({ messages, tours: job.tours + 1, erreur: null, verrou: new Date(Date.now() + VERROU_MS).toISOString(), maj: new Date().toISOString() }).eq("id", jobId);
    }
    const contenu = (messages[messages.length - 1].content ?? []) as Record<string, unknown>[];
    const appels = contenu.filter((x) => x.type === "tool_use");
    if (!appels.length) {
      // L'IA a fini de parler : le SaaS est-il en ligne ?
      const { data: app } = appId ? await admin.from("saas_apps").select("statut, attente_validation, spec").eq("id", appId).eq("workspace_id", wsId).maybeSingle() : { data: null };
      // Modification : finie seulement si quelque chose a vraiment changé. Un refus expliqué s'arrête là, sans reprise payante.
      if (modif) {
        const change = journal.some((x: any) => x?.ok && ["ecrire_ecran", "modifier_saas"].includes(x.outil)), dit = contenu.filter((x) => x.type === "text").map((x) => String(x.text ?? "")).join("\n").replace(/\*\*/g, "").trim().slice(0, 1200);
        await admin.from("build_v1_jobs").update({ statut: change ? "fini" : "arrete", etape: change ? "Modification faite : Bingoo rejoue les parcours" : "Aucun changement", erreur: change ? null : dit || "Bingoo n'a rien changé. Reformule ta demande avec le nom de l'écran.", journal: [...journal, { t: Date.now(), fin: dit }], verrou: null, maj: new Date().toISOString() }).eq("id", jobId).eq("statut", "en_cours");
        return { fini: true };
      }
      if (app?.statut === "pret" && plan) {
        const audit = auditStructure(plan, app.spec);
        if (audit.disponible && !audit.ok) {
          const deja = journal.some((x) => (x as Record<string, unknown>)?.controle_qualite === "reprise");
          if (deja) {
            await admin.from("build_v1_jobs").update({ statut: "erreur", etape: "Conception incomplète", erreur: `Bingoo n'a pas fini tout ce que ta conception prévoit (${audit.manquants.length} élément${audit.manquants.length > 1 ? "s" : ""}). Relance la construction : elle reprend où elle s'est arrêtée.`, journal: [...journal, { t: Date.now(), manquants: audit.manquants.join(" ; ").slice(0, 800) }], verrou: null, maj: new Date().toISOString() }).eq("id", jobId);
            return { fini: true };
          }
          messages.push({ role: "user", content: "Contrôle de livraison : il manque des éléments du dossier. Corrige seulement ces éléments avec modifier_saas ou ecrire_ecran, sans recréer le SaaS : " + audit.manquants.join(" ; ") });
          await admin.from("build_v1_jobs").update({ messages, journal: [...journal, { t: Date.now(), controle_qualite: "reprise" }], etape: "Correction de la conformité", maj: new Date().toISOString() }).eq("id", jobId);
          continue;
        }
      }
      if (app?.statut === "pret" || relances >= 2) {
        const texte = contenu.filter((x) => x.type === "text").map((x) => String(x.text ?? "")).join("\n").trim();
        await admin.from("build_v1_jobs").update({ statut: app?.statut === "pret" ? "fini" : "erreur", etape: app?.statut === "pret" ? ((app as any).attente_validation ? "Construit : à vérifier puis publier" : "En ligne") : "Arrêtée", erreur: app?.statut === "pret" ? null : (texte.slice(0, 400) || "La construction s'est arrêtée avant la mise en ligne."), journal: [...journal, { t: Date.now(), fin: texte.slice(0, 800) }], verrou: null, maj: new Date().toISOString() }).eq("id", jobId);
        return { fini: true };
      }
      relances++;
      messages = [...messages, { role: "user", content: "Le SaaS n'est pas encore en ligne. Continue : écris les écrans et pages publiques qui manquent avec ecrire_ecran (voir_saas pour savoir lesquels)." }];
      await admin.from("build_v1_jobs").update({ messages, maj: new Date().toISOString() }).eq("id", jobId);
    } else {
      const resultats: Record<string, unknown>[] = [];
      for (const a of appels) {
        const nom = String(a.name), input = (a.input ?? {}) as Record<string, unknown>;
        await admin.from("build_v1_jobs").update({ etape: etapeDe(nom, input), maj: new Date().toISOString() }).eq("id", jobId);
        let sortie: unknown, erreur = false;
        try {
          if (nom === "lire_fichier_import" && importId) {
            const { sourcesImport } = await import("./import-zip.ts");
            const f = (await sourcesImport(wsId, importId)).find((x) => x.chemin === String(input.chemin ?? ""));
            if (!f) throw new Error("Fichier introuvable : reprends un chemin exact de la liste.");
            sortie = { chemin: f.chemin, contenu: f.contenu.slice(0, 40000) };
          } else {
            if (!OUTILS_BUILD.includes(nom)) throw new Error("Outil non disponible pendant une construction Bingoo Build.");
            // Une modification ne touche que le SaaS demandé, même si l'IA en vise un autre
            if (modif) { if (nom === "creer_saas") throw new Error("Le SaaS existe déjà : modifie-le avec ecrire_ecran ou modifier_saas."); if (["ecrire_ecran", "modifier_saas", "voir_saas"].includes(nom)) input.app_id = appId; }
            // Reprise sans doublon : un SaaS déjà créé par cette construction n'est jamais recréé (un 2e SaaS coûtait un hébergement et des jetons)
            if (nom === "creer_saas" && appId) {
              const { data: deja } = await admin.from("saas_apps").select("statut").eq("id", appId).maybeSingle();
              // SaaS laissé vide par une panne (crédit IA, coupure) : il est remplacé par le nouveau, pas dupliqué ni compté deux fois
              if (deja?.statut === "erreur") await admin.from("saas_apps").update({ statut: "remplace", public: false }).eq("id", appId).eq("statut", "erreur");
              if (deja && deja.statut !== "erreur") throw new Error(`Le SaaS est déjà créé (app_id ${appId}) : ne le recrée pas. Écris les écrans qui manquent avec ecrire_ecran (voir_saas pour la liste), ou change sa structure avec modifier_saas.`);
            }
            if (nom === "creer_saas" && plan) {
              input.dossier_id = j0!.dossier_id;
              const audit = auditStructure(plan, specCreation(input), false);
              if (audit.disponible && !audit.ok) throw new Error("Conception incomplète : reprends les identifiants et les données du dossier avant de créer. " + audit.manquants.join(" ; "));
            }
            if (nom === "creer_saas" && importId) input.importe = true;
            sortie = await appelerConstruire(wsId, nom, input);
          }
        } catch (e) { sortie = { erreur: (e as Error)?.message ?? String(e) }; erreur = true; }
        // deno-lint-ignore no-explicit-any
        const s = sortie as any;
        if (nom === "creer_saas" && !erreur && (s?.app_id || s?.id)) appId = String(s.app_id ?? s.id);
        journal.push({ t: Date.now(), outil: nom, ecran: input.ecran_id ?? null, ok: !erreur });
        resultats.push({ type: "tool_result", tool_use_id: a.id, content: JSON.stringify(sortie ?? null).slice(0, 20000), ...(erreur ? { is_error: true } : {}) });
      }
      messages = [...messages, { role: "user", content: resultats }];
      await admin.from("build_v1_jobs").update({ messages, app_id: appId, journal: journal.slice(-200), verrou: new Date(Date.now() + VERROU_MS).toISOString(), maj: new Date().toISOString() }).eq("id", jobId);
    }
    if (Date.now() - debut > BUDGET_MS) {
      await admin.from("build_v1_jobs").update({ verrou: null }).eq("id", jobId);
      return { suite: true };
    }
  }
}
