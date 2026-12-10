// Stress-test déterministe du cerveau conversationnel de Mingoo.
// Il protège les comportements qui donnent l'impression de parler à un vrai directeur créatif.
import { comprendre } from "../src/lib/conversation.js";

let failed = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const ko = (m, r) => { failed++; console.log(`  ✗ ${m} — ${JSON.stringify(r)}`); };

const spec = { site: { page: { sections: [] }, pages: [
  { slug: "tarifs", titre: "Tarifs", sections: [] },
  { slug: "contact", titre: "Contact", sections: [] },
] } };
const base = {
  spec, inv: { sections: [], elements: [], mobile: false }, selection: null,
  historique: [], attente: null, publie: null, faits: [], sujet: null,
  decisions: [
    { demande: "rends le hero plus premium", resultat: "hero premium", type: "modification", version: 3, versionAvant: 2, direction: true },
    { demande: "fais une direction plus minimaliste", resultat: "direction minimaliste", type: "modification", version: 4, versionAvant: 3, direction: true },
  ],
};

// Contrats conversationnels du Studio : une demande courte doit rester interprétable
// même si l'interface la met en file pendant une construction ou un contrôle QA.
const cas = [
  ["critique vague autonome", "ça fait amateur", { intention: "diagnostic-design", manque: true }],
  ["alternative rejetée", "bof", { intention: "alternative", manque: true }],
  ["direction précédente exacte", "reprends la première direction", { intention: "preference-direction", restaurerVersion: 3 }],
  ["fusion direction + conservation", "reprends la deuxième direction mais garde le hero actuel", { intention: "fusion-direction", manque: true }],
  ["design global multi-écrans", "rends tout le site plus premium et cohérent", { intention: "design-multi-ecrans", manque: true }],
  ["première demande Studio", "rends ça plus premium", { intention: "diagnostic-design", manque: true }],
];

for (const [nom, texte, attendu] of cas) {
  try {
    const r = comprendre(texte, base);
    const bon = Object.entries(attendu).every(([k, v]) => r?.[k] === v);
    bon ? ok(nom) : ko(nom, r);
  } catch (e) { ko(nom, e.message); }
}

if (failed) process.exit(1);

// Le langage métier simple ne doit pas obliger l'utilisateur à connaître le mot « site ».
const { typeDe } = await import("../src/pages/Landing.jsx");
for (const [phrase, attendu] of [
  ["fais quelque chose pour mon magasin de vêtements", "site"],
  ["je veux une présence en ligne pour ma boulangerie", "site"],
  ["un logiciel de gestion pour mon magasin", "saas"],
]) {
  const obtenu = typeDe(phrase);
  if (obtenu !== attendu) throw new Error(`Détection projet: "${phrase}" => ${obtenu}, attendu ${attendu}`);
}
