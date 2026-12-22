import { strToU8, zipSync } from "npm:fflate@0.8.2";
import { cors, HttpError } from "./http.ts";

// Pagination par clé, même si PostgREST impose une limite inférieure à la nôtre.
export async function exporterProjet(db: any, membre: { ws: { id: string }; role: string; userId: string }, id: string) {
  if (membre.role !== "owner") throw new HttpError(403, "Seul le propriétaire de l’espace peut exporter le projet.");
  if (typeof id !== "string" || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) throw new HttpError(400, "Projet invalide.");
  const ws = membre.ws.id;
  const echec = () => new HttpError(500, "Lecture incomplète. Aucun fichier exporté, réessaie.");
  const { data: app, error } = await db.from("saas_apps").select("id,slug,statut,version,spec,brouillon")
    .eq("workspace_id", ws).eq("id", id).maybeSingle();
  if (error) throw echec();
  if (!app) throw new HttpError(404, "Projet introuvable.");

  const fichiers: Record<string, Uint8Array> = {};
  let taille = 0;
  function ajouter(nom: string, contenu: unknown, texte = false) {
    const octets = strToU8(texte ? String(contenu) : JSON.stringify(contenu, (k, v) => k === "_ip" ? undefined : v));
    taille += octets.length;
    if (taille > 8 * 1024 * 1024) throw new HttpError(413, "Le projet dépasse 8 Mio avant compression. Contacte le support pour un export complet.");
    fichiers[nom] = octets;
  }
  async function pages(prefixe: string, requete: () => any, apres?: (ligne: any) => Promise<void>) {
    let curseur = "", total = 0, page = 0;
    for (;;) {
      let q = requete().order("id").limit(100);
      if (curseur) q = q.gt("id", curseur);
      const { data, error } = await q;
      if (error || !Array.isArray(data)) throw echec();
      if (!data.length && total) break;
      ajouter(prefixe + "-" + (++page) + ".json", data);
      if (!data.length) break;
      if (apres) for (const ligne of data) await apres(ligne);
      total += data.length;
      curseur = data[data.length - 1].id;
    }
    return total;
  }
  for (const [nom, spec] of [["publication", app.spec], ["brouillon", app.brouillon]] as const) {
    if (!spec) continue;
    ajouter(nom + ".json", { nom: spec.nom, slogan: spec.slogan, pitch: spec.pitch, couleur: spec.couleur, famille: spec.famille, formules: spec.formules ?? [], page: spec.page ?? null, faq: spec.faq ?? null, legal: spec.legal ?? null, ecrans: spec.ecrans ?? [], collections: spec.collections ?? [] });
    // Le code de chaque écran, lisible tel quel (un fichier par écran)
    for (const e of spec.ecrans ?? []) if (typeof e?.code === "string" && e.code) ajouter("code/" + nom + "/" + String(e.id ?? "ecran").replace(/[^a-z0-9_-]/gi, "_").slice(0, 60) + ".js", e.code, true);
  }
  let decisions = 0;
  const dossiers = await pages("dossiers", () => db.from("dossiers_projet")
    .select("id,origine,reference,concept,clientele,fonctionnalites,ecrans,tarifs,differenciation,created_at,maj")
    .eq("workspace_id", ws).eq("app_id", id), async d => {
      decisions += await pages("decisions/" + d.id, () => db.from("dossier_decisions")
        .select("id,dossier_id,texte,auteur,created_at").eq("workspace_id", ws).eq("dossier_id", d.id));
    });

  // Le propriétaire Bingoo n'est pas administrateur des espaces privés de ses abonnés.
  const auth = await db.auth.admin.getUserById(membre.userId);
  if (auth.error || !auth.data.user) throw echec();
  const user = auth.data.user;
  let lignes = 0, espaceTrouve = false;
  if (user.email_confirmed_at && user.email) {
    const compte = await db.from("saas_app_users").select("id,espace_id").eq("app_id", id)
      .eq("email", user.email.toLowerCase()).eq("role", "admin").maybeSingle();
    if (compte.error) throw echec();
    const u = compte.data;
    if (u && (!u.espace_id || u.espace_id === u.id)) {
      espaceTrouve = true;
      lignes = await pages("donnees/lignes", () => db.from("saas_app_rows")
        .select("id,col,data,at,maj").eq("app_id", id).eq("espace_id", u.id));
    }
  }
  ajouter("projet.json", { id, slug: app.slug, statut: app.statut, version: app.version, date: new Date().toISOString(),
    dossiers, decisions, lignes, donnees: espaceTrouve ? "Espace personnel du propriétaire" : "Aucun espace personnel associé à l’adresse vérifiée du propriétaire",
    exclusions: "Espaces des clients, pièces jointes, comptes et clés de connexion" });
  return new Response(zipSync(fichiers, { level: 1 }), { headers: { ...cors,
    "Content-Type": "application/octet-stream", "Cache-Control": "private, no-store",
    "Content-Disposition": 'attachment; filename="bingoo-' + id + '.zip"' } });
}
