# Plan 324 : des sets pour les générations 5 à 9 dans les équipes « Aléatoire »

Statut : en cours. 5e à 9e générations et formes régionales de la 1re codées sur la branche `combat-suite`, recette à
faire.
Carte TACHE-23, suite des plans 320 et 321.

Demandé par Michaël le 24/12. Rien que des données, un test recalé, un test neuf et de la doc.

## Ce que tu verras à l'écran

- Le bouton « Aléatoire » donne maintenant des Pokémon de toutes les générations : Zoroark, Amphinobi, Mimiqui,
  Lanssorien, Scalpereur… et les formes d'Alola, de Galar, de Hisui et de Paldea.
- Chacun arrive avec un set prêt à jouer : talent, objet, nature et quatre capacités.
- Dans l'éditeur d'équipe, ces sets se proposent aussi pour ces Pokémon.

## Étapes

1. Fait : 5e génération, 81 sets, les plus connus d'abord.
2. Fait : 6e génération, 46 sets, de même.
3. Fait. Mesure : 2000 tirages, puis 600 combats entre IA par génération, et une mesure plus grande pour les cas extrêmes.
4. Fait : 7e génération, 57 sets pour 56 espèces, puis mesure.
5. Fait : 8e génération, Hisui comprise, 61 sets, puis mesure.
6. Fait : 9e génération, 65 sets pour 62 espèces, puis mesure.
7. Fait : les 22 formes régionales de la 1re génération, 22 sets.

Fini quand chaque espèce jouable au dernier stade a un set légal, que 2000 tirages ne donnent aucune équipe
incomplète ou invalide, et que `GRAINE_4242` est recalée.

## Choix pris par défaut

- Les mêmes que les plans 320 et 321 : objets variés, pas de Méga-Gemme, pas de capacité de statut ciblée sur un
  adversaire, sources dites dans les données.
- Une espèce dont l'évolution existe mais n'est pas encore jouable n'a pas de set : Flamajou, Flotajou, Poichigeon,
  Crabicoque, Trompignon et Hélionceau. Le jeu les compte au dernier stade en attendant, donc un set les ferait
  sortir au hasard face à des Pokémon bien plus forts.
- Chaque forme jouable a son set : formes de Hisui et de Galar, Kyurem Noir et Blanc, tailles de Banshitrouye… Une
  seule par équipe, puisqu'elles partagent leur numéro de Pokédex.
- Le nom d'un objet cité dans une note doit être celui de l'objet du set : `op-sets-notes.test.ts` le vérifie.
- Léopardus joue à distance : sa première version, au contact, ne faisait presque pas de dégâts.
- Exagide garde Bouclier Royal, qui lui rend sa Forme Parade, même si l'IA s'en sert très peu.
- Sans set aussi, pour la même raison que Flamajou : Picassaut, Manglouton, Spododo, Wagomine, Virovent, Terracool,
  Léboulérou et Flotillon. Meltan non plus : Melmetal est jouable, mais le jeu ne connaît pas ce lien et compte
  Meltan au dernier stade.
- M. Mime de Galar a son set, même si M. Glaquette n'est pas jouable : il est dans la liste demandée des 22 formes.
- Un objet qui change la forme donne un set à part : les trois masques d'Ogerpon et deux ROM de Silvallié. Le tirage
  garde le premier set dont l'objet est libre, donc en Aléatoire Ogerpon porte le Masque du Puits et Silvallié la ROM
  Fée ; les autres servent à l'éditeur.
- Concombaffe n'apprend aucune vraie attaque : son set garde Toxik et Détrempage, exception à la règle des statuts.
- Six sets refaits après la première mesure, parce que l'IA posait des pièges ou montait ses stats sans frapper :
  Bourrinos, Ama-Ama, Hastacuda, Triopikeau, Persian d'Alola et Galopa de Galar.

## Mesures

| | Avant | 5e et 6e générations |
|---|---|---|
| Espèces dans le vivier, toutes tirées sur 2000 graines | 276 | 403 |
| Part des places tirées | | 20,5 % pour la 5e, 11,5 % pour la 6e |
| Équipes incomplètes ou invalides | 0 | 0 |
| Objets différents tirés | 106 | 135 |

Combats entre IA en Difficile, six cartes, arrêtés à 3000 actions, aucune erreur :

| Combats | Nombre | Sans fin | Nuls |
|---|---|---|---|
| Trois Pokémon de la 5e par équipe, le reste au tirage | 600 | 0 | 0 |
| Trois Pokémon de la 6e par équipe, le reste au tirage | 600 | 0 | 2 |
| Équipes du bouton « Aléatoire » | 600 | 2 | 1 |

Les deux combats sans fin sont au marais et au volcan, où l'IA passe parfois son tour sans s'arrêter : problème déjà
noté dans `.claude/deferred-findings.md`, sans rapport avec les sets.

Les cas extrêmes, repris sur 300 combats chacun avec le Pokémon imposé dans une équipe (marge d'environ 6 points) :

| Pokémon | Première mesure, une tendance | Sur 300 combats |
|---|---|---|
| Xerneas | 77 % de 78 | 73 % |
| Kyurem Noir | 71 % de 55 | 60 % |
| Sepiatroce | 32 % de 82 | 43 % |
| Noacier | 29 % de 45 | 39 % |
| Shaofouine | 35 % de 40 | 39 % |
| Léopardus | 24 % de 45 | 37 %, puis 44 % avec le nouveau set |

Les autres espèces ont entre 31 et 99 combats chacune dans la première mesure : des tendances, pas des preuves.

### 7e à 9e générations

Sur 2000 tirages : 604 espèces dans le vivier, toutes tirées, 158 objets différents, aucune équipe incomplète ou
invalide. Part des places par génération, de la 1re à la 9e : 15 %, 7,8 %, 12,2 %, 12,7 %, 14,2 %, 7,5 %, 9,5 %,
10,4 % et 10,7 %.

Combats entre IA en Difficile, mêmes réglages, aucune erreur. Joués avant de refaire les six sets cités plus haut :

| Combats | Nombre | Sans fin | Nuls |
|---|---|---|---|
| Trois Pokémon de la 7e par équipe, le reste au tirage | 600 | 4 | 2 |
| Trois Pokémon de la 8e par équipe, le reste au tirage | 600 | 2 | 0 |
| Trois Pokémon de la 9e par équipe, le reste au tirage | 600 | 2 | 1 |
| Équipes du bouton « Aléatoire » | 600 | 3 | 4 |

Dix des onze combats sans fin viennent de l'IA qui passe son tour (marais, volcan, forêt) ; le dernier oppose deux
Blancoton qui se soignent plus vite qu'ils ne se blessent. Les deux problèmes sont dans `.claude/deferred-findings.md`.

Les trois plus forts et les trois plus faibles de chaque génération, repris sur 300 combats (marge de 5 à 6 points).
La première mesure compte moins de 100 combats par espèce : une tendance.

| Génération | Pokémon | Première mesure | Sur 300 combats |
|---|---|---|---|
| 7e | Magearna | 75 % de 60 | 76 % |
| 7e | Lunala | 75 % de 55 | 68 % |
| 7e | Oratoria | 70 % de 61 | 63 % |
| 7e | Bourrinos | 30 % de 64 | 34 %, puis 51 % avec le nouveau set |
| 7e | Ama-Ama | 32 % de 66 | 42 %, puis 50 % avec le nouveau set |
| 7e | Prédastérie | 33 % de 55 | 49 % |
| 8e | Ursaking Lune Vermeille | 67 % de 46 | 69 % |
| 8e | Beldeneige | 66 % de 56 | 57 % |
| 8e | Astronelle | 64 % de 59 | 55 % |
| 8e | Pachyradjah | 35 % de 60 | 44 % |
| 8e | Bekaglaçon | 36 % de 53 | 45 % |
| 8e | Dunaconda | 38 % de 64 | 51 % |
| 9e | Pêchaminus | 68 % de 60 | 56 % |
| 9e | Ire-Foudre | 64 % de 58 | 59 % |
| 9e | Carmadura | 62 % de 55 | 54 % |
| 9e | Palmaval | 30 % de 53 | 48 % |
| 9e | Miascarade | 32 % de 41 | 50 % |
| 9e | Forgelina | 33 % de 67 | 46 % |

Repris aussi sur 300 combats : Concombaffe 32 %, et avec leur nouveau set Hastacuda 41 %, Triopikeau 44 %, Persian
d'Alola 49 % et Galopa de Galar 43 %. Rattatac d'Alola, à 23 % de 30 combats, est à 47 %.

## Reste ouvert

- Xerneas gagne trop : Géo-Contrôle sans charge monte trois statistiques de deux crans. Le set est celui de Smogon ;
  l'équilibre est un choix de Michaël.
- Noacier passe une bonne part de ses tours à poser des Piège de Roc avec l'IA : 700 en 300 combats, contre 314
  attaques. Pas un défaut du set.
- Le jeu ne connaît pas les capacités apprises par œuf : Vaututrice et Gueriaigle n'ont pas Atterrissage.
- Magearna, Lunala et Ursaking Lune Vermeille gagnent trop, comme Xerneas : même choix d'équilibre pour Michaël.
- Concombaffe ne fait presque pas de dégâts et donne 3 % de matchs nuls (9 sur 300). Le garder dans le tirage ou le
  retirer : à Michaël de dire.
- Hastacuda et Triopikeau meurent souvent avant de frapper : très rapides, mais presque sans défense et au contact.
