# Cartes en hauteur : format, dessin, déplacement

Les constantes et les réglages visuels (caméra, silhouette, liquides, surbrillances) sont dans
`docs/design-system.md`, sections « Babylon ». Ici : d'où vient la hauteur d'une case, et ce que le dessin, le
clic et l'animation en font.

---

## Deux formats de carte, une seule forme chargée

- **JSON** (éditeur du jeu et cartes dessinées par `scripts/maps/`) : une pile de blocs par case, de bas en haut,
  type `CustomMap` (`packages/data/src/custom-map/custom-map.ts`). La hauteur d'une case est celle de sa pile
  (`pileHeight`). C'est le format de toute nouvelle carte.
- **Tiled `.tmj`** : les premières cartes. Règles ci-dessous.

`loadTiledMap` (`packages/view-core/src/tiled-map.ts`) reconnaît les deux et rend le même `LoadedTiledMap`, que
le dessin lit sans savoir d'où vient la carte.

---

## Architecture Tiled : multi-layers

### Convention de nommage des layers

Les layers de terrain sont nommés :
- `terrain` — élévation 0 (base, au sol)
- `terrain_1` — élévation 0.5
- `terrain_2` — élévation 1.0
- `terrain_3` — élévation 1.5
- `terrain_4` — élévation 2.0
- ...
- `terrain_N` — élévation `N * 0.5`

Chaque layer représente **un demi-niveau d'empilement**. Un "bloc plein" visuel se construit en peignant la même tile sur deux layers consécutifs (ex: `terrain_0` + `terrain_2`).

### Layer `offsety` dans Tiled

Pour que le rendu dans l'éditeur Tiled corresponde au rendu en jeu, chaque layer `terrain_N` doit avoir `offsety = -N * 8` en pixels. Ce décalage est purement visuel dans Tiled — notre parser l'ignore et utilise le suffixe du nom de layer.

### Layers supplémentaires

- `decorations` : objectgroup optionnel (rochers, arbres, herbes hautes), lu par `parse-decorations-layer.ts`
- `spawns` : objectgroup pour les points de spawn des équipes

---

## Calcul de la heightmap

### Propriétés des tiles dans le tileset

Chaque tile du tileset peut avoir ces propriétés custom :
- `height` (float) : hauteur logique en unités de demi-tile (0.5 = demi-bloc, 1 = bloc plein)
- `terrain` (string) : type de terrain (`normal`, `water`, `lava`, etc.)
- `slope` (string, optionnel) : direction de la pente si c'est une tile de pente/escalier (`north`, `south`, `east`, `west`, `southeast`)

Voir `docs/tileset-mapping.md` pour la liste complète des IDs du tileset ICON.

### Formule de la hauteur

```
cell.height = layer.elevation + tile.height
```

Où :
- `layer.elevation` = `N * 0.5` (extrait du nom `terrain_N`)
- `tile.height` = propriété custom de la tile dans le tileset

**Exemples** :
- Bloc plein (`height: 1`) sur `terrain` → `0 + 1 = 1.0`
- Demi-tile (`height: 0.5`) sur `terrain` → `0 + 0.5 = 0.5`
- Bloc plein sur `terrain_2` → `1.0 + 1 = 2.0`
- Demi-tile sur `terrain_1` → `0.5 + 0.5 = 1.0`
- Demi-tile sur `terrain_6` → `3.0 + 0.5 = 3.5`

### Règle du layer le plus haut

Quand plusieurs layers ont une tile à la même position, **le layer le plus haut détermine la hauteur finale**. Le parser itère les layers du plus bas au plus haut et écrase la valeur à chaque fois.

### Parser

Le parsing se fait en deux étapes dans `packages/data/src/tiled/parse-tiled-map.ts` :

1. **Layer base** : `parseTerrainLayer` crée `TileState[][]` depuis le layer `terrain` uniquement
2. **Layers supérieurs** : pour chaque `terrain_N`, mettre à jour `tile.height = elevation + tile.height_property` et `tile.terrain` à chaque position non-vide

---

## Dessin

Le terrain est en vraie 3D : `extrudeTerrain` (`packages/render-babylon/src/terrain-extruder.ts`) en fait un
maillage par matière, avec les seules faces visibles. L'ordre d'affichage vient donc de la profondeur 3D ; il
n'y a aucun tri de cases à la main. `tileTopCenter` donne le centre du dessus d'une case, là où se posent sprites,
curseur et surbrillances.

Hauteur : 1 bloc plein = 1 unité logique, multipliée par `TILE_HEIGHT_SCALE` à l'écran.

## Clic sur une case

`pickTile` (`packages/render-babylon/src/babylon-picking.ts`) lance un rayon et rend la case de la première
surface touchée : les parois comptent, et une case cachée derrière un pilier s'atteint en tournant la caméra.
Piège : l'import `@babylonjs/core/Culling/ray` est nécessaire, sans lui le rayon ne touche rien et sans erreur.

## Déplacement en hauteur

`packages/view-core/src/movement-animation.ts` choisit, case par case :

| Passage | Mode | Pose |
|---|---|---|
| Plat, ou rampe (propriété `slope` au départ ou à l'arrivée) | `flat` | marche |
| Demi-bloc | `step` | marche, montée tardive comme une marche d'escalier |
| Plus haut qu'un demi-bloc | `jump` | saut |
| Volant qui saute ou survole un sol spécial | `glide` | vol plané, première pose présente parmi `FLYING_GLIDE_ANIMATION_CANDIDATES` |

Les règles (qui peut monter, descendre, tomber) sont au core : `packages/core/src/battle/height-traversal.ts`.
Une poussée ou une ruée peut faire tomber de plus haut qu'un déplacement volontaire, avec dégâts de chute.

---

## Pièges

1. **Égalité de hauteurs** : comparer avec une tolérance (`Math.abs(a - b) < 0.001`), jamais `===`.
2. **`offsety` d'un layer Tiled** : visuel pour l'éditeur seulement ; l'élévation vient du suffixe du nom. Renommer
   un layer change sa hauteur, changer son `offsety` ne change que Tiled.
3. **Plusieurs demi-blocs pour une même matière** (roche 115 et 159) : chacun doit porter `height: 0.5`. Sans
   propriété, une tile compte pour `height: 0`.
4. **Propriété par case dans Tiled** : impossible sur un tilelayer, d'où un layer par demi-niveau.
5. **`layer.elevation` seule** ne suffit pas : elle confond bloc plein et demi-bloc posés sur le même layer.
