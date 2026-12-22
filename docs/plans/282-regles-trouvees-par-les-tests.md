# Plan 282 : sept règles corrigées en écrivant les tests manquants

Statut : codé, recette à faire. Branche `tests-manquants`, partie de `tests-ia`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Vent Arrière, Gravité, Zone Magique et les autres zones s'arrêtent à la durée prévue même si leur lanceur est K.O. ;
  elles restaient jusqu'à la fin du combat.
- Bâillement est arrêté par un Clone et par Rune Protect.
- Vampigraine sur un porteur de Suintement blesse celui qui l'a posée, et ne lui rend jamais plus que les PV perdus.
  Garde Magik protège de Suintement.
- Un Pokémon amoureux d'un adversaire K.O. ne perd plus son tour.
- Fatal-Foudre touche une cible en vol sans doubler ses dégâts (seuls Tornade et Ouragan doublent).
- Annule Garde touche aussi une cible en vol, sous terre, sous l'eau ou disparue.

## Vérification

Six nouveaux fichiers de tests (sommeil, Attraction, Vampigraine, semi-invulnérabilité, durées de terrain, Calcination)
et `forced-teleport.test.ts` complété.

## À tester

1. Lancer Vent Arrière puis perdre le lanceur : le vent tombe après ses tours restants.
2. Attraction, puis K.O. du lanceur par une attaque ou Vampigraine : la cible rejoue normalement.
