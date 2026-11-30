// --- Espace client : étapes d'un dossier, pièces à fournir, documents partagés ---
const aujISO = () => new Date().toISOString().slice(0, 10);
const etapesDe = () => V.etapes ?? ["Dossier ouvert", "Pièces reçues", "En cours", "Terminé"];
const avancement = (c) => { const e = etapesDe(), i = Math.max(0, e.indexOf(c.etape)); return Math.round((100 * i) / Math.max(1, e.length - 1)); };
const piecesDe = (P, c) => P.filter((p) => p.client_nom === c.nom);
function Progression({ c }) { const e = etapesDe(), i = Math.max(0, e.indexOf(c.etape)); return html`<div class="flex items-center gap-1">${e.map((x, k) => html`<div class="min-w-0 flex-1"><div class=${"h-1.5 rounded-full " + (k <= i ? "bg-[var(--c)]" : "bg-slate-200")}></div><p class=${"mt-1 truncate text-[11px] " + (k === i ? "font-semibold text-slate-900" : "text-slate-400")}>${x}</p></div>`)}</div>`; }
