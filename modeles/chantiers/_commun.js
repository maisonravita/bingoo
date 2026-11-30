// --- Suivi de chantier : avancement par tâches, budget, retard ---
const aujISO = () => new Date().toISOString().slice(0, 10);
const tachesDe = (T, c) => T.filter((t) => t.chantier_id === c.id || t.chantier_nom === c.nom);
const avancementDe = (T, c) => { const L = tachesDe(T, c); return L.length ? Math.round((100 * L.filter((t) => t.fait).length) / L.length) : 0; };
const depenseDe = (D, c) => D.filter((d) => d.chantier_id === c.id || d.chantier_nom === c.nom).reduce((s, d) => s + (Number(d.montant) || 0), 0);
const etatDe = (T, c) => c.statut === "termine" ? ["Terminé", "vert"] : c.debut > aujISO() ? ["À venir", "gris"] : c.fin_prevue < aujISO() ? ["En retard", "rouge"] : ["En cours", "bleu"];
function Barre({ v, ton }) { return html`<div class="h-2 rounded-full bg-slate-100"><div class=${"h-2 rounded-full " + (ton || "bg-[var(--c)]")} style=${"width:" + Math.min(100, Math.max(0, v)) + "%"}></div></div>`; }
function ChoixChantier({ C, id, set }) { return html`<div class="min-w-[260px]"><${ui.Select} label="Chantier" value=${id} onChange=${set} options=${C.map((c) => [c.id, c.nom + " · " + c.client])}/></div>`; }
