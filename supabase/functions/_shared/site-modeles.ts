// Bibliothèque de modèles de sites (28 nov. 2026, choix de Jean) : un site client n'est plus inventé de zéro,
// il part du site de la bibliothèque le plus proche de sa demande (même premier écran, mêmes mises en page,
// mêmes polices et couleurs), avec SES textes et SES images. L'aperçu propose les 3 modèles les plus proches.
import { admin } from "./core.ts";
import { HORS_MODELES, MODELES_SITE, modeleConvient, modelesSitePour, modeleSiteParId, type ModeleSite } from "./site-modeles-liste.ts";
export * from "./site-modeles-liste.ts";

/** Ce qu'on reprend d'un modèle : premier écran, plan, mises en page des sections, design, HTML de référence et photo d'en-tête. */
export type RefModele = { id: string; nom: string; compo: string | null; plan: string[]; mises: Record<string, string>; design: any; sections: { id: string; html: string }[]; nav: { mot: string; ancre: string }[]; photo: string | null; prompts: Record<string, string>; images?: Record<string, { url: string; prompt: string }> };

const NOMS_COMPO: Record<string, string> = { "Cinéma": "cinema", "Mot géant": "mot-geant", "Hublot": "hublot", "Lueur": "lueur", "Galerie courbe": "galerie", "Bento vivant": "bento", "Affiche": "affiche", "Carte": "carte", "Ruban": "ruban", "Moitié": "moitie", "Arche": "arche", "Bandeau": "bandeau", "Mosaïque": "mosaique", "Paysage illustré": "paysage", "Vitrine en duo": "vitrine-duo", "Horizon": "horizon" };

export async function refModele(id: string): Promise<RefModele | null> {
  const m = modeleSiteParId(id);
  if (!m) return null;
  const { data } = await admin.from("saas_apps").select("spec").eq("slug", m.slug).maybeSingle();
  const spec = (data as any)?.spec;
  const page = spec?.site?.page;
  if (!page?.sections?.length) return null;
  const journal: string[] = Array.isArray(spec?.gen?.journal) ? spec.gen.journal.map(String) : [];
  const nomCompo = journal.find((j) => j.startsWith("Premier écran : composition"))?.replace("Premier écran : composition ", "").trim() ?? "";
  const plan = (journal.find((j) => j.startsWith("Plan :"))?.replace("Plan :", "") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const mises: Record<string, string> = {};
  for (const x of (journal.find((j) => j.startsWith("Sections :"))?.replace("Sections :", "") ?? "").split(",")) { const [k, v] = x.split("=").map((y) => y?.trim()); if (k && v) mises[k] = v; }
  const prompts: Record<string, string> = {};
  for (const [k, v] of Object.entries(page.images ?? {})) prompts[k] = String((v as any)?.prompt ?? "").slice(0, 600);
  return {
    id: m.id, nom: m.nom, compo: NOMS_COMPO[nomCompo] ?? null, plan: plan.length ? plan : page.sections.map((s: any) => s.id).filter((x: string) => x !== "nav"),
    mises, design: spec.design ?? null, sections: page.sections.map((s: any) => ({ id: String(s.id), html: String(s.html ?? "") })), nav: page.nav ?? [],
    photo: (page.images?.IMG_1 as any)?.url ?? null, prompts,
    // Les photos du modèle (copie à l'identique d'un modèle fait de blocs : elles reprennent leur place, 1er déc. 2026)
    images: Object.fromEntries(Object.entries(page.images ?? {}).map(([k, v]: [string, any]) => [k, { url: String(v?.url ?? ""), prompt: String(v?.prompt ?? "") }]).filter(([, v]: any) => v.url)),
  };
}

/** Les modèles proposés dans l'aperçu, avec la photo d'en-tête de chacun (aucune IA : ce sont de vrais sites déjà construits). */
export async function modelesApercu(texte: string, genre = "vitrine", prefere: string | null = null, choixIA: string[] = [], texteFr = "") {
  // Ordre : le modèle choisi dans la galerie (« Partir de celui-ci »), puis le choix de l'IA (qui comprend le métier :
  // « boulangerie artisanale » va au restaurant, pas à l'artisan du bâtiment), puis la recherche par mots
  const ms: ModeleSite[] = [];
  // Seuls les modèles qui montrent vraiment ce métier (sinon leurs photos trompent : un club de foot montré avec un studio de pilates, 30 nov. 2026) ;
  // aucun ne convient : l'aperçu est un beau site sans photo
  const fr = texteFr || texte;
  const ok = (m: ModeleSite | null) => modeleConvient(m, fr);
  const prefereM = modeleSiteParId(prefere);
  // Parmi les modèles qui conviennent, ceux faits de blocs (tirés des maquettes de Jean) d'abord (1er déc. 2026) ;
  // le modèle choisi par le membre dans la galerie reste toujours premier
  // 2 déc. 2026 (Jean : « beaucoup d'erreurs ») : le choix de l'IA, qui a lu la demande et la liste des modèles, passe en
  // premier et n'est plus écarté par la recherche par mots (une « agence de location de voiture » partait sur l'agence
  // immobilière parce que les mots du modèle voiture ne contenaient pas « location »). Les mots ne servent plus que si
  // l'IA n'a rien proposé.
  const parIA = choixIA.map((id) => modeleSiteParId(id)).filter((m) => m && !HORS_MODELES.test(fr.toLowerCase())) as ModeleSite[];
  const parMots = modelesSitePour(texte, genre, 6).filter(ok);
  // Les trois premiers modèles écrits par l'IA (avant les maquettes de Jean) passent après les autres choix de l'IA
  const ANCIENS = new Set(["atelier-meche", "hotel-des-quais", "nocta"]);
  parIA.sort((a, b) => Number(ANCIENS.has(a.id)) - Number(ANCIENS.has(b.id)));
  const parBlocs = parIA.length ? parIA : parMots;
  for (const m of [prefereM, ...parBlocs]) if (m && !ms.some((x) => x.id === m.id) && ms.length < 3) ms.push(m);
  const { data } = await admin.from("saas_apps").select("slug, spec->site->page->images->IMG_1->>url").in("slug", ms.map((m) => m.slug));
  const photo = new Map((data ?? []).map((x: any) => [x.slug, x.url ?? null]));
  return ms.map((m) => ({ id: m.id, nom: m.nom, pour: m.pour, slug: m.slug, photo: photo.get(m.slug) ?? null }));
}
