// Après une modification demandée par le membre : ce que l'IA a changé redevient un SaaS complet, puis ce qui a VRAIMENT changé est écrit (24 déc. 2026).
// Avant : un champ ou une page ajoutés n'entraient ni dans les règles, ni dans les liens privés, ni dans les parcours du robot ; et l'IA annonçait un logo que l'écran ne montrait pas.
// Aucune IA, aucun coût. Le même assemblage que la construction, sans retoucher l'allure choisie.
import { composerEcran } from "./accueil-metier.mjs"; import { contratParcours, retirerPromesses } from "./parcours.mjs"; import { preparer } from "./metier.mjs"; import { usages } from "./couverture.mjs"; import { liensVrais } from "./liens-vrais.mjs";
const liste = (x) => Array.isArray(x) ? x : [], egal = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const compose = (code) => /composé[e]? par Bingoo/.test(code ?? "");
/** Les règles déjà posées, redites sous la forme que la conception emploie. Un état ajouté libère l'ordre des étapes : il n'aurait aucune suite. */
export function conceptionDe(spec) {
  const m = spec?.metier, etats = (n, champ) => liste(liste(spec?.collections).find((c) => c.nom === n)?.champs).find((f) => f.nom === champ)?.valeurs ?? [];
  return { regles: m?.exigences?.length ? m.exigences.filter((x) => x.exige.length || x.enfants || x.existe).map((x) => ({ texte: `${x.col} ${x.vaut.join()}`, donnee: x.col, quand: { champ: x.champ, vaut: x.vaut }, exige: x.exige, ...(x.enfants || x.existe ? { enfants: { donnee: (x.enfants ?? x.existe).col, champ: x.enfants?.champ, vaut: x.enfants?.vaut } } : {}) })) : m?.regles ?? [],
    transitions: Object.entries(m?.cycles ?? {}).filter(([n, c]) => c.strict && ![m.familles?.devis?.col, m.familles?.factures?.col].includes(n) && etats(n, c.champ).every((v) => v in c.suites)).flatMap(([collection, c]) => Object.entries(c.suites).flatMap(([de, xs]) => xs.map((vers) => ({ collection, de, vers })))) };
}
/** Le SaaS modifié, remis d'aplomb : structure, règles, clés, écrans composés, parcours et promesses. Les SaaS d'avant les règles métier ne bougent pas. */
export function consolider(spec, avant = null) {
  if (!(Number(spec?.metier?.version) >= 3)) return { spec, ajouts: [], retires: [] };
  // Une liste que la modification a créée et que rien n'emploie (l'IA a changé d'avis en route) ne reste pas : personne ne pourrait la remplir ni la lire
  if (avant) { const lue = (n) => liste(spec.ecrans).some((e) => liste(e.lecture).includes(n) || e.ecriture === n || liste(e.aussi).includes(n) || new RegExp(`["'\\s]${n}["'\\s]`).test(e.code ?? "")) || liste(spec.automatisations).some((a) => a.collection === n || liste(a.alors).some((x) => x.collection === n)) || Object.values(spec.qualite?.roles ?? {}).some((r) => [...liste(r.gere), ...liste(r.suit)].includes(n));
    const vaines = liste(spec.collections).filter((c) => !liste(avant.collections).some((x) => x.nom === c.nom) && !lue(c.nom)).map((c) => c.nom); if (vaines.length) spec = { ...spec, collections: spec.collections.filter((c) => !vaines.includes(c.nom)) }; }
  const p = preparer(spec, conceptionDe(spec), { garder: !!avant }), s = { ...p.spec, art: spec.art, page: spec.page }; for (const k of ["mois", "relance_due", "accord_requis", "regles", "regles_libres"]) if (spec.metier[k]) s.metier[k] = spec.metier[k]; else delete s.metier[k];
  s.ecrans = liste(s.ecrans).map((e) => { if (e.code && !compose(e.code)) return e; const code = composerEcran(s, e, s.qualite?.roles?.[e.id]); return code ? { ...e, code, ok: true } : e.code ? e : { ...e, code: undefined }; }).filter((e) => e.code);
  // Un onglet de secours posé avant que l'écran sache faire la même chose ne reste pas à côté : il doublait « Devis » et « Factures »
  if (s.complements) { s.complements = Object.fromEntries(Object.entries(s.complements).map(([id, L]) => { const u = usages(s.ecrans.find((e) => e.id === id)?.code); return [id, liste(L).filter((x) => s.collections.some((c) => c.nom === x.col) && !u.cree.has(x.col) && !u.modifie.has(x.col))]; }).filter(([, L]) => L.length)); if (!Object.keys(s.complements).length) delete s.complements; }
  if (s.automatisations) s.automatisations = s.automatisations.map((a) => ({ ...a, alors: liste(a.alors).map((x) => x.type === "email" ? { ...x, texte: liensVrais(x.texte) } : x) }));
  const contrat = contratParcours(s, s.qualite ?? {}), t = retirerPromesses(s, contrat); return { spec: { ...t.spec, parcours: contrat }, ajouts: p.ajouts, retires: t.retires };
}
/** Un écran du moteur ne se réécrit pas : on garde ses composants et on ajoute autour. Rend les composants que la nouvelle version aurait perdus. */
export function composantsPerdus(avant, apres) { if (!compose(avant)) return []; const de = (c) => [...new Set([...String(c ?? "").matchAll(/<\$\{([A-Z]\w+)\}/g)].map((m) => m[1]))].filter((n) => !["Onglets", "Entete", "Fragment"].includes(n)); const neufs = new Set(de(apres)); return de(avant).filter((n) => !neufs.has(n)); }
/** Ce qui a changé, constaté en comparant les deux versions, en phrases que le membre comprend. */
export function constat(avant, apres) {
  const dit = [], C = (s, n) => liste(s?.collections).find((c) => c.nom === n), nomC = (c) => `« ${c.label ?? c.nom} »`, joli = (n, l) => l ? l.replace(/^./, (m) => m.toUpperCase()) : String(n).replace(/_(id|nom)$/, "").replace(/^nb_/, "nombre d'").replace(/_/g, " ").replace(/nombre d'(?![aeiouyhé])/, "nombre de ").replace(/^./, (m) => m.toUpperCase()), auto = new Set(Object.values(apres?.metier?.familles ?? {}).flatMap((f) => [f.reponse?.col, f.validation?.col, f.mouvements?.col]).filter(Boolean));
  if (avant.nom !== apres.nom) dit.push(`Le nom devient « ${apres.nom} ».`);
  if (!egal(avant.design?.couleurs?.primary ?? avant.couleur, apres.design?.couleurs?.primary ?? apres.couleur)) dit.push("La couleur principale a changé partout, dans l'application et sur la page de vente.");
  if (!egal([avant.signe, avant.embleme, avant.logo], [apres.signe, apres.embleme, apres.logo])) dit.push("Le logo a changé.");
  const hero = (s) => liste(s?.page?.sections)[0]?.titre ?? s?.slogan; if (!egal(hero(avant), hero(apres))) dit.push(`L'accroche de la page de vente est maintenant « ${hero(apres)} ».`); else if (!egal(avant.page, apres.page) || !egal(avant.atouts, apres.atouts) || !egal(avant.faq, apres.faq)) dit.push("Des textes de la page de vente ont changé.");
  if (!egal(avant.formules, apres.formules)) dit.push("Les formules ont changé : relis tes prix.");
  for (const c of liste(apres.collections)) { const a = C(avant, c.nom); if (!a) { if (!auto.has(c.nom)) dit.push(`Nouvelle liste ${nomC(c)}.`); continue; } const neufs = liste(c.champs).filter((f) => !liste(a.champs).some((x) => x.nom === f.nom) && !/^(jeton|espace_actif|lignes|historique)$|_le$|_id$/.test(f.nom)); if (neufs.length) dit.push(`${neufs.length > 1 ? "Champs ajoutés" : "Champ ajouté"} dans ${nomC(c)} : ${neufs.map((f) => joli(f.nom, f.label)).join(", ")}.`); }
  for (const e of liste(apres.ecrans)) { const a = liste(avant.ecrans).find((x) => x.id === e.id); if (!a) dit.push(e.public ? `Nouvelle page pour tes clients : « ${e.titre} ».` : `Nouvel écran « ${e.titre} ».`); else if (a.titre !== e.titre) dit.push(`L'écran « ${a.titre} » s'appelle maintenant « ${e.titre} ».`); else if (!egal(a.code, e.code)) dit.push(`L'écran « ${e.titre} » a changé.`); }
  for (const a of liste(avant.ecrans)) if (!liste(apres.ecrans).some((e) => e.id === a.id)) dit.push(`L'écran « ${a.titre} » a été retiré.`);
  if (!egal(liste(avant.ecrans).filter((e) => liste(apres.ecrans).some((x) => x.id === e.id)).map((e) => e.id), liste(apres.ecrans).filter((e) => liste(avant.ecrans).some((x) => x.id === e.id)).map((e) => e.id))) dit.push("L'ordre des écrans a changé.");
  for (const a of liste(apres.automatisations)) { const v = liste(avant.automatisations).find((x) => x.nom === a.nom); if (egal(v, a)) continue; const m = liste(a.alors).find((x) => x.type === "email"), l = C(apres, a.collection); dit.push(`${v ? "Automatisation modifiée" : "Automatisation active"} : ${a.nom}${m ? ` (e-mail ${m.a ? "à ton client" : "pour toi"}${m.apres_jours ? `, ${m.apres_jours} jours après` : ""}${m.a && m.apres_jours && a.si ? ", seulement si rien n'a changé entre-temps" : ""})` : l ? ` dans ${nomC(l)}` : ""}.`); }
  for (const a of liste(avant.automatisations)) if (!liste(apres.automatisations).some((x) => x.nom === a.nom)) dit.push(`Automatisation retirée : ${a.nom}.`);
  return dit;
}
/** Ce qu'une modification n'a pas le droit de perdre : une liste, un champ, une page ou un écran que personne n'a demandé de retirer. */
export function pertes(avant, apres, demande = "") {
  const retire = /retir|supprim|enl[eè]v|efface|sans l|plus besoin/i.test(demande), dit = []; const range = new Set(liste(avant.collections).filter((c) => /^(ligne|poste|prestation|article)s?_/.test(c.nom) || (/^relances?(_|$)/.test(c.nom) && liste(apres.automatisations).some((a) => a.id === "relancedevis"))).map((c) => c.nom));
  for (const c of liste(avant.collections)) { const b = liste(apres.collections).find((x) => x.nom === c.nom); if (!b) { if (!range.has(c.nom)) dit.push(`la liste « ${c.label ?? c.nom} »`); continue; } for (const f of liste(c.champs)) if (!liste(b.champs).some((x) => x.nom === f.nom) && !/^(jeton|token|espace_actif)/.test(f.nom)) dit.push(`le champ « ${f.nom} » de « ${c.label ?? c.nom} »`); }
  if (!retire) for (const e of liste(avant.ecrans)) if (!liste(apres.ecrans).some((x) => x.id === e.id || (e.public && x.public && liste(e.lecture).length && liste(e.lecture).every((n) => liste(x.lecture).includes(n)) && [e.ecriture, ...liste(e.aussi)].filter(Boolean).every((n) => [x.ecriture, ...liste(x.aussi)].includes(n) || liste(e.lecture).includes(n))))) dit.push(`l'écran « ${e.titre} »`); // réunie dans une page qui montre et reçoit tout ce qu'elle faisait : rien n'est perdu
  for (const k of Object.keys(avant.metier?.familles ?? {})) if (!apres.metier?.familles?.[k] && !(k === "contenus" && apres.metier?.familles?.affaires)) dit.push(`les règles de « ${avant.metier.familles[k].label} »`);
  return dit;
}
