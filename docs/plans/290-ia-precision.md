# Plan 290 : l'IA tient compte de la précision et de ce que ses attaques lui coûtent

Statut : codé, recette à faire. Branche `couts-en-pv`, partie de `recul-et-baies`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA Moyenne ou Difficile préfère une attaque sûre à une attaque de force voisine qui rate souvent. Elle insiste moins contre
  une cible qui a monté son Esquive ou qui se tient dans l'herbe haute.
- À peu de PV, elle compte ce que lui coûte Orbe Vie, et le risque de rater Pied Voltige ou Pied Sauté.
- Facile ne change pas.
- Règle du jeu corrigée : Orbe Vie ne blesse plus un Pokémon qui a Garde Magik.

## Comment

- `BattleEngine.hitChance` lit la même précision que le panneau d'aperçu ; la valeur d'une attaque est multipliée par elle.
- Orbe Vie et la chute entrent dans `recoilCost`, avec le recul.

## Vérification

- 400 combats au hasard : 5,6 % d'attaques ratées avant, 4,4 % après.
- Duel contre l'ancienne IA, 800 combats en Difficile : 370 victoires à 371, aucun gain de force.
- `known-abilities.test.ts` et `life-orb.test.ts`.

## Laissé de côté

- Sans Limite devrait aussi annuler le coût d'Orbe Vie quand il renforce l'attaque.
- Explosion jouée par le dernier Pokémon.
