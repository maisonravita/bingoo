// Remet un SaaS d'avant la méthode v2 au niveau du moteur, SANS IA et sur une copie : accès manquants, onglets de gestion, promesses non tenues,
// direction artistique, emblème et page de vente. Usage : node scripts/qualite/moderniser.mjs avant.json apres.json [id,id de parcours en échec]
// N'écrit jamais dans la base : l'appliquer à un SaaS en ligne demande l'accord de son propriétaire.
import { readFileSync, writeFileSync } from "node:fs";
import { signe } from "../../supabase/functions/_shared/signe.mjs";
import { completer, contratParcours, retirerPromesses } from "../../supabase/functions/_shared/parcours.mjs";
import { appliquer, CADRES, choisir, emblemeDe, pageDepuis, soignerCode } from "../../supabase/functions/_shared/direction-artistique.mjs";
const FORMES = [{ id: "journee", donnees: ["rendez_vous", "membres", "services", "horaires"], ecran: /agenda/ }, { id: "boite", donnees: ["opportunites", "brouillons", "subreddits", "produits"], ecran: /accueil/ }, { id: "occupation", donnees: ["villas", "demandes"], ecran: /villas/ },
  { id: "indicateurs", donnees: ["mesures", "alertes", "sources"], ecran: /tableau/ }, { id: "chemin", donnees: ["cours", "lecons", "resultats"], ecran: /apprendre/ }, { id: "couloirs", donnees: ["postes", "candidatures", "relances", "placements"], ecran: /accueil/ }];
export function moderniser(spec, echecs = [], recents = []) {
  const contrat = contratParcours(spec, spec.qualite ?? {}), c = completer(spec, echecs, contrat), texte = [spec.pitch, spec.cible, ...(spec.ecrans ?? []).map((e) => e.titre)].join(" ");
  let s = c.spec; if (!s.page?.sections?.length) s = { ...s, page: pageDepuis(s) };
  if (!s.direction?.id) { const d = choisir({ texte, nom: s.nom, recents }); s = appliquer(s, { ...d, couleur: s.couleur ?? d.couleur }); } // un SaaS déjà connu garde sa couleur
  s = { ...s, embleme: s.embleme ?? emblemeDe(texte), signe: signe(s.direction.id, s.nom) };
  if (s.demo && !s.demo_ancre) s = { ...s, demo_ancre: new Date().toISOString().slice(0, 10) }; // les exemples restent calés sur aujourd'hui
  s = { ...s, cadre: s.cadre ?? CADRES[s.direction.id] ?? null };
  // Écran d'accueil remplacé par la composition de son métier, quand les données sont exactement celles qu'elle attend
  const noms = new Set((s.collections ?? []).map((x) => x.nom)), forme = FORMES.find((f) => f.donnees.every((n) => noms.has(n))), hote = forme && s.ecrans.find((e) => !e.public && forme.ecran.test(e.id));
  if (hote) s = { ...s, composants: "pro", ecrans: s.ecrans.map((e) => e === hote ? { ...e, code: readFileSync(new URL(`../../modeles/_metiers/${forme.id}.js`, import.meta.url), "utf8") } : e) };
  // Un écran qui s'ouvre sur une colonne vide montre d'abord l'élément le plus avancé
  s = { ...s, ecrans: s.ecrans.map((e) => ({ ...e, ...(e.code ? { code: e.code.replace("const o = opRows.find((x) => x.id === sel);", 'const o = opRows.find((x) => x.id === sel) || opRows.find((x) => x.statut === "Brouillon prêt");') } : {}) })) };
  s = { ...s, ecrans: s.ecrans.map((e) => e.code ? { ...e, code: soignerCode(e.code) } : e) };
  const net = retirerPromesses(s, contratParcours(s, s.qualite ?? {}));
  return { spec: net.spec, corrige: c.poses, promesses_retirees: net.retires };
}
if (process.argv[1]?.endsWith("moderniser.mjs")) {
  const r = moderniser(JSON.parse(readFileSync(process.argv[2])), (process.argv[4] ?? "").split(",").filter(Boolean)); writeFileSync(process.argv[3], JSON.stringify(r.spec));
  console.log(`${r.spec.nom} : univers ${r.spec.direction.nom}, emblème ${r.spec.embleme ?? "aucun"} ; corrigé : ${r.corrige.map((x) => `${x.collection} → ${x.ecran}`).join(", ") || "rien"} ; promesses retirées : ${r.promesses_retirees.length}`);
}
