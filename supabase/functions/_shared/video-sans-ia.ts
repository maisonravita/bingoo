// Vidéos sans IA, côté serveur (chat de l'atelier) : la vidéo créée reçoit ce que la phrase demandait (prix exact mis en
// avant, durée pile, sans musique, vrais écrans, marque), et une retouche calculée dans le navigateur (src/lib/videoChat.js)
// est vérifiée ici avant de devenir une nouvelle version. Rien ici n'appelle l'IA.

const TYPES = new Set(["telephone", "personnage", "image", "ecran_vitre", "ecran_zoom", "ecran_cascade", "ecran_defile", "ecran_split", "ecran_mur", "ecran_curseur", "ecran_telephone", "impact", "liste", "choix", "rature", "mots", "objet", "pilules", "compteur", "barres", "pastille", "cartes", "aplat", "logo"]);
const DUREES: Record<string, number> = { telephone: 3.8, personnage: 3.8, image: 3.2, ecran_vitre: 3.2, ecran_zoom: 3.4, ecran_cascade: 3.2, ecran_defile: 3.4, ecran_split: 3, ecran_mur: 3, ecran_curseur: 3.4, ecran_telephone: 3.2, impact: 1.4, liste: 3.2, choix: 3, rature: 2.8, mots: 2.6, objet: 3.2, pilules: 3.2, compteur: 2.8, barres: 3, pastille: 1.8, cartes: 2.8, aplat: 2.2, logo: 3 };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const dureeScene = (s: any) => clamp(Number(s?.duree) || DUREES[s?.type] || 2.6, 0.8, 5);
export const dureeTotale = (sc: any) => +((sc?.scenes ?? []) as any[]).reduce((a, s) => a + dureeScene(s), 0).toFixed(3);
const r2 = (x: number) => Math.round(x * 100) / 100;
const hex = (h: unknown) => (/^#[0-9a-f]{6}$/i.test(String(h ?? "")) ? String(h) : null);

/** Durées ajustées pour une durée totale exacte (mêmes règles que le navigateur) ; null si impossible */
export function fixerDuree(scenes: any[], total: number, fixes = new Set<number>()): any[] | null {
  const L = scenes.map(dureeScene), libres = L.map((_, i) => i).filter((i) => !fixes.has(i));
  const reste = total - [...fixes].reduce((a, i) => a + L[i], 0);
  if (!libres.length || reste < libres.length * 0.8 - 1e-9 || reste > libres.length * 5 + 1e-9) return null;
  const D = [...L]; let ouvertes = [...libres];
  for (let k = 0; k < 12 && ouvertes.length; k++) {
    const dispo = reste - libres.filter((i) => !ouvertes.includes(i)).reduce((a, i) => a + D[i], 0), somme = ouvertes.reduce((a, i) => a + L[i], 0);
    let bloque = false;
    for (const i of ouvertes) { D[i] = L[i] * dispo / somme; if (D[i] < 0.8) { D[i] = 0.8; bloque = true; } else if (D[i] > 5) { D[i] = 5; bloque = true; } }
    if (!bloque) break;
    ouvertes = ouvertes.filter((i) => D[i] > 0.8 && D[i] < 5);
  }
  for (const i of libres) D[i] = r2(D[i]);
  const ecart = r2(total - D.reduce((a, x) => a + x, 0)), j = [...libres].sort((a, b) => D[b] - D[a])[0]; D[j] = r2(D[j] + ecart);
  return scenes.map((s, i) => ({ ...s, duree: D[i] }));
}

type Marque = { nom?: string | null; couleur?: string | null; logo?: string | null };
type Extras = { prix?: { texte: string; valeur: string }; duree?: number; sansMusique?: boolean; ecrans?: string[] };

/** La vidéo créée sans IA reçoit ce que la phrase demandait, et la marque du membre */
export function appliquerCreation(sc: any, { extras = {}, marque = {}, modele = null, logosOk = (_: string) => false }: { extras?: Extras; marque?: Marque; modele?: any; logosOk?: (u: string) => boolean }) {
  const s = JSON.parse(JSON.stringify(sc)); s.scenes = Array.isArray(s.scenes) ? s.scenes : [];
  // Montage d'un modèle : seuls les champs de marque changent (nom, couleur, logo), et le nom du modèle dans ses textes
  if (marque.nom) {
    const ancien = modele?.nom ? String(modele.nom) : null;
    if (ancien) {
      const re = new RegExp(ancien.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), rem = (x: unknown) => (typeof x === "string" ? x.replace(re, String(marque.nom)) : x);
      for (const e of s.scenes) { for (const k of ["texte", "avant", "accent", "legende"]) if (e[k]) e[k] = rem(e[k]); if (Array.isArray(e.items)) e.items = e.items.map((x: any) => (typeof x === "string" ? rem(x) : { ...x, texte: rem(x?.texte) })); }
    }
    s.nom = String(marque.nom).slice(0, 40);
  }
  if (hex(marque.couleur)) s.couleur = hex(marque.couleur);
  if (marque.logo && logosOk(String(marque.logo))) s.logo = String(marque.logo);
  // Le prix exact, en grand, juste après l'ouverture
  if (extras.prix?.valeur) s.scenes.splice(Math.min(1, s.scenes.length), 0, { type: "mots", texte: `${String(extras.prix.texte ?? "").slice(0, 40)} ${String(extras.prix.valeur).slice(0, 16)}`.trim(), accent: String(extras.prix.valeur).slice(0, 16) });
  // Ses vrais écrans, filmés (le lecteur prend les captures de son logiciel)
  if (Array.isArray(extras.ecrans) && extras.ecrans.length) {
    const ecr = extras.ecrans.map((x) => String(x).slice(0, 40)).slice(0, 3);
    s.scenes.splice(Math.min(2, s.scenes.length), 0, { type: "ecran_vitre", ecran: ecr[0], texte: ecr[0] }, ...(ecr[1] ? [{ type: "ecran_split", ecrans: ecr.slice(1, 3), texte: ecr[1] }] : []));
  }
  if (extras.sansMusique) s.musique = "aucune";
  if (Number(extras.duree) > 0) { const n = fixerDuree(s.scenes, Number(extras.duree)); if (n) { s.scenes = n; s.durees_fixes = true; } }
  return s;
}

const TEXTE = (x: unknown, n = 140) => (x == null ? undefined : String(x).replace(/\s+/g, " ").trim().slice(0, n));
/** Une retouche calculée dans le navigateur, vérifiée avant d'être gardée. Tout ce qui n'est pas une retouche permise
 *  (nom, allure, police, produit, images, lien…) reste celui de la version d'origine. */
export function scriptVerifie(ancien: any, nouveau: any, logosOk: (u: string) => boolean): any {
  if (!nouveau || typeof nouveau !== "object" || !Array.isArray(nouveau.scenes)) throw new Error("Vidéo invalide");
  if (!nouveau.scenes.length || nouveau.scenes.length > 16) throw new Error("Une vidéo a de 1 à 16 scènes");
  const ancImages = new Set(((ancien?.scenes ?? []) as any[]).map((e) => e?.image).filter(Boolean));
  const scenes = nouveau.scenes.map((e: any) => {
    if (!e || !TYPES.has(String(e.type))) throw new Error(`Type de scène inconnu : ${String(e?.type).slice(0, 20)}`);
    const o: any = { type: String(e.type) };
    for (const k of ["texte", "avant", "accent", "legende", "sous", "style", "fond", "icone", "ecran"]) if (e[k] != null) o[k] = TEXTE(e[k]);
    if (e.valeur != null) o.valeur = TEXTE(e.valeur, 16); if (e.suffixe != null) o.suffixe = TEXTE(e.suffixe, 8);
    if (Array.isArray(e.items)) o.items = e.items.slice(0, 10).map((x: any) => (typeof x === "string" ? TEXTE(x, 60) : { texte: TEXTE(x?.texte, 60) ?? "", ...(x?.icone ? { icone: TEXTE(x.icone, 20) } : {}) }));
    if (Array.isArray(e.ecrans)) o.ecrans = e.ecrans.slice(0, 4).map((x: unknown) => TEXTE(x, 40));
    if (e.duree != null) { const d = Number(e.duree); if (!(d >= 0.8 - 1e-9 && d <= 5 + 1e-9)) throw new Error("Une scène dure de 0,8 à 5 secondes"); o.duree = r2(d); }
    if (e.transition != null) { if (!["vague", "fondu"].includes(String(e.transition))) throw new Error("Transition inconnue"); o.transition = String(e.transition); }
    if (e.image != null) { if (!ancImages.has(e.image)) throw new Error("Image inconnue"); o.image = e.image; }
    return o;
  });
  const out: any = { ...ancien, scenes };
  if (nouveau.couleur !== undefined) out.couleur = hex(nouveau.couleur) ?? ancien?.couleur;
  if (nouveau.logo !== undefined) { if (nouveau.logo && nouveau.logo !== ancien?.logo && !logosOk(String(nouveau.logo))) throw new Error("Logo invalide"); out.logo = nouveau.logo || undefined; }
  if (nouveau.musique === "aucune") out.musique = "aucune"; else delete out.musique;
  if (nouveau.transition === "fondu") out.transition = "fondu"; else delete out.transition;
  if (nouveau.durees_fixes) out.durees_fixes = true; else delete out.durees_fixes;
  if (Number(nouveau.duree_cible) > 0) { const c = Number(nouveau.duree_cible); if (Math.abs(dureeTotale(out) - c) > 0.011) throw new Error(`La vidéo doit durer ${c} s`); out.duree_cible = c; } else delete out.duree_cible;
  delete out.note;
  return out;
}
