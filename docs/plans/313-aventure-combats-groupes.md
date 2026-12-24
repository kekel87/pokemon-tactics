# Plan 313 : Aventure, combats groupés

**Statut : codé et vu au navigateur (2026-12-24), recette à faire** · Branche `aventure-groupes` (partie
d'`aventure-lots`) · TACHE-27.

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
4. Deux homonymes dans le même combat portent un numéro (« Sbire de la Team Rocket 1 », « 2 »), jamais ailleurs.
5. Victoire : tous comptent pour battus, chacun paie. Défaite ou abandon : aucun n'est battu, le groupe attend.
6. Rien de neuf dans la sauvegarde : le groupe se calcule avec les dresseurs pas encore battus. Une ancienne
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
5. Un dresseur sonné ne donne aucun bonus de K.O. : ni Impudence, Boost Chimère, Synergie, Blanche Ruade et Sombre
   Ruade, ni Animacœur, et il ne compte pas comme allié tombé. Raison : il revient au bout de quelques tours, le
   sonner en boucle ferait monter les stats sans fin.
6. Une capture n'est pas un K.O. : ni Lien du Destin, ni Rancune, ni talent qui répond à un K.O.

## Comment c'est fait

- `adventure/story/trainer-groups.ts` : le regroupement. `adventure/campaign/deployment.ts` : Pokémon alignés et
  plafond.
- `AdventureEncounter.trainerIds` remplace `trainerId` ; `nextGymOpponents` et `nextSiteOpponents` rendent un groupe.
- `adventureFormat` (`close-spawn-zones.ts`) agrandit le format : jusqu'à 4 Pokémon et 4 dresseurs, les cartes n'en
  prévoient que 6 par camp.
- Portrait par unité (`PokemonInstance.portraitId`) et non plus par sprite : deux alliés peuvent partager le même.

## Vérifié

- Cases de départ : `adventure-format.test.ts` place tous les combats de dresseurs de Kanto sur les vraies cartes,
  avec 5 graines chacun. Chaque unité a sa case, praticable et près de son camp ; la même graine redonne les mêmes
  cases. Chaque camp dispose d'au moins 11 cases pour 8 unités au plus : rien à compléter.
- Navigateur : Arène de Céladopole, Repaire Rocket et Tour Pokémon (quatre Médiums), Route 11, avec victoire, défaite,
  abandon, sortie entre deux combats, rechargement et revanche. Céladopole en 568 × 320 et 1920 × 1080, au clavier, à
  la manette simulée et au doigt simulé.
- Robot (plan 315), 3 starters et 2 graines, dans une copie jetable des deux branches : 6 parties sur 6 finies avant
  et après. Combats de dresseurs 1362 → 1057, entraînements 916 → 633, défaites 55 → 42, aucune contre un groupe.

## Scénarios de recette

1. `?aventure=1&sauvegarde=celadopole`, « Arène » : les deux premières élèves ensemble (4 contre 5), la troisième
   seule, puis Érika seule.
2. `?aventure=1&sauvegarde=carmin`, aller à la Route 11 : un groupe de deux (3 contre 4), puis le dernier.
3. Scénario 1, perdre ou abandonner : les deux élèves attendent toujours ensemble.
4. `?aventure=1&sauvegarde=apres-ligue`, un lieu à plusieurs dresseurs : « Revanche : A et B », argent des deux.
