// --- Billetterie : places restantes, code de billet ---
const aujISO = () => new Date().toISOString().slice(0, 10);
const vendus = (B, e) => B.filter((b) => (b.evenement_id === e.id || b.evenement_titre === e.titre) && b.statut !== "annule").reduce((s, b) => s + (Number(b.quantite) || 0), 0);
const restantes = (B, e) => Math.max(0, (Number(e.places) || 0) - vendus(B, e));
const codeBillet = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const dateLongue = (e) => new Date(e.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + (e.heure ? " à " + e.heure : "");
function Jauge({ n, max }) { const p = max ? Math.min(100, Math.round((100 * n) / max)) : 0; return html`<div><div class="h-2 rounded-full bg-slate-100"><div class=${"h-2 rounded-full " + (p >= 100 ? "bg-rose-500" : p >= 80 ? "bg-amber-500" : "bg-[var(--c)]")} style=${"width:" + p + "%"}></div></div><p class="mt-1 text-xs text-slate-500">${n} / ${max} places${p >= 100 ? " · complet" : ""}</p></div>`; }
