# Plan 287 : l'IA se place là où elle peut vraiment frapper

Statut : codé, recette à faire. Branche `ia-deplacements`, partie de `ia-coups-perdus`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA ne va plus se poster en diagonale d'un adversaire avec une attaque en ligne, ni trop près avec une attaque à
  portée minimale (Déflagration), ni sous une corniche trop haute pour son coup de mêlée.
- Elle utilise les cases que les cônes et les frappes larges atteignent sur les côtés, qu'elle croyait hors de portée.

## Comment

- `canHitFrom` (moteur) dit si une visée depuis une case toucherait la cible, avec le calcul de l'exécution. La note d'un
  déplacement l'utilise à la place d'une distance et d'une ligne de vue.
- `canHitFrom` pose les Pokémon sur la grille le temps du calcul, puis les remet : l'ancienne case du lanceur redevient libre,
  et une charge s'arrête bien sur la cible déplacée.
- La peur d'être éjecté lit le même calcul : Draco-Queue compte en diagonale, une charge non alignée ne compte plus.
- Laissé de côté : l'explosion arrêtée par un mur qui éclabousse une cible non visée.

## Vérification

- 300 combats au hasard entre IA Difficiles : 6,1 % des déplacements menaient à une case sans cible alors qu'une autre en
  offrait une, 0,4 % maintenant.
- `can-hit-from.integration.test.ts` compare la prévision aux visées permises une fois sur place.
- Duel ancienne IA contre nouvelle sur 800 combats accidentés : 370 victoires à 360 en Difficile, 387 à 370 en Facile. Pas
  de gain de force démontré, seulement moins de placements absurdes.
- Coût : 1,9 ms par décision contre 1,7, sans changement sur les pires décisions (150 ms sur Le Mur).

## À tester

Un combat contre l'IA avec des Pokémon à attaque en ligne (Lance-Flammes) : elle s'aligne avant de frapper.
