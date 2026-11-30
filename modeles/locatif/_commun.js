// --- Gestion locative : mois en cours, statut d'un loyer, quittance ---
const moisISO = (d = new Date()) => d.toISOString().slice(0, 7);
const moisLib = (m) => new Date(m + "-15").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
const aujISO = () => new Date().toISOString().slice(0, 10);
const ST_LOYER = { paye: ["Payé", "vert"], attente: ["En attente", "orange"], retard: ["En retard", "rouge"] };
const statutLoyer = (l) => l.statut === "paye" ? ST_LOYER.paye : (l.mois < moisISO() || (l.mois === moisISO() && new Date().getDate() > (Number(V.jour_echeance) || 5))) ? ST_LOYER.retard : ST_LOYER.attente;
const totalLoyer = (b) => (Number(b?.loyer) || 0) + (Number(b?.charges) || 0);
function texteQuittance(l, b) { return "QUITTANCE DE LOYER — " + moisLib(l.mois) + "\n\nLogement : " + (b?.nom || l.bien_nom) + (b?.adresse ? ", " + b.adresse : "") + "\nLocataire : " + l.locataire_nom + "\n\nLoyer : " + fmt.eur(b?.loyer ?? l.montant) + "\nCharges : " + fmt.eur(b?.charges ?? 0) + "\nTotal reçu : " + fmt.eur(l.montant) + (l.paye_le ? " le " + fmt.date(l.paye_le) : "") + "\n\nLe bailleur reconnaît avoir reçu cette somme pour le loyer et les charges de la période indiquée."; }
