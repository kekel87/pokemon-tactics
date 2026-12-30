---
paths:
  - "packages/**"
  - "scripts/**"
  - "e2e/**"
---

# Règles qualité : lint et conventions

## Règles Biome

- Règle `nursery` = API instable, pas mauvaise. Évaluer utilité avant d'écarter.
- Gate CI: `biome ci packages/` — warnings = erreurs. Zéro warning autorisé.
- Toute règle activée/désactivée → consigner une décision dans le graphe de mémoire.

## Conventions de nommage

- Noms de fichiers et ids de cartes : **kebab-case**.
- Layers Tiled et valeurs de `TerrainType` : **snake_case** (`spawns_1v1`, `tall_grass`, `deep_water`).
- Constantes TypeScript : `CONSTANT_CASE`.
- Types et classes : `PascalCase`.

## Zéro tolérance aux warnings

- **Régler warnings immédiatement** — pas d'accumulation.
- Warning difficile à corriger : signaler à l'humain, décider ensemble (corriger, supprimer, ou `biome-ignore` justifié).
- `// biome-ignore` sans justification métier claire interdit.
