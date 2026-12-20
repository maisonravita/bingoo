// Import ZIP (Bingoo Build) — deux usages, au choix du membre à l'import :
// - « site » : un site déjà compilé (index.html + fichiers) mis en ligne tel quel sur bingoo.fr/#/site/<slug>.
//   Les fichiers sont envoyés directement du navigateur vers le stockage (adresses d'envoi signées), jamais par Bingoo.
// - « refaire » : les fichiers sources d'un projet fait ailleurs (export Lovable, Bolt…) ; Bingoo le reconstruit en SaaS
//   Bingoo (comptes, Stripe, robot, hébergement) avec la construction Build, qui lit les fichiers à la demande.
import { admin } from "./core.ts";
import { HttpError } from "./http.ts";
import { nouveauSlug } from "./app-build.ts";

const MAX_FICHIERS_SITE = 400, MAX_OCTETS_SITE = 25 * 1024 * 1024;
const MAX_FICHIERS_SOURCES = 500, MAX_OCTETS_SOURCES = 900 * 1024;
const dossier = (wsId: string, id: string) => `import/${wsId}/${id}`;

export function cheminSur(c: unknown): string | null {
  const s = String(c ?? "").replace(/\\/g, "/").replace(/^\.?\//, "").trim();
  if (!s || s.length > 200 || s.startsWith("/") || s.split("/").some((p) => p === ".." || p === "" || p.startsWith("."))) return null;
  if (!/^[\w\-./ @()+,~]+$/.test(s)) return null;
  return s;
}

async function placesHebergement(wsId: string) {
  const { data: plafonds } = await admin.rpc("bingoo_v1_plafonds", { p_formule: "build" });
  const max = Number((plafonds as Record<string, unknown>)?.hebergements ?? 3);
  const [{ count: apps }, { count: sites }] = await Promise.all([
    admin.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).not("statut", "in", "(remplace,retire,erreur)"),
    admin.from("imports_zip").select("id", { count: "exact", head: true }).eq("workspace_id", wsId).eq("mode", "site").in("statut", ["envoi", "en_ligne"]),
  ]);
  return max - (apps ?? 0) - (sites ?? 0);
}

// deno-lint-ignore no-explicit-any
export async function preparerSite(wsId: string, b: any) {
  const nom = String(b.nom ?? "").trim().slice(0, 60) || "Mon site";
  const liste = Array.isArray(b.fichiers) ? b.fichiers : [];
  if (!liste.length || liste.length > MAX_FICHIERS_SITE) throw new HttpError(400, `Un site importé compte de 1 à ${MAX_FICHIERS_SITE} fichiers.`);
  const fichiers = liste.map((f: Record<string, unknown>) => ({ chemin: cheminSur(f?.chemin), taille: Math.max(0, Number(f?.taille) || 0) }));
  if (fichiers.some((f: { chemin: string | null }) => !f.chemin)) throw new HttpError(400, "Un nom de fichier du ZIP n'est pas accepté (caractères spéciaux ou dossier caché).");
  const total = fichiers.reduce((s: number, f: { taille: number }) => s + f.taille, 0);
  if (total > MAX_OCTETS_SITE) throw new HttpError(400, "Le site dépasse 25 Mo : retire les vidéos ou les grosses images du ZIP.");
  if (!fichiers.some((f: { chemin: string }) => f.chemin === "index.html")) throw new HttpError(400, "Il faut un fichier index.html à la racine du ZIP (le dossier « dist » ou « build » de ton projet).");
  if (await placesHebergement(wsId) <= 0) throw new HttpError(402, "Tu as déjà 3 projets en ligne : retires-en un pour mettre celui-ci en ligne.");
  const { data: row, error } = await admin.from("imports_zip").insert({ workspace_id: wsId, mode: "site", nom, slug: nouveauSlug(nom), fichiers: fichiers.length, octets: total }).select("id, slug").single();
  if (error) throw new HttpError(500, error.message);
  const base = dossier(wsId, row!.id);
  const envois = [];
  for (const f of fichiers) {
    const { data, error: e } = await admin.storage.from("apps").createSignedUploadUrl(`${base}/${f.chemin}`, { upsert: true });
    if (e || !data) throw new HttpError(500, "Les adresses d'envoi n'ont pas pu être préparées. Réessaie.");
    envois.push({ chemin: f.chemin, path: data.path, token: data.token });
  }
  return { id: row!.id, slug: row!.slug, envois };
}

export async function terminerSite(wsId: string, id: string) {
  const { data: row } = await admin.from("imports_zip").select("id, slug, statut").eq("id", id).eq("workspace_id", wsId).eq("mode", "site").maybeSingle();
  if (!row) throw new HttpError(404, "Import introuvable.");
  const { data: racine } = await admin.storage.from("apps").list(dossier(wsId, id), { limit: 1000 });
  if (!(racine ?? []).some((o) => o.name === "index.html")) throw new HttpError(400, "index.html n'est pas arrivé : relance l'import.");
  await admin.from("imports_zip").update({ statut: "en_ligne", maj: new Date().toISOString() }).eq("id", id);
  return { slug: row.slug, adresse: `https://www.bingoo.fr/#/site/${row.slug}` };
}

// deno-lint-ignore no-explicit-any
export async function enregistrerSources(wsId: string, b: any) {
  const nom = String(b.nom ?? "").trim().slice(0, 60) || "Mon projet";
  const liste = Array.isArray(b.fichiers) ? b.fichiers : [];
  if (!liste.length || liste.length > MAX_FICHIERS_SOURCES) throw new HttpError(400, `Le projet doit compter de 1 à ${MAX_FICHIERS_SOURCES} fichiers de code.`);
  const fichiers: { chemin: string; contenu: string }[] = [];
  let total = 0;
  for (const f of liste) {
    const chemin = cheminSur(f?.chemin), contenu = typeof f?.contenu === "string" ? f.contenu : null;
    if (!chemin || contenu === null) continue;
    total += contenu.length;
    if (total > MAX_OCTETS_SOURCES) throw new HttpError(400, "Le code du projet dépasse 900 Ko : retire les gros fichiers de données du ZIP.");
    fichiers.push({ chemin, contenu });
  }
  if (!fichiers.length) throw new HttpError(400, "Aucun fichier de code lisible dans ce ZIP.");
  const { data: row, error } = await admin.from("imports_zip").insert({ workspace_id: wsId, mode: "refaire", nom, fichiers: fichiers.length, octets: total, statut: "en_ligne" }).select("id").single();
  if (error) throw new HttpError(500, error.message);
  const { error: e } = await admin.storage.from("apps").upload(`${dossier(wsId, row!.id)}/sources.json`, new Blob([JSON.stringify(fichiers)], { type: "application/json" }), { upsert: true, contentType: "application/json" });
  if (e) { await admin.from("imports_zip").delete().eq("id", row!.id); throw new HttpError(500, "Le code n'a pas pu être enregistré. Réessaie."); }
  return { id: row!.id, nom, fichiers: fichiers.length };
}

const SOURCES = new Map<string, { chemin: string; contenu: string }[]>();
export async function sourcesImport(wsId: string, id: string) {
  if (SOURCES.has(id)) return SOURCES.get(id)!;
  const { data, error } = await admin.storage.from("apps").download(`${dossier(wsId, id)}/sources.json`);
  if (error || !data) throw new Error("Le code importé est introuvable.");
  const liste = JSON.parse(await data.text()) as { chemin: string; contenu: string }[];
  SOURCES.set(id, liste);
  return liste;
}

export async function listerImports(wsId: string) {
  const { data } = await admin.from("imports_zip").select("id, mode, nom, slug, statut, fichiers, octets, job_id, cree").eq("workspace_id", wsId).neq("statut", "retire").order("cree", { ascending: false }).limit(20);
  return { imports: data ?? [] };
}

export async function retirerImport(wsId: string, id: string) {
  const { data: row } = await admin.from("imports_zip").select("id").eq("id", id).eq("workspace_id", wsId).maybeSingle();
  if (!row) throw new HttpError(404, "Import introuvable.");
  await admin.from("imports_zip").update({ statut: "retire", maj: new Date().toISOString() }).eq("id", id);
  // Les fichiers partent avec : un site retiré ne doit plus rien servir (ni consommer de trafic)
  const base = dossier(wsId, id);
  for (let i = 0; i < 20; i++) {
    const { data: objets } = await admin.storage.from("apps").list(base, { limit: 1000 });
    const noms = await toutLister(base, objets ?? []);
    if (!noms.length) break;
    await admin.storage.from("apps").remove(noms.slice(0, 1000));
    if (noms.length <= 1000) break;
  }
  return { ok: true };
}

// La liste du stockage ne descend pas dans les sous-dossiers : on les parcourt
// deno-lint-ignore no-explicit-any
async function toutLister(base: string, objets: any[]): Promise<string[]> {
  const noms: string[] = [];
  for (const o of objets) {
    if (o.id) noms.push(`${base}/${o.name}`);
    else { const { data } = await admin.storage.from("apps").list(`${base}/${o.name}`, { limit: 1000 }); noms.push(...await toutLister(`${base}/${o.name}`, data ?? [])); }
    if (noms.length >= 1000) break;
  }
  return noms;
}
