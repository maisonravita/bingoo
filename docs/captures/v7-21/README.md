# Accueil public V7 — tâche 21

Captures du build Vite réel (Chromium, 15/12/2026). Le catalogue, la session et les réponses Supabase sont simulés avec les fixtures Explorer existantes ; les images de sites sont les vignettes publiques originales des références de test. Les chiffres visibles ne sont pas un relevé de production actualisé.

- Ordinateur : 1440 × 1000 (viewport)
- Portable : 1440 × 722 (viewport)
- Téléphone simulé : 390 × 844 (viewport, DPR 2)

Les images sont des captures pleine page, pas des maquettes.

Vérifications : `node scripts/test.mjs` (246/246), `npx vite build`, et le scénario `ECRAN=accueil-v7 node scripts/captures/ecrans.mjs <chrome> <sortie>` sur les trois formats. Le scénario vérifie le champ, les exemples, le choix d'une référence, la conservation de la saisie avant inscription, les destinations Explorer et Connecteur, le retour au site et l'absence de débordement horizontal.

Aucun appel d'IA ni migration. La séparation des parcours idée / URL et l'analyse d'une idée restent les tâches 22–24. La construction directement par Bingoo! et la diffusion des publicités restent signalées comme à venir dans ce nouveau parcours.
