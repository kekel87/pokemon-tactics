# Plan 339 : Aventure, un légendaire qui se balade à Kanto (essai)

**Statut : essai codé, pas validé, à ne pas réunir sans l'accord de l'humain** · Branche `legendaires-errants`, partie de
`rivaux-mobiles` (plan 337) · Kanto seulement · Répond à DRAFT-6.

## Ce que tu verras à l'écran

- Une fois la Ligue gagnée, un seul des trois se balade sur la carte : Entei si tu as pris Bulbizarre, Suicune pour
  Salamèche, Raikou pour Carapuce.
- À ton premier pas, une ligne : « Suicune parcourt la région et s'éloigne dès qu'il te voit : coupe-lui la route ! »
- À trois étapes ou moins, il s'éloigne à chacun de tes pas. Plus loin, il se promène au hasard.
- Il traverse les villes et les grottes, mais ne te passe jamais. Au fond d'un cul-de-sac (Route 25, Route 23, Route 1,
  Route 19), il ne peut plus reculer.
- Arrivé sur son étape : « Suicune n'a plus d'issue ! », puis Combattre ou Passer son chemin. En combat, il ne fuit pas.
- Battu ou capturé, il ne revient plus. Si tu perds ou quittes le combat, il reparaît plus tard.
- Artikodin, Électhor, Sulfura, Mewtwo et Mew gardent leur place.

## D'après le jeu

Lu dans `pret/pokefirered` : `src/roamer.c` (l'espèce selon le starter, niveau 50), `OneIsland_PokemonCenter_1F/scripts.inc`
(il apparaît après la Ligue, une fois la machine de Célio réparée), `src/battle_main.c` (il ne disparaît que battu ou
capturé). Notre trame n'a pas les Îles Sevii : il apparaît dès la Ligue gagnée. Johto n'en donne aucun des trois (plan 322).

## Règles

- `legendStops` (`wanderers.ts`) : s'il voit Red, il va toujours plus loin de lui, du côté qui laisse le plus de route.
  Tout droit derrière lui, Red ne le rattrape donc que par chance.
- Il ne bouge que quand Red atteint une étape : à pied ou à vélo, la poursuite est la même. Il n'y a ni Vol ni voyage rapide
  dans Kanto.
- Les tirages sortent de la date de la partie et du nombre d'étapes : recharger ne déplace personne.
- Il ne s'arrête jamais sur une étape de la trame, chez Blue, dans un camp de la Team Rocket, sur un sauvage visible, dans une
  ville, une grotte ou sur l'eau.
- Sauvegarde : une entrée de plus dans `wanderers`, une partie d'avant lui trouve sa place à l'ouverture de la carte. Battu, il
  laisse le drapeau `legend:<espèce>`, commun aux régions : à revoir si Johto donne un jour les trois.

## Choix pris par défaut

| Choix | Défaut | Où le changer |
|---|---|---|
| Lequel | un seul, selon le starter, comme dans le jeu | `speciesByStarter` (`kanto-story.ts`) |
| Quand | dès la Ligue gagnée | `needs` |
| Une seule chance | non : perdu ou quitté, il revient, comme dans le jeu | `roamingLegendLeaves` |
| Son retour | après 12 étapes, à 4 à 10 étapes de Red, en pleine forme (le jeu garde ses PV) | `rest`, `RETURN_DISTANCE` |
| Il voit Red | à 3 étapes | `sight` |
| Promenade | une étape pour deux de Red | `pace` |
| Coincé en plein trajet | Red s'arrête et choisit | `travelEvent` |

## Poursuites mesurées

20 parties, 10 villes de départ chacune, soit 200 poursuites par poursuivant, avec les vraies règles de la carte. En étapes de Red :

| | Un quart en moins de | Médiane | Neuf sur dix en moins de | Pire cas |
|---|---|---|---|---|
| Naïf, toujours vers lui | 43 | 103 | 330 | jamais en 500 étapes, 13 fois sur 200 |
| Malin, il anticipe | 20 | 35 | 75 | 181, toujours coincé |

- Le malin connaît la règle par cœur et calcule la meilleure étape : c'est un plancher, un joueur fera moins bien.
- Règles essayées et écartées sur un modèle simplifié : s'il ne traverse aucune ville, le naïf le prend en 11 étapes de
  médiane ; s'il fuit sans regarder la place qui reste, en 33.
- `legend-chase.integration.test.ts` rejoue 4 parties ; `GAMES = 20`, avec un délai plus long, redonne le tableau.

## Parties d'essai

- `?aventure=1&sauvegarde=legendaire-errant` : Red Route 5, le légendaire Route 9, tout Kanto pour s'échapper.
- `?aventure=1&sauvegarde=legendaire-coince` : il est Route 24 ; par Azuria, il n'a plus que la Route 25.

## Robot

Kanto entier, graines 1 et 2, trois starters : 6 parties sur 6 jusqu'à Mewtwo, aucun constat. Le légendaire est passé 23 fois à
portée et a été rejoint une fois ; le robot ne le poursuit pas et ne l'a pas combattu.
