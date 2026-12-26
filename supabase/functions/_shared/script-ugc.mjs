// Ce qu'un script de vidéo doit respecter AVANT de payer le rendu : une accroche courte, une vraie démonstration racontée telle qu'elle se passe, un appel à l'action,
// un angle neuf. Partagé par le Studio (écriture), le montage (choix du geste) et le contrôle qualité. Aucun appel à l'IA ici.
import { SIGNES_MAX, fauxTemoignage } from "./duree-ugc.mjs";
export const plat = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const VIDES = new Set("avec dans pour plus sans tout tous toute cette votre notre leur leurs elle elles nous vous etre avoir fait faire comme quand mais donc encore aussi chaque deja meme apres avant depuis".split(" "));
/** Racines utiles d'une phrase (« relancer », « relance », « relancé » se répondent). */
export const racines = (t) => new Set(plat(t).split(" ").filter((m) => m.length > 3 && !VIDES.has(m)).map((m) => m.slice(0, 5)));
export const commun = (a, b) => [...a].filter((x) => b.has(x)).length;
/** Note d'une démonstration pour ce qui est dit : le bouton nommé d'abord, puis l'écran, puis ce qui change. 0 : rien à voir. */
export function accord(demo, dit, montre = "") {
  const v = racines(dit), m = racines(montre), g = racines(`${demo.geste} ${demo.confirme ?? ""}`), t = racines(demo.titre), e = racines(`${demo.apres} ${demo.sur ?? ""}`);
  const n = commun(g, v) * 5 + commun(g, m) * 2 + commun(t, v) * 2 + (t.size && commun(t, m) === t.size ? 3 : 0) + Math.min(3, commun(e, v));
  if (!n) return 0; const client = /\b(ton|ta|votre) client\w*\b|\bil (lit|clique|touche|ouvre|accepte)|le client|client accepte/i.test(dit); return n + (demo.client ? (client ? 3 : -2) : 0) - (demo.onglet ? 1 : 0) - (/^(nouve|ajout)/i.test(demo.geste) && !/nouve|ajout|cr[ée]/i.test(dit) ? 3 : 0);
}
/** Les démonstrations présentées à l'IA : celles qui prouvent quelque chose d'abord (un statut change, le client répond), une fenêtre qui s'ouvre ensuite. */
export const rangerDemos = (demos) => { const force = (d) => (d.client ? 4 : 0) + (d.avant && !d.onglet ? 3 : 0) + (/envoy|accept|pay[ée]|valid|relanc|confirm|fait|termin/i.test(`${d.geste} ${d.apres}`) ? 3 : 0) - (/refus/i.test(d.geste) ? 6 : 0) - (/^(nouve|ajout)/i.test(d.geste) ? 1 : 0); return [...(demos ?? [])].filter((d) => d?.geste && d?.ecran).sort((a, b) => force(b) - force(a)).slice(0, 10); };
export const decrireDemo = (d) => `n° ${d.n} — écran « ${d.titre} »${d.client ? " (page que TON CLIENT ouvre par son lien, sans compte)" : ""} : on touche « ${d.geste} »${d.confirme ? ` puis « ${d.confirme} »` : ""}${d.avant ? ` ; avant : ${d.avant}` : ""} ; après : ${d.apres}`;
const mots = (t) => String(t ?? "").trim().split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m));
/** Remet le script d'aplomb sans rien inventer : texte complet = ce que disent les plans ; chaque plan porte la démonstration réelle qu'il cite. */
export function relierScript(script, demos) {
  const plans = (Array.isArray(script?.plans) ? script.plans : []).map((p) => { const n = Number(p?.demo?.n ?? p?.demo), d = n ? (demos ?? []).find((x) => x.n === n) : null; return { ...p, a_dire: String(p?.a_dire ?? "").trim(), demo: d ? { n: d.n, ecran: d.ecran, titre: d.titre, geste: d.geste, ...(d.confirme ? { confirme: d.confirme } : {}) } : null }; }).filter((p) => p.a_dire);
  return { ...script, plans, accroche: plans[0]?.a_dire ?? script?.accroche, texte_complet: plans.map((p) => p.a_dire).join(" ") };
}
/** Défauts d'un script relié, en phrases que l'IA peut corriger. Vide : il peut partir au rendu. deja : scripts précédents du même SaaS. */
export function defautsScript(script, { nom = "", demos = [], deja = [], formules = [] } = {}) {
  const P = script?.plans ?? [], D = P.filter((p) => p.demo), out = [], t = script?.texte_complet ?? "";
  if (P.length < 3) return ["il faut au moins trois plans : l'accroche, la démonstration, l'appel à l'action"];
  if (mots(P[0].a_dire).length > 10 || P[0].a_dire.length > 62) out.push(`l'accroche doit tenir en 9 mots au plus : « ${P[0].a_dire} »`);
  if (P[0].demo) out.push("le premier plan montre le présentateur, sans démonstration"); if (P.at(-1).demo) out.push("le dernier plan est l'appel à l'action, sans démonstration");
  if (t.length > SIGNES_MAX) out.push(`le texte fait ${t.length} caractères, il en faut ${SIGNES_MAX - 20} au plus`); if (t.length < 170) out.push(`le texte fait ${t.length} caractères, il en faut 200 au moins`);
  if (demos.length) {
    if (!D.length) out.push("aucun plan ne cite de démonstration par son numéro");
    for (const p of D) { const d = demos.find((x) => x.n === p.demo.n); if (d && accord(d, p.a_dire) < 5) out.push(`le plan « ${p.a_dire.slice(0, 80)} » ne raconte pas sa démonstration (on y touche « ${d.geste} »)`); if (p.a_dire.length < 45) out.push(`le plan « ${p.a_dire} » est trop court pour montrer le geste et son résultat (45 caractères au moins)`); }
    if (new Set(D.map((p) => p.demo.n)).size < D.length) out.push("la même démonstration sert deux fois");
    const vues = new Set(deja.flatMap((s) => (s?.plans ?? []).map((p) => p?.demo && `${p.demo.ecran}|${p.demo.geste}`).filter(Boolean))), libres = demos.filter((d) => !vues.has(`${d.ecran}|${d.geste}`));
    if (libres.length && D.length && D.every((p) => vues.has(`${p.demo.ecran}|${p.demo.geste}`))) out.push(`une autre vidéo montre déjà ce geste ; prends par exemple la démonstration ${libres.slice(0, 4).map((d) => "n° " + d.n).join(", ")}`);
  }
  const a = racines(P[0].a_dire); for (const s of deja) { const b = racines(s?.accroche); if (a.size > 1 && commun(a, b) / Math.min(a.size, b.size || 9) > 0.6) { out.push(`l'accroche répète une vidéo précédente : « ${s.accroche} »`); break; } }
  const f = plat(P.at(-1).a_dire), n = plat(nom); if (n && !f.includes(n)) out.push(`l'appel à l'action doit nommer ${nom}`); if (!/\b(lien|essaie|essayez|teste|testez|decouvre|decouvrez|commence|commencez)\b/.test(f)) out.push("l'appel à l'action doit dire quoi faire (« lien en bio »)");
  if (/\bgratuit/i.test(t)) out.push("n'annonce rien de gratuit"); const prix = formules.map((x) => Number(x?.prix)).filter((x) => x > 0), dit = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:€|euros?)/gi)].map((m) => Number(m[1].replace(",", "."))); for (const x of dit) if (prix.length && !prix.includes(x)) out.push(`${x} € n'est pas un prix du logiciel (${prix.join(", ")} €)`);
  const vecu = fauxTemoignage([script?.accroche, t, script?.legende]); if (vecu.length) out.push(`le présentateur est généré par IA, il ne parle pas comme un client (ni « je » ni « moi », aucun client nommé) : ${vecu.map((x) => `« ${x} »`).join(" ; ")}`);
  return out;
}

/** Les trois vidéos ensemble, avant de les annoncer : un seul présentateur, trois accroches, trois démonstrations. Rend les défauts en clair. */
export function verifierLot(videos) {
  const S = (videos ?? []).map((v) => v?.script ?? {}), gestes = S.map((s) => (s.plans ?? []).filter((p) => p?.demo).map((p) => `${p.demo.ecran}|${p.demo.geste}`)), net = (t) => String(t ?? "").toLowerCase().replace(/[^a-zà-ÿ0-9]+/g, " ").trim();
  return [new Set(S.map((s) => s.presentateur?.id ?? "")).size > 1 && "le présentateur change d'une vidéo à l'autre", new Set(S.map((s) => net(s.accroche))).size < S.length && "deux vidéos commencent pareil",
    gestes.some((g) => !g.length) && "une vidéo ne montre pas le logiciel en action", new Set(gestes.map((g) => g[0])).size < gestes.length && "deux vidéos montrent le même geste"].filter(Boolean);
}
