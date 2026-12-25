// Bingoo V1 — « Tes 10 premiers clients » : un plan d'action concret une fois le SaaS en ligne, sans IA de Bingoo.
// Il part de ce que l'on sait du SaaS d'origine (ses canaux d'acquisition, sa clientèle B2B ou B2C) et de l'état du SaaS du membre.
import { admin, type Workspace } from "./core.ts";
import { HttpError } from "./http.ts";
import { regimeV1 } from "./bingoo-v1-access.mjs";
// @ts-ignore modules JS partagés
import { metierVise } from "./cibles-metier.mjs";
// @ts-ignore modules JS partagés
import { fonctionsProuvees } from "./parcours.mjs";

type Canal = { id: string; titre: string; par: string; actions: string[] };
type Metier = { id: string; nom: string; canaux: string[]; lieux: string; relais: string } | null;
export const CANAUX: Record<string, Canal> = {
  linkedin: { id: "linkedin", titre: "LinkedIn", par: "sur LinkedIn", actions: ["Mets à jour ton profil : une phrase qui dit pour qui est ton SaaS et ce qu'il règle", "Publie 2 posts par semaine sur le problème que tu résous (pas sur ton produit)", "Envoie 10 messages personnalisés par jour à des personnes de ta clientèle"] },
  prospection: { id: "prospection", titre: "Prospection par e-mail", par: "dans tes e-mails", actions: ["Fais une liste de 50 entreprises de ta clientèle (nom, contact, e-mail)", "Écris un e-mail court : leur problème, ta solution en une phrase, une question simple", "Envoie 15 e-mails par jour et relance une fois au bout de 4 jours"] },
  seo: { id: "seo", titre: "Référencement (Google)", par: "sur une page de ton site (Référencement)", actions: ["Liste les 10 questions que ta clientèle tape sur Google", "Écris une page par question, avec la réponse et un lien vers ton SaaS", "Crée une page « alternative à » qui compare honnêtement ton SaaS aux outils connus"] },
  pubs: { id: "pubs", titre: "Publicités Meta", par: "dans tes publicités Meta", actions: ["Choisis 2 pubs qui tournent depuis longtemps dans « Pubs qui marchent »", "Fais-les adapter pour ton SaaS par ton IA (bouton « Adapter pour mon SaaS »)", "Lance-les avec 5 € par jour pendant 7 jours, puis garde celle qui amène le plus d'inscriptions"] },
  reseaux: { id: "reseaux", titre: "Instagram et TikTok", par: "sur Instagram et TikTok", actions: ["Filme 3 vidéos courtes qui montrent le problème puis ton SaaS qui le règle", "Publie une vidéo par jour pendant 2 semaines, avec le lien dans ta bio", "Réponds à chaque commentaire et invite à tester gratuitement"] },
  communautes: { id: "communautes", titre: "Groupes et communautés", par: "dans les groupes où l'on accepte les présentations", actions: ["Rejoins 5 groupes (Facebook, Slack, Discord, Reddit) où se trouve ta clientèle", "Aide pendant une semaine en répondant aux questions, sans parler de ton produit", "Partage ensuite ton SaaS quand il répond exactement à une question posée"] },
  lancement: { id: "lancement", titre: "Sites de lancement et annuaires", par: "sur tes fiches d'annuaires", actions: ["Inscris ton SaaS sur Product Hunt, Capterra et 3 annuaires de ton secteur", "Prépare 3 captures et une phrase claire pour chaque fiche", "Demande à tes premiers utilisateurs de laisser un avis"] },
  bouche: { id: "bouche", titre: "Bouche-à-oreille et partenaires", par: "auprès de tes partenaires", actions: ["Propose 1 mois offert à chaque client qui en recommande un autre", "Trouve 3 professionnels qui parlent déjà à ta clientèle (comptables, agences, coachs)", "Propose-leur une commission sur chaque client apporté"] },
  instagram: { id: "instagram", titre: "Instagram : messages directs", par: "en message Instagram", actions: ["Repère 50 comptes professionnels de ta clientèle et suis-les", "Commente utilement leurs publications pendant une semaine, sans parler de ton produit", "Écris à 10 d'entre eux par jour : une question sur leur quotidien, puis ta démo en vidéo s'ils répondent"] },
  terrain: { id: "terrain", titre: "Visites et appels", par: "à l'oral, en visite ou au téléphone", actions: ["Liste 30 professionnels de ta clientèle près de chez toi", "Passe les voir ou appelle-les en dehors de leurs heures chargées : 5 minutes, une démo sur ton téléphone", "Propose à 5 d'entre eux de l'essayer avec toi pendant 2 semaines et note ce qui bloque"] },
};
/** Les gestes d'un canal, avec les mots du métier : « les groupes Facebook d'artisans », pas « ta clientèle ». */
function canalPour(id: string, m: Metier): Canal {
  const c = CANAUX[id]; if (!m) return c;
  const actions = c.actions.map((a) => a.replace("des personnes de ta clientèle", "des professionnels visés : " + m.nom).replace("50 entreprises de ta clientèle", "50 contacts parmi " + m.nom).replace("comptes professionnels de ta clientèle", "comptes parmi " + m.nom).replace("30 professionnels de ta clientèle", "30 adresses parmi " + m.nom));
  if (id === "communautes") actions[0] = `Rejoins 5 groupes : ${m.lieux}`;
  if (id === "bouche") actions[1] = `Parles-en à 3 relais qui connaissent déjà ta clientèle : ${m.relais}`;
  return { ...c, actions };
}
// Contenu organique : toujours dans le plan, quel que soit le SaaS (gratuit, et chaque vidéo continue de ramener des visites)
export const ORGANIQUE = {
  titre: "Contenu organique : 3 vidéos par jour",
  pourquoi: "C'est gratuit et ça s'additionne : une vidéo qui marche continue d'amener des visiteurs pendant des semaines. La régularité compte plus que la qualité au début.",
  plateformes: ["TikTok", "Instagram Reels", "YouTube Shorts"],
  methode: [
    "Tourne 3 vidéos courtes par jour (15 à 45 secondes), au téléphone, face caméra ou en capture d'écran",
    "Publie chaque vidéo sur les 3 plateformes : la même vidéo sur TikTok, Instagram Reels et YouTube Shorts (sans le logo d'une autre plateforme)",
    "Les 2 premières secondes décident de tout : commence par le problème de ta clientèle, jamais par ton nom",
    "Tiens 30 jours sans t'arrêter, puis refais plus de ce qui a le mieux marché",
  ],
  idees: [
    "Le problème, puis ton SaaS qui le règle en 15 secondes",
    "Démo d'une seule fonction, du clic au résultat",
    "Avant / après : la façon de faire sans ton SaaS, puis avec",
    "Réponse en vidéo à une question ou un commentaire",
    "Les coulisses : tu construis ton SaaS, tes chiffres, tes premiers clients",
    "Une erreur fréquente de ta clientèle et comment l'éviter",
  ],
};

// Canaux d'acquisition relevés sur le SaaS d'origine (en anglais) → canaux du plan
const VERS: [RegExp, string][] = [
  [/linkedin ads|meta ads|facebook ads|google ads|paid|ads\b/i, "pubs"],
  [/linkedin/i, "linkedin"],
  [/cold|outbound|email/i, "prospection"],
  [/seo|blog|content/i, "seo"],
  [/instagram|tiktok|youtube|x \/ twitter|twitter|influenc/i, "reseaux"],
  [/slack|reddit|discord|communit|facebook group|forum/i, "communautes"],
  [/product hunt|hacker news|directory|app ?sumo|launch/i, "lancement"],
  [/word of mouth|referral|affiliate|partner/i, "bouche"],
];

export function planPremiersClients(entree: { canaux_origine: string[]; audience?: string | null; stripe: boolean; legal: boolean; coches: string[]; metier?: Metier }) {
  const trouves: string[] = [];
  for (const c of entree.canaux_origine) { const v = VERS.find(([re]) => re.test(c))?.[1]; if (v && !trouves.includes(v)) trouves.push(v); }
  const b2c = /b2c/i.test(String(entree.audience ?? ""));
  const defaut = b2c ? ["pubs", "communautes", "lancement"] : ["linkedin", "prospection", "seo"];
  // Instagram / TikTok sont couverts par le contenu organique, présent dans tous les plans
  // Le métier d'abord : les canaux d'un éditeur de logiciels (LinkedIn, annuaires) ne sont pas ceux où se trouve un photographe ou un artisan
  const choix = [...new Set([...(entree.metier?.canaux ?? []), ...trouves, ...defaut])].filter((x) => x !== "reseaux").slice(0, 3);
  const canaux = choix.map((id) => ({ ...canalPour(id, entree.metier ?? null), vient_de_l_origine: trouves.includes(id) }));
  const auto: Record<string, boolean> = { stripe: entree.stripe, legal: entree.legal };
  const liste = [
    { id: "stripe", texte: "Connecter ton Stripe pour encaisser (onglet Encaisser)" },
    { id: "legal", texte: "Remplir tes infos légales (onglet Infos légales)" },
    { id: "test", texte: "Tester ton SaaS comme un client : inscription, essai, une vraie utilisation" },
    { id: "reseau", texte: "Envoyer ton lien à 20 personnes de ton entourage qui ressemblent à ta clientèle" },
    { id: "organique", texte: "Publier 3 vidéos par jour pendant 30 jours, chacune sur TikTok, Instagram Reels et YouTube Shorts" },
    ...canaux.map((c) => ({ id: "canal_" + c.id, texte: `${c.titre} : ${c.actions[0].charAt(0).toLowerCase()}${c.actions[0].slice(1)}` })),
    choix.includes("pubs") ? { id: "pubs_adapter", texte: "Faire adapter 2 « Pubs qui marchent » pour ton SaaS par ton IA" } : { id: "annuaires", texte: "Inscrire ton SaaS sur 3 annuaires ou sites de lancement" },
    { id: "appels", texte: "Parler 15 minutes avec 5 clients potentiels pour comprendre ce qui les ferait payer" },
    { id: "premier", texte: "Ton premier client payant" },
  ];
  const checklist = liste.map((x) => ({ ...x, fait: auto[x.id] ?? entree.coches.includes(x.id), auto: x.id in auto }));
  return { organique: ORGANIQUE, canaux, checklist, fait: checklist.filter((x) => x.fait).length, total: checklist.length };
}

// ---------------------------------------------------------------- Growth : le plan d'acquisition à valider
// Cibles, canaux, messages et calendrier de tests sur 4 semaines, tirés de ce que l'on sait du SaaS d'origine (canaux, clientèle,
// relevé de ses pages) et de la conception du membre. Sans IA : chaque plan dépend de ses données, le membre corrige puis valide.
type Growth = { cibles: { titre: string; pourquoi: string }[]; messages: { id: string; angle: string; texte: string }[]; calendrier: { semaine: number; titre: string; actions: string[]; objectif: string }[] };
const court = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const minus = (t: string) => t ? t.charAt(0).toLowerCase() + t.slice(1) : t;
const sansPoint = (t: string) => t.replace(/[.!\s]+$/, "");

export function planGrowth(e: { nom: string; inspiration: string | null; clientele: string; qui_paie: string; fonctions: string[]; mieux: string[]; prix: number | null; canaux: { id: string; titre: string; par?: string }[]; b2c: boolean; metier?: Metier }): Growth {
  const original = e.inspiration;
  const clientele = sansPoint(e.clientele) || (e.b2c ? "Les particuliers qui ont ce besoin" : "Les petites entreprises qui ont ce besoin");
  const f1 = sansPoint(e.fonctions[0] ?? "l'essentiel du travail"), f2 = sansPoint(e.fonctions[1] ?? e.fonctions[0] ?? "le suivi au quotidien");
  const mieux = sansPoint(e.mieux[0] ?? "tout en français, plus simple à prendre en main");
  const cibles = [
    { titre: clientele, pourquoi: original ? "C'est la clientèle qui paie déjà pour ce besoin chez " + original + "." : "C'est pour elle que ton logiciel est conçu : ses mots, ses gestes, ses documents." },
    { titre: original ? `Les utilisateurs déçus de ${original}` : "Ceux qui ont essayé un logiciel trop général", pourquoi: "Ils connaissent déjà le besoin : ils cherchent une alternative en français, plus simple ou moins chère." },
    { titre: e.b2c ? "Ceux qui le font encore à la main (notes, tableur, messages)" : "Les équipes qui gèrent encore ça sur tableur ou par e-mail", pourquoi: "Le besoin est là, mais personne ne leur a encore montré un outil adapté." },
  ];
  const messages = [
    { id: "probleme", angle: "Le problème", texte: `${clientele} : arrêtez de jongler entre tableur, messages et papier. Avec ${e.nom} : ${minus(f1)}${f2 !== f1 ? ", " + minus(f2) : ""}, au même endroit.` },
    { id: "difference", angle: "La différence", texte: `${e.nom}, un logiciel pensé pour ${e.metier?.nom ?? "votre métier"}, pas pour tout le monde. Sa différence : ${minus(mieux)}.` },
    { id: "resultat", angle: "Le résultat", texte: `${f2} en quelques clics${e.prix ? `, dès ${e.prix} € par mois` : ""}. Découvrez ${e.nom}.` },
  ].map((m) => ({ ...m, texte: court(m.texte, 220) }));
  const c = [...e.canaux.map((x) => x.par ?? "sur " + x.titre), "dans tes vidéos courtes"];
  const calendrier = [
    { semaine: 1, titre: "Préparer et tester le message « Le problème »", actions: ["Connecter Stripe et remplir les infos légales", `Envoyer ton lien à 20 personnes de ta cible : ${minus(cibles[0].titre)}`, `Publier le message « Le problème » ${c[0]}`, "Tourner 3 vidéos UGC avec cet angle"], objectif: "100 visiteurs et 5 inscriptions" },
    { semaine: 2, titre: "Tester le message « La différence »", actions: [`Publier le message « La différence » ${c[1] ?? c[0]}`, `Viser ${minus(cibles[1].titre)}`, "Tourner 3 vidéos UGC avec cet angle"], objectif: "Comparer les inscriptions avec la semaine 1" },
    { semaine: 3, titre: "Tester le message « Le résultat »", actions: [`Publier le message « Le résultat » ${c[2] ?? c[0]}`, `Viser ${minus(cibles[2].titre)}`, "Parler 15 minutes avec 3 inscrits : qu'est-ce qui les ferait payer ?"], objectif: "Un premier client payant" },
    { semaine: 4, titre: "Doubler sur ce qui a marché", actions: ["Garder le message et le canal qui ont amené le plus d'inscriptions", "Arrêter ce qui n'a rien donné", "Refaire 5 vidéos sur le meilleur angle"], objectif: "Le double d'inscriptions de ta meilleure semaine" },
  ];
  return { cibles, messages, calendrier };
}

export async function premiersClients(ws: Workspace, b: any) {
  const { projetActif } = await import("./projet-actif.mjs");
  if (!["pro", "build"].includes(regimeV1(ws))) throw new HttpError(402, "Ce plan est inclus dans Bingoo Premium.");
  const d = (ws.profile as any)?.onboarding_v1 ?? {};
  let coches: string[] = Array.isArray(d?.premiers_clients?.coches) ? d.premiers_clients.coches.filter((x: unknown) => typeof x === "string").slice(0, 30) : [];
  if (b?.action === "cocher" && typeof b?.id === "string" && b.id.length <= 40) {
    coches = b.fait ? [...new Set([...coches, b.id])] : coches.filter((x) => x !== b.id);
    const profil = { ...(ws.profile as any), onboarding_v1: { ...d, premiers_clients: { coches, maj: new Date().toISOString() } } };
    const { error } = await admin.from("workspaces").update({ profile: profil }).eq("id", ws.id);
    if (error) throw new HttpError(503, "La case n'a pas pu être enregistrée. Réessaie.");
  }
  // Validation du plan d'acquisition : le membre garde ou réécrit les 3 messages, puis valide
  if (b?.action === "valider_growth" && Array.isArray(b?.messages)) {
    const messages = b.messages.slice(0, 3).map((m: any) => ({ id: court(m?.id, 20), angle: court(m?.angle, 40), texte: court(m?.texte, 220) })).filter((m: any) => m.id && m.texte.length >= 10);
    if (messages.length < 1) throw new HttpError(400, "Garde au moins un message (10 caractères minimum).");
    const growth = { valide: b.valide !== false, messages, maj: new Date().toISOString() };
    const profil = { ...(ws.profile as any), onboarding_v1: { ...d, growth } };
    const { error } = await admin.from("workspaces").update({ profile: profil }).eq("id", ws.id);
    if (error) throw new HttpError(503, "Ton plan n'a pas pu être enregistré. Réessaie.");
    (ws as any).profile = profil; d.growth = growth;
  }
  const domaine = String(d?.inspiration?.domaine ?? "").toLowerCase();
  const [fiche, app] = await Promise.all([
    domaine ? admin.rpc("explorer_fiche_v2", { d: domaine }).then((r) => r.data as any, () => null) : Promise.resolve(null),
    projetActif(admin, ws.id, d).then(r => r.app?.statut === "pret" ? r.app : null),
  ]);
  const legal = (app?.spec?.legal ?? {}) as any;
  const cp = d?.conception ?? {};
  const metier = metierVise(cp.clientele || d?.clientele, d?.idea, cp.concept, d?.inspiration?.pour_qui) as Metier;
  const base = planPremiersClients({ metier, canaux_origine: Array.isArray(fiche?.canaux) ? fiche.canaux : [], audience: fiche?.audience, stripe: !!app?.paiement?.actif, legal: !!(legal.siret || legal.editeur), coches });
  // Les messages ne citent que ce que le robot a vu marcher dans le SaaS livré
  const prouvees = app?.spec?.parcours?.length ? (fonctionsProuvees(app.spec) as string[]).slice(0, 4) : [];
  const growth = planGrowth({ metier, nom: court(d?.projectName, 60) || "ton SaaS", inspiration: d?.inspiration?.nom ?? null, clientele: court(cp.clientele || d?.clientele, 140), qui_paie: court(cp.qui_paie, 200),
    fonctions: prouvees.length ? prouvees : Array.isArray(cp.fonctions_cles) ? cp.fonctions_cles : [], mieux: Array.isArray(cp.ameliorations) ? cp.ameliorations : [], prix: Number(cp.formules?.[0]?.prix) || null, canaux: base.canaux, b2c: /b2c/i.test(String(fiche?.audience ?? "")) });
  // Messages validés par le membre (ses mots) à la place des propositions
  const g = d?.growth;
  if (Array.isArray(g?.messages) && g.messages.length) growth.messages = g.messages;
  return {
    growth: { ...growth, valide: !!g?.valide, valide_at: g?.valide ? g.maj : null },
    inspiration: d?.inspiration?.nom ?? null,
    categorie: fiche?.categorie ?? d?.inspiration?.categorie ?? null,
    canaux_origine: Array.isArray(fiche?.canaux) ? fiche.canaux.slice(0, 12) : [],
    ...base,
  };
}
