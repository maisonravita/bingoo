// La construction racontée par ce qui existe vraiment : chaque chapitre s'ouvre quand sa donnée est en base, jamais avant.
// Rien n'est minuté sur l'avancement : pas de pourcentage inventé, pas d'écran factice.
import { refusDeLivraison } from "../../supabase/functions/_shared/parcours.mjs";

const liste = (x) => Array.isArray(x) ? x : [];
export const specDe = (app) => app?.spec?.ecrans?.length ? app.spec : app?.brouillon ?? app?.spec ?? null;
/** Les écrans et leur état réel : écrit (son code est enregistré) ou pas encore. */
export const ecransDe = (app) => liste(specDe(app)?.ecrans).map((e) => ({ id: e.id, titre: e.titre, public: !!e.public, ecrit: !!e.code }));

/** Parcours joués par le robot sur la version actuelle ; joue : false tant que cette version n'a pas été essayée. */
export function essaisDe(app) {
  const v = app?.verif?.parcours, frais = !!v && Number(v.version) === Number(app.version), l = liste(v?.liste).filter((x) => !/^envoi:/.test(x.id));
  return { prevus: liste(app?.spec?.parcours).map((p) => p.titre), joue: frais, ok: frais && !!v.ok, resultats: frais ? l.map((x) => ({ titre: x.titre, ok: !!x.ok, limite: x.nature === "limite" })) : [] };
}
export function chapitres({ app, conception, job, growth, videos }) {
  const s = specDe(app), habille = !!(s?.signe && s?.design?.couleurs && s?.metier), e = ecransDe(app), ecrits = e.filter((x) => x.ecrit).length, fini = job?.statut === "fini" || app?.statut === "pret", t = essaisDe(app), pretes = liste(videos).filter((v) => v.montage_url || v.video_url).length;
  return [
    { id: "idee", titre: "L'idée", pret: !!conception?.concept, fait: true },
    { id: "nom", titre: "Le nom", pret: habille, fait: true },
    { id: "identite", titre: "L'identité", pret: habille, fait: true },
    { id: "vente", titre: "La page de vente", pret: habille && !!s.page?.sections?.length, fait: true },
    { id: "ecrans", titre: "Le logiciel", pret: habille && ecrits > 0, fait: e.length > 0 && ecrits === e.length, note: e.length ? `${ecrits} sur ${e.length}` : "" },
    { id: "offres", titre: "Les offres", pret: habille && liste(s.formules).length > 0, fait: true },
    { id: "essais", titre: "Les essais", pret: fini && t.prevus.length > 0, fait: t.ok, note: t.joue ? `${t.resultats.filter((x) => x.ok).length} sur ${t.resultats.length}` : "" },
    { id: "plan", titre: "Tes premiers clients", pret: habille && !!growth?.calendrier?.length, fait: true },
    { id: "videos", titre: "Tes vidéos", pret: pretes > 0, fait: pretes >= 3, note: pretes ? `${pretes} sur 3` : "" },
  ];
}
/** Le chapitre où il se passe quelque chose maintenant : le premier commencé et pas terminé, sinon le dernier ouvert. */
export const enCours = (l) => (l.find((x) => x.pret && !x.fait && x.id !== "videos") ?? l.filter((x) => x.pret).at(-1))?.id ?? null;
/** La révélation n'a lieu que pour un SaaS livrable : complet, essayé, sans refus. Un SaaS incomplet garde son écran de suivi. */
export const revelable = (app) => app?.statut === "pret" && !refusDeLivraison(app);
/** Ce que le membre peut faire tout de suite, selon l'état réel de chaque élément. */
export function bilan({ app, growth, videos }) {
  const s = specDe(app) ?? {}, enLigne = app?.statut === "pret" && !app.attente_validation, v = liste(videos), pretes = v.filter((x) => x.montage_url || x.video_url).length, rendu = v.filter((x) => !(x.montage_url || x.video_url) && x.statut !== "erreur").length;
  return [
    { id: "lien", titre: enLigne ? "En ligne" : "Prêt à publier", texte: enLigne ? `bingoo.fr/app/${app.slug}` : "Personne ne le voit tant que tu ne l'as pas publié.", action: enLigne ? "Ouvrir mon SaaS" : "Vérifier et publier", ok: enLigne },
    { id: "encaisser", titre: "Encaissement", texte: app?.paiement?.actif ? "Ton Stripe est connecté." : "Tes prix sont posés. Connecte ton Stripe pour être payé.", action: app?.paiement?.actif ? null : "Connecter Stripe", ok: !!app?.paiement?.actif },
    { id: "plan", titre: "Premiers clients", texte: growth?.valide ? "Ton plan de 4 semaines est validé." : growth ? "4 semaines d'actions et 3 messages, à valider." : "Ton plan n'est pas encore prêt.", action: growth ? "Voir mon plan" : null, ok: !!growth?.valide },
    { id: "videos", titre: "Vidéos UGC", texte: pretes >= 3 ? "Tes 3 vidéos sont prêtes." : pretes ? `${pretes} vidéo${pretes > 1 ? "s" : ""} prête${pretes > 1 ? "s" : ""}${rendu ? `, ${rendu} en cours` : ""}.` : rendu ? `${rendu} en cours de création. Tu les retrouveras dans Bingoo Studio.` : "Pas encore créées. Trois par mois, à lancer ou à suivre dans Bingoo Studio.", action: v.length ? "Ouvrir le Studio" : null, ok: pretes >= 3 },
  ];
}
