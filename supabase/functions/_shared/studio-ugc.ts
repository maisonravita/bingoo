// Bingoo Studio — vidéos UGC (Premium : 3 par mois). Une vidéo UGC = un script écrit par Bingoo pour le SaaS du membre
// (accroche, plans, texte à dire, plan de tournage), à tourner soi-même ; ou rendu par un avatar (HeyGen) quand la clé
// du service est branchée. Le rendu avatar d'un script ne compte pas une 2e fois.
import { admin, askJson } from "./core.ts";
// @ts-ignore module JS partagé
import { metierVise, presentateurPour } from "./cibles-metier.mjs";
import { aiCtx } from "./ai-ctx.ts";
import { HttpError } from "./http.ts";

const debutMois = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString(); };

/** Vidéos accordées à un seul espace pour un seul mois (app_secrets « ugc_bonus » : « espace:nombre:2026-12 »). Vide pour tous les autres. */
export const bonusUgc = (regle: string, wsId: string, mois = debutMois().slice(0, 7)) => { const [e, n, m] = regle.split(":"); return e === wsId && m === mois ? Math.min(3, Math.max(0, Number(n) || 0)) : 0; };
/** 3 vidéos par mois (Jean, 24 déc. 2026) ; les abonnés d'avant l'ouverture (app_secrets « ugc_anciens ») et l'ancienne offre Build gardent leurs 4. */
async function plafondUgc(wsId: string) {
  const [{ data: w, error }, { data: a, error: e2 }] = await Promise.all([admin.from("workspaces").select("plan").eq("id", wsId).maybeSingle(), admin.from("app_secrets").select("value").eq("name", "ugc_anciens").maybeSingle()]);
  if (error || e2) throw new HttpError(503, "Studio indisponible un instant, réessaie.");
  return (w?.plan === "bingoo_build" || String(a?.value ?? "").includes(wsId) ? 4 : 3) + bonusUgc(await secret("ugc_bonus"), wsId);
}
async function secret(nom: string) {
  const { data } = await admin.from("app_secrets").select("value").eq("name", nom).maybeSingle();
  return (data?.value as string | undefined) ?? "";
}

export async function listerUgc(wsId: string) {
  const [{ data }, max, { count }, cle, { data: w }] = await Promise.all([
    admin.from("ugc_videos").select("id, statut, script, video_url, montage_url, montage_erreur, controle, reprises, erreur, cree, maj").eq("workspace_id", wsId).order("cree", { ascending: false }).limit(30),
    plafondUgc(wsId),
    admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).gte("cree", debutMois()),
    secret("heygen_api_key"),
    admin.from("workspaces").select("profile").eq("id", wsId).maybeSingle(),
  ]);
  // Les messages du plan d'acquisition validé : chacun devient un angle de vidéo à tester
  const g = (w as any)?.profile?.onboarding_v1?.growth;
  const messages = g?.valide && Array.isArray(g.messages) ? g.messages.slice(0, 3).map((m: any) => ({ id: String(m.id ?? ""), angle: String(m.angle ?? ""), texte: String(m.texte ?? "") })) : [];
  // Les vidéos de lancement se font seules : l'écran disait « Pas encore de vidéo, écris ton premier script » pendant ce temps (26 déc. 2026)
  const auto = (w as any)?.profile?.onboarding_v1?.auto ?? {}, en_preparation = ["attente", "analyse", "construction", "videos"].includes(auto.etat) ? ((auto.videos ?? []).length ? "videos" : "verification") : auto.etat === "rendus" ? "videos" : null;
  return { videos: data ?? [], ce_mois: count ?? 0, en_preparation, max, avatar_dispo: !!cle, messages_growth: messages };
}

// deno-lint-ignore no-explicit-any
export async function ecrireScript(ws: any, b: any) {
  // refaire : une vidéo retenue par le contrôle qualité est réécrite sur la même ligne (elle ne compte pas une 2e fois)
  const refaire = b.refaire ?? null, { count } = await admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).gte("cree", debutMois());
  const max = await plafondUgc(ws.id);
  if (!refaire && (count ?? 0) >= max) throw new HttpError(402, `Tu as utilisé tes ${max} vidéos UGC du mois. Elles reviennent le 1er du mois prochain.`);
  const d = ws.profile?.onboarding_v1 ?? {};
  const c = d.conception ?? {};
  const { projetActif } = await import("./projet-actif.mjs");
  const { app } = await projetActif(admin, ws.id, d);
  const construit = app?.statut === "pret" ? app.spec : null;
  const { contexteProjet, resumeContexte } = await import("./contexte-projet.ts");
  const memoire = await contexteProjet(ws.id).then(resumeContexte, () => "");
  // Un message du plan d'acquisition validé (message_id) devient l'angle : la vidéo sert à tester ce message
  const g = d.growth;
  const msg = g?.valide && Array.isArray(g.messages) ? g.messages.find((m: any) => m?.id === b.message_id) : null;
  const angle = msg ? `Tester le message « ${String(msg.angle)} » du plan d'acquisition : ${String(msg.texte)}`.slice(0, 300) : typeof b.angle === "string" ? b.angle.trim().slice(0, 300) : "";
  // Les pubs qui tournent depuis longtemps pour le SaaS d'origine : leurs angles, jamais leurs phrases
  let pubs: string[] = [];
  const dom = String(d.inspiration?.domaine ?? "").toLowerCase();
  if (dom) {
    const { data: s } = await admin.from("saas").select("id").eq("domaine", dom).maybeSingle();
    if (s?.id) {
      const { data: p } = await admin.from("saas_pubs").select("body, titre, started, stopped").eq("saas_id", s.id).order("started", { ascending: true }).limit(6);
      pubs = (p ?? []).map((x) => `${x.titre ?? ""} ${x.body ?? ""}`.replace(/\s+/g, " ").trim().slice(0, 300)).filter(Boolean);
    }
  }
  const { data: deja } = await admin.from("ugc_videos").select("id, script").eq("workspace_id", ws.id).order("cree", { ascending: false }).limit(6);
  // deno-lint-ignore no-explicit-any
  const faites = (deja ?? []).filter((x) => x.id !== refaire?.id).map((x) => x.script as any), memes = faites.filter((x) => !app?.id || x?.projet_app_id === app.id);
  const accroches = faites.map((x) => x?.accroche).filter(Boolean);
  // Les gestes que le robot a vraiment faits dans ce SaaS, avec leur résultat à l'écran : le script en raconte un, le montage le refait
  const { rangerDemos, decrireDemo, relierScript, defautsScript } = await import("./script-ugc.mjs");
  const { data: rel } = construit ? await admin.from("saas_apps").select("demos").eq("id", app.id).maybeSingle() : { data: null };
  const demos = rangerDemos((rel?.demos as any)?.liste);
  const nom = String(d.projectName || c.nom || "le SaaS");
  // Ce que le SaaS fait vraiment (écrans, données, formules) : le script montre des actions réelles, pas des promesses
  const ecrans = (construit?.ecrans ?? []).filter((e: Record<string,unknown>) => !!e.code).map((e: Record<string, unknown>) => `${e.titre} (${e.but})`).join(" ; ");
  // Une vidéo ne montre et ne promet que ce que le SaaS fait, preuve à l'appui (Déclic, 24 déc. 2026 : trois vidéos vendaient une acceptation en ligne absente)
  const { fonctionsProuvees, phrasesFausses } = await import("./parcours.mjs"), vraies = construit ? fonctionsProuvees(construit) as string[] : [];
  const ameliorations = (c.ameliorations ?? []).filter((x: unknown) => !construit || !phrasesFausses(construit, x).length).join(" ; ");
  const ecrire = (refus = "") => (aiCtx.run({ ws: ws.id, feature: "studio/ugc", live: true }, () => askJson<Record<string, unknown>>(`Tu es un stratège UGC qui a produit des centaines de vidéos TikTok, Reels et Shorts rentables pour des SaaS. Tu écris le script d'une vidéo verticale de 15 à 20 secondes, JAMAIS plus, pour « ${nom} », un SaaS vendu en France.

MÉTHODE (à suivre dans cet ordre, sans la citer dans le script)
1. Choisis UN client précis dans la clientèle ci-dessous et UN problème concret qu'il vit chaque semaine, avec ce qu'il lui coûte (argent perdu, temps, image). Jamais de problème vague.
2. ACCROCHE, dite en 2 secondes, 9 mots au plus, sans virgule d'introduction. Elle montre une perte, une erreur ou une tension que la cible reconnaît tout de suite. Formats : question qui pique, « arrête de… », avant/après, idée reçue renversée. Jamais « POV », jamais de bonjour, jamais le nom du logiciel.
3. Dis la conséquence en UNE phrase courte.
4. DÉMONSTRATION : ${demos.length ? "raconte un ou deux gestes de la liste DÉMONSTRATIONS, exactement comme ils se passent : ce qu'on touche (avec le mot du bouton), puis ce qui change à l'écran. Rien d'autre : l'image montrera ce geste pendant que la voix le dit. 60 à 110 caractères par démonstration." : `montre ${nom} en action avec un écran RÉEL du produit : UN geste précis, UN résultat visible.`} Pas d'adjectifs creux (« révolutionnaire », « incroyable », « facile »).
5. Une raison d'essayer maintenant (le prix d'entrée, « ton client n'a pas de compte à créer »…) seulement si elle tient en quelques mots.
6. APPEL À L'ACTION : un verbe, le nom ${nom}, et « lien en bio ».
Ton : quelqu'un qui parle à un ami, phrases courtes, rythme oral, ${/particulier|grand public|b2c/i.test(String(c.clientele ?? "")) ? "tutoiement" : "tutoiement sauf si la cible est très formelle"}. Le présentateur est généré par IA : il présente ${nom} au spectateur (« tu ouvres », « ton client accepte ») et ne se fait JAMAIS passer pour un client, un utilisateur ou un professionnel du métier (pas de « je », « moi », « mon »), et ne cite aucun client, prénom ou histoire vécue inventés. Aucune promesse de revenus, aucun chiffre inventé présenté comme un fait sur ${nom}, aucun nom de concurrent.

LE PRODUIT
- Ce que c'est : ${c.concept ?? d.idea ?? ""}
- Clientèle : ${c.clientele ?? d.clientele ?? ""}
- Qui paie : ${c.qui_paie ?? ""}
- Écrans réels : ${ecrans || "aucun écran confirmé ; ne prétends pas montrer une fonction déjà construite"}
${vraies.length ? `- FONCTIONS PROUVÉES, les seules que tu peux dire ou montrer : ${vraies.join(" ; ")}
` : ""}${demos.length ? `- DÉMONSTRATIONS relevées dans le vrai logiciel (les noms affichés sont des exemples : ne les dis jamais) :\n${demos.map((x: any) => "  " + decrireDemo(x)).join("\n")}
` : ""}- Ce qu'il fait mieux que l'existant : ${ameliorations || "non précisé"}
- Formules : ${(c.formules ?? []).map((f: Record<string, unknown>) => `${f.nom} ${f.prix} €/mois`).join(", ")}
${d.offre ? `- L'offre du membre, avec ses mots (PRIORITAIRE sur tout le reste) : ${String(d.offre).slice(0, 1200)}
` : ""}${angle ? `- Angle imposé par le membre : ${angle}
` : ""}${memoire ? `\n${memoire}\n` : ""}${pubs.length ? `\nPUBS OBSERVÉES DANS CE MARCHÉ (leur rentabilité n'est pas vérifiée) — reprends leurs ANGLES et leurs leviers, jamais leurs phrases ni leurs marques : ${pubs.join(" | ")}\n` : ""}${accroches.length ? `\nVidéos déjà faites (prends un AUTRE problème, un AUTRE argument et une AUTRE démonstration) :\n${faites.map((x) => `- ${x?.accroche} — ${x?.angle ?? ""}`).join("\n")}\n` : ""}
Rends un objet JSON :
- titre : 4 à 7 mots pour retrouver la vidéo
- angle : l'angle en une phrase
- accroche : la phrase des 2 premières secondes, identique au a_dire du premier plan (9 mots au plus), qui arrête le défilement
- plans : 3 à 5 objets { temps (ex. "0-2 s"), a_dire (texte exact à dire), demo (le numéro de la démonstration racontée par ce plan, sinon null), a_montrer (ce qu'on voit : visage, ou écran et geste) }. Le premier plan (l'accroche) et le dernier (l'appel à l'action) montrent le présentateur : demo null${demos.length ? " ; au moins un plan au milieu cite une démonstration" : ""}
- texte_complet : tout le texte parlé, d'un seul tenant (sert aussi à l'avatar) : 45 à 55 mots et 320 caractères au maximum, pour 15 à 20 secondes à l'oral (c'est la somme des a_dire)
- legende : la légende de la publication (2 phrases + appel à l'action)
- hashtags : 5 hashtags en français
- tournage : { lieu, cadrage, lumiere, materiel } en mots simples (un téléphone suffit)
- appel_action : la dernière phrase dite${refus}`, { maxTokens: 7000, fort: true }))).catch((e) => {
    // Pause du service : un message propre au Studio, et rien n'est décompté (la vidéo n'est enregistrée qu'une fois écrite)
    if ((e as { status?: number })?.status === 503) throw new HttpError(503, "Bingoo est en pause quelques instants : réessaie dans quelques minutes. Rien n'a été décompté de tes vidéos du mois.");
    throw e;
  });
  // Contrôlé avant de payer le rendu : promesses, faux témoignage, accroche, démonstration racontée telle quelle, angle neuf. Deux corrections au plus.
  const defauts = (x: any): string[] => [...(construit ? (phrasesFausses(construit, [x?.accroche, x?.texte_complet, x?.legende].filter(Boolean).join(" ")) as string[]).map((f) => `le produit ne fait pas ça : « ${f} »`) : []), ...defautsScript(x, { nom, demos, deja: memes, formules: c.formules ?? [] })];
  let script: any = null, manques: string[] = refaire?.defauts ?? [];
  for (let k = 0; k < 3; k++) {
    script = relierScript(await ecrire(manques.length ? `\n\nTa version précédente a été refusée :\n- ${manques.join("\n- ")}${script ? `\nVersion refusée : ${script.texte_complet}` : ""}\nCorrige chaque point et rends l'objet JSON complet.` : ""), demos);
    manques = defauts(script); if (!manques.length) break; console.warn("script ugc refusé :", manques.join(" | "));
  }
  if (manques.length) throw new HttpError(502, "Le script n'était pas au niveau : il n'a pas été gardé. Réessaie.");
  if (!script?.texte_complet || !Array.isArray(script?.plans)) throw new HttpError(502, "Le script n'a pas pu être écrit. Réessaie.");
  // Le présentateur du projet est figé avec la vidéo : un nouvel essai, même des jours plus tard, reprend le même
  const { lirePresentateurServeur, presentateurProjet, tenueMetier } = await import("./presentateur.mjs"), metier = metierVise(c.clientele, d.idea, c.concept, d.inspiration?.pour_qui);
  const { data: dossier } = app?.id ? await admin.from("dossiers_projet").select("reference, brouillon").eq("workspace_id", ws.id).eq("app_id", app.id).order("maj", { ascending: false }).limit(1).maybeSingle() : { data: null };
  const { data: frais } = await admin.from("workspaces").select("profile").eq("id", ws.id).maybeSingle();
  const presentateur = b.presentateur?.id?.startsWith?.("tenue:") ? b.presentateur : "presentateur" in b ? lirePresentateurServeur(b.presentateur) : presentateurProjet((frais as any)?.profile ?? ws.profile, dossier as any)
    // Le membre a laissé Bingoo choisir : quelqu'un du métier, dans sa tenue et son décor, le même dans ses trois vidéos
    ?? (metier ? tenueMetier(await secret(`ugc_tenue_${metier.id}`), metier) : null) ?? presentateurPour((await listerAvatars().catch(() => ({ avatars: [] }))).avatars, metier);
  const { tenirDuree } = await import("./duree-ugc.mjs");
  const scriptLie = { ...tenirDuree(script), projet_app_id: construit ? app.id : null, presentateur };
  const { data, error } = await (refaire ? admin.from("ugc_videos").update({ script: { ...scriptLie, presentateur: refaire.presentateur ?? presentateur }, statut: "script", video_url: null, montage_url: null, montage_erreur: null, controle: null, erreur: null, fournisseur_id: null, maj: new Date().toISOString() }).eq("id", refaire.id).eq("workspace_id", ws.id) : admin.from("ugc_videos").insert({ workspace_id: ws.id, script: scriptLie })).select("id, statut, script, cree").single();
  if (error) throw new HttpError(500, error.message);
  return { video: data };
}

/** Avant la première vidéo d'un SaaS : le présentateur de son métier est créé s'il manque (environ 1 $, une seule fois pour tous les membres), puis réutilisé.
 *  Rend true tant que sa création est en cours. Tout refus ou solde trop juste laisse le présentateur de la bibliothèque : une vidéo n'attend jamais pour une tenue.
 *  Interrupteur : app_secrets « ugc_tenues_auto » = 1 (coupé par défaut). */
export async function preparerPresentateur(ws: any, app: any): Promise<boolean> {
  const { presentateurProjet, promptTenue, TENUES } = await import("./presentateur.mjs"), d = ws.profile?.onboarding_v1 ?? {}, c = d.conception ?? {}, metier = metierVise(c.clientele, d.idea, c.concept, d.inspiration?.pour_qui);
  if (!metier || !promptTenue(metier.id)) return false;
  const { data: dossier } = await admin.from("dossiers_projet").select("reference, brouillon").eq("workspace_id", ws.id).eq("app_id", app.id).order("maj", { ascending: false }).limit(1).maybeSingle();
  if (presentateurProjet(ws.profile, dossier as any)) return false; // le membre a choisi le sien
  const name = `ugc_tenue_${metier.id}`, cle = await secret("heygen_api_key"), h = { "X-Api-Key": cle, "content-type": "application/json" }, ecrire = (v: unknown) => admin.from("app_secrets").update({ value: JSON.stringify(v) }).eq("name", name);
  const deja = await secret(name);
  if (deja) {
    let t: any = null; try { t = JSON.parse(deja); } catch { return false; } if (t?.etat !== "en_cours") return false;
    const age = Date.now() - Date.parse(t.at), l = t.id ? await fetch(`https://api.heygen.com/v3/avatars/looks/${t.id}`, { headers: h }).then((x) => x.json()).catch(() => null) : null, st = l?.data?.status;
    if (st === "completed") { await ecrire({ ...t, etat: "pret" }); return false; }
    if (st === "failed" || age > 15 * 60e3) { await ecrire({ ...t, etat: "echec" }); return false; }
    return true;
  }
  if (!cle || (await secret("ugc_tenues_auto")) !== "1") return false;
  const { VIDEOS_CLIENT_USD } = await import("./acces-build.mjs"), solde = await soldeAvatar(); if (solde == null || solde < VIDEOS_CLIENT_USD + 1) return false; // les vidéos du membre passent avant
  { const { gardeDepense } = await import("./core.ts"); await gardeDepense(true); }
  // La ligne est prise avant de payer : deux membres du même métier au même instant n'en créent qu'un
  const { error } = await admin.from("app_secrets").insert({ name, value: JSON.stringify({ etat: "en_cours", at: new Date().toISOString() }) }); if (error) return true;
  const r = await fetch("https://api.heygen.com/v3/avatars", { method: "POST", headers: { ...h, "Idempotency-Key": `bingoo-tenue-${metier.id}` }, body: JSON.stringify({ type: "prompt", name: `Bingoo ${TENUES[metier.id][0]} (${metier.id})`, prompt: promptTenue(metier.id), aspect_ratio: "9:16" }) }).catch(() => null), j = await r?.json().catch(() => null);
  const id = j?.data?.avatar_item?.id ?? j?.data?.look_id ?? j?.data?.id; if (!r?.ok || !id) { console.warn("présentateur refusé :", r?.status, JSON.stringify(j).slice(0, 200)); await ecrire({ etat: "echec", at: new Date().toISOString() }); return false; }
  await ecrire({ etat: "en_cours", id, at: new Date().toISOString() });
  await admin.from("ai_usage").insert({ workspace_id: ws.id, feature: "studio/presentateur", model: "heygen", input_tokens: 0, output_tokens: 0, searches: 0, cost_eur: 0.94 }).then(() => null, () => null);
  return true;
}

// Rendu par avatar (HeyGen) : vidéo verticale, voix française
export async function rendreAvatar(wsId: string, id: string, choix: string | null = null) {
  const cle = await secret("heygen_api_key");
  if (!cle) throw new HttpError(503, "La vidéo avec avatar arrive bientôt. En attendant, tourne ce script toi-même : il est prêt.");
  const { data: v } = await admin.from("ugc_videos").select("id, statut, script, cree").eq("id", id).eq("workspace_id", wsId).maybeSingle();
  if (!v) throw new HttpError(404, "Vidéo introuvable.");
  if (v.statut === "rendu_en_cours" || v.statut === "pret") return { statut: v.statut };
  // Sans choix explicite dans le Studio : le présentateur du projet, sinon celui de Bingoo
  choix ??= (v.script as any)?.presentateur?.id ?? null;
  { const { gardeDepense } = await import("./core.ts"); await gardeDepense(true); } // plafond de dépense du jour, avatars compris
  const h = { "X-Api-Key": cle, "content-type": "application/json", accept: "application/json" };
  // API v3 de HeyGen (les routes v2 sont retirées) : un « look » d'avatar en portrait et une voix française
  let avatar = await secret("heygen_avatar_id"), voix = await secret("heygen_voice_id"), genre = "", moteur = await secret("heygen_engine");
  if (!avatar || choix) {
    // Présentateur choisi (groupe) : ses tenues seulement, la première en portrait
    const groupe = choix?.startsWith("groupe:") ? choix.slice(7).replace(/[^a-z0-9]/gi, "") : "";
    const tenue = choix?.startsWith("tenue:") ? choix.slice(6).replace(/[^\w-]/g, "") : "";
    const r = await fetch(tenue ? `https://api.heygen.com/v3/avatars/looks/${tenue}` : `https://api.heygen.com/v3/avatars/looks?limit=50${groupe ? `&group_id=${groupe}` : ""}`, { headers: h }).then((x) => x.json()).catch(() => null);
    const looks = (tenue ? [r?.data].filter(Boolean) : r?.data ?? []).filter((x: Record<string, unknown>) => x.status === "completed");
    // Le même présentateur dans toutes les vidéos de ce SaaS, avec une tenue et un cadrage différents à chaque fois
    const { moteurDe, tenuePour } = await import("./presentateur.mjs"), projet = (v.script as any)?.projet_app_id;
    const { count: rang } = projet ? await admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).eq("script->>projet_app_id", projet).lt("cree", (v as any).cree) : { count: 0 };
    const look = (choix && looks.find((x: Record<string, unknown>) => x.id === choix)) || tenuePour(looks, groupe ? rang ?? 0 : 0);
    moteur = moteurDe(look);
    avatar = look?.id ?? ""; { const g = String((v.script as any)?.presentateur?.genre ?? look?.gender ?? ""); genre = /^(f|w)/i.test(g) ? "female" : g ? "male" : ""; }
  }
  if (!voix) {
    // Une voix française du même genre que l'avatar
    const r = await fetch("https://api.heygen.com/v3/voices?language=French&limit=50", { headers: h }).then((x) => x.json()).catch(() => null);
    const fr = (r?.data ?? []).filter((x: Record<string, unknown>) => /french/i.test(String(x.language ?? "")));
    const { voixPour } = await import("./presentateur.mjs"); voix = voixPour(fr, genre)?.voice_id ?? "";
  }
  if (!avatar || !voix) throw new HttpError(503, "Le service d'avatar n'a pas répondu. Réessaie dans un instant.");
  // 20 secondes au plus, même pour un script écrit avant cette règle ; le script raccourci est gardé, le montage suit ses plans
  const { tenirDuree, mentionIA } = await import("./duree-ugc.mjs"), tenu = tenirDuree(v.script), court = { ...tenu, legende: mentionIA(tenu?.legende) }; // la légende à publier dit que le présentateur est généré
  { const { error } = await admin.from("ugc_videos").update({ script: court }).eq("id", id); if (error) throw new HttpError(500, error.message); }
  const texte = String(court?.texte_complet ?? "");
  const corps = {
    type: "avatar", avatar_id: avatar, script: texte, voice_id: voix, aspect_ratio: "9:16", resolution: moteur ? "1080p" : "720p",
    ...(moteur ? { engine: { type: moteur } } : {}),
    title: String((v.script as Record<string, unknown>)?.titre ?? "UGC").slice(0, 80),
  }, envoyer = (x: Record<string, unknown>) => fetch("https://api.heygen.com/v3/videos", { method: "POST", headers: h, body: JSON.stringify(x) });
  // Voix plus vivante et un peu plus rapide, accent de France ; un réglage refusé par HeyGen ne bloque jamais la vidéo (rien n'est facturé sur un refus)
  let r = await envoyer({ ...corps, voice_settings: { speed: 1.06, locale: "fr-FR", engine_settings: { engine_type: "heygen_voice", expressiveness: 0.75 } } });
  if (r.status === 400 || r.status === 422) { console.warn("réglages de voix refusés :", (await r.clone().text()).slice(0, 200)); r = await envoyer(corps); }
  const j = await r.json().catch(() => ({}));
  const vid = j?.data?.video_id;
  if (!r.ok || !vid) {
    const msg = String(j?.error?.message ?? j?.message ?? `erreur ${r.status}`);
    // Solde du service vide : c'est à Bingoo de recharger, pas au membre ; le script reste tel quel (rien n'a échoué de son côté)
    if (/balance|insufficient|credit|payment|402/i.test(msg + r.status)) {
      await admin.from("ugc_videos").update({ erreur: msg.slice(0, 300), maj: new Date().toISOString() }).eq("id", id);
      { const jour = new Date().toISOString().slice(0, 10), { data: dit } = await admin.from("admin_alertes").select("id").gte("at", jour).like("texte", "HeyGen sans crédit%").limit(1);
        if (!dit?.length) await admin.from("admin_alertes").insert({ texte: "HeyGen sans crédit : les vidéos avec avatar des membres attendent. Elles repartent seules après la recharge." }).then(() => null, () => null); }
      await admin.from("activity").insert({ workspace_id: wsId, kind: "studio_avatar_solde", summary: "Vidéo avatar refusée : solde HeyGen de Bingoo vide" }).then(() => null, () => null);
      throw new HttpError(503, "La vidéo avec avatar est momentanément indisponible. Ton script reste prêt à tourner.");
    }
    // Trop de vidéos à la fois chez HeyGen (pic de ventes) : le script garde sa place et repart une minute plus tard
    const { avatarOccupe } = await import("./lecteur-pages.mjs"); if (avatarOccupe(`${r.status} ${msg}`)) { await admin.from("ugc_videos").update({ erreur: `429 ${msg}`.slice(0, 300), maj: new Date().toISOString() }).eq("id", id); throw new HttpError(503, "Beaucoup de vidéos sont en cours : la tienne attend son tour et part toute seule."); }
    await admin.from("ugc_videos").update({ statut: "erreur", erreur: msg.slice(0, 300), maj: new Date().toISOString() }).eq("id", id);
    throw new HttpError(502, "La vidéo avec avatar n'a pas pu démarrer. Réessaie plus tard.");
  }
  await admin.from("ugc_videos").update({ statut: "rendu_en_cours", fournisseur_id: vid, erreur: null, maj: new Date().toISOString() }).eq("id", id);
  // Prix par minute selon le moteur (platform.heygen.com/pricing, 24 déc. 2026 ; facturé 1,65 à 1,70 $ pour 600 caractères), 15 caractères par seconde. Moteur inconnu : le plus cher, jamais une sous-estimation.
  const minute = /avatar-6-turbo/.test(moteur) ? 3 : /avatar-6/.test(moteur) ? 6 : /avatar_?-?iii|avatar-3/i.test(moteur) ? 1 : /avatar_?-?iv|avatar-4/i.test(moteur) ? 4.83 : 7.2;
  await admin.from("ai_usage").insert({ workspace_id: wsId, feature: "studio/avatar", model: "heygen", input_tokens: 0, output_tokens: 0, searches: 0, cost_eur: Math.round((texte.length / 15 / 60) * minute * 0.94 * 1000) / 1000 }).then(() => null, () => null);
  return { statut: "rendu_en_cours" };
}

/** Solde HeyGen prépayé, en dollars ; sans limite si la recharge automatique y est activée ; null s'il n'est pas branché ou pas lisible. */
export async function soldeAvatar(): Promise<number | null> {
  const cle = await secret("heygen_api_key"); if (!cle) return null;
  const r = await fetch("https://api.heygen.com/v3/users/me", { headers: { "X-Api-Key": cle }, signal: AbortSignal.timeout(6000) }).then((x) => x.json()).catch(() => null);
  if (r?.data?.wallet?.auto_reload?.enabled === true) return Infinity;
  const n = r?.data?.wallet?.remaining_balance; return typeof n === "number" ? n : null;
}

// Les présentateurs proposés au membre : looks en portrait, prêts, avec leur image d'aperçu
let AVATARS: { liste: unknown[]; at: number } = { liste: [], at: 0 }; // une heure : la liste bouge peu
export async function listerAvatars() {
  const cle = await secret("heygen_api_key");
  if (!cle) return { avatars: [] };
  // Les présentateurs (groupes d'avatars) : 12, en alternant femmes et hommes ; la tenue en portrait est choisie au rendu
  if (AVATARS.liste.length && Date.now() - AVATARS.at < 3600e3) return { avatars: AVATARS.liste };
  const r = await fetch("https://api.heygen.com/v3/avatars?limit=50", { headers: { "X-Api-Key": cle } }).then((x) => x.json()).catch(() => null);
  const tous = (r?.data ?? []).filter((x: Record<string, unknown>) => x.preview_image_url && x.id).map((x: Record<string, unknown>) => ({ id: `groupe:${x.id}`, nom: String(x.name ?? "").split(/\s+/)[0], genre: /^(f|w)/i.test(String(x.gender ?? "")) ? "femme" : "homme", image: x.preview_image_url, video: typeof x.preview_video_url === "string" ? x.preview_video_url : null }));
  const f = tous.filter((x: { genre: string }) => x.genre === "femme"), h = tous.filter((x: { genre: string }) => x.genre === "homme");
  const avatars = [];
  for (let i = 0; avatars.length < 12 && (i < f.length || i < h.length); i++) { if (f[i]) avatars.push(f[i]); if (h[i] && avatars.length < 12) avatars.push(h[i]); }
  if (avatars.length) AVATARS = { liste: avatars, at: Date.now() };
  return { avatars };
}

/** Relève les rendus avatar terminés (appelé quand le membre ouvre le Studio). */
export async function suivreRendus(wsId: string) {
  const cle = await secret("heygen_api_key");
  if (!cle) return;
  const { data } = await admin.from("ugc_videos").select("id, fournisseur_id").eq("workspace_id", wsId).eq("statut", "rendu_en_cours").limit(5); let pretes = 0;
  for (const v of data ?? []) {
    const r = await fetch(`https://api.heygen.com/v3/videos/${encodeURIComponent(String(v.fournisseur_id))}`, { headers: { "X-Api-Key": cle } }).then((x) => x.json()).catch(() => null);
    const st = r?.data?.status;
    if (st === "completed" && r?.data?.video_url) {
      // Le lien HeyGen expire : la vidéo est copiée chez Bingoo (le lien HeyGen ne sert que si la copie échoue)
      let url = String(r.data.video_url);
      try {
        const f = await fetch(url);
        if (f.ok) {
          const chemin = `ugc/${wsId}/${v.id}.mp4`;
          const { error } = await admin.storage.from("apps").upload(chemin, await f.blob(), { contentType: "video/mp4", upsert: true });
          if (!error) url = admin.storage.from("apps").getPublicUrl(chemin).data.publicUrl;
        }
      } catch (e) { console.error("copie vidéo ugc", e); }
      await admin.from("ugc_videos").update({ statut: "pret", video_url: url, maj: new Date().toISOString() }).eq("id", v.id); pretes++;
    }
    else if (st === "failed") await admin.from("ugc_videos").update({ statut: "erreur", erreur: String(r?.data?.failure_message ?? "Rendu échoué").slice(0, 300), maj: new Date().toISOString() }).eq("id", v.id);
  }
  await refaireRetenues(wsId).catch((e) => console.error("reprise vidéo", (e as Error)?.message));
  // Le montage avec les vrais écrans part tout de suite : la tâche planifiée de GitHub peut attendre des heures (25 déc. 2026)
  if (pretes) { const { lancerTache } = await import("./robots.ts"); await lancerTache(admin, "ugc-montage.yml", 0).catch(() => null); }
}

/** Une vidéo dont le contrôle qualité refuse le script ou la voix est réécrite et refilmée une fois, sans que le membre ait rien à faire.
 *  Budget : une reprise par vidéo, deux par espace et par mois ; le plafond du jour s'applique aussi. */
async function refaireRetenues(wsId: string) {
  const { data } = await admin.from("ugc_videos").select("id, script, controle, reprises").eq("workspace_id", wsId).eq("statut", "pret").eq("reprises", 0).like("montage_erreur", "À refaire%").limit(3);
  for (const v of data ?? []) {
    const { count } = await admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).gt("reprises", 0).gte("maj", debutMois());
    if ((count ?? 0) >= 2) { await admin.from("ugc_videos").update({ montage_erreur: "Retenue par le contrôle qualité." }).eq("id", v.id); continue; }
    // Compté avant de payer, par un seul passage à la fois
    const { data: pris } = await admin.from("ugc_videos").update({ reprises: 1, maj: new Date().toISOString() }).eq("id", v.id).eq("reprises", 0).select("id"); if (!pris?.length) continue;
    try {
      const { data: ws } = await admin.from("workspaces").select("*").eq("id", wsId).single(), s = v.script as any, defauts = ((v.controle as any)?.defauts ?? []).map((d: any) => String(d.quoi)).slice(0, 8);
      await ecrireScript(ws, { angle: s?.angle, refaire: { id: v.id, defauts, presentateur: s?.presentateur ?? null } }); await rendreAvatar(wsId, String(v.id));
    } catch (e) { if ((e as any)?.status === 503) await admin.from("ugc_videos").update({ reprises: 0 }).eq("id", v.id).eq("statut", "pret"); throw e; }
  }
}
