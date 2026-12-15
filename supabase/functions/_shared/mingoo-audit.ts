// Audit visuel et fonctionnel d'un site (prospect du CRM ou lien donné). Le membre demande l'audit dans Mingoo,
// un vrai navigateur (robot GitHub Actions « audit-sites ») ouvre la page sur ordinateur et sur mobile, mesure et photographie.
// Mingoo rend ensuite un rapport calculé (aucune IA) : constats mesurés, priorités et refonte proposée.
// Le robot ne remplit aucun formulaire, ne contourne aucune vérification et ne suit que des liens internes en lecture.
import { admin, quota, type Workspace } from "./core.ts";
import { publicPage } from "./mingoo-presence.ts";

const display = (s: unknown) => String(s ?? "").replace(/[<>\[\]*_`\\#‪-‮]/gu, " ").replace(/\s+/gu, " ").trim().slice(0, 100);
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export type Constat = { niveau: "bloquant" | "important" | "conseil"; axe: string; texte: string; preuve: string };
// deno-lint-ignore no-explicit-any
type R = any;

/** Commandes : « Audit visuel de https://… », « Audit visuel de NOM », « Résultat de l'audit (de NOM) ». */
export function auditCommand(input: string) {
  const t = input.trim().replace(/[.!?]+$/, "");
  const lancer = t.match(/^(?:lance (?:un |l')?)?audit (?:visuel|complet|du site)(?: et fonctionnel)? (?:de |du site de |pour )(.{2,250})$/iu);
  if (lancer) return { op: "lancer" as const, cible: lancer[1].trim() };
  const voir = t.match(/^(?:résultats?|rapport) (?:de |du )?l['’]audit(?: (?:de |du site de |pour )(.{2,250}))?$/iu);
  if (voir) return { op: "voir" as const, cible: (voir[1] ?? "").trim() };
  return null;
}

/** Constats calculés à partir des mesures du robot, du plus grave au plus léger. */
export function constats(r: R): Constat[] {
  const c: Constat[] = [];
  const d = r?.ordinateur ?? {}, m = r?.mobile ?? {}, x = r?.contenu ?? {}, l = r?.liens ?? {};
  const s = (ms: number) => (ms / 1000).toFixed(1).replace(".", ",") + " s";
  if (r?.https === false) c.push({ niveau: "bloquant", axe: "Confiance", texte: "Le site n'est pas en HTTPS : les navigateurs l'affichent « non sécurisé ».", preuve: "adresse finale en http://" });
  if (m.debordement) c.push({ niveau: "bloquant", axe: "Mobile", texte: "La page déborde sur téléphone : il faut défiler sur le côté.", preuve: `largeur du contenu ${m.largeur_contenu}px pour un écran de ${m.largeur_ecran}px` });
  if (m.viewport === false) c.push({ niveau: "bloquant", axe: "Mobile", texte: "Aucun réglage d'affichage mobile : la page s'affiche en miniature sur téléphone.", preuve: "balise viewport absente" });
  const lcp = Math.max(Number(m.lcp_ms) || 0, Number(d.lcp_ms) || 0);
  if (lcp > 4000) c.push({ niveau: "bloquant", axe: "Vitesse", texte: "Le contenu principal met trop de temps à s'afficher : beaucoup de visiteurs partent avant.", preuve: `affichage principal en ${s(lcp)} (objectif : moins de 2,5 s)` });
  else if (lcp > 2500) c.push({ niveau: "important", axe: "Vitesse", texte: "Le contenu principal s'affiche lentement.", preuve: `affichage principal en ${s(lcp)} (objectif : moins de 2,5 s)` });
  if (Number(d.poids_ko) > 4000) c.push({ niveau: "important", axe: "Vitesse", texte: "La page est très lourde à charger, surtout en 4G.", preuve: `${Math.round(d.poids_ko / 1024 * 10) / 10} Mo transférés, ${d.requetes} fichiers` });
  for (const i of (x.images_lourdes ?? []).slice(0, 2)) c.push({ niveau: "conseil", axe: "Vitesse", texte: "Une image est beaucoup trop lourde pour le web.", preuve: `${i.ko} Ko · ${display(i.nom)}` });
  const contacts = x.contacts ?? {};
  // Logiciel créé avec Bingoo! (CRM, stock, réservation…) : ses écrans sont un outil de travail, pas une vitrine ; les règles
  // de conversion d'un site (téléphone, bouton « appeler » dès l'arrivée) n'y ont pas de sens et faussaient la note (banc du 12 déc.)
  if (x.genre === "logiciel") { /* pas de constat de conversion */ }
  else if (!contacts.tel && !contacts.mail && !contacts.formulaire && !contacts.whatsapp) c.push({ niveau: "bloquant", axe: "Conversion", texte: "Aucun moyen de contact cliquable : ni téléphone, ni e-mail, ni formulaire.", preuve: "aucun lien tel:, mailto:, WhatsApp ni formulaire trouvé" });
  else if (!x.cta_visible) c.push({ niveau: "important", axe: "Conversion", texte: "Aucun bouton d'action visible dès l'arrivée (appeler, réserver, demander un devis).", preuve: "rien de cliquable de ce type dans le premier écran" });
  if (x.genre !== "logiciel" && contacts.tel === false && (contacts.mail || contacts.formulaire)) c.push({ niveau: "conseil", axe: "Conversion", texte: "Pas de numéro cliquable sur mobile : un appel en un geste rapporte souvent des contacts.", preuve: "aucun lien tel:" });
  if ((l.casses ?? []).length) c.push({ niveau: "important", axe: "Fonctionnement", texte: `${l.casses.length} lien(s) interne(s) mène(nt) à une page en erreur.`, preuve: l.casses.slice(0, 3).map((k: R) => `${display(k.url)} (${k.statut})`).join(" · ") });
  if (Number(d.erreurs_console) > 0) c.push({ niveau: "conseil", axe: "Fonctionnement", texte: "Le site produit des erreurs techniques au chargement (parfois un élément qui ne s'affiche pas).", preuve: `${d.erreurs_console} erreur(s) relevée(s)` });
  if (Number(m.petites_cibles) >= 5) c.push({ niveau: "important", axe: "Mobile", texte: "Plusieurs boutons ou liens sont trop petits pour un doigt.", preuve: `${m.petites_cibles} éléments de moins de 32 px` });
  if (Number(m.petits_textes_pct) >= 20) c.push({ niveau: "important", axe: "Mobile", texte: "Une partie du texte est trop petite pour être lue sur téléphone.", preuve: `${m.petits_textes_pct} % du texte sous 12 px` });
  if (!x.titre) c.push({ niveau: "important", axe: "Référencement", texte: "La page n'a pas de titre : Google ne sait pas quoi afficher.", preuve: "balise <title> vide" });
  if (!x.description) c.push({ niveau: "conseil", axe: "Référencement", texte: "Pas de description pour Google.", preuve: "balise meta description absente" });
  if (Number(x.h1) === 0) c.push({ niveau: "conseil", axe: "Référencement", texte: "Pas de titre principal visible pour présenter l'activité.", preuve: "aucun H1" });
  if (Number(x.images_sans_alt) > 0) c.push({ niveau: "conseil", axe: "Accessibilité", texte: "Des images n'ont pas de description pour les lecteurs d'écran et Google.", preuve: `${x.images_sans_alt} image(s) sans texte alternatif` });
  const an = Number(x.annee_copyright), cette = new Date().getFullYear();
  if (an && an <= cette - 2) c.push({ niveau: "conseil", axe: "Confiance", texte: "Le site semble ne plus être mis à jour.", preuve: `mention « © ${an} » en bas de page` });
  for (const [vue, mesure] of [["Mobile",m.parcours],["Ordinateur",d.parcours]] as const) {
    if (mesure?.sans_nom>0) c.push({niveau:"important",axe:"Accessibilité",texte:"Champ sans libellé détecté. Vérifier son nom accessible.",preuve:vue+" · "+mesure.sans_nom+" sur "+mesure.champs+" champ(s)"});
    if (mesure?.absentes>0) c.push({niveau:"important",axe:"Fonctionnement",texte:"Destination de lien interne absente du rendu. Vérifier la navigation.",preuve:vue+" · "+mesure.absentes+" sur "+mesure.ancres+" ancre(s)"});
  }
  const rang = { bloquant: 0, important: 1, conseil: 2 };
  return c.sort((a, b) => rang[a.niveau] - rang[b.niveau]);
}

/** Note sur 100 : simple, explicable, calculée sur les constats. */
export function note(c: Constat[]) {
  return Math.max(0, 100 - c.reduce((n, k) => n + (k.niveau === "bloquant" ? 20 : k.niveau === "important" ? 8 : 3), 0));
}

/** Refonte proposée, tirée des constats (pas d'invention). */
export function refonte(c: Constat[]) {
  const axes = new Set(c.map((k) => k.axe)), p: string[] = [];
  if (axes.has("Mobile")) p.push("Mise en page pensée d'abord pour le téléphone : textes lisibles, gros boutons, rien qui déborde.");
  if (axes.has("Vitesse")) p.push("Images compressées et chargées au bon format, page allégée : affichage principal visé sous 2,5 s.");
  if (axes.has("Conversion")) p.push("Un bouton d'action visible dès l'arrivée (appeler, réserver, devis) et un numéro cliquable.");
  if (axes.has("Fonctionnement")) p.push("Liens réparés et pages vérifiées une à une avant mise en ligne.");
  if (axes.has("Référencement")) p.push("Titre et description pour Google avec l'activité et la ville, un titre principal clair.");
  if (axes.has("Confiance")) p.push("HTTPS, informations à jour, avis et preuves visibles.");
  if (axes.has("Accessibilité") && c.some(k=>k.axe==="Accessibilité"&&!k.texte.startsWith("Champ"))) p.push("Images décrites et contrastes vérifiés.");
  if(c.some(k=>k.texte.startsWith("Champ"))) p.push("Relier les champs à leurs libellés et vérifier le parcours au clavier.");
  return p.length ? p : ["Le site tient la route sur les points mesurés : proposer plutôt un rafraîchissement du design ou de nouvelles pages (réservation, avis, offres)."];
}

/** Rapport complet affiché dans Mingoo. */
export function rapport(a: { nom?: string; url: string; resultat: R }, liens: { ordinateur?: string; mobile?: string }) {
  const c = constats(a.resultat), n = note(c);
  const groupes = (["bloquant", "important", "conseil"] as const).map((niv) => {
    const l = c.filter((k) => k.niveau === niv);
    return l.length ? `### ${{ bloquant: "À corriger en priorité", important: "Important", conseil: "Conseils" }[niv]}\n` + l.map((k) => `- **${k.axe}** · ${k.texte} _(mesuré : ${k.preuve})_`).join("\n") : "";
  }).filter(Boolean);
  const cap = [liens.ordinateur && `[Capture ordinateur](${liens.ordinateur})`, liens.mobile && `[Capture mobile](${liens.mobile})`].filter(Boolean).join(" · ");
  const quand = new Date(a.resultat?.fait_at ?? Date.now()).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" });
  return [
    `Audit de ${display(a.nom) || new URL(a.url).hostname} · ${new URL(a.resultat?.url_finale ?? a.url).hostname} · ${quand}`,
    `**Note : ${n}/100** · ${c.filter((k) => k.niveau === "bloquant").length} point(s) bloquant(s), ${c.filter((k) => k.niveau === "important").length} important(s)`,
    cap ? cap + " · liens privés valables 1 heure" : "",
    ...(groupes.length ? groupes : ["Aucun problème détecté sur les points mesurés."]),
    "### Refonte proposée\n" + refonte(c).map((x) => "- " + x).join("\n"),
    `Mesuré par un navigateur sur ordinateur (1366 px) et sur téléphone (390 px), depuis un serveur : la vitesse réelle dépend du réseau du visiteur. Formulaires non envoyés. Besoin commercial à confirmer avec l'entreprise.`,
    a.nom ? `Pour préparer la démo de la refonte et le chiffrage · « Démo et offre pour ${display(a.nom)} | OFFRE | 1 »` : "",
  ].filter(Boolean).join("\n\n");
}

async function lancerRobot(): Promise<boolean> {
  const jeton = Deno.env.get("GITHUB_ACTIONS_TOKEN");
  if (!jeton) return false;
  const h = { authorization: `Bearer ${jeton}`, accept: "application/vnd.github+json", "user-agent": "bingoo" };
  const r = await fetch("https://api.github.com/repos/maisonravita/bingoo/actions/workflows/audit-sites.yml/dispatches", { method: "POST", headers: h, body: JSON.stringify({ ref: "main" }) }).catch(() => null);
  return r?.status === 204;
}

export type StudioFix={type:"site";nom:string;idee:string;auditId?:string};
export function studioFix(url:string,r:R):StudioFix|null {
  if(!r?.ordinateur||!r?.mobile||!r?.contenu||r.statut_http!==200)return null;
  const issues=constats(r);
  if(!issues.length)return null;
  const axes=new Set(issues.map(x=>x.axe));
  // Le moteur d’aperçu conserve 400 caractères. Garder les contrôles et les garde-fous en entier.
  const steps:string[]=[];
  if(axes.has("Mobile"))steps.push("Grille fluide à 390 et 1366 px, sans débordement");
  if([r.mobile,r.ordinateur].some(v=>v.parcours?.absentes>0))steps.push("Relier les ancres");
  if([r.mobile,r.ordinateur].some(v=>v.parcours?.sans_nom>0))steps.push("Un libellé par champ");
  if(axes.has("Fonctionnement"))steps.push("Tester les liens");
  if(axes.has("Vitesse"))steps.push("Alléger les médias");
  if(axes.has("Conversion"))steps.push("Contact visible");
  if(axes.has("Référencement"))steps.push("Titre, H1 et description");
  if(axes.has("Confiance"))steps.push("Vérifier HTTPS et dates");
  if(axes.has("Accessibilité"))steps.push("Vérifier alt et clavier");
  const domain=new URL(url).hostname;
  const rules="Brouillon de site non officiel. Conserver les fonctions. Sans copie, invention ni publication.";
  const base=rules+" "+steps.join(". ")+".";
  const suffix=" Pour "+domain+".";
  return {type:"site",nom:"Refonte · "+domain,idee:base.length+suffix.length<=400?base+suffix:base};
}

export async function auditReply(ws: Workspace, user: string, input: string, direct = true, creations:StudioFix[]=[]): Promise<string | null> {
  const cmd = auditCommand(input);
  if (!cmd) return null;
  if (!direct) return "Écris directement la commande dans le chat pour lancer ou consulter un audit.";
  const table = () => admin.from("mingoo_audits_v1");
  try {
    if (cmd.op === "voir") {
      let q = table().select("id, nom, url, statut, resultat, erreur, demande_at").match({ workspace_id: ws.id, user_id: user }).order("demande_at", { ascending: false }).limit(1);
      if (cmd.cible) {
        if (/^https?:\/\//i.test(cmd.cible)) {
          const site=publicPage(cmd.cible);
          if(!site)return "Vérifie le lien public.";
          q=q.eq("url",site.href);
        } else if(UUID.test(cmd.cible))q=q.eq("prospect_id",cmd.cible);
        else q=q.eq("nom",cmd.cible);
      }
      const { data, error } = await q;
      if (error) throw error;
      const a = data?.[0];
      if (!a) return "Aucun audit trouvé. Lance-en un avec « Audit visuel de https://… » ou « Audit visuel de NOM ».";
      if (a.statut === "attente" || a.statut === "en_cours") {
        const min = Math.round((Date.now() - new Date(a.demande_at).getTime()) / 60000);
        return `Audit de ${display(a.nom) || new URL(a.url).hostname} ${a.statut === "en_cours" ? "en cours dans le navigateur" : "en file d'attente"} (demandé il y a ${min} min). Il faut en général 2 à 10 minutes. Redemande « Résultat de l'audit » un peu plus tard.`;
      }
      if (a.statut === "erreur") return `L'audit de ${display(a.nom) || new URL(a.url).hostname} n'a pas abouti : ${display(a.erreur) || "site injoignable"}.`;
      const signe = async (p?: string) => p ? (await admin.storage.from("mingoo-audits").createSignedUrl(p, 3600)).data?.signedUrl : undefined;
      const caps = a.resultat?.captures ?? {};
      if(a.statut!=="fait"||!a.resultat) return "Résultat incomplet. Aucune refonte préparée.";
      const fix=studioFix(a.url,a.resultat);
      if(fix) creations.push({...fix,auditId:a.id});
      return rapport(a, { ordinateur: await signe(caps.ordinateur), mobile: await signe(caps.mobile) })+
        (fix?"\n\nLe Studio peut créer un brouillon à partir des corrections mesurées. Le site d’origine reste inchangé.":"");
    }
    // Lancer : lien donné, ou fiche CRM avec un site
    let url = publicPage(cmd.cible)?.href ?? null, nom = "", prospect: string | null = null;
    if (!/^https?:\/\//i.test(cmd.cible) || !url) {
      if (/^https?:\/\//i.test(cmd.cible)) return "Adresse non exploitable. Vérifie le lien public (https://…).";
      const q = admin.from("prospects").select("id, name, website").eq("workspace_id", ws.id);
      const { data, error } = await (UUID.test(cmd.cible) ? q.eq("id", cmd.cible) : q.ilike("name", cmd.cible)).order("id").limit(4);
      if (error) throw error;
      if (!data?.length) return "Aucune fiche CRM à ce nom. Donne directement le lien : « Audit visuel de https://… ».";
      if (data.length > 1) return "Plusieurs fiches correspondent. Reprends la commande avec l'identifiant :\n" + data.map((p) => `${display(p.name)} · ${p.id}`).join("\n");
      const p = data[0];
      url = p.website ? publicPage(p.website)?.href ?? null : null;
      if (!url) return `${display(p.name)} n'a pas de site connu dans le CRM. Écris « Analyse le site de ${p.id} » pour en chercher un, ou donne le lien.`;
      nom = p.name; prospect = p.id;
    }
    // Un audit récent du même site est réutilisé (pas de double coût)
    const { data: recent } = await table().select("id, statut").match({ workspace_id: ws.id, user_id: user, url }).gte("demande_at", new Date(Date.now() - 864e5).toISOString()).in("statut", ["attente", "en_cours", "fait"]).limit(1);
    if (recent?.length) return `Un audit de ce site a déjà été demandé dans les dernières 24 h (${recent[0].statut === "fait" ? "terminé" : "en cours"}). Écris « Résultat de l'audit de ${url} » pour le voir.`;
    await quota(ws.id, "site_audit", 10);
    const ev = await admin.from("activity").insert({ workspace_id: ws.id, kind: "site_audit", summary: "Mingoo · audit visuel" });
    if (ev.error) return "Décompte indisponible. Audit non lancé, réessaie dans un instant.";
    const { error } = await table().insert({ workspace_id: ws.id, user_id: user, prospect_id: prospect, nom: String(nom).slice(0, 120), url });
    if (error) throw error;
    const immediat = await lancerRobot();
    return `Audit lancé pour ${display(nom) || new URL(url).hostname}. Un navigateur ouvre le site sur ordinateur et sur téléphone : vitesse, affichage mobile, liens, contacts, référencement, avec captures. ${immediat ? "Résultat dans 2 à 5 minutes" : "Résultat dans 10 à 15 minutes"} : écris « Résultat de l'audit de ${url} ». Aucun formulaire n'est envoyé, aucune vérification anti-robot n'est contournée.`;
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return /Limite du jour|abonnement|formule/i.test(m) ? m : "Audit indisponible pour le moment. Rien n'a été lancé, réessaie dans un instant.";
  }
}
