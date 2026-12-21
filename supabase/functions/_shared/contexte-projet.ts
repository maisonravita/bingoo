// Bingoo Intelligence, première brique (20 déc. 2026) : la mémoire centrale du projet.
// Un seul endroit assemble ce que Bingoo sait du projet du membre (conception, offre, score, plan validé, décisions,
// résultats et ce qui a déjà été essayé) ; la construction, le Studio UGC et le diagnostic lisent le même contexte.
import { admin } from "./core.ts";
import { projetActif } from "./projet-actif.mjs";

const court = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function contexteProjet(wsId: string) {
  const { data: w } = await admin.from("workspaces").select("profile").eq("id", wsId).maybeSingle();
  const d = (w as any)?.profile?.onboarding_v1 ?? {};
  const c = d.conception ?? {};
  const { dossier, app } = await projetActif(admin, wsId, d);
  const [{ data: decisions }, { data: essais }] = await Promise.all([
    dossier ? admin.from("dossier_decisions").select("texte, created_at").eq("dossier_id", (dossier as any).id).order("created_at", { ascending: false }).limit(12) : Promise.resolve({ data: [] as any[] }),
    app ? admin.from("saas_app_diagnostics").select("obstacle, action, applique_at, avant").eq("app_id", (app as any).id).order("applique_at", { ascending: false }).limit(6) : Promise.resolve({ data: [] as any[] }),
  ]);
  const g = d.growth?.valide ? d.growth : null;
  const o = c.opportunite;
  return {
    nom: court(d.projectName, 60),
    inspiration: d.inspiration?.nom ?? null,
    concept: court(c.concept, 400),
    clientele: court(c.clientele || d.clientele, 200),
    offre: court(d.offre, 1200) || null,
    formules: (c.formules ?? []).map((f: any) => `${f.nom} ${f.prix} €/mois`),
    fonctions_cles: (c.fonctions_cles ?? []).slice(0, 6),
    a_faire_mieux: (c.ameliorations ?? []).slice(0, 4),
    canaux_origine: (c.canaux_origine ?? []).slice(0, 6),
    score: o ? { global: o.global, verdict: o.verdict, conseils: o.conseils } : null,
    messages_valides: g ? g.messages.map((m: any) => `${m.angle} : ${m.texte}`) : [],
    decisions: (decisions ?? []).map((x: any) => court(x.texte, 200)),
    etat_saas: app ? (app.statut !== "pret" ? "construction en cours ou interrompue" : app.attente_validation || !app.public ? "construit, à valider" : "en ligne") : "pas encore construit",
    deja_essaye: (essais ?? []).map((x: any) => `${x.action?.libelle ?? x.obstacle} (${String(x.applique_at).slice(0, 10)})${x.avant?.effet?.statut === "observe" ? ` : conversion observée ${x.avant.effet.avant.conversion}% → ${x.avant.effet.apres.conversion}% (sans preuve de causalité)` : x.avant?.effet?.statut === "non_concluant" ? " : données insuffisantes" : ""}`),
  };
}

/** Le même contexte, en texte court, pour une IA (construction, scripts) */
export function resumeContexte(x: Awaited<ReturnType<typeof contexteProjet>>): string {
  const l = (t: string, v: unknown) => (Array.isArray(v) ? v.length : v) ? `- ${t} : ${Array.isArray(v) ? v.join(" ; ") : v}` : "";
  return ["MÉMOIRE DU PROJET (à respecter dans tout ce que tu produis)",
    l("Projet", x.nom), l("Inspiré de", x.inspiration), l("Concept", x.concept), l("Clientèle", x.clientele), l("Offre du membre (prioritaire)", x.offre),
    l("Formules", x.formules), l("Fonctions clés", x.fonctions_cles), l("À faire mieux que l'original", x.a_faire_mieux), l("Canaux de l'original", x.canaux_origine),
    x.score ? `- Score d'opportunité : ${x.score.global}/100 (${x.score.verdict}) ; conseils : ${x.score.conseils.join(" ")}` : "",
    l("Messages d'acquisition validés par le membre", x.messages_valides), l("Décisions du projet", x.decisions), l("État du SaaS", x.etat_saas), l("Déjà essayé", x.deja_essaye),
  ].filter(Boolean).join("\n");
}
