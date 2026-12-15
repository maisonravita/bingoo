import { impactDays, readImpact } from "./mingoo-impact.ts";
import { wantsOpportunities, readOpportunities } from "./mingoo-opportunities.ts";
import { HttpError } from "./http.ts";

type Step = {tool:string; label:string};

// Only two independent reads. Neither a result nor a free-form suffix can schedule an action.
export async function combinedBrief(space:string, text:string, emit?:(step:Step)=>void) {
  if (text.length>300) return null;
  const parts=text.trim().split(/,?\s+(?:et ensuite|et|puis|ensuite)\s+|[+,;]/iu);
  if (parts.length!==2) return null;
  const radar=parts.findIndex(wantsOpportunities);
  if (radar<0) return null;
  const days=impactDays(parts[1-radar]);
  if (!days) return null;
  if (!space.trim()) throw new HttpError(403,"Espace requis.");
  const jobs=[
    {tool:"bilan_impact", label:"Impact sur "+days+" jours", run:()=>readImpact(space,days)},
    {tool:"bilan_opportunites", label:"Radar sur 60 jours", run:()=>readOpportunities(space)},
  ];
  if (radar===0) jobs.reverse();
  const steps:Step[]=[];
  const sections:string[]=[];
  for (const {tool,label,run} of jobs) {
    emit?.({tool,label});
    try {
      const result=await run();
      if (!result?.trim()) throw new HttpError(503,"Résultat vide.");
      sections.push(label+"\n\n"+result);
      steps.push({tool,label});
    } catch (error) {
      if (!(error instanceof HttpError) || error.status!==503) throw error;
      sections.push(label+" indisponible. Réessaie avec « "+(tool==="bilan_impact"?"Bilan Impact sur "+days+" jours":"Mes opportunités")+" ».");
    }
  }
  if (!steps.length) throw new HttpError(503,"Impact et Radar sont indisponibles. Réessaie dans un instant.");
  return {reply:sections.join("\n\n"),steps,links:[],creations:[]};
}
