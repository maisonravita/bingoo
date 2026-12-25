// Chaque défaut trouvé un jour chez un membre ou pendant un essai est remis exprès : le contrôle doit l'attraper. Un défaut qui passe ici reviendra en vrai.
// Référence : Déclic (24 déc. 2026), refait par le moteur d'aujourd'hui. Vrai serveur en mémoire, aucune IA, aucun e-mail.
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { refaire } from "../scripts/qualite/refaire.mjs"; import { serveurMemoire } from "../scripts/qualite/serveur-memoire.mjs"; import { jouerEngagement } from "../scripts/qualite/engagements.mjs"; import { engagementDe, engagementsAJouer } from "../supabase/functions/_shared/regles-metier.mjs"; import { refus } from "../supabase/functions/_shared/parcours.mjs";
const sain = refaire(JSON.parse(readFileSync(new URL("../scripts/qualite/references/declic.json", import.meta.url)))).spec, neuf = () => structuredClone(sain), dv = sain.metier.familles.devis, page = sain.ecrans.find((e) => e.ecriture === dv.reponse.col).id;
const { log } = console; console.log = (x) => /^automatisations /.test(String(x)) || log(x); // le journal du vrai serveur
const jouer = async (id, spec, piege) => { const S = await serveurMemoire(spec); if (piege) { const vrai = S.appeler; S.appeler = async (a, c, t, o) => piege(await vrai(a, c, t, o), a, c, S, vrai); } return await jouerEngagement(id, { S, spec }); };
// 1. Sain : tout ce qui est promis est tenu
for (const e of engagementsAJouer(sain)) { const [ok, dit] = await jouer(e.id, neuf()); assert.equal(ok, true, `${e.id} : ${dit}`); }
assert.ok(["devis_accepte", "acompte", "relance_devis", "confidentiel"].every((id) => engagementsAJouer(sain).some((e) => e.id === id)));
// 2. Malade : [défaut, contrôle qui doit le voir, ce qu'on casse dans le SaaS, ce qu'on casse dans le serveur]
const DEFAUTS = [
  ["relance avec une adresse inventée", "relance_devis", (s) => { s.metier.cles = []; }],
  ["relance qui part après un accord", "relance_devis", (s) => { delete s.automatisations[0].si; }],
  ["relance qui part trop tôt", "relance_devis", null, (r, a, c, S) => { for (const e of S.base.tables.saas_app_envois ?? []) e.quand = new Date().toISOString(); return r; }],
  ["devis absent de l'espace du client", "devis_accepte", null, (r, a, c) => a === "public-list" && c.col === dv.col ? { ...r, body: [] } : r],
  ["devis visible avant d'être envoyé", "devis_accepte", null, async (r, a, c, S) => a === "public-list" && c.col === dv.col ? { status: 200, body: S.lignes(dv.col).filter((l) => l.data.client_id === S.lignes("clients").find((k) => k.data.jeton === c.jeton)?.id).map((l) => ({ ...l.data, id: l.id })) } : r],
  ["réponse du client sans effet sur le devis", "devis_accepte", null, (r, a, c, S) => { if (a === "public-add") for (const l of S.lignes(dv.col)) if (l.data[dv.statut] === dv.accepte) l.data[dv.statut] = dv.envoye; return r; }],
  ["un client répond au devis d'un autre", "devis_accepte", null, (r, a, c, S) => { if (a === "public-add") for (const l of S.lignes(dv.col)) if (l.id === c.data[dv.reponse.lien.champ] && l.data[dv.statut] === dv.envoye) l.data[dv.statut] = c.data.decision; return r; }],
  ["fiche client sans lien", "devis_accepte", (s) => { s.metier.cles = []; }],
  ["notes privées envoyées au client", "confidentiel", null, (r, a, c, S) => a === "public-list" && Array.isArray(r.body) ? { ...r, body: r.body.map((x) => ({ ...x, notes: S.lignes(c.col).find((l) => l.id === x.id)?.data.notes })) } : r],
  ["acompte et solde qui ne font pas le total", "acompte", null, (r, a, c) => a === "add" && c.data?.lignes?.length === 2 ? { ...r, body: { ...r.body, total_ttc: 1200 } } : r],
  ["règle du métier non appliquée", "regles", null, async (r, a, c, S, vrai) => r.status === 409 ? { status: 200, body: { id: c.id ?? "x", ...c.data } } : r],
  ["espace fermé qui montre encore", "acces", null, (r, a, c, S) => a === "public-list" ? { status: 200, body: S.lignes(c.col).map((l) => l.data) } : r],
];
for (const [nom, id, casser, piege] of DEFAUTS) { const s = neuf(); casser?.(s); let ok, dit; try { [ok, dit] = await jouer(id, s, piege); } catch (e) { ok = false; dit = "arrêt : " + e.message; } assert.notEqual(ok, true, `Défaut non détecté : ${nom} (${dit})`); console.log(`  vu : ${nom} → ${String(dit).slice(0, 110)}`); }
// 3. La structure ne peut plus porter les défauts d'origine
assert.ok(!sain.collections.some((c) => c.nom === "lignes_devis") && sain.demo.devis.every((d) => d.lignes.length), "une seule liste de lignes, dans le devis");
assert.equal(sain.metier.familles.contenus, undefined, "une demande de client n'est pas une publication"); assert.equal(sain.metier.familles.affaires.col, "demandes");
assert.ok(!Object.keys(sain.complements ?? {}).length, "aucun onglet en double"); assert.ok(sain.demo.seances.every((x) => x.duree >= 30), "durées en minutes"); assert.deepEqual(refus(sain), []);
{ const s = neuf(); s.ecrans = s.ecrans.filter((e) => e.id !== page); assert.equal(engagementDe("Vos clients acceptent leur devis en ligne depuis leur lien", s).tenu, false, "promesse sans page : retirée"); s.automatisations = []; assert.equal(engagementDe("Un devis sans réponse est relancé automatiquement", s).tenu, false); delete s.metier.familles.factures.devis; assert.equal(engagementDe("Le devis accepté devient une facture d'acompte", s).tenu, false); }
console.log(`défauts connus : ${DEFAUTS.length} sur ${DEFAUTS.length} attrapés`);
