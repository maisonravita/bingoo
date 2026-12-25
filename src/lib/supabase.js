import { createClient } from "@supabase/supabase-js";
import { messageMembre } from "./messageMembre.js";
import { QUOTA_LABEL, QUOTA_OF, quotaMax, refreshQuotas } from "./quota";

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);


/** Nombre d'actions encore possibles aujourd'hui (le compteur serveur repart à minuit UTC). */
export async function quotaLeft(ws, kind) {
  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase.from("activity").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).eq("kind", kind).gte("created_at", since.toISOString());
  const max = quotaMax(kind, ws.plan);
  return { left: Math.max(0, max - (count ?? 0)), max };
}

/** Appelle une action serveur ; renvoie les données ou lève une erreur lisible. */
/** Modification de l'atelier (moteur central) : une clé par geste, renvoyée telle quelle si le réseau coupe. Le serveur
 *  n'applique jamais deux fois la même clé : renvoyer est sans risque. attente(true/false) signale la coupure à l'écran. */
export async function fnAtelier(body, { attente } = {}) {
  const cle = (globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
  for (let essai = 0; ; essai++) {
    try { const r = await fn("r/saas-app-reglages", { ...body, cle }); attente?.(false); return r; }
    catch (e) {
      if (!e.reseau || essai >= 6) { attente?.(false); throw e; }
      attente?.(true);
      await new Promise((ok) => { const t = setTimeout(fin, Math.min(30000, 1500 * 2 ** essai)); function fin() { clearTimeout(t); removeEventListener("online", fin); ok(); } addEventListener("online", fin); });
    }
  }
}
export async function fn(name, body) {
  const { data, error } = await supabase.functions.invoke(name.includes("/") ? name : `k/${name}`, { body });
  if (error) {
    let message = error.message;
    try { const j = await error.context?.json?.(); if (j?.error) message = j.error; } catch { /* corps illisible */ }
    if (/non-2xx|Failed to fetch|FunctionsFetchError/i.test(message)) message = "Le serveur n'a pas pu terminer (délai ou surcharge). Réessaie dans un instant.";
    if (/^Limite du jour atteinte/i.test(message)) {
      const label = /saas-(construire|lancer-idee)$/.test(name) ? "constructions" : QUOTA_LABEL[QUOTA_OF[name.split("/").pop()]];
      message = `Tu as utilisé toutes les ${label ?? "actions de ce type"} prévues par ta formule aujourd'hui. Tu peux continuer demain matin, ou passer à une formule plus grande dans Abonnement.`;
    }
    if (/^Crée ton compte/.test(message) && navigator.userActivation?.isActive !== false) window.dispatchEvent(new CustomEvent("bingoo-compte", { detail: null }));
    const err = new Error(messageMembre(message));
    if (err.message !== message) console.warn(name, message);
    // Coupure réseau (la requête n'est jamais arrivée, ou la réponse s'est perdue) : l'appelant peut renvoyer le même geste
    err.reseau = error.name === "FunctionsFetchError" || /Failed to (fetch|send)/i.test(String(error.message ?? ""));
    err.statut = error.context?.status ?? null;
    throw err;
  }
  if (data?.error) throw new Error(messageMembre(data.error));
  if (QUOTA_OF[name.split("/").pop()]) refreshQuotas();
  return data;
}
