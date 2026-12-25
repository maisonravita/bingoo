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

// Voix françaises de HeyGen, les plus vivantes d'abord (liste relevée le 25/12/2026) : la première de la liste était la plus neutre.
const VOIX = { male: ["Loïc", "Gaston", "Tanguy", "Benoit"], female: ["Chantal - Warm", "Alexia", "Solange", "Pascale"] };
export const voixPour = (liste, genre) => { const L = (liste ?? []).filter((x) => !genre || x.gender === genre); for (const n of VOIX[genre] ?? [...VOIX.female, ...VOIX.male]) { const v = L.find((x) => String(x.name ?? "").startsWith(n)); if (v) return v; } return L[0] ?? (liste ?? [])[0] ?? null; };
