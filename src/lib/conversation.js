// Conversation de l'atelier, sans IA (6 déc. 2026). Au-dessus du registre des commandes (commandes.js), elle décide ce que
// veut dire chaque message :
//   1. une réponse à une question en attente (« celui du bas, juste sur mobile ») : la demande d'origine reprend avec la précision ;
//   2. une suite de la dernière opération (« pareil sur la page Tarifs », « finalement sur mobile seulement », « pourquoi t'as
//      changé les deux ? », « annule juste la couleur », « non, l'autre ») ;
//   3. une question (« si je retire Contact du menu, les gens pourront encore y aller ? ») : la réponse vient des FAITS du projet
//      (spec, inventaire de l'aperçu, historique) et le projet n'est jamais modifié ;
//   4. une demande d'action : le registre des commandes.
// Une question polie (« tu peux agrandir ce bouton ? ») est une action ; une question sur les conséquences est une question.
import { comprendreVideo } from "./videoChat.js";
import { comprendreSaas } from "./saasChat.js";
import { analyser, nettoyer, norm, citations, couleurDe, pageParNom, sectionParNom, trouverCible } from "./commandes.js";

const cap = (t) => String(t ?? "").charAt(0).toUpperCase() + String(t ?? "").slice(1);
const sansBalises = (h) => String(h ?? "").replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// ───────────── Les faits du projet (site) : pages, parties, liens, textes
export function pagesDuSite(spec) {
  const s = spec?.site ?? {}, L = [{ slug: "accueil", titre: "Accueil", sections: s.page?.sections ?? [], menu: true }];
  for (const p of s.pages ?? []) L.push({ slug: p.slug, titre: p.titre, sections: p.sections ?? [], menu: p.menu !== false || !!p.lien_menu });
  return L;
}
/** Tous les liens du site : { href, texte, page, section, menu } */
export function liensDuSite(spec) {
  const L = [];
  for (const p of pagesDuSite(spec)) for (const s of p.sections) {
    const html = String(s.html ?? ""), menu = /^\s*<(header|nav)\b/i.test(html);
    for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) { const href = (m[1].match(/\shref="([^"]*)"/i) ?? [])[1] ?? null; L.push({ href, texte: sansBalises(m[2]).slice(0, 60), page: p.slug, pageTitre: p.titre, section: s.id, menu }); }
    for (const m of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) if (!/nav__toggle|aria-label="Menu"/i.test(m[1])) L.push({ href: null, bouton: true, texte: sansBalises(m[2]).slice(0, 60), page: p.slug, pageTitre: p.titre, section: s.id, menu });
  }
  return L;
}
const ou = (l) => (l.menu ? "dans le menu" : `${l.page === "accueil" ? "sur l'accueil" : `sur la page ${l.pageTitre}`}${l.section && !/^nav$/.test(l.section) ? ` (partie « ${l.section} »)` : ""}`);
const liste = (L) => L.map((x) => `• ${x}`).join("\n");

/** Qui mène à une page : menu (y compris les pages ajoutées par Bingoo! au menu), boutons et liens */
export function accesPage(spec, slug) {
  const pg = pagesDuSite(spec).find((p) => p.slug === slug); if (!pg) return null;
  const liens = liensDuSite(spec).filter((l) => l.href === `#page:${slug}`);
  const auMenu = slug === "accueil" || (pg.menu && !(spec.site.pages ?? []).find((p) => p.slug === slug)?.lien_menu) || liens.some((l) => l.menu);
  return { pg, liens, auMenu };
}

// ───────────── Questions : la réponse vient des faits, rien n'est modifié
const QUESTION = /^(pourquoi|ou |ou est|ou sont|où|quand|combien|comment|est-ce|est ce|qu'est-ce|qu est ce|quel|quelle|quels|quelles|si (je|j'|on|tu)|ca va|ça va|ca changera|ça changera|les gens|on peut|on pourra|il y a|y a-t-il|c'est normal|ca marche|ça marche|mon |ma |mes )/;
const VERBE_ACTION = /^(agrandis|reduis|mets?|change|modifie|remplace|ajoute|rajoute|supprime|retire|enleve|cache|masque|affiche|deplace|monte|descends?|duplique|renomme|relie|centre|aligne|arrondis|ecris|passe|colore|fais|rends|cree|publie|annule|retablis|branche|ouvre|remets|garde|place|insere)\b/;
export function estQuestion(brut) {
  const d = nettoyer(brut), q = /\?\s*$/.test(String(brut).trim());
  if (/^si (je|j'|on)\b/.test(norm(brut))) return true;                       // « si je l'agrandis, … » : conséquences d'abord
  if (VERBE_ACTION.test(d) && !/^(pourquoi|comment|ou |est-ce)/.test(norm(brut))) return false; // demande polie
  return q || QUESTION.test(norm(brut).replace(/^(dis[- ]moi|explique[- ]moi|tu sais) /, ""));
}

const QUESTIONS = [
  // « Si je retire Contact du menu, les gens pourront encore y aller ? », « Où est-ce qu'on accède à la page Réservation ? »
  { nom: "acces-page", motifs: [/\b(acceder|accede|aller|arriver|arrive|trouver|trouve|mene|menent|rejoindre|y aller|y acceder|par ou)\b/, /\bsi (je|on) (retire|enleve|cache|sors)\b.*\bmenu\b/], faire: (d, brut, ctx) => {
    const pages = pagesDuSite(ctx.spec).filter((p) => p.slug !== "accueil");
    const pg = pageParNom(pages, (d.match(/\bpage ([a-z0-9' -]{2,30}?)(?=$| (dans|du|aujourd|encore|si|depuis)\b|\?)/) ?? [])[1] ?? "") ?? pages.find((p) => d.includes(norm(p.titre)));
    if (!pg) return { reponse: `Je ne trouve pas cette page. Les pages du site : ${pagesDuSite(ctx.spec).map((p) => p.titre).join(", ")}.` };
    const a = accesPage(ctx.spec, pg.slug), si = /\bsi (je|on) (retire|enleve|cache|sors)\b/.test(d);
    const chemins = [...(a.auMenu && !si ? ["le menu"] : []), ...a.liens.filter((l) => !l.menu || !si).map((l) => `le ${l.bouton ? "bouton" : "lien"} « ${l.texte} » ${ou(l)}`), `son adresse directe : …/#page:${pg.slug}`];
    return { reponse: si ? `Oui. Sans le menu, la page ${pg.titre} reste en ligne et on y arrive par :\n${liste(chemins)}${a.liens.filter((l) => !l.menu).length ? "" : "\nAucun bouton ne mène à elle : sans le menu, seuls ceux qui ont l'adresse la trouveront."}\nJe n'ai rien modifié.`
      : `On arrive sur la page ${pg.titre} par :\n${liste(chemins)}`, choix: si ? [{ label: `Retirer ${pg.titre} du menu`, texte: `retire ${pg.titre} du menu` }] : [] };
  } },
  // « Si je supprime la page Tarifs, qu'est-ce qui se passe ? »
  { nom: "supprimer-page", motifs: [/\bsi (je|on) (supprime|efface|enleve|retire) (la )?page\b/, /\bsi (je|on) (supprime|efface) .*\bpage\b/], faire: (d, brut, ctx) => {
    const pg = pageParNom(pagesDuSite(ctx.spec).filter((p) => p.slug !== "accueil"), d.replace(/^.*\bpage /, "").replace(/[ ,].*(qu|ce qui|que).*$/, ""));
    if (!pg) return { reponse: "Je ne trouve pas cette page." };
    const a = accesPage(ctx.spec, pg.slug);
    return { reponse: `La page ${pg.titre} disparaîtrait du site et de son menu.${a.liens.filter((l) => !l.menu).length ? ` Ces boutons ou liens ne mèneraient plus nulle part :\n${liste(a.liens.filter((l) => !l.menu).map((l) => `« ${l.texte} » ${ou(l)}`))}` : " Aucun bouton du site ne mène à elle."}\nRien n'est supprimé pour l'instant.`,
      choix: [{ label: "La retirer du menu seulement", texte: `retire ${pg.titre} du menu` }, { label: "La supprimer quand même", texte: `supprime la page ${pg.titre}` }] };
  } },
  // « Si j'enlève cette section, qu'est-ce qui va casser ? »
  { nom: "supprimer-partie", motifs: [/\bsi (je|on|j') ?(enleve|supprime|retire|efface|cache)\b.*\b(section|partie|bloc|ca|cette)\b/], faire: (d, brut, ctx) => {
    const S = ctx.inv?.sections ?? [], s = (ctx.selection && S.find((x) => x.id === (ctx.inv.elements.find((e) => e.cle === ctx.selection.cle)?.section))) || sectionParNom(S, d);
    if (!s) return { reponse: "Sélectionne la partie dans l'aperçu (ou nomme-la), et je te dis ce qui en dépend." };
    const L = liensDuSite(ctx.spec).filter((l) => l.href === `#${s.id}`), formulaire = /data-bingoo="contact"|<form\b/i.test(String(pagesDuSite(ctx.spec).flatMap((p) => p.sections).find((x) => x.id === s.id)?.html ?? ""));
    const casse = [...L.map((l) => `le ${l.menu ? "lien du menu" : l.bouton ? "bouton" : "lien"} « ${l.texte} » ${l.menu ? "" : ou(l)} ne mènerait plus nulle part`), ...(formulaire ? ["le formulaire de contact disparaîtrait (les boutons « Nous contacter » n'auraient plus de cible)"] : [])];
    return { reponse: `Si tu enlèves la partie « ${s.titre || s.id} » :\n${casse.length ? liste(casse) : "• rien d'autre ne dépend d'elle"}\nJe n'ai rien supprimé.`, choix: [{ label: "La masquer (réversible)", texte: `masque la partie ${s.id}` }, { label: "La supprimer", texte: `supprime la partie ${s.id}` }] };
  } },
  // « Mon numéro apparaît où sur le site ? »
  { nom: "numero-ou", motifs: [/\b(numero|telephone|tel)\b.*\b(ou|apparait|trouve|figure|affiche)\b|\bou\b.*\b(numero|telephone)\b/], faire: (d, brut, ctx) => {
    const tel = /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g, L = [];
    for (const p of pagesDuSite(ctx.spec)) for (const s of p.sections) { const h = String(s.html ?? ""); for (const m of sansBalises(h).matchAll(tel)) L.push(`« ${m[0]} » écrit ${p.slug === "accueil" ? "sur l'accueil" : `sur la page ${p.titre}`} (partie « ${s.id} »)`); for (const m of h.matchAll(/href="tel:([^"]+)"/gi)) L.push(`un bouton ou lien qui appelle le ${m[1]} ${p.slug === "accueil" ? "sur l'accueil" : `sur la page ${p.titre}`} (partie « ${s.id} »)`); }
    const co = ctx.site?.coordonnees?.telephone;
    return { reponse: L.length || co ? `Ton numéro apparaît :\n${liste([...new Set(L)])}${co ? `${L.length ? "\n" : ""}• dans tes coordonnées (${co}), reprises par le formulaire et le pied de page` : ""}` : "Je ne trouve aucun numéro de téléphone sur le site." };
  } },
  // « Le bouton Réserver fait rien, pourquoi ? »
  { nom: "bouton-panne", motifs: [/\b(fait rien|marche (pas|plus)|ne fonctionne|fonctionne (pas|plus)|rien ne se passe|ne mene nulle part|casse|clique.*rien)\b/], faire: (d, brut, ctx) => {
    const r = trouverCible(d, brut, ctx, ["bouton", "lien", "lien-menu"]);
    if (r.els) return { choix: r.els.map((e) => ({ label: `« ${e.texte} » ${e.dansMenu ? "dans le menu" : `(partie ${e.sectionTitre || e.section})`}`, texte: brut, cle: e.cle })), reponse: "Il y en a plusieurs. Lequel ?" };
    const e = r.el; if (!e) return { reponse: "Sélectionne le bouton dans l'aperçu (outil Sélectionner) ou nomme-le, et je regarde où il mène." };
    const h = e.href ?? "", S = (ctx.inv?.sections ?? []).map((s) => s.id), pages = pagesDuSite(ctx.spec).map((p) => p.slug);
    let constat, ok = false;
    if (!h || h === "#" || /^javascript:/i.test(h)) constat = "il ne mène nulle part : il n'a pas de destination";
    else if (h.startsWith("#page:")) { const s = h.slice(6); ok = pages.includes(s); constat = ok ? `il ouvre la page ${pagesDuSite(ctx.spec).find((p) => p.slug === s).titre}, qui existe` : `il mène vers une page qui n'existe plus (« ${s} »)`; }
    else if (h === "#accueil-contact") { ok = true; constat = "il descend jusqu'au formulaire de contact"; }
    else if (h.startsWith("#")) { ok = S.includes(h.slice(1)); constat = ok ? `il descend jusqu'à la partie « ${h.slice(1)} », qui existe` : `il pointe vers une partie « ${h.slice(1)} » qui n'existe plus sur la page`; }
    else if (/^(mailto|tel):/i.test(h)) { ok = true; constat = `il ouvre ${/^tel/i.test(h) ? "un appel vers le" : "un e-mail à"} ${h.replace(/^\w+:/, "")}`; }
    else { ok = true; constat = `il ouvre l'adresse ${h}. Je ne peux pas vérifier d'ici que ce site répond : ouvre-la pour t'en assurer`; }
    return { reponse: `J'ai regardé le bouton « ${e.texte} » : ${constat}.${ok ? " Côté Bingoo!, il est bien branché." : ""}`, montrer: [e.cle],
      choix: ok ? [] : [{ label: "Le relier au formulaire de contact", texte: `relie le bouton ${e.texte} à la partie contact`, cle: e.cle }, ...pagesDuSite(ctx.spec).filter((p) => p.slug !== "accueil").slice(0, 3).map((p) => ({ label: `Le relier à la page ${p.titre}`, texte: `relie le bouton ${e.texte} à la page ${p.titre}`, cle: e.cle }))] };
  } },
  // « Si je change cet orange, ça va changer où d'autre ? »
  { nom: "couleur-ou", motifs: [/\b(changer|changera|change|modifie)\b.*\b(ou|ailleurs|d'autre|autre part|partout)\b/, /\b(couleur|orange|rouge|bleu|vert|noir|jaune|rose|violet|dore|beige|marron)\b.*\b(ou|ailleurs|partout|utilisee?s?|sert)\b/], si: (d) => /\b(couleur|orange|rouge|bleu|vert|noir|blanc|jaune|rose|violet|gris|dore|beige|marron)\b/.test(d), faire: (d, brut, ctx) => {
    const E = ctx.inv?.elements ?? [], sel = ctx.selection ? E.find((e) => e.cle === ctx.selection.cle) : null;
    const nommee = couleurDe(d), proche = (a, b) => { if (!a || !b) return false; const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.abs((x >> 16) - (y >> 16)) + Math.abs((x >> 8 & 255) - (y >> 8 & 255)) + Math.abs((x & 255) - (y & 255)) < 60; };
    const ref = sel?.styles?.fond || sel?.styles?.couleur || ctx.inv?.theme?.accent || nommee?.hex;
    const memes = E.filter((e) => e.type !== "section" && (proche(e.styles?.fond, ref) || proche(e.styles?.couleur, ref)));
    const acc = ctx.inv?.theme?.accent, theme = acc && proche(acc, ref);
    return { reponse: `Cette couleur (${ref}) est utilisée sur ${memes.length} élément${memes.length > 1 ? "s" : ""} de cette page :\n${liste(memes.slice(0, 8).map((e) => `${e.type === "bouton" ? "le bouton" : e.type === "titre" ? "le titre" : "le texte"} « ${e.texte.slice(0, 40)} »${e.dansMenu ? " (menu)" : ""}`))}${memes.length > 8 ? `\n• et ${memes.length - 8} autres` : ""}\n${theme ? "C'est la couleur principale du site : « change la couleur du site » la modifierait partout, sur toutes les pages. Changer un seul élément ne touche que lui." : "Changer un élément ne touche que lui ; « tous les boutons en … » les change tous."}\nJe n'ai rien modifié.`, montrer: memes.map((e) => e.cle) };
  } },
  // « Pourquoi je dois glisser vers la droite pour voir toute la page sur mon téléphone ? »
  { nom: "debordement", motifs: [/\b(glisser|defiler|scroller|deplacer)\b.*\b(droite|cote|lateral)\b|\b(deborde|depasse|coupe sur le cote|trop large)\b/], faire: (d, brut, ctx) => {
    if (!ctx.inv?.mobile) return { apercu: "mobile", remesurer: true, reponse: "Je regarde la page en largeur téléphone…" };
    const D = ctx.inv.deborde ?? [];
    if (!D.length) return { reponse: `À ${ctx.inv.largeur ?? 390} px de large, rien ne dépasse sur cette page : je ne reproduis pas le défaut ici. S'il apparaît sur une autre page, ouvre-la et redemande-moi.` };
    return { reponse: `Je reproduis le défaut : à ${ctx.inv.largeur} px de large, ${D.length > 1 ? "ces éléments dépassent" : "cet élément dépasse"} à droite :\n${liste(D.map((x) => `${x.tag === "img" ? "une image" : x.texte ? `« ${x.texte} »` : `un bloc <${x.tag}>`} (partie « ${x.section ?? "?"} »), ${x.largeur} px de large, jusqu'à ${x.droite} px`))}`, montrer: D.map((x) => x.cle),
      choix: D.slice(0, 2).map((x) => ({ label: `Limiter ${x.tag === "img" ? "l'image" : "cet élément"} à la largeur de l'écran`, texte: "mets la largeur de ça à 100 % sur mobile", cle: x.cle })) };
  } },
  // « Si je l'agrandis, ça changera aussi sur ordinateur ? »
  { nom: "consequence", motifs: [/^si (je|on|j') ?\w+/], faire: (d, brut, ctx) => {
    const mob = /\b(mobile|telephone|portable)\b/.test(d), ordi = /\b(ordinateur|ordi|pc|desktop)\b/.test(d), autres = /\b(autres? pages?|partout|ailleurs|tout le site)\b/.test(d);
    return { reponse: [mob || ordi ? `Oui : une modification s'applique à tous les écrans (téléphone et ordinateur), sauf si tu précises « uniquement sur ${mob ? "ordinateur" : "mobile"} ».` : null, autres || !(mob || ordi) ? "Elle ne touche que l'élément visé, sur cette page. Pour toute la page ou tout le site, dis « tous les boutons… » ou « partout »." : null].filter(Boolean).join(" ") + " Je n'ai rien modifié.",
      choix: [{ label: "Le faire sur mobile seulement", texte: `${brut.replace(/^\s*si (je|on|j')\s*/i, "").replace(/,.*$/, "").replace(/^l'?/, "")} uniquement sur mobile`.trim() }] };
  } },
  // « J'ai changé le prix dans la carte, pourquoi il y a toujours l'ancien sur l'accueil ? »
  { nom: "prix-differents", motifs: [/\b(ancien|toujours|encore|pas a jour|pas change|different)\b.*\bprix\b|\bprix\b.*\b(ancien|toujours|pas a jour|pas change|different)\b/], faire: (d, brut, ctx) => {
    const P = []; const re = /(?:(?:dès|des|à partir de)\s+)?\d+(?:[.,]\d{1,2})?\s?€(?:\s?\/\s?\w+)?/gi;
    for (const p of pagesDuSite(ctx.spec)) for (const s of p.sections) { const t = sansBalises(s.html); for (const m of t.matchAll(re)) P.push({ prix: m[0], page: p, section: s.id, avant: t.slice(Math.max(0, m.index - 40), m.index).trim().split(/[.!?]/).pop().trim() }); }
    const pages = [...new Set(P.map((x) => x.page.slug))];
    if (pages.length < 2) return { reponse: "Je ne trouve des prix que sur une seule page : ils ne peuvent pas être en désaccord." };
    return { reponse: `Les prix sont des textes séparés sur chaque page : en changer un ne change pas les autres. Voici ce qui est écrit :\n${liste(P.slice(0, 12).map((x) => `${x.page.slug === "accueil" ? "Accueil" : x.page.titre} : ${x.prix}${x.avant ? ` (« …${x.avant.slice(-30)} »)` : ""}`))}`,
      choix: [{ label: "Remplacer un prix partout", remplir: "remplace « ancien prix » par « nouveau prix » partout" }] };
  } },
  // ───── Questions qui s'appuient sur les faits du serveur (ctx.faits, lecture seule)
  { nom: "encaisse", motifs: [/\b(encaisse|encaisser|paiements?|stripe|argent)\b.*\b(test|vrai|reel|deja|marche|actif|branche)\b|\ben test\b/, /\b(test|vrai|reel|en vrai)\b.*\b(paiements?|encaisse|stripe|argent)\b/], faire: (d, brut, ctx) => {
    const p = ctx.faits?.paiement; if (!p) return { reponse: "Je ne peux pas lire l'état de ton paiement d'ici. Ouvre « Paiements » dans les réglages du projet : il y est écrit si Stripe est branché et en mode test ou réel." };
    if (!p.branche) return { reponse: "Ton site n'encaisse pas encore : aucun compte Stripe n'est branché. Les demandes arrivent, mais aucun paiement en ligne n'est possible." };
    return { reponse: p.test ? `Ton site est encore en mode TEST${p.compte ? ` (compte ${p.compte})` : ""} : les paiements sont simulés, aucun argent n'arrive. Branche ta clé réelle (sk_live_…) pour encaisser.` : `Ton site encaisse pour de vrai${p.compte ? ` sur le compte Stripe « ${p.compte} »` : ""}. L'argent arrive sur ton compte Stripe ; Bingoo! ne prend aucune commission.` };
  } },
  { nom: "demandes-arrivent", motifs: [/\b(demandes?|formulaire|messages?|contacts?)\b.*\b(arrivent|arrive|recois|recu|marche|fonctionne|bien envoye)\b/, /\b(recois|recu|arrivent|recevoir)\b.*\b(demandes?|formulaire|messages?)\b/], faire: (d, brut, ctx) => {
    const x = ctx.faits?.demandes; if (!x) return { reponse: "Je ne peux pas lire tes demandes d'ici. Fais un envoi d'essai depuis le formulaire du site : il doit apparaître dans « Demandes » et dans ta boîte mail." };
    const jours = x.derniere ? Math.round((Date.now() - new Date(x.derniere).getTime()) / 864e5) : null;
    return { reponse: x.total ? `Oui, les demandes arrivent : ${x.total} reçue${x.total > 1 ? "s" : ""} au total, dont ${x.sur30j} ces 30 derniers jours ; la dernière il y a ${jours === 0 ? "moins d'un jour" : `${jours} jour${jours > 1 ? "s" : ""}`}. Je ne peux pas vérifier d'ici qu'elles atterrissent dans ta boîte mail (et pas dans les indésirables) : fais un envoi d'essai pour le confirmer.` : "Aucune demande n'a encore été reçue par ce site. Fais un envoi d'essai depuis le formulaire (avec ton propre e-mail) : s'il apparaît dans « Demandes », tout fonctionne.", choix: [{ label: "Ouvrir mon site pour un envoi d'essai", action: "ouvrir" }] };
  } },
  { nom: "sheets", motifs: [/\b(google sheets?|sheets|tableur|excel|airtable|notion|zapier|make|n8n|crm)\b/], si: (d) => /\b(envoyer|envoie|relier|brancher|connecter|exporter|synchro|mettre)\b/.test(d), faire: (d, brut, ctx) => {
    const n = ctx.faits?.connexions?.adresses;
    return { reponse: `Bingoo! peut prévenir un outil à chaque demande reçue : avec Zapier, Make ou n8n, la demande devient une ligne dans Google Sheets. Dans Zapier : un Zap « Webhooks by Zapier · Catch Hook », puis « Google Sheets · Create row » ; colle l'adresse du webhook dans « Relier tes autres outils » (réglages du projet, formules Essentiel et Pro).${n ? ` Tu as déjà ${n} adresse${n > 1 ? "s" : ""} branchée${n > 1 ? "s" : ""}.` : ""} Je ne peux pas créer le Zap pour toi.` };
  } },
  { nom: "personne-reserve", motifs: [/\bpourquoi\b.*\b(personne|aucune?|pas de|peu de|zero)\b.*\b(reserv\w*|command\w*|achat\w*|achete\w*|contact\w*|demande\w*|ecrit|appel\w*|client\w*|vente\w*)/], faire: (d, brut, ctx) => {
    const f = ctx.faits, L = [];
    if (f?.visites) L.push(f.visites.sur30j ? `${f.visites.sur30j} visite${f.visites.sur30j > 1 ? "s" : ""} mesurée${f.visites.sur30j > 1 ? "s" : ""} ces 30 derniers jours` : "aucune visite mesurée ces 30 derniers jours : le site n'est sans doute pas encore trouvé (partage-le, ajoute-le à Google)");
    if (f?.demandes) L.push(`${f.demandes.sur30j} demande${f.demandes.sur30j > 1 ? "s" : ""} reçue${f.demandes.sur30j > 1 ? "s" : ""} sur la même période`);
    const B = (ctx.inv?.elements ?? []).filter((e) => e.type === "bouton" && /reserv|rendez|commande|contact|appel/i.test(e.texte));
    const casses = B.filter((e) => !e.href || e.href === "#" || (e.href.startsWith("#") && !e.href.startsWith("#page:") && e.href !== "#accueil-contact" && !(ctx.inv?.sections ?? []).some((s) => `#${s.id}` === e.href)));
    L.push(casses.length ? `panne vérifiée : ${casses.map((e) => `« ${e.texte} »`).join(", ")} ne mène nulle part` : `les ${B.length} bouton${B.length > 1 ? "s" : ""} de réservation ou de contact de cette page mènent bien quelque part`);
    const verdict = casses.length ? "Il y a une panne à corriger d'abord." : f?.visites && !f.visites.sur30j ? "La cause la plus probable est le manque de visiteurs, pas le site." : f?.visites && f.demandes && f.visites.sur30j > 0 && !f.demandes.sur30j ? "Des gens viennent mais ne demandent rien : c'est un abandon mesuré. Je ne peux pas savoir d'ici pourquoi (prix, confiance, clarté de l'offre)." : "Je ne peux pas établir la cause avec les données disponibles.";
    return { reponse: `Ce que j'ai vérifié :\n${liste(L)}\n${verdict}` };
  } },

  // ───── Aperçu avant mise en ligne, publication partielle
  { nom: "apercu-avant", motifs: [/\b(montre|voir|apercu|a quoi ca ressemble|ressemble)\b.*\b(avant|en ligne|publier|publie)\b/], faire: (d, brut, ctx) => {
    const br = ctx.faits?.brouillon;
    return { reponse: br ? "L'aperçu de l'atelier montre ton brouillon : les visiteurs voient toujours la version publiée tant que tu ne cliques pas sur « Publier »." : "Attention : le mode brouillon n'est pas activé, donc chaque modification est en ligne tout de suite. Active-le pour préparer tes changements et les publier quand tu veux.", apercu: /\b(mobile|telephone)\b/.test(d) ? "mobile" : undefined, choix: br ? [] : [{ label: "Activer le mode brouillon", action: "brouillon" }] };
  } },
];

// ───────────── Suites : la dernière opération, la question en attente
const RANG = { premier: 0, premiere: 0, "1er": 0, deuxieme: 1, second: 1, seconde: 1, "2e": 1, troisieme: 2, "3e": 2 };
function choisirDansAttente(d, att, ctx) {
  const C = att.candidats ?? []; if (!C.length) return null;
  const tri = [...C].sort((a, b) => (a.y ?? a.ordre) - (b.y ?? b.ordre));
  if (/\b(du bas|en bas|dessous|le plus bas|celui d'en bas|celle d'en bas|bas de page|tout en bas)\b/.test(d)) return tri[tri.length - 1];
  if (/\b(du haut|en haut|dessus|le plus haut|celui d'en haut|celle d'en haut)\b/.test(d)) return tri[0];
  if (/\b(dernier|derniere)\b/.test(d)) return tri[tri.length - 1];
  const r = d.match(/\b(premiere?|1er|deuxieme|seconde?|2e|troisieme|3e)\b/); if (r) return tri[RANG[r[1]]] ?? null;
  if (/\b(du menu|dans le menu)\b/.test(d)) return C.find((c) => c.dansMenu) ?? null;
  if (/\b(de gauche|a gauche)\b/.test(d)) return [...C].sort((a, b) => (a.x ?? 0) - (b.x ?? 0))[0];
  if (/\b(de droite|a droite)\b/.test(d)) return [...C].sort((a, b) => (b.x ?? 0) - (a.x ?? 0))[0];
  // « Celui sous les tarifs » : le premier qui vient après cette partie ; « celui des tarifs » : celui qui est dedans
  const d2 = d.replace(PRECISIONS, " ").replace(/[,;.]+/g, " ").replace(/\s+/g, " ").trim();
  const m = d2.match(/\b(sous|en dessous de|apres|dans|pres de|de la partie|des|du)\s+(?:les |la |le |l')?([a-z' -]{3,30}?)(?=$|\s(?:juste|uniquement|seulement|sur|en|stp)\b)/);
  if (m) { const S = ctx.inv?.sections ?? [], s = sectionParNom(S, m[2]); if (s) {
    if (/^(sous|en dessous de|apres)$/.test(m[1])) { const ix = (id) => S.findIndex((x) => x.id === id), k = ix(s.id); const apres = C.filter((c) => ix(c.section) > k).sort((a, b) => ix(a.section) - ix(b.section) || (a.y ?? a.ordre) - (b.y ?? b.ordre)); return apres[0] ?? null; }
    return C.find((c) => c.section === s.id) ?? null; } }
  const nom = C.find((c) => c.texte && d.includes(norm(c.texte))); return nom ?? null;
}
const MOTS_VIDES = new Set(["le", "la", "les", "un", "une", "des", "de", "du", "et", "ou", "en", "sur", "pour", "avec", "celui", "celle", "ceux", "plutot", "je", "veux", "prends", "choisis", "mets", "met", "fais", "oui", "non", "stp", "merci", "ca", "cela", "qui", "que", "dans", "partie", "bien"]);
/** La réponse tapée à une question posée avec des choix : le choix qu'elle désigne, ou le choix « à remplir » complété */
function choisirReponse(d, brut, att) {
  const C = (att.choix ?? []).filter((c) => c.texte || c.remplir != null); if (!C.length) return null;
  const T = C.filter((c) => c.texte);
  // Une valeur : adresse e-mail, lien, numéro de téléphone → elle complète le choix « à remplir »
  const val = (brut.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/) ?? brut.match(/https?:\/\/[^\s"«»]+/) ?? brut.match(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/) ?? [])[0];
  const R = C.find((c) => c.remplir != null);
  if (val && R) return { texte: `${String(R.remplir).replace(/\s*(?:\+33|0[1-9]?|https?:\/\/\S*|«\s*»?|«)\s*$/, "").trim()} ${val.replace(/[.,;]$/, "")}`.trim() };
  // « Oui », « vas-y » : le seul choix possible, ou la confirmation demandée
  if (/^(oui|ok|d'accord|vas-y|go|valide|confirme|parfait|c'est bon)\b/.test(d) && (T.length === 1 || att.liens)) return T[0];
  // « La deuxième », « le premier choix »
  const r = d.match(/^(?:la |le )?(premiere?|1er|1re|deuxieme|seconde?|2e|troisieme|3e|quatrieme|4e)\b/); if (r) return T[RANG[r[1]] ?? { "1re": 0, quatrieme: 3, "4e": 3 }[r[1]]] ?? null;
  // Les mots de la réponse retrouvés dans un seul choix (« le fond », « le bouton noir », « recadre-la »)
  const mots = d.replace(/-(la|le|les)\b/g, "").split(/[^a-z0-9']+/).filter((m) => m.length >= 3 && !MOTS_VIDES.has(m)).map((m) => m.replace(/s$/, ""));
  if (!mots.length) return null;
  const score = (c) => { const L = new Set(norm(c.label ?? "").split(/[^a-z0-9']+/).map((m) => m.replace(/s$/, ""))); return mots.filter((m) => L.has(m) || [...L].some((l) => l.length >= 5 && (l.startsWith(m) || m.startsWith(l)))).length; };
  const S = T.map((c) => [c, score(c)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (S.length && (S.length === 1 || S[0][1] > S[1][1])) return S[0][0];
  return null;
}
const PRECISIONS = /\b(uniquement |seulement |juste |que )?(sur |en )?(mobile|telephone|portable|ordinateur|ordi)( seulement| uniquement)?\b/;

function suite(d, brut, ctx) {
  const H = ctx.historique ?? [], der = H[H.length - 1];
  const decisions = ctx.decisions ?? [], derniereDecision = [...decisions].reverse().find((x) => !x?.type || x.type === "modification" || x.type === "preference");
  const directions = decisions.filter((x) => Number.isInteger(x?.version) && (x?.direction || x?.type === "modification"));
  // Après un rechargement, l'historique technique en mémoire peut être vide alors que Mingoo a conservé les dernières
  // décisions confirmées. Pour « pareil sur… », on peut reprendre la dernière demande sans inventer d'opérations.
  if (!der && derniereDecision && /^(pareil|idem|la meme chose|meme chose|fais (pareil|la meme chose)|pareil pour|et (sur|pour))\b/.test(d)) {
    const pg = d.match(/\b(?:sur|pour|dans) la page ([a-z0-9' -]{2,30})$/);
    if (pg) {
      const p = pageParNom(pagesDuSite(ctx.spec), pg[1]);
      if (!p) return { reponse: `Je ne trouve pas la page « ${pg[1]} ».` };
      return { rejouer: { texte: derniereDecision.demande, page: p.slug }, intention: "suite-memoire" };
    }
    const autre = d.replace(/^(pareil|idem|la meme chose|meme chose|fais (pareil|la meme chose)|pareil pour|et (sur|pour))\s*(pour|sur|avec)?\s*/, "");
    if (autre) return { rejouer: { texte: `${derniereDecision.demande} ; même chose pour ${autre}` }, intention: "suite-memoire" };
  }
  // La question en attente : « Celui du bas, juste sur mobile ». Une nouvelle demande complète (« Ajoute une page Contact,
  // relie-la au bouton du haut… ») n'est pas une réponse : elle remplace la question, rien n'est appliqué à l'ancienne demande
  const nouvelle = /^(ajoute|rajoute|cree|mets|met|remplace|supprime|efface|enleve|retire|change|modifie|fais|relie|branche|deplace|passe|ecris|agrandis|reduis|cache|affiche|duplique|publie|annule|termine)\b/.test(d) && d.split(/\s+/).length > 5 && !/^(mets|met|passe|fais)[- ](le|la|les)\b/.test(d);
  if (ctx.attente && !nouvelle) {
    // Choisir parmi plusieurs éléments (« celui du bas ») ; des choix qui portent tous sur le même élément se choisissent par leurs mots
    const c = new Set((ctx.attente.candidats ?? []).map((x) => x.cle)).size >= 2 ? choisirDansAttente(d, ctx.attente, ctx) : null;
    if (c) { const prec = d.match(PRECISIONS)?.[0]; return { rejouer: { texte: ctx.attente.texte + (prec ? ` uniquement sur ${/ordi/.test(prec) ? "ordinateur" : "mobile"}` : ""), force: c.cle }, intention: "precision" }; }
    // Une réponse tapée à la place d'un clic : un des choix proposés, ou la valeur demandée (numéro, adresse, lien)
    const ch = choisirReponse(d, brut, ctx.attente);
    if (ch) return { rejouer: { texte: ch.texte, force: ch.cle ?? null, ...(ch.confirmeLiens ? { confirmeLiens: true } : {}) }, intention: "precision" };
  }
  if (!der) return null;
  // « Pareil sur mobile », « pareil sur la page Tarifs », « fais pareil pour le bouton du bas »
  if (/^(pareil|idem|la meme chose|meme chose|fais (pareil|la meme chose)|pareil pour|et (sur|pour))\b/.test(d)) {
    const pg = d.match(/\b(?:sur|pour|dans) la page ([a-z0-9' -]{2,30})$/), prec = d.match(PRECISIONS);
    if (pg) { const p = pageParNom(pagesDuSite(ctx.spec), pg[1]); if (!p) return { reponse: `Je ne trouve pas la page « ${pg[1]} ».` }; return { rejouer: { texte: der.texte, page: p.slug }, intention: "suite" }; }
    if (prec) return { rejouer: { texte: `${der.texte} uniquement sur ${/ordi/.test(prec[0]) ? "ordinateur" : "mobile"}` }, intention: "suite" };
    const autre = d.replace(/^(pareil|idem|la meme chose|meme chose|fais (pareil|la meme chose)|pareil pour|et (sur|pour))\s*(pour|sur|avec)?\s*/, "");
    if (autre) return { rejouer: { texte: `${der.texte} ; même chose pour ${autre}`, remplacerCible: autre }, intention: "suite" };
  }
  // Réaction naturelle au dernier résultat : Mingoo garde le contexte au lieu de demander de tout reformuler.
  // Une préférence esthétique vague doit être résolue par le Design Director/IA ; le moteur conversationnel transmet donc
  // la demande précédente, la cible et la version d'avant comme contexte de correction.
  // Critique visuelle vague : Mingoo agit comme un directeur artistique au lieu de demander à l'utilisateur de designer.
  const critiqueVague = /^(fais mieux|ameliore|améliore|rends (?:ca|ça|le|la|les) (?:mieux|plus pro|professionnel|professionnelle)|ca fait amateur|ça fait amateur|ca fait cheap|ça fait cheap|ca fait vieux|ça fait vieux|pas assez pro|pas assez professionnel|c'est pas pro|c’est pas pro|donne lui plus d'impact|donne-lui plus d'impact|fais (?:ca|ça) plus propre)\b/;
  if (critiqueVague.test(d)) {
    return { manque: true, intention: "diagnostic-design", contexteDesign: { demande: der.texte, faits: der.faits ?? [], cible: der.cle ?? null, version_avant: der.version_avant ?? null, diagnosticAutonome: true }, reponse: "Je m’en occupe : je garde le fond et les fonctions, puis je corrige moi-même ce qui affaiblit le rendu." };
  }

  if (/^(j'?aime pas|je n'aime pas|j'aime pas|ca me plait pas|ça me plait pas|pas fan|bof|essaie autre chose|essaye autre chose|fais autrement|autre chose)/.test(d)) {
    return { manque: true, intention: "alternative", contexteDesign: { demande: der.texte, faits: der.faits ?? [], cible: der.cle ?? null, version_avant: der.version_avant ?? null }, reponse: "Je garde ce qui fonctionne et j'essaie une autre direction." };
  }
  if (/^(encore |fais |rends )?(plus|beaucoup plus) (premium|moderne|elegant|élégant|minimaliste|sobre|impactant|haut de gamme)/.test(d)) {
    const qualite = d.match(/(premium|moderne|elegant|minimaliste|sobre|impactant|haut de gamme)/)?.[1] ?? "abouti";
    return { manque: true, intention: "affiner-design", contexteDesign: { demande: der.texte, faits: der.faits ?? [], cible: der.cle ?? null }, reponse: `Je pousse la même direction, en plus ${qualite}.` };
  }
  // Une direction créative confirmée reste adressable comme dans une conversation avec un designer :
  // « je préférais la première proposition », « reviens à la deuxième direction ».
  const prefDirection = d.match(/^(?:je preferais |je prefere |reviens (?:a|sur) |remets |reprends )?(?:la |le )?(premiere|1re|1er|deuxieme|seconde|2e|troisieme|3e|derniere|dernière)(?: proposition| direction| version)?(?: etait mieux| était mieux)?(?:,? (?:mais |et )?(?:garde|gardes|conserve|conserves|ne touche pas a|ne touche pas à) .+)?$/);
  if (prefDirection && directions.length) {
    const rang = { premiere: 0, "1re": 0, "1er": 0, deuxieme: 1, seconde: 1, "2e": 1, troisieme: 2, "3e": 2 };
    const i = /derni/.test(prefDirection[1]) ? directions.length - 1 : rang[prefDirection[1]];
    const choix = directions[i];
    if (!choix) return { reponse: `Je n’ai que ${directions.length} direction${directions.length > 1 ? "s" : ""} créative${directions.length > 1 ? "s" : ""} confirmée${directions.length > 1 ? "s" : ""} en mémoire.`, intention: "question" };
    // Si le membre veut conserver une partie précise, on ne restaure pas brutalement tout le projet :
    // on confie la fusion au Design Director avec la version choisie comme référence exacte.
    const garder = /\b(garde|gardes|conserve|conserves|ne touche pas a|ne touche pas à)\b/.test(d);
    if (garder) return { manque: true, intention: "fusion-direction", contexteDesign: { demande: choix.demande, faits: choix.resultat ? [choix.resultat] : [], version: choix.version, conserver: brut }, reponse: `Je reprends cette direction en conservant exactement ce que tu m’as demandé de garder.` };
    return { restaurerVersion: choix.version, intention: "preference-direction", contexteDesign: { demande: choix.demande, faits: choix.resultat ? [choix.resultat] : [], version: choix.version }, reponse: `Je reviens exactement à cette direction (version ${choix.version}).` };
  }
  // « La première était mieux » / « reviens comme avant » sans historique créatif identifiable : retour sûr d'une étape.
  if (/^(la |le )?(premiere|première|version d'avant|precedente|précédente) (etait|était) mieux\b|^(reviens|remets|retourne) (comme |a |à )?(avant|la version d'avant)\b/.test(d)) {
    return { annuler: true, intention: "preference-retour", reponse: "Je remets la version précédente." };
  }
  // Portée globale : une consigne de direction visuelle peut viser tout le produit en une seule demande.
  // Mingoo transmet la liste réelle des écrans/pages au Design Director, qui harmonise sans uniformiser.
  const globalDesign = /\b(tout le site|site entier|toutes? les pages|tous les ecrans|tous les écrans|partout|l'ensemble du site|l’ensemble du site|toute l'app|toute l’app|application entiere|application entière)\b/.test(d)
    && /\b(design|style|identite|identité|harmonis|coherent|cohérent|premium|pro|professionnel|moderne|minimal|refais|retravaille|ameliore|améliore)\b/.test(d);
  if (globalDesign) {
    const pages = pagesDuSite(ctx.spec).map((p) => ({ slug: p.slug, titre: p.titre }));
    return { manque: true, intention: "design-multi-ecrans", contexteDesign: { demande: brut, pages, mobile: true, conserverFonctions: true }, reponse: `Je m’occupe de l’ensemble : ${pages.map((p) => p.titre).join(", ")} et le responsive. Je garde les fonctions et j’harmonise la direction sans rendre toutes les pages identiques.` };
  }

  // « Finalement sur mobile seulement » : on repart d'avant la dernière opération, avec la nouvelle portée
  if (/^(finalement|en fait|plutot|non,? plutot|non finalement)\b/.test(d) && PRECISIONS.test(d)) {
    const prec = d.match(PRECISIONS)[0]; const base = der.texte.replace(/\s*(uniquement |seulement |juste )?(sur |en )(mobile|telephone|ordinateur|ordi)( seulement| uniquement)?/gi, "");
    return { rejouer: { texte: `${base} uniquement sur ${/ordi/.test(prec) ? "ordinateur" : "mobile"}`, depuis: der.version_avant }, intention: "correction" };
  }
  // « Non, l'autre » : la même demande sur l'autre candidat
  if (/^(non,? )?(l'autre|pas celui[- ]la|pas celle[- ]la|pas ca,? l'autre|l'autre plutot)\b/.test(d) && der.candidats?.length > 1) {
    const autre = der.candidats.find((c) => c.cle !== der.cle); if (autre) return { rejouer: { texte: der.texte, force: autre.cle, depuis: der.version_avant }, intention: "correction" };
  }
  // « Pourquoi t'as changé les deux ? »
  if (/^pourquoi (t'as|tu as|as-tu|ca a|ça a|il y a|y a)\b.*\b(change|modifie|touche|bouge|mis)\b/.test(d)) {
    const ops = der.ops ?? [], global = ops.filter((o) => o.op === "texte" && !o.cible).length, coll = ops.filter((o) => o.op === "style-global").length;
    const cause = global ? `ta demande citait un texte (« ${ops.find((o) => o.op === "texte" && !o.cible).avant} ») sans préciser lequel : je l'ai remplacé partout où il est écrit`
      : coll ? "ta demande visait « tous » les éléments de ce genre" : ops.length > 1 ? `ta demande contenait ${ops.length} opérations : ${der.faits.join(" ; ")}` : `je n'ai fait qu'une opération : ${der.faits.join(" ; ")}`;
    return { reponse: `Parce que ${cause}.`, choix: ops.length > 1 || global ? [{ label: "Annuler et ne changer que la sélection", texte: "annule ça" }] : [], intention: "explication" };
  }
  // « Annule juste le changement de couleur, garde le reste »
  if (/^(annule|defais|enleve|retire) (juste|seulement|uniquement|que)\b/.test(d)) {
    const prop = /couleur|fond|teinte/.test(d) ? ["couleur", "fond"] : /taille|grand|petit/.test(d) ? ["taille", "padding", "largeur"] : /gras/.test(d) ? ["poids"] : /espace|marge/.test(d) ? ["padding", "marge_haut", "marge_bas"] : /arrondi|coin/.test(d) ? ["arrondi"] : /ombre/.test(d) ? ["ombre"] : null;
    if (!prop) return { reponse: "Quel changement annuler ? La couleur, la taille, le texte… ?" };
    const i = [...H].reverse().findIndex((h) => (h.ops ?? []).some((o) => (o.op === "style" && Object.keys(o.css ?? {}).some((k) => prop.includes(k))) || (o.op === "reglage" && prop.includes("couleur") && o.couleur)));
    if (i < 0) return { reponse: "Je ne trouve pas ce changement dans les modifications récentes de l'atelier." };
    const h = H[H.length - 1 - i], apres = H.slice(H.length - i);
    const conflit = apres.some((x) => (x.ops ?? []).some((o) => o.op === "style" && Object.keys(o.css ?? {}).some((k) => prop.includes(k)) && (h.ops ?? []).some((p) => p.op === "style" && JSON.stringify(p.cible) === JSON.stringify(o.cible))));
    if (conflit) return { reponse: "Ce même élément a de nouveau changé de couleur ensuite : je ne sais pas laquelle garder.", choix: [{ label: "Revenir à la couleur d'origine", texte: "annule juste la couleur (forcer)" }] };
    const ops = (h.ops ?? []).flatMap((o) => o.op === "style" ? [{ op: "style-retirer", cible: o.cible, media: o.media ?? "tout", cles: Object.keys(o.css ?? {}).filter((k) => prop.includes(k)) }] : o.op === "reglage" && o.couleur && o.ancien ? [{ op: "reglage", couleur: o.ancien, ancien: o.couleur }] : []);
    if (!ops.length) return { reponse: "Ce changement ne peut pas être annulé seul : « annule ça » défait toute l'opération." };
    return { ops: ops.map((o, k) => ({ ...o, fait: k ? undefined : `changement de ${prop[0]} annulé (« ${h.faits[0]} ») ; le reste est gardé` })), faits: [`changement de ${prop[0]} annulé (${h.faits[0]}) ; le reste est gardé`], intention: "restaurer" };
  }
  return null;
}


// ───────────── Demandes spéciales (actions qui demandent l'historique, la version publiée ou un critère)
const PRIX_RE = /(?:(?:dès|des|à partir de)\s+)?\d+(?:[.,]\d{1,2})?\s?€(?:\s?\/\s?\w+)?/gi;
const prixDe = (sections) => sections.flatMap((x) => [...sansBalises(x.html).matchAll(PRIX_RE)].map((m) => ({ section: x.id, prix: m[0] })));
const SPECIAUX = [
  { motifs: [/\b(acompte|arrhes|payer|paiement|bon cadeau)\b/], si: (d) => /\b(bouton|mets|ajoute|cree|rajoute)\b/.test(d) && !/\b(sauf|a part|excepte|hors|sans toucher)\b[^.]*\b(acompte|arrhes|payer|paiement)/.test(d), faire: (d, brut, ctx) => {
    const p = ctx.faits?.paiement;
    const m = brut.match(/(\d+(?:[.,]\d{1,2})?)\s?(€|euros?|eur)/i);
    // Sans montant : la réservation sait déjà prendre un acompte en pourcentage ; un montant fixe se demande
    if (!m) return { question: "Quel montant ? (je mets exactement celui que tu donnes)", choix: [{ label: "Écrire le montant", remplir: `${brut.replace(/[.!]+$/, "")} de ` }], intention: "action" };
    const euros = Number(m[1].replace(",", ".")), montant = Math.round(euros * 100), aff = `${String(euros).replace(".", ",")} €`;
    if (!(montant >= 50 && montant <= 1000000)) return { reponse: "Le montant doit être entre 0,50 € et 10 000 €.", intention: "question" };
    if (!p?.branche) return { reponse: `Pour qu'un bouton « payer ${aff} » encaisse vraiment, il faut d'abord brancher Stripe : réglages du projet, « Paiements » (tu peux commencer en mode test). Ensuite, redemande-moi le bouton : je ne l'ajoute pas avant, pour ne pas mettre en ligne un bouton qui n'encaisse rien.`, choix: [{ label: "Ouvrir les paiements", action: "paiements" }], intention: "question", manque: false };
    const quoi = /\barrhes\b/.test(d) ? "les arrhes" : /\bbon cadeau\b/.test(d) ? "un bon cadeau" : /\bacompte\b/.test(d) ? "l'acompte" : null;
    const libelle = quoi ? `Payer ${quoi} (${aff})` : `Payer ${aff}`;
    // L'emplacement et le style : ceux d'un bouton ajouté au même endroit
    const a = analyser(`ajoute un bouton « ${libelle} »${/\b(sous|apres|dans|en bas|en haut)\b/.test(d) ? " " + d.replace(/^.*?\b(sous|apres|dans|en bas|en haut)\b/, "$1") : ""}`, ctx);
    const op = (a.ops ?? []).find((o) => o.op === "element-ajouter" && o.genre === "bouton");
    if (!op) return a.question || a.erreur ? a : { erreur: "Je ne trouve pas où mettre le bouton : sélectionne la partie dans l'aperçu." };
    return { ops: [{ op: "bouton-paiement", position: op.position, classe: op.classe, libelle, montant, devise: "eur", fait: `bouton « ${libelle} » ajouté : il ouvre un paiement Stripe de ${aff}${p.test ? " (mode test : aucune carte réelle n'est débitée)" : ""}` }], intention: "action" };
  } },
  // « Publie juste le nouveau prix, je veux finir le reste demain »
  { motifs: [/\b(publie\w*|mets? en ligne|mettre en ligne)\b.*\b(juste|seulement|uniquement|que)\b/], faire: (d, brut, ctx) => {
    if (!ctx.publie) return { reponse: "Le mode brouillon n'est pas activé : tes modifications sont déjà toutes en ligne, il n'y a rien à publier à part.", intention: "question" };
    const A = prixDe(pagesDuSite({ site: ctx.publie.site ?? {} }).flatMap((p) => p.sections)), B = prixDe(pagesDuSite(ctx.spec).flatMap((p) => p.sections));
    const diff = B.filter((b, i) => A[i] && A[i].section === b.section && A[i].prix !== b.prix).map((b, i) => ({ avant: A[B.indexOf(b)].prix, apres: b.prix, section: b.section }));
    if (/\bprix|tarif\b/.test(d)) {
      if (!diff.length) return { reponse: "Je ne vois aucun prix différent entre ton brouillon et la version en ligne.", intention: "question" };
      if (diff.length > 1 && !/\b(prix|tarifs)\b.*\b(tous|les)\b/.test(d)) return { question: "Plusieurs prix ont changé dans ton brouillon. Lequel publier ?", choix: diff.map((x) => ({ label: `${x.avant} → ${x.apres}`, texte: `publie juste le prix ${x.apres}` })) };
      const L = diff.length > 1 ? diff.filter((x) => d.includes(norm(x.apres))) : diff; const X = L.length ? L : diff;
      return { ops: X.map((x, i) => ({ op: "publier-texte", avant: x.avant, apres: x.apres, ...(i ? {} : { fait: `${X.map((y) => `${y.avant} → ${y.apres}`).join(", ")} publié${X.length > 1 ? "s" : ""} ; le reste de ton brouillon attend, intact` }) })), intention: "action" };
    }
    return { reponse: "Je ne sais publier à part que des prix. « Publier » met en ligne tout le brouillon d'un coup ; ton brouillon reste intact tant que tu ne cliques pas.", manque: true, intention: "question" };
  } },
  // « Remets cette section comme hier, mais garde le nouveau prix »
  { motifs: [/\b(remets|retablis|restaure|reviens)\b.*\b(comme (hier|avant|avant-hier|ce matin|la semaine derniere)|version d'hier)\b/], faire: (d, brut, ctx) => {
    const V = (ctx.faits?.versions ?? []).filter((v) => v.at), debut = new Date(); debut.setHours(0, 0, 0, 0);
    const limite = /ce matin/.test(d) ? new Date(debut.getTime() + 12 * 36e5) : /semaine/.test(d) ? new Date(debut.getTime() - 6 * 864e5) : debut;
    const v = V.filter((x) => new Date(x.at) < limite).sort((a, b) => b.version - a.version)[0];
    if (!v) return { reponse: "Je n'ai pas de version aussi ancienne dans l'historique (Bingoo! garde les 15 dernières versions).", intention: "question" };
    const E = ctx.inv?.elements ?? [], sel = ctx.selection ? E.find((e) => e.cle === ctx.selection.cle) : null, S = ctx.inv?.sections ?? [];
    const s = sel ? S.find((x) => x.id === sel.section) : sectionParNom(S, d.replace(/\bcomme .*/, ""));
    if (!s) return { question: "Quelle partie remettre comme avant ?", choix: S.filter((x) => !x.menu).slice(0, 8).map((x) => ({ label: x.titre || x.id, texte: `remets la partie ${x.id} comme hier${/prix/.test(d) ? " mais garde le nouveau prix" : ""}` })), intention: "action" };
    const garder = /\b(gard|conserv)\w*\b.*\bprix\b|\bprix\b.*\b(gard|conserv)/.test(d) ? ["prix"] : [];
    return { ops: [{ op: "section-restaurer", page: ctx.inv?.page || "accueil", id: s.id, version: v.version, garder, fait: `partie « ${s.titre || s.id} » remise comme dans la version ${v.version} (${new Date(v.at).toLocaleDateString("fr-FR")})${garder.length ? ", prix actuels gardés" : ""}` }], intention: "restaurer" };
  } },
  // « Supprime les pages dont je me sers pas » : le critère d'abord, la liste ensuite, jamais de suppression d'office
  { motifs: [/\b(supprime|efface|enleve|vire)\b.*\bpages?\b.*\b(sers pas|servent (a rien|pas)|inutiles?|utilise pas|vides?|personne ne (va|visite))\b/], faire: (d, brut, ctx) => {
    const P = pagesDuSite(ctx.spec).filter((p) => p.slug !== "accueil"); if (!P.length) return { reponse: "Ton site n'a qu'une page : rien à supprimer.", intention: "question" };
    const hors = P.filter((p) => !accesPage(ctx.spec, p.slug)?.auMenu), sansLien = P.filter((p) => !accesPage(ctx.spec, p.slug)?.liens.length && !accesPage(ctx.spec, p.slug)?.auMenu);
    return { question: `« Dont je me sers pas » peut vouloir dire plusieurs choses. Rien n'est supprimé pour l'instant :\n${liste([`absentes du menu : ${hors.map((p) => p.titre).join(", ") || "aucune"}`, `que rien ne relie (ni menu ni bouton) : ${sansLien.map((p) => p.titre).join(", ") || "aucune"}`, "sans visite mesurée : Bingoo! ne mesure pas les visites page par page, je ne peux pas le savoir"])}`,
      choix: sansLien.map((p) => ({ label: `Supprimer « ${p.titre} »`, texte: `supprime la page ${p.titre}` })), intention: "clarification" };
  } },
];
// ───────────── SaaS et applis : ce qui se fait sans IA, ce qui touche au code des écrans (dit clairement)
const SAAS = [
  [/\b(colonne|champ)\b/, "Ajouter un champ touche à la fois aux données et au code des écrans de ton logiciel : je ne peux pas le faire sans « Confier à Bingoo! ». Les fiches existantes resteraient valides (le champ serait facultatif)."],
  [/\b(rouge|couleur|surlign|alerte)\b.*\b(stock|quand|si|moins|inferieur)\b|\b(stock|quand)\b.*\b(rouge|couleur)\b/, "Une règle d'affichage (en rouge sous un seuil) se code dans l'écran : je ne peux pas l'ajouter sans « Confier à Bingoo! »."],
  [/\b(filtre|montre[- ]moi|affiche[- ]moi|liste)\b.*\b(demain|aujourd'hui|semaine|non confirm|pas (encore )?confirm|en attente)\b/, "Les tableaux de ton logiciel ont une recherche et un tri : tape « demain » ou trie par date dans la liste. Un filtre enregistré (date + statut) se code dans l'écran : sans « Confier à Bingoo! », je ne peux pas l'ajouter."],
  [/\b(employes?|equipe|roles?|droits?|voient|acces)\b/, "Les droits par rôle (chacun voit ses missions, toi tout) dépendent des règles de données de ton logiciel : je ne peux pas les changer sans « Confier à Bingoo! »."],
  [/\bstatut\b/, "Ajouter un statut modifie la liste des statuts et les écrans qui les affichent : je ne peux pas le faire sans « Confier à Bingoo! ». Les dossiers existants garderaient leur statut actuel."],
  [/\b(meme creneau|double reservation|deux personnes|chevauch)\w*/, "Empêcher deux réservations sur le même créneau est une règle d'enregistrement : je ne peux pas l'ajouter sans « Confier à Bingoo! »."],
  [/\b(reste a encaisser|tableau de bord|indicateur|solde)\b/, "Un nouvel indicateur du tableau de bord se calcule dans le code de l'écran : je ne peux pas l'ajouter sans « Confier à Bingoo! »."],
  [/\b(archive|enleve|retire|supprime)\b.*\bclient\b.*\b(garde|factures?)\b|\bgarder? ses factures\b/, "Supprimer un client peut casser le lien avec ses factures. Je ne supprime rien d'office : un archivage se règle dans le code de l'écran, je ne peux pas l'ajouter sans « Confier à Bingoo! »."],
  [/\bpourquoi\b.*\b\d+\b.*\b(alors que|mais)\b/, "Je ne peux pas lire les données de tes clients depuis l'atelier pour comparer. Les écarts viennent le plus souvent d'un filtre (période, statut) ou de la pagination : vérifie le filtre de la liste et le nombre de pages en bas du tableau."],
  [/\b(excel|csv|telecharg|export)\w*/, "Tes tableaux ont déjà un bouton d'export : il produit un fichier CSV, qui s'ouvre dans Excel. Filtre d'abord la liste (par exemple sur le mois), puis exporte. Un vrai fichier .xlsx n'existe pas."],
];
function saas(d, brut, ctx) {
  for (const [re, rep] of SAAS) if (re.test(d)) return { reponse: rep, manque: !/déjà un bouton d'export|recherche et un tri|Je ne peux pas lire/.test(rep), choix: [{ label: "Confier à Bingoo!", ia: true, texte: brut }], intention: estQuestion(brut) ? "question" : "action" };
  return null;
}
// ───────────── Vidéos : la création sans IA passe par l'onglet Vidéos ; la retouche scène par scène n'existe pas encore
// Les vidéos : créer et retoucher sans IA (src/lib/videoChat.js)
function video(d, brut, ctx) { return comprendreVideo(d, brut, ctx); }

/** Compréhension complète d'un message de l'atelier. Ne modifie rien : rend ce qu'il faut faire. */
export function comprendre(texte, ctx = {}) {
  const brut = String(texte ?? "").trim(), d = nettoyer(brut);
  if (!brut) return { rien: true };
  // Juste après une vidéo, « annule », « termine par… », « plus court ? » parlent d'elle
  if (ctx.sujet === "video") { const v = video(d, brut, ctx); if (v) return v; }
  const s = suite(d, brut, ctx); if (s) return s;
  const v = video(d, brut, ctx); if (v) return v;
  if (ctx.spec?.type && ctx.spec.type !== "site") { const z = comprendreSaas(d, brut, ctx); if (z) return z; const r = saas(d, brut, ctx); if (r) return r; }
  for (const x of SPECIAUX) if (x.motifs.some((m) => m.test(d)) && (!x.si || x.si(d, ctx))) { const r = x.faire(d, brut, ctx); if (r) return r; }
  if (estQuestion(brut)) {
    for (const q of QUESTIONS) { if (!q.motifs.some((m) => m.test(d))) continue; if (q.si && !q.si(d, ctx)) continue; const r = q.faire(d, brut, ctx); if (r) return { ...r, intention: "question" }; }
    // Une question qui commence comme une demande (« tu peux me montrer… ») : on tente l'action
    const a = analyser(brut, ctx); if (a.ops?.length || a.question || a.choix) return { ...a, intention: "action" };
    return { reponse: "Je ne sais pas répondre à cette question à partir de ce que je vois du projet.", idees: a.idees ?? [], intention: "question", inconnu: true };
  }
  const a = analyser(brut, ctx);
  if (a.inconnu) for (const q of QUESTIONS) { if (!q.motifs.some((m) => m.test(d))) continue; if (q.si && !q.si(d, ctx)) continue; const r = q.faire(d, brut, ctx); if (r?.reponse) return { ...r, intention: "question" }; }
  return { ...a, intention: a.annuler ? "annuler" : a.retablir ? "restaurer" : "action" };
}
