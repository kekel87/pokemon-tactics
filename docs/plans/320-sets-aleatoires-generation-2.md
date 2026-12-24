# Plan 320 : des sets pour la 2e génération dans les équipes « Aléatoire »

Statut : codé, recette à faire. Branche `sets-aleatoires`, partie de `reponses-contenu`. Carte TACHE-23.

Choisi par Calcifer dans le mandat du 23/12, pas validé par Michaël. Rien que des données, un test et de la doc :
abandonner la branche suffit à revenir en arrière.

## Ce que tu verras à l'écran

- Le bouton « Aléatoire » donne maintenant des Pokémon de la 2e génération : Tyranocif, Noctali, Lugia, Pharamp…
  Environ quatre Pokémon sur dix, et presque toutes les équipes en ont au moins un.
- Chacun arrive avec un set prêt à jouer : talent, objet, nature et quatre capacités.
- Dans l'éditeur d'équipe, ces sets se proposent aussi pour ces 50 Pokémon.

## Ce qui est fait

- 52 sets pour les 50 espèces jouables de la 2e génération au dernier stade, Typhlosion de Hisui et Roigada de Galar
  compris. Tyranocif et Hyporoi en ont un second ; le tirage garde le premier set dont l'objet est libre, donc ce
  second set se voit surtout dans l'éditeur.
- Sources et règles d'écriture : `packages/data/op-sets/README.md`.
- Le test de légalité couvre tous les sets : espèce jouable, capacités sans doublon, points entiers, source citée.

## Choix pris par défaut

- Objets variés : le tirage n'en donne jamais deux fois le même à une équipe.
- Pas de capacité de statut ciblée quand une autre convient : l'IA ne joue presque jamais Cage Éclair, Toxik,
  Vampigraine, Poudre Dodo ou Provoc. Bâillement reste sur Noctali, l'IA moyenne s'en sert.
- Queulorior et Zarbi ne sont pas jouables, donc pas de set. Les évolutions plus récentes d'un Pokémon de la 2e
  génération viendront avec leur propre génération.

## Mesures

| | Avant | Après |
|---|---|---|
| Espèces dans le vivier, toutes tirées sur 2000 graines | 78 | 128 |
| Part de la 2e génération | 0 % | 42 % |
| Équipes incomplètes ou invalides | 0 | 0 |
| Objets différents tirés | 17 | 51 |

600 combats IA contre IA (Difficile, six cartes) : aucune erreur, aucun nul, 6 sans fin en 3000 actions (0 sur 200
avec les anciens sets). Un Pokémon qui se soigne à chaque tour y fait face à un autre qui ne le bat pas assez vite,
quatre fois sur six avec Leuphorie.

## Reste ouvert

- L'IA se soigne sans fin quand elle ne peut plus gagner ; à revoir côté IA, pas dans les sets.
- La 3e génération et les suivantes.
