// Bingoo V1 — « Tes 10 premiers clients » : un plan d'action concret une fois le SaaS en ligne, sans IA de Bingoo.
// Il part de ce que l'on sait du SaaS d'origine (ses canaux d'acquisition, sa clientèle B2B ou B2C) et de l'état du SaaS du membre.
import { admin, type Workspace } from "./core.ts";
import { HttpError } from "./http.ts";
import { regimeV1 } from "./bingoo-v1-access.mjs";

type Canal = { id: string; titre: string; actions: string[] };
export const CANAUX: Record<string, Canal> = {
  linkedin: { id: "linkedin", titre: "LinkedIn", actions: ["Mets à jour ton profil : une phrase qui dit pour qui est ton SaaS et ce qu'il règle", "Publie 2 posts par semaine sur le problème que tu résous (pas sur ton produit)", "Envoie 10 messages personnalisés par jour à des personnes de ta clientèle"] },
  prospection: { id: "prospection", titre: "Prospection par e-mail", actions: ["Fais une liste de 50 entreprises de ta clientèle (nom, contact, e-mail)", "Écris un e-mail court : leur problème, ta solution en une phrase, une question simple", "Envoie 15 e-mails par jour et relance une fois au bout de 4 jours"] },
  seo: { id: "seo", titre: "Référencement (Google)", actions: ["Liste les 10 questions que ta clientèle tape sur Google", "Écris une page par question, avec la réponse et un lien vers ton SaaS", "Crée une page « alternative à » qui compare honnêtement ton SaaS aux outils connus"] },
  pubs: { id: "pubs", titre: "Publicités Meta", actions: ["Choisis 2 pubs qui tournent depuis longtemps dans « Pubs qui marchent »", "Fais-les adapter pour ton SaaS par ton IA (bouton « Adapter pour mon SaaS »)", "Lance-les avec 5 € par jour pendant 7 jours, puis garde celle qui amène le plus d'inscriptions"] },
  reseaux: { id: "reseaux", titre: "Instagram et TikTok", actions: ["Filme 3 vidéos courtes qui montrent le problème puis ton SaaS qui le règle", "Publie une vidéo par jour pendant 2 semaines, avec le lien dans ta bio", "Réponds à chaque commentaire et invite à tester gratuitement"] },
  communautes: { id: "communautes", titre: "Groupes et communautés", actions: ["Rejoins 5 groupes (Facebook, Slack, Discord, Reddit) où se trouve ta clientèle", "Aide pendant une semaine en répondant aux questions, sans parler de ton produit", "Partage ensuite ton SaaS quand il répond exactement à une question posée"] },
  lancement: { id: "lancement", titre: "Sites de lancement et annuaires", actions: ["Inscris ton SaaS sur Product Hunt, Capterra et 3 annuaires de ton secteur", "Prépare 3 captures et une phrase claire pour chaque fiche", "Demande à tes premiers utilisateurs de laisser un avis"] },
  bouche: { id: "bouche", titre: "Bouche-à-oreille et partenaires", actions: ["Propose 1 mois offert à chaque client qui en recommande un autre", "Trouve 3 professionnels qui parlent déjà à ta clientèle (comptables, agences, coachs)", "Propose-leur une commission sur chaque client apporté"] },
};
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

export function planPremiersClients(entree: { canaux_origine: string[]; audience?: string | null; stripe: boolean; legal: boolean; coches: string[] }) {
  const trouves: string[] = [];
  for (const c of entree.canaux_origine) { const v = VERS.find(([re]) => re.test(c))?.[1]; if (v && !trouves.includes(v)) trouves.push(v); }
  const b2c = /b2c/i.test(String(entree.audience ?? ""));
  const defaut = b2c ? ["pubs", "communautes", "lancement"] : ["linkedin", "prospection", "seo"];
  // Instagram / TikTok sont couverts par le contenu organique, présent dans tous les plans
  const choix = [...trouves, ...defaut.filter((x) => !trouves.includes(x))].filter((x) => x !== "reseaux").slice(0, 3);
  const canaux = choix.map((id) => ({ ...CANAUX[id], vient_de_l_origine: trouves.includes(id) }));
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

export async function premiersClients(ws: Workspace, b: any) {
  if (!["pro", "build"].includes(regimeV1(ws))) throw new HttpError(402, "Ce plan est inclus dans Bingoo Pro et Build.");
  const d = (ws.profile as any)?.onboarding_v1 ?? {};
  let coches: string[] = Array.isArray(d?.premiers_clients?.coches) ? d.premiers_clients.coches.filter((x: unknown) => typeof x === "string").slice(0, 30) : [];
  if (b?.action === "cocher" && typeof b?.id === "string" && b.id.length <= 40) {
    coches = b.fait ? [...new Set([...coches, b.id])] : coches.filter((x) => x !== b.id);
    const profil = { ...(ws.profile as any), onboarding_v1: { ...d, premiers_clients: { coches, maj: new Date().toISOString() } } };
    const { error } = await admin.from("workspaces").update({ profile: profil }).eq("id", ws.id);
    if (error) throw new HttpError(503, "La case n'a pas pu être enregistrée. Réessaie.");
  }
  const domaine = String(d?.inspiration?.domaine ?? "").toLowerCase();
  const [fiche, app] = await Promise.all([
    domaine ? admin.rpc("explorer_fiche_v2", { d: domaine }).then((r) => r.data as any, () => null) : Promise.resolve(null),
    admin.from("saas_apps").select("paiement, spec").eq("workspace_id", ws.id).eq("statut", "pret").order("maj", { ascending: false }).limit(1).maybeSingle().then((r) => r.data as any),
  ]);
  const legal = (app?.spec?.legal ?? {}) as any;
  return {
    inspiration: d?.inspiration?.nom ?? null,
    categorie: fiche?.categorie ?? d?.inspiration?.categorie ?? null,
    canaux_origine: Array.isArray(fiche?.canaux) ? fiche.canaux.slice(0, 12) : [],
    ...planPremiersClients({ canaux_origine: Array.isArray(fiche?.canaux) ? fiche.canaux : [], audience: fiche?.audience, stripe: !!app?.paiement?.actif, legal: !!(legal.siret || legal.editeur), coches }),
  };
}
