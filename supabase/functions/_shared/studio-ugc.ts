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
    admin.from("ugc_videos").select("id, statut, script, video_url, montage_url, montage_erreur, erreur, cree, maj").eq("workspace_id", wsId).order("cree", { ascending: false }).limit(30),
    plafondUgc(wsId),
    admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).gte("cree", debutMois()),
    secret("heygen_api_key"),
    admin.from("workspaces").select("profile").eq("id", wsId).maybeSingle(),
  ]);
  // Les messages du plan d'acquisition validé : chacun devient un angle de vidéo à tester
  const g = (w as any)?.profile?.onboarding_v1?.growth;
  const messages = g?.valide && Array.isArray(g.messages) ? g.messages.slice(0, 3).map((m: any) => ({ id: String(m.id ?? ""), angle: String(m.angle ?? ""), texte: String(m.texte ?? "") })) : [];
  return { videos: data ?? [], ce_mois: count ?? 0, max, avatar_dispo: !!cle, messages_growth: messages };
}

// deno-lint-ignore no-explicit-any
export async function ecrireScript(ws: any, b: any) {
  const { count } = await admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).gte("cree", debutMois());
  const max = await plafondUgc(ws.id);
  if ((count ?? 0) >= max) throw new HttpError(402, `Tu as utilisé tes ${max} vidéos UGC du mois. Elles reviennent le 1er du mois prochain.`);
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
  const { data: deja } = await admin.from("ugc_videos").select("script").eq("workspace_id", ws.id).order("cree", { ascending: false }).limit(6);
  const accroches = (deja ?? []).map((x) => (x.script as Record<string, unknown>)?.accroche).filter(Boolean);
  const nom = String(d.projectName || c.nom || "le SaaS");
  // Ce que le SaaS fait vraiment (écrans, données, formules) : le script montre des actions réelles, pas des promesses
  const ecrans = (construit?.ecrans ?? []).filter((e: Record<string,unknown>) => !!e.code).map((e: Record<string, unknown>) => `${e.titre} (${e.but})`).join(" ; ");
  // Une vidéo ne montre et ne promet que ce que le SaaS fait, preuve à l'appui (Déclic, 24 déc. 2026 : trois vidéos vendaient une acceptation en ligne absente)
  const { fonctionsProuvees, phrasesFausses } = await import("./parcours.mjs"), vraies = construit ? fonctionsProuvees(construit) as string[] : [];
  const ameliorations = (c.ameliorations ?? []).filter((x: unknown) => !construit || !phrasesFausses(construit, x).length).join(" ; ");
  const ecrire = (refus = "") => (aiCtx.run({ ws: ws.id, feature: "studio/ugc", live: true }, () => askJson<Record<string, unknown>>(`Tu es un stratège UGC qui a produit des centaines de vidéos TikTok, Reels et Shorts rentables pour des SaaS. Tu écris le script d'une vidéo verticale de 15 à 20 secondes, JAMAIS plus, pour « ${nom} », un SaaS vendu en France.

MÉTHODE (à suivre dans cet ordre, sans la citer dans le script)
1. Choisis UN client précis dans la clientèle ci-dessous (métier, situation, moment de la journée) et UN problème concret qu'il vit chaque semaine, avec ses conséquences (argent perdu, temps, stress, image). Jamais de problème vague.
2. Choisis UN format d'accroche parmi : chiffre choc vérifiable par le spectateur, question qui pique, « arrête de… », avant/après, réaction à une idée reçue. L'accroche se dit à voix haute (jamais « POV » : la voix le lit lettre par lettre), tient en moins de 10 mots et se comprend sans le son.
3. Dis le problème en UNE phrase courte que la cible pense déjà tout bas.
4. Montre ${nom} en action avec un écran RÉEL du produit (liste ci-dessous) : UN seul geste précis, UN résultat visible. Pas d'adjectifs creux (« révolutionnaire », « incroyable », « facile »).
5. Lève l'objection la plus probable (prix, temps d'installation, « j'ai déjà un outil ») seulement si elle tient en quelques mots.
6. Appel à l'action simple et unique.
Ton : quelqu'un qui parle à un ami, phrases courtes, rythme oral, ${/particulier|grand public|b2c/i.test(String(c.clientele ?? "")) ? "tutoiement" : "tutoiement sauf si la cible est très formelle"}. Le présentateur est généré par IA : il présente ${nom} au spectateur (« tu ouvres », « ton client accepte ») et ne se fait JAMAIS passer pour un client, un utilisateur ou un professionnel du métier (pas de « je », « moi », « mon »), et ne cite aucun client, prénom ou histoire vécue inventés. Aucune promesse de revenus, aucun chiffre inventé présenté comme un fait sur ${nom}, aucun nom de concurrent.

LE PRODUIT
- Ce que c'est : ${c.concept ?? d.idea ?? ""}
- Clientèle : ${c.clientele ?? d.clientele ?? ""}
- Qui paie : ${c.qui_paie ?? ""}
- Écrans réels : ${ecrans || "aucun écran confirmé ; ne prétends pas montrer une fonction déjà construite"}
${vraies.length ? `- FONCTIONS PROUVÉES, les seules que tu peux dire ou montrer : ${vraies.join(" ; ")}
` : ""}- Ce qu'il fait mieux que l'existant : ${ameliorations || "non précisé"}
- Formules : ${(c.formules ?? []).map((f: Record<string, unknown>) => `${f.nom} ${f.prix} €/mois`).join(", ")}
${d.offre ? `- L'offre du membre, avec ses mots (PRIORITAIRE sur tout le reste) : ${String(d.offre).slice(0, 1200)}
` : ""}${angle ? `- Angle imposé par le membre : ${angle}
` : ""}${memoire ? `\n${memoire}\n` : ""}${pubs.length ? `\nPUBS OBSERVÉES DANS CE MARCHÉ (leur rentabilité n'est pas vérifiée) — reprends leurs ANGLES et leurs leviers, jamais leurs phrases ni leurs marques : ${pubs.join(" | ")}\n` : ""}${accroches.length ? `\nAccroches déjà utilisées par ce membre (change de format et d'angle) : ${accroches.join(" | ")}\n` : ""}
Rends un objet JSON :
- titre : 4 à 7 mots pour retrouver la vidéo
- angle : l'angle en une phrase
- accroche : la phrase des 3 premières secondes (moins de 10 mots), qui arrête le défilement
- plans : 3 à 5 objets { temps (ex. "0-3 s"), a_dire (texte exact à dire), a_montrer (ce qu'on voit : visage, écran du SaaS, geste) }
- texte_complet : tout le texte parlé, d'un seul tenant (sert aussi à l'avatar) : 45 à 55 mots et 320 caractères au maximum, pour 15 à 20 secondes à l'oral (c'est la somme des a_dire)
- legende : la légende de la publication (2 phrases + appel à l'action)
- hashtags : 5 hashtags en français
- tournage : { lieu, cadrage, lumiere, materiel } en mots simples (un téléphone suffit)
- appel_action : la dernière phrase dite${refus}`, { maxTokens: 7000, fort: true }))).catch((e) => {
    // Pause du service : un message propre au Studio, et rien n'est décompté (la vidéo n'est enregistrée qu'une fois écrite)
    if ((e as { status?: number })?.status === 503) throw new HttpError(503, "Bingoo est en pause quelques instants : réessaie dans quelques minutes. Rien n'a été décompté de tes vidéos du mois.");
    throw e;
  });
  let script = await ecrire(); const fausses = (x: any): string[] => construit ? phrasesFausses(construit, [x?.accroche, x?.texte_complet, x?.legende].filter(Boolean).join(" ")) as string[] : [];
  const { fauxTemoignage } = await import("./duree-ugc.mjs"), vecu = (x: any): string[] => fauxTemoignage([x?.accroche, x?.texte_complet, x?.legende]);
  { const f = fausses(script), t = vecu(script); if (f.length || t.length) { script = await ecrire(`${f.length ? `\n\nTa version précédente promettait ce que le produit ne fait pas : ${f.map((x) => `« ${x} »`).join(" ; ")}. Réécris sans ces promesses.` : ""}${t.length ? `\n\nTa version précédente faisait parler le présentateur comme un utilisateur : ${t.map((x) => `« ${x} »`).join(" ; ")}. Réécris en t'adressant au spectateur, sans « je » ni « moi ».` : ""}`); if (fausses(script).length) throw new HttpError(502, "Le script promettait une fonction absente : il n'a pas été gardé. Réessaie."); if (vecu(script).length) throw new HttpError(502, "Le script ressemblait à un faux témoignage : il n'a pas été gardé. Réessaie."); } }
  if (!script?.texte_complet || !Array.isArray(script?.plans)) throw new HttpError(502, "Le script n'a pas pu être écrit. Réessaie.");
  // Le présentateur du projet est figé avec la vidéo : un nouvel essai, même des jours plus tard, reprend le même
  const { lirePresentateurServeur, presentateurProjet } = await import("./presentateur.mjs");
  const { data: dossier } = app?.id ? await admin.from("dossiers_projet").select("reference, brouillon").eq("workspace_id", ws.id).eq("app_id", app.id).order("maj", { ascending: false }).limit(1).maybeSingle() : { data: null };
  const { data: frais } = await admin.from("workspaces").select("profile").eq("id", ws.id).maybeSingle();
  const presentateur = "presentateur" in b ? lirePresentateurServeur(b.presentateur) : presentateurProjet((frais as any)?.profile ?? ws.profile, dossier as any)
    // Le membre a laissé Bingoo choisir : quelqu'un de crédible pour sa clientèle, le même dans ses trois vidéos
    ?? presentateurPour((await listerAvatars().catch(() => ({ avatars: [] }))).avatars, metierVise(c.clientele, d.idea, c.concept, d.inspiration?.pour_qui));
  const { tenirDuree } = await import("./duree-ugc.mjs");
  const scriptLie = { ...tenirDuree(script), projet_app_id: construit ? app.id : null, presentateur };
  const { data, error } = await admin.from("ugc_videos").insert({ workspace_id: ws.id, script: scriptLie }).select("id, statut, script, cree").single();
  if (error) throw new HttpError(500, error.message);
  return { video: data };
}

// Rendu par avatar (HeyGen) : vidéo verticale, voix française
export async function rendreAvatar(wsId: string, id: string, choix: string | null = null) {
  const cle = await secret("heygen_api_key");
  if (!cle) throw new HttpError(503, "La vidéo avec avatar arrive bientôt. En attendant, tourne ce script toi-même : il est prêt.");
  const { data: v } = await admin.from("ugc_videos").select("id, statut, script").eq("id", id).eq("workspace_id", wsId).maybeSingle();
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
    const r = await fetch(`https://api.heygen.com/v3/avatars/looks?limit=50${groupe ? `&group_id=${groupe}` : ""}`, { headers: h }).then((x) => x.json()).catch(() => null);
    const looks = (r?.data ?? []).filter((x: Record<string, unknown>) => x.status === "completed");
    // Le présentateur choisi par le membre, sinon le premier en portrait
    const look = (choix && looks.find((x: Record<string, unknown>) => x.id === choix)) || looks.find((x: Record<string, unknown>) => x.preferred_orientation === "portrait") || looks[0];
    // Moteur accepté par ce look (Avatar 6 pour les looks récents : environ 1 $ la minute, d'après HeyGen)
    const moteurs = (look?.supported_api_engines ?? []) as string[];
    moteur = moteurs.includes("heygen-avatar-6-turbo") ? "heygen-avatar-6-turbo" : moteurs.includes("heygen-avatar-6") ? "heygen-avatar-6" : moteurs[0] ?? "";
    avatar = look?.id ?? ""; genre = /^(f|w)/i.test(String(look?.gender ?? "")) ? "female" : look?.gender ? "male" : "";
  }
  if (!voix) {
    // Une voix française du même genre que l'avatar
    const r = await fetch("https://api.heygen.com/v3/voices?language=French&limit=50", { headers: h }).then((x) => x.json()).catch(() => null);
    const fr = (r?.data ?? []).filter((x: Record<string, unknown>) => /french/i.test(String(x.language ?? "")));
    voix = (fr.find((x: Record<string, unknown>) => !genre || x.gender === genre) ?? fr[0])?.voice_id ?? "";
  }
  if (!avatar || !voix) throw new HttpError(503, "Le service d'avatar n'a pas répondu. Réessaie dans un instant.");
  // 20 secondes au plus, même pour un script écrit avant cette règle ; le script raccourci est gardé, le montage suit ses plans
  const { tenirDuree, mentionIA } = await import("./duree-ugc.mjs"), tenu = tenirDuree(v.script), court = { ...tenu, legende: mentionIA(tenu?.legende) }; // la légende à publier dit que le présentateur est généré
  { const { error } = await admin.from("ugc_videos").update({ script: court }).eq("id", id); if (error) throw new HttpError(500, error.message); }
  const texte = String(court?.texte_complet ?? "");
  const r = await fetch("https://api.heygen.com/v3/videos", { method: "POST", headers: h, body: JSON.stringify({
    type: "avatar", avatar_id: avatar, script: texte, voice_id: voix, aspect_ratio: "9:16", resolution: moteur ? "1080p" : "720p",
    ...(moteur ? { engine: { type: moteur } } : {}),
    title: String((v.script as Record<string, unknown>)?.titre ?? "UGC").slice(0, 80),
  }) });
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
  // Le montage avec les vrais écrans part tout de suite : la tâche planifiée de GitHub peut attendre des heures (25 déc. 2026)
  if (pretes) { const { lancerTache } = await import("./robots.ts"); await lancerTache(admin, "ugc-montage.yml", 0).catch(() => null); }
}
