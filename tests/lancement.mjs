// Construction en direct et révélation : rien ne s'annonce avant d'exister, et un SaaS retenu n'est jamais « révélé ».
import assert from "node:assert"; import { bilan, chapitres, enCours, revelable } from "../src/lib/constructionDirecte.js";
import { dessiner, imageDe, motifSur, CARREAUX, TRAMES } from "../supabase/functions/_shared/motif.mjs"; import { temoins } from "../scripts/qualite/familles.mjs"; import { completude } from "../supabase/functions/_shared/parcours.mjs";
const T = temoins(), spec = T[0].spec, prets = (x) => chapitres(x).filter((c) => c.pret).map((c) => c.id).join();
assert.equal(prets({}), ""); assert.equal(prets({ conception: { concept: "x" } }), "idee");
const nu = { ...spec, metier: undefined, ecrans: spec.ecrans.map((e) => ({ ...e, code: "" })) }, habille = { ...nu, metier: spec.metier }, job = { statut: "en_cours" }, conception = { concept: "x" };
assert.equal(prets({ app: { statut: "en_cours", brouillon: nu }, job, conception }), "idee", "l'identité n'est montrée qu'une fois arrêtée");
assert.equal(prets({ app: { statut: "en_cours", brouillon: habille }, job, conception }), "idee,nom,identite,vente,offres");
const un = { ...habille, ecrans: spec.ecrans.map((e, i) => i ? { ...e, code: "" } : e) }, ch = chapitres({ app: { statut: "en_cours", brouillon: un }, job, conception });
assert.equal(ch.find((x) => x.id === "ecrans").note, `1 sur ${spec.ecrans.length}`); assert.equal(enCours(ch), "ecrans");
const fini = { statut: "pret", version: 3, spec, attente_validation: true, slug: "x" };
assert(!revelable(fini), "pas de révélation tant que le robot n'a pas joué les parcours"); assert(!revelable({ ...fini, verif: { parcours: { version: 2, ok: true, liste: [] } } }), "une ancienne vérification ne compte pas");
if (completude(spec, spec.parcours).complet) assert(revelable({ ...fini, verif: { parcours: { version: 3, ok: true, liste: [], echecs: [] } } }));
const B = Object.fromEntries(bilan({ app: fini, growth: null, videos: [{ statut: "pret", video_url: "u" }, { statut: "rendu_en_cours" }] }).map((x) => [x.id, x]));
assert(!B.lien.ok && !B.encaisser.ok && B.plan.action === null && /1 vidéo prête, 1 en cours/.test(B.videos.texte)); assert(bilan({ app: { ...fini, attente_validation: false } })[0].ok);
// Motifs : tous acceptés par le contrôle, rien d'autre ne passe
for (const u of Object.keys(CARREAUX)) for (const trame of TRAMES) for (const ambiance of ["marque", "vive", "sourd", "clair"]) assert(motifSur(dessiner(u, "Essai", { trame, ambiance })), u + trame + ambiance);
for (const x of ['<path d="M0 0" onload="x"/>', "<script>1</script>", '<path class="mk-c" d="M0 0"/><img src=x>', '<g transform="url(#a)">', "", null]) assert.equal(motifSur(x), null);
assert.equal(imageDe("club", "Zed").motif, imageDe("club", "Zed").motif); assert.notEqual(imageDe("club", "Zed").motif, imageDe("club", "Zod").motif);
// Dix SaaS livrés à la suite : les poses et les fins tournent, chacun porte son motif
const art = T.map((t) => t.spec.art); assert.equal(new Set(art.map((a) => a.motif)).size, art.length); for (const k of ["trame", "pose", "fin", "scene"]) assert(new Set(art.map((a) => a[k])).size >= 4, k); for (let i = 1; i < art.length; i++) assert(art[i].fin !== art[i - 1].fin || art[i].trame !== art[i - 1].trame);
console.log("lancement et image de marque : ok");
