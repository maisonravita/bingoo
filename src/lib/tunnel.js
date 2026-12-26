// Habillage du tunnel d'inscription : icônes des réponses et des secteurs, vrais écrans rendus par le moteur Bingoo.
import {
  BriefcaseBusiness, Building2, CalendarDays, ChartPie, Clock3, Code, Coins, CreditCard, DoorOpen, FileText, GraduationCap, Globe2, HardHat,
  HeartPulse, House, Hourglass, Kanban, Megaphone, MessageSquareText, Plane, Receipt, RotateCcw, Rocket, ShieldCheck, ShoppingBag, Sparkles,
  Sprout, Store, Sun, TimerReset, UserPlus, Users, Wallet, Workflow, Share2, Handshake, Blocks, Bird, Compass, Headphones, Scale, Send, Truck,
} from "lucide-react";

export const ICONES_REPONSES = {
  debutant: Sprout, essai: RotateCcw, entrepreneur: Rocket,
  complement: Coins, independance: Plane, reconversion: DoorOpen, entreprise: Building2, liberte: Bird, explorer: Compass,
  "30min": TimerReset, "30a60": Clock3, "1a3h": Hourglass, temps_plein: Sun,
  aucune: Sparkles, ia: MessageSquareText, outils: Blocks, dev: Code,
};

const SECTEURS = [
  [/immobilier|locati/i, House], [/recrut/i, UserPlus], [/paiement|finance/i, CreditCard], [/paie|rh\b/i, Users], [/btp|artisan/i, HardHat], [/agence|freelance/i, BriefcaseBusiness],
  [/ducation|formation/i, GraduationCap], [/marketing|seo/i, Megaphone], [/sociaux/i, Share2], [/factur|compta/i, Receipt],
  [/projet/i, Kanban], [/e-commerce/i, ShoppingBag], [/commerce|restaur/i, Store], [/donn|analytic/i, ChartPie], [/collab|document/i, FileText],
  [/sant/i, HeartPulse], [/s.curit|conformit/i, ShieldCheck], [/v.nement/i, CalendarDays], [/ia |automati/i, Workflow], [/d.velopp|no-code/i, Code], [/crm|vente/i, Handshake],
  [/support/i, Headphones], [/juridi/i, Scale], [/prospect|mailing/i, Send], [/logisti|transport/i, Truck],
];
export const iconeSecteur = (nom) => !nom ? Globe2 : (SECTEURS.find(([r]) => r.test(nom))?.[1] ?? Wallet);

// Captures de logiciels rendus par le moteur Bingoo (public/modeles). Un exemple du même métier, jamais présenté comme le produit du membre.
const PAR_DOMAINE = {
  "assoconnect.com": "adherents", "yapla.com": "adherents", "kalisport.com": "adherents", "eudonet.com": "crm", "sellsy.com": "crm", "batappli.com": "chantiers", "extrabat.com": "chantiers", "tolteck.com": "devis",
  "beetween.com": "recrutement", "recruitcrm.io": "recrutement", "boondmanager.com": "projets", "dendreo.com": "formation", "didask.com": "formation", "edusign.com": "formation", "eurecia.com": "equipe",
  "guest-suite.com": "formulaires", "planningpme.com": "equipe", "savvycal.com": "reservation", "schedo.app": "reservation", "guestonline.io": "reservation", "tally.so": "formulaires", "youform.com": "formulaires", "zigpoll.com": "formulaires",
  "xwiki.com": "notes", "jalios.com": "notes", "750words.com": "notes", "daxium.com": "interventions", "mobility-work.com": "interventions", "eventmaker.io": "evenements", "rentman.io": "location", "henrri.com": "devis",
  "smartloc.fr": "locatif", "subscribr.ai": "ecriture", "n2f.com": "espace", "ageval.fr": "projets", "winlassie.com": "projets",
};
const PAR_SECTEUR = [
  [/immobilier/i, "locatif"], [/recrut/i, "recrutement"], [/paie|rh\b/i, "equipe"], [/btp|artisan/i, "chantiers"], [/ducation|formation/i, "formation"], [/sociaux/i, "reseaux"], [/factur|compta/i, "devis"],
  [/projet|agence/i, "projets"], [/e-commerce/i, "boutique"], [/commerce|restaur/i, "reservation"], [/donn|analytic|marketing/i, "formulaires"], [/collab|document|sant/i, "notes"], [/v.nement/i, "evenements"], [/ia |automati/i, "ecriture"], [/support/i, "support"],
];
export function modeleProche(source) {
  return PAR_DOMAINE[source?.domaine] ?? PAR_SECTEUR.find(([r]) => r.test(source?.categorie ?? ""))?.[1] ?? "crm";
}
export function nomPays(code) {
  if (!/^[A-Z]{2}$/.test(code ?? "")) return "";
  try { return new Intl.DisplayNames(["fr"], { type: "region" }).of(code) ?? ""; } catch { return ""; }
}
