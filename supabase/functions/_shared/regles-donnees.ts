// Règles de données d'un logiciel, déclarées dans le projet (spec.regles) et appliquées par le serveur à chaque lecture et
// écriture (app-runtime.ts) : on ne compte pas sur l'écran pour les faire respecter.
//   uniques : [{ col, champs: ["date", "heure"], sauf?: { champ, valeurs } }]  → deux fiches ne peuvent pas avoir les mêmes valeurs
//   droits  : [{ col, champ, qui: "nom" | "email" }]                        → un membre (non administrateur) ne voit et ne
//                                                                              modifie que les fiches où ce champ le désigne
//   archives: [{ col }]                                                     → une fiche archivée sort des listes, sans être
//                                                                              supprimée (ses liens restent : factures, affaires…)
export type Regles = { uniques?: { col: string; champs: string[]; sauf?: { champ: string; valeurs: string[] } }[]; droits?: { col: string; champ: string; qui?: "nom" | "email" }[]; archives?: { col: string }[] };

const v = (x: unknown) => String(x ?? "").trim().toLowerCase();
export const reglesDe = (spec: any): Regles => (spec && typeof spec.regles === "object" && spec.regles) || {};

/** La règle d'unicité d'une collection, et la fiche existante qui la contredit (null : rien ne bloque) */
export function conflitUnique(regles: Regles, col: string, data: Record<string, unknown>, existants: { id: string; data: Record<string, unknown> }[], sauf_id?: string) {
  for (const r of regles.uniques ?? []) {
    if (r.col !== col || !r.champs?.length || r.champs.some((c) => !v(data[c]))) continue;
    if (r.sauf && (r.sauf.valeurs ?? []).map(v).includes(v(data[r.sauf.champ]))) continue;
    const autre = existants.find((e) => e.id !== sauf_id && r.champs.every((c) => v(e.data?.[c]) === v(data[c])) && !(r.sauf && (r.sauf.valeurs ?? []).map(v).includes(v(e.data?.[r.sauf.champ]))));
    if (autre) return { regle: r, autre };
  }
  return null;
}
/** Deux enregistrements arrivés en même temps : seule la plus ancienne fiche reste (la suivante est refusée) */
export function perdantSimultane(regles: Regles, col: string, nouvelle: { id: string; at: string; data: Record<string, unknown> }, memes: { id: string; at: string; data: Record<string, unknown> }[]) {
  const conc = memes.filter((m) => m.id !== nouvelle.id && conflitUnique(regles, col, nouvelle.data, [m], nouvelle.id));
  if (!conc.length) return false;
  const tous = [nouvelle, ...conc].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1));
  return tous[0].id !== nouvelle.id;
}
/** Ce qu'un membre a le droit de voir dans une collection : { champ, valeur } à filtrer, ou null (tout) */
export function filtreDroits(regles: Regles, col: string, user: { role?: string; nom?: string | null; email?: string | null }) {
  if (!user || user.role === "admin") return null;
  const r = (regles.droits ?? []).find((x) => x.col === col); if (!r) return null;
  return { champ: r.champ, valeur: String((r.qui === "email" ? user.email : user.nom) ?? "").trim() || "∅" };
}
export const peutVoir = (f: { champ: string; valeur: string } | null, data: Record<string, unknown>) => !f || v(data?.[f.champ]) === v(f.valeur);
export const archivable = (regles: Regles, col: string) => (regles.archives ?? []).some((a) => a.col === col);
export const estArchivee = (data: Record<string, unknown>) => data?._archive === true;
