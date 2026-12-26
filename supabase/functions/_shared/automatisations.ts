// Automatisations d'un logiciel : « quand une fiche est créée ou modifiée dans telle liste (et que telle condition est vraie),
// alors… ». Tout est déclaratif (aucun code du membre n'est exécuté) et tourne côté serveur, dans l'espace de l'utilisateur.
// Garde-fous : 12 automatisations par projet, 3 actions chacune, une action d'automatisation n'en déclenche jamais une autre.
import { liensVrais } from "./liens-vrais.mjs";
export { liensVrais };
export type Condition = { champ: string; op: "=" | "!=" | "contient" | ">" | "<" | "rempli"; valeur?: string };
export type Action =
  | { type: "modifier"; champ: string; valeur: string }
  | { type: "creer"; collection: string; data: Record<string, string> }
  | { type: "email"; sujet: string; texte: string; a?: string; apres_jours?: number };
export type Auto = { id: string; nom: string; actif: boolean; evenement: "fiche_creee" | "fiche_modifiee"; collection: string; si?: Condition; alors: Action[]; reglage?: { col: string; jours?: string | null; message?: string | null } };

const t = (x: unknown, n: number) => String(x ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const OPS = ["=", "!=", "contient", ">", "<", "rempli"];

/** Ne garde que des automatisations valides pour les listes et les champs réels du projet. */
export function nettoyerAutos(liste: unknown, spec: any): Auto[] {
  const cols = new Map<string, Set<string>>(((spec?.collections ?? []) as any[]).filter((c) => c?.nom).map((c) => [String(c.nom), new Set<string>(((c.champs ?? []) as any[]).map((f) => String(f.nom)))]));
  const out: Auto[] = [];
  for (const a of (Array.isArray(liste) ? liste : []).slice(0, 12) as any[]) {
    const champs = cols.get(String(a?.collection ?? ""));
    if (!champs || !["fiche_creee", "fiche_modifiee"].includes(a?.evenement)) continue;
    const si = a.si && champs.has(String(a.si.champ)) && OPS.includes(a.si.op) ? { champ: String(a.si.champ), op: a.si.op, valeur: t(a.si.valeur, 120) } as Condition : undefined;
    const alors: Action[] = [];
    for (const x of (Array.isArray(a.alors) ? a.alors : []).slice(0, 3) as any[]) {
      if (x?.type === "modifier" && champs.has(String(x.champ))) alors.push({ type: "modifier", champ: String(x.champ), valeur: t(x.valeur, 300) });
      else if (x?.type === "creer" && cols.has(String(x.collection))) {
        const cible = cols.get(String(x.collection))!;
        const data = Object.fromEntries(Object.entries(x.data && typeof x.data === "object" ? x.data : {}).filter(([k]) => cible.has(k)).slice(0, 12).map(([k, v]) => [k, t(v, 300)]));
        if (Object.keys(data).length) alors.push({ type: "creer", collection: String(x.collection), data });
      } else if (x?.type === "email" && t(x.sujet, 120)) {
        // « a » : l'adresse lue dans la fiche ({{email}}) ou dans la fiche liée ({{client.email}}) ; sans « a », l'e-mail va au titulaire du compte
        const m = /^\{\{\s*([a-z0-9_]+)(?:\.([a-z0-9_]+))?\s*\}\}$/.exec(String(x.a ?? "").trim()), jours = Math.round(Number(x.apres_jours) || 0);
        if (x.a && !(m && champs.has(m[1]) && (!m[2] || [...cols.values()].some((c) => c.has(m[2]))))) continue;
        alors.push({ type: "email", sujet: t(x.sujet, 120), texte: liensVrais(String(x.texte ?? "").replace(/[<>]/g, "").trim()).slice(0, 1200), ...(m ? { a: String(x.a).trim() } : {}), ...(m && jours > 0 ? { apres_jours: Math.min(90, jours) } : {}) });
      }
    }
    if (!alors.length) continue;
    out.push({ id: /^[a-z0-9]{6,12}$/.test(String(a.id ?? "")) ? String(a.id) : crypto.randomUUID().replace(/-/g, "").slice(0, 8), nom: t(a.nom, 80) || "Automatisation", actif: a.actif !== false, evenement: a.evenement, collection: String(a.collection), ...(si ? { si } : {}), ...(a.reglage && cols.has(String(a.reglage.col)) ? { reglage: { col: String(a.reglage.col), jours: a.reglage.jours ? String(a.reglage.jours) : null, message: a.reglage.message ? String(a.reglage.message) : null } } : {}), alors });
  }
  return out;
}

export function conditionVraie(si: Condition | undefined, d: Record<string, unknown>): boolean {
  if (!si) return true;
  const v = d?.[si.champ], s = String(v ?? "").trim().toLowerCase(), c = String(si.valeur ?? "").trim().toLowerCase();
  if (si.op === "rempli") return s !== "";
  if (si.op === "=") return s === c;
  if (si.op === "!=") return s !== c;
  if (si.op === "contient") return c !== "" && s.includes(c);
  const a = Number(String(v ?? "").replace(",", ".")), b = Number(c.replace(",", "."));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return si.op === ">" ? a > b : a < b;
}

/** Remplace {{champ}} par la valeur de la fiche, {{aujourdhui}} par la date du jour. */
export function remplir(modele: string, d: Record<string, unknown>): string {
  return String(modele ?? "").replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_m, k) => k === "aujourdhui" ? new Date().toISOString().slice(0, 10) : String(d?.[k] ?? "").slice(0, 300));
}

/** L'adresse du destinataire : dans la fiche, ou dans la fiche qu'elle désigne (par son identifiant ou par son nom), toujours dans le même espace. */
async function adresseDe(e: { admin: any; app: any; espace: string }, a: string, d: Record<string, unknown>): Promise<string> {
  const [, champ, lie] = /^\{\{\s*([a-z0-9_]+)(?:\.([a-z0-9_]+))?\s*\}\}$/.exec(a) ?? [];
  const v = String(d?.[champ] ?? "").trim(); if (!lie || !v) return v;
  const lire = () => e.admin.from("saas_app_rows").select("data").eq("app_id", e.app.id).eq("espace_id", e.espace).not(`data->>${lie}`, "is", null).limit(1);
  const { data } = await (/^[0-9a-f-]{36}$/i.test(v) ? lire().eq("id", v) : lire().eq("data->>nom", v));
  return String(data?.[0]?.data?.[lie] ?? "").trim();
}

/** Le lien personnel du destinataire vers son espace, avec la clé que le serveur lui a donnée. "" : ce SaaS n'a pas de page privée pour lui. */
export async function lienDe(e: { admin: any; app: any; espace: string; col: string }, a: string, d: Record<string, unknown>): Promise<string> {
  const [, champ, lie] = /^\{\{\s*([a-z0-9_]+)(?:\.([a-z0-9_]+))?\s*\}\}$/.exec(a) ?? [], cles = (e.app.spec?.metier?.cles ?? []) as any[]; let k = lie ? null : cles.find((x) => x.col === e.col), jeton = k ? String(d?.[k.jeton] ?? "") : "";
  if (lie) { const v = String(d?.[champ] ?? "").trim(); if (!v) return ""; for (const c of cles) { const q = e.admin.from("saas_app_rows").select("id, data").eq("app_id", e.app.id).eq("espace_id", e.espace).eq("col", c.col), { data } = await (/^[0-9a-f-]{36}$/i.test(v) ? q.eq("id", v) : q.eq("data->>nom", v)).limit(1), x = data?.[0]; if (!x) continue; k = c; jeton = String(x.data?.[c.jeton] ?? "");
    if (!jeton) { jeton = crypto.randomUUID().replace(/-/g, "").slice(0, 24); await e.admin.from("saas_app_rows").update({ data: { ...x.data, [c.jeton]: jeton } }).eq("id", x.id); } break; } }
  if (!k || !jeton) return "";
  const base = e.app.domaine && e.app.domaine_statut === "ok" ? `https://${e.app.domaine}/` : `https://www.bingoo.fr/#/app/${e.app.slug}`;
  return `${base}?page=${encodeURIComponent(k.page)}&e=${e.espace}&jeton=${encodeURIComponent(jeton)}`;
}

/** Lance les automatisations d'un événement. Rend les données de la fiche (modifiées si une action « modifier » a joué). */
export async function lancerAutos(e: {
  admin: any; app: any; evenement: "fiche_creee" | "fiche_modifiee"; col: string; row: { id: string; data: Record<string, unknown> }; avant?: Record<string, unknown>;
  espace: string; userId: string; limite: number; email?: (sujet: string, texte: string, cle: string) => Promise<void>;
  client?: (m: { a: string; sujet: string; texte: string; quand?: string; garde?: Record<string, unknown> }) => Promise<unknown>;
}): Promise<Record<string, unknown>> {
  let data = { ...(e.row.data ?? {}) };
  const autos = ((e.app.spec?.automatisations ?? []) as Auto[]).filter((a) => a?.actif !== false && a.evenement === e.evenement && a.collection === e.col).slice(0, 12);
  const faits: string[] = [];
  for (const auto of autos) {
    try {
      if (!conditionVraie(auto.si, data)) continue;
      // Modification : seulement quand la condition devient vraie (sinon chaque retouche de la fiche relancerait l'action)
      if (e.evenement === "fiche_modifiee" && auto.si && e.avant && conditionVraie(auto.si, e.avant)) continue;
      for (const x of auto.alors) {
        if (x.type === "modifier") data = { ...data, [x.champ]: remplir(x.valeur, data) };
        else if (x.type === "creer") {
          const { count } = await e.admin.from("saas_app_rows").select("id", { count: "exact", head: true }).eq("app_id", e.app.id).eq("espace_id", e.espace);
          if ((count ?? 0) >= e.limite) continue;
          await e.admin.from("saas_app_rows").insert({ app_id: e.app.id, user_id: e.userId, espace_id: e.espace, col: x.collection, data: Object.fromEntries(Object.entries(x.data).map(([k, v]) => [k, remplir(v, data)])) });
        } else if (x.type === "email" && x.a) {
          const a = await adresseDe(e, x.a, data); if (!a || !e.client) continue;
          // Relance plus tard : au moment de partir, la condition est relue (un devis accepté entre-temps n'est jamais relancé)
          // Le délai et le message que le professionnel a choisis dans ses réglages passent avant ceux d'origine ; le lien reste toujours dans l'e-mail
          const g = auto.reglage ? (await e.admin.from("saas_app_rows").select("data").eq("app_id", e.app.id).eq("espace_id", e.espace).eq("col", auto.reglage.col).limit(1)).data?.[0]?.data ?? {} : {}, mot = auto.reglage?.message ? String(g[auto.reglage.message] ?? "").trim() : "", delai = auto.reglage?.jours ? Math.min(90, Math.round(Number(g[auto.reglage.jours]) || 0)) : 0, jours = x.apres_jours ? (delai > 0 ? delai : x.apres_jours) : 0;
          const texte = mot ? `${mot}\n\nVotre devis : {{lien}}` : liensVrais(x.texte), lien = /\{\{\s*lien\s*\}\}/.test(texte) ? await lienDe(e, x.a, data) : "";
          await e.client({ a, sujet: remplir(x.sujet, data).slice(0, 120), texte: remplir(texte.replace(/\{\{\s*lien\s*\}\}/g, lien), data), ...(jours ? { quand: new Date(Date.now() + jours * 864e5).toISOString(), garde: { fiche: e.row.id, auto: auto.id, ...(auto.si ? { si: auto.si } : {}) } } : {}) });
        } else if (x.type === "email" && e.email) await e.email(remplir(x.sujet, data).slice(0, 120), remplir(x.texte, data), `auto-${auto.id}-${e.row.id}`);
      }
      faits.push(auto.id);
    } catch (x) { console.error("automatisation", auto.id, String((x as any)?.message ?? x).slice(0, 120)); }
  }
  if (faits.length) {
    if (JSON.stringify(data) !== JSON.stringify(e.row.data ?? {})) await e.admin.from("saas_app_rows").update({ data, maj: new Date().toISOString() }).eq("id", e.row.id);
    console.log(`automatisations ${e.app.slug ?? e.app.id} ${e.evenement} ${e.col} : ${faits.length} lancée(s)`);
  }
  return data;
}
