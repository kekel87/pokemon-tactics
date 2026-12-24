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

1. **Plafond : 6 Pokémon adverses** (réponse de Michaël du 2026-12-24 : « Je mettrais B, un peu challenge ! ») :
   trois dresseurs à 2 Pokémon viennent ensemble, 5 contre 6. **Équipe réduite, à valider** : un adverse de plus que
   les Pokémon debout, donc 6 avec cinq debout, 5 avec quatre, 4 avec trois ; en dessous, pas de groupe. Mesuré au
   robot à niveau égal : 63 % de victoires à trois debout, 68 % à quatre, 48 % à cinq.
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
- `adventureFormat` (`close-spawn-zones.ts`) agrandit le format : jusqu'à 6 Pokémon et leurs dresseurs, les cartes n'en
  prévoient que 6 par camp.
- Portrait par unité (`PokemonInstance.portraitId`) et non plus par sprite : deux alliés peuvent partager le même.

## Vérifié

- Cases de départ : `adventure-format.test.ts` place tous les combats de dresseurs de Kanto sur les vraies cartes,
  avec 5 graines chacun. Chaque unité a sa case, praticable et près de son camp ; la même graine redonne les mêmes
  cases. Chaque camp dispose d'au moins 11 cases pour 9 unités au plus : rien à compléter.
- Navigateur : Arène de Céladopole, Repaire Rocket et Tour Pokémon (quatre Médiums), Route 11, avec victoire, défaite,
  abandon, sortie entre deux combats, rechargement et revanche. Céladopole en 568 × 320 et 1920 × 1080, au clavier, à
  la manette simulée et au doigt simulé.
- Robot (plan 315), avec l'ancien plafond de 4, 3 starters et 2 graines, dans une copie jetable des deux branches :
  6 parties sur 6 finies avant et après. Combats de dresseurs 1362 → 1057, entraînements 916 → 633, défaites 55 → 42, aucune contre un groupe.
- Groupes de 5 ou 6 Pokémon adverses, mesurés au robot, 4 combats par partie. Au niveau atteint en jouant : tous gagnés,
  sauf Topdresseur Rolando et Jongleur Gregory (Route Victoire, 88 %). À niveau égal : 82 % de victoires, et un lieu se
  passe du premier coup 81 % du temps contre 92 % avec l'ancien plafond. Les plus durs à niveau égal, gardés tels
  quels : Route 14, Motards Malik et Gerald et Oiseleur Benny (8 %) ; Route 17, Cogneur Isaiah et Motard Virgil
  (42 %) ; Routes 8, 9 et 10 (50 % pour un groupe de chaque, deux sur la Route 9). Pas mesurés : les revanches, et à
  niveau égal le second groupe de la Route 3.
- Robot, 4 parties avec le plafond de 6, les attaques récentes et les sauvages en chemin réunis : 4 finies sur 4,
  26 défaites avant comme après.

## Scénarios de recette

1. `?aventure=1&sauvegarde=celadopole`, « Arène » : les deux premières élèves ensemble (4 contre 5), la troisième
   seule, puis Érika seule.
2. `?aventure=1&sauvegarde=carmin`, aller à la Route 11 : les trois dresseurs ensemble, 5 Pokémon adverses.
3. Scénario 1, perdre ou abandonner : les deux élèves attendent toujours ensemble.
4. `?aventure=1&sauvegarde=apres-ligue`, un lieu à plusieurs dresseurs : « Revanche : A et B », argent des deux.
