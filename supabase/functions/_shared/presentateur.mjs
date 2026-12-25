// Présentateur HeyGen des vidéos : il appartient au PROJET (dossier), jamais au compte. Deux projets d'un même membre ont chacun le leur.
import { refProjet } from "./faisabilite-regles.mjs";
const lire = (a) => { const id = a?.id; return typeof id === "string" && /^groupe:[a-z0-9]{6,64}$/i.test(id) ? { id, nom: String(a.nom ?? "").slice(0, 40) } : null; };
const domaine = (x) => String(x ?? "").trim().toLowerCase().replace(/^www\./, "");
/** dossier = { reference, brouillon } du SaaS concerné. Le parcours ouvert ne compte que s'il est celui de ce projet (il est alors le plus à jour). */
export function presentateurProjet(profil, dossier) {
  const d = profil?.onboarding_v1;
  if (dossier && domaine(refProjet(d)) !== domaine(dossier.reference)) return lire(dossier.brouillon?.avatarUgc);
  return lire(d?.avatarUgc);
}
export const lirePresentateurServeur = lire;
