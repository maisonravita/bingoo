// Côté serveur des échéances qui reviennent (echeances.mjs) : la suite d'un travail fait, puis le rappel envoyé au client.
import { fenetre, travailFait } from "./echeances.mjs";
import { lienDe } from "./automatisations.ts";
const jourISO = () => new Date().toISOString().slice(0, 10);

/** Un travail fait repousse l'échéance ; une échéance nouvelle ouvre (ou déplace) sa ligne à relancer, jamais deux pour la même. */
export async function suiteEcheance(admin: any, app: any, espace: string, userId: string, col: string, avant: any, ligne: any): Promise<void> {
  const e = app.spec?.metier?.echeance; if (!e || !ligne?.data) return;
  const lire = (c: string) => admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", espace).eq("col", c);
  const t = travailFait(e, col, avant, ligne.data) as any;
  if (t) {
    const x = ((await (t.lien.parId ? lire(e.col).eq("id", t.valeur) : lire(e.col).eq(`data->>${t.lien.nom}`, t.valeur)).limit(1)).data ?? [])[0]; if (!x || String(x.data[e.dernier] ?? "") >= t.date) return;
    const { plusMois } = await import("./echeances.mjs"), neuf = { ...x.data, [e.dernier]: t.date, [e.prochain]: plusMois(t.date, e.mois) };
    await admin.from("saas_app_rows").update({ data: neuf, maj: new Date().toISOString() }).eq("id", x.id);
    return await suiteEcheance(admin, app, espace, userId, e.col, x.data, { id: x.id, data: neuf });
  }
  const s = e.suivi, le = ligne.data[e.prochain]; if (col !== e.col || !s || !le || String(avant?.[e.prochain] ?? "") === String(le)) return;
  const v = s.lien.parId ? ligne.id : String(ligne.data[s.lien.nom] ?? ""), L = ((await lire(s.col).eq(`data->>${s.lien.champ}`, v).limit(200)).data ?? []) as any[], ouverte = L.find((x) => x.data[s.statut] === s.neuf);
  if (L.some((x) => x.data[s.echeance] === le)) return;
  if (ouverte) await admin.from("saas_app_rows").update({ data: { ...ouverte.data, [s.echeance]: le }, maj: new Date().toISOString() }).eq("id", ouverte.id);
  else await admin.from("saas_app_rows").insert({ app_id: app.id, user_id: userId, espace_id: espace, col: s.col, data: { [s.lien.champ]: v, ...(s.client && e.client ? { [s.client.champ]: ligne.data[e.client.champ] ?? "" } : {}), [s.echeance]: le, [s.statut]: s.neuf, ...(s.le ? { [s.le]: "" } : {}) } });
}

/** Les rappels du jour, une fois par échéance. envoyer : programmerMail (mêmes plafonds, même adresse, même mode démo que tous les e-mails du SaaS). */
export async function rappelsEcheance(admin: any, envoyer: (app: any, espace: string, m: any, signature: any) => Promise<unknown>, { auj = jourISO(), apps = null as any[] | null, max = 60 } = {}) {
  const L = apps ?? (((await admin.from("saas_apps").select("id, slug, spec, domaine, domaine_statut, email_dom").eq("statut", "pret").not("spec->metier->echeance", "is", null).limit(500)).data ?? []) as any[]); let envoyes = 0;
  for (const app of L) {
    const e = app.spec?.metier?.echeance; if (!e) continue; const s = e.suivi, col = s?.col ?? e.col, champ = s?.echeance ?? e.prochain;
    const [de, a] = fenetre(90, auj), { data } = await admin.from("saas_app_rows").select("id, espace_id, data").eq("app_id", app.id).eq("col", col).gte(`data->>${champ}`, de).lte(`data->>${champ}`, a).limit(1000), regles = new Map<string, any>();
    for (const x of (data ?? []) as any[]) {
      if (envoyes >= max) return { envoyes };
      const d = x.data ?? {}, le = String(d[champ] ?? ""); if (d._exemple === true || d._rappel === le || (s && d[s.statut] !== s.neuf)) continue;
      const lire = (c: string) => admin.from("saas_app_rows").select("id, data").eq("app_id", app.id).eq("espace_id", x.espace_id).eq("col", c);
      const cherche = async (l: any, v: unknown) => !l || !v ? null : ((await (l.parId ? lire(l.col).eq("id", String(v)) : lire(l.col).eq(`data->>${l.nom}`, String(v))).limit(1)).data ?? [])[0] ?? null;
      if (!regles.has(x.espace_id)) { const c = e.delai?.col ?? e.message?.col; regles.set(x.espace_id, c ? ((await lire(c).limit(1)).data ?? [])[0]?.data ?? {} : {}); }
      const r = regles.get(x.espace_id), delai = e.delai && Number(r[e.delai.champ]) > 0 ? Number(r[e.delai.champ]) : 15; if (le > fenetre(delai, auj)[1]) continue;
      const objet = s ? await cherche({ ...s.lien, col: e.col }, d[s.lien.champ]) : x, qui = e.client ? await cherche(e.client, objet?.data?.[e.client.champ] ?? d[s?.client?.champ]) : objet; if (!objet || !qui) continue;
      const adresse = String(qui.data?.[e.client?.email ?? e.email] ?? "").trim(); if (!adresse || (e.refus && qui.data[e.refus] === false)) continue;
      const { data: t } = await admin.from("saas_app_users").select("nom, email").eq("id", x.espace_id).maybeSingle(); if (!t) continue;
      const date = le.split("-").reverse().join("/"), nom = String(qui.data[e.client?.nom] ?? "").trim(), quoi = e.objet ? String(objet.data[e.objet] ?? "").trim() : "", lien = e.client ? await lienDe({ admin, app, espace: x.espace_id, col }, `{{${e.client.champ}.${e.client.email}}}`, { [e.client.champ]: objet.data[e.client.champ] }).catch(() => "") : "";
      // Marquée avant l'envoi : deux passages au même instant n'écrivent pas deux fois au client
      const marque = { ...d, _rappel: le }, { data: pris } = await admin.from("saas_app_rows").update({ data: marque }).eq("id", x.id).or(`data->>_rappel.is.null,data->>_rappel.neq.${le}`).select("id"); if (!pris?.length) continue;
      try {
        await envoyer(app, x.espace_id, { a: adresse, sujet: `Votre prochaine échéance : ${date}`, texte: `${String(r[e.message?.champ] ?? "").trim() || `Bonjour${nom ? " " + nom : ""},\n\nVotre prochaine échéance approche. Répondez à cet e-mail pour convenir d'un rendez-vous.`}\n\nDate conseillée : ${date}${quoi ? `\nConcerne : ${quoi}` : ""}`, ...(lien ? { bouton: "Ouvrir mon espace", lien } : {}) }, t);
        if (s) await admin.from("saas_app_rows").update({ data: { ...marque, [s.statut]: s.fait, ...(s.le ? { [s.le]: auj } : {}) }, maj: new Date().toISOString() }).eq("id", x.id);
        envoyes++;
      } catch (err) { await admin.from("saas_app_rows").update({ data: d }).eq("id", x.id); console.error("rappel", app.slug, String((err as Error)?.message ?? err).slice(0, 120)); if ((err as any)?.status === 429) break; }
    }
  }
  return { envoyes };
}
