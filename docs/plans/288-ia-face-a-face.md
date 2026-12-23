# Plan 288 : l'IA ne reste plus plantée en face de l'adversaire

Statut : codé, recette à faire. Branche `ia-marais`, partie de `ia-deplacements`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Sur la Tourbière, l'IA traverse le marais pour venir au contact. Elle restait sur sa rive et passait son tour.
- Quand un combat tourne en rond parce que chacun craint d'avancer le premier, l'IA finit par avancer.

## Comment

- Le marais coûte un demi-pas dans la note d'un déplacement, contre 8 points avant, comme la lave. Passer son tour face à
  l'ennemi vaut moins qu'un pas, sinon les Pokémon lents attendaient encore en Facile et en Moyenne.
- Position répétée (filet anti-boucle existant) : la peur d'être exposé ne compte plus pour les déplacements, et l'IA
  écarte tout son jeu habituel. Se retourner ou viser la case voisine avec la même capacité ne compte pas comme un autre
  jeu.
- Le filet compte par Pokémon : trois alliés qui passent ne font plus lâcher un K.O. au quatrième.

## Vérification

- Combats de 6 contre 6, arrêtés à 1 000 actions, blocages avant puis après : Tourbière en Difficile 11 sur 20 puis 0 sur
  20, en Facile 8 sur 10 puis 0 sur 10 ; Toundra 2 sur 20 puis 0 sur 15.
- Restent de rares duels de fin de partie sans vainqueur, souvent avec un Pokémon qui se soigne (2 sur 60 combats en
  Difficile, nouvelle IA contre ancienne).
- Force sur Arène Simple et Forêt Dense contre l'ancienne IA : 35 victoires sur 60 en Facile, 32 sur 58 en Difficile.
- `standoff.integration.test.ts` et `repetition-guard.test.ts` échouent sans la correction.

## Contrepartie

Traverser coûte : sur la Tourbière, l'IA qui avance gagne 12 combats et en perd 26 contre l'ancienne, qui attend sur sa
rive. Attendre puis traverser a été essayé : 8 blocages sur 20 et pas plus de victoires.

## À tester

Un combat sur la Tourbière contre l'IA, en restant sur ta rive : elle vient te chercher.
