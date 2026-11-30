// --- Fidélité : points gagnés à chaque passage, récompenses échangées contre des points ---
const pointsPour = (montant) => Math.floor((Number(montant) || 0) * (Number(V.points_par_euro) || 1));
const aujISO = () => new Date().toISOString().slice(0, 10);
const niveauDe = (c) => { const v = Number(c.visites) || 0; return v >= 20 ? ["Fidèle", "violet"] : v >= 8 ? ["Régulier", "bleu"] : v >= 2 ? ["Habitué", "vert"] : ["Nouveau", "gris"]; };
function CarteFidelite({ c, R }) {
  const prochaine = [...R].sort((a, b) => a.points - b.points).find((r) => r.points > (Number(c.points) || 0));
  const pct = prochaine ? Math.min(100, Math.round((100 * (Number(c.points) || 0)) / prochaine.points)) : 100;
  return html`<div class="relative overflow-hidden rounded-3xl bg-[var(--c)] p-6 text-white shadow-lg"><div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10"></div><div class="absolute -bottom-16 right-10 h-40 w-40 rounded-full bg-white/10"></div>
    <p class="text-sm text-white/70">Carte de fidélité</p><p class="mt-1 text-lg font-semibold">${c.nom}</p>
    <p class="mt-5 text-5xl font-bold">${fmt.num(c.points)} <span class="text-lg font-medium text-white/80">points</span></p>
    <div class="mt-4 h-2 rounded-full bg-white/20"><div class="h-2 rounded-full bg-white" style=${"width:" + pct + "%"}></div></div>
    <p class="mt-2 text-sm text-white/80">${prochaine ? "Plus que " + fmt.num(prochaine.points - (Number(c.points) || 0)) + " points pour : " + prochaine.nom : "Toutes les récompenses sont débloquées !"}</p>
  </div>`;
}
