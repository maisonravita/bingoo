// --- Location de matériel : jours de location, disponibilité, étapes ---
const aujISO = () => new Date().toISOString().slice(0, 10);
const nbJours = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 864e5) + 1);
const ETAPES_L = [["demande", "Demande", "violet"], ["confirmee", "Confirmée", "bleu"], ["en_cours", "Sortie", "orange"], ["rendue", "Rendue", "vert"], ["annulee", "Annulée", "gris"]];
const etapeL = (k) => ETAPES_L.find((e) => e[0] === k) ?? ETAPES_L[0];
const actives = (L) => L.filter((l) => ["confirmee", "en_cours"].includes(l.statut));
const occupe = (L, m, jour) => actives(L).filter((l) => (l.materiel_id === m.id || l.materiel_nom === m.nom) && l.debut <= jour && l.fin >= jour).reduce((s, l) => s + (Number(l.quantite) || 1), 0);
const prixLocation = (m, debut, fin, q) => Math.round((Number(m?.prix_jour) || 0) * nbJours(debut, fin) * (Number(q) || 1));
