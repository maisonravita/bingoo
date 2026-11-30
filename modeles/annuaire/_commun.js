// --- Annuaire : fiches de professionnels, catégories, villes ---
const aujISO = () => new Date().toISOString().slice(0, 10);
const villesDe = (F) => [...new Set(F.map((f) => f.ville).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
const catsDe = (F) => (V.categories ?? []).concat([...new Set(F.map((f) => f.categorie).filter((c) => c && !(V.categories ?? []).includes(c)))]);
const ST_FICHE = { a_valider: ["À valider", "violet"], publiee: ["Publiée", "vert"], masquee: ["Masquée", "gris"] };
function Etoiles({ n }) { const v = Math.round(Number(n) || 0); return html`<span class="text-amber-500" aria-label=${v + " sur 5"}>${"★".repeat(v)}<span class="text-slate-300">${"★".repeat(5 - v)}</span></span>`; }
