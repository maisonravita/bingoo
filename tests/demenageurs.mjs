// Premier SaaS construit sur un métier jamais vu (déménageurs, 25 déc. 2026) : livré « incomplet » pour quatre causes, toutes dans le moteur commun.
import assert from "node:assert/strict";
import { CHAMPS_MAX, lecturesFamille, sansReglementEnLigne } from "../supabase/functions/_shared/metier-familles.mjs";
import { accorderDemo, controler, metierDe } from "../supabase/functions/_shared/metier.mjs";
import { engagementDe } from "../supabase/functions/_shared/regles-metier.mjs";
assert.ok(CHAMPS_MAX >= 20, "une demande de déménagement a 16 champs : les derniers (étape, relance) ne se perdent plus");
assert.equal(sansReglementEnLigne("Le client accepte le devis en ligne et règle l'acompte"), "Le client accepte le devis en ligne", "aucun règlement en ligne par le client n'est promis");
assert.equal(sansReglementEnLigne("Une facture d'acompte puis de solde"), "Une facture d'acompte puis de solde");
const T = (nom, type = "texte", valeurs) => ({ nom, type, ...(valeurs ? { valeurs } : {}) }), base = (capacite) => ({ ecrans: [], collections: [
  { nom: "equipes", label: "Équipes", champs: [T("nom"), T("tarif", "montant"), T("actif", "booleen")] },
  { nom: "demenagements", label: "Déménagements", champs: [T("titre"), T("equipe_id"), T("date_debut", "date"), T("date_fin", "date"), T("statut", "choix", ["Planifié", "En cours", "Terminé", "Annulé"])] },
  ...(capacite ? [{ nom: "reglages", label: "Réglages", champs: [T("capacite_par_jour", "nombre"), T("jours_fermes")] }] : [])] });
const m = metierDe(base(true)), promesse = "Planning des équipes avec contrôle de la capacité par jour"; assert.equal(m.periode.capacite.champ, "capacite_par_jour");
assert.equal(engagementDe(promesse, { ...base(true), metier: m }).tenu, true); assert.equal(engagementDe(promesse, { ...base(false), metier: metierDe(base(false)) }).tenu, false, "sans réglage, la promesse reste fausse");
assert.deepEqual(lecturesFamille(m, "demenagements", {}).map((x) => x.cle), ["memes", "reglage"]);
const l = (id, equipe_id, a, z, statut = "Planifié") => ({ id, data: { equipe_id, date_debut: a, date_fin: z, statut } }), memes = [l("1", "A", "2027-03-01", "2027-03-03"), l("2", "B", "2027-03-03", "2027-03-04"), l("3", "D", "2027-03-05", "2027-03-05", "Annulé")];
const poser = (a, z, n = 2, fermes = "", id = null, avant = null) => controler(m, "demenagements", { id, avant, apres: l("x", "C", a, z).data, voisins: [], ressource: { nom: "C", actif: true }, lus: { memes, reglage: [{ data: { capacite_par_jour: n, jours_fermes: fermes } }] } });
assert.match(poser("2027-03-02", "2027-03-05"), /03\/03\/2027 est complet : 2 sur 2/, "un seul jour plein suffit"); assert.equal(poser("2027-03-04", "2027-03-05"), null); assert.equal(poser("2027-03-03", "2027-03-03", 0), null, "sans capacité réglée, rien ne bloque");
assert.match(poser("2027-03-06", "2027-03-07", 5, "Dimanche"), /dimanche 07\/03\/2027 est un jour fermé/); assert.equal(poser("2027-03-03", "2027-03-03", 2, "", "1"), null, "on déplace le sien sans se gêner soi-même");
const { demo } = accorderDemo({ ...base(true), demo_ancre: "2027-02-01", demo: { reglages: [{ capacite_par_jour: 1 }], equipes: [{ ref: "A", nom: "A", actif: true, tarif: 1 }, { ref: "B", nom: "B", actif: true, tarif: 1 }], demenagements: [l("1", "A", "2027-03-01", "2027-03-03").data, l("2", "B", "2027-03-03", "2027-03-04").data] } }, m); assert.equal(demo.reglages[0].capacite_par_jour, 2, "l'exemple ne contredit pas sa propre règle");
// « Planifié » tient la place (deux chantiers planifiés tombaient sur la même équipe) et un devis lié n'est pas l'objet du planning : le titre l'est
assert.equal(m.periode.accepte, "Planifié"); assert.equal(m.periode.demande, null); assert.match(controler(m, "demenagements", { apres: l("x", "A", "2027-03-02", "2027-03-02").data, voisins: [memes[0]], ressource: { nom: "A", actif: true } }), /A est déjà pris/);
const avecDevis = base(true); avecDevis.collections.push({ nom: "clients", champs: [T("nom"), T("email", "email")] }, { nom: "devis", champs: [T("numero"), T("total", "montant")] }); avecDevis.collections[1].champs.push(T("client_id"), T("devis_id")); const pd = metierDe(avecDevis).periode; assert.equal(pd.sujet, null); assert.equal(pd.contact.col, "clients"); assert.equal(pd.titre, "titre");
// Trois pages client réunies en une seule : ce n'est pas une perte, la remise à niveau gratuite passe
const { pertes } = await import("../supabase/functions/_shared/consolider.mjs"), page = (id, lecture, ecriture = null) => ({ id, titre: id, public: true, lecture, ecriture });
assert.deepEqual(pertes({ ecrans: [page("pub_devis", ["clients", "devis"], "reponses"), page("pub_facture", ["clients", "factures"])] }, { ecrans: [page("pub_devis", ["clients", "devis", "factures"], "reponses")] }), []);
assert.equal(pertes({ ecrans: [page("pub_photos", ["photos"])] }, { ecrans: [page("pub_devis", ["clients"])] }).length, 1);
// « place le déménagement dans le planning dès que le devis est accepté » : le devis est bien accepté en ligne, mais rien ne remplit le planning
const { retirerPromesses, relierPromesses } = await import("../supabase/functions/_shared/parcours.mjs"), vend = (t) => retirerPromesses({ slogan: "Du devis au camion.", collections: [], ecrans: [], metier: { exigences: [], familles: {} }, page: { sections: [{ type: "hero", titre: "x", texte: t }] } }, []).spec.page.sections[0].texte;
assert.equal(vend("Cartons place le déménagement dans le planning dès que le devis est accepté."), "Du devis au camion."); assert.equal(vend("Cartons range vos équipes dans un planning."), "Cartons range vos équipes dans un planning.");
console.log("demenageurs : ok");
