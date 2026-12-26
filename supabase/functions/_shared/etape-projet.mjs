// Bingoo Intelligence — où en est le projet du membre, et quelle est LA prochaine action.
// Lu par « Mon bureau » : 5 étapes (découverte, conception, construction, lancement, croissance),
// calculées depuis l'état réel (analyse, conception, construction, SaaS, encaissement, plan, vidéos), jamais déclarées à la main.

export const ETAPES = [
  { id: "decouverte", label: "Découverte" },
  { id: "conception", label: "Conception" },
  { id: "construction", label: "Construction" },
  { id: "lancement", label: "Lancement" },
  { id: "croissance", label: "Croissance" },
];

/**
 * f : { regime: "free"|"pro"|"build", projet: bool, inspiration: string|null, nomProjet: string|null,
 *       analyse: { statut, pages }|null, conception: { source }|null,
 *       job: { statut, etape }|null, app: { statut, a_valider, public, encaisse, nom, verif_ok, refus, verification }|null,
 *       plan_valide: bool, videos: number }
 */
export function etatProjet(f) {
  const nom = f.app?.nom || f.nomProjet || "ton SaaS";
  const insp = f.inspiration || "ton idée";
  let etape, action;

  if (!f.projet) {
    etape = "decouverte";
    action = { titre: "Trouve ton opportunité de business", texte: "Choisis une opportunité adaptée à ton profil et à tes ambitions.", bouton: "Trouver mon business", cible: { module: "explorer" } };
  } else if (f.auto?.etat === "projet_a_choisir" && f.auto.refus && (!f.app || f.app.statut === "erreur") && f.job?.statut !== "en_cours") {
    etape = "decouverte";
    action = { titre: "Choisis une autre opportunité", texte: f.auto.erreur || "Bingoo ne sait pas encore livrer une version complète de ce SaaS. Rien n'a été décompté.", bouton: "Voir les opportunités", cible: { module: "explorer" } };
  } else if (f.app?.statut === "pret" && f.app.qualite === "a_corriger") {
    etape = "lancement";
    action = { titre: `Corrige les défauts de ${nom}`, texte: "Le robot a détecté des problèmes sur la version actuelle. Regarde son rapport et demande une correction.", bouton: "Voir le contrôle qualité", cible: { module:"build", etape:4 } };
  } else if (f.app?.statut === "pret" && f.app.public && f.app.encaisse && f.plan_valide) {
    etape = "croissance";
    action = f.regime === "build" && !f.videos && ["videos","rendus"].includes(f.auto?.etat)
      ? { titre:"Bingoo prépare tes vidéos UGC", texte:"Les rendus sont en cours. Les vidéos montées apparaîtront dans Studio UGC.", bouton:"Suivre mes vidéos", cible:{module:"studio"}, enCours:true }
      : f.regime === "build" && !f.videos
      ? { titre: "Tourne ta première vidéo UGC", texte: `Bingoo écrit le script à partir de ton plan d'acquisition et de ce qui marche pour ${insp}.`, bouton: "Ouvrir Studio UGC", cible: { module: "studio" } }
      : { titre: `Regarde ce qui bouge sur ${nom}`, texte: "Visiteurs, inscriptions et paiements de la semaine, avec le prochain réglage conseillé quand les chiffres suffisent.", bouton: "Voir mes chiffres", cible: { module: "analytics" } };
  } else if (f.app?.statut === "pret") {
    etape = "lancement";
    if (f.app.refus) action = { titre: `Finalise ${nom} avant de le publier`, texte: f.app.refus, bouton: "Voir le point à régler", cible: { module: "build", onglet: "fonctionnalites" } };
    else if (f.app.verification) action = { titre: `Bingoo vérifie ${nom}`, texte: "Il est construit. Le robot joue les gestes de tes futurs clients : la publication s'ouvre dès que tout passe.", bouton: "Voir mon SaaS", cible: { module: "build", etape: 4 }, enCours: true };
    else if (f.app.a_valider || !f.app.public) action = { titre: `Valide ${nom} et mets-le en ligne`, texte: "Il est construit. Consulte le rapport du robot et teste ton aperçu avant de publier : rien n'est public avant.", bouton: "Voir mon SaaS", cible: { module: "build", etape: 4 } };
    else if (!f.app.encaisse) action = { titre: "Branche ton Stripe pour encaisser", texte: `Tes clients paient leur abonnement à ${nom} directement sur ton compte Stripe.`, bouton: "Brancher mon Stripe", cible: { module: "build", etape: 4, onglet: "encaisser" } };
    else action = { titre: "Valide ton plan d'acquisition", texte: "Tes cibles, tes messages et ton calendrier de tests : Bingoo s'en sert ensuite pour tes vidéos et tes réglages.", bouton: "Voir mon plan", cible: { module: "build", etape: 5 } };
  } else if (f.regime === "free" && !f.app && f.job?.statut !== "en_cours") {
    // Avant de payer, rien de son SaaS n'est montré : ni son nom, ni sa conception (26 déc. 2026)
    etape = "conception";
    action = { titre: "Débloque ton SaaS", texte: "Avec Bingoo Premium, Bingoo le conçoit, le construit et prépare tes vidéos de lancement.", bouton: "Voir Bingoo Premium", cible: { module: "offres" } };
  } else if (f.job?.pause || (f.auto?.etat === "pause" && !f.app && !f.job)) {
    etape = f.job ? "construction" : "conception";
    action = { titre: `${nom} est en pause`, texte: "L'IA de Bingoo est momentanément indisponible. Rien n'est perdu et tu n'as rien à faire : le travail reprend tout seul là où il s'est arrêté.", bouton: "Voir mon projet", cible: { module: "build", etape: f.job ? 3 : 1 }, enCours: true };
  } else if (f.job?.statut === "en_cours" || f.app?.statut === "en_cours") {
    etape = "construction";
    action = { titre: `Bingoo construit ${nom}`, texte: `${f.job?.etape ? f.job.etape + ". " : ""}Tu peux fermer la page : on te prévient par e-mail quand il est prêt.`, bouton: "Suivre la construction", cible: { module: "build", etape: 3 }, enCours: true };
  } else if (f.job?.statut === "erreur" || f.app?.statut === "erreur") {
    etape = "construction";
    action = f.job?.reprise === "auto"
      ? { titre: `Bingoo reprend ${nom}`, texte: "La construction s'est arrêtée et repart toute seule dans quelques minutes, là où elle en était. Elle ne compte pas dans tes constructions du mois.", bouton: "Voir mon projet", cible: { module: "build", etape: 3 }, enCours: true }
      : f.job?.reprise === "equipe"
      ? { titre: `L'équipe Bingoo s'occupe de ${nom}`, texte: "Après plusieurs reprises, la construction n'aboutit pas. Nous sommes prévenus. Tu peux aussi choisir une autre opportunité : cette construction ne compte pas dans ton mois.", bouton: "Voir les opportunités", cible: { module: "explorer" } }
      : { titre: "La construction s'est arrêtée", texte: "Relance-la : elle reprend là où elle en était, sans repayer ce qui est déjà fait.", bouton: "Relancer la construction", cible: { module: "build", etape: 3 } };
  } else if (f.auto?.etat === "erreur" && !f.app) {
    etape = "construction";
    action = { titre: "Le lancement automatique s'est arrêté", texte: f.auto.erreur || "Regarde ta conception : Bingoo t'indique quoi ajuster avant de construire.", bouton: "Voir ma conception", cible: { module: "build", etape: 1 } };
  } else if (f.analyse && ["attente", "en_cours", "analyse"].includes(f.analyse.statut) && f.regime === "build") {
    etape = "conception";
    action = { titre: `Bingoo analyse ${insp} page par page`, texte: `${f.analyse.pages ? f.analyse.pages + " pages lues. " : ""}Ta conception partira de cette analyse, puis la construction démarre toute seule.`, bouton: "Suivre l'analyse", cible: { module: "build", etape: 1 }, enCours: true };
  } else if (!f.conception) {
    etape = "conception";
    action = { titre: "Découvre la conception de ton SaaS", texte: `Qui paie, les formules, les écrans et les données, pensés à partir de ${insp}.`, bouton: "Voir ma conception", cible: { module: "build", etape: 1 } };
  } else {
    etape = "construction";
    action = f.regime === "build"
      ? { titre: `Lance la construction de ${nom}`, texte: "Bingoo construit chaque écran à partir de ta conception, sans rien te redemander.", bouton: "Lancer la construction", cible: { module: "build", etape: 3 } }
      : { titre: "Branche ton IA et construis", texte: "Ton IA lit ta conception dans Bingoo et construit ton SaaS écran par écran.", bouton: "Construire avec mon IA", cible: { module: "build", etape: 2 } };
  }

  const i = ETAPES.findIndex((e) => e.id === etape);
  return { etape, etapes: ETAPES.map((e, k) => ({ ...e, fait: k < i, actuelle: k === i })), action };
}
