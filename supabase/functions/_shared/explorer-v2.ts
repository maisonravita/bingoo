// Explorer v2 (lot C4) : découverte d'idées, de marchés, de fournisseurs et de tendances par recherche actualisée,
// complétée par les entreprises de notre catalogue (revenus à preuve publique, table explorer_reussites_v2).
// Module pur : IA, cache et base sont injectés (tests déterministes). Règles :
// - chaque résultat du web garde l'adresse lue, et une adresse absente des résultats de recherche est écartée ;
// - une recherche identique est servie depuis le cache 7 jours (même résultat, aucun coût) ;
// - IA indisponible : l'ancien résultat est servi avec sa date, jamais un résultat inventé ;
// - offre gratuite : revenus vérifiés et cache seulement, la recherche actualisée est réservée aux offres payantes.
import { garderSources, parseJson } from "./mingoo-missions-v2.ts";

export type TypeExplorer = "idees" | "marches" | "fournisseurs" | "tendances";
export const TYPES: TypeExplorer[] = ["idees", "marches", "fournisseurs", "tendances"];
export const CACHE_JOURS = 7;
export type Demande = { type: TypeExplorer; q: string; budget: number | null; lieu: string | null };
export type Reussite = { nom: string; domaine: string; categorie: string | null; pays: string | null; fait: string | null; pour_qui: string | null; revenu_30j: number | null; croissance_30j: string | null; source: string | null; verifie_at: string | null; fonde?: string | null };
export type Deps = {
  ai: (prompt: string, sources: string[]) => Promise<string>;
  cacheLire: (cle: string) => Promise<{ resultats: unknown[]; created_at: string; simule?: boolean } | null>;
  cacheEcrire: (cle: string, d: Demande, resultats: unknown[]) => Promise<void>;
  reussites: (q: string, budget?: number | null) => Promise<Reussite[]>;
  now: () => Date;
  simule?: boolean;
};

/** Entreprises vérifiées qu'on peut raisonnablement viser avec ce budget (13 déc. 2026 : « 2 000 € » montrait une entreprise
 *  à 223 k$ par mois). Petit budget : des entreprises jeunes au revenu modeste mais réel, qui ont démarré petit ; les plus
 *  rapides d'abord. Sans budget : la liste reste telle quelle. */
export function adapteAuBudget(liste: Reussite[], budget: number | null | undefined, now = new Date()): Reussite[] {
  if (budget == null || !Number.isFinite(budget)) return liste;
  const plafond = budget <= 5000 ? 30000 : budget <= 20000 ? 100000 : budget <= 100000 ? 400000 : Infinity;
  const ans = budget <= 20000 ? 4 : budget <= 100000 ? 8 : Infinity;
  const depuis = now.getTime() - ans * 365.25 * 864e5;
  const pct = (x: string | null) => { const n = parseFloat(String(x ?? "").replace(",", ".")); return Number.isFinite(n) ? n : -Infinity; };
  return liste.filter((r) => {
    const rev = Number(r.revenu_30j);
    if (!Number.isFinite(rev) || rev < 500 || rev > plafond) return false;
    if (ans === Infinity) return true;
    const f = Date.parse(String(r.fonde ?? ""));
    return Number.isFinite(f) && f >= depuis && f <= now.getTime();
  }).sort((a, b) => pct(b.croissance_30j) - pct(a.croissance_30j));
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Valide et normalise une demande. RangeError = demande à corriger (message affichable). */
export function lireDemande(b: Record<string, unknown>): Demande {
  const type = String(b.type ?? "") as TypeExplorer;
  if (!TYPES.includes(type)) throw new RangeError("Type de recherche inconnu");
  const q = String(b.q ?? "").trim().slice(0, 300);
  if (q.length < 3) throw new RangeError("Précise ce que tu cherches (3 caractères au moins)");
  const budget = b.budget == null || b.budget === "" ? null : Number(b.budget);
  if (budget !== null && !(budget >= 0 && budget < 1e8)) throw new RangeError("Budget invalide");
  const lieu = b.lieu ? String(b.lieu).trim().slice(0, 80) || null : null;
  return { type, q, budget, lieu };
}

/** Clé de cache : même type, mêmes mots, même tranche de budget, même lieu → même recherche. */
export function cleCache(d: Demande): string {
  const tranche = d.budget == null ? "-" : d.budget < 1000 ? "1k" : d.budget < 5000 ? "5k" : d.budget < 20000 ? "20k" : d.budget < 100000 ? "100k" : "plus";
  const mots = norm(d.q).split(" ").filter((w) => w.length > 1).sort().join(" ");
  return [d.type, mots, tranche, d.lieu ? norm(d.lieu) : "-"].join("|").slice(0, 400);
}

const contexte = (d: Demande) => `${d.budget != null ? ` Budget : ${d.budget} €.` : ""}${d.lieu ? ` Lieu : ${d.lieu}.` : ""}`;
export const PROMPTS: Record<TypeExplorer, (d: Demande) => string> = {
  idees: (d) => `Cherche sur le web des idées d'activité concrètes et actuelles pour : « ${d.q} ».${contexte(d)} Physiques ou numériques, adaptées au budget. Chaque idée cite la page lue.
Réponds uniquement en JSON : [{"titre": "...", "pourquoi": "une phrase avec le signal observé", "investissement_eur": nombre ou null, "delai_semaines": nombre ou null, "source": "adresse de la page lue"}] (6 au plus).`,
  marches: (d) => `Cherche sur le web des données récentes sur le marché : « ${d.q} ».${contexte(d)} Taille ou signal chiffré seulement s'il figure dans la page lue (sinon null), tendance, principaux acteurs.
Réponds uniquement en JSON : [{"marche": "...", "signal": "chiffre ou fait cité, ou null", "tendance": "hausse, stable ou baisse", "acteurs": ["..."], "source": "adresse de la page lue"}] (5 au plus).`,
  fournisseurs: (d) => `Cherche sur le web de vrais fabricants ou grossistes pour : « ${d.q} ».${contexte(d)} Aucun prix inventé : null si non affiché.
Réponds uniquement en JSON : [{"nom": "...", "pays": "...", "site": "https://...", "source": "adresse de la page lue", "moq": nombre ou null, "prix_unitaire": nombre en euros ou null, "delai_jours": nombre ou null, "contact": "e-mail ou formulaire public ou null"}] (8 au plus).`,
  tendances: (d) => `Cherche sur le web les tendances récentes (moins de 6 mois) liées à : « ${d.q} ».${contexte(d)}
Réponds uniquement en JSON : [{"tendance": "...", "signal": "ce qui la montre, avec chiffre s'il est cité", "depuis": "mois ou null", "source": "adresse de la page lue"}] (6 au plus).`,
};
const CHAMP_TITRE: Record<TypeExplorer, string> = { idees: "titre", marches: "marche", fournisseurs: "nom", tendances: "tendance" };

/** Garde les résultats bien formés et sourcés. sources = adresses réellement renvoyées par la recherche (null en simulation). */
export function nettoyer(type: TypeExplorer, brut: string, sources: string[] | null): Record<string, unknown>[] {
  const liste = parseJson<Record<string, unknown>[]>(brut);
  if (!Array.isArray(liste)) return [];
  const bons = liste.filter((x) => x && typeof x === "object" && String(x[CHAMP_TITRE[type]] ?? "").trim() && /^https?:\/\//.test(String(x.source ?? "")))
    .map((x) => ({ ...x, source: String(x.source) }));
  return garderSources(bons as { source: string }[], sources).slice(0, 8) as Record<string, unknown>[];
}

const estPanne = (e: unknown) => { const s = (e as { status?: number })?.status; return s === 503 || s === 502 || /timeout|fetch failed|aborted/i.test(String((e as Error)?.message ?? "")); };

/** Recherche Explorer. Ne lève jamais pour une IA indisponible : renvoie ce qui est vrai et le dit. */
export async function rechercher(d: Demande, deps: Deps) {
  const cle = cleCache(d), now = deps.now();
  const reussites = d.type === "idees" || d.type === "marches" ? adapteAuBudget(await deps.reussites(d.q, d.budget).catch(() => []), d.budget, now).slice(0, 6) : [];
  const enCache = await deps.cacheLire(cle).catch(() => null);
  const frais = enCache && now.getTime() - new Date(enCache.created_at).getTime() < CACHE_JOURS * 864e5;
  const base = { type: d.type, q: d.q, reussites };
  if (enCache && frais) return { ...base, resultats: enCache.resultats, actualise_le: enCache.created_at, depuis_cache: true, simule: !!enCache.simule, message: null };
  try {
    const sources: string[] = [];
    const resultats = nettoyer(d.type, await deps.ai(PROMPTS[d.type](d), sources), deps.simule ? null : sources);
    if (resultats.length) await deps.cacheEcrire(cle, d, resultats).catch(() => null);
    return { ...base, resultats, actualise_le: now.toISOString(), depuis_cache: false, simule: !!deps.simule,
      message: resultats.length ? null : "Aucun résultat vérifiable trouvé : reformule ou élargis la recherche." };
  } catch (e) {
    const status = (e as { status?: number })?.status;
    const ancien = enCache ? { resultats: enCache.resultats, actualise_le: enCache.created_at, depuis_cache: true, simule: !!enCache.simule } : { resultats: [], actualise_le: null, depuis_cache: false, simule: false };
    if (status === 402) return { ...base, ...ancien, message: d.budget != null ? "La recherche actualisée fait partie des offres payantes. Voici des entreprises aux revenus vérifiés, récentes et au revenu modeste : plus proches de ce qu'on lance avec ton budget." : "La recherche actualisée fait partie des offres payantes. Voici les entreprises aux revenus vérifiés liées à ta recherche." };
    if (estPanne(e)) return { ...base, ...ancien, message: enCache ? `Recherche actualisée indisponible pour le moment : résultats du ${enCache.created_at.slice(0, 10)}.` : "Recherche actualisée indisponible pour le moment : réessaie dans quelques minutes." };
    throw e;
  }
}

/** IA simulée pour les tests (résultats fictifs, adresses en .test). */
export const explorerSimule = async (prompt: string) => {
  if (/fabricants/.test(prompt)) return JSON.stringify([{ nom: "Atelier simulé", pays: "Portugal", site: "https://atelier.test", source: "https://atelier.test/catalogue", moq: 100, prix_unitaire: 4, delai_jours: 20, contact: null }]);
  if (/idées d'activité/.test(prompt)) return JSON.stringify([{ titre: "Idée simulée", pourquoi: "Signal fictif.", investissement_eur: 1500, delai_semaines: 4, source: "https://idee.test" }, { titre: "Sans source", source: "" }]);
  if (/marché/.test(prompt)) return JSON.stringify([{ marche: "Marché simulé", signal: null, tendance: "hausse", acteurs: ["A"], source: "https://marche.test" }]);
  return JSON.stringify([{ tendance: "Tendance simulée", signal: "fictif", depuis: null, source: "https://tendance.test" }]);
};
