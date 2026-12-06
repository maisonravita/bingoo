// Groupe B du banc : créer un site depuis une idée, IA coupée, par le vrai code du serveur (supabase/functions/_shared) :
// l'aperçu (ideeApercu, la fonction de la route saas-idee-apercu) puis la construction (specDepuisModele, celle de la route
// projet-gratuit et du mode secours de saas-lancer-idee). Les modèles viennent de la fabrique (comme en production) ou, en CI,
// de la base. Toute tentative d'appel à l'IA est comptée. Rendu dans le vrai Chrome pour ce qui se juge à l'œil.
import { readFileSync } from "node:fs";
import { chargerServeur, tentativesIA } from "./serveur-sans-ia.mjs";
import { fabrique } from "../../supabase/functions/_shared/fabrique.js";

const CONFIGS = JSON.parse(readFileSync(new URL("../../supabase/functions/_shared/modeles-fabrique.json", import.meta.url), "utf8"));
let S = null;
export async function serveur() { S ??= await chargerServeur([["idee.ts", ["ideeApercu"]], ["site-depuis-modele.ts", ["specDepuisModele", "appliquerPrestations"]], ["site-modeles-liste.ts", ["MODELES_SITE", "modeleSiteParId"]]]); return S; }

/** La page d'un modèle de la bibliothèque : fabrique (identique à la base pour ces modèles), sinon la base (CI) */
export async function modeleSpec(id) {
  const c = CONFIGS[id];
  if (c) { const f = fabrique({ ...c }); return { type: "site", nom: c.nom, couleur: f.design?.couleurs?.primary, design: f.design, ecrans: [{ id: "site", titre: "Site" }], site: { metier: c.metier, modele: "vitrine", modele_site: id, page: { nav: f.nav, images: f.images, sections: f.sections } } }; }
  const tok = process.env.SUPABASE_ACCESS_TOKEN, ref = process.env.SUPABASE_REF || "fbsjbnnmzazylmquzryo"; if (!tok) return null;
  const m = (await serveur()).modeleSiteParId(id); if (!m) return null;
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: `select spec from saas_apps where slug = '${m.slug.replace(/'/g, "''")}'` }) });
  return r.ok ? (await r.json())[0]?.spec ?? null : null;
}

/** L'aperçu d'une idée de site (avec les réponses aux questions s'il y en a eu, et le modèle choisi) */
export async function apercu(texte, { reponses = [], modeleSite = null } = {}) { return (await serveur()).ideeApercu("banc", texte, "site", reponses, { modeleSite }).catch((e) => ({ erreur: e.message })); }
/** La construction à partir du modèle choisi dans l'aperçu (sans textes réécrits : IA coupée) */
export async function construire(ap, { nom, modele } = {}) {
  const Sv = await serveur(), id = modele ?? ap.modele_site, m = Sv.modeleSiteParId(id), base = await modeleSpec(id);
  if (!base) { if (process.env.CI) throw new Error(`modèle « ${id} » introuvable dans la base`); return { nonVerifiable: `modèle « ${id} » absent hors CI` }; }
  return { spec: Sv.specDepuisModele(base, m, { modele: id, nom: nom ?? ap.nom, couleur: null, textes: [], texte: "", apercu: ap }, new Map()), base };
}
export { tentativesIA };
