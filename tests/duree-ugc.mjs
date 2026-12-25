// Une vidéo UGC ne dépasse jamais 20 secondes, quel que soit le script
import assert from "node:assert/strict"; import { tenirDuree, fauxTemoignage, mentionIA, SIGNES_MAX, SIGNES_PAR_SECONDE, SECONDES_MAX } from "../supabase/functions/_shared/duree-ugc.mjs"; import { bornes } from "../scripts/ugc-plans.mjs";
assert.ok(SIGNES_MAX / SIGNES_PAR_SECONDE <= SECONDES_MAX);
// Le vrai script de la vidéo du 22 décembre (598 caractères, 34 secondes, 1,70 $)
const dire = ["POV : ton téléphone vibre, t'as les mains pleines de couleur.", "Une cliente veut décaler. Tu rappelles le soir, pas de réponse, et ton jeudi reste vide.", "Moi, ma page Coramevia est dans ma bio. Elle choisit sa prestation, un créneau libre, elle valide. Sans m'écrire.", "Elle doit décaler ? Avec son code, elle prend un autre créneau libre, et je vois la demande dans mon agenda.", "Et le délai d'annulation, c'est moi qui le fixe.", "Pas le temps de tout paramétrer ? Les services et horaires sont préremplis, tu ajustes. Moins de dix minutes, dès 19 € par mois.", "Le lien est dans ma bio, crée ta page ce soir."];
const long = { titre: "x", plans: dire.map((a_dire) => ({ temps: "0-3 s", a_dire, a_montrer: "écran" })), texte_complet: dire.join(" ") }, c = tenirDuree(long);
assert.ok(c.texte_complet.length <= SIGNES_MAX); assert.equal(c.texte_complet, c.plans.map((p) => p.a_dire).join(" "), "le texte dit et les plans restent les mêmes");
assert.equal(c.plans[0].a_dire, dire[0], "l'accroche reste"); assert.equal(c.plans.at(-1).a_dire, dire.at(-1), "l'appel à l'action reste"); assert.ok(c.plans.some((p) => p.a_dire === dire[2]), "le produit reste montré");
assert.ok(bornes(c.plans.at(-1).temps)[1] <= SECONDES_MAX, "les temps suivent"); assert.equal(long.plans.length, 7, "l'original n'est pas modifié");
const bon = { texte_complet: "Court.", plans: [] }; assert.equal(tenirDuree(bon), bon, "un script court ne bouge pas");
for (const t of ["Une phrase assez longue pour compter. ".repeat(30), "mot ".repeat(300)]) { const r = tenirDuree({ texte_complet: t, plans: null }); assert.ok(r.texte_complet && r.texte_complet.length <= SIGNES_MAX); }
// Scripts réels de Suie (25 déc. 2026) : le présentateur IA se disait ramoneur
assert.equal(fauxTemoignage(["Essaie Suie. Moi, c'est douze euros par mois.", "J'appuie, l'e-mail part.", "Madame Roux l'ouvre sur sa tablette."]).length, 3);
assert.deepEqual(fauxTemoignage(["Ton client de l'an dernier, tu l'as rappelé ?", "Dis-moi combien. Tu ouvres Mon espace, le client accepte.", "Le jeudi, objet trouvé.", null]), []);
assert.equal(mentionIA(mentionIA("Essaie Suie.")), "Essaie Suie. Présentateur généré par IA.");
console.log("duree-ugc : ok");
