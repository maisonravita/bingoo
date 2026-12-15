// Règles du chantier design (décisions de Jean, 21 nov. 2026) :
//  - Avant tout changement de design d'un site existant, l'apparence précédente est gardée (apparence.ts :
//    garderApparence) et le membre peut y revenir en un clic (« Revenir au design précédent »).
//  - Portfolio : moitié droite du premier écran jamais vide ; jamais de photo qui n'est pas celle du membre.
//  - Coût : sites, au plus +0,01 € par construction (une construction coûte ~1 centime, un pourcentage n'a pas de sens) ;
//    SaaS (~1 €), au plus +20 %.
//  - Une évolution de design ne s'applique qu'aux NOUVELLES constructions (spec.design présent), ou au clic du membre ;
//    jamais aux sites déjà en ligne sans prévenir (un membre peut avoir montré son site).
//  - Aucune régression : une version déjà validée en ligne reste tirable (variantes maison, scripts/design/precalcul.py).
// Système de design de chaque construction (UI UX Pro Max, licence MIT, vendor/ui-ux-pro-max).
// Le générateur Python est exécuté hors ligne (scripts/design/precalcul.py) : 3 variantes par catégorie de produit,
// rangées dans design-systemes.json. Ici, sans IA : trouver la catégorie, tirer une variante que ni ce membre ni les
// derniers projets du même secteur n'ont eue, et la résumer en ~25 lignes pour le plan.
import systemes from "./design-systemes.json" with { type: "json" };

type Variante = {
  style: string; mots: string; effets: string; mode: "light" | "dark";
  couleurs: Record<string, string>; palette_note: string;
  polices: { titres: string; texte: string; humeur: string };
  allure?: string; maison?: boolean;
};
type Systeme = { categorie: string; mots_cles: string; motif: { nom: string; sections: string; cta: string }; eviter: string[]; variantes: Variante[] };
const SYSTEMES = systemes as unknown as Record<string, Systeme>;
const NOMS = Object.keys(SYSTEMES);

const mots = (t: string) => (t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((m) => m.length > 2);

/** La catégorie UI UX Pro Max la plus proche de quelques mots-clés en anglais (fournis par le plan). */
export function categorieDesign(motsCles: string, repli = "SaaS (General)"): string {
  const q = new Set(mots(motsCles));
  if (!q.size) return repli;
  let meilleur = repli, score = 0;
  for (const nom of NOMS) {
    const s = SYSTEMES[nom];
    const titre = mots(nom), cles = mots(s.mots_cles);
    let sc = 0;
    for (const m of q) {
      if (titre.includes(m)) sc += 3;
      else if (cles.includes(m)) sc += 2;
      else if (cles.some((c) => c.startsWith(m) || m.startsWith(c))) sc += 1;
    }
    sc = sc / Math.sqrt(titre.length + 1);
    if (sc > score) { score = sc; meilleur = nom; }
  }
  return meilleur;
}

export type DesignChoisi = {
  source: "ui-ux-pro-max"; categorie: string; variante: number; style: string; mode: "light" | "dark";
  couleurs: Record<string, string>; polices: { titres: string; texte: string };
  motif: string; sections: string; eviter: string[];
  // Variante maison : l'allure Bingoo! d'origine (mise en page de l'en-tête) qui va avec
  allure?: string;
};

/** Tire une des 3 variantes : jamais celle des projets récents du même secteur ni des projets de ce membre, sinon la moins récente. */
// Polices de titre neutres (lisibles mais sans caractère) : avec elles, une page générée ressemble à n'importe quel produit.
// Elles sont remplacées automatiquement par une police de titre qui a de l'allure (toutes disponibles de 400 à 800 chez Google).
const TITRES_NEUTRES = /^(inter|poppins|open sans|roboto|lato|montserrat|arial|helvetica|nunito sans|source sans 3|noto sans)$/i;
// Polices manuscrites ou décoratives : illisibles en titre d'un logiciel ou d'une page de vente
const TITRES_DECORATIFS = /^(great vibes|dancing script|pacifico|satisfy|allura|parisienne|sacramento|lobster|caveat|kaushan script|alex brush|tangerine|cookie|courgette|amatic sc|shadows into light|indie flower|syncopate|lexend mega|poiret one|kalam|playfair display sc|share tech mono|orbitron)$/i;
export const TITRES_CARACTERE = ["Fraunces", "Newsreader", "Playfair Display", "Literata", "Bricolage Grotesque", "Sora", "DM Serif Display"];
export function titresAvecCaractere(titres: string, graine: string): string {
  const t = String(titres ?? "").trim();
  if (!TITRES_NEUTRES.test(t) && !TITRES_DECORATIFS.test(t)) return titres;
  let h = 0; for (const c of graine) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TITRES_CARACTERE[h % TITRES_CARACTERE.length];
}
// Lieux où l'on reçoit (table, hôtel, beauté, bien-être) : un titre à empattements, comme les maisons du métier ; une police
// large ou géométrique y donne un air de produit technique. Le tirage reste stable pour un même projet (graine).
const TITRES_EMPATTEMENTS = ["Fraunces", "Playfair Display", "Newsreader", "Cormorant Garamond", "DM Serif Display", "Lora", "Literata"];
const LIEU_ACCUEIL = /(restaurant|bistrot|brasserie|caf[ée]|traiteur|boulanger|p[âa]tiss|[ée]picerie|cave|h[ôo]tel|g[îi]te|chambre|maison d'h[ôo]tes|coiff|barbier|esth[ée]t|institut|spa\b|massage|onglerie|fleuriste)/i;
export function titresPourLieu<T extends { polices: { titres: string; texte: string } }>(d: T, metier: string, graine: string): T {
  if (!LIEU_ACCUEIL.test(metier ?? "") || /fraunces|playfair|newsreader|garamond|serif|lora|literata|bodoni|crimson|cormorant/i.test(d.polices.titres)) return d;
  let h = 0; for (const c of graine) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { ...d, polices: { ...d.polices, titres: TITRES_EMPATTEMENTS[h % TITRES_EMPATTEMENTS.length] } };
}
export function tirerDesign(categorie: string, dejaVues: { categorie?: string; variante?: number }[] = [], aleatoire = Math.random): DesignChoisi {
  const s = SYSTEMES[categorie] ?? SYSTEMES["SaaS (General)"];
  const n = s.variantes.length;
  const prises = dejaVues.filter((d) => d?.categorie === s.categorie).map((d) => Number(d.variante));
  let libres = [...Array(n).keys()].filter((i) => !prises.includes(i));
  if (!libres.length) {
    // Toutes déjà vues : celle qui a servi le moins récemment (dejaVues est trié du plus récent au plus ancien)
    const ordre = [...Array(n).keys()].sort((a, b) => prises.indexOf(b) - prises.indexOf(a));
    libres = [ordre[0]];
  }
  const i = libres[Math.floor(aleatoire() * libres.length)];
  const v = s.variantes[i];
  return {
    source: "ui-ux-pro-max", categorie: s.categorie, variante: i, style: v.style, mode: v.mode,
    // Texte courant jamais en chasse fixe (lisibilité) : une police de labeur à la place ; la police à chasse fixe reste pour les titres
    couleurs: v.couleurs, polices: { titres: titresAvecCaractere(v.polices.titres, `${s.categorie}-${i}-${Math.floor(aleatoire() * 1e6)}`), texte: /mono|thai|arabic|hebrew|devanagari| jp| kr| sc$| tc$|comic|patrick hand|chakra/i.test(v.polices.texte) ? "Inter" : v.polices.texte },
    motif: s.motif.nom, sections: s.motif.sections, eviter: s.eviter,
    ...(v.allure ? { allure: v.allure } : {}),
  };
}

/** Le résumé injecté dans le plan (~25 lignes, en français). La palette et les polices sont imposées : l'IA ne les choisit plus. */
export function texteDesign(d0: DesignChoisi): string {
  // Un design incomplet (modèle de la bibliothèque sans « eviter » ni « sections », SaaS sans design) ne doit jamais
  // faire tomber le moteur de pages : il retombait alors sur le gabarit de secours (bug du 29 nov. 2026)
  if (!d0?.couleurs) return "";
  const d: any = { categorie: "", style: "", sections: "", eviter: [], ...d0, polices: { titres: "", texte: "", ...(d0.polices ?? {}) } };
  const c = d.couleurs;
  return [
    `SYSTÈME DE DESIGN IMPOSÉ (catégorie « ${d.categorie} », ne pas le changer) :`,
    `- Style : ${d.style} ; mode ${d.mode === "dark" ? "sombre" : "clair"}.`,
    `- Couleurs : principale ${c.primary} (texte dessus ${c.on_primary || "#FFFFFF"}), secondaire ${c.secondary}, accent ${c.accent}, fond ${c.background}, texte ${c.foreground}, cartes ${c.card || c.background}, discret ${c.muted_foreground}, bordures ${c.border}.`,
    `- Polices : titres ${d.polices.titres}, texte ${d.polices.texte}.`,
    d.sections ? `- Structure conseillée : ${d.sections}.` : "",
    Array.isArray(d.eviter) && d.eviter.length ? `- À éviter : ${d.eviter.join(" ; ")}.` : "",
    `- Contrôles : contraste du texte 4,5:1 minimum, focus visible au clavier, aucun emoji à la place d'une icône, curseur pointeur sur tout ce qui se clique, aucun texte ni badge coupé, rien ne déborde à 390 px.`,
  ].filter(Boolean).join("\n");
}

export const NOMBRE_CATEGORIES = NOMS.length;

/** Le design montré dans l'aperçu revient du navigateur avec le projet : il est revérifié avant d'être utilisé
 *  (couleurs hexadécimales, polices au nom simple, catégorie connue), sinon on en tire un nouveau. */
// deno-lint-ignore no-explicit-any
export function designNet(d: any): DesignChoisi | null {
  if (!d || typeof d !== "object" || !SYSTEMES[d.categorie]) return null;
  const couleurs: Record<string, string> = {};
  for (const [k, v] of Object.entries(d.couleurs ?? {})) { if (/^[a-z_]{2,24}$/.test(k) && /^#[0-9a-f]{6}$/i.test(String(v))) couleurs[k] = String(v); }
  if (!couleurs.primary || !couleurs.background) return null;
  const pol = (x: unknown) => /^[A-Za-z0-9 ]{2,40}$/.test(String(x ?? "")) ? String(x) : null;
  const titres = pol(d.polices?.titres), texte = pol(d.polices?.texte);
  if (!titres || !texte) return null;
  const s = SYSTEMES[d.categorie];
  const v = Number.isInteger(d.variante) && d.variante >= 0 && d.variante < s.variantes.length ? d.variante : 0;
  return { source: "ui-ux-pro-max", categorie: s.categorie, variante: v, style: s.variantes[v].style, mode: d.mode === "dark" ? "dark" : "light",
    couleurs, polices: { titres, texte }, motif: s.motif.nom, sections: s.motif.sections, eviter: s.eviter, ...(s.variantes[v].allure ? { allure: s.variantes[v].allure } : {}) };
}
