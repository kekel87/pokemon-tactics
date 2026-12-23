# Plan 307 : deux prévisions fausses

Statut : codé, recette à faire. Branche `previsions-restantes`, partie d'`ia-deux-tours`.

## Ce que tu verras à l'écran

- Un Pokémon gelé qui a Cran et vise avec une attaque qui le dégèle (Roue de Feu, Boutefeu…) voit les dégâts qu'il fera
  vraiment : sans le bonus de Cran, puisqu'il dégèle avant de frapper.
- Un Pokémon sur le point de devenir Glace grâce à Protéen voit 30 % sur Glaciation, et plus 20 %.

## Comment

- La prévision de dégâts évalue une copie dégelée du lanceur quand la capacité le dégèle. Ce qui lit son statut (Cran,
  Rage Poison, Façade…) suit, sans cas par talent. L'IA, qui lit la même prévision, en profite.
- La précision des capacités qui mettent K.O. en un coup lit les types que le coup utilisera.

## Vérification

- `forecast-accuracy.integration.test.ts` : la prévision comparée au coup joué.
- Placement : « Terminer », Annuler depuis le roster et la fin du temps en ligne annulent d'abord l'orientation en
  cours, son Pokémon ne reste plus à l'écran hors du combat (`placement-flow.integration.test.ts`).

## Laissé de côté

- Rien : un type Vol que Protéen ramène au sol a maintenant le bonus de sa case (magma pour une attaque Feu) dans la
  prévision, comme dans le coup joué.
