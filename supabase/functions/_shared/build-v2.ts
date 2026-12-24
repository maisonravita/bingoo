// Construction v2 (22 déc. 2026) : direction artistique d'abord, structure posée par le serveur, écrans écrits en parallèle à partir
// d'écrans professionnels de la bibliothèque, contrôle avant enregistrement. Mesuré avant : 17 appels à la suite, 1,49 €, 9 min.
// Les corrections, les imports et « l'offre du membre » gardent la méthode conversationnelle (build-v1.ts).
// deno-lint-ignore-file no-explicit-any
import { NOMS_GESTES } from "./art.mjs";
import { admin, cleAvant, garderRefus, iaMessages, plafondProjet } from "./core.ts";
import { HttpError } from "./http.ts";
import { pourProjet, setAi } from "./ai-ctx.ts";
// @ts-ignore module JS partagé
import { coutProjet } from "./cout-projet.mjs";
// @ts-ignore module JS partagé
import { MSG_PLAFOND_PROJET } from "./caisse-projet.mjs";
import { appelerConstruire } from "./mcp-construire.ts";
import { DOC, DOC_PUBLIC, ICONES } from "./app-build.ts";
import { FAMILLES } from "./familles.ts";
import { SPEC as BIBLIOTHEQUE } from "./modeles.ts";
import { PRELUDE } from "./modeles-prelude.ts";
import { METIERS_ECRANS } from "./modeles-metiers.ts";
import { alignerCode } from "./contrat-donnees.ts";
import { nettoyerPage, structureOrigine, textesDePage, textesOrigine, tropProches } from "./page-plan.ts";
// @ts-ignore module JS partagé
// @ts-ignore module JS partagé (testé dans tests/composition.mjs)
import { codeAccueil, composerEcran, planAccueil } from "./accueil-metier.mjs";
// @ts-ignore module JS partagé
import { appliquer, candidats, choisir, emblemeDe, epurer, PRINCIPES_ECRANS, PRINCIPES_VITRINE } from "./direction-artistique.mjs";
// @ts-ignore module JS partagé
import { codeSecours, controlerEcran, estDur } from "./qualite-ecran.mjs";
// @ts-ignore module JS partagé
import { champJeton, manquesEcran, orphelines, repartir } from "./couverture.mjs";
// @ts-ignore module JS partagé
import { completer, completude, contratParcours, retirerPromesses } from "./parcours.mjs";
// @ts-ignore module JS partagé
import { consigneMetier } from "./metiers.mjs";
// @ts-ignore module JS partagé
import { socleDuDomaine } from "./modele-proche.mjs";
// @ts-ignore module JS partagé
// @ts-ignore module JS partagé
import { consigneRegles, preparer } from "./metier.mjs";
import { cle, codeDe, coupeAuMot, prochaine, retoucher, sansReprise, squelette } from "./methode-v2.mjs";

const EN_PARALLELE = 4;
const ECHEANCE_MS = 125_000; // tâche serveur coupée vers 150 s
const DERNIER_DEPART_MS = 70_000; // un écran prend jusqu'à une minute : au-delà, il part au passage suivant
const VERROU_MS = 3 * 60_000;

const biblio = new Map<string, any>();
const modele = (m: string) => { if (!biblio.has(m)) { try { biblio.set(m, BIBLIOTHEQUE[m]?.({}) ?? null); } catch { biblio.set(m, null); } } return biblio.get(m); };
const referenceDe = (id: string) => { const [m, e] = String(id ?? "").split("/"); if (m === "metier") return METIERS_ECRANS[e] ?? ""; const x = modele(m)?.ecrans?.find((y: any) => y.id === e); return x ? String(x.code).replace(PRELUDE, "").trim() : ""; };
const catalogueEcrans = () => Object.entries(METIERS_ECRANS).map(([k, c]) => `metier/${k}${k.startsWith("pub_") ? " (page publique)" : ""} : ${c.split("\n")[0].replace(/^\/\/ /, "")} (à préférer)`).join("\n") + "\n" + Object.keys(BIBLIOTHEQUE).flatMap((m) => (modele(m)?.ecrans ?? []).map((e: any) => `${m}/${e.id}${e.public ? " (page publique)" : ""} : ${String(e.but ?? e.titre).slice(0, 110)}`)).join("\n");

export const KIT = `${DOC}

COMPOSANTS PROFESSIONNELS BINGOO (déjà fournis, à utiliser en priorité ; ne les redéfinis jamais) :
- <\${Entete} titre sous>boutons</\${Entete}> : haut de chaque écran privé, une seule fois : seulement les boutons entre ses balises, la page vient APRÈS, pas dedans. Il remplace ui.Page.
- <\${Carte} titre actions classe>…</\${Carte}> : bloc blanc. <\${TitreCarte} icone titre sous>…</\${TitreCarte}> : titre avec icône dans une carte.
- <\${Kpi} icone label valeur sous tendance=\${evol(actuel, precedent)}/> : indicateur. evol rend un pourcentage ou null. Jamais une tendance inventée.
- <\${Bouton} onClick secondaire petit disabled>…</\${Bouton}> : un seul bouton principal par écran, les autres « secondaire ».
- <\${Pill} ton="vert|orange|rouge|bleu|violet|gris">…</\${Pill}> : tout statut. <\${Avatar} nom/> : initiales d'une personne. <\${Menu} actions=\${[["Modifier", () => …], ["Supprimer", () => …]]}/> : actions d'une ligne.
- <\${Segments} valeur onChange options=\${[[valeur, libellé]]}/> : filtre court. <\${Onglets} valeur onChange options/> : vues d'un écran. <\${Recherche} valeur onInput placeholder/> : recherche.
- <\${Vide} icone titre texte action=\${html\`<\${Bouton} …>\`}/> : état vide. ilya(date), jourISO(date), decale(nJours) : aides de date.
- <\${ChoixRecherche} label valeur onChange options=\${[[valeur, libellé]]}/> : choisir parmi plus de 8 éléments (client, produit). <\${Panneau} ouvert onFermer titre actions>…</\${Panneau}> : fiche ouverte sur le côté, la liste reste visible.
- <\${Courbe} titre donnees=\${[{ label, valeur, compare? }]} format=\${fmt.eur} compare="Mois dernier"/> : évolution dans le temps, calculée sur les vraies données.
- <\${Barres} titre donnees=\${[{ label, valeur }]} format onChoisir/> : comparaison (les noms longs se couchent seuls). <\${Anneau} donnees/> : répartition en 6 parts au plus. <\${Entonnoir} donnees/> : pertes d'une étape à l'autre. <\${Chaleur} donnees=\${[{ date, valeur }]} libelle="séances"/> : régularité jour par jour. Tous s'explorent au doigt et au clavier. Un graphique seulement s'il répond à une question du métier.
- <\${FormulaireEtapes} etapes=\${[{ titre, aide, champs: [{ nom, label, type: "email|telephone|date|nombre|long", options, requis }] }]} onEnvoyer=\${async (valeurs) => …} envoyer="Demander un devis" merci="…"/> : formulaire en étapes. À prendre pour une page publique de plus de 4 champs.
- ui.Input accepte aide et suffixe ; il vérifie seul e-mail, téléphone et champ obligatoire. ui.Select montre 2 à 4 choix courts en boutons.

ESPACES DE TRAVAIL (déjà fournis, adaptés au téléphone : ils donnent au logiciel la forme du métier) :
- <\${Etapes} etapes=\${[[valeur, libellé]]} lignes champ="etape" rendu=\${(l) => …} onDeplacer=\${(id, valeur) => …} onOuvrir somme/> : suivi par étapes, toutes visibles, les vides repliées.
- <\${Semaine} lignes debut="date_debut" fin="date_fin" ressource="formateur" ressources=\${[noms]} libelleRessource="Formateur" rendu onOuvrir onCreer=\${(jourISO, ressource) => …}/> : planning, une ligne par personne, salle ou véhicule.
- <\${AFaire} titre taches=\${[{ id, titre, detail, date, action: ["Relancer", () => …] }]}/> : ce qui attend quelqu'un aujourd'hui, les retards d'abord. Le meilleur début d'un tableau de bord.
- <\${Fiche} titre sous statut infos=\${[["E-mail", v]]} actions=\${html\`…\`} onRetour>…</\${Fiche}> : page complète d'un dossier, d'une personne, d'une session (identité à gauche, travail à droite). Remplace Entete sur cette vue.
- <\${Frise} evenements=\${[{ date, titre, texte }]}/> : historique. <\${Appel} personnes=\${[{ id, nom }]} presents=\${[ids]} onChange=\${(ids, id, present) => …}/> : feuille de présence. <\${Remplissage} pris total libelle="places"/> : places prises.
- <\${Journee} lignes debut="debut" duree="duree" ressource="membre" ressources=\${[noms]} ton=\${(l) => "vert"} rendu onOuvrir onCreer=\${(dateHeure, qui) => …} jour onJour/> : rendez-vous d'une journée, une colonne par personne, heures à gauche.
- <\${Boite} lignes choisi=\${id} onChoisir=\${setId} titre=\${(l) => …} detail repere=\${(l) => html\`<\${Score} valeur=\${l.score}/>\`} marque filtres>élément ouvert</\${Boite}> : tri d'une file (messages, demandes, tickets, avis) sans changer d'écran.
- <\${Occupation} biens=\${[{ id, titre, sous, image }]} sejours=\${[{ id, bien, debut, fin, libelle, etat: "ferme|option|demande" }]} libelle="Logement" onBien onSejour/> : ce qui est loué ou réservé, mois par mois.
- <\${Indicateurs} lignes=\${[{ nom, valeurs: [nombres], inverse, alerte }]} choisi onChoisir>détail de l'indicateur, avec Courbe</\${Indicateurs}> : pilotage par les chiffres.
- ÉCRANS COMPLETS PAR MÉTIER (liste, saisie, fiche, règles, e-mails ; à placer tels quels, seuls ou dans un onglet, dès que spec.metier connaît la famille) : <\${Reservations} vue="planning|suivi"/>, <\${Rendezvous}/>, <\${Affaires}/>, <\${Stock}/>, <\${Factures} type="factures|devis"/>, <\${Sessions}/>, <\${Lecons}/>, <\${Contenus}/>, <\${Membres}/>, <\${Mesures}/>, <\${Projets}/> (projets et leurs tâches), <\${Dossiers} col="clients" lie="contrats"/> (fiches liées et leur histoire), <\${Reglages} col="reglages"/>. Tous acceptent titre et sous. Ne réécris jamais ce qu'ils font déjà.
- <\${Couloirs} rangs=\${[{ id, titre, sous }]} etapes lignes rang="poste" champ="etape" nom detail onOuvrir onDeplacer/> : plusieurs dossiers à la fois, une ligne chacun, les personnes à leur étape. <\${Chemin} etapes=\${[{ id, titre, detail, etat: "fait|encours|avenir" }]} onOuvrir/> : avancement pas à pas.
- <\${Gestion} col="relances"/> : gestion COMPLÈTE d'une donnée secondaire en une ligne (liste, recherche, ajout, modification, statut, suppression, lien privé), avec son propre Entete ; recu=\${true} pour ce que les visiteurs envoient. À mettre dans un onglet de l'écran responsable, jamais pour le cœur du métier.

- Page ouverte par un lien privé (un client ne voit que ce qui le concerne) : la collection a un champ « jeton ». L'écran interne crée jeton: crypto.randomUUID().slice(0, 13) et propose « Copier le lien » : navigator.clipboard.writeText(lienPublic("pub_…", ligne.jeton)). La page publique lit la collection normalement : le serveur n'envoie que les lignes de ce lien (props.jeton dit s'il y en a un). Jamais window.location.
- E-mail écrit par l'utilisateur : une ui.Modal avec objet et message à relire avant email(). Jamais un message vide ou à trous.

${PRINCIPES_ECRANS}

EXIGENCES DE FINITION (contrôlées avant enregistrement) :
- Un robot joue chaque parcours comme un utilisateur, recharge la page et vérifie. Le bouton qui ajoute s'appelle « Ajouter … », « Nouveau … » ou « Créer … » ; il ouvre une ui.Modal avec des champs étiquetés et un bouton « Enregistrer ». Ce qui est créé est aussitôt visible, même en brouillon. Jamais de geste caché (double-clic, survol).
- Un écran qui s'ouvre sur un élément choisit le plus rempli, jamais un vide. Un champ qui désigne une autre donnée est une liste de vrais éléments, pas un nom à retaper.
- Le produit a SA forme : l'écran principal montre le cœur du métier (planning, pipeline, éditeur, plan de salle…), jamais une simple liste avec un bouton « Ajouter ». ui.Fiches et ui.Table seulement pour des réglages ou un écran secondaire.
- Hiérarchie nette : ce qui demande une action aujourd'hui en premier, puis le reste. Une rangée de Kpi seulement si elle aide à décider, et quatre au plus.
- Liste métier : des lignes composées (Avatar, titre, détail, Pill, Menu) plutôt qu'un tableau brut ; sur téléphone tout tient sans défilement horizontal.
- Une seule recherche par écran. Jours rangés du lundi au dimanche. Une image s'envoie avec ui.Fichier, une couleur se choisit avec <input type="color">.
- Aucune majuscule d'étiquette, aucun dégradé, aucune emoji décorative. Couleurs : bg-[var(--c)], text-[var(--c)], slate et Pill ; la palette, les polices et les formes sont posées par Bingoo.`;

const CHAMPS = { type: "array", items: { type: "object", properties: { nom: { type: "string" }, type: { type: "string", enum: ["texte", "nombre", "montant", "date", "choix", "booleen", "email", "telephone", "lien", "json"] }, valeurs: { type: "array", items: { type: "string" } } }, required: ["nom", "type"] } };
const OUTIL_ARCHI = { name: "poser_la_structure", description: "Structure complète du SaaS", input_schema: { type: "object", properties: {
  ecrans: { type: "array", items: { type: "object", properties: { id: { type: "string" }, titre_menu: { type: "string" }, icone: { type: "string", enum: ICONES }, reference: { type: "string", description: "modele/ecran de la bibliothèque" }, intention: { type: "string" }, sur_mesure: { type: "boolean", description: "true seulement si le cœur de CE produit est un geste qu'aucune forme connue ne couvre ; un écran au plus" }, gere: { type: "array", items: { type: "string" }, description: "collections que CET écran permet de créer et de modifier" } }, required: ["id", "icone", "reference", "intention", "gere"] } },
  pages_publiques: { type: "array", items: { type: "object", properties: { id: { type: "string" }, lecture: { type: "array", items: { type: "string" } }, ecriture: { type: "string" }, reference: { type: "string" }, intention: { type: "string" } }, required: ["id", "lecture", "reference", "intention"] } },
  collections: { type: "array", items: { type: "object", properties: { nom: { type: "string" }, label: { type: "string" }, champs: CHAMPS }, required: ["nom", "champs"] } },
  parcours: { type: "array", description: "ce que les utilisateurs viennent accomplir", items: { type: "object", properties: { fonction: { type: "string", description: "fonction clé de la conception, mot pour mot" }, titre: { type: "string" }, etapes: { type: "array", items: { type: "object", properties: { faire: { type: "string", enum: ["creer", "changer", "recevoir", "partager"] }, collection: { type: "string" } }, required: ["faire", "collection"] } } }, required: ["fonction", "titre", "etapes"] } },
  demo: { type: "object", description: "{ collection: [lignes] }" } }, required: ["ecrans", "pages_publiques", "collections", "demo"] } };
const OUTIL_VITRINE = { name: "poser_la_direction", description: "Direction artistique et page de vente", input_schema: { type: "object", properties: {
  direction: { type: "string" }, geste: { type: "string", enum: NOMS_GESTES, description: "le geste que ce produit rend simple, montré en haut de la page avec ses vraies données" }, embleme: { type: "string", enum: ICONES, description: "icône du logo : l'objet que ce métier reconnaît tout de suite" }, couleur: { type: "string" }, raison: { type: "string" }, slogan: { type: "string" },
  sections: { type: "array", items: { type: "object", properties: { type: { type: "string" }, variante: { type: "integer" }, titre: { type: "string" }, texte: { type: "string" }, bouton: { type: "string" }, calcul: { type: "object", description: "simulateur seulement", properties: { entrees: { type: "array", items: { type: "object" } }, resultats: { type: "array", items: { type: "object" } } } }, items: { type: "array", items: { type: "object", properties: { titre: { type: "string" }, texte: { type: "string" } } } } }, required: ["type", "titre"] } },
  atouts: { type: "array", items: { type: "object", properties: { titre: { type: "string" }, texte: { type: "string" } } } },
  faq: { type: "array", items: { type: "object", properties: { q: { type: "string" }, r: { type: "string" } } } } }, required: ["direction", "couleur", "slogan", "sections", "atouts", "faq"] } };

// Sonnet 5.5 refuse qu'on impose un outil (erreur 400) : la consigne le demande, et une réponse sans outil est rejetée ici
async function parOutil(wsId: string, outil: any, consigneBase: string, contenu: string, echeance: number, max_tokens: number) {
  const system = `${consigneBase}\nTu réponds uniquement en appelant l'outil ${outil.name}, une seule fois, avec tous ses champs remplis. Aucun texte autour.`;
  const r = await iaMessages({ system, tools: [outil], messages: [{ role: "user", content: contenu }], max_tokens }, echeance);
  const x = (r.content ?? []).find((b: any) => b.type === "tool_use")?.input;
  const refus = x && (outil.input_schema.required as string[]).some((k) => x[k] == null) ? "Réponse incomplète : " + outil.name : !x || r.stop_reason === "max_tokens" || r.coupe ? "Réponse coupée : " + outil.name : null;
  if (refus) { await garderRefus(wsId, outil.name, refus, x ?? r.content); throw new Error(refus); }
  return x;
}
/** Dépense réelle du projet (analyse et conception comprises) et son plafond, pour l'affichage : la limite est tenue par la caisse. */
export async function depenseDe(job: any) {
  const { data: dp } = await admin.from("dossiers_projet").select("reference, origine").eq("id", job.dossier_id).eq("workspace_id", job.workspace_id).maybeSingle();
  const avant = cleAvant(job.workspace_id, (dp as any)?.origine === "explorer" ? (dp as any).reference : null);
  const [{ data: usage, error }, plafond] = await Promise.all([
    admin.from("ai_usage").select("*").or(`workspace_id.eq.${job.workspace_id},and(workspace_id.is.null,contexte->>projet.eq."${avant}")`).gte("at", new Date(Date.parse(job.cree) - 24 * 36e5).toISOString()).limit(2000), plafondProjet()]);
  return { cout: error ? null : coutProjet({ job: { ...job, maj: job.statut === "fini" ? job.maj : new Date().toISOString() }, avant, usage: usage ?? [] }), plafond };
}
const texteDe = (r: any) => (r.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
const SYSTEME = [{ type: "text", text: "Tu es l'équipe produit de Bingoo : tu écris les écrans d'un SaaS français vendu à de vrais clients.\n\n" + KIT, cache_control: { type: "ephemeral" } }];

/** Étape 1 : direction artistique et structure, en parallèle ; le serveur crée ensuite le SaaS à partir de la conception validée. */
async function fondations(job: any, wsId: string, c: any, nom: string, domaine: string | null, echeance: number) {
  const metier = [c.concept, c.clientele, c.qui_paie, ...(c.fonctions_cles ?? [])].join(" ");
  const { data: derniers } = await admin.from("saas_apps").select("id:spec->direction->>id, couleur:spec->>couleur, compo:spec->compo, art:spec->art, police:spec->design->polices->>titres").not("spec->direction", "is", null).order("at", { ascending: false }).limit(12);
  const recents = (derniers ?? []) as { id: string; couleur: string; compo?: unknown }[];
  const univers = candidats(metier, nom, recents), socle = socleDuDomaine(domaine);
  const origine = domaine ? await structureOrigine(domaine).catch(() => null) : null;
  const produit = JSON.stringify({ nom, concept: c.concept, clientele: c.clientele, qui_paie: c.qui_paie, formules: c.formules, ecrans: c.ecrans, pages_publiques: c.pages_publiques, donnees: c.donnees, fonctions_cles: c.fonctions_cles, ameliorations: c.ameliorations, ...(c.regles?.length ? { regles_du_metier: c.regles } : {}) });
  // Chaque moitié payée est gardée tout de suite : si l'autre échoue, on ne la repaie pas au passage suivant
  const garde: any = { archi: job.plan?.archi ?? null, vitrine: job.plan?.vitrine ?? null };
  const moitie = async (k: "archi" | "vitrine", faire: () => Promise<any>) => {
    if (garde[k]) return garde[k];
    garde[k] = await pourProjet({ phase: "fondations", cible: k }, faire);
    await admin.from("build_v1_jobs").update({ plan: { ...(job.plan ?? { methode: 2 }), ...garde } }).eq("id", job.id);
    return garde[k];
  };
  const fins = await Promise.allSettled([
    moitie("archi", () => parOutil(wsId, OUTIL_ARCHI, "Tu es l'architecte produit de Bingoo. Tu complètes une conception validée, sans la changer.",
      `Conception validée : ${produit}

Bibliothèque d'écrans professionnels de Bingoo :
${catalogueEcrans()}
${consigneMetier(metier) ? "\n" + consigneMetier(metier) + "\n" : ""}${socle ? `\nLe modèle « ${socle} » est du même métier : prends-y tes références en priorité.\n` : ""}
Rends :
- ecrans et pages_publiques : exactement ceux de la conception (mêmes id). reference = l'écran de la bibliothèque dont la composition convient le mieux (deux écrans du SaaS ne partagent pas la même référence). intention = 2 phrases : ce que la personne voit en premier, et l'élément propre à ce métier qui le distingue d'un logiciel générique.
- sur_mesure : laisse false quand l'écran sert une réservation, un rendez-vous, une affaire, un stock, un devis ou une facture, une session, un cours, un contenu, un membre ou un chiffre suivi : Bingoo a déjà cet écran, complet et testé, et l'adapte à tes noms, tes champs et tes états. true pour UN écran au plus, si ce produit se distingue par un geste vraiment à lui.
- gere : chaque collection (existante ou ajoutée) est gérée par UN écran, celui où l'utilisateur la crée naturellement. Aucune collection sans écran : sinon la fonction est inutilisable.
- Une page publique réservée à un client précis (lien privé) : sa collection lue doit avoir un champ « jeton » (texte) ; ajoute-le.
- pages_publiques : lecture = les collections que le visiteur doit voir (jamais une collection qui contient les coordonnées d'autres clients) ; ecriture = la seule collection où il envoie sa demande.
- collections : SEULEMENT ce qui manque pour que chaque écran marche vraiment (collection entière, ou champs à ajouter à une collection existante). Tableau vide si rien ne manque. Une réservation a debut (date-heure, type texte), duree (nombre) et statut (choix).
- parcours : un par fonction clé, dans l'ordre où l'utilisateur agit. creer = ajouter une ligne, changer = faire avancer son statut, recevoir = un visiteur l'envoie depuis une page publique, partager = lien privé vers une page publique. Un robot les jouera avant la livraison : une fonction sans parcours ne sera pas vendue.
- demo : 10 à 14 lignes pour la collection affichée par l'écran principal (assez pour que le premier élément ouvert soit bien rempli, chaque étape occupée), 5 à 7 pour les autres, noms français, dates autour du ${new Date().toISOString().slice(0, 10)} (passé et à venir), chaque statut représenté, montants plausibles, mêmes noms d'une collection à l'autre. Pour relier deux collections, mets ref: "x1" sur la ligne visée et "x1" dans le champ qui la désigne.`, echeance, 13000)),
    moitie("vitrine", () => parOutil(wsId, OUTIL_VITRINE, "Tu es le directeur artistique et le rédacteur de Bingoo. Chaque SaaS doit avoir sa personnalité, sans ressembler aux autres.",
      `Produit : ${JSON.stringify({ nom, concept: c.concept, clientele: c.clientele, formules: c.formules, fonctions_cles: c.fonctions_cles, ameliorations: c.ameliorations })}

Univers possibles (choisis-en UN, celui que cette clientèle reconnaîtrait comme fait pour elle, et une de ses couleurs) :
${univers.map((d: any) => `- ${d.id} : ${d.nom}, titres ${d.titres}, couleurs ${d.couleurs.join(" ")}, ton ${d.ton}`).join("\n")}

${origine?.sections?.length ? `Déroulé à suivre pour la page de vente (rôle des sections, dans cet ordre) : ${origine.sections.map((s: any) => s.type + (s.n_items ? ` (${s.n_items})` : "")).join(", ")}.` : "Déroulé : 5 à 7 sections choisies pour ce produit, en commençant par hero."}
Types : hero, probleme, fonctions, etapes, avant_apres, cas_usage, journee, simulateur, tarifs, faq, cta. La mise en page est décidée par Bingoo : occupe-toi du sens.
- La page mène à l'essai : le hero dit le résultat pour cette clientèle, une section lève la première objection avant les tarifs, la faq répond aux raisons de ne pas s'inscrire.
- fonctions : 3 à 5 items, chacun lié à un écran réel du produit (il sera montré à côté). titre = ce que la personne obtient.
- journee (si le métier se vit à l'heure) : 3 à 4 items, titre = « 8 h 30, l'ouverture ». Jamais un client nommé.
- simulateur (seulement si le visiteur connaît ses propres chiffres et qu'ils disent quelque chose) : calcul = { entrees: [{ cle, label, min, max, pas, defaut, unite }], resultats: [{ label, formule, unite }] }. formule : clés, nombres, + - * / et parenthèses. Le résultat est un constat sur SA situation (temps ou argent en jeu), jamais un gain promis par le logiciel.
- Écris dans le ton de l'univers choisi, en vouvoyant. Phrases concrètes. Titre du hero : 9 mots au plus.
- avant_apres : chaque item est une paire, titre = la situation d'avant, texte = la situation avec le produit. Jamais « Avant » ou « Après » comme texte.
- Interdits : témoignage, logo client, chiffre ou résultat inventé, promesse de conformité, majuscules d'étiquette, « révolutionnaire », « tout-en-un », « boostez ».
- atouts : 4 ; faq : 5, réponses vraies d'après la conception.

${PRINCIPES_VITRINE}`, echeance, 9000)),
  ]);
  const rate = fins.find((f) => f.status === "rejected") as PromiseRejectedResult | undefined;
  if (rate) throw rate.reason;
  const { archi, vitrine } = garde;
  const page = nettoyerPage({ sections: epurer(vitrine.sections?.[0]?.type === "hero" ? vitrine.sections : [{ type: "hero", titre: vitrine.slogan, texte: c.concept }, ...(vitrine.sections ?? [])]) });
  if (page && domaine) {
    const proches = tropProches(textesDePage(page), await textesOrigine(domaine));
    if (proches.length) page.sections = sansReprise(page.sections, proches, { titre: nom, texte: coupeAuMot(c.concept, 300) });
  }
  const a = { ...squelette({ conception: c, nom, dossierId: job.dossier_id, archi, vitrine }), page };
  const cree: any = await appelerConstruire(wsId, "creer_saas", a);
  // La direction est posée une fois pour toutes sur la coque : aucun écran n'a à s'occuper des couleurs ni des polices
  const { data: app } = await admin.from("saas_apps").select("brouillon").eq("id", cree.app_id).single();
  const choix = choisir({ texte: metier, nom, id: vitrine.direction, couleur: vitrine.couleur, recents });
  await admin.from("saas_apps").update({ brouillon: { ...appliquer(app!.brouillon, { ...choix, recents }), composants: "pro", art: { voulu: vitrine.geste ?? null }, embleme: ICONES.includes(vitrine.embleme) ? vitrine.embleme : emblemeDe(metier), demo_ancre: new Date().toISOString().slice(0, 10) } }).eq("id", cree.app_id);
  const plan = { methode: 2, direction: choix.direction.id, essais: {}, ecrans: Object.fromEntries([...(archi.ecrans ?? []).map((e: any) => [cle(e.id), e]), ...(archi.pages_publiques ?? []).map((e: any) => ["pub_" + cle(e.id).replace(/^pub_/, ""), e])].map(([k, e]: any) => [k, { ...(e.sur_mesure === true ? { sur_mesure: true } : {}), reference: String(e.reference ?? ""), intention: String(e.intention ?? "").slice(0, 500) }])) };
  // Chaque donnée a un écran responsable, décidé ici : celui de l'IA s'il est cohérent, sinon le plus proche par son sujet
  { const { data: cree2 } = await admin.from("saas_apps").select("brouillon").eq("id", cree.app_id).single();
    const roles = repartir(cree2!.brouillon, (archi.ecrans ?? []).map((e: any) => ({ id: cle(e.id), gere: (e.gere ?? []).map(cle) })));
    for (const [id, r] of Object.entries(roles)) (plan.ecrans as any)[id] = { ...((plan.ecrans as any)[id] ?? { reference: "", intention: "" }), ...(r as any) };
    // Contrat de parcours, posé AVANT d'écrire le moindre écran : il guide l'écriture, puis le robot le joue et la livraison en dépend
    const metierP = (archi.parcours ?? []).map((p: any) => ({ titre: p.titre, fonction: p.fonction, etapes: (p.etapes ?? []).map((x: any) => ({ faire: x.faire, collection: cle(x.collection) })) }));
    const qualite = { roles, metier: metierP, fonctions: (c.fonctions_cles ?? []).slice(0, 8) };
    await admin.from("saas_apps").update({ brouillon: { ...cree2!.brouillon, qualite, parcours: contratParcours(cree2!.brouillon, qualite) } }).eq("id", cree.app_id); }
  await admin.from("build_v1_jobs").update({ app_id: cree.app_id, plan, etape: "Écriture des écrans", maj: new Date().toISOString() }).eq("id", job.id);
  return { appId: String(cree.app_id), plan };
}

function resumeSpec(s: any) {
  const ex = (n: string) => { const l = s.demo?.[n]?.[0]; return l ? ` ; exemple ${JSON.stringify(l).slice(0, 260)}` : ""; };
  return `SaaS « ${s.nom} » : ${s.pitch}
Clientèle : ${s.cible}
Collections (noms et valeurs EXACTS) :
${s.collections.map((c: any) => `- ${c.nom} : ${c.champs.map((f: any) => f.nom + " (" + f.type + (f.valeurs ? " : " + f.valeurs.join(" | ") : "") + ")").join(", ")}${ex(c.nom)}`).join("\n")}
Écrans : ${s.ecrans.map((e: any) => `${e.id}${e.public ? " (public)" : ""} « ${e.titre} » : ${e.but}`).join("\n")}`;
}

/** Étape 2 : un écran, de l'écriture à l'enregistrement. Rend la liste de ce qui a été corrigé. */
async function ecrireUn(wsId: string, appId: string, spec: any, plan: any, e: any, echeance: number) {
  const p = plan.ecrans?.[e.id] ?? {}, ref = referenceDe(p.reference);
  // Accueil sans donnée à gérer : la forme des données donne le poste de travail du métier. Écrit sans IA, donc sans coût ni aléa.
  const accueil = e.id === spec.ecrans.find((x: any) => !x.public)?.id && !p.gere?.length && !p.suit?.length ? planAccueil(spec) : null;
  // Métier reconnu : planning, suivi et fiches viennent du kit, avec les règles que le serveur applique
  const compose = accueil ? codeAccueil(accueil) : composerEcran(spec, e, p), premierSurMesure = Object.entries(plan.ecrans ?? {}).find(([, x]: any) => x.sur_mesure)?.[0];
  if (compose && premierSurMesure !== e.id) { await appelerConstruire(wsId, "ecrire_ecran", { app_id: appId, ecran_id: e.id, code: compose }); return []; }
  const demande = `${resumeSpec(spec)}

ÉCRAN À ÉCRIRE : ${e.id} « ${e.titre} »
But : ${e.but}
${p.intention ? `Intention : ${p.intention}\n` : ""}${p.gere?.length ? `CET ÉCRAN EST LE SEUL À PERMETTRE DE CRÉER, MODIFIER ET SUPPRIMER : ${p.gere.map((n: string) => n + (champJeton(spec.collections.find((c: any) => c.nom === n)) ? " (avec son lien privé à copier)" : "")).join(", ")}. Sans cela, la fonction n'existe pas.\n` : ""}${p.suit?.length ? `CET ÉCRAN AFFICHE ET TRAITE ce que les visiteurs envoient : ${p.suit.join(", ")}.\n` : ""}${(() => { const l = (spec.parcours ?? []).filter((x: any) => x.collection && (x.ecran === e.id || x.page === e.id)); return l.length ? `PARCOURS QUE LE ROBOT JOUERA SUR CET ÉCRAN (la livraison en dépend) :\n${l.map((x: any) => `- ${x.titre} : ${x.etapes.join(" → ")}`).join("\n")}\n` : ""; })()}${e.public ? "" : consigneRegles(spec.metier)}${e.public ? "" : consigneMetier([spec.pitch, spec.cible, spec.collections.map((c: any) => c.label ?? c.nom).join(" ")].join(" ")) + "\n"}${e.public ? DOC_PUBLIC(e) : `\n${FAMILLES[spec.famille]?.guide ?? ""}`}
${compose ? `\nPOINT DE DÉPART, complet et déjà tenu par le serveur : garde ce composant et ajoute autour ce qui rend CE produit unique.\n\`\`\`js\n${compose}\n\`\`\`` : ref ? `\nÉCRAN DE RÉFÉRENCE (bibliothèque Bingoo) : garde son niveau de finition, sa composition et ses gestes ; adapte-les à CE produit, à ses données et à son vocabulaire. Ne garde aucun champ, aucun mot ni aucun écran qui n'existe pas ici.\n\`\`\`js\n${ref}\n\`\`\`` : ""}

Réponds avec le code seul, dans un bloc \`\`\`js.`;
  // Un nouvel essai sait pourquoi le précédent a été refusé : sans cela, il payait la même erreur
  const refus = plan.refus?.[e.id], rejet = [...(plan.rejets?.[e.id] ?? [])].reverse().find((x: any) => x.code);
  const messages: any[] = [{ role: "user", content: demande + (refus && !rejet ? `\n\nUne première version a été refusée : ${refus} Évite cela.` : "") }];
  const ecrire = async (m: any[], max = 12000) => { const phase = max < 12000 ? "retouche" : plan.essais?.[e.id] ? "reprise" : "ecran", appel = (max_tokens: number) => pourProjet({ phase, cible: e.id }, () => iaMessages({ system: SYSTEME, messages: m, max_tokens }, echeance));
    // Fin de budget : une réponse plus courte réserve moins. Un écran fait 3 000 à 6 000 jetons, 7 500 suffisent presque toujours
    const r = await appel(max).catch((x) => { if (x?.message !== MSG_PLAFOND_PROJET || max < 12000) throw x; return appel(7500); });
    if (r.stop_reason === "max_tokens" || r.coupe) throw new Error("coupe"); return texteDe(r); };
  const controler = (code: string) => {
    if (/\bfetch\s*\(|localStorage|window\.parent|document\.cookie|\beval\s*\(/.test(code)) return { bloquant: ["Interdit : fetch, localStorage, window.parent, document.cookie, eval."], finition: [] };
    let syntaxe: string | null = null;
    try { new Function("ctx", code); } catch (x) { if (x instanceof SyntaxError) syntaxe = x.message; }
    if (syntaxe) return { bloquant: ["Erreur de syntaxe : " + syntaxe], finition: [] };
    const ct = alignerCode(code, spec), q = controlerEcran(ct.code, e, spec);
    return { bloquant: [...q.bloquant, ...(e.public ? [] : manquesEcran(ct.code, p, spec))], finition: [...q.finition, ...ct.alertes] };
  };
  // Le code refusé reste dans le plan : on relit d'abord ce qui est déjà payé (la règle a pu être corrigée depuis), et on ne repart de zéro que s'il est inutilisable
  let code = rejet?.code ?? "", q = code ? controler(code) : null as any, corrige: string[] = [];
  if (code && !q.bloquant.length) { await appelerConstruire(wsId, "ecrire_ecran", { app_id: appId, ecran_id: e.id, code }); return ["Refus levé sans nouvel appel IA : " + rejet.raison]; }
  if (code && (/Erreur de syntaxe/.test(q.bloquant[0]) || (plan.essais?.[e.id] ?? 0) > 1)) code = "";
  if (!code) { code = codeDe(await ecrire(messages)); q = controler(code); }
  const defauts = [...q.bloquant, ...q.finition];
  if (defauts.length) {
    corrige = defauts;
    const rep = await ecrire([...messages, { role: "assistant", content: "```js\n" + code + "\n```" }, { role: "user", content: `Contrôle avant enregistrement :\n- ${defauts.join("\n- ")}\n\nCorrige seulement cela. Réponds en JSON : [{"cherche": "extrait exact et unique du code", "remplace": "nouveau texte"}], sans rien d'autre.` }], 4000).catch((x) => { if (x?.message === MSG_PLAFOND_PROJET && q.bloquant.length) throw x; return ""; });
    let r: unknown = null; try { r = JSON.parse(rep.slice(rep.indexOf("["), rep.lastIndexOf("]") + 1)); } catch { /* retouche illisible */ }
    const essai = retoucher(code, r);
    if (essai) { const q2 = controler(essai); if (q2.bloquant.length <= q.bloquant.length && q2.bloquant.length + q2.finition.length <= defauts.length) { code = essai; q = q2; } }
    // Réécrit une fois ; ensuite, un écran qui s'ouvre est gardé et le robot fait corriger le reste. Un écran qui ne s'ouvrirait pas n'est jamais enregistré.
    if (q.bloquant.some(estDur) || (q.bloquant.length && !plan.essais?.[e.id])) throw Object.assign(new Error(q.bloquant.join(" ").slice(0, 300)), { code });
  }
  await appelerConstruire(wsId, "ecrire_ecran", { app_id: appId, ecran_id: e.id, code });
  return corrige;
}

/** Fait avancer une construction v2 d'un passage. Tout l'état est en base : une coupure ne perd que l'écran en cours. */
export async function toursV2(jobId: string, wsId: string): Promise<{ fini?: boolean; suite?: boolean; pause?: string }> {
  const debut = Date.now(), echeance = debut + ECHEANCE_MS;
  const { data: job } = await admin.from("build_v1_jobs").select("id, statut, app_id, dossier_id, plan, journal, tours, cree, maj, workspace_id").eq("id", jobId).single();
  if (!job || job.statut !== "en_cours") return { fini: true };
  const journal: any[] = [...(job.journal ?? [])];
  let plan: any = job.plan ?? { methode: 2 }, appId = job.app_id as string | null;
  const noter = (x: any) => { journal.push({ t: Date.now(), ...x }); };
  const garder = (x: any = {}) => admin.from("build_v1_jobs").update({ journal: journal.slice(-200), plan, tours: (job.tours ?? 0) + 1, verrou: null, maj: new Date().toISOString(), ...x }).eq("id", jobId).eq("statut", "en_cours");
  const enPause = async (e: unknown) => {
    const msg = (e as Error)?.message ?? String(e);
    const { estPauseIA, MSG_PLAFOND_IA } = await import("./plafond-ia.mjs");
    const credit = (e instanceof HttpError && e.status === 402) || estPauseIA(msg);
    const erreur = msg === MSG_PLAFOND_IA ? "Construction en pause : le budget IA du jour de Bingoo est atteint. Ton projet est conservé et reprend tout seul." : credit ? "Construction en pause : le crédit ou le quota IA est indisponible. Ton projet est conservé." : "Construction en pause temporaire : Bingoo réessaiera automatiquement.";
    await garder({ erreur, verrou: new Date(Date.now() + (credit ? 30 : 2) * 60_000).toISOString() });
    return { pause: erreur };
  };
  const estPause = (e: unknown) => e instanceof HttpError && [402, 429, 502, 503].includes(e.status);
  const lire = async () => appId ? ((await admin.from("saas_apps").select("brouillon, spec, statut, attente_validation").eq("id", appId).eq("workspace_id", wsId).maybeSingle()).data as any) : null;

  const plafond = await plafondProjet(); let cout: any = null, enVol = 0;
  // Ce que l'analyse et la conception ont coûté entre dans le plafond de cette construction ; ensuite, chaque appel réserve son prix (caisse-projet.mjs)
  const { data: dp, error: sansDossier } = await admin.from("dossiers_projet").select("reference, origine").eq("id", job.dossier_id).eq("workspace_id", wsId).maybeSingle();
  const { error: sansCaisse } = sansDossier ? { error: sansDossier } : await admin.rpc("ia_rattacher", { p_ws: wsId, p_de: cleAvant(wsId, (dp as any)?.origine === "explorer" ? (dp as any).reference : null), p_vers: jobId });
  const estPlafond = (e: unknown) => (e as Error)?.message === MSG_PLAFOND_PROJET;
  const auPlafond = async () => { ({ cout } = await depenseDe(job)); noter({ outil: "plafond", ok: false, cout: cout?.total ?? null, plafond }); await garder({ statut: "erreur", erreur: cout ? `Construction arrêtée : l'étape suivante aurait fait dépasser le plafond de ${plafond.toFixed(2).replace(".", ",")} € de ce projet (${cout.total.toFixed(2).replace(".", ",")} € déjà dépensés). Ce qui est écrit est gardé.` : "Construction arrêtée : le compteur de dépenses est illisible." }); return { fini: true }; };
  if (sansCaisse) return await enPause(new HttpError(503, "compteur de dépenses indisponible"));
  setAi({ contexte: { projet: jobId, phase: "ecran", plafond, strict: true } });

  let app = await lire();
  if (!app) {
    const relire = async () => { const { data } = await admin.from("build_v1_jobs").select("plan").eq("id", jobId).single(); plan = { ...plan, ...((data as any)?.plan ?? {}) }; };
    const { data: d } = await admin.from("dossiers_projet").select("brouillon, reference, origine").eq("id", job.dossier_id).eq("workspace_id", wsId).maybeSingle();
    const c = (d as any)?.brouillon?.conception;
    if (!c) { await garder({ statut: "erreur", erreur: "Conception introuvable." }); return { fini: true }; }
    await admin.from("build_v1_jobs").update({ etape: "Direction artistique et structure" }).eq("id", jobId);
    try {
      const r = await fondations(job, wsId, c, String(plan.nom ?? (d as any).brouillon?.projectName ?? "Mon SaaS").slice(0, 40), (d as any).origine === "explorer" ? String((d as any).reference ?? "") || null : null, echeance);
      plan = { ...plan, ...r.plan }; appId = r.appId; noter({ outil: "creer_saas", ok: true, ms: Date.now() - debut, direction: plan.direction });
    } catch (e) {
      await relire();
      if (estPlafond(e)) return await auPlafond();
      if (estPause(e)) return await enPause(e);
      plan.rates = (plan.rates ?? 0) + 1; noter({ outil: "creer_saas", ok: false, erreur: String((e as Error)?.message ?? e).slice(0, 200) });
      await garder(plan.rates >= 3 ? { statut: "erreur", erreur: String((e as Error)?.message ?? e).slice(0, 400) } : {});
      return plan.rates >= 3 ? { fini: true } : { suite: true };
    }
    await admin.from("build_v1_jobs").update({ journal, plan, verrou: new Date(Date.now() + VERROU_MS).toISOString(), maj: new Date().toISOString() }).eq("id", jobId);
    app = await lire();
  }
  // Le métier est posé une fois, avant le premier écran : tous s'y réfèrent, et le serveur l'applique
  if (!(app.brouillon ?? app.spec).metier) {
    const b = app.brouillon ?? app.spec, { data: d } = await admin.from("dossiers_projet").select("brouillon").eq("id", job.dossier_id).eq("workspace_id", wsId).maybeSingle();
    const { data: voisins } = await admin.from("saas_apps").select("art:spec->art").not("spec->art", "is", null).order("at", { ascending: false }).limit(12);
    const pret = preparer(b, (d as any)?.brouillon?.conception, { recents: (voisins ?? []) as any[] });
    // Les rôles ont pu changer (l'accueil réunit au lieu de gérer) : le plan suit, sinon l'écran serait écrit pour l'ancien
    for (const [id, r] of Object.entries(pret.spec.qualite?.roles ?? {}) as [string, any][]) if (plan.ecrans?.[id]) { plan.ecrans[id].gere = [...(r.gere ?? [])]; plan.ecrans[id].suit = [...(r.suit ?? [])]; }
    await admin.from("saas_apps").update({ brouillon: pret.spec }).eq("id", appId); noter({ outil: "metier", ok: true, familles: [...(pret.metier.periode ? ["reservations"] : []), ...Object.keys(pret.metier.familles)], ajouts: pret.ajouts, exemples_corriges: pret.corrige.length, regles: pret.metier.exigences?.length ?? 0, ...(pret.metier.regles_libres?.length ? { regles_non_tenues: pret.metier.regles_libres } : {}) });
    // Mode d'emploi mis en cache seulement si l'IA écrit au moins deux écrans : Agencia l'avait payé 0,025 € pour rien, tous ses écrans venaient du kit
    { const sp = pret.spec, un = Object.entries(plan.ecrans ?? {}).find(([, x]: any) => x.sur_mesure)?.[0], ecrits = sp.ecrans.filter((e: any) => !e.code && (e.id === un || !composerEcran(sp, e, plan.ecrans?.[e.id]))).length;
      if (ecrits > 1) await pourProjet({ phase: "cache", cible: "ecrans" }, () => iaMessages({ system: SYSTEME, messages: [{ role: "user", content: "Prêt ?" }], max_tokens: 1 }, echeance)).catch(() => null); }
    app = await lire();
  }
  const spec = app.brouillon ?? app.spec;
  let suite = prochaine(plan, spec), pause: unknown = null;
  if (suite.faire === "ecrans") {
    const file = [...suite.ecrans], total = spec.ecrans.length;
    let faits = total - file.length, stop = false;
    const ouvrier = async () => {
      while (file.length && !pause && !stop && Date.now() - debut < DERNIER_DEPART_MS) {
        const e = file.shift(), t0 = Date.now(); enVol++;
        try {
          const corrige = await ecrireUn(wsId, appId!, spec, plan, e, echeance);
          faits++; noter({ outil: "ecrire_ecran", ecran: e.id, ok: true, ms: Date.now() - t0, ...(corrige.length ? { corrige } : {}) });
        } catch (x) {
          // Plus de place pour cet appel : d'autres en cours peuvent rendre de leur réserve, l'écran leur est laissé ; seul en lice, on s'arrête
          if (estPlafond(x)) { file.unshift(e); if (enVol <= 1) stop = true; return; }
          if (estPause(x)) { pause = x; return; }
          plan.essais = { ...(plan.essais ?? {}), [e.id]: (plan.essais?.[e.id] ?? 0) + 1 }; plan.refus = { ...(plan.refus ?? {}), [e.id]: String((x as Error)?.message ?? x).slice(0, 300) };
          if ((x as any)?.code) plan.rejets = { ...(plan.rejets ?? {}), [e.id]: [...(plan.rejets?.[e.id] ?? []), { le: new Date().toISOString(), raison: String((x as Error).message).slice(0, 300), code: String((x as any).code).slice(0, 60000) }].slice(-3) };
          noter({ outil: "ecrire_ecran", ecran: e.id, ok: false, ...((x as any)?.code ? { code_garde: true } : {}), ms: Date.now() - t0, erreur: String((x as Error)?.message ?? x).slice(0, 200) });
        } finally { enVol--; }
        await admin.from("build_v1_jobs").update({ etape: `Écriture des écrans (${faits}/${total})`, journal, plan, maj: new Date().toISOString() }).eq("id", jobId).eq("statut", "en_cours");
      }
    };
    await Promise.all(Array.from({ length: EN_PARALLELE }, ouvrier));
    if (pause) return await enPause(pause);
    if (stop) return await auPlafond();
    app = await lire(); suite = prochaine(plan, app.brouillon ?? app.spec);
  }
  // Un écran que l'IA n'a pas réussi ne fait plus perdre les autres : la gestion complète de ses données prend sa place, sans IA
  if (suite.faire === "echec") {
    for (const id of suite.ecrans) { const sp = app.brouillon ?? app.spec, code = composerEcran(sp, sp.ecrans.find((e: any) => e.id === id), plan.ecrans?.[id]) ?? codeSecours(plan.ecrans?.[id], sp); if (!code) continue; await appelerConstruire(wsId, "ecrire_ecran", { app_id: appId, ecran_id: id, code }); noter({ outil: "secours", ecran: id, ok: true, erreur: plan.refus?.[id] }); }
    app = await lire(); suite = prochaine(plan, app.brouillon ?? app.spec);
  }
  if (suite.faire === "fini") {
    // Dernier regard d'ensemble, sans IA : le contrat est recalculé sur le vrai code ; une donnée oubliée reçoit son onglet de gestion (gratuit) ;
    // une promesse que rien ne tient quitte la page de vente. Le robot joue ensuite chaque parcours : c'est lui qui autorise la livraison.
    let fini = app.spec?.ecrans?.length ? app.spec : app.brouillon;
    const q = fini.qualite ?? { roles: Object.fromEntries(Object.entries(plan.ecrans ?? {}).map(([k, v]: any) => [k, { gere: v.gere ?? [], suit: v.suit ?? [] }])) }, contrat = contratParcours(fini, q);
    const seules = orphelines(fini);
    if (seules.length) {
      const r = completer(fini, contrat.filter((p: any) => ["creer", "recevoir"].includes(p.type) && seules.includes(p.collection)).map((p: any) => p.id), contrat);
      fini = r.spec; noter({ outil: "couverture", ok: true, complete_sans_ia: r.poses });
    }
    ({ cout } = await depenseDe(job)); noter({ outil: "cout", ok: true, ...cout });
    const tenues = retirerPromesses(fini, contrat);
    if (tenues.retires.length) noter({ outil: "promesses", ok: true, retirees: tenues.retires.slice(0, 12) });
    await admin.from("saas_apps").update({ spec: { ...tenues.spec, qualite: q, parcours: contrat }, maj: new Date().toISOString() }).eq("id", appId);
    const plein = completude({ ...tenues.spec, qualite: q }, contrat); noter({ outil: "completude", ok: plein.complet, manques: plein.manques.slice(0, 8) });
    await garder({ statut: "fini", etape: !plein.complet ? `Construit, mais incomplet : ${plein.manques[0].quoi.slice(0, 120)}` : app.attente_validation ? "Construit : Bingoo joue les parcours de tes futurs clients" : "En ligne", erreur: null });
    // Le robot ouvre et clique chaque écran tout de suite ; il fait corriger seul ce qui échoue (le passage planifié reste le secours)
    { const { lancerRobotVerif } = await import("./robots.ts"); await lancerRobotVerif(5).catch(() => null); }
    return { fini: true };
  }
  if (suite.faire === "echec") { await garder({ statut: "erreur", erreur: "Écran à reprendre : " + suite.ecrans.join(", ") }); return { fini: true }; }
  await garder({ erreur: null });
  return { suite: true };
}
