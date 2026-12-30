---
paths:
  - "packages/app/**"
  - "packages/render-babylon/**"
---

# Règles de rendu et couleurs

- Couleurs du rendu moteur : en constantes (`packages/view-core/src/constants.ts`,
  `packages/render-babylon/src/constants.ts` et `babylon-constants.ts`), pas de hex inline
- Couleurs DOM : `packages/app/src/styles/tokens.css` (`css.md`)
- Profondeurs (depth) : en constantes, préfixe `DEPTH_`
- Nouvelles constantes visuelles : à documenter dans `docs/design-system.md`, à lire avant d'ajouter des couleurs
  ou de modifier l'UI
- Importer le core via `@pokemon-tactic/core`, jamais par chemin relatif vers `packages/core`
- Renderer passif : il observe l'état du core, il ne le mute pas
