// Presse-papiers : copie synchrone d'abord (garde le clic de l'utilisateur, marche avant l'ouverture d'un onglet),
// puis l'API moderne avec un délai maximal (elle peut rester bloquée selon le navigateur).
export function copierSync(texte) {
  try {
    const t = document.createElement("textarea"); t.value = texte; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok;
  } catch { return false; }
}
export async function copier(texte) {
  if (copierSync(texte)) return true;
  try {
    return await Promise.race([navigator.clipboard.writeText(texte).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 1500))]);
  } catch { return false; }
}
// Copie la demande puis ouvre l'IA du membre dans un nouvel onglet ; renvoie si la copie a réussi
export async function copierEtOuvrir(texte, url) {
  const sync = copierSync(texte);
  window.open(url, "_blank", "noopener,noreferrer");
  return sync || await copier(texte);
}
export const demandeAdapterPub = (extId, projet) => `Avec Bingoo! (outil publicite_a_adapter), adapte la publicité ${extId} pour mon SaaS${projet ? ` « ${projet} »` : ""} : 3 accroches, le texte principal, une idée de visuel et l'appel à l'action.`;
export const DEMANDE_TEST_CONNEXION = "Teste ma connexion Bingoo! avec l'outil tester_connexion et dis-moi si c'est bon.";
export const joursDiffusion = (p) => { if (!p?.started) return null; const fin = p.stopped ? Date.parse(p.stopped) : Date.now(); const j = Math.round((fin - Date.parse(p.started)) / 86400000); return Number.isFinite(j) ? Math.max(0, j) : null; };
export const demandeCorrection = (nom, appId) => `Le robot de Bingoo! a trouvé des écrans à corriger sur mon SaaS « ${nom} » (app_id ${appId}). Appelle voir_saas avec cet app_id pour lire ce qu'il signale, puis corrige chaque écran avec ecrire_ecran, sans rien me redemander.`;
