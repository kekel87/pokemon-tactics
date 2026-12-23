# Plan 289 : l'IA ne se met plus K.O. avec son propre recul

Statut : codé, recette à faire. Branche `recul-et-baies`, partie de `ia-marais`. Carte TACHE-1.

## Ce que tu verras à l'écran

- À peu de PV, l'IA Moyenne ou Difficile ne joue plus Martobois, Rapace ou Métalaser si le recul la met K.O. pour rien. Elle
  le fait encore pour emporter un adversaire avec elle.
- À PV pleins, elle préfère un peu plus souvent une attaque sans recul de force voisine.
- Un Pokémon à Tête de Roc ou Garde Magik n'est pas concerné.

## Comment

Le coût du recul s'ajoute à celui de Peau Dure et de Casque Brut (`recoilCost`) : mêmes règles, un seul total.

## Vérification

- 400 combats au hasard où chaque Pokémon a une attaque à recul : 75 K.O. par recul sans échange avant (sur 2 520 emplois), 9
  après (sur 2 073).
- Duel contre l'ancienne IA, 800 combats en Difficile : 385 victoires à 366, pas de gain de force démontré.
- `known-abilities.test.ts` : Martobois et Métalaser refusés à 5 PV, sauf pour un K.O. ou avec Tête de Roc.

## Laissé de côté

Les baies Figuy, Wiki, Mago, Gowav et Papaya rendent encore confus sur Champ Brumeux (noté dans `deferred-findings.md`).
