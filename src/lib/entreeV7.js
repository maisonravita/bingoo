// Entrée publique V7 : ni appel réseau ni IA pour déterminer le parcours.
// La destination reste dans le stockage local (pas de texte ni de jeton dans l'URL de navigation).
export const CLE_DEPART_V7 = "bingoo-depart";
export const CLE_CHAT_VISITEUR = "bingoo-mingoo-attente";
export const CLE_INSCRIPTION_V1 = "bingoo-inscription-v1";
export const VERS_INSCRIPTION_V1 = "/connexion?mode=signup&parcours=v1";
export const VERS_PARCOURS = "/explorer/parcours"; // questionnaire sans compte : le compte se crée juste avant l'offre (26 déc. 2026)
export const VERS_IDEE = "/explorer/mingoo"; // ancienne entrée, conservée pour les inscriptions déjà commencées
export const VERS_ANALYSE = "/explorer/valider";
export const VERS_EXPLORER = "/explorer/decouvrir";
const DUREE = 2 * 864e5;

// Une inscription générique est un nouveau départ, pas une reprise du vieux Studio.
// Ne supprimer que les intentions de lancement temporaires, jamais les projets.
export function preparerInscriptionV1(storage, maintenant = Date.now()) {
  for (const cle of [CLE_DEPART_V7, CLE_CHAT_VISITEUR, "bingoo-idee", "bingoo-copie"]) storage.removeItem(cle);
  storage.setItem("bingoo-connexion", "1");
  storage.setItem(CLE_INSCRIPTION_V1, String(maintenant));
  return VERS_INSCRIPTION_V1;
}
export function inscriptionV1Demandee(storage, pathname, search, maintenant = Date.now()) {
  if (pathname === VERS_PARCOURS) return true;
  if (pathname === "/connexion" && new URLSearchParams(search).get("parcours") === "v1") return true;
  try {
    const at = Number(storage.getItem(CLE_INSCRIPTION_V1));
    return Number.isFinite(at) && at > 0 && at <= maintenant && maintenant - at < DUREE;
  } catch { return false; }
}

// Seul le nom de domaine public est transmis à la fiche du catalogue.
// On exclut les adresses locales, identifiants, ports non standard et schémas non web.
export function domaineV7(valeur) {
  const t = String(valeur ?? "").trim();
  if (!t || /[\s\\]/.test(t)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : "https://" + t);
    const d = u.hostname.toLowerCase().replace(/^www\./, "");
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port || d.length > 120) return null;
    if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d)) return null;
    if (/\.(?:localhost|local|internal|lan|home|test|invalid|example|onion)$/.test(d)) return null;
    return d;
  } catch { return null; }
}

const normaliser = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function intentionV7(valeur) {
  const t = String(valeur ?? "").trim();
  if (domaineV7(t) || /^(?:[a-z][a-z0-9+.-]*:\/\/|www\.)/i.test(t)) return "adresse";
  if (/^(?:inspire[- ]moi|pas d['’]idee|je (?:n['’]ai pas d['’]idee|cherche|recherche)|(?:trouve|cherche|suggere|propose|donne)[- ](?:moi )?(?:des|une|un|d['’])\b|(?:des|quelles?) idees\b)/.test(normaliser(t))) return "inspiration";
  return "idee";
}

export function preparerEntreeV7(valeur, choix = intentionV7(valeur)) {
  const t = String(valeur ?? "").trim();
  if (choix === "adresse") {
    const domaine = domaineV7(t);
    if (!domaine) return { erreur: "Entre l’adresse publique d’un SaaS, par exemple redak.io." };
    return { vers: VERS_EXPLORER, entree: { type: choix, texte: domaine } };
  }
  if (choix === "inspiration") {
    if (t.length > 300) return { erreur: "Résume ta recherche en 300 caractères maximum." };
    if (t && t.length < 3) return { erreur: "Précise ce que tu cherches, ou laisse le champ vide pour explorer." };
    return { vers: VERS_EXPLORER, entree: { type: choix, texte: t } };
  }
  if (choix !== "idee" || !t || t.length > 8000) return { erreur: "Décris ton idée pour continuer." };
  return { vers: VERS_ANALYSE, entree: { type: "idee", texte: t } };
}

export function lireDepartV7(storage, maintenant = Date.now()) {
  try {
    const x = JSON.parse(storage.getItem(CLE_DEPART_V7) ?? "null");
    if (!x || !Number.isFinite(x.at) || x.at > maintenant || maintenant - x.at >= DUREE || !x.entree || !["idee", "adresse", "inspiration"].includes(x.entree.type) || typeof x.entree.texte !== "string") return null;
    const p = preparerEntreeV7(x.entree.texte, x.entree.type);
    if (p.erreur || (p.vers !== x.vers && !(p.entree.type === "idee" && x.vers === VERS_IDEE)) || p.entree.texte !== x.entree.texte) return null;
    return { ...p, vers: x.vers, at: x.at };
  } catch { return null; }
}

// Consommation seulement par l'écran de destination, une fois le compte et l'espace disponibles.
export function consommerEntreeV7(storage, vers, maintenant = Date.now()) {
  const x = lireDepartV7(storage, maintenant);
  if (!x || x.vers !== vers) return null;
  storage.removeItem(CLE_DEPART_V7);
  return x.entree;
}

export function enregistrerEntreeV7(storage, p, maintenant = Date.now()) {
  storage.removeItem(CLE_INSCRIPTION_V1);
  storage.setItem(CLE_DEPART_V7, JSON.stringify({ ...p, at: maintenant }));
  // Le nouveau choix remplace l'ancien message public en attente, jamais une conversation enregistrée.
  storage.removeItem(CLE_CHAT_VISITEUR);
}

