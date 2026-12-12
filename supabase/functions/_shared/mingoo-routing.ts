type Models = {standard:string;fast:string;advanced?:string};
export function chooseAssistantRoute(text:string, models:Models) {
  const prompt=text.trim();
  const writing=prompt.length<=800 && /^(?:reformule|traduis|résume|corrige|raccourcis)(?: (?:en (?:anglais|français|espagnol)|ce texte|cette phrase))?\s*:\s*\S/iu.test(prompt);
  const complex=/(?:analyse (?:approfondie|stratégique)|plan de financement|business plan|modélise|scénarios? (?:de croissance|financiers?)|audit complet)/iu.test(prompt);
  const primary=writing?models.fast:complex&&models.advanced?models.advanced:models.standard;
  return {primary, tools:!writing, fallback:primary===models.standard?null:models.standard};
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
