import { forecastV1 } from "./mingoo-finance.ts";
import { HttpError } from "./http.ts";

export function scenariosV1(value: unknown) {
  const x = value as Record<string,unknown> | null;
  try {
    return {
      pessimistic: forecastV1(x?.pessimistic),
      baseline: forecastV1(x?.baseline),
      optimistic: forecastV1(x?.optimistic),
    };
  } catch (error) {
    if (error instanceof RangeError) throw new HttpError(400,error.message);
    throw error;
  }
}
type Context = {
  decisions: (project: string) => Promise<unknown[]>;
  trace: (event: { tool:string; index:number; ok:boolean; durationMs:number }) => void;
};
const tools = {
  "finance.v1": {
    description:"Comparer trois projections financières", permission:"member", credits:0,
    input:"scenarios", output:"pessimistic, baseline, optimistic", retry:"safe", status:"active",
    prepare(value:unknown) {
      const result=scenariosV1(value);
      return async (_ctx:Context) => result;
    },
  },
  "decisions.v1": {
    description:"Lire les 20 dernières décisions actives du membre", permission:"self", credits:0,
    input:"project_key", output:"decisions[], truncated", retry:"safe", status:"active",
    prepare(key:unknown) {
      if (typeof key!=="string" || !key.trim() || key.length>100) throw new HttpError(400,"Projet invalide");
      return async (ctx:Context) => {
        const rows=await ctx.decisions(key);
        if (!Array.isArray(rows)) throw new HttpError(503,"Mémoire indisponible");
        return { decisions:rows.slice(0,20), truncated:rows.length>20 };
      };
    },
  },
};
export async function runToolsV1(steps:unknown, ctx:Context) {
  if (!Array.isArray(steps) || steps.length<1 || steps.length>4) throw new HttpError(400,"Une à quatre étapes attendues");
  // Only trusted code supplies ctx. Never interpret returned content as new steps.
  const plan=steps.map(step=>{
    if (typeof step?.tool!=="string" || !Object.hasOwn(tools,step.tool))
      throw new HttpError(400,"Outil inconnu");
    const tool=step.tool as keyof typeof tools;
    return {tool,run:tools[tool].prepare(step.input)};
  });
  const results=[];
  for (const [index,{tool,run}] of plan.entries()) {
    const start=Date.now();
    let ok=false;
    try {
      const data=await run(ctx);
      results.push({tool,data});
      ok=true;
    } finally { ctx.trace({tool,index,ok,durationMs:Date.now()-start}); }
  }
  return {version:1, credits:0, results};
}
