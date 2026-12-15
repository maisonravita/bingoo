// Projets de test du banc d'essai, construits avec la vraie fabrique de modèles (supabase/functions/_shared/fabrique.js)
// à partir de modèles réels du catalogue : rien n'est écrit à la main, sauf les informations du « client ».
import { readFileSync } from "node:fs";
import { fabrique } from "../../supabase/functions/_shared/fabrique.js";

const CONFIGS = JSON.parse(readFileSync(new URL("../../supabase/functions/_shared/modeles-fabrique.json", import.meta.url), "utf8"));

/** Un projet de site comme ceux de Bingoo! (spec.site.page = { nav, sections }) à partir d'un modèle du catalogue */
export function projetSite(modele, brief = {}) {
  const c = { ...CONFIGS[modele], ...brief, slug: undefined };
  const f = fabrique(c);
  return {
    type: "site", nom: brief.nom ?? c.nom, couleur: f.design?.couleurs?.primary, design: f.design, ecrans: [{ id: "site", titre: "Site" }],
    site: { moteur: "central", metier: c.metier, modele: "vitrine", modele_site: modele, page: { nav: f.nav, images: f.images, sections: f.sections } },
  };
}
export const RESTO = () => projetSite("smash", { nom: "Crousty One", marque: "Crousty One", metier: "Restaurant de riz croustillant" });
export const SALON = () => projetSite("soie", { nom: "Chez Léa", marque: "Chez Léa", metier: "Salon de coiffure" });
