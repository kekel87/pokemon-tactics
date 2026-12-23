# Plan 302 : l'écran montre chaque coup au bon moment

Statut : codé, recette à faire. Branche `coups-au-bon-moment`, partie de `petits-ecarts`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Après une ruée (Éclair Fou, Draco-Charge…), la cible perd ses PV, tombe K.O. ou recule quand le coup la touche. Avant,
  elle le faisait dès l'arrivée du lanceur, et la poussée de Draco-Charge n'était pas animée.
- Une attaque de zone qui met K.O. un premier Pokémon ne vide plus la barre des suivants avant leur propre coup.
- En fin de tour, les PV baissent au moment des dégâts (poison, terrain), pas à l'annonce du statut.

## Comment

- Le moteur a une action d'avance sur l'écran. `syncBoard`, appelé en cours d'animation, laisse en place les Pokémon dont
  des événements restent à montrer. Le recalage complet en fin d'action ne change pas.

## Vérification

- `random-clicks.integration.test.ts` : des combats entiers joués par des clics au hasard, avec le vrai moteur. Aucun clic
  refusé, aperçu égal aux cases touchées, rien de montré avant son coup. 8 combats sur 12 échouaient avant.
- 250 combats de plus sans défaut.

## Laissé de côté

- L'aperçu des ruées n'est pas comparé (il montre le trajet, pas seulement la case frappée).
- La caméra, les sons et les vraies durées ne sont pas couverts : à juger à l'œil.
