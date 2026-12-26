import { missionCards } from "../_shared/mission-cards.ts";
import { prospectCards } from "../_shared/mingoo-prospect-cards.ts";
// Fonction « v » : missions Mingoo v2 (travail pendant l'absence du membre).
//   POST /v/tick        passage programmé toutes les 10 min (clé cron)
//   POST /v/matin       bilan du matin des missions par e-mail (clé cron, 8 h Paris)
//   POST /v/commande    commande de mission depuis l'application { workspace_id, text } (session du membre)
//   POST /v/compteur    consommation IA du mois et plafonds des missions { workspace_id } (session du membre)
//   POST /v/demande     modifier, valider ou refuser une demande de devis préparée (session du membre ; aucun envoi ici)
//   POST /v/explorer-accueil  accueil Explorer calculé sur les revenus vérifiés { workspace_id, categorie?, pays?, anciennete?, revenu_min?, metier?, pitch?, objectif? }
//   POST /v/explorer-fiche    fiche d'une entreprise vérifiée { workspace_id, domaine }
//   POST /v/site-controle     contrôle sans IA d'une page publique { workspace_id, url }
//   POST /v/lens              Business Lens : analyse d'un business depuis l'extension { workspace_id?, url, titre, description, texte, prix[], liens[] }
//   POST /v/explorer    recherche Explorer { workspace_id, type, q, budget?, lieu? } (session du membre)
//   POST /v/connecteurs registre et état des connecteurs de l'espace { workspace_id } (session du membre)
//   POST /v/envoyer     envoie une demande de devis VALIDÉE depuis la boîte du membre { workspace_id, mission_id, index }
//   POST /v/export-pubs fichier CSV des pubs d'une mission pour le Gestionnaire de publicités Meta { workspace_id, mission_id, lien? }
//   POST /v/simulation  mission de test en IA simulée, menée de bout en bout tout de suite (clé cron, jamais pour un membre)
import { exporterProjet } from "../_shared/export-projet.ts";
import { HttpError, json, readJson, wrap } from "../_shared/http.ts";
import { regimeV1 } from "../_shared/bingoo-v1-access.mjs";
import { admin, aiBalance, aiBudget, aiSpent, ask, log, quota, requireMember, setAi } from "../_shared/core.ts";
import { explorerSimule, lireDemande, rechercher, type Demande } from "../_shared/explorer-v2.ts";
import { MESSAGES, plafondsMission } from "../_shared/plafonds-ia.ts";
import { avancer, bilanMatinCron, envoyerDemande, missionReply, passage } from "../_shared/mingoo-missions-v2-run.ts";
import { sendSystem, teamAddress } from "../_shared/mail.ts";
import { PIED_PROSPECTION, KINDS, missionCommand, briefing, deciderDemande, exportMeta, limitsFor, type Kind, type Mission } from "../_shared/mingoo-missions-v2.ts";

// Secrets gardés 5 min en mémoire : chaque tâche planifiée relisait la table (≈ 4 000 lectures par jour, autant de journaux)
const SECRETS_CACHE = new Map<string, { v: unknown; t: number }>();
async function lireSecret(name: string) {
  const c = SECRETS_CACHE.get(name);
  if (c && Date.now() - c.t < 300_000) return c.v as string | undefined;
  const { data } = await admin.from("app_secrets").select("value").eq("name", name).maybeSingle();
  if (data?.value) SECRETS_CACHE.set(name, { v: data.value, t: Date.now() });
  return data?.value as string | undefined;
}
async function cleCron(req: Request) {
  const data = { value: await lireSecret("cron_key") };
  const attendu = String(data?.value ?? "") || `absent-${crypto.randomUUID()}`;
  if ((req.headers.get("x-cron-key") ?? "") !== attendu) throw new HttpError(401, "Clé invalide");
}

Deno.serve(wrap(async (req) => {
  if (req.method !== "POST") throw new HttpError(405, "POST attendu");
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  const name = parts[parts.indexOf("v") + 1] ?? "";
  // deno-lint-ignore no-explicit-any
  const b = await readJson<any>(req);
  if (name === "tick") { await cleCron(req); return json(await passage(5)); }
  if (name === "matin") {
    await cleCron(req);
    const jour = new Date().toISOString().slice(0, 10);
    return json(await bilanMatinCron(async (ws, sujet, texte) => {
      const to = await teamAddress(ws);
      if (!to) throw new Error("aucune adresse");
      return sendSystem({ to, subject: sujet, text: texte, fromName: "Mingoo de Bingoo!", key: `missions-matin-${ws.id}-${jour}` });
    }));
  }
  if (name === "suivi") {
    const { ws,userId } = await requireMember(req,b.workspace_id);
    const table=()=>admin.from("mingoo_missions_v2");
    const scope={workspace_id:ws.id,user_id:userId,simulated:false};
    if (b.action!==undefined) {
      const {action,mission_id,version}=b;
      if (!["pause","reprendre","arreter"].includes(action) || typeof mission_id!=="string" ||
          !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(mission_id) ||
          typeof version!=="string" || !Number.isFinite(Date.parse(version)))
        throw new HttpError(400,"Commande invalide.");
      const {data:row,error}=await table().select("state,next_at,ends_at").match({...scope,id:mission_id,updated_at:version}).maybeSingle();
      if(error) throw new HttpError(503,"Lecture impossible.");
      const now=new Date().toISOString();
      if(!row || !(action==="pause"?row.state==="active":action==="reprendre"?row.state==="pause":["active","pause"].includes(row.state)))
        throw new HttpError(409,"La mission a changé. Actualise le suivi.");
      if(action==="reprendre" && Date.parse(row.ends_at)<=Date.now()) throw new HttpError(409,"Le délai de cette mission est dépassé.");
      const state=action==="pause"?"pause":action==="reprendre"?"active":"arretee";
      // Preserve an existing reservation so a quick resume cannot launch a second worker.
      const next_at=state==="arretee"?null:state==="pause"?row.next_at:
        row.next_at && Date.parse(row.next_at)>Date.now()?row.next_at:now;
      let q=table().update({state,next_at,updated_at:now}).match({...scope,id:mission_id,state:row.state,updated_at:version});
      q=row.next_at?q.eq("next_at",row.next_at):q.is("next_at",null);
      const changed=await q.select("id").maybeSingle();
      if(changed.error||!changed.data) throw new HttpError(409,"Action non confirmée. Actualise le suivi.");
      return json({state});
    }
    const {data,error}=await table().select("*").match(b.mission_id?{...scope,id:String(b.mission_id)}:scope).neq("state","proposee").order("created_at",{ascending:false}).limit(20);
    if(error) throw new HttpError(503,"Suivi indisponible. Réessaie dans un instant.");
    const {signature}=await import("../_shared/mail.ts");
    const {boitePrete}=await import("../_shared/connecteurs-registre.ts");
    const ready=boitePrete(ws);
    return json({missions:(data??[]).map(row=>{
      const m=row as Mission;
      const config=KINDS[m.kind];
      const done=new Set(m.journal.filter(e=>e.ok).map(e=>e.step));
      const prospects=m.kind==="prospection"?prospectCards(Array.isArray(m.results.prospects)?m.results.prospects:[],(m.results.cadre as {secteur?:string})?.secteur):[];
      return {cards:missionCards(m.kind,m.results),prospects,id:m.id,version:row.updated_at,title:config.label,objective:m.objective,state:m.state,
        steps:config.steps.map(key=>({key,done:done.has(key)})),spent:m.spent_eur,max:m.max_eur,
        messages:Array.isArray(m.results.demandes)?m.results.demandes.map(d=>({
          fournisseur:d.fournisseur,contact:d.contact,objet:d.objet,message:d.message,statut:d.statut,envoyee_at:d.envoyee_at,
          pied:d.type==="prospection"?PIED_PROSPECTION:"",
          signature:signature(ws).trim(),from:ready===true?ws.integrations?.mailbox?.email:null,
        })):[],
        end:m.ends_at,history:m.journal.slice(-8).reverse(),report:briefing(m),
        demos:m.kind==="prospection" && ["pause","terminee"].includes(m.state) &&
          prospects.some(p=>p.demo)};
    })});
  }
  if (name === "commande") {
    const { ws, userId } = await requireMember(req, b.workspace_id);
    setAi({ ws: ws.id, feature: "mission/commande", live: true });
    const reply = await missionReply(ws, userId, String(b.text ?? ""), !!b.regenerate);
    return json({ reply, steps: [], links: [], creations: [] });
  }
  if (name === "compteur") {
    const { ws } = await requireMember(req, b.workspace_id);
    const debut = new Date(); debut.setUTCDate(1); debut.setUTCHours(0, 0, 0, 0);
    const [depense, enveloppe, recharges, { data: ms }, { data: couts }] = await Promise.all([
      aiSpent(ws.id), aiBudget(ws.id), aiBalance(ws.id),
      admin.from("mingoo_missions_v2").select("state, updated_at").eq("workspace_id", ws.id).in("state", ["active", "pause", "terminee", "arretee"]),
      admin.from("ai_usage").select("cost_eur").eq("workspace_id", ws.id).not("mission_id", "is", null).gte("at", debut.toISOString()),
    ]);
    const liste = (ms ?? []) as { state: string; updated_at: string }[];
    const repart = new Date(Date.UTC(debut.getUTCFullYear(), debut.getUTCMonth() + 1, 1));
    const p = plafondsMission(ws.plan, enveloppe);
    return json({
      offre: ws.plan, enveloppe_eur: enveloppe, depense_eur: Math.round(depense * 100) / 100, recharges_eur: recharges,
      utilise_pct: enveloppe > 0 ? Math.min(100, Math.round(depense / enveloppe * 100)) : 100, repart_le: repart.toISOString().slice(0, 10),
      missions: {
        comprises: !!p, plafond_par_mission_eur: p?.eur ?? 0, duree_max_heures: p?.heures ?? 0, actives_max: p?.actives ?? 0,
        actives: liste.filter((m) => m.state === "active").length, en_pause: liste.filter((m) => m.state === "pause").length,
        terminees_ce_mois: liste.filter((m) => ["terminee", "arretee"].includes(m.state) && m.updated_at >= debut.toISOString()).length,
        cout_ce_mois_eur: Math.round(((couts ?? []) as { cost_eur: number }[]).reduce((a, r) => a + Number(r.cost_eur ?? 0), 0) * 100) / 100,
      },
    });
  }
  if (name === "lens-badge") {
    // Pastille de Business Lens : le revenu vérifié d'un domaine, s'il est dans l'Explorer. Membre connecté seulement.
    const jeton = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(jeton);
    if (!u?.user) throw new HttpError(401, "Connexion requise");
    const d = String(b.domaine ?? "").toLowerCase().replace(/^www\./, "").slice(0, 120);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return json({ revenu_30j: null });
    const { data: v } = await admin.from("explorer_reussites_v2").select("revenu_30j, croissance_30j, nom, domaine, fait, pour_qui").eq("domaine", d).maybeSingle();
    const { horsExplorer } = await import("../_shared/explorer-accueil.ts");
    return json({ revenu_30j: v && !horsExplorer(v) ? v.revenu_30j : null, croissance_30j: v?.croissance_30j ?? null });
  }
  if (name === "lens") {
    // L'extension n'a pas l'espace sous la main : on prend celui du membre connecté (le premier, comme le reste de Bingoo!)
    let wsId = String(b.workspace_id ?? "");
    if (!wsId) {
      const jeton = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      const { data: u } = await admin.auth.getUser(jeton);
      if (!u?.user) throw new HttpError(401, "Connecte-toi sur bingoo.fr, puis rouvre Business Lens.");
      const { data: m } = await admin.from("members").select("workspace_id").eq("user_id", u.user.id).limit(1).maybeSingle();
      wsId = String(m?.workspace_id ?? "");
    }
    const { ws } = await requireMember(req, wsId);
    const L = await import("../_shared/business-lens.ts");
    let page; try { page = L.lirePage(b); } catch (e) { throw new HttpError(400, (e as Error).message); }
    await quota(ws.id, "business_lens", 40, 1, true);
    const domaine = new URL(page.url).hostname.replace(/^www\./, "");
    const { data: v } = await admin.from("explorer_reussites_v2").select("nom, revenu_30j, croissance_30j, fonde, categorie").eq("domaine", domaine).maybeSingle();
    const constats = L.constatsSansIA(page);
    const nom = String(v?.nom || page.titre.split(/[|–—:-]/)[0] || domaine).trim().slice(0, 60);
    let analyse = null, message: string | null = null;
    const { avecSecours, askJson } = await import("../_shared/core.ts");
    setAi({ ws: ws.id, feature: "lens", live: true });
    try {
      analyse = await avecSecours(async () => L.nettoyerAnalyse(await askJson<any>(L.promptLens(page, constats, v), { maxTokens: 2500 })), () => null, "business lens");
      if (!analyse) message = "Mingoo n'a pas pu terminer l'analyse détaillée de cette page pour le moment. Voici ce que la page montre.";
    } catch (e) {
      if ((e as { status?: number })?.status !== 402) throw e;
      message = "L'analyse détaillée par Mingoo (modèle économique, forces, budget…) fait partie des offres payantes, Bingoo Premium, 29,99 € par mois. Voici ce que la page montre.";
    }
    await log(ws.id, "business_lens", domaine);
    return json({ url: page.url, domaine, nom, verifie: v ? { revenu_30j: v.revenu_30j, croissance_30j: v.croissance_30j, fonde: v.fonde, categorie: v.categorie } : null,
      constats, analyse, message, sections: L.SECTIONS, brief: L.briefProjet(page, analyse, nom) });
  }
  if (name === "site-controle") {
    const { ws } = await requireMember(req, b.workspace_id);
    let u: URL;
    try { u = new URL(String(b.url ?? "")); } catch { throw new HttpError(400, "Adresse invalide."); }
    if (!/^https?:$/.test(u.protocol)) throw new HttpError(400, "Adresse invalide.");
    await quota(ws.id, "site_controle", 20, 1, true);
    const { safeFetchText } = await import("../_shared/safefetch.ts");
    const { controlerSite } = await import("../_shared/controle-site.ts");
    const t0 = Date.now();
    const r = await safeFetchText(u.toString(), { headers: { "user-agent": "Mozilla/5.0 (compatible; Bingoo/1.0; +https://bingoo.fr)", accept: "text/html" } }, 2_000_000, 15000);
    const ms = Date.now() - t0;
    if (!r.ok || !/html/i.test(r.type) || r.text.length < 200) throw new HttpError(422, r.status ? `Le site a répondu ${r.status} : la page n'a pas pu être lue.` : "La page n'a pas pu être lue (adresse introuvable ou site trop lent).");
    await log(ws.id, "site_controle", u.hostname);
    return json({ url: r.url, ...controlerSite(r.text, r.url, ms, r.text.length) });
  }
  if (name === "explorer") {
    const { ws } = await requireMember(req, b.workspace_id);
    let d: Demande;
    try { d = lireDemande(b); } catch (e) { throw new HttpError(400, (e as Error).message); }
    await quota(ws.id, "explorer_v2", 30, 1, true);
    await log(ws.id, "explorer_v2", `${d.type} : ${d.q}`.slice(0, 200));
    setAi({ ws: ws.id, feature: "explorer/v2", live: true });
    // Simulation (tests) : seulement avec la clé cron, jamais pour un membre
    const simule = b.simulation === true && await cleCron(req).then(() => true, () => false);
    return json(await rechercher(d, {
      ai: simule ? explorerSimule : (prompt, sources) => ask(prompt, { fast: true, maxTokens: 3000, sources,
        system: "Tu es Mingoo. Réponds uniquement en JSON valide, en français. N'invente ni entreprise, ni chiffre, ni adresse : tout vient des pages lues.",
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 4, user_location: { type: "approximate", country: "FR", timezone: "Europe/Paris" } }] }),
      cacheLire: async (cle) => (await admin.from("explorer_cache_v2").select("resultats, created_at, simule").eq("cle", simule ? `sim|${cle}` : cle).maybeSingle()).data,
      cacheEcrire: async (cle, dd, resultats) => { await admin.from("explorer_cache_v2").upsert({ cle: simule ? `sim|${cle}` : cle, type: dd.type, q: dd.q, resultats, simule, created_at: new Date().toISOString() }); },
      reussites: async (q, budget) => {
        const { horsExplorer } = await import("../_shared/explorer-accueil.ts");
        const map = (r: any) => ({ nom: r.nom, domaine: r.domaine, categorie: r.categorie, pays: r.pays, fait: r.fait, pour_qui: r.pour_qui,
          revenu_30j: r.revenu_30j, croissance_30j: r.croissance_30j, source: r.source, verifie_at: r.verifie_at, fonde: r.fonde ?? null });
        const parMots = ((await admin.rpc("explorer_reussites_chercher_v2", { q, lim: budget == null ? 6 : 40 })).data ?? []).filter((r: any) => !horsExplorer(r)).map(map);
        if (budget == null) return parMots;
        // Avec un budget : les entreprises trouvées par les mots, complétées par celles qui ont démarré petit (filtrées ensuite par adapteAuBudget)
        const plafond = budget <= 5000 ? 30000 : budget <= 20000 ? 100000 : budget <= 100000 ? 400000 : 1e12;
        const { data } = await admin.from("explorer_reussites_v2").select("nom, domaine, categorie, pays, fait, pour_qui, revenu_30j, croissance_30j, source, verifie_at, fonde")
          .not("fait", "is", null).gte("revenu_30j", 500).lte("revenu_30j", plafond).gte("fonde", new Date(Date.now() - 4 * 365.25 * 864e5).toISOString().slice(0, 10))
          .order("revenu_30j", { ascending: false }).limit(60);
        const vus = new Set(parMots.map((r: any) => r.domaine));
        return [...parMots, ...(data ?? []).filter((r: any) => !horsExplorer(r) && !vus.has(r.domaine)).map(map)];
      },
      now: () => new Date(), simule,
    }));
  }
  if (name === "onboarding-decouverte" || name === "onboarding-amplifier") {
    const { ws } = await requireMember(req,b.workspace_id);
    const { decouvrir, amplifier } = await import("../_shared/onboarding-decouverte.ts");
    if (name === "onboarding-amplifier") {
      if (!["pro","build"].includes(regimeV1(ws))) throw new HttpError(402,"L’amélioration de ton idée est réservée à Bingoo Premium.");
      return json(await amplifier(ws));
    }
    return json(await decouvrir(ws,b.mode,b.idee,b.profil,b.choix));
  }
  if (name === "premiers-clients-v1") {
    const { ws } = await requireMember(req, b.workspace_id);
    const { premiersClients } = await import("../_shared/premiers-clients-v1.ts");
    return json(await premiersClients(ws, b));
  }
  if (name === "projets-v1") {
    const { ws } = await requireMember(req, b.workspace_id);
    const m = await import("../_shared/conception-v1.ts");
    if (b.action === "activer") return json(await m.activerProjet(ws, b.id));
    if (b.action === "supprimer") return json(await m.supprimerProjet(ws, b.id));
    return json(await m.mesProjets(ws));
  }
  if (name === "presentateurs") {
    // Questionnaire, avant le paiement : les présentateurs HeyGen avec leur aperçu. Lecture seule, sans crédit ; aucun rendu possible ici.
    await requireMember(req, b.workspace_id);
    const { listerAvatars } = await import("../_shared/studio-ugc.ts");
    return json(await listerAvatars());
  }
  if (name === "studio-ugc") {
    // Bingoo Studio : vidéos UGC (scripts à tourner, ou rendu avatar quand le service est branché)
    const { ws } = await requireMember(req, b.workspace_id);
    const m = await import("../_shared/studio-ugc.ts");
    if (regimeV1(ws) !== "build") throw new HttpError(402, "Les vidéos UGC sont comprises dans Bingoo Premium.");
    if (b.action === "script") return json(await m.ecrireScript(ws, { angle: b.angle, message_id: b.message_id }));
    if (b.action === "avatars") return json(await m.listerAvatars());
    if (b.action === "avatar") return json(await m.rendreAvatar(ws.id, String(b.id ?? ""), typeof b.avatar_id === "string" ? b.avatar_id.slice(0, 64) : null));
    await m.suivreRendus(ws.id).catch(() => null);
    return json(await m.listerUgc(ws.id));
  }
  if (name === "import-zip") {
    // Bingoo Build : importer un projet en ZIP, en ligne tel quel ou refait dans Bingoo
    const { ws } = await requireMember(req, b.workspace_id);
    const m = await import("../_shared/import-zip.ts");
    if (b.action === "lister") return json(await m.listerImports(ws.id));
    if (regimeV1(ws) !== "build") throw new HttpError(402, "L'import d'un projet en ZIP est compris dans Bingoo Premium.");
    if (b.action === "preparer") return json(await m.preparerSite(ws.id, b));
    if (b.action === "terminer") return json(await m.terminerSite(ws.id, String(b.id ?? "")));
    if (b.action === "retirer") return json(await m.retirerImport(ws.id, String(b.id ?? "")));
    if (b.action === "refaire") {
      const r = await m.enregistrerSources(ws.id, b);
      const { lancerBuild } = await import("../_shared/build-v1.ts");
      const job = await lancerBuild(ws, { import_id: r.id });
      return json({ ...r, job });
    }
    throw new HttpError(400, "Action inconnue.");
  }
  if (name === "build-v1") {
    // Bingoo Build : Bingoo construit (ou corrige) le SaaS du membre lui-même
    const { ws } = await requireMember(req, b.workspace_id);
    const m = await import("../_shared/build-v1.ts");
    if (b.action === "etat") return json(await m.etatBuild(ws.id));
    if (regimeV1(ws) !== "build") throw new HttpError(402, "La construction par Bingoo est comprise dans Bingoo Premium.");
    if (b.action === "arreter") return json(await m.arreterBuild(ws.id));
    if (b.action === "annuler-modification") return json(await m.annulerModification(ws.id, String(b.id ?? "")));
    return json(await m.lancerBuild(ws, b));
  }
  if (name === "admin-marges") {
    // Administrateur seulement (table admins, par identifiant de compte) : argent encaissé et frais Stripe du mois
    const { data: au } = await admin.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, ""));
    const { data: ok } = au?.user && !au.user.is_anonymous ? await admin.from("admins").select("user_id").eq("user_id", au.user.id).maybeSingle() : { data: null };
    if (!ok) throw new HttpError(403, "Accès réservé à l'administrateur");
    const { encaissementsDuMois } = await import("../_shared/growth.ts");
    return json(await encaissementsDuMois());
  }
  if (name === "etude-url-v1") {
    // Analyse d'un SaaS depuis son adresse, ou vérification d'une inspiration d'Explorer (Premium, une lecture IA gardée)
    const { ws } = await requireMember(req, b.workspace_id);
    const { etudierAdresse } = await import("../_shared/etude-url.ts");
    return json(await etudierAdresse(ws, b.adresse));
  }
  if (name === "fiches-fr-v1") {
    const { ws } = await requireMember(req, b.workspace_id);
    const { traduireFiches } = await import("../_shared/fiches-fr.ts");
    return json(await traduireFiches(ws, b.domaines));
  }
  if (name === "opportunite-v1") {
    // Score d'opportunité d'un SaaS de l'Explorer (sans IA, compte requis)
    await requireMember(req, b.workspace_id);
    const { opportuniteDe } = await import("../_shared/conception-v1.ts");
    return json(await opportuniteDe(String(b.domaine ?? "")));
  }
  if (name === "publier-v1") {
    // Validation du créateur : son SaaS construit (aperçu privé) passe en ligne
    const { ws } = await requireMember(req, b.workspace_id);
    const { regimeV1 } = await import("../_shared/bingoo-v1-access.mjs");
    if (!["pro", "build"].includes(regimeV1(ws))) throw new HttpError(402, "La mise en ligne est incluse dans Bingoo Premium.");
    const { data: app } = await admin.from("saas_apps").select("id, statut, attente_validation, slug, spec, version, verif").eq("id", String(b.app_id ?? "")).eq("workspace_id", ws.id).maybeSingle();
    if (!app) throw new HttpError(404, "SaaS introuvable.");
    if ((app as any).statut !== "pret") throw new HttpError(409, "Ton SaaS n'est pas encore fini de construire.");
    // Un parcours essentiel qui échoue (ou pas encore joué) interdit la mise en ligne : vérifié ici, pas seulement dans l'écran
    { const { refusDeLivraison } = await import("../_shared/parcours.mjs"); const refus = refusDeLivraison(app); if (refus && (app as any).attente_validation) throw new HttpError(409, refus); }
    if ((app as any).attente_validation) {
      const { error } = await admin.from("saas_apps").update({ attente_validation: false, maj: new Date().toISOString() }).eq("id", (app as any).id);
      if (error) throw new HttpError(503, "La mise en ligne n'a pas abouti. Réessaie.");
      await log(ws.id, "saas_publie", `${(app as any).spec?.nom ?? "SaaS"} publié par son créateur`).catch(() => {});
    }
    return json({ ok: true, adresse: `https://www.bingoo.fr/#/app/${(app as any).slug}` });
  }
  if (name === "bureau-v1") {
    const { ws } = await requireMember(req, b.workspace_id);
    const { bureauV1 } = await import("../_shared/bureau-v1.ts");
    return json(await bureauV1(ws));
  }
  if (name === "conception-v1") {
    // Pro / Build : Bingoo! tranche la conception du SaaS avant que le membre parle à son IA
    const { ws } = await requireMember(req, b.workspace_id);
    const { conceptionLue, conceptionV1 } = await import("../_shared/conception-v1.ts");
    // L'offre écrite par le membre (ce qu'il vend, à qui, à quel prix) : enregistrée dans son parcours, suivie à la construction
    if (typeof b.offre === "string") {
      const offre = b.offre.replace(/\s+/g, " ").trim().slice(0, 1500);
      // Pas encore construit : la conception est à refaire avec cette offre (au lancement, jamais ici : enregistrer ne paie rien)
      const ob = (ws.profile as any)?.onboarding_v1 ?? {}, { projetActif } = await import("../_shared/projet-actif.mjs"), actif = await projetActif(admin, ws.id, ob) as any;
      const profil = { ...(ws.profile as any ?? {}), onboarding_v1: { ...ob, offre, ...(ob.conception && offre !== String(ob.offre ?? "") && !actif?.app && actif?.job?.statut !== "en_cours" ? { conception: { ...ob.conception, pour: "offre modifiée" } } : {}) } };
      const { error } = await admin.from("workspaces").update({ profile: profil }).eq("id", ws.id);
      if (error) throw new HttpError(503, "Ton offre n'a pas pu être enregistrée. Réessaie.");
      return json({ offre });
    }
    if (b.refaire === true) return json(await conceptionV1(ws, true)); // bouton « Proposer une autre conception »
    if (b.lancer === true && regimeV1(ws) === "build") { // bouton « Lancer » : la suite (conception, construction) avance sur le serveur
      const { relancerAuto } = await import("../_shared/auto-v1.ts"); await relancerAuto(ws);
      const { data: frais } = await admin.from("workspaces").select("*").eq("id", ws.id).single(); return json(await conceptionLue(frais as any));
    }
    return json(await conceptionLue(ws));
  }
  if (name === "onboarding-mini") {
    const { ws } = await requireMember(req,b.workspace_id);
    const { miniAnalyse } = await import("../_shared/onboarding-mini-route.ts");
    return json(await miniAnalyse(ws.id,b.domaine));
  }
  if (name === "explorer-apercu" || name === "explorer-selection") {
    // Aperçu agrégé jusqu’au résultat final, puis deux cartes réelles réservées par espace.
    const { ws } = await requireMember(req, b.workspace_id);
    const categorie = typeof b.categorie === "string" && b.categorie.length <= 60 ? b.categorie : null;
    const valeur = b.objectif ?? b.revenu_min; // Compatibilité pendant le déploiement du frontend.
    const montant = valeur == null ? null : Number(valeur);
    const objectif = montant !== null && Number.isFinite(montant) && montant >= 500 ? Math.min(1e6,montant) : null;
    const jeune = b.jeune === true;
    const final = name === "explorer-selection";
    const table = () => admin.from("onboarding_saas_previews");
    if (final) {
      if (objectif === null) throw new HttpError(400,"Objectif mensuel manquant.");
      const existing = await admin.rpc("onboarding_saas_reservation_v2",{ws:ws.id});
      if (existing.error) throw new HttpError(503, "Sélection indisponible.");
      if (existing.data) return json(existing.data);
    }
    const { apercuOnboarding, apercuCible, selectionOnboarding } = await import("../_shared/onboarding-apercu.ts");
    if (objectif === null) {
      const params = { categorie, revenu_min:null, anciennete:jeune?"moins1":null,pays:null,q:null };
      let {data,error}=await admin.rpc("explorer_accueil_v3c",{p:params});
      if(error)({data,error}=await admin.rpc("explorer_accueil_v3",{p:params}));
      if(error)throw new HttpError(503,"Aperçu de l'Explorer indisponible.");
      return json(apercuOnboarding(data,jeune));
    }
    // Le SQL applique la fourchette sur l'ensemble du catalogue vérifié et ordonne
    // les revenus par proximité de l'objectif. Pas de repli sur le top des gros SaaS.
    const {data,error}=await admin.rpc("onboarding_saas_cibles_v2",{p:{categorie,jeune,objectif,cartes:final}});
    if(error)throw new HttpError(503,"Sélection proche de ton objectif indisponible.");
    if (!final) return json(apercuCible(data));
    const snapshot = selectionOnboarding(data, { categorie, jeune, objectif });
    // Aucun résultat : laisse le membre ajuster ses critères sans réserver une sélection vide.
    if (!snapshot.cartes.length) return json(snapshot);
    const reservation = await table().upsert({ workspace_id: ws.id, snapshot }, { onConflict: "workspace_id", ignoreDuplicates: true });
    if (reservation.error) throw new HttpError(503, "Impossible de réserver la sélection.");
    // Si deux requêtes arrivent en parallèle, seule la réservation gagnante est renvoyée.
    const saved = await table().select("snapshot").eq("workspace_id", ws.id).single();
    if (saved.error || !saved.data) throw new HttpError(503, "Sélection indisponible.");
    return json(saved.data.snapshot);
  }
  if (name === "explorer-accueil") {
    // Accueil de l'Explorer : calculé sur les revenus vérifiés, sans IA, gardé 6 h par jeu de filtres (revenus suspects exclus)
    const { ws } = await requireMember(req, b.workspace_id);
    const court = (v: unknown, n: number) => (typeof v === "string" && v.length <= n ? v : null);
    const { rubriques, marches, pourToi, motsProjet } = await import("../_shared/explorer-accueil.ts");
    const params = { categorie: court(b.categorie, 60), pays: court(b.pays, 3), anciennete: ["moins1", "1a3", "plus3"].includes(b.anciennete) ? b.anciennete : null,
      revenu_min: Number.isFinite(Number(b.revenu_min)) && Number(b.revenu_min) > 0 ? Math.min(1e7, Number(b.revenu_min)) : null,
      q: motsProjet(court(b.metier, 120), court(b.pitch, 400)) };
    // Version gardée 6 h en base (explorer_accueil_v3c) ; repli sur le calcul direct si le cache échoue
    let { data, error } = await admin.rpc("explorer_accueil_v3c", { p: params });
    if (error) ({ data, error } = await admin.rpc("explorer_accueil_v3", { p: params }));
    if (error) throw new HttpError(500, "Données de l'Explorer indisponibles pour le moment.");
    const objectif = typeof b.objectif === "string" ? b.objectif : (ws as any).profile?.objectif ?? null;
    const pt = pourToi(data?.pour_toi ?? []);
    const { data: freeReport, error: freeError } = await admin.from("explorer_free_reports")
      .select("domaine").eq("workspace_id", ws.id).maybeSingle();
    if (freeError) throw new HttpError(503, "Accès au catalogue indisponible pour le moment.");
    return json({ rapport_gratuit: freeReport?.domaine ?? null, rubriques: [...(pt ? [pt] : []), ...rubriques(data?.lignes ?? [], objectif, new Date())], marches: marches(data?.categories ?? []),
      filtres: data?.filtres ?? null, verifie_le: data?.verifie_le ?? null, total: data?.total ?? 0, ...params, q: undefined });
  }
  if (name === "explorer-fiche" || name === "explorer-detail") {
    const { ws, userId } = await requireMember(req, b.workspace_id);
    const d = String(b.domaine ?? "").toLowerCase().trim().replace(/^www[.]/, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) || d.length > 120) throw new HttpError(400, "Adresse invalide.");
    const { data, error } = await admin.rpc("explorer_fiche_v2", { d });
    if (error) throw new HttpError(500, "Fiche indisponible pour le moment.");
    const { horsExplorer } = await import("../_shared/explorer-accueil.ts");
    if (!data || horsExplorer(data)) throw new HttpError(404, "Entreprise introuvable.");
    const regime = regimeV1(ws);
    if (regime !== "legacy") {
      // La fiche (50/mois) et le rapport complet (10/mois) sont distincts.
      // Aucun quota n'est consommé avant de confirmer l'existence de la fiche.
      const genre = name === "explorer-detail" ? "fiche" : "rapport";
      const { data: ok, error: droitError } = await admin.rpc("bingoo_v1_reserver", { p_ws: ws.id, p_genre: genre, p_domaine: d, p_item: "" });
      if (droitError) throw new HttpError(503, "Droits indisponibles pour le moment.");
      if (ok !== true) throw new HttpError(402, "Tu as atteint la limite de ton abonnement Bingoo.");
      if (genre === "rapport") return json(data);
      // Liste blanche : pas d'historique détaillé ni de captures du rapport.
      const champs = ["nom", "domaine", "categorie", "pays", "fonde", "fait", "pour_qui", "prix", "revenu_30j", "montant_affiche", "preuve", "date_chiffre", "verifie_at", "vignette", "source"];
      return json(Object.fromEntries(champs.filter(k => Object.hasOwn(data,k)).map(k => [k,data[k]])));
    }
    const plan = String(ws.plan ?? "");
    const entitled = plan === "fondateur" || (["explorer", "explorer_pro", "lancer_pro", "business", "solo", "pro"].includes(plan)
      && ["active", "trialing", "past_due"].includes(String(ws.plan_status ?? "")));
    const { data: administrator, error: adminError } = await admin.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
    if (adminError) throw new HttpError(503, "Droits indisponibles pour le moment.");
    if (!entitled && !administrator) {
      const { error: insertError } = await admin.from("explorer_free_reports")
        .upsert({ workspace_id: ws.id, domaine: d }, { onConflict: "workspace_id", ignoreDuplicates: true });
      if (insertError) throw new HttpError(503, "Accès au rapport indisponible pour le moment.");
      const { data: free, error: readError } = await admin.from("explorer_free_reports")
        .select("domaine").eq("workspace_id", ws.id).single();
      if (readError) throw new HttpError(503, "Accès au rapport indisponible pour le moment.");
      if (free?.domaine !== d) throw new HttpError(402, "Ce rapport est réservé aux abonnés.");
    }
    return json(data);
  }
  if (name === "connecteurs") {
    const { ws } = await requireMember(req, b.workspace_id);
    const { etatConnecteurs } = await import("../_shared/connecteurs-registre.ts");
    // Les connexions sortantes (webhooks) sont rangées par projet, dans saas_apps.connexions
    const { data: apps } = await admin.from("saas_apps").select("connexions").eq("workspace_id", ws.id).limit(50);
    const urls = (apps ?? []).flatMap((a: any) => (Array.isArray(a.connexions?.liste) ? a.connexions.liste : []).map((c: any) => ({ url: String(c?.url ?? "") }))).filter((c: { url: string }) => c.url);
    return json({ connecteurs: etatConnecteurs(ws as any, urls) });
  }
  if (name === "envoyer") {
    const { ws,userId } = await requireMember(req, b.workspace_id);
    return json(await envoyerDemande(ws, String(b.mission_id ?? ""), Number(b.index),userId,b.confirmation));
  }
  if (name === "export") return exporterProjet(admin, await requireMember(req, b.workspace_id), b.app_id);
  if (name === "export-pubs") {
    const { ws } = await requireMember(req, b.workspace_id);
    const { data: m } = await admin.from("mingoo_missions_v2").select("*").eq("id", String(b.mission_id ?? "")).eq("workspace_id", ws.id).maybeSingle();
    if (!m) throw new HttpError(404, "Mission introuvable");
    const lien = /^https:\/\/[^\s]+$/.test(String(b.lien ?? "")) ? String(b.lien) : ((ws as any).profile?.site ?? null);
    let ex; try { ex = exportMeta(m as Mission, lien); } catch (e) { throw new HttpError(400, (e as Error).message); }
    return json({ fichier: `bingoo-pubs-${String(m.id).slice(0, 8)}.csv`, csv: ex.csv, avertissements: ex.avertissements });
  }
  if (name === "demande") {
    const {ws,userId}=await requireMember(req,b.workspace_id);
    const scope={id:String(b.mission_id??""),workspace_id:ws.id,user_id:userId,simulated:false};
    const {data:m}=await admin.from("mingoo_missions_v2").select("results,updated_at,state").match(scope).maybeSingle();
    if(!m) throw new HttpError(404,"Mission introuvable");
    const list=m.results?.demandes;
    if(!Array.isArray(list)||!Number.isInteger(b.index)||!list[b.index])throw new HttpError(400,"Message introuvable.");
    if(!["pause","terminee","arretee"].includes(m.state)||list.some(d=>d.statut==="envoi")||
       (b.version!==undefined&&b.version!==m.updated_at))throw new HttpError(409,"Mission modifiée ou occupée. Actualise le suivi.");
    const d=list[b.index];
    let message=String(b.message??d.message).trim();
    if(b.action==="modifier"&&d.type==="prospection"&&!message.endsWith(PIED_PROSPECTION))message+=PIED_PROSPECTION;
    if(b.action==="modifier"&&(message.length>5000||String(b.objet??"").length>200||/[\r\n]/.test(String(b.objet??""))))
      throw new HttpError(400,"Vérifie la longueur du message et de l’objet.");
    let demandes;
    try{demandes=deciderDemande(list,b.index,String(b.action??""),{objet:b.objet,message});}
    catch(e){throw new HttpError(400,(e as Error).message);}
    const saved=await admin.from("mingoo_missions_v2").update({results:{...m.results,demandes},updated_at:new Date().toISOString()})
      .match({...scope,updated_at:m.updated_at}).select("id").maybeSingle();
    if(saved.error||!saved.data)throw new HttpError(409,"Modification non confirmée. Actualise le suivi.");
    return json({ demandes });
  }
  // Bureau : « Travailler pendant X heures » — le clic du membre vaut confirmation (pas de code à recopier).
  // Même chemin que la commande du chat (missionCommand → proposer → confirmer), mêmes plafonds.
  if (name === "lancer") {
    const { ws, userId } = await requireMember(req, b.workspace_id);
    const kind = String(b.kind ?? "");
    if (!["fournisseurs", "opportunites", "publicites", "radar", "espion", "prospection"].includes(kind)) throw new HttpError(400, "Type de mission inconnu");
    const objectif = String(b.objectif ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    if (objectif.length < 5) throw new HttpError(400, "Dis à Mingoo ce qu'il doit chercher (une phrase suffit).");
    const heures = Math.max(1, Math.min(168, Math.round(Number(b.heures) || 1)));
    const cmd = missionCommand(`Mission ${kind} : ${objectif}`);
    if (!cmd || cmd.op !== "propose") throw new HttpError(400, "Mission non comprise");
    const lim = limitsFor(ws.plan, await aiBudget(ws.id), heures, new Date());
    if (!lim) throw new HttpError(402, MESSAGES.gratuit);
    const { data: code, error } = await admin.rpc("mingoo_missions_v2_proposer", { w: ws.id, u: userId, k: cmd.kind, obj: cmd.objective,
      p: { budget: cmd.budget, heures: lim.heures, depuis: "bureau" }, eur: lim.max_eur, etapes: lim.max_steps, fin: lim.ends_at, actives: lim.actives });
    if (error) throw new HttpError(/limite/.test(error.message) ? 409 : 500, /limite/.test(error.message) ? MESSAGES.actives(lim.actives) : "Mission non enregistrée. Réessaie dans un instant.");
    const { data: ok } = await admin.rpc("mingoo_missions_v2_confirmer", { w: ws.id, u: userId, code });
    if (!ok) throw new HttpError(409, "Mission non lancée : réessaie dans un instant.");
    return json({ lancee: true, heures: lim.heures, max_eur: lim.max_eur });
  }
  // Écran « Mon activité » : piloter UNE mission précise (la commande du chat agit sur la plus récente)
  if (name === "piloter") {
    const { ws } = await requireMember(req, b.workspace_id);
    const op = String(b.op ?? "");
    if (!["pause", "reprendre", "arreter"].includes(op)) throw new HttpError(400, "Action inconnue");
    const depuis = op === "reprendre" ? ["pause"] : op === "pause" ? ["active"] : ["active", "pause"];
    const maj: Record<string, unknown> = { state: op === "pause" ? "pause" : op === "reprendre" ? "active" : "arretee", updated_at: new Date().toISOString(), next_at: op === "reprendre" ? new Date().toISOString() : null };
    if (op === "reprendre") {
      // Même règle qu'à la création : pas plus de missions actives que l'offre n'en permet
      const p = plafondsMission(ws.plan, await aiBudget(ws.id));
      const { count } = await admin.from("mingoo_missions_v2").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).eq("state", "active");
      if (!p) throw new HttpError(402, MESSAGES.gratuit);
      if ((count ?? 0) >= p.actives) throw new HttpError(409, MESSAGES.actives(p.actives));
    }
    const { data, error } = await admin.from("mingoo_missions_v2").update(maj).eq("id", String(b.mission_id ?? "")).eq("workspace_id", ws.id).in("state", depuis).select("id, state").maybeSingle();
    if (error) throw new HttpError(500, error.message);
    if (!data) throw new HttpError(409, "Cette mission a déjà changé d'état : actualise la page.");
    return json(data);
  }
  // Écran « Mon activité » : bilan du matin par e-mail (même réglage que la commande « Bilan du matin : oui/non »)
  if (name === "bilan-matin") {
    const { ws } = await requireMember(req, b.workspace_id);
    const { data: w } = await admin.from("workspaces").select("profile").eq("id", ws.id).single();
    const actif = b.actif === true;
    await admin.from("workspaces").update({ profile: { ...((w?.profile ?? {}) as object), bilan_missions: actif } }).eq("id", ws.id);
    return json({ actif });
  }
  if (name === "simulation") {
    await cleCron(req);
    const kind = (["fournisseurs", "opportunites", "publicites", "prospection"].includes(b.kind) ? b.kind : "fournisseurs") as Kind;
    const { data: mb } = await admin.from("members").select("user_id, workspaces(plan)").eq("workspace_id", b.workspace_id).limit(1).single();
    if (!mb) throw new HttpError(404, "Espace inconnu");
    const lim = limitsFor("max", 29, 2, new Date())!; // simulation : barème le plus large, coût nul (IA simulée)
    const { data: code, error } = await admin.rpc("mingoo_missions_v2_proposer", { w: b.workspace_id, u: mb.user_id, k: kind,
      obj: String(b.objective ?? (kind === "prospection" ? "Simulation : 5 restaurants à Paris qui pourraient avoir besoin d'un site" : "Simulation : 200 t-shirts brodés, budget 2000 €")), p: { budget: 2000, heures: 2 }, eur: lim.max_eur, etapes: lim.max_steps, fin: lim.ends_at, actives: 99, simule: true });
    if (error) throw new HttpError(400, error.message);
    await admin.rpc("mingoo_missions_v2_confirmer", { w: b.workspace_id, u: mb.user_id, code });
    const { data: row } = await admin.from("mingoo_missions_v2").select("*").eq("workspace_id", b.workspace_id).eq("simulated", true).order("created_at", { ascending: false }).limit(1).single();
    let m = row as Mission; const passages = [];
    for (let i = 0; i < 8 && m.state === "active"; i++) {
      passages.push(await avancer(m));
      m = (await admin.from("mingoo_missions_v2").select("*").eq("id", m.id).single()).data as Mission;
    }
    return json({ id: m.id, state: m.state, passages, briefing: briefing(m) });
  }
  throw new HttpError(404, "Action inconnue");
}));


