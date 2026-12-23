# Plan 298 : ce qui doit rester vrai dans n'importe quel combat

Statut : codé, recette à faire. Branche `invariants-au-hasard`, partie de `ia-renforts`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Une explosion (Bomb-Beurk, Météores, Draco-Météore…) lancée pile sur un Pokémon le frappe du côté du lanceur : moins de
  dégâts de face, plus de dos. Avant, elle comptait toujours comme venant de l'ouest, où que soit le lanceur.
- Abri arrête donc bien une explosion reçue de face. Avant, un Pokémon tourné vers l'est n'était jamais protégé.
- Si un mur arrête l'explosion, le côté du coup se lit depuis l'endroit où elle éclate vraiment.
- Un Pokémon poussé, qui glisse ou qui est renvoyé (Draco-Queue, Hurlement, Carton Rouge…) déclenche le piège de la case où
  il arrive. Avant, rien ne se passait. Les cases traversées ne comptent pas (règle du plan 131).
- Un Pokémon confus qui se déplace au hasard ne grimpe plus un mur et ne saute plus d'une falaise ; le magma le brûle et
  les pièges au sol se déclenchent.
- Annuler un déplacement n'arrache plus les racines de Racines.

## Comment

- `getAttackOrigin` reçoit le défenseur : sur l'épicentre, le coup vient du lanceur ; à côté, de l'épicentre (inchangé).
- `impactOf` donne l'épicentre réel à la prévision, au coup et à Abri.
- `applyLandingHazards` passe après les effets de la capacité.
- `walk` porte les effets des cases traversées, pour le déplacement normal comme pour le confus.
- `preMoveSnapshot` garde aussi `movedThisTurn`.

## Vérification

- Événements contre état (PV, crans, statuts, objets, positions) : 267 000 actions, aucun écart.
- Même combat sur une carte tournée d'un demi-tour : 400 combats. Les écarts restants viennent de cases ou de
  directions tirées au hasard, de la visée d'Assistance dans la sonde, et du cas noté ci-dessous.
- `random-battles.integration.test.ts` vérifie en plus qu'aucun PV, cran, statut ou objet ne change sans un événement du
  bon genre ; 600 combats de plus joués une fois sans écart.

## Laissé de côté

- Garde Amie ou Garde Large quand leur porteur tombe pendant l'attaque de zone : `.claude/deferred-findings.md`.
- Un Pokémon poussé contre un mur monte dessus, quelle que soit la hauteur : question TACHE-42.
- Une ruée peut finir sur un obstacle bas ou dans la lave : `.claude/deferred-findings.md`.
- Rendre les PV perdus dans un piège quand on annule : question TACHE-41.
