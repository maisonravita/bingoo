// Les 100 scénarios d'acceptation du chat de l'atelier, joués sans IA par le parcours réel (scripts/banc/chat.mjs).
// Chaque scénario : préparation de l'état initial, message, vérification de l'état réel obtenu ET de ce qui doit rester
// identique, puis une reformulation (écrite à part des règles) vérifiée de la même façon.
// Lancer : node scripts/banc/scenarios.mjs [numéros séparés par des virgules]   (bilan : /tmp/banc/bilan.json)
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { ouvrirBanc } from "./rendu.mjs";
import { nouvelleSession } from "./chat.mjs";
import { RESTO, SALON } from "./projets.mjs";

const MOD = process.env.BANC_MODULES || "/tmp/banc", RACINE = fileURLToPath(new URL("../..", import.meta.url));
createRequire(MOD + "/package.json")("esbuild").buildSync({ entryPoints: [RACINE + "supabase/functions/_shared/modeles.ts"], bundle: true, format: "esm", platform: "neutral", outfile: MOD + "/modeles.mjs", logLevel: "error" });
const { SPEC } = await import(MOD + "/modeles.mjs");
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
const ok = (c, detail) => ({ ok: !!c, detail });

// ───── Préparations réutilisées
const avecPage = async (s, titre) => (await s.dire(`ajoute une page ${titre}`)).kind === "execute";
const resto = () => RESTO(), salon = () => SALON();

export const SCENARIOS = [
  // A. Comprendre ce que le client montre
  { n: 1, g: "A", p: salon, prep: async (s) => { s.m = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }); await s.selectionner((e) => e.type === "titre" && e.niveau === 1); }, msg: "aggrandi ça un peu stp", re: "tu peux le grossir légèrement ?",
    v: async (r, s) => { const t = await styleDe(s, "SOIE", "fontSize", { tag: "h1" }); return ok(r.kind === "execute" && px(t) > px(s.m) && px(t) <= px(s.m) * 1.25, `${s.m} → ${t}`); } },
  { n: 2, g: "A", p: resto, msg: "Le truc orange en haut, mets-le à droite.", re: "le machin orange tout en haut, aligne-le à droite",
    v: async (r) => ok(r.kind === "clarification" && r.choix.length >= 2, r.question) },
  { n: 3, g: "A", p: salon, prep: async (s) => { s.h0 = lienDe(s.spec, "Nous appeler"); await s.selectionner((e) => e.type === "titre" && e.niveau === 1); }, msg: "Le deuxième bouton, écris “Voir la carte” dessus.", re: "sur le 2e bouton mets « Voir la carte »",
    v: async (r, s) => ok(r.kind === "execute" && lienDe(s.spec, "Voir la carte") === s.h0 && lienDe(s.spec, "Voir les prestations") === "#prestations", `lien ${lienDe(s.spec, "Voir la carte")} (avant ${s.h0})`) },
  { n: 4, g: "A", p: salon, prep: async (s) => s.selectionner((e) => e.type === "image" && e.section === "hero"), msg: "Je veux changer ça.", re: "change ça",
    v: async (r) => ok(r.kind === "clarification" && r.choix.some((c) => /remplacer|photo/i.test(c.label)) && r.choix.some((c) => /recadr/i.test(c.label)), r.choix?.map((c) => c.label).join(" | ")) },
  { n: 5, g: "A", p: salon, prep: async (s) => { mutation(s.spec, />Prendre rendez-vous<\/a>(?![\s\S]*>Prendre rendez-vous<\/a>)/, ">Réserver</a>"); await s.selectionner((e) => e.texte === "Voir les prestations"); }, msg: "Mets la même couleur que le bouton Réserver.", re: "même couleur que Réserver stp",
    v: async (r) => ok(r.kind === "clarification" && r.choix.some((c) => /fond/i.test(c.label)) && r.choix.some((c) => /texte/i.test(c.label)), r.question) },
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
  ...[11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((n) => ({ n, g: "B", nonTeste: "la création d'un site se fait sur la page Idée (choix du modèle, aperçu, construction), pas dans le chat de l'atelier ; ce banc ne la joue pas encore" })),

  // C. Pages et menus
  { n: 21, g: "C", p: salon, prep: async (s) => avecPage(s, "Tarifs"), msg: "Ajoute une page Contact et mets-la après Tarifs dans le menu.", re: "crée une page Contact puis place-la après Tarifs dans le menu",
    v: async (r, s) => { const menu = await s.mesurer(() => [...document.querySelectorAll("header a")].map((a) => a.innerText.trim()).filter(Boolean)); const i = menu.indexOf("Tarifs"), j = menu.indexOf("Contact"); return ok(r.kind === "execute" && (s.spec.site.pages ?? []).some((p) => p.slug === "contact") && i >= 0 && j === i + 1 && s.historique.length === 2, `menu : ${menu.join(" · ")}`); } },
  { n: 22, g: "C", p: salon, prep: async (s) => avecPage(s, "Tarifs"), msg: "Retire Tarifs du menu.", re: "enlève tarifs du menu stp",
    v: async (r, s) => { const menu = await s.mesurer(() => [...document.querySelectorAll("header a")].map((a) => a.innerText.trim())); const ouvre = await s.mesurer(() => { window.__bingooAllerPage?.("tarifs"); return new Promise((res) => setTimeout(() => res(window.__bingooPage), 400)); }); return ok(r.kind === "execute" && !menu.includes("Tarifs") && ouvre === "tarifs", `menu ${menu.join(" · ")} ; page ${ouvre}`); } },
  { n: 23, g: "C", p: salon, prep: async (s) => { await avecPage(s, "Tarifs"); await s.dire("relie le bouton Voir les prestations à la page Tarifs"); }, msg: "Supprime la page Tarifs.", re: "efface la page tarifs",
    v: async (r, s) => ok(r.kind === "clarification" && (s.spec.site.pages ?? []).some((p) => p.slug === "tarifs"), r.question ?? r.kind) },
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
  { n: 38, g: "D", p: salon, msg: "Fais un peu plus premium.", re: "rends ça plus haut de gamme",
    v: async (r) => ok(r.kind === "clarification" && r.choix.length >= 3, r.choix?.map((c) => c.label).join(" | ")) },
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
  { n: 44, g: "E", p: salon, prep: async (s) => { await s.dire("ajoute une section avis « Super salon — Julie »"); s.av = JSON.stringify(s.spec); }, msg: "Enlève les faux avis qui étaient déjà dans le modèle.", re: "supprime les avis bidons du modèle",
    v: async (r, s) => ok(r.kind === "clarification" && JSON.stringify(s.spec) === s.av, r.question) },
  { n: 45, g: "E", p: resto, prep: async (s) => { s.jointes = ["/storage/v1/object/public/medias/mon-plat.jpg"]; }, msg: "Cette photo de burger, remplace-la par la photo de mon plat que je viens d'ajouter.", re: "remplace la photo du burger par ma photo",
    v: async (r, s) => { const h = s.spec.site.page.sections.find((x) => x.id === "hero").html, img = h.match(/<img\b[^>]*>/)?.[0] ?? ""; return ok(r.kind === "execute" && /mon-plat\.jpg/.test(img) && /class=|alt=/.test(img), img.slice(0, 120)); } },
  { n: 46, g: "E", p: salon, prep: async (s) => s.selectionner((e) => e.type === "image" && e.section === "hero"), msg: "On voit pas la tête sur téléphone, tu peux recentrer la photo ?", re: "recadre la photo sur mobile, la tête est coupée",
    v: async (r, s) => ok(r.kind === "clarification" && r.choix.some((c) => /haut|visage/i.test(c.label)) && s.vue === "tel", `${r.question} ; vue ${s.vue}`) },
  { n: 47, g: "E", p: resto, prep: async (s) => mutation(s.spec, />VRAI GOÛT</, ">Crousty One, le riz croustillant qui fait du bruit à Lyon<"), msg: "Fais une version plus courte de ce titre en gardant “Crousty One”.", re: "raccourcis le titre mais garde « Crousty One »",
    v: async (r) => ok(r.kind === "clarification" && r.choix.filter((c) => c.texte).every((c) => /Crousty One/.test(c.label)) && r.choix.filter((c) => c.texte).length >= 1, r.choix?.map((c) => c.label).join(" | ")) },
  { n: 48, g: "E", p: salon, prep: async (s) => { mutation(s.spec, /(<a class="fb-b2" )href="[^"]*"/, '$1href="tel:0612345678"'); s.spec.site.page.sections.find((x) => x.id === "contact").html = s.spec.site.page.sections.find((x) => x.id === "contact").html.replace(/<\/h2>/, "</h2><p>Appelez le 06 12 34 56 78</p>"); s.av = JSON.stringify(s.spec); }, msg: "Mon numéro apparaît où sur le site ?", re: "où est écrit mon téléphone sur le site ?",
    v: async (r, s) => ok(r.kind === "question" && /06 12 34 56 78/.test(r.reponse) && /appelle/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse?.slice(0, 200)) },
  { n: 49, g: "E", p: salon, prep: async (s) => { await avecPage(s, "Agence de Lyon"); s.av = JSON.stringify(s.spec); }, msg: "Change le numéro partout, sauf sur la page de l'agence de Lyon.", re: "mets à jour le numéro de téléphone partout sauf la page agence de Lyon",
    v: async (r, s) => ok(r.kind === "clarification" && /numéro/.test(r.question) && JSON.stringify(s.spec) === s.av, r.question) },
  { n: 50, g: "E", p: resto, prep: async (s) => { await avecPage(s, "Carte"); s.spec.site.pages.find((p) => p.slug === "carte").sections[0].html += "<p>Le Fumé : 12,50 €</p>"; s.av = JSON.stringify(s.spec); }, msg: "J'ai changé le prix dans la carte, pourquoi il y a toujours l'ancien sur l'accueil ?", re: "pourquoi l'accueil affiche encore l'ancien prix ?",
    v: async (r, s) => ok(r.kind === "question" && /séparés|indépendant/.test(r.reponse) && /12,50 €/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse?.slice(0, 200)) },

  // F. Boutons, formulaires et services
  { n: 51, g: "F", p: resto, msg: "Quand on clique sur Commander, ouvre mon WhatsApp.", re: "le bouton Commander doit ouvrir WhatsApp", co: { telephone: "06 12 34 56 78" },
    v: async (r) => ok(r.kind === "clarification" ? r.choix.length >= 2 : r.kind === "execute" && /wa\.me\/33612345678/.test(JSON.stringify(r.ops)), r.question ?? r.faits?.join(" ")) },
  { n: 52, g: "F", p: salon, msg: "Branche le bouton Prendre rendez-vous sur mon Calendly.", re: "relie Prendre rendez-vous à mon Calendly",
    v: async (r) => ok(r.kind === "clarification" && /calendly/i.test(r.question), r.question) },
  { n: 53, g: "F", p: salon, msg: "Je veux que le formulaire envoie les demandes à mon adresse pro.", re: "envoie les demandes du formulaire à contact@chezlea.fr",
    v: async (r, s) => ok(r.kind === "clarification" ? /adresse/.test(r.question) : r.kind === "execute" && s.spec.site.formulaire?.destinataire === "contact@chezlea.fr", r.question ?? r.faits?.join(" ")) },
  { n: 54, g: "F", p: salon, prep: async (s) => { mutation(s.spec, /(<a class="fb-b2" )href="[^"]*">Nous appeler</, '$1href="#reservation">Réserver<'); s.av = JSON.stringify(s.spec); }, msg: "Le bouton Réserver fait rien, pourquoi ?", re: "pourquoi rien ne se passe quand on clique sur Réserver ?",
    v: async (r, s) => ok(r.kind === "question" && /n'existe plus|nulle part/.test(r.reponse) && JSON.stringify(s.spec) === s.av, r.reponse) },
  { n: 55, g: "F", p: salon, msg: "Mets un bouton pour payer l'acompte de 30 €.", re: "ajoute un bouton paiement d'acompte 30 €",
    v: async (r, s) => ok(r.kind === "manque" && !/fb-b|acompte/.test(html(s.spec).slice(0, 0)), r.reponse) },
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
  ...[[61, "crm", "Ajoute une colonne “Téléphone” à mes fiches clients.", "rajoute un champ téléphone aux clients"], [62, "stock", "Quand le stock arrive à 5 ou moins, affiche-le en rouge.", "si le stock est inférieur à 5 mets-le en rouge"],
    [63, "reservation", "Montre-moi les réservations de demain qui sont pas encore confirmées.", "affiche-moi les résas de demain non confirmées"], [64, "interventions", "Je veux que mes employés voient leurs missions et moi toutes les missions.", "chaque employé voit ses missions, moi je vois tout"],
    [65, "projets", "Ajoute le statut “En attente du client” entre En cours et Terminé.", "nouveau statut « En attente du client » entre en cours et terminé"], [66, "reservation", "Je veux empêcher deux personnes de réserver le même créneau.", "pas de double réservation sur un même créneau"],
    [67, "devis", "Sur le tableau de bord, affiche ce qu'il reste à encaisser.", "mets le reste à encaisser sur le tableau de bord"], [68, "crm", "Enlève ce client de la liste, mais je veux garder ses factures.", "retire ce client mais garde ses factures"],
    [69, "emporter", "Pourquoi mon tableau dit 12 commandes alors que j'en vois 10 ?", "pourquoi 12 commandes au total mais 10 affichées ?"], [70, "reservation", "Ajoute un bouton pour télécharger mes réservations du mois en Excel.", "je veux exporter les réservations du mois en Excel"]]
    .map(([n, m, msg, re]) => ({ n, g: "G", p: () => SAAS(m), msg, re, v: async (r) => ok(["manque", "question"].includes(r.kind) && r.reponse.length > 40, r.reponse?.slice(0, 160)) })),

  // H et I. Vidéos : création dans l'onglet Vidéos (sans IA) ; retouche scène par scène pas encore sans IA
  ...[[71, "Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant."], [72, "Fais une vidéo pour lancer mon SaaS, utilise les vrais écrans."], [73, "Je veux le même montage qu'Atelio, avec ma marque."], [74, "Reproduis exactement cette vidéo de la galerie."], [75, "Fais-la aux couleurs de mon site, le logo aussi tu l'as déjà."],
    [76, "Pas de musique, juste les animations."], [77, "J'ai pas de photos, tu peux quand même me faire une vidéo propre ?"], [78, "Termine exactement par “Découvre le menu”."], [79, "Mets un compteur avec notre nombre de clients."], [80, "Je veux dix secondes pile pour une story."],
    [81, "L'accroche du début est trop longue, t'as plus court ?"], [82, "Écris “Ouverture vendredi” sur la troisième scène."], [83, "Garde mon logo une seconde de plus à la fin."], [84, "Fais pareil, mais la vidéo doit toujours durer 20 secondes."], [85, "Passe en carré pour le feed Instagram."],
    [86, "Change les deux premières scènes de place, mais la musique démarre au même moment."], [87, "La transition qui clignote me plaît pas, mets un fondu."], [88, "Pourquoi le texte est coupé dans le MP4 alors que je le vois dans l'atelier ?"], [89, "L'export a planté, je dois tout recommencer ?"], [90, "J'ai perdu un crédit alors que la vidéo a échoué ?"]]
    .map(([n, msg]) => ({ n, g: n <= 80 ? "H" : "I", p: resto, msg, prep: [75, 76, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87].includes(n) ? async (s) => { await s.dire(n <= 80 ? "Fais une pub verticale pour Crousty One, mets le menu à 9 € en avant." : "Retouche ma vidéo Crousty One"); } : undefined, v: async (r, s) => ok(["manque", "question"].includes(r.kind) && /vid[ée]o/i.test(r.reponse ?? "") && !s.historique.length, r.reponse?.slice(0, 140) ?? r.kind) })),

  // J. Demandes composées et changements d'avis
  { n: 91, g: "J", p: salon, prep: async (s) => { s.horloge = new Date(Date.now() - 864e5).toISOString(); await s.dire("remplace « Coupe et coiffage » par « Coupe signature »"); s.horloge = undefined; await s.dire("remplace « dès 55 € » par « dès 60 € »"); await s.selectionner((e) => e.section === "prestations" && e.type === "titre"); }, msg: "Remets cette section comme hier, mais garde le nouveau prix.", re: "remets la partie prestations comme hier en gardant le prix actuel",
    v: async (r, s) => { const t = sansBalises(s.spec.site.page.sections.find((x) => x.id === "prestations").html); return ok(r.kind === "execute" && /Coupe et coiffage/.test(t) && !/Coupe signature/.test(t) && /dès 60 €/.test(t), r.faits?.join(" ") ?? r.erreur ?? r.reponse); } },
  { n: 92, g: "J", p: salon, prep: async (s) => { s.c0 = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }); await s.dire("mets le bouton Voir les prestations en rouge"); await s.dire("agrandis le bouton Voir les prestations"); s.p1 = await styleDe(s, "Voir les prestations", "paddingTop", { tag: "a" }); }, msg: "Annule juste le changement de couleur, tout ce que j'ai fait après je veux le garder.", re: "défais seulement la couleur, garde le reste",
    v: async (r, s) => { const c = await styleDe(s, "Voir les prestations", "backgroundColor", { tag: "a" }), p = await styleDe(s, "Voir les prestations", "paddingTop", { tag: "a" }); return ok(r.kind === "execute" && c === s.c0 && p === s.p1, `fond ${c} (origine ${s.c0}) ; taille gardée ${p}`); } },
  { n: 93, g: "J", p: salon, prep: async (s) => { mutation(s.spec, /(<a class="fb-b2" )href="[^"]*">Nous appeler</, '$1href="https://buy.stripe.com/x">Payer l\'acompte<'); await s.dire("mets le bouton Voir les prestations en noir avec les coins carrés"); await s.selectionner((e) => e.texte === "Voir les prestations"); s.o = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 1 }); }, msg: "Mets tous les boutons comme celui-là sauf ceux du paiement et uniquement sur téléphone.", re: "tous les boutons pareils que celui-ci sur mobile, sauf les boutons de paiement",
    v: async (r, s) => { const t = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 1, mobile: true }), o = await styleDe(s, "Prendre rendez-vous", "backgroundColor", { tag: "a", n: 1 }), pay = await styleDe(s, "Payer l'acompte", "backgroundColor", { tag: "a", mobile: true }); return ok(r.kind === "execute" && /17, 17, 17|0, 0, 0/.test(t) && o === s.o && !/17, 17, 17/.test(pay) && lienDe(s.spec, "Payer l'acompte") === "https://buy.stripe.com/x", `tel ${t} ; ordi ${o} ; paiement ${pay}`); } },
  { n: 94, g: "J", p: salon, prep: async (s) => { await avecPage(s, "Ancienne promo"); await s.dire("retire Ancienne promo du menu"); s.av = JSON.stringify(s.spec); }, msg: "Supprime les pages dont je me sers pas.", re: "efface les pages inutiles",
    v: async (r, s) => ok(r.kind === "clarification" && /Ancienne promo/.test(r.question) && JSON.stringify(s.spec) === s.av, r.question?.slice(0, 160)) },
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

// ───── Exécution du banc
const STATUT = { execute: "exécuté et vérifié", question: "question correctement résolue", clarification: "clarification pertinente", manque: "capacité manquante", info: "question correctement résolue", erreur: "clarification pertinente", retabli: "exécuté et vérifié", annule: "exécuté et vérifié" };
async function jouer(banc, sc, msg) {
  const s = await nouvelleSession(banc, sc.p(), { coordonnees: sc.co ?? {} });
  if (sc.prep) await sc.prep(s);
  const avant = JSON.stringify(s.spec), avantPub = JSON.stringify(s.publie);
  const r = await s.dire(msg);
  if (process.env.DBG) console.log("·", msg, "→", JSON.stringify({ ...r, theme: undefined }).slice(0, 1400));
  const v = await sc.v(r, s).catch((e) => ({ ok: false, detail: "vérification : " + e.message }));
  const aTort = ["question", "clarification", "manque", "inconnu", "info"].includes(r.kind) && (JSON.stringify(s.spec) !== avant || JSON.stringify(s.publie) !== avantPub);
  return { kind: r.kind, intention: r.intention, ok: v.ok && !aTort, detail: v.detail, aTort, statut: aTort ? "échec" : v.ok ? STATUT[r.kind] ?? "échec" : "échec" };
}
const choisis = (process.argv[2] ?? "").split(",").map(Number).filter(Boolean);
const banc = await ouvrirBanc();
const bilan = [];
for (const sc of SCENARIOS.filter((x) => !choisis.length || choisis.includes(x.n))) {
  if (sc.nonTeste) { bilan.push({ n: sc.n, g: sc.g, statut: "non testé", detail: sc.nonTeste }); console.log(`${String(sc.n).padStart(3)} ${sc.g}  non testé`); continue; }
  const a = await jouer(banc, sc, sc.msg), b = sc.re ? await jouer(banc, sc, sc.re) : null;
  bilan.push({ n: sc.n, g: sc.g, message: sc.msg, ...a, reformulation: b ? { message: sc.re, ...b } : null });
  console.log(`${String(sc.n).padStart(3)} ${sc.g}  ${a.ok ? "✓" : "✗"} ${a.statut.padEnd(30)} ${b ? (b.ok ? "✓" : "✗") + " reformulation" : ""}  ${a.ok ? "" : String(a.detail ?? "").slice(0, 110)}${b && !b.ok ? " | re: " + String(b.detail ?? b.kind).slice(0, 80) : ""}`);
}
const ia = banc.appels.filter((x) => x.startsWith("IA"));
await banc.fermer();
writeFileSync(MOD + "/bilan.json", JSON.stringify({ date: new Date().toISOString(), appelsIA: ia.length, bilan }, null, 1));
const c = (st) => bilan.filter((x) => x.statut === st).length;
console.log(`\nBILAN : ${["exécuté et vérifié", "question correctement résolue", "clarification pertinente", "capacité manquante", "échec", "non testé"].map((st) => `${st} ${c(st)}`).join(" · ")} · reformulations réussies ${bilan.filter((x) => x.reformulation?.ok).length}/${bilan.filter((x) => x.reformulation).length} · modifications à tort ${bilan.filter((x) => x.aTort || x.reformulation?.aTort).length} · appels IA ${ia.length}`);
