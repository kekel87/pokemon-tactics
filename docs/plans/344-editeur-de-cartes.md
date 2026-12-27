# Plan 344 : l'éditeur de cartes, première version

> Statut : en cours (27 décembre 2026), branche `editeur-carte`, rien dans main. Carte : DRAFT-1.

## Ce que tu verras à l'écran

1. Dans le menu, avec `?editeur=1` dans l'adresse, une entrée « Éditeur de cartes ».
2. La carte au centre, et sur le côté la liste des blocs et des décorations, comme en mode créatif.
3. Un clic pose le bloc choisi ; on remplace ou on supprime de la même façon. Même chose pour un arbre ou un rocher.
4. Les zones de départ se peignent, format par format. Les cases qui posent problème passent en rouge, avec la raison écrite.
5. « Enregistrer » garde la carte, « Essayer » lance un vrai combat dessus, et on revient à l'éditeur ensuite.

## Ce que Michaël en a dit (ses mots, qui font foi)

- 22/06/2026 : « j'aimerai beaucoup, un truc genre goxel, mais plus simple, juste on pause, ramplace, delete un cube, asset. […] que nos carte soit "voxel based" […] que les "bloc" (tile) et assets (décoration) soit possalbe, ainsi que les zone de spawm. Et qu'on est un vérificateur de "comformité" aussi. »
- 22/06/2026 : « non plus besoin de tiled et du tmj, faut trouver un format adapter (standard ?) »
- 20/07/2026 : « les blocs (=tile), sont des entité a par entière, un seul bloc. Si on veux faire des variation de texture/prop, on ajoutera un bloc. Je prend comme référence, le mode creatif de minecraft pour cette éditor. […] On a la map, et une liste de bloc et décoration sur le coté qu'on viens poser. […] nos bloc vond faire la taille des texture PDM, a savoir 24x24x24px, ça serait notre "unité de bloc"/hauteur. »
- 21/07/2026 : « quand meme prévoir des peinture ou bloc avec des "dessein" » (plus tard : DRAFT-2).
- 23/07/2026 : « je ne veux plus des demi block de liquide ».

## Choix par défaut (Calcifer et moi, à faire confirmer)

| Choix | Raison |
|---|---|
| Dans le jeu, derrière `?editeur=1`, pour lui seul d'abord | même façon de faire que l'Aventure |
| Les `.tmj` restent et se jouent comme avant ; ouvrir une carte existante en fait une copie dans le nouveau format | rien n'est perdu ni converti pour de bon |
| Des demi-blocs dans la palette, sauf liquides | un Pokémon ne monte que d'un demi-cube à la fois (`MAX_CLIMB = 0.5`) : sans eux, aucun relief ne se grimpe |
| Pas de cube flottant : une case est une pile | le combat ne connaît qu'une hauteur par case |
| Ni rampe posable, ni pente interdite au nord ou à l'ouest | la caméra tourne en 3D, la contrainte venait de l'ancien rendu ; les rampes d'une carte ouverte sont gardées |
| On enregistre toujours ; « Essayer » attend zéro case en rouge | on ne perd jamais un travail en cours |

## Le format

Du JSON, versionné, sans rien de Tiled :

- `format: "pokemon-tactics-map"`, `schemaVersion: 1`, `id`, `name`, `width`, `height` ;
- `palette` : identifiants de blocs ; `columns` : par case (ligne par ligne), la pile d'indices du bas vers le haut ;
- `decorations` : `{ kind, x, y }`, avec l'ancre et l'emprise du jeu actuel ;
- `spawns` : par nombre d'équipes (2, 3, 4, 6, 12), une liste de cases par équipe.

Le catalogue des blocs vit dans `packages/data` : identifiant, terrain de jeu, texture, hauteur (1 ou 0,5), rampe éventuelle. Une variation est un nouveau bloc. Un identifiant inconnu est un refus lisible, jamais un repli silencieux.

## Étapes

1. **Données** (`packages/data`, `packages/view-core`), tests en même temps :
   - schéma, lecture stricte, écriture stable (diff git lisible) ;
   - catalogue de blocs ; conversion depuis une carte Tiled lue ; conversion vers `LoadedTiledMap` (`map`, `visualTiles`, `slopeData`, `decorationObjects`) avec `applyDecorationsToMap` ;
   - un seul point de chargement : la fonction actuelle regarde le contenu, `.tmj` d'un côté, notre format de l'autre. Le chemin des `.tmj` ne change pas.
   - **Critère** : pour les dix cartes du registre, ouvrir, convertir, relire donne la même `MapDefinition`, les mêmes blocs visibles et les mêmes décorations.
2. **Vérificateur** : `checkCustomMap` (`packages/data/src/custom-map/`) rend ses constats avec les cases fautives. Règles : départ manquant, trop petit, sur une case infranchissable ou sous une décoration, sur une case partagée ; deux camps sans chemin, **hauteurs comprises** ; case vide ; décoration qui dépasse ou se superpose. Avertissements : zones de tailles différentes, saut de plus de deux cubes.
3. **Rendu** : cubes empilés, pour les cartes du nouveau format seulement, en un maillage par matériau qui ne garde que les faces visibles, reconstruit à chaque geste. Écart avec la décision 682 (cubes instanciés) : moins d'appels de dessin, et pas de mur entre deux cases d'eau ; mêmes textures, mêmes liquides, mêmes flancs que `terrain-extruder.ts`. `pick` rend la case, le cube visé et la face. Le même rendu sert à l'éditeur et au combat.
4. **Écran** : nouvel écran `map-editor`, chargé à l'ouverture. Outils : poser, remplacer, supprimer, pipette ; annuler et rétablir ; décorations ; départs par format et par équipe ; carte vide de taille choisie ; ouvrir une carte du jeu ou une des siennes ; enregistrer, renommer, supprimer, exporter et importer un fichier.
5. **Essayer** : passe par l'écran de combat normal, placement compris, avec des équipes tirées au hasard, l'humain contre l'IA ; « Quitter » ramène à l'éditeur, carte et outil intacts.

### Pourquoi `validateTiledMap` reste à part

Il ne juge que les `.tmj`, et sur deux points il répond autrement, exprès :

- il exige les cinq formats, là où une carte de l'éditeur en demande un seul ;
- il cherche un chemin sans regarder les hauteurs. Plus sévère, il pourrait refuser des cartes livrées ; `checkCustomMap` compte les hauteurs.

Ce qui doit rester identique n'existe qu'une fois : terrain franchissable et pas permis viennent du core, la liste des formats (`REQUIRED_TEAM_COUNTS`) et le saut signalé (`MAX_HEIGHT_JUMP`) de `validate-tiled-map.ts`. Quand les `.tmj` partiront, `validateTiledMap` part avec eux.

## Où ça en est

Les cinq étapes sont faites. Reste la recette de Michaël et ses réponses aux choix par défaut.

Les dix cartes du registre, ouvertes dans l'éditeur, comparées en image au combat (1280×720, même caméra, animations figées), puis essayées jusqu'au premier tour :

| Carte | Pixels différents | Dessins, combat `.tmj` | Dessins, éditeur |
|---|---|---|---|
| Arène Simple, Forêt Dense, Grotte Exiguë, Volcan Actif, Dunes et Ruines, Toundra, Route | 0 | 1 736 à 2 880 | 3 à 167 |
| Le Mur | 6 | 3 076 | 8 |
| Tourbière | 19 | 3 328 | 24 |
| Archipel des Pontons | 87 | 2 596 | 10 |

Les écarts restants (sur 921 600 pixels) sont aux arêtes entre deux liquides ; cause probable, non prouvée : l'ordre de dessin des faces transparentes.

## Ajouts du 27/12, d'après ses premières captures

Ses mots : « Peut-être ajouter une barre de filtre/recherche, un outil pour peindre des zones carrées ou rondes serait pas mal (seulement au même "niveau"). […] Dans les règles de contrôle faut vérifier qu'il n'y ait pas de creux/cavité. », puis « Je parlais des cavités cachées ou grottes, moi. »

- **Recherche** au-dessus des blocs et des décorations, dans la langue du jeu, sans accents ni majuscules. Elle se vide quand on change d'onglet.
- **Zone** : Case, Carré ou Rond, pour poser, remplacer, supprimer et peindre les départs. La carte montre le résultat pendant qu'on tire ; une zone s'annule d'un coup. Le rond remplit le rectangle tiré.
- **Même niveau** : pour poser un bloc, le niveau est le sol sur lequel il s'appuie. Une mare est donc un cran sous sa rive : partir de la rive l'épargne, partir de l'eau la comble.
- **Vide caché** : une case est une pile de blocs, sans moyen de sauter un niveau, et l'éditeur ne met jamais de liquide sous un bloc. Seul un fichier modifié à la main pouvait en cacher un (entrée vide, liquide sous un bloc) : il est refusé à la lecture, avec la case.

## Recherche

- Goxel (GPL, application de bureau) et [Voxel Builder](https://github.com/nimadez/voxel-builder) (MIT, Babylon) : référence pour les gestes, aucun code repris.
- La face visée est calculée, pas demandée à Babylon : `getNormal` s'est déjà trompé sur les instances légères ([forum](https://forum.babylonjs.com/t/wrong-result-of-pickinginfo-getnormal-with-thin-instances/57393)).

## Hors de cette version

Génération par IA, import `.vox`, export `.glb`, peintures et blocs à dessins, éclairage, ouverture aux joueurs, jeu en ligne sur une carte maison, remplacement des `.tmj`.
