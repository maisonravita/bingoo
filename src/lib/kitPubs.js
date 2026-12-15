// Kit Mingoo Ads (vision V7, tâche 6) : des publicités prêtes à importer, faites à partir du SaaS du membre
// (nom, accroche, cible, formules, atouts) et de modèles éprouvés. Sans IA d'image ni de texte : rien n'est dépensé.
// Le kit change chaque mois (le mois sert de graine) : de nouveaux angles et de nouveaux formats à tester.
// Les publicités Meta des concurrents s'y ajouteront quand la clé Meta Ad Library sera branchée.

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const coupe = (t, n) => { const s = String(t ?? "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
// Le pitch commence souvent par le nom du SaaS (« Plume écrit… ») : on le retire quand la phrase le redit déjà
const sansNom = (t, nom) => String(t ?? "").replace(new RegExp("^" + String(nom).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s+", "i"), "");
const minus = (t) => { const s = String(t ?? "").trim(); return s ? s[0].toLowerCase() + s.slice(1) : s; };

// Chaque angle : une manière éprouvée de présenter un logiciel. Les textes ne reprennent que ce que le membre a écrit.
const ANGLES = [
  { id: "probleme", nom: "Le problème", cta: "En savoir plus", f: (s) => ({ accroche: `Encore ${minus(s.cible) ? "à tout gérer à la main ?" : "des heures perdues ?"}`, texte: `${s.pitch} Essaie ${s.nom} dès aujourd'hui.` }) },
  { id: "benefice", nom: "Le bénéfice", cta: "Essayer", f: (s) => ({ accroche: coupe(s.slogan || s.pitch, 60), texte: `${s.pitch}${s.cible ? ` Pensé pour ${minus(s.cible)}.` : ""}` }) },
  { id: "atout", nom: "L'atout", cta: "Découvrir", f: (s) => s.atouts[0] ? ({ accroche: coupe(s.atouts[0].titre, 40), texte: `${s.atouts[0].texte} ${s.nom}, c'est ${minus(s.slogan || s.pitch)}` }) : null },
  { id: "liste", nom: "Trois raisons", cta: "Essayer", f: (s) => s.atouts.length >= 3 ? ({ accroche: `3 raisons de passer à ${s.nom}`, texte: s.atouts.slice(0, 3).map((a) => `✓ ${a.titre}`).join("\n") }) : null },
  { id: "prix", nom: "L'offre", cta: "S'inscrire", f: (s) => s.prix ? ({ accroche: `${s.nom} dès ${s.prix}`, texte: `${s.pitch} Sans engagement : tu arrêtes quand tu veux.` }) : null },
  { id: "cible", nom: "Pour qui", cta: "En savoir plus", f: (s) => s.cible ? ({ accroche: coupe(`Pour ${minus(s.cible)}`, 40), texte: `Tu te reconnais ? ${s.nom} a été conçu pour toi : ${minus(s.pitch)}` }) : null },
  { id: "avant_apres", nom: "Avant / après", cta: "Essayer", f: (s) => ({ accroche: `Avant ${s.nom}… et après`, texte: `Avant : des tableaux, des relances, des oublis.\nAprès : ${minus(s.pitch)}` }) },
  { id: "demo", nom: "La démonstration", cta: "Voir la démo", f: (s) => ({ accroche: `${s.nom} en 30 secondes`, texte: `Regarde comment ${s.nom} ${minus(sansNom(s.pitch, s.nom)).replace(/\.$/, "")}. Essaie-le aujourd'hui.` }) },
];
const FORMATS = [{ id: "carre", nom: "Carré 1:1 · fil d'actualité" }, { id: "story", nom: "Story 9:16 · Stories et Reels" }];

/** Données utiles du SaaS (spec Bingoo!) */
export function sourceDuSaas(spec) {
  const formules = Array.isArray(spec?.formules) ? spec.formules.filter((f) => Number(f?.prix) > 0) : [];
  const moinsCher = formules.sort((a, b) => a.prix - b.prix)[0];
  return {
    nom: coupe(spec?.nom || "Mon SaaS", 40), pitch: coupe(spec?.pitch, 220), slogan: coupe(spec?.slogan, 90), cible: coupe(spec?.cible, 120),
    couleur: /^#[0-9a-f]{6}$/i.test(spec?.couleur ?? "") ? spec.couleur : "#1765E8",
    prix: moinsCher ? `${String(moinsCher.prix).replace(".", ",")} € par mois` : "",
    atouts: (Array.isArray(spec?.atouts) ? spec.atouts : []).filter((a) => a?.titre),
    faq: (Array.isArray(spec?.faq) ? spec.faq : []).filter((x) => x?.q && x?.r),
  };
}

/** Le kit du mois : jusqu'à 6 publicités, angles tournants (graine = année et mois). */
export function kitDuMois(spec, date = new Date()) {
  const s = sourceDuSaas(spec);
  const graine = date.getFullYear() * 12 + date.getMonth();
  const possibles = ANGLES.map((a) => ({ a, p: a.f(s) })).filter((x) => x.p && x.p.accroche && x.p.texte);
  const n = possibles.length;
  const choisis = Array.from({ length: Math.min(6, n) }, (_, i) => possibles[(graine * 5 + i) % n]);
  return {
    titre: `Kit pubs de ${MOIS[date.getMonth()]} ${date.getFullYear()}`,
    couleur: s.couleur, nom: s.nom,
    pubs: choisis.map(({ a, p }, i) => ({ id: `${a.id}-${graine}`, angle: a.nom, cta: a.cta, format: FORMATS[(graine + i) % 2], accroche: coupe(p.accroche, 60), texte: coupe(p.texte, 280),
      video: [p.accroche, coupe(s.pitch, 90), `${s.nom} · ${a.cta}`] })),
  };
}

/** Fichier à importer dans le Gestionnaire de publicités Meta (une ligne par publicité ; le membre règle budget et audience). */
export function csvMeta(kit, lien) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lignes = [["Ad Name", "Title", "Body", "Call to Action", "Link"].map(q).join(",")];
  for (const p of kit.pubs) lignes.push([`${kit.nom} · ${p.angle}`, p.accroche, p.texte, p.cta, lien ?? ""].map(q).join(","));
  return "﻿" + lignes.join("\n");
}
