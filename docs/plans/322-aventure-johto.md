# Plan 322 : Aventure, Johto en solo

**Statut : tranches 1 à 6 codées et vérifiées par le robot, recette à faire** · Branche `aventure-johto`, partie de
`reponses-aventure` · Suite des plans 255, 259, 310, 313 et 315 · Décisions relues : `decision-1211`, `1212`, `1228`,
`1234`, `idee-reprendre-les-regions-telles-quelles`, `question-ouverte-courbe-de-progression-multi-regions`.

## Ce que tu verras à l'écran

- « Nouvelle partie » demande la région : Kanto ou Johto. À Johto, le Prof. Orme donne Germignon, Héricendre ou
  Kaiminus, et tu pars de Bourg Geon.
- Une partie qui a gagné la Ligue de Kanto propose « Partir pour Johto » au Plateau Indigo : tu gardes tes Pokémon,
  ton sac, ton argent et tes badges, et tu reçois un starter de Johto. L'inverse marche aussi, et on peut revenir :
  chaque région se retrouve comme on l'a laissée.
- Hors de sa région, un Pokémon au-dessus du niveau permis par les badges de l'endroit ignore parfois son ordre
  d'attaque. Le panneau d'équipe dit quel badge il faut.
- La carte de Johto a le même style que celle de Kanto : dix villes, vingt routes, onze lieux où entrer et sept
  à traverser (Caves Jumelles, Bois aux Chênes, Parc Naturel, Antre Noir, Route de Glace, Chutes Tohjo, Route
  Victoire).
- L'histoire est celle de HeartGold, réduite à ses verrous : l'œuf de M. Pokémon, la Tour Chétiflor, le Puits
  Ramoloss, le drôle d'arbre de la Route 36, la Tour Cendrée, le Phare, le Léviator du Lac Colère, le Repaire Rocket
  d'Acajou, la Tour Radio, Ho-Oh, puis la Ligue avec Clément, Koga, Aldo, Marion et Peter.
- Tes parties de Kanto s'ouvrent comme avant, au même endroit.

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux de la carte | 107, reliés par 109 liaisons | `johto-map.ts` (généré) |
| Étapes avec des sauvages | 93 | `johto-encounters.ts` (généré) |
| Dresseurs | 250 : 185 de route, d'Arène ou de lieu, 37 Rocket, 15 combats du rival (5 rencontres), 8 Champions, 5 de la Ligue | `johto-trainers.ts` (généré) |
| Lieux à étapes, verrous de la carte, étapes de quête | 16, 19, 25 | `johto-story.ts` |
| Pokémon uniques et dons | 5 et 4 | `johto-story.ts` |
| Évolutions par niveau en plus | 33 | `johto-evolutions.ts` |

`johto-region.test.ts` vérifie que tout se tient : lieux atteignables, noms en trois langues, dresseurs et sauvages sur
des lieux qui existent, espèces qui ont une fiche de combat et une attaque jouable, identifiants uniques entre les
deux régions, et chaque étape de quête ouverte par les précédentes, verrous compris.

La tranche 1 branche Johto au jeu : choix de la région, textes en trois langues (`story/johto-text.ts`), atlas `world-map-johto`, Pokédex jusqu'au n° 251 (249 espèces : ni Zarbi
ni Queulorior dans le jeu).

## Une région est une donnée

Le premier commit de la branche (`d5272f0b`) sépare le moteur de Kanto, sans rien changer au jeu. Le robot rend le
même rapport avant et après, ligne pour ligne, pour les trois starters et les graines 1 et 2.

**Communs, à un seul endroit** (une correction de la recette de Kanto y sert aussi Johto) : moteur de trame
(`story/storyline.ts`), dresseurs groupés (`story/trainer-groups.ts`), sauvages visibles et surprises
(`story/wild-sightings.ts`), défaite et après-combat (`story/after-battle.ts`), capture, boutiques, sauvegarde,
robot.

**Propre à une région** : sa carte, ses sauvages, ses dresseurs et sa trame (`RegionStory` dans `region-story.ts`),
réunis dans un `AdventureRegion` (`adventure-region.ts`) que le jeu lit par `regionOf(save)` (`story/regions.ts`).

**La sauvegarde** gagne un champ `region`. Une partie écrite avant ce champ s'ouvre à Kanto, sans changement de version.

Le voyage (tranche 6) ajoute deux champs facultatifs, toujours sans changement de version : `leftRegions` (position,
dernier Centre et sauvages visibles de chaque région quittée) et `origin` sur chaque Pokémon (sa région). Badges,
drapeaux, objets clés et dresseurs battus restent communs : un test vérifie que les deux régions n'ont aucun
identifiant en commun, donc chacune retrouve les siens, starter et rival compris.

**Ce qu'une région décrit** (passé de code à données dans la tranche 1) :

| Donnée | Où |
|---|---|
| Ville de départ, intro du professeur, tutoriel, rival, boutiques | `RegionStory` (`home`, `intro`, `tutorialTrainer`, `rival`, `shops`) |
| Colis, Léo, Parc Safari, M. Pokémon, labo d'Orme : un seul mécanisme, la visite | `RegionStory.visits` |
| Ligue à refaire en cas de défaite, dresseurs qui attendent une étape | `restartsOnDefeat` d'un lieu, `trainersWaitFor` |
| Taille du Pokédex, musiques de combat | `AdventureRegion` |
| Atlas, noms des lieux traversés, coutures, bateau, volcan | `world-map/region-map-look.ts` |
| Cadre, retouches du relief et décor de l'atlas | `scripts/pack-world-map.ts` |

`kanto-evolutions.ts` garde son nom et sert aux deux régions.

## La carte, sans image générée par IA

Le prototype P10 (`assets-src/references/aventure/poc-carte/iterations/p10-kanto/`, hors git) couvre déjà Johto, avec
le relief, l'eau et les forêts : Johto sort donc de la même chaîne que Kanto.

1. `pnpm build-world-map johto --sources <dossier P10>` écrit le graphe. Fait. Kanto régénéré par la même commande
   garde les mêmes données.
2. `scripts/world-map-johto.ts` dit ce que le prototype ne sait pas : le numéro des routes (d'après les repères de
   Cristal), les salles, et le tracé des Routes 26 et 27.
3. `pnpm pack-world-map johto` empaquette les calques P10 recadrés dans l'atlas commun du Japon,
   `world-map-japan.png`. Les dix icônes de villes et celle du lac sont dessinées par code (`scripts/world-map-sprites/`). L'atlas de
   Kanto régénéré par la même commande est identique à l'octet près.

## Sources

| Source | Version | Sert à |
|---|---|---|
| `pret/pokeheartgold` | commit `da82c9d3` | sauvages, dresseurs, équipes, primes, places des dresseurs, combats des scripts |
| `pret/pokecrystal` | commit `d3fbbe80` | position des routes et des villes, badge demandé par chaque CS |
| PokeAPI (CSV) | relevé du 2026-12-24 | évolutions, noms anglais et espagnols des lieux |
| Bulbapedia | relevé du 2026-12-24 | noms français, obstacles des Routes 27 et 42 et de l'Antre Noir |

`pnpm build-johto-data --sources <clone de pokeheartgold>` réécrit les sauvages et les dresseurs. Le script s'arrête
sur une espèce, une classe ou un plan de Johto qu'il ne sait pas placer, et sur un combat absent du script nommé.
La trame, elle, est écrite à la main d'après ces sources. Les capacités suivent la règle en place (génération la plus
récente).

## Tranches

Chacune se joue seule et se vérifie par le robot, graines 1 et 2, trois starters
(`pnpm adventure:robot --region johto --until zephyr-badge`). Kanto repasse à chaque tranche et
doit rendre le même rapport.

1. **De Bourg Geon au badge Zéphyr.** Choix de la région, starters, œuf, rival à Ville Griotte, Tour Chétiflor,
   Albert. Le gros du travail commun est là : tableau ci-dessus, atlas de Johto, textes, Pokédex.
   *Fait. Robot : badge Zéphyr gagné par les six parties, en 14 à 40 combats.* Sauvegardes de test `johto-depart` et
   `johto-albert`.
2. **Jusqu'au badge Plaine.** Caves Jumelles, Puits Ramoloss, Hector, rival, Bois aux Chênes, Souterrain, Blanche.
   *Fait. Robot : badge Plaine gagné par les six parties, en 44 à 70 combats.* Sauvegarde de test `johto-blanche`.
3. **Jusqu'au badge Minéral.** L'arbre bizarre, Tour Cendrée, Surf, Mortimer, Phare, Irisia, Chuck, Jasmine.
   *Fait. Robot : badge Minéral gagné par les six parties, en 83 à 108 combats ; ce qui reste ouvert (Souterrain, fond des
   Caves Jumelles, Ruines d'Alpha, Simularbre, Lokhlass) se joue aussi, avec `--sweep`.* Sauvegardes de test
   `johto-mortimer` et `johto-jasmine`.
4. **La Team Rocket.** Léviator, Repaire, Frédo, Tour Radio et entrepôt, Route de Glace, Sandra.
   *Fait. Robot : badge Lever gagné par les six parties, en 125 à 150 combats.* Sauvegardes de test `johto-fredo` et
   `johto-sandra`.
5. **La Ligue.** Antre du Dragon, Kimonos, Ho-Oh, Routes 26 et 27, rival, Conseil des 4, Peter, Lugia.
   *Fait. Robot : « Johto terminé » pour les six parties, en 167 à 187 combats, dresseurs et dons restants compris.*
   Sauvegardes de test `johto-ligue` et `johto-lugia`. Plus aucun passage fermé faute de suite.
6. **Enchaîner les régions.** Kanto puis Johto, et l'inverse, avec un nouveau starter et sans rien perdre.
   *Fait, en deux commits : le voyage (`story/adventure-director.ts`, `campaign/region-travel.ts`), puis l'obéissance,
   retirable seule. Robot : tableau « Changer de région » ci-dessous ; Kanto seul et Johto seul rendent le même rapport
   qu'avant.* Sauvegarde de test `kanto-fini`.

**Équilibre, vu par le robot** (trois starters, graines 1 et 2 ; niveaux canon, non retouchés) :

| Arène | Niveaux du Champion | Équipe à la sortie de l'étape | Défaites contre lui | Entraînement (combats, par partie) |
|---|---|---|---|---|
| Albert | 9, 13 | 5 à 16 | 2, dans 1 partie | 17 dans 1 partie |
| Hector | 15, 15, 17 | 16 à 23 | 0 (Silver avant lui : 1 dans 2 parties) | 7 et 8 dans 2 parties |
| Blanche | 17, 19 | 19 à 27 | 1 dans 4 parties | 14 à 17 dans 4 parties |
| Mortimer | 21 à 25 | 29 à 35 | 0 | 0 |
| Chuck | 29, 31 | 36 à 43 | 0 | 0 |
| Jasmine | 30, 30, 35 | 37 à 44 | 0 | 0 |
| Frédo | 30, 32, 34 | 43 à 49 | 0 | 0 |
| Sandra | 38, 38, 38, 41 | 50 à 58 | 0 | 0 |

La Ligue, niveaux de l'équipe à l'entrée de chaque combat (premier passage) :

| Membre | Ses niveaux | Équipe | Défaites | Entraînement |
|---|---|---|---|---|
| Clément | 40 à 42 | 55 à 64 | 0 | 0 |
| Koga | 40 à 44 | 56 à 65 | 0 | 0 |
| Aldo | 42 à 46 | 57 à 66 | 0 | 0 |
| Marion | 42 à 47 | 57 à 66 | 0 | 0 |
| Peter | 46 à 50 | 58 à 67 | 1 dans 2 parties | 15 et 21 dans ces 2 parties |

`--verbose` écrit ces niveaux à chaque combat de Champion, de rival et de la Ligue.

Aucun mur : jamais plus de deux défaites de suite au même endroit. À l'inverse, dès Mortimer le plus fort de l'équipe
finit 7 à 17 niveaux au-dessus de celui du Champion, et l'écart ne se referme pas : à trancher avec TACHE-6.

**Changer de région, vu par le robot** (parties finies par le robot, trois starters, graines 1 et 2) :

| Départ | Équipe | Combats | Défaites, par partie | Ordres ignorés | Combat le plus long (tours) |
|---|---|---|---|---|---|
| Kanto fini, Johto jusqu'à Blanche | l'ancienne, 70 à 83 | 33 | 0 | 367 à 502 | 132 à 331 |
| La même, si elle obéissait toujours | l'ancienne | 33 | 0 | 0 | 19 à 29 |
| Kanto fini, Johto jusqu'à Blanche | le nouveau starter seul | 39 à 49 | 0 ou 1 | 0 | 37 à 178 |
| Johto fini, Kanto jusqu'à Pierre | l'ancienne, 61 à 75 | 6 | 0 | 85 à 117 | 95 à 301 |
| Johto fini, Kanto jusqu'à Pierre | le nouveau starter seul | 13 à 52 | 1 à 3 | 2 à 15, au labo | 37 à 122 |

Pour TACHE-6 : l'obéissance ne rend pas l'ancienne équipe battable, elle rend ses combats environ dix fois plus longs.
Des ennemis de niveau 5 à 19 ne blessent pas une équipe de niveau 70, même quand elle perd ses attaques. Le nouveau
starter, lui, retrouve la difficulté normale de la région.

Dresseurs de Johto : portraits officiels de Pokémon Showdown pour Orme (par kyledove), Silver, les huit Champions, les
Sages, les Kimonos, Clément, Marion, les quatre admins Rocket et les classes de route de Johto (Jumelles, Surfer,
Skieuse, Pokéfan, Policier, Élève, Crache-Feu). Showdown n'a pas M. Pokémon : il garde le portrait du Gentleman. Les
sprites de grille restent empruntés à des personnages proches (`trainer-characters.ts`). Les vrais sprites de grille se font par `/dresseur`, à part.

## Choix pris par défaut, à relire en recette

**Le jeu**

- Histoire et niveaux de **HeartGold**. Les sauvages mélangent les deux versions et les trois moments de la journée à
  parts égales : l'Aventure n'a pas d'horloge.
- **Ho-Oh** au niveau 45 avant la Ligue, **Lugia** au niveau 70 après, comme dans HeartGold.
- **Simularbre** ne bloque plus la route dès le badge de Blanche ; il reste à combattre sur place.
- **Coupe, Cascade et Siphon** ne demandent que leur badge. Seul le Surf se gagne en plus (Théâtre de Danse).
- **Le médicament de Pharamp** n'est pas un objet : l'Arène d'Oliville s'ouvre après Chuck.
- **Le badge de Sandra** vient à la victoire ; l'Antre du Dragon s'ouvre ensuite. La **Master Ball** du Prof. Orme y
  est remise.
- **Admins Rocket** : ils se battent seuls, comme Giovanni ; les sbires et les Kimonos se groupent, selon la règle commune.
- **Léviator du Lac Colère** : de couleur normale. Le jeu ne sait montrer aucun Pokémon chromatique, ni sprite ni portrait.
- **La Ligue** : Peter en est le Maître, avec la musique du Conseil. La fin est celle de Kanto : le Prof. Chen, puis le
  Hall d'Honneur. Koga, Aldo et Peter ont leurs répliques de Johto et leur portrait de Kanto.
- **Lugia et Ho-Oh** : une seule chance, comme Mewtwo ; une défaite les fait partir.
- **Rebords** : on ne remonte pas les Routes 45 et 46 vers Ébènelle avant d'avoir libéré la Tour Radio.
- **Ruines d'Alpha** : fermées jusqu'au Surf, car ses sauvages et son dresseur ont de 18 à 26. Sans Zarbi, retiré du jeu
  (`decision-1272`).
- **Togepi** se reçoit au niveau 5, déjà éclos, et évolue au niveau 40 comme Nosferalto. **Debugant** devient toujours
  Kapoera.

- **Route 30** : ses trois dresseurs n'attaquent qu'une fois l'œuf rendu, comme dans HeartGold. Sinon Scout Don barrait
  la route à un starter seul, sans Poké Ball.
- **Tutoriel** : le combat contre Silver à Ville Griotte, premier dresseur affronté. Il peut se perdre sans bloquer.
- **M. Pokémon** habite l'étape nord de la Route 30 ; il soigne l'équipe et le Prof. Chen y donne le Pokédex.
- **Le voleur s'appelle Silver** d'emblée : pas de scène de police ni de nom à deviner.
- **Nom proposé** au joueur : Red, son sprite étant le même qu'à Kanto.
- **Boutiques** : pierres et Fil de Liaison à Doublonville ; Hyper Ball, Hyper Potion et Total Soin à Acajou,
  Ébènelle et au Plateau Indigo.
- **Emprunts** : M. Pokémon (portrait du Gentleman), Silver (sprite de Blue), Albert (sprite du Gamin),
  Sages (sprite du Montagnard), musique des Champions de Kanto, icône du Manoir Pokémon pour les Ruines d'Alpha.

**Le voyage et l'obéissance** (tranche 6)

- **Partir** (remplacé par le planisphère, plan 349) : au Plateau Indigo ou depuis la ville de départ, une fois une première Ligue gagnée, où qu'elle soit. **Revenir** : au même endroit, ou depuis la
  ville de départ, sans attendre d'avoir fini la seconde région. L'équipe est soignée à chaque voyage.
- **Seconde région** : l'intro du professeur est courte et salue le Maître de la Ligue ; ni nom, ni leçon, ni tutoriel de combat.
- **Équipe pleine** : le starter va au PC, à prendre au premier Centre Pokémon.
- **Obéissance** (`decision-1212`), retirée le 2027-01-01 avec la montée sur dix régions (`campaign/level-curve.ts`,
  `decision-1358`, `decision-1401`) : seuls les Pokémon reçus ou capturés dans une autre région sont visés, et seuls
  comptent les badges de la région en cours, comme dans les jeux.

  | Badges | Rouge Feu, à Kanto | HeartGold, à Johto |
  |---|---|---|
  | aucun | 10 | 10 |
  | 1er | 10 | 20 |
  | 2e et 3e | 30 | 30 |
  | 4e et 5e | 50 | 50 |
  | 6e et 7e | 70 | 70 |
  | 8e | tous | tous |

  Sources : `IsMonDisobedient`, `src/battle_util.c` de `pret/pokefirered` (commit `ce6406d8`), et
  `src/battle/battle_controller_player.c` de `pret/pokeheartgold` (commit `da82c9d3`). Chaque palier tient à un badge
  précis, pas au nombre de badges.
- **Tirage** : celui des jeux. Ils font ensuite dormir, se frapper ou attaquer au hasard ; ici, le Pokémon perd
  seulement son attaque. Il peut toujours se déplacer, et une attaque déjà lancée sur plusieurs tours va au bout.

**Pas repris dans cette première version**

- Raikou, Entei et Suicune (prévus « pour plus tard »), Eusine avec eux, Celebi.
- Routes 47 et 48, Grotte Falaise, Parc Safari de Johto, Tour de Combat, Mont Argenté, Route 28, Aquaria et Train
  Magnétique : 30 dresseurs écartés, tous sur la Route 47 ou l'Aquaria.
- Queulorior, qui ne sait que Gribouille. Mentali, Noctali, Héliatronc et Joliflor par évolution : il leur faut un
  objet que le sac n'a pas.

## Questions encore ouvertes

Rien n'est tranché ici ; en attendant, le plan prend la colonne de droite.

| Carte | Question | En attendant |
|---|---|---|
| TACHE-4 | Déplacement rapide | rien de plus qu'à Kanto |
| TACHE-5 | Cartes de combat du solo | les cartes actuelles, par type de lieu |
| TACHE-6 | Courbe de niveaux sur plusieurs régions | niveaux du jeu d'origine : une équipe venue de Kanto est bien trop forte, l'obéissance ne fait que la ralentir (mesures plus haut) |
| TACHE-32 | Trame du solo | le canon, réduit à ses verrous, et les starters de la région |

TACHE-6 reste entière : la tranche 6 marche sans elle, mais l'équilibre d'une seconde région en dépend.

## Pas vérifié

- L'équilibre à la main : seul le robot a joué des parties entières.
- À l'écran, le combat contre Lugia, la Route de Glace et l'Antre du Dragon : joués par le robot seulement.
- Une seconde région jouée jusqu'à sa Ligue après un voyage : le robot s'arrête à Blanche et à Pierre.
- Les noms français de quelques classes de dresseurs (Surfer, Élève, Admin Team Rocket) viennent de Bulbapedia, pas du
  texte du jeu.
