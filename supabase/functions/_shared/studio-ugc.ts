// Bingoo Studio — vidéos UGC (Build : 4 par mois). Une vidéo UGC = un script écrit par Bingoo pour le SaaS du membre
// (accroche, plans, texte à dire, plan de tournage), à tourner soi-même ; ou rendu par un avatar (HeyGen) quand la clé
// du service est branchée. Le rendu avatar d'un script ne compte pas une 2e fois.
import { admin, askJson } from "./core.ts";
import { aiCtx } from "./ai-ctx.ts";
import { HttpError } from "./http.ts";

const debutMois = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString(); };

async function plafondUgc() {
  const { data } = await admin.rpc("bingoo_v1_plafonds", { p_formule: "build" });
  return Number((data as Record<string, unknown>)?.ugc ?? 4);
}
async function secret(nom: string) {
  const { data } = await admin.from("app_secrets").select("value").eq("name", nom).maybeSingle();
  return (data?.value as string | undefined) ?? "";
}

export async function listerUgc(wsId: string) {
  const [{ data }, max, { count }, cle] = await Promise.all([
    admin.from("ugc_videos").select("id, statut, script, video_url, erreur, cree, maj").eq("workspace_id", wsId).order("cree", { ascending: false }).limit(30),
    plafondUgc(),
    admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).gte("cree", debutMois()),
    secret("heygen_api_key"),
  ]);
  return { videos: data ?? [], ce_mois: count ?? 0, max, avatar_dispo: !!cle };
}

// deno-lint-ignore no-explicit-any
export async function ecrireScript(ws: any, b: any) {
  const { count } = await admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).gte("cree", debutMois());
  const max = await plafondUgc();
  if ((count ?? 0) >= max) throw new HttpError(402, `Tu as utilisé tes ${max} vidéos UGC du mois. Elles reviennent le 1er du mois prochain.`);
  const d = ws.profile?.onboarding_v1 ?? {};
  const c = d.conception ?? {};
  const angle = typeof b.angle === "string" ? b.angle.trim().slice(0, 300) : "";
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
  const script = await (aiCtx.run({ ws: ws.id, feature: "studio/ugc", live: true }, () => askJson<Record<string, unknown>>(`Tu écris le script d'une vidéo UGC verticale (TikTok, Reels, Shorts) de 30 à 45 secondes pour « ${nom} », un SaaS français.
Une personne ordinaire, face caméra, raconte un vrai problème puis montre comment ${nom} le règle. Ton naturel, parlé, tutoiement ou vouvoiement selon la cible, phrases courtes, aucune promesse de revenus, aucun chiffre inventé.
Le SaaS : ${c.concept ?? d.idea ?? ""}
Clientèle : ${c.clientele ?? d.clientele ?? ""}
Qui paie : ${c.qui_paie ?? ""}
Formules : ${(c.formules ?? []).map((f: Record<string, unknown>) => `${f.nom} ${f.prix} €/mois`).join(", ")}
${d.offre ? `L'offre du membre, avec ses mots (prioritaire) : ${String(d.offre).slice(0, 1200)}\n` : ""}${angle ? `Angle demandé par le membre : ${angle}\n` : ""}${pubs.length ? `Angles de pubs qui marchent dans ce marché (inspire-toi des ANGLES, jamais des phrases ni des marques) : ${pubs.join(" | ")}\n` : ""}${accroches.length ? `Accroches déjà utilisées (prends un angle différent) : ${accroches.join(" | ")}\n` : ""}
Rends un objet JSON :
- titre : 4 à 7 mots pour retrouver la vidéo
- angle : l'angle en une phrase
- accroche : la phrase des 3 premières secondes (moins de 12 mots), qui arrête le défilement
- plans : 4 à 7 objets { temps (ex. "0-3 s"), a_dire (texte exact à dire), a_montrer (ce qu'on voit : visage, écran du SaaS, geste) }
- texte_complet : tout le texte parlé, d'un seul tenant (sert aussi à l'avatar)
- legende : la légende de la publication (2 phrases + appel à l'action)
- hashtags : 5 hashtags en français
- tournage : { lieu, cadrage, lumiere, materiel } en mots simples (un téléphone suffit)
- appel_action : la dernière phrase dite`, { maxTokens: 2500 }))).catch((e) => {
    // Pause du service : un message propre au Studio, et rien n'est décompté (la vidéo n'est enregistrée qu'une fois écrite)
    if ((e as { status?: number })?.status === 503) throw new HttpError(503, "Bingoo est en pause quelques instants : réessaie dans quelques minutes. Rien n'a été décompté de tes vidéos du mois.");
    throw e;
  });
  if (!script?.texte_complet || !Array.isArray(script?.plans)) throw new HttpError(502, "Le script n'a pas pu être écrit. Réessaie.");
  const { data, error } = await admin.from("ugc_videos").insert({ workspace_id: ws.id, script }).select("id, statut, script, cree").single();
  if (error) throw new HttpError(500, error.message);
  return { video: data };
}

// Rendu par avatar (HeyGen) : vidéo verticale, voix française
export async function rendreAvatar(wsId: string, id: string) {
  const cle = await secret("heygen_api_key");
  if (!cle) throw new HttpError(503, "La vidéo avec avatar arrive bientôt. En attendant, tourne ce script toi-même : il est prêt.");
  const { data: v } = await admin.from("ugc_videos").select("id, statut, script").eq("id", id).eq("workspace_id", wsId).maybeSingle();
  if (!v) throw new HttpError(404, "Vidéo introuvable.");
  if (v.statut === "rendu_en_cours" || v.statut === "pret") return { statut: v.statut };
  const h = { "X-Api-Key": cle, "content-type": "application/json", accept: "application/json" };
  let avatar = await secret("heygen_avatar_id"), voix = await secret("heygen_voice_id");
  if (!voix) {
    const r = await fetch("https://api.heygen.com/v2/voices", { headers: h }).then((x) => x.json()).catch(() => null);
    voix = (r?.data?.voices ?? []).find((x: Record<string, unknown>) => /french|fran/i.test(String(x.language ?? "")))?.voice_id ?? "";
  }
  if (!avatar) {
    const r = await fetch("https://api.heygen.com/v2/avatars", { headers: h }).then((x) => x.json()).catch(() => null);
    avatar = r?.data?.avatars?.[0]?.avatar_id ?? "";
  }
  if (!avatar || !voix) throw new HttpError(503, "Le service d'avatar n'a pas répondu. Réessaie dans un instant.");
  const texte = String((v.script as Record<string, unknown>)?.texte_complet ?? "").slice(0, 1400);
  const r = await fetch("https://api.heygen.com/v2/video/generate", { method: "POST", headers: h, body: JSON.stringify({
    video_inputs: [{ character: { type: "avatar", avatar_id: avatar, avatar_style: "normal" }, voice: { type: "text", input_text: texte, voice_id: voix } }],
    dimension: { width: 720, height: 1280 }, title: String((v.script as Record<string, unknown>)?.titre ?? "UGC").slice(0, 80),
  }) });
  const j = await r.json().catch(() => ({}));
  const vid = j?.data?.video_id;
  if (!r.ok || !vid) {
    await admin.from("ugc_videos").update({ statut: "erreur", erreur: String(j?.error?.message ?? j?.message ?? `erreur ${r.status}`).slice(0, 300), maj: new Date().toISOString() }).eq("id", id);
    throw new HttpError(502, "La vidéo avec avatar n'a pas pu démarrer. Réessaie plus tard.");
  }
  await admin.from("ugc_videos").update({ statut: "rendu_en_cours", fournisseur_id: vid, erreur: null, maj: new Date().toISOString() }).eq("id", id);
  return { statut: "rendu_en_cours" };
}

/** Relève les rendus avatar terminés (appelé quand le membre ouvre le Studio). */
export async function suivreRendus(wsId: string) {
  const cle = await secret("heygen_api_key");
  if (!cle) return;
  const { data } = await admin.from("ugc_videos").select("id, fournisseur_id").eq("workspace_id", wsId).eq("statut", "rendu_en_cours").limit(5);
  for (const v of data ?? []) {
    const r = await fetch(`https://api.heygen.com/v1/video_status.get?video_id=${encodeURIComponent(String(v.fournisseur_id))}`, { headers: { "X-Api-Key": cle } }).then((x) => x.json()).catch(() => null);
    const st = r?.data?.status;
    if (st === "completed" && r?.data?.video_url) await admin.from("ugc_videos").update({ statut: "pret", video_url: r.data.video_url, maj: new Date().toISOString() }).eq("id", v.id);
    else if (st === "failed") await admin.from("ugc_videos").update({ statut: "erreur", erreur: String(r?.data?.error?.message ?? "Rendu échoué").slice(0, 300), maj: new Date().toISOString() }).eq("id", v.id);
  }
}
