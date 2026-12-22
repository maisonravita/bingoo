// Parité geste manuel / Mingoo (moteur central). Pour CHAQUE opération du périmètre Web Design, la même demande est faite
// deux fois sur le même site : par le chat de l'atelier (parcours réel du banc : aperçu, inventaire, conversation, moteur)
// et par le geste manuel équivalent (src/lib/operationsManuelles.js). Le site obtenu doit être IDENTIQUE.
// Chaque cas indique si le geste manuel a aujourd'hui un bouton dans l'atelier (ui: true) ou seulement sa traduction.
// Sans IA. Lancer : node scripts/banc/parite.mjs   (code de sortie 1 au moindre écart ; CAS=motif pour un seul cas)
import { createRequire } from "node:module";
import { ouvrirBanc } from "./rendu.mjs";
import { nouvelleSession, PREFIXE_IMAGES } from "./chat.mjs";
import { RESTO, SALON } from "./projets.mjs";
import * as M from "../../src/lib/operationsManuelles.js";

const MOD = process.env.BANC_MODULES || "/tmp/banc";
createRequire(MOD + "/package.json")("esbuild").buildSync({ entryPoints: ["supabase/functions/_shared/atelier-commandes.ts"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/parite-ac.mjs", logLevel: "error" });
const { executer } = await import(MOD + "/parite-ac.mjs?" + Date.now());

const banc = await ouvrirBanc();
const voir = async (spec) => { const s = await nouvelleSession(banc, spec); const { v, inv } = await s.voir(); await v.fermer(); return inv; };
const site = (spec) => JSON.stringify(spec.site) + JSON.stringify({ couleur: spec.couleur ?? null, police: spec.police ?? null, police_titres: spec.police_titres ?? null, design: spec.design ?? null });
const avecPage = (p, titre = "Tarifs") => () => executer(p(), [{ op: "page-ajouter", titre, menu: true }]).spec;
const avecDeuxPages = (p) => () => executer(p(), [{ op: "page-ajouter", titre: "Tarifs", menu: true }, { op: "page-ajouter", titre: "Équipe", menu: true }]).spec;
const titre1 = (E) => E.find((e) => e.type === "titre" && e.niveau === 1);
const bouton = (E) => E.find((e) => e.type === "bouton" && !e.dansMenu && !e.dansPied);
const para = (E) => E.find((e) => e.tag === "p" && (e.texte ?? "").length > 30 && !e.dansMenu && !e.dansPied);
const image = (E) => E.find((e) => e.type === "image" && !e.dansMenu);
const parties = (inv) => inv.sections.filter((x) => !x.menu && !x.pied);
const st = (ops) => ops.find((o) => o.op === "style")?.css ?? {};

// p : projet ; sel : élément sélectionné ; chat : phrase ; manuel : le geste ; ui : capacité accessible dans le Studio aujourd'hui
// ui:true signifie que la capacité est réellement accessible sans phrase Mingoo dans le Studio actuel.
// Ce drapeau est un contrat produit : toute opération du périmètre Web Design doit rester disponible des deux façons.
const CAS = [
  // Élément : texte et apparence
  { nom: "texte d'un titre", ui: true, p: RESTO, sel: titre1, chat: (e) => `remplace « ${e.texte} » par « Le goût en grand »`, manuel: (e) => [M.opTexte({ page: e.page, section: e.section, tag: e.tag, bx: e.bx, avant: e.texte, apres: "Le goût en grand" })] },
  { nom: "couleur du texte", ui: true, p: SALON, sel: titre1, chat: "mets ça en rouge", manuel: (e, o) => [M.opStyle(e, { couleur: st(o).couleur })] },
  { nom: "fond d'un bouton", ui: true, p: SALON, sel: bouton, chat: "mets le fond de ça en noir", manuel: (e, o) => [M.opStyle(e, { fond: st(o).fond })] },
  { nom: "taille précise", ui: true, p: RESTO, sel: (E) => E.find((e) => e.type === "titre" && e.niveau === 2), chat: "mets ça en 40 px", manuel: (e) => [M.opStyle(e, { taille: 40 })] },
  { nom: "gras", ui: true, p: SALON, sel: para, chat: "mets ça en gras", manuel: (e) => [M.opStyle(e, { gras: true })] },
  { nom: "italique", ui: true, p: SALON, sel: para, chat: "mets ça en italique", manuel: (e) => [M.opStyle(e, { italique: true })] },
  { nom: "majuscules", ui: true, p: SALON, sel: titre1, chat: "mets ça en majuscules", manuel: (e) => [M.opStyle(e, { majuscules: true })] },
  { nom: "centrer", ui: true, p: SALON, sel: para, chat: "centre ça", manuel: (e) => [M.opStyle(e, { align: "center" })] },
  { nom: "marge à gauche (studio)", ui: true, p: SALON, sel: bouton, chat: "mets une marge à gauche de 24 px à ça", manuel: (e) => [M.opStyle(e, { marge_gauche: 24 })] },
  { nom: "marge en bas (studio)", ui: true, p: SALON, sel: para, chat: "marge en bas de 40 px pour ça", manuel: (e) => [M.opStyle(e, { marge_bas: 40 })] },
  { nom: "espace intérieur à droite (studio)", ui: true, p: SALON, sel: bouton, chat: "padding à droite de 30 px sur ça", manuel: (e, o) => [M.opStyle(e, { padding: st(o).padding })] },
  { nom: "taille sur téléphone seulement (studio)", ui: true, p: RESTO, sel: (E) => E.find((e) => e.type === "titre" && e.niveau === 2), chat: "mets ça en 28 px sur téléphone", manuel: (e) => [M.opStyle(e, { taille: 28 }, "mobile")] },
  { nom: "coins arrondis", ui: true, p: SALON, sel: bouton, chat: "arrondis les coins de ça", manuel: (e, o) => [M.opStyle(e, { arrondi: st(o).arrondi })] },
  { nom: "bordure", ui: true, p: SALON, sel: bouton, chat: "ajoute une bordure à ça", manuel: (e, o) => [M.opStyle(e, { bordure: st(o).bordure })] },
  { nom: "ombre", ui: true, p: SALON, sel: bouton, chat: "ajoute une ombre à ça", manuel: (e, o) => [M.opStyle(e, { ombre: st(o).ombre })] },
  { nom: "masquer un élément", ui: true, p: SALON, sel: para, chat: "cache ça", manuel: (e, o) => o[0]?.op === "style" ? [M.opStyle(e, { cache: true })] : [M.opSupprimer(e)] },
  { nom: "cadrer une photo", ui: true, p: SALON, sel: image, chat: "cadre la photo sur 50% 15%", manuel: (e) => [M.opStyle(e, { cadrage: "50% 15%" })] },
  // Élément : structure
  { nom: "supprimer un élément", ui: true, p: SALON, sel: para, chat: "supprime ça", manuel: (e) => [M.opSupprimer(e)] },
  { nom: "dupliquer un élément", ui: true, p: SALON, sel: bouton, chat: "duplique ça", manuel: (e) => [M.opDupliquer(e)] },
  { nom: "déplacer un élément", ui: true, p: SALON, sel: bouton, chat: "mets ça au-dessus du grand titre", manuel: (e, o, inv) => [M.opDeplacerElement(e, titre1(inv.elements), "avant")] },
  { nom: "lien d'un bouton", ui: true, p: RESTO, co: { telephone: "06 12 34 56 78" }, sel: bouton, chat: "ce bouton doit ouvrir WhatsApp", manuel: (e, o) => [M.opLien(e, o.find((x) => x.op === "lien").href)] },
  { nom: "remplacer une photo", ui: true, p: SALON, jointe: true, sel: image, chat: "remplace cette photo par la photo que je viens d'ajouter", manuel: (e) => [M.opImageRemplacer(e, PREFIXE_IMAGES + "ma-photo.png")] },
  // Parties de page
  { nom: "masquer une partie", ui: true, p: RESTO, chat: (e, inv) => `masque la partie ${parties(inv)[1].titre}`, manuel: (e, o, inv) => [M.opPartie("masquer", parties(inv)[1].id)] },
  { nom: "supprimer une partie", ui: true, p: RESTO, chat: (e, inv) => `supprime la partie ${parties(inv)[2].titre}`, manuel: (e, o, inv) => [M.opPartie("supprimer", parties(inv)[2].id)] },
  { nom: "dupliquer une partie", ui: true, p: RESTO, chat: (e, inv) => `duplique la partie ${parties(inv)[1].titre}`, manuel: (e, o, inv) => [M.opPartie("dupliquer", parties(inv)[1].id)] },
  { nom: "déplacer une partie (glisser)", ui: true, p: RESTO, chat: (e, inv) => `mets la partie ${parties(inv)[0].titre} après la partie ${parties(inv)[1].titre}`, manuel: (e, o, inv, spec) => { const av = spec.site.page.sections.map((x) => x.id), L = parties(inv), ap = av.filter((x) => x !== L[0].id); ap.splice(ap.indexOf(L[1].id) + 1, 0, L[0].id); return M.opsOrdre(av, ap); } },
  { nom: "ajouter une partie", ui: true, p: SALON, chat: "ajoute une section à propos", manuel: (e, o, inv, spec, ctx) => [M.opAjouterPartie("apropos", ctx)] },
  { nom: "ajouter une question", ui: true, p: RESTO, chat: "ajoute la question « Livrez-vous ? » avec la réponse « Oui, dans tout le quartier. »", manuel: (e, o) => [M.opQuestion(o[0].page, o[0].section, "Livrez-vous ?", "Oui, dans tout le quartier.", o[0].theme)] },
  // Pages et menu
  { nom: "ajouter une page", ui: true, p: SALON, chat: "ajoute une page Tarifs", manuel: () => [M.opPageAjouter("Tarifs", true)] },
  { nom: "renommer une page", ui: true, p: avecPage(SALON), chat: "renomme la page Tarifs en Prix", manuel: () => [M.opPageRenommer("tarifs", "Prix")] },
  { nom: "dupliquer une page", ui: true, p: avecPage(SALON), chat: "duplique la page Tarifs", manuel: (e, o) => [M.opPageDupliquer("tarifs", o[0].titre)] },
  { nom: "supprimer une page", ui: true, p: avecPage(SALON), confirmer: true, chat: "supprime la page Tarifs", manuel: (e, o) => [{ ...M.opPageSupprimer("tarifs"), ...(o[0].liens ? { liens: o[0].liens } : {}) }] },
  { nom: "déplacer une page", ui: true, p: avecDeuxPages(SALON), chat: "mets la page Équipe avant la page Tarifs", manuel: () => [M.opPageDeplacer("equipe", "tarifs", "avant")] },
  { nom: "retirer une page du menu", ui: true, p: avecPage(SALON), chat: "retire la page Tarifs du menu", manuel: () => [M.opMenuRetirer("tarifs")] },
  { nom: "ajouter une partie au menu", ui: true, p: RESTO, chat: (e, inv) => `ajoute la partie ${parties(inv)[2].titre} au menu`, manuel: (e, o, inv) => [M.opMenuAjouterPartie(parties(inv)[2].id, o[0].texte)] },
  // Réglages du site
  { nom: "couleur du site", ui: true, p: SALON, chat: "mets la couleur du site en bleu", manuel: (e, o) => [{ ...M.opCouleurSite(o[0].couleur, o[0].ancien), ...(o[0].boutons ? { boutons: o[0].boutons, sur: o[0].sur } : {}) }] },
  { nom: "police du site", ui: true, p: SALON, chat: "mets la police Montserrat", manuel: (e, o) => [M.opPolices(o[0].police, o[0].police_titres)] },
  { nom: "tous les boutons", ui: true, p: SALON, chat: "mets tous les boutons en noir", manuel: (e, o) => [M.opStyleGlobal(o[0].genre, o[0].css, o[0].page, o[0].media)] },
  // Formulaire
  { nom: "champ téléphone retiré", ui: true, p: SALON, chat: "retire le champ téléphone du formulaire", manuel: () => [M.opFormulaire({ sans: ["telephone"] })] },
  { nom: "adresse des demandes", ui: true, p: SALON, chat: "envoie les demandes du formulaire à contact@chezlea.fr", manuel: () => [M.opFormulaire({ destinataire: "contact@chezlea.fr" })] },
  { nom: "message après envoi", ui: true, p: SALON, chat: "après l'envoi, le formulaire doit afficher « Merci, à très vite ! »", manuel: () => [M.opFormulaire({ merci: "Merci, à très vite !" })] },
];

const seul = process.env.CAS ? new RegExp(process.env.CAS, "i") : null;
let ko = 0, n = 0; const ecarts = [];
for (const c of CAS) {
  if (seul && !seul.test(c.nom)) continue; n++;
  const spec = c.p(), inv = await voir(spec), e = c.sel ? c.sel(inv.elements) : null;
  if (c.sel && !e) { console.log(`✗ ${c.nom} : élément de départ introuvable`); ko++; ecarts.push(c.nom); continue; }
  const s = await nouvelleSession(banc, spec, { coordonnees: c.co ?? {} }); if (e) s.selection = { cle: e.cle, el: e };
  if (c.jointe) s.jointes = [PREFIXE_IMAGES + "ma-photo.png"];
  const phrase = typeof c.chat === "function" ? c.chat(e, inv) : c.chat;
  let r = await s.dire(phrase);
  // Question de sécurité légitime (« cette page est reliée depuis… ») : la personne confirme, comme avec le bouton de l'atelier
  if (c.confirmer && r.kind === "clarification") r = await s.dire(phrase, { confirmeLiens: true });
  if (r.kind !== "execute") { console.log(`✗ ${c.nom} : le chat n'a pas exécuté « ${phrase} » (${r.kind} ${String(r.question ?? r.erreur ?? r.reponse ?? "").slice(0, 140)})`); ko++; ecarts.push(c.nom); continue; }
  const ctx = { inv, site: { nom: spec.nom, metier: spec.site?.metier, coordonnees: c.co ?? {} }, pages: (spec.site.pages ?? []).map((p) => ({ slug: p.slug, titre: p.titre })) };
  let ops; try { ops = c.manuel(e, r.ops ?? [], inv, spec, ctx); } catch (x) { ops = null; console.log("   (geste :", x.message, ")"); }
  if (!ops?.length || ops.some((o) => !o)) { console.log(`✗ ${c.nom} : geste manuel non traduit`); ko++; ecarts.push(c.nom); continue; }
  let m; try { m = executer(spec, ops).spec; } catch (x) { console.log(`✗ ${c.nom} : geste manuel refusé (${x.message})`); ko++; ecarts.push(c.nom); continue; }
  const pareil = site(m) === site(s.spec);
  console.log(`${pareil ? "✓" : "✗"} ${c.nom}${c.ui ? "" : " (traduction prête, pas encore de bouton)"} : « ${phrase} »${pareil ? "" : `\n   chat   : ${JSON.stringify(r.ops).slice(0, 400)}\n   manuel : ${JSON.stringify(ops).slice(0, 400)}`}`);
  if (!pareil) { ko++; ecarts.push(c.nom); }
}

// Parité de capacité : Mingoo ne doit pas devenir plus puissant que l'édition manuelle du Studio.
const sansUI = CAS.filter((x) => x.ui !== true);
const ok = (v, m, d) => { console.log(`${v ? "✓" : "✗"} ${m}${v ? "" : " : " + d}`); if (!v) ko++; };
ok(sansUI.length === 0, "toutes les capacités Web Design de Mingoo ont un équivalent manuel dans le Studio", sansUI.map((x) => x.nom).join(", "));
await banc.fermer();
console.log(`\nPARITÉ : ${n - ko}/${n} opérations identiques entre le chat et le geste manuel${ecarts.length ? ` — écarts : ${ecarts.join(", ")}` : ""}`);
process.exit(ko ? 1 : 0);
