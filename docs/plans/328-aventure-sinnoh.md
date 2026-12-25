# Plan 328 : Aventure, Sinnoh en solo

**Statut : Sinnoh se joue en entier, recette à faire** · Branche `aventure-sinnoh`, partie de
`aventure-hoenn`, facile à jeter : ni Johto ni Hoenn ne sont encore validés · Suite des plans 322 et 326, même méthode
· Choisi par Calcifer dans le mandat de Michaël, pas validé par lui · Décisions relues : `decision-1211`, `1212`,
`1217`, `1222`, `1228`, `1234`, `idee-reprendre-les-regions-telles-quelles`,
`question-ouverte-courbe-de-progression-multi-regions`.

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Sinnoh : le Prof. Sorbier donne Tortipouss, Ouisticram ou Tiplouf, René te défie aussitôt,
  et tu pars de Bonaugure.
- La carte de Sinnoh a le style des trois autres. Elle est posée sur Hokkaidō, le nord en haut.
- Une partie qui a gagné une Ligue peut partir pour n'importe laquelle des autres régions, et revenir.
- L'histoire est celle de Platine, tranche par tranche (plus bas).

## La carte, déjà dans le prototype P10

Le prototype P10 couvre Sinnoh, relief, neige, eau et arbres compris : même chaîne que Johto et Hoenn, sans image générée.

1. `scripts/world-map-sinnoh.ts` range les étapes par route. Le prototype suit la grille de Platine (un plan de 32 cases pour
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

## Résultat au robot

Trois starters, graines 1 et 2 : 6 parties sur 6 jusqu'à Heatran, 259 à 412 combats, 2 à 10 défaites. Une partie de
Kanto finie, repartie avec le seul nouveau starter, y arrive aussi, trois fois sur trois. Avec le facultatif : tous les
lieux, les 11 Pokémon uniques et les quatre dons. Seule sortie du rapport : dans une partie, un dresseur facultatif
(Route Victoire, au fond) jamais battu. Kanto, Johto et Hoenn rendent le même rapport qu'avant.

| Badge | Niveaux de l'équipe | Plus haut du Champion |
|---|---|---|
| Charbon (Pierrick) | 10 à 17 | 14 |
| Forêt (Flo) | 21 à 28 | 22 |
| Fantôme (Kiméra) | 24 à 36 | 26 |
| Pavé (Mélina) | 33 à 43 | 32 |
| Palustre (Lovis) | 40 à 50 | 37 |
| Mine (Charles) | 47 à 59 | 41 |
| Glaçon (Gladys) | 56 à 69 | 44 |
| Hélio, Monde Distorsion | 61 à 74 | 48 |
| Phare (Tanguy) | 64 à 80 | 50 |
| Cynthia | 72 à 90 | 62 |
| Mont Abrupt | 77 à 98 | 60 |

L'écart se creuse dès Kiméra. Niveaux canon, non retouchés : c'est la question de la courbe, déjà ouverte.

## Pour la suite

- Un rival se place sur un lieu où l'on arrive, jamais dans la ville de l'Arène que l'on vient de battre : tout combat
  fini là pose `rivalFacedFlag` s'il attend déjà, et le départ ne le propose plus. Règle commune, même cas à Écorcia.

## Choix pris par défaut, à relire en recette

- **Platine** plutôt que Diamant et Perle ou leurs remakes : même règle qu'à Hoenn, la dernière version décompilée. Les
  Arènes suivent donc l'ordre de Platine : Kiméra est la troisième.
- **Le rival est René**, l'assistante du Prof. Sorbier est Aurore : le joueur est Red, un garçon.
- **Obéissance** : Platine compte les badges (2, 4, 6, 8) ; la trame n'a qu'un ordre, le badge de ce rang vaut le nombre.
- **La Route 224** part de la Ligue, pas d'une salle de la Route Victoire.
- **La Team Galaxie à deux** : Aurore ne se bat pas à tes côtés à Féli-Cité ni à Voilaroc, les sbires se groupent selon
  la règle commune. Sara te soigne à l'entrée de la forêt, elle ne t'accompagne pas.
- **Armand** ne se bat pas à tes côtés sur l'Île de Fer, qui reste facultative ; son Œuf éclot tout de suite en Riolu.
- **Le tunnel du Mont Couronné** (Route 211) demande le badge Mine, pour ses rochers à pousser.
- **Le Monde Distorsion** n'est pas un lieu de la carte : Hélio s'y affronte au bout des Colonnes Lances, Giratina attend là.
- **Créfollet** attend au Lac Vérité au lieu de parcourir la région, Cresselia au bord de la Route 218, Régigigas
  au pied de Frimapic, Motisma et Spiritomb près de leur lieu : aucun de ces lieux n'est sur la carte.
- **Dialga et Palkia** (niveau 70) attendent aux Colonnes Lances après la Ligue, sans leurs orbes.
- **Écartés** : Darkrai, Shaymin, Arceus et Manaphy, distribués à part dans les vrais jeux.
- **Après la Ligue** : le bateau de Frimapic, la Route 224 et le fond de la Route Victoire s'ouvrent aux Maîtres de Sinnoh.
- **L'Aire de Combat** : le combat à deux avec René contre Adrien, Tanguy et les autres devient un combat contre René.
- **La Bicyclette** vient avec le Centre Galaxie de Vestigion, sans repasser par le magasin.
- **Les Poké Balls** d'Aurore se reçoivent au labo, pas sur la Route 202.
- **Écartés** : l'Arène d'Unionpolis de Diamant et Perle, restée dans les fichiers ; un dresseur seul dans les Ruines
  Bonville et un autre au sous-sol de l'Entrée de Charbourg ; deux dresseurs de la Route 208 (niveaux 33 et 40) que le
  jeu met derrière Surf ou Escalade.
- **Évolutions** : le bonheur et les capacités apprises deviennent un niveau, comme avant. Cheniti devient Cheniselle ou
  Papilord selon sa personnalité, tout Apitrini évolue. Les espèces plus anciennes n'ont pas leur évolution de Sinnoh
  (Magnézone, Roserade, Élekable…) : l'ajouter changerait aussi Kanto, Johto et Hoenn.
- **Emprunts** : sprites de grille de personnages proches, musiques de combat en place.
- **Tracé des côtes** : les Routes 218 à 221, 223, 224 et 226 suivent la terre et la mer de la carte peinte ; la
  Route 220 et le début de la 223 se jouent donc en mer.
- **Lieux annoncés à leur heure** : « Secourir Aurore » n'apparaît au Lac Vérité qu'une fois le Lac Courage libéré, et le
  sbire de la Route 213 qu'après René.
- **Les chefs de la Team Galaxie** ont la tenue de sbire sur la grille, comme ceux des Teams Aqua et Magma.
