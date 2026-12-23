# Plan 303 : les règles tranchées le 23/12

Statut : codé, recette à faire. Branche `regles-tranchees`, partie de `coups-au-bon-moment`. Cartes TACHE-35, 39, 40, 41
et 42.

## Ce que tu verras à l'écran

- Un Pokémon gelé qui connaît une attaque qui dégèle (Roue de Feu, Feu Sacré, Boutefeu, Ébullition…) garde son tour. Il ne
  peut pas se déplacer, ses autres attaques sont grisées et l'infobulle dit pourquoi. Il dégèle en attaquant.
- Abri, Détection et Pico-Défense arrêtent toute la capacité de face et de côté : plus de paralysie, de baisse de stats ni
  de poussée à travers. De dos, tout passe encore.
- Annuler un déplacement rend tout ce que les pièges ont pris : PV, statut, Vitesse, et les Pics Toxik absorbés. Un
  adversaire que le pas avait libéré (Regard Noir, Attraction) est tenu de nouveau.
- Une poussée s'arrête contre un mur, avec des dégâts de choc s'il fait 2 de haut ou plus.
- Poudre Dodo endort dès qu'elle touche (précision 75 %). Avant, un second jet de 75 % s'ajoutait.

## Choix par défaut

- Pokémon gelé et amoureux : l'amour peut encore lui faire perdre son tour.
- Gelé en pleine recharge, ou verrouillé sur une autre capacité : son tour est perdu.
- Abri laisse passer ce que le canon laisse passer (Hurlement, Regard Noir, Buée Noire, pièges, Prescience).
- Bloquée par toutes ses cibles, une capacité ne fait rien non plus à son lanceur : pas de Vitesse de Nitrocharge, pas de
  baisse de Close Combat, pas de K.O. de Souvenir. Elle annonce le blocage une seule fois, même en plusieurs coups.
- Un allié soigne toujours un Pokémon sous Abri (Vibra Soin, Boule Pollen).
- Gelé, Flamme Ultime ne sauve que les types Feu : elle échoue pour les autres.
- Une attaque à charge (Lance-Soleil, Tunnel…) verrouille le déplacement comme les autres : on ne l'annule plus ensuite.
- Garde Large ne bloque toujours pas les effets ajoutés : la question ne portait que sur Abri.
- Un mur se juge comme en marchant : plus de 0,5 de dénivelé. Un Pokémon qui vole passe au-dessus.

## Vérification

- `shield-whole-move`, `undo-traps`, `frozen-turn` (tests d'intégration) et `knockback-prediction.test.ts`.
- Combats au hasard (moteur seul, puis vrais clics) et IA contre IA : aucun invariant rompu, aucun combat figé.
