// Échéance qui revient (ramonage, entretien, contrôle, vaccin) : « rappel par e-mail chaque année ». Suie (ramoneurs, 25 déc. 2026) le vendait et rien ne l'envoyait.
// Une seule description, déduite des données, appliquée par le serveur : le travail fait repousse la date, et le client est prévenu avant. Sans IA.
const liste = (x) => Array.isArray(x) ? x : [], plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const rac = (t) => plat(t).split(/[_\s]+/).map((m) => m.replace(/(aux|x|s)$/, "")).join("_"), jour = (x) => String(x ?? "").slice(0, 10), REGLAGE = /reglage|parametre|preference/;
const ch = (c, r, types) => liste(c?.champs).find((f) => r.test(f.nom) && (!types || types.includes(f.type)))?.nom ?? null;
const nomDe = (c) => ch(c, /^(nom|nom_complet|titre|libelle)$/) ?? (liste(c?.champs).find((x) => !/_id$|^(jeton|token)/.test(x.nom)) ?? c?.champs?.[0])?.nom ?? null;
const lien = (c, cible) => { const f = liste(c?.champs).find((x) => x.type === "texte" && rac(x.nom.replace(/_(id|nom)$/, "")) === rac(cible.nom)); return f ? { champ: f.nom, col: cible.nom, nom: nomDe(cible), parId: /_id$/.test(f.nom) } : null; };
const statutDe = (c) => liste(c?.champs).find((f) => f.type === "choix" && /^(statut|etape|etat)/.test(f.nom) && liste(f.valeurs).length > 1);
const FAIT = /realis|effectu|termin|\bfait|honor|\bfini/;
export const plusMois = (j, n) => { const d = new Date(jour(j) + "T12:00Z"), q = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(q, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return d.toISOString().slice(0, 10); };
const plusJours = (j, n) => new Date(Date.parse(jour(j) + "T12:00Z") + n * 864e5).toISOString().slice(0, 10);

/** { col, dernier, prochain, mois, client, source, suivi, … } ou null. Il faut les deux dates : la dernière fois et la prochaine. */
export function echeanceDe(spec) {
  const cols = liste(spec?.collections), reg = cols.find((c) => REGLAGE.test(c.nom));
  for (const c of cols) { if (REGLAGE.test(c.nom)) continue;
    const dernier = ch(c, /^(date_)?(du_)?derni(er|ere)(_|$)|_derni(er|ere)$/, ["date"]), prochain = ch(c, /^(date_)?(prochain|prochaine)(_|$)|^(date_)?(relance|echeance)$/, ["date"]); if (!dernier || !prochain || dernier === prochain) continue;
    const kc = cols.find((x) => x !== c && lien(c, x) && ch(x, /^email/)), soi = ch(c, /^email/); if (!kc && !soi) continue;
    const client = kc ? { ...lien(c, kc), email: ch(kc, /^email/) } : null, porte = kc ?? c, refus = ch(porte, /rappel|relance|accord_mail/, ["booleen"]);
    const src = cols.map((x) => ({ x, l: x !== c && lien(x, c), s: statutDe(x), d: ch(x, /^(date|debut|date_debut|date_rdv|date_intervention)$/, ["date"]) })).find((y) => y.l && y.d && y.s && liste(y.s.valeurs).some((v) => FAIT.test(plat(v))));
    const sv = cols.map((x) => ({ x, l: x !== c && x !== src?.x && lien(x, c), s: statutDe(x), e: ch(x, /^(date_)?(echeance|relance|rappel)$/, ["date"]) })).find((y) => y.l && y.e && y.s && y.s.valeurs.some((v) => /relanc|prevenu|envoye|rappele/.test(plat(v)) && !/^(a |non)/.test(plat(v))));
    const vS = sv && { neuf: sv.s.valeurs[0], fait: sv.s.valeurs.find((v) => /relanc|prevenu|envoye|rappele/.test(plat(v)) && !/^(a |non)/.test(plat(v))) };
    return { col: c.nom, label: c.label ?? c.nom, dernier, prochain, mois: 12, objet: ch(c, /^(type|nom|titre|modele|libelle)/), client, email: soi, refus, delai: reg && ch(reg, /delai.*(rappel|relance)|(rappel|relance).*jours/, ["nombre"]) ? { col: reg.nom, champ: ch(reg, /delai.*(rappel|relance)|(rappel|relance).*jours/, ["nombre"]) } : null, message: reg && ch(reg, /(message|texte).*(rappel|relance)/, ["texte"]) ? { col: reg.nom, champ: ch(reg, /(message|texte).*(rappel|relance)/, ["texte"]) } : null,
      source: src ? { col: src.x.nom, lien: src.l, date: src.d, statut: src.s.nom, faits: src.s.valeurs.filter((v) => FAIT.test(plat(v))) } : null,
      suivi: sv && vS.fait !== vS.neuf ? { col: sv.x.nom, lien: sv.l, echeance: sv.e, statut: sv.s.nom, ...vS, le: ch(sv.x, /envoi|envoye|relance_le|date_relance/, ["date"]), client: kc ? lien(sv.x, kc) : null } : null };
  }
  return null;
}
/** La prochaine date se calcule seule quand la dernière change, sauf si le professionnel vient de l'écrire lui-même. */
export function deriverEcheance(e, col, { avant = null, apres }) {
  if (!e || col !== e.col || !jour(apres[e.dernier])) return apres;
  const change = String(avant?.[e.dernier] ?? "") !== String(apres[e.dernier] ?? ""), ecrite = apres[e.prochain] && String(avant?.[e.prochain] ?? "") !== String(apres[e.prochain]);
  return !apres[e.prochain] || (change && avant && !ecrite) ? { ...apres, [e.prochain]: plusMois(apres[e.dernier], e.mois) } : apres;
}
/** Le travail vient d'être fait : la fiche à mettre à jour. null si rien à faire. */
export const travailFait = (e, col, avant, apres) => e?.source?.col === col && e.source.faits.includes(apres[e.source.statut]) && !e.source.faits.includes(avant?.[e.source.statut]) && apres[e.source.lien.champ] && jour(apres[e.source.date]) ? { lien: e.source.lien, valeur: String(apres[e.source.lien.champ]), date: jour(apres[e.source.date]) } : null;
/** Les dates à prévenir aujourd'hui : de sept jours de retard jusqu'au délai choisi. */
export const fenetre = (delai, auj) => [plusJours(auj, -7), plusJours(auj, Math.max(0, Math.min(90, Number.isFinite(delai) ? delai : 15)))];
