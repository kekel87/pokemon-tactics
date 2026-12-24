# Plan 308 : Aventure, placer ses Pokémon à la main

**Réuni avec les plans 309, 310 et 311 sur la branche `aventure-lots`**, d'où se fait la recette.

**Statut : codé, recette à faire** · Branche `aventure-placement` (partie d'`aventure-sauvegarde`) · TACHE-28,
suite de `decision-1263`.

## Ce que tu verras à l'écran

- Avant chaque combat d'Aventure, l'écran de placement du mode Combat s'ouvre : la barre du bas dit « Place tes
  Pokémon », avec les portraits de tes Pokémon et le compteur « Placés : 0/2 ».
- Ton dresseur est déjà posé à l'arrière de ton camp ; les adversaires et leur dresseur sont déjà en place aussi.
- Tu choisis un Pokémon, une case de ta zone bleue, puis son orientation. « ✓ Terminer » apparaît à droite dès le
  premier Pokémon posé et lance le combat.
- Un bouton « Auto », à gauche, place tout le monde comme avant et lance le combat aussitôt.

## Comment on y joue

| Entrée | Placer | « Auto » et « Terminer » |
|---|---|---|
| Souris, doigt | Portrait, case, flèche d'orientation | Appui sur le bouton |
| Clavier | ← → le Pokémon, Entrée, flèches la case, Entrée, flèches l'orientation, Entrée | ↓ prend « Terminer » (« Auto » si rien n'est posé), ← → passe de l'un à l'autre, ↑ le quitte |
| Manette | Pareil, à la croix et au bouton A | Pareil |

Échap ou B défait le dernier Pokémon posé ; sans rien à défaire, le menu du combat s'ouvre.

## Comment c'est fait

- `startPlacementFlow` (`packages/app/src/babylon/placement-flow.ts`) reçoit une option `assisted`, fournie par
  l'Aventure seule. Le placement automatique complet est tiré une fois à l'ouverture, avec la graine du combat :
  adversaires et dresseurs prennent leur case de ce tirage, « Auto » donne la leur aux Pokémon du joueur.
- `adventure/campaign/assisted-placement.ts` dit ce que l'Aventure ajoute : le dresseur sur son point arrière.
- `PlacementRoster` (`packages/ui-dom`) sait montrer « Auto » et une autre consigne ; en mode Combat, ni l'un ni
  l'autre.

## Choix par défaut, à contester en recette

1. « Auto » lance le combat tout de suite, comme avant : un seul appui pour qui ne veut pas placer.
2. Les adversaires sont visibles pendant que tu places, et ne bougent plus, que tu places à la main ou en auto.
3. Tu peux laisser des Pokémon de côté, comme en mode Combat : il en faut au moins un, et le dresseur ne compte pas.
   Un Pokémon laissé de côté gagne quand même l'expérience, comme les autres de l'équipe.
4. Le placement s'ouvre aussi pour le premier combat, au labo, et pour les Pokémon sauvages.
5. Le choix n'est pas retenu d'un combat à l'autre, et le réglage « Placement auto » du mode Combat n'y change rien.
6. Quitter pendant le placement, c'est comme si le combat n'avait pas eu lieu : rien n'est gagné, perdu ni débloqué.
   - Blue (Azuria, Route 22) te rattrape si tu veux repartir, comme un dresseur de route. Une fois battu, perdu ou
     fui en plein combat, il te laisse partir ; une équipe toute K.O. passe aussi.
   - Un légendaire et les Ronflex sont encore là. Leur rencontre est dépensée quand le combat commence, placement
     fini : fuir en combat ou fermer la page garde l'effet d'avant.
   - Au Pokédex, les adversaires aperçus pendant le placement ne comptent pas comme « vus ».
7. Une défaite reste une défaite, même si des Pokémon laissés de côté sont encore debout.

## Vérification

- `packages/app/src/babylon/placement-flow.integration.test.ts` : cases et orientations choisies retrouvées dans le
  combat, « Auto » identique à l'ancien placement (même après des poses à la main), un seul Pokémon, cinq Pokémon
  et le dresseur, case du dresseur refusée, mode Combat sans « Auto » ; Pokémon laissés de côté aux PV
  inchangés, et défaite comptée quand les autres tombent.
- `adventure/story/adventure-director.test.ts` : après « Quitter » au placement, Blue retient Red à Azuria et Route 22,
  Mewtwo et le Ronflex de la Route 12 attendent toujours ; battu, perdu ou fui, Blue laisse partir.
- `packages/ui-dom/src/placement-roster.test.ts` : « Auto » seul garde le focus sur ← et →.
- Navigateur sans fenêtre : clavier (1280 × 800), manette simulée (1920 × 1080), doigt simulé (568 × 320, cinq
  Pokémon, boutons de 30 px de haut au moins, rien ne se chevauche), souris (2560 × 1440), « Quitter » (1024 × 768) devant un Ronflex et
  devant Blue à Azuria.

## Laissé de côté

- Le parcours e2e de l'Océane (`e2e/tests/dom/adventure-map.spec.ts`) passe maintenant par « Auto » ; il n'a pas été
  lancé (consigne de l'Aventure).
- En mode Combat, « Terminer » cliqué pendant le choix d'orientation laisse à l'écran un Pokémon qui n'est pas dans
  le combat (défaut ancien, noté dans `.claude/deferred-findings.md`). L'Aventure n'a pas ce défaut.

## Scénarios de recette

1. `?aventure=1&sauvegarde=carmin`, Aventure, menu de Carmin sur Mer, « Monter à bord de l'Océane » : placer les deux
   Pokémon à la main, dont un tourné vers l'arrière, puis « Terminer ». Ils sont là où tu les as mis.
2. Même départ, poser un Pokémon puis « Auto » : le combat part aussitôt, adversaires et dresseurs n'ont pas bougé.
3. `?aventure=1&sauvegarde=ligue`, « Ligue Pokémon », au téléphone ou à la manette : placer trois des cinq Pokémon,
   en défaire un, puis « Terminer ». Seuls les Pokémon posés combattent.
4. `?aventure=1&sauvegarde=azuria`, aller à Azuria : Blue te défie. « Quitter » pendant le placement, puis essayer de
   repartir vers la Route 24 : Blue te rattrape. Perdre contre lui, puis repartir : la route est libre.
