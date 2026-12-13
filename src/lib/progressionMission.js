import {KINDS,nextStep} from "../../supabase/functions/_shared/mingoo-missions-v2.ts";
const labels={cadrer:"Cadrage",rechercher:"Recherche",comparer:"Comparaison",demandes:"Demandes de devis",bilan:"Bilan",evaluer:"Évaluation",analyser:"Analyse",creer:"Création",collecter:"Collecte",lire:"Lecture",classer:"Classement",changements:"Changements",besoins:"Besoins",tarifer:"Tarifs",propositions:"Propositions",fin:"Clôture"};
export const label=k=>labels[k]||"Action";
export function progress(m){
 const plan=Object.hasOwn(KINDS,m.kind)?KINDS[m.kind]:null;
 const journal=Array.isArray(m.journal)?m.journal.filter(x=>x&&typeof x.step==="string"&&typeof x.ok==="boolean"):[];
 const done=new Set(journal.filter(x=>x.ok).map(x=>x.step));
 const steps=(plan?.steps??[]).map(id=>({id,done:done.has(id)}));
 const next=plan&&m.state==="active"?nextStep({...m,journal}):null;
 const pending=Array.isArray(m.results?.demandes)?m.results.demandes.filter(d=>d?.statut==="a_valider").length:0;
 const state=({active:"Active",pause:"En pause",terminee:"Terminée",arretee:"Arrêtée",echec:"En échec"})[m.state]||"À vérifier";
 return {steps,count:steps.filter(s=>s.done).length,next,pending,state,journal:journal.slice().reverse(),title:plan?.label||"Mission"};
}