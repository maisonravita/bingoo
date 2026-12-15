// Inventaire de couverture : une correspondance lexicale est un indice, jamais une preuve de fonctionnement.
function auditCouverture(spec: any, projet: any) {
  const liste = (v: unknown): any[] => Array.isArray(v) ? v.filter(Boolean) : [];
  const demandes = (Array.isArray(projet?.scan?.modules) && projet.scan.modules.length
    ? liste(projet.scan.modules).slice(0, 20).map((m: any) => ({ nom: String(m.nom ?? ""), detail: String(m.fait ?? ""), donnees: m.donnees ?? [] }))
    : liste(projet?.equivalences).slice(0, 20).map((m: any) => ({ nom: String(m.chez_toi ?? ""), detail: String(m.chez_toi ?? ""), donnees: [] })));
  const mots = (s: unknown) => [...new Set(String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[a-z]{4,}/g) ?? [])]
    .filter((w) => !["avec","pour","dans","plus","leur","leurs","vous","votre","cette","faire","permet","depuis","ainsi","utilisateur","utilisateurs","gestion","suivi","donnees","module","page","ecran","client","clients"].includes(w));
  const ecrans = liste(spec?.ecrans).map((e: any) => ({ id: e.id, titre: e.titre, mots: new Set(mots([e.titre, e.but, ...liste(e.fonctions)].join(" "))) }));
  const cols = new Set(liste(spec?.collections).map((c: any) => c.nom));
  const modules = demandes.filter((m: any) => m.nom || m.detail).map((m: any) => {
    const essentiels = mots(m.nom);
    const secondaires = mots(m.detail);
    const correspondances = ecrans.map((e: any) => {
      const principaux = essentiels.filter((w) => e.mots.has(w)).length;
      const autres = secondaires.filter((w) => e.mots.has(w)).length;
      return { id: e.id, titre: e.titre, points: principaux * 3 + autres };
    }).filter((e: any) => e.points >= (essentiels.length ? 3 : 2)).sort((a: any, b: any) => b.points - a.points).slice(0, 2);
    return { nom: m.nom, detail: m.detail, ecrans: correspondances.map((e: any) => ({ id: e.id, titre: e.titre })),
      statut: correspondances.length ? "a_tester" : "non_couvert",
      donnees_a_verifier: (Array.isArray(m.donnees) ? m.donnees : []).filter((d: any) => ![...cols].some((c: any) => mots(d).some((w) => mots(c).includes(w)))).slice(0, 8) };
  });
  return { version: 1, source: projet?.scan?.modules?.length ? "scan_public" : "equivalences", modules,
    total: modules.length, a_tester: modules.filter((m: any) => m.statut === "a_tester").length,
    non_couverts: modules.filter((m: any) => m.statut === "non_couvert").length,
    avertissement: "Une correspondance entre fonctionnalités et écrans n'atteste pas que le parcours fonctionne. Tests de bout en bout nécessaires." };
}

// Révélation réserve couverture aux ajouts et aux manques du modèle choisi.
export function tracerCouverture(spec: any, projet: any) {
  spec.audit_couverture = auditCouverture(spec, projet);
}
