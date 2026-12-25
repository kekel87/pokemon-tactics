# Plan 325 : l'équilibrage de décembre 2026 de Pokémon Champions

Statut : codé, recette à faire. Branche `champions-decembre`, partie de `combat-suite`. Suite du plan 223.

Accord de Michaël pour un lot à part, le 24/12/2026.

## Ce que tu verras à l'écran

- Grincement, Strido-Son, Aile d'Acier et Souffle Glacé ne ratent plus (précision 100), Éboulement presque plus (95).
- Éboulement apeure enfin : 20 % de chances par cible. Jusqu'ici il ne le faisait jamais, malgré son texte.
- Rage Poison (Mangriff) double les capacités physiques, au lieu de ×1,5.
- Les capacités d'un porteur de Nerfs d'Acier (Duralugon, Pondralugon) passent à travers un Clone.
- Torche : une fois allumé, le bonus Feu reste jusqu'au K.O., même après une Méga-Évolution (Démolosse, Heatran, Lugulabre) ou un
  talent perdu.
- Dans l'éditeur d'équipe, 56 Pokémon changent de capacités proposées, dont 20 en perdent.
- Une équipe sauvegardée qui a une capacité perdue s'ouvre et se joue comme avant, et le jeu le dit : « Kecleon
  n'apprend plus : Toxik. » dans la liste des équipes, au choix d'équipe et dans l'éditeur, où la capacité porte
  « ⚠ Cette espèce n'apprend plus cette capacité ».
- Pouvoir Lunaire baisse l'Attaque Spéciale moins souvent (10 %), Lyophilisation ne gèle plus, Fil Toxique baisse la
  Vitesse de 2 crans, et Incisif renforce Draco-Griffe, Griffe Ombre, Griffe Acier et Éclate Griffe.

## Source

`smogon/pokemon-showdown`, dossier `data/mods/champions`, lu au commit `54ec6f0868122a11932f820f89494ad6acb0f733`
(24/12/2026). L'équilibrage lui-même : `273d6e7672`, `d5a4a8f1e8`, `a3f2e8ad35` et `412331b93f` (2 décembre).
Comparé au commit `9fb3a5b99f` (relevé du 4 octobre) : mêmes fichiers Champions que ceux de notre dernier cache.

## Changements repris

| Quoi | Avant | Après | Où |
|---|---|---|---|
| Grincement, Strido-Son : précision | 85 | 100 | génération |
| Aile d'Acier, Souffle Glacé : précision | 90 | 100 | génération |
| Éboulement : précision | 90 | 95 | génération |
| Éboulement : peur | jamais chez nous (30 % dans la source) | 20 % | `tactical.ts` |
| Rage Poison | ×1,5 | ×2 | `ability-definitions.ts` |
| Nerfs d'Acier | ignore Par Ici et Poudre Fureur | et passe à travers Clonage | `substitute-system.ts` |
| Torche | bonus perdu avec le talent | bonus gardé jusqu'au K.O. | `hasAbsorbedFire`, `damage-calculator.ts` |
| Listes de capacités | | 52 espèces de la référence | génération |

- Aucune puissance, aucun PP ne change : aucun coût en temps ne change.
- Aucun des 422 sets ne devient illégal.
- Éboulement sans peur venait de `decision-303`, faute de statut à l'époque ; `decision-365` a levé cette raison.
- L'IA croyait qu'un Clone sauvait sa cible même face à un talent qui le traverse : corrigé, Infiltration comprise.

## Écartés

- Cœur Soin est déjà à 50 % (`decision-1116`).
- Ultime Bastion, Dernier Recours, Plat du Jour, Repli Tactique, Croque Fort, Amour Filial sur un K.O. en un coup : notre
  moteur fait déjà ce que la source vient de corriger.
- Statuts : le fichier n'a changé que d'écriture. Objets : seuls des retours ou retraits de la liste autorisée, que
  notre jeu n'applique pas.
- Commandant : les coups qui visent Nigirigon vont sur Oyacata. Règle de combat double, sans équivalent sur la grille.

## Écarts plus anciens, alignés aussi

Déjà dans Champions avant octobre, sans décision au graphe pour les justifier. Commit à part, retirable seul.

| Quoi | Avant | Après |
|---|---|---|
| Pouvoir Lunaire : baisse d'Attaque Spéciale | 30 % | 10 % |
| Lyophilisation : gel | 10 % | jamais |
| Fil Toxique : Vitesse | 1 cran | 2 crans |
| Draco-Griffe, Griffe Ombre, Griffe Acier, Éclate Griffe | pas renforcées par Incisif | ×1,5 avec Incisif |

La génération lit maintenant les textes anglais propres à Champions (`champions: { … }` dans `text-moves.ts`) : Tête de
Fer, Griffes Funestes et Ruée d'Or disent enfin la bonne valeur. Lyophilisation et Fil Toxique ont leur texte dans les
trois langues (`description-overrides.ts`).

## Le signalement d'une capacité perdue

- `packages/app/src/team/lost-moves.ts` ne garde que les erreurs `IllegalMove` de `validateTeamSet`, donc la légalité
  réelle : lignée et `learnset-extensions` comprises.
- L'avis reprend le style de celui des doublons d'espèce, sans bloquer « Lancer ».
- Aucun set du dépôt n'est signalé (test).
- Un import Showdown avec une capacité jamais apprise reçoit la même phrase : le jeu ne garde pas les anciennes listes.

## Aventure

Les capacités par niveau ne bougent pas : `reference/level-up-moves.json` ne dépend pas des
listes de Champions. Une partie dont un Pokémon connaît une capacité retirée s'ouvre et se joue comme avant
(`lost-moves-save.integration.test.ts`). Les précisions et les talents ci-dessus, eux, valent aussi en Aventure.
