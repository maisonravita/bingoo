// Contexte de la requête en cours : à quel espace et à quelle fonction imputer chaque appel IA (suivi des coûts, budgets).
import { AsyncLocalStorage } from "node:async_hooks";

// essential : traitement des réponses de prospects, jamais bloqué par un budget
// live : demande faite par un utilisateur connecté (prioritaire sur les tâches de fond quand le plafond approche)
// compteur : cumul des appels d'une construction (moteur de pages : coût, jetons et modèle notés, plafond 0,50 €)
export type Compteur = { cout: number; entree: number; sortie: number; appels: number; modeles: Record<string, number> };
// plafond : € au plus pour ce projet (absent : dépense comptée, non limitée) ; strict : rien ne part si le compteur est illisible
export type Contexte = { projet?: string; phase?: string; cible?: string | null; plafond?: number | null; strict?: boolean };
export type AiCtx = { contexte?: Contexte; missionId?: string; ws?: string | null; feature?: string; essential?: boolean; live?: boolean; compteur?: Compteur };
export const aiCtx = new AsyncLocalStorage<AiCtx>();

/** Précise l'espace (ou la fonction) pour la suite de la requête. Les boucles des tâches planifiées l'appellent à chaque espace. */
export function setAi(p: Partial<AiCtx>) {
  const s = aiCtx.getStore();
  if (s) {
    if (p.ws!==undefined && p.ws!==s.ws) delete s.missionId;
    Object.assign(s,p);
  }
}

// Bind costs to this async branch only. Do not retain mission identity on workspace changes.
export function withMissionCost<T>(ws:string, missionId:string, action:()=>Promise<T>) {
  const parent=aiCtx.getStore();
  if (parent?.ws && parent.ws!==ws) throw new Error("Contexte de mission incohérent");
  return aiCtx.run({...parent,ws,missionId},action);
}

/** Étiquette les appels IA de cette branche seulement (les écrans s'écrivent en parallèle) : projet, étape, écran. Voir cout-projet.mjs. */
export function pourProjet<T>(contexte: Contexte, action: () => Promise<T>) {
  const parent = aiCtx.getStore();
  return aiCtx.run({ ...parent, contexte: { ...parent?.contexte, ...contexte } }, action);
}
