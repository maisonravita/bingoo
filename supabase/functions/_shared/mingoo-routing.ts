type Models = {standard:string;fast:string;advanced?:string};
/** Recherche approfondie : étude de marché, analyse concurrentielle, benchmark, tendances d'un secteur… */
export const RECHERCHE_PROFONDE=/(?:recherche approfondie|étude de marché|etude de marche|analyse (?:du |de |le )?marché|analyse concurrentielle|benchmark|panorama|état des lieux|tendances? (?:du|de|d'un) (?:marché|secteur)|qui sont (?:les|mes) concurrents|taille du marché|swot|pestel)/iu;
export function chooseAssistantRoute(text:string, models:Models, profonde=false) {
  const prompt=text.trim();
  const writing=prompt.length<=800 && /^(?:reformule|traduis|résume|corrige|raccourcis)(?: (?:en (?:anglais|français|espagnol)|ce texte|cette phrase))?\s*:\s*\S/iu.test(prompt);
  const complex=/(?:analyse (?:approfondie|stratégique)|plan de financement|business plan|modélise|scénarios? (?:de croissance|financiers?)|audit complet)/iu.test(prompt);
  const deep=!writing && (profonde || RECHERCHE_PROFONDE.test(prompt));
  const primary=writing?models.fast:(complex||deep)&&models.advanced?models.advanced:models.standard;
  return {primary, tools:!writing, deep, fallback:primary===models.standard?null:models.standard};
}

export async function runAssistantRoute<T>(route:ReturnType<typeof chooseAssistantRoute>, invoke:(model:string)=>Promise<T>) {
  try { return await invoke(route.primary); }
  catch (error) {
    // Only an explicit rejection before any tool work. Never replay a timeout or a billing error.
    if (!(error instanceof ProviderBusy) || !route.fallback) throw error;
    return invoke(route.fallback);
  }
}

export class ProviderBusy extends Error {
  constructor() {super("Modèle temporairement indisponible.");}
}
