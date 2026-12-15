import { admin } from "./core.ts";
import { HttpError } from "./http.ts";

export function impactDays(text:string) {
  const match=text.trim().match(/^(?:(?:fais[- ]moi|montre[- ]moi|donne[- ]moi) )?(?:(?:mon|le|un) )?bilan impact(?: (?:sur |des )?(7|30|90)(?: derniers)? jours)?[.!?]?$/iu);
  return match ? Number(match[1]??30) : null;
}

type Period={du:string;au_exclu:string;prospects_crees:number;fiches_client_gagnees:number;rdv_tenus:number;devis_signes:number;precommandes_payees:number;brut_precommandes_eur:number|null};
export async function readImpact(space:string,days:number){
  if(![7,30,90].includes(days))throw new HttpError(400,"Choisis 7, 30 ou 90 jours.");
  const {data,error}=await admin.rpc("mingoo_impact_v1",{space_id:space,days_count:days});
  if (error?.code==="42501" || error?.code==="PGRST301") throw new HttpError(403,"Accès refusé à ce bilan.");
  if(error||!Array.isArray(data)||data.length!==2)throw new HttpError(503,"Données Impact indisponibles. Réessaie dans un instant.");
  return formatImpact(days,data[0],data[1]);
}

export function formatImpact(days:number,current:Period,previous:Period){
  const money=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
  const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"});
  const line=(name:string,key:keyof Period)=>"- "+name+" · "+current[key]+" (avant "+previous[key]+")";
  const gross=current.brut_precommandes_eur;
  const next=current.devis_signes>0 ? "Rapproche tes devis signés des encaissements pour vérifier ce qui a été réglé." :
    current.rdv_tenus>0 ? "Vérifie les suites convenues après les rendez-vous tenus." :
    "Vérifie que tes rendez-vous et tes résultats sont renseignés dans Bingoo.";
  return [
    "**Bilan Impact · "+days+" jours**",
    "Du "+date.format(new Date(current.du))+" au "+date.format(new Date(current.au_exclu))+" (Paris). Comparaison avec les "+days+" jours précédents.",
    line("Prospects ajoutés","prospects_crees"),line("Rendez-vous tenus","rdv_tenus"),
    line("Fiches marquées gagnées","fiches_client_gagnees"),line("Devis signés","devis_signes"),
    line("Précommandes payées enregistrées","precommandes_payees"),
    gross==null ? "Montant brut indisponible." : "Précommandes brutes suivies · "+money.format(gross)+" avant remboursements et frais.",
    "Sources internes · fiches prospects, agenda, devis et confirmations Stripe de précommandes. Un devis signé ne vaut pas paiement.",
    "Ces données ne permettent pas d’attribuer les ventes à Bingoo ni de calculer le bénéfice ou le retour sur abonnement. Autres ventes, remboursements et dépenses non rapprochés.",
    next,
  ].join("\n");
}
