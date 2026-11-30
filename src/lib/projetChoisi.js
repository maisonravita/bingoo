// Le projet sur lequel le membre travaille (atelier, accueil du projet) : choisi dans « Mes projets », gardé sur ce navigateur.
// Sans choix (ou projet disparu), c'est le plus récent.
const CLE = "bingoo-projet-choisi";
export const lireProjetChoisi = (wsId) => { try { const v = JSON.parse(localStorage.getItem(CLE) ?? "null"); return v?.ws === wsId ? v.id : null; } catch { return null; } };
export const choisirProjet = (wsId, id) => { try { localStorage.setItem(CLE, JSON.stringify({ ws: wsId, id })); window.dispatchEvent(new Event("bingoo-projet")); } catch { /* stockage indisponible */ } };
