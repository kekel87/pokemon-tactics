# Plan 299 : une ruée passe vraiment à travers ses alliés

Statut : codé, recette à faire. Branche `invariants-suite`, partie de `invariants-au-hasard`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Avec un allié sur le trajet, le lanceur d'une ruée (Éclair Fou, Vive-Attaque…) le traverse et va jusqu'à l'ennemi.
  Avant, il s'arrêtait devant l'allié et frappait l'ennemi à distance.
- L'aperçu jaune montre ce vrai trajet. Avant, il s'arrêtait sur l'allié et l'annonçait comme cible.

## Comment

- `dashPath` ne s'arrête que devant un ennemi, et ne finit jamais sur un allié (règle écrite : `docs/game-design.md`,
  « Alliés se traversent librement, déplacement et dash »).
- L'aperçu demande les cases au moteur (`tilesHitBy`) au lieu de les recalculer sans connaître les alliés.

## Vérification

- `dash-past-ally.integration.test.ts` et un test d'aperçu, en échec sur l'ancien code.
- Camps échangés : 250 combats, 40 875 actions, aucun écart.

## Laissé tel quel

- Un allié posé sur la toute dernière case de la ruée, sans ennemi avant lui, reste touché : c'était déjà la règle.
