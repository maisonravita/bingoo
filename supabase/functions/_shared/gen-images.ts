// Images générées du moteur de pages (fal.ai, choix du 21/11) : décor et ambiance seulement, jamais à la place du travail
// réel du membre (ni ses plats, ni ses produits, ni son lieu, ni des visages). Le membre peut remplacer chaque image dans
// l'atelier ; ses propres photos passent toujours avant. Sans la clé FAL_KEY, la page se fait sans image.
// Coût noté par image (ai_usage, modèle = l'adresse fal) ; prix par image réglable par le secret FAL_PRIX_USD.
import { admin } from "./core.ts";
/** Restauration et métiers de bouche : AUCUNE image inventée (générée ou photo libre). Un plat, une salle ou une vitrine
 *  qui ne sont pas les siens tromperaient ses clients ; la page attend ses vraies photos (choix de Jean du 23/11). */
export const estAlimentaire = (t: unknown) => /\b(restaurants?|resto|brasseries?|bistrots?|bistros?|pizzerias?|traiteurs?|boulangeries?|p[aâ]tisseries?|caf[ée]s?|bars?|sushis?|kebabs?|burgers?|cr[eê]peries?|artisans? glaciers?|ma[iî]tres? glaciers?|glaces artisanales|cr[eè]mes glac[ée]es|chocolatiers?|[ée]piceries?|food ?trucks?|cantines?|gastronomi\w*|cuisines? (japonaise|italienne|indienne|libanaise|thai|chinoise|fran[cç]aise|du monde)|plats?|recettes?|cuisiniers?|boucheries?|fromageries?|cavistes?|salons? de th[ée]|coffee|bakery|restaurant|food|recipes?|dishes|meals?)\b/i.test(String(t ?? ""));
import { aiCtx } from "./ai-ctx.ts";

// Plafond des TESTS sur fal (Jean, 2 déc. 2026 : « met une limite de 3 dollars pour les tests ») : les robots, les modèles de
// la bibliothèque et les appels sans espace s'arrêtent à FAL_PLAFOND_TESTS_USD (3 $ par défaut) depuis le 2 déc. 2026 ;
// au-delà, les photos libres de droits prennent le relais. Les sites des vrais membres ne sont jamais bloqués par ce plafond.
const DEBUT_PLAFOND = "2026-12-02T00:00:00Z";
let testsCache: { at: number; ok: boolean } | null = null;
const wsTests = new Map<string, boolean>();
async function estUnTest(ws: string | null | undefined) {
  if (!ws) return true;
  if (!wsTests.has(ws)) { const { data } = await admin.from("workspaces").select("name").eq("id", ws).maybeSingle(); wsTests.set(ws, /^robot/i.test(String(data?.name ?? ""))); }
  return wsTests.get(ws)!;
}
export async function falAutorise(): Promise<boolean> {
  const ctx = aiCtx.getStore() ?? {};
  // IA coupée (interrupteur « ia_coupee ») : aucune image générée non plus
  { const { iaCoupee } = await import("./core.ts"); if (await iaCoupee(ctx.ws)) return false; }
  // Plafond de dépense du jour, commun à toute l'IA
  { const { gardeDepense } = await import("./core.ts"); if (!(await gardeDepense(!!ctx.live).then(() => true, () => false))) return false; }
  if (!(await estUnTest(ctx.ws))) return true;
  if (testsCache && Date.now() - testsCache.at < 60_000) return testsCache.ok;
  const plafondEur = (Number(Deno.env.get("FAL_PLAFOND_TESTS_USD") ?? "3") || 3) * (Number(Deno.env.get("USD_EUR") ?? "0.92") || 0.92);
  const { data: robots } = await admin.from("workspaces").select("id").ilike("name", "robot%").limit(2000);
  const ids = (robots ?? []).map((x: any) => x.id);
  const somme = async (q: any) => ((await q).data ?? []).reduce((t: number, x: any) => t + Number(x.cost_eur ?? 0), 0);
  const base = () => admin.from("ai_usage").select("cost_eur").like("model", "fal-ai/%").gte("at", DEBUT_PLAFOND).limit(20000);
  const depense = (await somme(base().is("workspace_id", null))) + (ids.length ? await somme(base().in("workspace_id", ids)) : 0);
  testsCache = { at: Date.now(), ok: depense < plafondEur };
  if (!testsCache.ok) console.log(`fal : plafond des tests atteint (${depense.toFixed(2)} € sur ${plafondEur.toFixed(2)} €)`);
  return testsCache.ok;
}

const MODELE_BASE = () => Deno.env.get("FAL_MODELE") ?? "fal-ai/flux-2-pro";
const PRIX_BASE_EUR = () => (Number(Deno.env.get("FAL_PRIX_USD") ?? "0.03") || 0.03) * (Number(Deno.env.get("USD_EUR") ?? "0.92") || 0.92);
const GARDE_FOU = ", one single continuous photograph taken in one place (never a collage, a split screen, a diptych or two scenes side by side), high-end editorial photography, believable natural light, tactile material detail, restrained color grading, no generic stock-photo staging, no excessive HDR, no fake lens flare, no people, no faces, no text, no letters, no writing anywhere (blank book spines, blank labels, blank signs and screens), no logo, no watermark";
const DIRECTION_PAR_USAGE: Record<string, string> = {
  hero: "Hero art direction: one clear focal subject, intentional negative space for headline, strong foreground/background depth, wide editorial composition, avoid centered catalogue framing.",
  ambiance: "Atmosphere art direction: observational editorial detail, off-center framing, natural imperfections, material texture, no staged stock-photo symmetry.",
  detail: "Detail art direction: close material study, shallow depth only when physically plausible, tactile surface and precise light, no decorative clutter.",
  page: "Website editorial art direction: strong crop, off-center subject when possible, coherent visual hierarchy and enough breathing room for the surrounding layout.",
  video: "Motion keyframe art direction: simple readable silhouette, clear depth planes, stable lighting and composition suitable for subtle camera movement.",
};
export function directionPhoto(pour: string): string {
  const k = String(pour ?? "").toLowerCase();
  return DIRECTION_PAR_USAGE[k] ?? DIRECTION_PAR_USAGE.page;
}
const GARDE_FOU_APERCU = ", one single continuous realistic photograph (never a collage or split screen), natural light, no text, no letters, no writing on any object, no logo, no watermark";

// Aperçus d'idée : modèle rapide et bon marché (une image par élément montré), prix noté à part
export const MODELE_APERCU = () => Deno.env.get("FAL_MODELE_APERCU") ?? "fal-ai/flux/schnell";
const PRIX_APERCU_EUR = () => (Number(Deno.env.get("FAL_PRIX_APERCU_USD") ?? "0.003") || 0.003) * (Number(Deno.env.get("USD_EUR") ?? "0.92") || 0.92);

export async function imagesPage(demandes: { id: string; pour: string; prompt: string; taille?: string | { width: number; height: number } }[], budgetEur: number, o: { apercu?: boolean; taille?: string } = {}) {
  const MODELE = o.apercu ? MODELE_APERCU : MODELE_BASE, PRIX_EUR = o.apercu ? PRIX_APERCU_EUR : PRIX_BASE_EUR;
  const cle = Deno.env.get("FAL_KEY");
  const images: Record<string, { url: string; prompt: string }> = {};
  let cout = 0;
  if (!cle || !(await falAutorise())) return { images, cout };
  const ctx = aiCtx.getStore() ?? {};
  await Promise.all(demandes.slice(0, Math.max(0, Math.floor(budgetEur / PRIX_EUR()))).map(async (d) => {
    const id = o.apercu || /^IMG_\w+$/.test(d.id) ? d.id : `IMG_${Object.keys(images).length + 1}`;
    const r = await fetch(`https://fal.run/${MODELE()}`, {
      method: "POST", headers: { authorization: `Key ${cle}`, "content-type": "application/json" },
      body: JSON.stringify({ prompt: (String(d.prompt).slice(0, 720) + (o.apercu ? "" : ". " + directionPhoto(d.pour)) + (o.apercu ? GARDE_FOU_APERCU : GARDE_FOU)).slice(0, 1200), image_size: d.taille ?? o.taille ?? (o.apercu ? "landscape_4_3" : "landscape_16_9"), num_images: 1, enable_safety_checker: true, ...(o.apercu ? { num_inference_steps: 4 } : {}) }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!r.ok) {
      const t = (await r.text()).slice(0, 160);
      // Crédit épuisé ou compte bloqué : plus aucune photo pour personne, Jean est prévenu tout de suite
      if (r.status === 401 || r.status === 402 || r.status === 403 || /balance|locked|billing/i.test(t)) {
        const { alerterPanne } = await import("./alertes.ts");
        await alerterPanne("fal", "plus aucune photo générée", `fal.ai refuse les images (${r.status}) : ${t}\n\nTant que ce n'est pas réglé, les sites et les vidéos sortent sans photos. Recharge le crédit sur fal.ai → Dashboard → Billing (et active la recharge automatique).`);
      }
      throw new Error(`fal ${r.status} : ${t}`);
    }
    // Image faite = image payée : notée tout de suite, même si la copie échoue ensuite
    cout += PRIX_EUR();
    await admin.from("ai_usage").insert({ workspace_id: ctx.ws ?? null, feature: o.apercu ? "idee/images" : "construire/images", model: MODELE(), input_tokens: 0, output_tokens: 0, searches: 0, cost_eur: PRIX_EUR() }).then(() => null, () => null);
    const url = (await r.json())?.images?.[0]?.url;
    if (!url) return;
    // Copie chez Bingoo! (l'adresse fal est temporaire)
    const bin = new Uint8Array(await (await fetch(url, { signal: AbortSignal.timeout(30_000) })).arrayBuffer());
    const chemin = `gen/${crypto.randomUUID()}.jpg`;
    const { error } = await admin.storage.from("apps").upload(chemin, bin, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw new Error(`Stockage : ${error.message}`);
    images[id] = { url: admin.storage.from("apps").getPublicUrl(chemin).data.publicUrl, prompt: d.prompt };
  }));
  return { images, cout };
}

// Détourage (26/11) : le sujet d'une photo sans son fond (PNG transparent), pour poser un mot géant DERRIÈRE lui
export const MODELE_DETOURAGE = () => Deno.env.get("FAL_MODELE_DETOURAGE") ?? "fal-ai/birefnet/v2";
const PRIX_DETOURAGE_EUR = () => (Number(Deno.env.get("FAL_PRIX_DETOURAGE_USD") ?? "0.005") || 0.005) * (Number(Deno.env.get("USD_EUR") ?? "0.92") || 0.92);
/** Hauteur (0 à 1) où commence le sujet détouré : le haut du premier rang de pixels opaques assez large */
async function hautDuSujet(bin: Uint8Array): Promise<number | null> {
  try {
    const { PNG } = await import("npm:pngjs@7.0.0"); const { Buffer } = await import("node:buffer");
    const png = PNG.sync.read(Buffer.from(bin)); const { width: w, height: h, data } = png;
    for (let y = 0; y < h; y += 4) { let n = 0; for (let x = 0; x < w; x += 4) if (data[(y * w + x) * 4 + 3] > 128) n++; if (n > (w / 4) * 0.06) return y / h; }
    return 1;
  } catch (x) { console.error("hautDuSujet", x); return null; }
}
export async function detourer(image: string): Promise<{ url: string; cout: number; haut: number | null } | null> {
  const cle = Deno.env.get("FAL_KEY"); if (!cle || !/^https:\/\//.test(image) || !(await falAutorise())) return null;
  const r = await fetch(`https://fal.run/${MODELE_DETOURAGE()}`, {
    method: "POST", headers: { authorization: `Key ${cle}`, "content-type": "application/json" },
    body: JSON.stringify({ image_url: image, model: "General Use (Heavy)", operating_resolution: "2048x2048", output_format: "png", refine_foreground: true }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!r.ok) throw new Error(`fal détourage ${r.status} : ${(await r.text()).slice(0, 160)}`);
  const ctx = aiCtx.getStore() ?? {};
  await admin.from("ai_usage").insert({ workspace_id: ctx.ws ?? null, feature: "construire/detourage", model: MODELE_DETOURAGE(), input_tokens: 0, output_tokens: 0, searches: 0, cost_eur: PRIX_DETOURAGE_EUR() }).then(() => null, () => null);
  const url = (await r.json())?.image?.url; if (!url) return null;
  const bin = new Uint8Array(await (await fetch(url, { signal: AbortSignal.timeout(30_000) })).arrayBuffer());
  const chemin = `gen/${crypto.randomUUID()}.png`;
  const { error } = await admin.storage.from("apps").upload(chemin, bin, { contentType: "image/png", cacheControl: "31536000" });
  if (error) throw new Error(`Stockage : ${error.message}`);
  return { url: admin.storage.from("apps").getPublicUrl(chemin).data.publicUrl, cout: PRIX_DETOURAGE_EUR(), haut: await hautDuSujet(bin) };
}

// Clips animés (essai du 25/11) : une image de départ devient un clip de 5 s où l'objet bouge vraiment (un verre qui se remplit).
// La création prend une à trois minutes : on la lance dans la file de fal, puis on revient voir où elle en est.
export const MODELE_CLIP = () => Deno.env.get("FAL_MODELE_CLIP") ?? "fal-ai/kling-video/v3/pro/image-to-video";
const PRIX_CLIP_EUR = () => 5 * (Number(Deno.env.get("FAL_PRIX_CLIP_USD_S") ?? "0.112") || 0.112) * (Number(Deno.env.get("USD_EUR") ?? "0.92") || 0.92);
const FILE_FAL = /^https:\/\/queue\.fal\.run\/[a-z0-9\/._-]+$/i;
export async function clipLancer(image: string, mouvement: string) {
  const cle = Deno.env.get("FAL_KEY"); if (!cle) throw new Error("Clé d'images absente");
  if (!(await falAutorise())) throw new Error("Plafond des tests atteint (images)");
  const r = await fetch(`https://queue.fal.run/${MODELE_CLIP()}`, {
    method: "POST", headers: { authorization: `Key ${cle}`, "content-type": "application/json" },
    body: JSON.stringify({ prompt: String(mouvement).slice(0, 600) + ". Static camera, plain background, no people, no hands, no text, no logo.", start_image_url: image, duration: "5", generate_audio: false }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`fal ${r.status} : ${(await r.text()).slice(0, 160)}`);
  const j = await r.json();
  if (!FILE_FAL.test(j?.status_url ?? "") || !FILE_FAL.test(j?.response_url ?? "")) throw new Error("Réponse inattendue de la file");
  return { suivi: j.status_url as string, resultat: j.response_url as string };
}
export async function clipEtat(suivi: string, resultat: string): Promise<{ etat: "en_cours" | "pret" | "echec"; url?: string; cout?: number; detail?: string }> {
  const cle = Deno.env.get("FAL_KEY"); if (!cle || !FILE_FAL.test(suivi) || !FILE_FAL.test(resultat)) throw new Error("Suivi de clip invalide");
  const h = { authorization: `Key ${cle}` };
  const e = await (await fetch(suivi, { headers: h, signal: AbortSignal.timeout(20_000) })).json();
  if (e?.status === "IN_QUEUE" || e?.status === "IN_PROGRESS") return { etat: "en_cours" };
  if (e?.status !== "COMPLETED") return { etat: "echec", detail: String(e?.status ?? e?.detail ?? "").slice(0, 120) };
  const rr = await fetch(resultat, { headers: h, signal: AbortSignal.timeout(20_000) }); const j = await rr.json();
  const url = j?.video?.url; if (!url) return { etat: "echec", detail: `${rr.status} ${JSON.stringify(j?.detail ?? "").slice(0, 120)}` };
  const bin = new Uint8Array(await (await fetch(url, { signal: AbortSignal.timeout(60_000) })).arrayBuffer());
  const chemin = `gen/${crypto.randomUUID()}.mp4`;
  const { error } = await admin.storage.from("apps").upload(chemin, bin, { contentType: "video/mp4", cacheControl: "31536000" });
  if (error) throw new Error(`Stockage : ${error.message}`);
  const ctx = aiCtx.getStore() ?? {};
  await admin.from("ai_usage").insert({ workspace_id: ctx.ws ?? null, feature: "video/clip", model: MODELE_CLIP(), input_tokens: 0, output_tokens: 0, searches: 0, cost_eur: PRIX_CLIP_EUR() }).then(() => null, () => null);
  return { etat: "pret", url: admin.storage.from("apps").getPublicUrl(chemin).data.publicUrl, cout: PRIX_CLIP_EUR() };
}

// Photos libres (1er déc. 2026, choix de Jean : « fais-le sans fal ») : quand fal ne peut pas générer (crédit épuisé),
// les modèles de la bibliothèque prennent de vraies photos libres de droits. Pexels si la clé PEXELS_API_KEY existe
// (usage commercial libre, sans mention). Sans clé, pas de photo (Openverse essayé puis retiré : hors sujet, marques visibles). Jamais pour le site d'un
// vrai client de la restauration (règle estAlimentaire) : ici, seulement les modèles.
const MOTS_VIDES_EN = new Set(["a", "an", "the", "with", "and", "of", "on", "in", "at", "by", "for", "to", "from", "seen", "its", "their", "his", "her", "very", "high", "detail", "no", "text", "logo", "watermark", "photography", "photo", "view", "close-up", "shot", "style"]);
const requeteLibre = (prompt: string) => String(prompt).split(",")[0].toLowerCase().replace(/[^a-z0-9 -]/g, " ").split(/\s+/).filter((w) => w && !MOTS_VIDES_EN.has(w)).slice(0, 6).join(" ");
// Pixabay renvoie parfois des jouets, personnages ou peintures (« plumber blue cap overalls » → une figurine connue) :
// on écarte ces étiquettes et on garde la photo dont les étiquettes collent le plus au métier.
const ETIQUETTES_EXCLUES = /\b(bmw|mercedes|benz|audi|tesla|porsche|ferrari|lamborghini|maserati|bentley|rolls|royce|jaguar|lexus|toyota|volkswagen|vw|renault|peugeot|citroen|ford|chevrolet|nissan|honda|hyundai|kia|volvo|mini cooper|fiat|land rover|range rover|jeep|mustang|logo|brand|emblem|badge|toy|toys|figure|figurine|action figure|doll|lego|mario|nintendo|super mario|cartoon|anime|game|video game|character|superhero|mask|costume|halloween|painting|illustration|drawing|3d|render|digital art|ai generated|generated|fantasy|bodypaint|body painting|face paint|makeup art|sunset|clouds|sexy|pin-?up|lingerie|bikini|erotic|seductive|sensual|boudoir|glamou?r|fashion|cosplay|nude)\b/;
async function candidatsLibres(q: string, orientation: "landscape" | "portrait", fr = false): Promise<{ url: string; tags: string; rang: number; cle: string }[]> {
  // « cle » : l'identifiant de la photo chez la banque (l'adresse de Pixabay change à chaque recherche pour la même photo)
  const out: { url: string; tags: string; rang: number; cle: string }[] = [];
  const pexels = Deno.env.get("PEXELS_API_KEY");
  if (pexels) {
    const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&orientation=${orientation}&per_page=10${fr ? "&locale=fr-FR" : ""}`, { headers: { authorization: pexels }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
    const p = r?.ok ? (await r.json())?.photos ?? [] : [];
    p.forEach((x: any, i: number) => { const u = x?.src?.large2x ?? x?.src?.large; if (u) out.push({ url: u, tags: String(x?.alt ?? "").toLowerCase(), rang: i, cle: `pexels:${x?.id ?? u}` }); });
  }
  // Pixabay (Pexels a suspendu les nouvelles clés le 1er déc. 2026) : clé gratuite PIXABAY_API_KEY, photos seulement, filtre sûr.
  const pixabay = Deno.env.get("PIXABAY_API_KEY");
  if (pixabay) {
    const r = await fetch(`https://pixabay.com/api/?key=${encodeURIComponent(pixabay)}&q=${encodeURIComponent(q)}&image_type=photo&orientation=${orientation === "portrait" ? "vertical" : "horizontal"}&safesearch=true&min_width=1200&per_page=20${fr ? "&lang=fr" : ""}`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
    const p = r?.ok ? (await r.json())?.hits ?? [] : [];
    p.forEach((x: any, i: number) => { const u = x?.largeImageURL ?? x?.webformatURL; if (u) out.push({ url: u, tags: String(x?.tags ?? "").toLowerCase(), rang: i, cle: `pixabay:${x?.id ?? u}` }); });
  }
  return out.filter((c) => !ETIQUETTES_EXCLUES.test(c.tags));
}
async function chercherLibre(prompt: string, orientation: "landscape" | "portrait", vocab: string[] = [], prises: Set<string> = new Set()): Promise<string | null> {
  const clauses = String(prompt).split(",");
  const q = requeteLibre(prompt);
  const metier = requeteLibre(clauses.find((c, i) => i > 0 && /photograph/i.test(c)) ?? "").replace(/\bprofessional\b/g, "").trim();
  const mots = new Set([...q.split(" "), ...metier.split(" ")].filter((w) => w.length > 2));
  // Vocabulaire du métier (1er déc. 2026, sites sans fal) : une photo n'est gardée que si ses étiquettes contiennent un mot
  // propre au métier (« plumber », « faucet », « pipe »…) ; les mots du métier servent aussi de requêtes de secours
  const V = vocab.map((w) => String(w).toLowerCase().trim()).filter((w) => w.length > 2).slice(0, 14);
  const requetes = [...new Set([q, q.split(" ").slice(0, 3).join(" "), metier && `${metier} ${q.split(" ")[0]}`, metier, ...V.slice(0, 4)].filter(Boolean))];
  let meilleur: { url: string; score: number; cle: string } | null = null;
  // Le sujet principal (« plumber », « hairdresser »…) doit être dans les étiquettes, ou au moins deux mots du sujet :
  // sinon aucune photo (un aplat aux couleurs du site vaut mieux qu'un pont pour un plombier, vu le 1er déc. 2026)
  const principal = q.split(" ").find((w) => w.length > 3) ?? "";
  for (const rq of requetes) {
    for (const c of (await candidatsLibres(rq, orientation)).filter((c) => !prises.has(c.cle) && (V.length ? V.some((w) => c.tags.includes(w)) : true) && ((principal && c.tags.includes(principal.replace(/s$/, ""))) || [...mots].filter((w) => c.tags.includes(w)).length >= 2 || (V.length > 0 && V.filter((w) => c.tags.includes(w)).length >= 2)))) {
      const score = [...mots].filter((w) => c.tags.includes(w)).length * 10 + V.filter((w) => c.tags.includes(w)).length * 8 - c.rang * 0.3 + (metier && metier.split(" ").some((w) => w && c.tags.includes(w)) ? 15 : 0);
      if (!meilleur || score > meilleur.score) meilleur = { url: c.url, score, cle: c.cle };
    }
    if (meilleur && meilleur.score >= 30) break;
  }
  if (meilleur && meilleur.score > 0) { prises.add(meilleur.cle); return meilleur.url; }
  return null;
}
// Site d'un membre (d.q) : la recherche part de son métier, en français (« coiffeuse à domicile »), pas de la consigne
// du modèle (qui a donné un écran d'ordinateur pour une coiffeuse, 1er déc. 2026) ; chaque image prend une photo différente.
const MOTS_VIDES_FR = new Set(["le", "la", "les", "de", "des", "du", "un", "une", "et", "à", "a", "au", "aux", "en", "pour", "mon", "ma", "mes", "son", "sa", "ses", "chez", "sur", "dans", "avec", "site", "activité", "entreprise", "société", "paris", "lyon", "marseille", "toulouse", "nice", "nantes", "bordeaux", "lille"]);
// Mots français ambigus pour une banque de photos (« coiffeuse » est aussi un meuble) : remplacés par le geste du métier
const SENS_FR: [RegExp, string][] = [[/\bcoiffeu(r|se)s?\b/g, "coiffure cheveux"], [/\bbarbiers?\b/g, "barbier barbe"], [/\besth[ée]ticienne\b/g, "soin visage"], [/\bplombiers?\b/g, "plombier tuyau"], [/\bjardiniers?\b|\bpaysagistes?\b/g, "jardin entretien"], [/\bavocat(e|s)?\b/g, "avocat justice"]];
const requeteFr = (q: string) => SENS_FR.reduce((t, [r, m]) => t.replace(r, m), String(q).toLowerCase()).replace(/[^a-zà-ÿ0-9' -]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !MOTS_VIDES_FR.has(w)).slice(0, 4).join(" ");
// 4 déc. 2026 (Jean) : plus de photos de banque d'images. Une photo est générée pour le métier, sinon il n'y en a pas
// (l'emplacement devient un aplat aux couleurs du site). Relecture du 3 déc. : 8 sites sur 10 avaient des photos libres
// hors sujet ou avec des marques (colibri pour un loueur de voitures, Kérastase, smart).
export const PHOTOS_LIBRES_ACTIVES = false;
export async function photosLibres(demandes: { id: string; prompt: string; q?: string; taille?: string | { width: number; height: number } }[], vocab: string[] = []) {
  const images: Record<string, { url: string; prompt: string; source: string }> = {};
  if (!PHOTOS_LIBRES_ACTIVES) return { images };
  const prises = new Set<string>(), parRequete = new Map<string, { url: string; tags: string; rang: number; cle: string }[]>();
  for (const d of demandes) {
    const t = d.taille as any, portrait = typeof t === "string" ? /portrait/.test(t) : !!t && t.height > t.width;
    const o = portrait ? "portrait" : "landscape";
    let url: string | null = null;
    if (d.q) {
      const qs = [requeteFr(d.q), requeteFr(d.q).split(" ").slice(0, 2).join(" "), requeteFr(d.q).split(" ")[0]].filter(Boolean);
      for (const q of [...new Set(qs)]) {
        const cle = `${q}|${o}`;
        if (!parRequete.has(cle)) parRequete.set(cle, await candidatsLibres(q, o, true));
        // Les photos dont les étiquettes reprennent les mots du métier passent devant
        const mots = q.split(" ").filter((w) => w.length > 3);
        const tri = [...parRequete.get(cle)!].sort((a, b) => mots.filter((w) => b.tags.includes(w)).length - mots.filter((w) => a.tags.includes(w)).length || a.rang - b.rang);
        // 7 déc. 2026 (Jean : « deux clients ne peuvent pas avoir les mêmes images ») : plus la première de la liste, toujours la même
        // pour deux sites du même métier, mais une au hasard parmi les 6 meilleures encore libres
        const dispo = tri.filter((c) => !prises.has(c.cle)), pris = dispo[Math.floor(Math.random() * Math.min(6, dispo.length))];
        url = pris?.url ?? null; if (pris) prises.add(pris.cle);
        if (url) break;
      }
    }
    if (!url) url = await chercherLibre(d.prompt, o, vocab, prises);
    if (!url) continue;
    const r = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { "user-agent": "Bingoo/1.0 (bingoo.fr)" } }).catch(() => null);
    if (!r?.ok) continue;
    const bin = new Uint8Array(await r.arrayBuffer());
    if (bin.length < 20_000) continue;
    const chemin = `libres/${crypto.randomUUID()}.jpg`;
    const { error } = await admin.storage.from("apps").upload(chemin, bin, { contentType: r.headers.get("content-type") ?? "image/jpeg", cacheControl: "31536000" });
    if (error) continue;
    images[d.id] = { url: admin.storage.from("apps").getPublicUrl(chemin).data.publicUrl, prompt: d.prompt, source: Deno.env.get("PEXELS_API_KEY") ? "pexels" : "pixabay" };
  }
  return { images };
}
