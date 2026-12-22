# Plan 284 : capacités qui en appellent une autre, en ligne

Statut : codé, recette à faire. Branche `parties-synchronisees`, partie de `combats-au-hasard`. Carte TACHE-1.

## Ce que tu verras à l'écran

- En ligne, Métronome, Assistance, Blabla Dodo, Mimique et Photocopie donnent le même résultat chez tous les joueurs.
  Avant, l'autre machine refusait la cible ou tirait une autre capacité, et la partie se désynchronisait. Regarder la
  capacité tirée puis changer d'avis suffisait.
- Le replay et la reprise d'une partie qui les contient rejouent la même chose.
- Une capacité appelée redirigée par la confusion vers une cible impossible échoue et dépense l'action. Avant, elle était
  refusée et on pouvait rejouer.
- Un Pokémon paralysé qui ne peut pas bouger ne charge plus au moyen de Mimique ; l'IA le pouvait.

## Comment

- Le hasard de la capacité appelée se tire au début du tour, au même moment partout, et non quand le joueur la regarde.
- L'action de Mimique nomme le Pokémon copié (`copiedMonId`), que la case visée ne suffit pas à retrouver.
- Une action reçue prépare la capacité appelée avant d'être jugée légale (`prepareReceivedAction`), seulement si l'acteur
  peut la jouer et si le Pokémon copié est à portée : une action refusée ne consomme aucun hasard.

`NETWORK_VERSION` monte une seule fois, à l'intégration de la pile : l'action a un champ de plus et le hasard se tire à
un autre moment.

## Vérification

`synced-battles.integration.test.ts` : 40 parties tirées au hasard, jouées par deux moteurs puis rejouées, dont l'état
est comparé après chaque action. Toutes divergeaient avant la correction ; 1 200 jouées une fois sans divergence
détectée.

## À tester

En ligne à deux, un Pokémon avec Métronome : le sélectionner, annuler, se déplacer, le relancer sur un adversaire. Les
deux écrans montrent la même attaque et la partie continue.
