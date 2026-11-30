// --- Adhérents : statut d'une adhésion selon sa date de fin ---
const aujISO = () => new Date().toISOString().slice(0, 10);
const dansJours = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const statutDe = (a) => a.valide === false ? ["a_valider", "À valider", "violet"] : !a.fin || a.fin < aujISO() ? ["expiree", "Expirée", "rouge"] : a.fin <= dansJours(30) ? ["bientot", "À renouveler", "orange"] : ["a_jour", "À jour", "vert"];
const plusMois = (iso, m) => { const d = new Date(iso || aujISO()); d.setMonth(d.getMonth() + (Number(m) || 12)); return d.toISOString().slice(0, 10); };
