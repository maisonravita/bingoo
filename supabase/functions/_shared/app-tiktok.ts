// TikTok pour un SaaS construit par Bingoo! : des comptes et vidéos réels à étudier (recherche web, liens tiktok.com seulement),
// et des formats de vidéos adaptés au SaaS (accroche, déroulé, pourquoi ça marche). Mis en cache 14 jours par application.
// deno-lint-ignore-file no-explicit-any
import { admin, askJson } from "./core.ts";

const court = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const lienTikTok = (u: unknown) => { const s = String(u ?? "").trim(); return /^https:\/\/(www\.|vm\.|m\.)?tiktok\.com\//i.test(s) ? s.split("?")[0] : null; };

// oEmbed public de TikTok : vraie couverture, auteur et légende d'une vidéo (et la preuve que le lien existe)
export async function oembed(url: string) {
  try {
    const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0 (Bingoo)" } });
    if (!r.ok) return null;
    const d = await r.json();
    if (d?.type !== "video" && !d?.thumbnail_url) return null;
    // Le lecteur officiel (couverture, puis lecture sur place) : à partir de l'identifiant de la vidéo
    const id = /\/video\/(\d+)/.exec(url)?.[1] ?? /player\/v1\/(\d+)/.exec(String(d.html ?? ""))?.[1] ?? null;
    return { image: d.thumbnail_url ? String(d.thumbnail_url) : null, lecteur: id ? `https://www.tiktok.com/player/v1/${id}?music_info=0&description=0&rel=0&controls=1&progress_bar=1&play_button=1` : null,
      auteur: d.author_name ? String(d.author_name) : (d.author_unique_id ? String(d.author_unique_id) : null), compte: d.author_url ? String(d.author_url) : null, legende: d.title ? String(d.title).slice(0, 220) : null };
  } catch { return null; }
}
// TikTok ne donne plus la couverture dans son oEmbed (et son lecteur intégré la masque sous une bannière de cookies) :
// on lit la couverture sur la page de la vidéo, puis on la garde chez Bingoo! (les liens d'images de TikTok expirent).
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
export async function couverture(url: string): Promise<string | null> {
  const id = /\/video\/(\d{8,25})/.exec(url)?.[1];
  if (!id) return null;
  const chemin = `tiktok/${id}.jpg`;
  const publique = admin.storage.from("apps").getPublicUrl(chemin).data.publicUrl;
  // Déjà gardée ?
  const deja = await fetch(publique, { method: "HEAD", signal: AbortSignal.timeout(4000) }).catch(() => null);
  if (deja?.ok) return publique;
  try {
    const pages = [`https://www.tiktok.com/embed/v2/${id}`, url];
    let img: string | null = null;
    for (const p of pages) {
      const r = await fetch(p, { signal: AbortSignal.timeout(8000), headers: { "user-agent": UA, "accept-language": "fr-FR,fr;q=0.9" } });
      if (!r.ok) continue;
      const html = await r.text();
      const m = /"(?:cover|originCover|dynamicCover|thumbnailUrl|coverUrl)"\s*:\s*\[?\s*"(https:[^"]+)"/.exec(html) ?? /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/.exec(html);
      if (m) { img = m[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/").replace(/&amp;/g, "&"); break; }
    }
    if (!img) return null;
    const b = await fetch(img, { signal: AbortSignal.timeout(8000), headers: { "user-agent": UA, referer: "https://www.tiktok.com/" } });
    if (!b.ok) return null;
    const bin = new Uint8Array(await b.arrayBuffer());
    if (bin.length < 2000 || bin.length > 2_000_000) return null;
    const { error } = await admin.storage.from("apps").upload(chemin, bin, { contentType: b.headers.get("content-type") ?? "image/jpeg", upsert: true, cacheControl: "31536000" });
    return error ? null : publique;
  } catch { return null; }
}

// Vues, likes et date d'une vidéo, lus sur sa page publique (null si TikTok ne les montre pas)
const nombre = (n: number) => n >= 1e6 ? `${(n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M vues` : n >= 1e3 ? `${Math.round(n / 1e3).toLocaleString("fr-FR")} k vues` : `${n} vues`;
export async function infosVideo(url: string): Promise<{ vues: number | null; likes: number | null; date: string | null }> {
  const id = /\/video\/(\d{8,25})/.exec(url)?.[1];
  if (!id) return { vues: null, likes: null, date: null };
  for (const p of [url, `https://www.tiktok.com/embed/v2/${id}`]) {
    try {
      const r = await fetch(p, { signal: AbortSignal.timeout(8000), headers: { "user-agent": UA, "accept-language": "fr-FR,fr;q=0.9" } });
      if (!r.ok) continue;
      const html = await r.text();
      const vues = /"playCount"\s*:\s*"?(\d+)/.exec(html)?.[1], likes = /"diggCount"\s*:\s*"?(\d+)/.exec(html)?.[1], cree = /"createTime"\s*:\s*"?(\d{9,11})/.exec(html)?.[1];
      if (vues || likes) return { vues: vues ? Number(vues) : null, likes: likes ? Number(likes) : null, date: cree ? new Date(Number(cree) * 1000).toISOString().slice(0, 10) : null };
    } catch { /* page suivante */ }
  }
  return { vues: null, likes: null, date: null };
}

/** Couvertures fraîches (les liens d'images de TikTok expirent) pour une liste de vidéos. */
export async function vignettes(urls: string[]) {
  const ok = urls.map(lienTikTok).filter(Boolean).slice(0, 12) as string[];
  const res = await Promise.all(ok.map(async (u) => {
    const o = await oembed(u);
    const image = o?.image ?? await couverture(u);
    return [u, o || image ? { ...(o ?? { lecteur: null, auteur: null, compte: null, legende: null }), image } : null] as const;
  }));
  return Object.fromEntries(res.filter(([, v]) => v));
}
/** « Faire pareil » : la même mécanique que cette vidéo, adaptée à son SaaS. */
export async function fairePareil(app: any, projet: any, v: { titre?: string; legende?: string; auteur?: string; pourquoi?: string }) {
  const spec = app.spec ?? {};
  const x = await askJson<any>(`Une vidéo TikTok a bien marché : « ${court(v.legende || v.titre, 240)} » (par ${court(v.auteur, 60) || "un créateur"}). Ce qui la fait marcher : ${court(v.pourquoi, 200)}
Adapte exactement la même mécanique (même structure, même type d'accroche, même rythme) au SaaS « ${spec.nom ?? projet?.nom} » : ${spec.pitch ?? projet?.pitch ?? ""}. Pour : ${spec.cible ?? projet?.cible ?? ""}.
Ne copie pas les phrases de la vidéo : reprends sa recette. Français, tutoiement, sans emoji, sans promesse chiffrée.
JSON : { "accroche": "texte à l'écran les 2 premières secondes, 70 caractères max", "deroule": ["3 étapes courtes"], "a_filmer": "ce qu'il faut filmer concrètement, 1 phrase", "legende": "la légende à publier sous la vidéo, avec 3 à 5 hashtags pertinents", "duree": secondes }`, { fast: true, maxTokens: 900 });
  return { accroche: court(x.accroche, 90), deroule: (Array.isArray(x.deroule) ? x.deroule : []).slice(0, 3).map((d: unknown) => court(d, 160)), a_filmer: court(x.a_filmer, 220), legende: court(x.legende, 300), duree: Math.max(7, Math.min(90, Number(x.duree) || 20)) };
}

export async function saasTikTok(app: any, projet: any, refaire = false) {
  if (!refaire) {
    const { data } = await admin.from("saas_tiktok").select("data, at").eq("app_id", app.id).maybeSingle();
    if (data && Date.now() - new Date(data.at).getTime() < 14 * 864e5) return { ...data.data, at: data.at };
  }
  const spec = app.spec ?? {};
  const modele = projet?.inspire?.nom ?? projet?.inspire?.domaine ?? "";
  const qui = `« ${spec.nom ?? projet?.nom} » : ${spec.pitch ?? projet?.pitch ?? ""}. Pour : ${spec.cible ?? projet?.cible ?? ""}. Inspiré de ${modele} (${projet?.inspire?.domaine ?? ""}), catégorie ${projet?.inspire?.categorie ?? ""}.`;

  // La niche du client : ses clients (cible courte), la catégorie du SaaS modèle et ce que fait son SaaS
  const niche = [spec.cible_courte, projet?.inspire?.categorie].filter(Boolean).join(" · ") || court(spec.cible ?? projet?.cible, 80);
  // Les clients du SaaS (ceux qui paient l'abonnement) : c'est à EUX que les vidéos doivent parler, pas à leurs propres clients
  const clients = court(spec.cible_courte || spec.cible || projet?.cible, 120);
  const mots = (projet?.scan?.vocabulaire ?? []).slice(0, 8).join(", ");
  const erreurs: string[] = [];
  const sources: string[] = [];
  const [trouve, formats] = await Promise.all([
    askJson<any>(`Tu aides le créateur d'un logiciel SaaS à réussir sur TikTok. Son SaaS : ${qui}
Cherche sur le web (TikTok est indexé par les moteurs de recherche) :
1. le compte TikTok officiel de ${modele} s'il existe ;
2. des comptes TikTok de logiciels concurrents ou proches qui publient régulièrement ;
3. des vidéos TikTok autour du métier des clients du SaaS (${clients}) : de préférence celles qui parlent à ces professionnels (démos de logiciels ou d'outils pour leur métier, leur quotidien, leurs galères d'organisation, d'administratif, de rendez-vous, conseils entre confrères), en français d'abord, en anglais si besoin.
Ramasse TOUS les liens de vidéos tiktok.com que tu vois dans les résultats sur ce métier, même si tu n'es pas sûr qu'ils conviennent : un tri suit, qui lira chaque vidéo. Ne renvoie une liste vide que si tu n'as vu aucun lien tiktok.com.
Fais plusieurs recherches différentes, par exemple « tiktok ${modele} », « tiktok logiciel » + leur métier, leur métier + « administratif » / « organisation » / « quotidien » / « astuce », « site:tiktok.com » + leur métier${mots ? `, avec leurs mots : ${mots}` : ""}, puis les mêmes en anglais.
Règle stricte : ne donne QUE des liens tiktok.com que tu as vus dans les résultats de recherche, jamais un lien inventé ou reconstruit. Les nombres (abonnés, vues) seulement s'ils apparaissent dans les résultats, sinon null.
JSON : { "comptes": [{ "nom": "", "url": "", "abonnes": "texte ou null", "pourquoi": "ce qu'il fait bien, 1 phrase en français" }], "videos": [{ "titre": "", "url": "", "vues": "texte ou null", "pourquoi": "pourquoi elle a marché, 1 phrase en français" }] } (12 vidéos et 8 comptes au plus)`,
      { fast: true, maxTokens: 3500, tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }], sources }).catch((e) => { erreurs.push(String(e?.message ?? e)); return { comptes: [], videos: [] }; }),
    askJson<any>(`Tu es un expert des vidéos TikTok qui font connaître des logiciels SaaS sans budget publicitaire. Son SaaS : ${qui}
Propose 6 formats de vidéos courtes adaptés à CE SaaS et à SES clients (pas des conseils génériques), du plus facile au plus ambitieux. Pour chacun :
- format : le nom du format en 4 mots au plus (ex. « Avant / après », « POV », « 3 erreurs que… », « Je teste pendant 7 jours », « Démo en 15 secondes », « Histoire d'un client »)
- accroche : la phrase exacte affichée à l'écran les 2 premières secondes, 70 caractères maximum, en français, tutoiement, qui arrête le pouce
- deroule : 3 étapes courtes de la vidéo (tableau de 3 phrases)
- pourquoi : pourquoi ce format marche pour ce public, 1 phrase
- duree : durée conseillée en secondes (nombre)
Sans emoji, sans promesse de revenus chiffrée.
JSON : { "formats": [ ... ], "conseils": ["3 conseils concrets de publication pour ce public : fréquence, heure, ton"] }`, { fast: true, maxTokens: 2500 }).catch((e) => { erreurs.push(String(e?.message ?? e)); return { formats: [], conseils: [] }; }),
  ]);

  const data = {
    comptes: (Array.isArray(trouve?.comptes) ? trouve.comptes : []).map((c: any) => ({ nom: court(c.nom, 60), url: lienTikTok(c.url), abonnes: c.abonnes ? court(c.abonnes, 30) : null, pourquoi: court(c.pourquoi, 200) })).filter((c: any) => c.url).slice(0, 8),
    videos: (Array.isArray(trouve?.videos) ? trouve.videos : []).map((v: any) => ({ titre: court(v.titre, 120), url: lienTikTok(v.url), vues: v.vues ? court(v.vues, 30) : null, pourquoi: court(v.pourquoi, 200) })).filter((v: any) => v.url).slice(0, 12),
    formats: (Array.isArray(formats?.formats) ? formats.formats : []).slice(0, 6).map((f: any) => ({ format: court(f.format, 40), accroche: court(f.accroche, 90), deroule: (Array.isArray(f.deroule) ? f.deroule : []).slice(0, 3).map((x: unknown) => court(x, 160)), pourquoi: court(f.pourquoi, 200), duree: Math.max(7, Math.min(90, Number(f.duree) || 20)) })).filter((f: any) => f.accroche),
    conseils: (Array.isArray(formats?.conseils) ? formats.conseils : []).slice(0, 3).map((x: unknown) => court(x, 200)),
  };
  // Seuls les liens réellement trouvés par la recherche web sont gardés (identifiant de vidéo ou nom de compte présent dans les sources)
  const trouves = sources.map((u) => u.toLowerCase());
  const vu = (u: string) => { const id = /\/video\/(\d+)/.exec(u)?.[1]; const compte = /tiktok\.com\/(@[^/?#]+)/i.exec(u)?.[1]?.toLowerCase(); return trouves.some((x) => (id ? x.includes(id) : compte ? x.includes(compte) : x === u.toLowerCase())); };
  data.videos = data.videos.filter((v: any) => vu(v.url));
  data.comptes = data.comptes.filter((c: any) => vu(c.url));
  data.videos = await Promise.all(data.videos.map(async (v: any) => { const [o, image, st] = await Promise.all([oembed(v.url), couverture(v.url), infosVideo(v.url)]); return { ...v, ...(o ? { auteur: o.auteur ?? v.auteur ?? null, legende: o.legende ?? null } : {}), image: image ?? o?.image ?? null, n_vues: st.vues, likes: st.likes, date: st.date, vues: st.vues != null ? nombre(st.vues) : v.vues }; }));
  // Tri sur ce que dit VRAIMENT chaque vidéo (auteur, légende réelle) : seules celles qui parlent aux clients du SaaS restent,
  // avec un « pourquoi » tiré de la légende (et pas imaginé avant de la lire)
  if (data.videos.length || data.comptes.length) {
    const liste = data.videos.map((v: any, i: number) => `V${i}. @${v.auteur ?? "?"} — titre : ${v.titre} — légende : ${v.legende ?? "(inconnue)"}${v.vues ? ` — ${v.vues}` : ""}`).join("\n");
    const listeC = data.comptes.map((c: any, i: number) => `C${i}. ${c.nom} — ${c.url}`).join("\n");
    const tri = await askJson<any>(`Le SaaS « ${spec.nom ?? ""} » se vend à ${clients} (les professionnels eux-mêmes). Voici des vidéos et des comptes TikTok trouvés. Note chacun de 0 à 10 : à quel point il aide CE fondateur à toucher ${clients} sur TikTok.
- 8 à 10 : s'adresse clairement à ces professionnels (démo d'un outil pour leur métier, leur quotidien ou leurs galères de professionnels, conseils entre confrères), ou créateur suivi par eux.
- 0 à 4 : s'adresse à LEURS clients (patients, consommateurs : soins, santé, vitrine d'un cabinet ou d'une boutique), hors sujet, ou autre pays sans rapport.
Au moindre doute, note bas. Le « pourquoi » ne contient aucune réserve (si tu as une réserve, la note est basse).
Vidéos :
${liste || "(aucune)"}
Comptes :
${listeC || "(aucun)"}
JSON : { "videos": [{ "i": numéro sans le V, "note": 0-10, "type": "demo_outil|quotidien_metier|conseil_metier", "pourquoi": "ce que le fondateur peut en reprendre, 1 phrase concrète en français" }], "comptes": [{ "i": numéro sans le C, "note": 0-10, "pourquoi": "pourquoi le suivre ou lui proposer un partenariat, 1 phrase" }] }`, { fast: true, maxTokens: 1800 }).catch(() => null);
    if (Array.isArray(tri?.videos)) {
      const avis = new Map(tri.videos.map((x: any) => [Number(x.i), x]));
      data.videos = data.videos.map((v: any, i: number) => ({ v, a: avis.get(i) as any })).filter(({ a }) => Number(a?.note) >= 7)
        .map(({ v, a }) => ({ ...v, type: ["demo_outil", "quotidien_metier", "conseil_metier"].includes(a.type) ? a.type : null, pourquoi: court(a.pourquoi, 220) || v.pourquoi }));
    } else data.videos = [];
    if (Array.isArray(tri?.comptes)) {
      const avis = new Map(tri.comptes.map((x: any) => [Number(x.i), x]));
      data.comptes = data.comptes.map((c: any, i: number) => ({ c, a: avis.get(i) as any })).filter(({ a }) => Number(a?.note) >= 7).map(({ c, a }) => ({ ...c, pourquoi: court(a.pourquoi, 200) || c.pourquoi }));
    } else data.comptes = [];
    data.videos.sort((a: any, b: any) => (b.n_vues ?? -1) - (a.n_vues ?? -1));
    data.videos = data.videos.slice(0, 8);
  }
  (data as any).niche = niche; (data as any).modele = modele || null;
  if (!data.formats.length && !data.comptes.length && !data.videos.length) { console.error("tiktok", erreurs);
    // Plus d'IA disponible (enveloppe du mois, pause de sécurité) : on le dit tel quel, « réessaie » serait trompeur
    const limite = erreurs.find((e) => /enveloppe IA|enveloppe du mois|limite d'utilisation|Pause de sécurité/.test(e));
    if (limite) throw new Error(limite); throw new Error(`La recherche n'a rien donné, réessaie dans un instant${erreurs.length ? ` (${erreurs[0].slice(0, 160)})` : ""}`); }
  // Les « Faire pareil » déjà écrits restent attachés à l'analyse, même après une actualisation
  const { data: avant } = await admin.from("saas_tiktok").select("data").eq("app_id", app.id).maybeSingle();
  if (avant?.data?.pareil) (data as any).pareil = avant.data.pareil;
  await admin.from("saas_tiktok").upsert({ app_id: app.id, workspace_id: app.workspace_id, data, at: new Date().toISOString() });
  return { ...data, at: new Date().toISOString() };
}

// 10 scripts de vidéos courtes prêts à tourner (face caméra ou écran), différents de ceux déjà écrits pour ce SaaS
export async function scriptsLot(app: any, projet: any, deja: string[]) {
  const spec = app.spec ?? {};
  const qui = `« ${spec.nom ?? projet?.nom} » : ${spec.pitch ?? projet?.pitch ?? ""}. Ses clients (ceux qui paient l'abonnement) : ${court(spec.cible ?? projet?.cible, 200)}.`;
  const evite = deja.slice(0, 60).map((a) => `- ${court(a, 90)}`).join("\n");
  const x = await askJson<any>(`Tu écris des vidéos courtes (TikTok, Reels, Shorts) pour faire connaître un logiciel SaaS sans budget publicitaire. Le SaaS : ${qui}
Écris 10 scripts complets, prêts à tourner avec un téléphone, qui parlent aux clients du SaaS de LEUR métier et de LEURS problèmes. Varie les formats (démo en 15 secondes, avant / après, 3 erreurs que…, POV, réponse à une question, coulisses, comparaison, mythe ou vérité, histoire d'un client type, astuce du jour) et les niveaux (facile, moyen, ambitieux).
${evite ? `Déjà écrites, ne les refais pas et ne reprends pas leur accroche :\n${evite}\n` : ""}Pour chaque script :
- titre : 6 mots au plus
- format : 4 mots au plus
- niveau : "facile", "moyen" ou "ambitieux"
- accroche : la phrase dite ou affichée les 2 premières secondes, 70 caractères maximum
- texte : ce que tu dis face caméra, mot à mot, 40 à 110 mots, phrases courtes, à l'oral
- plans : 3 à 5 plans à filmer, dans l'ordre (ce qu'on voit à l'écran, concrètement)
- ecran : 2 à 4 textes courts à afficher par-dessus la vidéo
- legende : la légende à publier, avec 3 à 5 hashtags pertinents
- duree : durée en secondes (nombre entre 10 et 60)
Français, tutoiement partout (accroche, texte, écran et légende : jamais de « vous »), sans emoji, sans promesse de revenus ni de résultat chiffré, sans inventer de clients ou de chiffres réels.
JSON : { "scripts": [ ... ] }`, { fast: true, maxTokens: 7000 });
  const at = Date.now().toString(36);
  const vus = new Set(deja.map((a) => a.toLowerCase().trim()));
  return (Array.isArray(x?.scripts) ? x.scripts : []).slice(0, 10).map((s: any, i: number) => ({
    id: `${at}-${i}`,
    titre: court(s.titre, 60), format: court(s.format, 40),
    niveau: ["facile", "moyen", "ambitieux"].includes(String(s.niveau)) ? String(s.niveau) : "moyen",
    accroche: court(s.accroche, 90), texte: court(s.texte, 900),
    plans: (Array.isArray(s.plans) ? s.plans : []).slice(0, 5).map((p: unknown) => court(p, 160)),
    ecran: (Array.isArray(s.ecran) ? s.ecran : []).slice(0, 4).map((p: unknown) => court(p, 80)),
    legende: court(s.legende, 320),
    duree: Math.max(10, Math.min(60, Number(s.duree) || 30)),
    tourne: false,
  })).filter((s: any) => s.accroche && s.texte && !vus.has(s.accroche.toLowerCase()));
}
