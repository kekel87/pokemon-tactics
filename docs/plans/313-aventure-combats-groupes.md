# Plan 313 : Aventure, combats groupés

**Statut : en pause (2026-12-23), codé, pas encore vu au navigateur** · Branche `aventure-groupes` (partie
d'`aventure-lots`) · TACHE-27. Mis de côté pour laisser passer le contenu des générations.

## Ce que tu verras à l'écran

- Sur une route, dans un bâtiment ou avant un champion, plusieurs dresseurs se présentent l'un après l'autre
  (« Fillette Lisa veut se battre ! », puis « … se joint au combat ! »), et un seul combat s'ouvre.
- Leurs Pokémon forment une seule équipe ; tous les dresseurs du groupe sont à l'arrière du terrain.
- Le menu du lieu propose une ligne par groupe : « Défier A et B ».
- Au panneau de fin, un petit buste et un nom par dresseur, et l'argent de tous additionné.
- Champions, rival, Giovanni, Conseil des 4 et Maître restent seuls.

## Règles de regroupement

1. Seuls des dresseurs du même lieu se regroupent, dans l'ordre où ils se présentent.
2. Chacun rejoint le premier groupe où son équipe entière tient sous le plafond, sinon il ouvre le sien. Une
   équipe n'est jamais coupée.
3. Personne ne passe de l'autre côté d'un dresseur qui se bat seul : les élèves restent avant leur champion.
4. Victoire : tous comptent pour battus, chacun paie. Défaite ou abandon : aucun n'est battu, le groupe attend.
5. Rien de neuf dans la sauvegarde : le groupe se calcule avec les dresseurs pas encore battus. Une ancienne
   partie s'ouvre telle quelle.

## Choix par défaut, à valider

1. **Plafond : un Pokémon adverse de moins que ce que tu peux aligner**, donc 4 au plus, avec cinq Pokémon debout.
   Avec 4 debout, 3 ; avec 3 debout, 2 ; en dessous, pas de groupe. Raison : tu gardes toujours ton Pokémon
   d'avance. **Conséquence à trancher** : ton exemple de trois dresseurs à 2 Pokémon (6 en tout) ne se regroupe
   pas en entier, il donne un combat à 4 puis un à 2. Le permettre demande de renoncer à l'avantage, car l'équipe
   compte six Pokémon.
2. Les revanches d'après la Ligue se regroupent aussi.
3. Les dresseurs ordinaires n'ont toujours pas de réplique après le combat (ils n'en avaient pas).
4. Un combat groupé compte pour une victoire dans le renouvellement des sauvages visibles.

## Comment c'est fait

- `adventure/story/trainer-groups.ts` : le regroupement. `adventure/campaign/deployment.ts` : Pokémon alignés et
  plafond.
- `AdventureEncounter.trainerIds` remplace `trainerId` ; `nextGymOpponents` et `nextSiteOpponents` rendent un groupe.
- `adventureFormat` (`close-spawn-zones.ts`) agrandit le format : jusqu'à 4 Pokémon et 4 dresseurs, les cartes n'en
  prévoient que 6 par camp.
- Portrait par unité (`PokemonInstance.portraitId`) et non plus par sprite : deux alliés peuvent partager le même.

## Où on en est

- Fait : code, textes FR, EN et ES, tests du regroupement, du plafond, des exceptions, des récompenses, de la défaite
  et des dialogues. Typecheck et Biome propres, 805 tests verts (Aventure, placement, `ui-dom`, `view-core`).
- Reste :
  1. Vérifier les cases de départ sur les vraies cartes (`simple-arena`, `forest`, `cramped-cave`, `naval-arena`)
     avec 4 Pokémon et 4 dresseurs, par un test qui lit les `.tmj` : aucune unité perdue, une case chacune.
  2. Navigateur : groupe sur une route, élèves de Céladopole, champion seul, victoire, défaite ; souris, clavier et
     568 × 320 (menu du lieu à noms longs, panneau de fin à plusieurs bustes).
  3. Tests complets de `core` et `data`, qui n'ont pas été relancés.

## Scénarios de recette

1. `?aventure=1&sauvegarde=celadopole`, « Arène » : les deux premières élèves ensemble (4 contre 5), la troisième
   seule, puis Érika seule.
2. `?aventure=1&sauvegarde=carmin`, aller à la Route 11 : un groupe de deux (3 contre 4), puis le dernier.
3. Scénario 1, perdre ou abandonner : les deux élèves attendent toujours ensemble.
4. `?aventure=1&sauvegarde=apres-ligue`, un lieu à plusieurs dresseurs : « Revanche : A et B », argent des deux.
