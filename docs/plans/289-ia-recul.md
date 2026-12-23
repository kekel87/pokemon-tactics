# Plan 289 : l'IA ne se met plus K.O. avec son propre recul

Statut : codé, recette à faire. Branche `recul-et-baies`, partie de `ia-marais`. Carte TACHE-1.

## Ce que tu verras à l'écran

- À peu de PV, l'IA Moyenne ou Difficile ne joue plus Martobois, Rapace ou Métalaser si le recul peut la mettre K.O. pour rien.
  Elle le fait encore pour emporter un adversaire, sauf avec son dernier Pokémon quand il reste des ennemis debout.
- À tous les niveaux, elle ne prend plus un coup dans un Clone pour un K.O.
- À PV pleins, elle préfère un peu plus souvent une attaque sans recul de force voisine.
- Un Pokémon à Tête de Roc ou Garde Magik n'est pas concerné.
- Règle du jeu corrigée : une attaque à recul ratée, ou lancée sur un type immunisé, ne coûte plus 1 PV. Métalaser garde son
  coût.

## Comment

- `recoilCost` compte une fois par attaque le recul du lanceur, et par cible Peau Dure et Casque Brut. La mort se juge au
  pire tirage, le reste sur le dégât attendu.
- Un recul choisi pèse deux fois moins qu'un recul subi : au même poids, l'IA passait trop souvent son tour.
- La note d'un déplacement compte aussi le recul : l'IA ne vient plus au contact pour une attaque qu'elle refusera.

## Vérification

- 400 combats au hasard où chaque Pokémon a une attaque à recul : 75 K.O. par recul sans échange avant (sur 2 520 emplois), 3
  après (sur 2 205).
- Duel contre l'ancienne IA, 800 combats en Difficile : 389 victoires à 366, pas de gain de force démontré.
- `known-abilities.test.ts` : Martobois à peu de PV, pire tirage, Métalaser sur deux cibles, dernier Pokémon, Clone.

## Laissé de côté

Les baies Figuy, Wiki, Mago, Gowav et Papaya rendent encore confus sur Champ Brumeux (noté dans `deferred-findings.md`).
Orbe Vie, le raté de Pied Voltige et Explosion en fin de combat ne sont pas comptés non plus.
