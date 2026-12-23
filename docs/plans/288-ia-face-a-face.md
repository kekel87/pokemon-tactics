# Plan 288 : l'IA ne reste plus plantée en face de l'adversaire

Statut : codé, recette à faire. Branche `ia-marais`, partie de `ia-deplacements`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Sur la Tourbière, l'IA traverse le marais pour venir au contact. Elle restait sur sa rive et passait son tour.
- Quand un combat tourne en rond parce que chacun craint d'avancer le premier, l'IA finit par avancer.

## Comment

- Le marais coûte un demi-pas dans la note d'un déplacement, contre 8 points avant, comme la lave.
- Position répétée (filet anti-boucle existant) : la peur d'être exposé ne compte plus pour les déplacements, et
  l'IA prend la meilleure action autre que son habituelle.

## Vérification

- Combats de 6 contre 6 entre IA Difficiles, arrêtés à 1 000 actions : Tourbière, 11 bloqués sur 20 avant, 1 sur 40 après ;
  Toundra, 2 sur 20 avant, aucun après. Reste un duel où Porygon se soigne sans fin.
- `standoff.integration.test.ts` : ses 4 tests échouent avec l'ancienne IA.

## Contrepartie

Traverser coûte : sur la Tourbière, l'IA qui avance gagne 12 combats et en perd 26 contre l'ancienne, qui attend sur sa
rive. Attendre puis traverser a été essayé : 8 blocages sur 20 et pas plus de victoires.

## À tester

Un combat sur la Tourbière contre l'IA, en restant sur ta rive : elle vient te chercher.
