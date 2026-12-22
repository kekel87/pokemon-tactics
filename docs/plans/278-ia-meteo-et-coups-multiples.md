# Plan 278 : prévision des coups multiples et météo pour l'IA

Statut : codé, recette à faire. Branche `ia-effets-c2`, partie de `crans-et-ripostes` ; à prendre avec
`ecarts-de-regles-3`, qui corrige et complète ce lot.

## Ce que tu verras à l'écran

- La prévision d'une capacité à plusieurs coups (Balle Graine, Double Pied, Triple Axel) affiche le total, du pire au
  meilleur tirage. Avant, elle n'affichait que le premier coup, et « K.O. » manquait souvent.
- Baston, Cadeau et Dégommage ont une vraie prévision.
- Ceinture Force et Fermeté ne sont plus annoncées comme sauvant la cible d'un double coup.
- L'ordinateur joue Baston et Cadeau, et pose Zénith, Danse Pluie, Tempête de Sable ou Chute de Neige quand cette
  météo sert plus son équipe que la tienne.

## Choix

- La météo n'est jamais posée si elle est déjà là, si un lanceur plus lent la tient, ou si un K.O. est possible.
- Le palier qui ne lit pas les talents ennemis ne compte que ceux déjà révélés.

## Vérification

`hit-power-range.test.ts` compare la prévision aux dégâts réels ; `weather-advantage.test.ts` ; duels de l'IA contre
elle-même, avec et sans la capacité.

## Écarté : Abri

Essai : Abri, Détection et Pico-Défense quand un ennemi peut mettre K.O. au tour suivant et qu'aucun K.O. n'est possible,
jamais deux fois de suite. Duel de la même IA avec et sans, 240 parties : 124 à 114, 2 jamais finies. Pas de gain
démontré, donc retiré ; le code reste lisible dans le commit 67773c21.

## Mesure : la météo

Même duel, 240 parties : 127 victoires avec, 113 sans, aucune partie bloquée, 146 météos posées. L'écart reste dans le
bruit, comme pour Abri : pas de gain démontré, pas de dégât non plus. Gardée quand même, parce que l'IA se sert ainsi des
météos ajoutées au plan 269 sans rallonger ni bloquer les parties. Mesuré avant la prise en compte des Lunettes Filtre.
