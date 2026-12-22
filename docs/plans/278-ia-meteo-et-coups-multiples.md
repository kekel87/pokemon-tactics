# Plan 278 : prévision des coups multiples, météo et Abri pour l'IA

Statut : en cours. Branche `ia-effets-c2`, partie de `crans-et-ripostes`.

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
