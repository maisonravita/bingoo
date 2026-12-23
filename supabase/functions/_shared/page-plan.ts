// Page de présentation sur mesure (20 déc. 2026, Jean : « les SaaS livrés font trop répétitif »).
// La page suit le DÉROULÉ de la page d'accueil du SaaS d'origine (l'ordre et le rôle de ses sections, relevés par
// « Décortiquer »), avec les textes du membre. Une structure de page ne se protège pas ; les textes et le design, si :
// chaque texte est comparé aux textes du site d'origine et refusé s'il en reprend un passage (6 mots d'affilée).
import { admin } from "./core.ts";
// @ts-ignore module JS partagé
import { coupeAuMot } from "./methode-v2.mjs";
// @ts-ignore module JS partagé
import { calculSur } from "./composition.mjs";
import { tropProches } from "./anti-reprise.mjs";
export { empreintes, tropProches } from "./anti-reprise.mjs";

export const TYPES_SECTION = ["hero", "probleme", "fonctions", "etapes", "avant_apres", "cas_usage", "journee", "simulateur", "integrations", "tarifs", "faq", "cta"] as const;
type TypeSection = typeof TYPES_SECTION[number];
export type Section = { type: TypeSection; variante: number; surtitre?: string; titre?: string; texte?: string; items?: { titre: string; texte: string }[]; bouton?: string };

// Ce que le relevé du site d'origine appelle une section → ce que Bingoo sait construire honnêtement.
// Témoignages, logos clients et chiffres ne sont jamais recopiés ni inventés : ils deviennent des cas d'usage, ou disparaissent.
const VERS: Record<string, TypeSection | null> = {
  hero: "hero", probleme: "probleme", fonctions: "fonctions", etapes: "etapes", comparaison: "avant_apres", avant_apres: "avant_apres",
  temoignages: "cas_usage", cas_usage: "cas_usage", integrations: "integrations", tarifs: "tarifs", faq: "faq", cta: "cta",
  logos: null, chiffres: null, autre: null, video: null, formulaire: null,
};

const court = (v: unknown, n: number) => typeof v === "string" ? coupeAuMot(v, n) : ""; // jamais au milieu d'une phrase (« pour les métiers de »)

/** Le déroulé de la page d'accueil d'origine, traduit en sections que Bingoo sait construire (sans ses textes). */
export async function structureOrigine(domaine: string) {
  if (!domaine) return null;
  const { data } = await admin.from("saas_decortique").select("rea, statut").eq("domaine", domaine).maybeSingle();
  const brut = ((data?.rea as any)?.pages?.[0]?.visible?.sections ?? []) as { type?: string; n_items?: number; colonnes?: number; media?: string; fond?: string }[];
  const plan: { type: TypeSection; n_items?: number; disposition: string }[] = [];
  for (const s of brut) {
    const t = VERS[String(s?.type ?? "autre")] ?? null;
    if (!t || (plan.length && plan[plan.length - 1].type === t)) continue;
    plan.push({ type: t, ...(s.n_items ? { n_items: Math.min(8, s.n_items) } : {}), disposition: [s.colonnes ? `${s.colonnes} colonnes` : "", s.media ? `visuel ${s.media}` : "", s.fond ? `fond ${s.fond}` : ""].filter(Boolean).join(", ") });
  }
  if (!plan.length) return { statut: data?.statut ?? "absent", sections: [] };
  if (plan[0].type !== "hero") plan.unshift({ type: "hero", disposition: "" });
  return { statut: data?.statut ?? "fait", sections: plan.slice(0, 12) };
}

/** Tous les textes visibles du site d'origine (pour le contrôle anti-reprise). */
export async function textesOrigine(domaine: string): Promise<string> {
  if (!domaine) return "";
  const { data } = await admin.from("saas_decortique").select("rea").eq("domaine", domaine).maybeSingle();
  const pages = ((data?.rea as any)?.pages ?? []) as any[];
  return pages.map((p) => [p?.titre, ...(p?.visible?.h ?? []), ...(p?.visible?.boutons ?? []), p?.visible?.texte].filter(Boolean).join(" \n ")).join(" \n ");
}

/** Nettoie le plan de page envoyé par l'IA (types connus, longueurs bornées). */
export function nettoyerPage(p: any): { sections: Section[] } | null {
  const liste = Array.isArray(p?.sections) ? p.sections : Array.isArray(p) ? p : [];
  const sections: Section[] = liste.slice(0, 12).filter((s: any) => (TYPES_SECTION as readonly string[]).includes(s?.type)).map((s: any) => ({
    type: s.type, variante: [0, 1, 2].includes(Number(s.variante)) ? Number(s.variante) : 0,
    ...(court(s.surtitre, 60) ? { surtitre: court(s.surtitre, 60) } : {}),
    ...(court(s.titre, 110) ? { titre: court(s.titre, 110) } : {}),
    ...(court(s.texte, 420) ? { texte: court(s.texte, 420) } : {}),
    ...(Array.isArray(s.items) && s.items.length ? { items: s.items.slice(0, 8).map((x: any) => ({ titre: court(x?.titre, 70), texte: court(x?.texte, 260) })).filter((x: any) => x.titre || x.texte) } : {}),
    ...(s.type === "simulateur" ? { calcul: calculSur(s.calcul) } : {}),
    ...(court(s.bouton, 32) ? { bouton: court(s.bouton, 32) } : {}),
  }));
  for (let i = sections.length - 1; i >= 0; i--) if (sections[i].type === "simulateur" && !(sections[i] as any).calcul) sections.splice(i, 1); // un calcul qui ne tombe pas juste ne sort pas
  if (!sections.length) return null;
  if (sections[0].type !== "hero") throw new Error("La page doit commencer par une section « hero » (le haut de page).");
  return { sections };
}

export const textesDePage = (page: { sections: Section[] }) => page.sections.flatMap((s) => [s.surtitre, s.titre, s.texte, s.bouton, ...(s.items ?? []).flatMap((x) => [x.titre, x.texte])]).filter(Boolean) as string[];

/** Contrôle anti-reprise : lève une erreur qui liste les passages à réécrire (l'IA du membre les réécrit). */
export async function controlerPage(page: { sections: Section[] } | null, domaine: string | null) {
  if (!page || !domaine) return;
  const proches = tropProches(textesDePage(page), await textesOrigine(domaine));
  if (proches.length) throw new Error(`Ces textes reprennent des passages du site d'origine, réécris-les avec tes propres mots (même idée, autre formulation) puis renvoie la page : ${proches.slice(0, 8).map((t) => `« ${t} »`).join(" ; ")}`);
}

export const GUIDE_PAGE = `PAGE DE PRÉSENTATION (paramètre page de creer_saas / modifier_saas) — c'est ce qui rend chaque SaaS unique
- Suis le DÉROULÉ de la page d'accueil du SaaS d'origine donné par structure_page_origine (ouvrir_dossier ou preparer_saas) : mêmes sections, dans le même ordre, avec le même rôle et à peu près le même nombre d'éléments. Sans relevé, construis un déroulé adapté au produit (pas toujours le même).
- Types de section : ${TYPES_SECTION.join(", ")}. La première est toujours hero. tarifs reprend tes formules ; integrations ne cite que des outils que le SaaS sait vraiment utiliser.
- Chaque section : { type, variante (0, 1 ou 2 : change la mise en page, varie-les d'une section à l'autre et d'un SaaS à l'autre), surtitre, titre, texte, items: [{ titre, texte }], bouton }.
- TEXTES 100 % ORIGINAUX : même idée que la section d'origine, autres mots. Bingoo refuse tout texte qui reprend 6 mots d'affilée du site d'origine. Jamais de témoignage, de logo client, de note ni de chiffre inventés : un témoignage d'origine devient un cas d'usage (« Pour un cabinet de 3 personnes : … »).
- Phrases concrètes, au bénéfice du client du membre, vouvoiement.`;
