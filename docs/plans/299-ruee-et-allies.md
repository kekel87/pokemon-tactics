# Plan 299 : un seul calcul pour le trajet d'une ruée

Statut : codé, recette à faire. Branche `invariants-suite`, partie de `invariants-au-hasard`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Avec un allié sur le trajet, le lanceur d'une ruée (Éclair Fou, Vive-Attaque…) le traverse et va jusqu'à l'ennemi.
  Avant, il s'arrêtait devant l'allié et frappait l'ennemi à distance. L'aperçu montre ce vrai trajet.
- Une ruée repoussée par un Champ Psychique ne touche plus l'ennemi qui est derrière.
- Un Pokémon volant frappe l'ennemi posé derrière ou sur un mur qu'il survole.
- Une ruée confuse frappe l'allié vers lequel elle est redirigée. Avant, elle le ratait.
- L'IA va au contact de sa cible au lieu de la frapper de loin.
- Avec Herbe Pouvoir, Lance-Soleil part vers la direction choisie. Avant, l'écran croyait à un tour de charge et visait
  ailleurs. Même correction pour Photocopie d'une capacité en deux tours. L'aperçu de Tour Rapide ne colore plus un ennemi trop haut pour être touché.

## Comment

- `resolveDash` (grille) rend la case frappée, la case d'arrivée, le mur et la barrière. Le moteur s'en sert pour les cases
  touchées et pour le déplacement ; l'ancien second calcul (`dashPath`) disparaît.
- Un ennemi à portée : le lanceur va jusqu'à lui, quelle que soit la case visée. Personne : il s'arrête à la case visée.
- Un allié sur la dernière case est frappé (règle d'avant) et protège du mur ou de la barrière qui le suit. Un corps K.O.
  est traversé mais ne protège de rien.
- Mur et barrière sur la même case : le mur prime, une ruée collée à lui reste donc refusée.
- Une ruée repoussée sur place n'a aucune cible : l'aperçu montre la case du lanceur, sans estimation de dégâts.
- L'écran prend `tilesHitBy` et `isWindingUp` au moteur au lieu de refaire le calcul.

## Vérification

- `dash-past-ally.integration.test.ts` : 6 de ses 10 premiers cas échouaient avant la fusion ; deux cas de corps K.O. ajoutés après relecture.
- Aperçu contre moteur, 1 674 comparaisons sur toutes les capacités : aucun écart hors capacités sur soi, où l'écran montre
  exprès le rayon de l'effet.
- 300 combats au hasard sans anomalie ; duels de 500 combats : 239 à 239, 235 à 235, 231 à 231.

## Laissé de côté

- L'allié traversé reste rouge dans l'aperçu (decision-519) : question TACHE-43.
- Allié collé au lanceur et ennemi juste derrière : aucune case libre, le lanceur frappe sans bouger.
