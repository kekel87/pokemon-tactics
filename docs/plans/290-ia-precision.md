# Plan 290 : l'IA tient compte de la précision et de ce que ses attaques lui coûtent

Statut : codé, recette à faire. Branche `couts-en-pv`, partie de `recul-et-baies`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA Moyenne ou Difficile préfère une attaque sûre à une attaque de force voisine qui rate souvent. Elle insiste moins contre
  une cible qui a monté son Esquive ou qui se tient dans l'herbe haute.
- À peu de PV, elle compte ce que lui coûte Orbe Vie, et le risque de rater Pied Voltige ou Pied Sauté.
- Elle compte aussi l'Esquive pour Croc Fatal, Tout ou Rien, les K.O. en un coup et les poussées dans le vide. Elle ne renonce à
  se renforcer que si son K.O. a plus d'une chance sur deux de toucher.
- Facile ne change pas.
- Règle du jeu corrigée : Orbe Vie et un Pied Voltige raté ne blessent plus un Pokémon qui a Garde Magik.
- Le panneau d'aperçu annonce une attaque sûre dès que l'un des deux Pokémon a Annule Garde, au lieu de sa précision normale.

## Comment

- `BattleEngine.hitChance` lit la même précision que le panneau d'aperçu ; la valeur d'une attaque est multipliée par elle. Elle
  prend le lanceur là où il se tiendra, comme `suffersLifeOrb` : une Zone Magique peut couvrir une case et pas l'autre.
- Orbe Vie et la chute entrent dans `recoilCost`, avec le recul. Orbe Vie ne coûte rien contre un Clone.

## Vérification

- 400 combats au hasard : 5,6 % d'attaques ratées avant, 4,4 % après.
- Duel contre l'ancienne IA, 800 combats en Difficile : 370 victoires à 370, aucun gain de force.
- `known-abilities.test.ts`, `life-orb.test.ts`, `high-jump-kick.test.ts` et `preview-move.test.ts`.

## Laissé de côté

- Sans Limite devrait aussi annuler le coût d'Orbe Vie quand il renforce l'attaque.
- Explosion jouée par le dernier Pokémon.
- Pied Voltige lancé dans un Abri : l'IA ne lit pas encore l'Abri (question TACHE-34).
- La précision des capacités de statut (Hypnose, Spore) et des effets secondaires n'est pas comptée : fait au plan 291.
- L'IA Moyenne et le panneau du joueur lisent tous deux l'effet d'une Poudre Claire pas encore révélée.
