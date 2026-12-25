# Plan 328 : Aventure, Sinnoh en solo

**Statut : tranche 1 en cours** · Branche `aventure-sinnoh`, partie de `aventure-hoenn`, facile à jeter : ni Johto ni
Hoenn ne sont encore validés · Suite des plans 322 et 326, même méthode · Choisi par Calcifer dans le mandat de
Michaël, pas validé par lui · Décisions relues : `decision-1211`, `1212`, `1217`, `1222`, `1228`, `1234`,
`idee-reprendre-les-regions-telles-quelles`, `question-ouverte-courbe-de-progression-multi-regions`.

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Sinnoh : le Prof. Sorbier donne Tortipouss, Ouisticram ou Tiplouf, René te défie aussitôt,
  et tu pars de Bonaugure.
- La carte de Sinnoh a le style des trois autres. Elle est posée sur Hokkaidō, le nord en haut.
- Une partie qui a gagné une Ligue peut partir pour n'importe laquelle des autres régions, et revenir.
- L'histoire est celle de Platine, tranche par tranche (plus bas).

## La carte, déjà dans le prototype P10

Le prototype P10 couvre Sinnoh, relief, neige, eau et arbres compris : même chaîne que Johto et Hoenn, sans image générée.

1. `scripts/world-map-sinnoh.ts` range les étapes par route. Le prototype suit la grille de Platine (une case du jeu pour
   25,09 pixels) : la position des événements de chaque plan (`events.json`) donne le numéro de route, rien ne se devine.
2. `pnpm build-world-map sinnoh` écrit le graphe : 139 étapes, villes et lieux, 142 liaisons.
3. Le Mont Couronné coupe la région en deux : trois passages (Routes 207 et 208, Route 211, Route 216), chacun ses salles.

La carte et les données couvrent toute la région dès la tranche 1 ; la Zone de Combat y est, pour l'après-Ligue.

## Sources

| Source | Version | Sert à |
|---|---|---|
| `pret/pokeplatinum` | commit `fe02bc64` | carte, sauvages, dresseurs, équipes, primes, places, scripts, textes, obéissance |
| PokeAPI (CSV) | relevé du 2026-12-25 | évolutions |
| Bulbapedia (liens entre langues, page Badge) | relevé du 2026-12-25 | noms français et espagnols des personnages, des lieux et des classes |
| Poképédia (pages Badge, Team Galaxie) | relevé du 2026-12-25 | badges, commandants de la Team Galaxie |
| WikiDex (page Medalla) | relevé du 2026-12-25 | champions et villes en espagnol |

`pnpm build-sinnoh-data --sources <clone de pokeplatinum>` réécrit les sauvages et les dresseurs, avec
`scripts/region-data.ts` comme Johto et Hoenn.

## Tranches

1. **De Bonaugure au badge Forêt.** Carte et données de toute la région ; René, Littorella, Entrée et Mine de
   Charbourg, Pierrick, la Team Galaxie à Féli-Cité, Pré de Floraville, Parc Éolien et Mars, Forêt de Vestigion, Flo.
2. **Jusqu'au badge Pavé.** Centre Galaxie de Vestigion et Jupiter, Piste Cyclable, Mont Couronné, Unionpolis et
   Kiméra, Bonville, Voilaroc et Mélina.
3. **Jusqu'au badge Mine.** Verchamps et Lovis, Célestia et Hélio, Surf, Joliberges, Île de Fer, Charles.
4. **La Team Galaxie.** Les trois lacs, Frimapic et Gladys, le QG de Voilaroc, les Colonnes Lances, le Monde Distorsion.
5. **La Ligue et la suite.** Rivamar et Tanguy, Route Victoire, Conseil des 4, Cynthia, puis la Zone de Combat et les
   légendaires.

Chaque tranche se vérifie au robot, graines 1 et 2, trois starters ; Kanto, Johto et Hoenn rendent le même rapport.

## Choix pris par défaut, à relire en recette

- **Platine** plutôt que Diamant et Perle ou leurs remakes : même règle qu'à Hoenn, la dernière version décompilée. Les
  Arènes suivent donc l'ordre de Platine : Kiméra est la troisième.
- **Le rival est René**, l'assistante du Prof. Sorbier est Aurore : le joueur est Red, un garçon.
- **Obéissance** : Platine compte les badges (2, 4, 6, 8) ; la trame n'a qu'un ordre, le badge de ce rang vaut le nombre.
- **La Route 224** part de la Ligue, pas d'une salle de la Route Victoire.
- **Emprunts** : sprites de grille de personnages proches, musiques de combat en place.
