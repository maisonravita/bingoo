// Trafic Supabase : prévenir avant le dépassement, pas après (25 déc. 2026 : 207 % découverts le jour même). Règle pure, testée dans tests/consommation.mjs.
// jours : { "2026-12-28": { direct: Mo, cache: Mo } }, écrits chaque nuit par scripts/consommation.mjs. Le cycle de facturation commence le 28.
export const JOUR_CYCLE = 28;
export const debutCycle = (t) => { const d = new Date(t), m = d.getUTCDate() >= JOUR_CYCLE ? d.getUTCMonth() : d.getUTCMonth() - 1; return Date.UTC(d.getUTCFullYear(), m, JOUR_CYCLE); };
export function bilanTrafic(jours, { limiteGo = 5, maintenant = Date.now() } = {}) {
  const debut = debutCycle(maintenant), dates = Object.keys(jours ?? {}).sort(), dernier = dates.at(-1), alertes = [], fin = new Date(debut); fin.setUTCMonth(fin.getUTCMonth() + 1);
  if (!dernier || maintenant - Date.parse(dernier) > 3 * 864e5) return { alertes: ["aucune mesure depuis plus de 3 jours : le relevé de nuit (GitHub, « Test de nuit ») ne passe plus"], direct: null, cache: null };
  const du = dates.filter((d) => Date.parse(d) >= debut), out = {};
  for (const [k, nom] of [["direct", "trafic"], ["cache", "trafic en cache"]]) {
    const total = du.reduce((t, d) => t + (Number(jours[d][k]) || 0), 0) / 1024, moyenne = du.length ? total / du.length : 0, prevu = total + moyenne * Math.max(0, (fin - maintenant) / 864e5), part = total / limiteGo; out[k] = { go: Math.round(total * 100) / 100, prevu: Math.round(prevu * 100) / 100 };
    if (part >= 0.8) alertes.push(`${nom} : ${total.toFixed(1)} Go sur ${limiteGo} (${Math.round(part * 100)} %)`);
    else if (du.length >= 3 && prevu > limiteGo) alertes.push(`${nom} : au rythme actuel, ${prevu.toFixed(1)} Go à la fin du cycle pour ${limiteGo} autorisés`);
  }
  return { alertes, ...out };
}
