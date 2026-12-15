import { plafondsMission } from "./plafonds-ia.ts";
// Missions Mingoo v2 : un objectif confié à Mingoo, mené par étapes pendant l'absence du membre.
// Ce module est pur (aucun accès base ni réseau) : l'IA est injectée, ce qui permet des tests déterministes
// et un mode simulé clairement étiqueté. Les accès base et la vraie IA sont dans mingoo-missions-v2-run.ts.
// Règles : plafonds de durée, de coût et d'étapes vérifiés AVANT chaque étape ; aucun envoi, achat ni engagement :
// les messages préparés attendent la validation du membre ; une adresse qui ne vient pas de la recherche est écartée.

export type Kind = "fournisseurs" | "opportunites" | "publicites" | "radar" | "espion" | "prospection";
export type State = "proposee" | "active" | "pause" | "terminee" | "arretee" | "echec";
export type Entry = { at: string; step: string; ok: boolean; text: string };
export type Mission = {
  id: string; workspace_id: string; kind: Kind; objective: string; state: State;
  params: { budget?: number | null; heures?: number | null };
  steps_done: number; spent_eur: number; max_steps: number; max_eur: number; ends_at: string;
  journal: Entry[]; results: Record<string, unknown>; simulated: boolean;
};
export type AskOpts = { web?: boolean; sources?: string[] };
/** L'IA injectée : la vraie (avec recherche web) ou la simulation. Doit renvoyer du texte (JSON attendu). */
export type Ai = (step: string, prompt: string, opts?: AskOpts) => Promise<string>;

export const KINDS: Record<Kind, { label: string; steps: string[] }> = {
  fournisseurs: { label: "Recherche de fournisseurs", steps: ["cadrer", "rechercher", "comparer", "demandes", "bilan"] },
  opportunites: { label: "Recherche d'opportunités", steps: ["cadrer", "rechercher", "evaluer", "bilan"] },
  publicites: { label: "Publicités", steps: ["cadrer", "analyser", "creer", "bilan"] },
  // Radar et Espion : les briques existantes (signaux radar_opps, veille competitors / competitor_ads) lues sans IA
  radar: { label: "Veille Radar", steps: ["collecter", "lire", "classer", "bilan"] },
  espion: { label: "Veille concurrents (Espion)", steps: ["collecter", "lire", "changements", "bilan"] },
  // Prospection (lot C11) : trouver des clients pour ce que le membre vend, estimer leur besoin, chiffrer un tarif rentable,
  // préparer les messages. Les démos sont créées par le Studio (branchement Sales → Studio) ; rien n'est envoyé sans validation.
  prospection: { label: "Prospection de clients", steps: ["cadrer", "rechercher", "besoins", "tarifer", "propositions", "bilan"] },
};

// Plafonds : déduits de l'enveloppe IA du mois de l'espace (lot C3, plafonds-ia.ts), un seul barème pour toute la plateforme.
export { plafondsMission } from "./plafonds-ia.ts";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const KIND_WORDS: [RegExp, Kind][] = [[/^fournisseurs?$/, "fournisseurs"], [/^opportunites?$/, "opportunites"], [/^(pubs?|publicites?)$/, "publicites"], [/^radar$/, "radar"], [/^(espion|concurrents?)$/, "espion"], [/^(prospection|prospects?|clients?)$/, "prospection"]];

/** Commandes écrites dans la conversation. null = pas une commande de mission. */
export function missionCommand(text: string):
  | { op: "propose"; kind: Kind; objective: string; budget: number | null; heures: number | null }
  | { op: "confirm"; code: string } | { op: "list" } | { op: "pause" | "reprendre" | "arreter" } | null {
  const raw = text.trim().replace(/[.!]+$/u, "").trim();
  const t = norm(raw);
  const c = t.match(/^confirmer mission ([a-f0-9]{8})$/);
  if (c) return { op: "confirm", code: c[1] };
  if (/^(mes missions|missions en cours|bilan des missions)$/.test(t)) return { op: "list" };
  if (/^(pause|mettre en pause) (la )?mission$/.test(t)) return { op: "pause" };
  if (/^reprendre (la )?mission$/.test(t)) return { op: "reprendre" };
  if (/^(arreter|stopper) (la )?mission$/.test(t)) return { op: "arreter" };
  const m = raw.match(/^mission\s+([^\s:]+)\s*:\s*(.+)$/iu);
  if (!m) return null;
  const kind = KIND_WORDS.find(([r]) => r.test(norm(m[1])))?.[1];
  if (!kind) return null;
  const objective = m[2].trim().slice(0, 600);
  if (objective.length < 8) return null;
  const b = norm(objective).match(/budget\s*(?:de\s*)?(\d[\d\s.]*)\s*(k|000)?\s*(?:€|eur|euros)?/);
  let budget: number | null = b ? Number(b[1].replace(/[\s.]/g, "")) : null;
  if (budget !== null && b?.[2] === "k") budget *= 1000;
  if (budget !== null && !(budget > 0 && budget < 1e8)) budget = null;
  const h = norm(objective).match(/(?:en|sous|dans)\s*(\d{1,3})\s*(h|heures?|j|jours?)\b/);
  const heures = h ? Number(h[1]) * (h[2].startsWith("j") ? 24 : 1) : null;
  return { op: "propose", kind, objective, budget, heures };
}

/** Plafonds effectifs : la demande du membre, jamais au-delà de son offre. null = missions non comprises dans l'offre. */
export function limitsFor(plan: string | null | undefined, budgetMois: number, heures: number | null, now: Date) {
  const p = plafondsMission(plan, budgetMois);
  if (!p) return null;
  const h = Math.max(1, Math.min(heures ?? p.heures, p.heures));
  return { max_eur: p.eur, max_steps: 8, ends_at: new Date(now.getTime() + h * 3600e3).toISOString(), heures: h, actives: p.actives };
}

/** Raison d'arrêt avant la prochaine étape, ou null si la mission peut avancer. */
export function stopReason(m: Mission, now: Date, coutProchaineEtape = 0): null | "duree" | "budget" | "etapes" {
  if (now.getTime() >= new Date(m.ends_at).getTime()) return "duree";
  if (m.steps_done >= m.max_steps) return "etapes";
  if (m.spent_eur + coutProchaineEtape > m.max_eur) return "budget";
  return null;
}
export const STOP_TEXT = { duree: "durée maximale atteinte", budget: "plafond de coût atteint", etapes: "nombre maximal d'étapes atteint" };

export function nextStep(m: Mission): string | null {
  const steps = KINDS[m.kind].steps;
  const done = new Set(m.journal.filter((e) => e.ok).map((e) => e.step));
  return steps.find((s) => !done.has(s)) ?? null;
}

/** Lit le premier objet ou tableau JSON d'une réponse ; null si illisible. */
export function parseJson<T>(text: string): T | null {
  const s = String(text ?? "");
  // Le premier délimiteur rencontré décide : « [{…}] » est un tableau, pas l'objet qu'il contient
  const ordre = s.indexOf("[") >= 0 && (s.indexOf("{") < 0 || s.indexOf("[") < s.indexOf("{")) ? [["[", "]"], ["{", "}"]] : [["{", "}"], ["[", "]"]];
  for (const [o, c] of ordre) {
    const a = s.indexOf(o), b = s.lastIndexOf(c);
    if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)) as T; } catch { /* essai suivant */ } }
  }
  return null;
}

export type Fournisseur = { nom: string; pays?: string; site?: string; source: string; moq?: number | null; prix_unitaire?: number | null; delai_jours?: number | null; contact?: string | null; score?: number };
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

/** Ne garde que les fournisseurs dont la source vient vraiment de la recherche (adresse renvoyée par l'outil). */
export function garderSources<T extends { source: string }>(items: T[], sources: string[] | null): T[] {
  if (!sources) return items;
  const ok = new Set(sources.map(host).filter(Boolean));
  return items.filter((x) => ok.has(host(x.source)));
}

/** Classement sans IA : prix sous le budget, petite quantité minimale, délai court, contact public. Sur 100. */
export function scoreFournisseur(f: Fournisseur, budgetUnitaire: number | null, quantite: number | null): number {
  let s = 40;
  if (f.prix_unitaire != null && budgetUnitaire) s += f.prix_unitaire <= budgetUnitaire ? 25 : -20;
  if (f.moq != null && quantite) s += f.moq <= quantite ? 15 : -15;
  if (f.delai_jours != null) s += f.delai_jours <= 21 ? 10 : f.delai_jours <= 45 ? 4 : -5;
  if (f.contact) s += 10;
  return Math.max(0, Math.min(100, s));
}

type Cadre = { produit?: string; quantite?: number | null; budget_unitaire?: number | null; zones?: string[]; cible?: string; offre?: string;
  // Prospection
  secteur?: string; ville?: string; nombre?: number | null; prestation?: string };
const prompts = {
  cadrerProspection: (m: Mission) => `Objectif de prospection du membre : « ${m.objective} ».
Réponds uniquement en JSON : {"secteur": "type d'entreprises visées", "ville": "ville ou zone", "nombre": nombre de prospects voulus ou null, "prestation": "site vitrine, refonte de site, boutique en ligne ou application", "offre": "ce que le membre vend, en une phrase"}.`,
  rechercherProspects: (c: Cadre, n: number) => `Cherche sur le web de vraies entreprises (jamais des particuliers) du secteur « ${c.secteur ?? "à préciser"} » à ${c.ville ?? "l'endroit indiqué"} qui pourraient avoir besoin de : ${c.prestation ?? "un site web"}.
Ne retiens que des entreprises trouvées dans tes résultats, avec l'adresse exacte de la page lue (annuaire, fiche, site). Coordonnées professionnelles publiques seulement, null si absentes.
Réponds uniquement en JSON : [{"nom": "...", "ville": "...", "site": "adresse de leur site ou null s'ils n'en ont pas", "source": "adresse de la page lue", "email": "e-mail professionnel public ou null", "telephone": "numéro public ou null", "indice": "ce qui suggère le besoin, une phrase"}] (${Math.min(12, n * 2)} au plus).`,
  proposition: (c: Cadre, p: Prospect, t: Tarif) => `Rédige un premier e-mail de prospection court, poli et personnalisé à « ${p.nom} » (${p.ville ?? c.ville ?? ""}), en français.
Ce que je propose : ${t.prestation} à ${t.prix} € HT${t.mensuel ? ` puis ${t.mensuel} € HT par mois pour l'hébergement et la maintenance` : ""}. Besoin repéré : ${p.besoin}.
Mentionne qu'une démonstration à leur nom peut leur être montrée. Pas de promesse chiffrée de résultats, pas de pression.
Réponds uniquement en JSON : {"objet": "...", "message": "..."}.`,
  cadrer: (m: Mission) => `Objectif du membre : « ${m.objective} »${m.params.budget ? ` (budget total ${m.params.budget} €)` : ""}.
Réponds uniquement en JSON : {"produit": "...", "quantite": nombre ou null, "budget_unitaire": nombre en euros ou null, "zones": ["pays ou régions"], "cible": "clientèle visée", "offre": "ce que le membre vend"}.`,
  rechercherFournisseurs: (c: Cadre) => `Cherche sur le web de vrais fabricants ou grossistes pour : ${c.produit ?? "le produit"}${c.zones?.length ? `, zones : ${c.zones.join(", ")}` : ""}${c.quantite ? `, quantité ${c.quantite}` : ""}.
Ne retiens que des entreprises trouvées dans tes résultats, avec l'adresse exacte de la page lue. N'invente aucun prix : null si inconnu.
Réponds uniquement en JSON : [{"nom": "...", "pays": "...", "site": "https://...", "source": "adresse de la page lue", "moq": nombre ou null, "prix_unitaire": nombre en euros ou null, "delai_jours": nombre ou null, "contact": "e-mail ou formulaire public ou null"}] (8 au plus).`,
  rechercherOpportunites: (m: Mission, c: Cadre) => `Profil et objectif : « ${m.objective} »${m.params.budget ? `, budget ${m.params.budget} €` : ""}.
Cherche sur le web des opportunités concrètes et récentes adaptées (marchés, demandes publiques, tendances). Chaque piste cite la page lue.
Réponds uniquement en JSON : [{"titre": "...", "pourquoi": "une phrase", "source": "adresse de la page lue", "investissement": nombre en euros ou null, "delai_semaines": nombre ou null}] (6 au plus).${c.cible ? ` Clientèle : ${c.cible}.` : ""}`,
  analyserPubs: (c: Cadre) => `Cherche sur le web des publicités récentes de concurrents pour : ${c.offre ?? c.produit ?? "l'offre"} (bibliothèques publicitaires publiques, pages des marques).
Réponds uniquement en JSON : [{"marque": "...", "accroche": "...", "format": "vidéo, image ou carrousel", "source": "adresse de la page lue"}] (6 au plus).`,
  creerPubs: (m: Mission, c: Cadre, vues: unknown[]) => `Crée 3 publicités ORIGINALES (ne recopie aucune accroche existante) pour : ${c.offre ?? m.objective}. Clientèle : ${c.cible ?? "à préciser"}.
Tendances observées : ${JSON.stringify(vues).slice(0, 2500)}.
Réponds uniquement en JSON : [{"accroche": "...", "texte": "2 phrases", "visuel": "description du visuel ou de la vidéo", "audience": "âge, centres d'intérêt, zone", "appel": "bouton"}].`,
  demandes: (c: Cadre, f: Fournisseur) => `Rédige une demande de devis courte et polie au fournisseur « ${f.nom} » (${f.pays ?? "pays inconnu"}), dans la langue de son pays (anglais si inconnu), pour ${c.quantite ?? "une petite série de"} ${c.produit ?? "produits"}. Demande prix unitaire, quantité minimale, délai, échantillons et frais de livraison.
Réponds uniquement en JSON : {"langue": "...", "objet": "...", "message": "..."}.`,
};

// ---------------------------------------------------------------- Prospection (lot C11)
export type Prospect = { nom: string; ville?: string | null; site?: string | null; source: string; email?: string | null; telephone?: string | null; indice?: string | null;
  besoin?: string; priorite?: number; demo_slug?: string | null };
export type Tarif = { prestation: string; prix: number; mensuel: number; couts: number; marge: number; marge_pct: number; repere: boolean; tva?: number | null; ttc?: number | null };
/** Repères de prix par défaut, à ajuster par le membre (ce ne sont pas des prix de marché vérifiés). Coûts directs : nom de domaine,
 *  IA de création estimée et temps de finition au taux du membre (0 s'il ne l'a pas donné). */
export const TARIFS_REPERES: Record<string, { prix: number; mensuel: number; heures: number }> = {
  "site vitrine": { prix: 690, mensuel: 29, heures: 3 },
  "refonte de site": { prix: 890, mensuel: 29, heures: 4 },
  "boutique en ligne": { prix: 1490, mensuel: 49, heures: 8 },
  "application": { prix: 2490, mensuel: 79, heures: 12 },
};
const SOCIAUX = /(^|\.)(facebook|instagram|tiktok|linkedin|pagesjaunes|google|tripadvisor|thefork|lafourchette|ubereats|deliveroo)\./i;
/** Besoin estimé sans IA : pas de site = besoin fort ; seulement une page sur un réseau ou un annuaire = besoin fort ; site existant = refonte possible. */
export function besoinProspect(p: Prospect): { besoin: string; priorite: number; prestation: string } {
  const h = p.site ? host(p.site) : "";
  if (!h) return { besoin: "pas de site internet trouvé", priorite: 90, prestation: "site vitrine" };
  if (SOCIAUX.test(h + ".")) return { besoin: `présent seulement sur ${h}, pas de site à son nom`, priorite: 80, prestation: "site vitrine" };
  return { besoin: "site existant, refonte possible (audit du site à faire avant d'en parler)", priorite: 50, prestation: "refonte de site" };
}
/** Tarif et marge, sans IA. prestationVoulue = celle demandée par le membre ; sinon celle déduite du besoin. */
export function tarifer(prestation: string, opts: { tauxHoraire?: number | null; prix?: number | null } = {}): Tarif {
  const t = norm(prestation);
  const cle = /refonte/.test(t) ? "refonte de site" : /boutique|e-?commerce/.test(t) ? "boutique en ligne" : /appli/.test(t) ? "application" : "site vitrine";
  const r = TARIFS_REPERES[cle];
  const prix = opts.prix && opts.prix > 0 ? Math.round(opts.prix) : r.prix;
  const couts = Math.round((12 + 1 + r.heures * Math.max(0, opts.tauxHoraire ?? 0)) * 100) / 100; // domaine ~12 €/an + IA estimée ~1 €
  const marge = Math.round((prix - couts) * 100) / 100;
  return { prestation: cle, prix, mensuel: r.mensuel, couts, marge, marge_pct: prix ? Math.round((marge / prix) * 100) : 0, repere: true };
}
/** Prix du catalogue du membre pour une prestation (mêmes familles que les repères). null = rien d'assez proche : repère par défaut. */
export function prixCatalogue(prestation: string, items: { label: string; price: number }[]): { label: string; price: number } | null {
  const fam = (t: string) => { const n = norm(t); return /refonte/.test(n) ? "refonte" : /boutique|e-?commerce/.test(n) ? "boutique" : /appli/.test(n) ? "appli" : /site|vitrine/.test(n) ? "site" : null; };
  const f = fam(prestation);
  const ok = items.filter((i) => i?.label && Number(i.price) > 0 && fam(i.label) === f);
  return ok.length === 1 ? ok[0] : null; // plusieurs offres de la même famille : ambigu, le membre choisira
}
/** Pied obligatoire des messages de prospection (envoi B2B : identification et moyen simple de refuser). */
export const PIED_PROSPECTION = "\n\nSi vous ne souhaitez plus recevoir de message de ma part, répondez simplement « STOP ».";

export type StepResult = { ok: boolean; text: string; results?: Record<string, unknown>; attente?: boolean };

/** Exécute UNE étape. Ne lance jamais d'envoi : les demandes de devis sont préparées « à valider ». */
export type Signal = { id: string; title: string; company: string | null; why: string | null; url: string | null; score: number | null; deadline: string | null; created_at: string };
export type Veille = { changements: { nom: string; url: string | null; quand: string; resume: string | null }[]; pubs: { marque: string; accroche: string; plateforme: string; depuis: string | null; lien: string | null }[] };
/** Lecteurs des données déjà collectées par Radar et Espion (injectés : base réelle ou données de test). */
export type PubMeta = { marque: string; accroche: string; format: string; source: string; depuis: string | null; fin: string | null; portee: number | null };
export type Lecteurs = { radar: (ws: string) => Promise<Signal[]>; espion: (ws: string) => Promise<Veille>; collecter?: (ws: string, kind: "radar" | "espion") => Promise<string>;
  /** Bibliothèque publicitaire officielle de Meta (vide si la clé n'est pas posée). */
  pubsMeta?: (recherche: string) => Promise<PubMeta[]>;
  /** Catalogue de prix du membre (« Mon catalogue ») et son taux de TVA. */
  catalogue?: (ws: string) => Promise<{ items: { label: string; price: number; unit?: string | null }[]; tva: number | null }>;
  /** Adresses qui ont refusé d'être contactées (désinscriptions, prospects « refus ») : jamais de message préparé pour elles. */
  oppositions?: (ws: string, emails: string[]) => Promise<Set<string>> };

/** Classement sans IA des signaux Radar : score de base, échéance proche, mots de l'objectif retrouvés. */
export function classerSignaux(signaux: Signal[], objectif: string, now: Date): (Signal & { note: number })[] {
  const mots = objectif.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  return signaux.map((x) => {
    const texte = `${x.title} ${x.company ?? ""} ${x.why ?? ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let note = Math.max(0, Math.min(60, Number(x.score ?? 30)));
    note += Math.min(25, mots.filter((w) => texte.includes(w)).length * 10);
    if (x.deadline) { const j = (new Date(x.deadline).getTime() - now.getTime()) / 864e5; note += j < 0 ? -40 : j <= 14 ? 15 : 5; }
    return { ...x, note: Math.max(0, Math.min(100, Math.round(note))) };
  }).filter((x) => x.note > 0).sort((a, b) => b.note - a.note);
}

export async function runStep(m: Mission, step: string, ai: Ai, lire?: Lecteurs): Promise<StepResult> {
  const r = m.results as Record<string, any>;
  if (m.kind === "radar" || m.kind === "espion") {
    if (step === "collecter") {
      // Collecte pour cet espace seulement (sources publiques et contrôle des sites, sans IA). Un échec n'arrête pas la mission.
      if (!lire?.collecter) return { ok: true, text: "Collecte non disponible : lecture des données existantes." };
      try { return { ok: true, text: await lire.collecter(m.workspace_id, m.kind) }; }
      catch (e) { return { ok: true, text: `Collecte impossible (${String((e as Error)?.message ?? e).slice(0, 120)}) : lecture des données existantes.` }; }
    }
    if (step === "lire") {
      if (!lire) return { ok: false, text: "Données de veille indisponibles : nouvel essai au prochain passage." };
      if (m.kind === "radar") {
        const signaux = await lire.radar(m.workspace_id);
        return { ok: true, text: signaux.length ? `${signaux.length} signaux Radar lus.` : "Aucun nouveau signal Radar pour l'instant.", results: { signaux } };
      }
      const veille = await lire.espion(m.workspace_id);
      return { ok: true, text: `${veille.changements.length} changement(s) chez tes concurrents, ${veille.pubs.length} nouvelle(s) publicité(s).`, results: { veille } };
    }
    if (step === "classer") {
      const top = classerSignaux(r.signaux ?? [], m.objective, new Date()).slice(0, 5);
      return { ok: true, text: top.length ? `${top.length} opportunités retenues, la meilleure notée ${top[0].note}/100.` : "Aucune opportunité retenue cette fois.", results: { signaux: top } };
    }
    if (step === "changements") {
      const v: Veille = r.veille ?? { changements: [], pubs: [] };
      return { ok: true, text: v.changements.length + v.pubs.length ? "Veille résumée." : "Rien de nouveau chez tes concurrents cette semaine.", results: { veille: { changements: v.changements.slice(0, 8), pubs: v.pubs.slice(0, 8) } } };
    }
  }
  const cadre: Cadre = r.cadre ?? {};
  if (m.kind === "prospection") {
    const voulu = Math.max(1, Math.min(10, Number(cadre.nombre ?? 5) || 5));
    if (step === "cadrer") {
      const c = parseJson<Cadre>(await ai("cadrer", prompts.cadrerProspection(m)));
      if (!c?.secteur) return { ok: false, text: "Cible non comprise : précise le type d'entreprises et la ville." };
      c.nombre = Math.max(1, Math.min(10, Number(c.nombre ?? 5) || 5));
      return { ok: true, text: `Cible : ${c.secteur}${c.ville ? ` à ${c.ville}` : ""}, ${c.nombre} prospects, pour ${c.prestation ?? "un site web"}.`, results: { cadre: c } };
    }
    if (step === "rechercher") {
      const sources: string[] = [];
      const liste = (parseJson<Prospect[]>(await ai("rechercher", prompts.rechercherProspects(cadre, voulu), { web: true, sources })) ?? []).filter((x) => x?.nom && x?.source);
      const vus = new Set<string>();
      const gardes = garderSources(liste, m.simulated ? null : sources).filter((x) => { const k = norm(x.nom); if (vus.has(k)) return false; vus.add(k); return true; }).slice(0, 12);
      if (!gardes.length) return { ok: false, text: "Aucune entreprise vérifiable trouvée : nouvelle recherche au prochain passage." };
      return { ok: true, text: `${gardes.length} entreprises trouvées, chacune avec sa source.`, results: { prospects: gardes } };
    }
    if (step === "besoins") {
      const liste = ((r.prospects ?? []) as Prospect[]).map((p) => { const b = besoinProspect(p); return { ...p, besoin: b.besoin, priorite: b.priorite, prestation: cadre.prestation ?? b.prestation }; })
        .sort((a, b) => b.priorite - a.priorite).slice(0, voulu);
      const forts = liste.filter((p) => p.priorite >= 80).length;
      return { ok: true, text: `${liste.length} prospects retenus, dont ${forts} sans vrai site.`, results: { prospects: liste } };
    }
    if (step === "tarifer") {
      // Le catalogue du membre d'abord (ses vrais prix et sa TVA) ; les repères seulement pour ce qu'il n'a pas chiffré
      const cat = lire?.catalogue ? await lire.catalogue(m.workspace_id).catch(() => null) : null;
      const liste = ((r.prospects ?? []) as (Prospect & { prestation: string })[]).map((p) => {
        const item = cat ? prixCatalogue(p.prestation, cat.items) : null;
        const t = tarifer(p.prestation, { tauxHoraire: (m.params as any).taux_horaire ?? null, prix: item?.price ?? (m.params as any).prix ?? null });
        const tva = cat?.tva ?? null;
        return { ...p, tarif: { ...t, prestation: item?.label ?? t.prestation, repere: !item, tva, ttc: tva != null ? Math.round(t.prix * (1 + tva / 100) * 100) / 100 : null } };
      });
      const total = liste.reduce((n, p) => n + p.tarif.prix, 0), reperes = liste.filter((p) => p.tarif.repere).length;
      return { ok: true, text: `Tarifs chiffrés : ${total} € HT si tous signent${reperes ? ` (${reperes} au prix repère, à ajuster : ajoute l'offre dans « Mon catalogue »)` : " (prix de ton catalogue)"}.`, results: { prospects: liste } };
    }
    if (step === "propositions") {
      const demandes = [];
      const tous = ((r.prospects ?? []) as (Prospect & { tarif: Tarif })[]).slice(0, voulu);
      const mails = tous.map((p) => String(p.email ?? "").trim().toLowerCase()).filter(Boolean);
      const refus = lire?.oppositions && mails.length ? await lire.oppositions(m.workspace_id, mails).catch(() => null) : new Set<string>();
      if (!refus) return { ok: false, text: "Liste des oppositions illisible : aucun message préparé, nouvel essai au prochain passage." };
      const ecartes = tous.filter((p) => refus.has(String(p.email ?? "").trim().toLowerCase())).length;
      for (const p of tous.filter((x) => !refus.has(String(x.email ?? "").trim().toLowerCase()))) {
        const d = parseJson<{ objet: string; message: string }>(await ai("propositions", prompts.proposition(cadre, p, p.tarif)));
        if (d?.message) demandes.push({ fournisseur: p.nom, contact: p.email ?? null, langue: "français", objet: d.objet, message: d.message.trim() + PIED_PROSPECTION, statut: "a_valider", type: "prospection" });
      }
      if (!demandes.length) return ecartes && ecartes === tous.length ? { ok: true, text: "Tous les prospects retenus ont refusé d'être contactés : aucun message préparé." } : { ok: false, text: "Messages non rédigés : nouvel essai au prochain passage." };
      const sansMail = demandes.filter((d) => !d.contact).length;
      return { ok: true, attente: true, text: `${demandes.length} messages de prospection prêts, en attente de ta validation (rien n'est envoyé)${sansMail ? ` ; ${sansMail} sans e-mail public, à contacter autrement` : ""}${ecartes ? ` ; ${ecartes} écarté(s) car opposé(s) à la prospection` : ""}.`, results: { demandes } };
    }
  }
  if (step === "cadrer") {
    const c = parseJson<Cadre>(await ai("cadrer", prompts.cadrer(m)));
    if (!c) return { ok: false, text: "Objectif non compris : reformule la mission." };
    if (m.params.budget && c.quantite && !c.budget_unitaire) c.budget_unitaire = Math.round((m.params.budget * 0.45 / c.quantite) * 100) / 100;
    return { ok: true, text: `Objectif cadré : ${c.produit ?? c.offre ?? "à préciser"}${c.quantite ? `, ${c.quantite} unités` : ""}.`, results: { cadre: c } };
  }
  if (step === "rechercher" && m.kind === "fournisseurs") {
    const sources: string[] = [];
    const liste = parseJson<Fournisseur[]>(await ai("rechercher", prompts.rechercherFournisseurs(cadre), { web: true, sources })) ?? [];
    const gardes = garderSources(liste.filter((f) => f?.nom && f?.source), m.simulated ? null : sources).slice(0, 8);
    if (!gardes.length) return { ok: false, text: "Aucun fournisseur vérifiable trouvé : nouvelle recherche au prochain passage." };
    return { ok: true, text: `${gardes.length} fournisseurs trouvés, chacun avec sa source.`, results: { fournisseurs: gardes } };
  }
  if (step === "comparer") {
    const liste: Fournisseur[] = (r.fournisseurs ?? []).map((f: Fournisseur) => ({ ...f, score: scoreFournisseur(f, cadre.budget_unitaire ?? null, cadre.quantite ?? null) }));
    liste.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    return { ok: true, text: `Comparatif fait : meilleur score ${liste[0]?.score ?? 0}/100 (${liste[0]?.nom ?? "aucun"}).`, results: { fournisseurs: liste } };
  }
  if (step === "demandes") {
    const top: Fournisseur[] = (r.fournisseurs ?? []).slice(0, 3);
    const demandes = [];
    for (const f of top) {
      const d = parseJson<{ langue: string; objet: string; message: string }>(await ai("demandes", prompts.demandes(cadre, f)));
      if (d?.message) demandes.push({ fournisseur: f.nom, contact: f.contact ?? null, ...d, statut: "a_valider" });
    }
    if (!demandes.length) return { ok: false, text: "Demandes de devis non rédigées : nouvel essai au prochain passage." };
    return { ok: true, attente: true, text: `${demandes.length} demandes de devis prêtes, en attente de ta validation (rien n'est envoyé).`, results: { demandes } };
  }
  if (step === "rechercher" && m.kind === "opportunites") {
    const sources: string[] = [];
    const liste = (parseJson<{ titre: string; pourquoi: string; source: string; investissement?: number | null; delai_semaines?: number | null }[]>(
      await ai("rechercher", prompts.rechercherOpportunites(m, cadre), { web: true, sources })) ?? []).filter((x) => x?.titre && x?.source);
    const gardes = garderSources(liste, m.simulated ? null : sources).slice(0, 6);
    if (!gardes.length) return { ok: false, text: "Aucune opportunité vérifiable trouvée : nouvelle recherche au prochain passage." };
    return { ok: true, text: `${gardes.length} pistes trouvées, chacune avec sa source.`, results: { opportunites: gardes } };
  }
  if (step === "evaluer") {
    const budget = m.params.budget ?? null;
    const liste = (r.opportunites ?? []).map((o: { investissement?: number | null; delai_semaines?: number | null }) => {
      let s = 50;
      if (budget && o.investissement != null) s += o.investissement <= budget ? 25 : -30;
      if (o.delai_semaines != null) s += o.delai_semaines <= 8 ? 15 : -5;
      return { ...o, score: Math.max(0, Math.min(100, s)) };
    }).sort((a: { score: number }, b: { score: number }) => b.score - a.score);
    return { ok: true, text: `Pistes classées selon ton budget${budget ? ` de ${budget} €` : ""}.`, results: { opportunites: liste } };
  }
  if (step === "analyser") {
    // D'abord la bibliothèque publicitaire officielle de Meta (dates réelles, sans IA) ; la recherche web ne complète que si elle ne suffit pas
    const officielles = lire?.pubsMeta ? (await lire.pubsMeta(String(cadre.offre ?? cadre.produit ?? m.objective).slice(0, 80)).catch(() => [])).slice(0, 6) : [];
    if (officielles.length >= 3) return { ok: true, text: `${officielles.length} publicités relevées dans la bibliothèque publicitaire de Meta.`, results: { pubs_vues: officielles } };
    const sources: string[] = [];
    const vues = (parseJson<{ marque: string; accroche: string; format: string; source: string }[]>(await ai("analyser", prompts.analyserPubs(cadre), { web: true, sources })) ?? []).filter((x) => x?.source);
    const gardees = [...officielles, ...garderSources(vues, m.simulated ? null : sources)].slice(0, 6);
    return { ok: true, text: gardees.length ? `${gardees.length} publicités concurrentes analysées.` : "Peu de publicités publiques trouvées : création à partir de ton offre seule.", results: { pubs_vues: gardees } };
  }
  if (step === "creer") {
    const pubs = (parseJson<{ accroche: string; texte: string; visuel: string; audience: string; appel: string }[]>(await ai("creer", prompts.creerPubs(m, cadre, r.pubs_vues ?? []))) ?? []).filter((p) => p?.accroche).slice(0, 3);
    if (!pubs.length) return { ok: false, text: "Publicités non créées : nouvel essai au prochain passage." };
    return { ok: true, text: `${pubs.length} publicités prêtes à exporter dans ton gestionnaire de publicités (rien n'est diffusé).`, results: { pubs } };
  }
  if (step === "bilan") return { ok: true, text: "Bilan prêt.", results: { bilan_at: new Date().toISOString() } };
  return { ok: false, text: `Étape inconnue : ${step}` };
}

const euros = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;
/** Briefing lisible au retour du membre. Une mission simulée le dit en tête, sans ambiguïté. */
export function briefing(m: Mission): string {
  const r = m.results as Record<string, any>;
  const lignes: string[] = [];
  if (m.simulated) lignes.push("SIMULATION — données fictives de test, aucun fournisseur ni chiffre réel.");
  lignes.push(`${KINDS[m.kind].label} : « ${m.objective} »`);
  lignes.push(`État : ${({ proposee: "en attente de confirmation", active: "en cours", pause: "en pause", terminee: "terminée", arretee: "arrêtée", echec: "en échec" } as const)[m.state]} · ${m.steps_done} étape(s) · coût ${euros(m.spent_eur)} sur ${euros(m.max_eur)} maximum`);
  for (const f of (r.fournisseurs ?? []).slice(0, 5)) lignes.push(`• ${f.nom}${f.pays ? ` (${f.pays})` : ""}${f.score != null ? ` — ${f.score}/100` : ""}${f.prix_unitaire != null ? ` — ${euros(Number(f.prix_unitaire))}/unité` : ""}${f.moq != null ? ` — minimum ${f.moq}` : ""} — ${f.source}`);
  for (const p of (r.prospects ?? []).slice(0, 10)) lignes.push(`• ${p.nom}${p.ville ? ` (${p.ville})` : ""}${p.besoin ? ` — ${p.besoin}` : ""}${p.tarif ? ` — ${p.tarif.prestation} ${p.tarif.prix} € HT, marge ${p.tarif.marge_pct} %` : ""} — ${p.source}`);
  for (const o of (r.opportunites ?? []).slice(0, 5)) lignes.push(`• ${o.titre}${o.score != null ? ` — ${o.score}/100` : ""} — ${o.source}`);
  for (const p of (r.pubs ?? []).slice(0, 3)) lignes.push(`• Pub : « ${p.accroche} » — ${p.audience}`);
  for (const x of (r.signaux ?? []).slice(0, 5)) lignes.push(`• ${x.title}${x.company ? ` — ${x.company}` : ""}${x.note != null ? ` — ${x.note}/100` : ""}${x.deadline ? ` — avant le ${String(x.deadline).slice(0, 10)}` : ""}${x.url ? ` — ${x.url}` : ""}`);
  for (const c of (r.veille?.changements ?? []).slice(0, 5)) lignes.push(`• ${c.nom} a changé (${String(c.quand).slice(0, 10)})${c.resume ? ` : ${c.resume}` : ""}`);
  for (const p of (r.veille?.pubs ?? []).slice(0, 5)) lignes.push(`• Nouvelle pub ${p.marque} (${p.plateforme}) : « ${p.accroche} »${p.lien ? ` — ${p.lien}` : ""}`);
  const attente = (r.demandes ?? []).filter((d: { statut: string }) => d.statut === "a_valider");
  if (attente.length) lignes.push(`À valider : ${attente.length} ${m.kind === "prospection" ? "message(s) de prospection rédigé(s)" : "demande(s) de devis rédigée(s)"}. Rien n'est envoyé sans ton accord.`);
  if (m.kind === "prospection" && !m.simulated && ["pause","terminee"].includes(m.state) && r.prospects?.some((p: { tarif?: unknown }) => p.tarif))
    lignes.push("Pour préparer jusqu’à cinq démos privées et offres indicatives, écris « Démos mission "+m.id+" ».");
  if (m.kind === "prospection" && (r.prospects ?? []).some((p: { tarif?: { repere?: boolean } }) => p.tarif?.repere)) lignes.push("Tarifs : certains sont des repères par défaut, à ajuster avant d'envoyer (ajoute tes offres dans « Mon catalogue »).");
  const dernier = m.journal.at(-1);
  if (dernier) lignes.push(`Dernier passage : ${dernier.text}`);
  return lignes.join("\n");
}

/** IA simulée, déterministe : sert aux tests et aux missions marquées « simulation ». Jamais aux missions réelles. */
export const simulatedAi: Ai = async (step, prompt) => {
  if (step === "cadrer" && /prospection/i.test(prompt)) return JSON.stringify({ secteur: "restaurants", ville: "Paris", nombre: 5, prestation: null, offre: "création de sites" });
  if (step === "rechercher" && /entreprises \(jamais des particuliers\)/.test(prompt)) return JSON.stringify([
    { nom: "Restaurant simulé 1", ville: "Paris", site: null, source: "https://annuaire-simule.test/r1", email: "contact@r1.test", telephone: null, indice: "aucun site (fictif)" },
    { nom: "Restaurant simulé 2", ville: "Paris", site: "https://www.instagram.com/r2simule", source: "https://annuaire-simule.test/r2", email: null, telephone: "01 00 00 00 02", indice: "Instagram seul (fictif)" },
    { nom: "Restaurant simulé 3", ville: "Paris", site: "https://r3-simule.test", source: "https://r3-simule.test", email: "bonjour@r3.test", telephone: null, indice: "site ancien (fictif)" },
    { nom: "Restaurant simulé 1", ville: "Paris", site: null, source: "https://autre-annuaire.test/r1", email: null, telephone: null, indice: "doublon" },
  ]);
  if (step === "propositions") return JSON.stringify({ objet: "Un site pour votre restaurant (simulation)", message: "Bonjour, message de prospection de test simulé." });
  if (step === "cadrer") return JSON.stringify({ produit: /parfum/i.test(prompt) ? "flacons de parfum 50 ml" : "t-shirts coton bio brodés", quantite: 200, budget_unitaire: null, zones: ["Portugal", "Turquie"], cible: "18-35 ans, France", offre: "marque premium" });
  if (step === "rechercher" && /fabricants/.test(prompt)) return JSON.stringify([
    { nom: "Fournisseur simulé A", pays: "Portugal", site: "https://exemple-a.test", source: "https://exemple-a.test/catalogue", moq: 100, prix_unitaire: 4.2, delai_jours: 20, contact: "contact@exemple-a.test" },
    { nom: "Fournisseur simulé B", pays: "Turquie", site: "https://exemple-b.test", source: "https://exemple-b.test/produits", moq: 500, prix_unitaire: 2.9, delai_jours: 35, contact: null },
    { nom: "Fournisseur simulé C", pays: "France", site: "https://exemple-c.test", source: "https://exemple-c.test", moq: 50, prix_unitaire: 7.5, delai_jours: 10, contact: "devis@exemple-c.test" },
  ]);
  if (step === "rechercher") return JSON.stringify([
    { titre: "Piste simulée 1", pourquoi: "Demande en hausse (fictif).", source: "https://exemple-d.test", investissement: 1500, delai_semaines: 4 },
    { titre: "Piste simulée 2", pourquoi: "Concurrence faible (fictif).", source: "https://exemple-e.test", investissement: 9000, delai_semaines: 12 },
  ]);
  if (step === "analyser") return JSON.stringify([{ marque: "Marque simulée", accroche: "Accroche fictive", format: "vidéo", source: "https://exemple-f.test" }]);
  if (step === "creer") return JSON.stringify([1, 2, 3].map((i) => ({ accroche: `Accroche simulée ${i}`, texte: "Texte de test.", visuel: "Visuel de test.", audience: "25-40 ans, France", appel: "Découvrir" })));
  if (step === "demandes") return JSON.stringify({ langue: "français", objet: "Demande de devis (simulation)", message: "Bonjour, message de test simulé." });
  return "{}";
};

export type Demande = { fournisseur: string; contact: string | null; langue?: string; objet: string; message: string; statut: "a_valider" | "validee" | "refusee" | "envoi" | "envoyee"; envoyee_at?: string };
/** Décision du membre sur une demande de devis préparée. Une demande envoyée ne change plus ; rien n'est envoyé ici. */
export function deciderDemande(demandes: Demande[], index: number, action: string, texte?: { objet?: string; message?: string }): Demande[] {
  const d = demandes[index];
  if (!d) throw new RangeError("Demande introuvable");
  if (d.statut === "envoyee" || d.statut === "envoi") throw new RangeError("Demande déjà envoyée");
  const copie = demandes.map((x) => ({ ...x }));
  if (action === "modifier") {
    const objet = String(texte?.objet ?? d.objet).trim().slice(0, 200), message = String(texte?.message ?? d.message).trim().slice(0, 5000);
    if (!objet || message.length < 10) throw new RangeError("Objet ou message vide");
    copie[index] = { ...d, objet, message, statut: "a_valider" };
  } else if (action === "valider") copie[index] = { ...d, statut: "validee" };
  else if (action === "refuser") copie[index] = { ...d, statut: "refusee" };
  else throw new RangeError("Action inconnue");
  return copie;
}

/** Bilan du matin : les missions qui ont avancé depuis hier, en texte simple. null = rien à dire (aucun e-mail). */
export function bilanMatin(missions: Mission[], depuis: Date): { sujet: string; texte: string } | null {
  const recentes = missions.filter((m) => m.journal.some((e) => e.at && new Date(e.at).getTime() >= depuis.getTime()));
  if (!recentes.length) return null;
  const attente = recentes.reduce((n, m) => n + ((m.results as any)?.demandes ?? []).filter((d: { statut: string }) => d.statut === "a_valider").length, 0);
  const sujet = attente ? `Mingoo : ${attente} demande${attente > 1 ? "s" : ""} de devis à valider` : `Mingoo a avancé sur ${recentes.length} mission${recentes.length > 1 ? "s" : ""} cette nuit`;
  const texte = ["Bonjour,", "", "Voici ce que Mingoo a fait pendant ton absence.", "", ...recentes.map(briefing).flatMap((b) => [b, ""]),
    "Rien n'est envoyé, acheté ni signé sans ton accord.", "Pour ne plus recevoir ce bilan, écris à Mingoo « Bilan du matin : non »."].join("\n");
  return { sujet, texte };
}

// ---------------------------------------------------------------- Export Mingoo Ads (lot C7)
// Fichier à importer dans le Gestionnaire de publicités de Meta (Importer des publicités en masse). Seules les colonnes du texte
// publicitaire sont remplies ; objectif, budget, audience et visuels se règlent dans le Gestionnaire, où rien n'est diffusé sans le membre.
export const COLONNES_META = ["Campaign Name", "Ad Set Name", "Ad Name", "Body", "Title", "Link Description", "Link", "Call to Action"];
const APPELS: [RegExp, string][] = [[/achet|commander|boutique|shop/i, "SHOP_NOW"], [/inscri|essai|commencer/i, "SIGN_UP"], [/contact|devis|appel/i, "CONTACT_US"]];
export const appelMeta = (appel: string | null | undefined) => APPELS.find(([r]) => r.test(String(appel ?? "")))?.[1] ?? "LEARN_MORE";
const cellule = (v: unknown) => { const t = String(v ?? "").replace(/\r?\n/g, " ").trim(); return /[",;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };

/** CSV (UTF-8 avec BOM, lisible par Excel) + avertissements à montrer avant l'import. */
export function exportMeta(m: Mission, lien: string | null): { csv: string; avertissements: string[] } {
  const pubs = ((m.results as any)?.pubs ?? []) as { accroche: string; texte: string; audience?: string; appel?: string }[];
  if (!pubs.length) throw new RangeError("Aucune publicité à exporter : la mission n'a pas encore créé ses publicités.");
  const nomCampagne = `Bingoo! - ${m.objective}`.slice(0, 100), avertissements: string[] = [];
  if (!lien) avertissements.push("Ajoute l'adresse de ton site dans la colonne Link avant l'import (ou dans le Gestionnaire).");
  const lignes = pubs.map((p, i) => {
    if (p.accroche.length > 40) avertissements.push(`Pub ${i + 1} : titre de ${p.accroche.length} caractères, il risque d'être coupé à l'affichage.`);
    return [nomCampagne, `${nomCampagne} - ${String(p.audience ?? "audience").slice(0, 60)}`, `Pub ${i + 1} - ${p.accroche.slice(0, 40)}`, p.texte, p.accroche, "", lien ?? "", appelMeta(p.appel)].map(cellule).join(",");
  });
  if (m.simulated) avertissements.unshift("SIMULATION : publicités de test, ne pas importer.");
  avertissements.push("Vérifie les noms de colonnes avec le modèle officiel téléchargé depuis ton Gestionnaire de publicités avant l'import.");
  return { csv: "\ufeff" + [COLONNES_META.join(","), ...lignes].join("\r\n"), avertissements };
}
