// Découverte de SaaS à grande échelle, sans IA :
// 1. la liste publique Tranco (le million de sites les plus visités, recalculée chaque jour) remplit saas_candidats ;
// 2. chaque candidat est trié par une simple lecture de son accueil (tarifs, inscription, prix au mois…) : gratuit ;
// 3. seuls les sites qui ressemblent à un SaaS entrent dans l'Explorer, où l'IA les lit (sous plafond quotidien).
import { admin } from "./core.ts";
import { safeFetchText } from "./safefetch.ts";
import { saasAdd } from "./saas-base.ts";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

// Sites qui ne sont jamais des SaaS à suivre : administrations, écoles, médias de masse, réseaux, infrastructures
const EXCLU = /\.(gov|gouv\.fr|edu|mil|int|ac\.[a-z]{2}|gov\.[a-z]{2}|edu\.[a-z]{2})$|(^|\.)(google|facebook|instagram|whatsapp|youtube|wikipedia|amazon|apple|microsoft|twitter|x|tiktok|netflix|yahoo|bing|baidu|yandex|akamai|cloudflare|amazonaws|googleapis|gstatic|doubleclick|fbcdn|cdn|porn|xxx|casino|bet|fastly|b-cdn|bunnycdn|edgekey|edgesuite|azureedge|cloudfront|crashlytics|appsflyer|adjust|branch|onelink)[.-]|\.(workers|pages|vercel|netlify|herokuapp|github|gitlab|web|firebaseapp|azurewebsites|myshopify|wixsite|webflow|blogspot|wordpress)\.(dev|app|io|com|net)$|^(cloud\.microsoft|bit\.ly|t\.co|linktr\.ee)$/;
const TLD_EXCLU = /\.(cn|ru|kr|jp|tw|ir|vn|th|id|tr|by|kz|ua)$/;

/** Ajoute à saas_candidats les sites de rang [debut, fin) de la dernière liste Tranco. */
export async function decouvrirImport(debut: number, fin: number) {
  const meta = await (await fetch("https://tranco-list.eu/api/lists/date/latest")).json();
  const r = await fetch(`https://tranco-list.eu/download/${meta.list_id}/${fin}`);
  if (!r.ok) throw new Error(`Tranco ${r.status}`);
  const lignes = (await r.text()).split("\n");
  const lot: { domaine: string; rang: number }[] = [];
  for (const l of lignes) {
    const [rg, d] = l.trim().split(",");
    const rang = Number(rg);
    if (!d || !(rang >= debut && rang < fin)) continue;
    const dom = d.toLowerCase();
    if (EXCLU.test(dom) || TLD_EXCLU.test(dom) || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(dom)) continue;
    lot.push({ domaine: dom, rang });
  }
  let ajoutes = 0;
  for (let i = 0; i < lot.length; i += 5000) {
    const { data } = await admin.from("saas_candidats").upsert(lot.slice(i, i + 5000), { onConflict: "domaine", ignoreDuplicates: true }).select("domaine");
    ajoutes += data?.length ?? 0;
  }
  return { liste: meta.list_id, lus: lot.length, ajoutes };
}

/** Note « ressemble à un SaaS » d'une page d'accueil, sans IA. */
export function noteSaas(html: string) {
  const h = html.toLowerCase();
  const liens = [...h.matchAll(/href=["']([^"'#]{1,200})["']/g)].map((m) => m[1]);
  const a = (re: RegExp) => re.test(h);
  const tarifs = liens.some((u) => /\/(pricing|tarifs?|prix|plans|price|preise|precios|prezzi)(\/|\?|$|\.html)/.test(u));
  const inscription = a(/(sign ?up|get started|start (your )?(free|trial)|free trial|try (it )?(for )?free|essai gratuit|essayer gratuitement|commencer gratuitement|cr[ée]er (un|mon) compte|book a demo|request a demo|demander une d[ée]mo|get a demo|kostenlos testen|prueba gratis)/);
  const connexion = a(/(log ?in|sign ?in|se connecter|connexion|anmelden|iniciar sesi)/) || liens.some((u) => /^https?:\/\/(app|dashboard|my|portal|console)\./.test(u) || /\/(login|signin|app)(\/|$)/.test(u));
  const mensuel = a(/(\/ ?month|per month|\/ ?mo\b|par mois|\/ ?mois|per user|par utilisateur|billed (monthly|annually)|factur[ée] (mensuellement|annuellement)|pro Monat|al mes)/);
  const logiciel = [/\bsaas\b/, /software|logiciel/, /platform|plateforme/, /\bapi\b/, /integrations?|int[ée]grations?/, /dashboard|tableau de bord/, /automat/, /workflow/, /\bcrm\b/, /\bteams?\b|[ée]quipes?/].filter((re) => re.test(h)).length;
  const boutique = a(/(add to (cart|bag)|ajouter au panier|in den warenkorb|a[ñn]adir al carrito|\/cart\b|\/panier\b|woocommerce|shopify\.com\/s\/files)/);
  const media = a(/(breaking news|derni[èe]res? (infos|actualit)|horoscope|recettes? de|lottery|casino|porn|escort)/);
  let note = (tarifs ? 3 : 0) + (inscription ? 2 : 0) + (connexion ? 1 : 0) + (mensuel ? 2 : 0) + Math.min(3, logiciel);
  if (boutique) note -= 4;
  if (media) note -= 6;
  // Appli web (outil en ligne) : compte utilisateur + vocabulaire d'outil + offre payante (premium, crédits, à vie)
  const outil = a(/(upgrade|go pro|premium|credits?|cr[ée]dits|lifetime|[àa] vie|one-time|paiement unique)/) && a(/(online|en ligne|in your browser|dans (ton|votre) navigateur|upload|t[ée]l[ée]verse|g[ée]n[ée]r|convert|[ée]diteur|editor|create|cr[ée]er)/);
  const ok = !media && ((note >= 6 && (tarifs || mensuel) && (inscription || connexion)) || (!boutique && outil && (inscription || connexion) && logiciel >= 1));
  return { note, ok };
}

/** Trie les prochains candidats (meilleurs rangs d'abord). Renvoie le nombre de SaaS ajoutés à l'Explorer. */
export async function decouvrirTri(n = 240, maxMs = 100_000) {
  const t0 = Date.now();
  // Tri interrompu (fonction arrêtée) : ses sites reviennent dans la file au bout de 10 minutes
  await admin.from("saas_candidats").update({ statut: "a_tester" }).eq("statut", "en_test").lt("at", new Date(Date.now() - 600_000).toISOString());
  const { data } = await admin.from("saas_candidats").select("domaine").eq("statut", "a_tester").order("rang").limit(n);
  const doms = (data ?? []).map((x) => x.domaine);
  if (!doms.length) return { testes: 0, saas: 0 };
  // Réservés tout de suite : deux tris qui se chevauchent ne testent pas les mêmes sites
  await admin.from("saas_candidats").update({ statut: "en_test", at: new Date().toISOString() }).in("domaine", doms);
  const res: { domaine: string; statut: string; note: number | null }[] = [];
  let i = 0;
  const ouvrier = async () => {
    while (i < doms.length && Date.now() - t0 < maxMs) {
      const d = doms[i++];
      try {
        const r = await safeFetchText(`https://${d}`, { headers: { "user-agent": UA, accept: "text/html", "accept-language": "fr-FR,fr;q=0.9,en;q=0.8" } }, 600_000, 8000);
        if (!r.ok || !r.type.includes("html")) { res.push({ domaine: d, statut: "erreur", note: null }); continue; }
        const x = noteSaas(r.text);
        res.push({ domaine: d, statut: x.ok ? "saas" : "non", note: x.note });
      } catch { res.push({ domaine: d, statut: "erreur", note: null }); }
    }
  };
  await Promise.all(Array.from({ length: 30 }, ouvrier));
  const at = new Date().toISOString();
  // Une seule requête : l'upsert ne réécrit que les colonnes fournies
  if (res.length) await admin.from("saas_candidats").upsert(res.map((x) => ({ ...x, at })), { onConflict: "domaine" });
  // Ceux qu'on n'a pas eu le temps de tester reviennent dans la file
  const faits = new Set(res.map((x) => x.domaine));
  const restants = doms.filter((d) => !faits.has(d));
  if (restants.length) await admin.from("saas_candidats").update({ statut: "a_tester" }).in("domaine", restants);
  const trouves = res.filter((x) => x.statut === "saas").map((x) => x.domaine);
  const ajoutes = trouves.length ? await saasAdd(trouves, "decouverte:tranco") : 0;
  return { testes: res.length, saas: trouves.length, ajoutes };
}

/** Importe la bibliothèque de SaaS à succès (preuve sourcée) : ajoutés à l'Explorer, lus en priorité par l'IA. */
export async function succesImport() {
  const { SUCCES } = await import("./succes-data.ts");
  const doms = SUCCES.map((x) => x.domaine);
  const { data: deja } = await admin.from("saas").select("id, domaine, statut").in("domaine", doms);
  const par = new Map((deja ?? []).map((x) => [x.domaine, x]));
  let ajoutes = 0, maj = 0;
  for (const x of SUCCES) {
    const succes = { preuve: x.preuve, source: x.source, type: x.type, montant: x.montant };
    const e = par.get(x.domaine);
    if (e) {
      await admin.from("saas").update({ succes, ...(["illisible", "a_lire"].includes(e.statut) ? { statut: "a_lire", essais: 0 } : {}) }).eq("id", e.id);
      maj++;
    } else {
      const { error } = await admin.from("saas").insert({ domaine: x.domaine, nom: x.nom, source: "recherche:succes", succes });
      if (!error) ajoutes++;
    }
  }
  return { total: SUCCES.length, ajoutes, maj };
}

/** Trafic de la semaine : le classement Tranco du jour pour les SaaS de la base. Un écart fort (×1,5 ou plus, ou l'entrée /
 *  la sortie des 500 000 premiers) devient un événement « trafic_hausse » / « trafic_baisse » pour la veille du lundi. */
export async function traficMaj() {
  const meta = await (await fetch("https://tranco-list.eu/api/lists/date/latest")).json();
  const r = await fetch(`https://tranco-list.eu/download/${meta.list_id}/500000`);
  if (!r.ok) throw new Error(`Tranco ${r.status}`);
  const rang = new Map<string, number>();
  for (const l of (await r.text()).split("\n")) { const [rg, d] = l.trim().split(","); if (d) rang.set(d.toLowerCase(), Number(rg)); }
  let lus = 0, maj = 0, evts = 0;
  for (let from = 0; ; from += 1000) {
    const { data } = await admin.from("saas").select("id, domaine, rang_tranco").eq("statut", "ok").order("id").range(from, from + 999);
    if (!data?.length) break;
    lus += data.length;
    const ev: { saas_id: string; type: string; avant: string; apres: string }[] = [];
    for (const s of data as { id: string; domaine: string; rang_tranco: number | null }[]) {
      const n = rang.get(s.domaine.replace(/^www\./, "")) ?? null, a = s.rang_tranco;
      // Les petites variations quotidiennes ne comptent pas : seulement ±10 % ou l'entrée / la sortie du classement
      if (n === a || (a && n && Math.max(a / n, n / a) < 1.1)) continue;
      if (a && n ? Math.max(a / n, n / a) >= 1.5 : (a || n)) ev.push({ saas_id: s.id, type: !a || (n && n < a) ? "trafic_hausse" : "trafic_baisse", avant: a ? `N° ${a.toLocaleString("fr-FR")}` : "hors classement", apres: n ? `N° ${n.toLocaleString("fr-FR")}` : "hors classement" });
      await admin.from("saas").update({ rang_tranco: n, ...(n ? { rang_web: n } : {}) }).eq("id", s.id);
      maj++;
    }
    if (ev.length) { await admin.from("saas_evenements").insert(ev); evts += ev.length; }
  }
  return { liste: meta.list_id, lus, maj, evenements: evts };
}

