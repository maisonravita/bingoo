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

// Un présentateur par métier, tenue et décor compris : créé chez HeyGen au premier membre qui en a besoin, puis réutilisé pour tous les SaaS du métier.
// Rangé dans app_secrets « ugc_tenue_<métier> » (studio-ugc.ts → preparerPresentateur). Tant qu'il n'existe pas : le présentateur de la bibliothèque.
const SCENE = "Photorealistic vertical portrait, eye-level, waist-up, facing the camera with a natural friendly expression, mouth closed, hands free and relaxed, soft daylight, real skin texture, shot on a phone, uncluttered background slightly out of focus, no text, no logo, no brand.";
export const TENUES = {
  batiment: ["Marc", "homme", "French craftsman in his forties, short beard, sturdy charcoal work jacket over a grey t-shirt, standing in a house under renovation with a fireplace, a ladder and tools behind him"],
  maintenance: ["Karim", "homme", "French maintenance technician in his thirties, navy work polo, standing in a tidy workshop with tool racks and a machine behind him"],
  transport: ["Yann", "homme", "French mover in his thirties, plain dark green work t-shirt and gloves in the back pocket, standing beside an open white van loaded with cardboard boxes in a residential street"],
  creatif: ["Lise", "femme", "French photographer in her thirties, relaxed linen shirt, camera strap on the shoulder, standing in a bright photo studio with a paper backdrop and a softbox"],
  evenement: ["Inès", "femme", "French event planner in her thirties, elegant simple blouse, standing in a reception venue being set up, round tables, flowers and string lights behind her"],
  restauration: ["Hugo", "homme", "French restaurant owner in his forties, dark apron over a rolled-up shirt, standing in a small bistro dining room with wooden tables and the pass behind him"],
  beaute: ["Clara", "femme", "French beauty salon owner in her thirties, simple black tunic, standing in a bright salon with mirrors, plants and shelves of towels"],
  sport: ["Théo", "homme", "French fitness coach in his late twenties, plain sports t-shirt, standing in a small gym with kettlebells and mats behind him"],
  association: ["Nadia", "femme", "French sports club manager in her forties, casual zip sweater, standing in a community gymnasium hall with benches and equipment behind her"],
  animaux: ["Julie", "femme", "French dog groomer in her thirties, plain teal work smock, standing in a clean grooming salon with a calm dog sitting on a table behind her"],
  formation: ["Samuel", "homme", "French trainer in his forties, casual shirt, standing in a small training room with a whiteboard and tables behind him"],
  recrutement: ["Sophie", "femme", "French recruiter in her thirties, smart casual blazer, standing in a bright open office with a glass meeting room behind her"],
  immobilier: ["Anne", "femme", "French property manager in her forties, simple light coat, holding keys, standing in a bright empty Parisian apartment with parquet floor and tall windows"],
  conseil: ["Paul", "homme", "French independent consultant in his thirties, knit sweater over a shirt, standing in a small home office with a desk, a laptop and shelves behind him"],
  commerce: ["Manon", "femme", "French shop owner in her thirties, denim apron, standing in a small independent shop with wooden shelves and the counter behind her"],
};
export const promptTenue = (metier) => TENUES[metier] ? `${TENUES[metier][2]}. ${SCENE}` : null;
/** Lit la ligne d'un métier : le présentateur prêt à l'emploi, sinon null. */
export const tenueMetier = (valeur, metier) => { let t = null; try { t = JSON.parse(valeur || "null"); } catch { return null; } return t?.etat === "pret" && /^[\w-]{16,64}$/.test(t.id ?? "") ? { id: `tenue:${t.id}`, nom: TENUES[metier?.id]?.[0] ?? "", genre: TENUES[metier?.id]?.[1] } : null; };

const MOTEURS = ["heygen-avatar-6-turbo", "heygen-avatar-6"];
export const moteurDe = (look) => { const m = look?.supported_api_engines ?? []; return MOTEURS.find((x) => m.includes(x)) ?? m[0] ?? ""; };
/** Même personne, autre tenue et autre cadrage à chaque vidéo : la première tenue en portrait, puis les suivantes, toujours au même moteur (donc au même prix). Une seule tenue : elle resservira. */
export function tenuePour(looks, rang = 0) {
  const portraits = (looks ?? []).filter((x) => x.preferred_orientation === "portrait"), L = portraits.length ? portraits : looks ?? [], memes = L.filter((x) => moteurDe(x) === moteurDe(L[0]));
  return memes[rang % (memes.length || 1)] ?? null;
}
