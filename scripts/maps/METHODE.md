# Dessiner une carte par code

Une carte est un fichier TypeScript. Elle porte ses propres objets et n'est inscrite dans aucune liste : deux agents
dessinent deux cartes en même temps sans toucher le même fichier.

| Quoi | Où |
|---|---|
| Carte du Stade | `scripts/maps/stade/<id>.ts` |
| Carte de l'Aventure | `scripts/maps/aventure/<région>/<id>.ts` |
| Ce qu'un fichier exporte (`MapSheet`), lettres des sols, aides | `scripts/maps/map-kit.ts` |
| Objets communs | `scripts/voxel-props/*.ts`, appelés par `kit("<id>")` |
| Modèles à lire | `stade/foret-dense.ts` (décor, contour, objet propre), `aventure/kanto/repaire-rocket.ts` (murs) |

## Étapes

1. Écrire l'intention en deux phrases : ce que le lieu montre, comment on y joue. Pour une carte du Stade, garder le
   nom et l'idée de l'ancienne, rien d'autre, et la citer dans `replaces`.
   Fini quand chaque élément prévu sert l'une des deux phrases.
2. Dessiner les trois plans (`heights`, `grounds`, `objects`) et les départs.
   Fini quand `./node_modules/.bin/tsx scripts/build-maps.ts <id>` ne donne ni ERREUR ni « inégal ».
3. Ajouter ce qui entoure la carte : `margin` et `around` dehors, `walls` dedans.
4. Regarder : `pnpm dev:map` (`PT_PORT=<port>` pour choisir le port). La page se recharge à chaque enregistrement.
   Fini quand les quatre angles ont été vus, grille et départs affichés, et un combat d'essai lancé.
5. Corriger d'après les commentaires, rangés par id de carte dans
   `~/.cache/pokemon-tactics-brouillons/atelier-cartes/remarques.json`. Les lire, ne jamais écrire dedans : un essai
   automatique pose `PT_MAP_REMARKS=<autre fichier>`.
6. `./node_modules/.bin/vitest run scripts/maps`, puis Biome sur le fichier.

## Travailler à plusieurs

- Un agent, une carte, un fichier. `map-kit.ts` et `voxel-props/` ne changent pas pendant qu'on compose.
- Un objet qui manque se dessine dans le fichier de la carte, id préfixé par celui de la carte
  (`foret-dense-ancien-1`). Il passe au kit commun plus tard, s'il sert à une deuxième carte.
- Une carte cassée s'affiche « à corriger » dans la liste, les autres restent visibles.

## Règles

- **Forme.** De 4 à 32 cases par côté. Stade ou solo, carré, rectangle ou autre : ce que le lieu demande. Une espace
  dans `grounds` met la case hors de la carte ; le contour peut donc être irrégulier. Ces cases doivent toucher le bord :
  un trou au milieu est refusé (eau profonde ou rocher à la place).
- **Hauteurs** en demi-blocs, `2` = un bloc plein. On monte d'un demi-bloc par pas, on descend de deux.
- **Objets.** Un objet du kit bloque sa case, sauf ceux où l'on entre ou marche (`stand` à `inside` ou `on`).
- **Herbe haute.** `isTallGrass: true` sur l'objet, posé sur un sol neutre. L'effet reste celui du jeu. Ne pas
  utiliser le sol `h`, qui ramène l'ancien dessin.
- **Équipes.** 2, 3, 4, 6 et 12 pour le Stade ; seulement celles qui servent pour l'Aventure. Il faut
  12 ÷ équipes cases par équipe.
- **Grands arbres.** Deux cubes au plus au milieu, trois au bord, au-delà dans le décor. Une case jouable cachée sous
  les quatre angles est à dégager.
- **Décor.** Son sol est assombri par le jeu. Un objet du décor qui cacherait la carte se replie, un mur se baisse :
  rien à régler. Garder le premier rang de cases du décor bas, la limite se lit mieux.
- **Rien n'est repris d'un jeu** : ni image, ni modèle, ni plan de carte copié.

## Pièges

- `halfTurn` et `mirrored` ne valent que pour des objets d'une case : un objet plus grand part de sa case du bas à
  gauche et couvre vers la droite et vers le haut. Écrire alors le plan entier.
- Un objet qui couvre un rectangle ne tourne que d'un demi-tour (`turns: 2`).
- `stand: "under"` (portique, étai) bloque quand même toutes ses cases : la règle du jeu ne connaît pas le passage dessous.
- Un modèle est tantôt herbe haute, tantôt non : interdit dans une même carte.
- Les modèles animés du kit (`frames`, `turning`) sont figés sur leur premier dessin.
- `name` n'existe qu'en français : traduire avant d'embarquer la carte.
- Le poids vient des triangles, pas du nombre de modèles. Repère : la Forêt Dense dessine environ 1,3 million de
  triangles, un vieil arbre en compte 33 000, une touffe d'herbe 2 400.

## Embarquer dans le jeu

Seulement après accord sur la carte. `isShipped: true` dans la fiche, puis `scripts/build-maps.ts --write` : la carte va
dans `public/assets/maps/<id>.json`, les modèles que les cartes embarquées utilisent dans
`public/assets/decorations/props/`, les autres en sont retirés. Reste à pointer l'entrée de `maps-registry.ts` dessus.
Le jeu lit ce format sans autre changement.
