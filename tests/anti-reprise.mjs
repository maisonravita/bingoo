import test from "node:test"; import assert from "node:assert/strict";
import { tropProches } from "../supabase/functions/_shared/anti-reprise.mjs";
const origine = "Manage all your bookings in one place. Your clients book online 24/7 and get automatic reminders by SMS.";
test("phrase reprise du site d'origine refusée", () => {
  assert.deepEqual(tropProches(["Your clients book online 24/7 and get reminders"], origine).length, 1);
});
test("même idée, autres mots : acceptée", () => {
  assert.equal(tropProches(["Vos clients réservent à toute heure et reçoivent un rappel par SMS."], origine).length, 0);
});
test("accents et ponctuation ne contournent pas le contrôle", () => {
  assert.equal(tropProches(["Gérez TOUTES vos réservations, au même endroit !"], "Gérez toutes vos réservations au même endroit.").length, 1);
});
test("sans texte d'origine, rien n'est refusé", () => { assert.equal(tropProches(["n'importe quoi de long ici pour voir"], "").length, 0); });
