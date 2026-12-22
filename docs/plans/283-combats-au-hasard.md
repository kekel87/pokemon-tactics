# Plan 283 : combats au hasard

Statut : codé, recette à faire. Branche `combats-au-hasard`, partie de `tests-manquants`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Une charge (Vive-Attaque, Électacle…) qui met son lanceur K.O. contre un mur ou dans une chute compte comme un vrai
  K.O. : le combat se termine si c'était le dernier. Avant, il continuait sans adversaire. La cible n'est pas touchée.
- Un Pokémon qui retombe dans la lave à la fin de Vol Magnétik et n'y survit pas laisse la main au suivant. Avant, la
  partie restait bloquée sur lui.
- Un Pokémon confus ne vise plus hors de la carte ni un mur ; l'attaque était refusée. Un allié caché derrière un mur
  n'est plus choisi non plus.
- Le K.O. par Boue Noire n'est plus annoncé deux fois.
- Le malus d'Intimidation tombe dès que son porteur est K.O., et non à l'action suivante.

## Vérification

`random-battles.integration.test.ts` joue 60 combats entiers : Pokémon, talents, objets, capacités et relief tirés au
hasard, l'IA difficile choisissant 40 % des actions. Après chaque action : PV et crans dans leurs bornes, un Pokémon par
case, un seul K.O. annoncé par Pokémon, combat fini si et seulement s'il reste moins de deux équipes, main à un Pokémon
debout. `unusual-faints.integration.test.ts` rejoue les défauts trouvés.

## À tester

1. Avec un Pokémon presque K.O., lancer Vive-Attaque contre un mur : K.O., puis tour suivant ou fin du combat.
2. Vol Magnétik au-dessus de la lave jusqu'à sa fin : K.O., et le combat continue.
