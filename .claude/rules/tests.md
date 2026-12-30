---
paths:
  - "**/*.test.ts"
---

- Pas de commentaires dans les tests unitaires. Commentaires OK (avec parcimonie) dans les tests d'integration/scenario
- Bloc Gherkin pour les tests scenario (Given/When/Then)
- Utiliser les factories de `packages/core/src/testing/` -- jamais de mocks inline
- `buildMoveTestEngine` pour les tests de moves
- Les fichiers de test sont a cote du fichier teste (meme dossier)
- Nommage : `{fichier}.test.ts`
- Un fichier qui pose un `vi.mock` commence par `vi.hoisted(() => { vi.resetModules(); })` : le projet `unit` tourne en `isolate: false`, un module déjà chargé par un autre fichier du même fil ignorerait le mock. Mocker seulement ce qui sert, jamais un paquet entier réduit à une constante (le faux module fuit vers les fichiers suivants).
