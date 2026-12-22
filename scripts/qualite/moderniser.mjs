// Remet un SaaS d'avant la méthode v2 au niveau du moteur, SANS IA et sur une copie : accès manquants, onglets de gestion, promesses non tenues,
// direction artistique, emblème et page de vente. Usage : node scripts/qualite/moderniser.mjs avant.json apres.json [id,id de parcours en échec]
// N'écrit jamais dans la base : l'appliquer à un SaaS en ligne demande l'accord de son propriétaire.
import { readFileSync, writeFileSync } from "node:fs";
import { completer, contratParcours, retirerPromesses } from "../../supabase/functions/_shared/parcours.mjs";
import { appliquer, choisir, emblemeDe, pageDepuis } from "../../supabase/functions/_shared/direction-artistique.mjs";
export function moderniser(spec, echecs = [], recents = []) {
  const contrat = contratParcours(spec, spec.qualite ?? {}), c = completer(spec, echecs, contrat), texte = [spec.pitch, spec.cible, ...(spec.ecrans ?? []).map((e) => e.titre)].join(" ");
  let s = c.spec; if (!s.page?.sections?.length) s = { ...s, page: pageDepuis(s) };
  if (!s.direction?.id) { const d = choisir({ texte, nom: s.nom, recents }); s = appliquer(s, { ...d, couleur: s.couleur ?? d.couleur }); } // un SaaS déjà connu garde sa couleur
  s = { ...s, embleme: s.embleme ?? emblemeDe(texte) };
  const net = retirerPromesses(s, contratParcours(s, s.qualite ?? {}));
  return { spec: net.spec, corrige: c.poses, promesses_retirees: net.retires };
}
if (process.argv[1]?.endsWith("moderniser.mjs")) {
  const r = moderniser(JSON.parse(readFileSync(process.argv[2])), (process.argv[4] ?? "").split(",").filter(Boolean)); writeFileSync(process.argv[3], JSON.stringify(r.spec));
  console.log(`${r.spec.nom} : univers ${r.spec.direction.nom}, emblème ${r.spec.embleme ?? "aucun"} ; corrigé : ${r.corrige.map((x) => `${x.collection} → ${x.ecran}`).join(", ") || "rien"} ; promesses retirées : ${r.promesses_retirees.length}`);
}
