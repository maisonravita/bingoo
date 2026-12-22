// Quel logiciel professionnel de la bibliothèque (modeles/) sert de socle. null = aucun assez proche : l'IA écrit les écrans.
const PAR_DOMAINE = {
  "assoconnect.com": "adherents", "yapla.com": "adherents", "kalisport.com": "adherents", "eudonet.com": "crm", "sellsy.com": "crm", "batappli.com": "chantiers", "extrabat.com": "chantiers", "tolteck.com": "devis",
  "beetween.com": "recrutement", "recruitcrm.io": "recrutement", "dendreo.com": "formation", "didask.com": "formation", "eurecia.com": "equipe", "planningpme.com": "equipe",
  "savvycal.com": "reservation", "schedo.app": "reservation", "guestonline.io": "reservation", "tally.so": "formulaires", "youform.com": "formulaires", "zigpoll.com": "formulaires",
  "xwiki.com": "notes", "daxium.com": "interventions", "mobility-work.com": "interventions", "eventmaker.io": "evenements", "rentman.io": "location", "henrri.com": "devis", "smartloc.fr": "locatif", "subscribr.ai": "ecriture",
};
export const socleDuDomaine = (d) => PAR_DOMAINE[String(d ?? "").toLowerCase().replace(/^www\./, "")] ?? null;
