// Boucle d'amélioration (20 déc. 2026) : observer → diagnostiquer → recommander → exécuter (après validation) → mesurer.
// Sans IA : des règles lisibles sur les chiffres réels du SaaS (2 dernières semaines), le plan d'acquisition et l'encaissement.
const pct = (a, b) => b ? Math.round((a / b) * 1000) / 10 : 0;
// Un titre de page tient en 90 caractères : on coupe à la fin d'une phrase ou d'un mot, jamais au milieu
const titreCourt = (t) => { const x = String(t).trim(); if (x.length <= 90) return x; const p = x.slice(0, 90).match(/^.*[.!?]/)?.[0]; return p && p.length > 30 ? p : x.slice(0, 89).replace(/\s+\S*$/, "") + "…"; };
const fr = (n) => String(n).replace(".", ",");

/** semaines : [{ debut, visiteurs, inscriptions, paiements }] (la plus récente en dernier) ; messages : messages validés du plan ;
 *  calendrier : semaines du plan ; stripe : encaissement branché ; essai : jours d'essai actuels ; prix : prix d'entrée */
export function diagnostiquer({ semaines = [], messages = [], calendrier = [], stripe = false, essai = 14, slogan = "", deja = [] }) {
  const recentes = semaines.slice(-2);
  const v = recentes.reduce((a, w) => a + (w.visiteurs ?? 0), 0), i = recentes.reduce((a, w) => a + (w.inscriptions ?? 0), 0), p = recentes.reduce((a, w) => a + (w.paiements ?? 0), 0);
  const mesures = { visiteurs: v, inscriptions: i, paiements: p, conversion: pct(i, v) };
  const constat = `Sur les 2 dernières semaines complètes (UTC) : ${v} visiteurs, ${i} inscriptions (${fr(pct(i, v))} %), ${p} démarrage${p > 1 ? "s" : ""} d’abonnement actif.`;
  const essaye = (id) => deja.some((d) => d.action?.id === id && d.applique_at);
  if (!stripe) return { obstacle: "encaissement", titre: "Ton SaaS ne peut pas encore encaisser", constat, recommandation: "Connecte ton Stripe : sans lui, un inscrit ne peut pas devenir un client payant.", action: { id: "stripe", type: "aller", onglet: "encaisser", libelle: "Connecter mon Stripe" }, mesures };
  if (v < 50) {
    const msg = messages.find((m) => !essaye("message_" + m.id)) ?? messages[0];
    const semaine = calendrier.find((w) => w.titre?.includes(msg?.angle ?? "§")) ?? calendrier[0];
    return { obstacle: "trafic", titre: "Pas assez de visiteurs pour juger ton SaaS", constat, recommandation: msg ? `Publie le message « ${msg.angle} » (${semaine?.actions?.find((a) => /Publier/.test(a)) ?? "sur ton premier canal"}) et prépare une vidéo UGC avec cet angle, selon ton quota. Objectif : 100 visiteurs en 2 semaines.` : "Valide ton plan d'acquisition (étape 5), puis publie ton premier message sur ton premier canal. Objectif : 100 visiteurs en 2 semaines.",
      action: msg ? { id: "message_" + msg.id, type: "suivre", message_id: msg.id, libelle: "C'est fait, je mesure" } : { id: "plan", type: "aller", onglet: "acquisition", libelle: "Valider mon plan" }, mesures };
  }
  if (pct(i, v) < 2) {
    const meilleur = messages.find((m) => m.texte && m.texte !== slogan && !essaye("titre_" + m.id)) ?? null;
    return { obstacle: "proposition", titre: "Des visiteurs, mais presque personne ne s'inscrit", constat, recommandation: meilleur ? `Ta page ne convainc pas assez. Remplace le titre de ta page d'accueil par ton message « ${meilleur.angle} » : « ${meilleur.texte.slice(0, 120)} ». Puis compare les inscriptions 2 semaines avant et après.` : "Ta page ne convainc pas assez : réécris le titre de ta page d'accueil avec le problème de ta clientèle, en une phrase, puis compare les inscriptions avant et après.",
      action: meilleur ? { id: "titre_" + meilleur.id, type: "titre", texte: titreCourt(meilleur.texte), libelle: "Appliquer ce titre" } : { id: "titre_libre", type: "aller", onglet: "prix", libelle: "Modifier mes textes" }, mesures };
  }
  if (i >= 5 && p === 0) {
    return { obstacle: "paiement", titre: "Des inscriptions, mais aucun nouvel abonnement actif", constat, recommandation: essai < 30 && !essaye("essai_30") ? `Allonge l'essai gratuit de ${essai} à 30 jours pour laisser à tes inscrits le temps d'adopter ton SaaS, et écris à 3 inscrits pour leur demander ce qui les retient.` : "Écris à 5 inscrits pour comprendre ce qui les retient, puis teste un prix d'entrée plus bas pendant 2 semaines.",
      action: essai < 30 && !essaye("essai_30") ? { id: "essai_30", type: "essai", jours: 30, libelle: "Passer l'essai à 30 jours" } : { id: "prix", type: "aller", onglet: "prix", libelle: "Revoir mes prix" }, mesures };
  }
  if (p === 0) return { obstacle:"donnees_insuffisantes", titre:"Pas encore assez de résultats pour conclure", constat, recommandation:"Continue à tester ton offre et recueille les retours des inscrits avant d'accélérer.", action:{id:"observer",type:"suivre",libelle:"Continuer à mesurer"}, mesures };
  return { obstacle: "croissance", titre: "Des abonnements actifs : poursuis tes tests", constat, recommandation: "Garde le message et le canal qui t'ont amené le plus d'inscrits, et teste une vidéo UGC sur cet angle, selon ton quota.", action: { id: "doubler", type: "suivre", libelle: "C'est noté" }, mesures };
}

/** Compare deux semaines complètes par côté, sans la semaine de l'intervention. */
export function mesurerEffet(semaines, applique_at, maintenant = new Date().toISOString()) {
  const t=Date.parse(applique_at??""); const n=Date.parse(maintenant);
  if (!Number.isFinite(t) || !Number.isFinite(n)) return null;
  const jour=864e5, debut=w=>Date.parse(w.debut), fin=w=>debut(w)+7*jour;
  const valides=[...new Map(semaines.filter(w=>Number.isFinite(debut(w)) && fin(w)<=n).map(w=>[debut(w),w])).values()].sort((a,b)=>debut(a)-debut(b));
  const avant=valides.filter(w=>fin(w)<=t).slice(-2), apres=valides.filter(w=>debut(w)>=t).slice(0,2);
  const somme=xs=>({visiteurs:xs.reduce((a,w)=>a+Number(w.visiteurs??0),0),inscriptions:xs.reduce((a,w)=>a+Number(w.inscriptions??0),0),paiements:xs.reduce((a,w)=>a+Number(w.paiements??0),0)});
  const a=somme(avant), b=somme(apres);
  const complet=avant.length===2 && apres.length===2 && debut(avant[1])-debut(avant[0])===7*jour && debut(apres[1])-debut(apres[0])===7*jour;
  const statut=!complet?"en_attente":a.visiteurs<50||b.visiteurs<50?"non_concluant":"observe";
  return {avant:{...a,conversion:pct(a.inscriptions,a.visiteurs)},apres:{...b,conversion:pct(b.inscriptions,b.visiteurs)},semaines_apres:apres.length,statut};
}

/** Semaines civiles UTC terminées. "paiements" est un indicateur d'abonnements actifs
 * démarrés (pas des transactions Stripe) ; aucun essai ni mode test n'est compté. */
export function semainesAnalytics(visites=[], utilisateurs=[], maintenant=new Date().toISOString(), test=false) {
  const now=new Date(maintenant), jour=864e5;
  now.setUTCHours(0,0,0,0); now.setUTCDate(now.getUTCDate()-((now.getUTCDay()+6)%7));
  const borne=now.getTime();
  return Array.from({length:6},(_,i)=>{
    const fin=borne-(5-i)*7*jour, debut=fin-7*jour;
    const dans=t=>{const x=Date.parse(String(t??""));return x>=debut&&x<fin;};
    return {debut:new Date(debut).toISOString().slice(0,10),
      visiteurs:visites.filter(v=>dans(v.jour)).reduce((a,v)=>a+Number(v.vues??0),0),
      inscriptions:utilisateurs.filter(u=>dans(u.at)).length,
      paiements:test?0:utilisateurs.filter(u=>["active","past_due"].includes(u.abonnement?.statut)&&Number(u.abonnement?.montant)>0&&dans(u.abonnement?.depuis)).length};
  });
}
