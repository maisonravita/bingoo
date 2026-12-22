import assert from "node:assert/strict";
import { abonnementFacture, autreAbonnement, espaceEvenement, finPeriode } from "../supabase/functions/_shared/stripe-evenements.mjs";
assert.equal(abonnementFacture({ subscription: "sub_1" }), "sub_1");
assert.equal(abonnementFacture({ parent: { subscription_details: { subscription: "sub_2", metadata: { workspace_id: "w" } } } }), "sub_2");
assert.equal(abonnementFacture({ parent: null }), null);
assert.equal(espaceEvenement({ parent: { subscription_details: { metadata: { workspace_id: "w" } } } }), "w");
assert.equal(espaceEvenement({ metadata: {} }), "");
// Build de test résilié à échéance puis Premium pris sur le même espace : la fin de Build ne coupe pas Premium
assert.equal(autreAbonnement({ courant: "sub_premium", statut: "active", recu: "sub_build" }), true);
assert.equal(autreAbonnement({ courant: "sub_build", statut: "active", recu: "sub_build" }), false);
assert.equal(autreAbonnement({ courant: "sub_vieux", statut: "canceled", recu: "sub_neuf" }), false);
assert.equal(autreAbonnement({ courant: "", statut: "trialing", recu: "sub_neuf" }), false);
assert.equal(finPeriode({ items: { data: [{ current_period_end: 1800000000 }] } }), new Date(1800000000000).toISOString());
assert.equal(finPeriode({}), null);
console.log("stripe-evenements : ok");
