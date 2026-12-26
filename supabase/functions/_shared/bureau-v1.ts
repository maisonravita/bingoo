// Mon bureau (V1) : l'état réel du projet actif, ramené à 5 étapes et UNE action prioritaire (Bingoo Intelligence).
import { admin, type Workspace } from "./core.ts";
import { regimeV1 } from "./bingoo-v1-access.mjs";
// @ts-ignore module JS partagé (testé dans tests/etape-projet.mjs)
import { etatProjet } from "./etape-projet.mjs";
import { projetActif, qualiteProjet } from "./projet-actif.mjs";
import { etatResultats } from "./qualite-v1.mjs";
import { etatLivraison } from "./livraison.mjs";

const court = (v: unknown, n: number) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "";

export async function bureauV1(ws: Workspace) {
  // Le lancement automatique avance avec la minute planifiée, jamais parce qu'un écran s'ouvre
  const d = ((ws.profile as any)?.onboarding_v1 ?? {}) as any;
  const regime = regimeV1(ws);
  const domaine = court(d?.inspiration?.domaine, 120).toLowerCase();
  const [{data:dec}, {app,job}] = await Promise.all([
    domaine ? admin.from("saas_decortique").select("statut, rea").eq("domaine", domaine).maybeSingle() : Promise.resolve({data:null}),
    projetActif(admin, ws.id, d),
  ]);
  const a = app as any;
  const { count: videos } = a?.id ? await admin.from("ugc_videos").select("id", {count:"exact",head:true}).eq("workspace_id",ws.id).eq("script->>projet_app_id",a.id).eq("statut","pret").not("montage_url","is",null) : {count:0};
  const qualite = qualiteProjet(a, etatResultats);
  const cache = regime === "free" && !a?.id, c = cache ? null : d?.conception ?? null; // avant de payer, ni nom ni conception
  const livraison = a ? etatLivraison(a, job) : null;
  const pages = ((dec as any)?.rea?.pages ?? []).length;
  const faits = {
    regime, projet: !!(d?.inspiration || d?.idea), inspiration: court(d?.inspiration?.nom, 60) || null, nomProjet: court(d?.projectName, 60) || null,
    analyse: dec ? { statut: (dec as any).statut, pages } : null,
    conception: c?.ecrans?.length ? { source: c.source } : null,
    job: job ? { statut: (job as any).statut, etape: (job as any).etape, pause: (job as any).statut === "en_cours" && !!(job as any).erreur, reprise: (job as any).statut === "erreur" && regime === "build" ? ((job as any).alerte_at ? "equipe" : "auto") : null } : null,
    app: a ? { statut: a.statut, a_valider: !!a.attente_validation, public: a.statut === "pret" && !a.attente_validation, /* la colonne « public » est la vitrine de Bingoo, pas la mise en ligne */ encaisse: !!a.paiement?.actif && !a.paiement?.test, nom: (a.spec ?? a.brouillon)?.nom ?? null, verif_ok: qualite === "ok", qualite, refus: livraison?.id === "bloque" ? livraison.texte : null, verification: livraison?.id === "verification" } : null,
    plan_valide: !!d?.growth?.valide, videos: videos ?? 0, auto: d?.auto ?? null,
  };
  const etat = etatProjet(faits);
  // Ce que Bingoo sait du projet, en clair : la continuité d'une étape à l'autre
  const contexte = [
    faits.inspiration ? `Inspiré de ${faits.inspiration}${court(d?.inspiration?.montant_affiche, 60) ? ` (${court(d.inspiration.montant_affiche, 60)}, ${court(d.inspiration.date_chiffre, 30)})` : ""}` : null,
    pages && (dec as any)?.statut === "fait" ? `${pages} pages de l'original analysées` : null,
    c?.ecrans?.length ? `Conception : ${c.ecrans.length} écrans${c.formules?.length ? `, formules à ${c.formules.map((f: any) => f.prix + " €").join(" et ")}` : ""}${c.lecture?.points_faibles?.length ? `, ${c.lecture.points_faibles.length} points faibles de l'original pris en compte` : ""}` : null,
    faits.app ? `${faits.app.nom ?? "Ton SaaS"} : ${faits.app.statut === "pret" ? (faits.app.public ? "en ligne" : "construit, à valider") : faits.app.statut === "erreur" ? ((faits.job as any)?.pause ? "construction en pause" : (faits.job as any)?.reprise === "auto" || (faits.job as any)?.statut === "en_cours" ? "construction en cours de reprise" : "construction arrêtée") : "en construction"}${qualite === "ok" ? " · contrôle complet du robot réussi" : qualite === "a_corriger" ? " · corrections nécessaires" : " · contrôle du robot en attente"}` : null,
    faits.plan_valide ? "Plan d'acquisition validé" : null,
    faits.videos ? `${faits.videos} vidéo${faits.videos > 1 ? "s" : ""} UGC montée${faits.videos > 1 ? "s" : ""}` : null,
  ].filter(Boolean);
  return { ...etat, contexte, projet: cache ? null : faits.nomProjet ?? faits.app?.nom ?? null, app_id: a?.id ?? null, videos: faits.videos };
}
