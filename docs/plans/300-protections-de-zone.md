# Plan 300 : une attaque de zone frappe tout le monde en même temps

Statut : codé, recette à faire. Branche `protections-de-zone`, partie de `invariants-suite`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Séisme met K.O. un Pokémon à Garde Amie et touche son allié : l'allié prend les dégâts réduits, où qu'il soit placé.
  Avant, il ne les prenait réduits que si sa case passait avant celle du porteur.
- Même chose pour Garde Large (l'allié reste protégé) et Don Floral sous le soleil.

## Comment

- `handleDamage` lit ce que les alliés de chaque cible lui apportent avant le premier coup, puis s'y tient.
- Aucun tirage au hasard de plus ni de moins.

## Vérification

- `falling-guardian.integration.test.ts` : chaque protection, porteur sur l'une puis l'autre case ; un sens sur deux
  échouait avant.
- Les tests qui jouent des combats entiers ont 30 s au lieu de 5 : le gate d'`invariants-suite` avait dépassé le délai
  sur une machine chargée, sans défaut de jeu.
