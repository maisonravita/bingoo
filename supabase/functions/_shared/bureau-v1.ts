// Mon bureau (V1) : l'état réel du projet actif, ramené à 5 étapes et UNE action prioritaire (Bingoo Intelligence).
import { admin, type Workspace } from "./core.ts";
import { regimeV1 } from "./bingoo-v1-access.mjs";
// @ts-ignore module JS partagé (testé dans tests/etape-projet.mjs)
import { etatProjet } from "./etape-projet.mjs";

const court = (v: unknown, n: number) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "";

export async function bureauV1(ws: Workspace) {
  // Lancement automatique après le paiement : on le fait avancer en arrière-plan, sans faire attendre l'affichage
  if ((ws.profile as any)?.onboarding_v1?.auto?.demande) {
    const travail = import("./auto-v1.ts").then((m) => m.demarrerAuto(ws)).catch((e) => console.warn("auto v1", (e as Error)?.message));
    // deno-lint-ignore no-explicit-any
    const rt = (globalThis as any).EdgeRuntime; if (rt?.waitUntil) rt.waitUntil(travail);
  }
  const d = ((ws.profile as any)?.onboarding_v1 ?? {}) as any;
  const regime = regimeV1(ws);
  const domaine = court(d?.inspiration?.domaine, 120).toLowerCase();
  const [{ data: dec }, { data: job }, { data: dossier }, { count: videos }] = await Promise.all([
    domaine ? admin.from("saas_decortique").select("statut, rea").eq("domaine", domaine).maybeSingle() : Promise.resolve({ data: null }),
    admin.from("build_v1_jobs").select("statut, etape, app_id").eq("workspace_id", ws.id).order("cree", { ascending: false }).limit(1).maybeSingle(),
    domaine ? admin.from("dossiers_projet").select("app_id").eq("workspace_id", ws.id).eq("origine", "explorer").eq("reference", domaine).maybeSingle() : Promise.resolve({ data: null }),
    admin.from("ugc_videos").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id),
  ]);
  // Le SaaS du projet actif : celui de son dossier, sinon celui de la dernière construction
  const appId = (dossier as any)?.app_id ?? (job as any)?.app_id ?? null;
  const { data: app } = appId ? await admin.from("saas_apps").select("id, slug, statut, public, attente_validation, paiement, spec, brouillon, verif").eq("id", appId).eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire)").maybeSingle() : { data: null };
  const a = app as any;
  const c = d?.conception ?? null;
  const pages = ((dec as any)?.rea?.pages ?? []).length;
  const faits = {
    regime, projet: !!(d?.inspiration || d?.idea), inspiration: court(d?.inspiration?.nom, 60) || null, nomProjet: court(d?.projectName, 60) || null,
    analyse: dec ? { statut: (dec as any).statut, pages } : null,
    conception: c?.ecrans?.length ? { source: c.source } : null,
    job: job ? { statut: (job as any).statut, etape: (job as any).etape } : null,
    app: a ? { statut: a.statut, a_valider: !!a.attente_validation, public: !!a.public, encaisse: !!a.paiement?.actif, nom: (a.spec ?? a.brouillon)?.nom ?? null, verif_ok: a.verif?.ok ?? null } : null,
    plan_valide: !!d?.growth?.valide, videos: videos ?? 0, auto: d?.auto ?? null,
  };
  const etat = etatProjet(faits);
  // Ce que Bingoo sait du projet, en clair : la continuité d'une étape à l'autre
  const contexte = [
    faits.inspiration ? `Inspiré de ${faits.inspiration}${d?.inspiration?.revenu_30j ? ` (${Math.round(Number(d.inspiration.revenu_30j)).toLocaleString("fr-FR")} $ encaissés en 30 jours)` : ""}` : null,
    pages && (dec as any)?.statut === "fait" ? `${pages} pages de l'original analysées` : null,
    c?.ecrans?.length ? `Conception : ${c.ecrans.length} écrans${c.formules?.length ? `, formules à ${c.formules.map((f: any) => f.prix + " €").join(" et ")}` : ""}${c.lecture?.points_faibles?.length ? `, ${c.lecture.points_faibles.length} points faibles de l'original pris en compte` : ""}` : null,
    faits.app ? `${faits.app.nom ?? "Ton SaaS"} : ${faits.app.statut === "pret" ? (faits.app.public ? "en ligne" : "construit, à valider") : faits.app.statut === "erreur" ? "construction arrêtée" : "en construction"}${a?.verif?.resultats ? ` · ${(a.verif.resultats as any[]).filter((x) => x.ok).length}/${(a.verif.resultats as any[]).length} écrans validés par le robot` : ""}` : null,
    faits.plan_valide ? "Plan d'acquisition validé" : null,
    faits.videos ? `${faits.videos} vidéo${faits.videos > 1 ? "s" : ""} UGC` : null,
  ].filter(Boolean);
  return { ...etat, contexte, projet: faits.nomProjet ?? faits.app?.nom ?? null };
}
