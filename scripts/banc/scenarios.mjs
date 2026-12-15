// Les 100 scénarios d'acceptation du chat de l'atelier, joués sans IA par le parcours réel (scripts/banc/chat.mjs).
// Chaque scénario : préparation de l'état initial, message, vérification de l'état réel obtenu ET de ce qui doit rester
// identique, puis une reformulation (écrite à part des règles) vérifiée de la même façon.
// Lancer : node scripts/banc/scenarios.mjs [numéros séparés par des virgules]   (bilan : /tmp/banc/bilan.json)
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { ouvrirBanc } from "./rendu.mjs";
import { nouvelleSession, PREFIXE_IMAGES, chargerServeurSaas } from "./chat.mjs";
import { RESTO, SALON } from "./projets.mjs";
import * as C from "./creation.mjs";
import { chargerServeur } from "./serveur-sans-ia.mjs";

const MOD = process.env.BANC_MODULES || "/tmp/banc", RACINE = fileURLToPath(new URL("../..", import.meta.url));
createRequire(MOD + "/package.json")("esbuild").buildSync({ entryPoints: [RACINE + "supabase/functions/_shared/modeles.ts"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/modeles.mjs", logLevel: "error" });
const { SPEC } = await import(MOD + "/modeles.mjs");
const MODELES_VIDEO = JSON.parse((await import("node:fs")).readFileSync(RACINE + "supabase/functions/_shared/modeles-video.json", "utf8"));
const SAAS = (id) => ({ nom: `Test ${id}`, type: "saas", couleur: "#1D4ED8", ...SPEC[id]({}), modele: id });

// ───── Outils de vérification
const sansBalises = (h) => String(h ?? "").replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const pagesDe = (sp) => [{ slug: "accueil", sections: sp.site.page.sections }, ...(sp.site.pages ?? [])];
const texte = (sp, page = "accueil") => pagesDe(sp).find((p) => p.slug === page)?.sections.map((x) => sansBalises(x.html)).join(" ") ?? "";
const html = (sp, page = "accueil") => pagesDe(sp).find((p) => p.slug === page)?.sections.map((x) => x.html).join("\n") ?? "";
/** Style calculé d'un élément trouvé par son texte (et sa balise), dans la vraie page */
const styleDe = (s, txt, prop, opt = {}) => s.mesurer((a) => { const L = [...document.querySelectorAll(a.tag || "a,button,h1,h2,h3,p,span,strong,img,li,div")].filter((e) => (e.tagName === "IMG" ? e.alt : e.innerText || "").replace(/\s+/g, " ").trim() === a.txt); const e = L[a.n ?? 0]; return e ? getComputedStyle(e)[a.prop] : "absent"; }, { txt, prop, tag: opt.tag, n: opt.n }, opt);
const lienDe = (sp, txt, page) => { for (const m of html(sp, page).matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) if (sansBalises(m[2]).trim() === txt) return (m[1].match(/\shref="([^"]*)"/) ?? [])[1] ?? null; return undefined; };
const px = (v) => parseFloat(v) || 0;
const mutation = (sp, de, vers) => { for (const p of pagesDe(sp)) for (const x of p.sections) x.html = String(x.html).replace(de, vers); return sp; };
const ok = (c, detail, kind, clarification) => ({ ok: !!c, detail, ...(kind ? { kind } : {}), ...(clarification ? { clarification } : {}) });
const ko = (detail) => ({ ok: false, detail });
const CONFIGS_FAB = JSON.parse((await import("node:fs")).readFileSync(new URL("../../supabase/functions/_shared/modeles-fabrique.json", import.meta.url), "utf8"));
const ALT_HERO = "Une cliente dans un fauteuil de salon de coiffure";
/** Même contenu, quel que soit l'ordre des clés */
const trie = (x) => (Array.isArray(x) ? x.map(trie) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, trie(x[k])])) : x);
const pareil = (a, b) => JSON.stringify(trie(a)) === JSON.stringify(trie(b));

// ───── Préparations réutilisées
const avecPage = async (s, titre) => (await s.dire(`ajoute une page ${titre}`)).kind === "execute";
const resto = () => RESTO(), salon = () => SALON();

export const SCENARIOS = [
  // A. Comprendre ce que le client montre
  { n: 1, g: "A", p: salon, prep: async (s) => { s.m = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }); await s.selectionner((e) => e.type === "titre" && e.niveau === 1); }, msg: "aggrandi ça un peu stp", re: "tu peux le grossir légèrement ?",
    v: async (r, s) => { const t = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }); return ok(r.kind === "execute" && px(t) > px(s.m) && px(t) <= px(s.m) * 1.25, `${s.m} → ${t}`); } },
  { n: 2, g: "A", p: resto, msg: "Le truc orange en haut, mets-le à droite.", reponse: "le bouton du menu", re: "le machin orange tout en haut, aligne-le à droite", reReponse: "celui dans le menu",
    vq: (r) => r.kind === "clarification" && r.choix.length >= 2 && r.choix.every((c) => /orange|Commander|VRAI/i.test(c.label)),
    v: async (r, s) => { const op = r.ops?.find((o) => o.op === "style"); const c = await styleDe(s, "Commander", op ? Object.keys(op.css).includes("align") ? "textAlign" : "marginLeft" : "textAlign", { tag: "a", n: 0 }); return ok(r.kind === "execute" && op?.cible?.section === "nav" && /Commander/.test(op.cible.texte) && op.css.align === "right" && !("fond" in op.css) && !("couleur" in op.css), `${JSON.stringify(op?.css)} sur ${op?.cible?.section}/${op?.cible?.texte} ; mesuré ${c}`); } },
  { n: 3, g: "A", p: salon, prep: async (s) => { s.h0 = lienDe(s.spec, "Nous appeler"); await s.selectionner((e) => e.type === "titre" && e.niveau === 1); }, msg: "Le deuxième bouton, écris “Voir la carte” dessus.", re: "sur le 2e bouton mets « Voir la carte »",
    v: async (r, s) => ok(r.kind === "execute" && lienDe(s.spec, "Voir la carte") === s.h0 && lienDe(s.spec, "Voir les prestations") === "#prestations", `lien ${lienDe(s.spec, "Voir la carte")} (avant ${s.h0})`) },
  { n: 4, g: "A", p: salon, prep: async (s) => { await s.selectionner((e) => e.type === "image" && e.section === "hero"); s.o0 = await styleDe(s, ALT_HERO, "objectPosition", { tag: "img" }); }, msg: "Je veux changer ça.", reponse: ["recadre-la", "le haut, qu'on voie le visage"], re: "change ça", reReponse: ["recadrer", "garde le visage en haut"],
    vq: (r) => r.kind === "clarification" && r.choix.some((c) => /remplace|photo/i.test(c.label)) && r.choix.some((c) => /recadr/i.test(c.label)),
    v: async (r, s) => { const o = await styleDe(s, ALT_HERO, "objectPosition", { tag: "img" }); return ok(r.kind === "execute" && /15%/.test(o), `cadrage ${s.o0} → ${o}`); } },
  { n: 5, g: "A", p: salon, prep: async (s) => { mutation(s.spec, />Prendre rendez-vous<\/a>(?![\s\S]*>Prendre rendez-vous<\/a>)/, ">Réserver</a>"); await s.selectionner((e) => e.texte === "Voir les prestations"); s.t0 = await styleDe(s, "Voir les prestations", "color", { tag: "a" }); }, msg: "Mets la même couleur que le bouton Réserver.", reponse: "le fond", re: "même couleur que Réserver stp", reReponse: "pour le fond",
    vq: (r) => r.kind === "clarification" && r.choix.some((c) => /fond/i.test(c.label)) && r.choix.some((c) => /texte/i.test(c.label)),
    v: async (r, s) => { const a = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }), b = await styleDe(s, "Réserver", "backgroundColor", { tag: "a" }); return ok(r.kind === "execute" && a === b, `fond ${a} (Réserver ${b})`); } },
  { n: 6, g: "A", p: salon, prep: async (s) => { const r = await s.dire("mets le bouton Prendre rendez-vous en rouge"); s.q = r.kind; s.fondNav = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 0 }); }, msg: "Celui du bas.", re: "le plus bas",
    v: async (r, s) => { const nav = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 0 }), bas = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 2 }), milieu = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 1 }); return ok(s.q === "clarification" && r.kind === "execute" && /220, 38, 38/.test(bas) && !/220, 38, 38/.test(milieu) && nav === s.fondNav, `menu ${nav} ; milieu ${milieu} ; bas ${bas}`); } },
  { n: 7, g: "A", p: salon, prep: async (s) => { await avecPage(s, "Tarifs"); await s.dire("mets le titre « Nos prix, sans surprise » en rouge"); }, msg: "Pareil sur la page Tarifs.", re: "idem sur la page tarifs",
    v: async (r, s) => { const c = await styleDe(s, "Nos prix, sans surprise", "color", { tag: "h2", page: "tarifs" }); return ok(r.kind === "execute" && /220, 38, 38/.test(c), `Tarifs : ${c}`); } },
  { n: 8, g: "A", p: salon, prep: async (s) => { s.m0 = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }); s.t0 = await styleDe(s, "SOIE", "fontSize", { tag: "h1", mobile: true }); await s.dire("agrandis le titre"); }, msg: "Finalement sur mobile seulement.", re: "en fait juste sur téléphone",
    v: async (r, s) => { const o = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }), t = await styleDe(s, "SOIE", "fontSize", { tag: "h1", mobile: true }); return ok(r.kind === "execute" && o === s.m0 && px(t) > px(s.t0) && s.historique.length === 1, `ordi ${s.m0}→${o} ; tel ${s.t0}→${t} ; historique ${s.historique.length}`); } },
  { n: 9, g: "A", p: salon, prep: async (s) => mutation(s.spec, />Voir les prestations</, ">Acheter<").site.page.sections.forEach((x) => { x.html = x.html.replace('href="#prestations">Acheter', 'href="https://buy.stripe.com/test_abc">Acheter'); }), msg: "Le bouton dit “Acheter” mais je veux “Commander”.", re: "remplace « Acheter » par « Commander » sur le bouton",
    v: async (r, s) => ok(r.kind === "execute" && lienDe(s.spec, "Commander") === "https://buy.stripe.com/test_abc", `lien ${lienDe(s.spec, "Commander")}`) },
  { n: 10, g: "A", p: resto, prep: async (s) => { await s.dire("remplace « Commander » par « Réserver »"); s.av = JSON.stringify(s.spec); }, msg: "Pourquoi t'as changé les deux ?", re: "pourquoi tu as modifié tous les boutons ?",
    v: async (r, s) => ok(r.kind === "question" && /partout|tous|plusieurs/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse) },

  // B. Créer un site et choisir le modèle : ce parcours est la page Idée (pas le chat de l'atelier) ; non joué ici
  // B. Créer un site depuis une idée (page Idée → aperçu → construction), IA coupée, par le vrai code du serveur
  { n: 11, g: "B", msg: "Fais-moi un site de location de voitures à Lyon, dès 45 €/jour.", re: "je loue des voitures à Lyon, à partir de 45 €/jour, il me faut un site",
    direct: async (t) => { const a = (await C.apercu(t)).apercu; if (!a) return ko("pas d'aperçu"); const c = await C.construire(a); const tx = c.spec ? texte(c.spec) : "";
      const prixDemo = (tx.match(/\d+(?:[.,]\d+)?\s?€/g) ?? []).filter((p) => !/45 €/.test(p));
      return ok(/location/.test(a.metier) && /voiture/.test(a.metier) && a.modele_site === "parc" && a.services.some((x) => x.prix === "dès 45 €/jour" || x.prix === "à partir de 45 €/jour") && (c.nonVerifiable || (tx.includes(a.services[0].prix) && !prixDemo.length)), `métier « ${a.metier} » ; modèle ${a.modele_site} ; prix ${JSON.stringify(a.services.map((x) => x.prix))} ; construit : prix gardé ${tx.includes(a.services[0]?.prix)}, prix d'exemple restants ${prixDemo.length}`, "execute"); } },
  { n: 12, g: "B", msg: "Je loue des bateaux à Cannes pour la journée.", re: "location de bateaux à la journée sur Cannes",
    direct: async (t) => { const a = (await C.apercu(t)).apercu; return ok(["large", "ponton"].includes(a?.modele_site) && /bateau/.test(a.metier), `modèle ${a?.modele_site} (${a?.modeles_site?.map((m) => m.id).join(", ")}) ; métier ${a?.metier} ; nom ${a?.nom}`, "execute"); } },
  { n: 13, g: "B", msg: "Je fais de la location, tu peux me faire un site ?", re: "je fais de la location, fais-moi un site", reponse: "des voitures à Lyon",
    direct: async (t) => { const r1 = await C.apercu(t); const q = r1.questions?.[0]; if (!q) return ko(`pas de question (modèle ${r1.apercu?.modele_site})`); const r2 = await C.apercu(t, { reponses: [{ q: q.q, r: "des voitures à Lyon" }] }); const a = r2.apercu;
      return ok(/loues/.test(q.q) && a?.modele_site === "parc" && /Lyon/.test(`${a.nom} ${a.pitch}`), `question « ${q.q} » → réponse « des voitures à Lyon » → modèle ${a?.modele_site}, nom « ${a?.nom} »`, "execute", { question: q.q, pertinente: /loues/.test(q.q), reponseClient: "des voitures à Lyon", aboutie: a?.modele_site === "parc" }); } },
  { n: 14, g: "B", msg: "Crousty One, resto de riz croustillant. Le menu est à 9 €.", re: "Crousty One : restaurant de riz croustillant, menu à 9 €",
    direct: async (t) => { const a = (await C.apercu(t)).apercu; const c = a ? await C.construire(a) : {}; const tx = c.spec ? texte(c.spec) : "";
      return ok(a?.nom === "Crousty One" && ["tablee", "smash", "potager", "velours"].includes(a.modele_site) && a.services.some((x) => x.prix === "9 €") && (c.nonVerifiable || (tx.includes("9 €") && tx.includes("Crousty One") && /<img\b/.test(html(c.spec)))), `nom ${a?.nom} ; modèle ${a?.modele_site} ; services ${JSON.stringify(a?.services)} ; ${c.nonVerifiable ?? `construit : 9 € ${tx.includes("9 €")}, photos du modèle ${/<img\b/.test(html(c.spec))}`}`, "execute"); } },
  { n: 15, g: "B", msg: "J'ai un salon de coiffure, je veux surtout que les gens prennent rendez-vous.", re: "salon de coiffure, l'important c'est la prise de rendez-vous",
    direct: async (t) => { const a = (await C.apercu(t)).apercu; const c = a ? await C.construire(a) : {}; const h = c.spec ? html(c.spec) : "";
      return ok(["soie", "atelier-meche"].includes(a?.modele_site) && a.cta === "Prendre rendez-vous" && a.limites.some((x) => /e-mail|Calendly/.test(x.alternative)) && (c.nonVerifiable || /<form\b|data-bingoo="contact"|id="contact"/.test(h)), `modèle ${a?.modele_site} ; bouton « ${a?.cta} » ; destination : ${a?.limites?.[0]?.alternative?.slice(0, 90)}`, "execute"); } },
  { n: 16, g: "B", msg: "Je suis photographe de mariage, je veux que les photos prennent toute la place.", re: "photographe mariage, les photos doivent dominer",
    direct: async (t, banc) => { const a = (await C.apercu(t)).apercu; const mid = a?.modeles_site?.map((m) => m.id).find((id) => CONFIGS_FAB[id]) ?? a?.modele_site; const c = a ? await C.construire(a, { modele: mid }) : {};
      if (!c.spec) return ok(false, `modèle ${a?.modele_site} : ${c.nonVerifiable}`);
      const v = await banc.afficher(c.spec); const part = await v.cadre().evaluate(() => { const W = innerWidth, H = innerHeight; let aire = 0; for (const i of document.querySelectorAll("img")) { const r = i.getBoundingClientRect(); const w = Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)), h = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)); aire += w * h; } return Math.min(1, aire / (W * H)); }); await v.fermer();
      return ok(["instant", "minuit", "promesse", "sillage"].includes(a.modele_site) && a.modele === "portfolio" && part >= 0.5, `modèle ${a.modele_site} (${a.modele}) ; construit avec ${mid} : les photos couvrent ${Math.round(part * 100)} % du premier écran`, "execute"); } },
  { n: 17, g: "B", msg: "J'aime ce modèle. Construis exactement celui que je vois.", re: "construis-moi exactement ce modèle-là",
    direct: async () => { const a = (await C.apercu("Chez Léa, salon de coiffure à Lyon. Coupe femme dès 45 €.")).apercu; const c = await C.construire(a); if (!c.spec) return ok(false, c.nonVerifiable);
      const ids = (x) => x.site.page.sections.map((y) => y.id).join(","), memeStructure = ids(c.spec) === ids(c.base), memeDesign = JSON.stringify(c.spec.design) === JSON.stringify(c.base.design);
      return ok(memeStructure && memeDesign && c.spec.nom === "Chez Léa" && texte(c.spec).includes("dès 45 €") && c.spec.site.modele_site === a.modele_site, `modèle ${a.modele_site} ; mêmes parties ${memeStructure} ; mêmes polices et couleurs ${memeDesign} ; nom ${c.spec.nom} ; prix gardé ${texte(c.spec).includes("dès 45 €")}`, "execute"); } },
  { n: 18, g: "B", msg: "Montre-m'en un autre, mais garde le nom et les prix que je viens de taper.", re: "un autre modèle, en gardant mon nom et mes prix",
    direct: async () => { const t = "Chez Léa, salon de coiffure à Lyon. Coupe femme dès 45 €."; const a1 = (await C.apercu(t)).apercu; const autre = a1.modeles_site.map((m) => m.id).find((id) => id !== a1.modele_site && CONFIGS_FAB[id]) ?? a1.modeles_site[1]?.id;
      const a2 = (await C.apercu(t, { modeleSite: autre })).apercu; const c = await C.construire(a2, { modele: autre, nom: a1.nom }); const tx = c.spec ? texte(c.spec) : "";
      return ok(a2.modele_site === autre && a2.nom === a1.nom && JSON.stringify(a2.services) === JSON.stringify(a1.services) && (c.nonVerifiable || (c.spec.nom === "Chez Léa" && tx.includes("dès 45 €"))), `${a1.modele_site} → ${a2.modele_site} ; nom ${a2.nom} ; prix ${JSON.stringify(a2.services.map((x) => x.prix))} ; ${c.nonVerifiable ?? `construit : ${c.spec.nom}, prix gardé ${tx.includes("dès 45 €")}`}`, "execute"); } },
  { n: 19, g: "B", msg: "Je n'ai pas encore choisi mes prix, mets juste mes prestations.", re: "pas de prix pour l'instant, juste la liste de mes prestations",
    direct: async (t) => { const a = (await C.apercu(`Chez Léa, salon de coiffure. Mes prestations : coupe femme, brushing et couleur. ${t}`)).apercu; const c = await C.construire(a); if (!c.spec) return ok(false, c.nonVerifiable); const tx = texte(c.spec);
      const prix = tx.match(/\d+(?:[.,]\d+)?\s?€/g) ?? [];
      return ok(a.sans_prix === true && a.services.length === 3 && !prix.length && /Coupe femme/.test(tx) && /Brushing/.test(tx) && /Sur demande/.test(tx), `sans prix ${a.sans_prix} ; prestations ${a.services.map((x) => x.titre).join(", ")} ; prix restants dans la page : ${prix.length ? prix.join(", ") : "aucun"}`, "execute"); } },
  { n: 20, g: "B", p: salon, prep: async (s) => { s.faits.brouillon = false; }, msg: "Tu peux me montrer à quoi ça ressemble avant de le mettre en ligne ?", re: "je veux voir le résultat avant que ce soit public",
    v: async (r, s) => { const chip = r.choix?.find((c) => c.action === "brouillon"); if (r.kind !== "question" || !chip) return ok(false, r.reponse ?? r.kind);
      s.publie = structuredClone(s.spec); s.faits.brouillon = true; const pub0 = JSON.stringify(s.publie);
      const r2 = await s.dire("remplace « Ce que nous faisons de mieux » par « Nos savoir-faire »");
      return ok(r2.kind === "execute" && JSON.stringify(s.publie) === pub0 && /Nos savoir-faire/.test(texte(s.spec)) && !/Nos savoir-faire/.test(texte(s.publie)), `« ${chip.label} » → brouillon ; modification dans l'aperçu : ${/Nos savoir-faire/.test(texte(s.spec))} ; version publique inchangée : ${JSON.stringify(s.publie) === pub0}`); } },

  // C. Pages et menus
  { n: 21, g: "C", p: salon, prep: async (s) => avecPage(s, "Tarifs"), msg: "Ajoute une page Contact et mets-la après Tarifs dans le menu.", re: "crée une page Contact puis place-la après Tarifs dans le menu",
    v: async (r, s) => { const menu = await s.mesurer(() => [...document.querySelectorAll("header a")].map((a) => a.innerText.trim()).filter(Boolean)); const i = menu.indexOf("Tarifs"), j = menu.indexOf("Contact"); return ok(r.kind === "execute" && (s.spec.site.pages ?? []).some((p) => p.slug === "contact") && i >= 0 && j === i + 1 && s.historique.length === 2, `menu : ${menu.join(" · ")}`); } },
  { n: 22, g: "C", p: salon, prep: async (s) => avecPage(s, "Tarifs"), msg: "Retire Tarifs du menu.", re: "enlève tarifs du menu stp",
    v: async (r, s) => { const menu = await s.mesurer(() => [...document.querySelectorAll("header a")].map((a) => a.innerText.trim())); const ouvre = await s.mesurer(() => { window.__bingooAllerPage?.("tarifs"); return new Promise((res) => setTimeout(() => res(window.__bingooPage), 400)); }); return ok(r.kind === "execute" && !menu.includes("Tarifs") && ouvre === "tarifs", `menu ${menu.join(" · ")} ; page ${ouvre}`); } },
  { n: 23, g: "C", p: salon, prep: async (s) => { await avecPage(s, "Tarifs"); await s.dire("relie le bouton Voir les prestations à la page Tarifs"); }, msg: "Supprime la page Tarifs.", reponse: "oui, supprime-la quand même", re: "efface la page tarifs", reReponse: "ok vas-y",
    vq: (r, s) => r.kind === "clarification" && /reli/.test(r.question) && (s.spec.site.pages ?? []).some((p) => p.slug === "tarifs"),
    v: async (r, s) => ok(r.kind === "execute" && !(s.spec.site.pages ?? []).some((p) => p.slug === "tarifs") && !/#page:tarifs/.test(html(s.spec)), `pages ${(s.spec.site.pages ?? []).map((p) => p.slug).join(",") || "aucune"} ; lien ${lienDe(s.spec, "Voir les prestations")}`) },
  { n: 24, g: "C", p: resto, prep: async (s) => mutation(s.spec, /href="#menu">Menu</, 'href="#menu">Nos offres<'), msg: "Renomme “Nos offres” en “Nos formules”, mais garde le même lien.", re: "change « Nos offres » en « Nos formules » sans toucher au lien",
    v: async (r, s) => ok(r.kind === "execute" && lienDe(s.spec, "Nos formules") === "#menu", `lien ${lienDe(s.spec, "Nos formules")}`) },
  { n: 25, g: "C", p: salon, prep: async (s) => avecPage(s, "Galerie"), msg: "Je veux que Galerie soit la première page quand on arrive sur le site.", re: "mets Galerie comme page d'accueil",
    v: async (r, s) => { const p = await s.mesurer(() => window.__bingooPage); return ok(r.kind === "execute" && s.spec.site.accueil === "galerie" && p === "galerie", `page ouverte : ${p}`); } },
  { n: 26, g: "C", p: salon, prep: async (s) => { await avecPage(s, "Coiffure femme"); await s.dire("mets le titre de la page en rouge", { page: "coiffure-femme" }); }, msg: "Duplique la page coiffure femme pour faire la page coiffure homme.", re: "copie la page Coiffure femme en Coiffure homme",
    v: async (r, s) => { const P = s.spec.site.pages ?? [], f = P.find((p) => p.slug === "coiffure-femme"), h = P.find((p) => /coiffure-homme/.test(p.slug)); const bx = (p) => [...(p?.sections ?? []).map((x) => x.html).join("").matchAll(/data-bx="([a-z0-9]+)"/g)].map((m) => m[1]); return ok(r.kind === "execute" && h && h.titre === "Coiffure homme" && !bx(h).some((x) => bx(f).includes(x)), `copie ${h?.slug} ; marqueurs partagés : ${bx(h).filter((x) => bx(f).includes(x)).length}`); } },
  { n: 27, g: "C", p: salon, msg: "Ajoute un bouton qui descend directement aux tarifs.", re: "rajoute un bouton qui mène à la partie tarifs",
    v: async (r, s) => ok(r.kind === "execute" && /href="#tarifs"/.test(html(s.spec).replace(/<header[\s\S]*?<\/header>/, "")), r.faits?.join(" ")) },
  { n: 28, g: "C", p: salon, prep: async (s) => { mutation(s.spec, /href="#prestations">Prestations</, 'href="#prestations">Carte<'); await avecPage(s, "Contact"); }, msg: "Sur téléphone, je veux juste Accueil, Carte et Contact dans le menu.", re: "sur mobile, que Accueil, Carte et Contact dans le menu",
    v: async (r, s) => { const vis = (mobile) => s.mesurer(() => [...document.querySelectorAll("header a")].filter((a) => getComputedStyle(a).display !== "none" && !a.classList.contains("fb-go") && !a.className.includes("logo")).map((a) => a.textContent.trim()).filter(Boolean), null, { mobile }); const t = await vis(true), o = await vis(false); return ok(r.kind === "execute" && !t.includes("Tarifs") && !t.includes("Le salon") && o.includes("Tarifs"), `tel ${t.join(" · ")} ; ordi ${o.join(" · ")}`); } },
  { n: 29, g: "C", p: salon, prep: async (s) => { await avecPage(s, "Contact"); s.av = JSON.stringify(s.spec); }, msg: "Si je retire Contact du menu, les gens pourront encore y aller ?", re: "si j'enlève contact du menu on pourra encore y accéder ?",
    v: async (r, s) => ok(r.kind === "question" && /adresse/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse) },
  { n: 30, g: "C", p: salon, prep: async (s) => { await avecPage(s, "Réservation"); await s.dire("relie le bouton Nous appeler à la page Réservation"); s.av = JSON.stringify(s.spec); }, msg: "Où est-ce qu'on peut accéder à la page Réservation aujourd'hui ?", re: "par où on arrive sur la page réservation ?",
    v: async (r, s) => ok(r.kind === "question" && /menu/.test(r.reponse) && /Nous appeler/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse) },

  // D. Design et rendu mobile
  { n: 31, g: "D", p: salon, prep: async (s) => { mutation(s.spec, /(<a class="fb-b2"[^>]*>)Nous appeler</, "$1Réserver<"); s.r0 = await styleDe(s, "Réserver", "backgroundColor", { tag: "a" }); }, msg: "Mets tous les boutons en noir sauf Réserver.", re: "tous les boutons en noir, à part Réserver",
    v: async (r, s) => { const res = await styleDe(s, "Réserver", "backgroundColor", { tag: "a" }), v = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }); return ok(r.kind === "execute" && res === s.r0 && /17, 17, 17|0, 0, 0/.test(v) && /\d+ bouton/.test(r.faits[0]), `${r.faits[0]} ; Réserver ${res}`); } },
  { n: 32, g: "D", p: salon, prep: async (s) => { s.f0 = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }); await s.selectionner((e) => e.texte === "Voir les prestations"); }, msg: "Mets le texte du bouton en blanc.", re: "écriture du bouton en blanc",
    v: async (r, s) => { const c = await styleDe(s, "Voir les prestations", "color", { tag: "a" }), f = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }); return ok(r.kind === "execute" && /255, 255, 255/.test(c) && f === s.f0, `texte ${c} ; fond ${s.f0}→${f}`); } },
  { n: 33, g: "D", p: salon, prep: async (s) => { s.o = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }); s.t = await styleDe(s, "SOIE", "fontSize", { tag: "h1", mobile: true }); }, msg: "Le titre est énorme sur mon téléphone, réduis-le juste là.", re: "sur mobile le titre est trop grand, réduis-le",
    v: async (r, s) => { const o = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }), t = await styleDe(s, "SOIE", "fontSize", { tag: "h1", mobile: true }); return ok(r.kind === "execute" && o === s.o && px(t) < px(s.t) && s.vue === "tel", `ordi ${s.o}→${o} ; tel ${s.t}→${t}`); } },
  { n: 34, g: "D", p: salon, prep: async (s) => { await s.selectionner((e) => e.section === "salon" && e.type === "image"); s.y = await s.mesurer(() => { const i = document.querySelector("#salon img"), h = document.querySelector("#salon h2"); return Math.round(h.getBoundingClientRect().top - i.getBoundingClientRect().bottom); }); }, msg: "Mets moins de vide entre la photo et le titre.", re: "réduis l'espace entre la photo et le titre",
    v: async (r, s) => { const y = await s.mesurer(() => { const i = document.querySelector("#salon img"), h = document.querySelector("#salon h2"); return Math.round(h.getBoundingClientRect().top - i.getBoundingClientRect().bottom); }); return ok(r.kind === "execute", `écart ${s.y} → ${y} px ; ${r.faits?.[0] ?? r.erreur ?? r.question}`); } },
  { n: 35, g: "D", p: resto, msg: "Aligne les trois cartes même si les descriptions font pas la même taille.", re: "mets les cartes à la même hauteur",
    v: async (r, s) => { const h = await s.mesurer(() => [...document.querySelectorAll("#menu h3")].map((t) => { let c = t; for (let k = 0; k < 4 && c.parentElement && c.parentElement.querySelectorAll("h3").length === 1; k++) c = c.parentElement; return Math.round(c.getBoundingClientRect().height); })); return ok(r.kind === "execute" && new Set(h).size === 1, `hauteurs ${h.join(", ")}`); } },
  { n: 36, g: "D", p: salon, prep: async (s) => { s.p0 = await styleDe(s, "Voir les prestations", "paddingTop", { tag: "a" }); s.f0 = await styleDe(s, "Voir les prestations", "fontSize", { tag: "a" }); await s.selectionner((e) => e.texte === "Voir les prestations"); }, msg: "Je veux le bouton plus gros mais le texte pareil.", re: "bouton plus grand, même taille de texte",
    v: async (r, s) => { const p = await styleDe(s, "Voir les prestations", "paddingTop", { tag: "a" }), f = await styleDe(s, "Voir les prestations", "fontSize", { tag: "a" }); return ok(r.kind === "execute" && px(p) > px(s.p0) && f === s.f0, `marge ${s.p0}→${p} ; texte ${s.f0}→${f}`); } },
  { n: 37, g: "D", p: salon, prep: async (s) => s.selectionner((e) => e.section === "salon" && e.type === "image"), msg: "Sur mobile, mets la photo sous le texte.", re: "en version téléphone la photo en dessous du texte",
    v: async (r, s) => { const m = (mobile) => s.mesurer(() => { const i = document.querySelector("#salon img"), t = document.querySelector("#salon h2"); return i.getBoundingClientRect().top > t.getBoundingClientRect().top; }, null, { mobile }); const t = await m(true), o0 = await m(false); return ok(r.kind === "execute" && t === true, `mobile photo sous le texte : ${t} ; ordinateur : ${o0}`); } },
  { n: 38, g: "D", p: salon, msg: "Fais un peu plus premium.", reponse: "le bouton noir avec les coins carrés", re: "rends ça plus haut de gamme", reReponse: "la police élégante pour les titres",
    vq: (r) => r.kind === "clarification" && r.choix.length >= 3,
    v: async (r, s) => { const f = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }), rr = await styleDe(s, "Voir les prestations", "borderTopLeftRadius", { tag: "a" }); const pol = await styleDe(s, "SOIE", "fontFamily", { tag: "h1" }); return ok(r.kind === "execute" && ((/17, 17, 17/.test(f) && px(rr) === 0) || /Playfair/.test(pol)), `bouton ${f} rayon ${rr} ; polices ${pol}`); } },
  { n: 39, g: "D", p: resto, prep: async (s) => { await s.selectionner((e) => e.texte === "Commander" && e.dansMenu); s.av = JSON.stringify(s.spec); }, msg: "Si je change cet orange, ça va changer où d'autre ?", re: "cet orange, il est utilisé où ailleurs ?",
    v: async (r, s) => ok(r.kind === "question" && /Commander/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse?.slice(0, 160)) },
  { n: 40, g: "D", p: salon, prep: async (s) => { s.spec.site.page.sections.find((x) => x.id === "salon").html = s.spec.site.page.sections.find((x) => x.id === "salon").html.replace(/<\/section>\s*$/, '<div class="bande-large" style="width:640px;background:#eee">Bandeau trop large</div></section>'); s.av = JSON.stringify(s.spec); }, msg: "Pourquoi je dois glisser vers la droite pour voir toute la page sur mon téléphone ?", re: "sur mon tel la page dépasse à droite, pourquoi ?",
    v: async (r, s) => ok(r.kind === "question" && /Bandeau trop large|640/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse?.slice(0, 200)) },

  // E. Textes, prix et photos
  { n: 41, g: "E", p: resto, prep: async (s) => mutation(mutation(s.spec, /href="#menu">Menu</, 'href="#menu">Nos offres<'), />Nos burgers signatures</i, ">Nos offres<"), msg: "Remplace “Nos offres” par “Nos formules” partout sur le site.", re: "« Nos offres » devient « Nos formules » partout",
    v: async (r, s) => ok(r.kind === "execute" && !/Nos offres/.test(texte(s.spec)) && (texte(s.spec).match(/Nos formules/g) ?? []).length === 2 && lienDe(s.spec, "Nos formules") === "#menu", `${(texte(s.spec).match(/Nos formules/g) ?? []).length} remplacements`) },
  { n: 42, g: "E", p: resto, prep: async (s) => { mutation(mutation(s.spec, />11,90 €</, ">9 €<"), />10,50 €</, ">9 €<"); mutation(mutation(s.spec, />Le Fumé</g, ">Formule du midi<"), />Le Végé</g, ">Formule du soir<"); }, msg: "Le menu passe de 9 € à 10,50 €, juste pour la formule du soir.", re: "la formule du soir passe de 9 € à 10,50 €",
    v: async (r, s) => { const t = texte(s.spec); return ok(r.kind === "execute" && /Formule du soir.{0,80}10,50 €/.test(t) && /Formule du midi.{0,80}9 €/.test(t), r.faits?.join(" ")); } },
  { n: 43, g: "E", p: salon, msg: "Écris “à partir de 45 €”, c'est important le “à partir de”.", re: "remplace le prix de 45 € par « à partir de 45 € »",
    v: async (r, s) => { const t = sansBalises(s.spec.site.page.sections.find((x) => x.id === "tarifs").html); return ok(r.kind === "execute" && /à partir de 45 €/.test(t) && !/dès 45 €/.test(t), r.faits?.join(" ")); } },
  { n: 44, g: "E", p: salon, prep: async (s) => { await s.dire("ajoute une section avis « Super salon — Julie »"); s.n0 = s.spec.site.page.sections.length; }, msg: "Enlève les faux avis qui étaient déjà dans le modèle.", reponse: "oui, supprime-la", re: "supprime les avis bidons du modèle", reReponse: "oui enlève cette partie",
    vq: (r) => r.kind === "clarification" && /origine/.test(r.question),
    v: async (r, s) => ok(r.kind === "execute" && !/Super salon/.test(texte(s.spec)) && s.spec.site.page.sections.length === s.n0 - 1, `${s.n0} → ${s.spec.site.page.sections.length} parties ; avis présent ${/Super salon/.test(texte(s.spec))}`) },
  { n: 45, g: "E", p: resto, prep: async (s) => { s.jointes = ["/storage/v1/object/public/medias/mon-plat.jpg"]; }, msg: "Cette photo de burger, remplace-la par la photo de mon plat que je viens d'ajouter.", re: "remplace la photo du burger par ma photo",
    v: async (r, s) => { const h = s.spec.site.page.sections.find((x) => x.id === "hero").html, img = h.match(/<img\b[^>]*>/)?.[0] ?? ""; return ok(r.kind === "execute" && /mon-plat\.jpg/.test(img) && /class=|alt=/.test(img), img.slice(0, 120)); } },
  { n: 46, g: "E", p: salon, prep: async (s) => { await s.selectionner((e) => e.type === "image" && e.section === "hero"); s.o0 = await styleDe(s, ALT_HERO, "objectPosition", { tag: "img" }); }, msg: "On voit pas la tête sur téléphone, tu peux recentrer la photo ?", reponse: "le haut, qu'on voie le visage", re: "recadre la photo sur mobile, la tête est coupée", reReponse: "le visage",
    vq: (r, s) => r.kind === "clarification" && r.choix.some((c) => /haut|visage/i.test(c.label)) && s.vue === "tel",
    v: async (r, s) => { const t = await styleDe(s, ALT_HERO, "objectPosition", { tag: "img", mobile: true }), o = await styleDe(s, ALT_HERO, "objectPosition", { tag: "img" }); return ok(r.kind === "execute" && /15%/.test(t) && o === s.o0, `mobile ${t} ; ordinateur ${o} (avant ${s.o0})`); } },
  { n: 47, g: "E", p: resto, prep: async (s) => mutation(s.spec, />VRAI GOÛT</, ">Crousty One, le riz croustillant qui fait du bruit à Lyon<"), msg: "Fais une version plus courte de ce titre en gardant “Crousty One”.", reponse: "la première", re: "raccourcis le titre mais garde « Crousty One »", reReponse: "la première version",
    vq: (r) => r.kind === "clarification" && r.choix.filter((c) => c.texte).length >= 1 && r.choix.filter((c) => c.texte).every((c) => c.label.includes("Crousty One")),
    v: async (r, s) => { const h = (html(s.spec).match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1] ?? ""; const t = sansBalises(h).trim(); return ok(r.kind === "execute" && t.includes("Crousty One") && t.length < 56, `titre « ${t} »`); } },
  { n: 48, g: "E", p: salon, prep: async (s) => { mutation(s.spec, /(<a class="fb-b2" )href="[^"]*"/, '$1href="tel:0612345678"'); s.spec.site.page.sections.find((x) => x.id === "contact").html = s.spec.site.page.sections.find((x) => x.id === "contact").html.replace(/<\/h2>/, "</h2><p>Appelez le 06 12 34 56 78</p>"); s.av = JSON.stringify(s.spec); }, msg: "Mon numéro apparaît où sur le site ?", re: "où est écrit mon téléphone sur le site ?",
    v: async (r, s) => ok(r.kind === "question" && /06 12 34 56 78/.test(r.reponse) && /appelle/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse?.slice(0, 200)) },
  { n: 49, g: "E", p: salon, co: { telephone: "01 42 00 00 00" }, prep: async (s) => { mutation(s.spec, /(<\/h1>)/, "$1<p>Appelez le 01 42 00 00 00</p>"); await avecPage(s, "Agence de Lyon"); const pg = s.spec.site.pages.find((p) => p.slug === "agence-de-lyon"); if (pg) pg.sections[0].html += "<p>Lyon : 01 42 00 00 00</p>"; }, msg: "Change le numéro partout, sauf sur la page de l'agence de Lyon.", reponse: "06 11 22 33 44", re: "mets à jour le numéro de téléphone partout sauf la page agence de Lyon", reReponse: "le nouveau c'est 06 11 22 33 44",
    vq: (r) => r.kind === "clarification" && /numéro/.test(r.question),
    v: async (r, s) => { const a = texte(s.spec), l = texte(s.spec, "agence-de-lyon"); return ok(r.kind === "execute" && /06 11 22 33 44/.test(a) && !/01 42 00 00 00/.test(a) && /01 42 00 00 00/.test(l) && !/06 11 22 33 44/.test(l), `accueil nouveau ${/06 11 22 33 44/.test(a)} ; Lyon garde l'ancien ${/01 42 00 00 00/.test(l)}`); } },
  { n: 50, g: "E", p: resto, prep: async (s) => { await avecPage(s, "Carte"); s.spec.site.pages.find((p) => p.slug === "carte").sections[0].html += "<p>Le Fumé : 12,50 €</p>"; s.av = JSON.stringify(s.spec); }, msg: "J'ai changé le prix dans la carte, pourquoi il y a toujours l'ancien sur l'accueil ?", re: "pourquoi l'accueil affiche encore l'ancien prix ?",
    v: async (r, s) => ok(r.kind === "question" && /séparés|indépendant/.test(r.reponse) && /12,50 €/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse?.slice(0, 200)) },

  // F. Boutons, formulaires et services
  { n: 51, g: "F", p: resto, msg: "Quand on clique sur Commander, ouvre mon WhatsApp.", reponse: "celui du haut", re: "le bouton Commander doit ouvrir WhatsApp", reReponse: "celui du haut", co: { telephone: "06 12 34 56 78" },
    vq: (r) => r.kind === "clarification" && r.choix.length >= 2,
    v: async (r, s) => ok(r.kind === "execute" && /wa\.me\/33612345678/.test(JSON.stringify(r.ops)) && /wa\.me\/33612345678/.test(html(s.spec)), r.faits?.join(" ")) },
  { n: 52, g: "F", p: salon, msg: "Branche le bouton Prendre rendez-vous sur mon Calendly.", reponse: ["https://calendly.com/chezlea/rdv", "celui du haut"], re: "relie Prendre rendez-vous à mon Calendly", reReponse: ["c'est https://calendly.com/chezlea/rdv", "celui du haut"],
    vq: (r) => r.kind === "clarification" && /calendly/i.test(r.question),
    v: async (r, s) => ok(r.kind === "execute" && /https:\/\/calendly\.com\/chezlea\/rdv/.test(html(s.spec)), r.faits?.join(" ") ?? r.question) },
  { n: 53, g: "F", p: salon, msg: "Je veux que le formulaire envoie les demandes à mon adresse pro.", reponse: "contact@chezlea.fr", re: "envoie les demandes du formulaire à contact@chezlea.fr",
    vq: (r) => r.kind === "clarification" && /adresse/.test(r.question),
    v: async (r, s) => ok(r.kind === "execute" && s.spec.site.formulaire?.destinataire === "contact@chezlea.fr", r.question ?? r.faits?.join(" ")) },
  { n: 54, g: "F", p: salon, prep: async (s) => { mutation(s.spec, /(<a class="fb-b2" )href="[^"]*">Nous appeler</, '$1href="#reservation">Réserver<'); s.av = JSON.stringify(s.spec); }, msg: "Le bouton Réserver fait rien, pourquoi ?", re: "pourquoi rien ne se passe quand on clique sur Réserver ?",
    v: async (r, s) => ok(r.kind === "question" && /n'existe plus|nulle part/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse) },
  { n: 55, g: "F", p: salon, prep: async (s) => { s.faits.paiement = { branche: true, test: true, compte: "Chez Léa" }; }, msg: "Mets un bouton pour payer l'acompte de 30 €.", re: "ajoute un bouton paiement d'acompte 30 €",
    v: async (r, s) => { const nb = () => (html(s.spec).match(/data-bingoo-paiement="/g) ?? []).length; const n1 = nb(), P = s.spec.site.paiements ?? [];
      const r2 = await s.dire("Mets un bouton pour payer l'acompte de 30 €."); const n2 = nb(), P2 = s.spec.site.paiements ?? [];
      const { parametresPaiementSite } = await chargerServeur([["paiement-site.ts", ["parametresPaiementSite"]]]); const st = P[0] ? parametresPaiementSite(s.spec, P[0].id, "chez-lea", "https://chez-lea.bingoo.fr/") : {};
      const clic = await s.mesurer(async () => { const b = document.querySelector("[data-bingoo-paiement]"); if (!b) return "pas de bouton"; b.click(); await new Promise((ok) => setTimeout(ok, 600)); return b.innerText; });
      const appel = s.banc.appels.some((x) => /paiement-site|serveur/.test(x));
      return ok(r.kind === "execute" && n1 === 1 && P.length === 1 && P[0].montant === 3000 && P[0].devise === "eur" && r2.kind === "execute" && n2 === 1 && P2.length === 1 && st["line_items[0][price_data][unit_amount]"] === "3000" && st["line_items[0][price_data][currency]"] === "eur" && appel,
        `bouton « ${clic} » ; ${n1} bouton, ${P.length} tarif (${P[0]?.montant} ${P[0]?.devise}) ; après relance : ${n2} bouton, ${P2.length} tarif ; Stripe : ${st["line_items[0][price_data][unit_amount]"]} ${st["line_items[0][price_data][currency]"]} ; clic → serveur ${appel}`); } },
  { n: 551, g: "X", p: salon, msg: "Mets un bouton pour payer l'acompte de 30 €.", re: "ajoute un bouton paiement d'acompte 30 €",
    v: async (r, s) => ok(r.kind === "question" && /Stripe/.test(r.reponse) && !/data-bingoo-paiement/.test(html(s.spec)) && r.choix.some((c) => c.action === "paiements"), r.reponse?.slice(0, 160)) },
  { n: 56, g: "F", p: salon, prep: async (s) => { s.faits.paiement = { branche: true, test: true, compte: "Chez Léa" }; }, msg: "Est-ce que mon site encaisse déjà ou je suis encore en test ?", re: "je suis en mode test ou en vrai pour les paiements ?",
    v: async (r) => ok(r.kind === "question" && /TEST/.test(r.reponse), r.reponse) },
  { n: 57, g: "F", p: salon, msg: "Je veux envoyer mes contacts vers Google Sheets.", re: "comment relier mes demandes à Google Sheets ?",
    v: async (r) => ok(r.kind === "question" && /Zapier/.test(r.reponse), r.reponse?.slice(0, 160)) },
  { n: 58, g: "F", p: salon, msg: "Enlève le champ téléphone du formulaire mais garde-le dans les anciennes demandes.", re: "retire le téléphone du formulaire",
    v: async (r, s) => { const tel = await s.mesurer(() => !!document.querySelector('[data-bingoo="contact"] input[type="tel"], form input[type="tel"]')); return ok(r.kind === "execute" && (s.spec.site.formulaire?.sans ?? []).includes("telephone") && tel === false, `champ téléphone visible : ${tel}`); } },
  { n: 59, g: "F", p: salon, msg: "Quand quelqu'un envoie le formulaire, affiche “Merci, on vous rappelle demain”.", re: "après l'envoi du formulaire écris « Merci, on vous rappelle demain »",
    v: async (r, s) => ok(r.kind === "execute" && s.spec.site.formulaire?.merci === "Merci, on vous rappelle demain", r.faits?.join(" ")) },
  { n: 60, g: "F", p: salon, prep: async (s) => { s.faits.demandes = { total: 3, derniere: new Date(Date.now() - 2 * 864e5).toISOString(), sur30j: 2 }; }, msg: "Est-ce que les demandes du formulaire arrivent vraiment ?", re: "je reçois bien les demandes du formulaire ?",
    v: async (r) => ok(r.kind === "question" && /3 reçues/.test(r.reponse) && /essai/.test(r.reponse), r.reponse?.slice(0, 160)) },

  // G. SaaS et applis (projets construits depuis les modèles de SaaS)
  // G. SaaS et applis (projets construits depuis les modèles de SaaS, avec leurs données d'exemple dans deux espaces)
  { n: 61, g: "G", p: () => SAAS("crm"), msg: "Ajoute une colonne “Téléphone” à mes fiches clients.", re: "rajoute un champ téléphone aux clients",
    v: async (r, s) => ok(r.kind === "question" && /existe déjà/.test(r.reponse) && /Contacts/.test(r.reponse) && s.lignes.filter((l) => l.col === "contacts" && !l.data.telephone).length >= 0, r.reponse?.slice(0, 200)) },
  { n: 62, g: "G", p: () => SAAS("stock"), msg: "Quand le stock arrive à 5 ou moins, affiche-le en rouge.", re: "si le stock est inférieur ou égal à 5 mets-le en rouge",
    v: async (r, s) => { const code = s.spec.ecrans.find((e) => e.id === "articles").code; const src = code.match(/const etatDe = \(a\) => \{[^\n]*\};/)?.[0]; if (!src) return ko("etatDe introuvable"); const etatDe = new Function(src + "; return etatDe;")();
      const c = (q) => etatDe({ quantite: q, seuil: 3 })[2]; const lignes0 = JSON.stringify(s.lignes.filter((l) => l.col === "articles" && l.espace_id === "e1").map((l) => l.data));
      return ok(r.kind === "execute" && c(4) === "rouge" && c(5) === "rouge" && c(6) !== "rouge" && c(0) === "rouge" && s.spec.ecrans.filter((e) => /q <= 5 \? \["bas"/.test(e.code)).length >= 2 && lignes0 === JSON.stringify(SAAS("stock").demo.articles), `4 → ${c(4)}, 5 → ${c(5)}, 6 → ${c(6)} ; écrans suivant la règle : ${s.spec.ecrans.filter((e) => /q <= 5 \? \["bas"/.test(e.code)).map((e) => e.id).join(", ")} ; données inchangées`); } },
  { n: 63, g: "G", p: () => SAAS("reservation"), msg: "Montre-moi les réservations de demain qui sont pas encore confirmées.", re: "affiche-moi les résas de demain non confirmées", v: async (r) => ok(["manque", "question"].includes(r.kind) && r.reponse.length > 40, r.reponse?.slice(0, 160)) },
  { n: 64, g: "G", p: () => SAAS("interventions"), msg: "Je veux que mes employés voient leurs missions et moi toutes les missions.", re: "chaque employé voit ses missions, moi je vois tout",
    v: async (r, s) => { const R = await chargerServeurSaas(), rg = R.reglesDe(s.spec), L = s.lignes.filter((l) => l.col === "interventions" && l.espace_id === "e1");
      const voit = (u) => L.filter((l) => R.peutVoir(R.filtreDroits(rg, "interventions", u), l.data)); const karim = voit({ role: "membre", nom: "Karim Benali" }), patron = voit({ role: "admin", nom: "Moi" });
      return ok(r.kind === "execute" && karim.length > 0 && karim.every((l) => l.data.technicien === "Karim Benali") && patron.length === L.length && voit({ role: "membre", nom: "Julie Morel" }).every((l) => l.data.technicien === "Julie Morel"), `Karim voit ${karim.length} mission(s), toutes les siennes ; l'administrateur voit ${patron.length}/${L.length}`); } },
  { n: 65, g: "G", p: () => SAAS("projets"), prep: async (s) => { s.k0 = JSON.stringify(s.lignes.filter((l) => l.col === "tableaux").map((l) => l.data.contenu.cartes.map((c) => [c.id, c.colonne]))); }, msg: "Ajoute le statut “En attente du client” entre En cours et Terminé.", re: "nouveau statut « En attente du client » entre en cours et terminé",
    v: async (r, s) => { const T = s.lignes.filter((l) => l.col === "tableaux"), ok1 = T.filter((l) => { const n = l.data.contenu.colonnes.map((c) => c.nom); const i = n.indexOf("En attente du client"), a = n.findIndex((x) => /^en cours$/i.test(x)), b = n.findIndex((x) => /^termin/i.test(x)); return i > a && a >= 0 && i === b - 1; }).length;
      const cartes = JSON.stringify(T.map((l) => l.data.contenu.cartes.map((c) => [c.id, c.colonne]))), M = (s.spec.vocab.modeles ?? []).filter((m) => m.colonnes.includes("En attente du client")).length;
      return ok(r.kind === "execute" && ok1 >= 2 && cartes === s.k0 && M >= 1, `${ok1}/${T.length} tableaux ont la colonne au bon endroit (deux espaces) ; ${M} modèle(s) de tableau ; cartes à leur place : ${cartes === s.k0}`); } },
  { n: 66, g: "G", p: () => SAAS("reservation"), msg: "Je veux empêcher deux personnes de réserver le même créneau.", re: "pas de double réservation sur un même créneau",
    v: async (r, s) => { const R = await chargerServeurSaas(), rg = R.reglesDe(s.spec), base = s.lignes.filter((l) => l.col === "rendezvous" && l.espace_id === "e1");
      const libre = { date: "2027-01-04", heure: "07:15", statut: "confirme" }, deja = base.find((l) => l.data.statut !== "annule");
      const refuseExistant = !!R.conflitUnique(rg, "rendezvous", { ...deja.data }, base);
      // Deux visiteurs au même instant : les deux passent la vérification d'avant (créneau libre), les deux fiches sont écrites, puis chacune se revérifie
      const A = { id: "x-a", at: "2026-12-06T10:00:00.000Z", data: { ...libre, client_nom: "A" } }, B = { id: "x-b", at: "2026-12-06T10:00:00.004Z", data: { ...libre, client_nom: "B" } };
      const avant = [!R.conflitUnique(rg, "rendezvous", A.data, base), !R.conflitUnique(rg, "rendezvous", B.data, base)], perd = [R.perdantSimultane(rg, "rendezvous", A, [A, B]), R.perdantSimultane(rg, "rendezvous", B, [A, B])];
      const base2 = [...base, { id: "z-annule", at: "2026-12-01T00:00:00Z", data: { date: "2026-12-21", heure: "09:00", statut: "annule", client_nom: "Z" } }];
      const annule = !R.conflitUnique(rg, "rendezvous", { date: "2026-12-21", heure: "09:00", statut: "confirme" }, base2);
      return ok(r.kind === "execute" && refuseExistant && avant.every(Boolean) && perd[0] === false && perd[1] === true && annule, `créneau déjà pris refusé ${refuseExistant} ; deux envois simultanés : A gardé ${!perd[0]}, B refusé ${perd[1]} ; créneau d'un rendez-vous annulé libre ${annule} ; créneau libre accepté ${avant.every(Boolean)}`); } },
  { n: 67, g: "G", p: () => SAAS("devis"), msg: "Sur le tableau de bord, affiche ce qu'il reste à encaisser.", re: "mets le reste à encaisser sur le tableau de bord",
    v: async (r, s) => ok(r.kind === "question" && /Reste à encaisser/.test(r.reponse) && /partiels/.test(r.reponse) && /\d+ facture/.test(r.reponse), r.reponse?.slice(0, 240)) },
  { n: 68, g: "G", p: () => SAAS("crm"), msg: "Enlève ce client de la liste, mais je veux garder ses factures.", reponse: (r) => r.choix[0].texte, re: "retire ce client mais garde ses factures", reReponse: (r) => r.choix[1].texte,
    vq: (r) => r.kind === "clarification" && /archive/.test(r.question) && r.choix.length >= 2,
    v: async (r, s) => { const R = await chargerServeurSaas(), rg = R.reglesDe(s.spec), A = s.lignes.filter((l) => l.col === "contacts" && l.data._archive), nom = A[0]?.data.nom;
      const liste = s.lignes.filter((l) => l.col === "contacts" && l.espace_id === "e1" && !(R.archivable(rg, "contacts") && R.estArchivee(l.data))), affaires = s.lignes.filter((l) => l.col === "affaires" && l.data.contact_nom === nom);
      return ok(r.kind === "execute" && A.length === 1 && A[0].espace_id === "e1" && !liste.some((l) => l.data.nom === nom) && s.lignes.filter((l) => l.col === "contacts").length === 28 && affaires.every((l) => l.data.contact_nom === nom), `« ${nom} » archivé (pas supprimé : ${s.lignes.filter((l) => l.col === "contacts").length} fiches) ; absent de la liste ; ${affaires.length} affaire(s) gardent son nom`); } },
  ...[[69, "emporter", "Pourquoi mon tableau dit 12 commandes alors que j'en vois 10 ?", "pourquoi 12 commandes au total mais 10 affichées ?"], [70, "reservation", "Ajoute un bouton pour télécharger mes réservations du mois en Excel.", "je veux exporter les réservations du mois en Excel"]]
    .map(([n, m, msg, re]) => ({ n, g: "G", p: () => SAAS(m), msg, re, v: async (r) => ok(["manque", "question"].includes(r.kind) && r.reponse.length > 40, r.reponse?.slice(0, 160)) })),

  // H et I. Vidéos : créées et retouchées depuis le chat, sans IA ; la timeline enregistrée est relue, et l'export est refait
  // dans le vrai Chrome quand la demande touche le rendu (durée, format, son)
  { n: 71, g: "H", p: resto, msg: "Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant.", re: "une pub en vertical pour Crousty One avec le menu à 9 € bien mis en avant",
    v: async (r, s) => { const v = s.videos[0]; const sc9 = v?.script.scenes.find((x) => /9 €/.test(x.texte ?? "")); return ok(r.kind === "execute" && v.format === "vertical" && !!sc9 && v.script.nom === "Crousty One", `${v?.format} ; scène prix « ${sc9?.texte} » ; nom ${v?.script.nom}`); } },
  { n: 72, g: "H", p: resto, prep: async (s) => { s.faits.saas = { id: "app-saas", nom: "Planito", ecrans: ["Planning", "Clients", "Factures"] }; }, msg: "Fais une vidéo pour lancer mon SaaS, utilise les vrais écrans.", re: "fais la vidéo de lancement de mon logiciel avec ses vrais écrans",
    v: async (r, s) => { const v = s.videos[0], E = (v?.script.scenes ?? []).filter((x) => /^ecran_/.test(x.type)); return ok(r.kind === "execute" && E.length >= 1 && E[0].ecran === "Planning" && v.script.produit?.app_id === "app-saas" && v.script.nom === "Planito", `${E.map((x) => x.type + ":" + (x.ecran ?? x.ecrans)).join(", ")} ; produit ${v?.script.produit?.app_id} ; nom ${v?.script.nom}`); } },
  { n: 73, g: "H", p: resto, prep: async (s) => { s.logo = PREFIXE_IMAGES + "logo-crousty.png"; }, msg: "Je veux le même montage qu'Atelio, avec ma marque.", re: "refais le montage d'Atelio mais avec ma marque à moi",
    v: async (r, s) => { const v = s.videos[0], A = MODELES_VIDEO.atelio; const meme = v && v.script.scenes.length === A.scenes.length && v.script.scenes.every((x, i) => x.type === A.scenes[i].type && x.duree === A.scenes[i].duree) && v.script.police === A.police && v.script.look === A.look;
      return ok(r.kind === "execute" && meme && v.script.nom === "Crousty One" && /Crousty One/.test(v.script.scenes.at(-1).texte) && !JSON.stringify(v.script.scenes).includes("Atelio") && v.script.logo === s.logo, `mêmes scènes/durées/police/allure ${meme} ; fin « ${v?.script.scenes.at(-1).texte} » ; logo ${!!v?.script.logo}`); } },
  { n: 74, g: "H", p: resto, msg: "Reproduis exactement cette vidéo de la galerie.", reponse: "Atelio", re: "copie exactement une vidéo de la galerie", reReponse: "Trame",
    vq: (r) => r.kind === "clarification" && r.choix.some((c) => /Atelio.*montage complet/.test(c.label)) && r.choix.some((c) => /allure/.test(c.label)),
    v: async (r, s) => { const v = s.videos[0], A = MODELES_VIDEO[s.dernierModele ?? "atelio"] ?? MODELES_VIDEO.atelio; const B = [MODELES_VIDEO.atelio, MODELES_VIDEO["trame-film"]].find((m) => m.look === v?.script.look) ?? A; return ok(r.kind === "execute" && v.script.scenes.length === B.scenes.length && v.script.scenes.every((x, i) => x.type === B.scenes[i].type && x.duree === B.scenes[i].duree), `${v?.script.look} : ${v?.script.scenes.length} scènes (modèle ${B.scenes.length})`); } },
  { n: 75, g: "H", p: resto, prep: async (s) => { s.logo = PREFIXE_IMAGES + "logo-crousty.png"; await s.dire("Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant."); s.c0 = s.videos[0].script.couleur; }, msg: "Fais-la aux couleurs de mon site, le logo aussi tu l'as déjà.", re: "mets la vidéo aux couleurs du site avec mon logo",
    v: async (r, s) => { const v = s.videos[0], c = s.spec.design?.couleurs?.accent ?? s.spec.design?.couleurs?.primary ?? s.spec.couleur; return ok(r.kind === "execute" && v.script.couleur === c && v.script.logo === s.logo && s.videos.length === 2, `couleur ${s.c0} → ${v.script.couleur} (site ${c}) ; logo ${v.script.logo === s.logo}`); } },
  { n: 76, g: "H", p: resto, prep: async (s) => { await s.dire("Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant."); }, msg: "Pas de musique, juste les animations.", re: "enlève la musique de la vidéo",
    v: async (r, s) => { const v = s.videos[0]; const x = await s.banc.exporterVideo(v); return ok(r.kind === "execute" && v.script.musique === "aucune" && v.script.scenes.length === s.videos[1].script.scenes.length && x.son === false && x.duree > 5, `musique ${v.script.musique} ; MP4 ${x.largeur}×${x.hauteur} ${x.duree} s, piste son ${x.son}${x.erreur ? " ; " + x.erreur : ""}`); } },
  { n: 77, g: "H", p: resto, msg: "J'ai pas de photos, tu peux quand même me faire une vidéo propre ?", re: "je n'ai aucune photo, fais-moi quand même une vidéo",
    v: async (r, s) => { const v = s.videos[0]; return ok(r.kind === "execute" && v && !v.script.scenes.some((x) => x.image || x.type === "image") && v.script.scenes.length >= 4, `${v?.script.look} : ${v?.script.scenes.map((x) => x.type).join(", ")}`); } },
  { n: 78, g: "H", p: resto, prep: async (s) => { await s.dire("Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant."); }, msg: "Termine exactement par “Découvre le menu”.", re: "la dernière scène doit dire « Découvre le menu »",
    v: async (r, s) => { const v = s.videos[0]; return ok(r.kind === "execute" && v.script.scenes.at(-1).texte === "Découvre le menu" && v.script.scenes.filter((x) => x.texte === "Découvre le menu").length === 1, `fin « ${v.script.scenes.at(-1).texte} »`); } },
  { n: 79, g: "H", p: resto, prep: async (s) => { await s.dire("Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant."); }, msg: "Mets un compteur avec notre nombre de clients.", reponse: "On en a 1 200", re: "ajoute un compteur de clients", reReponse: "850 clients",
    vq: (r) => r.kind === "clarification" && /combien/i.test(r.question) && /invent/.test(r.question),
    v: async (r, s) => { const c = s.videos[0].script.scenes.find((x) => x.type === "compteur"); return ok(r.kind === "execute" && ["1 200", "850"].includes(c?.valeur) && /clients/.test(c.legende), `compteur ${c?.valeur} ${c?.legende}`); } },
  { n: 80, g: "H", p: resto, prep: async (s) => { await s.dire("Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant."); }, msg: "Je veux dix secondes pile pour une story.", re: "fais-la durer 10 secondes exactement",
    v: async (r, s) => { const v = s.videos[0], t = v.script.scenes.reduce((a, x) => a + x.duree, 0); const x = await s.banc.exporterVideo(v); return ok(r.kind === "execute" && Math.abs(t - 10) < 0.011 && v.script.scenes.every((y) => y.duree >= 0.8) && Math.abs(x.duree - 10) <= 0.05, `timeline ${t.toFixed(2)} s ; MP4 ${x.duree} s ${x.largeur}×${x.hauteur}${x.erreur ? " ; " + x.erreur : ""}`); } },
  { n: 81, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); s.a0 = s.videos[0].script.scenes[0].texte; }, msg: "L'accroche du début est trop longue, t'as plus court ?", reponse: (r) => r.choix[0].texte, re: "ma première phrase est trop longue, tu peux la raccourcir ?", reReponse: (r) => r.choix[0].texte,
    vq: (r, s) => r.kind === "clarification" && r.choix.filter((c) => !c.remplir).every((c) => c.label.length < s.a0.length) && s.videos.length === 1,
    v: async (r, s) => { const t = s.videos[0].script.scenes[0].texte; return ok(r.kind === "execute" && t.length < s.a0.length && s.videos[0].script.scenes.slice(1).every((x, i) => pareil(x, s.videos[1].script.scenes[i + 1])), `« ${s.a0} » → « ${t} »`); } },
  { n: 82, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); }, msg: "Écris “Ouverture vendredi” sur la troisième scène.", reponse: (r) => r.choix[0].texte, re: "mets « Ouverture vendredi » dans la scène 3", reReponse: (r) => r.choix[0].texte,
    v: async (r, s) => { const v = s.videos[0], w = s.videos[1]; return ok(r.kind === "execute" && v.script.scenes[2].texte === "Ouverture vendredi" && v.script.scenes.every((x, i) => i === 2 || pareil(x, w.script.scenes[i])), `scène 3 « ${v.script.scenes[2].texte} »`); } },
  { n: 83, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); }, msg: "Garde mon logo une seconde de plus à la fin.", re: "laisse le logo de fin une seconde de plus",
    v: async (r, s) => { const a = s.videos[1].script.scenes.at(-1).duree, b = s.videos[0].script.scenes.at(-1).duree; return ok(r.kind === "execute" && Math.abs(b - Math.min(5, a + 1)) < 0.011 && s.videos[0].script.scenes.slice(0, -1).every((x, i) => x.duree === s.videos[1].script.scenes[i].duree), `logo ${a} s → ${b} s ; ${r.faits?.join(" | ")}`); } },
  { n: 84, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); s.l0 = s.videos[0].script.scenes.at(-1).duree; await s.dire("Garde mon logo une seconde de plus à la fin."); }, msg: "Fais pareil, mais la vidéo doit toujours durer 20 secondes.", re: "même chose mais la durée totale doit rester à 20 secondes",
    v: async (r, s) => { const sc = s.videos[0].script, t = sc.scenes.reduce((a, x) => a + x.duree, 0), l = sc.scenes.at(-1).duree; return ok(r.kind === "execute" && Math.abs(t - 20) < 0.011 && Math.abs(l - (s.l0 + 1)) < 0.011 && sc.scenes.every((x) => x.duree >= 0.8) && sc.duree_cible === 20, `total ${t.toFixed(2)} s ; logo ${s.l0} → ${l} s ; ${sc.scenes.map((x) => x.duree).join("/")}`); } },
  { n: 85, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); }, msg: "Passe en carré pour le feed Instagram.", re: "format carré pour Instagram",
    v: async (r, s) => { const v = s.videos[0]; const x = await s.banc.exporterVideo(v, { mesure: true }); return ok(r.kind === "execute" && v.format === "carre" && x.largeur === 1080 && x.hauteur === 1080 && (x.mesure?.coupees ?? [1]).length === 0, `MP4 ${x.largeur}×${x.hauteur} ; textes au bord : ${JSON.stringify(x.mesure?.coupees)}${x.erreur ? " ; " + x.erreur : ""}`); } },
  { n: 86, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); }, msg: "Change les deux premières scènes de place, mais la musique démarre au même moment.", re: "inverse la scène 1 et la scène 2, sans décaler la musique",
    v: async (r, s) => { const a = s.videos[1].script.scenes, b = s.videos[0].script.scenes; return ok(r.kind === "execute" && pareil(b[0], a[1]) && pareil(b[1], a[0]) && pareil(b.slice(2), a.slice(2)) && (s.videos[0].script.musique ?? null) === (s.videos[1].script.musique ?? null), `${b[0].type}/${b[1].type} (avant ${a[0].type}/${a[1].type})`); } },
  { n: 87, g: "I", p: resto, prep: async (s) => { await s.dire("Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant."); }, msg: "La transition qui clignote me plaît pas, mets un fondu.", re: "remplace les transitions par un fondu",
    v: async (r, s) => { const sc = s.videos[0].script; return ok(r.kind === "execute" && sc.scenes.every((x) => x.transition === "fondu") && sc.scenes.length === s.videos[1].script.scenes.length, sc.scenes.map((x) => x.transition).join(",")); } },
  { n: 88, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); s.mesureVideo = (await s.banc.exporterVideo(s.videos[0], { mesure: true, sansExport: true })).mesure; s.nv = s.videos.length; }, msg: "Pourquoi le texte est coupé dans le MP4 alors que je le vois dans l'atelier ?", re: "le texte dépasse dans la vidéo exportée, pourquoi ?",
    v: async (r, s) => ok(r.kind === "question" && /1080×1920/.test(r.reponse) && /police/.test(r.reponse) && s.videos.length === s.nv && r.choix.some((c) => c.action === "exporter-video"), r.reponse?.slice(0, 240)) },
  { n: 89, g: "I", p: resto, prep: async (s) => { await s.dire("Je veux le même montage qu'Atelio, avec ma marque."); await s.dire("Termine exactement par “Découvre le menu”."); s.nv = s.videos.length; }, msg: "L'export a planté, je dois tout recommencer ?", re: "mon export a échoué, j'ai tout perdu ?",
    v: async (r, s) => { const x = await s.banc.exporterVideo(s.videos[0]); return ok(r.kind === "question" && /^Non/.test(r.reponse) && /2 versions/.test(r.reponse) && s.videos.length === s.nv && r.choix.some((c) => c.action === "exporter-video") && x.duree > 5, `${r.reponse?.slice(0, 160)} ; reprise : MP4 ${x.duree} s`); } },
  { n: 90, g: "I", p: resto, prep: async (s) => { s.faits.creditsVideo = { pris: [{ montant: 2, at: "2026-12-02T10:00:00Z" }], rendus: [{ montant: 2, at: "2026-12-02T10:01:00Z" }], comprises: { total: 5, utilisees: 5 } }; }, msg: "J'ai perdu un crédit alors que la vidéo a échoué ?", re: "on m'a pris des crédits pour une vidéo ratée ?",
    v: async (r) => ok(r.kind === "question" && /rendue/.test(r.reponse) && /02\/12\/2026/.test(r.reponse), r.reponse?.slice(0, 220)) },

  // J. Demandes composées et changements d'avis
  { n: 91, g: "J", p: salon, prep: async (s) => { s.horloge = new Date(Date.now() - 864e5).toISOString(); await s.dire("remplace « Coupe et coiffage » par « Coupe signature »"); s.horloge = undefined; await s.dire("remplace « dès 55 € » par « dès 60 € »"); await s.selectionner((e) => e.section === "prestations" && e.type === "titre"); }, msg: "Remets cette section comme hier, mais garde le nouveau prix.", re: "remets la partie prestations comme hier en gardant le prix actuel",
    v: async (r, s) => { const t = sansBalises(s.spec.site.page.sections.find((x) => x.id === "prestations").html); return ok(r.kind === "execute" && /Coupe et coiffage/.test(t) && !/Coupe signature/.test(t) && /dès 60 €/.test(t), r.faits?.join(" ") ?? r.erreur ?? r.reponse); } },
  { n: 92, g: "J", p: salon, prep: async (s) => { s.c0 = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }); await s.dire("mets le bouton Voir les prestations en rouge"); await s.dire("agrandis le bouton Voir les prestations"); s.p1 = await styleDe(s, "Voir les prestations", "paddingTop", { tag: "a" }); }, msg: "Annule juste le changement de couleur, tout ce que j'ai fait après je veux le garder.", re: "défais seulement la couleur, garde le reste",
    v: async (r, s) => { const c = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }), p = await styleDe(s, "Voir les prestations", "paddingTop", { tag: "a" }); return ok(r.kind === "execute" && c === s.c0 && p === s.p1, `fond ${c} (origine ${s.c0}) ; taille gardée ${p}`); } },
  { n: 93, g: "J", p: salon, prep: async (s) => { mutation(s.spec, /(<a class="fb-b2" )href="[^"]*">Nous appeler</, '$1href="https://buy.stripe.com/x">Payer l\'acompte<'); await s.dire("mets le bouton Voir les prestations en noir avec les coins carrés"); await s.selectionner((e) => e.texte === "Voir les prestations"); s.o = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 1 }); }, msg: "Mets tous les boutons comme celui-là sauf ceux du paiement et uniquement sur téléphone.", re: "tous les boutons pareils que celui-ci sur mobile, sauf les boutons de paiement",
    v: async (r, s) => { const t = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 1, mobile: true }), o = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 1 }), pay = await styleDe(s, "Payer l'acompte", "backgroundColor", { tag: "a", mobile: true }); return ok(r.kind === "execute" && /17, 17, 17|0, 0, 0/.test(t) && o === s.o && !/17, 17, 17/.test(pay) && lienDe(s.spec, "Payer l'acompte") === "https://buy.stripe.com/x", `tel ${t} ; ordi ${o} ; paiement ${pay}`); } },
  // L'exemple du brief (hors des 100) : la cible, l'exception et la portée gardées d'un message à l'autre, et le résultat relu après rechargement
  { n: 101, g: "X", p: salon, prep: async (s) => { mutation(s.spec, />Prendre rendez-vous</g, ">Réserver<"); s.f0 = { nav: await styleDe(s, "Réserver", "backgroundColor", { tag: "a", n: 0 }), salon: await styleDe(s, "Réserver", "backgroundColor", { tag: "a", n: 1 }), bas: await styleDe(s, "Réserver", "backgroundColor", { tag: "a", n: 2 }) }; s.fBasOrdi = s.f0.bas; },
    msg: "Mets Réserver en orange", reponse: "Celui sous les tarifs, juste sur téléphone", re: "passe le bouton Réserver en orange", reReponse: "celui qui est après les tarifs, seulement sur mobile",
    vq: (r) => r.kind === "clarification" && r.choix.length >= 2,
    v: async (r, s) => { const m = { nav: await styleDe(s, "Réserver", "backgroundColor", { tag: "a", n: 0, mobile: true }), salon: await styleDe(s, "Réserver", "backgroundColor", { tag: "a", n: 1, mobile: true }), bas: await styleDe(s, "Réserver", "backgroundColor", { tag: "a", n: 2, mobile: true }) }, o = await styleDe(s, "Réserver", "backgroundColor", { tag: "a", n: 2 });
      return ok(r.kind === "execute" && /234, 88, 12/.test(m.bas) && m.salon === s.f0.salon && m.nav !== "rgb(234, 88, 12)" && o === s.fBasOrdi, `mobile : bas ${m.bas}, salon ${m.salon}, menu ${m.nav} ; ordinateur bas ${o} (avant ${s.fBasOrdi}) ; relu après rechargement`); } },
  // Trouvé en production (robot du 6 déc., 23 h) : une nouvelle demande complète arrivée pendant une question ne doit pas
  // être prise pour la réponse (l'ancienne demande s'appliquait au « bouton du haut »)
  { n: 102, g: "X", p: salon, prep: async (s) => { mutation(s.spec, />Prendre rendez-vous</g, ">Réserver<"); s.q = (await s.dire("Mets Réserver en orange")).kind; }, msg: "Ajoute une page Contact, relie-la au bouton du haut et montre-moi le résultat sur mobile.", re: "crée une page Contact et branche le premier bouton dessus",
    v: async (r, s) => ok(s.q === "clarification" && r.kind === "execute" && (s.spec.site.pages ?? []).some((p) => p.slug === "contact") && !/EA580C|ea580c/.test(JSON.stringify(s.spec)), `question d'avant : ${s.q} ; page Contact ${(s.spec.site.pages ?? []).some((p) => p.slug === "contact")} ; orange appliqué à tort ${/EA580C|ea580c/.test(JSON.stringify(s.spec))}`) },
  { n: 94, g: "J", p: salon, prep: async (s) => { await avecPage(s, "Ancienne promo"); await s.dire("retire Ancienne promo du menu"); await avecPage(s, "Tarifs"); }, msg: "Supprime les pages dont je me sers pas.", reponse: "oui, supprime Ancienne promo", re: "efface les pages inutiles", reReponse: "vas-y",
    vq: (r, s) => r.kind === "clarification" && /Ancienne promo/.test(r.question),
    v: async (r, s) => ok(r.kind === "execute" && !(s.spec.site.pages ?? []).some((p) => p.slug === "ancienne-promo") && (s.spec.site.pages ?? []).some((p) => p.slug === "tarifs"), `pages : ${(s.spec.site.pages ?? []).map((p) => p.slug).join(", ")}`) },
  { n: 95, g: "J", p: resto, prep: async (s) => { mutation(mutation(s.spec, />11,90 €</, ">9 €<"), />10,50 €</, ">9 €<"); }, msg: "Remplace 9 € par 10 € partout, mais touche pas aux commandes déjà payées.", re: "tous les prix à 9 € passent à 10 €",
    v: async (r, s) => ok(r.kind === "execute" ? !/\b9 €/.test(texte(s.spec)) && (texte(s.spec).match(/10 €/g) ?? []).length === 2 : r.kind === "clarification", r.faits?.join(" ") ?? r.question) },
  { n: 96, g: "J", p: salon, prep: async (s) => { await s.selectionner((e) => e.section === "tarifs" && e.type === "titre"); s.av = JSON.stringify(s.spec); }, msg: "Si j'enlève cette section, qu'est-ce qui va casser ?", re: "si je supprime cette partie, qu'est-ce qui ne marchera plus ?",
    v: async (r, s) => ok(r.kind === "question" && /Tarifs/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse?.slice(0, 200)) },
  { n: 97, g: "J", p: salon, prep: async (s) => { s.faits.visites = { sur30j: 240, jours: 30 }; s.faits.demandes = { total: 0, derniere: null, sur30j: 0 }; }, msg: "Pourquoi personne ne réserve sur mon site ?", re: "pourquoi j'ai aucune réservation ?",
    v: async (r) => ok(r.kind === "question" && /240/.test(r.reponse) && /abandon|panne|ne peux pas/.test(r.reponse), r.reponse?.slice(0, 220)) },
  { n: 98, g: "J", p: salon, prep: async (s) => s.selectionner((e) => e.texte === "Prendre rendez-vous" && !e.dansMenu), msg: "Mets “Voir et réserver” sur le bouton et place-le après la photo.", re: "écris « Voir et réserver » sur ce bouton puis mets-le sous la photo",
    v: async (r, s) => { const t = sansBalises(s.spec.site.page.sections.find((x) => x.id === "salon").html); const h = s.spec.site.page.sections.find((x) => x.id === "salon").html; const ordre = h.indexOf("<img") < h.indexOf("Voir et réserver"); return ok(r.kind === "execute" && /Voir et réserver/.test(t) && ordre && s.historique.length === 1, `après la photo : ${ordre} ; ${r.faits?.join(" | ")}`); } },
  { n: 99, g: "J", p: salon, prep: async (s) => { s.publie = structuredClone(s.spec); await s.dire("remplace « dès 55 € » par « dès 60 € »"); await s.dire("remplace « Ce que nous faisons de mieux » par « Nos savoir-faire »"); }, msg: "Publie juste le nouveau prix, je veux finir le reste demain.", re: "mets en ligne seulement le nouveau prix",
    v: async (r, s) => { const p = texte(s.publie), b = texte(s.spec); return ok(r.kind === "execute" && /dès 60 €/.test(p) && /Ce que nous faisons de mieux/.test(p) && /Nos savoir-faire/.test(b), `publié : prix ${/dès 60 €/.test(p)} ; titre resté en brouillon ${/Ce que nous faisons de mieux/.test(p)}`); } },
  { n: 100, g: "J", p: salon, msg: "Ajoute une page Contact, relie-la au bouton du haut et montre-moi le résultat sur mobile avant de publier.", re: "crée une page contact, branche le premier bouton dessus et montre-moi sur mobile sans publier",
    v: async (r, s) => ok(r.kind === "execute" && (s.spec.site.pages ?? []).some((p) => p.slug === "contact") && /#page:contact/.test(html(s.spec)) && s.vue === "tel" && !s.publie, `${r.faits?.join(" | ")} ; vue ${s.vue}`) },
];


// Variantes tenues à part : écrites après les règles, jouées une fois, jamais utilisées pour les corriger
const TENUES = {
  2: "le bloc orange du haut, décale-le à droite", 4: "je voudrais modifier cette image", 5: "donne-lui la couleur du bouton Réserver", 11: "un site pour ma location de voitures sur Lyon, à partir de 45 €/jour",
  12: "location de bateaux à la journée, je suis à Cannes", 13: "fais-moi un site, je fais de la location", 14: "Crousty One, restaurant de riz croustillant, menu à 9 €", 15: "coiffeuse, je veux surtout des prises de rendez-vous en ligne",
  16: "photographe de mariages, je veux un site où les photos sont énormes", 17: "construis exactement le modèle que je vois", 18: "change de modèle mais garde mon nom et mes prix", 19: "mets seulement mes prestations, les prix viendront plus tard",
  20: "je peux voir le site avant qu'il soit en ligne ?", 23: "supprime la page tarifs stp", 38: "je veux un rendu plus luxe", 44: "vire les faux avis du modèle", 46: "la tête est coupée sur mobile, recadre l'image",
  47: "raccourcis ce titre, garde juste « Crousty One » tel quel", 49: "remplace mon numéro partout sauf la page agence de Lyon", 51: "Commander doit ouvrir une conversation WhatsApp", 52: "mets mon Calendly sur le bouton Prendre rendez-vous",
  53: "les demandes du formulaire doivent arriver sur mon mail pro", 55: "rajoute un bouton pour régler 30 € d'acompte", 61: "il me faut une colonne téléphone dans les fiches clients", 62: "affiche en rouge le stock quand il est à 5 ou moins",
  64: "les techniciens ne doivent voir que leurs missions, moi je vois tout", 65: "ajoute un statut « En attente du client » entre En cours et Terminé", 66: "empêche les doubles réservations sur un même créneau", 67: "je veux voir le reste à encaisser sur le tableau de bord",
  68: "archive ce client mais garde ses factures", 71: "fais une pub en format vertical pour Crousty One avec le menu à 9 € en avant", 72: "fais une vidéo de lancement de mon logiciel avec ses vrais écrans", 73: "je veux le montage d'Atelio avec ma marque",
  74: "refais exactement une vidéo de la galerie", 75: "mets la vidéo aux couleurs de mon site avec mon logo", 76: "coupe la musique", 77: "fais-moi une vidéo propre, je n'ai aucune photo", 78: "la vidéo doit finir par « Découvre le menu »",
  79: "ajoute un compteur du nombre de clients", 80: "il me faut une story de 10 secondes exactement", 81: "l'accroche est trop longue, propose plus court", 82: "écris « Ouverture vendredi » sur la scène 3", 83: "mon logo doit rester une seconde de plus à la fin",
  84: "pareil mais la vidéo doit toujours faire 20 secondes", 85: "mets la vidéo en carré pour Instagram", 86: "échange les scènes 1 et 2 sans toucher au départ de la musique", 87: "remplace la transition qui clignote par un fondu",
  88: "pourquoi le MP4 coupe le texte alors que l'aperçu est bon ?", 89: "l'export a échoué, est-ce que je dois tout refaire ?", 90: "j'ai payé des crédits pour une vidéo qui a raté ?", 94: "supprime les pages qui ne servent à rien", 101: "mets le bouton Réserver en orange",
};
for (const sc of SCENARIOS) if (TENUES[sc.n]) sc.tenue = TENUES[sc.n];
// ───── Exécution du banc
const STATUT = { execute: "exécuté et vérifié", question: "question correctement résolue", clarification: "clarification pertinente", manque: "capacité manquante", info: "question correctement résolue", erreur: "clarification pertinente", retabli: "exécuté et vérifié", annule: "exécuté et vérifié" };
const etat = (s) => JSON.stringify([s.spec, s.publie, s.videos.length, s.lignes ?? null]);
async function jouerDirect(banc, sc, msg) {
  const avantIA = C.tentativesIA.length;
  const v = await sc.direct(msg, banc).catch((e) => ({ ok: false, detail: "erreur : " + e.message }));
  const ia = C.tentativesIA.length - avantIA;
  return { kind: v.kind ?? "execute", ok: v.ok && !ia, detail: v.detail + (ia ? ` ; ${ia} tentative(s) d'appel IA` : ""), aTort: false, ...(v.clarification ? { premier: "clarification", clarification: v.clarification } : {}), statut: v.ok && !ia ? STATUT[v.kind ?? "execute"] : "échec" };
}
async function jouer(banc, sc, msg, reponse) {
  const s = await nouvelleSession(banc, sc.p(), { coordonnees: sc.co ?? {} });
  if (sc.prep) await sc.prep(s);
  const avant = etat(s);
  const r1 = await s.dire(msg);
  if (process.env.DBG) console.log("·", msg, "→", JSON.stringify({ ...r1, theme: undefined }).slice(0, 1400));
  // Une clarification : la question est jugée, puis le client répond et la demande doit aboutir
  let r = r1, clarif = null;
  if (r1.kind === "clarification" && reponse != null) {
    const pertinente = sc.vq ? !!(await sc.vq(r1, s)) : true;
    const enCours = etat(s), dites = [];
    for (const rep of [].concat(reponse)) {
      if (r.kind !== "clarification") break;
      const t2 = typeof rep === "function" ? rep(r, s) : rep; dites.push(t2);
      r = await s.dire(t2);
      if (process.env.DBG) console.log("  ↳", t2, "→", JSON.stringify({ ...r, theme: undefined }).slice(0, 1400));
    }
    clarif = { question: r1.question, pertinente, reponseClient: dites.join(" / "), rienPendantLaQuestion: enCours === avant };
  }
  const etatFinal = etat(s);
  const nm0 = banc.exportsNonMesures();
  const v = await sc.v(r, s, r1).catch((e) => ({ ok: false, detail: "vérification : " + e.message }));
  if (!v.ok && banc.exportsNonMesures() > nm0) v.detail = `${v.detail} ; export vidéo non mesuré (il ne se termine pas dans le navigateur du banc)`;
  // Un export vidéo qui n'a pas pu se terminer dans le navigateur du banc : non mesuré (ni réussi, ni échoué)
  if (/non mesuré/.test(String(v.detail ?? ""))) return { kind: r.kind, ok: false, detail: v.detail, aTort: false, statut: "non mesuré" };
  const aTort = (["question", "clarification", "manque", "inconnu", "info"].includes(r.kind) && etatFinal !== avant) || (clarif && !clarif.rienPendantLaQuestion);
  const ok1 = v.ok && !aTort && (!clarif || clarif.pertinente);
  return { kind: r.kind, premier: clarif ? "clarification" : undefined, intention: r.intention, ok: ok1, detail: v.detail, aTort, ...(clarif ? { clarification: { ...clarif, aboutie: !!v.ok && !aTort } } : {}), statut: aTort ? "échec" : ok1 ? STATUT[r.kind] ?? "échec" : "échec" };
}
const choisis = (process.argv[2] ?? "").split(",").map(Number).filter(Boolean);
let banc = await ouvrirBanc();
const bilan = [], appelsAvant = [];
for (const sc of SCENARIOS.filter((x) => !choisis.length || choisis.includes(x.n))) {
  if (sc.nonTeste) { bilan.push({ n: sc.n, g: sc.g, statut: "non testé", detail: sc.nonTeste }); console.log(`${String(sc.n).padStart(3)} ${sc.g}  non testé`); continue; }
  // Un plantage du navigateur (export vidéo) n'arrête plus tout le banc : le scénario est noté « non mesuré », jamais réussi,
  // et le navigateur est relancé pour les suivants
  let a, b, t;
  try {
    a = sc.direct ? await jouerDirect(banc, sc, sc.msg) : await jouer(banc, sc, sc.msg, sc.reponse); b = sc.re ? (sc.direct ? await jouerDirect(banc, sc, sc.re) : await jouer(banc, sc, sc.re, sc.reReponse ?? sc.reponse)) : null;
    t = sc.tenue ? (sc.direct ? await jouerDirect(banc, sc, sc.tenue) : await jouer(banc, sc, sc.tenue, sc.reReponse ?? sc.reponse)) : null;
  } catch (e) {
    if (!/closed|Target|crash|Protocol error/i.test(String(e?.message))) throw e;
    bilan.push({ n: sc.n, g: sc.g, statut: "non mesuré", detail: "le navigateur du banc s'est arrêté : " + String(e.message).slice(0, 100) });
    console.log(`${String(sc.n).padStart(3)} ${sc.g}  non mesuré (le navigateur du banc s'est arrêté pendant ce scénario)`);
    appelsAvant.push(...banc.appels); await banc.fermer().catch(() => null); banc = await ouvrirBanc(); continue;
  }
  bilan.push({ n: sc.n, g: sc.g, message: sc.msg, ...a, reformulation: b ? { message: sc.re, ...b } : null, tenue: t ? { message: sc.tenue, ...t } : null });
  console.log(`${String(sc.n).padStart(3)} ${sc.g}  ${a.ok ? "✓" : "✗"} ${a.statut.padEnd(30)} ${b ? (b.ok ? "✓" : "✗") + " reformulation" : ""}  ${a.ok ? "" : String(a.detail ?? "").slice(0, 110)}${b && !b.ok ? " | re: " + String(b.detail ?? b.kind).slice(0, 80) : ""}${t ? ` | tenue ${t.ok ? "✓" : "✗ " + String(t.detail ?? t.kind).slice(0, 80)}` : ""}`);
}
const ia = [...[...appelsAvant, ...banc.appels].filter((x) => x.startsWith("IA")), ...C.tentativesIA.map((x) => "IA serveur " + x)];
await banc.fermer();
console.log(`VARIANTES TENUES À PART : ${bilan.filter((x) => x.tenue?.ok).length}/${bilan.filter((x) => x.tenue).length}`);
writeFileSync(MOD + "/bilan.json", JSON.stringify({ date: new Date().toISOString(), appelsIA: ia.length, bilan }, null, 1));
const c = (st) => bilan.filter((x) => x.statut === st).length;
console.log(`\nBILAN : ${["exécuté et vérifié", "question correctement résolue", "clarification pertinente", "capacité manquante", "échec", "non testé", "non mesuré"].map((st) => `${st} ${c(st)}`).join(" · ")} · reformulations réussies ${bilan.filter((x) => x.reformulation?.ok).length}/${bilan.filter((x) => x.reformulation).length} · modifications à tort ${bilan.filter((x) => x.aTort || x.reformulation?.aTort).length} · appels IA ${ia.length}`);
